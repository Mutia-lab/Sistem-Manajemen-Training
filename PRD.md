# AGENT TRAINING & WORKFORCE MONITORING SYSTEM

## PRD + Technical Development Blueprint

**Document version:** 1.1\
**Status:** Development-ready specification\
**Database:** Supabase PostgreSQL\
**Frontend:** Next.js App Router + TypeScript\
**Primary role:** Admin only\
**Product type:** Internal enterprise web application

------------------------------------------------------------------------

# 1. Product Overview

## 1.1 Product vision

Build a centralized, responsive, real-time web application to manage the
complete agent lifecycle:

1.  Agent registration into a training batch.
2.  Training progress and duration monitoring.
3.  Final evaluation and outcome tracking.
4.  Tandem/team assignment after passing training.
5.  Team headcount and manpower-gap monitoring.
6.  Daily attendance recording and reporting.
7.  Management dashboards, analytics, notifications, and audit history.

The application must be a functional operational system, not a static
dashboard prototype. All displayed metrics must be derived from
persisted database records.

## 1.2 Business objectives

-   Centralize training and workforce data.
-   Eliminate repetitive spreadsheet-based calculations.
-   Enforce a maximum training duration of 14 calendar days.
-   Preserve agent training and team-assignment history.
-   Automatically calculate actual headcount, manpower shortage, and
    fulfillment.
-   Make agent allocation decisions easier.
-   Provide real-time operational visibility for administrators.
-   Maintain traceable changes through activity logs.

## 1.3 Users and access

The initial product has one application role: `admin`.

There is no public registration. Admin accounts are provisioned through
a secure administrative process. All protected application routes and
database access must enforce authorization.

## 1.4 Scope

### In scope

-   Admin login, logout, forgot/reset password.
-   Admin profile.
-   Training batch CRUD.
-   Agent master data CRUD.
-   Bulk agent import from Excel.
-   Agent training history and status transitions.
-   Training outcome management.
-   Team CRUD.
-   Agent tandem/team assignments and transfer history.
-   Attendance entry and reporting.
-   Team manpower target management.
-   Automatic manpower calculations.
-   Allocation recommendations and confirmation.
-   Dashboard KPIs and charts.
-   Filters, search, pagination, export.
-   Notifications.
-   Activity/audit logs.
-   Responsive desktop, tablet, and mobile UI.

### Out of scope for initial release

-   Public agent login or self-service portal.
-   Multiple permission levels beyond Admin.
-   Payroll and compensation.
-   Automated attendance hardware/biometric integration.
-   Direct integration with telephony, dialer, HRIS, or collection
    systems.
-   Automated agent performance scoring from call recordings.
-   AI-based candidate selection.

------------------------------------------------------------------------

# 2. Core Business Definitions

Use these definitions consistently throughout the application.

  -----------------------------------------------------------------------
  Term                                Definition
  ----------------------------------- -----------------------------------
  Agent                               A person tracked by the system,
                                      identified by a unique Employee ID.

  Training batch                      A scheduled group of agents
                                      participating in a training
                                      program.

  Training history                    One agent's participation record in
                                      one specific batch.

  Passed                              Agent has passed final evaluation
                                      and is eligible for tandem
                                      allocation.

  Failed                              Agent has not passed final
                                      evaluation.

  Resigned                            Agent withdrew from the training
                                      process or employment, with
                                      reason/date recorded where
                                      available.

  Repeat Batch                        Agent is required to attend another
                                      batch; the previous training
                                      history remains preserved.

  Tandem                              Assignment of a passed agent to an
                                      operational team.

  Target HC                           Required/ideal number of active
                                      agents for a team.

  Actual HC                           Number of agents with a currently
                                      active team assignment.

  Minus HC                            Unfilled headcount:
                                      `max(Target HC - Actual HC, 0)`.

  Over capacity                       Actual HC exceeds Target HC.

  Fulfillment                         `Actual HC / Target HC * 100`, with
                                      zero-target handling.

  Scheduled agent                     Active assigned agent expected to
                                      work on the relevant attendance
                                      date.
  -----------------------------------------------------------------------

Important: an agent's training status, employment status, and team
assignment status are separate concepts. Do not overload one status
field to represent all lifecycle states.

------------------------------------------------------------------------

# 3. Product Modules and Functional Requirements

## 3.1 Authentication

### Requirements

-   Login with email and password using Supabase Auth.
-   Logout.
-   Forgot password and password reset.
-   Persist authenticated session securely.
-   Redirect unauthenticated users to `/login`.
-   Redirect authenticated users away from login to `/dashboard`.
-   No public sign-up page.
-   Only provisioned and authorized admin accounts can access the
    application.
-   Provide clear loading, invalid-credential, expired-session, and
    network-error states.

### Security requirements

-   Never store raw passwords in application tables.
-   Never expose the Supabase service-role/secret key to the browser.
-   Use server-side authorization checks for protected operations.
-   Enable RLS on all application tables.
-   Do not assume that hiding a button is authorization.
-   Admin provisioning must be performed through a trusted server-side
    process or Supabase dashboard.

## 3.2 Dashboard

The dashboard is the default page after login.

### Global filters

-   Date range.
-   Training batch.
-   Team.
-   Training status.
-   Agent employment/operational status.

Filter state must be reflected in all relevant KPI cards, tables, and
charts. Clearly distinguish global filters from module-specific filters.

### KPI cards

-   Agents currently in training.
-   Active operational agents.
-   Passed agents awaiting allocation.
-   Total team target HC.
-   Total actual HC.
-   Total manpower shortage.
-   Present agents today.
-   Attendance rate today.

### Charts

-   Training status distribution: donut chart.
-   Training outcomes by batch: bar chart.
-   Team manpower fulfillment: horizontal bar chart.
-   Attendance trend: line chart.
-   Agent allocation by team: bar chart.
-   Monthly training completion/pass trend: line chart.

### Dashboard rules

-   All data must come from Supabase queries/views.
-   Do not hardcode metrics or chart series.
-   Show loading skeletons, empty states, and error states.
-   Tooltips must explain values and denominators.
-   Charts must be responsive.
-   Realtime changes should update relevant data without a full page
    reload.
