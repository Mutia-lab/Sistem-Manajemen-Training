-- Allow 'backup_bayangan' as an explicit assignment_type on agent_team_assignments
alter table public.agent_team_assignments
  drop constraint if exists agent_team_assignments_assignment_type_check;

alter table public.agent_team_assignments
  add constraint agent_team_assignments_assignment_type_check
  check (assignment_type in ('tandem', 'transfer', 'reassignment', 'backup_bayangan'));
