-- Check listy oddziału
create table if not exists branch_checklists (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  checklist_number varchar(50) not null,
  name varchar(255) not null,
  created_at timestamptz not null default now()
);

create unique index if not exists branch_checklists_branch_number on branch_checklists(branch_id, checklist_number);
create index if not exists branch_checklists_branch_id on branch_checklists(branch_id);
comment on table branch_checklists is 'Check listy oddziału – każda ma indywidualny numer (checklist_number) w ramach oddziału';

-- Pozycje check listy
create table if not exists branch_checklist_items (
  id uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references branch_checklists(id) on delete cascade,
  content text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists branch_checklist_items_checklist_id on branch_checklist_items(checklist_id);
comment on table branch_checklist_items is 'Pozycje (elementy) check listy';
