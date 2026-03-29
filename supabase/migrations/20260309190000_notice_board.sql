CREATE TABLE IF NOT EXISTS notice_categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  created_at timestamptz default now() not null
);

CREATE TABLE IF NOT EXISTS notice_subcategories (
  id uuid primary key default uuid_generate_v4(),
  category_id uuid references notice_categories(id) on delete cascade not null,
  name text not null,
  created_at timestamptz default now() not null
);

CREATE SEQUENCE IF NOT EXISTS notice_number_seq START 1000;

CREATE TABLE IF NOT EXISTS notices (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade not null,
  category_id uuid references notice_categories(id) on delete cascade not null,
  subcategory_id uuid references notice_subcategories(id) on delete cascade not null,
  title text not null,
  description text not null,
  price numeric(10,2),
  email text not null,
  phone text,
  image_url text,
  notice_number text default 'OGL-' || nextval('notice_number_seq')::text not null,
  created_at timestamptz default now() not null
);
