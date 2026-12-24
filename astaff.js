/* =====================================================================
   متابعة الإدارة (للرئيس فقط): المدير التنفيذي، المشرفين، المحاسب
   - كل يوم: أول دخول وآخر نشاط وعدد مرات الفتح (staff_seen)
   - عدد التعديلات وكل تعديل سواه الشخص (من سجل التعديلات)
   ===================================================================== */


const SM = { seen: null, counts: null, audit: {}, err: null, busy: false, at: 0 };
async function smLoad(force) {
  if (SM.busy || (!force && SM.seen && Date.now() - SM.at < 6e4)) return;
  SM.busy = true;
  try {
    const from = addDays(rDate(), -30);
    const [a, b, k] = await Promise.all([
      sb.from('staff_seen').select('*').gte('day', from).order('day', { ascending: false }),
      sb.rpc('staff_audit_counts'),
      sb.from('staff_checkins').select('*').gte('day', from).order('at', { ascending: false })
    ]);
    SM.chk = k.error ? null : k.data || [];
    if (a.error) throw a.error;
    SM.seen = a.data || []; SM.counts = b.error ? [] : b.data || []; SM.err = null; SM.at = Date.now();
  } catch (e) { SM.err = /staff_seen|staff_audit|schema|function/i.test(errMsg(e)) ? 'fix17' : errMsg(e); }
  SM.busy = false;
  if (S.kind === 'staff' && A.tab === 'staffmon') aRender(true);
}
const agoAr = t => {
  if (!t) return 'ما دخل';
  const m = Math.round((Date.now() - new Date(t)) / 6e4);
  if (m < 2) return 'الحين';
  if (m < 60) return `قبل ${m} دقيقة`;
  if (m < 24 * 60) return `قبل ${Math.round(m / 60)} ساعة`;
  return `قبل ${Math.round(m / 1440)} يوم`;
};
const devAr = ua => !ua ? '' : /iPhone|iPad/.test(ua) ? 'آيفون' : /Android/.test(ua) ? 'أندرويد' : /Windows/.test(ua) ? 'كمبيوتر ويندوز' : /Mac/.test(ua) ? 'ماك' : 'جهاز آخر';
const ACT_AR = { insert: 'إضافة', update: 'تعديل', delete: 'حذف' };
const SKIP_K = ['synced_at', 'edited_by', 'decided_by', 'id', 'updated_at', 'created_at'];
function auditLine(x) {
  const code = String(x.row_key || '').split(':')[0], who = code && cOf(code).name ? cName(code) : '';
  const det = Object.entries(x.data || {}).filter(([k]) => !SKIP_K.includes(k)).map(([k, v]) => k + ': ' + (v === null ? '—' : typeof v === 'object' ? JSON.stringify(v) : v)).join(' · ').slice(0, 200);
  return `<div class="li audl"><span><b>${ACT_AR[x.action] || x.action}</b> · ${esc(TBL_AR[x.tbl] || x.tbl)}${who ? ' · ' + esc(who) : ''}<br><small class="mut wrapcell">${esc(det)}</small></span><small class="mut" dir="ltr">${rDate(x.at)} ${fT(x.at)}</small></div>`;
}