-   Dashboard date filters must use a clearly documented timezone
    policy. Default application timezone: `Asia/Jakarta`.

## 3.3 Training Batch Management

### Batch fields

-   `id`: UUID.
-   `batch_code`: unique human-readable code.
-   `batch_name`: required.
-   `start_date`: required.
-   `duration_days`: integer from 1 to 14.
-   `end_date`: derived date.
-   `trainer_name`: optional.
-   `target_agents`: optional non-negative integer.
-   `notes`: optional.
-   `status`: `upcoming`, `ongoing`, `completed`, `cancelled`.
-   `created_at`, `updated_at`, `created_by`, `updated_by`.

### Business rules

-   Training duration is between 1 and 14 calendar days inclusive.
-   Start date is day 1. Therefore
    `end_date = start_date + duration_days - 1`.
-   Example: start date 1 December and duration 14 days means end date
    14 December.
-   `end_date` must be calculated on the server/database, not trusted
    from a browser input.
-   A batch can contain many agent training records.
-   Deleting a batch with linked training histories must be prevented.
    Use archive/cancel behavior or explicit safe handling.
-   Batch status should be derived or validated against dates and
    completion state; do not silently mark a batch completed if agent
    evaluations remain unresolved.
-   Batch updates must not silently overwrite an agent-specific training
    start date if the product later supports individual start dates.

### Batch screens

-   Batch list with search, filters, sorting, pagination.
-   Create/edit batch form.
-   Batch detail page with summary KPIs.
-   Agent roster tab.
-   Training outcomes tab.
-   Import agents action.
-   Export batch roster action.

## 3.4 Agent Master Data

### Agent fields

-   `id`: UUID.
-   `employee_id`: unique and required.
-   `full_name`: required.
-   `phone`: optional.
-   `email`: optional.
-   `employment_status`: `active`, `inactive`, `resigned`.
-   `notes`: optional.
-   `created_at`, `updated_at`.

Do not store batch or team as a single permanent field on the agent
master record. Those are historical relationships and belong in their
own tables.

### Agent features

-   Create, view, edit, archive.
-   Search by Employee ID and name.
-   Filter by employment status.
-   View full agent lifecycle timeline.
-   View all training history.
-   View current team assignment and past assignments.
-   Prevent duplicate Employee ID values.

## 3.5 Agent Training History

Each training participation is a separate record. An agent repeating a
batch receives a new training-history record; the previous record must
remain intact.

### Fields

-   `id`: UUID.
-   `agent_id`: FK to agents.
-   `batch_id`: FK to training batches.
-   `start_date`: date.
-   `end_date`: date, derived using the applicable training duration
    unless an explicitly approved individual schedule is introduced.
-   `training_status`: `registered`, `in_training`, `evaluation`,
    `completed`, `withdrawn`.
-   `final_result`: `pending`, `passed`, `failed`, `resigned`,
    `repeat_batch`.
-   `final_score`: optional numeric value.
-   `evaluation_date`: optional date.
-   `outcome_notes`: optional.
-   `repeat_of_history_id`: optional self-reference to previous history.
-   `created_at`, `updated_at`, `created_by`, `updated_by`.

### Status rules

-   New record begins as `registered`.
-   When training starts, status becomes `in_training`.
-   When training is complete and awaiting assessment, status becomes
    `evaluation`.
-   Evaluation must result in a final outcome.
-   `passed` makes the agent eligible for tandem allocation.
-   `failed` does not make the agent eligible for tandem.
-   `resigned` removes the agent from active training counts and
    requires a withdrawal date/reason where available.
-   `repeat_batch` requires creation of a new training-history record in
    a later batch; retain the previous history and link it through
    `repeat_of_history_id`.
-   A passed agent must not be allocated twice to different active
    teams.
-   Status changes must be logged with actor, timestamp, previous value,
    and new value.
-   Enforce valid transitions in server-side business logic.

### Training metrics

-   Pass rate = passed / (passed + failed) \* 100.
-   Exclude withdrawn/resigned and pending records from the pass-rate
    denominator.
-   Completion rate must have an explicit denominator. Recommended:
    completed evaluation records / all non-withdrawn training records in
    the selected batch.
-   Average duration should be calculated from actual training start and
    end dates for completed records.

## 3.6 Bulk Excel Import

### Supported format

-   `.xlsx` initially; optionally `.csv`.
-   Provide a downloadable template.
-   Validate file type and maximum file size.
-   Parse on the server or in a controlled import workflow.
-   Do not trust client-side validation alone.

### Template columns

  Column        Required
  ------------- ----------
  employee_id   Yes
  full_name     Yes
  phone         No
  email         No
  start_date    Yes
  notes         No

Batch ID is selected in the import UI, not repeated in every row.

### Import workflow

1.  Admin selects target batch.
2.  Admin downloads template if needed.
3.  Admin uploads file.
4.  System parses rows.
5.  System validates each row.
6.  Preview valid and invalid rows.
7.  Admin confirms import.
8.  Persist valid rows atomically or in clearly tracked chunks.
9.  Show import summary.
10. Allow download of error report.

### Validation

-   Employee ID required and normalized.
-   Name required.
-   Date must be valid.
-   Duplicate Employee ID within the file must be flagged.
-   Existing Employee ID must not create a duplicate master agent.
-   Existing agent behavior must be explicit: offer to attach the
    existing agent to the selected batch only if no duplicate training
    participation exists.
-   Prevent duplicate agent + batch training records.
-   Invalid rows must be clearly identified with row number and reason.
-   Import must be idempotent where possible.
-   Use an import job record if imports may be large.
-   Avoid partial, untraceable writes.

### Import result

Show: - Total rows. - Valid rows. - Imported rows. - Skipped
duplicates. - Failed rows. - Downloadable error workbook/CSV.

## 3.7 Team Management

### Team fields

-   `id`: UUID.
-   `team_code`: unique.
-   `team_name`: required.
-   `team_leader_name`: optional.
-   `description`: optional.
-   `is_active`: boolean.
-   `created_at`, `updated_at`.

