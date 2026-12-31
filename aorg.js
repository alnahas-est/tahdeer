/* =====================================================================
   الرواتب (جدول الإكسل بنموذج المؤسسة) + سند استلام الراتب + أرشيف المؤسسة الشهري
   ===================================================================== */
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ymAr = ym => `${MONTHS_AR[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
const isViewerR = () => S.me?.role === 'exec';
const canPayW = () => ['owner', 'accountant'].includes(S.me?.role);
const P = { ym: null, extra: [], xm: [], rc: [], org: null, busy: false, err: '', dues: [], pays: [], sdErr: '' };

async function payLoad(force, quiet) {
  if (!force && P.ym === A.ym && !P.busy) return;
  const ym = A.ym, N = {};
  if (!quiet) P.busy = true; P.ym = ym;
  try {
    const [x, xm, rc] = await Promise.all([
      sb.from('payroll_extra').select('*').order('sort').order('id'),
      sb.from('payroll_extra_month').select('*').eq('month', A.ym),
      sb.from('salary_receipts').select('*').eq('month', ym).order('issued_at')]);
    const bad = [x, xm, rc].find(r => r.error); if (bad) throw bad.error;
    N.extra = x.data || []; N.xm = xm.data || []; N.rc = rc.data || [];
    const [du, py] = await Promise.all([sb.from('salary_dues').select('*'), sb.from('salary_pays').select('*').order('day').order('id')]);
    const se = du.error || py.error;
    N.sdErr = se ? (/relation|does not exist|schema cache/i.test(errMsg(se)) ? 'شغّل تحديث قاعدة البيانات الحادي والعشرين (fix21) عشان يشتغل «صرف الرواتب»' : friendly(se)) : '';
    N.dues = du.data || []; N.pays = py.data || []; N.err = '';
  } catch (e) { N.err = /relation|does not exist|schema cache/i.test(errMsg(e)) ? 'شغّل تحديث قاعدة البيانات الثاني عشر (fix12) أولاً، ' + errMsg(e) : friendly(e); }
  if (P.ym !== ym) return; // انتقلت لشهر ثاني أثناء التحميل
  if (quiet && N.err) return; // تحديث بالخلفية فشل: خلّ البيانات الحالية
  Object.assign(P, N); P.busy = false;
}
const payReady = () => { if (P.ym !== A.ym) { P.ym = A.ym; P.busy = true; payLoad(true).then(() => (A.tab === 'pay' || A.tab === 'org' || A.tab === 'slips') && aRender(true)); } return !P.busy; };

/* ---------- صفوف الجدول ---------- */
function workerPayRow(c) {
  const D = D_(), p = payOf(c), s = D.slips.find(x => x.code === c.code) || {};
  const sal = +(c.salary || st().salary), allow = r2(+c.allow_amt || 0), basic = r2(sal - allow);
  const worked = p.days.filter(d => !['na', 'pre', 'today'].includes(d.kind)).length;
  const days = s.appr_days != null ? +s.appr_days : p.fullMonth ? 30 : Math.min(30, worked);
  const add = r2(p.otAmt + p.bonus), food = r2(s.food != null ? +s.food : +c.food_amt || 0);
  const due = r2(p.final + food), ded = r2(basic + allow + add + food - due);
  const rc0 = typeof rcOf === 'function' && P.rc ? rcOf(c.code) : null; // طريقة الاستلام المسجلة بعد التوقيع تغلب
  const method = (rc0 && rc0.paid_how) || c.pay_method || (c.sponsored === false ? 'cash' : 'bank');
  const bank = s.paid_bank != null ? +s.paid_bank : method === 'bank' ? due : 0, cash = s.paid_cash != null ? +s.paid_cash : method === 'cash' ? due : 0;
  return { t: 'w', id: c.code, c, name: c.name || c.code, job: c.profession || '', idno: c.iqama_no || '', basic, allow, days, add, food, ded, due, bank, cash, method, p, s, ok: s.status === 'approved' };
}
function extraPayRow(x) {
  const m = P.xm.find(r => r.extra_id === x.id) || {}, gross = r2(+x.basic + +x.allow_amt);
  const days = m.days != null ? +m.days : 30, earned = days >= 30 ? gross : r2(gross / 30 * days);
  const add = r2(+m.additions || 0), food = r2(m.food != null ? +m.food : +x.food_amt || 0);
  const ded = r2((+m.deductions || 0) + gross - earned), due = m.due != null ? +m.due : r2(gross + add + food - ded);
  const bank = m.paid_bank != null ? +m.paid_bank : x.pay_method === 'bank' ? due : 0, cash = m.paid_cash != null ? +m.paid_cash : x.pay_method === 'cash' ? due : 0;
  return { t: 'x', id: x.id, x, m, name: x.name, job: x.job || '', idno: x.id_no || '', basic: +x.basic, allow: +x.allow_amt, days, add, food, ded, due, bank, cash, method: x.pay_method, ok: true };
}
function payRows() {
  const D = D_(), end = A.ym + '-31';
  const ws = D.codes.filter(c => (c.status !== 'free' && c.start_date && c.start_date <= end && !(c.stop_date && c.stop_date < A.ym + '-01')) || P.rc.some(r => r.code === c.code && r.status !== 'void') || D.slips.some(x => x.code === c.code && x.status === 'approved'));
  return [...P.extra.filter(x => x.active).map(extraPayRow), ...ws.map(workerPayRow).sort((a, b) => a.name.localeCompare(b.name, 'ar'))];
}
const rcOf = code => P.rc.find(r => r.code === code && r.status !== 'void' && r.kind !== 'final');

/* ---------- صرف الرواتب: المستحق لكل شهر، والدفعات (كامل أو جزء، ولو بعد شهور) ---------- */
const spWho = r => r.t === 'w' ? String(r.id) : 'x' + r.id;
const spPaid = (ym, who) => r2(P.pays.filter(p => p.status === 'active' && p.month === ym && p.who === who).reduce((n, p) => n + +p.amount, 0));
const spDue = (ym, who) => P.dues.find(d => d.month === ym && d.who === who);
function spRow(r) {
  const w = spWho(r), d = spDue(A.ym, w), paid = spPaid(A.ym, w), due = d ? +d.due : r.due;
  return { r, w, d, paid, due, left: (d || paid) ? r2(Math.max(0, due - paid)) : 0, open: r2(Math.max(0, due - paid)) };
}
function spMonths() {
  const M = {};
  P.dues.forEach(d => { const m = M[d.month] = M[d.month] || { ym: d.month, due: 0, paid: 0, left: 0, n: 0, open: 0 }; const pd = spPaid(d.month, d.who), l = Math.max(0, +d.due - pd); m.due = r2(m.due + +d.due); m.paid = r2(m.paid + pd); m.left = r2(m.left + l); m.n++; if (l > 0.009) m.open++; });
  return Object.values(M).sort((a, b) => a.ym.localeCompare(b.ym));
}
async function spGo(ym) { A.ym = ym; await aLoad(); aRender(true); scrollTo(0, 0); }
function spBox(rows) {
  if (P.sdErr) return `<div class="bar warn">${esc(P.sdErr)}</div>`;
  const ms = spMonths().filter(m => m.left > 0.009), cur = rows.map(spRow);
  const fixed = cur.filter(x => x.d).length, notOk = rows.filter(r => !r.ok).length, diff = cur.filter(x => x.d && x.r.ok && Math.abs(+x.d.due - x.r.due) > 0.009).length;
  const paid = r2(cur.reduce((n, x) => n + x.paid, 0)), left = r2(cur.reduce((n, x) => n + (x.d || x.paid ? x.left : x.open), 0));
  return `<div class="card"><h3>💰 صرف الرواتب</h3>
    ${ms.length ? `<p class="mut sm">رواتب باقية للعمال (ما انصرفت كامل):</p>${ms.map(m => `<div class="li"><button class="lnk" onclick="spGo('${m.ym}')">${ymAr(m.ym)}${m.ym === A.ym ? ' ◀' : ''}</button><span>باقي <b class="red">${money(m.left)}</b> من ${money(m.due)} · ${m.open} موظف</span></div>`).join('')}`
      : `<p class="mut sm">${P.dues.length ? '✅ ما فيه رواتب باقية.' : 'لسا ما سجّلت صرف أي شهر.'}</p>`}
    <div class="sp" style="margin-top:8px"><b>رواتب ${ymAr(A.ym)}</b><span>${fixed ? '' : '<small class="mut">(لسا ما تثبّت) </small>'}انصرف ${money(paid)} · باقي <b>${money(left)}</b></span></div>
    ${canPayW() ? `<div class="row2"><button class="btn" onclick="spForm()">💵 تسجيل صرف رواتب ${ymAr(A.ym)}</button><button class="ghost" onclick="spFix()">📌 ${fixed ? 'تحديث' : 'تثبيت'} المستحق</button></div>` : ''}
    ${diff ? `<p class="bar warn">${diff} موظف تغيّر راتبه بعد التثبيت، اضغط «تحديث المستحق».</p>` : ''}
    ${notOk ? `<p class="mut sm">${notOk} تمشيط غير معتمد، اعتمده أول عشان ينصرف له.</p>` : ''}
    ${P.dues.length ? `<button class="ghost sm" onclick="spXlsx()">⬇ كشف الرواتب الباقية (Excel)</button>` : ''}</div>`;
}
// يثبّت راتب الشهر كمستحق (بعد اعتماد التماشيط)، يتحدّث لو تغيّر
async function spFix(silent, only) {
  const rows = payRows().filter(r => r.ok && (!only || only.includes(spWho(r))));
  if (!rows.length) return silent ? true : toast('اعتمد التماشيط أول', true);
  const up_ = rows.map(r => ({ month: A.ym, who: spWho(r), name: r.name, due: r2(Math.max(0, r.due)) }));
  const q = await sb.from('salary_dues').upsert(up_);
  if (q.error) { toast(friendly(q.error), true); return false; }
  if (!silent) { toast(`تثبّت مستحق ${up_.length} موظف لشهر ${ymAr(A.ym)}`); await payLoad(true); aRender(true); }
  return true;
}
function spForm(who) {
  if (!canPayW()) return;
  const L = payRows().filter(r => r.ok).map(spRow).filter(x => x.open > 0.009 && (!who || x.w === who));
  if (!L.length) return toast(payRows().some(r => r.ok) ? 'رواتب هذا الشهر انصرفت كاملة ✅' : 'اعتمد التماشيط أول', true);
  const el = sheet(`<h3>💵 صرف رواتب ${ymAr(A.ym)}</h3>
    <p class="mut sm">حدّد مين استلم، وكم. المبلغ المكتوب = الباقي له. لو بتعطيهم جزء: اكتب «مبلغ للكل» أو عدّل اسم اسم.</p>
    <div class="row2"><label>يوم الصرف<input type="date" id="sD" value="${rDate()}" max="${rDate()}"></label><label>الطريقة<select id="sM"><option value="bank">تحويل بنكي</option><option value="mudad">مُدد</option><option value="cash">كاش</option><option value="other">أخرى</option></select></label></div>
    <div class="row2"><label>مبلغ للكل (اختياري)<input id="sA" inputmode="decimal" dir="ltr" placeholder="مثال: 1000"></label><label>ملاحظة<input id="sN" placeholder="مثال: دفعة أولى"></label></div>
    <div class="sp"><label class="sw"><input type="checkbox" id="sAll" checked> الكل (${L.length})</label><b id="sT"></b></div>
    <div class="tsw" style="max-height:45vh;overflow:auto"><table class="tbl"><tr><th></th><th>الاسم</th><th>الباقي له</th><th>يستلم الحين</th></tr>
    ${L.map((x, i) => `<tr><td><input type="checkbox" data-sc="${i}" checked></td><td class="l">${esc(x.r.name)}</td><td>${money(x.open)}</td><td><input data-sv="${i}" inputmode="decimal" dir="ltr" style="width:90px" value="${x.open}"></td></tr>`).join('')}</table></div>
    <button class="ghost" id="sPh" style="width:100%">📎 صورة الحوالة / الإيصال (اختياري)</button>
    <p class="red sm" id="sE"></p>
    <div class="row2"><button class="ghost" id="sX">إلغاء</button><button class="btn" id="sS">حفظ الصرف</button></div>`, 'rtl');
  let photo = null;
  const vals = () => L.map((x, i) => ({ x, on: el.q(`[data-sc="${i}"]`).checked, v: r2(+toLatin(el.q(`[data-sv="${i}"]`).value) || 0) })).filter(y => y.on && y.v > 0);
  const tot = () => { el.q('#sT').textContent = 'المجموع: ' + money(r2(vals().reduce((n, y) => n + y.v, 0))); };
  el.querySelectorAll('[data-sc],[data-sv]').forEach(i => i.oninput = i.onchange = tot); tot();
  el.q('#sAll').onchange = () => { el.querySelectorAll('[data-sc]').forEach(c => c.checked = el.q('#sAll').checked); tot(); };
  el.q('#sA').oninput = () => { const a = +toLatin(el.q('#sA').value); L.forEach((x, i) => el.q(`[data-sv="${i}"]`).value = a > 0 ? Math.min(a, x.open) : x.open); tot(); };
  el.q('#sPh').onclick = async () => { const d = await pickImage(); if (d) { photo = d; el.q('#sPh').textContent = '📎 ✓ انضافت الصورة'; } };
  el.q('#sX').onclick = el.close;
  el.q('#sS').onclick = async () => {
    const V = vals(), E = el.q('#sE'); E.textContent = '';
    if (!V.length) return E.textContent = 'حدّد واحد على الأقل واكتب المبلغ';
    const over = V.find(y => y.v > y.x.open + 0.009); if (over) return E.textContent = `${over.x.r.name}: المبلغ أكبر من الباقي له (${money(over.x.open)})`;
    const b = el.q('#sS'); b.disabled = true;
    try {
      if (!(await spFix(true, V.filter(y => !y.x.d).map(y => y.x.w)))) throw Error('ما قدرت أثبّت المستحق');
      const ph = photo ? await uploadAdmin(photo) : null, day = el.q('#sD').value || rDate(), method = el.q('#sM').value, note = el.q('#sN').value.trim() || null;
      const q = await sb.from('salary_pays').insert(V.map(y => ({ month: A.ym, who: y.x.w, name: y.x.r.name, day, amount: y.v, method, note, photo_path: ph })));
      if (q.error) throw q.error;
      el.close(); toast(`انسجل صرف ${V.length} موظف، ${money(r2(V.reduce((n, y) => n + y.v, 0)))}`); await payLoad(true); aRender(true);
    } catch (e) { b.disabled = false; E.textContent = friendly(e); }
  };
}
function spHist() {
  const ps = P.pays.filter(p => p.month === A.ym); if (!ps.length || P.sdErr) return '';
  const g = {}; ps.forEach(p => (g[p.day + '|' + p.method + '|' + (p.note || '')] = g[p.day + '|' + p.method + '|' + (p.note || '')] || []).push(p));
  const MT = { bank: 'تحويل', mudad: 'مُدد', cash: 'كاش', other: 'أخرى' };
  return `<details class="card sm"><summary>دفعات صرف رواتب ${ymAr(A.ym)} (${ps.filter(p => p.status === 'active').length})</summary>
    ${Object.values(g).map(G => `<h4>${esc(G[0].day)} · ${MT[G[0].method] || ''}${G[0].note ? ' · ' + esc(G[0].note) : ''}، ${money(r2(G.filter(p => p.status === 'active').reduce((n, p) => n + +p.amount, 0)))}${G[0].photo_path ? ` ${mediaTag(G[0].photo_path)}` : ''}</h4>
      ${G.map(p => `<div class="li ${p.status === 'void' ? 'mut' : ''}"><span>${esc(p.name)} · ${money(p.amount)}${p.status === 'void' ? ` <small>(ملغاة: ${esc(p.void_note || '')})</small>` : ''}</span>${p.status === 'active' && canPayW() ? `<button class="ghost xs" onclick="spVoid(${p.id})">إلغاء</button>` : `<small class="mut">${esc(p.by_name || '')}</small>`}</div>`).join('')}`).join('')}</details>`;
}
async function spVoid(id) {
  const n = prompt('سبب إلغاء هذي الدفعة:'); if (!n || !n.trim()) return;
  const q = await sb.from('salary_pays').update({ status: 'void', void_note: n.trim() }).eq('id', id);
  if (q.error) return toast(friendly(q.error), true);
  toast('انلغت الدفعة'); await payLoad(true); aRender(true);
}
function spXlsx() {
  const ms = spMonths().map(m => m.ym), W = {};
  P.dues.forEach(d => { const w = W[d.who] = W[d.who] || { name: d.name, m: {} }; w.m[d.month] = r2(Math.max(0, +d.due - spPaid(d.month, d.who))); });
  const rows = Object.values(W).map(w => [w.name, ...ms.map(m => w.m[m] ?? ''), r2(ms.reduce((n, m) => n + (+w.m[m] || 0), 0))]).filter(r => r[r.length - 1] > 0).sort((a, b) => b[b.length - 1] - a[a.length - 1]);
  const pays = P.pays.filter(p => p.status === 'active').map(p => [p.day, p.name, ymAr(p.month), +p.amount, ({ bank: 'تحويل', mudad: 'مُدد', cash: 'كاش', other: 'أخرى' })[p.method], p.note || '', p.by_name || '']);
  dlBlob(xlsxBlob([
    { name: 'الباقي', title: 'الرواتب الباقية للعمال', sub: 'حتى ' + rDate(), head: ['الاسم', ...ms.map(ymAr), 'المجموع'], rows, sum: [...ms.map((_, i) => i + 1), ms.length + 1] },
    { name: 'الدفعات', title: 'كل دفعات صرف الرواتب', head: ['يوم الصرف', 'الاسم', 'راتب شهر', 'المبلغ', 'الطريقة', 'ملاحظة', 'سجّلها'], rows: pays, sum: [3] }]), `الرواتب الباقية ${rDate()}.xlsx`);
}

/* ---------- صفحة الرواتب ---------- */
function aPay() {
  const head = `<div class="sp"><h2>الرواتب والسندات</h2>${monthSel()}</div>`;
  if (!payReady()) return head + '<p class="mut">جاري التحميل…</p>';
  if (P.err) return head + `<div class="bar warn">${esc(P.err)}</div>`;
  const rows = payRows(), T = k => r2(rows.reduce((n, r) => n + r[k], 0));
  const ns = rows.filter(r => r.t === 'w' && r.c.sponsored === false), signed = ns.filter(r => rcOf(r.id)?.status === 'signed').length;
  const rcCell = r => {
    if (r.t !== 'w' || r.c.sponsored !== false) return '<small class="mut">مدد / تحويل</small>';
    const x = rcOf(r.id);
    if (x) return x.status === 'signed' ? `<button class="ghost xs" onclick="rcptShow(${x.id})">✅ موقّع</button>` : `<button class="ghost xs" onclick="rcptShow(${x.id})">⏳ بانتظار توقيعه</button>`;
    if (!r.ok) return '<small class="mut">التمشيط غير معتمد</small>';
    return canPayW() ? `<button class="btn xs" onclick="rcptIssue('${r.id}')">إصدار سند</button>` : '—';
  };
  return head + `${A.ym === rYM() ? '<div class="bar warn">الشهر لم يكتمل، الأرقام حتى اليوم.</div>' : ''}
    <div class="kpis"><div><small>الموظفين</small><b>${rows.length}</b></div><div><small>الرواتب المستحقة</small><b>${money(T('due'))}</b></div><div><small>تحويل / كاش</small><b>${money(T('bank'))} / ${money(T('cash'))}</b></div><div><small>سندات خارج الكفالة</small><b>${signed}/${ns.length}</b></div></div>
    ${spBox(rows)}
    <div class="row2"><button class="btn green" onclick="payXlsx()">⬇ جدول الرواتب (Excel)</button>${canPayW() ? '<button class="ghost" onclick="extraEdit()">＋ موظف إدارة (خارج التطبيق)</button>' : ''}</div>
    <p class="mut sm">الجدول يتعبّى من التماشيط مباشرة. اضغط على أي اسم لتعديل البدلات أو الإعاشة أو طريقة السداد.</p>
    <div class="tsw"><table class="tbl pay"><tr><th>#</th><th>الاسم</th><th>أساسي</th><th>بدلات</th><th>أيام</th><th>إضافات</th><th>إعاشة</th><th>خصومات</th><th>المستحق</th><th>تحويل</th><th>كاش</th><th>انصرف</th><th>الباقي</th><th>سند الاستلام</th><th>الاستلام (كاش / تحويل)</th></tr>
    ${rows.map((r, i) => `<tr><td>${i + 1}</td><td class="l"><button class="lnk" onclick="${r.t === 'w' ? `payEdit('${r.id}')` : `extraEdit(${r.id})`}">${esc(r.name)}</button><br><small class="mut">${esc(r.job)}${r.t === 'x' ? ' · إدارة' : r.ok ? '' : ' · ⏳ غير معتمد'}</small></td>
      <td>${money(r.basic)}</td><td>${money(r.allow)}</td><td>${r.days}</td><td>${r.add ? money(r.add) : ''}</td><td>${r.food ? money(r.food) : ''}</td><td class="red">${r.ded ? money(r.ded) : ''}</td><td><b>${money(r.due)}</b></td><td>${r.bank ? money(r.bank) : ''}</td><td>${r.cash ? money(r.cash) : ''}</td>${(x => `<td>${x.paid ? money(x.paid) : ''}</td><td>${x.left ? `<b class="red">${money(x.left)}</b>` : x.paid ? '✅' : ''}</td>`)(spRow(r))}<td>${rcCell(r)}</td><td>${r.t === 'w' && r.c.sponsored === false ? rcptPaidCell(rcOf(r.id)) : '—'}</td></tr>`).join('')}
    <tr class="tot"><td></td><td>الإجمالي</td><td>${money(T('basic'))}</td><td>${money(T('allow'))}</td><td></td><td>${money(T('add'))}</td><td>${money(T('food'))}</td><td>${money(T('ded'))}</td><td>${money(T('due'))}</td><td>${money(T('bank'))}</td><td>${money(T('cash'))}</td>${(L => `<td>${money(r2(L.reduce((n, x) => n + x.paid, 0)))}</td><td>${money(r2(L.reduce((n, x) => n + x.left, 0)))}</td>`)(rows.map(spRow))}<td></td><td></td></tr></table></div>
    ${spHist()}
    ${P.rc.filter(r => r.status === 'void').length ? `<details class="card sm"><summary>سندات ملغاة (${P.rc.filter(r => r.status === 'void').length})</summary>${P.rc.filter(r => r.status === 'void').map(r => `<div class="li"><span>${esc(cName(r.code))} · ${money(r.amount)}</span><small class="mut">${esc(r.note || '')}</small></div>`).join('')}</details>` : ''}`;
}

function payEdit(code) {
  if (!canPayW()) return;
  const c = cOf(code), r = workerPayRow(c), s = r.s;
  const el = sheet(`<h3>${esc(c.name)}، رواتب ${A.ym}</h3><form class="frm1" id="pf">
    <p class="mut sm">الراتب ${money(+(c.salary || st().salary))} (من ملف العامل). البدلات جزء منه.</p>
    <div class="row2"><label>البدلات من الراتب<input name="allow_amt" type="number" step="0.01" min="0" value="${+c.allow_amt || 0}" dir="ltr"></label><label>الإعاشة الشهرية<input name="food_amt" type="number" step="0.01" min="0" value="${+c.food_amt || 0}" dir="ltr"></label></div>
    <label>طريقة السداد<select name="pay_method"><option value="bank" ${r.method === 'bank' ? 'selected' : ''}>تحويل بنكي</option><option value="cash" ${r.method === 'cash' ? 'selected' : ''}>كاش</option></select></label>
    <h4>هذا الشهر فقط (اتركه فاضي = تلقائي)</h4>
    <div class="row2"><label>إعاشة الشهر<input name="food" type="number" step="0.01" value="${s.food ?? ''}" dir="ltr"></label><label>المسدد تحويل<input name="paid_bank" type="number" step="0.01" value="${s.paid_bank ?? ''}" dir="ltr"></label></div>
    <label>المسدد كاش<input name="paid_cash" type="number" step="0.01" value="${s.paid_cash ?? ''}" dir="ltr"></label>
    </form><div class="row2"><button class="ghost" id="px">إلغاء</button><button class="btn" id="ps">حفظ</button></div>`, 'rtl');
  el.q('#px').onclick = el.close;
  el.q('#ps').onclick = async () => {
    const f = el.q('#pf').elements, n = v => v === '' ? null : +toLatin(v);
    const r1 = await sb.from('codes').update({ allow_amt: n(f.allow_amt.value) || 0, food_amt: n(f.food_amt.value) || 0, pay_method: f.pay_method.value }).eq('code', code);
    if (r1.error) return toast(friendly(r1.error), true);
    const r2_ = await sb.from('payslips').upsert({ code, month: A.ym, food: n(f.food.value), paid_bank: n(f.paid_bank.value), paid_cash: n(f.paid_cash.value) });
    if (r2_.error) return toast(friendly(r2_.error), true);
    el.close(); toast('تم الحفظ'); await aLoad(); aRender(true);
  };
}
function extraEdit(id) {
  if (!canPayW()) return;
  const x = P.extra.find(e => e.id === id) || { basic: 0, allow_amt: 0, food_amt: 0, pay_method: 'bank', active: true, sort: P.extra.length + 1 }, m = P.xm.find(r => r.extra_id === id) || {};
  const v = k => esc(x[k] ?? ''), w = k => esc(m[k] ?? '');
  const el = sheet(`<h3>${id ? esc(x.name) : 'موظف إدارة جديد'}</h3><p class="mut sm">للموظفين اللي ما يستخدمون تطبيق العمال (المدير، المحاسب، المندوب…)</p><form class="frm1" id="xf">
    <label>الاسم<input name="name" value="${v('name')}" required></label><div class="row2"><label>الوظيفة<input name="job" value="${v('job')}"></label><label>رقم الهوية<input name="id_no" value="${v('id_no')}" dir="ltr"></label></div>
    <div class="row2"><label>الراتب الأساسي<input name="basic" type="number" step="0.01" value="${v('basic')}" dir="ltr"></label><label>البدلات<input name="allow_amt" type="number" step="0.01" value="${v('allow_amt')}" dir="ltr"></label></div>
    <div class="row2"><label>الإعاشة<input name="food_amt" type="number" step="0.01" value="${v('food_amt')}" dir="ltr"></label><label>السداد<select name="pay_method"><option value="bank" ${x.pay_method === 'bank' ? 'selected' : ''}>تحويل</option><option value="cash" ${x.pay_method === 'cash' ? 'selected' : ''}>كاش</option></select></label></div>
    <div class="row2"><label>الترتيب في الجدول<input name="sort" type="number" value="${v('sort')}" dir="ltr"></label><label class="chkl"><input type="checkbox" name="active" ${x.active ? 'checked' : ''}> على رأس العمل</label></div>
    ${id ? `<h4>شهر ${A.ym} (فاضي = تلقائي)</h4><div class="row2"><label>أيام الدوام<input name="days" type="number" step="0.5" value="${w('days')}" placeholder="30" dir="ltr"></label><label>إضافات<input name="additions" type="number" step="0.01" value="${w('additions')}" dir="ltr"></label></div>
    <div class="row2"><label>خصومات<input name="deductions" type="number" step="0.01" value="${w('deductions')}" dir="ltr"></label><label>إعاشة الشهر<input name="food" type="number" step="0.01" value="${w('food')}" dir="ltr"></label></div>
    <div class="row2"><label>المسدد تحويل<input name="paid_bank" type="number" step="0.01" value="${w('paid_bank')}" dir="ltr"></label><label>المسدد كاش<input name="paid_cash" type="number" step="0.01" value="${w('paid_cash')}" dir="ltr"></label></div>
    <label>ملاحظة<input name="note" value="${w('note')}"></label>` : ''}
    </form><div class="row2"><button class="ghost" id="xx">إلغاء</button><button class="btn" id="xs">حفظ</button></div>`, 'rtl');
  el.q('#xx').onclick = el.close;
  el.q('#xs').onclick = async () => {
    const f = el.q('#xf').elements, n = k => f[k].value === '' ? null : +toLatin(f[k].value);
    if (!f.name.value.trim()) return toast('اكتب الاسم', true);
    const row = { name: f.name.value.trim(), job: f.job.value.trim() || null, id_no: toLatin(f.id_no.value.trim()) || null, basic: n('basic') || 0, allow_amt: n('allow_amt') || 0, food_amt: n('food_amt') || 0, pay_method: f.pay_method.value, sort: n('sort') || 0, active: f.active.checked };
    const r = id ? await sb.from('payroll_extra').update(row).eq('id', id) : await sb.from('payroll_extra').insert(row);
    if (r.error) return toast(friendly(r.error), true);
    if (id) {
      const mr = { extra_id: id, month: A.ym, days: n('days'), additions: n('additions') || 0, deductions: n('deductions') || 0, food: n('food'), paid_bank: n('paid_bank'), paid_cash: n('paid_cash'), note: f.note.value.trim() || null };
      const r3 = await sb.from('payroll_extra_month').upsert(mr); if (r3.error) return toast(friendly(r3.error), true);
    }
    el.close(); toast('تم الحفظ'); await payLoad(true); aRender(true);
  };
}

/* ---------- ملف الإكسل بنموذج المؤسسة (بدون مكتبات) ---------- */
const xEsc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function payXlsxBlob(rows, ym) {
  const s = st(), cr = s.cr_no || BRAND.cr;
  const cell = (ref, v, st_, f) => f ? `<c r="${ref}" s="${st_}"><f>${f}</f><v>${+v || 0}</v></c>`
    : v === '' || v == null ? `<c r="${ref}" s="${st_}"/>` : typeof v === 'number' ? `<c r="${ref}" s="${st_}"><v>${v}</v></c>` : `<c r="${ref}" s="${st_}" t="inlineStr"><is><t xml:space="preserve">${xEsc(v)}</t></is></c>`;
  const row = (r, cells, ht) => `<row r="${r}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>${cells.join('')}</row>`;
  const L = 'ABCDEFGHIJKLMNOP'.split(''), first = 9, last = first + rows.length - 1, tot = last + 1, sig = tot + 3;
  const xr = [];
  xr.push(row(1, [cell('A1', s.company || 'مؤسسة مروان ابراهيم النحاس', 1), cell('B1', '', 1), cell('C1', '', 1), cell('L1', s.company_en || BRAND.en, 2), cell('M1', '', 2), cell('N1', '', 2)], 20));
  xr.push(row(2, [cell('A2', `للمقاولات س/ت: ${cr}`, 3), cell('B2', '', 3), cell('C2', '', 3), cell('L2', `${BRAND.en2} C\\R: ${cr}`, 4), cell('M2', '', 4), cell('N2', '', 4)], 20));
  xr.push(row(5, L.slice(0, 14).map((k, i) => cell(k + '5', i ? '' : `تفاصيل الرواتب شهر ${ymAr(ym)}`, 5)), 22));
  const H = ['التسلسل', 'اسم الموظف', 'الوظيفة', 'رقم الهوية', 'راتب اساسي', 'بدلات', 'أيام الدوام', 'اضافات', 'إعاشة', 'خصومات/غياب', 'راتب مستحق', 'سداد بطريقة تحويل', 'سداد بطريقة كاش', 'اجمالي'];
  xr.push(row(7, [...H.map((h, i) => cell(L[i] + '7', h, 6)), cell('P7', 'فروقات', 12)], 30));
  rows.forEach((r, i) => {
    const n = first + i, z = v => v ? v : '';
    xr.push(row(n, [cell('A' + n, i + 1, 7), cell('B' + n, r.name, 7), cell('C' + n, r.job, 7), cell('D' + n, /^\d+$/.test(r.idno) ? +r.idno : r.idno, 7),
      cell('E' + n, z(r.basic), 8), cell('F' + n, z(r.allow), 8), cell('G' + n, r.days, 7), cell('H' + n, z(r.add), 8), cell('I' + n, z(r.food), 8), cell('J' + n, z(r.ded), 8),
      cell('K' + n, r.due, 8, `E${n}+F${n}+H${n}+I${n}-J${n}`), cell('L' + n, z(r.bank), 8), cell('M' + n, z(r.cash), 8), cell('N' + n, r2(r.bank + r.cash), 8, `L${n}+M${n}`),
      cell('P' + n, r2(r.bank + r.cash - r.due), 11, `N${n}-K${n}`)], 18));
  });
  const sum = (k, key) => cell(k + tot, r2(rows.reduce((a, r) => a + (key ? r[key] : 0), 0)), 10, `SUM(${k}${first}:${k}${last})`);
  xr.push(row(tot, [cell('A' + tot, 'الاجمالي', 9), cell('B' + tot, '', 9), cell('C' + tot, '', 9), cell('D' + tot, '', 9), sum('E', 'basic'), sum('F', 'allow'), cell('G' + tot, '', 9), sum('H', 'add'), sum('I', 'food'), sum('J', 'ded'), sum('K', 'due'), sum('L', 'bank'), sum('M', 'cash'),
    cell('N' + tot, r2(rows.reduce((a, r) => a + r.bank + r.cash, 0)), 10, `SUM(N${first}:N${last})`), cell('P' + tot, r2(rows.reduce((a, r) => a + r.bank + r.cash - r.due, 0)), 11, `SUM(P${first}:P${last})`)], 20));
  xr.push(row(sig, [cell('B' + sig, 'اعداد', 13), cell('H' + sig, 'تدقيق', 13), cell('I' + sig, '', 13), cell('J' + sig, '', 13), cell('M' + sig, 'موافقة', 13), cell('N' + sig, '', 13)], 20));
  const widths = [7, 20.5, 13.6, 11.9, 9.6, 7.9, 7.9, 7.25, 7.6, 12.25, 10.5, 15.5, 15, 10.5, 2, 9.75];
  const merges = ['A1:C1', 'L1:N1', 'A2:C2', 'L2:N2', 'A3:N3', 'A4:N4', 'A5:N5', 'A6:N6', 'A8:N8', `A${tot}:D${tot}`, `H${sig}:J${sig}`, `M${sig}:N${sig}`];
  const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:P${sig}"/><sheetViews><sheetView rightToLeft="1" tabSelected="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>
