-- Engtoften in Østrup belongs to Roskilde Kommune despite the Veksø postal district.
update public.farms
set region_id = 'sjaelland'
where id = 'bondegaarden'
  and region_id = 'hovedstaden'
  and postal_code = '3670'
  and address = 'Engtoften 14-16';
