-- =====================================================================
-- التحديث الثالث والعشرون:
--  1) التسجيل المتأخر مفتوح: العامل يسجل أي وقت لين نهاية الدوام، وتنحسب ساعاته من وقت دخوله (بدون سماح)
--  2) أضرار المعدات: نسجل على العامل وعلى القلاب (كلتش، كسر، صدمة…)
--  3) المديونيات: سداد بخصم من الراتب أو نقد أو تحويل + قسط شهري لكل شخص
--  4) بنشري خارجي لطلبات البنشري
--  5) صور/فيديو إلزامي لمشاكل فحص المعدة
--  6) عقود العمال (بداية ونهاية) مع تنبيه قبل الانتهاء
--  7) سجل تغيير الكفرات بالفيديو (البنشري والمشرف)
-- آمن للتشغيل أكثر من مرة. لا يحذف أي بيانات.
-- =====================================================================

-- ---------- 1) التسجيل المتأخر ----------
create or replace function public.att_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record; c record; s record; lt time; op time; outwin boolean := false;
begin
  if is_staff() then
    new.edited_by := auth.uid();
    if tg_op = 'INSERT' and new.status is null then new.status := 'manual'; end if;
    if tg_op = 'UPDATE' and new.ot_status is distinct from old.ot_status and not is_mgr() then
      raise exception 'اعتماد الأوفر تايم للرئيس والمدير التنفيذي فقط';
    end if;
  else
    select * into c from codes where code = my_code();
    if c.code is null then raise exception 'غير مصرح'; end if;
    new.code := c.code;
    if tg_op = 'INSERT' then
      new.status := 'present';
      new.in_at := clamp_time(new.in_at);
      new.day := (new.in_at at time zone 'Asia/Riyadh')::date;
      if c.shift = 'night' and extract(hour from new.in_at at time zone 'Asia/Riyadh') < 12 then
        new.day := new.day - 1;
      end if;
      -- التسجيل مفتوح من قبل الدوام بساعتين إلى نهاية الدوام: المتأخر يسجل عادي وتنحسب ساعاته من وقت دخوله
      select * into s from shift_of(c.code);
      lt := (new.in_at at time zone 'Asia/Riyadh')::time;
      op := s.start_t - interval '2 hours';
      if c.late_ok_day is distinct from new.day then
        if (op <= s.end_t and not (lt between op and s.end_t))
           or (op > s.end_t and not (lt >= op or lt <= s.end_t)) then
          -- كان يرفض التسجيل ويضيع الحضور. الحين يقبله ويعلّم عليه للإدارة
          outwin := true;
        end if;
      end if;
      new.shift := s.kind;
      new.shift_id := c.shift_id;
      new.project_id := coalesce(new.project_id, c.project_id);
      new.equipment_id := case when c.temp_day = new.day and c.temp_equipment is not null then c.temp_equipment else c.equipment_id end;
      if exists (select 1 from equipment where id = new.equipment_id and status = 'broken')
         and not (c.temp_day = new.day) then
        new.equipment_id := null;
      end if;
      new.out_at := null; new.out_photo := null; new.photo_ok := null; new.note := null;
      new.ot_status := null; new.meter_out := null; new.out_reason := null;
      if outwin then
        new.note := 'سجّل خارج وقت التسجيل (' || to_char(lt,'HH24:MI') || ') — وقت التسجيل من ' || to_char(op,'HH24:MI') || ' إلى نهاية الدوام ' || to_char(s.end_t,'HH24:MI');
      end if;
      if new.in_photo is null then raise exception 'السيلفي إلزامي'; end if;
      update codes set start_date = new.day where code = c.code and start_date is null;
    else
      new.code := old.code; new.day := old.day; new.shift := old.shift; new.status := old.status;
      new.in_at := old.in_at; new.in_photo := old.in_photo; new.in_lat := old.in_lat;
      new.in_lng := old.in_lng; new.project_id := old.project_id; new.photo_ok := old.photo_ok;
      new.note := old.note; new.edited_by := old.edited_by; new.equipment_id := old.equipment_id;
      new.meter_in := old.meter_in; new.ot_status := old.ot_status; new.shift_id := old.shift_id;
      if old.out_at is not null then
        new.out_at := old.out_at; new.out_photo := old.out_photo; new.meter_out := old.meter_out;
        new.out_lat := old.out_lat; new.out_lng := old.out_lng; new.out_reason := old.out_reason;
      elsif new.out_at is not null then
        new.out_at := greatest(clamp_time(new.out_at), old.in_at);
        if new.out_photo is null and coalesce(new.out_reason,'') <> 'sick' then raise exception 'السيلفي إلزامي'; end if;
        if new.meter_out is not null and old.meter_in is not null and new.meter_out < old.meter_in then
          raise exception 'قراءة العداد في النهاية أقل من البداية';
        end if;
      end if;
    end if;
    new.synced_at := now();
  end if;
  select * into p from projects where id = new.project_id;
  if p.id is not null then
    new.in_dist  := dist_m(new.in_lat,  new.in_lng,  p.lat, p.lng);
    new.out_dist := dist_m(new.out_lat, new.out_lng, p.lat, p.lng);
  end if;
  return new;
