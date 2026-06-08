-- =============================================================================
-- WMS — sample seed data (suppliers, products, locations, an open PO/SO).
-- Run AFTER the migrations. Safe to run on an empty database.
-- =============================================================================

insert into suppliers (id, name, contact, email, phone) values
  ('11111111-1111-1111-1111-111111111111', 'Nordic Supply AS', 'Kari Nilsen', 'kari@nordicsupply.no', '+47 22 00 00 01'),
  ('22222222-2222-2222-2222-222222222222', 'Baltic Parts OÜ', 'Mart Tamm', 'mart@balticparts.ee', '+372 600 0002');

insert into locations (code, name, zone, is_pickable) values
  ('A-01-01-A', 'Aisle A, bay 1, level 1', 'A', true),
  ('A-01-02-A', 'Aisle A, bay 1, level 2', 'A', true),
  ('B-02-01-A', 'Aisle B, bay 2, level 1', 'B', true),
  ('RECV-DOCK', 'Receiving dock',           'DOCK', false);

insert into products (id, sku, barcode, name, unit, cost_price, sale_price, reorder_point, supplier_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'SKU-1001', '7090000000011', 'M6 bolt 20mm',        'pcs', 0.50, 1.20, 200, '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'SKU-1002', '7090000000028', 'M6 nut',              'pcs', 0.30, 0.80, 200, '11111111-1111-1111-1111-111111111111'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'SKU-2001', '7090000000035', 'Hydraulic hose 1/2"', 'm',  12.00, 24.00, 20, '22222222-2222-2222-2222-222222222222'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'SKU-3001', '7090000000042', 'Work gloves L',       'pair', 3.50, 7.90, 50, '11111111-1111-1111-1111-111111111111');

-- Opening stock via adjustment movements (trigger fills inventory).
insert into stock_movements (product_id, location_id, quantity, type, reference_type, note)
select p.id, l.id, q.qty, 'adjustment', 'manual', 'Opening balance'
from (values
  ('SKU-1001', 'A-01-01-A', 500),
  ('SKU-1002', 'A-01-02-A', 450),
  ('SKU-2001', 'B-02-01-A',  15),
  ('SKU-3001', 'A-01-01-A',  80)
) as q(sku, loc, qty)
join products  p on p.sku  = q.sku
join locations l on l.code = q.loc;

-- A draft purchase order to replenish the low hydraulic hose.
insert into purchase_orders (id, po_number, supplier_id, status, expected_at, note)
values ('bbbbbbbb-0000-0000-0000-000000000001', 'PO-1001',
        '22222222-2222-2222-2222-222222222222', 'ordered', current_date + 7, 'Replenishment');

insert into purchase_order_lines (po_id, product_id, ordered_qty, unit_cost)
select 'bbbbbbbb-0000-0000-0000-000000000001', id, 100, 11.50
from products where sku = 'SKU-2001';

-- An outbound order ready to pick.
insert into sales_orders (id, order_number, customer, status, note)
values ('cccccccc-0000-0000-0000-000000000001', 'SO-1001', 'Verkstedet AS', 'allocated', 'Rush order');

insert into sales_order_lines (so_id, product_id, ordered_qty, unit_price)
select 'cccccccc-0000-0000-0000-000000000001', id, 100, 1.20
from products where sku = 'SKU-1001';
