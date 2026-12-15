-- التحديث التاسع عشر: بطاقة السائق + حذف الوثائق واستبدالها
--   - خانة «انتهاء بطاقة السائق» للعامل (تتجدد سنوياً) مع تنبيهات قبل ٦ شهور و٣ شهور وشهر
--   - (بطاقة التشغيل للقلاب موجودة من قبل باسم «كرت التشغيل»)
--   - الإدارة تقدر تحذف وثيقة قديمة (إقامة منتهية مثلاً) وتضيف الجديدة مكانها
-- آمن للتشغيل أكثر من مرة

alter table public.codes add column if not exists driver_card_exp date;

-- نوع وثيقة جديد: بطاقة السائق
alter table public.documents drop constraint if exists documents_kind_check;
alter table public.documents add constraint documents_kind_check check (kind in ('iqama','license','driver_card','medical','other'));

-- حذف الوثائق: للإدارة فقط (غير المشاهد)
drop policy if exists p_del on public.documents;
create policy p_del on public.documents for delete to authenticated using (public.is_staff() and not public.is_viewer());
grant delete on public.documents to authenticated;

-- العامل يحدّث تاريخ بطاقة السائق من تطبيقه (نفس دالة البيانات + الخانة الجديدة)
create or replace function public.worker_profile(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare c text := my_code(); idn text := p->>'iqama_no'; ph text := p->>'phone';
begin
  if c is null then raise exception 'غير مصرح'; end if;
  if idn is not null and idn !~ '^[12][0-9]{9}$' then raise exception 'رقم الهوية/الإقامة غير صحيح'; end if;
  if ph is not null and ph !~ '^05[0-9]{8}$' then raise exception 'رقم الجوال غير صحيح'; end if;
  update codes set
    name        = coalesce(nullif(trim(p->>'name'),''), name),
    iqama_no    = coalesce(idn, iqama_no),
    phone       = coalesce(ph, phone),
    nationality = coalesce(nullif(p->>'nationality',''), nationality),
    profession  = coalesce(nullif(p->>'profession',''), profession),
    iqama_exp   = coalesce(nullif(p->>'iqama_exp','')::date, iqama_exp),
    license_exp = coalesce(nullif(p->>'license_exp','')::date, license_exp),
    driver_card_exp = coalesce(nullif(p->>'driver_card_exp','')::date, driver_card_exp),
    lang        = coalesce(nullif(p->>'lang',''), lang),
    terms_at    = case when (p->>'terms')::boolean then coalesce(terms_at, now()) else terms_at end,
    profile_done = case when (p->>'done')::boolean then true else profile_done end
  where code = c;
end $$;

select 'تم التحديث التاسع عشر بنجاح ✅ — بطاقة السائق وحذف الوثائق' as result;
