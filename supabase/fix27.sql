-- =====================================================================
-- التحديث السابع والعشرون: صورة التحويل في سند استلام الراتب
--  - قبل إرسال السند تختار الإدارة: كاش أو تحويل، ولو تحويل ترفق صورة التحويل
--  - صورة التحويل تنرفق أو تتغير بعدين حتى بعد توقيع العامل (بس هي، وباقي السند ما يتعدّل)
--  - العامل ما يقدر يغيّر صورة التحويل
-- آمن للتشغيل أكثر من مرة. لا يحذف أي بيانات.
-- =====================================================================

alter table public.salary_receipts add column if not exists transfer_path text;

create or replace function public.rcpt_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.sign_path := null; new.selfie_path := null; new.signed_at := null;
      new.issued_by := auth.uid(); new.issued_at := now();
      if new.method <> 'bank' then new.transfer_path := null; end if;
      if new.kind = 'final' then
        if new.last_day is null then raise exception 'حدد آخر يوم عمل'; end if;
      elsif exists (select 1 from codes where code = new.code and sponsored) then
        raise exception 'سند الاستلام الشهري لعمال خارج الكفالة فقط';
      end if;
    else
      if new.status = 'void' and old.status <> 'void' then
        if coalesce(trim(new.note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
        new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines;
        new.kind := old.kind; new.last_day := old.last_day; new.method := old.method; new.transfer_path := old.transfer_path;
        new.sign_path := old.sign_path; new.selfie_path := old.selfie_path; new.signed_at := old.signed_at;
      elsif old.status = 'pending' and new.status = 'pending' then
        new.sign_path := null; new.selfie_path := null; new.signed_at := null; new.kind := old.kind;
      elsif old.status = 'signed' and new.status = 'signed' then
        -- بعد التوقيع: المسموح بس إرفاق أو تغيير صورة التحويل
        if old.method <> 'bank' then raise exception 'السند الموقّع ما يتعدّل'; end if;
        new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines; new.method := old.method;
        new.kind := old.kind; new.last_day := old.last_day; new.note := old.note;
        new.sign_path := old.sign_path; new.selfie_path := old.selfie_path; new.signed_at := old.signed_at;
        new.sign_lat := old.sign_lat; new.sign_lng := old.sign_lng; new.issued_by := old.issued_by; new.issued_at := old.issued_at;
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
  new.kind := old.kind; new.last_day := old.last_day; new.transfer_path := old.transfer_path;
  new.issued_by := old.issued_by; new.issued_at := old.issued_at; new.note := old.note;
  new.status := 'signed'; new.signed_at := now();
  return new;
end $$;

select 'تم التحديث السابع والعشرون بنجاح ✅ — طريقة الاستلام وصورة التحويل في سند الراتب' as result;
