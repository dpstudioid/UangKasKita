-- ============================================================
-- MIGRATION SCRIPT: Uang Kas Kita → Supabase bmlcfclxlsqkmoxiihel
-- Jalankan script ini di Supabase SQL Editor project baru kamu
-- URL: https://supabase.com/dashboard/project/bmlcfclxlsqkmoxiihel/sql/new
-- ============================================================

-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'anggota');

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ==================== PROFILES ====================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  departemen TEXT DEFAULT '',
  avatar_initials TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== USER ROLES ====================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role check
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- ==================== TRANSACTIONS ====================
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipe TEXT NOT NULL CHECK (tipe IN ('masuk', 'keluar')),
  jumlah BIGINT NOT NULL,
  kategori TEXT NOT NULL DEFAULT 'Lainnya',
  deskripsi TEXT DEFAULT '',
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- ==================== IURAN ====================
CREATE TABLE public.iuran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  bulan INT NOT NULL CHECK (bulan BETWEEN 1 AND 12),
  tahun INT NOT NULL,
  nominal BIGINT NOT NULL DEFAULT 150000,
  status TEXT NOT NULL DEFAULT 'belum' CHECK (status IN ('belum', 'pending', 'lunas')),
  confirmed_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, bulan, tahun)
);
ALTER TABLE public.iuran ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_iuran_updated_at BEFORE UPDATE ON public.iuran FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== PINJAMAN ====================
CREATE TABLE public.pinjaman (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  jumlah BIGINT NOT NULL,
  sisa BIGINT NOT NULL,
  tanggal_mulai DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'lunas')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pinjaman ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_pinjaman_updated_at BEFORE UPDATE ON public.pinjaman FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== CICILAN ====================
CREATE TABLE public.cicilan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pinjaman_id UUID REFERENCES public.pinjaman(id) ON DELETE CASCADE NOT NULL,
  jumlah BIGINT NOT NULL,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.cicilan ENABLE ROW LEVEL SECURITY;

-- ==================== RLS POLICIES ====================

-- Profiles
CREATE POLICY "Anyone can read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can insert profiles" ON public.profiles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can delete profiles" ON public.profiles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- User roles
CREATE POLICY "Anyone can read roles" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Transactions
CREATE POLICY "Anyone can read transactions" ON public.transactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert transactions" ON public.transactions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can update transactions" ON public.transactions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can delete transactions" ON public.transactions FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Iuran
CREATE POLICY "Anyone can read iuran" ON public.iuran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert iuran" ON public.iuran FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can update iuran" ON public.iuran FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "User can update own iuran" ON public.iuran FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can delete iuran" ON public.iuran FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Pinjaman
CREATE POLICY "Anyone can read pinjaman" ON public.pinjaman FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert pinjaman" ON public.pinjaman FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can update pinjaman" ON public.pinjaman FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can delete pinjaman" ON public.pinjaman FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Cicilan
CREATE POLICY "Anyone can read cicilan" ON public.cicilan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert cicilan" ON public.cicilan FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can delete cicilan" ON public.cicilan FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ==================== AUTO-CREATE PROFILE ON SIGNUP ====================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, nama, avatar_initials)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'avatar_initials', UPPER(LEFT(COALESCE(NEW.raw_user_meta_data->>'nama', NEW.email), 2)))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- SELESAI! Semua tabel, RLS, dan fungsi sudah dibuat.
-- Langkah selanjutnya: Deploy Edge Function create-user
-- (lihat README_MIGRASI.md)
-- ============================================================
