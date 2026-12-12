-- =====================================================================
-- التحديث الثالث عشر: رفع ملف المصروفات الشهري
-- يسمح بتسوية السحبيات بالسالب (مثل: الموظف دفع من جيبه فينقص اللي عليه)
-- باقي المصاريف لازم تكون أكبر من صفر مثل قبل. آمن للتشغيل أكثر من مرة.
-- =====================================================================
create or replace function public.acc_add_exp(p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare nid bigint; s numeric := 0; x jsonb; n int := 0;
begin
  if not acc_write() then raise exception 'غير مسموح'; end if;
  -- بالسالب مسموح بس لتسوية على موظف (سحبيات/رواتب): تنقص اللي عليه
  if coalesce((p->>'total')::numeric, 0) = 0
     or ((p->>'total')::numeric < 0 and coalesce(p->>'target','') <> 'worker') then
    raise exception 'المبلغ لازم يكون أكبر من صفر';
  end if;
  if round((p->>'net')::numeric + coalesce((p->>'vat')::numeric, 0), 2) <> round((p->>'total')::numeric, 2) then
    raise exception 'المبلغ بدون ضريبة + الضريبة لازم يساوي الإجمالي';
  end if;
  insert into acc_exp (day, inv_no, vendor, vat_no, descr, net, vat, total, pay, cat_id, target, person, worker_code, item, qty, photos, note, src)
  values ((p->>'day')::date, nullif(p->>'inv_no',''), nullif(p->>'vendor',''), nullif(p->>'vat_no',''), p->>'descr',
          (p->>'net')::numeric, coalesce((p->>'vat')::numeric, 0), (p->>'total')::numeric, nullif(p->>'pay',''),
          (p->>'cat_id')::bigint, p->>'target', nullif(p->>'person',''), nullif(p->>'worker_code',''),
          nullif(p->>'item',''), nullif(p->>'qty','')::numeric,
          case when jsonb_typeof(p->'photos') = 'array' then array(select jsonb_array_elements_text(p->'photos')) end,
          nullif(p->>'note',''), nullif(p->>'src',''))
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

select 'تم التحديث الثالث عشر بنجاح ✅ — تسوية السحبيات بالسالب' as result;
