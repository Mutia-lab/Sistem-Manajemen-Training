-- ============================================================================
-- AGENT TRAINING & WORKFORCE MONITORING SYSTEM
-- Initial Database Schema Migration
-- ============================================================================

-- Enable pgcrypto
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper Function: set_updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Profiles (Admin accounts linked to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role = 'admin'),
  avatar_url text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger to auto-create profile on auth.users insertion
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'admin'
  )
  on conflict (id) do update set
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function to check if current user is admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- ----------------------------------------------------------------------------
-- 3. Training Batches
-- ----------------------------------------------------------------------------
create table if not exists public.training_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text not null unique,
  batch_name text not null,
  start_date date not null,
  duration_days integer not null check (duration_days between 1 and 14),
  end_date date generated always as (start_date + (duration_days - 1)) stored,
  trainer_name text,
  target_agents integer not null default 0 check (target_agents >= 0),
  notes text,
  status text not null default 'upcoming'
    check (status in ('upcoming','ongoing','completed','cancelled')),
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_batches_start_date on public.training_batches(start_date);
create index if not exists idx_batches_status on public.training_batches(status);

-- ----------------------------------------------------------------------------
-- 4. Agents Master Data
-- ----------------------------------------------------------------------------
create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null unique,
  full_name text not null,
  phone text,
  email text,
  employment_status text not null default 'active'
    check (employment_status in ('active','inactive','resigned')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agents_employee_id on public.agents(employee_id);
create index if not exists idx_agents_employment_status on public.agents(employment_status);

-- ----------------------------------------------------------------------------
-- 5. Agent Training History
-- ----------------------------------------------------------------------------
create table if not exists public.agent_training_history (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  batch_id uuid not null references public.training_batches(id) on delete restrict,
  start_date date not null,
  end_date date not null,
  training_status text not null default 'registered'
    check (training_status in ('registered','in_training','evaluation','completed','withdrawn')),
  final_result text not null default 'pending'
    check (final_result in ('pending','passed','failed','resigned','repeat_batch')),
  final_score numeric(6,2),
  evaluation_date date,
  outcome_notes text,
  repeat_of_history_id uuid references public.agent_training_history(id) on delete restrict,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, batch_id),
  check (end_date >= start_date),
  check (final_score is null or (final_score between 0 and 100))
);

create index if not exists idx_training_history_batch on public.agent_training_history(batch_id);
create index if not exists idx_training_history_agent on public.agent_training_history(agent_id);
create index if not exists idx_training_history_final_result on public.agent_training_history(final_result);
create index if not exists idx_training_history_training_status on public.agent_training_history(training_status);

-- ----------------------------------------------------------------------------
-- 6. Teams Master Data
-- ----------------------------------------------------------------------------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  team_code text not null unique,
  team_name text not null,
  team_leader_name text,
  description text,
  target_hc integer not null default 0 check (target_hc >= 0),
  actual_hc integer not null default 0 check (actual_hc >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_teams_is_active on public.teams(is_active);

-- ----------------------------------------------------------------------------
-- 7. Agent Team Assignments (Tandem / Allocations)
-- ----------------------------------------------------------------------------
create table if not exists public.agent_team_assignments (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  team_id uuid not null references public.teams(id) on delete restrict,
  source_training_history_id uuid references public.agent_training_history(id) on delete restrict,
  start_date date not null,
  end_date date,
  assignment_status text not null default 'active'
    check (assignment_status in ('active','ended')),
  assignment_type text not null default 'tandem'
    check (assignment_type in ('tandem','transfer','reassignment')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (
    (assignment_status = 'active' and end_date is null)
    or
    (assignment_status = 'ended' and end_date is not null)
  )
);

create unique index if not exists one_active_assignment_per_agent
on public.agent_team_assignments(agent_id)
where assignment_status = 'active';

create index if not exists idx_assignments_team on public.agent_team_assignments(team_id);
create index if not exists idx_assignments_agent on public.agent_team_assignments(agent_id);
create index if not exists idx_assignments_status on public.agent_team_assignments(assignment_status);

-- ----------------------------------------------------------------------------
-- 8. Daily Attendance
-- ----------------------------------------------------------------------------
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  team_id uuid not null references public.teams(id) on delete restrict,
  attendance_date date not null,
  status text not null check (
    status in ('present','late','absent','sick','leave','permission','off_day','holiday')
  ),
  check_in_time time,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, attendance_date)
);

