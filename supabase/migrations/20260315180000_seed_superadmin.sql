-- Seed użytkownika SUPERADMIN, jeśli nie istnieje.
-- Uwaga: wymaga rozszerzenia pgcrypto (domyślnie dostępne w Supabase) do funkcji crypt/gen_salt.

insert into public.users (
  email,
  first_name,
  last_name,
  password_hash,
  global_role,
  user_number,
  created_at,
  updated_at
)
values (
  'super@admin.pl',
  'Super',
  'Admin',
  crypt('jogi123', gen_salt('bf', 12)),
  'SUPERADMIN',
  'SA-000001',
  now(),
  now()
)
on conflict (email) do update
set
  global_role = excluded.global_role,
  password_hash = excluded.password_hash;