<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${xr.join('')}</sheetData>
<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  const B = 'applyBorder="1" applyFont="1" applyFill="1" applyAlignment="1"', C = '<alignment horizontal="center" vertical="center" wrapText="1"/>';
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]\\-#,##0.00;&quot;&quot;"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="12"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font></fonts>
<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFC000"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF339966"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFEEB7"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF8EDAB4"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color auto="1"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="14"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" ${B}>${C}</xf>
<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" ${B}>${C}</xf>
<xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" ${B}>${C}</xf>
<xf numFmtId="0" fontId="1" fillId="6" borderId="1" xfId="0" ${B}>${C}</xf>
<xf numFmtId="164" fontId="1" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" ${B}>${C}</xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${C}</xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">${C}</xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">${C}</xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const name = `رواتب ${ym}`;
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="${xEsc(name)}" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': sheet1, 'xl/styles.xml': styles
  };
  const enc = new TextEncoder();
  const z = makeZip(Object.entries(files).map(([n, d]) => ({ name: n, data: enc.encode(d) })));
  return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
async function payXlsx() {
  if (!payReady()) return;
  const b = payXlsxBlob(payRows(), A.ym);
  dlBlob(b, `رواتب ${A.ym}.xlsx`);
  if (canOrgW() && confirm('تبي تحفظ نسخة من جدول الرواتب في أرشيف المؤسسة؟')) {
    try { await orgSave(b, { cat: 'payroll', title: `جدول رواتب ${ymAr(A.ym)}`, ym: A.ym, ext: 'xlsx' }); toast('انحفظ في الأرشيف ← الرواتب'); } catch (e) { toast(friendly(e), true); }
  }
}

