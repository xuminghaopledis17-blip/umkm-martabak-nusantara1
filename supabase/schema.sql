-- Skema Database Supabase untuk UMKM Martabak Nusantara
-- Jalankan script ini di SQL Editor dashboard Supabase Anda jika ingin menyinkronkan data ke cloud.
-- Jika Supabase belum dikonfigurasi, aplikasi tetap berjalan lancar menggunakan localStorage otomatis.

CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  store_name TEXT NOT NULL DEFAULT 'UMKM Martabak Nusantara',
  tagline TEXT NOT NULL DEFAULT 'Hangat, Legit & Renyah Setiap Malam',
  address TEXT NOT NULL DEFAULT 'Jl. Merdeka Raya No. 88, Kota Bandung',
  phone TEXT NOT NULL DEFAULT '0812-3456-7890',
  cashier_name TEXT NOT NULL DEFAULT 'Kasir Utama',
  default_opening_cash NUMERIC NOT NULL DEFAULT 300000,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Martabak Manis', 'Martabak Telur', 'Topping & Minuman')),
  price NUMERIC NOT NULL DEFAULT 0,
  hpp NUMERIC NOT NULL DEFAULT 0,
  badge TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  invoice_no TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  customer_name TEXT NOT NULL DEFAULT 'Pelanggan Umum',
  payment_method TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  discount NUMERIC NOT NULL DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  paid_amount NUMERIC NOT NULL DEFAULT 0,
  change_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Selesai' CHECK (status IN ('Selesai', 'Dibatalkan')),
  cashier TEXT NOT NULL DEFAULT 'Kasir Utama'
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(date DESC);

CREATE TABLE IF NOT EXISTS public.expenses (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Tunai',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date DESC);

CREATE TABLE IF NOT EXISTS public.daily_closings (
  date TEXT PRIMARY KEY,
  opening_cash NUMERIC NOT NULL DEFAULT 300000,
  actual_cash NUMERIC,
  is_closed BOOLEAN NOT NULL DEFAULT FALSE,
  closed_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS: Aktifkan kebijakan akses untuk aplikasi UMKM (sesuaikan dengan Auth jika multi-cabang)
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_closings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'store_settings' AND policyname = 'allow_all_store_settings') THEN
    CREATE POLICY allow_all_store_settings ON public.store_settings FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'menu_items' AND policyname = 'allow_all_menu_items') THEN
    CREATE POLICY allow_all_menu_items ON public.menu_items FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'transactions' AND policyname = 'allow_all_transactions') THEN
    CREATE POLICY allow_all_transactions ON public.transactions FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'expenses' AND policyname = 'allow_all_expenses') THEN
    CREATE POLICY allow_all_expenses ON public.expenses FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'daily_closings' AND policyname = 'allow_all_daily_closings') THEN
    CREATE POLICY allow_all_daily_closings ON public.daily_closings FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