function aStaffMon() {
  if (!isOwnerR()) return '';
  if (A.smUid) return aStaffOne(A.smUid);
  if (!SM.seen && !SM.err) { smLoad(); return '<h2>متابعة الإدارة</h2><p class="mut">جاري التحميل…</p>'; }
  if (SM.err === 'fix17') return '<h2>متابعة الإدارة</h2><div class="bar warn">شغّل التحديث رقم 17 في Supabase عشان تشتغل هذي الصفحة.</div>';
  if (SM.err) return `<h2>متابعة الإدارة</h2><div class="bar bad">${esc(SM.err)}</div>`;
  smLoad();
  const D = D_(), today = rDate(), people = D.staff.filter(s => s.id !== S.session.user.id);
  const rows = people.map(s => {
    const seen = SM.seen.filter(x => x.uid === s.id), td = seen.find(x => x.day === today), last = seen[0];
    const c = SM.counts.find(x => x.uid === s.id) || {}, days7 = seen.filter(x => x.day >= addDays(today, -6)).length;
    return `<button class="card smrow" data-a="smOne" data-id="${s.id}"><div class="sp"><b>${esc(s.name || s.email)}</b><span class="tag ${s.active ? '' : 'red'}">${esc(ROLE_AR[s.role] || s.role)}${s.active ? '' : ' · موقوف'}</span></div>
      <div class="grid3"><div><small>آخر ظهور</small><b class="${last && Date.now() - new Date(last.last_at) < 15 * 6e4 ? 'green' : ''}">${esc(agoAr(last?.last_at))}</b></div>
        <div><small>اليوم</small><b>${td ? `${fT(td.first_at)}<br><small>إلى</small> ${fT(td.last_at)}` : '—'}</b></div>
        <div><small>تعديلات اليوم / ٧ أيام</small><b>${+c.today || 0} / ${+c.d7 || 0}</b></div></div>
      ${(() => { const k = (SM.chk || []).filter(x => x.uid === s.id && x.day === today); return k.length ? `<small>📍 وصل الموقع: ${k.map(x => fT(x.at) + (x.project_id ? ' · ' + esc(pName(x.project_id)) : '')).join('، ')}</small>` : ''; })()}
      <small class="mut">دخل ${days7} من آخر ٧ أيام${last?.ua ? ' · ' + devAr(last.ua) : ''}</small></button>`;
  }).join('');
  return `<h2>متابعة الإدارة</h2><p class="mut sm">المدير التنفيذي والمشرفين والمحاسب: متى دخلوا، وكم تعديل سووا. اضغط على أي شخص تشوف كل شي سواه. (هذي الصفحة لك أنت بس)</p>
    ${rows || '<p class="mut">ما فيه أحد غيرك في الإدارة. تضيفهم من «الإعدادات ← الإدارة».</p>'}`;
}
function aStaffOne(uid) {
  const D = D_(), s = D.staff.find(x => x.id === uid); if (!s) { A.smUid = null; return aStaffMon(); }
  const au = SM.audit[uid];
  if (!au) sb.rpc('staff_audit', { p_uid: uid, p_limit: 300 }).then(r => { SM.audit[uid] = r.error ? { err: errMsg(r.error) } : r.data || []; if (A.tab === 'staffmon' && A.smUid === uid) aRender(true); });
  const seen = (SM.seen || []).filter(x => x.uid === uid);
  const days = [...Array(14)].map((_, i) => addDays(rDate(), -i)).map(d => {
    const v = seen.find(x => x.day === d), n = Array.isArray(au) ? au.filter(x => rDate(x.at) === d).length : '…';
    return `<tr class="${isFri(d) ? 'fri' : ''}"><td>${d}</td><td>${v ? fT(v.first_at) : '—'}</td><td>${v ? fT(v.last_at) : '—'}</td><td>${v ? v.hits : 0}</td><td>${n}</td></tr>`;
  }).join('');
  return `<div class="sp"><h2>${esc(s.name || s.email)}</h2><button class="ghost xs" data-a="smBack">رجوع</button></div>
    <p><span class="tag">${esc(ROLE_AR[s.role] || s.role)}</span> <small class="mut" dir="ltr">${esc(s.email || '')}</small></p>
    <h3>الدخول آخر ١٤ يوم</h3><div class="tsw"><table class="tbl"><tr><th>اليوم</th><th>أول دخول</th><th>آخر نشاط</th><th>مرات الفتح</th><th>تعديلات</th></tr>${days}</table></div>
    ${(() => { const k = (SM.chk || []).filter(x => x.uid === uid); return SM.chk == null ? '' : `<h3>📍 تسجيل الوصول للمواقع</h3>${k.length ? `<section class="card">${k.map(chkLine).join('')}</section>` : '<p class="mut">ما سجّل وصول آخر ٣٠ يوم.</p>'}`; })()}
    <h3>كل تعديلاته (آخر ٣٠٠)</h3>
    ${!au ? '<p class="mut">جاري التحميل…</p>' : au.err ? `<div class="bar bad">${esc(au.err)}</div>` : au.length ? `<section class="card">${au.map(auditLine).join('')}</section>` : '<p class="mut">ما سوّى أي تعديل.</p>'}`;
}

