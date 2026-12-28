-- ============================================================================
-- Migration: Add Asset Inventory & Agent Asset Ownership tables
-- ============================================================================

create table if not exists public.asset_inventory (
  id uuid primary key default gen_random_uuid(),
  asset_code text,
  asset_name text not null,
  category text,
  total_stock integer not null default 0 check (total_stock >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_assets (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete cascade,
  asset_id uuid not null references public.asset_inventory(id) on delete cascade,
  serial_number text,
  assigned_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(agent_id, asset_id)
);

alter table public.asset_inventory enable row level security;
alter table public.agent_assets enable row level security;

drop policy if exists "Authenticated users can manage asset_inventory" on public.asset_inventory;
create policy "Authenticated users can manage asset_inventory"
  on public.asset_inventory for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can manage agent_assets" on public.agent_assets;
create policy "Authenticated users can manage agent_assets"
  on public.agent_assets for all
  to authenticated
  using (true)
  with check (true);

notify pgrst, 'reload schema';
