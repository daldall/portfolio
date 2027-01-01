# Deploy ke Vercel

Proyek ini memakai Laravel 13, React/Inertia, dan MySQL. Deploy menggunakan PHP runtime Vercel tanpa Docker.

## Sebelum deploy

1. Import repository ke Vercel dan pilih preset **Other** atau **Laravel/PHP** bila tersedia.
2. Root Directory tetap `./`. Biarkan Build Command dan Install Command kosong di dashboard karena sudah diatur oleh `vercel.json`.
3. Buat database MySQL managed yang dapat diakses dari Vercel, misalnya PlanetScale, TiDB, Railway, atau penyedia yang menyediakan connection URL.
4. Gunakan object storage S3-compatible untuk upload agar file tidak hilang saat fungsi serverless berganti/restart.

## Environment variables

Isi variabel berikut melalui **Settings → Environment Variables** atau gunakan **Import .env**:

| Variable | Nilai |
| --- | --- |
| `APP_NAME` | `Afdal Habibur Rahman` |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | Domain Vercel, misalnya `https://nama-proyek.vercel.app` |
| `APP_KEY` | Kunci baru dari `php artisan key:generate --show` |
| `DB_CONNECTION` | `mysql` |
| `DB_URL` | Connection URL MySQL managed |
| `SESSION_DRIVER` | `database` |
| `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION` | `sync` |
| `LOG_CHANNEL` | `stderr` |
| `INERTIA_SSR_ENABLED` | `false` |

Untuk upload persisten, tambahkan `PUBLIC_DISK_DRIVER=s3` dan variabel `AWS_*`. Untuk deployment awal yang belum memakai storage eksternal, tetap gunakan `PUBLIC_DISK_DRIVER=local`, tetapi upload belum aman sebagai penyimpanan permanen.

## Database

Jalankan migrasi MySQL dari komputer atau job rilis yang memiliki akses database:

```sh
php artisan migrate --force
```

Untuk admin awal dan proyek contoh:

```sh
ADMIN_PASSWORD='password-admin-yang-kuat' php artisan db:seed --force
```

Jangan jalankan migrasi atau seeder pada startup. Jalankan hanya sekali atau lewat release step.

## Deploy

`vercel.json` menjalankan `npm ci && npm run build` dan memasang dependency Composer sebelum deploy. Kode PHP masuk melalui `api/index.php`, lalu semua request diteruskan ke Laravel.

Setelah deploy, uji `/health` dan login admin. Jangan menganggap penyimpanan lokal sebagai permanen.

## Catatan

- Runtime PHP Vercel untuk konfigurasi ini adalah runtime komunitas, bukan runtime resmi Vercel; jika build runtime dinonaktifkan atau terjadi error kompatibilitas, gunakan Container/FrankenPHP sebagai alternatif.
- MySQL menampung data, session, dan cache.
- Queue `sync` hanya aman untuk pekerjaan sederhana; queue async memerlukan worker terpisah.
- Inertia SSR dimatikan untuk deployment awal.