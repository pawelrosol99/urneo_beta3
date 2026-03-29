-- Schematy zmian pracowniczych (oddział) + rozszerzenie sesji pracy i wniosków urlopowych

-- 1) Typ stawki w regule dnia
DO $$ BEGIN
  CREATE TYPE shift_rate_kind AS ENUM ('NORMAL', 'PREMIUM');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2) Schemat (szablon)
CREATE TABLE IF NOT EXISTS public.shift_schemes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#64748b',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS shift_schemes_branch_id_idx ON public.shift_schemes(branch_id);

-- 3) Tydzień w schemacie (0 = pierwszy tydzień cyklu)
CREATE TABLE IF NOT EXISTS public.shift_scheme_weeks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id uuid NOT NULL REFERENCES public.shift_schemes(id) ON DELETE CASCADE,
  week_index integer NOT NULL CHECK (week_index >= 0),
  UNIQUE (scheme_id, week_index)
);

CREATE INDEX IF NOT EXISTS shift_scheme_weeks_scheme_id_idx ON public.shift_scheme_weeks(scheme_id);

-- 4) Reguła dnia: 0=poniedziałek … 6=niedziela
CREATE TABLE IF NOT EXISTS public.shift_scheme_day_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_week_id uuid NOT NULL REFERENCES public.shift_scheme_weeks(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  rate_kind shift_rate_kind NOT NULL DEFAULT 'NORMAL',
  premium_percent numeric(6, 2),
  UNIQUE (scheme_week_id, day_of_week),
  CHECK (
    (rate_kind = 'NORMAL' AND premium_percent IS NULL)
    OR (rate_kind = 'PREMIUM' AND premium_percent IS NOT NULL)
  )
);

-- 5) Przypisanie pracownika do schematu (jeden aktywny na oddział)
CREATE TABLE IF NOT EXISTS public.employee_shift_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  scheme_id uuid NOT NULL REFERENCES public.shift_schemes(id) ON DELETE CASCADE,
  anchor_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, branch_id)
);

CREATE INDEX IF NOT EXISTS employee_shift_assignments_user_branch_idx ON public.employee_shift_assignments(user_id, branch_id);

-- 6) Wnioski: typ urlop / L4
ALTER TABLE public.leave_requests
  ADD COLUMN IF NOT EXISTS request_type text NOT NULL DEFAULT 'VACATION';

DO $$ BEGIN
  ALTER TABLE public.leave_requests
    ADD CONSTRAINT leave_requests_request_type_check
    CHECK (request_type IN ('VACATION', 'SICK_LEAVE'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

UPDATE public.leave_requests SET request_type = 'VACATION' WHERE request_type IS NULL OR request_type = '';

-- 7) Sesje pracy: snapshot zmiany i absencji
ALTER TABLE public.work_sessions
  ADD COLUMN IF NOT EXISTS hourly_rate_multiplier numeric(8, 4) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS premium_percent numeric(6, 2),
  ADD COLUMN IF NOT EXISTS expected_start_time time,
  ADD COLUMN IF NOT EXISTS expected_end_time time,
  ADD COLUMN IF NOT EXISTS shift_scheme_id uuid REFERENCES public.shift_schemes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS shift_scheme_week_index integer,
  ADD COLUMN IF NOT EXISTS shift_day_of_week smallint,
  ADD COLUMN IF NOT EXISTS absence_type text,
  ADD COLUMN IF NOT EXISTS absence_leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS started_despite_absence boolean NOT NULL DEFAULT false;

DO $$ BEGIN
  ALTER TABLE public.work_sessions
    ADD CONSTRAINT work_sessions_absence_type_check
    CHECK (absence_type IS NULL OR absence_type IN ('VACATION', 'SICK_LEAVE'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

COMMENT ON TABLE public.shift_schemes IS 'Szablony zmian wielotygodniowych dla oddziału';
COMMENT ON COLUMN public.employee_shift_assignments.anchor_date IS 'Dzień odniesienia: poniedziałek tygodnia 0 cyklu względem schematu';
COMMENT ON COLUMN public.shift_scheme_day_rules.day_of_week IS '0=poniedziałek … 6=niedziela';
