-- =============================================================================
-- WMS — Row Level Security
-- Read: any authenticated user (viewer+). Write: operator+ for operational
-- tables, manager+ for master data, admin for user roles.
-- =============================================================================

alter table profiles             enable row level security;
alter table suppliers            enable row level security;
alter table products             enable row level security;
alter table locations            enable row level security;
alter table inventory            enable row level security;
alter table stock_movements      enable row level security;
alter table purchase_orders      enable row level security;
alter table purchase_order_lines enable row level security;
alter table sales_orders         enable row level security;
alter table sales_order_lines    enable row level security;

-- Profiles: everyone can read; users can update their own name; admins manage all.
create policy "profiles_read"   on profiles for select using (auth.uid() is not null);
create policy "profiles_self"   on profiles for update using (id = auth.uid());
create policy "profiles_admin"  on profiles for all
  using (current_role_is('admin')) with check (current_role_is('admin'));

-- Generic read for all operational/master tables (viewer+).
create policy "read_all" on suppliers            for select using (auth.uid() is not null);
create policy "read_all" on products             for select using (auth.uid() is not null);
create policy "read_all" on locations            for select using (auth.uid() is not null);
create policy "read_all" on inventory            for select using (auth.uid() is not null);
create policy "read_all" on stock_movements      for select using (auth.uid() is not null);
create policy "read_all" on purchase_orders      for select using (auth.uid() is not null);
create policy "read_all" on purchase_order_lines for select using (auth.uid() is not null);
create policy "read_all" on sales_orders         for select using (auth.uid() is not null);
create policy "read_all" on sales_order_lines    for select using (auth.uid() is not null);

-- Master data writes: manager+.
create policy "write_master" on suppliers for all
  using (current_role_is('manager')) with check (current_role_is('manager'));
create policy "write_master" on products  for all
  using (current_role_is('manager')) with check (current_role_is('manager'));
create policy "write_master" on locations for all
  using (current_role_is('manager')) with check (current_role_is('manager'));

-- Operational writes: operator+.
create policy "write_ops" on inventory            for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
create policy "write_ops" on stock_movements      for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
create policy "write_ops" on purchase_orders      for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
create policy "write_ops" on purchase_order_lines for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
create policy "write_ops" on sales_orders         for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
create policy "write_ops" on sales_order_lines    for all
  using (current_role_is('operator')) with check (current_role_is('operator'));
