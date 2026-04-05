ALTER TABLE public.work_sessions ADD COLUMN IF NOT EXISTS period_id uuid REFERENCES public.payroll_periods(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.work_sessions.period_id IS 'Twarde przypisanie do zamknietego okresu rozliczeniowego, aby ignorowac zawirowania dat przy edycji';
