-- Migracja włączająca Row Level Security (RLS) jako drugą szynę obronną
-- Aplikacja wymusza izolację tenantów w warstwie Node (Server Actions) z użyciem SUPABASE_SERVICE_ROLE_KEY.
-- Poniższe polityki upewniają się, że skrypty wywołane z warstwy klienta (ze zmapowanym anon_key)
-- nie będą miały prawa odczytu, ani zapisu na danych jakiegokolwiek oddziału, zapobiegając wyciekom.

-- ZESTAWIENIE NAJWAŻNIEJSZYCH TABEL BIZNESOWYCH:
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.shops ENABLE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_status_history ENABLE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cart_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.funerals ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cremations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.documents ENABLE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.company_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_company_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_shop_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.work_sessions ENABLE ROW LEVEL SECURITY;

-- Usuń stare zasady (jeśli istnieją w testach na bazie, aby zapobiec duplikatom)
-- Użyto try/catch bloków blokujących plujących nullami przy dropie nieistniejących polis
DO $$ 
BEGIN 
  DROP POLICY IF EXISTS "Block anon read/write on users" ON public.users;
  DROP POLICY IF EXISTS "Block anon read/write on branches" ON public.branches;
  DROP POLICY IF EXISTS "Block anon read/write on companies" ON public.companies;
  DROP POLICY IF EXISTS "Block anon read/write on shops" ON public.shops;
  DROP POLICY IF EXISTS "Block anon read/write on orders" ON public.orders;
  DROP POLICY IF EXISTS "Block anon read/write on funerals" ON public.funerals;
  DROP POLICY IF EXISTS "Block anon read/write on cremations" ON public.cremations;
EXCEPTION WHEN undefined_object THEN
  -- do nothing
END $$;

-- TWARDA BLOKADA SYSTEMOWA NA POZIOMIE PUBLIC ROLE (API / REST) dla zapytań publicznych bez własnoręcznych sygnatur
CREATE POLICY "Deny all public access for Users" ON public.users FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Branches" ON public.branches FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Companies" ON public.companies FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Shops" ON public.shops FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Orders" ON public.orders FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Order Items" ON public.order_items FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Funerals" ON public.funerals FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Cremations" ON public.cremations FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Work Sessions" ON public.work_sessions FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Carts" ON public.carts FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Documents" ON public.documents FOR ALL TO public USING (false);

ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Deny all public access for Products" ON public.products FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Product Categories" ON public.product_categories FOR ALL TO public USING (false);
CREATE POLICY "Deny all public access for Inventory" ON public.inventory FOR ALL TO public USING (false);
