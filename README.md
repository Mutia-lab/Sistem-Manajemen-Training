# Agent Training & Workforce Monitoring System

Internal Enterprise Web Application for complete Agent Lifecycle management, Training Intake, Manpower Gap Monitoring, Tandem Allocation, and Daily Attendance.

Aplikasi ini dibangun sesuai dengan spesifikasi teknis pada **`PRD.md`** menggunakan:
- **Frontend & Server Actions:** Next.js 15 (App Router, TypeScript strict mode)
- **Database & Auth:** Supabase PostgreSQL (`https://ncxfqjatmuqjxnogzpom.supabase.co`)
- **Styling & UI:** Tailwind CSS dengan Design Palette **Soft Pink (`#EEC0C8`) & White (`#FFFFFF`)**
- **Charts:** Recharts (KPI Headcount, Fulfillment Bar Chart, Training Pipeline Donut)
- **Excel Handling:** SheetJS (`xlsx`) untuk template download, preview validasi, dan bulk import
- **Auditing & Realtime:** Supabase Realtime & Audit Activity Logs

---

## 🚀 Panduan Setup & Menjalankan Aplikasi

### 1. Eksekusi Skrip Database di Supabase
Buka dashboard project Supabase Anda:
🔗 **[Supabase Project Dashboard](https://supabase.com/dashboard/project/ncxfqjatmuqjxnogzpom/sql)**

1. Masuk ke menu **SQL Editor**.
2. Salin isi file:
   - [`supabase/migrations/20261115000000_init_schema.sql`](file:///c:/Users/User/Documents/1.%20Project/management_training/supabase/migrations/20261115000000_init_schema.sql)
3. Klik **Run** untuk membuat semua tabel (`profiles`, `training_batches`, `agents`, `agent_training_history`, `teams`, `agent_team_assignments`, `attendance`, `manpower_targets`, `notifications`, `activity_logs`), stored procedures, triggers, views, dan RLS policies.
4. *(Opsional)* Salin dan jalankan isi file:
   - [`supabase/seed.sql`](file:///c:/Users/User/Documents/1.%20Project/management_training/supabase/seed.sql) untuk data pengujian awal (Teams, Manpower Targets, Batches, Agents).

### 2. Membuat Akun Admin Pertama
Di Supabase Dashboard:
1. Buka menu **Authentication** > **Users**.
2. Klik **Add User** > **Create User**.
3. Masukkan Email (contoh: `admin@company.com`) dan Password pilihan Anda.
4. Centang **Auto Confirm User** agar email langsung terverifikasi.
5. Akun tersebut otomatis memiliki role `admin` di tabel `profiles` via trigger PostgreSQL.

### 3. Menjalankan Aplikasi Lokal
Buka terminal PowerShell pada direktori project:
```powershell
$env:PATH = "C:\Program Files\nodejs;C:\Users\User\AppData\Roaming\npm;$env:PATH"
npm run dev
```
Buka browser pada: **`http://localhost:3000`**

---

## 📋 Fitur yang Telah Diimplementasikan Sesuai PRD

### 1. Autentikasi & Keamanan (Admin Only)
- [x] Login email & password via Supabase Auth (`/login`).
- [x] Lupa password & reset password (`/forgot-password`).
- [x] Proteksi rute otomatis via Next.js Middleware (`src/middleware.ts`).
- [x] Row Level Security (RLS) pada seluruh 10 tabel database.

### 2. Operational Dashboard (`/dashboard`)
- [x] 7 Kartu KPI Utama:
  - *In Training*, *Active Operational*, *Awaiting Tandem*, *Target Headcount*, *Manpower Shortage (Minus HC)*, *Present Today*, *Attendance Rate*.
- [x] Visualisasi Recharts:
  - Grafik Batang Pemenuhan Headcount per Tim (Target vs Actual vs Shortage).
  - Donut Chart Distribusi Status Pipeline Pelatihan.
- [x] Supabase Realtime synchronization untuk data operasional terkini.

### 3. Manajemen Pelatihan (`/training/batches` & `/training/agents`)
- [x] Pembuatan batch pelatihan dengan penegakan durasi **1 s/d 14 hari kalender**.
- [x] Perhitungan tanggal selesai otomatis dan inklusif: `end_date = start_date + duration_days - 1`.
- [x] Roster agent per batch dan evaluasi hasil akhir (`passed`, `failed`, `repeat_batch`, `resigned`).
- [x] Master data agent dengan Employee ID unik.
- [x] **Bulk Excel Import**: Download template `.xlsx`, preview validasi baris, deteksi duplikat, dan commit data.
- [x] Timeline riwayat pelatihan dan tandem per agent (`/training/agents/[id]`).

### 4. Manajemen Tenaga Kerja (`/workforce/teams`, `/assignments`, `/allocation`)
- [x] Master tim operasional dan riwayat target headcount (*effective-dated history*).
- [x] Rumus kalkulasi otomatis:
  - `Actual HC`: Jumlah agent aktif yang ditugaskan.
  - `Minus HC`: `max(Target HC - Actual HC, 0)`.
  - `Over Capacity`: `max(Actual HC - Target HC, 0)`.
  - `Fulfillment`: `(Actual HC / Target HC) * 100` (handling nol target aman).
- [x] **Alokasi Cerdas (Allocation Planning)**: Rekomendasi penempatan agent lulus ke tim dengan shortage prioritas tinggi sebelum dikonfirmasi admin.
- [x] Riwayat mutasi/transfer tim secara transaksional.

### 5. Absensi Harian (`/workforce/attendance`)
- [x] Pencatatan absensi harian per tim & tanggal (`present`, `late`, `absent`, `sick`, `leave`, `permission`, `off_day`, `holiday`).
- [x] Tombol cepat tandai semua (*Mark all present / off day*).
- [x] Indikator agent yang belum diabsen (*missing attendance*).
- [x] Rumus rate kehadiran dengan denominator yang mengecualikan *off day* dan *holiday*.

### 6. Laporan & Ekspor (`/reports`)
- [x] Laporan Pelatihan (`/reports/training`) + Ekspor Excel.
- [x] Laporan Absensi (`/reports/attendance`) + Ekspor Excel.
- [x] Laporan Kesenjangan Manpower (`/reports/manpower`) + Ekspor Excel.

### 7. Notifikasi & Audit Log (`/notifications`, `/settings/activity-logs`)
- [x] Notifikasi masa batch berakhir dan kesenjangan manpower.
- [x] Audit trail aktivitas admin yang bersifat append-only.
