# İlaç ve Su Takip — M2 Çekirdek (Daraltılmış) Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 28.12.2026 son teslimine, takvimdeki ~2 haftalık gecikmeye rağmen, projenin özünü (yerel bildirimler) ve jürinin beklediği backend'i (senkronizasyon, istatistik, hesap silme, canlı sunucu) yetiştirmek.

**Architecture:** M1'in üzerine. Hatırlatma zamanlarını seçen kayan pencere ve kaçırılan doz tespiti `packages/shared` içinde saf, test edilen fonksiyonlar olur; mobilde ince bir `expo-notifications` adaptörü bunları planlar. Senkronizasyon tablo bazında push/pull + son yazan kazanır (DoseLog'da kullanıcı kararı `missed`'i ezer); silmeler soft delete (tombstone). Uyum yüzdesi de shared'da tek fonksiyondur; hem mobil Geçmiş ekranı hem API `/stats/adherence` aynı kodu çağırır.

**Tech Stack:** M1 ile aynı (Expo SDK 58, NestJS 12, Prisma 7, PostgreSQL 16, Drizzle, Vitest/Jest) + `expo-notifications` (expo install), `uuid` v5 (shared, deterministik doz kimliği). Barındırma: Neon (Postgres, AB bölgesi) + Render (API, Frankfurt).

**Spec:** `docs/superpowers/specs/2026-11-18-ilac-su-takip-design.md` · Önceki plan: `docs/superpowers/plans/2026-11-18-ilac-su-takip-m1-on-kontrol.md`

## Kapsam kararı (takvim: 15–28 Aralık, tek geliştirici)

