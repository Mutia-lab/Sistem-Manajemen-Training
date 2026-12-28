-- ============================================================================
-- Migration: Add tandem_recommended and tandem_not_recommended to final_result
-- ============================================================================

alter table public.agent_training_history
  drop constraint if exists agent_training_history_final_result_check,
  add constraint agent_training_history_final_result_check
    check (final_result in (
      'pending',
      'passed',
      'failed',
      'resigned',
      'repeat_batch',
      'tandem_recommended',
      'tandem_not_recommended'
    ));

-- Reload schema cache
notify pgrst, 'reload schema';
