-- ============================================================================
-- Migration: Add 'tandem' to training_status & final_result check constraints
-- Created at: 2026-11-17
-- Description: 1. Adds 'tandem' to training_status check constraint.
--              2. Ensures final_result check constraint includes 'tandem',
--                 'tandem_recommended', and 'tandem_not_recommended'.
-- ============================================================================

-- 1. Update training_status check constraint
alter table if exists public.agent_training_history
  drop constraint if exists agent_training_history_training_status_check;

alter table if exists public.agent_training_history
  add constraint agent_training_history_training_status_check
    check (training_status in (
      'registered',
      'in_training',
      'tandem',
      'evaluation',
      'completed',
      'withdrawn'
    ));

-- 2. Update final_result check constraint
alter table if exists public.agent_training_history
  drop constraint if exists agent_training_history_final_result_check;

alter table if exists public.agent_training_history
  add constraint agent_training_history_final_result_check
    check (final_result in (
      'pending',
      'passed',
      'failed',
      'resigned',
      'repeat_batch',
      'tandem',
      'tandem_recommended',
      'tandem_not_recommended'
    ));

notify pgrst, 'reload schema';
