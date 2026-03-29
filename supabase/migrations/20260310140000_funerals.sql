-- Pogrzeby: nagłówek (numer, firma, oddział)
create table if not exists funerals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  funeral_number varchar(50) not null,
  -- Osoba zmarła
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
  -- Osoba zlecająca
  commissioning_first_name varchar(255),
  commissioning_last_name varchar(255),
  commissioning_phone varchar(50),
  commissioning_street varchar(255),
  commissioning_postal_code varchar(20),
  commissioning_city varchar(255),
  commissioning_id_number varchar(50),
  commissioning_id_series varchar(20),
  commissioning_email varchar(255),
  -- Odbior ciała: adres z firmy współpracującej (opcjonalnie)
  partner_company_id uuid references partner_companies(id) on delete set null,
  -- Wyjazd na odbiór (domyślnie natychmiast = można ustawić dowolny czas)
  body_pickup_departure_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists funerals_branch_number on funerals(branch_id, funeral_number);
create index if not exists funerals_branch_id on funerals(branch_id);
create index if not exists funerals_company_id on funerals(company_id);
create index if not exists funerals_body_pickup_departure on funerals(body_pickup_departure_at);

comment on table funerals is 'Pogrzeby – dane zmarłego, zlecającego i odbioru ciała';

-- Wydarzenia pogrzebu (odbior ciała, pogrzeb, etc.)
create table if not exists funeral_events (
  id uuid primary key default gen_random_uuid(),
  funeral_id uuid not null references funerals(id) on delete cascade,
  event_type varchar(50) not null,
  scheduled_at timestamptz not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists funeral_events_funeral_id on funeral_events(funeral_id);
create index if not exists funeral_events_scheduled_at on funeral_events(scheduled_at);

comment on table funeral_events is 'Wydarzenia pogrzebu (odbior ciała, pogrzeb, …)';

-- Przypisane pojazdy (karawany) do pogrzebu
create table if not exists funeral_vehicles (
  funeral_id uuid not null references funerals(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  primary key (funeral_id, vehicle_id)
);

create index if not exists funeral_vehicles_funeral_id on funeral_vehicles(funeral_id);

-- Przypisani pracownicy do pogrzebu
create table if not exists funeral_employees (
  funeral_id uuid not null references funerals(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  primary key (funeral_id, user_id)
);

create index if not exists funeral_employees_funeral_id on funeral_employees(funeral_id);