/* ---------- ختم المؤسسة (التحديث 25): يرفعه الرئيس، ويطلع تلقائياً على السند بعد ما يوقّع العامل ---------- */
const STAMP = { path: null, data: '' };
async function stampData() {
  const p = st().stamp_path; if (!p) return '';
  if (STAMP.path !== p) { STAMP.data = await pathToData(p); STAMP.path = p; }
  return STAMP.data;
}
function stampCard() {
  if (!isOwnerR()) return '';
  const has = 'stamp_path' in st(), p = st().stamp_path;
  if (p) stampData().then(d => { const i = document.getElementById('stpv'); if (i && d) { i.src = d; i.hidden = false; } });
  return `<section class="card"><h3>🔏 ختم المؤسسة</h3><p class="mut sm">يطلع تلقائياً في خانة «ختم المؤسسة» على سند استلام الراتب والمخالصة بعد ما يوقّع العامل. ينحفظ في مكان خاص: أنت بس تقدر ترفعه أو تغيّره، وأنت والمحاسب بس تشوفونه. العمال ما يقدرون يفتحونه.</p>
    ${!has ? '<div class="bar warn">شغّل التحديث رقم 25 في Supabase أولاً</div>' : `${p ? '<div style="text-align:center"><img id="stpv" hidden alt="الختم" style="max-height:130px;max-width:220px;border:1px dashed var(--line);border-radius:10px;padding:6px;background:#fff"></div>' : '<p class="mut">لم يُرفع ختم بعد.</p>'}
    <p class="hint">الأفضل صورة الختم بس (PNG بخلفية شفافة أو بيضاء)، مقصوصة على حدود الختم.</p>
    <div class="row2"><label class="btn" style="text-align:center">${p ? 'تغيير الختم' : 'رفع صورة الختم'}<input type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="stampUp(this)"></label>${p ? '<button class="ghost red" onclick="stampDel()">حذف الختم</button>' : ''}</div>`}</section>`;
}
async function stampUp(inp) {
  const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast('اختر صورة PNG أو JPG', true);
  if (f.size > 3e6) return toast('الصورة كبيرة، أقصى حجم 3 ميجا', true);
  const data = await new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.onerror = () => r(''); x.readAsDataURL(f); });
  if (!data) return toast('ما قدرت أقرأ الصورة', true);
  try {
    const old = st().stamp_path, path = await up(`org-stamp/stamp-${Date.now()}.${extOf(data)}`, data);
    const r = await sb.from('settings').update({ stamp_path: path }).eq('id', 1); if (r.error) throw r.error;
    if (old) await sb.storage.from('media').remove([old]);
    STAMP.path = null; toast('تم حفظ الختم'); await aLoad(); aRender(true);
  } catch (e) { toast(friendly(e), true); }
}
async function stampDel() {
  const old = st().stamp_path; if (!old || !confirm('حذف ختم المؤسسة؟ السندات الجديدة تطلع بدون ختم إلى أن ترفعه من جديد.')) return;
  const r = await sb.from('settings').update({ stamp_path: null }).eq('id', 1); if (r.error) return toast(friendly(r.error), true);
  await sb.storage.from('media').remove([old]); STAMP.path = null; STAMP.data = ''; toast('انحذف الختم'); await aLoad(); aRender(true);
}

