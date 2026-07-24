insert into public.organizations (id, name, code, city) values
('20000000-0000-4000-8000-000000000001', 'ZayFlow Demo Store', 'DEMO', 'Yangon'),
('20000000-0000-4000-8000-000000000002', 'Mingalar Mini Mart', 'MGL', 'Mandalay'),
('20000000-0000-4000-8000-000000000003', 'Ayar Convenience', 'AYR', 'Pathein')
on conflict (id) do nothing;

insert into public.locations (id, organization_id, code, name, city) values
('21000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'YGN-MAIN', 'Yangon Main', 'Yangon'),
('21000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'MDY-35', 'Mandalay 35th Street', 'Mandalay'),
('21000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'PTN-RIVER', 'Pathein Riverfront', 'Pathein')
on conflict (organization_id, name) do nothing;

insert into public.categories (id, name, slug, sort_order) values
('30000000-0000-4000-8000-000000000001', 'Rice and Staples', 'rice-and-staples', 10),
('30000000-0000-4000-8000-000000000002', 'Instant Food', 'instant-food', 20),
('30000000-0000-4000-8000-000000000003', 'Coffee and Beverages', 'coffee-and-beverages', 30),
('30000000-0000-4000-8000-000000000004', 'Household Cleaning', 'household-cleaning', 40),
('30000000-0000-4000-8000-000000000005', 'Personal Care', 'personal-care', 50)
on conflict (id) do nothing;

insert into public.master_items (id, category_id, name, canonical_sku, unit_name, barcodes) values
('10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'City Selection Paw San Hmwe 26.4KG', 'DEMO-RICE-001', 'bag', array['ZF-DEMO-000001']),
('10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'Nom Nom Instant Noodle Tom Yum 120G', 'DEMO-NOODLE-001', 'pack', array['ZF-DEMO-000002']),
('10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 'We Coffee 2Plus1 440G', 'DEMO-COFFEE-001', 'pack', array['ZF-DEMO-000004']),
('10000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', 'Elan Detergent Powder 2.5KG', 'DEMO-DETERGENT-001', 'bag', array['ZF-DEMO-000010']),
('10000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', 'Enjoy Toothpaste 80G', 'DEMO-TOOTHPASTE-001', 'tube', array['ZF-DEMO-000015'])
on conflict (id) do nothing;

insert into public.organization_items (
  id, organization_id, master_item_id, local_sku, unit_cost_minor_units,
  selling_price_minor_units, low_stock_threshold_micro_units, allow_negative_stock
) values
('10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'RICE-PSH-26', 8400000, 9250000, 5000000, false),
('10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'NOODLE-TY', 165000, 220000, 24000000, true),
('10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'COFFEE-2P1', 1180000, 1410000, 10000000, true)
on conflict (id) do nothing;

insert into public.devices (id, organization_id, location_id, label, platform, status, last_sequence) values
('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', 'iPhone Register 01', 'ios', 'active', 0)
on conflict (id) do nothing;
