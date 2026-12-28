-- ============================================================================
-- Migration: Support Cascading Delete for Agent Child Tables
-- Created at: 2026-11-16
-- Description: Allows safe and clean manual deletion of agents by cascading to
--              training history, team assignments, and attendance records.
-- ============================================================================

-- 1. Cascade delete on agent_training_history
alter table if exists public.agent_training_history
  drop constraint if exists agent_training_history_agent_id_fkey,
  add constraint agent_training_history_agent_id_fkey
    foreign key (agent_id) references public.agents(id) on delete cascade;

-- 2. Cascade delete on agent_team_assignments
alter table if exists public.agent_team_assignments
  drop constraint if exists agent_team_assignments_agent_id_fkey,
  add constraint agent_team_assignments_agent_id_fkey
    foreign key (agent_id) references public.agents(id) on delete cascade;

-- 3. Cascade delete on attendance
alter table if exists public.attendance
  drop constraint if exists attendance_agent_id_fkey,
  add constraint attendance_agent_id_fkey
    foreign key (agent_id) references public.agents(id) on delete cascade;
