-- =====================================================================
-- التحديث التاسع والعشرون: سيارات المؤسسة الميدانية
--  - المعدات صارت نوعين: قلاب (truck) وسيارة ميدانية (car)
--  - لكل سيارة «مستخدمها» (البنشري، المدير التنفيذي، المشرف الميداني…)
--  - إضافة الوانيت 1380 والجمس والدودج والكامري
--  - كل شي ينسجل على السيارة مثل القلاب: أعطال، صيانة، بنزين، حوادث، مخالفات، استمارة، تأمين، فحص
-- آمن للتشغيل أكثر من مرة. لا يحذف أي بيانات.
-- =====================================================================

alter table public.equipment add column if not exists cat text not null default 'truck';
alter table public.equipment add column if not exists holder text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'equipment_cat_check') then
    alter table public.equipment add constraint equipment_cat_check check (cat in ('truck','car'));
  end if;
end $$;

insert into public.equipment (id, kind, cat, holder) values
  ('وانيت 1380', 'وانيت', 'car', 'البنشري (البنشرة)'),
  ('جمس', 'جمس', 'car', 'المدير التنفيذي'),
  ('دودج', 'دودج', 'car', 'المدير التنفيذي'),
  ('كامري', 'كامري', 'car', 'المشرف الميداني')
on conflict (id) do update set cat = 'car', holder = coalesce(public.equipment.holder, excluded.holder);

select 'تم التحديث التاسع والعشرون بنجاح ✅ — سيارات المؤسسة الميدانية' as result;
