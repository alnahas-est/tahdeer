-- =====================================================================
-- التحديث السابع عشر: متابعة نشاط الإدارة (المدير التنفيذي، المشرفين، المحاسب)
--   كل يوم: أول دخول وآخر نشاط وعدد مرات الفتح — يقرأها الرئيس فقط
--   وصفحة لكل شخص فيها كل التعديلات اللي سواها
-- آمن للتشغيل أكثر من مرة
-- =====================================================================

create table if not exists public.staff_seen (
  uid      uuid not null,
  day      date not null,
  first_at timestamptz not null default now(),
  last_at  timestamptz not null default now(),
  hits     int not null default 1,
  ua       text,
  primary key (uid, day)
);
alter table public.staff_seen enable row level security;
drop policy if exists p_read on public.staff_seen;
create policy p_read on public.staff_seen for select to authenticated using (public.is_owner());

-- يسجل إن الشخص فاتح لوحة الإدارة (يُستدعى عند الفتح وكل كم دقيقة)
create or replace function public.staff_ping(p_ua text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then return; end if;
  insert into staff_seen(uid, day, ua) values (auth.uid(), (now() at time zone 'Asia/Riyadh')::date, left(p_ua, 200))
  on conflict (uid, day) do update set last_at = now(), hits = staff_seen.hits + 1, ua = coalesce(left(excluded.ua, 200), staff_seen.ua);
end $$;
revoke all on function public.staff_ping(text) from public, anon;
grant execute on function public.staff_ping(text) to authenticated;

-- كل تعديلات شخص واحد (للرئيس فقط)
create or replace function public.staff_audit(p_uid uuid, p_limit int default 300)
returns setof public.audit language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'للرئيس فقط'; end if;
  return query select * from audit where by_uid = p_uid order by at desc limit least(greatest(p_limit, 1), 1000);
end $$;
revoke all on function public.staff_audit(uuid, int) from public, anon;
grant execute on function public.staff_audit(uuid, int) to authenticated;

-- عدد تعديلات كل شخص (اليوم وآخر ٧ أيام وآخر ٣٠ يوم) — للرئيس فقط
create or replace function public.staff_audit_counts()
returns table (uid uuid, today bigint, d7 bigint, d30 bigint, last_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'للرئيس فقط'; end if;
  return query
    select a.by_uid,
      count(*) filter (where (a.at at time zone 'Asia/Riyadh')::date = (now() at time zone 'Asia/Riyadh')::date),
      count(*) filter (where a.at > now() - interval '7 days'),
      count(*),
      max(a.at)
    from audit a where a.by_uid is not null and a.at > now() - interval '30 days' group by a.by_uid;
end $$;
revoke all on function public.staff_audit_counts() from public, anon;
grant execute on function public.staff_audit_counts() to authenticated;

notify pgrst, 'reload schema';
select 'تم التحديث السابع عشر بنجاح ✅ — متابعة نشاط الإدارة' as result;
