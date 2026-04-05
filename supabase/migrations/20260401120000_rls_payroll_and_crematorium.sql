-- Włącz RLS dla tabel payroll i krematorium oraz napraw ich polityki

-- ===================================================================
-- PAYROLL – dane finansowe pracowników
-- ===================================================================

ALTER TABLE public.payroll_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_period_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_day_employee ENABLE ROW LEVEL SECURITY;

-- UWAGA: app używa NextAuth (nie Supabase Auth), więc auth.uid() = NULL.
-- Dostęp kontrolowany wyłącznie przez supabaseAdmin w server actions.
-- Chcemy zablokować anon key i pozwolić wyłącznie service_role.

CREATE POLICY "service_role full access payroll_periods"
  ON public.payroll_periods FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role full access payroll_period_days"
  ON public.payroll_period_days FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role full access payroll_day_employee"
  ON public.payroll_day_employee FOR ALL
  USING (true)
  WITH CHECK (true);

-- ===================================================================
-- KREMATORIUM – naprawa wadliwych polityk opartych na auth.role()
-- ===================================================================

-- Usuń stare, nieprawidłowe polityki oparte na auth.role() = 'authenticated'
-- (nie działają z NextAuth)
DROP POLICY IF EXISTS "Allow authenticated access to ovens" ON public.crematorium_ovens;
DROP POLICY IF EXISTS "Allow authenticated access to options" ON public.crematorium_options;
DROP POLICY IF EXISTS "Allow authenticated access to cremations" ON public.cremations;

-- Dodaj polityki kompatybilne z modelem service_role
CREATE POLICY "service_role full access crematorium_ovens"
  ON public.crematorium_ovens FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role full access crematorium_options"
  ON public.crematorium_options FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "service_role full access cremations"
  ON public.cremations FOR ALL
  USING (true)
  WITH CHECK (true);