end $$;

-- ---------- 5) صور وفيديو مشاكل الفحص ----------
alter table public.attendance add column if not exists chk_media jsonb;
alter table public.jobs add column if not exists req_media text[] not null default '{}';

-- ---------- 4) بنشري خارجي ----------
alter table public.jobs add column if not exists ext_name  text;
alter table public.jobs add column if not exists ext_cost  numeric;
alter table public.jobs add column if not exists ext_photo text;
create or replace function public.job_external(p_id bigint, p_name text, p_cost numeric, p_note text, p_photo text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() or is_viewer() then raise exception 'غير مصرح'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'اكتب اسم البنشري الخارجي أو المحل'; end if;
  update jobs set status = 'done', ext_name = trim(p_name), ext_cost = p_cost, ext_photo = p_photo,
         tech_code = null, tech_name = 'خارجي: ' || trim(p_name), tech_phone = null,
         taken_at = coalesce(taken_at, now()), arrive_at = coalesce(arrive_at, now()), done_at = now(),
         work_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_id and status in ('open','taken','arrived');
  if not found then raise exception 'الطلب مقفل أو ملغى'; end if;
end $$;
grant execute on function public.job_external(bigint, text, numeric, text, text) to authenticated;

-- ---------- 6) عقود العمال ----------
alter table public.codes add column if not exists contract_start date;
alter table public.codes add column if not exists contract_end   date;

