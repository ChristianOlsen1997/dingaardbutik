-- One owner-managed logo per farm, separate from the eight gallery photos.
begin;
alter table public.farms add column logo_path text check(logo_path is null or (split_part(logo_path,'/',1)=id and logo_path ~ '^[a-z0-9-]+/[a-f0-9-]+\.webp$'));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('farm-logos','farm-logos',true,524288,array['image/webp']);
create function public.can_upload_farm_logo(p_path text) returns boolean language plpgsql security definer set search_path='' as $$
declare v_farm text:=split_part(p_path,'/',1);
begin
 if not public.can_manage_farm(v_farm) then return false; end if;
 perform 1 from public.farms where id=v_farm for update;
 return (select count(*)<2 from storage.objects where bucket_id='farm-logos' and split_part(name,'/',1)=v_farm);
end $$;
revoke all on function public.can_upload_farm_logo(text) from public,anon;
grant execute on function public.can_upload_farm_logo(text) to authenticated;
create policy farm_logo_insert on storage.objects for insert to authenticated with check(bucket_id='farm-logos' and name ~ '^[a-z0-9-]+/[a-f0-9-]+\.webp$' and public.can_upload_farm_logo(name));
create policy farm_logo_select on storage.objects for select to authenticated using(bucket_id='farm-logos' and public.can_manage_farm(split_part(name,'/',1)));
create policy farm_logo_delete on storage.objects for delete to authenticated using(bucket_id='farm-logos' and public.can_manage_farm(split_part(name,'/',1)) and not exists(select 1 from public.farms f where f.logo_path=storage.objects.name));
create function public.save_farm_logo(p_farm_id text,p_path text,p_expected_path text) returns text language plpgsql security definer set search_path='' as $$
declare v_old text;
begin
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 select logo_path into v_old from public.farms where id=p_farm_id for update;
 if not found then raise exception 'Gårdbutikken findes ikke.'; end if;
 if v_old is distinct from p_expected_path then raise exception 'Logoet er ændret. Genindlæs siden.'; end if;
 if p_path is null or split_part(p_path,'/',1)<>p_farm_id or p_path !~ '^[a-z0-9-]+/[a-f0-9-]+\.webp$' or not exists(select 1 from storage.objects where bucket_id='farm-logos' and name=p_path) then raise exception 'Ugyldigt logo.'; end if;
 update public.farms set logo_path=p_path where id=p_farm_id;
 insert into private.portal_audit(actor,farm_id,action,before_data) values(auth.uid(),p_farm_id,'save_logo',jsonb_build_object('logo_path',v_old));
 return v_old;
end $$;
revoke all on function public.save_farm_logo(text,text,text) from public,anon;
grant execute on function public.save_farm_logo(text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
