-- Firma i oddział użytkownika (uzupełniane przy tworzeniu firmy przez użytkownika)
alter table public.users
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists branch_id uuid references public.branches(id) on delete set null;

comment on column public.users.company_id is 'Firma utworzona przez użytkownika (gdy jest twórcą)';
comment on column public.users.branch_id is 'Pierwszy oddział utworzony automatycznie przy tworzeniu firmy';