/* ---------- سند استلام الراتب (عمال خارج الكفالة) ---------- */
function rcptLines(c) {
  const D = D_(), p = payOf(c), r = workerPayRow(c), out = [];
  out.push({ l: `الراتب عن أيام العمل (${p.present} يوم عمل${p.lvDays ? ` · ${p.lvDays} إجازة` : ''})`, v: r2(p.base + p.settle) });
  if (p.otAmt) out.push({ l: `أوفر تايم (${p.otH} ساعة × ${p.otr})`, v: p.otAmt });
  D.items.filter(i => i.code === c.code && i.month === A.ym).forEach(i => out.push({ l: i.sub ? i.reason : `${{ bonus: 'إضافة / مكافأة', deduction: 'خصم', advance: 'سلفة' }[i.kind]}: ${i.reason}`, v: i.kind === 'bonus' ? +i.amount : -i.amount }));
  D.advs.filter(a => a.code === c.code && a.month === A.ym && a.status === 'approved').forEach(a => out.push({ l: 'سلفة مستلمة', v: -a.amount }));
  if (r.food) out.push({ l: 'إعاشة', v: r.food });
  const sum = r2(out.reduce((n, x) => n + x.v, 0));
  if (Math.abs(r.due - sum) > .009) out.push({ l: `تعديل الإدارة${r.s.final_reason ? ': ' + r.s.final_reason : ''}`, v: r2(r.due - sum) });
  return { lines: out, amount: r.due, method: r.method };
}
// إرسال السند للعامل يوقّع عليه. طريقة الاستلام (كاش / تحويل) تنسجل بعد التوقيع لما يستلم راتبه فعلاً
function rcptIssue(code) {
  const c = cOf(code), x = rcptLines(c);
  const el = sheet(`<h3>📝 سند استلام راتب ${esc(A.ym)}</h3><p>${esc(c.name || code)} · <b>${money(x.amount)} ريال</b></p>
    <p class="hint">يوصل السند للعامل في تطبيقه، ويوقّع عليه بإصبعه مع صورة سيلفي. وبعد ما يوقّع وتسلّمه الراتب، تسجّل من «الرواتب والسندات» إذا استلم كاش أو تحويل (والتحويل مع صورة الحساب).</p>
    <div class="row2"><button class="ghost" id="rmC">إلغاء</button><button class="btn green" id="rmO">إرسال السند</button></div>`);
  el.q('#rmC').onclick = el.close;
  el.q('#rmO').onclick = async () => {
    el.q('#rmO').disabled = true;
    const r = await sb.from('salary_receipts').insert({ code, month: A.ym, amount: x.amount, lines: x.lines, method: x.method });
    if (r.error) { el.q('#rmO').disabled = false; return toast(friendly(r.error), true); }
    el.close();
    await sb.from('messages').insert({ code, body: `📝 سند استلام راتب شهر ${A.ym} بمبلغ ${money(x.amount)} ريال بانتظار توقيعك في الصفحة الرئيسية` });
    toast('انرسل السند للعامل'); await payLoad(true); aRender(true);
  };
}
// بعد توقيع العامل: تسجيل الاستلام كاش أو تحويل (التحويل لازم معه صورة الحساب / الحوالة)
function rcptPaid(id) {
  if (!canPayW()) return;
  const x = P.rc.find(r => r.id === id); if (!x) return;
  let how = x.paid_how || '', photo = null;
  const el = sheet(`<h3>💰 تسجيل استلام الراتب</h3><p>${esc(cName(x.code))} · <b>${money(x.amount)} ريال</b> · ${esc(x.month)}</p>
    <label class="fl">كيف استلم راتبه؟<div class="seg wide"><button type="button" data-m="cash" class="${how === 'cash' ? 'on' : ''}">💵 كاش</button><button type="button" data-m="bank" class="${how === 'bank' ? 'on' : ''}">🏦 تحويل</button></div></label>
    <div id="rpB" ${how === 'bank' ? '' : 'hidden'}><button type="button" class="ghost wide" id="rpP">📎 ${x.transfer_path ? 'تغيير' : 'إرفاق'} صورة الحساب / الحوالة (إلزامي)</button><div id="rpV">${x.transfer_path ? thumb(x.transfer_path, 'docimg') : ''}</div></div>
    <div class="row2"><button class="ghost" id="rpC">إلغاء</button><button class="btn green" id="rpO" disabled>حفظ</button></div>`);
  const ok = () => el.q('#rpO').disabled = !(how === 'cash' || (how === 'bank' && (photo || x.transfer_path)));
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { how = b.dataset.m; el.querySelectorAll('[data-m]').forEach(z => z.classList.toggle('on', z === b)); el.q('#rpB').hidden = how !== 'bank'; ok(); });
  el.q('#rpP').onclick = async () => { const v = await pickImage(); if (!v) return; photo = v; el.q('#rpV').innerHTML = /^data:application\/pdf/.test(v) ? '<p>📄 ملف PDF مرفق</p>' : `<img src="${v}" class="docimg" alt="">`; ok(); };
  el.q('#rpC').onclick = el.close;
  el.q('#rpO').onclick = async () => {
    el.q('#rpO').disabled = true;
    const row = { paid_how: how };
    if (how === 'bank') { if (photo) { try { row.transfer_path = await uploadAdmin(photo); } catch (e) { el.q('#rpO').disabled = false; return toast(friendly(e), true); } } else row.transfer_path = x.transfer_path; }
    const r = await sb.from('salary_receipts').update(row).eq('id', id);
    if (r.error) { el.q('#rpO').disabled = false; return toast(/paid_how|transfer_path|column/i.test(errMsg(r.error)) ? 'شغّل التحديث رقم 28 في Supabase أولاً' : friendly(r.error), true); }
    el.close(); toast('انسجل الاستلام'); await payLoad(true); aRender(true);
  };
  ok();
}
function rcptPaidCell(x) {
  if (!x || x.status === 'void') return '—';
  if (x.status !== 'signed') return '<small class="mut">بعد توقيع العامل</small>';
  const ed = canPayW() ? `<br><button class="ghost xs" onclick="rcptPaid(${x.id})">تعديل</button>` : '';
  if (x.paid_how === 'cash') return `<small>💵 كاش</small>${ed}`;
  if (x.paid_how === 'bank') return `<small>🏦 تحويل</small> ${x.transfer_path ? thumb(x.transfer_path, 'th sm') : ''}${ed}`;
  return canPayW() ? `<button class="btn xs" onclick="rcptPaid(${x.id})">💰 تسجيل الاستلام</button>` : '<small class="amber">ما انسجل</small>';
}
// بنود السند: المصروفة الحين، والباقية للعامل (تنصرف بعدين)، والملاحظات
const rcSplit = r => { const L = r.lines || []; return { pay: L.filter(x => !x.due && x.note == null), dues: L.filter(x => x.due), notes: L.filter(x => x.note).map(x => x.note) }; };
function rcptBody(r, c, sign, selfie, stamp, transfer) {
  const { pay: lines, dues, notes } = rcSplit(r), dueSum = r2(dues.reduce((n, x) => n + +x.v, 0));
  const fin = r.kind === 'final';
  return `<div class="ttl" style="font-size:18px">${fin ? 'مخالصة نهائية، استلام آخر راتب ومستحقات' : 'سند استلام راتب'}</div><div class="sub" dir="ltr">${fin ? 'Final Settlement, last working day ' + esc(r.last_day || '') : 'Salary Receipt، ' + esc(r.month)}</div>
  <table class="box"><tr><td>الاسم: <span>${esc(c.name || '')}${c.name_en ? '، ' + esc(c.name_en) : ''}</span></td><td>رقم الإقامة: <span dir="ltr">${esc(c.iqama_no || '—')}</span></td><td>الشهر: <span>${esc(ymAr(r.month))}</span></td></tr>
  <tr><td>المهنة: <span>${esc(c.profession || '')}</span></td><td>الرقم الوظيفي: <span dir="ltr">${esc(c.code)}</span></td><td>طريقة الاستلام: <span>${(h => h === 'bank' ? 'تحويل بنكي' : h === 'cash' ? 'نقداً (كاش)' : 'تُسجّل عند الصرف')(r.kind === 'final' ? r.method : r.paid_how)}</span></td></tr></table>
  <table class="g"><tr><th style="width:70%">البيان</th><th>المبلغ (ريال)</th></tr>
  ${lines.map(x => `<tr><td class="l">${esc(x.l)}</td><td class="${x.v < 0 ? 'red' : ''}" dir="ltr">${x.v < 0 ? '−' : x.v > 0 && lines[0] !== x ? '+' : ''}${money(Math.abs(x.v))}</td></tr>`).join('')}
  <tr class="tot"><td>الصافي المستلم</td><td dir="ltr">${money(r.amount)}</td></tr></table>
  ${dues.length ? `<table class="g" style="margin-top:10px"><tr><th style="width:70%">مستحقات باقية للعامل (لم تُصرف مع هذه المخالصة)</th><th>المبلغ (ريال)</th></tr>${dues.map(x => `<tr><td class="l">${esc(x.l)}</td><td dir="ltr">${money(x.v)}</td></tr>`).join('')}<tr class="tot"><td>مجموع الباقي للعامل</td><td dir="ltr">${money(dueSum)}</td></tr></table>` : ''}
  ${notes.length ? `<div style="margin:10px 0;font-size:14px"><b>ملاحظات:</b>${notes.map(n => `<p style="margin:4px 0;white-space:pre-line">${esc(n)}</p>`).join('')}</div>` : ''}
  <p style="font-size:14px;margin:12px 0">${fin && dues.length ? `أقر أنا الموقّع أدناه <b>${esc(c.name || '')}</b> بأنني استلمت مبلغ <b>${money(r.amount)} ريال</b> عن فترة عملي لدى المؤسسة حتى آخر يوم عمل <b>${esc(r.last_day || '')}</b> حسب التفاصيل الموضحة أعلاه، وتبقى لي المستحقات الموضحة في جدول «مستحقات باقية للعامل» بمبلغ <b>${money(dueSum)} ريال</b> وتلتزم المؤسسة بصرفها.` : fin ? `أقر أنا الموقّع أدناه <b>${esc(c.name || '')}</b> بأنني استلمت كامل مستحقاتي عن فترة عملي لدى المؤسسة حتى آخر يوم عمل <b>${esc(r.last_day || '')}</b>، بمبلغ <b>${money(r.amount)} ريال</b> حسب التفاصيل الموضحة أعلاه.` : `أقر أنا الموقّع أدناه <b>${esc(c.name || '')}</b> بأنني استلمت راتبي عن شهر <b>${esc(ymAr(r.month))}</b> بمبلغ <b>${money(r.amount)} ريال</b> كاملاً حسب التفاصيل أعلاه، ولا أطالب المؤسسة بأي مبلغ عن هذا الشهر.`}</p>
  ${transfer ? `<div style="margin:10px 0;text-align:center"><b>صورة الحساب / الحوالة</b>${/^data:image/.test(transfer) ? `<img src="${transfer}" alt="" style="max-height:260px;max-width:100%;display:block;margin:6px auto;border:1px solid #ccc;border-radius:6px">` : '<p>📄 مرفق ملف PDF</p>'}</div>` : ''}
  <table class="sig"><tr><td><b>توقيع العامل</b>${sign ? `<img class="signimg" src="${sign}" alt="">` : '<i></i>'}</td>
    <td><b>صورة العامل عند التوقيع</b>${selfie ? `<img class="selfie" src="${selfie}" alt="">` : '<i></i>'}</td>
    <td><b>ختم المؤسسة</b>${stamp ? `<img src="${stamp}" alt="" style="max-height:110px;max-width:170px;display:block;margin:4px auto 0">` : '<i></i>'}</td></tr></table>
  <p class="sm mut">${r.status === 'signed' ? `وُقّع إلكترونياً من تطبيق العامل بتاريخ ${esc(fDT(r.signed_at))}${r.sign_lat != null ? ` · الموقع: <span dir="ltr">${(+r.sign_lat).toFixed(5)}, ${(+r.sign_lng).toFixed(5)}</span>` : ''} · رقم السند ${r.id}` : r.status === 'void' ? `<b class="red">⚠ هذا السند ملغى: ${esc(r.note || '')}</b>` : '⏳ بانتظار توقيع العامل'}</p>`;
}
async function rcptDoc(r) {
  const c = cOf(r.code), [sign, selfie, stamp, transfer] = await Promise.all([pathToData(r.sign_path), pathToData(r.selfie_path), r.status === 'signed' ? stampData() : '', (r.kind === 'final' ? r.method : r.paid_how) === 'bank' ? pathToData(r.transfer_path) : '']);
  const title = `${r.kind === 'final' ? 'مخالصة نهائية' : 'سند استلام راتب'} ${c.name || r.code}، ${r.month}`;
  return { title, name: title, cat: 'receipts', ym: r.month, html: await docWrap(title, rcptBody(r, c, sign, selfie, stamp, transfer)) };
}
async function rcptShow(id) {
  const r = P.rc.find(x => x.id === id) || Object.values(FIN).flat().find(x => x && x.id === id); if (!r) return;
  const el = docShow(await rcptDoc(r));
  if (S.me.role === 'owner' && r.status !== 'void') {
    const b = document.createElement('button'); b.className = 'ghost xs red'; b.textContent = 'إلغاء السند';
    b.onclick = async () => { const n = prompt('سبب إلغاء السند:'); if (!n) return; const x = await sb.from('salary_receipts').update({ status: 'void', note: n }).eq('id', id); if (x.error) return toast(friendly(x.error), true); el.close(); toast('أُلغي السند'); delete FIN[r.code]; await payLoad(true); aRender(true); };
    el.querySelector('.dbtn').append(b);
  }
}

