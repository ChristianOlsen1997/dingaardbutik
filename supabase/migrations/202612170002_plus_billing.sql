begin;
create role plus_worker nologin;
create schema billing;
revoke all on schema billing from public,anon,authenticated;
grant usage on schema billing to plus_worker;
create table billing.subscriptions (
 id uuid primary key default gen_random_uuid(),
 farm text not null references public.farms(id),
 provider text not null check(provider in ('card','mobilepay')),
 environment text not null constraint plus_environment check(environment='test'),
 remote text unique,
 checkout text,
 state text not null default 'starting' check(state in ('starting','pending','active','late','stopping','ended')),
 paid_until timestamptz,
 created_at timestamptz not null default now(),
 checked_at timestamptz
);
create unique index one_plus_per_farm on billing.subscriptions(farm) where state <> 'ended';
grant select,insert,update on billing.subscriptions to plus_worker;

-- Keep manual grants independent. Expiry is enforced even during scheduler outages.
create function private.has_plus(fid text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from private.farm_product_plans where farm_id=fid and product_limit=25)
 or exists(select from billing.subscriptions where farm=fid and state in ('active','late','stopping') and paid_until>now());
$$;
revoke all on function private.has_plus(text) from public,anon,authenticated;
create or replace function public.premium_status(f public.farms) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.farms p where p.id=f.id and p.published and private.has_plus(p.id));
$$;
create or replace function public.farm_product_limit(p_farm_id text) returns integer language plpgsql stable security definer set search_path='' as $$
begin
 if not public.can_manage_farm(p_farm_id) then raise exception 'Du har ikke adgang til denne gård.'; end if;
 return case when private.has_plus(p_farm_id) then 25 else 3 end;
end $$;
create or replace function public.farm_image_limit(p_farm_id text) returns integer language sql stable security definer set search_path='' as $$
 select case when public.farm_product_limit(p_farm_id)=25 then 10 else 4 end;
$$;
commit;
