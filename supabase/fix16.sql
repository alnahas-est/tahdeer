-- =====================================================================
-- التحديث السادس عشر:
--   ١) استلام الإنذار إلكترونياً: سيلفي + الموقع + الجهاز + الوقت (بدل التوقيع على الورق)
--   ٢) التظلم من الجزاء داخل التطبيق خلال ٣٠ يوم (المادة ٧٢ بعد تعديل ٢٠٢٥) ورد الإدارة عليه
--   ٣) سبب الأوفر تايم
-- آمن للتشغيل أكثر من مرة
-- =====================================================================

alter table public.warnings add column if not exists ack_selfie   text;
alter table public.warnings add column if not exists ack_lat      double precision;
alter table public.warnings add column if not exists ack_lng      double precision;
alter table public.warnings add column if not exists ack_ua       text;
alter table public.warnings add column if not exists obj_text     text;
alter table public.warnings add column if not exists obj_at       timestamptz;
alter table public.warnings add column if not exists obj_reply    text;
alter table public.warnings add column if not exists obj_reply_at timestamptz;

alter table public.attendance add column if not exists ot_reason text;

-- العامل يقر باستلام الإنذار والاطلاع عليه: مرة وحدة فقط، ومن حسابه هو
create or replace function public.warn_ack2(p_id bigint, p_selfie text, p_lat double precision, p_lng double precision, p_ua text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_selfie is null or p_selfie = '' then raise exception 'السيلفي إلزامي'; end if;
  update warnings set ack_at = now(), ack_selfie = p_selfie, ack_lat = p_lat, ack_lng = p_lng, ack_ua = left(p_ua, 300)
   where id = p_id and code = my_code() and ack_at is null;
end $$;
revoke all on function public.warn_ack2(bigint, text, double precision, double precision, text) from public, anon;
grant execute on function public.warn_ack2(bigint, text, double precision, double precision, text) to authenticated;

-- تظلم العامل: بعد الاستلام، خلال ٣٠ يوم، ومرة وحدة
create or replace function public.warn_obj(p_id bigint, p_text text)
returns void language plpgsql security definer set search_path = public as $$
declare w record;
begin
  select * into w from warnings where id = p_id and code = my_code();
  if w.id is null then raise exception 'غير مصرح'; end if;
  if w.ack_at is null then raise exception 'استلم الإنذار أولاً'; end if;
  if w.obj_at is not null then raise exception 'تم إرسال التظلم من قبل'; end if;
  if now() > w.ack_at + interval '30 days' then raise exception 'انتهت مدة التظلم (30 يوم)'; end if;
  if coalesce(trim(p_text), '') = '' then raise exception 'اكتب التظلم'; end if;
  update warnings set obj_text = left(trim(p_text), 2000), obj_at = now() where id = p_id;
end $$;
revoke all on function public.warn_obj(bigint, text) from public, anon;
grant execute on function public.warn_obj(bigint, text) to authenticated;

-- رد الإدارة على التظلم (قبول التظلم = إلغاء الجزاء من شاشة الإنذارات)
create or replace function public.warn_obj_reply(p_id bigint, p_text text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'غير مصرح'; end if;
  update warnings set obj_reply = left(trim(p_text), 2000), obj_reply_at = now() where id = p_id and obj_at is not null;
end $$;
revoke all on function public.warn_obj_reply(bigint, text) from public, anon;
grant execute on function public.warn_obj_reply(bigint, text) to authenticated;

notify pgrst, 'reload schema';
select 'تم التحديث السادس عشر بنجاح ✅ — استلام الإنذار إلكترونياً + التظلم + سبب الأوفر تايم' as result;
