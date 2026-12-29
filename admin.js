/* تحضير v2 — لوحة الإدارة */
'use strict';
const A = { tab: 'today', ym: null, day: null, proj: '', data: null, view: null, slip: null, filter: 'active', slipFilter: 'all', sec: 'data', wend: null, excF: 'pending' };
const ROLE_AR = { owner: 'رئيس', exec: 'المدير التنفيذي', supervisor: 'مشرف ميدان', accountant: 'محاسب' };
const role = () => S.me?.role;
const isMgr = () => ['owner', 'exec'].includes(role());
const canMoney = () => ['owner', 'exec', 'accountant'].includes(role());
const isOwnerR = () => role() === 'owner';
const supScope = () => role() === 'supervisor' && S.me.projects && S.me.projects.length ? S.me.projects : null;

function adminLogin(err, mode = 'in') {
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  app().innerHTML = `<div class="login fade">
    <div class="hero"><div class="blogo">${brandMark("lg-hero")}</div><b class="bname">${BRAND.ar}</b><h1>لوحة الإدارة</h1></div>
    <form class="card" id="af">
      <div class="seg"><button type="button" data-m="in" class="${mode === 'in' ? 'on' : ''}">دخول</button><button type="button" data-m="up" class="${mode === 'up' ? 'on' : ''}">حساب جديد</button></div>
      ${mode === 'up' ? '<label>الاسم</label><input id="an" required>' : ''}
      <label>البريد الإلكتروني</label><input id="ae" type="email" dir="ltr" required autocomplete="email">
      <label>كلمة المرور</label><input id="ap" type="password" dir="ltr" required minlength="8" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}">
      ${mode === 'up' ? '<p class="hint">الحساب الجديد يحتاج دعوة من الرئيس بنفس البريد.</p>' : ''}
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <button class="btn big" id="ab">${mode === 'up' ? 'إنشاء الحساب' : 'دخول'}</button>
    </form>
    <a class="adminlink" href="#">دخول العمال</a>
  </div>`;
  app().querySelectorAll('[data-m]').forEach(b => b.onclick = () => adminLogin('', b.dataset.m));
  $('#af').onsubmit = async e => {
    e.preventDefault();
    const email = $('#ae').value.trim().toLowerCase(), password = $('#ap').value;
    if (email.endsWith('@' + DOMAIN)) return adminLogin('بريد غير مسموح', mode);
    $('#ab').disabled = true;
    const r = mode === 'up' ? await sb.auth.signUp({ email, password, options: { data: { name: $('#an').value.trim() } } }) : await sb.auth.signInWithPassword({ email, password });
    if (r.error) {
      const m = errMsg(r.error);
      return adminLogin(/database error/i.test(m) ? 'هذا البريد غير مدعو. اطلب من الرئيس إضافته في الإعدادات' : /invalid login/i.test(m) ? 'البريد أو كلمة المرور غير صحيحة' : /already/i.test(m) ? 'هذا البريد مسجل، استخدم «دخول»' : m, mode);
    }
    if (!r.data.session) return adminLogin('تأكيد البريد ما زال مفعّلاً في Supabase. أطفئ Confirm email ثم حاول', mode);
    boot();
  };
}

async function aStart() {
  const { data, error } = await sb.from('staff').select('*').eq('id', S.session.user.id).maybeSingle();
  if (!data || data.active === false) { await sb.auth.signOut(); S.session = null; return adminLogin(error ? 'خطأ في قاعدة البيانات: ' + errMsg(error) : data ? 'حسابك موقوف' : 'هذا الحساب غير مسجل في الإدارة'); }
  S.me = data; staffPing(true); A.ym = rYM(); A.day = rDate(); A.wend = rDate();
  if (role() === 'accountant') A.tab = 'slips';
  if (role() === 'exec') A.tab = 'xw';
  await aLoad(); aRender();
  clearInterval(A.timer);
  A.timer = setInterval(async () => { if (S.kind === 'staff' && document.visibilityState === 'visible' && !document.querySelector('.ov') && !document.activeElement?.matches('input,textarea,select')) { await aLoad(); if (S.kind === 'staff') aRender(true); } }, 120000);
}
async function aLoad() {
  const today = rDate(), ym = A.ym;
  const lo = [ym + '-01', addDays(A.day, -1), addDays(A.wend, -7), addDays(today, -8)].sort()[0];
  const hi = [addDays(ym + '-01', 32), addDays(today, 2), addDays(A.day, 2)].sort().pop();
  const none = Promise.resolve({ data: [] });
  const qs = await Promise.all([
    sb.from('settings').select('*').eq('id', 1).single(),
    sb.from('codes').select('*').order('code'),
    sb.from('projects').select('*').order('id'),
    sb.from('equipment').select('*').order('id'),
    sb.from('shifts').select('*').order('id'),
    sb.from('ot_windows').select('*').order('from_day', { ascending: false }),
    sb.from('attendance').select('*').gte('day', lo).lt('day', hi),
    sb.from('stops').select('*').gte('day', lo).lt('day', hi).order('started_at'),
    sb.from('excuses').select('*').gte('day', lo).lt('day', hi),
    sb.from('leaves').select('*').order('from_day', { ascending: false }),
    canMoney() ? sb.from('advances').select('*').order('created_at', { ascending: false }).limit(500) : none,
    sb.from('messages').select('*').order('created_at', { ascending: false }).limit(400),
    sb.from('staff').select('*'),
    sb.from('staff_invites').select('*'),
    canMoney() ? sb.from('payslips').select('*').eq('month', ym) : none,
    canMoney() ? sb.from('payslip_items').select('*').eq('month', ym) : none,
    isOwnerR() ? sb.from('worker_bank').select('*') : none,
    sb.from('code_log').select('*').order('at', { ascending: false }).limit(300),
    sb.from('documents').select('*').order('created_at', { ascending: false }),
    isMgr() ? sb.from('audit').select('*').order('at', { ascending: false }).limit(300) : none,
    sb.from('jobs').select('*').gte('day', lo).lt('day', hi).order('created_at', { ascending: false }),
    sb.from('custody').select('*').order('given_day', { ascending: false }),
    sb.from('fuel').select('*').gte('day', lo).lt('day', hi).order('day', { ascending: false }),
    sb.from('warnings').select('*').order('day', { ascending: false }).limit(1000),
    sb.from('violations').select('*').order('at', { ascending: false }).limit(1000),
    sb.from('accidents').select('*').order('at', { ascending: false }).limit(500),
    sb.rpc('maint_status'),
    sb.from('maint_plans').select('*').order('id'),
    sb.from('maint_log').select('*').order('day', { ascending: false }).limit(1000)
  ]);
  const bad = qs.find(q => q.error); if (bad) toast('خطأ في التحميل: ' + errMsg(bad.error) + (/relation|column|function/i.test(errMsg(bad.error)) ? ' — شغّل ملف التحديث fix2.sql' : ''), true);
  const k = ['st', 'codes', 'projects', 'equipment', 'shifts', 'wins', 'att', 'stops', 'excuses', 'leaves', 'advs', 'msgs', 'staff', 'invites', 'slips', 'items', 'bank', 'log', 'docs', 'audit', 'jobs', 'custody', 'fuel', 'warns', 'viols', 'accs', 'mstat', 'mplans', 'mlog'];
  const D = {}; k.forEach((x, i) => D[x] = qs[i].data || []);
  S.st = D.st && !Array.isArray(D.st) ? D.st : S.st;
  const sc = supScope();
  if (sc) { D.codes = D.codes.filter(c => !c.project_id || sc.includes(c.project_id)); const ok = new Set(D.codes.map(c => c.code)); ['att', 'stops', 'excuses', 'leaves', 'msgs', 'custody', 'warns', 'fuel', 'accs'].forEach(x => D[x] = D[x].filter(r => ok.has(r.code))); D.jobs = D.jobs.filter(j => ok.has(j.code) || ok.has(j.tech_code) || D.codes.some(c => c.is_tech && c.code === j.tech_code)); }
  if (A.ym !== ym && A.data) return; // انتقلت لشهر ثاني أثناء التحميل: لا تكتب بيانات الشهر القديم فوق الجديد
  A.data = D;
  // سندات الاستلام: تتحدث مع كل تحميل (عشان يبان توقيع العامل بدون ما تغيّر الشهر)
  if (typeof P !== 'undefined' && P.ym === ym && !P.busy) payLoad(true, true).then(() => ['pay', 'org', 'slips'].includes(A.tab) && A.ym === ym && aRender(true));
}
const D_ = () => A.data;
const cOf = code => D_().codes.find(c => c.code === code) || {};
const cName = code => cOf(code).name || code;
const pName = id => (D_().projects.find(p => p.id === id) || {}).name || '—';
const eqOf = id => D_().equipment.find(e => e.id === id);
const activeCodes = () => D_().codes.filter(c => c.status === 'active');
const attOf = (code, ds) => D_().att.find(a => a.code === code && a.day === ds);
const ctxFor = c => ({ jobsDays: c.open_shift ? (D_().jobs || []).filter(j => j.tech_code === c.code && j.arrive_at).map(j => rDate(j.arrive_at)) : [], att: D_().att.filter(a => a.code === c.code), stops: D_().stops.filter(s => s.code === c.code), excuses: D_().excuses.filter(e => e.code === c.code), leaves: D_().leaves.filter(l => l.code === c.code), items: D_().items.filter(i => i.code === c.code), advs: D_().advs.filter(a => a.code === c.code), shifts: D_().shifts, wins: D_().wins, slip: D_().slips.find(s => s.code === c.code), warns: (D_().warns || []).filter(w => w.code === c.code) });
const payOf = (c, ym = A.ym) => payCalc(c, ym, ctxFor(c));
const thumb = (p, cls = 'th') => mediaTag(p, cls);

