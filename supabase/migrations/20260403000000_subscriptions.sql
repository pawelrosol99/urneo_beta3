-- 1. Pakiety Subskrypcji
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  price_per_year numeric(10,2) NOT NULL,
  demo_days integer NOT NULL DEFAULT 14,
  max_branches integer NOT NULL DEFAULT 1,
  includes_crematorium boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Zmiany w firmach
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS company_number text UNIQUE,
  ADD COLUMN IF NOT EXISTS current_plan_id uuid REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subscription_status text DEFAULT 'DEMO' CHECK (subscription_status IN ('DEMO', 'ACTIVE', 'EXPIRED', 'PAST_DUE')),
  ADD COLUMN IF NOT EXISTS subscription_valid_until timestamptz,
  ADD COLUMN IF NOT EXISTS referred_by_company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL;

-- 3. Tabela z historią poleceń (Kto komu ile miesięcy zapewnił)
CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  invited_company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  months_awarded integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Skrypt na wygenerowanie Numerów Polecających tam gdzie ich brakuje (10 znaków)
UPDATE public.companies 
SET company_number = upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8))
WHERE company_number IS NULL;

-- Domyslny status dla wszystkich starych firm na produkcyjne ACTIVE na 15 lat (środowisko deweloperskie)
UPDATE public.companies
SET subscription_status = 'ACTIVE',
    subscription_valid_until = now() + interval '15 years'
WHERE subscription_valid_until IS NULL;
