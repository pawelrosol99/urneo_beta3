-- Powiązania pogrzebowe oddziału: nazwa + kategoria/podkategoria z magazynu
create table if not exists branch_funeral_links (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  name varchar(255) not null,
  category_id uuid not null references categories(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists branch_funeral_links_branch_id on branch_funeral_links(branch_id);
create index if not exists branch_funeral_links_category_id on branch_funeral_links(category_id);
comment on table branch_funeral_links is 'Powiązania pogrzebowe oddziału – nazwa powiązana z kategorią/podkategorią z magazynu';