/* ---------- إنهاء العمل: المخالصة النهائية (آخر راتب + المستحقات) ---------- */
const FIN = {};
function finalBox(c) {
  if (!c.stop_date) return '';
  if (!canPayW()) return '<p class="hint">المخالصة النهائية يسويها الرئيس أو المحاسب.</p>';
  const x = FIN[c.code];
  if (x === undefined) {
    FIN[c.code] = null;
    sb.from('salary_receipts').select('*').eq('code', c.code).eq('kind', 'final').order('issued_at', { ascending: false }).then(r => {
      FIN[c.code] = r.error ? { err: /kind|column|last_day/i.test(errMsg(r.error)) ? 'fix18' : friendly(r.error) } : r.data || [];
      if (A.view === c.code) setTimeout(() => aRender(true));
    });
  }
  if (!x) return '<p class="mut">جاري التحميل…</p>';
  if (x.err) return `<div class="bar warn">${x.err === 'fix18' ? 'شغّل التحديث رقم 18 في Supabase عشان تشتغل المخالصة النهائية.' : esc(x.err)}</div>`;
  const cur = x.find(r => r.status !== 'void');
  const h = '<h3>🤝 المخالصة النهائية</h3>';
  if (cur) return h + `<div class="li"><span>${cur.status === 'signed' ? `<span class="tag green">✅ وقّعها العامل ${esc(fDT(cur.signed_at))}</span>` : '<span class="tag amber">⏳ بانتظار توقيع العامل</span>'}<br><small class="mut">المبلغ ${money(cur.amount)} ريال · آخر يوم عمل ${esc(cur.last_day || '')} · ${cur.method === 'bank' ? 'تحويل' : 'كاش'}</small></span>
    <button class="ghost xs" onclick="rcptShow(${cur.id})">عرض السند</button></div>
    ${cur.status === 'pending' ? '<p class="hint">العامل يقدر يدخل التطبيق بكوده ويشوف المخالصة بس. بعد ما يوقّع ينقفل حسابه نهائياً.</p>' : ''}`;
  return h + `<button class="btn green" style="width:100%" onclick="finalForm('${c.code}')">💰 تصفية آخر راتب وإرسال المخالصة للعامل</button>
    <p class="hint">يوصل العامل سند فيه آخر راتب ومستحقاته، يوقّع عليه بإصبعه مع صورة سيلفي، ويعتبر مستلم. بعد التوقيع ينقفل حسابه.</p>`;
}
async function finalForm(code) {
  const c = cOf(code), ym = c.stop_date.slice(0, 7);
  if (A.ym !== ym) { A.ym = ym; await aLoad(); }
  await payLoad(true);
  const base = rcptLines(cOf(code)), slip = D_().slips.find(x => x.code === code);
  const PRE = [['راتب شهر … لم يُصرف', 1], ['أوفر تايم شهر … لم يُصرف', 1], ['مكافأة نهاية الخدمة', 1], ['بدل إجازة لم تُستخدم', 1], ['تذكرة سفر', 1], ['خصم عهدة لم تُرجع', -1], ['سلفة متبقية', -1], ['باقي له: راتب شهر …', 0], ['باقي له: أوفر تايم شهر …', 0]];
  const el = sheet(`<h3>🤝 مخالصة نهائية، ${esc(c.name || code)}</h3>
    <p class="mut sm">آخر يوم عمل: <b>${esc(c.stop_date)}</b>، راتب شهر ${esc(ymAr(ym))} محسوب من الحضور لين آخر يوم.</p>
    ${slip?.status === 'approved' ? '' : '<div class="bar warn">تمشيط هذا الشهر غير معتمد. راجع أيامه قبل الإرسال.</div>'}
    <div class="rclines">${base.lines.map(x => `<div class="li"><span>${esc(x.l)}</span><b dir="ltr" class="${x.v < 0 ? 'red' : ''}">${x.v < 0 ? '−' : ''}${money(Math.abs(x.v))}</b></div>`).join('')}</div>
    <h4>إضافات أو خصومات أخرى</h4><div class="chips">${PRE.map(([l, s], i) => `<button type="button" class="ghost xs" data-pre="${i}">${s > 0 ? '＋' : s < 0 ? '−' : '⏳'} ${esc(l)}</button>`).join('')}<button type="button" class="ghost xs" data-pre="x">＋ بند آخر</button></div>
    <p class="hint">«يُصرف الحين» ينضاف للمبلغ اللي يستلمه. «باقي له» ما ينضاف، وينكتب في المخالصة إنه مستحق له وينصرف بعدين. اكتب الشهر مكان النقاط.</p>
    <div id="fx"></div>
    <label>ملاحظات تنكتب في المخالصة<textarea id="fnote" rows="3" placeholder="مثال: باقي له راتب شهر نوفمبر وأوفر تايم شهر أكتوبر، ينصرفون مع رواتب الشهر الجاي"></textarea></label>
    <label>طريقة الاستلام<select id="fmth"><option value="cash" ${base.method !== 'bank' ? 'selected' : ''}>نقداً (كاش)</option><option value="bank" ${base.method === 'bank' ? 'selected' : ''}>تحويل بنكي</option></select></label>
    <div class="li tot"><span>الصافي اللي يستلمه</span><b dir="ltr" id="ftot"></b></div>
    <div class="li"><span>باقي له (ينصرف بعدين)</span><b dir="ltr" id="fdue">0.00</b></div>
    <button class="ghost wide" id="fpv">📄 معاينة المخالصة بكليشة المؤسسة</button>
    <div class="row2"><button class="ghost" id="fc">إلغاء</button><button class="btn green" id="fs">إرسال للعامل للتوقيع</button></div>`, 'rtl');
  const rowH = (l, s) => `<div class="frow row2" style="grid-template-columns:1fr auto auto;align-items:center;gap:6px;margin:8px 0;padding-top:8px;border-top:1px dashed var(--line)"><input class="fl" style="grid-column:1/-1" value="${esc(l)}" placeholder="البيان"><input class="fv" type="number" step="0.01" min="0" placeholder="المبلغ" dir="ltr">
    <select class="fsg"><option value="1" ${s > 0 ? 'selected' : ''}>＋ يُصرف الحين</option><option value="-1" ${s < 0 ? 'selected' : ''}>− خصم</option><option value="0" ${s === 0 ? 'selected' : ''}>⏳ باقي له (بعدين)</option></select><button type="button" class="ghost xs red fdel">✕</button></div>`;
  const rows = () => [...el.querySelectorAll('.frow')].map(r => { const g = +r.querySelector('.fsg').value, a = +toLatin(r.querySelector('.fv').value) || 0; return g === 0 ? { l: r.querySelector('.fl').value.trim(), v: r2(a), due: 1 } : { l: r.querySelector('.fl').value.trim(), v: r2(a * g) }; }).filter(x => x.v);
  const extra = () => rows().filter(x => !x.due), dues = () => rows().filter(x => x.due);
  const notes = () => { const n = el.q('#fnote').value.trim(); return n ? [{ l: '', v: 0, note: n }] : []; };
  const total = () => r2(base.lines.reduce((n, x) => n + x.v, 0) + extra().reduce((n, x) => n + x.v, 0));
  const upd = () => { const t_ = total(); el.q('#ftot').textContent = money(t_); el.q('#ftot').className = t_ < 0 ? 'red' : ''; el.q('#fdue').textContent = money(dues().reduce((n, x) => n + x.v, 0)); };
  el.q('#fpv').onclick = async () => { if (rows().some(x => !x.l)) return toast('اكتب البيان لكل بند', true); docShow(await rcptDoc({ code, month: ym, kind: 'final', last_day: c.stop_date, amount: total(), lines: [...base.lines, ...extra(), ...dues(), ...notes()], method: el.q('#fmth').value, status: 'pending' })); };
  const add = (l, s) => { el.q('#fx').insertAdjacentHTML('beforeend', rowH(l, s)); const r = el.q('#fx').lastElementChild; r.querySelector('.fdel').onclick = () => { r.remove(); upd(); }; r.querySelectorAll('input,select').forEach(i => i.oninput = upd); r.querySelector(l ? '.fv' : '.fl').focus(); };
  el.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const p = PRE[b.dataset.pre]; add(p ? p[0] : '', p ? p[1] : 1); });
  el.q('#fc').onclick = el.close; upd();
  el.q('#fs').onclick = async () => {
    const ex = extra(); if (rows().some(x => !x.l)) return toast('اكتب البيان لكل بند', true);
    const amount = total(); if (amount < 0) return toast('الصافي بالسالب. راجع الخصومات', true);
    if (!confirm(`إرسال المخالصة النهائية لـ ${c.name || code} بمبلغ ${money(amount)} ريال؟${dues().length ? `\nوباقي له ${money(dues().reduce((n, x) => n + x.v, 0))} ريال ينصرف بعدين.` : ''}\nيوقّع عليها من تطبيقه بإصبعه مع صورة سيلفي.`)) return;
    el.q('#fs').disabled = true;
    const r = await sb.from('salary_receipts').insert({ code, month: ym, kind: 'final', last_day: c.stop_date, amount, lines: [...base.lines, ...ex, ...dues(), ...notes()], method: el.q('#fmth').value });
    if (r.error) { el.q('#fs').disabled = false; return toast(/kind|last_day|column/i.test(errMsg(r.error)) ? 'شغّل التحديث رقم 18 في Supabase أولاً' : friendly(r.error), true); }
    await sb.from('messages').insert({ code, body: `🤝 المخالصة النهائية بمبلغ ${money(amount)} ريال بانتظار توقيعك. ادخل التطبيق بكودك ووقّع.` });
    el.close(); delete FIN[code]; toast('انرسلت المخالصة للعامل ✅'); await payLoad(true); aRender(true);
  };
}

