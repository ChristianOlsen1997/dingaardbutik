-- Raw milk is a product category, not a production-method filter.
insert into public.product_categories(id,label,group_name)
values ('raa-maelk','Rå mælk','Mælk og ost')
on conflict(id) do update set label=excluded.label,group_name=excluded.group_name;
notify pgrst, 'reload schema';
