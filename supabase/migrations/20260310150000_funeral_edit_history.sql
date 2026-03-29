create table if not exists funeral_edit_history (
  id uuid primary key default gen_random_uuid(),
  funeral_id uuid not null references funerals(id) on delete cascade,
  edited_at timestamptz not null default now(),
  edited_by_user_id uuid references users(id) on delete set null,
  change_summary varchar(255)
);
create index if not exists funeral_edit_history_funeral_id on funeral_edit_history(funeral_id);