### Team features

-   Create, view, edit, archive.
-   Search and filter.
-   Team detail with current roster.
-   Current target HC.
-   Actual HC.
-   Minus HC.
-   Over-capacity indicator.
-   Attendance summary.
-   Assignment history.

Prevent deleting a team that has historical assignments. Prefer archive.

## 3.8 Team Assignments / Tandem

Use a dedicated assignment-history table.

### Fields

-   `id`: UUID.
-   `agent_id`: FK.
-   `team_id`: FK.
-   `start_date`: date.
-   `end_date`: nullable date.
-   `assignment_status`: `active`, `ended`.
-   `assignment_type`: optional (`tandem`, `transfer`, `reassignment`).
-   `notes`: optional.
-   `created_at`, `updated_at`, `created_by`.

### Business rules

-   Only agents with a passed training history may receive their first
    operational assignment.
-   An agent may have at most one active team assignment.
-   Assignment creation, transfer, and termination must run
    transactionally.
-   A transfer closes the previous assignment and creates a new one in
    one transaction.
-   Actual HC is derived from active assignments and active agent
    status.
-   Agent resignation must close the active assignment as part of a
    controlled workflow.
-   Assignment history must never be overwritten to represent a
    transfer.
-   Require admin confirmation before committing allocation.
-   Record the source training history used to qualify an agent for the
    first assignment where applicable.

## 3.9 Attendance Management

### Attendance statuses

-   `present`
-   `late`
-   `absent`
-   `sick`
-   `leave`
-   `permission`
-   `off_day`
-   `holiday`

`late` counts as present for attendance rate, but must remain separately
reportable.

### Attendance fields

-   `id`: UUID.
-   `agent_id`: FK.
-   `team_id`: FK snapshot for the team on the attendance date.
-   `attendance_date`: date.
-   `status`: enum.
-   `check_in_time`: optional time.
-   `notes`: optional.
-   `recorded_by`: admin ID.
-   `created_at`, `updated_at`.

### Rules

-   One attendance record per agent per date.
-   Only agents with an active assignment on the attendance date should
    appear in the scheduled roster by default.
-   `off_day` and `holiday` are excluded from scheduled-agent
    denominator.
-   `leave`, `sick`, `permission`, and `absent` remain visible as
    separate statuses. Define whether approved leave is included in the
    attendance-rate denominator; recommended default: exclude approved
    leave and off days, but document this policy and make it
    configurable.
-   `present` and `late` count as present.
-   Attendance edits must be logged.
-   Bulk attendance entry by team/date is required.
-   Provide missing-attendance indicator for scheduled agents without a
    record.

### Attendance rate

Recommended default:
`(present + late) / eligible_scheduled_agents * 100`

The denominator excludes off days, holidays, and approved
leave/permission according to the configured attendance policy. Do not
count missing records as present.

## 3.10 Manpower Targets and Calculations

### Target history

Use effective-dated target records so historical reporting remains
correct.

Fields: - `id`: UUID. - `team_id`: FK. - `target_hc`: non-negative
integer. - `effective_from`: date. - `effective_to`: nullable date. -
`notes`: optional. - `created_at`, `updated_at`, `created_by`.

Only one target record may be effective for a team on a given date.

### Calculations

`actual_hc = count of active assignments for agents whose employment_status = active, as of the requested date`

`minus_hc = greatest(target_hc - actual_hc, 0)`

`over_capacity_hc = greatest(actual_hc - target_hc, 0)`

`fulfillment_rate = actual_hc / target_hc * 100`

When target HC is zero, show fulfillment as `N/A` rather than dividing
by zero.

### Team status

-   `shortage`: actual \< target.
-   `full`: actual = target.
-   `over_capacity`: actual \> target.
-   `inactive`: team is inactive.

### Global summary

Sum team targets and actual HC across active teams using the same
effective date. Global shortage is calculated from global target and
global actual, not by adding percentages.

## 3.11 Allocation Planning

### Inputs

-   Teams and their current target/actual/shortage.
-   Passed agents awaiting allocation.
-   Admin-defined team priority (optional).
-   Team active/inactive status.

### Recommendations

-   Show teams with shortage.
-   Show available passed agents.
-   Recommend allocation quantity up to each team's shortage.
-   Sort by shortage descending by default; allow admin to adjust
    priority.
-   Show projected target, actual, and remaining shortage before
    confirmation.
-   Do not automatically assign agents without admin confirmation.
-   Do not allocate more agents than available.
-   Prevent an agent with an active assignment from being selected.
-   Recalculate live values immediately after confirmed allocation.

### Example

Team A shortage 2, Team C shortage 4, Team D shortage 2; six agents are
available. The system may recommend Team C = 4 and Team A = 2 based on
shortage-first ordering. This is a recommendation, not an automatic
final decision.

## 3.12 Notifications

In-app notifications for: - Batch approaching end date. - Batch past end
date with unresolved evaluation. - Passed agents awaiting allocation. -
Team manpower shortage. - Team over capacity. - Missing attendance
records. - Failed Excel import.

Notification fields: - `id` - `type` - `title` - `message` -
`entity_type` - `entity_id` - `is_read` - `created_at` - `read_at`

Avoid duplicate notifications for the same unresolved condition.
Notifications should link to the relevant record.

## 3.13 Activity Logs

Log important create/update/archive/status/assignment/import actions.

Fields: - `id` - `actor_admin_id` - `action` - `entity_type` -
`entity_id` - `old_values` JSONB - `new_values` JSONB - `created_at` -
optional request/correlation ID

Activity logs must be append-only from the application perspective. Do
not provide ordinary UI actions to edit or delete audit records.

------------------------------------------------------------------------

# 4. UI/UX and Visual Direction

## 4.1 Visual direction: Soft Pink + White

The interface must use a refined combination of **`#EEC0C8` and white**,
with a clean enterprise dashboard aesthetic.

This should feel modern, calm, polished, and professional---not
childish, overly decorative, or like a generic AI-generated dashboard.

