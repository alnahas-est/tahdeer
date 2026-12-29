-- =====================================================================
-- التحديث الثاني والثلاثون: أيام وساعات العمل اللي يعتمدها الرئيس في التمشيط
--   (طريقة الاستلام كاش/تحويل محفوظة من قبل في بيانات العامل، والحساب البنكي في جدول البنوك الخاص بالرئيس)
-- آمن للتشغيل أكثر من مرة
-- =====================================================================
alter table public.payslips add column if not exists appr_days  numeric check (appr_days  is null or (appr_days  >= 0 and appr_days  <= 31));
alter table public.payslips add column if not exists appr_hours numeric check (appr_hours is null or (appr_hours >= 0 and appr_hours <= 744));
notify pgrst, 'reload schema';
select 'تم التحديث الثاني والثلاثون بنجاح ✅ — أيام وساعات العمل المعتمدة في التمشيط' as result;
