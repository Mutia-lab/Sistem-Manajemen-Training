-- Dedicated table for Trainer, Team Leader, and Attendance evaluations
create table if not exists public.agent_evaluations (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete cascade,
  eval_type text not null check (eval_type in ('trainer', 'team_leader', 'attendance')),
  evaluator_name text,
  evaluated_at timestamptz,
  scores jsonb not null default '{}'::jsonb,
  manual_score numeric(6,2) check (manual_score is null or (manual_score between 0 and 100)),
  notes text,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, eval_type)
);

create index if not exists idx_agent_evaluations_agent on public.agent_evaluations(agent_id);
create index if not exists idx_agent_evaluations_type on public.agent_evaluations(eval_type);

alter table public.agent_evaluations enable row level security;

drop policy if exists "Authenticated users can manage agent evaluations" on public.agent_evaluations;
create policy "Authenticated users can manage agent evaluations"
  on public.agent_evaluations
  for all
  to authenticated
  using (true)
  with check (true);
