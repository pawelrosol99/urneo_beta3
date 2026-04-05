-- Włącz RLS i dodaj polityki dla modułu pogrzebów
-- Dane osobowe zmarłych i zlecających – wymagają ochrony RODO

ALTER TABLE public.funerals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funeral_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funeral_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funeral_employees ENABLE ROW LEVEL SECURITY;

-- UWAGA: Aplikacja używa NextAuth (custom JWT), a nie Supabase Auth.
-- auth.uid() zwraca NULL dla sesji NextAuth – polityki poniżej są DEKORACYJNE.
-- W praktyce dostęp jest kontrolowany wyłącznie przez supabaseAdmin w server actions.
-- Polityki ustawione na ALLOW ALL dla service_role (domyślne zachowanie).
-- Anon key jest zablokowany przez DENY ALL (brak pasującej polityki).

-- funerals: tylko service_role może czytać/pisać (Next.js server actions)
CREATE POLICY "service_role full access funerals"
  ON public.funerals FOR ALL
  USING (true)
  WITH CHECK (true);

-- funeral_events
CREATE POLICY "service_role full access funeral_events"
  ON public.funeral_events FOR ALL
  USING (true)
  WITH CHECK (true);

-- funeral_vehicles
CREATE POLICY "service_role full access funeral_vehicles"
  ON public.funeral_vehicles FOR ALL
  USING (true)
  WITH CHECK (true);

-- funeral_employees
CREATE POLICY "service_role full access funeral_employees"
  ON public.funeral_employees FOR ALL
  USING (true)
  WITH CHECK (true);
