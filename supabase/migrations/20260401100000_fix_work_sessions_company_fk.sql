-- Naprawa: dodaj brakujący FK constraint dla company_id w work_sessions
-- Wcześniej kolumna była NOT NULL bez referencji – brak integralności danych

ALTER TABLE public.work_sessions
  ADD CONSTRAINT work_sessions_company_id_fkey
  FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

COMMENT ON COLUMN public.work_sessions.company_id IS 'Firma (dla szybkiego filtrowania; wymagana przez oddział)';
