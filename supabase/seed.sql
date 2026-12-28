-- ============================================================================
-- AGENT TRAINING & WORKFORCE MONITORING SYSTEM
-- Development Seed Data
-- ============================================================================

-- 1. Seed Teams
insert into public.teams (id, team_code, team_name, team_leader_name, description, target_hc, actual_hc, is_active)
values
  ('11111111-1111-1111-1111-111111111111', 'TEAM-ALPHA', 'Collection Alpha', 'Budi Pratama', 'Desk collection prime accounts', 12, 5, true),
  ('22222222-2222-2222-2222-222222222222', 'TEAM-BRAVO', 'Collection Bravo', 'Siti Rahma', 'Early bucket recovery team', 15, 8, true),
  ('33333333-3333-3333-3333-333333333333', 'TEAM-CHARLIE', 'Inbound Care', 'Ahmad Dani', 'Customer support and verification', 10, 6, true),
  ('44444444-4444-4444-4444-444444444444', 'TEAM-DELTA', 'Retention Delta', 'Dewi Lestari', 'Special retention & VIP service', 8, 8, true)
on conflict (team_code) do update set
  target_hc = excluded.target_hc,
  actual_hc = excluded.actual_hc;

-- 2. Seed Manpower Targets
insert into public.manpower_targets (team_id, target_hc, effective_from, notes)
values
  ('11111111-1111-1111-1111-111111111111', 12, '2026-01-01', 'Q1 Target for Alpha'),
  ('22222222-2222-2222-2222-222222222222', 15, '2026-01-01', 'Q1 Target for Bravo'),
  ('33333333-3333-3333-3333-333333333333', 10, '2026-01-01', 'Q1 Target for Charlie'),
  ('44444444-4444-4444-4444-444444444444', 8, '2026-01-01', 'Q1 Target for Delta')
on conflict do nothing;

-- 3. Seed Training Batches (Enforcing 1 to 14 days duration)
insert into public.training_batches (id, batch_code, batch_name, start_date, duration_days, trainer_name, target_agents, notes, status)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'BATCH-2026-001', 'Intake Jan Batch 1', '2026-01-05', 14, 'Coach Rendra', 20, 'Graduated batch', 'completed'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'BATCH-2026-002', 'Intake Feb Batch 2', '2026-02-02', 14, 'Coach Nadia', 20, 'Current ongoing batch', 'ongoing'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'BATCH-2026-003', 'Intake Mar Batch 3', '2026-03-01', 10, 'Coach Rendra', 15, 'Upcoming batch', 'upcoming')
on conflict (batch_code) do nothing;

-- 4. Seed Master Agents
insert into public.agents (id, employee_id, full_name, phone, email, employment_status, notes)
values
  ('a1111111-0000-0000-0000-000000000001', 'AGT-001', 'Rizky Ramadhan', '081234567801', 'rizky.r@example.com', 'active', 'Fast learner'),
  ('a1111111-0000-0000-0000-000000000002', 'AGT-002', 'Annisa Putri', '081234567802', 'annisa.p@example.com', 'active', 'High negotiation skill'),
  ('a1111111-0000-0000-0000-000000000003', 'AGT-003', 'Bambang Pamungkas', '081234567803', 'bambang.p@example.com', 'active', 'Steady attendance'),
  ('a1111111-0000-0000-0000-000000000004', 'AGT-004', 'Clarissa Devina', '081234567804', 'clarissa.d@example.com', 'active', 'Excellent phone etiquette'),
  ('a1111111-0000-0000-0000-000000000005', 'AGT-005', 'Dimas Setiawan', '081234567805', 'dimas.s@example.com', 'active', 'Good compliance record'),
  ('a1111111-0000-0000-0000-000000000006', 'AGT-006', 'Eka Nurtjahjo', '081234567806', 'eka.n@example.com', 'active', 'Awaiting allocation'),
  ('a1111111-0000-0000-0000-000000000007', 'AGT-007', 'Fajar Hidayat', '081234567807', 'fajar.h@example.com', 'active', 'Awaiting allocation'),
  ('a1111111-0000-0000-0000-000000000008', 'AGT-008', 'Gita Gutawa', '081234567808', 'gita.g@example.com', 'active', 'In training Batch 2')
on conflict (employee_id) do nothing;

-- 5. Seed Training History
insert into public.agent_training_history (
  id, agent_id, batch_id, start_date, end_date, training_status, final_result, final_score, evaluation_date, outcome_notes
)
values
  ('h1111111-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 88.50, '2026-01-18', 'Recommended for Prime Collection'),
  ('h1111111-0000-0000-0000-000000000002', 'a1111111-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 92.00, '2026-01-18', 'High aptitude score'),
  ('h1111111-0000-0000-0000-000000000003', 'a1111111-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 80.00, '2026-01-18', 'Solid fundamentals'),
  ('h1111111-0000-0000-0000-000000000004', 'a1111111-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 85.50, '2026-01-18', 'Strong communication'),
  ('h1111111-0000-0000-0000-000000000005', 'a1111111-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 83.00, '2026-01-18', 'Assigned Bravo'),
  ('h1111111-0000-0000-0000-000000000006', 'a1111111-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 87.00, '2026-01-18', 'Passed, ready to tandem'),
  ('h1111111-0000-0000-0000-000000000007', 'a1111111-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-01-05', '2026-01-18', 'completed', 'passed', 86.00, '2026-01-18', 'Passed, ready to tandem'),
  ('h1111111-0000-0000-0000-000000000008', 'a1111111-0000-0000-0000-000000000008', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2026-02-02', '2026-02-15', 'in_training', 'pending', null, null, null)
on conflict (agent_id, batch_id) do nothing;

-- 6. Seed Operational Team Assignments (Tandem)
insert into public.agent_team_assignments (
  id, agent_id, team_id, source_training_history_id, start_date, assignment_status, assignment_type, notes
)
values
  ('t1111111-0000-0000-0000-000000000001', 'a1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'h1111111-0000-0000-0000-000000000001', '2026-01-19', 'active', 'tandem', 'Initial tandem placement'),
  ('t1111111-0000-0000-0000-000000000002', 'a1111111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'h1111111-0000-0000-0000-000000000002', '2026-01-19', 'active', 'tandem', 'Initial tandem placement'),
  ('t1111111-0000-0000-0000-000000000003', 'a1111111-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'h1111111-0000-0000-0000-000000000003', '2026-01-19', 'active', 'tandem', 'Initial tandem placement'),
  ('t1111111-0000-0000-0000-000000000004', 'a1111111-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'h1111111-0000-0000-0000-000000000004', '2026-01-19', 'active', 'tandem', 'Initial tandem placement'),
  ('t1111111-0000-0000-0000-000000000005', 'a1111111-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'h1111111-0000-0000-0000-000000000005', '2026-01-19', 'active', 'tandem', 'Initial tandem placement')
on conflict do nothing;

-- 7. Seed Initial Notifications
insert into public.notifications (type, title, message, entity_type, entity_id, is_read)
values
  ('allocation_pending', 'Passed Agents Awaiting Tandem', '2 agents have passed Batch 2026-001 and are eligible for team allocation.', 'agent_training_history', null, false),
  ('batch_approaching_end', 'Batch 2026-002 Ending Soon', 'Intake Feb Batch 2 will conclude on 2026-02-15. Ensure evaluations are scheduled.', 'training_batches', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', false),
  ('manpower_shortage', 'Manpower Gap in Team Alpha', 'Team Alpha is currently 10 agents below target headcount.', 'teams', '11111111-1111-1111-1111-111111111111', false)
on conflict do nothing;
