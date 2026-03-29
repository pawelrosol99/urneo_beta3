-- =============================================================================
-- ODTWORZENIE BAZY DANYCH — jeden pełny skrypt (Supabase SQL Editor)
-- =============================================================================
-- Instrukcja: docs/ODTWORZENIE_BAZY_DANYCH.md
-- =============================================================================

-- Rozszerzenia (Supabase ma je zwykle włączone)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----- Opcjonalny reset (odkomentuj tylko jeśli chcesz usunąć cały schemat public) -----
-- DROP SCHEMA public CASCADE;
-- CREATE SCHEMA public;
-- GRANT ALL ON SCHEMA public TO postgres;
-- GRANT ALL ON SCHEMA public TO public;
-- ----- Koniec opcjonalnego resetu -----

-- =============================================================================
-- TABELE BAZOWE (kolejność ze względu na zależności)
-- =============================================================================

-- 1. Użytkownicy
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_number varchar(50) NOT NULL,
  first_name varchar(255) NOT NULL,
  last_name varchar(255) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  global_role varchar(50) NOT NULL DEFAULT 'USER',
  photo_url text,
  birth_date date,
  city varchar(255),
  phone varchar(50),
  has_driving_license boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Firmy
CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_number varchar(50) NOT NULL,
  nip varchar(20),
  name varchar(255) NOT NULL,
  street varchar(255),
  city varchar(255),
  email varchar(255),
  phone varchar(50),
  subscription varchar(50),
  created_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Oddziały
