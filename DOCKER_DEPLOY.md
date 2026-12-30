# Panduan Migrasi & Menjalankan Aplikasi di Server Docker (`192.168.200.8`)

## 1. Persiapan File Environment di Server
Di folder project pada server `192.168.200.8`, salin `.env.docker.example` menjadi `.env.docker`:

```bash
cp .env.docker.example .env.docker
```

Lalu isi nilai `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sesuai `.env.local` Anda, serta pastikan:
```env
NEXT_PUBLIC_APP_URL=http://192.168.200.8:3000
```

> **Catatan:** Jika ingin diakses langsung lewat `http://192.168.200.8` (port `80` tanpa `:3000`), ubah `ports` di `docker-compose.yml` menjadi `"80:3000"` dan `NEXT_PUBLIC_APP_URL=http://192.168.200.8`.

## 2. Migrasi Database Supabase
Pastikan seluruh file migrasi di folder `supabase/migrations/` (urut dari `20261115000000_init_schema.sql` hingga `20261228000000_add_assets_tables.sql`) sudah dijalankan di **Supabase SQL Editor**.

## 3. Build & Jalankan Container Docker
Jalankan perintah berikut di server:

```bash
docker compose --env-file .env.docker up -d --build
```

Untuk melihat status & log container:
```bash
docker compose ps
docker compose logs -f web
```

Aplikasi dapat diakses melalui browser di:
- **http://192.168.200.8:3000**

## 4. Update Aplikasi di Kemudian Hari
```bash
git pull origin main
docker compose --env-file .env.docker up -d --build
```