### Core palette

  -----------------------------------------------------------------------
  Token                   Color                   Usage
  ----------------------- ----------------------- -----------------------
  Primary pink            `#EEC0C8`               Primary brand accent,
                                                  selected states, subtle
                                                  highlights

  White                   `#FFFFFF`               Main surfaces, cards,
                                                  forms

  Soft pink background    `#FAF1F3`               Selected panels, subtle
                                                  page accents

  Deep rose               `#9B6672`               Text/icon accent on
                                                  pink surfaces

  Dark text               `#25232A`               Main text

  Muted text              `#77727A`               Secondary text

  Border                  `#EEE7E9`               Dividers and outlines

  Success                 `#238568`               Passed, present,
                                                  healthy status

  Warning                 `#C58A35`               Pending, approaching
                                                  deadline

  Danger                  `#C65D69`               Failed, shortage,
                                                  destructive actions

  Info                    `#557DA8`               Informational states
  -----------------------------------------------------------------------

### Color usage rules

-   White is the dominant surface color.
-   `#EEC0C8` is the primary brand accent, not a background for every
    component.
-   Use a very light pink tint for sidebar selection, chips, and subtle
    section highlights.
-   Use deep rose or dark text for readable text on pink backgrounds.
-   Do not use pale pink for small text because of insufficient
    contrast.
-   Success, warning, danger, and info retain distinct semantic colors.
-   Avoid gradients unless used sparingly for a subtle decorative
    accent.
-   Avoid excessive shadows, glassmorphism, neon colors, and oversized
    decorative cards.

### Design personality

-   Minimal, premium, calm, professional.
-   Clear visual hierarchy.
-   Strong typography and consistent spacing.
-   Thin borders and restrained shadows.
-   Data-dense but not cluttered.
-   Use whitespace intentionally.
-   Avoid generic AI dashboard patterns such as excessive rounded cards,
    random decorative blobs, meaningless charts, and repeated gradient
    panels.

## 4.2 Typography and components

-   Recommended font: Inter or Geist Sans.
-   Use consistent type scale and line heights.
-   Use tabular numerals for KPI values and tables.
-   Use Lucide icons consistently.
-   Use accessible labels and keyboard-operable controls.
-   Use confirmation dialogs for destructive or irreversible actions.
-   Use toasts for operation feedback.
-   Use skeleton loading states.
-   Provide empty, error, success, and permission-denied states.

## 4.3 Application shell

Desktop: - Collapsible left sidebar. - Top header with breadcrumb, page
title, notifications, and admin profile. - Main content with responsive
grid. - Tables with filter toolbar and pagination.

Mobile: - Compact header. - Navigation drawer or bottom navigation where
appropriate. - KPI cards in one column or two compact columns. - Tables
become horizontally scrollable or use mobile-friendly list rows. - Forms
use full-width controls. - Avoid horizontal page overflow.

## 4.4 Required pages

1.  `/login`
2.  `/dashboard`
3.  `/training/batches`
4.  `/training/batches/new`
5.  `/training/batches/[id]`
6.  `/training/agents`
7.  `/training/agents/[id]`
8.  `/workforce/teams`
9.  `/workforce/teams/[id]`
10. `/workforce/assignments`
11. `/workforce/allocation`
12. `/workforce/attendance`
13. `/reports/training`
14. `/reports/attendance`
15. `/reports/manpower`
16. `/notifications`
17. `/settings/profile`
18. `/settings/system`
19. `/settings/activity-logs`

Use route groups/layouts where useful. Protected pages must be protected
server-side.

------------------------------------------------------------------------

# 5. Technical Architecture

## 5.1 Recommended stack

  Layer            Technology
  ---------------- ------------------------------------------------
  Framework        Next.js App Router
  Language         TypeScript, strict mode
  Styling          Tailwind CSS
  UI primitives    shadcn/ui
  Icons            Lucide React
  Database         Supabase PostgreSQL
  Authentication   Supabase Auth
  Realtime         Supabase Realtime
  Storage          Supabase Storage if file retention is required
  Forms            React Hook Form
  Validation       Zod
  Tables           TanStack Table
  Charts           Recharts
  Excel parsing    SheetJS (`xlsx`) or ExcelJS
  Date handling    date-fns
  Notifications    In-app database notifications
  Deployment       Vercel or approved hosting

Use current stable, mutually compatible package versions. Do not invent
package APIs. Check installed package versions and official
documentation when implementing.

## 5.2 Architecture principles

-   PostgreSQL is the source of truth.
-   Use server-side queries/actions for protected data mutations.
-   Use Supabase SSR-compatible client setup for Next.js.
-   Use a browser Supabase client only for authorized client-side
    features such as Realtime subscriptions.
-   Validate all mutation inputs with Zod on the server.
-   Enforce critical business rules in database constraints/functions as
    well as application logic.
-   Use database transactions for multi-step assignment/transfer/import
    operations.
-   Use database views or RPC functions for aggregate metrics.
-   Realtime events should invalidate/refetch affected queries; do not
    treat client event payloads as the sole source of truth.
-   Keep secrets on the server.
-   Never use service-role credentials in client components.

## 5.3 Suggested project structure

``` text
agent-workforce/
├── public/
│   ├── images/
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   ├── (protected)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   ├── training/
│   │   │   │   ├── batches/
│   │   │   │   └── agents/
│   │   │   ├── workforce/
│   │   │   │   ├── teams/
│   │   │   │   ├── assignments/
│   │   │   │   ├── allocation/
│   │   │   │   └── attendance/
│   │   │   ├── reports/
│   │   │   ├── notifications/
│   │   │   └── settings/
│   │   ├── auth/
│   │   │   └── callback/
│   │   ├── api/
│   │   │   └── imports/
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── training/
│   │   ├── workforce/
│   │   ├── attendance/
│   │   ├── charts/
│   │   └── shared/
│   ├── features/
│   │   ├── auth/
│   │   ├── training/
│   │   ├── agents/
│   │   ├── teams/
│   │   ├── assignments/
│   │   ├── attendance/
│   │   ├── manpower/
│   │   ├── imports/
│   │   └── notifications/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── middleware.ts
│   │   ├── auth/
│   │   ├── validations/
│   │   ├── utils/
│   │   ├── dates/
│   │   └── constants/
│   ├── hooks/
│   ├── types/
│   │   ├── database.types.ts
│   │   └── app.types.ts
│   └── middleware.ts
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── .gitignore
├── components.json
├── package.json
├── tsconfig.json
└── README.md
```