create index if not exists idx_attendance_date on public.attendance(attendance_date);
create index if not exists idx_attendance_team_date on public.attendance(team_id, attendance_date);
create index if not exists idx_attendance_status on public.attendance(status);

-- ----------------------------------------------------------------------------
-- 9. Manpower Targets (Effective dated history)
-- ----------------------------------------------------------------------------
create table if not exists public.manpower_targets (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete restrict,
  target_hc integer not null check (target_hc >= 0),
  effective_from date not null,
  effective_to date,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from)
);

create index if not exists idx_manpower_targets_team_dates
on public.manpower_targets(team_id, effective_from, effective_to);

-- ----------------------------------------------------------------------------
-- 10. Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  message text not null,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_is_read on public.notifications(is_read);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);

-- ----------------------------------------------------------------------------
-- 11. Activity Logs (Audit Trail)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_admin_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  correlation_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 12. Apply updated_at Triggers
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','training_batches','agents','agent_training_history',
    'teams','agent_team_assignments','attendance','manpower_targets'
  ]
  loop
    execute format('drop trigger if exists set_%I_updated_at on public.%I', t, t);
    execute format(
      'create trigger set_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 13. Stored Procedure & View for Manpower Summary
-- ----------------------------------------------------------------------------
create or replace function public.get_manpower_summary(as_of_date date default current_date)
returns table (
  team_id uuid,
  team_code text,
  team_name text,
  target_hc integer,
  actual_hc bigint,
  minus_hc bigint,
  over_capacity_hc bigint,
  fulfillment_rate numeric
)
language sql
stable
security definer
as $$
  select
    t.id as team_id,
    t.team_code,
    t.team_name,
    coalesce(t.target_hc, 0)::integer as target_hc,
    coalesce(t.actual_hc, 0)::bigint as actual_hc,
    greatest(coalesce(t.target_hc, 0) - coalesce(t.actual_hc, 0), 0)::bigint as minus_hc,
    greatest(coalesce(t.actual_hc, 0) - coalesce(t.target_hc, 0), 0)::bigint as over_capacity_hc,
    case
      when coalesce(t.target_hc, 0) = 0 then null
      else round((coalesce(t.actual_hc, 0)::numeric / t.target_hc::numeric) * 100, 1)
    end as fulfillment_rate
  from public.teams t
  where t.is_active = true
  order by minus_hc desc, t.team_name asc;
$$;

grant execute on function public.get_manpower_summary(date) to authenticated, anon;

-- View for current manpower
create or replace view public.v_current_manpower as
select * from public.get_manpower_summary(current_date);

-- ----------------------------------------------------------------------------
-- 14. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.training_batches enable row level security;
alter table public.agents enable row level security;
alter table public.agent_training_history enable row level security;
alter table public.teams enable row level security;
alter table public.agent_team_assignments enable row level security;
alter table public.attendance enable row level security;
alter table public.manpower_targets enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- Policies: Authenticated users (admin) can CRUD, anon has no read/write access
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','training_batches','agents','agent_training_history',
    'teams','agent_team_assignments','attendance','manpower_targets',
    'notifications','activity_logs'
  ]
  loop
    execute format('drop policy if exists "admin_all_%I" on public.%I', t, t);
    execute format(
      'create policy "admin_all_%I" on public.%I
       for all to authenticated
       using (true)
       with check (true)',
      t, t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 15. Enable Realtime Publications
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.agents;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.agent_training_history;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.training_batches;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.teams;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.agent_team_assignments;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.attendance;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.manpower_targets;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when others then null;
end $$;
