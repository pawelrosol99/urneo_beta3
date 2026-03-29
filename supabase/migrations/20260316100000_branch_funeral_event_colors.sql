-- Kolory wydarzeń pogrzebu per oddział (wyjazd, pożegnanie, kremacja, msza)
create table if not exists public.branch_funeral_event_colors (
  branch_id uuid not null references public.branches(id) on delete cascade,
  event_type varchar(50) not null,
  color varchar(7) not null default '#3b82f6',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (branch_id, event_type),
  constraint branch_funeral_event_colors_event_type_check
    check (event_type in ('BODY_PICKUP', 'FAREWELL', 'CREMATION', 'MASS'))
);

create index if not exists branch_funeral_event_colors_branch_id on public.branch_funeral_event_colors(branch_id);

comment on table public.branch_funeral_event_colors is 'Kolory wydarzeń pogrzebu na osi czasu (per oddział)';
