-- ============================================================
-- MIGRATION: Tambah kolom username & kode_operator di profiles
-- Jalankan di: https://supabase.com/dashboard/project/bmlcfclxlsqkmoxiihel/sql/new
-- ============================================================

-- Tambah kolom username dan kode_operator
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS kode_operator TEXT UNIQUE;

-- Index untuk lookup cepat saat login
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_kode_operator ON public.profiles(kode_operator);

-- Update fungsi handle_new_user agar support username & kode_operator dari metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, nama, avatar_initials, username, kode_operator)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'avatar_initials', UPPER(LEFT(COALESCE(NEW.raw_user_meta_data->>'nama', NEW.email), 2))),
    NULLIF(NEW.raw_user_meta_data->>'username', ''),
    NULLIF(NEW.raw_user_meta_data->>'kode_operator', '')
  )
  ON CONFLICT (user_id) DO UPDATE SET
    username = EXCLUDED.username,
    kode_operator = EXCLUDED.kode_operator;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fungsi RPC untuk lookup email by username atau kode_operator (diperlukan login)
CREATE OR REPLACE FUNCTION public.get_email_by_identifier(identifier TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.email
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  WHERE p.username = identifier OR p.kode_operator = identifier
  LIMIT 1;
$$;

-- ============================================================
-- SELESAI
-- ============================================================
