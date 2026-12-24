-- =====================================================================
-- التحديث الحادي والثلاثون: «الجديد في التطبيق» + «المقاطع التعليمية»
--   1) tutorials: المقاطع اللي يرفعها الرئيس، ولمين (السواقين، البنشري، المشرف، المدير التنفيذي، المحاسب)
--   2) news_seen: مين شاف أي تعديل أو مقطع (يشوفها الرئيس)
--   3) العامل يقدر يشغّل المقطع بس إذا كان له (التخزين خاص، مو مفتوح)
-- آمن للتشغيل أكثر من مرة
-- =====================================================================

-- فئة الشخص الحالي: worker / tech للعمال، ودور الإدارة للموظفين
create or replace function public.my_aud() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when is_tech then 'tech' else 'worker' end from codes where code = my_code()), staff_role())
$$;
revoke all on function public.my_aud() from public, anon;
grant execute on function public.my_aud() to authenticated;

create table if not exists public.tutorials (
  id         bigint generated always as identity primary key,
  title      text not null,
  note       text,
  aud        text[] not null default '{}',
  lang       text not null default 'all' check (lang in ('all','ar','ur','ps','en')),
  video_path text not null,
  active     boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.tutorials enable row level security;
drop policy if exists p_read on public.tutorials;
create policy p_read on public.tutorials for select to authenticated
  using (public.is_owner() or (active and public.my_aud() = any(aud)));
drop policy if exists p_ins on public.tutorials;
create policy p_ins on public.tutorials for insert to authenticated with check (public.is_owner());
drop policy if exists p_upd on public.tutorials;
create policy p_upd on public.tutorials for update to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists p_del on public.tutorials;
create policy p_del on public.tutorials for delete to authenticated using (public.is_owner());

create or replace function public.tutorials_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.title := left(trim(new.title), 120); new.note := left(new.note, 300);
  if new.title = '' then raise exception 'اكتب عنوان المقطع'; end if;
  if coalesce(array_length(new.aud, 1), 0) = 0 then raise exception 'اختر لمين المقطع'; end if;
  if exists (select 1 from unnest(new.aud) a where a not in ('worker','tech','supervisor','exec','accountant')) then raise exception 'فئة غير معروفة'; end if;
  if new.video_path !~ '^tutorials/[A-Za-z0-9._-]+$' then raise exception 'مسار المقطع غير صحيح'; end if;
  if tg_op = 'UPDATE' then new.video_path := old.video_path; new.created_at := old.created_at; new.created_by := old.created_by; end if;
  return new;
end $$;
drop trigger if exists tutorials_guard on public.tutorials;
create trigger tutorials_guard before insert or update on public.tutorials for each row execute function public.tutorials_guard();

create table if not exists public.news_seen (
  who     text not null,
  item    text not null,
  seen_at timestamptz not null default now(),
  primary key (who, item)
);
alter table public.news_seen enable row level security;
drop policy if exists p_read on public.news_seen;
create policy p_read on public.news_seen for select to authenticated
  using (public.is_owner() or who = coalesce(public.my_code(), auth.uid()::text));
drop policy if exists p_ins on public.news_seen;
create policy p_ins on public.news_seen for insert to authenticated with check (true);

create or replace function public.news_seen_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.who := coalesce(my_code(), auth.uid()::text); new.seen_at := now();
  new.item := left(new.item, 60);
  if new.item !~ '^[A-Za-z0-9_]+$' then raise exception 'غير صحيح'; end if;
  return new;
end $$;
drop trigger if exists news_seen_guard on public.news_seen;
create trigger news_seen_guard before insert on public.news_seen for each row execute function public.news_seen_guard();

-- العامل يشغّل المقطع بس إذا كان مخصص له (نفس شروط جدول المقاطع)
drop policy if exists tut_read on storage.objects;
create policy tut_read on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'tutorials'
         and exists (select 1 from public.tutorials t where t.video_path = name));

notify pgrst, 'reload schema';
select 'تم التحديث الحادي والثلاثون بنجاح ✅ — الجديد في التطبيق والمقاطع التعليمية' as result;
