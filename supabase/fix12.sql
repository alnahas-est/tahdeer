-- =====================================================================
-- التحديث الثاني عشر:
--  ١) مسامحة العامل بعد رفض العذر (ويبقى الرفض والمسامحة مسجّلين)
--  ٢) بيانات جدول الرواتب: البدلات، الإعاشة، طريقة السداد، وموظفين الإدارة اللي ما يستخدمون التطبيق
--  ٣) سند استلام الراتب لعمال خارج الكفالة (توقيع + سيلفي من جوال العامل)
--  ٤) أرشيف ملفات المؤسسة الشهري (عقود، فواتير عملاء، خطابات، تماشيط…)
-- آمن للتشغيل أكثر من مرة
-- =====================================================================

-- ---------- ١) المسامحة ----------
alter table public.excuses add column if not exists forgiven_at  timestamptz;
alter table public.excuses add column if not exists forgiven_by  uuid;
alter table public.excuses add column if not exists forgive_note text;

create or replace function public.exc_forgive_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_mgr() then
    new.forgiven_at := old.forgiven_at; new.forgiven_by := old.forgiven_by; new.forgive_note := old.forgive_note;
    return new;
  end if;
  if new.forgiven_at is not null and old.forgiven_at is null then
    if coalesce(trim(new.forgive_note), '') = '' then raise exception 'اكتب سبب المسامحة'; end if;
    new.forgiven_at := now(); new.forgiven_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists exc_zforgive on public.excuses;
create trigger exc_zforgive before update on public.excuses
  for each row execute function public.exc_forgive_guard();

-- ---------- ٢) جدول الرواتب ----------
alter table public.codes add column if not exists allow_amt  numeric not null default 0;   -- بدلات (من ضمن الراتب)
alter table public.codes add column if not exists food_amt   numeric not null default 0;   -- إعاشة شهرية
alter table public.codes add column if not exists pay_method text;                          -- bank | cash
do $$ begin
  alter table public.codes drop constraint if exists codes_pay_method_check;
  alter table public.codes add constraint codes_pay_method_check check (pay_method is null or pay_method in ('bank','cash'));
end $$;

alter table public.payslips add column if not exists food      numeric;   -- إعاشة الشهر (فاضي = من بيانات العامل)
alter table public.payslips add column if not exists paid_bank numeric;   -- المسدد تحويل
alter table public.payslips add column if not exists paid_cash numeric;   -- المسدد كاش

-- موظفين الإدارة اللي ما يستخدمون تطبيق العمال
create table if not exists public.payroll_extra (
  id         bigint generated always as identity primary key,
  name       text not null,
  job        text,
  id_no      text,
  basic      numeric not null default 0,
  allow_amt  numeric not null default 0,
  food_amt   numeric not null default 0,
  pay_method text not null default 'bank' check (pay_method in ('bank','cash')),
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.payroll_extra_month (
  extra_id   bigint not null references public.payroll_extra(id) on delete cascade,
  month      text not null check (month ~ '^\d{4}-\d{2}$'),
  days       numeric,
  additions  numeric not null default 0,
  food       numeric,
  deductions numeric not null default 0,
  due        numeric,          -- فاضي = يُحسب
  paid_bank  numeric,
  paid_cash  numeric,
  note       text,
  primary key (extra_id, month)
);

-- ---------- ٣) سند استلام الراتب ----------
create table if not exists public.salary_receipts (
  id          bigint generated always as identity primary key,
  code        text not null references public.codes(code) on delete cascade,
  month       text not null check (month ~ '^\d{4}-\d{2}$'),
  amount      numeric not null check (amount >= 0),
  lines       jsonb,                    -- تفاصيل الراتب: الأساسي، الإضافات، الخصومات…
  method      text not null default 'cash' check (method in ('cash','bank')),
  status      text not null default 'pending' check (status in ('pending','signed','void')),
  sign_path   text,
  selfie_path text,
  sign_lat    double precision,
  sign_lng    double precision,
  signed_at   timestamptz,
  issued_by   uuid default auth.uid(),
  issued_at   timestamptz not null default now(),
  note        text
);
create unique index if not exists salary_receipts_one on public.salary_receipts(code, month) where status <> 'void';

