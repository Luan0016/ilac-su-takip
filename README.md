# İlaç ve Su Takip

İlaç hatırlatma, doz ve stok takibi, su içme takibi yapan mobil uygulama. Bitirme projesi.

| Bugün | İlaç ekle | Su | Ayarlar | Açık tema |
|---|---|---|---|---|
| ![Bugün](docs/ekranlar/bugun.jpg) | ![İlaç ekle](docs/ekranlar/ilac-ekle.jpg) | ![Su](docs/ekranlar/su.jpg) | ![Ayarlar](docs/ekranlar/ayarlar.jpg) | ![Açık tema](docs/ekranlar/bugun-acik.jpg) |

- **Mobil:** React Native (Expo SDK 58, expo-router), yerel SQLite (expo-sqlite + Drizzle) — internetsiz tam çalışır.
- **Backend:** NestJS 12 + Prisma 7 + PostgreSQL 16 — kayıt/giriş (JWT + dönen refresh token), Swagger.
- **Ortak paket:** `@ilac/shared` — Zod şemaları ve test edilen iş mantığı (plan → doz saatleri, türetilmiş stok, kalan gün).

Tasarım: [docs/superpowers/specs/2026-11-18-ilac-su-takip-design.md](docs/superpowers/specs/2026-11-18-ilac-su-takip-design.md)

## Mimari

```
apps/mobile ──(Expo, SQLite, offline)──┐
                                        ├── packages/shared (Zod + hesaplama)
apps/api ──(NestJS, Prisma)─────────────┘
   └── PostgreSQL (docker compose)
```

## Kurulum

Gerekenler: Node 22+, pnpm 10, Docker Desktop, Android telefonda **Expo Go**.

```bash
pnpm install
docker compose up -d
cp apps/api/.env.example apps/api/.env
pnpm --filter @ilac/shared build
pnpm --filter api exec prisma migrate deploy
pnpm --filter api start:dev
```

API: http://localhost:3000 · Swagger: http://localhost:3000/docs · Sağlık: http://localhost:3000/health

Mobil (telefon ve bilgisayar aynı Wi‑Fi ağında olmalı):

```bash
cp apps/mobile/.env.example apps/mobile/.env   # EXPO_PUBLIC_API_URL'yi bilgisayarın yerel IP'si yap
pnpm --filter mobile start
```

Çıkan QR kodu Expo Go ile okut.

**Bilgisayarda (tarayıcıda) denemek için** telefon gerekmez: API çalışırken `apps/mobile` içinde `npx expo start --web` çalıştır ve http://localhost:8081 adresini aç (Chrome'da F12 → Ctrl+Shift+M ile telefon görünümü). API'nin `.env` dosyasında `CORS_ORIGINS=http://localhost:8081` olmalı. Tarayıcıda sayfa yenilenince oturum kapanır (token tarayıcıda saklanmaz); ilaç ve su kayıtları kalır. Ayarlar → "Demo verisi yükle" (yalnızca geliştirme modunda) örnek ilaçları ekler.

## Testler

```bash
pnpm test                         # shared (Vitest) + mobil (Jest)
pnpm --filter api test:e2e        # API uçtan uca (Postgres çalışıyor olmalı; ilac_test veritabanını kullanır)
pnpm typecheck
```

Güncel sayılar: ortak paket 68, API uçtan uca 27, mobil 30 test. GitHub Actions her PR'da hepsini çalıştırır.

Demo akışı (Maestro, development build gerekir):

```bash
cd apps/mobile && npx expo run:android
maestro test apps/mobile/.maestro/demo-flow.yaml
```

## Özellikler

**İlaç**
- Adımlı form (bilgiler → plan → stok): ikonlu form seçimi, −/+ doz, birim seçimi.
- Planlar: her gün, belirli günler, X saatte bir. Saat ve tarihler yazılmaz, seçilir (Android saat/tarih seçicisi).
- Bugün ekranında tek dokunuşla "aldım", "atla", "geri al". Gecikmiş doz "gecikti", 60 dakika geçince "Kaçırıldı" olur.
- Türetilmiş stok, kalan gün rozeti, düşük stok uyarısı, "Kutu aldım", ekstra doz, arşivleme.

**Su**
- İlerleme halkası, bardak butonları ve özel miktar. Günün kayıtları (basılı tutunca silinir).
- Su ayarları: günlük hedef, uyanma ve uyku saati, hatırlatma aralığı, bardak boyutları.

**Hatırlatmalar** (yerel, internet gerekmez)
- İlaç saatleri, su ve reçete yenileme için bildirim.
- En fazla 60 planlı bildirim, 3 gün ileri. Uygulama açıldıkça ve veri değiştikçe yeniden kurulur.

**Geçmiş:** son 14 günün doz ve su kayıtları, son 7 gün uyum yüzdesi (`GET /stats/adherence`).

**Hesap (isteğe bağlı)**
- Kayıt ve giriş (KVKK açık rıza onayı).
- Cihazlar arası senkronizasyon (`/sync/push`, `/sync/pull`).
- Verilerimi dışa aktar (`GET /me/export`): telefonda paylaşım menüsü, tarayıcıda JSON dosyası.
- Hesabımı sil (`DELETE /me`).

**Görünüm:** koyu ve açık tema, Türkçe ve İngilizce. İkisi de Ayarlar'dan seçilir ve cihazda hatırlanır.

Veri modeli ve senkronizasyon kuralları: [docs/veri-modeli.md](docs/veri-modeli.md)

**Canlıya alma (Render + Neon):** Neon'da AB (Frankfurt) bölgesinde bir Postgres oluştur → Render'da "New Blueprint" ile bu depoyu seç (`render.yaml`) → `DATABASE_URL` olarak Neon bağlantı adresini gir. Swagger yalnızca geliştirme ortamında açıktır.

**Bilinen sınırlar:**
- Bildirimler uygulama tamamen kapalıyken de gelir (Samsung Android, Expo Go ile denendi). Kurulan uygulamada Android 14+ için "Alarm iznini aç" düğmesiyle alarm izni verilmelidir; verilmezse hatırlatmalar gecikebilir. Ayarlar'dan "Durmaya zorla" yapılırsa Android planlı bildirimleri siler; uygulama tekrar açılınca yeniden kurulur.
- Tarayıcı sürümü yalnızca demo içindir: bildirim yoktur, oturum sayfa yenilenince kapanır.

**Kapsam dışı (mezuniyet sonrası):**
- Geçmiş grafikleri
- Bildirimden "Aldım/Ertele"
- Yerel veritabanı şifreleme (SQLCipher)
- Cihaz diline göre otomatik dil
- iOS testi ve mağaza yayını

> Bu uygulama tıbbi tavsiye vermez.
