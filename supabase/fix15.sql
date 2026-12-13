-- =====================================================================
-- التحديث الخامس عشر: بيانات الشركة صاحبة المشروع (تطلع في التمشيط)
-- آمن لو شغّلته أكثر من مرة
-- =====================================================================
alter table public.projects add column if not exists client_name text;  -- اسم الشركة كما يكتب في رأس التمشيط
alter table public.projects add column if not exists client_cr   text;  -- رقم السجل التجاري للشركة

notify pgrst, 'reload schema';

select 'تم التحديث الخامس عشر بنجاح ✅ — اسم الشركة ورقم السجل لكل مشروع' as result;
