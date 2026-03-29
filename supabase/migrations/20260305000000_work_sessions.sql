-- Sesje czasu pracy (kontrolka: rozpocznij / zakończ pracę)
create table if not exists work_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  company_id uuid not null,
  branch_id uuid not null references branches(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists work_sessions_user_branch on work_sessions(user_id, branch_id);
create index if not exists work_sessions_started_at on work_sessions(started_at);

comment on table work_sessions is 'Sesje czasu pracy: started_at = start, ended_at null = trwająca sesja';