The structure is a recommendation, not a requirement to create empty
files. Create modules when implementing their features.

------------------------------------------------------------------------

# 6. Supabase Database Blueprint

## 6.1 Database conventions

-   Use UUID primary keys generated by `gen_random_uuid()`.
-   Use `timestamptz` for timestamps.
-   Use `date` for calendar dates.
-   Use foreign keys with intentional delete behavior.
-   Use check constraints for enumerated values if PostgreSQL enums are
    not used.
-   Add indexes to foreign keys and commonly filtered columns.
-   Use `created_at` and `updated_at`.
-   Use an `updated_at` trigger.
-   Store all timestamps in UTC; render calendar dates using the
    configured `Asia/Jakarta` business timezone.
-   Avoid storing derived counts that can be computed reliably from
    source records.

## 6.2 Initial SQL migration

Create a migration file under `supabase/migrations/` and adapt it after
reviewing the schema. This is the baseline schema; implement and test it
against a fresh Supabase project.

``` sql
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.training_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text not null unique,
  batch_name text not null,
  start_date date not null,
  duration_days integer not null check (duration_days between 1 and 14),
  end_date date generated always as
    (start_date + (duration_days - 1)) stored,
  trainer_name text,
  target_agents integer not null default 0 check (target_agents >= 0),
  notes text,
  status text not null default 'upcoming'
    check (status in ('upcoming','ongoing','completed','cancelled')),
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null unique,
  full_name text not null,
  phone text,
  email text,
  employment_status text not null default 'active'
    check (employment_status in ('active','inactive','resigned')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agent_training_history (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  batch_id uuid not null references public.training_batches(id) on delete restrict,
  start_date date not null,
  end_date date not null,
  training_status text not null default 'registered'
    check (training_status in ('registered','in_training','evaluation','completed','withdrawn')),
  final_result text not null default 'pending'
    check (final_result in ('pending','passed','failed','resigned','repeat_batch')),
  final_score numeric(6,2),
  evaluation_date date,
  outcome_notes text,
  repeat_of_history_id uuid references public.agent_training_history(id) on delete restrict,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, batch_id),
  check (end_date >= start_date),
  check (final_score is null or final_score between 0 and 100)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  team_code text not null unique,
  team_name text not null,
  team_leader_name text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agent_team_assignments (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  team_id uuid not null references public.teams(id) on delete restrict,
  source_training_history_id uuid references public.agent_training_history(id) on delete restrict,
  start_date date not null,
  end_date date,
  assignment_status text not null default 'active'
    check (assignment_status in ('active','ended')),
  assignment_type text not null default 'tandem'
    check (assignment_type in ('tandem','transfer','reassignment')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (
    (assignment_status = 'active' and end_date is null)
    or
    (assignment_status = 'ended' and end_date is not null)
  )
);

create unique index one_active_assignment_per_agent
on public.agent_team_assignments(agent_id)
where assignment_status = 'active';

create index idx_training_history_batch on public.agent_training_history(batch_id);
create index idx_training_history_agent on public.agent_training_history(agent_id);
create index idx_assignments_team on public.agent_team_assignments(team_id);
create index idx_assignments_agent on public.agent_team_assignments(agent_id);
create index idx_agents_employee_id on public.agents(employee_id);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete restrict,
  team_id uuid not null references public.teams(id) on delete restrict,
  attendance_date date not null,
  status text not null check (
    status in ('present','late','absent','sick','leave','permission','off_day','holiday')
  ),
  check_in_time time,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, attendance_date)
);

create index idx_attendance_date on public.attendance(attendance_date);
create index idx_attendance_team_date on public.attendance(team_id, attendance_date);

create table public.manpower_targets (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete restrict,
  target_hc integer not null check (target_hc >= 0),
  effective_from date not null,
  effective_to date,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from)
);

create index idx_manpower_targets_team_dates
on public.manpower_targets(team_id, effective_from, effective_to);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  message text not null,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_admin_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  correlation_id text,
  created_at timestamptz not null default now()
);

-- Apply updated_at trigger to mutable tables.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','training_batches','agents','agent_training_history',
    'teams','agent_team_assignments','attendance','manpower_targets'
  ]
  loop
    execute format(
      'create trigger set_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;
```

### Important schema implementation notes

1.  The generated `end_date` in `training_batches` is correct for a
    batch-wide schedule. The agent history `end_date` should be
    populated and validated against the batch schedule unless an
    approved individual schedule is supported.
2.  Add a database constraint or trigger to prevent overlapping
    effective manpower target periods for the same team. PostgreSQL
    exclusion constraints with `daterange` are a suitable approach.
3.  The partial unique index prevents two active assignments per agent.
4.  Enforce passed-training eligibility in a trusted database
    function/transaction or server-side action. Do not rely only on UI
    filtering.
5.  The schema above is a starting migration, not a substitute for
    testing all lifecycle transitions and RLS policies.
6.  For agent resignation, close the active assignment and update
    employment status in one transaction.
7.  Consider adding an `import_jobs` table if large Excel imports need
    resumability and detailed audit history.

## 6.3 Manpower view

Create a view or RPC to calculate current manpower. The query must
select the target record effective on the requested date and count
active assignments for active agents.

Conceptual SQL:

``` sql
-- Illustrative query; implement as a date-parameterized view/RPC
-- if historical as-of-date reporting is required.
select
  t.id as team_id,
  t.team_code,
  t.team_name,
  coalesce(mt.target_hc, 0) as target_hc,
  count(distinct a.id) filter (
    where a.employment_status = 'active'
      and ata.assignment_status = 'active'
  ) as actual_hc,
  greatest(
    coalesce(mt.target_hc, 0) -
    count(distinct a.id) filter (
      where a.employment_status = 'active'
        and ata.assignment_status = 'active'
    ),
    0
  ) as minus_hc
from public.teams t
left join public.manpower_targets mt
  on mt.team_id = t.id
 and current_date >= mt.effective_from
 and (mt.effective_to is null or current_date <= mt.effective_to)
left join public.agent_team_assignments ata
  on ata.team_id = t.id
 and ata.assignment_status = 'active'
left join public.agents a on a.id = ata.agent_id
where t.is_active = true
group by t.id, t.team_code, t.team_name, mt.target_hc;
```

For production, ensure there cannot be multiple target rows effective on
the same date for a team. Prefer a parameterized RPC for historical
reporting and timezone-aware business dates.

## 6.4 RLS policy strategy

Enable RLS on every application table.

Because this is a single-role internal application: - Authenticated
users must have a matching `profiles` row with role `admin`. - All
application read/write policies must check the authorized admin role. -
Anonymous users must have no access to operational data. - Do not permit
users to self-assign the admin role. - Protect profile role updates;
role changes must not be possible through ordinary profile update
operations. - Use a secure provisioning flow to create profile
records. - Audit sensitive mutations.

Example helper function (review security-definer behavior and grants
before production):

``` sql
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
```

Example policy pattern, to be applied deliberately to each table:

``` sql
alter table public.agents enable row level security;

create policy "admin can read agents"
on public.agents
for select
to authenticated
using (public.is_admin());

create policy "admin can insert agents"
on public.agents
for insert
to authenticated
with check (public.is_admin());

create policy "admin can update agents"
on public.agents
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());
```

Create appropriate policies for every table, including delete/archive
behavior. Do not assume one table's policy automatically protects
related tables. Test with anonymous, authenticated non-admin, and admin
sessions.

## 6.5 Realtime

-   Enable Realtime only for tables whose changes must be observed by
    clients.
-   Subscribe to relevant changes for agents, training history, teams,
    assignments, attendance, targets, and notifications.
-   On event, invalidate/refetch the relevant query keys.
-   Avoid one global subscription that refreshes the entire application
    for every event.
-   Unsubscribe on component unmount.
-   Handle reconnect and stale data states.
-   RLS must still protect data access.

------------------------------------------------------------------------

# 7. Server Actions and API Contracts

Use server actions or route handlers for protected mutations. The exact
implementation may vary, but behavior and validation must remain
consistent.

## 7.1 Required operations

### Authentication

-   `signIn(email, password)`
-   `signOut()`
-   `requestPasswordReset(email)`
-   `updatePassword(newPassword)`

### Training

-   `createTrainingBatch(input)`
-   `updateTrainingBatch(id, input)`
-   `archiveTrainingBatch(id)`
-   `getTrainingBatches(filters)`
-   `getTrainingBatchDetail(id)`
-   `createAgent(input)`
-   `updateAgent(id, input)`
-   `archiveAgent(id)`
-   `createTrainingHistory(input)`
-   `updateTrainingStatus(id, input)`
-   `recordTrainingOutcome(id, input)`
-   `getAgentLifecycle(agentId)`

### Import

-   `previewAgentImport(batchId, file)`
-   `commitAgentImport(importToken)`
-   `downloadImportErrorReport(importId)`

The import preview token must be short-lived and bound to the
authenticated admin and validated file content. Never trust a
client-supplied list of validated rows at commit time.

### Teams and assignments

-   `createTeam(input)`
-   `updateTeam(id, input)`
-   `archiveTeam(id)`
-   `createManpowerTarget(input)`
-   `getManpowerSummary(asOfDate)`
-   `getAllocationCandidates()`
-   `previewAllocation(input)`
-   `confirmAllocation(input)`
-   `transferAgent(input)`
-   `endAssignment(input)`

### Attendance

-   `saveAttendance(input)`
-   `bulkSaveAttendance(input)`
-   `getAttendance(filters)`
-   `getAttendanceSummary(filters)`
-   `getMissingAttendance(date, teamId?)`

### Dashboard and reports

-   `getDashboardSummary(filters)`
-   `getTrainingAnalytics(filters)`
-   `getManpowerAnalytics(filters)`
-   `getAttendanceAnalytics(filters)`
-   `exportTrainingReport(filters)`
-   `exportManpowerReport(filters)`
-   `exportAttendanceReport(filters)`

## 7.2 Mutation behavior

Every mutation must: 1. Authenticate the request. 2. Authorize the admin
role. 3. Validate input with Zod. 4. Enforce business rules. 5. Use a
transaction for multi-table changes. 6. Write activity log entries. 7.
Return a typed success/error result. 8. Trigger appropriate query
revalidation or Realtime updates.

Never return success if the database operation failed.

## 7.3 Error handling

Use stable application error codes, for example: - `UNAUTHENTICATED` -
`FORBIDDEN` - `VALIDATION_ERROR` - `DUPLICATE_EMPLOYEE_ID` -
`DUPLICATE_TRAINING_RECORD` - `TRAINING_NOT_PASSED` -
`AGENT_ALREADY_ASSIGNED` - `TEAM_INACTIVE` - `INVALID_TARGET_PERIOD` -
`IMPORT_VALIDATION_FAILED` - `RECORD_NOT_FOUND` - `UNEXPECTED_ERROR`

Show user-friendly messages in the UI. Do not expose SQL, stack traces,
service credentials, or internal secrets.

------------------------------------------------------------------------

# 8. Data Import and Export Details

## 8.1 Excel import UX

Provide a stepper: 1. Select batch. 2. Download template / upload file.
3. Validate. 4. Preview. 5. Confirm. 6. Results.

Preview table columns: - Excel row number. - Employee ID. - Agent
name. - Start date. - Validation status. - Error reason.

Use clear badges for valid, warning, duplicate, and invalid rows.
Provide a downloadable error report.

## 8.2 Export

Support `.xlsx` or `.csv` export for: - Batch agent roster. - Training
outcomes. - Agent master data. - Team roster. - Attendance. - Manpower
summary.

