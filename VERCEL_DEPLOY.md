# Deploy ke Vercel

Proyek ini memakai Laravel 13, React/Inertia, PostgreSQL, dan FrankenPHP dalam Container Function Vercel.

## Sebelum deploy

1. Import repository ini ke Vercel dan gunakan root directory proyek (folder yang berisi `vercel.json`). Pilih preset **Container** jika Vercel tidak mendeteksinya otomatis.
2. Sediakan PostgreSQL managed yang dapat diakses dari Vercel. Gunakan URL koneksi/pooling provider bila tersedia dan pastikan mendukung SSL.
3. Siapkan object storage S3-compatible (misalnya Cloudflare R2 atau AWS S3) untuk foto, avatar, dan CV. Filesystem container Vercel tidak persisten.
4. Tambahkan environment variables berikut di Vercel untuk Production dan Preview sesuai kebutuhan:

| Variable | Nilai |
| --- | --- |
| `APP_KEY` | Kunci unik dan stabil, dibuat sekali dengan `php artisan key:generate --show` |
| `APP_URL` | URL domain production, misalnya `https://domain-anda.com` |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `DB_CONNECTION` | `pgsql` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Kredensial PostgreSQL managed |
| `DB_SSLMODE` | `require` jika diwajibkan oleh penyedia database |
| `SESSION_DRIVER` | `database` |
| `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION` | `database` (aplikasi saat ini tidak menjalankan worker di Vercel) |
| `LOG_CHANNEL` | `stderr` |
| `PUBLIC_DISK_DRIVER` | `s3` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Kredensial object storage dengan hak akses bucket yang diperlukan |
| `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_URL` | Pengaturan bucket dan endpoint publik/CDN provider |
| `AWS_VISIBILITY` | Biasanya `public`; untuk Cloudflare R2 gunakan `private` dan aktifkan akses publik/CDN pada bucket |
| `AWS_USE_PATH_STYLE_ENDPOINT` | `true` untuk provider yang memerlukannya, selain itu `false` |
| `INERTIA_SSR_ENABLED` | `false` |

Jangan commit `.env` atau menaruh nilai rahasia di `vercel.json`. `AWS_URL` harus URL publik/CDN bucket agar gambar dapat dimuat; bucket harus menyediakan akses baca publik atau dikonfigurasi melalui CDN.

## Database release

Jalankan migrasi **sekali** terhadap database production sebelum menerima traffic (dari lingkungan rilis/CI yang memiliki akses database):

```sh
php artisan migrate --force
```

Untuk mengisi admin awal dan contoh proyek, set `ADMIN_PASSWORD` sebagai secret sementara lalu jalankan `php artisan db:seed --force` satu kali. Jangan jalankan seed berulang tanpa memeriksa data yang sudah ada.

## Deploy

Build Docker lokal memerlukan Docker daemon. Setelah variabel Vercel dan layanan eksternal siap, deploy dengan Vercel CLI atau integrasi Git Vercel. File `Dockerfile` membangun dependency Composer dan asset Vite; migrasi database sengaja tidak berjalan saat build/startup.

Setelah deploy, uji halaman utama, `/health`, login admin, unggah file, dan unduh CV. Upload lama yang tersimpan di `storage/app/public` lokal tidak ikut terdeploy; salin ke bucket dan perbarui/path-kan data bila perlu.

## Catatan operasional

- PostgreSQL menampung data, session, dan cache. Migrasi tabel `sessions`, `cache`, serta `cache_locks` harus sudah dijalankan.
- File upload harus berada di object storage. Mode lokal hanya untuk development.
- Queue disetel `database`, tetapi tidak ada worker otomatis dalam HTTP container. Pekerjaan async memerlukan worker/queue service tersendiri.
- Inertia SSR dimatikan untuk deployment awal; rendering browser-side tetap berfungsi.