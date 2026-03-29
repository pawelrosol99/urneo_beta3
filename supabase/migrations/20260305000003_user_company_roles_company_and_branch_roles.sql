-- Zezwól na osobną rolę na poziomie firmy (branch_id null) i na poziomie oddziału (branch_id ustawiony)
alter table public.user_company_roles
  drop constraint if exists user_company_roles_user_id_company_id_key;

create unique index if not exists user_company_roles_user_company_branch_key
  on public.user_company_roles (user_id, company_id, branch_id);