Exports must respect active filters and authorization. Protect against
spreadsheet formula injection by escaping values beginning with `=`,
`+`, `-`, or `@` where relevant.

------------------------------------------------------------------------

# 9. Reporting Definitions

## 9.1 Training report

-   Batch code/name.
-   Start/end date.
-   Duration.
-   Total registered.
-   In training.
-   Passed.
-   Failed.
-   Resigned/withdrawn.
-   Repeat batch.
-   Pass rate.
-   Average completion duration.
-   Passed but not yet allocated.

## 9.2 Attendance report

-   Date range.
-   Team.
-   Scheduled headcount.
-   Present.
-   Late.
-   Absent.
-   Sick.
-   Leave.
-   Permission.
-   Missing attendance.
-   Attendance rate.

## 9.3 Manpower report

-   Team.
-   Effective target HC.
-   Actual HC.
-   Minus HC.
-   Over-capacity HC.
-   Fulfillment rate.
-   Available passed agents.
-   Projected shortage after planned allocation.

Every report must display the selected reporting period and the
definitions used for its calculations.

------------------------------------------------------------------------

# 10. Testing and Acceptance Criteria

## 10.1 Functional tests

-   Admin can log in and log out.
-   Anonymous visitors cannot access protected pages or data.
-   Admin can create/edit/archive a batch.
-   Duration less than 1 or greater than 14 is rejected.
-   End date calculation is inclusive and correct.
-   Duplicate Employee ID is rejected.
-   Excel import preview reports invalid rows accurately.
-   Duplicate agent + batch history is prevented.
-   Repeat batch preserves previous history.
-   Failed/resigned agents cannot be allocated.
-   Passed agent can be allocated once.
-   An agent cannot have two active team assignments.
-   Transfer closes old assignment and opens new assignment atomically.
-   Actual HC changes correctly after assignment, transfer, or
    resignation.
-   Minus HC and fulfillment calculate correctly.
-   Attendance duplicate per agent/date is rejected.
-   Attendance rate uses the documented denominator.
-   Dashboard filters affect all relevant data.
-   Realtime updates appear without a full page reload.
-   Activity logs record sensitive changes.

## 10.2 Edge cases

Test at least: - Team target is zero. - Team has no assigned agents. -
Actual HC exceeds target. - Batch is cancelled. - Batch duration is
exactly 14 days. - Training starts and ends on the same day. - Agent
repeats multiple batches. - Agent resigns while assigned. - Agent is
transferred on a date with attendance records. - Attendance record is
edited. - Import contains blank rows and malformed dates. - Import file
contains duplicate IDs. - Realtime connection disconnects and
reconnects. - Two admins attempt to allocate the same agent
concurrently.

## 10.3 Definition of done

A feature is done only when: - UI is implemented. - Server-side
validation exists. - Database constraints/security are in place. -
Loading, empty, success, and error states exist. - Responsive behavior
is verified. - Tests cover important business rules. - No dummy data is
used in production paths. - No dead buttons or fake interactions
remain. - Relevant documentation is updated.

------------------------------------------------------------------------

# 11. Implementation Roadmap

## Phase 1 --- Foundation

-   Initialize Next.js with TypeScript strict mode.
-   Configure Tailwind and shadcn/ui.
-   Set up Supabase project and SSR clients.
-   Create initial SQL migrations.
-   Implement admin profile and RLS.
-   Implement login, logout, password reset.
-   Build application shell and navigation.

## Phase 2 --- Training Management

-   Batch CRUD.
-   Agent master CRUD.
-   Training history.
-   Status transitions and evaluation.
-   Excel template, preview, validation, and import.
-   Training batch detail and reports.

## Phase 3 --- Workforce Management

-   Team CRUD.
-   Effective-dated manpower targets.
-   Tandem assignment.
-   Transfer and end-assignment workflows.
-   Manpower calculations.
-   Allocation planning and confirmation.

## Phase 4 --- Attendance

-   Daily attendance.
-   Bulk attendance by team.
-   Missing attendance.
-   Attendance summaries and exports.

## Phase 5 --- Dashboard and automation

-   KPI queries/views.
-   Charts.
-   Realtime subscriptions.
-   Notifications.
-   Activity logs.
-   Historical analytics.

## Phase 6 --- Quality and deployment

-   Unit, integration, and E2E tests.
-   RLS/security tests.
-   Responsive and accessibility review.
-   Performance checks.
-   Production environment and deployment.
-   Backup and recovery review.

Build in small, verifiable increments. Do not scaffold every page with
placeholder content and call the product complete.

------------------------------------------------------------------------

# 12. Environment Variables

Create `.env.example` with placeholders only:

``` env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Use the current Supabase publishable key name if the project uses the new key format.
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Server-only secret. Never expose this to browser code.
SUPABASE_SECRET_KEY=
```

Use the correct key format for the selected Supabase project and
installed SDK. Do not commit real secrets. If the project uses the
legacy anon key, document that choice and avoid defining conflicting
client configuration.

------------------------------------------------------------------------

# 13. Coding Standards

-   TypeScript strict mode.
-   Avoid `any`; define explicit types.
-   Keep components small and focused.
-   Separate UI, validation, data access, and business logic.
-   Reuse shared table, form, modal, status badge, and page-header
    components.
-   Use server components by default; use client components only when
    interaction is needed.
-   Use accessible form labels and keyboard navigation.
-   Avoid duplicated business calculations across pages.
-   Keep business rules in reusable server-side functions and database
    constraints.
-   Use consistent naming conventions.
-   Do not create fake API responses for real features.
-   Do not silently swallow errors.
-   Add tests for critical calculation and lifecycle logic.

------------------------------------------------------------------------

# 14. Instructions for AI Coding Assistant in VS Code

Use the following section as the project-level coding prompt.

## Master implementation prompt

You are a senior full-stack engineer building an internal enterprise
application named **Agent Training & Workforce Monitoring System**.

Read this entire `PRD.md` before coding. Treat it as the source of truth
for product scope, business rules, data definitions, security, and
visual design.

### Mandatory implementation rules

