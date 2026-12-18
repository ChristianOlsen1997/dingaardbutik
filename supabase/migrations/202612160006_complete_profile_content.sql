-- Move existing public fallback text into the same editable format. Never overwrite an existing content row.
begin;
insert into public.farm_content(farm_id,intro,paragraphs,production,source_url)
select c.farm_id,c.intro,c.paragraphs,c.production,c.source_url from jsonb_populate_recordset(null::public.farm_content,'[{"farm_id":"lykkegaardens-geder","intro":"Gård ved Aggersund med salg af rå gedemælk. Mælken kan købes på flaske eller i egen emballage.","paragraphs":[],"production":{"organic":null,"grass_fed":null,"spray_free":null},"source_url":null},{"farm_id":"projekt-livsalling","intro":"Mindre malkegård i Salling med rå komælk til afhentning efter aftale. Ring i forvejen, og medbring en beholder.","paragraphs":[],"production":{"organic":null,"grass_fed":null,"spray_free":null},"source_url":null}]'::jsonb) c join public.farms f on f.id=c.farm_id and f.published
on conflict(farm_id) do nothing;
commit;
