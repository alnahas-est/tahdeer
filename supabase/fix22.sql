-- =====================================================================
--  التحديث الثاني والعشرون: إشعارات قوية للجوال (حتى لو التطبيق مقفل)
--  + قرار العذر «حسب ساعات عمله»
--  شغّله مرة وحدة في Supabase ← SQL Editor (يصلح تشغيله أكثر من مرة)
-- =====================================================================

-- ١) قرار جديد للعذر: يحسب للعامل الساعات اللي اشتغلها بالضبط
do $$ declare r record; begin
  for r in select conname from pg_constraint where conrelid = 'public.excuses'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%decision%' loop
    execute format('alter table public.excuses drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.excuses add constraint excuses_decision_check check (decision in ('pending','hours','full','p75','half','custom','reject'));

-- ٢) الإشعارات
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net: %', sqlerrm; end $$;

create table if not exists public.push_cfg (
  id          int primary key default 1 check (id = 1),
  hook_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid_pub   text,
  vapid_jwk   jsonb,          -- المفتاح الخاص: ما يطلع للتطبيق أبداً
  fn_url      text
);
insert into public.push_cfg (id) values (1) on conflict (id) do nothing;
alter table public.push_cfg enable row level security;      -- بدون أي صلاحية: الدالة بس تقراه
revoke all on public.push_cfg from anon, authenticated;

