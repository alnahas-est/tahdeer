-- =====================================================================
-- التحديث الخامس والعشرون: ختم المؤسسة
--  - الرئيس يرفع صورة الختم من «الإعدادات» داخل التطبيق
--  - الختم ينحفظ في مجلد خاص: الرئيس بس يقدر يرفعه أو يغيّره أو يحذفه،
--    والرئيس والمحاسب بس يقدرون يشوفونه (عشان يطلع على السندات)
--  - العمال والمشرفين والبنشري ما يقدرون يفتحونه أبداً
-- آمن للتشغيل أكثر من مرة. لا يحذف أي بيانات.
-- =====================================================================

alter table public.settings add column if not exists stamp_path text;

-- قيود إضافية على مجلد الختم (تنطبق فوق الصلاحيات الموجودة)
drop policy if exists z_stamp_read on storage.objects;
create policy z_stamp_read on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org-stamp' or public.can_money());

drop policy if exists z_stamp_ins on storage.objects;
create policy z_stamp_ins on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org-stamp' or public.is_owner());

drop policy if exists z_stamp_upd on storage.objects;
create policy z_stamp_upd on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org-stamp' or public.is_owner());

drop policy if exists z_stamp_del on storage.objects;
create policy z_stamp_del on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org-stamp' or public.is_owner());
