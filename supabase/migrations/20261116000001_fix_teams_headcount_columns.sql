-- ============================================================================
-- SQL FIX FOR SUPABASE: Add Headcount Columns to Teams & Reload Cache
-- Paste this script into your Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Add target_hc and actual_hc columns to public.teams
alter table if exists public.teams
  add column if not exists target_hc integer not null default 0 check (target_hc >= 0),
  add column if not exists actual_hc integer not null default 0 check (actual_hc >= 0);

-- 2. Update get_manpower_summary function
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

-- 3. Reload PostgREST schema cache
notify pgrst, 'reload schema';
