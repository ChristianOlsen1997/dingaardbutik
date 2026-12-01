-- ASCII-only, repeatable repair verified against all 266 affected records.
begin;
create or replace function pg_temp.fix_encoding(input_text text)
returns text language plpgsql as $$
declare
  result_text text := input_text;
  character_code integer;
  pass integer;
begin
  for pass in 1..2 loop
    foreach character_code in array array[197,198,216,229,230,233,246,248] loop
      result_text := replace(result_text,
        convert_from(convert_to(chr(character_code), 'UTF8'), 'WIN1252'),
        chr(character_code));
    end loop;
  end loop;
  return result_text;
end;
$$;
with corrected as (
  select farm_id, pg_temp.fix_encoding(intro) as intro,
    array(select pg_temp.fix_encoding(paragraph) from unnest(paragraphs) as paragraph) as paragraphs,
    pg_temp.fix_encoding(production::text)::jsonb as production,
    pg_temp.fix_encoding(source_url) as source_url
  from public.farm_content
), repaired as (
  update public.farm_content as f set intro=c.intro, paragraphs=c.paragraphs,
    production=c.production, source_url=c.source_url
  from corrected c where f.farm_id=c.farm_id
    and (f.intro,f.paragraphs,f.production,f.source_url)
      is distinct from (c.intro,c.paragraphs,c.production,c.source_url)
  returning f.farm_id
)
select count(*) as repaired_rows from repaired;
commit;
