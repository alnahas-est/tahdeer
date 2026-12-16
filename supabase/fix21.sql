-- =====================================================================
--  التحديث الحادي والعشرون: صور فواتير المصاريف + صرف الرواتب المتأخرة
--  شغّله مرة وحدة في Supabase ← SQL Editor (يصلح تشغيله أكثر من مرة)
-- =====================================================================

-- ١) صور فواتير المصاريف: تنضاف لقيد المصروف (بدون ما يتغير مبلغه)
create or replace function public.acc_exp_photos(p_id bigint, p_add text[], p_del text default null) returns text[]
language plpgsql security definer set search_path = public as $$
declare r text[]; x text;
begin
  if not acc_write() then raise exception 'غير مسموح'; end if;
  select coalesce(photos, '{}') into r from acc_exp where id = p_id for update;
  if not found then raise exception 'القيد غير موجود'; end if;
  if p_del is not null then r := array_remove(r, p_del); end if;
  foreach x in array coalesce(p_add, '{}') loop
    if x !~ '^acc/' then raise exception 'مسار الصورة غير صحيح'; end if;
    if not (x = any(r)) then r := r || x; end if;
  end loop;
  update acc_exp set photos = case when cardinality(r) = 0 then null else r end where id = p_id;
  return r;
end $$;
grant execute on function public.acc_exp_photos(bigint, text[], text) to authenticated;

-- مجلد acc في التخزين: يشوفه أهل الحسابات بس، ويرفع فيه الرئيس والمحاسب
drop policy if exists acc_read on storage.objects;
create policy acc_read on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'acc' or public.acc_read());
drop policy if exists acc_ins on storage.objects;
create policy acc_ins on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'acc' or public.acc_write());

-- ٢) مستحقات الرواتب لكل شهر (تنثبت من صفحة الرواتب) + دفعات الصرف
create table if not exists public.salary_dues (
  month   text not null check (month ~ '^\d{4}-\d{2}$'),
  who     text not null,            -- كود العامل، أو x + رقم موظف الإدارة
  name    text not null,
  due     numeric(14,2) not null check (due >= 0),
  set_by  uuid default auth.uid(),
  set_at  timestamptz not null default now(),
  primary key (month, who)
);
create table if not exists public.salary_pays (
  id          bigint generated always as identity primary key,
  month       text not null check (month ~ '^\d{4}-\d{2}$'),   -- راتب أي شهر
  who         text not null,
  name        text not null,
  day         date not null default (now() at time zone 'Asia/Riyadh')::date,   -- يوم الصرف
  amount      numeric(14,2) not null check (amount > 0),
  method      text not null default 'bank' check (method in ('bank','cash','mudad','other')),
  note        text,
  photo_path  text,
  status      text not null default 'active' check (status in ('active','void')),
  void_note   text,
  created_by  uuid default auth.uid(),
  by_name     text,
  created_at  timestamptz not null default now()
);
create index if not exists salary_pays_m on public.salary_pays(month, who);
-- (تعديل الدفعة ممنوع: المسموح بس إلغاؤها مع السبب)
create or replace function public.salary_pays_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare vn text;
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now(); new.status := 'active'; new.void_note := null;
    new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
    return new;
  end if;
  if old.status = 'void' then raise exception 'هذه الدفعة ملغاة'; end if;
  if new.status <> 'void' then raise exception 'الدفعة ما تتعدل، ألغها وسجّلها من جديد'; end if;
  vn := trim(coalesce(new.void_note, ''));
  if vn = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  new := old; new.status := 'void'; new.void_note := vn;
  return new;
end $$;
drop trigger if exists salary_pays_guard on public.salary_pays;
create trigger salary_pays_guard before insert or update on public.salary_pays for each row execute function public.salary_pays_guard();
create or replace function public.salary_dues_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.set_by := auth.uid(); new.set_at := now(); return new; end $$;
drop trigger if exists salary_dues_stamp on public.salary_dues;
create trigger salary_dues_stamp before insert or update on public.salary_dues for each row execute function public.salary_dues_stamp();

alter table public.salary_dues enable row level security;
alter table public.salary_pays enable row level security;
drop policy if exists p_read on public.salary_dues;
drop policy if exists p_write on public.salary_dues;
create policy p_read  on public.salary_dues for select to authenticated using (public.can_money());
create policy p_write on public.salary_dues for all to authenticated using (public.can_money() and not public.is_viewer()) with check (public.can_money() and not public.is_viewer());
drop policy if exists p_read on public.salary_pays;
drop policy if exists p_ins on public.salary_pays;
drop policy if exists p_upd on public.salary_pays;
create policy p_read on public.salary_pays for select to authenticated using (public.can_money());
create policy p_ins  on public.salary_pays for insert to authenticated with check (public.can_money() and not public.is_viewer());
create policy p_upd  on public.salary_pays for update to authenticated using (public.can_money() and not public.is_viewer());
grant select, insert, update, delete on public.salary_dues to authenticated;
grant select, insert, update on public.salary_pays to authenticated;

-- سجل التعديلات يتابعها
do $$ declare t text; begin
  foreach t in array array['salary_dues','salary_pays'] loop
    execute format('drop trigger if exists audit_trg on public.%I', t);
    execute format('create trigger audit_trg after insert or update or delete on public.%I for each row execute function public.audit_fn()', t);
  end loop;
end $$;

select 'تم التحديث الحادي والعشرون بنجاح ✅ — صور فواتير المصاريف، وصرف الرواتب المتأخرة' as result;