M2 ve M3 tek planda birleşti ve daraltıldı (spec §13 takvimi bu planla güncellenir). **Kesilenler** (spec'teki kesme sırasına göre, mezuniyet sonrası):
- İngilizce çeviri (yalnız TR kalır).
- Geçmiş ekranındaki grafikler (yerine tek satır "son 7 gün uyum %X").
- Bildirim içinden "Aldım/Ertele/Atla" aksiyonları **Task 3'te opsiyonel**: Expo Go'da çalışmazsa bildirime dokununca uygulama Bugün ekranında açılır.
- SQLCipher, push (sunucu) bildirimleri, bakıcı takibi, mağaza yayını.

**Kesilmeyenler:** yerel bildirim motoru (ilaç + su + reçete), kaçırılan doz tespiti, senkronizasyon, `/stats/adherence`, hesap silme + veri dışa aktarma, canlı API, ER diyagramı ve README.

## Global Constraints

- M1 planının tüm Global Constraints maddeleri geçerli (UUID v7, gün `YYYY-MM-DD`, an ISO UTC, ISO hafta günü, türetilmiş stok, TS strict, i18n üzerinden metin, Android hedef).
- **DoseLog kimliği deterministiktir:** `doseLogId(medicationId, scheduledAtIso)` = UUID v5 (sabit namespace). İki cihaz aynı dozu işaretlerse aynı satıra düşer.
- Kaçırıldı eşiği: planlanan zamandan **60 dk** sonra; yalnız son **2 gün** geriye bakılır.
- Bildirim penceresi: en fazla **60** planlı bildirim, en fazla **3 gün** ileri; ilaç önce, su sonra; pencerenin son bildirimi "Hatırlatmaların devam etmesi için uygulamayı açın".
- Su hatırlatması yalnız `wakeTime`–`sleepTime` arası, `intervalMinutes` aralıkla; o günün hedefi dolduysa o günün kalanı planlanmaz.
- Reçete yenileme bildirimi: `isLowStock` true olan ilaç için en yakın gelecek **10:00**'da, ilaç başına günde en fazla bir.
- Android kanalları: `medication` (yüksek önem), `water` (varsayılan önem).
- Senkron: sunucu `updatedAt`'i kendisi atar; `pull` imleci sunucu saatidir. Her sorgu `userId` ile kapsamlanır; başka kullanıcıya ait bir `id` push edilirse o satır reddedilir.
- Silme her yerde soft delete (`deletedAt`); tüm okuma sorguları `deletedAt IS NULL` filtreler. Hesap silme tek istisna: sunucuda hard delete (cascade).
- Web (tarayıcı) sürümünde bildirim yok; adaptör `Platform.OS === 'web'` iken hiçbir şey yapmaz.

## Review Focus

1. **Gece yarısını geçen pencere:** 23:00 uyku saatiyle su hatırlatmaları ertesi günün sabahına kaymamalı; "8 saatte bir" doz 00:00'da planlanmalı. → Task 1 `water_respects_sleep_window`, `med_interval_after_midnight`.
2. **Hedef dolunca su bildirimi:** bugün 2000/2000 ml içildiyse bugünün kalan su bildirimleri olmamalı, yarınki olmalı. → Task 1 `water_stops_when_goal_reached_today`.
3. **İki cihaz aynı dozu işaretler / biri "kaçırıldı" yazar:** sunucuda tek satır kalmalı, `taken` kazanmalı, stok bir kez düşmeli. → Task 5 `same_dose_from_two_devices_merges`, `missed_never_overwrites_taken`.
4. **Geri al + senkron:** geri alınan doz başka cihazdan geri gelmemeli. → Task 4 (tombstone) + Task 5 `tombstone_propagates`.
5. **Başka kullanıcının satırı:** A'nın token'ıyla B'nin satır id'si push edilirse B'nin verisi değişmemeli. → Task 5 `cannot_overwrite_other_users_row`.

---

## Dosya yapısı (yeni / değişen)

```
packages/shared/src/
├─ reminders.ts        upcomingReminders(): planlanacak bildirim listesi
├─ missed.ts           missedDoses(): kaçırıldı yazılacak dozlar
├─ adherence.ts        adherence(): uyum yüzdesi
├─ ids.ts              doseLogId(): deterministik UUID v5
├─ sync.ts             Zod sync şemaları (push gövdesi, pull cevabı)
└─ *.test.ts
apps/mobile/
├─ drizzle/0001_*.sql                       updated_at, deleted_at, dirty kolonları + sync_state tablosu
├─ src/db/schema.ts, src/db/repo/*.ts       soft delete + dirty işaretleme
├─ src/notifications/{scheduler,setup}.ts   expo-notifications adaptörü
├─ src/sync/sync.ts                         syncNow()
└─ app/_layout.tsx, app/onboarding.tsx, app/(tabs)/{index,history,settings}.tsx
apps/api/
├─ src/sync/{sync.module,sync.controller,sync.service}.ts
├─ src/stats/stats.controller.ts
├─ src/me/me.controller.ts                   DELETE /me, GET /me/export
└─ test/{sync,stats,me}.e2e-spec.ts
render.yaml, docs/veri-modeli.md (ER diyagramı), README.md
```

---

### Task 0: Açık PR'ları birleştir, planı main'e al — 15 Ara

- [ ] **Step 1:** PR #1 (CI e2e) ve PR #2 (tarayıcı) CI yeşilse `main`'e birleştir (kullanıcı onayıyla). `git checkout main && git pull`.
- [ ] **Step 2:** Bu planı commit et; çalışma branch'i `feat/m2-cekirdek`.
- [ ] **Step 3:** `pnpm build && pnpm typecheck && pnpm test && pnpm --filter api test:e2e` → yeşil (başlangıç noktası).

### Task 1: Hatırlatma penceresi (`reminders.ts`) — 15–16 Ara

**Interfaces:**
- Consumes: `occurrencesBetween`, `isLowStock`, `waterTotalForDay`, `localDay` (mevcut)
- Produces:
  - `Reminder = { key: string; kind: 'med' | 'water' | 'refill' | 'keepalive'; at: Date; medicationId?: string; scheduledAt?: string }`
  - `upcomingReminders(input: { meds: Medication[]; schedules: Schedule[]; logs: DoseLog[]; water: WaterSettings; waterLogs: WaterLog[]; now: Date }, opts?: { limit?: number; horizonDays?: number }): Reminder[]` — varsayılan `limit 60`, `horizonDays 3`; `at`'e göre sıralı; `key` deterministik (`med:{id}:{iso}`, `water:{iso}`, `refill:{id}:{gün}`, `keepalive`).
  - Kural: zaten log'u olan (taken/skipped/missed) doz planlanmaz; `snoozed` log'u varsa doz yerine `snoozedUntil` anı planlanır.

- [ ] **Step 1: Failing testler — `reminders.test.ts`** (TZ Europe/Istanbul, `now = 2026-12-16 07:30`)

```ts
it('med_daily_next_three_days', ...)            // 08:00+20:00, 3 gün → 6 med hatırlatması, ilki 16 Ara 08:00
it('skips_doses_already_logged', ...)            // 08:00 taken → 16 Ara 08:00 yok
it('snoozed_dose_uses_snoozedUntil', ...)        // snoozedUntil 08:10 → at 08:10
it('med_interval_after_midnight', ...)           // 8 saatte bir, anchor 08:00 → 17 Ara 00:00 var
it('water_respects_sleep_window', ...)           // wake 08:00 sleep 23:00, 90 dk → 23:00 sonrası ve 08:00 öncesi yok
it('water_stops_when_goal_reached_today', ...)   // bugün 2000/2000 → bugün su yok, yarın var
it('refill_once_per_day_at_10', ...)             // düşük stok → 16 Ara 10:00 refill, aynı gün ikinci yok
it('limit_60_keeps_meds_first_and_ends_with_keepalive', ...) // 6 ilaç × 4 doz × 3 gün + su → 60 öğe, son öğe keepalive, kesilenler sudur
it('nothing_before_now', ...)
```

- [ ] **Step 2:** `pnpm --filter @ilac/shared test` → FAIL. **Step 3:** Uygula (su: her gün için `wakeTime`'dan `sleepTime`'a `intervalMinutes` adımla; `sleepTime <= wakeTime` ise pencere gece yarısını aşar). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(shared): reminder window`.

### Task 2: Kaçırılan doz + deterministik kimlik (`missed.ts`, `ids.ts`) — 16 Ara

**Interfaces:**
- `doseLogId(medicationId: string, scheduledAtIso: string): string` — `uuid` v5, namespace sabiti `ids.ts` içinde.
- `missedDoses(meds, schedules, logs, now: Date, graceMinutes = 60, lookbackDays = 2): { medicationId: string; scheduledAt: string }[]`

- [ ] **Step 1: Failing testler**

```ts
it('doseLogId_is_stable_and_differs_by_time', ...)
it('marks_dose_older_than_60_min_without_log', ...)  // 08:00 doz, now 09:01 → missed; now 08:59 → yok
it('ignores_logged_and_snoozed_until_future', ...)
it('looks_back_only_two_days', ...)
it('ignores_archived_and_not_started', ...)
```

- [ ] **Step 2–4:** FAIL → uygula → PASS. (Mobil `setDoseStatus`/`logExtraDose` Task 4'te `doseLogId` kullanır.)
- [ ] **Step 5:** Commit `feat(shared): missed doses and deterministic dose ids`.

### Task 3: Bildirim adaptörü (mobil) — 17–18 Ara

**Files:** `src/notifications/setup.ts`, `src/notifications/scheduler.ts`, `app/_layout.tsx`, `app/onboarding.tsx`, `src/i18n/tr.json`, `__tests__/scheduler.test.ts`

**Interfaces:**
- `setupNotifications(): Promise<boolean>` — izin ister (Android 13+ `POST_NOTIFICATIONS`), kanalları (`medication`, `water`) kurar; izin yoksa `false`.
- `rescheduleAll(): Promise<number>` — DB'den okur, `upcomingReminders` ile listeyi alır, `cancelAllScheduledNotificationsAsync` + her öğe için `scheduleNotificationAsync` (tarih tetikleyici, `identifier = reminder.key`); planlanan sayıyı döner. Web'de `0`.
- Bildirime dokununca Bugün ekranı açılır (`router.navigate('/')`).
- Tetikleyiciler: açılışta, `AppState` → `active`, ilaç/plan/doz/su değişiminden 2 sn sonra (debounce, `addDatabaseChangeListener`).

- [ ] **Step 1:** `npx expo install expo-notifications`; kurulu sürümün tiplerinden `scheduleNotificationAsync`, tarih tetikleyicisi, `setNotificationChannelAsync`, `cancelAllScheduledNotificationsAsync` imzalarını doğrula (AGENTS.md: SDK 58 dokümanı).
- [ ] **Step 2: Failing test** — `scheduler.test.ts` (`expo-notifications` mock): `rescheduleAll` önce tümünü iptal eder, sonra `upcomingReminders` sonucunu aynı sırada ve `identifier = key` ile planlar; web'de hiçbir çağrı yapmaz.
- [ ] **Step 3–4:** Uygula → PASS. Onboarding'e "Bildirimlere izin ver" adımı; izin reddedilirse Bugün ekranında kalıcı uyarı bandı (`tr.json`: `notifications.*`).
- [ ] **Step 5 (telefon, kullanıcı):** Expo Go ile: 2 dk sonrası için ilaç ekle, uygulamayı kapat → bildirim gelir. **Gelmezse** EAS development build'e geç (`npx eas-cli@latest build --profile development --platform android`, ücretsiz Expo hesabı; APK'yı telefona kur) ve tekrar dene.
- [ ] **Step 6 (opsiyonel, kesilebilir):** Android bildirim kategorisi `dose`: "Aldım", "10 dk ertele", "Atla" → `setDoseStatus` / snooze. Expo Go'da arka planda çalışmazsa kes.
- [ ] **Step 7:** Commit `feat(mobile): local reminders for doses, water and refills`.

### Task 4: Yerel soft delete + değişiklik takibi (mobil migration) — 19–20 Ara

M1 son gözden geçirme kararı: sync'ten önce zorunlu.

**Interfaces:**
- Tüm tablolara `updated_at TEXT NOT NULL`, `deleted_at TEXT`, `dirty INTEGER NOT NULL DEFAULT 1`; yeni `sync_state(key TEXT PK, value TEXT)`.
- Repolar: her yazma `updatedAt = now, dirty = true`; `clearDoseStatus` ve `deleteWater` → `deletedAt = now` (hard delete yok); tüm `useLiveQuery` sorguları `deletedAt IS NULL`.
- `setDoseStatus` / `logExtraDose` id = `doseLogId(...)`; geri alınmış (tombstone) dozu yeniden işaretlemek `deletedAt = null` yapar.
- Açılışta ve `AppState active`'te: `markMissed()` → `missedDoses(...)` sonuçlarını `status='missed'` olarak yazar (mevcut satırı ezmez).
- DoseCard: `missed` durumunda "Kaçırıldı" etiketi + "Aldım" hâlâ basılabilir (taken missed'i ezer).

- [ ] **Step 1:** `schema.ts` güncelle → `drizzle-kit generate` → `0001_*.sql`. Mevcut satırlar için `updated_at` migration içinde doldurulur.
- [ ] **Step 2: Failing test** — `DoseCard.test.tsx`'e `missed card shows Kaçırıldı and Aldım`.
- [ ] **Step 3–4:** Uygula → PASS. Telefonda/tarayıcıda: doz al → geri al → stok geri gelir; Geçmiş'te "Kaçırıldı" görünür.
- [ ] **Step 5:** `expo export --platform android` + tarayıcıda açılış (migration web'de de çalışır).
- [ ] **Step 6:** Commit `feat(mobile): soft deletes, change tracking and missed doses`.

### Task 5: API senkronizasyon — 21–22 Ara

**Interfaces (shared `sync.ts`, Zod):**
- `SyncTable = 'medications' | 'schedules' | 'doseLogs' | 'waterLogs' | 'waterSettings'`
- `pushBodySchema = { changes: { [table in SyncTable]?: Row[] } }` — satır şemaları shared tiplerinden + `updatedAt`, `deletedAt`; `waterSettings` tek satır (`userId` sunucuda).
- `PullResponse = { cursor: string; changes: { [table in SyncTable]: Row[] } }`
- API: `POST /sync/push` (JwtGuard) → `{ accepted: number; rejected: string[] }`; `GET /sync/pull?since=<iso|boş>` → `PullResponse`.

**Kurallar:**
- Upsert `id` ile; satır başka kullanıcıya aitse reddedilir (`rejected`'a id eklenir).
- DoseLog: gelen `missed`, mevcut `taken`/`skipped`'i ezmez.
- `updatedAt` sunucu saati; `cursor` = cevaptaki en büyük `updatedAt` (yoksa `since`).
- `Decimal` alanlar (`doseAmount`, `stockQuantity`) JSON'da `number`.

- [ ] **Step 1: Failing testler — `sync.e2e-spec.ts`**

```ts
it('push_then_pull_roundtrip_all_tables', ...)
it('push_is_idempotent', ...)
it('pull_since_cursor_returns_only_newer', ...)
it('same_dose_from_two_devices_merges', ...)      // aynı doseLogId iki kez → tek satır
it('missed_never_overwrites_taken', ...)
it('tombstone_propagates', ...)                   // deletedAt'li push → pull'da deletedAt dolu
it('cannot_overwrite_other_users_row', ...)       // A'nın token'ı + B'nin id'si → rejected, B'nin verisi aynı
it('requires_auth', ...)                          // 401
```

- [ ] **Step 2–4:** FAIL → `src/sync/*` uygula → PASS. Swagger'da iki uç belgelenmiş.
- [ ] **Step 5:** Commit `feat(api): sync push/pull with tombstones`.

### Task 6: Mobil senkron istemcisi — 23 Ara

**Interfaces:**
- `api.syncPush(body)`, `api.syncPull(since)` (`client.ts`, `auth: true`).
- `syncNow(): Promise<{ pushed: number; pulled: number }>` — oturum yoksa `{0,0}`; `dirty` satırları gönderir, kabul edilenleri `dirty=false` yapar (gönderimden sonra değişmediyse); `pull` sonuçlarını upsert eder ama yerelde `dirty` olan satırı ezmez; `sync_state.cursor` günceller; sonra `rescheduleAll()`.
- `mergePulled(localDirtyIds: Set<string>, rows): rows` — saf, test edilir.
- Tetikleyiciler: giriş/kayıt sonrası (ilk yükleme), `AppState active`, değişiklikten 5 sn sonra (debounce), Ayarlar'da "Şimdi senkronize et" + "Son senkron: HH:mm".

- [ ] **Step 1: Failing testler — `sync.test.ts`**: `mergePulled` yerel dirty satırı atlar; `apiClient.test.ts`'e push/pull uçları.
- [ ] **Step 2–4:** Uygula → PASS. İki tarayıcı profili (veya tarayıcı + telefon) ile: birinde ilaç ekle → diğerinde giriş yap → ilaç gelir; doz al → diğerinde stok düşer.
- [ ] **Step 5:** Commit `feat(mobile): sync client`.

### Task 7: İstatistik, hesap silme, dışa aktarma — 24 Ara

**Interfaces:**
- shared `adherence(meds, schedules, logs, from: Date, to: Date): { planned: number; taken: number; percent: number | null }` — `[from, min(to, now))` içindeki planlı dozlar, `percent = round(taken/planned*100)`, planlı 0 ise `null`.
- API `GET /stats/adherence?from=YYYY-MM-DD&to=YYYY-MM-DD` → toplam + ilaç bazında `{ medicationId, name, planned, taken, percent }[]`.
- API `DELETE /me` → 204 (cascade hard delete); `GET /me/export` → kullanıcının tüm satırları (pull ile aynı şekil).
- Mobil: Geçmiş ekranının üstünde "Son 7 gün uyum: %X"; Ayarlar'da "Hesabımı sil" (onay → `DELETE /me` → oturum kapanır, yerel veri kalır).

- [ ] **Step 1: Failing testler** — `adherence.test.ts` (`counts_only_past_doses`, `null_when_nothing_planned`, `taken_late_counts`), `stats.e2e-spec.ts`, `me.e2e-spec.ts` (`delete_removes_user_and_all_rows`, `export_contains_only_own_rows`).
- [ ] **Step 2–4:** FAIL → uygula → PASS.
- [ ] **Step 5:** Commit `feat: adherence stats, account deletion and export`.

### Task 8: Canlıya alma — 25 Ara

Hesapları kullanıcı açar (Neon, Render); yapılandırmayı Claude hazırlar.

- [ ] **Step 1 (kullanıcı):** Neon'da AB (Frankfurt) bölgesinde Postgres projesi aç. Render'da GitHub deposuna bağlan.
- [ ] **Step 2:** `render.yaml`: web servisi; build `pnpm install --frozen-lockfile && pnpm --filter @ilac/shared build && pnpm --filter api build && pnpm --filter api exec prisma migrate deploy`; start `node apps/api/dist/main.js`; env `DATABASE_URL` (Neon, gizli), `JWT_SECRET` (Render'da üretilir), `CORS_ORIGINS` (boş); health check `/health`.
- [ ] **Step 3:** Prod'da Swagger kapalı (`NODE_ENV=production` iken `/docs` yok) — e2e testi `docs_hidden_in_production`.
- [ ] **Step 4:** Mobil `.env`: `EXPO_PUBLIC_API_URL=https://<render-adresi>`; telefonda kayıt + senkron (HTTPS olduğu için cleartext sorunu yok).
- [ ] **Step 5:** Commit `chore: render deployment`.

### Task 9: Dokümanlar ve demo — 26 Ara

- [ ] **Step 1:** `docs/veri-modeli.md`: Mermaid `erDiagram` (GitHub'da görünür) + tablo açıklamaları + senkron kuralları.
- [ ] **Step 2:** README: canlı API adresi, Swagger, mimari şema, test sayıları, ekran görüntüleri, kapsam dışı liste.
- [ ] **Step 3:** Maestro akışına bildirim izni + "Kaçırıldı" adımı; demo verisi güncel.
- [ ] **Step 4:** Tam doğrulama: `pnpm build && pnpm typecheck && pnpm test && pnpm --filter api test:e2e`, Android export, tarayıcı demo akışı, telefonda bildirim.
- [ ] **Step 5:** Commit `docs: data model, readme and demo for final`.

### 27–28 Ara: tampon + sunum

Hata düzeltme, sunum provası. **Kayma olursa kesme sırası:** Task 3 Step 6 (bildirim aksiyonları) → Task 7'deki mobil "Hesabımı sil" butonu (API ucu kalır) → Task 9 Step 3 (Maestro) → Task 8 (canlı sunucu yerine yerel demo; Swagger yerelden gösterilir).

---

## Takvim

| Tarih | Görev |
|---|---|
| 15 Ara | Task 0 |
| 15–16 Ara | Task 1, Task 2 |
| 17–18 Ara | Task 3 (+ telefonda bildirim testi) |
| 19–20 Ara | Task 4 |
| 21–22 Ara | Task 5 |
| 23 Ara | Task 6 |
| 24 Ara | Task 7 |
| 25 Ara | Task 8 |
| 26 Ara | Task 9 |
| 27–28 Ara | Tampon, sunum |
