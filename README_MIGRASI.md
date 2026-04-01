# 🚀 Panduan Migrasi ke Supabase Baru

**Project baru:** `bmlcfclxlsqkmoxiihel`  
**URL:** `https://bmlcfclxlsqkmoxiihel.supabase.co`

---

## Langkah 1 — Jalankan SQL Migration

1. Buka [Supabase SQL Editor](https://supabase.com/dashboard/project/bmlcfclxlsqkmoxiihel/sql/new)
2. Copy-paste seluruh isi file **`MIGRATION_SUPABASE.sql`**
3. Klik **Run** → tunggu sampai semua berhasil (tidak ada error merah)

---

## Langkah 2 — Deploy Edge Function `create-user`

Edge function ini dibutuhkan untuk Admin membuat user baru.

### Cara deploy via Supabase CLI:

```bash
# Install Supabase CLI jika belum ada
npm install -g supabase

# Login
supabase login

# Link ke project baru
supabase link --project-ref bmlcfclxlsqkmoxiihel

# Deploy function
supabase functions deploy create-user
```

### Atau via Supabase Dashboard (manual):

1. Buka [Edge Functions](https://supabase.com/dashboard/project/bmlcfclxlsqkmoxiihel/functions)
2. Klik **New Function** → nama: `create-user`
3. Copy-paste isi dari `supabase/functions/create-user/index.ts`
4. Klik **Deploy**

---

## Langkah 3 — Update File Kode Aplikasi

File-file ini **sudah diupdate otomatis** dalam folder migrated ini:

| File | Perubahan |
|------|-----------|
| `.env` | Project ID, URL, dan Anon Key baru |
| `src/integrations/supabase/client.ts` | URL dan key baru (hardcoded) |
| `supabase/config.toml` | Project ID baru |

---

## Langkah 4 — Buat Admin User Pertama

Setelah migration SQL berhasil, buat user admin pertama:

1. Buka [Authentication → Users](https://supabase.com/dashboard/project/bmlcfclxlsqkmoxiihel/auth/users)
2. Klik **Add user** → **Create new user**
3. Isi email & password
4. Klik **Create user** → catat **User UID** yang muncul

Kemudian assign role admin via SQL Editor:

```sql
-- Ganti 'USER_UID_DISINI' dengan UID user yang baru dibuat
INSERT INTO public.user_roles (user_id, role)
VALUES ('USER_UID_DISINI', 'admin');

-- Update nama di profile (opsional)
UPDATE public.profiles
SET nama = 'Nama Admin', departemen = 'IT'
WHERE user_id = 'USER_UID_DISINI';
```

---

## Langkah 5 — Jalankan Aplikasi

```bash
# Install dependencies (jika belum)
npm install

# Jalankan dev server
npm run dev
```

Akses di `http://localhost:5173` → login dengan user admin yang sudah dibuat.

---

## ✅ Checklist Migrasi

- [ ] SQL migration berhasil dijalankan (tidak ada error)
- [ ] Edge function `create-user` berhasil deploy
- [ ] User admin pertama berhasil dibuat
- [ ] Login berhasil di aplikasi
- [ ] Dashboard menampilkan data dengan benar

---

## 🔑 Credentials Baru

```
Project ID : bmlcfclxlsqkmoxiihel
URL        : https://bmlcfclxlsqkmoxiihel.supabase.co
Anon Key   : eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> ⚠️ **Jangan share Service Role Key** — hanya dipakai di Edge Function (otomatis tersedia via `SUPABASE_SERVICE_ROLE_KEY` environment variable di Supabase).
