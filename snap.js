/* =====================================================================
   صورة الشهر: نسخة كاملة من بيانات المؤسسة لكل شهر
   - تنحفظ تلقائياً أول أيام الشهر الجديد عن الشهر اللي خلص (أو يدوياً)
   - تقدر تفتح التطبيق زي ما كان في ذاك الشهر — للعرض فقط
   - وهي برضو نسخة احتياطية
   ===================================================================== */
const SN = { list: null, busy: false, auto: false };
const SN_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const snYm = ym => `${SN_MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
const snNext = ym => { let [y, m] = ym.split('-').map(Number); m++; if (m > 12) { m = 1; y++; } return `${y}-${String(m).padStart(2, '0')}`; };
const snPrev = ym => { let [y, m] = ym.split('-').map(Number); m--; if (m < 1) { m = 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; };
const snapOn = () => !!((typeof A !== 'undefined' && A.snap) || (typeof AC !== 'undefined' && AC.snap));
const snErr = e => typeof friendly === 'function' ? friendly(e) : errMsg(e);
const snapCanW = () => ['owner', 'accountant'].includes(S.me?.role);

/* ---------- ضغط وفك ---------- */
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function snPack(obj) {
  const json = JSON.stringify(obj);
  if (typeof CompressionStream === 'undefined') return 'json:' + json;
  const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return b64(new Uint8Array(buf));
}
async function snUnpack(s) {
  if (s.startsWith('json:')) return JSON.parse(s.slice(5));
  const out = await new Response(new Blob([unb64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(out);
}

/* ---------- تجهيز الصورة ---------- */
async function snapBuild(ym) {
  const lo = ym + '-01', hi = snNext(ym) + '-01', hiT = hi + 'T00:00:00+03:00', loT = lo + 'T00:00:00+03:00', miss = [];
  const P_ = q => Promise.resolve(q), Q = (name, f) => P_(f(sb.from(name).select('*'))).then(r => { if (r.error) { miss.push(name); return []; } return r.data || []; }, () => { miss.push(name); return []; });
  const T = {
    st: P_(sb.from('settings').select('*').eq('id', 1).maybeSingle()).then(r => r.data || null),
    codes: Q('codes', q => q.order('code')),
    projects: Q('projects', q => q.order('id')),
    equipment: Q('equipment', q => q.order('id')),
    shifts: Q('shifts', q => q.order('id')),
    wins: Q('ot_windows', q => q.lt('from_day', hi)),
    att: Q('attendance', q => q.gte('day', lo).lt('day', hi)),
    stops: Q('stops', q => q.gte('day', lo).lt('day', hi).order('started_at')),
    excuses: Q('excuses', q => q.gte('day', lo).lt('day', hi)),
    leaves: Q('leaves', q => q.lt('from_day', hi)),
    advs: Q('advances', q => q.eq('month', ym)),
    msgs: Q('messages', q => q.gte('created_at', loT).lt('created_at', hiT).order('created_at', { ascending: false })),
    staff: Q('staff', q => q),
    slips: Q('payslips', q => q.eq('month', ym)),
    items: Q('payslip_items', q => q.eq('month', ym)),
    log: Q('code_log', q => q.gte('at', loT).lt('at', hiT)),
    docs: Q('documents', q => q.lt('created_at', hiT)),
    jobs: Q('jobs', q => q.gte('day', lo).lt('day', hi)),
    custody: Q('custody', q => q.lt('given_day', hi)),
    fuel: Q('fuel', q => q.gte('day', lo).lt('day', hi)),
    warns: Q('warnings', q => q.lt('day', hi)),
    viols: Q('violations', q => q.lt('at', hiT)),
    accs: Q('accidents', q => q.lt('at', hiT)),
    mplans: Q('maint_plans', q => q),
    mlog: Q('maint_log', q => q.gte('day', lo).lt('day', hi)),
    // الرواتب والأرشيف
    extra: Q('payroll_extra', q => q.order('sort')),
    xm: Q('payroll_extra_month', q => q.eq('month', ym)),
    rc: Q('salary_receipts', q => q.eq('month', ym)),
    org: Q('org_files', q => q.eq('month', ym).eq('removed', false)),
    // الحسابات
    cats: Q('acc_cats', q => q.order('sort')),
    cons: Q('acc_contracts', q => q.order('id')),
    inst: Q('acc_inst', q => q.order('due')),
    pays: Q('acc_pay', q => q.lt('day', hi).order('day')),
    prices: Q('acc_prices', q => q.lt('from_day', hi).order('from_day', { ascending: false })),
    exp: P_(sb.from('acc_exp').select('*, acc_exp_eq(eq_id,amount)').gte('day', lo).lt('day', hi).order('day', { ascending: false })).then(r => { if (r.error) { miss.push('acc_exp'); return []; } return r.data || []; }),
    stockIn: P_(sb.from('acc_exp').select('id,day,item,qty,net,rev_of').eq('target', 'stock').not('item', 'is', null).lt('day', hi)).then(r => r.data || []),
    stockOut: Q('acc_stock_out', q => q.lt('day', hi).order('day', { ascending: false })),
    closed: Q('acc_close', q => q),
    cli: Q('acc_clients', q => q.order('name')),
    inv: Q('acc_invoices', q => q.lt('inv_day', hi).order('inv_day')),
    rcv: Q('acc_receipts', q => q.lt('day', hi).order('day'))
  };
  const keys = Object.keys(T), vals = await Promise.all(Object.values(T)), d = {};
  keys.forEach((k, i) => d[k] = vals[i]);
  // العمال اللي بدأوا بعد الشهر ما يطلعون
  d.codes = d.codes.filter(c => !c.start_date || c.start_date < hi || c.status === 'free');
  return { v: 1, ym, at: new Date().toISOString(), by: S.me?.name || S.me?.email || '', miss, d };
}
async function snapSave(ym, kind = 'manual') {
  const snap = await snapBuild(ym), data_gz = await snPack(snap);
  const { error } = await sb.from('acc_snap').upsert({ month: ym, data_gz, size: data_gz.length, kind });
  if (error) throw error;
  SN.list = null;
  return data_gz.length;
}
async function snapList() {
  const r = await sb.from('acc_snap').select('month,size,kind,by_name,created_at').order('month', { ascending: false });
  if (r.error) { SN.list = { err: /relation|does not exist|schema cache/i.test(errMsg(r.error)) ? 'شغّل تحديث قاعدة البيانات الرابع عشر (fix14) أولاً' : snErr(r.error) }; return SN.list; }
  SN.list = r.data || []; return SN.list;
}
async function snapGet(ym) {
  const r = await sb.from('acc_snap').select('*').eq('month', ym).maybeSingle();
  if (r.error) throw r.error; if (!r.data) throw Error('ما فيه صورة لهذا الشهر');
  const s = await snUnpack(r.data.data_gz); s.saved = r.data.created_at; s.by_name = r.data.by_name; return s;
}
// تلقائي: أول 5 أيام من الشهر، لو صورة الشهر الماضي مو محفوظة
async function snapAuto() {
  if (SN.auto || !snapCanW() || snapOn()) return; SN.auto = true;
  try {
    const today = rDate(); if (+today.slice(8) > 5) return;
    const ym = snPrev(today.slice(0, 7));
    const r = await sb.from('acc_snap').select('month').eq('month', ym).maybeSingle();
    if (r.error || r.data) return;
    await snapSave(ym, 'auto');
    toast(`📸 انحفظت صورة شهر ${snYm(ym)} تلقائياً`);
  } catch (e) { /* يحاول مرة ثانية في الدخول الجاي */ SN.auto = false; }
}

/* ---------- منع التعديل أثناء العرض ---------- */
const SNAP_ERR = { message: 'هذي صورة شهر قديم — للعرض فقط. ارجع للوقت الحالي عشان تعدّل.' };
function roChain() {
  const res = { data: null, error: SNAP_ERR };
  const p = new Proxy(function () { }, { get(t, k) { if (k === 'then') return (ok) => ok(res); return () => p; }, apply() { return p; } });
  return p;
}
(function guardWrites() {
  const _from = sb.from.bind(sb), _rpc = sb.rpc.bind(sb), _st = sb.storage.from.bind(sb.storage);
  sb.from = t => { const q = _from(t); if (snapOn()) ['insert', 'update', 'upsert', 'delete'].forEach(m => q[m] = () => roChain()); return q; };
  sb.rpc = (...a) => snapOn() ? roChain() : _rpc(...a);
  sb.storage.from = b => { const s = _st(b); if (snapOn()) ['upload', 'remove', 'move'].forEach(m => s[m] = () => roChain()); return s; };
})();
const snapBar = (ym, saved, exitFn) => `<div class="snapbar">📸 أنت تشوف المؤسسة زي ما كانت في <b>${snYm(ym)}</b>${saved ? ` <small>(الصورة انحفظت ${rDate(saved)})</small>` : ''} — للعرض فقط <button class="btn xs" onclick="${exitFn}()">رجوع للوقت الحالي</button></div>`;

/* ---------- قائمة الصور (تنعرض في الأرشيف وفي الحسابات) ---------- */
function snapSection(viewFn) {
  if (!SN.list) { if (!SN.busy) { SN.busy = true; snapList().finally(() => { SN.busy = false; (typeof aRender === 'function' && typeof A !== 'undefined' && A.tab === 'org') ? aRender(true) : (typeof render === 'function' && location.hash.includes('snap') && render()); }); } return '<section class="card"><h3>📸 صور الأشهر</h3><p class="mut">جاري التحميل…</p></section>'; }
  if (SN.list.err) return `<section class="card"><h3>📸 صور الأشهر</h3><div class="bar warn">${esc(SN.list.err)}</div></section>`;
  const cur = rYM(), prev = snPrev(cur), has = m => SN.list.some(x => x.month === m);
  return `<section class="card"><h3>📸 صور الأشهر</h3>
    <p class="mut sm">كل شهر تنحفظ له صورة كاملة: العمال، الحضور، التماشيط، الرواتب، القلابات، المصاريف، العملاء والفواتير. تفتحها وتشوف التطبيق زي ما كان ذاك الشهر (للعرض فقط). تنحفظ تلقائياً أول أيام الشهر الجديد، وهي برضو نسخة احتياطية.</p>
    ${snapCanW() ? `<div class="row2"><button class="ghost" onclick="snapSaveUI('${prev}')">${has(prev) ? 'تحديث' : 'حفظ'} صورة ${snYm(prev)}</button><button class="ghost" onclick="snapSaveUI('${cur}')">${has(cur) ? 'تحديث' : 'حفظ'} صورة ${snYm(cur)} (لين اليوم)</button></div>` : ''}
    ${SN.list.map(x => `<div class="li"><span>📸 <b>${snYm(x.month)}</b><br><small class="mut">انحفظت ${esc(rDate(x.created_at))} ${x.kind === 'auto' ? '· تلقائي' : x.by_name ? '· ' + esc(x.by_name) : ''} · ${Math.max(1, Math.round((x.size || 0) / 1024))} KB</small></span><button class="btn xs" onclick="${viewFn}('${x.month}')">افتح</button></div>`).join('') || '<p class="mut">ما فيه صور محفوظة لسه</p>'}</section>`;
}
async function snapSaveUI(ym) {
  const exists = SN.list && SN.list.some(x => x.month === ym);
  if (exists && !confirm(`فيه صورة محفوظة لشهر ${snYm(ym)}. تبي تبدلها بالبيانات الحالية؟`)) return;
  if (ym === rYM() && !confirm('الشهر الحالي لسه ما خلص. الصورة بتكون لين اليوم، وتنحفظ صورته الكاملة تلقائياً أول الشهر الجاي. تكمل؟')) return;
  toast('⏳ جاري حفظ الصورة…');
  try { const n = await snapSave(ym, 'manual'); toast(`📸 انحفظت صورة ${snYm(ym)} (${Math.round(n / 1024)} KB)`); }
  catch (e) { toast(snErr(e), true); }
  if (typeof aRender === 'function' && typeof A !== 'undefined' && A.tab === 'org') aRender(true); else if (typeof render === 'function') render();
}

/* ---------- لوحة الإدارة ---------- */
if (typeof aRender === 'function') {
  const _aLoad = aLoad, _aRender = aRender, _monthSel = monthSel, _aOrg = aOrg;
  aLoad = async function () { if (A.snap) return; await _aLoad(); snapAuto(); };
  aRender = function (silent) {
    _aRender(silent);
    if (A.snap && S.kind === 'staff') { const h = document.querySelector('.adm .ahead'); if (h && !document.querySelector('.snapbar')) h.insertAdjacentHTML('afterend', snapBar(A.snap, A.snapSaved, 'snapExitA')); document.querySelector('.adm')?.classList.add('snapmode'); }
  };
  monthSel = () => A.snap ? `<span class="tag">📸 ${snYm(A.snap)}</span>` : _monthSel();
  aOrg = () => _aOrg() + (A.snap ? '' : snapSection('snapViewA'));
}
async function snapViewA(ym) {
  toast('⏳ جاري فتح الصورة…');
  let s; try { s = await snapGet(ym); } catch (e) { return toast(snErr(e), true); }
  A.snapPrev = { data: A.data, st: S.st, ym: A.ym, day: A.day, wend: A.wend, tab: A.tab, P: { ym: P.ym, extra: P.extra, xm: P.xm, rc: P.rc, org: P.org } };
  const d = s.d, last = `${ym}-${String(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate()).padStart(2, '0')}`;
  A.data = { st: d.st, codes: d.codes, projects: d.projects, equipment: d.equipment, shifts: d.shifts, wins: d.wins, att: d.att, stops: d.stops, excuses: d.excuses, leaves: d.leaves, advs: d.advs, msgs: d.msgs, staff: d.staff, invites: [], slips: d.slips, items: d.items, bank: [], log: d.log, docs: d.docs, audit: [], jobs: d.jobs, custody: d.custody, fuel: d.fuel, warns: d.warns, viols: d.viols, accs: d.accs, mstat: [], mplans: d.mplans, mlog: d.mlog };
  if (d.st) S.st = d.st;
  A.snap = ym; A.snapSaved = s.saved; A.ym = ym; A.day = last < rDate() ? last : rDate(); A.wend = A.day; A.view = null; A.slip = null;
  Object.assign(P, { ym, extra: d.extra || [], xm: d.xm || [], rc: d.rc || [], busy: false, err: '', org: { ym, files: d.org || [] } });
  A.tab = 'today'; aRender(); window.scrollTo(0, 0);
}
async function snapExitA() {
  const p = A.snapPrev; A.snap = null; A.snapSaved = null;
  if (p) { A.data = p.data; S.st = p.st; A.ym = p.ym; A.day = p.day; A.wend = p.wend; A.tab = 'org'; Object.assign(P, p.P); }
  P.ym = null; P.org = null; A.view = null; A.slip = null;
  document.querySelector('.adm')?.classList.remove('snapmode');
  await aLoad(); aRender(); window.scrollTo(0, 0);
}

/* ---------- تطبيق الحسابات ---------- */
if (typeof accLoad === 'function') {
  const _accLoad = accLoad, _shell = shell, _monthPick = monthPick;
  accLoad = async function () {
    if (AC.snap) return;
    await _accLoad();
    if (typeof cliLoad === 'function') await cliLoad();
    snapAuto();
  };
  shell = function (title, body, back) {
    const h = _shell(title, body, back);
    return AC.snap ? h.replace('class="acc ', 'class="acc ro snapmode ').replace('<div class="abd fade">', '<div class="abd fade">' + snapBar(AC.snap, AC.snapSaved, 'snapExitC')) : h;
  };
  monthPick = () => AC.snap ? `<div class="mpick"><b>📸 ${snYm(AC.snap)}</b></div>` : _monthPick();
}
function vSnaps() { return shell('صور الأشهر', snapSection('snapViewC'), true); }
async function snapViewC(ym) {
  toast('⏳ جاري فتح الصورة…');
  let s; try { s = await snapGet(ym); } catch (e) { return toast(snErr(e), true); }
  const d = s.d;
  AC.snapPrev = { d: AC.d, ym: AC.ym };
  AC.d = { eq: d.equipment, proj: d.projects, cats: d.cats, cons: d.cons, inst: d.inst, pays: d.pays, prices: d.prices, exp: d.exp, stockIn: d.stockIn, stockOut: d.stockOut, closed: d.closed, codes: d.codes, cli: d.cli || [], inv: d.inv || [], rcv: d.rcv || [] };
  AC.d.revd = new Set(AC.d.exp.filter(e => e.rev_of).map(e => e.rev_of));
  AC.d.eqById = Object.fromEntries(AC.d.eq.map(e => [e.id, e]));
  AC.d.catById = Object.fromEntries(AC.d.cats.map(c => [c.id, c]));
  AC.snap = ym; AC.snapSaved = s.saved; AC.ym = ym;
  go('home');
}
async function snapExitC() {
  const p = AC.snapPrev; AC.snap = null; AC.snapSaved = null;
  if (p) { AC.d = p.d; AC.ym = p.ym; }
  await accLoad(); go('more');
}
