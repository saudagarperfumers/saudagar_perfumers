-- Delhivery pickups were always requested for 11:00, but the store's pickup location at Delhivery has the evening slot
-- (14:00–18:00). The time is now a setting (Admin → Shipping settings → Pickup time).
insert into public.settings (key, value, is_public, description) values
  ('delhivery.pickup_time', '"14:00"', false, 'Pickup time asked from Delhivery (HH:MM, inside the pickup slot set at Delhivery)')
on conflict (key) do nothing;

-- GST details for invoices, from the store's Delhivery pickup location (2026-12-10). The GSTIN's check digit is valid;
-- 37 = Andhra Pradesh, so Andhra Pradesh customers are billed CGST + SGST and others IGST.
update public.settings set value = '"37CPKPB0485H1ZV"' where key = 'business.gstin' and value = '""';
update public.settings set value = '"Andhra Pradesh"' where key = 'business.state' and value = '""';
