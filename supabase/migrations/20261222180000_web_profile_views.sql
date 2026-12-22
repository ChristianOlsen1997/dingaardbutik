-- Empty key counts website sessions. Other keys count full farm pages.
create table profile_metrics.web_daily (
  viewed_on date not null,
  metric_key text not null,
  views bigint not null check (views > 0),
  primary key (viewed_on, metric_key)
);
alter table profile_metrics.web_daily enable row level security;
revoke all on profile_metrics.web_daily from public, anon, authenticated;
grant select on profile_metrics.web_daily to authenticated;
create policy admin_read_web on profile_metrics.web_daily for select to authenticated
  using ((select public.is_portal_admin()));

create function profile_metrics.increment_web(p_visit boolean, p_farm text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into profile_metrics.web_daily as totals(viewed_on, metric_key, views)
  select (statement_timestamp() at time zone 'Europe/Copenhagen')::date, k, 1
  from (
    select ''::text as k where p_visit
    union all
    select id from public.farms where id = p_farm and id <> '' and published
  ) events
  on conflict (viewed_on, metric_key) do update set views = totals.views + 1;
end;
$$;
revoke all on function profile_metrics.increment_web(boolean,text) from public, anon, authenticated;
grant execute on function profile_metrics.increment_web(boolean,text) to anon;

create function public.record_web_view(p_visit boolean, p_farm text)
returns void language sql security invoker set search_path = '' as $$
  select profile_metrics.increment_web(p_visit, p_farm);
$$;
revoke all on function public.record_web_view(boolean,text) from public, anon, authenticated;
grant execute on function public.record_web_view(boolean,text) to anon;

create function public.admin_web_views()
returns table(farm_id text, views_7 bigint, views_30 bigint, views_90 bigint)
language sql stable security invoker set search_path = '' as $$
  with clock as (select (statement_timestamp() at time zone 'Europe/Copenhagen')::date as today)
  select nullif(metric_key, ''),
    coalesce(sum(views) filter (where viewed_on >= today - 6), 0)::bigint,
    coalesce(sum(views) filter (where viewed_on >= today - 29), 0)::bigint,
    sum(views)::bigint
  from profile_metrics.web_daily cross join clock
  where viewed_on between today - 89 and today and (select public.is_portal_admin())
  group by metric_key;
$$;
revoke all on function public.admin_web_views() from public, anon, authenticated;
grant execute on function public.admin_web_views() to authenticated;
