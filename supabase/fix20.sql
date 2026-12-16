-- =====================================================================
-- التحديث العشرون: فلوسنا عند الغير + أنواع مصاريف جديدة + «عن شهر»
-- آمن للتشغيل أكثر من مرة.
-- =====================================================================

-- ١) أنواع مصاريف جديدة (من ملخص المحاسب)
insert into public.acc_cats (name, grp, in_cost, sort) values
  ('نقل معدات','صيانة وقطع',true,42),
  ('أنظمة وتتبع','مكتب',true,62),
  ('سلامة','أخرى',true,53),
  ('مواقف','أخرى',true,54),
  ('رسوم بنكية','مكتب',true,63),
  ('ضريبة فقط','ضريبة فقط',false,98)
on conflict (name) do nothing;

-- ٢) الراتب أو السحبية «عن شهر» كذا (منفصل عن تاريخ الدفع)
alter table public.acc_exp add column if not exists for_month text;
alter table public.acc_exp drop constraint if exists acc_exp_for_month_chk;
alter table public.acc_exp add constraint acc_exp_for_month_chk check (for_month is null or for_month ~ '^\d{4}-\d{2}$');

create or replace function public.acc_add_exp(p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare nid bigint; s numeric := 0; x jsonb; n int := 0; fm text := nullif(p->>'for_month','');
begin
  if not acc_write() then raise exception 'غير مسموح'; end if;
  if coalesce((p->>'total')::numeric, 0) = 0
     or ((p->>'total')::numeric < 0 and coalesce(p->>'target','') <> 'worker') then
    raise exception 'المبلغ لازم يكون أكبر من صفر';
  end if;
  if round((p->>'net')::numeric + coalesce((p->>'vat')::numeric, 0), 2) <> round((p->>'total')::numeric, 2) then
    raise exception 'المبلغ بدون ضريبة + الضريبة لازم يساوي الإجمالي';
  end if;
  if fm is not null and fm !~ '^\d{4}-\d{2}$' then fm := null; end if;
  insert into acc_exp (day, inv_no, vendor, vat_no, descr, net, vat, total, pay, cat_id, target, person, worker_code, item, qty, photos, note, src, for_month)
  values ((p->>'day')::date, nullif(p->>'inv_no',''), nullif(p->>'vendor',''), nullif(p->>'vat_no',''), p->>'descr',
          (p->>'net')::numeric, coalesce((p->>'vat')::numeric, 0), (p->>'total')::numeric, nullif(p->>'pay',''),
          (p->>'cat_id')::bigint, p->>'target', nullif(p->>'person',''), nullif(p->>'worker_code',''),
          nullif(p->>'item',''), nullif(p->>'qty','')::numeric,
          case when jsonb_typeof(p->'photos') = 'array' then array(select jsonb_array_elements_text(p->'photos')) end,
          nullif(p->>'note',''), nullif(p->>'src',''), fm)
  returning id into nid;
  if p->>'target' = 'eq' then
    for x in select * from jsonb_array_elements(coalesce(p->'split', '[]'::jsonb)) loop
      insert into acc_exp_eq (exp_id, eq_id, amount) values (nid, x->>'eq', (x->>'amount')::numeric);
      s := s + (x->>'amount')::numeric; n := n + 1;
    end loop;
    if n = 0 then raise exception 'اختر القلاب أو السيارة'; end if;
    if abs(s - (p->>'net')::numeric) > 0.05 then raise exception 'مجموع التوزيع (%) لا يساوي المبلغ بدون ضريبة (%)', s, p->>'net'; end if;
  end if;
  return nid;
end $$;

-- ٣) فلوسنا عند الغير: حالة الجهة (عادي، متأخر، محكمة، تسوية بأقساط، متنازع عليه، معدوم)
alter table public.acc_clients add column if not exists case_st text not null default 'normal';
alter table public.acc_clients drop constraint if exists acc_clients_case_chk;
alter table public.acc_clients add constraint acc_clients_case_chk check (case_st in ('normal','late','court','settle','dispute','lost'));
alter table public.acc_clients add column if not exists case_note text;
alter table public.acc_clients add column if not exists next_step text;      -- الخطوة الجاية (مثلاً: نكلمهم الأحد)
alter table public.acc_clients add column if not exists next_day date;

-- نوع المطالبة: فاتورة ضريبية، مستخلص، رصيد قديم، حكم محكمة، تعويض توقف، أخرى
alter table public.acc_invoices add column if not exists kind text not null default 'invoice';
alter table public.acc_invoices drop constraint if exists acc_invoices_kind_chk;
alter table public.acc_invoices add constraint acc_invoices_kind_chk check (kind in ('invoice','claim','old','court','stop','other'));

-- ٤) إضافات التمشيط: ساعات، راتب متبقي عن شهر، أخرى — ولأي شهر
alter table public.payslip_items add column if not exists sub text;          -- hours | rest | other
alter table public.payslip_items add column if not exists for_month text;    -- عن شغل أي شهر
alter table public.payslip_items add column if not exists hours numeric;     -- عدد الساعات المضافة

-- ٥) العهد المالية والمديونيات (عمال، مشرفين، إداريين)
create table if not exists public.debts (
  id          bigint generated always as identity primary key,
  person      text not null,                 -- الاسم
  code        text references public.codes(code) on delete set null,   -- لو عامل في التطبيق
  role        text,                          -- عامل / مشرف / إداري
  kind        text not null check (kind in ('cash','debt','item','back')),  -- عهدة نقدية، دين/سلفة، عهدة أغراض، سداد/ترجيع
  amount      numeric not null default 0 check (amount >= 0),
  item        text,
  day         date not null default (now() at time zone 'Asia/Riyadh')::date,
  reason      text,
  photo_path  text,
  status      text not null default 'active' check (status in ('active','void')),
  void_note   text,
  created_by  uuid default auth.uid(),
  by_name     text,
  created_at  timestamptz not null default now()
);
create index if not exists debts_person on public.debts(person, day);
create or replace function public.debts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now(); new.status := 'active'; new.void_note := null;
    new.by_name := (select coalesce(name, email) from staff where id = auth.uid());
  else
    new.created_by := old.created_by; new.created_at := old.created_at; new.by_name := old.by_name;
    if old.status = 'void' then raise exception 'هذا القيد ملغى'; end if;
    if new.status = 'void' and coalesce(trim(new.void_note), '') = '' then raise exception 'اكتب سبب الإلغاء'; end if;
  end if;
  return new;
end $$;
drop trigger if exists debts_guard on public.debts;
create trigger debts_guard before insert or update on public.debts for each row execute function public.debts_guard();
alter table public.debts enable row level security;
drop policy if exists p_read on public.debts;
create policy p_read on public.debts for select to authenticated using (is_staff());
drop policy if exists p_ins on public.debts;
create policy p_ins on public.debts for insert to authenticated with check (is_staff() and not is_viewer());
drop policy if exists p_upd on public.debts;
create policy p_upd on public.debts for update to authenticated using (is_staff() and not is_viewer());
grant select, insert, update on public.debts to authenticated;

select 'تم التحديث العشرون بنجاح ✅ — فلوسنا عند الغير، إضافات التمشيط، والمديونيات' as result;
