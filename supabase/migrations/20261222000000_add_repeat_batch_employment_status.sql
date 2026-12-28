-- ============================================================================
-- Migration: Add repeat_batch to agents.employment_status
-- ============================================================================

alter table public.agents
  drop constraint if exists agents_employment_status_check,
  add constraint agents_employment_status_check
    check (employment_status in (
      'active',
      'inactive',
      'resigned',
      'repeat_batch'
    ));

-- Reload schema cache
notify pgrst, 'reload schema';