-- ---------- 3) المديونيات: طريقة السداد والقسط الشهري ----------
alter table public.debts add column if not exists method       text;     -- salary / cash / transfer
alter table public.debts add column if not exists for_month    text;     -- خصم من راتب شهر YYYY-MM
alter table public.debts add column if not exists slip_item_id bigint;   -- بند الخصم في تمشيط العامل
alter table public.debts add column if not exists damage_id    bigint;
create table if not exists public.debt_plans (
  person     text primary key,
  monthly    numeric not null check (monthly >= 0),
  note       text,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.debt_plans enable row level security;
drop policy if exists p_read on public.debt_plans;
create policy p_read on public.debt_plans for select to authenticated using (is_staff());
drop policy if exists p_ins on public.debt_plans;
create policy p_ins on public.debt_plans for insert to authenticated with check (is_staff() and not is_viewer());
drop policy if exists p_upd on public.debt_plans;
create policy p_upd on public.debt_plans for update to authenticated using (is_staff() and not is_viewer());
drop policy if exists p_del on public.debt_plans;
create policy p_del on public.debt_plans for delete to authenticated using (is_staff() and not is_viewer());
grant select, insert, update, delete on public.debt_plans to authenticated;

-- ---------- 2) أضرار المعدات ----------
create table if not exists public.damages (
  id           bigint generated always as identity primary key,
  code         text references public.codes(code) on delete set null,   -- العامل
  person       text,                                                    -- اسمه وقت التسجيل
  equipment_id text,                                                    -- القلاب
  day          date not null default (now() at time zone 'Asia/Riyadh')::date,
  what         text not null,                                           -- وش صار: ضرب الكلتش، كسر المراية…
  cost         numeric check (cost >= 0),                               -- تكلفة الإصلاح
  on_whom      text not null default 'pending' check (on_whom in ('pending','worker','company','shared')),
  worker_part  numeric check (worker_part >= 0),                        -- اللي على العامل
  note         text,
  media        text[] not null default '{}',
  debt_id      bigint,
  status       text not null default 'active' check (status in ('active','void')),
  void_note    text,
  created_by   uuid default auth.uid(),
  by_name      text,
  created_at   timestamptz not null default now()
);
create index if not exists damages_code on public.damages(code, day);
create index if not exists damages_eq on public.damages(equipment_id, day);
create or replace function public.damages_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now(); new.status := 'active'; new.void_note := null;
    new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
    if new.code is not null and new.person is null then new.person := (select name from codes where code = new.code); end if;
  else
    new.created_by := old.created_by; new.created_at := old.created_at; new.by_name := old.by_name;
    if old.status = 'void' then raise exception 'هذا القيد ملغى'; end if;
    if new.status = 'void' and coalesce(trim(new.void_note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  end if;
  return new;
end $$;
drop trigger if exists damages_guard on public.damages;
create trigger damages_guard before insert or update on public.damages for each row execute function public.damages_guard();
alter table public.damages enable row level security;
drop policy if exists p_read on public.damages;
create policy p_read on public.damages for select to authenticated using (is_staff());
drop policy if exists p_ins on public.damages;
create policy p_ins on public.damages for insert to authenticated with check (is_staff() and not is_viewer());
drop policy if exists p_upd on public.damages;
create policy p_upd on public.damages for update to authenticated using (is_staff() and not is_viewer());
grant select, insert, update on public.damages to authenticated;

-- ---------- 7) تغيير الكفرات بالفيديو ----------
create table if not exists public.tyre_changes (
  id           bigint generated always as identity primary key,
  equipment_id text not null,
  qty          int not null default 1 check (qty between 1 and 20),
  positions    text,                 -- أمامي يمين، خلفي…
  tyre_state   text,                 -- جديد / مستعمل / ترقيع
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
create index if not exists tyre_eq on public.tyre_changes(equipment_id, day);
create or replace function public.tyre_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := my_code();
begin
  if tg_op = 'INSERT' then
    new.created_at := now(); new.day := (now() at time zone 'Asia/Riyadh')::date; new.status := 'active'; new.void_note := null;
    if is_staff() then
      new.by_staff := auth.uid(); new.by_code := null;
      new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
    else
      if me is null or not is_tech() then raise exception 'للبنشري والمشرف فقط'; end if;
      new.by_code := me; new.by_staff := null; new.by_name := (select name from codes where code = me);
    end if;
    if coalesce(new.video_path, '') = '' then raise exception 'فيديو تغيير الكفرات إلزامي'; end if;
  else
    if not is_staff() then raise exception 'غير مصرح'; end if;
    new.by_code := old.by_code; new.by_staff := old.by_staff; new.by_name := old.by_name; new.created_at := old.created_at; new.video_path := old.video_path;
    if old.status = 'void' then raise exception 'هذا القيد ملغى'; end if;
    if new.status = 'void' and coalesce(trim(new.void_note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  end if;
  return new;
end $$;
drop trigger if exists tyre_guard on public.tyre_changes;
create trigger tyre_guard before insert or update on public.tyre_changes for each row execute function public.tyre_guard();
alter table public.tyre_changes enable row level security;
drop policy if exists p_read on public.tyre_changes;
create policy p_read on public.tyre_changes for select to authenticated using (is_staff() or by_code = my_code());
drop policy if exists p_ins on public.tyre_changes;
create policy p_ins on public.tyre_changes for insert to authenticated with check ((is_staff() and not is_viewer()) or is_tech());
drop policy if exists p_upd on public.tyre_changes;
create policy p_upd on public.tyre_changes for update to authenticated using (is_staff() and not is_viewer());
grant select, insert, update on public.tyre_changes to authenticated;

-- الفيديو الطويل (تغيير الكفرات): أقصى حجم للملف 50 ميقا
update storage.buckets set file_size_limit = 52428800 where id = 'media' and coalesce(file_size_limit, 0) < 52428800;

-- سجل التعديلات يتابع الجداول الجديدة
do $$ declare t text; begin
  foreach t in array array['damages','tyre_changes','debt_plans'] loop
    execute format('drop trigger if exists audit_trg on public.%I', t);
    execute format('create trigger audit_trg after insert or update or delete on public.%I for each row execute function public.audit_fn()', t);
  end loop;
end $$;

select 'تم التحديث الثالث والعشرون بنجاح ✅ — أضرار المعدات، أقساط المديونيات، البنشري الخارجي، فيديو الكفرات، العقود، والتسجيل المتأخر' as result;
