-- Produkty i usługi przypisane do pogrzebu (powiązane z branch_funeral_links)
create table if not exists public.funeral_products (
  id uuid primary key default gen_random_uuid(),
  funeral_id uuid not null references public.funerals(id) on delete cascade,
  branch_funeral_link_id uuid not null references public.branch_funeral_links(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists funeral_products_funeral_id on public.funeral_products(funeral_id);
create index if not exists funeral_products_branch_funeral_link_id on public.funeral_products(branch_funeral_link_id);
create index if not exists funeral_products_product_id on public.funeral_products(product_id);

comment on table public.funeral_products is 'Produkty i usługi przypisane do pogrzebu (per powiązanie)';
