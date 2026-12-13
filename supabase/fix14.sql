-- =====================================================================
-- التحديث الرابع عشر:
--  ١) صورة الشهر: نسخة كاملة من بيانات المؤسسة لكل شهر (للرجوع لها وكنسخة احتياطية)
--  ٢) العملاء والمستحقات: الشركات، فواتيرها الضريبية شهر بشهر، والتحويلات منها
-- آمن للتشغيل أكثر من مرة
-- =====================================================================

-- ---------- ١) صورة الشهر ----------
create table if not exists public.acc_snap (
  month      text primary key check (month ~ '^\d{4}-\d{2}$'),
  data_gz    text not null,               -- البيانات مضغوطة (gzip ثم base64)
  size       bigint,
  kind       text not null default 'manual' check (kind in ('auto','manual')),
  created_by uuid default auth.uid(),
  by_name    text,
  created_at timestamptz not null default now()
);
create or replace function public.snap_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_by := auth.uid(); new.created_at := now();
  new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
  return new;
end $$;
drop trigger if exists snap_stamp on public.acc_snap;
create trigger snap_stamp before insert or update on public.acc_snap
  for each row execute function public.snap_stamp();

-- ---------- ٢) العملاء والمستحقات ----------
create table if not exists public.acc_clients (
  id          bigint generated always as identity primary key,
  name        text not null,
  vat_no      text,
  cr_no       text,
  contact     text,
  phone       text,
  terms_days  int not null default 30 check (terms_days between 0 and 365),   -- مدة السداد بعد الفاتورة
  project_ids bigint[] not null default '{}',
  note        text,
  active      boolean not null default true,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now()
);

create table if not exists public.acc_invoices (
  id          bigint generated always as identity primary key,
  client_id   bigint not null references public.acc_clients(id),
  project_id  bigint references public.projects(id) on delete set null,
  month       text not null check (month ~ '^\d{4}-\d{2}$'),    -- شهر الشغل اللي عليه الفاتورة
  inv_no      text not null,
  inv_day     date not null,
  due_day     date not null,
  net         numeric(14,2) not null check (net > 0),
  vat         numeric(14,2) not null default 0 check (vat >= 0),
  total       numeric(14,2) not null,
  file_path   text,
  note        text,
  status      text not null default 'active' check (status in ('active','void')),
  void_note   text,
  created_by  uuid default auth.uid(),
  by_name     text,
  created_at  timestamptz not null default now(),
  check (round(net + vat, 2) = round(total, 2))
);
create unique index if not exists acc_invoices_no on public.acc_invoices(client_id, inv_no) where status = 'active';
create index if not exists acc_invoices_month on public.acc_invoices(month);

create table if not exists public.acc_receipts (            -- التحويلات الواصلة من العملاء
  id          bigint generated always as identity primary key,
  client_id   bigint not null references public.acc_clients(id),
  invoice_id  bigint references public.acc_invoices(id),     -- فاضي = يتوزع على أقدم فاتورة
  day         date not null,
  amount      numeric(14,2) not null check (amount > 0),
  method      text,
  ref         text,
  photos      text[],
  note        text,
  status      text not null default 'active' check (status in ('active','void')),
  void_note   text,
  created_by  uuid default auth.uid(),
  by_name     text,
  created_at  timestamptz not null default now()
);
create index if not exists acc_receipts_client on public.acc_receipts(client_id, day);

-- الختم: مين سجّل ومتى. والإلغاء بسبب بدل الحذف
create or replace function public.cli_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
    new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
    new.status := 'active'; new.void_note := null;
  else
    new.created_by := old.created_by; new.created_at := old.created_at; new.by_name := old.by_name;
    if old.status = 'void' then raise exception 'هذا القيد ملغى'; end if;
    if new.status = 'void' and coalesce(trim(new.void_note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  end if;
  return new;
end $$;
drop trigger if exists cli_guard on public.acc_invoices;
create trigger cli_guard before insert or update on public.acc_invoices for each row execute function public.cli_guard();
drop trigger if exists cli_guard on public.acc_receipts;
create trigger cli_guard before insert or update on public.acc_receipts for each row execute function public.cli_guard();

-- ---------- الصلاحيات: يقرأ الرئيس والمحاسب والمدير التنفيذي، ويكتب الرئيس والمحاسب ----------
alter table public.acc_snap     enable row level security;
alter table public.acc_clients  enable row level security;
alter table public.acc_invoices enable row level security;
alter table public.acc_receipts enable row level security;

do $$
declare t text;
begin
  foreach t in array array['acc_snap','acc_clients','acc_invoices','acc_receipts'] loop
    execute format('drop policy if exists p_read on public.%I', t);
    execute format('drop policy if exists p_ins on public.%I', t);
    execute format('drop policy if exists p_upd on public.%I', t);
    execute format('create policy p_read on public.%I for select to authenticated using (public.acc_read())', t);
    execute format('create policy p_ins on public.%I for insert to authenticated with check (public.acc_write())', t);
    execute format('create policy p_upd on public.%I for update to authenticated using (public.acc_write()) with check (public.acc_write())', t);
  end loop;
end $$;
grant select, insert, update on public.acc_snap, public.acc_clients, public.acc_invoices, public.acc_receipts to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- سجل التعديلات (بدون صورة الشهر لأنها كبيرة)
do $$
declare t text;
begin
  foreach t in array array['acc_clients','acc_invoices','acc_receipts'] loop
    execute format('drop trigger if exists audit_trg on public.%I', t);
    execute format('create trigger audit_trg after insert or update or delete on public.%I for each row execute function public.audit_fn()', t);
  end loop;
end $$;

notify pgrst, 'reload schema';

select 'تم التحديث الرابع عشر بنجاح ✅ — صورة الشهر، العملاء والمستحقات' as result;
