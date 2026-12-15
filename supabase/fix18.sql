-- التحديث الثامن عشر: إنهاء عمل العامل + مخالصة نهائية (آخر راتب) يوقّعها العامل من تطبيقه
--   - نوع جديد من سند الاستلام: «مخالصة نهائية» لأي عامل (داخل أو خارج الكفالة)
--   - العامل الموقوف يقدر يدخل التطبيق بس عشان يوقّع المخالصة، وبعد التوقيع ينقفل حسابه
-- آمن للتشغيل أكثر من مرة

alter table public.salary_receipts add column if not exists kind text not null default 'month';
alter table public.salary_receipts add column if not exists last_day date;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'salary_receipts_kind_check') then
    alter table public.salary_receipts add constraint salary_receipts_kind_check check (kind in ('month','final'));
  end if;
end $$;

-- سند شهري واحد ومخالصة وحدة لكل عامل في الشهر
drop index if exists public.salary_receipts_one;
create unique index if not exists salary_receipts_one2 on public.salary_receipts(code, month, kind) where status <> 'void';

-- رمز العامل الموقوف اللي عنده مخالصة تنتظر توقيعه (غيره ما يقدر يدخل)
create or replace function public.my_final_code() returns text
language sql stable security definer set search_path = public as $$
  select c.code from codes c
  where c.user_id = auth.uid() and c.status = 'locked'
    and exists (select 1 from salary_receipts r where r.code = c.code and r.kind = 'final' and r.status = 'pending')
$$;
grant execute on function public.my_final_code() to authenticated;

-- الحارس: نفس القديم + المخالصة النهائية
create or replace function public.rcpt_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.sign_path := null; new.selfie_path := null; new.signed_at := null;
      new.issued_by := auth.uid(); new.issued_at := now();
      if new.kind = 'final' then
        if new.last_day is null then raise exception 'حدد آخر يوم عمل'; end if;
      elsif exists (select 1 from codes where code = new.code and sponsored) then
        raise exception 'سند الاستلام الشهري لعمال خارج الكفالة فقط';
      end if;
    else
      -- السند الموقّع ما يتعدّل. المسموح: إلغاء سند ما انوقّع، أو إلغاء سند موقّع بسبب
      if new.status = 'void' and old.status <> 'void' then
        if coalesce(trim(new.note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
        new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines;
        new.kind := old.kind; new.last_day := old.last_day;
        new.sign_path := old.sign_path; new.selfie_path := old.selfie_path; new.signed_at := old.signed_at;
      elsif old.status = 'pending' and new.status = 'pending' then
        new.sign_path := null; new.selfie_path := null; new.signed_at := null; new.kind := old.kind;
      else
        raise exception 'السند الموقّع ما يتعدّل';
      end if;
    end if;
    return new;
  end if;
  -- العامل: يوقّع سنده بس
  if tg_op = 'INSERT' then raise exception 'غير مصرح'; end if;
  if old.code is distinct from coalesce(public.my_code(), public.my_final_code()) or old.status <> 'pending' then raise exception 'غير مصرح'; end if;
  if new.sign_path is null or new.selfie_path is null then raise exception 'التوقيع والصورة إلزامية'; end if;
  new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines; new.method := old.method;
  new.kind := old.kind; new.last_day := old.last_day;
  new.issued_by := old.issued_by; new.issued_at := old.issued_at; new.note := old.note;
  new.status := 'signed'; new.signed_at := now();
  return new;
end $$;

-- الصلاحيات: العامل الموقوف يشوف بياناته ومخالصته بس، ويرفع توقيعه وصورته
drop policy if exists p_read on public.salary_receipts;
drop policy if exists p_upd  on public.salary_receipts;
create policy p_read on public.salary_receipts for select to authenticated
  using (public.can_money() or code = public.my_code() or (code = public.my_final_code() and kind = 'final'));
create policy p_upd  on public.salary_receipts for update to authenticated
  using ((public.can_money() and not public.is_viewer()) or code = public.my_code() or (code = public.my_final_code() and kind = 'final'));

drop policy if exists p_read_final on public.codes;
create policy p_read_final on public.codes for select to authenticated using (code = public.my_final_code());

drop policy if exists media_insert_final on storage.objects;
create policy media_insert_final on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = public.my_final_code() and (storage.foldername(name))[2] = 'rcpt');

select 'تم التحديث الثامن عشر بنجاح ✅ — المخالصة النهائية' as result;
