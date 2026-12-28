-- ============================================================================
-- Migration: Make employee_id optional & allow duplicate / reused employee IDs
-- Created at: 2026-11-17
-- Description: 1. Drops NOT NULL constraint on agents.employee_id.
--              2. Drops strict unique constraint and unique index so multiple agents
--                 can share or reuse the same employee_id (or '-').
--              3. Creates a standard non-unique index for fast searching.
--              4. Sets default value to '-'.
-- ============================================================================

-- 1. Drop NOT NULL constraint
alter table if exists public.agents
  alter column employee_id drop not null;

-- 2. Drop unique constraint and unique index if exists
alter table if exists public.agents
  drop constraint if exists agents_employee_id_key;

drop index if exists idx_agents_employee_id_unique;

-- 3. Create regular non-unique index for performance
create index if not exists idx_agents_employee_id
  on public.agents (employee_id);

-- 4. Set default value to '-'
alter table if exists public.agents
  alter column employee_id set default '-';

notify pgrst, 'reload schema';
