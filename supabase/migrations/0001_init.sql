-- =============================================================================
-- WMS — initial schema
-- Warehouse Management System: products, locations, inventory, movements,
-- suppliers, purchase orders, sales orders, users/roles, reporting views.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type user_role as enum ('admin', 'manager', 'operator', 'viewer');

create type movement_type as enum (
  'receipt',      -- goods in (positive)
  'pick',         -- goods out for an order (negative)
  'adjustment',   -- manual correction (+/-)
  'transfer_in',  -- internal move, destination (positive)
  'transfer_out', -- internal move, source (negative)
  'return'        -- customer return (positive)
);

create type po_status as enum ('draft', 'ordered', 'partially_received', 'received', 'cancelled');
create type so_status as enum ('draft', 'allocated', 'partially_picked', 'picked', 'shipped', 'cancelled');

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users) + roles
-- ---------------------------------------------------------------------------
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text,
  role        user_role not null default 'viewer',
  created_at  timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user is created.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Helper: current user's role (used by RLS policies).
create or replace function current_role_is(min_role user_role)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select case (select role from public.profiles where id = auth.uid())
    when 'admin'    then array['admin','manager','operator','viewer']
    when 'manager'  then array['manager','operator','viewer']
    when 'operator' then array['operator','viewer']
    when 'viewer'   then array['viewer']
    else array[]::text[]
  end @> array[min_role::text];
$$;

-- ---------------------------------------------------------------------------
-- Master data
-- ---------------------------------------------------------------------------
create table suppliers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  contact     text,
  email       text,
  phone       text,
  address     text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table products (
  id            uuid primary key default gen_random_uuid(),
  sku           text not null unique,
  barcode       text unique,
  name          text not null,
  description   text,
  unit          text not null default 'pcs',
  cost_price    numeric(12,2) not null default 0,
  sale_price    numeric(12,2) not null default 0,
  reorder_point integer not null default 0,
  supplier_id   uuid references suppliers (id) on delete set null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);
create index on products (supplier_id);
create index on products (barcode);

