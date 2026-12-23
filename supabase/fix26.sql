-- =====================================================================
-- التحديث السادس والعشرون: غسيل القلابات وتغيير الزيت بالفيديو
--  - السواق والبنشري يسجلونها من جوالهم، والإدارة والمشرف من «الميدان»
--  - الفيديو إلزامي ويبدأ بلوحة القلاب
--  - العامل يشوف تسجيلاته وتسجيلات قلابه بس
-- آمن للتشغيل أكثر من مرة. لا يحذف أي بيانات.
-- =====================================================================

create table if not exists public.truck_care (
  id           bigint generated always as identity primary key,
  kind         text not null check (kind in ('wash','oil')),
  equipment_id text not null,
  meter        numeric,
  note         text,
  video_path   text not null,
  voice_path   text,
  by_code      text references public.codes(code) on delete set null,
  by_staff     uuid,
  by_name      text,
  day          date not null default (now() at time zone 'Asia/Riyadh')::date,
  status       text not null default 'active' check (status in ('active','void')),
  void_note    text,
  created_at   timestamptz not null default now()
);
create index if not exists care_eq on public.truck_care(equipment_id, kind, day);

create or replace function public.care_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := my_code();
begin
  if tg_op = 'INSERT' then
    new.created_at := now(); new.day := (now() at time zone 'Asia/Riyadh')::date; new.status := 'active'; new.void_note := null;
    if is_staff() then
      if is_viewer() then raise exception 'غير مصرح'; end if;
      new.by_staff := auth.uid(); new.by_code := null;
      new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
    else
      if me is null or not exists (select 1 from codes where code = me and status = 'active') then raise exception 'غير مصرح'; end if;
      new.by_code := me; new.by_staff := null; new.by_name := (select name from codes where code = me);
    end if;
    if not exists (select 1 from equipment where id = new.equipment_id) then raise exception 'القلاب غير موجود'; end if;
    if coalesce(new.video_path, '') = '' then raise exception 'الفيديو إلزامي'; end if;
  else
    if not is_staff() or is_viewer() then raise exception 'غير مصرح'; end if;
    new.kind := old.kind; new.equipment_id := old.equipment_id; new.by_code := old.by_code; new.by_staff := old.by_staff; new.by_name := old.by_name;
    new.created_at := old.created_at; new.day := old.day; new.video_path := old.video_path; new.voice_path := old.voice_path;
    if old.status = 'void' then raise exception 'هذا القيد ملغى'; end if;
    if new.status = 'void' and coalesce(trim(new.void_note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  end if;
  return new;
end $$;
drop trigger if exists care_guard on public.truck_care;
create trigger care_guard before insert or update on public.truck_care for each row execute function public.care_guard();

alter table public.truck_care enable row level security;
drop policy if exists p_read on public.truck_care;
create policy p_read on public.truck_care for select to authenticated
  using (is_staff() or by_code = my_code() or equipment_id = (select equipment_id from codes where code = my_code()));
drop policy if exists p_ins on public.truck_care;
create policy p_ins on public.truck_care for insert to authenticated with check ((is_staff() and not is_viewer()) or my_code() is not null);
drop policy if exists p_upd on public.truck_care;
create policy p_upd on public.truck_care for update to authenticated using (is_staff() and not is_viewer());
grant select, insert, update on public.truck_care to authenticated;

drop trigger if exists audit_trg on public.truck_care;
create trigger audit_trg after insert or update or delete on public.truck_care for each row execute function public.audit_fn();

select 'تم التحديث السادس والعشرون بنجاح ✅ — غسيل القلابات وتغيير الزيت بالفيديو' as result;