/* ---------- تسجيل وصول المشرف الميداني للموقع (صورة + موقع) ---------- */
const AR_ = { list: null, busy: false, err: null };
const chkLine = x => `<div class="li"><span>${thumb(x.photo_path, 'th sm')} <b>${x.day} · ${fT(x.at)}</b><br><small class="mut">${esc(x.project_id ? pName(x.project_id) : 'بدون مشروع')}${x.dist_m != null ? ` · <span class="${x.dist_m > 500 ? 'red' : ''}">${x.dist_m} م من الموقع</span>` : x.lat == null ? ' · <span class="red">بدون موقع</span>' : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></span></div>`;
async function arLoad() {
  if (AR_.busy) return; AR_.busy = true;
  const r = await sb.from('staff_checkins').select('*').eq('uid', S.session.user.id).gte('day', addDays(rDate(), -6)).order('at', { ascending: false });
  AR_.busy = false; AR_.err = r.error ? (/staff_checkins|schema/i.test(errMsg(r.error)) ? 'fix30' : errMsg(r.error)) : null; AR_.list = r.data || [];
  if (A.tab === 'today') aRender(true);
}
function aArriveCard() {
  if (role() !== 'supervisor') return '';
  if (AR_.list == null && !AR_.err) arLoad();
  if (AR_.err === 'fix30') return '<div class="bar warn">تسجيل الوصول: شغّل التحديث رقم 30 في Supabase.</div>';
  const td = (AR_.list || []).filter(x => x.day === rDate());
  return `<section class="card" data-hl="arrive"><div class="sp"><b>📍 تسجيل وصولي للموقع</b><button class="btn sm" data-a="arrive">📷 وصلت</button></div>
    <small class="mut">كل ما توصل موقع: صوّر نفسك، ويتسجّل الوقت والمكان للرئيس.</small>
    ${td.length ? td.map(chkLine).join('') : '<p class="mut sm">ما سجّلت وصول اليوم.</p>'}</section>`;
}
async function arriveNow() {
  const D = D_(), ps = D.projects || [];
  const el = sheet(`<h3>📍 تسجيل وصول</h3><label class="fl">الموقع / المشروع<select id="ap"><option value="">— بدون —</option>${ps.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
    <label class="fl">ملاحظة (اختياري)<input id="an" maxlength="300"></label>
    <div class="row2"><button class="ghost" id="ac">إلغاء</button><button class="btn" id="ao">📷 صوّر نفسك</button></div>`);
  const r = await new Promise(res => { el.q('#ac').onclick = () => { el.close(); res(null); }; el.q('#ao').onclick = () => { const v = { p: el.q('#ap').value, n: el.q('#an').value.trim() }; el.close(); res(v); }; });
  if (!r) return;
  const loc = getLoc(), ph = await capture('selfie'); if (!ph) return;
  const g = await loc;
  try {
    const path = await uploadAdmin(ph);
    const x = await sb.from('staff_checkins').insert({ project_id: r.p ? +r.p : null, lat: g?.lat ?? null, lng: g?.lng ?? null, photo_path: path, note: r.n || null });
    if (x.error) return toast(/staff_checkins|schema/i.test(errMsg(x.error)) ? 'شغّل التحديث رقم 30 في Supabase' : errMsg(x.error), true);
    toast(g ? 'تم تسجيل وصولك ✅' : 'تم التسجيل بدون موقع (شغّل الـGPS)'); AR_.list = null; arLoad();
  } catch (e) { toast(errMsg(e), true); }
}

/* الربط مع لوحة الإدارة */
const _aActStaff = aActField;
aActField = async function (act, d, el, ev, run) {
  if (act === 'smOne') { A.smUid = d.id; SM.audit[d.id] = null; return aRender(); }
  if (act === 'smBack') { A.smUid = null; return aRender(); }
  if (act === 'arrive') return arriveNow();
  return _aActStaff(act, d, el, ev, run);
};