1.  Build a real, working application using Next.js App Router,
    TypeScript strict mode, Tailwind CSS, shadcn/ui, and Supabase.
2.  Use Supabase PostgreSQL as the source of truth for all operational
    data.
3.  Implement secure Supabase Auth. There is only one application role:
    Admin. No public registration.
4.  Enforce authorization on the server and with RLS. Never rely on
    UI-only access control.
5.  Implement the complete agent lifecycle, training history, team
    assignment history, attendance, manpower targets, and allocation
    rules described in this document.
6.  Enforce the 14-calendar-day maximum training duration. The start
    date is day one.
7.  Preserve previous training records when an agent repeats a batch.
8.  Prevent failed or resigned training records from being allocated.
9.  Prevent more than one active team assignment per agent, including
    concurrent requests.
10. Calculate Actual HC, Minus HC, Over Capacity, Fulfillment, and
    attendance metrics from authoritative database data.
11. Implement Excel import with template download, validation, preview,
    confirmation, duplicate detection, and error report.
12. Implement dashboard charts from real database queries. Do not
    hardcode chart data.
13. Implement Supabase Realtime for relevant updates. Refetch/invalidate
    affected data after events.
14. Implement responsive desktop, tablet, and mobile layouts.
15. Use the Soft Pink + White design system. Primary pink is exactly
    `#EEC0C8`; white is the dominant surface color. Use subtle pink
    tints, dark readable text, restrained borders, and semantic
    success/warning/danger colors.
16. The UI must look like a carefully designed enterprise product:
    clean, minimal, consistent, and polished. Avoid generic AI-generated
    dashboard styling, excessive cards, gradients, decorative blobs,
    random icons, and meaningless charts.
17. Every button must perform its stated action. Do not leave dead
    buttons, fake modals, placeholder links, or interactions that only
    change local state when persistence is expected.
18. Implement loading, empty, error, validation, success, and
    permission-denied states.
19. Do not use production dummy data. Seed data may be used only in an
    explicitly identified development seed script.
20. Never expose service-role/secret keys in client code.
21. Do not claim a feature is complete unless it is implemented,
    connected to the database, validated, and tested.
22. If a requirement is ambiguous, document the assumption and ask only
    when it blocks safe implementation. Do not invent a business rule
    that changes headcount or attendance results.
23. Use current stable package APIs. Inspect the existing repository
    before changing dependencies or configuration.
24. Do not overwrite existing project files without inspecting them
    first.

### Required working method

Work in milestones:

**Milestone 1: Repository inspection and plan** - Inspect the current
workspace. - Identify existing framework, packages, and files. - Report
what exists and what is missing. - Propose a concise implementation
plan. - Do not delete or replace existing files blindly.

**Milestone 2: Foundation** - Configure app shell, design tokens,
Supabase clients, environment validation, auth, protected routes, and
database migrations. - Verify login and RLS behavior.

**Milestone 3: Training** - Implement batches, agents, training history,
state transitions, and Excel import. - Add tests for 14-day duration and
training lifecycle.

**Milestone 4: Workforce** - Implement teams, target history,
assignments, transfer, allocation, and manpower calculations. - Add
tests for concurrency and headcount integrity.

**Milestone 5: Attendance** - Implement daily and bulk attendance,
missing attendance, summaries, and reports. - Add tests for attendance
denominator rules.

**Milestone 6: Dashboard and realtime** - Implement real KPI queries,
charts, filters, notifications, and activity logs. - Verify updates
across two browser sessions.

**Milestone 7: Quality** - Run lint, typecheck, unit tests, integration
tests, and build. - Fix errors rather than suppressing them. - Review
responsive layouts and accessibility. - Provide a summary of implemented
features, migrations, environment variables, tests, and remaining work.

### Expected output from the coding assistant

At the end of each milestone, report: - Files created/updated. -
Database migrations added. - Features implemented. - Commands executed
and their results. - Tests passed/failed. - Configuration still required
from the project owner. - Known limitations or unresolved decisions.

Do not attempt to implement the entire system in one enormous unverified
code generation step. Build, run, test, and verify each milestone before
proceeding.

------------------------------------------------------------------------

# 15. Decisions to Confirm Before Production

The following are business policy decisions that should be confirmed
with the system owner:

1.  **Training duration:** Is 14 days always calendar days, including
    weekends and holidays? This blueprint assumes calendar days.
2.  **Agent start date:** Does every agent start on the batch start
    date, or can an agent join late? The initial model supports an
    agent-specific training start date.
3.  **Repeat batch:** Does repeating require a new batch, and must an
    admin enter a reason? Recommended: yes.
4.  **Failed agent:** Can a failed agent ever be reconsidered, or must
    they repeat training first? Recommended: require a new passed
    training history before allocation.
5.  **Attendance denominator:** Are approved leave and permission
    excluded from scheduled-agent denominator? This blueprint recommends
    excluding approved leave and off days; confirm the policy.
6.  **Team target:** Can target HC change during a month? This blueprint
    supports effective-dated target history.
7.  **Tandem meaning:** Is tandem the final operational team assignment,
    or a separate supervised onboarding stage before full active status?
    If tandem is a separate stage, add a distinct tandem status/period
    rather than treating it as ordinary assignment.
8.  **Resignation:** Should an agent resigning from training
    automatically become resigned in the master agent record, or can the
    person withdraw from one batch and reapply? Keep training withdrawal
    separate from employment resignation unless policy confirms
    otherwise.
9.  **Multiple admin accounts:** The role remains Admin-only, but
    confirm whether several admin accounts will operate the system.
10. **Notification delivery:** Is in-app notification sufficient for
    MVP, or is email/WhatsApp integration required later?

These decisions should be recorded before production rollout because
they affect historical reports and manpower calculations.

------------------------------------------------------------------------

# 16. Final Product Principle

The system must provide a reliable operational view from training intake
to workforce deployment.

**Training data → Evaluation → Passed agents → Tandem/team assignment →
Attendance → Manpower monitoring → Management analytics**

The most important engineering principle is data integrity: every KPI,
chart, recommendation, and report must be traceable to real source
records and consistent business rules.
