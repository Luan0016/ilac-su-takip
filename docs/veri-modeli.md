# Veri modeli

Aynı tablolar iki yerde yaşar: telefonda **SQLite** (Drizzle, `apps/mobile/src/db/schema.ts`) ve sunucuda **PostgreSQL** (Prisma, `apps/api/prisma/schema.prisma`). Uygulama internetsiz çalışır; giriş yapan kullanıcının verisi senkronizasyonla sunucuya taşınır.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "oturumlar"
    USERS ||--o{ MEDICATIONS : "ilaçları"
    USERS ||--o{ WATER_LOGS : "su kayıtları"
    USERS ||--o| WATER_SETTINGS : "su ayarları"
    MEDICATIONS ||--o{ SCHEDULES : "planları"
    MEDICATIONS ||--o{ DOSE_LOGS : "doz kayıtları"

    USERS {
        uuid id PK
        text email UK
        text password_hash "argon2"
        timestamptz consent_at "KVKK açık rıza"
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        text token_hash UK "sha256"
        timestamptz expires_at
        timestamptz revoked_at
    }
    MEDICATIONS {
        uuid id PK
        uuid user_id FK
        text name
        text form "tablet, şurup, damla..."
        decimal dose_amount "her alımda stoktan düşen"
        text dose_unit
        text start_date "YYYY-MM-DD"
        text end_date "boş = süresiz"
        decimal stock_quantity "son kutu alımındaki miktar"
        timestamptz stock_set_at
        int refill_threshold_days
        timestamptz archived_at
        timestamptz deleted_at
    }
    SCHEDULES {
        uuid id PK
        uuid medication_id FK
        text type "daily | weekdays | interval"
        text_array times "08:00, 20:00"
        int_array weekdays "1=Pzt ... 7=Paz"
        int interval_hours
        text anchor_time
        timestamptz deleted_at
    }
    DOSE_LOGS {
        uuid id PK "UUID v5(ilaç, saat)"
        uuid medication_id FK
        timestamptz scheduled_at "UK ile birlikte"
        text status "taken | skipped | snoozed | missed"
        timestamptz taken_at
        timestamptz snoozed_until
        timestamptz deleted_at
    }
    WATER_LOGS {
        uuid id PK
        int amount_ml
        timestamptz logged_at
        timestamptz deleted_at
    }
    WATER_SETTINGS {
        uuid user_id PK
        int daily_goal_ml
        text wake_time
        text sleep_time
        int interval_minutes
        int_array cup_sizes_ml
    }
```

Her senkronize tabloda ayrıca `created_at` ve `updated_at` vardır (sunucuda `updated_at`'i sunucu yazar). Telefonda bunlara ek olarak `dirty` (henüz gönderilmedi) kolonu ve `sync_state` (imleç, son senkron zamanı) tablosu bulunur.

## Neden böyle

- **Stok tek sayı olarak azaltılmaz, türetilir:** `güncel stok = stock_quantity − Σ dose_amount (status = taken, taken_at > stock_set_at)`. İki cihazda alınan dozlar birleştiğinde stok yanlış düşmez; "Geri al" yalnızca kaydı değiştirir.
- **Doz kimliği deterministik:** `id = UUIDv5(medication_id | scheduled_at)` ve `(medication_id, scheduled_at)` benzersiz. Aynı dozu iki cihaz işaretlerse tek kayıt kalır.
- **Silme = işaretleme (`deleted_at`):** Geri alınan doz veya silinen su kaydı başka cihazlara da "silindi" olarak gider ve geri gelmez. Hesap silme tek istisna: sunucuda kullanıcı ve tüm satırları kalıcı silinir (cascade).
- **Saatler duvar saati:** "08:00" her gün yerel 08:00'dir; sunucu bu yüzden `TZ=Europe/Istanbul` ile çalışır.

## Senkronizasyon kuralları

| Kural | Nerede |
|---|---|
| `POST /sync/push`: yalnız `dirty` satırlar, 200'lük parçalar halinde | `apps/mobile/src/sync/sync.ts` |
| Başka kullanıcıya ait satır veya ilaç → reddedilir | `apps/api/src/sync/sync.service.ts` |
| Otomatik `missed`, kullanıcının `taken`/`skipped` kararını ezmez | sunucu ve telefon |
| `GET /sync/pull?since=<imleç>`: sunucu saatine göre değişenler | `sync.service.ts` |
| Çekilen satır, telefonda henüz gönderilmemiş bir değişikliği ezmez | `apps/mobile/src/sync/wire.ts` |
