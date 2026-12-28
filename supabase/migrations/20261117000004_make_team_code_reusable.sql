-- ============================================================================
-- Migration: Make team_code optional & allow duplicate / reused team codes
-- Created at: 2026-11-17
-- Description: 1. Drops NOT NULL constraint on teams.team_code (optional).
--              2. Drops unique constraint on teams.team_code so team codes
--                 can be reused across teams or shifts.
--              3. Creates a standard non-unique index for fast searching.
--              4. Sets default value to '-'.
-- ============================================================================

-- 1. Drop NOT NULL constraint on team_code
alter table if exists public.teams
  alter column team_code drop not null;

-- 2. Drop unique constraint if exists
alter table if exists public.teams
  drop constraint if exists teams_team_code_key;

drop index if exists idx_teams_team_code_unique;

-- 3. Create regular non-unique index for search performance
create index if not exists idx_teams_team_code
  on public.teams (team_code);

-- 4. Set default value to '-'
alter table if exists public.teams
  alter column team_code set default '-';

notify pgrst, 'reload schema';