/* ---------- العامل: توقيع السند ---------- */
const RC = {
  ar: { ft: 'مخالصة نهائية', fm: 'مستحقاتك النهائية: {a} ريال، اضغط للاطلاع والتوقيع', fack: 'أقر بأنني استلمت كامل مستحقاتي عن فترة عملي حتى آخر يوم عمل {d} بمبلغ {a} ريال حسب التفاصيل أعلاه.', endT: 'انتهت خدمتك لدى المؤسسة', endS: 'اطلع على مستحقاتك النهائية ووقّع على المخالصة.', done: 'تم التوقيع وحُفظ السند. شكراً لك وبالتوفيق 🤝', out: 'خروج', t: 'سند استلام راتب', m: 'راتب شهر {m}: {a} ريال، اضغط للاطلاع والتوقيع', ack: 'أقر بأنني استلمت راتب شهر {m} بمبلغ {a} ريال كاملاً حسب التفاصيل أعلاه.', sign: 'وقّع بإصبعك داخل المربع', clr: 'مسح', go: 'التالي: صورة سيلفي وتأكيد', need: 'وقّع أولاً داخل المربع', ok: 'تم التوقيع ✅ شكراً', net: 'لازم إنترنت للتوقيع', sar: 'ريال', tot: 'الصافي' , fackDue: 'أقر بأنني استلمت المبلغ الموضح أعلاه {a} ريال عن فترة عملي حتى آخر يوم عمل {d}، وتبقى لي المستحقات المذكورة تحت «باقي لك» بمبلغ {r} ريال.', due: 'باقي لك (يُصرف لاحقاً)', notes: 'ملاحظات' },
  en: { ft: 'Final settlement', fm: 'Your final dues: {a} SAR, tap to review and sign', fack: 'I confirm I received all my dues for my work up to my last working day {d}, amount {a} SAR, as detailed above.', endT: 'Your service with the company has ended', endS: 'Review your final dues and sign the settlement.', done: 'Signed and saved. Thank you and good luck 🤝', out: 'Exit', t: 'Salary receipt', m: 'Salary for {m}: {a} SAR, tap to review and sign', ack: 'I confirm I received my full salary for {m}, amount {a} SAR, as detailed above.', sign: 'Sign with your finger in the box', clr: 'Clear', go: 'Next: selfie and confirm', need: 'Please sign in the box first', ok: 'Signed ✅ Thank you', net: 'Internet is needed to sign', sar: 'SAR', tot: 'Net' , fackDue: 'I confirm I received the amount shown above, {a} SAR, for my work up to my last working day {d}. The dues listed under «Still owed to you», {r} SAR, remain owed to me.', due: 'Still owed to you (paid later)', notes: 'Notes' },
  ur: { ft: 'حتمی تصفیہ', fm: 'آپ کے حتمی واجبات: {a} ریال، دیکھنے اور دستخط کے لیے دبائیں', fack: 'میں تصدیق کرتا ہوں کہ میں نے آخری کام کے دن {d} تک اپنے کام کے تمام واجبات {a} ریال اوپر کی تفصیل کے مطابق وصول کر لیے ہیں۔', endT: 'کمپنی کے ساتھ آپ کی ملازمت ختم ہو گئی ہے', endS: 'اپنے حتمی واجبات دیکھیں اور تصفیہ پر دستخط کریں۔', done: 'دستخط ہو گئے اور رسید محفوظ ہو گئی۔ شکریہ، اللہ کامیاب کرے 🤝', out: 'باہر نکلیں', t: 'تنخواہ کی رسید', m: '{m} کی تنخواہ: {a} ریال، دیکھنے اور دستخط کے لیے دبائیں', ack: 'میں تصدیق کرتا ہوں کہ میں نے {m} کی پوری تنخواہ {a} ریال اوپر کی تفصیل کے مطابق وصول کر لی ہے۔', sign: 'خانے میں انگلی سے دستخط کریں', clr: 'مٹائیں', go: 'اگلا: سیلفی اور تصدیق', need: 'پہلے خانے میں دستخط کریں', ok: 'دستخط ہو گئے ✅ شکریہ', net: 'دستخط کے لیے انٹرنیٹ ضروری ہے', sar: 'ریال', tot: 'خالص' , fackDue: 'میں تصدیق کرتا ہوں کہ میں نے آخری کام کے دن {d} تک اپنے کام کی اوپر دکھائی گئی رقم {a} ریال وصول کر لی ہے، اور «آپ کا باقی» میں لکھی رقم {r} ریال ابھی مجھے ملنی باقی ہے۔', due: 'آپ کا باقی (بعد میں ادا ہوگا)', notes: 'نوٹس' },
  ps: { ft: 'وروستی تصفیه', fm: 'ستاسو وروستي حقونه: {a} ریال، د کتلو او لاسلیک لپاره کېکاږئ', fack: 'زه تاییدوم چې ما د کار تر وروستۍ ورځې {d} پورې خپل ټول حقونه {a} ریال د پورته تفصیل سره سم ترلاسه کړل.', endT: 'په شرکت کې ستاسو دنده پای ته ورسېده', endS: 'خپل وروستي حقونه وګورئ او په تصفیه لاسلیک وکړئ.', done: 'لاسلیک وشو او رسید خوندي شو. مننه، بریالي اوسئ 🤝', out: 'وتل', t: 'د معاش رسید', m: 'د {m} معاش: {a} ریال، د کتلو او لاسلیک لپاره کېکاږئ', ack: 'زه تاییدوم چې ما د {m} بشپړ معاش {a} ریال د پورته تفصیل سره سم ترلاسه کړ.', sign: 'په بکس کې په ګوته لاسلیک وکړئ', clr: 'پاکول', go: 'بل: سیلفي او تایید', need: 'لومړی په بکس کې لاسلیک وکړئ', ok: 'لاسلیک وشو ✅ مننه', net: 'د لاسلیک لپاره انټرنیټ اړین دی', sar: 'ریال', tot: 'خالص', fackDue: 'زه تاییدوم چې ما د خپل کار تر وروستۍ ورځې {d} پورې پورته ښودل شوې پیسې {a} ریال ترلاسه کړې، او د «ستاسو پاتې» لاندې لیکلې پیسې {r} ریال لا ماته پاتې دي.', due: 'ستاسو پاتې (وروسته ورکول کیږي)', notes: 'یادښتونه' }
};
const rcT = () => RC[S.lang] || RC.ar;
function wRcptLoad() {
  if (S.kind !== 'worker' || !S.me?.code) { W.rcpt = []; return; }
  sb.from('salary_receipts').select('*').eq('code', S.me.code).eq('status', 'pending').then(r => {
    const n = (r.error ? [] : r.data || []).filter(x => x.kind === 'final' || S.me.sponsored === false), ch = JSON.stringify(n) !== JSON.stringify(W.rcpt || []);
    W.rcpt = n; if (ch && S.kind === 'worker' && W.tab === 'home' && !document.querySelector('.ov')) wRender();
  }, () => {});
}
function wRcptCard() {
  const T = rcT();
  return (W.rcpt || []).map(r => r.kind === 'final' ? `<button class="card rcptc" onclick="wRcptSign(${r.id})"><b>🤝 ${esc(T.ft)}</b><span>${esc(T.fm.replace('{a}', money(r.amount)))}</span></button>`
    : `<button class="card rcptc" onclick="wRcptSign(${r.id})"><b>📝 ${esc(T.t)}</b><span>${esc(T.m.replace('{m}', r.month).replace('{a}', money(r.amount)))}</span></button>`).join('');
}
function wRcptSign(id) {
  const T = rcT(), r = (W.rcpt || []).find(x => x.id === id); if (!r) return;
  const fin = r.kind === 'final', RS = rcSplit(r);
  const el = sheet(`<h3>${fin ? '🤝 ' + esc(T.ft) : '📝 ' + esc(T.t) + '، ' + esc(r.month)}</h3>
    <div class="rclines">${RS.pay.map(x => `<div class="li"><span dir="rtl">${esc(x.l)}</span><b dir="ltr" class="${x.v < 0 ? 'red' : ''}">${x.v < 0 ? '−' : ''}${money(Math.abs(x.v))}</b></div>`).join('')}
    <div class="li tot"><span>${esc(T.tot)}</span><b dir="ltr">${money(r.amount)} ${esc(T.sar)}</b></div></div>
    ${RS.dues.length ? `<h4>${esc(T.due)}</h4><div class="rclines">${RS.dues.map(x => `<div class="li"><span dir="rtl">${esc(x.l)}</span><b dir="ltr">${money(x.v)}</b></div>`).join('')}</div>` : ''}
    ${RS.notes.length ? `<div class="card sm"><b>${esc(T.notes)}</b>${RS.notes.map(n => `<p dir="rtl" style="white-space:pre-line;margin:4px 0">${esc(n)}</p>`).join('')}</div>` : ''}
    <p class="big2">${esc(fin && RS.dues.length ? T.fackDue.replace('{d}', r.last_day || '').replace('{a}', money(r.amount)).replace('{r}', money(RS.dues.reduce((n, x) => n + +x.v, 0))) : fin ? T.fack.replace('{d}', r.last_day || '').replace('{a}', money(r.amount)) : T.ack.replace('{m}', r.month).replace('{a}', money(r.amount)))}</p>
    <p class="mut sm">${esc(T.sign)}</p><canvas id="sg" class="signpad" width="600" height="260"></canvas>
    <div class="row2"><button class="ghost" id="sc">${esc(T.clr)}</button><button class="btn green" id="sn">${esc(T.go)}</button></div>`);
  const cv = el.q('#sg'), x = cv.getContext('2d'); let drawn = false, last = null;
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#111';
  const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); last = pt(e); e.preventDefault(); };
  cv.onpointermove = e => { if (!last) return; const p = pt(e); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; drawn = true; e.preventDefault(); };
  cv.onpointerup = cv.onpointercancel = () => last = null;
  el.q('#sc').onclick = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); drawn = false; };
  el.q('#sn').onclick = async () => {
    if (!drawn) return toast(T.need, true);
    if (!navigator.onLine) return toast(T.net, true);
    const sign = cv.toDataURL('image/png'), b = el.q('#sn');
    const selfie = await capture('selfie'); if (!selfie) return;
    b.disabled = true;
    try {
      const loc = await new Promise(res => { if (!navigator.geolocation) return res(null); navigator.geolocation.getCurrentPosition(p => res(p.coords), () => res(null), { timeout: 8000, maximumAge: 60000 }); });
      const base = `${S.me.code}/rcpt/${r.month}-${Date.now()}`;
      const sp = await up(`${base}-sign.png`, sign), fp = await up(`${base}-selfie.${extOf(selfie)}`, selfie);
      const u = await sb.from('salary_receipts').update({ sign_path: sp, selfie_path: fp, sign_lat: loc?.latitude ?? null, sign_lng: loc?.longitude ?? null }).eq('id', id).select();
      if (u.error) throw u.error;
      W.rcpt = (W.rcpt || []).filter(z => z.id !== id); el.close(); toast(T.ok);
      if (W.final) return wFinalDone(); wRender();
    } catch (e) { b.disabled = false; toast(friendly(e), true); }
  };
}

/* ---------- العامل الموقوف: شاشة المخالصة النهائية فقط ---------- */
async function wFinal(me, st_) {
  S.me = me; if (st_) S.st = st_; W.final = true;
  const r = await sb.from('salary_receipts').select('*').eq('code', me.code).eq('kind', 'final').eq('status', 'pending');
  W.rcpt = r.error ? [] : r.data || [];
  if (!W.rcpt.length) { W.final = false; await sb.auth.signOut(); S.session = null; return workerLogin(t().locked); }
  const T = rcT(); setDir();
  app().innerHTML = `<div class="wk">${brandStripe()}<header class="whead"><div><h2>${esc(me.name || '')}</h2><small dir="ltr">#${esc(me.code)}</small></div>
    <div class="hr">${langBar()}</div></header><main class="wbody">
    <section class="card state done"><div class="big" style="font-size:22px">${esc(T.endT)}</div><p>${esc(T.endS)}</p></section>
    ${wRcptCard()}<button class="ghost" style="width:100%;margin-top:14px" id="fo">${esc(T.out)}</button></main></div>`;
  app().querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { S.lang = b.dataset.lang; localStorage.setItem('tz-lang', S.lang); wFinal(me); });
  $('#fo').onclick = async () => { W.final = false; await sb.auth.signOut(); S.session = null; workerLogin(); };
}
function wFinalDone() {
  const T = rcT(); W.final = false;
  app().innerHTML = `<div class="wk">${brandStripe()}<main class="wbody"><section class="card state done" style="margin-top:40px"><div class="big" style="font-size:22px">✅ ${esc(T.done)}</div></section>
    <button class="btn" style="width:100%;margin-top:14px" id="fo">${esc(T.out)}</button></main></div>`;
  $('#fo').onclick = async () => { await sb.auth.signOut(); S.session = null; workerLogin(); };
  setTimeout(async () => { if ($('#fo')) { await sb.auth.signOut(); S.session = null; } }, 1500);
}

