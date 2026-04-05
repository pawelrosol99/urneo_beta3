-- Włączenie RLS we wszystkich kluczowych tabelach aplikacji, aby uniknąć dostępu gości (anon) lub prób łączenia autoryzowanych klientów bez kontroli dostępu do obcych firm na poziomie Postgresa.

-- Aktywacja RLS (service_role ma domyślnie bypass)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_company_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE funerals ENABLE ROW LEVEL SECURITY;
ALTER TABLE cremations ENABLE ROW LEVEL SECURITY;
ALTER TABLE shift_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_shift_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE pay_supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_pay_supplements ENABLE ROW LEVEL SECURITY;
ALTER TABLE salary_advances ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- W modelu w którym cały ruch kierowany jest z Next.js Server Actions przez bezpieczny klucz 'SERVICE_ROLE_KEY', standardowe zapytanie po JWT tokenie z widoku Frontend nie zwróci żadnych rekordów i w taki zabezpieczony rygor odziewamy strukturę (Default Deny dla Anon / Authenticated without bypassing service role).
-- Jeśli pojawi się kiedykolwiek potrzeba podłączenia klienta via '@supabase/supabase-js' prosto z przeglądarki dla Realtime WebSocketu można mu odblokować tylko podgląd wybranych rekordów.
