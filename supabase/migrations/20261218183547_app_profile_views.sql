-- Store only per-farm daily totals, never individual visits or device IDs.
create schema if not exists profile_metrics;
revoke all on schema profile_metrics from public, anon, authenticated;
grant usage on schema profile_metrics to anon, authenticated;

create table profile_metrics.daily_views (
  farm_id text not null references public.farms(id) on delete cascade,
  viewed_on date not null,
  preview boolean not null,
  views bigint not null check (views > 0),
  primary key (farm_id, viewed_on, preview)
);
alter table profile_metrics.daily_views enable row level security;
revoke all on profile_metrics.daily_views from public, anon, authenticated;
grant select on profile_metrics.daily_views to authenticated;
create policy admin_read_views on profile_metrics.daily_views for select to authenticated
  using ((select public.is_portal_admin()));

-- Give admins access to hidden profiles in the private portal only.
create policy portal_admin_read_farms on public.farms for select to authenticated
  using ((select public.is_portal_admin()));

-- The app is signed out. Only the anonymous role can invoke this one increment.
-- Neither the date nor the count can be supplied by a caller.
create function profile_metrics.increment_view(p_farm_id text, p_preview boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null or p_preview is null or length(p_farm_id) > 200 then
    return;
  end if;
  insert into profile_metrics.daily_views as totals (farm_id, viewed_on, preview, views)
  select f.id, (statement_timestamp() at time zone 'Europe/Copenhagen')::date, p_preview, 1
  from public.farms f where f.id = p_farm_id and f.published
  on conflict (farm_id, viewed_on, preview)
  do update set views = totals.views + 1;
end;
$$;
revoke all on function profile_metrics.increment_view(text,boolean) from public, anon, authenticated;
grant execute on function profile_metrics.increment_view(text,boolean) to anon;

create function public.record_app_profile_view(p_farm_id text, p_preview boolean)
returns void language sql security invoker set search_path = '' as $$
  select profile_metrics.increment_view(p_farm_id, p_preview);
$$;
revoke all on function public.record_app_profile_view(text,boolean) from public, anon, authenticated;
grant execute on function public.record_app_profile_view(text,boolean) to anon;

-- One result per farm, not per day, so the Data API limit cannot truncate the period.
create function public.admin_app_profile_views(p_preview boolean default false)
returns table(farm_id text, views_7 bigint, views_30 bigint, views_90 bigint)
language sql stable security invoker set search_path = '' as $$
  with clock as (select (statement_timestamp() at time zone 'Europe/Copenhagen')::date as today)
  select v.farm_id,
    coalesce(sum(v.views) filter (where v.viewed_on >= today - 6), 0)::bigint,
    coalesce(sum(v.views) filter (where v.viewed_on >= today - 29), 0)::bigint,
    sum(v.views)::bigint
  from profile_metrics.daily_views v cross join clock
  where v.preview = p_preview and v.viewed_on between today - 89 and today
    and (select public.is_portal_admin())
  group by v.farm_id;
$$;
revoke all on function public.admin_app_profile_views(boolean) from public, anon, authenticated;
grant execute on function public.admin_app_profile_views(boolean) to authenticated;
