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

select 'تم التحديث العشرون بنجاح ✅ — فلوسنا عند الغير وأنواع مصاريف جديدة' as result;
