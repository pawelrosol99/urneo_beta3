-- 1. Uzupełnienie brakujących przypisań do oddziałów. 
-- Eliminuje to konieczność istnienia logiki "fallback" po stronie aplikacji.
insert into user_company_roles (user_id, company_id, branch_id, role, added_at)
select id, company_id, branch_id, 'WORKER', created_at
from users u
where u.branch_id is not null
and not exists (
  select 1 from user_company_roles ucr
  where ucr.user_id = u.id and ucr.branch_id = u.branch_id
);

-- 2. Utworzenie zoptymalizowanego widoku SQL (View) dla pracowników oddziału
-- Dzięki temu nie musimy pisać skomplikowanych Joinów w Supabase-js,
-- co eliminuje błędy typowania i "missing properties" w TypeScript.
create or replace view v_branch_employees as
select
  ucr.id as id,
  ucr.user_id,
  ucr.company_id,
  ucr.branch_id,
  ucr.role,
  ucr.contract_start,
  ucr.contract_end,
  ucr.hourly_rate,
  ucr.vacation_days_total,
  ucr.vacation_days_used,
  ucr.added_at,
  u.user_number,
  u.first_name,
  u.last_name,
  u.email,
  u.photo_url,
  u.has_driving_license,
  u.birth_date,
  u.city,
  u.phone,
  b.name as branch_name
from user_company_roles ucr
join users u on u.id = ucr.user_id
left join branches b on b.id = ucr.branch_id
where ucr.branch_id is not null;

NOTIFY pgrst, 'reload schema';