-- Warehouse storage locations (zone / aisle / shelf / bin).
create table locations (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,         -- e.g. A-01-03-B
  name        text,
  zone        text,
  is_pickable boolean not null default true,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Inventory: quantity of a product at a location.
-- ---------------------------------------------------------------------------
create table inventory (
  product_id  uuid not null references products (id) on delete cascade,
  location_id uuid not null references locations (id) on delete cascade,
  quantity    integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (product_id, location_id)
);
create index on inventory (location_id);

-- ---------------------------------------------------------------------------
-- Stock movements: append-only ledger. A trigger keeps `inventory` in sync.
-- quantity is signed: positive = stock in, negative = stock out.
-- ---------------------------------------------------------------------------
create table stock_movements (
  id             bigint generated always as identity primary key,
  product_id     uuid not null references products (id),
  location_id    uuid not null references locations (id),
  quantity       integer not null,
  type           movement_type not null,
  reference_type text,                       -- 'purchase_order' | 'sales_order' | 'manual'
  reference_id   uuid,
  note           text,
  created_by     uuid references profiles (id),
  created_at     timestamptz not null default now()
);
create index on stock_movements (product_id);
create index on stock_movements (created_at);

create or replace function apply_movement_to_inventory()
returns trigger
language plpgsql
as $$
begin
  insert into inventory (product_id, location_id, quantity, updated_at)
  values (new.product_id, new.location_id, new.quantity, now())
  on conflict (product_id, location_id)
  do update set quantity = inventory.quantity + new.quantity,
                updated_at = now();
  return new;
end;
$$;

create trigger trg_apply_movement
  after insert on stock_movements
  for each row execute function apply_movement_to_inventory();

-- ---------------------------------------------------------------------------
-- Purchase orders (inbound)
-- ---------------------------------------------------------------------------
create table purchase_orders (
  id           uuid primary key default gen_random_uuid(),
  po_number    text not null unique,
  supplier_id  uuid references suppliers (id),
  status       po_status not null default 'draft',
  expected_at  date,
  note         text,
  created_by   uuid references profiles (id),
  created_at   timestamptz not null default now()
);

create table purchase_order_lines (
  id           uuid primary key default gen_random_uuid(),
  po_id        uuid not null references purchase_orders (id) on delete cascade,
  product_id   uuid not null references products (id),
  ordered_qty  integer not null check (ordered_qty > 0),
  received_qty integer not null default 0,
  unit_cost    numeric(12,2) not null default 0
);
create index on purchase_order_lines (po_id);

-- ---------------------------------------------------------------------------
-- Sales / outbound orders
-- ---------------------------------------------------------------------------
create table sales_orders (
  id           uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer     text,
  status       so_status not null default 'draft',
  note         text,
  created_by   uuid references profiles (id),
  created_at   timestamptz not null default now()
);

create table sales_order_lines (
  id          uuid primary key default gen_random_uuid(),
  so_id       uuid not null references sales_orders (id) on delete cascade,
  product_id  uuid not null references products (id),
  ordered_qty integer not null check (ordered_qty > 0),
  picked_qty  integer not null default 0,
  unit_price  numeric(12,2) not null default 0
);
create index on sales_order_lines (so_id);

-- ---------------------------------------------------------------------------
-- RPC: receive a purchase-order line into a location.
-- Creates a receipt movement (-> inventory via trigger), bumps received_qty,
-- and recomputes the PO status.
-- ---------------------------------------------------------------------------
create or replace function receive_po_line(
  p_line_id     uuid,
  p_location_id uuid,
  p_qty         integer
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_line   purchase_order_lines%rowtype;
  v_remaining integer;
  v_all_received boolean;
begin
  if p_qty <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  select * into v_line from purchase_order_lines where id = p_line_id for update;
  if not found then
    raise exception 'Purchase order line not found';
  end if;

  v_remaining := v_line.ordered_qty - v_line.received_qty;
  if p_qty > v_remaining then
    raise exception 'Cannot receive % (only % remaining)', p_qty, v_remaining;
  end if;

  insert into stock_movements (product_id, location_id, quantity, type, reference_type, reference_id, created_by)
  values (v_line.product_id, p_location_id, p_qty, 'receipt', 'purchase_order', v_line.po_id, auth.uid());

  update purchase_order_lines
     set received_qty = received_qty + p_qty
   where id = p_line_id;

  -- Recompute parent PO status.
  select bool_and(received_qty >= ordered_qty) into v_all_received
    from purchase_order_lines where po_id = v_line.po_id;

  update purchase_orders
     set status = case when v_all_received then 'received'::po_status
                       else 'partially_received'::po_status end
   where id = v_line.po_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: pick a sales-order line from a location.
-- Creates a pick movement (negative), bumps picked_qty, recomputes SO status,
-- and refuses to oversell available stock.
-- ---------------------------------------------------------------------------
create or replace function pick_so_line(
  p_line_id     uuid,
  p_location_id uuid,
  p_qty         integer
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_line       sales_order_lines%rowtype;
  v_available  integer;
  v_remaining  integer;
  v_all_picked boolean;
begin
  if p_qty <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  select * into v_line from sales_order_lines where id = p_line_id for update;
  if not found then
    raise exception 'Sales order line not found';
  end if;

  v_remaining := v_line.ordered_qty - v_line.picked_qty;
  if p_qty > v_remaining then
    raise exception 'Cannot pick % (only % remaining on the order)', p_qty, v_remaining;
  end if;

  select coalesce(quantity, 0) into v_available
    from inventory where product_id = v_line.product_id and location_id = p_location_id;
  if coalesce(v_available, 0) < p_qty then
    raise exception 'Not enough stock at location (% available)', coalesce(v_available, 0);
  end if;

  insert into stock_movements (product_id, location_id, quantity, type, reference_type, reference_id, created_by)
  values (v_line.product_id, p_location_id, -p_qty, 'pick', 'sales_order', v_line.so_id, auth.uid());

  update sales_order_lines
     set picked_qty = picked_qty + p_qty
   where id = p_line_id;

  select bool_and(picked_qty >= ordered_qty) into v_all_picked
    from sales_order_lines where so_id = v_line.so_id;

  update sales_orders
     set status = case when v_all_picked then 'picked'::so_status
                       else 'partially_picked'::so_status end
   where id = v_line.so_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reporting views
-- ---------------------------------------------------------------------------
create view stock_on_hand as
  select p.id          as product_id,
         p.sku,
         p.name,
         p.reorder_point,
         coalesce(sum(i.quantity), 0) as on_hand
    from products p
    left join inventory i on i.product_id = p.id
   group by p.id, p.sku, p.name, p.reorder_point;

create view low_stock as
  select * from stock_on_hand
   where on_hand <= reorder_point;
