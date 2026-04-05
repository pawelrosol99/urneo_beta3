-- Migration: dodanie kolumny setup_wizard_completed_at
ALTER TABLE public.companies
ADD COLUMN IF NOT EXISTS setup_wizard_completed_at timestamptz;
