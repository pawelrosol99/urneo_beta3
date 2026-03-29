-- Okresy rozliczeniowe (oddział XOR sklep) + dni okresu + rollup pracownik × dzień

DO $$ BEGIN
  CREATE TYPE payroll_period_status AS ENUM ('OPEN', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.payroll_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE,
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  period_year int NOT NULL CHECK (period_year >= 2000 AND period_year <= 2100),
  period_month int NOT NULL CHECK (period_month >= 1 AND period_month <= 12),
  date_from date NOT NULL,
  date_to date NOT NULL,
  status payroll_period_status NOT NULL DEFAULT 'OPEN',
  closed_at timestamptz,
  closed_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  totals jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payroll_period_scope_chk CHECK (
    (branch_id IS NOT NULL AND shop_id IS NULL)
    OR (branch_id IS NULL AND shop_id IS NOT NULL)
  ),
  CONSTRAINT payroll_period_dates_chk CHECK (date_to >= date_from)
);

CREATE UNIQUE INDEX IF NOT EXISTS payroll_periods_branch_unique
  ON public.payroll_periods (branch_id, period_year, period_month)
  WHERE branch_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payroll_periods_shop_unique
  ON public.payroll_periods (shop_id, period_year, period_month)
  WHERE shop_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS payroll_periods_branch_id_idx ON public.payroll_periods(branch_id);
CREATE INDEX IF NOT EXISTS payroll_periods_shop_id_idx ON public.payroll_periods(shop_id);

COMMENT ON TABLE public.payroll_periods IS 'Okres rozliczeniowy wg billing_cycle; totals = migawka podsumowania po zamknięciu';

CREATE TABLE IF NOT EXISTS public.payroll_period_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.payroll_periods(id) ON DELETE CASCADE,
  calendar_date date NOT NULL,
  day_index int NOT NULL,
  UNIQUE (period_id, calendar_date)
);

CREATE INDEX IF NOT EXISTS payroll_period_days_period_idx ON public.payroll_period_days(period_id);

CREATE TABLE IF NOT EXISTS public.payroll_day_employee (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_id uuid NOT NULL REFERENCES public.payroll_periods(id) ON DELETE CASCADE,
  calendar_date date NOT NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  shop_id uuid REFERENCES public.shops(id) ON DELETE SET NULL,
  shift_scheme_id uuid REFERENCES public.shift_schemes(id) ON DELETE SET NULL,
  shift_scheme_week_index int,
  day_of_week smallint,
  rate_kind text,
  premium_percent numeric(8, 2),
  base_hourly_rate numeric(14, 4),
  hourly_rate_multiplier numeric(12, 6) NOT NULL DEFAULT 1,
  effective_hourly_rate numeric(14, 4),
  minutes_worked int NOT NULL DEFAULT 0,
  base_pay_amount numeric(14, 2),
  absence_type text,
  absence_leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE SET NULL,
  computed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (period_id, calendar_date, user_id),
  CONSTRAINT payroll_day_employee_rate_kind_chk CHECK (
    rate_kind IS NULL OR rate_kind IN ('NORMAL', 'PREMIUM')
  ),
  CONSTRAINT payroll_day_employee_absence_chk CHECK (
    absence_type IS NULL OR absence_type IN ('VACATION', 'SICK_LEAVE')
  )
);

CREATE INDEX IF NOT EXISTS payroll_day_employee_period_user_idx
  ON public.payroll_day_employee(period_id, user_id);

CREATE INDEX IF NOT EXISTS payroll_day_employee_period_date_idx
  ON public.payroll_day_employee(period_id, calendar_date);

COMMENT ON TABLE public.payroll_day_employee IS 'Zmaterializowany rollup pracownik × dzień (sesje, schemat, stawka); źródło prawdy pozostają transakcje';