CREATE TABLE IF NOT EXISTS public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_number varchar(50) NOT NULL,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  street varchar(255),
  city varchar(255),
  email varchar(255),
  phone varchar(50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Role użytkowników w firmach
CREATE TABLE IF NOT EXISTS public.user_company_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE,
  role varchar(50) NOT NULL,
  contract_start date,
  contract_end date,
  hourly_rate numeric(10,2),
  vacation_days_total integer,
  vacation_days_used integer,
  added_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Zezwól na rolę na poziomie firmy (branch_id null) i oddziału
ALTER TABLE public.user_company_roles DROP CONSTRAINT IF EXISTS user_company_roles_user_id_company_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS user_company_roles_user_company_branch_key
  ON public.user_company_roles (user_id, company_id, branch_id);

-- 5. Kolumny company_id, branch_id w users (migracja)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;

-- 6. Sklepy
CREATE TABLE IF NOT EXISTS public.shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_number varchar(50) NOT NULL,
  nip varchar(20),
  name varchar(255) NOT NULL,
  street varchar(255),
  city varchar(255),
  email varchar(255),
  phone varchar(50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Role użytkowników w sklepach
CREATE TABLE IF NOT EXISTS public.user_shop_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  role varchar(50) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Grupy kategorii
CREATE TABLE IF NOT EXISTS public.category_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  is_products_type boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Kategorie (drzewo, globalne lub per firma)
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.category_groups(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name varchar(255) NOT NULL,
  is_global boolean NOT NULL DEFAULT false,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Produkty
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_number varchar(50) NOT NULL,
  name varchar(255) NOT NULL,
  description text,
  dimensions varchar(100),
  purchase_price numeric(12,2),
  sale_price numeric(12,2),
  category_group_id uuid REFERENCES public.category_groups(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategory_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  photo_url text,
  created_by_shop_id uuid REFERENCES public.shops(id) ON DELETE SET NULL,
  created_by_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Dodatki płacowe (definicje)
CREATE TABLE IF NOT EXISTS public.pay_supplements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  amount numeric(12,2) NOT NULL,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Tagi partnerów
CREATE TABLE IF NOT EXISTS public.partner_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  color varchar(50),
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Firmy współpracujące (partnerzy)
CREATE TABLE IF NOT EXISTS public.partner_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nip varchar(20),
  name varchar(255) NOT NULL,
  street varchar(255),
  city varchar(255),
  phone varchar(50),
  email varchar(255),
  notes text,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Powiązanie partnerów z tagami
CREATE TABLE IF NOT EXISTS public.partner_company_tags (
  partner_company_id uuid NOT NULL REFERENCES public.partner_companies(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.partner_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (partner_company_id, tag_id)
);

-- 15. Kierowcy partnerów
CREATE TABLE IF NOT EXISTS public.partner_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(255) NOT NULL,
  phone varchar(50),
  partner_company_id uuid NOT NULL REFERENCES public.partner_companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 16. Pojazdy (flota)
CREATE TABLE IF NOT EXISTS public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_number varchar(50) NOT NULL,
  name varchar(255) NOT NULL,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  added_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  photo_url text,
  model varchar(255),
  manufacturer varchar(255),
  fuel_type varchar(50),
  seats_count integer,
  color varchar(50),
  registration_number varchar(50),
  inspection_date date,
  insurance_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 17. Sesje pracy
CREATE TABLE IF NOT EXISTS public.work_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS work_sessions_user_branch ON public.work_sessions(user_id, branch_id);
CREATE INDEX IF NOT EXISTS work_sessions_started_at ON public.work_sessions(started_at);

-- 18. Checklisty oddziału
CREATE TABLE IF NOT EXISTS public.branch_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  checklist_number varchar(50) NOT NULL,
  name varchar(255) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS branch_checklists_branch_number ON public.branch_checklists(branch_id, checklist_number);

CREATE TABLE IF NOT EXISTS public.branch_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id uuid NOT NULL REFERENCES public.branch_checklists(id) ON DELETE CASCADE,
  content text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS branch_checklist_items_checklist_id ON public.branch_checklist_items(checklist_id);

-- 19. Kategorie ogłoszeń
CREATE TABLE IF NOT EXISTS public.notice_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notice_subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.notice_categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE IF NOT EXISTS notice_number_seq START 1000;

CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.notice_categories(id) ON DELETE CASCADE,
  subcategory_id uuid NOT NULL REFERENCES public.notice_subcategories(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  price numeric(10,2),
  email text NOT NULL,
  phone text,
  image_url text,
  notice_number text NOT NULL DEFAULT 'OGL-' || nextval('notice_number_seq')::text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS city text;

-- 20. Kategorie dokumentów i szablony
CREATE TABLE IF NOT EXISTS public.document_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  parent_id uuid REFERENCES public.document_categories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_category_id uuid NOT NULL REFERENCES public.document_categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  orientation text NOT NULL CHECK (orientation IN ('portrait', 'landscape')),
  content jsonb NOT NULL DEFAULT '{"layers":[],"width":595,"height":842}',
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  shop_id uuid REFERENCES public.shops(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_document_templates_category ON public.document_templates(document_category_id);
CREATE INDEX IF NOT EXISTS idx_document_templates_branch ON public.document_templates(branch_id) WHERE branch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_document_templates_shop ON public.document_templates(shop_id) WHERE shop_id IS NOT NULL;

-- 21. Koszyki i zamówienia
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_number varchar(50) NOT NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  status varchar(50) NOT NULL,
  delivery_method varchar(50),
  payment_method varchar(50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number varchar(50) NOT NULL,
  cart_id uuid REFERENCES public.carts(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  status varchar(50) NOT NULL,
  delivery_method varchar(50),
  payment_method varchar(50),
  payment_status varchar(50),
  notes text,
  ordered_at timestamptz,
  received_at timestamptz,
  received_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_number_snapshot varchar(100),
  product_name_snapshot varchar(255),
  quantity integer NOT NULL,
  purchase_price_snapshot numeric(12,2),
  sale_price_snapshot numeric(12,2),
  is_verified boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status varchar(50),
  to_status varchar(50) NOT NULL,
  changed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  user_name varchar(255),
  changed_at timestamptz NOT NULL DEFAULT now()
);

-- 22. Magazyn (stany)
CREATE TABLE IF NOT EXISTS public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0,
  owner_type varchar(20) NOT NULL CHECK (owner_type IN ('BRANCH', 'SHOP')),
  owner_id uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 23. Ustawienia aplikacji i motywy
CREATE TABLE IF NOT EXISTS public.app_settings (
  key varchar(255) PRIMARY KEY,
  value text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  css_code text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 24. Dodatki płacowe użytkowników
CREATE TABLE IF NOT EXISTS public.user_pay_supplements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  supplement_id uuid NOT NULL REFERENCES public.pay_supplements(id) ON DELETE CASCADE,
  work_session_id uuid REFERENCES public.work_sessions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 25. Powiązania pogrzebowe oddziału
CREATE TABLE IF NOT EXISTS public.branch_funeral_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name varchar(255) NOT NULL,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS branch_funeral_links_branch_id ON public.branch_funeral_links(branch_id);
CREATE INDEX IF NOT EXISTS branch_funeral_links_category_id ON public.branch_funeral_links(category_id);

-- 26. Pogrzeby
CREATE TABLE IF NOT EXISTS public.funerals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  funeral_number varchar(50) NOT NULL,
  deceased_first_name varchar(255),
  deceased_last_name varchar(255),
  deceased_street varchar(255),
  deceased_postal_code varchar(20),
  deceased_city varchar(255),
  deceased_date_of_death date,
  body_pickup_address text,
  deceased_date_of_birth date,
  deceased_place_of_birth varchar(255),
  death_certificate_number varchar(100),
  registry_office varchar(255),
  commissioning_first_name varchar(255),
  commissioning_last_name varchar(255),
  commissioning_phone varchar(50),
  commissioning_street varchar(255),
  commissioning_postal_code varchar(20),
  commissioning_city varchar(255),
  commissioning_id_number varchar(50),
  commissioning_id_series varchar(20),
  commissioning_email varchar(255),
  partner_company_id uuid REFERENCES public.partner_companies(id) ON DELETE SET NULL,
  body_pickup_departure_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS funerals_branch_number ON public.funerals(branch_id, funeral_number);
CREATE INDEX IF NOT EXISTS funerals_branch_id ON public.funerals(branch_id);
CREATE INDEX IF NOT EXISTS funerals_company_id ON public.funerals(company_id);
CREATE INDEX IF NOT EXISTS funerals_body_pickup_departure ON public.funerals(body_pickup_departure_at);

CREATE TABLE IF NOT EXISTS public.funeral_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funeral_id uuid NOT NULL REFERENCES public.funerals(id) ON DELETE CASCADE,
  event_type varchar(50) NOT NULL,
  scheduled_at timestamptz NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS funeral_events_funeral_id ON public.funeral_events(funeral_id);
CREATE INDEX IF NOT EXISTS funeral_events_scheduled_at ON public.funeral_events(scheduled_at);

CREATE TABLE IF NOT EXISTS public.funeral_vehicles (
  funeral_id uuid NOT NULL REFERENCES public.funerals(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  PRIMARY KEY (funeral_id, vehicle_id)
);
CREATE INDEX IF NOT EXISTS funeral_vehicles_funeral_id ON public.funeral_vehicles(funeral_id);

CREATE TABLE IF NOT EXISTS public.funeral_employees (
  funeral_id uuid NOT NULL REFERENCES public.funerals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (funeral_id, user_id)
);
CREATE INDEX IF NOT EXISTS funeral_employees_funeral_id ON public.funeral_employees(funeral_id);

CREATE TABLE IF NOT EXISTS public.funeral_edit_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funeral_id uuid NOT NULL REFERENCES public.funerals(id) ON DELETE CASCADE,
  edited_at timestamptz NOT NULL DEFAULT now(),
  edited_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  change_summary varchar(255)
);
CREATE INDEX IF NOT EXISTS funeral_edit_history_funeral_id ON public.funeral_edit_history(funeral_id);

-- 27. Widok pracowników oddziału
CREATE OR REPLACE VIEW public.v_branch_employees AS
SELECT
  ucr.id AS id,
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
  b.name AS branch_name
FROM public.user_company_roles ucr
JOIN public.users u ON u.id = ucr.user_id
LEFT JOIN public.branches b ON b.id = ucr.branch_id
WHERE ucr.branch_id IS NOT NULL;

-- =============================================================================
-- SEED: Użytkownik SUPERADMIN
-- =============================================================================
-- Login: super@admin.pl  |  Hasło: jogi123  |  Rola: SUPERADMIN
-- =============================================================================

INSERT INTO public.users (
  email,
  first_name,
  last_name,
  password_hash,
  global_role,
  user_number,
  created_at,
  updated_at
)
VALUES (
  'super@admin.pl',
  'Super',
  'Admin',
  crypt('jogi123', gen_salt('bf', 12)),
  'SUPERADMIN',
  'SA-000001',
  now(),
  now()
)
ON CONFLICT (email) DO UPDATE SET
  global_role = EXCLUDED.global_role,
  password_hash = EXCLUDED.password_hash,
  updated_at = now();

-- Koniec skryptu odtworzenia bazy danych.
