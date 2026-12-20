-- =====================================================================
-- فحص الحماية (قراءة فقط — ما يغيّر أي شي)
-- الصقه في Supabase ← SQL Editor ← Run
-- النتيجة المطلوبة: كل الأسطر «✅». أي سطر «❌» صوّره وأرسله.
-- =====================================================================
with t as (
  select c.relname as tbl, c.relrowsecurity as rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
anon_pol as (
  select tablename as tbl from pg_policies
  where schemaname = 'public' and ('anon' = any(roles) or 'public' = any(roles))
),
open_buckets as (
  select name from storage.buckets where public = true
)
select '❌ جدول بدون حماية: ' || tbl as result from t where not rls
union all
select '❌ جدول مفتوح للزوار بدون دخول: ' || tbl from anon_pol
union all
select '❌ مجلد ملفات مفتوح للعامة: ' || name from open_buckets
union all
select '✅ كل الجداول محمية (' || count(*) || ' جدول)' from t
  having bool_and(rls) and not exists (select 1 from anon_pol)
union all
select '✅ ملفات الصور والمستندات مقفولة'
  where not exists (select 1 from open_buckets);
