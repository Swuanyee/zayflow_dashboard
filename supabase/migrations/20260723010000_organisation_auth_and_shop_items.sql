do $$ begin
  create type public.organization_user_role as enum ('owner', 'admin', 'manager', 'cashier');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.organization_user_status as enum ('active', 'disabled', 'invited');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.private_item_status as enum ('draft', 'pending', 'approved', 'rejected', 'mapped');
exception when duplicate_object then null;
end $$;

alter table public.locations add column if not exists code text;

update public.locations
set code = upper(regexp_replace(coalesce(code, name), '[^a-zA-Z0-9]+', '-', 'g'))
where code is null;

alter table public.locations alter column code set not null;

create unique index if not exists locations_organization_code_idx
on public.locations (organization_id, code);

create table if not exists public.organization_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_code text not null,
  display_name text not null,
  role public.organization_user_role not null,
  status public.organization_user_status not null default 'active',
  can_sell boolean not null default false,
  can_intake boolean not null default false,
  must_change_password boolean not null default false,
  created_by uuid references public.organization_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_users_cashier_capability check (role <> 'cashier' or can_sell or can_intake),
  unique (organization_id, user_code),
  unique (auth_user_id)
);

create table if not exists public.user_shop_memberships (
  organization_user_id uuid not null references public.organization_users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (organization_user_id, location_id)
);

create table if not exists public.organization_private_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  local_sku text not null,
  unit_name text not null default 'unit',
  barcodes text[] not null default '{}',
  proposal_status public.private_item_status not null default 'draft',
  promoted_master_item_id uuid references public.master_items(id),
  rejection_reason text,
  created_by uuid references public.organization_users(id),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, local_sku)
);

alter table public.organization_items add column if not exists private_item_id uuid references public.organization_private_items(id);
alter table public.organization_items alter column master_item_id drop not null;

do $$ begin
  alter table public.organization_items
  add constraint organization_items_exactly_one_source
  check ((master_item_id is not null and private_item_id is null) or (master_item_id is null and private_item_id is not null));
exception when duplicate_object then null;
end $$;

create table if not exists public.shop_items (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  organization_item_id uuid not null references public.organization_items(id) on delete cascade,
  is_enabled boolean not null default true,
  selling_price_override_minor_units bigint check (selling_price_override_minor_units is null or selling_price_override_minor_units >= 0),
  low_stock_threshold_override_micro_units bigint check (low_stock_threshold_override_micro_units is null or low_stock_threshold_override_micro_units >= 0),
  created_by uuid references public.organization_users(id),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, organization_item_id)
);

create table if not exists public.device_sync_state (
  device_id uuid primary key references public.devices(id) on delete cascade,
  last_incremental_push_at timestamptz,
  last_incremental_pull_at timestamptz,
  last_full_sync_at timestamptz,
  pull_cursor text,
  last_acknowledged_sequence bigint not null default 0,
  pending_event_count integer not null default 0,
  rejected_event_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists organization_users_org_role_idx on public.organization_users (organization_id, role, status);
create index if not exists user_shop_memberships_location_idx on public.user_shop_memberships (location_id);
create index if not exists organization_private_items_status_idx on public.organization_private_items (proposal_status, updated_at desc);
create index if not exists shop_items_location_enabled_idx on public.shop_items (location_id, is_enabled);

create trigger organization_users_touch_updated_at before update on public.organization_users
for each row execute function public.touch_updated_at();

create trigger organization_private_items_touch_updated_at before update on public.organization_private_items
for each row execute function public.touch_updated_at();

create trigger shop_items_touch_updated_at before update on public.shop_items
for each row execute function public.touch_updated_at();

create or replace function public.current_organization_user_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.organization_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.current_organization_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.organization_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.current_organization_role()
returns public.organization_user_role language sql stable security definer set search_path = public as $$
  select role from public.organization_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.current_user_has_shop(location uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.organization_users ou
    where ou.auth_user_id = auth.uid()
      and ou.status = 'active'
      and (
        ou.role in ('owner', 'admin')
        or exists (
          select 1 from public.user_shop_memberships usm
          where usm.organization_user_id = ou.id and usm.location_id = location
        )
      )
  );
$$;

alter table public.organization_users enable row level security;
alter table public.user_shop_memberships enable row level security;
alter table public.organization_private_items enable row level security;
alter table public.shop_items enable row level security;
alter table public.device_sync_state enable row level security;

drop policy if exists org_users_superadmin_all on public.organization_users;
create policy org_users_superadmin_all on public.organization_users
for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());

drop policy if exists org_users_same_org_read on public.organization_users;
create policy org_users_same_org_read on public.organization_users
for select using (organization_id = public.current_organization_id());

drop policy if exists memberships_superadmin_all on public.user_shop_memberships;
create policy memberships_superadmin_all on public.user_shop_memberships
for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());

drop policy if exists memberships_same_org_read on public.user_shop_memberships;
create policy memberships_same_org_read on public.user_shop_memberships
for select using (
  exists (
    select 1 from public.organization_users ou
    where ou.id = organization_user_id and ou.organization_id = public.current_organization_id()
  )
);

drop policy if exists private_items_superadmin_all on public.organization_private_items;
create policy private_items_superadmin_all on public.organization_private_items
for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());

drop policy if exists private_items_same_org_read on public.organization_private_items;
create policy private_items_same_org_read on public.organization_private_items
for select using (organization_id = public.current_organization_id());

drop policy if exists private_items_org_write on public.organization_private_items;
create policy private_items_org_write on public.organization_private_items
for insert with check (
  organization_id = public.current_organization_id()
  and public.current_organization_role() in ('owner', 'admin', 'manager')
);

drop policy if exists shop_items_superadmin_all on public.shop_items;
create policy shop_items_superadmin_all on public.shop_items
for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());

drop policy if exists shop_items_allowed_shops_read on public.shop_items;
create policy shop_items_allowed_shops_read on public.shop_items
for select using (public.current_user_has_shop(location_id));

drop policy if exists device_sync_state_superadmin_all on public.device_sync_state;
create policy device_sync_state_superadmin_all on public.device_sync_state
for all using (public.current_user_is_admin()) with check (public.current_user_is_admin());
