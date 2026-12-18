begin;
insert into public.farms(id,kind,name,description,region_id,address,postal_code,city,latitude,longitude,published)
values('plus-test','farm','Test','Test','nordjylland','Testvej 1','9000','Aalborg',57,10,true);
set local role plus_worker;
insert into billing.subscriptions(farm,provider,environment) values('plus-test','card','test');
do $$begin
  begin
    insert into billing.subscriptions(farm,provider,environment) values('plus-test','mobilepay','test');
    raise exception 'Duplicate subscription';
  exception when unique_violation then null;end;
end$$;
reset role;
do $$begin
 if private.has_plus('plus-test') then raise exception 'Unpaid Plus';end if;
 update billing.subscriptions set state='active',paid_until=now()+interval '1 month';
 if not private.has_plus('plus-test') then raise exception 'Paid access missing';end if;
 update billing.subscriptions set state='stopping';
 if not private.has_plus('plus-test') then raise exception 'Stopped early';end if;
 update billing.subscriptions set paid_until=now()-interval '1 minute';
 if private.has_plus('plus-test') then raise exception 'Expired access';end if;
 if has_schema_privilege('authenticated','billing','usage') or has_schema_privilege('anon','billing','usage') then raise exception 'Billing exposed';end if;
end$$;
rollback;
