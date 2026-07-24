create extension if not exists pgcrypto;

create type public.organization_status as enum ('active', 'paused', 'archived');
create type public.item_status as enum ('active', 'archived');
create type public.device_status as enum ('active', 'disabled');
create type public.payment_method as enum ('cash', 'qr');
create type public.inventory_movement_type as enum ('opening_stock', 'receipt', 'sale', 'return', 'adjustment', 'damage', 'transfer');
create type public.sync_event_status as enum ('accepted', 'processed', 'rejected');

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  city text,
  timezone text not null default 'Asia/Yangon',
  status public.organization_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  city text,
  timezone text not null default 'Asia/Yangon',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.master_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id),
  name text not null,
  canonical_sku text not null unique,
  unit_name text not null default 'unit',
  barcodes text[] not null default '{}',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  master_item_id uuid not null references public.master_items(id),
  local_sku text not null,
  status public.item_status not null default 'active',
  currency text not null default 'MMK',
  unit_cost_minor_units bigint not null check (unit_cost_minor_units >= 0),
  selling_price_minor_units bigint not null check (selling_price_minor_units >= 0),
  low_stock_threshold_micro_units bigint not null default 0,
  allow_negative_stock boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, master_item_id),
  unique (organization_id, local_sku)
);

create table public.price_history (
  id uuid primary key default gen_random_uuid(),
  organization_item_id uuid not null references public.organization_items(id) on delete cascade,
  old_price_minor_units bigint,
  new_price_minor_units bigint not null,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id)
);

create table public.inventory_balances (
  organization_item_id uuid not null references public.organization_items(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  quantity_micro_units bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (organization_item_id, location_id)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  organization_item_id uuid not null references public.organization_items(id) on delete cascade,
  movement_type public.inventory_movement_type not null,
  quantity_delta_micro_units bigint not null,
  unit_cost_minor_units bigint,
  source_type text,
  source_id uuid,
  reason text,
  occurred_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.sales (
  id uuid primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  receipt_number text not null,
  occurred_at timestamptz not null,
  currency text not null default 'MMK',
  gross_total_minor_units bigint not null,
  discount_total_minor_units bigint not null default 0,
  cost_total_minor_units bigint not null default 0,
  item_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (organization_id, receipt_number)
);

create table public.sale_lines (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  organization_item_id uuid not null references public.organization_items(id),
  product_name text not null,
  sku text not null,
  quantity_micro_units bigint not null,
  unit_price_minor_units bigint not null,
  unit_cost_minor_units bigint not null default 0,
  line_total_minor_units bigint not null,
  cost_total_minor_units bigint not null default 0
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  payment_method public.payment_method not null,
  amount_tendered_minor_units bigint not null,
  change_minor_units bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  label text not null,
  platform text not null default 'ios',
  credential_hash text,
  status public.device_status not null default 'active',
  last_sequence bigint not null default 0,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.sync_events (
  event_id uuid primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  sequence bigint not null,
  event_type text not null,
  payload jsonb not null,
  status public.sync_event_status not null default 'accepted',
  occurred_at timestamptz not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  unique (device_id, sequence)
);

create table public.inventory_daily_snapshots (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  organization_item_id uuid not null references public.organization_items(id) on delete cascade,
  snapshot_date date not null,
  quantity_micro_units bigint not null,
  inventory_value_minor_units bigint not null,
  primary key (organization_item_id, location_id, snapshot_date)
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id),
  action text not null,
  target_table text not null,
  target_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index inventory_movements_item_location_idx on public.inventory_movements (organization_item_id, location_id, occurred_at desc);
create index sales_org_occurred_idx on public.sales (organization_id, occurred_at desc);
create index sale_lines_item_idx on public.sale_lines (organization_item_id);
create index sync_events_device_status_idx on public.sync_events (device_id, status, sequence);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_touch_updated_at before update on public.organizations
for each row execute function public.touch_updated_at();

create trigger master_items_touch_updated_at before update on public.master_items
for each row execute function public.touch_updated_at();

create trigger organization_items_touch_updated_at before update on public.organization_items
for each row execute function public.touch_updated_at();

create or replace function public.apply_inventory_movement()
returns trigger language plpgsql as $$
begin
  insert into public.inventory_balances (organization_item_id, location_id, quantity_micro_units, updated_at)
  values (new.organization_item_id, new.location_id, new.quantity_delta_micro_units, now())
  on conflict (organization_item_id, location_id)
  do update set
    quantity_micro_units = public.inventory_balances.quantity_micro_units + excluded.quantity_micro_units,
    updated_at = now();

  return new;
end;
$$;

create trigger inventory_movement_updates_balance after insert on public.inventory_movements
for each row execute function public.apply_inventory_movement();

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_profiles where user_id = auth.uid());
$$;

alter table public.admin_profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.locations enable row level security;
alter table public.categories enable row level security;
alter table public.master_items enable row level security;
alter table public.organization_items enable row level security;
alter table public.price_history enable row level security;
alter table public.inventory_balances enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.sales enable row level security;
alter table public.sale_lines enable row level security;
alter table public.payments enable row level security;
alter table public.devices enable row level security;
alter table public.sync_events enable row level security;
alter table public.inventory_daily_snapshots enable row level security;
alter table public.audit_events enable row level security;

create policy admin_profiles_self on public.admin_profiles for select using (user_id = auth.uid() or public.current_user_is_admin());

create policy admin_all_organizations on public.organizations for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_locations on public.locations for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_categories on public.categories for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_master_items on public.master_items for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_organization_items on public.organization_items for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_price_history on public.price_history for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_inventory_balances on public.inventory_balances for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_inventory_movements on public.inventory_movements for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_sales on public.sales for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_sale_lines on public.sale_lines for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_payments on public.payments for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_devices on public.devices for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_sync_events on public.sync_events for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_inventory_daily_snapshots on public.inventory_daily_snapshots for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
create policy admin_all_audit_events on public.audit_events for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