const AIC = {
  roll: '<path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1zm1 2v1h4V4h-4zm5.3 6.3-4.3 4.3-2.3-2.3-1.4 1.4 3.7 3.7 5.7-5.7-1.4-1.4z"/>',
  today: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  alerts: '<path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6m-2 15a2 2 0 0 0 4 0z"/>',
  workers: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 9a7 7 0 0 1 14 0zm15-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6m1 2c2.8.5 4 2.9 4 7h-4c0-3-1-5.2-2.6-6.5.8-.3 1.7-.5 2.6-.5"/>',
  trucks: '<path d="M2 6h11v9H2zm11 3h4l4 4v2h-8zM6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4m11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4"/>',
  field: '<path d="M12 2 2 21h20zm0 6 1 7h-2zm0 9a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4"/>',
  exc: '<path d="M5 3h10l4 4v14H5zm9 1v4h4M8 12h8v2H8zm0 4h6v2H8z"/>',
  slips: '<path d="M3 6h18v12H3zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M6 9v6"/>',
  reports: '<path d="M4 20V10h3v10zm6.5 0V4h3v16zM17 20v-7h3v7z"/>',
  archive: '<path d="M3 4h18v4H3zm1 5h16v11H4zm5 3v2h6v-2z"/>',
  msgs: '<path d="M4 4h16v12H8l-4 4z"/>',
  proj: '<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7m0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5"/>',
  set: '<path d="m19.4 13 .1-1-.1-1 2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3h-4l-.3 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11l-.1 1 .1 1-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1L11 21h4l.3-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7"/>',
  audit: '<path d="M12 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-2-5l-2 2h6V3l-2.3 2.3A9 9 0 0 0 12 3m-1 4v6l5 3 1-1.6-4-2.4V7z"/>',
  owner: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5zm-1 14-4-4 1.4-1.4 2.6 2.6 5.6-5.6L18 9z"/>',
  more: '<path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/>',
  pay: '<path d="M3 6h18v12H3zm2 2v8h14V8zm7 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M6 10h2v4H6zm10 0h2v4h-2z"/>',
  org: '<path d="M3 5a1 1 0 0 1 1-1h6l2 2h8a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zm4 5v2h10v-2zm0 4v2h7v-2z"/>'
};
// عمال المشروع (غير الفاضية) على نفس نوع الشفت وليسوا عليه
const shiftTargets = (pid, kind, sid) => D_().codes.filter(c => c.status !== 'free' && c.project_id === pid && (c.shift || 'day') === kind && c.shift_id !== sid);
const aic = k => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${AIC[k] || AIC.more}</svg>`;
function aRender(silent) {
  document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  const al = alerts().filter(x => !alSeen()[alKey(x)]);
  const pendExc = D_().excuses.filter(e => e.decision === 'pending').length;
  const all = [['today', 'الرئيسية'], ['alerts', 'التنبيهات', al.length], ['workers', 'العمال'], ['roll', 'تحضير اليوم'], ['field', 'الميدان', fieldBadge()], ['trucks', 'المعدات'], ['exc', 'الأعذار', pendExc], ['slips', 'التماشيط'], ['pay', 'الرواتب والسندات'], ['org', 'أرشيف المؤسسة'], ['reports', 'التقارير'], ['archive', 'الأرشيف'], ['msgs', 'الرسائل والسلف'], ['proj', 'المشاريع والشفتات'], ['set', 'الإعدادات'], ['audit', 'سجل التعديلات'], ['staffmon', 'متابعة الإدارة'], ['owner', 'مدد (خاص)']];
  const allow = { owner: all.map(x => x[0]), exec: all.map(x => x[0]).filter(x => x !== 'owner' && x !== 'staffmon' && x !== 'roll'), supervisor: ['today', 'alerts', 'roll', 'trucks', 'workers', 'exc', 'field', 'archive', 'reports', 'msgs'], accountant: ['today', 'slips', 'pay', 'org', 'reports', 'exc', 'field', 'archive', 'msgs'] }[role()] || ['today'];
  const tabs = all.filter(x => allow.includes(x[0]));
  if (A.tab !== 'more' && !allow.includes(A.tab)) A.tab = allow[0];
  const primK = (role() === 'accountant' ? ['today', 'slips', 'exc', 'field'] : ['today', 'alerts', 'workers', 'field']).filter(k => allow.includes(k));
  const prim = primK.map(k => tabs.find(x => x[0] === k)), rest = tabs.filter(x => !primK.includes(x[0]));
  const restBadge = rest.reduce((n, x) => n + (x[2] || 0), 0);
  const cur = tabs.find(x => x[0] === A.tab);
  const sub = A.view || A.slip;
  const body = A.view ? aManage(A.view) : A.slip ? aSlip(A.slip) : A.tab === 'more' ? aMore(rest) : ({ today: () => (typeof rollCard === 'function' ? rollCard() : '') + aToday(), roll: aRoll, alerts: () => aAlerts(al), trucks: aTrucks, workers: aWorkers, exc: aExc, slips: aSlips, reports: () => aReports() + aReportsField(), field: aField, archive: aArchive, pay: aPay, org: aOrg, msgs: aMsgs, proj: aProj, set: aSet, audit: aAudit, staffmon: aStaffMon, owner: aOwner }[A.tab])();
  const y = window.scrollY;
  const moreOn = A.tab === 'more' || !primK.includes(A.tab);
  app().innerHTML = `<div class="adm">${brandStripe()}
    <header class="ahead">${sub ? `<button class="icb" data-back aria-label="رجوع"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 5 16 12l-7 7-1.4-1.4L13.2 12 7.6 6.4z"/></svg></button>` : ''}
      <div class="brand">${sub ? '' : ICON.logo}<div><b>${esc(sub ? (A.view ? cName(A.view) : 'التمشيط') : A.tab === 'more' ? 'المزيد' : cur ? cur[1] : '')}</b><small>${esc(st().company || 'تحضير')} · ${esc(S.me.name || S.me.email)}</small></div></div>
      <button class="icb" id="rf" aria-label="تحديث"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 1 0 22 12h-2a8 8 0 1 1-8-8"/></svg></button></header>
    <main class="abody ${silent ? '' : 'fade'}">${body}</main>
    <nav class="bnav">${prim.map(([k, l, n]) => `<button data-t="${k}" class="${A.tab === k && !sub ? 'on' : ''}">${aic(k)}<span>${l}</span>${n ? `<b class="dot">${n > 99 ? '99+' : n}</b>` : ''}</button>`).join('')}
      <button data-t="more" class="${moreOn && !sub ? 'on' : ''}">${aic('more')}<span>${moreOn && cur && A.tab !== 'more' ? cur[1] : 'المزيد'}</span>${restBadge ? `<b class="dot">${restBadge}</b>` : ''}</button></nav></div>`;
  if (silent) window.scrollTo(0, y);
  $('#rf').onclick = async () => { await aLoad(); aRender(true); toast('تم التحديث'); };
  app().querySelectorAll('[data-back]').forEach(b => b.onclick = () => history.back());
  const lo = $('#lo'); if (lo) lo.onclick = logout;
  app().querySelectorAll('[data-t]').forEach(b => b.onclick = () => { A.tab = b.dataset.t; A.smUid = null; A.view = null; A.slip = null; aRender(); window.scrollTo(0, 0); });
  app().querySelectorAll('[data-w]').forEach(b => b.onclick = () => { A.view = b.dataset.w; A.slip = null; A.sec = 'data'; aRender(); window.scrollTo(0, 0); });
  app().querySelectorAll('[data-s]').forEach(b => b.onclick = () => { A.slip = b.dataset.s; A.view = null; aRender(); window.scrollTo(0, 0); });
  app().querySelectorAll('img[data-zoom]').forEach(b => b.onclick = () => { const s = sheet(`<img class="zoom" src="${b.src}" alt=""><div class="row2"><button class="btn dark" data-dl="${esc(b.dataset.path || '')}">⬇ تحميل</button><button class="btn" id="zx">إغلاق</button></div>`, 'rtl'); s.q('#zx').onclick = s.close; });
  const busy = async (b, f) => { if (b.classList.contains('busy')) return; b.classList.add('busy'); try { await f(); } finally { b.classList.remove('busy'); } };
  app().querySelectorAll('[data-a]').forEach(b => b.onclick = e => busy(b, () => aAct(b.dataset.a, b.dataset, b, e)));
  app().querySelectorAll('form.itemf').forEach(f => {   // إضافات التمشيط: الساعات تنحسب بسعر الساعة
    const byH = k => k === 'hours' || k === 'ot';
    const calc = () => { const hr = f.k.value === 'ot' ? +f.dataset.ot : +f.dataset.hr; if (byH(f.k.value) && hr && +f.h.value) f.a.value = r2(hr * +f.h.value); };
    const upd = () => { const k = f.k.value; f.h.hidden = !byH(k); f.querySelector('.ifm').hidden = !['hours', 'ot', 'rest', 'other'].includes(k); f.h.required = byH(k);
      f.r.placeholder = k === 'hours' ? 'ملاحظة (مثل: نقص ساعات وسامحناه)' : k === 'ot' ? 'ملاحظة (مثل: شغل إضافي يوم الجمعة)' : k === 'rest' ? 'ملاحظة (اختياري)' : k === 'other' ? 'اكتب وش هذي الإضافة' : k[0] === 'c' ? 'ملاحظة (اختياري)' : 'السبب'; calc(); };
    f.k.onchange = upd; f.h.oninput = calc; upd();
  });
  app().querySelectorAll('form[data-f]').forEach(f => f.onsubmit = e => { e.preventDefault(); const sb2 = f.querySelector('.btn:not([type=button])') || f; busy(sb2, () => aAct(f.dataset.f, f.dataset, f, e)); });
  app().querySelectorAll('[data-ch]').forEach(i => i.onchange = async () => { A[i.dataset.ch] = i.value; if (['ym', 'day', 'wend'].includes(i.dataset.ch)) await aLoad(); aRender(true); });
  app().querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.alk) alHide(b.dataset.alk); aGo(b.dataset.go); });
  app().querySelectorAll('[data-alh]').forEach(b => b.onclick = () => { alHide(b.dataset.alh); toast('انشال التنبيه ✓'); aRender(true); });
  signMedia(app()); aFlash();
}
function aMore(rest) {
  return `<div class="tiles">${rest.map(([k, l, n]) => `<button data-t="${k}" class="tile">${aic(k)}<span>${l}</span>${n ? `<b class="dot">${n}</b>` : ''}</button>`).join('')}</div>
    <section class="card me"><div class="sp"><span><b>${esc(S.me.name || '')}</b><small class="mut" dir="ltr"> ${esc(S.me.email || '')}</small><br><span class="tag">${ROLE_AR[role()] || ''}</span></span><button class="ghost red" id="lo">تسجيل خروج</button></div></section>`;
}
function monthSel() {
  const o = []; for (let i = 0; i < 12; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); o.push(rYM(d)); }
  return `<select data-ch="ym" class="auto">${o.map(x => `<option ${x === A.ym ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
}
const projSel = (ch = 'proj') => `<select data-ch="${ch}" class="auto"><option value="">كل المشاريع</option>${D_().projects.map(p => `<option value="${p.id}" ${String(A[ch]) === String(p.id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
const shiftDayOf = (c, sh) => sh.kind === 'night' && rHour() < 12 && A.day === rDate() ? addDays(A.day, -1) : A.day;

/* ---------- اليوم ---------- */
function aToday() {
  const D = D_(), list = activeCodes().filter(c => !A.proj || String(c.project_id) === String(A.proj));
  const cnt = { on: 0, stop: 0, done: 0, abs: 0, leave: 0, none: 0, open: 0 };
  const cards = list.map(c => {
    const sh = shiftOf(c, D.shifts), ds = shiftDayOf(c, sh), a = attOf(c.code, ds), p = D.projects.find(p => p.id === (a?.project_id || c.project_id));
    const stops = D.stops.filter(s => s.code === c.code && s.day === ds), open = stops.find(s => !s.ended_at), ex = D.excuses.find(e => e.code === c.code && e.day === ds), lv = leaveOn(D.leaves.filter(l => l.code === c.code), ds);
    let stt, k;
    if (lv) { stt = '<span class="tag blue">🌴 إجازة</span>'; k = 'leave'; }
    else if (!a && c.open_shift) { const nj = (D.jobs || []).filter(j => j.tech_code === c.code && j.arrive_at && rDate(j.arrive_at) === ds).length; stt = `<span class="tag blue">○ دوام مفتوح${nj ? ` · ${nj} شغلة اليوم` : ''}</span>`; k = 'open'; }
    else if (!a) { if (ex) { stt = `<span class="tag red">${ex.kind === 'sick' ? '🩺 مريض' : '✕ غائب بعذر'}</span>`; k = 'abs'; } else { stt = isFri(ds) ? '<span class="tag">☆ جمعة</span>' : '<span class="tag red">لم يسجل</span>'; k = 'none'; } }
    else if (!a.out_at) { stt = open ? '<span class="tag amber">⏸ متوقف</span>' : '<span class="tag green">● على رأس العمل</span>'; k = open ? 'stop' : 'on'; }
    else { stt = `<span class="tag">أنهى · ${hT(netMs(a, sh, D.stops))}</span>`; k = 'done'; }
    cnt[k]++;
    const far = a && a.in_dist != null && p && a.in_dist > (p.radius_m || 300);
    const lateMin = a?.in_at && !c.open_shift ? Math.round((new Date(a.in_at) - at(ds, sh.start)) / 6e4) : 0;
    const ended = a && !c.open_shift && !a.out_at && Date.now() > +shiftEnd(ds, sh) + 2 * H;
    const bad = a?.checklist ? Object.entries(a.checklist).filter(x => x[1] === 'bad').map(x => L.ar.ci[x[0]] || x[0]) : [];
    return `<div class="wcard k-${k}" data-hl="w-${c.code}">
      <div class="wtop"><div class="ph2">${thumb(a?.in_photo)}${a?.out_photo ? thumb(a.out_photo) : ''}</div>
        <div class="grow"><button class="lnk" data-w="${c.code}">${esc(c.name || c.code)}</button>
          <small class="mut">${esc(a?.equipment_id || c.equipment_id || 'بدون معدة')} · ${esc(p?.name || '—')} · ${esc(sh.name)} ${fTT(sh.start)}</small>
          <small>${a?.in_at ? 'بداية ' + fT(a.in_at) : ''}${lateMin > st().late_grace ? ` <span class="red">(تأخر ${lateMin} د)</span>` : ''}${a?.out_at ? ' · نهاية ' + fT(a.out_at) : ''}</small>
          ${a?.meter_in != null ? `<small>🔢 عداد ${a.meter_in}${a.meter_out != null ? ' → ' + a.meter_out + ` (${r2(a.meter_out - a.meter_in)})` : ''}</small>` : ''}
          ${a ? `<small>${a.in_dist != null ? `📍 <span class="${far ? 'red b' : ''}">${a.in_dist} م${far ? ' — خارج نطاق المشروع' : ''}</span>` : '<span class="red">📍 بدون موقع</span>'}</small>` : ''}
        </div><div class="end">${stt}</div></div>
      ${stops.map(s => `<div class="sline">⛔ ${esc(L.ar.r[s.reason] || s.reason)} ${fT(s.started_at)}–${s.ended_at ? fT(s.ended_at) : '…'} ${s.note ? '· ' + esc(s.note) : ''} ${s.media_path ? thumb(s.media_path, 'th sm') : ''} ${s.voice_path ? `<audio controls preload="none" data-path="${esc(s.voice_path)}"></audio>` : ''}</div>`).join('')}
      ${bad.length ? `<div class="sline"><b class="red">🔍 فحص المعدة ${esc(a.equipment_id || '')} — فيه مشكلة في: ${esc(bad.join('، '))}</b>${a.chk_media ? ' ' + Object.values(a.chk_media).map(m => thumb(m, 'th sm')).join('') : ''} ${(() => { const j = (D.jobs || []).find(j => j.code === c.code && j.day === a.day && /^فحص المعدة/.test(j.note || '')); return j ? `<button class="ghost xs" data-go="job|${j.id}">🔧 انرسل للبنشري (${{ open: 'ينتظر', taken: 'استلمه ' + esc(j.tech_name || ''), done: 'انتهى', cancelled: 'ملغي' }[j.status] || j.status}) ←</button>` : `<button class="ghost xs" data-a="jobFromChk" data-c="${c.code}" data-e="${esc(a.equipment_id || '')}" data-n="${esc(bad.join('، '))}">🔧 أرسل للبنشري</button>`; })()}</div>` : ''}
      ${ex ? `<div class="sline">📝 ${esc(ex.text || '')} ${ex.voice_path ? `<audio controls preload="none" data-path="${esc(ex.voice_path)}"></audio>` : ''} ${excTag(ex)}</div>` : ''}
      ${a?.ot_claim ? `<div class="sline">🌙 العامل سجل أوفر تايم${a.ot_reason ? ` — <b>السبب:</b> ${esc(a.ot_reason)}` : ''} ${a.ot_status === 'approved' ? `<span class="tag green">معتمد</span>${isMgr() ? `<button class="ghost xs" data-a="undo" data-k="ot" data-id="${a.id}">↺ تراجع</button>` : ''}` : a.ot_status === 'rejected' ? `<span class="tag red">مرفوض</span>${isMgr() ? `<button class="ghost xs" data-a="undo" data-k="ot" data-id="${a.id}">↺ تراجع</button>` : ''}` : otWindowFor(D.wins, a.project_id, ds) ? '<span class="tag green">ضمن الأوفر تايم المعتمد</span>' : isMgr() ? `<button class="btn green xs" data-a="ot" data-id="${a.id}" data-v="approved">اعتماد</button> <button class="btn red xs" data-a="ot" data-id="${a.id}" data-v="rejected">رفض</button>` : '<span class="tag amber">بانتظار الاعتماد</span>'}</div>` : ''}
      <div class="acts">
        ${a?.in_photo && a.photo_ok == null ? `<button class="ghost xs" data-a="photo" data-id="${a.id}" data-v="1">✓ الصورة مطابقة</button><button class="ghost xs red" data-a="photo" data-id="${a.id}" data-v="0">✗ غير مطابقة</button>` : a?.photo_ok != null ? `<span class="tag ${a.photo_ok ? 'green' : 'red'}">${a.photo_ok ? '✓ الصورة مطابقة' : 'صورة مرفوضة'}</span><button class="ghost xs" data-a="undo" data-k="photo" data-id="${a.id}">↺ تراجع</button>` : a?.photo_ok === false ? '<span class="tag red">صورة مرفوضة</span>' : ''}
        ${ended ? `<button class="ghost xs" data-a="closeShift" data-id="${a.id}" data-c="${c.code}" data-d="${ds}">⏹ إغلاق حسب الجدول</button>` : ''}
        
      </div></div>`;
  }).join('');
  return `${aPushCard()}${aArriveCard()}<div class="sp"><h2>الحضور</h2><div class="hr"><input type="date" data-ch="day" value="${A.day}" class="auto">${projSel()}</div></div>
    <div class="kpis k6"><div><small>على رأس العمل</small><b class="green">${cnt.on}</b></div><div><small>متوقف</small><b class="amber">${cnt.stop}</b></div><div><small>أنهى</small><b>${cnt.done}</b></div><div><small>غائب</small><b class="red">${cnt.abs}</b></div><div><small>إجازة</small><b>${cnt.leave}</b></div><div><small>لم يسجل</small><b class="red">${cnt.none}</b></div></div>
    ${cards || '<p class="mut">لا يوجد عمال. عيّن رموزاً من تبويب «العمال».</p>'}`;
}
const excTag = e => e.decision === 'pending' ? '<span class="tag amber">عذر بانتظار القرار</span>' : e.decision === 'reject' ? '<span class="tag red">العذر مرفوض</span>' : e.forgiven_at ? `<span class="tag red">رُفض</span> <span class="tag green">ثم سومح: ${{ hours: 'حسب ساعاته', full: 'يوم كامل', p75: '75%', half: 'نصف يوم', custom: money(e.amount) }[e.decision] || ''}</span>` : `<span class="tag green">احتُسب ${{ hours: 'حسب ساعاته', full: 'يوم كامل', p75: '75%', half: 'نصف يوم', custom: money(e.amount) }[e.decision] || ''}</span>`;

/* ---------- التنبيهات ---------- */
function alerts() {
  const D = D_(), out = []; if (!D) return out;
  const ds = rDate(), s = st();
  activeCodes().forEach(c => {
    const sh = shiftOf(c, D.shifts), sday = sh.kind === 'night' && rHour() < 12 ? addDays(ds, -1) : ds, a = attOf(c.code, sday);
    const lv = leaveOn(D.leaves.filter(l => l.code === c.code), sday);
    if (!c.open_shift && !lv && !a && !isFri(sday) && Date.now() > +at(sday, sh.start) + s.late_grace * 6e4 && !D.excuses.some(e => e.code === c.code && e.day === sday)) out.push(['late', `${c.name} لم يسجل بداية الدوام (متأخر أكثر من ${s.late_grace} دقيقة)`, c.code, `day|${c.code}|${sday}`]);
    D.att.filter(x => x.code === c.code && x.day >= addDays(rDate(), -2) && /خارج وقت التسجيل/.test(x.note || '')).forEach(x => out.push(['late', `${c.name}: ${x.note} (${x.day})`, c.code, `day|${c.code}|${x.day}`]));
    D.att.filter(x => !c.open_shift && x.code === c.code && x.in_at && !x.out_at && Date.now() > +shiftEnd(x.day, shiftOf(c, D.shifts)) + 2 * H).forEach(x => out.push(['forgot', `${c.name}: دوام منسي يوم ${x.day} (لم يسجل النهاية)`, c.code, `day|${c.code}|${x.day}`]));
    const p = D.projects.find(p => p.id === a?.project_id);
    if (a && a.in_dist != null && p && a.in_dist > (p.radius_m || 300)) out.push(['far', `${c.name} سجل خارج نطاق المشروع (${a.in_dist} م)`, c.code, `day|${c.code}|${a.day}`]);
    if (!c.name_en) out.push(['doc', `${c.name}: الاسم بالإنجليزي غير مسجل (التمشيط يطلع بالعربي)`, c.code, `w|${c.code}|data`]);
    if (a && a.in_at && a.in_lat == null) out.push(['far', `${c.name} سجل الحضور بدون موقع (الـGPS مقفل أو ما سمح للتطبيق)`, c.code, `day|${c.code}|${a.day}`]);
    [['iqama_exp', 'الإقامة'], ['license_exp', 'الرخصة'], ['driver_card_exp', 'بطاقة السائق']].forEach(([k, l]) => { const t_ = expTier(c[k]); if (t_) out.push(['doc', `${l} — ${c.name}: ${t_}`, c.code, `w|${c.code}|data|docs`]); });
    if (c.contract_end) { const n = daysTo(c.contract_end); if (n <= 60 && n > -60) out.push(['doc', `عقد العمل — ${c.name}: ${n < 0 ? `انتهى من ${-n} يوم (${c.contract_end})` : `ينتهي خلال ${n} يوم (${c.contract_end})`}`, c.code, `w|${c.code}|data`]); }
    if (c.sponsored && c.start_date) { const yrs = Math.floor(daysTo(c.start_date) / -365); if (yrs >= 1 && !D.leaves.some(l => l.code === c.code && l.kind === 'annual' && l.from_day >= addDays(c.start_date, yrs * 365 - 30))) { const due = addDays(c.start_date, yrs * 365); if (daysTo(due) <= 0 && daysTo(due) > -60) out.push(['leave', `${c.name}: استحق إجازة سنوية (${due})`, c.code, `w|${c.code}|leaves`]); } }
  });
  D.equipment.forEach(e => [['istimara_exp', 'الاستمارة'], ['insurance_exp', 'التأمين'], ['inspection_exp', 'الفحص الدوري'], ['opcard_exp', 'كرت التشغيل (بطاقة التشغيل)']].forEach(([k, l]) => { const t_ = expTier(e[k]); if (t_) out.push(['doc', `${l} — ${e.id}: ${t_}`, null, `eq|${e.id}`]); }));
  D.excuses.filter(e => e.decision === 'pending').forEach(e => out.push(['exc', `عذر ${cName(e.code)} يوم ${e.day} بانتظار القرار`, e.code, `exc|${e.id}`]));
  D.excuses.filter(e => e.kind === 'sick' && !e.report_path).forEach(e => out.push(['med', `${cName(e.code)}: تقرير طبي ناقص (${e.day})`, e.code, `exc|${e.id}`]));
  D.att.filter(a => a.ot_claim && !a.ot_status && !otWindowFor(D.wins, a.project_id, a.day)).forEach(a => out.push(['ot', `${cName(a.code)}: أوفر تايم بدون اعتماد (${a.day})${a.ot_reason ? ' — ' + a.ot_reason : ''}`, a.code, `day|${a.code}|${a.day}`]));
  (D.warns || []).filter(w => w.obj_at && !w.obj_reply && w.status !== 'cancelled').forEach(w => out.push(['exc', `${cName(w.code)}: تظلّم من جزاء ${w.day} بانتظار ردكم`, w.code, `warn|${w.id}`]));
  // اختلاف العداد: بداية اليوم أقل من نهاية آخر دوام على نفس المعدة
  const byEq = {}; D.att.filter(a => a.equipment_id && a.meter_in != null).sort((a, b) => a.in_at < b.in_at ? -1 : 1).forEach(a => { const prev = byEq[a.equipment_id]; if (prev && prev.meter_out != null && Math.abs(a.meter_in - prev.meter_out) > 1) out.push(['meter', `عداد ${a.equipment_id}: بداية ${cName(a.code)} (${a.meter_in}) لا تطابق نهاية ${cName(prev.code)} (${prev.meter_out}) — ${a.day}`, a.code, `day|${a.code}|${a.day}`]); byEq[a.equipment_id] = a; });
  D.stops.filter(s => ['brk', 'flat'].includes(s.reason) && s.day >= addDays(ds, -2)).forEach(s => out.push(['brk', `بلاغ ${L.ar.r[s.reason]}: ${cName(s.code)} — ${s.day} ${fT(s.started_at)}`, s.code, `day|${s.code}|${s.day}`]));
  D.att.filter(a => a.checklist && Object.values(a.checklist).includes('bad') && a.day >= addDays(ds, -1)).forEach(a => out.push(['brk', `فحص المعدة ${a.equipment_id || ''} (${cName(a.code)}): ${Object.entries(a.checklist).filter(x => x[1] === 'bad').map(x => L.ar.ci[x[0]] || x[0]).join('، ')}`, a.code, `day|${a.code}|${a.day}`]));
  D.leaves.filter(l => l.status === 'requested').forEach(l => out.push(['leave', `${cName(l.code)} طلب إجازة سنوية من ${l.from_day}`, l.code, `w|${l.code}|leaves`]));
  if (canMoney()) { const pa = D.advs.filter(a => a.status === 'requested').length; if (pa) out.push(['adv', `${pa} طلب سلفة بانتظار الموافقة`, null, 'msgs']); }
  alertsField(out);
  const um = D.msgs.filter(m => !m.from_staff && !m.read_at).length; if (um) out.push(['msg', `${um} رسالة جديدة من العمال`, null, 'msgs']);
  // نهاية الشهر: تذكير للإدارة تبدأ تجهّز (آخر ٥ أيام) — وأول ٥ أيام: الشهر اللي فات لسه ما انقفل
  if (isMgr() || canMoney()) {
    const ym = rYM(), dm = daysIn(ym), dd = +rDate().slice(8, 10), left = dm - dd;
    if (left <= 4) out.push(['month', `باقي ${left === 0 ? 'اليوم' : left + ' أيام'} على نهاية ${ym}: ابدأ التجهيز — قرارات الأعذار والأوفر تايم، مراجعة التماشيط والإضافات، الرواتب والسلف، الأقساط، والإقامات اللي تخلص`, null, 'slips|' + ym]);
    if (dd <= 5) out.push(['month', `شهر ${addDays(ym + '-01', -1).slice(0, 7)} خلص: راجع التماشيط واعتمدها، وجهّز الرواتب وسندات الاستلام`, null, 'slips|' + addDays(ym + '-01', -1).slice(0, 7)]);
  }
  return out;
}
/* التنبيه اللي انحل أو اطّلعت عليه يختفي:
   - اللي ينحل في التطبيق (عذر انقرر، حادث انقفل…) يختفي لحاله
   - «✓ تم» يخفيه يدوياً، وتنبيهات الاطلاع (تأخير، خارج النطاق، عداد، بلاغ) تختفي أول ما تضغط «متابعة» */
const AL_INFO = ['late', 'far', 'meter', 'brk'];
const alKey = x => x[0] + '|' + (x[3] || '') + '|' + (['msg', 'adv'].includes(x[0]) ? x[1] : String(x[1]).replace(/[\d٠-٩]+/g, '#'));
function alSeen() { try { return JSON.parse(localStorage.getItem('tz-alseen') || '{}'); } catch (e) { return {}; } }
function alHide(k) {
  const m = alSeen(), old = Date.now() - 60 * 864e5; m[k] = Date.now();
  for (const x in m) if (m[x] < old) delete m[x];
  localStorage.setItem('tz-alseen', JSON.stringify(m));
}
/* تنبيه الوثائق: منتهية، أو باقي شهر، أو باقي ٣ شهور، أو باقي ٦ شهور */
function expTier(d) {
  if (!d) return null; const n = daysTo(d);
  if (n < 0) return `منتهية من ${-n} يوم`;
  if (n <= 30) return `تنتهي خلال ${n} يوم (${d})`;
  if (n > 60 && n <= 90) return `باقي عليها ٣ شهور تقريباً (${d})`;
  if (n > 150 && n <= 180) return `باقي عليها ٦ شهور تقريباً (${d})`;
  return null;
}
/* «متابعة» من التنبيه: يفتح الشي نفسه ويلوّنه */
async function aGo(go) {
  const [t, a, b, h] = go.split('|');
  A.view = null; A.slip = null; A.smUid = null;
  if (t === 'day') { A.tab = 'today'; A.proj = ''; if (A.day !== b) { A.day = b; await aLoad(); } A.hl = 'w-' + a; }
  else if (t === 'w') { A.view = a; A.sec = b || 'data'; A.hl = h || 'sec'; }
  else if (t === 'exc') { A.tab = 'exc'; A.excF = 'all'; A.hl = 'exc-' + a; }
  else if (t === 'warn') { A.tab = 'field'; A.fsec = 'warns'; A.hl = 'warn-' + a; }
  else if (t === 'job') { A.tab = 'field'; A.fsec = 'jobs'; A.hl = 'job-' + a; }
  else if (t === 'acc') { A.tab = 'field'; A.fsec = 'accs'; A.hl = 'acc-' + a; }
  else if (t === 'viol') { A.tab = 'field'; A.fsec = 'viols'; A.hl = 'viol-' + a; }
  else if (t === 'care') { A.tab = 'field'; A.fsec = 'care'; A.careK = 'wash'; A.careF = ''; A.hl = 'care-' + a; }
  else if (t === 'maint') { A.tab = 'trucks'; A.tsec = 'maint'; A.hl = 'm-' + a; }
  else if (t === 'eq') { A.tab = 'trucks'; A.tsec = 'drivers'; A.hl = 'eq-' + a; }
  else if (t === 'msgs') { A.tab = 'msgs'; }
  else if (t === 'slips') { A.tab = 'slips'; if (a && A.ym !== a) { A.ym = a; await aLoad(); } }
  aRender(); window.scrollTo(0, 0);
  if (t === 'eq') setTimeout(() => aAct('eqEdit', { id: a }), 350);
}
function aFlash() {
  if (!A.hl) return; const k = A.hl; A.hl = null;
  const el = k === 'sec' ? app().querySelector('[data-a=sec]')?.parentElement?.nextElementSibling : app().querySelector(`[data-hl="${CSS.escape(k)}"]`);
  if (!el) return toast('هذا الشي ما عاد موجود أو انحل', true);
  setTimeout(() => { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2600); }, 80);
}
const DOC_AR = { iqama: 'إقامة', license: 'رخصة', driver_card: 'بطاقة سائق', medical: 'تقرير طبي', other: 'أخرى' };
const DOC_EXP = { iqama: 'iqama_exp', license: 'license_exp', driver_card: 'driver_card_exp' };
async function docRemove(id) {
  const x = D_().docs.find(z => z.id === id);
  const r = await sb.from('documents').delete().eq('id', id).select();
  if (r.error) return /policy|permission|violates/i.test(errMsg(r.error)) ? 'شغّل التحديث رقم 19 في Supabase أولاً' : friendly(r.error);
  if (!r.data?.length) return 'ما انحذفت. شغّل التحديث رقم 19 في Supabase أولاً';
  if (x?.path) sb.storage.from('media').remove([x.path]).then(() => {}, () => {});   // الملف نفسه (للرئيس فقط، وإذا ما انحذف ما يضر)
  return null;
}
function aAlerts(al) {
  const ic = { job: '🔧', acc: '🚨', viol: '🚦', oil: '🛢', late: '⏰', forgot: '⏳', far: '📍', doc: '📄', exc: '📝', med: '🩺', ot: '🌙', meter: '🔢', brk: '🔧', leave: '🌴', adv: '💵', msg: '💬', month: '🗓' };
  const ttl = { job: 'طلبات البنشري', acc: 'حوادث', viol: 'مخالفات', oil: 'صيانة', late: 'التأخير', forgot: 'دوام منسي', far: 'خارج النطاق', doc: 'وثائق', exc: 'أعذار', med: 'تقارير طبية', ot: 'أوفر تايم', meter: 'العداد', brk: 'أعطال', leave: 'إجازات', adv: 'سلف', msg: 'رسائل', month: 'نهاية الشهر' };
  const g = {}; al.forEach(x => (g[x[0]] = g[x[0]] || []).push(x));
  return `<h2>التنبيهات</h2><p class="mut sm">اللي ينحل يختفي لحاله. واللي شفته أو حليته اضغط عليه «✓ تم». وتنبيهات التأخير والموقع والعداد والبلاغات تختفي أول ما تفتحها.</p>${isStaffW() ? orphBox() : ''}${Object.keys(g).map(k => `<section class="card"><h3>${ic[k]} ${ttl[k]} (${g[k].length})</h3>${g[k].map(x => { const [t, m, c, go] = x, key = alKey(x); return `<div class="li"><span>${esc(m)}</span><span class="alact">${go ? `<button class="btn xs" data-go="${esc(go)}"${AL_INFO.includes(t) ? ` data-alk="${esc(key)}"` : ''}>متابعة ←</button>` : ''}${c ? `<button class="ghost xs" data-w="${c}">${go ? 'ملف العامل' : 'متابعة ←'}</button>` : ''}<button class="ghost xs" data-alh="${esc(key)}" title="انحلت أو شفتها">✓ تم</button></span></div>`; }).join('')}</section>`).join('') || '<p class="mut">لا توجد تنبيهات 👍</p>'}`;
}

/* ---------- المعدات (شاغر / ممتلئ) ---------- */
const isCar = e => e && e.cat === 'car';
// سيارات المؤسسة الميدانية (الوانيت، الجمس…): كل شي ينسجل عليها مثل القلاب
function aCars(cars) {
  const D = D_(), dd = (e, k) => e[k] ? (daysTo(e[k]) < 0 ? `<span class="tag red">منتهية</span>` : daysTo(e[k]) <= 30 ? `<span class="tag amber">${daysTo(e[k])} يوم</span>` : `<small class="mut">${e[k]}</small>`) : '<small class="amber">ما انسجلت</small>';
  const card = e => {
    const ws = activeCodes().filter(c => c.equipment_id === e.id);
    return `<div class="truck ${e.status === 'broken' ? 'broken' : ''}" data-hl="eq-${esc(e.id)}">
      <div class="sp"><b>🚗 ${esc(e.id)}</b>${e.status === 'broken' ? '<span class="tag red">معطلة</span>' : '<span class="tag green">شغّالة</span>'}</div>
      <small class="mut">${esc(e.holder || 'حدد مستخدمها من «تعديل»')}${e.plate ? ' · لوحة ' + esc(e.plate) : ''}</small>
      ${ws.length ? `<div class="slot">مع: ${ws.map(w => `<button class="lnk" data-w="${w.code}">${esc(w.name)}</button>`).join('، ')}</div>` : ''}
      <div class="li"><span>الاستمارة</span>${dd(e, 'istimara_exp')}</div><div class="li"><span>التأمين</span>${dd(e, 'insurance_exp')}</div><div class="li"><span>الفحص الدوري</span>${dd(e, 'inspection_exp')}</div>
      ${e.broken_note ? `<small class="red">${esc(e.broken_note)}</small>` : ''}
      <div class="acts"><button class="ghost xs" data-a="eqEdit" data-id="${esc(e.id)}">تعديل</button><button class="ghost xs ${e.status === 'broken' ? '' : 'red'}" data-a="eqBroken" data-id="${esc(e.id)}">${e.status === 'broken' ? '✓ تم الإصلاح' : '🔧 بلاغ عطل'}</button></div>
      <div class="acts"><button class="ghost xs" data-a="fsecGo" data-v="fuel">⛽ بنزين</button><button class="ghost xs" data-a="tsec" data-v="maint">🛠 صيانة</button><button class="ghost xs" data-a="fsecGo" data-v="accs">🚨 حادث</button><button class="ghost xs" data-a="fsecGo" data-v="viols">🚦 مخالفة</button></div></div>`;
  };
  return `<section class="card" data-hl="cars"><h3>🚗 سيارات المؤسسة الميدانية</h3>
    <p class="mut sm">سيارات تشتغل للمؤسسة (مو قلابات). ينسجل عليها كل شي: الأعطال والصيانة والبنزين والحوادث والمخالفات، وتنبيه قبل انتهاء الاستمارة والتأمين والفحص.</p>
    <div class="trucks">${cars.map(card).join('') || '<p class="mut">ما فيه سيارات. شغّل التحديث 29 أو أضفها من تحت.</p>'}</div>
    <form data-f="carAdd" class="send wrap"><input name="eid" placeholder="اسم السيارة (مثل: وانيت 1380)" required><input name="pl" placeholder="رقم اللوحة"><input name="h" placeholder="مين يستخدمها"><button class="btn">إضافة سيارة</button></form></section>`;
}
function eqDrivers(id) { const cs = activeCodes().filter(c => c.equipment_id === id); return { day: cs.find(c => c.shift !== 'night'), night: cs.find(c => c.shift === 'night') }; }
function aTrucks() {
  const tseg = `<div class="seg wide"><button data-a="tsec" data-v="drivers" class="${A.tsec !== 'maint' ? 'on' : ''}">🚚 السائقين</button><button data-a="tsec" data-v="maint" class="${A.tsec === 'maint' ? 'on' : ''}">🛠 الصيانة${maintBadge() ? ` <b class="dot">${maintBadge()}</b>` : ''}</button></div>`;
  if (A.tsec === 'maint') return '<h2>المعدات</h2>' + tseg + aMaint();
  const D = D_(); let full = 0, half = 0, empty = 0;
  const cars = D.equipment.filter(isCar);
  const cards = D.equipment.filter(e => !isCar(e)).map(e => {
    const d = eqDrivers(e.id), n = (d.day ? 1 : 0) + (d.night ? 1 : 0); n === 2 ? full++ : n === 1 ? half++ : empty++;
    const slot = (w, l) => w ? `<div class="slot">${l}: <button class="lnk" data-w="${w.code}">${esc(w.name)}</button> <small class="mut">${esc(pName(w.project_id))}</small></div>` : `<div class="slot free">${l}: <b>شاغر</b></div>`;
    return `<div class="truck ${e.status === 'broken' ? 'broken' : n === 0 ? 'empty' : n === 2 ? 'full' : ''}" data-hl="eq-${esc(e.id)}">
      <div class="sp"><b dir="ltr">${ICON.truck} ${esc(e.id)}</b>${e.status === 'broken' ? '<span class="tag red">معطلة</span>' : n === 2 ? '<span class="tag">ممتلئ</span>' : n === 0 ? '<span class="tag green">شاغرة</span>' : '<span class="tag amber">فيها شفت شاغر</span>'}</div>
      <small class="mut">${esc(e.kind || '')} ${e.plate ? '· لوحة ' + esc(e.plate) : ''} · ${esc(pName(e.project_id))}</small>
      ${slot(d.day, '☀ نهار')}${slot(d.night, '🌙 ليل')}
      ${e.broken_note ? `<small class="red">${esc(e.broken_note)}</small>` : ''}${truckField(e)}
      <div class="acts"><button class="ghost xs" data-a="eqEdit" data-id="${esc(e.id)}">تعديل</button><button class="ghost xs ${e.status === 'broken' ? '' : 'red'}" data-a="eqBroken" data-id="${esc(e.id)}">${e.status === 'broken' ? '✓ تم الإصلاح' : '🔧 تعليم كمعطلة'}</button></div></div>`;
  }).join('');
  return `<h2>المعدات</h2>${tseg}<div class="kpis"><div><small>ممتلئ (نهار + ليل)</small><b>${full}</b></div><div><small>فيها شفت شاغر</small><b class="green">${half}</b></div><div><small>شاغرة تماماً</small><b class="amber">${empty}</b></div></div>
    <p class="mut sm">كل معدة لها سائق نهار وسائق ليل كحد أقصى. التعيين من صفحة العامل ← «التعيين».</p>
    <div class="trucks">${cards || '<p class="mut">أضف المعدات</p>'}</div>
    <form data-f="eqAdd" class="card send wrap"><input name="eid" placeholder="رقم المعدة" required><input name="pl" placeholder="رقم اللوحة"><input name="k" placeholder="النوع (قلاب…)"><button class="btn">إضافة معدة</button></form>
    ${aCars(cars)}`;
}

/* ---------- العمال ---------- */
function aWorkers() {
  const D = D_(), f = A.filter, n = s => D.codes.filter(c => c.status === s).length;
  const list = D.codes.filter(c => f === 'all' || c.status === f).filter(c => !A.proj || String(c.project_id) === String(A.proj));
  const stl = { active: 'مفعّل', free: 'متاح', locked: 'موقوف', cancelled: 'ملغى' };
  return `<div class="sp"><h2>العمال والأكواد</h2>${projSel()}</div>
    <div class="seg wide">${[['active', 'مفعّل ' + n('active')], ['free', 'أكواد متاحة ' + n('free')], ['locked', 'موقوف ' + n('locked')], ['cancelled', 'ملغى ' + n('cancelled')], ['all', 'الكل']].map(([k, l]) => `<button data-a="filter" data-v="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="codes">${list.map(c => { const sh = shiftOf(c, D.shifts), lv = leaveOn(D.leaves.filter(l => l.code === c.code), rDate()); return `<button class="code s-${c.status}" data-w="${c.code}"><b>${esc(c.name || 'غير معيّن')}</b><small dir="ltr">#${c.code}${c.login && c.login !== c.code ? ' · دخول ' + c.login : ''}</small><small>${stl[c.status]}${lv ? ' · 🌴 إجازة' : ''}${c.status === 'active' ? (c.user_id ? ' · مربوط بجوال' : ' · لم يدخل بعد') : ''}</small>${c.status !== 'free' ? `<small class="mut">${esc(pName(c.project_id))} · ${esc(sh.name)} · ${esc(c.equipment_id || 'بدون معدة')}</small>` : ''}</button>`; }).join('') || '<p class="mut">لا يوجد</p>'}</div>
    <button class="btn dark wide" data-hl="tsall" data-a="tsBlankAll">📄 تماشيط فاضية للطباعة (كل العمال بملف واحد)</button>
    ${isMgr() ? '<button class="ghost" data-a="addCodes">إنشاء 10 أكواد إضافية</button>' : ''}
    ${isMgr() ? `<section class="card"><h3>نقل مجموعة عمال لمشروع آخر</h3><form data-f="bulkMove" class="send wrap"><select name="from"><option value="">من مشروع…</option>${D.projects.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><select name="to"><option value="">إلى مشروع…</option>${D.projects.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><button class="btn">نقل الكل</button></form></section>` : ''}`;
}

function aManage(code) {
  const D = D_(), c = D.codes.find(x => x.code === code); if (!c) { A.view = null; return aToday(); }
  const secs = [['data', 'البيانات والوثائق'], ['assign', 'المشروع والمعدة'], ['leaves', 'الإجازات'], ['code', 'الكود والجهاز'], ['month', 'دوام الشهر'], ['file', 'الملف الكامل'], ['field', 'العهد والإنذارات'], ['stop', 'إنهاء العمل والمخالصة']];
  const docs = D.docs.filter(d => d.code === code);
  const firstPh = D.att.filter(a => a.code === code && a.in_photo).sort((a, b) => a.day < b.day ? -1 : 1)[0];
  let body = '';
  const ro = isMgr() || role() === 'supervisor' ? '' : 'disabled';
  if (A.sec === 'data') {
    const v = k => esc(c[k] ?? '');
    body = `<form id="cf2" class="card frm">
      <label>الاسم<input name="name" value="${v('name')}" ${ro}></label><label>الاسم بالإنجليزي<input name="name_en" value="${v('name_en')}" dir="ltr" ${ro}></label>
      <label>رقم الهوية/الإقامة<input name="iqama_no" value="${v('iqama_no')}" dir="ltr" inputmode="numeric" ${ro}></label><label>الجوال<input name="phone" value="${v('phone')}" dir="ltr" ${ro}></label>
      <label>الجنسية<input name="nationality" value="${v('nationality')}" ${ro}></label><label>المهنة<input name="profession" value="${v('profession')}" ${ro}></label>
      <label>انتهاء الإقامة<input name="iqama_exp" type="date" value="${v('iqama_exp')}" ${ro}></label><label>انتهاء الرخصة<input name="license_exp" type="date" value="${v('license_exp')}" ${ro}></label><label>انتهاء بطاقة السائق<input name="driver_card_exp" type="date" value="${v('driver_card_exp')}" ${ro}></label>
      <label>بداية عقد العمل<input name="contract_start" type="date" value="${v('contract_start')}" ${ro}></label><label>نهاية عقد العمل<input name="contract_end" type="date" value="${v('contract_end')}" ${ro}></label>
      <label>لغة التطبيق<select name="lang" ${ro}>${[['ar', 'عربي'], ['en', 'English'], ['ur', 'اردو'], ['ps', 'پښتو']].map(([k, l]) => `<option value="${k}" ${c.lang === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>الكفالة<select name="sponsored" ${ro}><option value="true" ${c.sponsored ? 'selected' : ''}>على الكفالة</option><option value="false" ${!c.sponsored ? 'selected' : ''}>خارج الكفالة</option></select></label>
      ${canMoney() ? `<label>الراتب الشهري<input name="salary" type="number" value="${v('salary')}" dir="ltr" ${isMgr() ? '' : 'disabled'}></label>` : ''}
      <label>البنشري (يستقبل طلبات الصيانة)<select name="is_tech" ${ro}><option value="false">لا</option><option value="true" ${c.is_tech ? 'selected' : ''}>نعم — بنشري</option></select></label>
      <label data-hl="openshift">الدوام<select name="open_shift" ${ro}><option value="false">بوقت محدد (حسب الوردية)</option><option value="true" ${c.open_shift ? 'selected' : ''}>مفتوح — يسجّل أي وقت (راتب شهري ثابت)</option></select></label>
      <label>أول يوم عمل فعلي<input name="start_date" type="date" value="${v('start_date')}" ${isMgr() ? '' : 'disabled'}></label>
      ${ro ? '' : '<button type="button" class="btn" data-a="saveData" data-c="' + code + '">حفظ البيانات</button>'}</form>
      <section class="card" data-hl="docs"><div class="sp"><h3>أرشيف الوثائق</h3>${ro ? '' : `<button class="ghost xs" data-a="docAdd" data-c="${code}">+ إضافة وثيقة</button>`}</div>
      <div class="docs">${docs.map(d => `<div class="docc">${thumb(d.path, 'docimg')}<small><b>${DOC_AR[d.kind] || d.kind}</b>${d.expiry ? ` · <span class="${daysTo(d.expiry) < 0 ? 'red' : ''}">${daysTo(d.expiry) < 0 ? 'انتهت' : 'تنتهي'} ${d.expiry}</span>` : ''}<br>أُضيفت ${rDate(d.created_at)}</small>
        ${ro ? '' : `<div class="acts"><button class="ghost xs" data-a="docAdd" data-c="${code}" data-k="${d.kind}" data-old="${d.id}">↻ استبدال</button><button class="ghost xs red" data-a="docDel" data-id="${d.id}">🗑 حذف</button></div>`}</div>`).join('') || '<p class="mut">لا توجد وثائق</p>'}</div>
      ${ro ? '' : '<p class="hint">إذا انتهت وثيقة (مثلاً الإقامة) اضغط «استبدال» وارفع الجديدة، والقديمة تنحذف تلقائياً. أو احذفها بزر «حذف».</p>'}</section>`;
  } else if (A.sec === 'assign') {
    const sh = shiftOf(c, D.shifts), pShifts = D.shifts.filter(s => s.project_id === c.project_id && s.active);
    body = `<section class="card frm" id="asg">
      <label>المشروع<select id="ap"><option value="">—</option>${D.projects.map(p => `<option value="${p.id}" ${c.project_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>الشفت<select id="as">${pShifts.map(s => `<option value="${s.id}" ${c.shift_id === s.id ? 'selected' : ''}>${esc(s.name)} (${t5(s.start_t)}–${t5(s.end_t)})</option>`).join('')}<option value="d:day" ${!c.shift_id && c.shift !== 'night' ? 'selected' : ''}>نهاري (الافتراضي)</option><option value="d:night" ${!c.shift_id && c.shift === 'night' ? 'selected' : ''}>ليلي (الافتراضي)</option></select></label>
      <label>المعدة<select id="ae"><option value="">بدون معدة</option>${D.equipment.map(e => { const d = eqDrivers(e.id); return `<option value="${esc(e.id)}" ${c.equipment_id === e.id ? 'selected' : ''}>${esc(e.id)}${e.plate ? ' · ' + esc(e.plate) : ''} — نهار: ${d.day ? esc(d.day.name) : 'شاغر'} / ليل: ${d.night ? esc(d.night.name) : 'شاغر'}${e.status === 'broken' ? ' (معطلة)' : ''}</option>`; }).join('')}</select></label>
      <button class="btn" data-a="saveAssign" data-c="${code}">حفظ التعيين</button>
      <p class="hint">الشفت الحالي: ${esc(sh.name)} من ${fTT(sh.start)} إلى ${fTT(sh.end)} · آخر وقت للتسجيل ${fTT(sh.last_in)}${sh.bf ? ` · استراحة ${fTT(sh.bf)}–${fTT(sh.bt)}` : ''}</p></section>
      <section class="card"><h3>تحويل لمعدة أخرى اليوم فقط</h3><p class="mut sm">مثلاً معدته معطلة ويسوق معدة سائق مريض. الساعات تُسجل على المعدة اللي اشتغل عليها.</p>
      ${c.temp_day === rDate() ? `<p class="tag green">محوّل اليوم إلى ${esc(c.temp_equipment)}</p>` : ''}
      <div class="send"><select id="te">${D.equipment.map(e => `<option ${c.temp_equipment === e.id ? 'selected' : ''}>${esc(e.id)}</option>`).join('')}</select><button class="btn" data-a="tempEq" data-c="${code}">تحويل اليوم</button>${c.temp_day === rDate() ? `<button class="ghost" data-a="tempEqOff" data-c="${code}">إلغاء</button>` : ''}</div>
</section>`;
  } else if (A.sec === 'leaves') {
    const lv = D.leaves.filter(l => l.code === code);
    const ann = c.start_date ? addDays(c.start_date, 365 * Math.max(1, Math.ceil(-daysTo(c.start_date) / 365))) : null;
    body = `<section class="card">${c.sponsored && ann ? `<p class="hint">🌴 موعد استحقاق الإجازة السنوية القادمة: <b>${ann}</b> (شهر بعد كل سنة من بداية العمل ${c.start_date})</p>` : ''}
      ${lv.map(l => `<div class="li"><span>${{ annual: 'سنوية', paid: 'مدفوعة', unpaid: 'بدون راتب' }[l.kind]} · ${l.from_day} → ${l.to_day || 'مفتوحة'} ${l.prev_equipment ? '· كانت معدته ' + esc(l.prev_equipment) : ''} ${l.note ? '· ' + esc(l.note) : ''}</span>
        <span>${{ requested: '<span class="tag amber">طلب</span>', approved: '<span class="tag green">معتمدة</span>', rejected: '<span class="tag red">مرفوضة</span>', ended: '<span class="tag">انتهت</span>' }[l.status]}
        ${l.status === 'requested' ? `<button class="btn green xs" data-a="leaveSt" data-id="${l.id}" data-v="approved">اعتماد</button><button class="btn red xs" data-a="leaveSt" data-id="${l.id}" data-v="rejected">رفض</button>` : ''}
        ${l.status === 'approved' ? `<button class="ghost xs" data-a="leaveEnd" data-id="${l.id}" data-c="${code}">انتهت (رجع)</button>` : ''}</span></div>`).join('') || '<p class="mut">لا توجد إجازات</p>'}</section>
      <form data-f="leaveAdd" data-c="${code}" class="card frm"><h3>إضافة إجازة</h3>
        <label>النوع<select name="k"><option value="annual">سنوية (مدفوعة)</option><option value="paid">مدفوعة</option><option value="unpaid">بدون راتب</option></select></label>
        <label>من<input type="date" name="f" required value="${rDate()}"></label><label>إلى<input type="date" name="t"></label><label>ملاحظة<input name="n"></label>
        <button class="btn">حفظ الإجازة</button><p class="hint">الإجازة لا تُحسب غياباً ولا تنقص التقييم. الإجازة السنوية تخلّي المعدة شاغرة.</p></form>`;
  } else if (A.sec === 'code') {
    body = `<section class="card center"><small class="mut">كود الدخول (يُرسل للعامل)</small><div class="bigcode" dir="ltr">${esc(c.login || c.code)}</div>
      <small class="mut">رقم الأرشيف الدائم: ${c.code} · ${c.user_id ? '📱 مربوط بجوال' : 'لم يدخل من أي جوال'}</small>
      ${c.status === 'active' ? `<button class="btn green" data-a="share" data-c="${code}">📤 إرسال الكود للعامل (واتساب)</button>` : ''}</section>
      ${isMgr() ? `<section class="card"><h3>التحكم</h3><div class="acts">
        ${c.status === 'free' ? `<button class="btn" data-a="status" data-c="${code}" data-v="active">تفعيل الكود</button>` : ''}
        ${c.status === 'active' ? `<button class="btn amber" data-a="status" data-c="${code}" data-v="locked">🔒 قفل مؤقت</button>` : ''}
        ${c.status === 'locked' ? `<button class="btn green" data-a="status" data-c="${code}" data-v="active">🔓 فتح</button>` : ''}
        ${c.status !== 'cancelled' && c.status !== 'free' ? `<button class="btn dark" data-a="newLogin" data-c="${code}">🔄 كود جديد / فك ربط الجوال</button>` : ''}
        ${c.status !== 'cancelled' ? `<button class="btn red" data-a="cancelCode" data-c="${code}">✕ إلغاء نهائي</button>` : '<span class="tag red">ملغى نهائياً</span>'}
      </div><p class="hint">«قفل مؤقت»: العامل وقف عن العمل فترة (يرجع بـ«فتح» على نفس الكود).<br>«كود جديد»: يوقف الكود القديم فوراً ويفك ربط الجوال القديم (إذا غيّر العامل جواله).<br>«إنهاء العمل والمخالصة» (من القائمة فوق): الكود يتقفل لحاله، ويقدر العامل يدخل بس عشان يوقّع المخالصة. لو رجع يشتغل عندكم بعدين: «فتح» على نفس الكود وأرشيفه كامل معه — ما يحتاج كود جديد. الكود الجديد للعامل الجديد بس.<br>البيانات والأرشيف تبقى كما هي في كل الحالات.</p></section>` : ''}
      <section class="card"><h3>سجل الكود</h3>${D.log.filter(l => l.code === code).map(l => `<div class="li sm"><span>${esc({ 'free→active': 'تفعيل', 'active→locked': 'قفل', 'locked→active': 'فتح', login_linked: 'ربط جوال', rename: 'تغيير اسم', new_login: 'كود جديد', 'active→cancelled': 'إلغاء نهائي', 'locked→cancelled': 'إلغاء نهائي' }[l.action] || l.action)} ${esc(l.detail || '')}</span><small class="mut">${rDate(l.at)} ${fT(l.at)}</small></div>`).join('') || '—'}</section>`;
  } else if (A.sec === 'month') {
    const p = payOf(c), money_ = canMoney();
    body = `<div class="sp"><h3>دوام الشهر</h3>${monthSel()}</div>
      <div class="kpis"><div><small>أيام العمل</small><b>${p.present}</b></div><div><small>الساعات</small><b>${Math.round(hNum(p.ms))}</b></div><div><small>التقييم</small><b>${p.grade}</b><i>${p.pct}%</i></div></div>
      ${money_ ? `<button class="btn" data-s="${code}">فتح التمشيط</button>` : ''}
      <button class="ghost wide" data-hl="tsblank" data-a="tsBlank" data-c="${code}">📄 تمشيط فاضي للطباعة (نفس اللي يوصل العامل)</button>
      <section class="card">${dayTable(c, p, money_)}</section>`;
  } else if (A.sec === 'file') { body = aWorkerFile(c);
  } else if (A.sec === 'field') { body = aWorkerField(c) + (typeof dmgFor === 'function' ? dmgFor('code', c.code) : '');
  } else if (A.sec === 'stop') {
    body = isMgr() ? `<section class="card">${c.stop_date ? `<p>موقوف عن العمل من <b>${c.stop_date}</b> — ${esc(c.stop_reason || '')}</p>
      <form data-f="reinstate" data-c="${code}" class="send wrap"><label>تاريخ المباشرة الجديدة<input type="date" name="d" value="${rDate()}" required></label><button class="btn green">إعادة للعمل</button></form>${finalBox(c)}`
      : `<form data-f="stopWork" data-c="${code}" class="frm"><label>آخر يوم عمل<input type="date" name="d" value="${rDate()}" required></label><label>السبب<input name="r" required></label><button class="btn red">إيقاف عن العمل</button></form><p class="hint">الإيقاف يقفل الكود ويخلي المعدة شاغرة، والأرشيف يبقى. بعد الإيقاف يطلع لك زر «تصفية آخر راتب» عشان ترسل للعامل المخالصة يوقّع عليها.</p>`}</section>` : '<p class="mut">للرئيس والمدير التنفيذي فقط</p>';
  }
  return `<button class="ghost sm" data-a="back">→ رجوع</button>
    <section class="card prof">${thumb(firstPh?.in_photo, 'av')}<div><h2>${esc(c.name || 'غير معيّن')}</h2><small class="mut" dir="ltr">#${c.code}</small>
      <small class="mut">${esc(c.equipment_id || 'بدون معدة')} · ${esc(pName(c.project_id))} · ${esc(shiftOf(c, D.shifts).name)} · ${c.sponsored ? 'على الكفالة' : 'خارج الكفالة'}${c.start_date ? ' · بدأ ' + c.start_date : ''}</small></div></section>
    <div class="seg wide">${secs.map(([k, l]) => `<button data-a="sec" data-v="${k}" class="${A.sec === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
}
function dayTable(c, p, showMoney) {
  const D = D_();
  return `<div class="tsw"><table class="tbl"><tr><th>التاريخ</th><th>اليوم</th><th>الدوام</th><th>المعدة</th><th>الساعات</th><th>أوفر تايم</th>${showMoney ? '<th>المستحق</th>' : ''}<th>العذر</th><th></th></tr>
    ${p.days.filter(d => d.kind !== 'na' || d.a).map(d => `<tr class="k-${d.kind}"><td>${d.icon} ${d.ds.slice(5)}</td><td>${new Date(d.ds + 'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'short' })}</td>
      <td>${d.a?.in_at ? fT(d.a.in_at) + '–' + (d.a.out_at ? fT(d.a.out_at) : '…') : d.lv ? 'إجازة' : d.open ? '<small class="mut">دوام مفتوح</small>' : ''}${d.late ? ` <small class="red">تأخر ${d.late}د</small>` : ''}</td><td>${esc(d.a?.equipment_id || '')}</td>
      <td>${d.h ? hNum(d.h) : ''}</td><td>${d.ot ? hNum(d.ot) + (d.otOk === false ? ' ⏳' : '') : d.otUnclaimed ? `<small class="mut">${hNum(d.otUnclaimed)} غير مسجل</small>` : ''}</td>
      ${showMoney ? `<td>${d.kind === 'na' || d.kind === 'pre' || d.kind === 'today' ? '' : money(d.amt + d.otAmt)}</td>` : ''}
      <td>${d.e ? excTag(d.e) + (d.e.decision === 'reject' && !d.e.forgiven_at && isOwnerR() ? ` <button class="ghost xs green" data-a="forgive" data-id="${d.e.id}">🤝 مسامحة</button>` : '') : ''}</td><td>${role() !== 'accountant' ? `<button class="ghost xs" data-a="editDay" data-c="${c.code}" data-d="${d.ds}">تعديل</button>` : ''}</td></tr>`).join('')}</table></div>`;
}

/* ---------- الأعذار ---------- */
function aExc() {
  const D = D_(), f = A.excF;
  const list = D.excuses.filter(e => f === 'all' || (f === 'pending' ? e.decision === 'pending' : e.decision !== 'pending')).sort((a, b) => a.day < b.day ? 1 : -1);
  const card = e => {
    const c = cOf(e.code), p = payCalc(c, e.day.slice(0, 7), ctxFor(c)), d = p.days.find(x => x.ds === e.day) || {};
    const reg = Math.min(d.h || 0, st().std_hours * H), hours = hNum(reg), rejAmt = e.kind === 'short' ? r2(hours * p.hourly) : 0;
    const opts = [...(e.kind === 'short' ? [['hours', `حسب ساعاته (${hT(reg)})`, r2(hNum(reg) * p.hourly)]] : []), ['full', 'يوم كامل', p.daily], ['p75', '75%', r2(p.daily * .75)], ['half', 'نصف يوم', r2(p.daily / 2)]];
    return `<div class="card sm" data-hl="exc-${e.id}"><div class="sp"><b><button class="lnk" data-w="${e.code}">${esc(c.name)}</button> — ${e.day}</b>${excTag(e)}</div>
      <small class="mut">${{ short: `يوم ناقص: ${hT(d.h || 0)} من ${st().std_hours} ساعات`, absent: 'غياب', sick: '🩺 مرض' }[e.kind] || ''}</small>
      ${e.text ? `<p class="bigtext2">${esc(e.text)}</p>` : ''}${e.voice_path ? `<audio controls preload="none" data-path="${esc(e.voice_path)}"></audio>` : ''}
      ${e.kind === 'sick' ? (e.report_path ? `<div>التقرير الطبي: ${thumb(e.report_path)}</div>` : '<p class="red">🩺 التقرير الطبي لم يُرفق بعد</p>') : ''}
      ${e.note ? `<p class="note">ملاحظة القرار: ${esc(e.note)}</p>` : ''}${e.forgiven_at ? `<p class="note">🤝 مسامحة بعد الرفض (${rDate(e.forgiven_at)}): ${esc(e.forgive_note || '')}</p>` : ''}${e.proof_path ? thumb(e.proof_path) : ''}
      ${isMgr() ? (e.decision === 'pending' ? `<div class="dec"><input id="en${e.id}" placeholder="ملاحظة (اختياري)">
        <div class="decb">${opts.map(([k, l, v]) => `<button class="btn green xs" data-a="decide" data-id="${e.id}" data-v="${k}">${l}<br><b>${money(v)}</b></button>`).join('')}
        <button class="btn xs" data-a="decide" data-id="${e.id}" data-v="custom">مبلغ آخر</button><button class="btn red xs" data-a="decide" data-id="${e.id}" data-v="reject">رفض العذر<br><b>${money(rejAmt)}</b></button></div>
        <button class="ghost xs" data-a="excProof" data-id="${e.id}">📎 صورة إثبات (اختياري)</button></div>` : `<div class="row3"><button class="ghost xs" data-a="undecide" data-id="${e.id}">إلغاء القرار</button>${e.decision === 'reject' && isOwnerR() ? `<button class="btn green xs" data-a="forgive" data-id="${e.id}">🤝 مسامحة</button>` : ''}</div>`) : '<p class="mut sm">للاطلاع فقط — القرار للرئيس والمدير التنفيذي</p>'}</div>`;
  };
  return `<h2>الأعذار</h2><div class="seg wide">${[['pending', 'بانتظار القرار'], ['done', 'تم القرار'], ['all', 'الكل']].map(([k, l]) => `<button data-a="excF" data-v="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="mut sm">كل زر مكتوب عليه المبلغ اللي ينحسب للعامل عن هذا اليوم. «حسب ساعاته» يحسب له الساعات اللي اشتغلها بالضبط بدون ما ينكتب العذر مرفوض، و«رفض العذر» نفس المبلغ بس ينسجل إن العذر مرفوض.</p>${list.map(card).join('') || '<p class="mut">لا يوجد</p>'}`;
}

/* طريقة استلام الراتب: كاش (ما يطلع شي) أو تحويل (رقم الحساب واسم البنك — يشوفها ويعدلها الرئيس بس) */
function payHowBox(c) {
  const D = D_(), m = c.pay_method || (c.sponsored === false ? 'cash' : 'bank'), b = (D.bank || []).find(x => x.code === c.code) || {}, own = isOwnerR();
  return `<div class="payhow" data-hl="payhow"><p class="b">طريقة استلام الراتب</p>
    <div class="seg wide">${[['cash', '💵 كاش'], ['bank', '🏦 تحويل']].map(([k, l]) => `<button type="button" data-ph="${k}" class="${m === k ? 'on' : ''}">${l}</button>`).join('')}</div><input type="hidden" name="pm" value="${m}">
    <div class="phbank" ${m === 'bank' ? '' : 'hidden'}>${own ? `<div class="row2"><label>رقم الحساب (أو الآيبان)<input name="biban" value="${esc(b.iban || '')}" dir="ltr" inputmode="text" autocomplete="off"></label><label>اسم البنك<input name="bname" value="${esc(b.bank || '')}" list="banksl" placeholder="مثل: الراجحي"></label></div>
      <datalist id="banksl">${['الراجحي', 'الأهلي', 'الرياض', 'الإنماء', 'البلاد', 'الجزيرة', 'ساب', 'العربي الوطني', 'الفرنسي', 'stc bank'].map(x => `<option value="${x}">`).join('')}</datalist>` : '<p class="mut sm">رقم الحساب يشوفه ويعدّله الرئيس بس.</p>'}</div></div>`;
}
async function payHowSave(c, el) {
  const m = el.pm.value, out = [];
  if (m !== (c.pay_method || '')) out.push(sb.from('codes').update({ pay_method: m }).eq('code', c.code));
  if (m === 'bank' && isOwnerR() && el.biban) {
    const iban = toLatin(el.biban.value).replace(/\s+/g, '').toUpperCase(), bank = el.bname.value.trim();
    const b = (D_().bank || []).find(x => x.code === c.code) || {};
    if (iban && !/^[A-Z0-9]{6,34}$/.test(iban)) { toast('رقم الحساب: أرقام وحروف إنجليزية بس', true); return false; }
    if (iban !== (b.iban || '') || bank !== (b.bank || '')) out.push(sb.from('worker_bank').upsert({ code: c.code, iban: iban || null, bank: bank || null }));
  }
  for (const r of await Promise.all(out)) if (r.error) { toast(friendly(r.error), true); return false; }
  return true;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ph]'); if (!b) return; const box = b.closest('.payhow');
  box.querySelectorAll('[data-ph]').forEach(x => x.classList.toggle('on', x === b)); box.querySelector('[name=pm]').value = b.dataset.ph; box.querySelector('.phbank').hidden = b.dataset.ph !== 'bank'; });

/* ---------- التماشيط ---------- */
function aSlips() {
  const D = D_(), f = A.slipFilter;
  const rows = D.codes.filter(c => c.status !== 'free' && c.start_date && c.start_date <= A.ym + '-31').map(c => ({ c, p: payOf(c), s: D.slips.find(x => x.code === c.code) }));
  const list = rows.filter(r => f === 'all' || (f === 'approved' ? r.s?.status === 'approved' : r.s?.status !== 'approved'));
  const total = list.reduce((n, r) => n + r.p.final, 0);
  return `<div class="sp"><h2>التماشيط</h2>${monthSel()}</div>
    ${A.ym === rYM() ? '<div class="bar warn">الشهر لم يكتمل بعد — الأرقام حتى اليوم.</div>' : ''}
    <div class="seg wide">${[['all', 'الكل'], ['draft', 'غير معتمد'], ['approved', 'معتمد']].map(([k, l]) => `<button data-a="slipF" data-v="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="kpis"><div><small>عدد العمال</small><b>${list.length}</b></div><div><small>مجموع المبالغ النهائية</small><b>${money(total)}</b></div><div><small>معتمد</small><b>${rows.filter(r => r.s?.status === 'approved').length}/${rows.length}</b></div></div>
    <div class="codes">${list.map(({ c, p, s }) => `<button class="code ${s?.status === 'approved' ? 's-active' : ''}" data-s="${c.code}"><b>${esc(c.name)}</b><small>${s?.appr_days ?? p.present} يوم · ${s?.appr_hours ?? Math.round(hNum(p.ms))} ساعة · ${p.grade}${s?.appr_days != null || s?.appr_hours != null ? ' ✍' : ''}</small><small>النظام: ${money(p.system)}</small><small><b>النهائي: ${money(p.final)}</b> ${s?.status === 'approved' ? '✅ معتمد' : '⏳ غير معتمد'}</small></button>`).join('') || '<p class="mut">لا يوجد</p>'}</div>
    ${isMgr() && A.ym < rYM() ? (() => { const ready = rows.filter(r => r.s?.status !== 'approved' && !r.p.pend).length, pend = rows.filter(r => r.s?.status !== 'approved' && r.p.pend).length;
      return ready ? `<button class="btn" data-a="slipApproveAll">✓ اعتماد كل التماشيط الجاهزة (${ready})</button>${pend ? `<p class="mut sm">${pend} تمشيط فيه عذر بانتظار القرار — قرّر العذر أول ثم يعتمد.</p>` : ''}` : ''; })() : ''}
    <button class="btn green" data-a="csvSlips">تنزيل ملف الرواتب (Excel)</button>
    <button class="ghost wide" data-hl="tsall2" data-a="tsBlankAll">📄 تماشيط فاضية للطباعة (كل العمال بملف واحد)</button>`;
}
// أنواع بنود التمشيط اللي تضيفها الإدارة من الإعدادات (التحديث 24)
const itemTypes = () => Array.isArray(st().item_types) ? st().item_types.filter(t => t && t.n) : [];
const itemLabel = i => i.sub === 'ot' ? '🌙 أوفر تايم' : i.sub && i.sub.startsWith('c:') ? (i.kind === 'bonus' ? '＋ ' : '− ') + esc(i.sub.slice(2)) : i.sub ? { hours: '⏱ ساعات مضافة', rest: '📅 راتب متبقي', other: '➕ إضافة' }[i.sub] || '➕ إضافة' : { bonus: '🎁 مكافأة', deduction: '➖ خصم', advance: '💵 سلفة' }[i.kind];
// المشاريع اللي اشتغل فيها العامل خلال الشهر، ومتى انتقل من مشروع لمشروع
function slipSegs(c, p) {
  tsSplit(c, p);
  const segs = [];
  p.days.forEach(d => {
    if (d.kind === 'na' || d.kind === 'pre') return;
    let g = segs[segs.length - 1];
    if (!g || g.pj !== d._pj) segs.push(g = { pj: d._pj, from: d.ds, to: d.ds, work: 0, ms: 0, amt: 0 });
    g.to = d.ds; if (d.a?.in_at) g.work++; g.ms += d.h || 0; g.amt += (d.amt || 0) + (d.otAmt || 0);
  });
  return segs;
}
function slipProj(c, p) {
  const segs = slipSegs(c, p); if (!segs.length) return '';
  const dm = ds => +ds.slice(8) + '/' + +ds.slice(5, 7);
  return `<section class="card"><h3>🏗 ${segs.length > 1 ? 'المشاريع خلال الشهر (انتقل بينها)' : 'المشروع'}</h3>${segs.map((g, k) => `${k ? `<p class="sm" style="margin:6px 0"><b>↪ انتقل من «${esc(pName(segs[k - 1].pj) || '—')}» إلى «${esc(pName(g.pj) || '—')}» بتاريخ ${dm(g.from)}</b></p>` : ''}
    <div class="li"><span><b>${esc(pName(g.pj) || 'بدون مشروع')}</b><br><small class="mut">من ${dm(g.from)} إلى ${dm(g.to)} · ${g.work} يوم عمل · ${Math.round(hNum(g.ms))} ساعة</small></span><b>${money(r2(g.amt))}</b></div>`).join('')}</section>`;
}
// سند استلام الراتب داخل التمشيط (للعامل خارج الكفالة)
function slipRcptCard(c, appr) {
  if (c.sponsored !== false || typeof rcOf !== 'function') return '';
  const h = '<section class="card"><h3>📝 سند استلام الراتب</h3>';
  if (c.stop_date) return h + `<p class="mut sm">العامل ترك العمل بتاريخ ${esc(c.stop_date)}. راتبه الأخير ومستحقاته تنرسل في <b>المخالصة</b> من ملفه: «إنهاء العمل والمخالصة».</p></section>`;
  if (!payReady()) return h + '<p class="mut">جاري التحميل…</p></section>';
  const x = rcOf(c.code);
  if (x) return h + `<div class="li"><span>${x.status === 'signed' ? '<span class="tag green">✅ وقّع العامل على الاستلام</span>' : '<span class="tag amber">⏳ انرسل السند، بانتظار توقيعه</span>'} <small class="mut">${money(x.amount)} ريال</small></span><button class="ghost xs" onclick="rcptShow(${x.id})">عرض السند</button></div>${x.status === 'signed' ? `<div class="li"><span>الاستلام (كاش / تحويل)</span><span>${rcptPaidCell(x)}</span></div>` : ''}</section>`;
  if (!appr) return h + '<p class="mut sm">اعتمد التمشيط أول، وبعدها يطلع لك زر إرسال سند الاستلام للعامل.</p></section>';
  return h + (canPayW() ? `<button class="btn green wide" onclick="rcptIssue('${c.code}')">📝 إرسال سند استلام راتب ${A.ym} للعامل</button><p class="hint">يوصله في تطبيقه، يوقّع بإصبعه مع صورة سيلفي، والسند ينحفظ بكليشة المؤسسة. وبعد ما يوقّع وتسلّمه الراتب، سجّل كاش أو تحويل (مع صورة الحساب).</p>` : '<p class="mut sm">لم يُرسل السند بعد.</p>') + '</section>';
}
function aSlip(code) {
  const D = D_(), c = cOf(code), p = payOf(c), s = D.slips.find(x => x.code === code) || {}, items = D.items.filter(i => i.code === code), appr = s.status === 'approved';
  const otMan = r2(items.filter(i => i.sub === 'ot').reduce((n, i) => n + +i.amount, 0));
  return `<button class="ghost sm" data-a="back">→ رجوع</button>
    <div class="sp"><h2>تمشيط ${esc(c.name)} — ${A.ym}</h2>${monthSel()}</div>
    ${slipProj(c, p)}
    <section class="card slip">
      <div class="li"><span>أيام العمل / ناقصة / غياب / إجازة</span><b>${p.present} / ${p.short} / ${p.abs} / ${p.lvDays}</b></div>
      <div class="li"><span>الساعات · التأخير · التقييم</span><b>${Math.round(hNum(p.ms))} س · ${p.late} مرة · ${p.grade} (${p.pct}%)</b></div>
      <div class="li"><span>الأساسي (مجموع الأيام)</span><b>${money(p.base)}</b></div>
      <div class="li"><span>الأوفر تايم المسجّل (${p.otH} س × ${money(p.otr)} ريال)</span><b class="green">+${money(p.otAmt)}</b></div>
      ${otMan ? `<div class="li"><span>أوفر تايم مضاف في البنود</span><b class="green">+${money(otMan)}</b></div>` : ''}
      ${p.settle ? `<div class="li"><span>تسوية الشهر الثابت</span><b>${p.settle > 0 ? '+' : ''}${money(p.settle)}</b></div>` : ''}
      ${p.bonus - otMan > 0.004 ? `<div class="li"><span>الإضافات والمكافآت</span><b class="green">+${money(p.bonus - otMan)}</b></div>` : ''}
      ${p.ded ? `<div class="li"><span>خصومات</span><b class="red">−${money(p.ded)}</b></div>` : ''}
      ${p.adv ? `<div class="li"><span>سلف</span><b class="red">−${money(p.adv)}</b></div>` : ''}
      <div class="li"><span>حساب النظام</span><b>${money(p.system)}</b></div>
      ${s.appr_days != null || s.appr_hours != null ? `<div class="li"><span>المعتمد يدوياً</span><b>${s.appr_days ?? p.present} يوم · ${s.appr_hours ?? Math.round(hNum(p.ms))} ساعة</b></div>` : ''}
      <div class="li tot"><span>المبلغ النهائي</span><b>${money(p.final)} ريال</b></div>
      ${s.final_amount != null ? `<p class="note">مبلغ يدوي — السبب: ${esc(s.final_reason || '')}</p>` : ''}
      ${p.pend ? `<p class="red">⚠ فيه ${p.pend} عذر بانتظار القرار</p>` : ''}
    </section>
    <section class="card"><h3>بنود التمشيط</h3>${items.map(i => `<div class="li"><span>${itemLabel(i)} · <b class="${i.kind === 'bonus' ? 'green' : 'red'}">${i.kind === 'bonus' ? '+' : '−'}${money(i.amount)}</b> · ${esc(i.reason)} ${i.proof_path ? thumb(i.proof_path, 'th sm') : ''}</span>${appr ? '' : `<span><button class="ghost xs" data-a="itemEdit" data-id="${i.id}">تعديل</button> <button class="ghost xs red" data-a="itemDel" data-id="${i.id}">حذف</button></span>`}</div>`).join('') || '<p class="mut">لا توجد بنود</p>'}
      ${appr ? '' : `<form data-f="itemAdd" data-c="${code}" data-hr="${p.hourly || 0}" data-ot="${p.otr || 0}" class="send wrap itemf"><select name="k"><option value="ot">🌙 أوفر تايم (ساعات × ${money(p.otr)})</option><option value="hours">⏱ إضافة ساعات عادية</option><option value="rest">📅 راتب متبقي عن شهر</option><option value="other">➕ إضافة أخرى</option><option value="bonus">🎁 مكافأة</option><option value="deduction">➖ خصم</option><option value="advance">💵 سلفة</option>${itemTypes().map((t, i) => `<option value="c${i}">${t.s > 0 ? '＋' : '−'} ${esc(t.n)}</option>`).join('')}</select><input name="h" type="number" step="0.25" min="0.25" placeholder="كم ساعة" dir="ltr"><label class="chkl ifm">عن شهر <input name="fm" type="month" value="${A.ym}"></label><input name="a" type="number" step="0.01" min="0.01" placeholder="المبلغ" required dir="ltr"><input name="r" placeholder="ملاحظات / السبب"><label class="chkl"><input type="checkbox" name="ph"> صورة إثبات</label><button class="btn">إضافة</button></form>`}</section>
    <section class="card"><h3>المبلغ النهائي والاعتماد</h3>
      ${appr ? `<p>✅ معتمد ${s.approved_at ? 'في ' + rDate(s.approved_at) : ''}</p>${isMgr() ? `<button class="ghost" data-a="slipUnapprove" data-c="${code}">إلغاء الاعتماد</button>` : ''}`
      : `<form data-f="slipSave" data-c="${code}" class="frm"><label>الراتب اللي نعتمده (يدوي — اتركه فاضي لحساب النظام)<input name="fa" type="number" step="0.01" value="${s.final_amount ?? ''}" dir="ltr"></label><label>تبرير المبلغ اليدوي<input name="fr" value="${esc(s.final_reason || '')}"></label>
        <div class="row2" data-hl="apprdh"><label>أيام العمل اللي نعتمدها<input name="ad" type="number" step="0.5" min="0" max="31" value="${s.appr_days ?? ''}" placeholder="${p.present}" dir="ltr"></label><label>ساعات العمل اللي نعتمدها<input name="ah" type="number" step="0.5" min="0" value="${s.appr_hours ?? ''}" placeholder="${Math.round(hNum(p.ms))}" dir="ltr"></label></div>
        <p class="hint">فاضي = حسب النظام (${p.present} يوم · ${Math.round(hNum(p.ms))} ساعة). اللي تكتبه يطلع في ورقة الحساب وكشف الرواتب.</p>
        ${payHowBox(c)}
        <label>تقييم العامل للشهر<select name="rt">${['', 'ممتاز', 'جيد جداً', 'جيد', 'مقبول', 'ضعيف'].map(x => `<option ${(s.rating || p.grade) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <button class="btn" name="go" value="save">حفظ</button><button class="btn green" name="go" value="approve">حفظ واعتماد التمشيط</button></form>`}
      <div class="row2"><button class="btn" data-a="slipDoc" data-c="${code}">📄 التمشيط بالكليشة (PDF · وورد · صورة)</button><button class="ghost" data-a="slipPrint" data-c="${code}">🖨 ورقة الحساب</button></div>
      <button class="ghost wide" style="margin-top:8px" data-a="slipForm" data-c="${code}">📄 تمشيط فاضي للطباعة (نموذج المؤسسة — نفس اللي يوصل العامل)</button></section>
    ${slipRcptCard(c, appr)}
    <section class="card">${dayTable(c, p, true)}</section>`;
}

/* ---------- التقارير: الأسبوعي + الشهري ---------- */
function rangeDays(c, from, to) {
  const yms = [...new Set([from.slice(0, 7), to.slice(0, 7)])];
  return yms.flatMap(ym => payCalc(c, ym, ctxFor(c)).days).filter(d => d.ds >= from && d.ds <= to);
}
function aReports() {
  const D = D_(), to = A.wend, from = addDays(to, -6);
  const rows = activeCodes().map(c => {
    const ds = rangeDays(c, from, to);
    const r = { c, days: ds.filter(d => ['full', 'short', 'live'].includes(d.kind) || (d.kind === 'fri' && d.h)).length, h: ds.reduce((n, d) => n + d.h, 0), ot: ds.reduce((n, d) => n + d.ot, 0), short: ds.filter(d => d.kind === 'short').length, none: ds.filter(d => d.kind === 'none').length, abs: ds.filter(d => d.kind === 'abs' || d.kind === 'sick').length, late: ds.filter(d => d.late).length, forgot: ds.filter(d => d.forgot).length };
    r.stops = D.stops.filter(s => s.code === c.code && s.day >= from && s.day <= to); r.brk = r.stops.filter(s => ['brk', 'flat'].includes(s.reason)).length;
    return r;
  });
  const sum = k => rows.reduce((n, r) => n + (typeof r[k] === 'number' ? r[k] : 0), 0);
  const worst = [...rows].sort((a, b) => (b.none + b.abs) - (a.none + a.abs)).filter(r => r.none + r.abs > 0).slice(0, 5);
  const best = [...rows].sort((a, b) => b.h - a.h).filter(r => r.none === 0 && r.short === 0 && r.late === 0 && r.days > 0).slice(0, 5);
  const m = activeCodes().map(c => ({ c, p: payOf(c) }));
  return `<div class="sp"><h2>التقرير الأسبوعي</h2><div class="hr"><small>نهاية الأسبوع</small><input type="date" data-ch="wend" value="${to}" class="auto"><button class="ghost sm" onclick="print()">🖨 طباعة</button></div></div>
    <section class="card"><p class="big2">من <b>${from}</b> إلى <b>${to}</b>: ${rows.length} عامل، مجموع ${Math.round(hNum(sum('h')))} ساعة عمل و${Math.round(hNum(sum('ot')))} ساعة أوفر تايم. ${sum('none')} يوم بدون تسجيل، ${sum('short')} يوم ناقص، ${sum('late')} حالة تأخير، ${D.stops.filter(s => s.day >= from && s.day <= to).length} توقف منها ${sum('brk')} بلاغ عطل.</p>
      ${worst.length ? `<p>⚠ الأكثر غياباً: ${worst.map(r => `${esc(r.c.name)} (${r.none + r.abs})`).join('، ')}</p>` : ''}
      ${best.length ? `<p>⭐ الأكثر التزاماً: ${best.map(r => esc(r.c.name)).join('، ')}</p>` : ''}</section>
    <div class="tsw"><table class="tbl"><tr><th>العامل</th><th>أيام</th><th>ساعات</th><th>أوفر تايم</th><th>ناقص</th><th>بدون تسجيل</th><th>غياب بعذر</th><th>تأخير</th><th>منسي</th><th>توقفات</th><th>أعطال</th></tr>
      ${rows.map(r => `<tr><td><button class="lnk" data-w="${r.c.code}">${esc(r.c.name)}</button></td><td>${r.days}</td><td>${Math.round(hNum(r.h) * 10) / 10}</td><td>${Math.round(hNum(r.ot) * 10) / 10}</td><td class="${r.short ? 'red' : ''}">${r.short}</td><td class="${r.none ? 'red' : ''}">${r.none}</td><td>${r.abs}</td><td>${r.late}</td><td>${r.forgot}</td><td>${r.stops.length}</td><td>${r.brk}</td></tr>`).join('')}</table></div>
    <div class="sp"><h2>التقييم الشهري</h2>${monthSel()}</div>
    <p class="mut sm">المطلوب 260 ساعة في الشهر (26 يوم × 10) بنسبة أيام العامل، وأيام الإجازة لا تُحسب عليه.</p>
    <div class="tsw"><table class="tbl"><tr><th>العامل</th><th>الساعات</th><th>المطلوب</th><th>النسبة</th><th>الدرجة</th><th>أيام</th><th>غياب</th><th>تأخير</th><th>ناقص</th><th>أوفر تايم</th></tr>
      ${m.sort((a, b) => b.p.pct - a.p.pct).map(({ c, p }) => `<tr><td>${esc(c.name)}</td><td>${Math.round(hNum(p.ms))}</td><td>${Math.round(p.req)}</td><td>${p.pct}%</td><td><b>${p.grade}</b></td><td>${p.present}</td><td>${p.abs}</td><td>${p.late}</td><td>${p.short}</td><td>${p.otH}</td></tr>`).join('')}</table></div>
    <button class="btn" data-a="csvDays">تنزيل سجل أيام الشهر (Excel)</button> <button class="ghost" data-a="csvDaysExc">الأيام التي فيها أعذار فقط</button>`;
}

/* ---------- الرسائل والسلف ---------- */
function aMsgs() {
  const D = D_(), by = {}; D.msgs.forEach(m => (by[m.code] = by[m.code] || []).push(m));
  const sel = A.chat || Object.keys(by)[0] || activeCodes()[0]?.code;
  const thread = (by[sel] || []).slice().reverse().map(m => `<div class="msg ${m.from_staff ? 'me' : 'them'}">${esc(m.body || '')}${m.voice_path ? `<audio controls preload="none" data-path="${esc(m.voice_path)}"></audio>` : ''}<small>${rDate(m.created_at)} ${fT(m.created_at)}</small></div>`).join('');
  const advs = D.advs.map(a => `<div class="li"><span>${esc(cName(a.code))} · <b>${money(a.amount)}</b> · ${a.month}</span>${a.status === 'requested' ? `<span><button class="btn green xs" data-a="adv" data-id="${a.id}" data-v="approved">موافقة</button> <button class="btn red xs" data-a="adv" data-id="${a.id}" data-v="rejected">رفض</button></span>` : `<span><span class="tag ${a.status === 'approved' ? 'green' : 'red'}">${a.status === 'approved' ? 'موافق' : 'مرفوض'}</span> ${canMoney() ? `<button class="ghost xs" data-a="undo" data-k="adv" data-id="${a.id}">↺ تراجع</button>` : ''}</span>`}</div>`).join('');
  return `<h2>الرسائل</h2><select class="auto" onchange="A.chat=this.value;aRender()">${activeCodes().map(c => `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${esc(c.name || c.code)}${(by[c.code] || []).some(m => !m.from_staff && !m.read_at) ? ' ●' : ''}</option>`).join('')}</select>
    <section class="card"><div class="chat">${thread || '<p class="mut">لا توجد رسائل</p>'}</div>
    <form data-f="msg" data-c="${sel || ''}" class="send"><input name="b" placeholder="اكتب رسالة للعامل…" required><button class="btn">إرسال</button></form>
    <button class="ghost xs" data-a="msgAll">رسالة لجميع العمال</button></section>
    ${canMoney() ? `<h2>طلبات السلف</h2><section class="card">${advs || '<p class="mut">لا توجد</p>'}</section>` : ''}`;
}

/* ---------- المشاريع والشفتات والأوفر تايم المعتمد ---------- */
function aProj() {
  const D = D_();
  return `<h2>المشاريع</h2>${D.projects.map(p => `<section class="card"><div class="sp"><b>${esc(p.name)}</b><small class="mut">${p.client_name ? esc(p.client_name) + (p.client_cr ? ' · س.ت ' + esc(p.client_cr) : '') + ' · ' : ''}نطاق ${p.radius_m ?? 300} م${p.lat == null ? ' · <span class="red">بدون موقع</span>' : ''}</small></div>
    <div class="acts"><button class="ghost xs" data-a="projLoc" data-id="${p.id}">📍 موقعي الحالي هو موقع المشروع</button><button class="ghost xs" data-a="projEdit" data-id="${p.id}">تعديل</button></div>
    <h3>الشفتات</h3>${D.shifts.filter(s => s.project_id === p.id).map(s => `<div class="li"><span>${s.kind === 'night' ? '🌙' : '☀'} <b>${esc(s.name)}</b> ${t5(s.start_t)}–${t5(s.end_t)} · آخر تسجيل ${t5(s.last_in)}${s.break_from ? ` · استراحة ${t5(s.break_from)}–${t5(s.break_to)}` : ''}</span><button class="ghost xs" data-a="shiftEdit" data-id="${s.id}">تعديل</button></div>`).join('') || '<p class="mut sm">يستخدم الشفت الافتراضي من الإعدادات</p>'}
    <button class="ghost xs" data-a="shiftEdit" data-p="${p.id}">+ إضافة شفت</button>
    <h3>الأوفر تايم المعتمد</h3>${D.wins.filter(w => w.project_id === p.id).map(w => `<div class="li"><span>${w.from_day} → ${w.to_day} · حتى ${fTT(w.until_t)} ${w.note ? '· ' + esc(w.note) : ''}</span><button class="ghost xs red" data-a="winDel" data-id="${w.id}">حذف</button></div>`).join('') || '<p class="mut sm">لا يوجد</p>'}
    <form data-f="winAdd" data-p="${p.id}" class="send wrap"><input type="date" name="f" required><input type="date" name="t" required><input type="time" name="u" value="22:00"><input name="n" placeholder="ملاحظة تظهر للعمال"><button class="btn">إضافة</button></form></section>`).join('')}
    <form data-f="projAdd" class="card send"><input name="n" placeholder="اسم مشروع جديد" required><input name="r" type="number" value="300" dir="ltr" style="max-width:90px" title="النطاق بالمتر"><button class="btn">إضافة مشروع</button></form>`;
}

/* ---------- الإعدادات والفريق ---------- */
function itemTypesCard() {
  if (!canMoney()) return '';
  const L_ = itemTypes(), ok = Array.isArray(st().item_types);
  return `<section class="card"><h3>🧾 أنواع بنود التمشيط</h3><p class="mut sm">الأنواع الثابتة: أوفر تايم، ساعات، راتب متبقي، مكافأة، خصم، سلفة. وهنا تضيف أي نوع ثاني تحتاجه (مثل: بدل سكن، حافز، خصم غياب)، ويطلع في قائمة بنود التمشيط.</p>
    ${!ok ? '<div class="bar warn">شغّل التحديث رقم 24 في Supabase عشان تقدر تضيف أنواع.</div>' : ''}
    ${L_.map((t, i) => `<div class="li"><span>${t.s > 0 ? '<b class="green">＋ إضافة</b>' : '<b class="red">− خصم</b>'} · ${esc(t.n)}</span>${isMgr() ? `<button class="ghost xs red" data-a="itDel" data-id="${i}">حذف</button>` : ''}</div>`).join('') || (ok ? '<p class="mut">ما فيه أنواع مضافة.</p>' : '')}
    ${ok && isMgr() ? `<form data-f="itAdd" class="send wrap"><input name="n" placeholder="اسم النوع (مثل: بدل سكن)" required><select name="s"><option value="1">＋ يضاف للراتب</option><option value="-1">− ينخصم من الراتب</option></select><button class="btn">إضافة نوع</button></form>` : ''}</section>`;
}
function aSet() {
  const D = D_(), s = st(), ro = isMgr() ? '' : 'disabled';
  const f = (k, l, type = 'number', step = '0.01') => `<label>${l}<input name="${k}" type="${type}" ${type === 'number' ? `step="${step}"` : ''} value="${type === 'time' ? t5(s[k]) : esc(s[k])}" dir="ltr" ${ro}></label>`;
  return `<h2>الإعدادات</h2>${aPushCard(true)}${itemTypesCard()}${typeof stampCard === 'function' ? stampCard() : ''}<form data-f="settings" class="card frm">
    <label>اسم المؤسسة<input name="company" value="${esc(s.company || '')}" ${ro}></label>
    <details class="dt"><summary>بيانات ترويسة الخطابات الرسمية</summary><label>الاسم بالإنجليزي<input name="company_en" value="${esc(s.company_en || '')}" dir="ltr" ${ro}></label><label>البريد الرسمي<input name="email" type="email" value="${esc(s.email || '')}" dir="ltr" ${ro}></label><label>بريد احتياطي<input name="email2" type="email" value="${esc(s.email2 || '')}" dir="ltr" ${ro}></label><label>رقم الهاتف<input name="phone" value="${esc(s.phone || '')}" dir="ltr" ${ro}></label><label>السجل التجاري<input name="cr_no" value="${esc(s.cr_no || '')}" dir="ltr" ${ro}></label><label>العنوان<input name="address" value="${esc(s.address || '')}" ${ro}></label><label>اسم المفوض بالتوقيع<input name="signer" value="${esc(s.signer || '')}" ${ro}></label><label>صفته<input name="signer_job" value="${esc(s.signer_job || '')}" placeholder="مثال: المدير العام" ${ro}></label></details>
    ${f('salary', 'الراتب الشهري الافتراضي')}${f('daily_rate', 'اليومية (الراتب ÷ 30)')}${f('friday_pay', 'يومية الجمعة')}${f('ot_rate', 'الأوفر تايم (ريال/ساعة)')}${f('std_hours', 'ساعات الدوام اليومي', 'number', '0.5')}${f('late_grace', 'التأخير المسموح (دقيقة)', 'number', '1')}
    ${f('day_start', 'بداية الشفت النهاري الافتراضي', 'time')}${f('day_end', 'نهاية الشفت النهاري', 'time')}${f('last_in_day', 'آخر وقت لتسجيل البداية (نهاري)', 'time')}
    ${f('break_from', 'الاستراحة من', 'time')}${f('break_to', 'الاستراحة إلى', 'time')}
    ${f('night_start', 'بداية الشفت الليلي', 'time')}${f('night_end', 'نهاية الشفت الليلي', 'time')}${f('last_in_night', 'آخر وقت لتسجيل البداية (ليلي)', 'time')}
    ${isMgr() ? '<button class="btn">حفظ الإعدادات</button>' : ''}</form>
    <h2>فريق الإدارة</h2><section class="card">${D.staff.map(x => `<div class="li"><span><b>${esc(x.name || '')}</b> <small class="mut" dir="ltr">${esc(x.email)}</small>${x.active === false ? ' <span class="tag red">موقوف</span>' : ''}${x.projects?.length ? ` <small class="mut">مشاريعه: ${x.projects.map(pName).join('، ')}</small>` : ''}</span>
      <span>${x.is_super ? '<span class="tag green">👑 الرئيس الأساسي</span>' : x.id === S.me.id || (x.role === 'owner' && !S.me.is_super) ? `<span class="tag green">${x.role === 'owner' ? 'رئيس (شريك)' : ROLE_AR[x.role]}</span>` : isMgr() ? `<select class="auto" data-a2="role" data-id="${x.id}">${(S.me.is_super ? ['owner', 'exec', 'supervisor', 'accountant'] : ['exec', 'supervisor', 'accountant']).map(r => `<option value="${r}" ${x.role === r ? 'selected' : ''}>${r === 'owner' ? 'رئيس (شريك)' : ROLE_AR[r]}</option>`).join('')}</select>
        ${x.role === 'supervisor' ? `<button class="ghost xs" data-a="staffProj" data-id="${x.id}">المشاريع</button>` : ''}
        <button class="ghost xs" data-a="staffActive" data-id="${x.id}" data-v="${x.active === false ? 'true' : 'false'}">${x.active === false ? 'تفعيل' : 'إيقاف'}</button>${isOwnerR() ? `<button class="ghost xs red" data-a="staffDel" data-id="${x.id}">حذف</button>` : ''}` : `<span class="tag">${ROLE_AR[x.role]}</span>`}</span></div>`).join('')}
    ${D.invites.map(i => `<div class="li"><span dir="ltr">${esc(i.email)}</span><span><span class="tag amber">مدعو (${ROLE_AR[i.role]})</span>${isMgr() ? ` <button class="btn green xs" data-a="invShare" data-e="${esc(i.email)}" data-r="${i.role}">📤 إرسال الدعوة</button> <button class="ghost xs" data-a="invDel" data-e="${esc(i.email)}">إلغاء</button>` : ''}</span></div>`).join('')}
    ${isMgr() ? `<form data-f="invite" class="send wrap"><input name="e" type="email" placeholder="بريد الشخص" dir="ltr" required><select name="r">${(S.me.is_super ? ['exec', 'supervisor', 'accountant', 'owner'] : ['exec', 'supervisor', 'accountant']).map(r => `<option value="${r}">${r === 'owner' ? 'رئيس (شريك في الإدارة)' : ROLE_AR[r]}</option>`).join('')}</select><button class="btn">دعوة</button></form>
      <p class="hint">الصلاحيات: <b>👑 الرئيس الأساسي</b> فوق الجميع، يقدر يوقف أو يحذف أي حساب حتى الرئيس الشريك · <b>رئيس (شريك)</b> كل شيء ما عدا حساب الرئيس الأساسي ودعوة رؤساء جدد · <b>المدير التنفيذي</b> تقارير وملخصات يومية وأسبوعية وشهرية للاطلاع فقط · <b>مشرف الميدان</b> الحضور والعمال والمعدات والأعذار (اطلاع) بدون مبالغ · <b>المحاسب</b> التماشيط والتقارير. بعد الدعوة يفتح الشخص رابط الإدارة ويختار «حساب جديد» بنفس البريد.</p>` : ''}</section>
    <h2>الروابط والنسخ الاحتياطي</h2><section class="card"><p>رابط العمال: <b dir="ltr">${esc(location.origin + location.pathname)}</b></p><p>رابط الإدارة: <b dir="ltr">${esc(location.origin + location.pathname)}#admin</b></p>
      ${isMgr() ? '<button class="btn" data-a="backup">💾 تنزيل نسخة احتياطية كاملة</button><p class="hint">ننصح بتنزيل نسخة كل أسبوع وحفظها في مكان آمن. لا يُحذف أي شيء تلقائياً من النظام.</p>' : ''}</section>`;
}

/* ---------- سجل التعديلات ---------- */
const TBL_AR = { jobs: 'طلبات البنشري', custody: 'العهد', fuel: 'الديزل', warnings: 'الإنذارات', violations: 'المخالفات', accidents: 'الحوادث', codes: 'العمال/الأكواد', equipment: 'المعدات', excuses: 'الأعذار', leaves: 'الإجازات', payslips: 'التماشيط', payslip_items: 'بنود التمشيط', advances: 'السلف', attendance: 'الحضور', shifts: 'الشفتات', ot_windows: 'الأوفر تايم', staff: 'الإدارة', staff_invites: 'الدعوات', settings: 'الإعدادات', projects: 'المشاريع', stops: 'التوقفات', worker_bank: 'البنوك', documents: 'الوثائق' };
function aAudit() {
  const D = D_();
  return `<h2>سجل التعديلات</h2><p class="mut sm">كل قرار وتعديل من الإدارة يُسجل باسم من عمله ووقته، ولا يمكن حذفه. (آخر 300)</p>
    <div class="tsw"><table class="tbl"><tr><th>الوقت</th><th>من</th><th>القسم</th><th>العملية</th><th>السجل</th><th>التفاصيل</th></tr>
    ${D.audit.map(x => `<tr><td>${rDate(x.at)} ${fT(x.at)}</td><td>${esc(x.by_name || '')}</td><td>${TBL_AR[x.tbl] || x.tbl}</td><td>${{ insert: 'إضافة', update: 'تعديل', delete: 'حذف' }[x.action]}</td><td dir="ltr">${esc(x.row_key || '')}${x.row_key && cOf(String(x.row_key).split(':')[0]).name ? ' · ' + esc(cName(String(x.row_key).split(':')[0])) : ''}</td>
      <td class="wrapcell">${esc(Object.entries(x.data || {}).filter(([k]) => !['synced_at', 'edited_by', 'decided_by', 'id'].includes(k)).map(([k, v]) => k + ': ' + (v === null ? '—' : typeof v === 'object' ? JSON.stringify(v) : v)).join(' · ').slice(0, 220))}</td></tr>`).join('')}</table></div>`;
}

/* ---------- مدد (الرئيس فقط) ---------- */
function aOwner() {
  if (!isOwnerR()) return '';
  const D = D_();
  const rows = D.codes.filter(c => c.status !== 'free' && c.start_date).map(c => {
    const p = payOf(c), b = D.bank.find(x => x.code === c.code) || {}, s = D.slips.find(x => x.code === c.code);
    return `<tr><td>${esc(c.name)}<small class="mut" dir="ltr">${c.code}</small></td><td dir="ltr">${esc(c.iqama_no || '—')}</td>
      <td><input class="cell" data-bank="${c.code}" data-k="bank" value="${esc(b.bank || '')}" placeholder="البنك"></td>
      <td><input class="cell" data-bank="${c.code}" data-k="iban" value="${esc(b.iban || '')}" placeholder="SA…" dir="ltr"></td>
      <td>${money(c.salary)}</td><td><b>${money(p.final)}</b></td><td>${s?.status === 'approved' ? '✅' : '⏳'}</td></tr>`;
  }).join('');
  return `<div class="sp"><h2>مدد — خاص بالرئيس</h2>${monthSel()}</div>
    ${A.ym === rYM() ? '<div class="bar warn">هذا الشهر لم يكتمل بعد. اختر الشهر السابق للرواتب النهائية.</div>' : ''}
    <p class="mut sm">هذا القسم لا يتصل بمنصة مدد. هو كشف تجهيزي لك فقط: البنك والآيبان والمبالغ النهائية المعتمدة من التماشيط.</p>
    <div class="tsw"><table class="tbl"><tr><th>العامل</th><th>الإقامة</th><th>البنك</th><th>الآيبان</th><th>الراتب</th><th>النهائي</th><th>معتمد</th></tr>${rows}</table></div>
    <div class="row2"><button class="btn" data-a="saveBank">حفظ البنوك</button><button class="btn green" data-a="csvMudad">تنزيل ملف مدد (Excel)</button></div>`;
}

/* ---------- ملفات Excel ---------- */
function csvDownload(name, rows, title, sum) { rowsXlsx(name.replace(/\.csv$/, '.xlsx'), title || name.replace(/\.csv$/, ''), rows, { sum, sub: A.ym ? 'شهر ' + ymAr(A.ym) : '' }); }
async function uploadAdmin(dataUrl) { return up(`admin/${rYM()}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${extOf(dataUrl)}`, dataUrl); }

/* ---------- الإجراءات ---------- */
async function aAct(act, d, el, ev) {
  const D = D_();
  const run = async (p, ok) => { const r = await p; if (r.error) { toast(friendly(r.error), true); return false; } if (ok) toast(ok); await aLoad(); aRender(true); return true; };
  const today = rDate();
  if (/^roll[A-Z]/.test(act)) return rollAct(act, d, el);
  switch (act) {
    case 'back': if (history.state && history.state.a && NAV.ak && history.length > 1) return history.back(); A.view = null; A.slip = null; return aRender();
    case 'sec': A.sec = d.v; if (d.v === 'file') delete FILE[A.view]; return aRender();
    case 'filter': A.filter = d.v; return aRender();
    case 'excF': A.excF = d.v; return aRender();
    case 'slipF': A.slipFilter = d.v; return aRender();
    case 'photo': return run(sb.from('attendance').update({ photo_ok: d.v === '1' }).eq('id', d.id), d.v === '1' ? 'تم اعتماد الصورة' : 'تم رفض الصورة');
    case 'ot': return run(sb.from('attendance').update({ ot_status: d.v }).eq('id', d.id), d.v === 'approved' ? 'تم اعتماد الأوفر تايم' : 'تم رفض الأوفر تايم');
    case 'lateOk': return run(sb.from('codes').update({ late_ok_day: today }).eq('code', d.c), 'مسموح له بالتسجيل المتأخر اليوم فقط');
    case 'closeShift': {
      const c = cOf(d.c), e = shiftEnd(d.d, shiftOf(c, D.shifts));
      return run(sb.from('attendance').update({ out_at: (e < new Date() ? e : new Date()).toISOString(), note: 'أُغلق حسب الجدول' }).eq('id', d.id), 'تم إغلاق الدوام حسب الجدول');
    }
    case 'adv': return run(sb.from('advances').update({ status: d.v }).eq('id', d.id), 'تم');
    case 'undecide': return run(sb.from('excuses').update({ decision: 'pending', amount: null, forgiven_at: null, forgive_note: null }).eq('id', d.id), 'تم إلغاء القرار');
    case 'forgive': return forgiveSheet(+d.id);
    case 'decide': {
      const note = ($('#en' + d.id)?.value || '').trim() || null; let amount = null;
      if (d.v === 'custom') { const v = prompt('اكتب المبلغ اللي ينحسب للعامل عن هذا اليوم:'); if (v == null) return; amount = parseFloat(toLatin(v)); if (isNaN(amount)) return toast('مبلغ غير صحيح', true); }
      return run(sb.from('excuses').update({ decision: d.v, amount, note }).eq('id', d.id), 'تم حفظ القرار');
    }
    case 'excProof': { const v = await pickImage(); if (!v) return; const p = await uploadAdmin(v); return run(sb.from('excuses').update({ proof_path: p }).eq('id', d.id), 'أُرفقت الصورة'); }
    case 'msg': if (!d.c) return; return run(sb.from('messages').insert({ code: d.c, body: el.b.value.trim() }), 'أُرسلت');
    case 'msgAll': { const b = prompt('نص الرسالة لجميع العمال:'); if (!b) return; return run(sb.from('messages').insert(activeCodes().map(c => ({ code: c.code, body: b }))), 'أُرسلت للجميع'); }
    case 'addCodes': { const r = await sb.rpc('add_codes', { n: 10 }); if (r.error) return toast(friendly(r.error), true); toast('أُنشئت ' + r.data + ' أكواد'); await aLoad(); return aRender(); }
    case 'saveData': {
      const o = {}; new FormData($('#cf2')).forEach((v, k) => o[k] = v === '' ? null : v);
      if (o.sponsored != null) o.sponsored = o.sponsored === 'true'; if (o.is_tech != null) o.is_tech = o.is_tech === 'true'; if (o.open_shift != null) o.open_shift = o.open_shift === 'true'; if (o.salary != null) o.salary = +o.salary;
      if (o.iqama_no) { o.iqama_no = toLatin(o.iqama_no); if (!/^[12]\d{9}$/.test(o.iqama_no)) return toast('رقم الهوية: 10 أرقام يبدأ بـ 1 أو 2', true); }
      if (o.phone) { o.phone = normPhone(o.phone); if (!/^05\d{8}$/.test(o.phone)) return toast('الجوال يبدأ بـ 05 (10 أرقام)', true); }
      // لو التحديث 23 ما اشتغل، الحقول الفاضية للعقد ما تخرب الحفظ
      if (o.contract_start == null && o.contract_end == null && !cOf(d.c)?.contract_start && !cOf(d.c)?.contract_end) { delete o.contract_start; delete o.contract_end; }
      if (o.contract_start && o.contract_end && o.contract_end < o.contract_start) return toast('نهاية العقد قبل بدايته', true);
      { const r = await sb.from('codes').update(o).eq('code', d.c); if (r.error && /contract_/.test(errMsg(r.error))) return toast('شغّل التحديث رقم 23 في Supabase أولاً', true); if (r.error && /open_shift/.test(errMsg(r.error))) return toast('شغّل التحديث رقم 30 في Supabase أولاً', true); return run(Promise.resolve(r), 'تم الحفظ'); }
    }
    case 'undo': {
      const U = { ot: ['attendance', 'id', { ot_status: null }, 'يرجع الأوفر تايم بانتظار الاعتماد'], photo: ['attendance', 'id', { photo_ok: null }, 'ترجع الصورة بدون قرار'], late: ['codes', 'code', { late_ok_day: null }, 'يلغى السماح بالتأخير'],
        adv: ['advances', 'id', { status: 'requested' }, 'ترجع السلفة بانتظار الموافقة'], cust: ['custody', 'id', { status: 'held', returned_day: null, return_note: null }, 'ترجع العهدة «عند العامل»'],
        viol: ['violations', 'id', { status: 'open' }, 'ترجع المخالفة مفتوحة. إذا انضاف خصم في التمشيط احذفه من بنود التمشيط'], acc: ['accidents', 'id', { status: 'open' }, 'يرجع الحادث مفتوح'] }[d.k];
      if (!U || !confirm('تراجع عن القرار؟\n' + U[3])) return;
      return run(sb.from(U[0]).update(U[2]).eq(U[1], U[1] === 'code' ? d.c : +d.id), 'تم التراجع ↺');
    }
    case 'docDel': {
      const x = D_().docs.find(z => z.id === +d.id); if (!x) return;
      if (!confirm(`حذف ${DOC_AR[x.kind] || 'الوثيقة'}${x.expiry ? ' (تنتهي ' + x.expiry + ')' : ''}؟ ما يمكن ترجيعها.`)) return;
      const e = await docRemove(x.id); if (e) return toast(e, true);
      toast('انحذفت الوثيقة'); await aLoad(); return aRender(true);
    }
    case 'docAdd': {
      const s = sheet(`<h3>${d.old ? 'استبدال وثيقة (القديمة تنحذف بعد الحفظ)' : 'إضافة وثيقة'}</h3><div class="frm1"><label>النوع<select id="dk">${Object.entries(DOC_AR).map(([k, l]) => `<option value="${k}" ${d.k === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>تاريخ الانتهاء<input type="date" id="dx"></label><button class="ghost" id="dp">📷 صورة الوثيقة</button><div id="dv"></div></div><div class="row2"><button class="ghost" id="dc">إلغاء</button><button class="btn" id="ds">حفظ</button></div>`, 'rtl');
      let ph = null; s.q('#dc').onclick = s.close;
      s.q('#dp').onclick = async () => { ph = await pickImage(); if (ph) s.q('#dv').innerHTML = ph.startsWith('data:image') ? `<img src="${ph}" class="docimg">` : 'PDF ✓'; };
      s.q('#ds').onclick = async () => {
        const kind = s.q('#dk').value, exp = s.q('#dx').value || null; s.q('#ds').disabled = true;
        try { const path = ph ? await up(`${d.c}/docs/${Date.now()}-${kind}.${extOf(ph)}`, ph) : null; const r = await sb.from('documents').insert({ code: d.c, kind, path, expiry: exp }); if (r.error) throw r.error;
          if (exp && DOC_EXP[kind]) await sb.from('codes').update({ [DOC_EXP[kind]]: exp }).eq('code', d.c);
          if (d.old) await docRemove(+d.old);
          s.close(); toast('تم الحفظ'); await aLoad(); aRender(true); } catch (e) { toast(friendly(e), true); s.q('#ds').disabled = false; }
      };
      return;
    }
    case 'saveAssign': {
      const c = cOf(d.c), pid = $('#ap').value ? +$('#ap').value : null, sv = $('#as').value, eqId = $('#ae').value || null;
      let shift_id = sv.startsWith('d:') ? null : +sv, kind = sv.startsWith('d:') ? sv.slice(2) : (D.shifts.find(s => s.id === shift_id) || {}).kind || 'day';
      if (eqId) {
        const others = activeCodes().filter(x => x.code !== c.code && x.equipment_id === eqId), same = others.find(x => (x.shift || 'day') === kind), other = kind === 'day' ? 'night' : 'day';
        if (same) {
          const busy = others.find(x => (x.shift || 'day') === other);
          if (busy) return toast(`المعدة ${eqId} ممتلئة: نهار ${(kind === 'day' ? same : busy).name} وليل ${(kind === 'day' ? busy : same).name}`, true);
          if (!confirm(`على المعدة ${eqId} سائق ${kind === 'day' ? 'نهاري' : 'ليلي'} (${same.name}).\nهل تسجل ${c.name} على الشفت ${other === 'day' ? 'النهاري' : 'الليلي'}؟`)) return;
          kind = other; const ns = D.shifts.find(s => s.project_id === pid && s.kind === other && s.active); shift_id = ns ? ns.id : null;
        }
      }
      return run(sb.from('codes').update({ project_id: pid, shift_id, shift: kind, equipment_id: eqId }).eq('code', d.c), 'تم حفظ التعيين' + (kind === 'night' ? ' (شفت ليلي)' : ''));
    }
    case 'tempEq': return run(sb.from('codes').update({ temp_equipment: $('#te').value, temp_day: today }).eq('code', d.c), 'تم التحويل لليوم');
    case 'tempEqOff': return run(sb.from('codes').update({ temp_equipment: null, temp_day: null }).eq('code', d.c), 'أُلغي التحويل');
    case 'leaveAdd': return run(sb.from('leaves').insert({ code: d.c, kind: el.k.value, from_day: el.f.value, to_day: el.t.value || null, note: el.n.value || null, status: 'approved' }), 'تم حفظ الإجازة');
    case 'leaveSt': return run(sb.from('leaves').update({ status: d.v }).eq('id', d.id), 'تم');
    case 'leaveEnd': {
      const l = D.leaves.find(x => x.id === +d.id), ret = l.prev_equipment && confirm(`رجّع العامل لمعدته السابقة ${l.prev_equipment}؟`);
      const ok = await run(sb.from('leaves').update({ status: 'ended', to_day: addDays(today, -1) }).eq('id', d.id), 'تم إنهاء الإجازة');
      if (ok && ret) { const busy = activeCodes().find(x => x.equipment_id === l.prev_equipment && x.shift === cOf(d.c).shift); if (busy) toast(`المعدة ${l.prev_equipment} صار عليها ${busy.name}. عيّن له معدة أخرى`, true); else await run(sb.from('codes').update({ equipment_id: l.prev_equipment }).eq('code', d.c), 'رجع لمعدته'); }
      return;
    }
    case 'status': return run(sb.from('codes').update({ status: d.v }).eq('code', d.c), { active: 'تم التفعيل', locked: 'تم القفل' }[d.v]);
    case 'cancelCode': if (!confirm('إلغاء الكود نهائياً؟ لا يمكن التراجع، والكود ما يُستخدم أبداً.') || !confirm('متأكد؟')) return; return run(sb.from('codes').update({ status: 'cancelled' }).eq('code', d.c), 'تم الإلغاء النهائي');
    case 'newLogin': { if (!confirm('إصدار كود جديد؟ الكود القديم يتوقف فوراً، والعامل يدخل بالكود الجديد من جواله الجديد.')) return; const r = await sb.rpc('new_login', { p_code: d.c }); if (r.error) return toast(friendly(r.error), true); toast('الكود الجديد: ' + r.data); await aLoad(); return aRender(); }
    case 'share': {
      const c = cOf(d.c), m = `السلام عليكم ${c.name || ''}\nرابط تطبيق الحضور: ${location.origin + location.pathname}\nكودك الشخصي: ${c.login || c.code}\nيُربط الكود بجوالك أول مرة تدخل. لا تعطيه لأحد.`;
      return navigator.share ? navigator.share({ text: m }).catch(() => { }) : navigator.clipboard.writeText(m).then(() => toast('تم نسخ الرسالة'));
    }
    case 'stopWork': return run(sb.from('codes').update({ stop_date: el.d.value, stop_reason: el.r.value, status: 'locked', equipment_id: null }).eq('code', d.c), 'تم إيقاف العامل');
    case 'reinstate': return run(sb.from('codes').update({ stop_date: null, stop_reason: null, status: 'active', start_date: el.d.value }).eq('code', d.c), 'رجع للعمل بمباشرة جديدة');
    case 'bulkMove': { if (!el.from.value || !el.to.value) return; const n = D.codes.filter(c => String(c.project_id) === el.from.value && c.status === 'active').length; if (!confirm(`نقل ${n} عامل من ${pName(+el.from.value)} إلى ${pName(+el.to.value)}؟ (الشفتات ترجع للافتراضي)`)) return; return run(sb.from('codes').update({ project_id: +el.to.value, shift_id: null }).eq('project_id', +el.from.value).eq('status', 'active'), 'تم النقل'); }
    case 'editDay': return editDay(d.c, d.d);
    case 'itemAdd': {
      const k = el.k.value, ct = k[0] === 'c' ? itemTypes()[+k.slice(1)] : null, fm = el.fm.value || A.ym, h = +el.h.value || null, note = el.r.value.trim();
      const sub = ['hours', 'ot', 'rest', 'other'].includes(k) ? k : ct ? 'c:' + ct.n : null;
      if ((k === 'hours' || k === 'ot') && !h) return toast('اكتب كم ساعة', true);
      if (!(+el.a.value > 0)) return toast('اكتب المبلغ', true);
      if ((k === 'other' || (!sub && !ct)) && !note) return toast('اكتب الملاحظة أو السبب', true);
      const reason = k === 'hours' ? `إضافة ${h} ساعة عن ${fm}${note ? ' — ' + note : ''}` : k === 'ot' ? `أوفر تايم ${h} ساعة × ${money(payOf(cOf(d.c)).otr)} عن ${fm}${note ? ' — ' + note : ''}` : k === 'rest' ? `راتب متبقي عن شهر ${fm}${note ? ' — ' + note : ''}` : k === 'other' ? `${note} (عن ${fm})` : ct ? `${ct.n}${note ? ' — ' + note : ''}` : note;
      let proof = null; if (el.ph.checked) { const v = await pickImage(); if (v) proof = await uploadAdmin(v); }
      const row = { code: d.c, month: A.ym, kind: ct ? (ct.s > 0 ? 'bonus' : 'deduction') : sub ? 'bonus' : k, amount: +el.a.value, reason, proof_path: proof };
      if (sub) Object.assign(row, { sub, for_month: ct ? A.ym : fm, hours: k === 'hours' || k === 'ot' ? h : null });
      const r = await sb.from('payslip_items').insert(row);
      if (r.error && /sub|for_month|hours/.test(errMsg(r.error))) return toast('شغّل التحديث رقم 20 في Supabase أولاً', true);
      return run(Promise.resolve(r), 'أُضيف البند');
    }
    case 'itemEdit': {
      const it = D.items.find(x => x.id === +d.id); if (!it) return;
      const a = prompt('المبلغ (ريال):', it.amount); if (a === null) return;
      if (!(+toLatin(a) > 0)) return toast('اكتب مبلغ صحيح', true);
      const rs = prompt('البيان / السبب:', it.reason); if (rs === null || !rs.trim()) return;
      return run(sb.from('payslip_items').update({ amount: +toLatin(a), reason: rs.trim() }).eq('id', it.id), 'تم تعديل البند');
    }
    case 'itemDel': if (!confirm('حذف البند؟')) return; return run(sb.from('payslip_items').delete().eq('id', d.id), 'حُذف');
    case 'slipSave': {
      const c = cOf(d.c), p = payOf(c), fa = el.fa.value === '' ? null : +el.fa.value, fr = el.fr.value.trim(), go = ev.submitter?.value;
      if (fa != null && Math.abs(fa - p.system) > .009 && !fr) return toast('اكتب تبرير المبلغ اليدوي', true);
      const nv = x => x === '' || x == null ? null : +x;
      const s0 = D_().slips.find(x => x.code === d.c) || {}, row = { code: d.c, month: A.ym, final_amount: fa, final_reason: fa != null ? fr : null, rating: el.rt.value || p.grade };
      [['appr_days', el.ad.value], ['appr_hours', el.ah.value]].forEach(([k, v]) => { if (v !== '' || s0[k] != null) row[k] = nv(v); });
      if (row.appr_days != null && (row.appr_days < 0 || row.appr_days > 31)) return toast('أيام العمل من 0 إلى 31', true);
      if (!await payHowSave(c, el)) return;
      if (go === 'approve') { if (p.pend && !confirm(`فيه ${p.pend} عذر بانتظار القرار. تعتمد التمشيط؟`)) return; Object.assign(row, { status: 'approved', approved_by: S.session.user.id, approved_at: new Date().toISOString() }); }
      if ('appr_days' in row || 'appr_hours' in row) { const t = await sb.from('payslips').select('appr_days').limit(1); if (t.error) return toast('شغّل التحديث رقم 32 في Supabase عشان تنحفظ الأيام والساعات المعتمدة', true); }
      return run(sb.from('payslips').upsert(row), go === 'approve' ? 'تم اعتماد التمشيط' : 'تم الحفظ');
    }
    case 'slipApproveAll': {   // اعتماد جماعي: كل تمشيط ما فيه عذر معلّق
      const L_ = D.codes.filter(c => c.status !== 'free' && c.start_date && c.start_date <= A.ym + '-31').map(c => ({ c, p: payOf(c), s: D.slips.find(x => x.code === c.code) })).filter(r => r.s?.status !== 'approved' && !r.p.pend);
      if (!L_.length || !confirm(`اعتماد ${L_.length} تمشيط لشهر ${A.ym}؟
المجموع: ${money(L_.reduce((n, r) => n + r.p.final, 0))} ريال
(اللي فيه مبلغ يدوي ينعتمد بمبلغه)`)) return;
      const now = new Date().toISOString();
      return run(sb.from('payslips').upsert(L_.map(r => ({ code: r.c.code, month: A.ym, final_amount: r.s?.final_amount ?? null, final_reason: r.s?.final_reason ?? null, rating: r.s?.rating || r.p.grade, status: 'approved', approved_by: S.session.user.id, approved_at: now }))), `انعتمد ${L_.length} تمشيط ✓`);
    }
    case 'slipUnapprove': return run(sb.from('payslips').update({ status: 'draft', approved_by: null, approved_at: null }).eq('code', d.c).eq('month', A.ym), 'أُلغي الاعتماد');
    case 'slipPrint': return printSlip(d.c);
    case 'tsBlank': case 'tsBlankAll': {   // تمشيط فاضي (نفس اللي يوصل العامل) — الإدارة تطبعه عن العامل
      const D = D_(), all = act === 'tsBlankAll', today = rDate(), cur = today.slice(0, 7), nxt = addDays(cur + '-28', 7).slice(0, 7);
      const list = all ? D.codes.filter(c => c.status === 'active' && (!A.proj || String(c.project_id) === String(A.proj))).sort((x, y) => (x.name || '').localeCompare(y.name || '', 'ar')) : [cOf(d.c)];
      if (!list.length) return toast('ما فيه عمال مفعّلين', true);
      const def = +today.slice(8) >= 25 ? nxt : cur;
      const el = sheet(`<h3>📄 ${all ? 'تماشيط فاضية للطباعة' : 'تمشيط ' + esc(list[0].name || list[0].code)}</h3>
        <p class="mut sm">${all ? `${list.length} عامل${A.proj ? ' (المشروع المختار)' : ''}، كل عامل صفحة، بملف واحد تطبعه مرة وحدة.` : 'نفس التمشيط اللي يوصل العامل في جواله، تحمّله وتطبعه له.'}</p>
        <p class="b">أي شهر؟</p><div class="chips">${[[cur, 'الشهر الحالي ' + cur], [nxt, 'الشهر الجاي ' + nxt]].map(([v, l]) => `<button data-ym="${v}" class="${v === def ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="row2"><button class="ghost" id="tbx">إلغاء</button><button class="btn" id="tbo">تجهيز الملف</button></div>`, 'rtl');
      let ym = def;
      el.querySelectorAll('[data-ym]').forEach(b => b.onclick = () => { ym = b.dataset.ym; el.querySelectorAll('[data-ym]').forEach(x => x.classList.toggle('on', x === b)); });
      el.q('#tbx').onclick = () => el.close();
      el.q('#tbo').onclick = async () => { el.close();
        if (!all) { const pr = D.projects.find(x => x.id === list[0].project_id); return docShow(await tsFormDoc(list[0], ym, { eq: D.equipment, project: pr || {} })); }
        toast('جاري التجهيز…'); return docShow(await tsFormMany(list, ym, { eq: D.equipment, projects: D.projects })); };
      return;
    }
    case 'slipForm': { const c = cOf(d.c), pr = D_().projects.find(x => x.id === c.project_id); return docShow(await tsFormDoc(c, A.ym, { eq: D_().equipment, project: pr || {} })); }
    case 'slipDoc': { const c = cOf(d.c), pr = D_().projects.find(x => x.id === c.project_id); return docShow(await tsDoc(c, payOf(c), A.ym, { eq: D_().equipment, proj: pr?.name, projects: D_().projects })); }
    case 'projAdd': return run(sb.from('projects').insert({ name: el.n.value.trim(), radius_m: +el.r.value || 300 }), 'أُضيف المشروع');
    case 'projLoc': { toast('جاري تحديد موقعك…'); const p = await getLoc(); if (!p) return toast('شغّل الموقع واسمح للمتصفح', true); return run(sb.from('projects').update({ lat: p.lat, lng: p.lng }).eq('id', d.id), `تم حفظ الموقع (دقة ${Math.round(p.acc)} م)`); }
    case 'projEdit': {
      const p = D.projects.find(x => x.id === +d.id);
      const s = sheet(`<h3>تعديل المشروع</h3><form class="frm1" id="pf"><label>الاسم<input name="nm" value="${esc(p.name)}"></label><p class="hint">من خرائط قوقل: اضغط مطوّل على مكان المشروع، انسخ الرقمين اللي يطلعون، والصقهم هنا في «خط العرض» (الخانة الثانية تتعبى لحالها).</p><label>خط العرض<input name="lat" value="${p.lat ?? ''}" dir="ltr" placeholder="21.4858, 39.1925"></label><label>خط الطول<input name="lng" value="${p.lng ?? ''}" dir="ltr"></label><label>النطاق (متر)<input name="rad" type="number" value="${p.radius_m}" dir="ltr"></label><label>اسم الشركة صاحبة المشروع (يطلع في رأس التمشيط)<input name="cn" value="${esc(p.client_name || '')}" dir="auto" placeholder="Modern Building Leaders"></label><label>رقم السجل التجاري للشركة<input name="cr" value="${esc(p.client_cr || '')}" dir="ltr" inputmode="numeric"></label><label>نشط<select name="act"><option value="true">نعم</option><option value="false" ${p.active ? '' : 'selected'}>لا</option></select></label></form><div class="row2"><button class="ghost" id="px">إلغاء</button><button class="btn" id="ps">حفظ</button></div>`, 'rtl');
      s.q('#px').onclick = s.close;
      { const f0 = s.q('#pf').elements; f0.lat.addEventListener('input', () => { const m = toLatin(f0.lat.value).match(/(-?\d{1,2}\.\d+)\s*[,،\s]\s*(-?\d{1,3}\.\d+)/); if (m) { f0.lat.value = m[1]; f0.lng.value = m[2]; } }); }
      s.q('#ps').onclick = async () => { const f = s.q('#pf').elements; let la = toLatin(f.lat.value).trim(), lo = toLatin(f.lng.value).trim();
        const m = la.match(/(-?\d{1,2}\.\d+)\s*[,،\s]\s*(-?\d{1,3}\.\d+)/); if (m) { la = m[1]; lo = m[2]; }
        if ((la && !isFinite(+la)) || (lo && !isFinite(+lo)) || (!la) !== (!lo) || (la && (Math.abs(+la) > 90 || Math.abs(+lo) > 180))) return toast('الإحداثيات مو صحيحة. انسخها من خرائط قوقل والصقها في خانة خط العرض', true);
        const row = { name: f.nm.value, lat: la ? +la : null, lng: lo ? +lo : null, radius_m: +f.rad.value || 300, active: f.act.value === 'true' };
        const cn = f.cn.value.trim(), cr = toLatin(f.cr.value).trim();
        if ('client_name' in p || cn || cr) { row.client_name = cn || null; row.client_cr = cr || null; }
        if (!('client_name' in p) && (cn || cr)) return toast('شغّل التحديث الخامس عشر (fix15) في Supabase أول، بعدها احفظ اسم الشركة', true);
        if (await run(sb.from('projects').update(row).eq('id', p.id), 'تم')) s.close(); };
      return;
    }
    case 'shiftEdit': {
      const x = d.id ? D.shifts.find(s => s.id === +d.id) : { project_id: +d.p, name: 'صباحي', kind: 'day', start_t: '05:00', end_t: '18:30', last_in: '09:00', break_from: '12:00', break_to: '13:00', active: true };
      const s = sheet(`<h3>${d.id ? 'تعديل' : 'إضافة'} شفت — ${esc(pName(x.project_id))}</h3><form class="frm" id="sf">
        <label>الاسم<input name="nm" value="${esc(x.name)}"></label><label>النوع<select name="kind"><option value="day">نهاري</option><option value="night" ${x.kind === 'night' ? 'selected' : ''}>ليلي</option></select></label>
        <label>البداية<input type="time" name="s" value="${t5(x.start_t)}"></label><label>النهاية<input type="time" name="e" value="${t5(x.end_t)}"></label>
        <label>آخر وقت لتسجيل البداية<input type="time" name="li" value="${t5(x.last_in)}"></label><label>نشط<select name="act"><option value="true">نعم</option><option value="false" ${x.active ? '' : 'selected'}>لا</option></select></label>
        <label>الاستراحة من<input type="time" name="bf" value="${t5(x.break_from)}"></label><label>الاستراحة إلى<input type="time" name="bt" value="${t5(x.break_to)}"></label></form>
        <p class="hint">الاستراحة تُخصم تلقائياً من ساعات العامل (ساعة أو ساعتين حسب المشروع). التسجيل يفتح قبل البداية بساعتين.</p>
        <label class="card sm" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;background:#F7F8FC;box-shadow:none"><input type="checkbox" id="sAll" style="width:22px;height:22px;min-height:0;flex:none;margin-top:3px"><span><b>طبّق هذا الشفت على كل عمال المشروع</b><br><small class="mut">ينتقل له كل عمال «${esc(pName(x.project_id))}» اللي على نفس النوع (النهاري للنهاري والليلي لليلي)${(() => { const n = shiftTargets(x.project_id, x.kind, x.id).length; return n ? ` — ${n} عامل الحين على شفت ثاني` : ''; })()}. وتقدر تعدّل أي عامل لحاله من ملفه ← التعيين.</small></span></label>
        <div class="row2"><button class="ghost" id="sx">إلغاء</button><button class="btn" id="ss">حفظ</button></div>`, 'rtl');
      s.q('#sx').onclick = s.close;
      s.q('#ss').onclick = async () => { const f = s.q('#sf').elements, o = { project_id: x.project_id, name: f.nm.value, kind: f.kind.value, start_t: f.s.value, end_t: f.e.value, last_in: f.li.value, break_from: f.bf.value || null, break_to: f.bt.value || null, active: f.act.value === 'true' };
        const all = s.q('#sAll').checked;
        if (!await run(d.id ? sb.from('shifts').update(o).eq('id', x.id) : sb.from('shifts').insert(o), 'تم حفظ الشفت')) return;
        s.close(); if (!all) return;
        const sh = d.id ? D_().shifts.find(z => z.id === x.id) : D_().shifts.filter(z => z.project_id === o.project_id && z.name === o.name && z.kind === o.kind).sort((a, b) => b.id - a.id)[0];
        if (!sh) return toast('ما لقيت الشفت بعد الحفظ، حدّث الصفحة وجرب', true);
        if (!sh.active) return toast('الشفت غير نشط، ما تم تطبيقه على العمال', true);
        const ws = shiftTargets(sh.project_id, sh.kind, sh.id);
        if (!ws.length) return toast('كل عمال المشروع على هذا الشفت أصلاً');
        await run(sb.from('codes').update({ shift_id: sh.id, shift: sh.kind }).in('code', ws.map(c => c.code)), `تم تطبيق الشفت على ${ws.length} عامل ✅`); };
      return;
    }
    case 'winAdd': return run(sb.from('ot_windows').insert({ project_id: +d.p, from_day: el.f.value, to_day: el.t.value, until_t: el.u.value || null, note: el.n.value || null }), 'أُضيف الأوفر تايم المعتمد');
    case 'winDel': if (!confirm('حذف؟')) return; return run(sb.from('ot_windows').delete().eq('id', d.id), 'حُذف');
    case 'carAdd': { const r = await run(sb.from('equipment').insert({ id: el.elements.eid.value.trim(), plate: el.elements.pl.value.trim() || null, kind: el.elements.eid.value.trim().split(' ')[0], cat: 'car', holder: el.elements.h.value.trim() || null }), 'أُضيفت السيارة'); return r; }
    case 'eqAdd': return run(sb.from('equipment').insert({ id: el.elements.eid.value.trim(), plate: el.elements.pl.value.trim() || null, kind: el.elements.k.value.trim() || null }), 'أُضيفت المعدة');
    case 'eqBroken': { const e = eqOf(d.id); if (e.status === 'broken') return run(sb.from('equipment').update({ status: 'ok', broken_note: null }).eq('id', d.id), 'المعدة سليمة'); const n = prompt('وصف العطل:'); if (n == null) return; return run(sb.from('equipment').update({ status: 'broken', broken_note: n }).eq('id', d.id), 'تم تعليم المعدة كمعطلة'); }
    case 'eqEdit': {
      const e = eqOf(d.id);
      const s = sheet(`<h3>المعدة ${esc(e.id)}</h3><form class="frm1" id="ef"><label>رقم اللوحة<input name="plate" value="${esc(e.plate || '')}"></label><label>النوع<input name="kind" value="${esc(e.kind || '')}"></label><label>المشروع<select name="project_id"><option value="">—</option>${D.projects.map(p => `<option value="${p.id}" ${e.project_id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><label>انتهاء الاستمارة<input name="istimara_exp" type="date" value="${e.istimara_exp || ''}"></label><label>انتهاء التأمين<input name="insurance_exp" type="date" value="${e.insurance_exp || ''}"></label><label>الفحص الدوري ينتهي<input name="inspection_exp" type="date" value="${e.inspection_exp || ''}"></label><label>انتهاء بطاقة التشغيل (كرت التشغيل)<input name="opcard_exp" type="date" value="${e.opcard_exp || ''}"></label><label>نوعها<select name="cat"><option value="truck" ${isCar(e) ? '' : 'selected'}>قلاب / معدة</option><option value="car" ${isCar(e) ? 'selected' : ''}>سيارة ميدانية للمؤسسة</option></select></label><label>مين يستخدمها<input name="holder" value="${esc(e.holder || '')}" placeholder="مثل: المشرف الميداني"></label><label>ملاحظة<input name="note" value="${esc(e.note || '')}"></label></form><div class="row2"><button class="ghost" id="ex">إلغاء</button><button class="btn" id="es">حفظ</button></div>`, 'rtl');
      { // أرشيف المعدة: صور المخالفات وملفات الحوادث
        const vs = (D.viols || []).filter(v => v.equipment_id === e.id && v.photo_path), as = (D.accs || []).filter(x => x.equipment_id === e.id && (x.media || []).length);
        s.q('#ef').insertAdjacentHTML('afterend', `<div class="card sm"><h4 style="margin:0 0 6px">🗂 أرشيف المعدة</h4>${vs.length || as.length ? '' : '<p class="mut sm">ما فيه صور مخالفات أو ملفات حوادث على هذي المعدة.</p>'}
          ${vs.map(v => `<div class="li"><span>🚦 مخالفة ${fDT(v.at)}${v.amount ? ' · ' + money(v.amount) + ' ريال' : ''}</span>${thumb(v.photo_path, 'th sm')}</div>`).join('')}
          ${as.map(x => `<div class="li"><span>🚨 حادث ${fDT(x.at)}</span><span class="ph2">${x.media.map(m => thumb(m, 'th sm')).join('')}</span></div>`).join('')}</div>`);
        signMedia(s);
        if (typeof eqHistory === 'function') eqHistory(e.id).then(h => { if (!h || !s.isConnected) return; s.q('#ef').parentNode.insertAdjacentHTML('beforeend', h); signMedia(s); });
      }
      s.q('#ex').onclick = s.close;
      s.q('#es').onclick = async () => { const o = {}; new FormData(s.q('#ef')).forEach((v, k) => o[k] = v || null); o.project_id = o.project_id ? +o.project_id : null; if (await run(sb.from('equipment').update(o).eq('id', e.id), 'تم')) s.close(); };
      return;
    }
    case 'itAdd': case 'itDel': {
      const L_ = itemTypes().slice();
      if (act === 'itAdd') { const n = el.n.value.trim(); if (!n) return; if (L_.some(t => t.n === n)) return toast('النوع موجود', true); L_.push({ n, s: +el.s.value }); }
      else { if (!confirm(`حذف النوع «${L_[+d.id].n}»؟ البنود المسجلة قبل تبقى زي ما هي.`)) return; L_.splice(+d.id, 1); }
      const r = await sb.from('settings').update({ item_types: L_ }).eq('id', 1);
      if (r.error && /item_types/.test(errMsg(r.error))) return toast('شغّل التحديث رقم 24 في Supabase أولاً', true);
      return run(Promise.resolve(r), act === 'itAdd' ? 'أُضيف النوع' : 'حُذف النوع');
    }
    case 'settings': { const o = {}; new FormData(el).forEach((v, k) => o[k] = v); return run(sb.from('settings').update(o).eq('id', 1), 'تم حفظ الإعدادات'); }
    case 'invite': return run(sb.from('staff_invites').insert({ email: el.e.value.trim().toLowerCase(), role: el.r.value }), 'تمت الدعوة');
    case 'invShare': {
      const m = `السلام عليكم\nتمت إضافتك في لوحة إدارة «${st().company || 'تحضير'}» بصلاحية: ${ROLE_AR[d.r]}.\n\n1) افتح الرابط:\n${location.origin + location.pathname}#admin\n2) اضغط «حساب جديد»\n3) اكتب اسمك، وهذا البريد بالضبط: ${d.e}\n4) اختر كلمة مرور (8 أحرف أو أكثر) واحفظها عندك\n5) اضغط «إنشاء الحساب»\n\nبعدها تدخل دائماً من نفس الرابط بـ «دخول».`;
      return navigator.share ? navigator.share({ text: m }).catch(() => { }) : navigator.clipboard.writeText(m).then(() => toast('تم نسخ رسالة الدعوة، الصقها في واتساب'));
    }
    case 'invDel': return run(sb.from('staff_invites').delete().eq('email', d.e));
    case 'staffActive': return run(sb.from('staff').update({ active: d.v === 'true' }).eq('id', d.id), 'تم');
    case 'staffDel': if (!confirm('حذف هذا الشخص من الإدارة؟')) return; return run(sb.from('staff').delete().eq('id', d.id), 'حُذف');
    case 'staffProj': {
      const x = D.staff.find(s => s.id === d.id);
      const s = sheet(`<h3>مشاريع ${esc(x.name || x.email)}</h3><div class="chips">${D.projects.map(p => `<label class="chk2"><input type="checkbox" value="${p.id}" ${(x.projects || []).includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}</div><p class="hint">بدون اختيار = يرى كل المشاريع</p><div class="row2"><button class="ghost" id="qx">إلغاء</button><button class="btn" id="qs">حفظ</button></div>`, 'rtl');
      s.q('#qx').onclick = s.close;
      s.q('#qs').onclick = async () => { const v = [...s.querySelectorAll('input:checked')].map(i => +i.value); if (await run(sb.from('staff').update({ projects: v.length ? v : null }).eq('id', d.id), 'تم')) s.close(); };
      return;
    }
    case 'saveBank': {
      const by = {}; app().querySelectorAll('[data-bank]').forEach(i => { (by[i.dataset.bank] = by[i.dataset.bank] || { code: i.dataset.bank })[i.dataset.k] = i.value.trim().replace(/\s/g, i.dataset.k === 'iban' ? '' : ' ') || null; });
      return run(sb.from('worker_bank').upsert(Object.values(by)), 'تم حفظ البنوك');
    }
    case 'csvMudad': case 'csvSlips': {
      const rows = [['الرمز', 'الاسم', 'الاسم بالإنجليزي', 'رقم الهوية/الإقامة', 'الجنسية', 'المهنة', ...(act === 'csvMudad' ? ['البنك', 'الآيبان'] : []), 'الراتب', 'أيام العمل', 'أيام ناقصة', 'غياب', 'إجازة', 'الساعات', 'أيام معتمدة', 'ساعات معتمدة', 'طريقة الاستلام', 'الأساسي', 'أوفر تايم (ساعات)', 'أوفر تايم (مبلغ)', 'تسوية الشهر', 'مكافآت', 'خصومات', 'سلف', 'حساب النظام', 'المبلغ النهائي', 'التقييم', 'الحالة']];
      D.codes.filter(c => c.status !== 'free' && c.start_date).forEach(c => {
        const p = payOf(c), b = D.bank.find(x => x.code === c.code) || {}, s = D.slips.find(x => x.code === c.code);
        rows.push([c.code, c.name, c.name_en, c.iqama_no, c.nationality, c.profession, ...(act === 'csvMudad' ? [b.bank, b.iban] : []), c.salary, p.present, p.short, p.abs, p.lvDays, Math.round(hNum(p.ms) * 100) / 100, s?.appr_days ?? '', s?.appr_hours ?? '', (c.pay_method || (c.sponsored === false ? 'cash' : 'bank')) === 'cash' ? 'كاش' : 'تحويل', p.base, p.otH, p.otAmt, p.settle, p.bonus, p.ded, p.adv, p.system, p.final, s?.rating || p.grade, s?.status === 'approved' ? 'معتمد' : 'غير معتمد']);
      });
      return csvDownload(`${act === 'csvMudad' ? 'مدد' : 'رواتب'}-${A.ym}.csv`, rows, act === 'csvMudad' ? 'كشف تجهيز مدد (البنوك والرواتب)' : 'كشف رواتب العمال', ['الراتب', 'الأساسي', 'أوفر تايم (ساعات)', 'أوفر تايم (مبلغ)', 'تسوية الشهر', 'مكافآت', 'خصومات', 'سلف', 'حساب النظام', 'المبلغ النهائي']);
    }
    case 'csvDays': case 'csvDaysExc': {
      const rows = [['التاريخ', 'الرمز', 'العامل', 'الحالة', 'البداية', 'النهاية', 'المعدة', 'العداد بداية', 'العداد نهاية', 'الساعات', 'أوفر تايم', 'العذر', 'قرار العذر']];
      activeCodes().forEach(c => payOf(c).days.filter(x => x.kind !== 'na' && x.kind !== 'pre' && (act === 'csvDays' || x.e)).forEach(x => rows.push([x.ds, c.code, c.name, { full: 'كامل', open: 'دوام مفتوح', short: 'ناقص', none: 'بدون تسجيل', abs: 'غياب', sick: 'مرض', leave: 'إجازة', fri: 'جمعة', live: 'جاري', today: 'اليوم', susp: 'موقوف (جزاء)' }[x.kind] || x.kind, x.a?.in_at ? fT(x.a.in_at) : '', x.a?.out_at ? fT(x.a.out_at) : '', x.a?.equipment_id || '', x.a?.meter_in ?? '', x.a?.meter_out ?? '', hNum(x.h) || '', hNum(x.ot) || '', x.e?.text || '', x.e ? ({ pending: 'بانتظار القرار', reject: 'مرفوض', hours: 'حسب ساعاته', full: 'يوم كامل', p75: '75%', half: 'نصف يوم', custom: 'مبلغ محدد' }[x.e.decision] || x.e.decision) + (x.e.forgiven_at ? ' (سومح)' : '') : ''])));
      return csvDownload(`أيام-${A.ym}${act === 'csvDaysExc' ? '-أعذار' : ''}.csv`, rows, act === 'csvDaysExc' ? 'الأيام التي فيها أعذار' : 'سجل أيام العمل');
    }
    default: return aActField(act, d, el, ev, run);
    case 'backup': {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ at: new Date().toISOString(), data: D }, null, 1)], { type: 'application/json' })); a.download = `tahdeer-backup-${today}.json`; a.click(); return;
    }
  }
}
// تغيير صلاحية الموظف من القائمة
document.addEventListener('change', e => { const s = e.target.closest?.('[data-a2="role"]'); if (!s) return; sb.from('staff').update({ role: s.value }).eq('id', s.dataset.id).then(async r => { if (r.error) toast(friendly(r.error), true); else { toast('تم تغيير الصلاحية'); await aLoad(); aRender(true); } }); });
function friendly(e) {
  const m = errMsg(e);
  if (/codes_eq_shift_uq/.test(m)) return 'هذه المعدة عليها سائق في نفس الشفت';
  if (/duplicate key/.test(m)) return 'موجود مسبقاً';
  if (/row-level security|permission denied/i.test(m)) return 'ليس لديك صلاحية لهذا الإجراء';
  return m;
}

function editDay(code, ds) {
  const D = D_(), a = attOf(code, ds) || {}, c = cOf(code), tm = d => d ? new Date(d).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) : '';
  const s = sheet(`<h3>${esc(c.name)} — ${ds}</h3><form id="df" class="frm">
    <label>الحالة<select name="st">${[['present', 'حضور'], ['manual', 'حضور يدوي'], ['absent', 'غياب'], ['leave', 'إجازة مدفوعة']].map(([k, l]) => `<option value="${k}" ${(a.status || 'manual') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>المعدة<select name="eq"><option value="">—</option>${D.equipment.map(e => `<option ${(a.equipment_id || c.equipment_id) === e.id ? 'selected' : ''}>${esc(e.id)}</option>`).join('')}</select></label>
    <label>وقت البداية<input name="in" type="time" value="${tm(a.in_at)}"></label><label>وقت النهاية<input name="out" type="time" value="${tm(a.out_at)}"></label>
    <label>أو اكتب عدد الساعات (يحسب وقت النهاية لحاله)<input name="hrs" type="number" step="0.25" min="0.25" max="24" dir="ltr" placeholder="مثلاً 10" value="${a.in_at && a.out_at ? Math.round((new Date(a.out_at) - new Date(a.in_at)) / 9e5) / 4 : ''}"></label>
    <label>عداد البداية<input name="mi" type="number" step="0.1" value="${a.meter_in ?? ''}" dir="ltr"></label><label>عداد النهاية<input name="mo" type="number" step="0.1" value="${a.meter_out ?? ''}" dir="ltr"></label>
    <label>أوفر تايم<select name="ot"><option value="">لم يسجل</option><option value="1" ${a.ot_claim ? 'selected' : ''}>سجل أوفر تايم</option></select></label>
    <label>ملاحظة الإدارة<input name="note" value="${esc(a.note || '')}"></label></form>
    <div class="row2"><button class="ghost" id="dx">إلغاء</button><button class="btn" id="ds">حفظ</button></div>${a.id && isMgr() ? '<button class="ghost xs red" id="dd">حذف السجل</button>' : ''}`, 'rtl');
  s.q('#dx').onclick = s.close;
  { const f = s.q('#df').elements, mm = v => { const [h, m] = v.split(':'); return +h * 60 + +m; }, hm = n => { n = ((Math.round(n) % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
    f.hrs.oninput = () => { const h = +f.hrs.value; if (!(h > 0)) return; if (!f.in.value) f.in.value = (shiftOf(c, D.shifts)?.start || '07:00').slice(0, 5); f.out.value = hm(mm(f.in.value) + h * 60); };
    const back = () => { if (f.in.value && f.out.value) { let d = mm(f.out.value) - mm(f.in.value); if (d <= 0) d += 1440; f.hrs.value = Math.round(d / 15) / 4; } };
    f.in.onchange = () => f.hrs.value && +f.hrs.value > 0 && f.out.value ? f.hrs.oninput() : back(); f.out.onchange = back; }
  s.q('#ds').onclick = async () => {
    const f = s.q('#df').elements, o = { status: f.st.value, note: f.note.value || null, equipment_id: f.eq.value || null, meter_in: f.mi.value === '' ? null : +f.mi.value, meter_out: f.mo.value === '' ? null : +f.mo.value, ot_claim: f.ot.value === '1' };
    o.in_at = f.in.value ? at(ds, f.in.value).toISOString() : null;
    o.out_at = f.out.value ? (() => { let x = at(ds, f.out.value); if (o.in_at && x < new Date(o.in_at)) x = at(addDays(ds, 1), f.out.value); return x.toISOString(); })() : null;
    if (o.status === 'present' && !a.id) o.status = 'manual';
    const r = await (a.id ? sb.from('attendance').update(o).eq('id', a.id) : sb.from('attendance').insert({ ...o, code, day: ds, project_id: c.project_id }));
    if (r.error) return toast(friendly(r.error), true);
    if (!c.start_date && o.in_at) await sb.from('codes').update({ start_date: ds }).eq('code', code);
    s.close(); toast('تم الحفظ'); await aLoad(); aRender(true);
  };
  s.q('#dd') && (s.q('#dd').onclick = async () => { if (!confirm('حذف سجل هذا اليوم؟')) return; const r = await sb.from('attendance').delete().eq('id', a.id); if (r.error) return toast(friendly(r.error), true); s.close(); await aLoad(); aRender(true); });
}

async function printSlip(code) {
  const D = D_(), c = cOf(code), p = payOf(c), s = D.slips.find(x => x.code === code) || {}, items = D.items.filter(i => i.code === code);
  const title = `ورقة حساب ${c.name || code} — ${A.ym}`;
  docShow({ title, name: title, cat: 'timesheets', ym: A.ym, html: await docWrap(title, `<div class="ps">
  <h2>ورقة حساب التمشيط — شهر ${A.ym}</h2><p>العامل: <b>${esc(c.name)}</b> ${esc(c.name_en || '')} · الرمز ${c.code} · الهوية ${esc(c.iqama_no || '—')} · ${esc(c.nationality || '')} · ${esc(c.profession || '')} · المعدة ${esc(c.equipment_id || '—')} · بداية العمل ${c.start_date || '—'}</p>
  <table><tr><th>البند</th><th>القيمة</th></tr><tr><td>أيام العمل / ناقصة / غياب / إجازة</td><td>${p.present} / ${p.short} / ${p.abs} / ${p.lvDays}</td></tr><tr><td>مجموع الساعات</td><td>${hT(p.ms)}</td></tr>${s.appr_days != null || s.appr_hours != null ? `<tr><td><b>المعتمد: أيام · ساعات</b></td><td><b>${s.appr_days ?? p.present} يوم · ${s.appr_hours ?? Math.round(hNum(p.ms))} ساعة</b></td></tr>` : ''}<tr><td>التقييم</td><td>${esc(s.rating || p.grade)} (${p.pct}%)</td></tr>
  <tr><td>الأساسي</td><td>${money(p.base)}</td></tr><tr><td>الأوفر تايم (${p.otH} ساعة)</td><td>+${money(p.otAmt)}</td></tr>${p.settle ? `<tr><td>تسوية الشهر الثابت</td><td>${money(p.settle)}</td></tr>` : ''}
  ${items.map(i => `<tr><td>${itemLabel(i)}: ${esc(i.reason)}</td><td>${i.kind === 'bonus' ? '+' : '−'}${money(i.amount)}</td></tr>`).join('')}
  ${D.advs.filter(a => a.code === code && a.month === A.ym && a.status === 'approved').map(a => `<tr><td>سلفة</td><td>−${money(a.amount)}</td></tr>`).join('')}
  <tr><td>حساب النظام</td><td>${money(p.system)}</td></tr><tr class="t"><td>المبلغ النهائي ${s.final_amount != null ? '(يدوي: ' + esc(s.final_reason || '') + ')' : ''}</td><td>${money(p.final)} ريال</td></tr><tr><td>الحالة</td><td>${s.status === 'approved' ? 'معتمد ' + (s.approved_at ? rDate(s.approved_at) : '') : 'غير معتمد'}</td></tr></table>
  <table><tr><th>التاريخ</th><th>اليوم</th><th>الدوام</th><th>المعدة</th><th>الساعات</th><th>أوفر تايم</th><th>المستحق</th><th>العذر</th></tr>${p.days.filter(x => x.kind !== 'na' && x.kind !== 'pre').map(x => `<tr><td>${x.icon} ${x.ds}</td><td>${new Date(x.ds + 'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long' })}</td><td>${x.a?.in_at ? fT(x.a.in_at) + ' – ' + (x.a.out_at ? fT(x.a.out_at) : '') : x.lv ? 'إجازة' : ''}</td><td>${esc(x.a?.equipment_id || '')}</td><td>${x.h ? hNum(x.h) : ''}</td><td>${x.ot ? hNum(x.ot) : ''}</td><td>${x.kind === 'today' ? '' : money(x.amt + x.otAmt)}</td><td>${esc(x.e?.text || '')}${x.e ? ' (' + (x.e.forgiven_at ? 'رُفض ثم سومح: ' : '') + ({ pending: 'قيد المراجعة', hours: 'حسب ساعاته', full: 'يوم كامل', p75: '75%', half: 'نصف يوم', custom: money(x.e.amount), reject: 'مرفوض' }[x.e.decision]) + (x.e.forgive_note ? ' — ' + esc(x.e.forgive_note) : '') + ')' : ''}</td></tr>`).join('')}</table>
  <table style="margin-top:30px;border:0"><tr><td style="border:0;text-align:center">توقيع العامل<br><br>__________</td><td style="border:0;text-align:center">المحاسب<br><br>__________</td><td style="border:0;text-align:center">الإدارة<br><br>__________</td></tr></table></div>`, { css: 'body{font-size:12px}.ps table{width:100%;border-collapse:collapse;margin-top:8px}.ps td,.ps th{border:1px solid #999;padding:3px 5px;text-align:right}.ps th{background:#eef1f6}.ps .t{font-size:15px;font-weight:bold;background:#f0fdf4}.ps h2{margin:4px 0;font-size:17px;text-align:center}' }) });
}

/* ---------- استرجاع تسجيلات ما وصلت: صورة السيلفي وصلت للتخزين لكن سجل الحضور ما انحفظ ---------- */
const isStaffW = () => ['owner', 'supervisor'].includes(role()) || isMgr();
function orphBox() {
  const o = A.orph;
  let h = `<section class="card"><h3>📷 تسجيلات ما وصلت</h3><p class="mut sm">لو عامل سجّل حضوره وما ظهر هنا، اضغط «افحص». يدوّر على صور السيلفي اللي وصلت بدون سجل حضور، وتقدر تعتمدها بوقتها الصحيح.</p>
    <button class="btn xs" onclick="orphScan()" ${o === 'busy' ? 'disabled' : ''}>${o === 'busy' ? 'جاري الفحص…' : 'افحص آخر ٣ أيام'}</button>`;
  if (Array.isArray(o)) {
    h += o.length ? o.map((x, i) => `<div class="li"><span>${thumb(x.path, 'th sm')} <b>${esc(cName(x.code))}</b> · ${x.day} · الساعة <b dir="ltr">${fT(x.at)}</b> · ${x.kind === 'in' ? 'بداية دوام' : x.kind === 'out' ? 'نهاية دوام' : 'مكررة'}</span>
      ${x.kind !== 'dup' ? `<button class="btn green xs" onclick="orphFix(${i})">${x.kind === 'in' ? 'اعتمده حضور' : 'اعتمده انصراف'}</button>` : '<small class="mut">موجود مسبقاً</small>'}</div>`).join('')
      + (o.some(x => x.kind !== 'dup') ? `<button class="btn xs" style="margin-top:8px" onclick="orphFixAll()">اعتماد الكل</button>` : '')
      : '<p class="tag green" style="margin-top:8px">ما فيه صور بدون تسجيل ✅</p>';
  }
  return h + '</section>';
}
async function orphScan() {
  A.orph = 'busy'; aRender(true);
  try {
    const today = rDate(), from = addDays(today, -3), out = [];
    const { data: att, error } = await sb.from('attendance').select('*').gte('day', addDays(from, -1)); if (error) throw error;
    const used = new Set(); (att || []).forEach(a => { if (a.in_photo) used.add(a.in_photo); if (a.out_photo) used.add(a.out_photo); });
    const yms = [...new Set([rYM(), from.slice(0, 7)])];
    const codes = D_().codes.filter(c => c.status !== 'free');
    for (const c of codes) for (const ym of yms) {
      const dir = `${c.code}/${ym}`, { data: fl } = await sb.storage.from('media').list(dir, { limit: 1000 });
      for (const f of fl || []) {
        if (!/-photo\.(jpg|jpeg|png)$/i.test(f.name)) continue;
        const path = `${dir}/${f.name}`, ts = +f.name.split('-')[0]; if (used.has(path) || !ts) continue; used.add(path);
        const at = new Date(ts), sh = shiftOf(c, D_().shifts); let day = rDate(at);
        if (sh.kind === 'night' && +new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(at) < 12) day = addDays(day, -1);
        if (day < from) continue;
        out.push({ code: c.code, path, at: at.toISOString(), day });
      }
    }
    out.sort((a, b) => a.at < b.at ? -1 : 1);
    const rows = (att || []).map(a => ({ ...a }));
    for (const x of out) {
      const a = rows.find(r => r.code === x.code && r.day === x.day);
      if (!a) { x.kind = 'in'; rows.push({ code: x.code, day: x.day, in_at: x.at, out_at: null }); }
      else if (!a.out_at && x.at > a.in_at) { x.kind = 'out'; a.out_at = x.at; }
      else x.kind = 'dup';
    }
    A.orph = out;
  } catch (e) { A.orph = null; toast(friendly(e), true); }
  aRender(true);
}
async function orphFix(i, quiet) {
  const x = A.orph[i]; if (!x || x.done || x.kind === 'dup') return true;
  const c = D_().codes.find(z => z.code === x.code) || {}, sh = shiftOf(c, D_().shifts);
  const r = x.kind === 'in'
    ? await sb.from('attendance').insert({ code: x.code, day: x.day, in_at: x.at, in_photo: x.path, status: 'present', shift: sh.kind, shift_id: c.shift_id || null, project_id: c.project_id || null, equipment_id: c.equipment_id || null, note: 'استُرجع من صورة التسجيل' })
    : await sb.from('attendance').update({ out_at: x.at, out_photo: x.path }).eq('code', x.code).eq('day', x.day).is('out_at', null);
  if (r.error) { toast(friendly(r.error), true); return false; }
  x.done = 1; x.kind = 'dup';
  if (!quiet) { toast('تم الاعتماد ✅'); await aLoad(); aRender(true); }
  return true;
}
async function orphFixAll() {
  if (!confirm('اعتماد كل التسجيلات بوقت صورها؟')) return;
  let n = 0; for (let i = 0; i < A.orph.length; i++) { if (A.orph[i].kind !== 'dup') { if (!await orphFix(i, true)) break; n++; } }
  toast(`تم اعتماد ${n} تسجيل ✅`); await aLoad(); aRender(true);
}

/* ---------- مسامحة العامل بعد رفض العذر: الرفض يبقى مسجّل، والمسامحة تنضاف فوقه ---------- */
function forgiveSheet(id) {
  const D = D_(), e = D.excuses.find(x => x.id === id); if (!e) return;
  const c = cOf(e.code), p = payCalc(c, e.day.slice(0, 7), ctxFor(c));
  const opts = [['full', 'يوم كامل', p.daily], ['p75', '75%', r2(p.daily * .75)], ['half', 'نصف يوم', r2(p.daily / 2)], ['custom', 'مبلغ آخر', null]];
  const s = sheet(`<h3>🤝 مسامحة ${esc(c.name)} — ${e.day}</h3><p class="mut sm">العذر انرفض. المسامحة تحسب له المبلغ اللي تختاره، ويبقى مكتوب في التمشيط إنه «رُفض ثم سومح».</p>
    <div class="seg wide" id="fo">${opts.map(([k, l, v], i) => `<button type="button" data-v="${k}" class="${i ? '' : 'on'}">${l}${v != null ? `<br><b>${money(v)}</b>` : ''}</button>`).join('')}</div>
    <label class="frm1" id="fcl" hidden>المبلغ<input id="fam" type="number" step="0.01" min="0" dir="ltr"></label>
    <label class="frm1">سبب المسامحة (إلزامي)<input id="fn" placeholder="مثال: ظرف عائلي ثبت لاحقاً"></label>
    <div class="row2"><button class="ghost" id="fx">إلغاء</button><button class="btn green" id="fy">اعتماد المسامحة</button></div>`, 'rtl');
  let v = 'full';
  s.querySelectorAll('#fo button').forEach(b => b.onclick = () => { v = b.dataset.v; s.querySelectorAll('#fo button').forEach(x => x.classList.toggle('on', x === b)); s.q('#fcl').hidden = v !== 'custom'; });
  s.q('#fx').onclick = s.close;
  s.q('#fy').onclick = async () => {
    const note = s.q('#fn').value.trim(); if (!note) return toast('اكتب سبب المسامحة', true);
    let amount = null; if (v === 'custom') { amount = parseFloat(toLatin(s.q('#fam').value)); if (isNaN(amount)) return toast('اكتب المبلغ', true); }
    const r = await sb.from('excuses').update({ decision: v, amount, forgiven_at: new Date().toISOString(), forgive_note: note }).eq('id', id);
    if (r.error) return toast(friendly(r.error), true);
    s.close(); toast('تمت المسامحة'); await aLoad(); aRender(true);
  };
}

/* ---------- الإشعارات القوية على جهاز الإدارة ---------- */
function aPushCard(full) {
  if (!PUSH_READY) return '';
  const on = pushOn_();
  if (on && !full) return '';
  if (!pushOk()) return /iPhone|iPad|iPod/.test(navigator.userAgent) ? `<div class="bar warn">🔔 عشان توصلك الإشعارات في الآيفون: اضغط زر المشاركة ← «إضافة إلى الشاشة الرئيسية» وافتح التطبيق من هناك.</div>` : '';
  if (on) return `<div class="card sm"><h3>🔔 الإشعارات</h3><p class="mut sm">✅ شغالة على هذا الجهاز: يوصلك تنبيه قوي لما يصير حادث أو بنشر أو عطل، وتنبيه عادي للأعذار والرسائل والسلف${role() === 'supervisor' ? ' والديزل' : ''}.</p><div class="row2"><button class="ghost" onclick="pushTest()">إرسال إشعار تجربة</button><button class="ghost" onclick="pushDiag()">🔍 فحص</button></div></div>`;
  return `<div class="card sm pushc"><b>🔔 فعّل الإشعارات على هذا الجهاز</b><p class="mut sm">يوصلك تنبيه قوي على الجوال حتى لو التطبيق مقفل: حادث، بنشر، عطل، طلب بنشري. والأعذار والرسائل تنبيه عادي.</p><div class="row2"><button class="btn" onclick="aPushBtn()">تفعيل الإشعارات</button><button class="ghost" onclick="pushDiag()">🔍 فحص المشكلة</button></div></div>`;
}
async function aPushBtn() {
  const r = await pushOn();
  if (r === 'on') { toast('تم ✅ الإشعارات شغالة'); setTimeout(pushTest, 800); }
  else if (r === 'denied') pushDiag();
  if (r !== 'error' && r !== 'denied') aRender(true);
}
