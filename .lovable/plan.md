## Uang Kas Kita — Full-Stack Implementation Plan

### Ringkasan

Mengkonversi aplikasi HTML statis "Uang Kas Kita" menjadi aplikasi React + Supabase yang fungsional penuh, dengan sistem login sederhana, peran Admin & Anggota, dan data real-time dari database.

---

### 1. Setup Database (Supabase)

Membuat tabel-tabel berikut:

- **profiles** — data anggota (nama, departemen, avatar_initials, linked to auth.users)
- **user_roles** — peran user (admin / anggota), terpisah dari profiles
- **transactions** — transaksi kas masuk/keluar (jumlah, kategori, deskripsi, tanggal, created_by)
- **iuran** — iuran bulanan per anggota (user_id, bulan, tahun, nominal, status: lunas/pending/belum)
- **pinjaman** — data pinjaman (user_id, jumlah, sisa, tanggal mulai, status: aktif/lunas)
- **cicilan** — riwayat cicilan pinjaman (pinjaman_id, jumlah, tanggal)

RLS policies:

- Admin bisa CRUD semua data
- Anggota hanya bisa baca data sendiri dan data kas umum
- Anggota bisa konfirmasi pembayaran iuran sendiri

### 2. Konversi UI ke React Components

Membangun ulang seluruh UI dari HTML ke komponen React dengan desain yang sama persis (dark theme, warna orange, font Fredoka):

- **LoginPage** — form login sederhana (username/password)
- **DashboardPage** — saldo, statistik, chart arus kas, aktivitas terbaru
- **KasPage** — daftar transaksi dengan filter (semua/masuk/keluar/iuran/pinjaman), admin bisa tambah transaksi
- **IuranPage** — progress iuran bulan ini, daftar anggota dengan status, admin bisa verifikasi pembayaran
- **PinjamanPage** — ringkasan pinjaman, daftar peminjam dengan progress cicilan, admin bisa tambah pinjaman
- **ProfilePage** — info profil, pengaturan, ringkasan personal, logout
- **BottomNavigation** — navigasi bawah 5 tab
- **Modals** — konfirmasi iuran, verifikasi pembayaran (admin)

### 3. Autentikasi & Peran

- Login sederhana menggunakan Supabase Auth (email sebagai identifier internal, password)
- Admin mendaftarkan anggota (create user)
- Role check via `has_role()` security definer function
- Admin: akses penuh (CRUD transaksi, verifikasi iuran, kelola pinjaman, tambah anggota)
- Anggota: lihat dashboard, lihat kas, konfirmasi iuran sendiri, lihat status pinjaman sendiri

### 4. Fitur Fungsional

- **Dashboard**: Data real-time dari database — saldo dihitung dari total transaksi, statistik iuran & pinjaman
- **Kas**: CRUD transaksi (admin), filter & list dari database
- **Iuran**: Anggota konfirmasi bayar → status jadi "pending" → Admin verifikasi → status jadi "lunas"
- **Pinjaman**: Admin buat pinjaman baru, catat cicilan, progress otomatis dihitung
- **Toast notifications** untuk feedback aksi

### 5. Desain

- Mempertahankan dark theme dengan warna orange brand yang sama
- Mobile-first layout (tanpa phone frame, langsung responsive)
- Font Fredoka
- Animasi transisi halus sesuai design asli