create or replace function public.rcpt_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.sign_path := null; new.selfie_path := null; new.signed_at := null;
      new.issued_by := auth.uid(); new.issued_at := now();
      if exists (select 1 from codes where code = new.code and sponsored) then
        raise exception 'سند الاستلام لعمال خارج الكفالة فقط';
      end if;
    else
      -- السند الموقّع ما يتعدّل. المسموح: إلغاء سند ما انوقّع، أو إلغاء سند موقّع بسبب
      if new.status = 'void' and old.status <> 'void' then
        if coalesce(trim(new.note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
        new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines;
        new.sign_path := old.sign_path; new.selfie_path := old.selfie_path; new.signed_at := old.signed_at;
      elsif old.status = 'pending' and new.status = 'pending' then
        new.sign_path := null; new.selfie_path := null; new.signed_at := null;
      else
        raise exception 'السند الموقّع ما يتعدّل';
      end if;
    end if;
    return new;
  end if;
  -- العامل: يوقّع سنده بس
  if tg_op = 'INSERT' then raise exception 'غير مصرح'; end if;
  if old.code is distinct from public.my_code() or old.status <> 'pending' then raise exception 'غير مصرح'; end if;
  if new.sign_path is null or new.selfie_path is null then raise exception 'التوقيع والصورة إلزامية'; end if;
  new.code := old.code; new.month := old.month; new.amount := old.amount; new.lines := old.lines; new.method := old.method;
  new.issued_by := old.issued_by; new.issued_at := old.issued_at; new.note := old.note;
  new.status := 'signed'; new.signed_at := now();
  return new;
end $$;
drop trigger if exists rcpt_guard on public.salary_receipts;
create trigger rcpt_guard before insert or update on public.salary_receipts
  for each row execute function public.rcpt_guard();

-- ---------- ٤) أرشيف ملفات المؤسسة ----------
create table if not exists public.org_files (
  id         bigint generated always as identity primary key,
  month      text not null check (month ~ '^\d{4}-\d{2}$'),
  cat        text not null check (cat in ('contracts','client_inv','letters','timesheets','payroll','receipts','gov','other')),
  title      text not null,
  path       text not null,
  mime       text,
  size       bigint,
  note       text,
  removed    boolean not null default false,
  created_by uuid default auth.uid(),
  by_name    text,
  created_at timestamptz not null default now()
);
create index if not exists org_files_month on public.org_files(month, cat);
create or replace function public.org_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
    new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
  else
    new.path := old.path; new.created_by := old.created_by; new.created_at := old.created_at; new.by_name := old.by_name;
  end if;
  return new;
end $$;
drop trigger if exists org_stamp on public.org_files;
create trigger org_stamp before insert or update on public.org_files
  for each row execute function public.org_stamp();

-- ---------- الصلاحيات ----------
alter table public.payroll_extra       enable row level security;
alter table public.payroll_extra_month enable row level security;
alter table public.salary_receipts     enable row level security;
alter table public.org_files           enable row level security;

drop policy if exists p_read  on public.payroll_extra;
drop policy if exists p_write on public.payroll_extra;
create policy p_read  on public.payroll_extra for select to authenticated using (public.can_money());
create policy p_write on public.payroll_extra for all to authenticated using (public.can_money() and not public.is_viewer()) with check (public.can_money() and not public.is_viewer());
drop policy if exists p_read  on public.payroll_extra_month;
drop policy if exists p_write on public.payroll_extra_month;
create policy p_read  on public.payroll_extra_month for select to authenticated using (public.can_money());
create policy p_write on public.payroll_extra_month for all to authenticated using (public.can_money() and not public.is_viewer()) with check (public.can_money() and not public.is_viewer());

drop policy if exists p_read on public.salary_receipts;
drop policy if exists p_ins  on public.salary_receipts;
drop policy if exists p_upd  on public.salary_receipts;
create policy p_read on public.salary_receipts for select to authenticated using (public.can_money() or code = public.my_code());
create policy p_ins  on public.salary_receipts for insert to authenticated with check (public.can_money() and not public.is_viewer());
create policy p_upd  on public.salary_receipts for update to authenticated using ((public.can_money() and not public.is_viewer()) or code = public.my_code());

drop policy if exists p_read on public.org_files;
drop policy if exists p_ins  on public.org_files;
drop policy if exists p_upd  on public.org_files;
create policy p_read on public.org_files for select to authenticated using (public.can_money() or public.is_mgr());
create policy p_ins  on public.org_files for insert to authenticated with check (public.can_money() and not public.is_viewer());
create policy p_upd  on public.org_files for update to authenticated using (public.is_mgr());

-- العامل يقرأ مبالغ تمشيطه المعتمد؟ لا — يشوف بس سند الاستلام اللي انرسل له
grant select, insert, update on public.payroll_extra, public.payroll_extra_month, public.salary_receipts, public.org_files to authenticated;
grant delete on public.payroll_extra_month to authenticated;
grant usage, select on all sequences in schema public to authenticated;

do $$
declare t text;
begin
  foreach t in array array['payroll_extra','payroll_extra_month','salary_receipts','org_files'] loop
    execute format('drop trigger if exists audit_trg on public.%I', t);
    execute format('create trigger audit_trg after insert or update or delete on public.%I for each row execute function public.audit_fn()', t);
  end loop;
end $$;

-- ---------- التخزين: ملفات المؤسسة (وورد، إكسل، PDF، صفحات) ----------
update storage.buckets set
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/aac','audio/wav','audio/x-m4a',
                             'video/webm','video/mp4','video/quicktime','video/3gpp','application/pdf',
                             'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                             'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                             'text/html','text/csv','application/zip']
where id = 'media';

-- مجلد org: للإدارة والمحاسب بس (العامل والمشرف ما يشوفونه)
drop policy if exists org_read on storage.objects;
create policy org_read on storage.objects as restrictive for select to authenticated
  using (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org' or public.can_money() or public.is_mgr());
drop policy if exists org_ins on storage.objects;
create policy org_ins on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'media' or coalesce((storage.foldername(name))[1], '') <> 'org' or (public.can_money() and not public.is_viewer()));

-- صور التوقيع والسيلفي لسند الاستلام تنحفظ في مجلد العامل نفسه: CODE/rcpt/...
-- وما تنمسح مع تنظيف الصور الشهري، ولا ملفات المؤسسة
create or replace function public.media_files(p_before timestamptz)
returns table (name text, size bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = public, storage as $$
begin
  if not public.is_owner() then raise exception 'هذي العملية للرئيس فقط'; end if;
  return query
    select o.name, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
    from storage.objects o
    where o.bucket_id = 'media'
      and o.created_at < p_before
      and coalesce((storage.foldername(o.name))[2], '') not in ('docs', 'rcpt')
      and coalesce((storage.foldername(o.name))[1], '') not in ('acc', 'org')
    order by o.created_at
    limit 20000;
end $$;

notify pgrst, 'reload schema';

select 'تم التحديث الثاني عشر بنجاح ✅ — المسامحة، جدول الرواتب، سند الاستلام، أرشيف المؤسسة' as result;