/* ---------- أرشيف المؤسسة ---------- */
async function orgLoad() {
  const ym = A.ym; P.org = { ym, busy: true, files: [] };
  const r = await sb.from('org_files').select('*').eq('month', ym).eq('removed', false).order('created_at', { ascending: false });
  P.org = { ym, files: r.data || [], err: r.error ? (/relation|does not exist|schema cache/i.test(errMsg(r.error)) ? 'شغّل تحديث قاعدة البيانات الثاني عشر (fix12) أولاً، ' + errMsg(r.error) : friendly(r.error)) : '' };
  if (A.tab === 'org') aRender(true);
}
function aOrg() {
  const head = `<div class="sp"><h2>أرشيف المؤسسة</h2>${monthSel()}</div>`;
  if (!P.org || P.org.ym !== A.ym) { orgLoad(); return head + '<p class="mut">جاري التحميل…</p>'; }
  if (P.org.busy) return head + '<p class="mut">جاري التحميل…</p>';
  if (P.org.err) return head + `<div class="bar warn">${esc(P.org.err)}</div>`;
  const f = A.orgCat || 'all', files = P.org.files.filter(x => f === 'all' || x.cat === f), cnt = k => P.org.files.filter(x => x.cat === k).length;
  const ic = m => /pdf/.test(m) ? '📕' : /image/.test(m) ? '🖼' : /sheet|excel|csv/.test(m) ? '📊' : /word/.test(m) ? '📘' : /html/.test(m) ? '📄' : /zip/.test(m) ? '🗜' : '📎';
  return head + `<p class="mut sm">كل ملف بمجلده وبشهره. التماشيط والرواتب والسندات تنضاف تلقائياً لملف الشهر عند التنزيل.</p>
    <div class="row2"><button class="btn green" onclick="orgZip()">⬇ تنزيل أرشيف شهر ${esc(ymAr(A.ym))} كامل (ZIP)</button>${canOrgW() ? '<button class="ghost" onclick="letterForm()">✍ خطاب جديد بالكليشة</button>' : ''}</div>
    ${canOrgW() ? `<section class="card"><h3>رفع ملف</h3><form class="frm1" id="ouf" onsubmit="event.preventDefault();orgUpload(this)">
      <div class="row2"><label>المجلد<select name="cat">${Object.entries(ORG_CATS).map(([k, l]) => `<option value="${k}" ${f === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>اسم الملف<input name="title" placeholder="مثال: عقد شركة … / فاتورة رقم …"></label></div>
      <label>الملف (PDF، صورة، وورد، إكسل)<input name="file" type="file" required accept=".pdf,image/*,.doc,.docx,.xls,.xlsx,.csv,.html,.zip"></label>
      <label>ملاحظة<input name="note"></label><button class="btn">رفع للأرشيف</button></form></section>` : ''}
    <div class="seg wide wrap"><button class="${f === 'all' ? 'on' : ''}" onclick="A.orgCat='all';aRender(true)">الكل (${P.org.files.length})</button>${Object.entries(ORG_CATS).map(([k, l]) => `<button class="${f === k ? 'on' : ''}" onclick="A.orgCat='${k}';aRender(true)">${l}${cnt(k) ? ` (${cnt(k)})` : ''}</button>`).join('')}</div>
    ${files.map(x => `<div class="card sm"><div class="sp"><button class="lnk" onclick="orgOpen(${x.id})">${ic(x.mime || '')} <b>${esc(x.title)}</b></button><span class="tag">${ORG_CATS[x.cat]}</span></div>
      <small class="mut">${esc(fDT(x.created_at))}${x.by_name ? ' · ' + esc(x.by_name) : ''}${x.size ? ' · ' + (x.size / 1024 / 1024).toFixed(2) + ' MB' : ''}${x.note ? ' · ' + esc(x.note) : ''}</small>
      ${S.me.role === 'owner' ? `<button class="ghost xs red" onclick="orgDel(${x.id})">حذف</button>` : ''}</div>`).join('') || '<p class="mut">ما فيه ملفات في هذا المجلد لهذا الشهر</p>'}`;
}
async function orgUpload(form) {
  const f = form.elements, file = f.file.files[0]; if (!file) return;
  if (file.size > 45 * 1024 * 1024) return toast('الملف أكبر من 45 ميغا', true);
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  const btn = form.querySelector('.btn'); btn.disabled = true;
  try {
    await orgSave(file, { cat: f.cat.value, title: f.title.value.trim() || file.name, ym: A.ym, ext, note: f.note.value.trim() });
    toast('انرفع الملف ✅'); await orgLoad();
  } catch (e) { toast(friendly(e), true); btn.disabled = false; }
}
async function orgOpen(id) {
  const x = P.org.files.find(f => f.id === id); if (!x) return;
  if (/html/.test(x.mime || '')) {
    const { data, error } = await sb.storage.from('media').download(x.path); if (error) return toast(friendly(error), true);
    const html = await data.text(); return docShow({ title: x.title, name: x.title, html, land: /class="pg land"/.test(html), archived: true });
  }
  const { data, error } = await sb.storage.from('media').createSignedUrl(x.path, 600); if (error) return toast(friendly(error), true);
  window.open(data.signedUrl, '_blank');
}
async function orgDel(id) {
  if (!confirm('حذف الملف من الأرشيف؟')) return;
  const r = await sb.from('org_files').update({ removed: true }).eq('id', id); if (r.error) return toast(friendly(r.error), true);
  toast('حُذف'); await orgLoad();
}
// ملف الشهر كامل: كل مجلد لحاله
const DIR = { timesheets: '01-التماشيط', payroll: '02-الرواتب', receipts: '03-سندات الاستلام', letters: '04-الخطابات', contracts: '05-العقود', client_inv: '06-فواتير العملاء', gov: '07-الجهات الحكومية', other: '08-أخرى', field: '09-المخالفات والحوادث', debts: '10-العهد والمديونيات', warns: '11-الإنذارات والجزاءات', exp: '12-فواتير المصاريف' };
async function orgZip() {
  const ym = A.ym, out = [], enc = new TextEncoder(), D = D_();
  const msg = document.createElement('div'); msg.className = 'bar'; msg.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;z-index:200'; document.body.append(msg);
  const say = t => msg.textContent = '⏳ ' + t;
  try {
    if (!P.org || P.org.ym !== ym || P.org.busy) await orgLoad();
    await payLoad(true);
    const fn = s => safeName(s).replace(/\//g, '-');
    // ١) التماشيط
    const ws = D.codes.filter(c => c.status !== 'free' && c.start_date && c.start_date <= ym + '-31');
    let i = 0;
    for (const c of ws) {
      say(`التماشيط ${++i}/${ws.length}`);
      const pr = D.projects.find(x => x.id === c.project_id), d = await tsDoc(c, payOf(c), ym, { eq: D.equipment, proj: pr?.name, projects: D.projects });
      out.push({ name: `${DIR.timesheets}/${fn((c.name || c.code) + ' ' + c.code)}.pdf`, data: new Uint8Array(await (await docPdfBlob(d.html, d.land)).arrayBuffer()) });
    }
    // ٢) الرواتب
    say('جدول الرواتب');
    out.push({ name: `${DIR.payroll}/رواتب ${ym}.xlsx`, data: new Uint8Array(await payXlsxBlob(payRows(), ym).arrayBuffer()) });
    // ٣) سندات الاستلام
    const rs = P.rc.filter(r => r.status === 'signed'); i = 0;
    const asPdf = async (html, land) => { try { return { ext: 'pdf', data: new Uint8Array(await (await docPdfBlob(html, land)).arrayBuffer()) }; } catch (e) { return { ext: 'html', data: enc.encode(html) }; } };
    for (const r of rs) { say(`سندات الاستلام ${++i}/${rs.length}`); const d = await rcptDoc(r), pf = await asPdf(d.html, d.land); out.push({ name: `${DIR.receipts}/${fn(cName(r.code) + ' ' + r.code)}.${pf.ext}`, data: pf.data }); }
    // ٤) الميدان: صور المخالفات وملفات الحوادث + قوائمها، والعهد والمديونيات، والإنذارات
    const grab = async (path, name) => { try { const { data, error } = await sb.storage.from('media').download(path); if (error || !data) return; out.push({ name, data: new Uint8Array(await data.arrayBuffer()) }); } catch (e) { } };
    const inM = v => String(v || '').slice(0, 7) === ym, ex = p => (p.split('.').pop() || 'jpg').toLowerCase(), ex_ = ex;
    const vs = (D.viols || []).filter(v => inM(v.at)), as = (D.accs || []).filter(a => inM(a.at));
    if (vs.length || as.length) {
      say('المخالفات والحوادث');
      for (const v of vs) if (v.photo_path) await grab(v.photo_path, `${DIR.field}/مخالفة ${fn((v.equipment_id || '') + ' ' + String(v.at).slice(0, 10))}-${v.id}.${ex(v.photo_path)}`);
      for (const a of as) { let k = 0; for (const m of a.media || []) await grab(m, `${DIR.field}/حادث ${fn((a.equipment_id || '') + ' ' + String(a.at).slice(0, 10))}-${a.id}-${++k}.${ex(m)}`); }
      out.push({ name: `${DIR.field}/قائمة المخالفات والحوادث ${ym}.xlsx`, data: new Uint8Array(await xlsxBlob([
        { name: 'المخالفات', title: `المخالفات، ${ymAr(ym)}`, head: ['التاريخ', 'المعدة', 'السائق', 'النوع', 'المبلغ', 'الحالة', 'صورة'], rows: vs.map(v => [String(v.at).slice(0, 10), v.equipment_id || '', v.code ? cName(v.code) : '', v.kind || '', +v.amount || 0, ({ open: 'مفتوحة', charged: 'على السائق', company: 'على المؤسسة', paid: 'مدفوعة' })[v.status] || v.status, !!v.photo_path]), sum: [4] },
        { name: 'الحوادث', title: `الحوادث، ${ymAr(ym)}`, head: ['التاريخ', 'المعدة', 'السائق', 'المكان', 'نجم', 'إصابات', 'الوصف', 'الحالة', 'ملفات'], rows: as.map(a => [String(a.at).slice(0, 10), a.equipment_id || '', cName(a.code), a.place || '', a.najm_no || '', !!a.injuries, a.description || '', a.status === 'open' ? 'مفتوح' : 'مغلق', (a.media || []).length]) }]).arrayBuffer()) });
    }
    if (isMgr() || canMoney()) {
      const dr = await sb.from('debts').select('*').eq('status', 'active').order('day');
      if (!dr.error && (dr.data || []).length) {
        say('العهد والمديونيات');
        const K = { cash: ['عهدة نقدية', 1], debt: ['دين / سلفة', 1], item: ['عهدة أغراض', 1], back: ['سداد / ترجيع', -1] }, B = {};
        dr.data.forEach(x => { const b = B[x.person] = B[x.person] || [x.person, x.role || '', 0]; b[2] = r2(b[2] + K[x.kind][1] * (+x.amount || 0)); });
        out.push({ name: `${DIR.debts}/العهد والمديونيات حتى ${ym}.xlsx`, data: new Uint8Array(await xlsxBlob([
          { name: 'الأرصدة', title: 'العهد والمديونيات، الرصيد', head: ['الشخص', 'الصفة', 'عليه'], rows: Object.values(B), sum: [2] },
          { name: 'الحركات', title: 'كل الحركات', head: ['التاريخ', 'الشخص', 'الصفة', 'النوع', 'المبلغ', 'الشيء', 'السبب', 'سجّله'], rows: dr.data.map(x => [x.day, x.person, x.role || '', K[x.kind][0], +x.amount || 0, x.item || '', x.reason || '', x.by_name || '']) }]).arrayBuffer()) });
        for (const x of dr.data.filter(x => inM(x.day) && x.photo_path)) await grab(x.photo_path, `${DIR.debts}/${fn(x.person + ' ' + x.day)}-${x.id}.${ex(x.photo_path)}`);
      }
    }
    const wm = (D.warns || []).filter(w => inM(w.day));
    if (wm.length) out.push({ name: `${DIR.warns}/الإنذارات والجزاءات ${ym}.xlsx`, data: new Uint8Array(await xlsxBlob({ name: 'الإنذارات', title: `الإنذارات والجزاءات، ${ymAr(ym)}`, head: ['التاريخ', 'العامل', 'المستوى', 'السبب', 'الحالة', 'استلم إلكترونياً'], rows: wm.map(w => [w.day, cName(w.code), w.level || '', w.reason || w.text || '', w.status || '', w.ack_at ? 'نعم' : 'لا']) }).arrayBuffer()) });
    // صرف الرواتب: دفعات راتب هذا الشهر (حتى لو انصرفت بعدين)
    const sp = (P.pays || []).filter(p => p.month === ym && p.status === 'active');
    if (sp.length) out.push({ name: `${DIR.payroll}/صرف رواتب ${ym}.xlsx`, data: new Uint8Array(await xlsxBlob({ name: 'الصرف', title: `صرف رواتب ${ymAr(ym)}`, head: ['يوم الصرف', 'الاسم', 'المبلغ', 'الطريقة', 'ملاحظة', 'سجّلها'], rows: sp.map(p => [p.day, p.name, +p.amount, ({ bank: 'تحويل', mudad: 'مُدد', cash: 'كاش', other: 'أخرى' })[p.method], p.note || '', p.by_name || '']), sum: [2] }).arrayBuffer()) });
    // صور فواتير المصاريف (للي يشوف الحسابات)
    if (['owner', 'exec', 'accountant'].includes(S.me?.role)) {
      const [y, m] = ym.split('-').map(Number), nx = m === 12 ? (y + 1) + '-01' : y + '-' + pad(m + 1);
      const ex = await sb.from('acc_exp').select('id,day,descr,src,photos').gte('day', ym + '-01').lt('day', nx + '-01').not('photos', 'is', null);
      const L = (ex.data || []).filter(e => (e.photos || []).length);
      i = 0;
      for (const e of L) {
        say(`صور فواتير المصاريف ${++i}/${L.length}`);
        const no = (String(e.src || '').match(/· صف (\d+)$/) || [])[1];
        let k = 0; for (const ph of e.photos) { k++; await grab(ph, `${DIR.exp}/${no ? no + (k > 1 ? '.' + k : '') : 'قيد ' + e.id + '-' + k} ${fn(String(e.descr || '').slice(0, 40))}.${ex_(ph)}`); }
      }
    }
    // ٥) ملفات الأرشيف المرفوعة
    i = 0;
    for (const x of P.org.files) {
      say(`ملفات الأرشيف ${++i}/${P.org.files.length}`);
      const { data, error } = await sb.storage.from('media').download(x.path); if (error) continue;
      let ext = x.path.split('.').pop().toLowerCase(), bytes = new Uint8Array(await data.arrayBuffer());
      if (ext === 'html' || ext === 'htm') { const pf = await asPdf(new TextDecoder().decode(bytes), /class="pg land|\bland\b/.test(new TextDecoder().decode(bytes.slice(0, 4000)))); ext = pf.ext; bytes = pf.data; }
      const snap = ['timesheets', 'payroll', 'receipts'].includes(x.cat) ? 'نسخ محفوظة/' : '';
      out.push({ name: `${DIR[x.cat] || '08-أخرى'}/${snap}${fn(x.title)}-${x.id}.${ext}`, data: bytes, date: new Date(x.created_at), title: x.title });
    }
    say('ملخص الشهر');
    try { const sm = await monthSumDoc(ym, out); const pf = await asPdf(sm, false); out.unshift({ name: `00-ملخص الشهر ${ym}.${pf.ext}`, data: pf.data }); } catch (e) { console.warn(e); }
    say('تجهيز الملف');
    const idx = out.map(f => { const [dir, ...rest] = f.name.split('/'); const nm = rest.join('/'); return [dir.replace(/^\d+-/, ''), nm.startsWith('نسخ محفوظة/') ? 'نسخة محفوظة' : 'من التطبيق', nm.replace(/^نسخ محفوظة\//, ''), (nm.split('.').pop() || '').toUpperCase(), Math.round(f.data.length / 1024)]; });
    out.unshift({ name: `00-فهرس الأرشيف ${ym}.xlsx`, data: new Uint8Array(await xlsxBlob({ name: 'فهرس الأرشيف', title: `فهرس أرشيف ${st().company || 'المؤسسة'}، ${ymAr(ym)}`, sub: `${out.length} ملف`, head: ['القسم', 'المصدر', 'اسم الملف', 'النوع', 'الحجم (كيلوبايت)'], rows: idx, sum: [4] }).arrayBuffer()) });
    dlBlob(makeZip(out), `أرشيف ${st().company || 'المؤسسة'} ${ym}.zip`);
    toast(`تم ✅ ${out.length} ملف`);
  } catch (e) { toast(friendly(e), true); }
  finally { msg.remove(); }
}


/* ---------- ملخص الشهر: أول صفحة في الأرشيف، تقرأ الشهر كله قبل ما تفتح أي مجلد ---------- */
async function monthSumDoc(ym, files) {
  const D = D_(), inM = v => String(v || '').slice(0, 7) === ym, n0 = x => Math.round(+x || 0), mo = x => money(r2(+x || 0));
  const rows = payRows(), ws = rows.filter(r => r.t === 'w');
  const P_ = ws.map(r => ({ r, c: r.c, p: r.p }));
  const sum = f => r2(P_.reduce((n, x) => n + (+f(x) || 0), 0));
  const due = r2(rows.reduce((n, r) => n + (+r.due || 0), 0)), paid = r2((P.pays || []).filter(p => p.month === ym && p.status === 'active').reduce((n, p) => n + +p.amount, 0));
  const vs = (D.viols || []).filter(v => inM(v.at)), as = (D.accs || []).filter(a => inM(a.at)), jb = (D.jobs || []).filter(j => inM(j.day)), fu = (D.fuel || []).filter(f => inM(f.day)), wr = (D.warns || []).filter(w => inM(w.day));
  const signed = x => (P.rc || []).some(r => r.code === x.c.code && r.status === 'signed'), unsigned = P_.filter(x => x.c.sponsored === false && !signed(x));
  const left = r2(Math.max(0, due - paid));
  const [y, m] = ym.split('-').map(Number), end = new Date(y, m, 0), soon = new Date(end.getTime() + 60 * 864e5).toISOString().slice(0, 10), endS = end.toISOString().slice(0, 10);
  const exp = []; D.codes.filter(c => c.status !== 'free').forEach(c => [['iqama_exp', 'الإقامة'], ['license_exp', 'الرخصة'], ['driver_card_exp', 'بطاقة السائق']].forEach(([k, l]) => { if (c[k] && c[k] <= soon) exp.push(`${l} ${c.name || c.code}: ${c[k]}${c[k] < endS ? ' (منتهية)' : ''}`); }));
  // ملاحظات تنقرأ من الأرقام
  const notes = [];
  const topAbs = P_.filter(x => x.p.abs > 0).sort((a, b) => b.p.abs - a.p.abs).slice(0, 3);
  if (topAbs.length) notes.push(['p', 'أكثر غياب', topAbs.map(x => `${x.c.name || x.c.code} (${x.p.abs} يوم)`).join('، ')]);
  const topLate = P_.filter(x => x.p.late > 0).sort((a, b) => b.p.late - a.p.late).slice(0, 3);
  if (topLate.length) notes.push(['y', 'أكثر تأخير', topLate.map(x => `${x.c.name || x.c.code} (${x.p.late} مرة)`).join('، ')]);
  const best = P_.filter(x => !x.p.abs && !x.p.late && x.p.present > 0).map(x => x.c.name || x.c.code);
  if (best.length) notes.push(['g', 'ما غابوا ولا تأخروا', best.slice(0, 6).join('، ') + (best.length > 6 ? ` و${best.length - 6} غيرهم` : '')]);
  if (left > 0.009) notes.push(['p', 'رواتب ما انصرفت', `${mo(left)} ريال باقية من ${mo(due)}`]);
  if (unsigned.length) notes.push(['y', 'سندات استلام ما توقّعت', `${unsigned.length} عامل: ${unsigned.slice(0, 5).map(x => x.c.name || x.c.code).join('، ')}${unsigned.length > 5 ? '…' : ''}`]);
  const vOpen = vs.filter(v => v.status === 'open');
  if (vOpen.length) notes.push(['p', 'مخالفات ما تقرر عليها', `${vOpen.length} بمبلغ ${mo(vOpen.reduce((n, v) => n + (+v.amount || 0), 0))} ريال`]);
  const aOpen = as.filter(a => a.status === 'open'); if (aOpen.length) notes.push(['p', 'حوادث مفتوحة', aOpen.map(a => `${a.equipment_id || ''} ${String(a.at).slice(0, 10)}`).join('، ')]);
  if (exp.length) notes.push(['y', 'وثائق تنتهي خلال شهرين', exp.slice(0, 6).join(' · ') + (exp.length > 6 ? ` و${exp.length - 6} غيرها` : '')]);
  if (!notes.length) notes.push(['g', 'الشهر نظيف', 'ما فيه غياب ولا رواتب باقية ولا مخالفات مفتوحة.']);
  const byEq = {}; fu.forEach(f => { const e = byEq[f.equipment_id || 'بدون'] = byEq[f.equipment_id || 'بدون'] || { l: 0, a: 0, n: 0 }; e.l += +f.liters || 0; e.a += +f.amount || 0; e.n++; });
  const dirs = {}; files.forEach(f => { const d = f.name.split('/')[0].replace(/^\d+-/, ''); if (f.name.includes('/')) dirs[d] = (dirs[d] || 0) + 1; });
  const K = (l, v, cls = '') => `<div class="sk ${cls}"><small>${l}</small><b>${v}</b></div>`;
  const css = `.sk-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}.sk{border:1.2px solid #c9cbd1;border-radius:6px;padding:6px 8px}.sk small{display:block;font-size:9.5pt;color:#555}.sk b{font-size:15pt}.sk.p{background:#FFEAF0}.sk.y{background:#FFF6CC}.sk.g{background:#E3F5E7}
.nt{display:grid;grid-template-columns:30mm 1fr;gap:4px 8px;margin:6px 0}.nt b{padding:3px 6px;border-radius:4px;font-size:10pt}.nt b.p{background:#FFDCE4}.nt b.y{background:#FFF1B0}.nt b.g{background:#D5F0DA}.nt span{font-size:10.5pt;padding-top:3px}
h3.sh{font-size:12pt;margin:12px 0 4px;border-bottom:1.5px solid #141518;padding-bottom:2px}table.st{width:100%;border-collapse:collapse;font-size:9.5pt}table.st th,table.st td{border:1px solid #c9cbd1;padding:3px 5px;text-align:center}table.st th{background:#f1f2f4}table.st td:first-child{text-align:start}`;
  const body = `<h2 style="text-align:center;margin:6px 0 2px">ملخص شهر ${esc(ymAr(ym))}</h2><p style="text-align:center;margin:0;color:#555;font-size:10pt">أُعدّ من التطبيق يوم ${rDate()} · ${files.length + 2} ملف في هذا الأرشيف (مع هذا الملخص والفهرس)</p>
  <div class="sk-row">${K('العمال', ws.length)}${K('أيام الحضور', sum(x => x.p.present))}${K('أيام الغياب', sum(x => x.p.abs), sum(x => x.p.abs) ? 'p' : '')}${K('مرات التأخير', sum(x => x.p.late), sum(x => x.p.late) ? 'y' : '')}</div>
  <div class="sk-row">${K('ساعات أوفر تايم', sum(x => x.p.otH))}${K('الرواتب المستحقة', mo(due) + ' ريال', 'y')}${K('انصرف منها', mo(paid) + ' ريال', 'g')}${K('الباقي', mo(left) + ' ريال', left > 0.009 ? 'p' : 'g')}</div>
  <h3 class="sh">يحتاج انتباهك</h3><div class="nt">${notes.map(([c, t, v]) => `<b class="${c}">${esc(t)}</b><span>${esc(v)}</span>`).join('')}</div>
  <h3 class="sh">الميدان</h3><div class="sk-row">${K('طلبات البنشري', `${jb.length} (تم ${jb.filter(j => j.status === 'done').length})`)}${K('الديزل', `${n0(fu.reduce((n, f) => n + (+f.liters || 0), 0))} لتر`)}${K('المخالفات', `${vs.length} · ${mo(vs.reduce((n, v) => n + (+v.amount || 0), 0))} ريال`, vs.length ? 'y' : '')}${K('الحوادث / الإنذارات', `${as.length} / ${wr.length}`, as.length ? 'p' : '')}</div>
  ${Object.keys(byEq).length ? `<table class="st"><tr><th>المعدة</th><th>مرات التعبئة</th><th>لتر</th><th>ريال</th></tr>${Object.entries(byEq).sort((a, b) => b[1].l - a[1].l).map(([k, e]) => `<tr><td dir="ltr">${esc(k)}</td><td>${e.n}</td><td>${n0(e.l)}</td><td>${mo(e.a)}</td></tr>`).join('')}</table>` : ''}
  <h3 class="sh">العمال</h3><table class="st"><tr><th>العامل</th><th>حضور</th><th>غياب</th><th>تأخير</th><th>أوفر تايم</th><th>المستحق</th><th>السند</th></tr>${P_.sort((a, b) => (a.c.name || '').localeCompare(b.c.name || '', 'ar')).map(x => `<tr><td>${esc(x.c.name || x.c.code)}</td><td>${x.p.present}</td><td${x.p.abs ? ' style="background:#FFEAF0"' : ''}>${x.p.abs}</td><td${x.p.late ? ' style="background:#FFF6CC"' : ''}>${x.p.late}</td><td>${x.p.otH}</td><td>${mo(x.r.due)}</td><td>${x.c.sponsored !== false ? 'بالكفالة' : signed(x) ? 'موقّع' : 'ما توقّع'}</td></tr>`).join('')}</table>
  <h3 class="sh">وش في الأرشيف</h3><table class="st"><tr><th>المجلد</th><th>عدد الملفات</th></tr>${Object.entries(dirs).map(([d, n]) => `<tr><td>${esc(d)}</td><td>${n}</td></tr>`).join('')}</table>
  <p style="font-size:9pt;color:#555;margin-top:8px">«فهرس الأرشيف» يسرد كل ملف باسمه وحجمه. الأرقام هنا من التطبيق وقت التنزيل؛ لو اعتمدت تعديل بعدها نزّل الأرشيف من جديد.</p>`;
  return docWrap(`ملخص شهر ${ym}`, body, { css });
}