create table if not exists public.push_subs (
  id         bigint generated always as identity primary key,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  aud        text not null,           -- owner / exec / supervisor / accountant / tech / worker
  staff_id   uuid,
  code       text,
  ua         text,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;

-- الجهاز يسجّل نفسه (الصلاحية تنعرف من الحساب نفسه)
create or replace function public.push_sub(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare s staff; c codes; a text; ep text := p->>'endpoint';
begin
  if auth.uid() is null or coalesce(ep, '') !~ '^https://' then raise exception 'غير مسموح'; end if;
  select * into s from staff where id = auth.uid() and active;
  if found then a := s.role;
  else
    select * into c from codes where user_id = auth.uid() and status = 'active';
    if not found then raise exception 'غير مسموح'; end if;
    a := case when c.is_tech then 'tech' else 'worker' end;
  end if;
  insert into push_subs (endpoint, p256dh, auth, aud, staff_id, code, ua)
  values (ep, p->'keys'->>'p256dh', p->'keys'->>'auth', a, s.id, c.code, left(p->>'ua', 200))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, aud = excluded.aud,
    staff_id = excluded.staff_id, code = excluded.code, ua = excluded.ua, seen_at = now();
  return a;
end $$;
create or replace function public.push_unsub(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and (staff_id = auth.uid() or code in (select code from codes where user_id = auth.uid()));
$$;
-- للدالة: مين يستلم
create or replace function public.push_targets(p_aud text[], p_codes text[], p_staff uuid default null)
returns table (id bigint, endpoint text, p256dh text, auth text)
language sql security definer set search_path = public as $$
  select s.id, s.endpoint, s.p256dh, s.auth from push_subs s
  where s.aud = any(coalesce(p_aud, '{}')) or s.code = any(coalesce(p_codes, '{}')) or (p_staff is not null and s.staff_id = p_staff);
$$;
revoke execute on function public.push_targets(text[], text[], uuid) from public, anon, authenticated;
grant execute on function public.push_sub(jsonb), public.push_unsub(text) to authenticated;

-- يرسل الإشعار (ما يوقف أي حفظ لو صار خطأ)
create or replace function public.push_fire(p_title text, p_body text, p_aud text[], p_codes text[] default '{}', p_tag text default 'tz', p_strong boolean default false, p_staff uuid default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare c push_cfg;
begin
  select * into c from push_cfg where id = 1;
  if c.fn_url is null then return; end if;
  if not exists (select 1 from push_subs s where s.aud = any(coalesce(p_aud, '{}')) or s.code = any(coalesce(p_codes, '{}')) or (p_staff is not null and s.staff_id = p_staff)) then return; end if;
  perform net.http_post(url := c.fn_url,
    body := jsonb_build_object('action', 'send', 'secret', c.hook_secret, 'title', p_title, 'body', left(coalesce(p_body, ''), 180), 'aud', p_aud, 'codes', p_codes, 'staff', p_staff, 'tag', p_tag, 'strong', p_strong),
    headers := '{"Content-Type": "application/json"}'::jsonb);
exception when others then raise warning 'push: %', sqlerrm;
end $$;
revoke execute on function public.push_fire(text, text, text[], text[], text, boolean, uuid) from public, anon, authenticated;

-- إشعار تجربة لجهازي
create or replace function public.push_test() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'غير مسموح'; end if;
  perform push_fire('🔔 تجربة الإشعارات', 'تمام! الإشعارات شغالة على هذا الجهاز ✅ · نوٹیفکیشن ٹھیک ہے', '{}', coalesce((select array_agg(code) from codes where user_id = auth.uid()), '{}'), 'test', true, auth.uid());
end $$;
grant execute on function public.push_test() to authenticated;

-- ٣) وش يطلع له إشعار
create or replace function public.push_on_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text; mgr text[] := array['owner','exec','supervisor']; eq text;
begin
  if tg_table_name = 'messages' then
    if not coalesce(new.from_staff, false) then select coalesce(name, code) into nm from codes where code = new.code; end if;
  else
    select coalesce(name, code) into nm from codes where code = new.code;
  end if;
  nm := coalesce(nm, '');
  if tg_table_name = 'jobs' then
    if tg_op = 'INSERT' then
      perform push_fire('🔧 طلب بنشري جديد', nm || ' · ' || coalesce(new.equipment_id, '') || ' · ' || coalesce(new.note, ''), mgr || array['tech'], '{}', 'job-' || new.id, true);
    elsif new.status is distinct from old.status and new.status in ('taken','arrived','done') and new.code is not null then
      perform push_fire(case new.status when 'taken' then '🔧 البنشري استلم طلبك' when 'arrived' then '🔧 البنشري وصل' else '✅ خلص الشغل' end,
        coalesce(new.tech_name, '') || ' · ' || coalesce(new.equipment_id, '') || ' · ' || case new.status when 'taken' then 'ٹائر والا آ رہا ہے' when 'arrived' then 'ٹائر والا پہنچ گیا' else 'کام مکمل' end,
        '{}', array[new.code], 'job-' || new.id, false);
    end if;
  elsif tg_table_name = 'accidents' then
    perform push_fire('🚨 حادث!', nm || ' · ' || coalesce(new.equipment_id, '') || case when new.injuries then ' · ⚠ فيه إصابات' else '' end || ' · ' || coalesce(new.place, ''), mgr || array['tech'], '{}', 'acc-' || new.id, true);
  elsif tg_table_name = 'stops' then
    if new.reason in ('brk', 'flat') then
      perform push_fire(case new.reason when 'flat' then '🛞 بنشر — المعدة واقفة' else '⚙️ عطل — المعدة واقفة' end, nm || coalesce(' · ' || new.note, ''), mgr || array['tech'], '{}', 'stop-' || new.id, true);
    elsif new.reason <> 'rest' then
      perform push_fire('⏸ عامل توقف عن الشغل', nm || ' · ' || case new.reason when 'wait' then 'انتظار تعليمات' when 'owner' then 'توقف من مالك المشروع' when 'fuel' then 'ديزل' when 'sick' then 'مرض / مستشفى' else 'أخرى' end || coalesce(' · ' || new.note, ''), mgr, '{}', 'stop-' || new.id, new.reason = 'sick');
    end if;
  elsif tg_table_name = 'excuses' then
    perform push_fire('📝 عذر جديد', nm || ' · ' || new.day || ' · ' || coalesce(left(new.text, 80), 'رسالة صوتية'), mgr, '{}', 'exc-' || new.id, false);
  elsif tg_table_name = 'messages' then
    if coalesce(new.from_staff, false) then
      perform push_fire('📩 رسالة من الإدارة · انتظامیہ کا پیغام', coalesce(left(new.body, 120), '🎤'), '{}', array[new.code], 'msg', true);
    else
      perform push_fire('💬 رسالة من عامل', nm || ' · ' || coalesce(left(new.body, 100), '🎤 رسالة صوتية'), mgr, '{}', 'msg-' || new.id, false);
    end if;
  elsif tg_table_name = 'advances' then
    perform push_fire('💵 طلب سلفة', nm || ' · ' || new.amount || ' ريال', array['owner','exec','accountant'], '{}', 'adv-' || new.id, false);
  elsif tg_table_name = 'leaves' then
    perform push_fire('🌴 طلب إجازة', nm || ' · من ' || new.from_day, mgr, '{}', 'lv-' || new.id, false);
  elsif tg_table_name = 'fuel' then
    perform push_fire('⛽ تعبئة ديزل', nm || ' · ' || coalesce(new.equipment_id, '') || coalesce(' · ' || new.amount || ' ريال', ''), array['supervisor'], '{}', 'fuel-' || new.id, false);
  end if;
  return new;
exception when others then raise warning 'push_on_event: %', sqlerrm; return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['jobs','accidents','stops','excuses','messages','advances','leaves','fuel'] loop
    execute format('drop trigger if exists push_evt on public.%I', t);
    if t = 'jobs' then
      execute format('create trigger push_evt after insert or update of status on public.%I for each row execute function public.push_on_event()', t);
    else
      execute format('create trigger push_evt after insert on public.%I for each row execute function public.push_on_event()', t);
    end if;
  end loop;
end $$;

select 'تم التحديث الثاني والعشرون بنجاح ✅ — الإشعارات القوية وقرار «حسب ساعاته»' as result;
