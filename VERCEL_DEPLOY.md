# Deploy ke Vercel

Proyek ini memakai Laravel 13, React/Inertia, dan PostgreSQL Neon. Deploy menggunakan PHP runtime Vercel tanpa Docker.

## Sebelum deploy

1. Pastikan Neon database sudah terbuat dan terhubung ke project Vercel.
2. Root Directory tetap `./`. Biarkan Build Command dan Install Command kosong di dashboard karena sudah diatur oleh `vercel.json`.
3. Jangan commit credential database. Neon akan menyuntikkan variabel database ke environment Vercel.

## Environment variables

Isi variabel berikut melalui **Settings → Environment Variables** atau gunakan **Import .env**:

| Variable | Nilai |
| --- | --- |
| `APP_NAME` | `Afdal Habibur Rahman` |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | Domain Vercel, misalnya `https://nama-proyek.vercel.app` |
| `APP_KEY` | Kunci baru dari `php artisan key:generate --show` |
| `DB_CONNECTION` | `pgsql` |
| `DB_URL` | Gunakan Neon `DATABASE_URL` yang baru setelah password di-reset |
| `DB_SSLMODE` | `require` |
| `SESSION_DRIVER` | `database` |
| `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION` | `sync` |
| `LOG_CHANNEL` | `stderr` |
| `INERTIA_SSR_ENABLED` | `false` |

Gunakan connection string dengan PgBouncer yang diberi label **Recommended for most uses** untuk request serverless. Jangan commit atau membagikan string yang berisi password.

## Database

Jalankan migrasi PostgreSQL melalui lingkungan lokal yang sudah memiliki `DB_URL` Neon:

```sh
php artisan migrate --force
```

Untuk admin awal dan proyek contoh:

```sh
php artisan db:seed --force
```

Set `ADMIN_PASSWORD` terlebih dahulu sebagai environment variable sebelum seeding. Jangan jalankan migrasi atau seeder pada startup.

## Deploy

`vercel.json` menjalankan `npm ci && npm run build` dan memasang dependency Composer sebelum deploy. Kode PHP masuk melalui `api/index.php`, lalu semua request diteruskan ke Laravel.

Setelah deploy, uji `/health` dan login admin. Jangan menganggap penyimpanan lokal sebagai permanen.

## Catatan

- PostgreSQL Neon menampung data, session, dan cache.
- Gunakan `POSTGRES_URL` atau `DATABASE_URL` sebagai `DB_URL`; driver Laravel akan mengenali connection string PostgreSQL.
- Queue `sync` hanya aman untuk pekerjaan sederhana; queue async memerlukan worker terpisah.
- Inertia SSR dimatikan untuk deployment awal.