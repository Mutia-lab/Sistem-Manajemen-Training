-- ============================================================================
-- Migration: Cascade Batch Delete & Nullify Assignment Source History
-- Created at: 2026-11-17
-- Description: Allows safe and clean manual deletion of training batches by:
--              1. Setting source_training_history_id in agent_team_assignments to NULL on delete.
--              2. Setting repeat_of_history_id in agent_training_history to NULL on delete.
--              3. Cascading deletion from training_batches to agent_training_history.
-- ============================================================================

-- 1. In agent_team_assignments, allow ON DELETE SET NULL for source_training_history_id
-- so that team assignments are preserved without blocking deletion of training records
alter table if exists public.agent_team_assignments
  drop constraint if exists agent_team_assignments_source_training_history_id_fkey,
  add constraint agent_team_assignments_source_training_history_id_fkey
    foreign key (source_training_history_id) references public.agent_training_history(id) on delete set null;

-- 2. In agent_training_history, allow ON DELETE SET NULL for repeat_of_history_id
alter table if exists public.agent_training_history
  drop constraint if exists agent_training_history_repeat_of_history_id_fkey,
  add constraint agent_training_history_repeat_of_history_id_fkey
    foreign key (repeat_of_history_id) references public.agent_training_history(id) on delete set null;

-- 3. In agent_training_history, allow ON DELETE CASCADE for batch_id
-- so that deleting a training_batch automatically cascades to its training history rows
alter table if exists public.agent_training_history
  drop constraint if exists agent_training_history_batch_id_fkey,
  add constraint agent_training_history_batch_id_fkey
    foreign key (batch_id) references public.training_batches(id) on delete cascade;

notify pgrst, 'reload schema';
