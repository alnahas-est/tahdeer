/* =====================================================================
   الميدان (2): أضرار المعدات على العامل والقلاب، تغيير الكفرات بالفيديو،
   البنشري الخارجي، وأقساط المديونيات
   ===================================================================== */
'use strict';

/* ---------- اختيار صورة أو فيديو (تصوير مباشر أو من الجوال) ---------- */
function pickMediaFile(videoOk = true) {
  return new Promise(res => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = videoOk ? 'image/*,video/*' : 'image/*';
    f.onchange = async () => {
      const file = f.files[0]; if (!file) return res(null);
      if (/^video\//.test(file.type)) { if (file.size > 48e6) { toast('الفيديو كبير، أقصى حجم 48 ميقا', true); return res(null); } return res(await blobToDataURL(file)); }
      if (!/^image\//.test(file.type)) { toast('صورة أو فيديو فقط', true); return res(null); }
      const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), w = Math.min(1400, im.width), h = Math.round(w * im.height / im.width); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); res(c.toDataURL('image/jpeg', 0.75)); };
      im.onerror = () => res(null); im.src = URL.createObjectURL(file);
    };
    f.click();
  });
}
// صندوق ملفات داخل نموذج: يجمع صور وفيديوهات ويعرضها قبل الحفظ
function mediaBox(id, opts = {}) {
  return `<div class="mbx" id="${id}"${opts.video ? ' data-video="1"' : ''}${opts.single ? ' data-single="1"' : ''}><div class="row2 wrap">${opts.video ? '' : `<button type="button" class="ghost xs" data-mb="photo">📷 صورة</button>`}<button type="button" class="ghost xs" data-mb="${opts.video ? 'vlong' : 'video'}">🎥 تصوير فيديو</button><button type="button" class="ghost xs" data-mb="file">📁 من الجوال</button></div><div class="ph2 mbp"></div></div>`;
}
// الأزرار تشتغل بالتفويض: ما تحتاج ربط بعد كل رسم للصفحة
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-mb]'); if (!b) return;
  const box = b.closest('.mbx'); if (!box) return;
  ev.preventDefault(); ev.stopPropagation();
  const m = b.dataset.mb, vidOnly = !!box.dataset.video;
  const v = m === 'file' ? await pickMediaFile(true) : await capture(m, vidOnly ? 'ابدأ بتصوير لوحة القلاب، بعدين امشِ للكفرات وصوّر كل كفر تغيّر' : undefined);
  if (!v) return;
  if (vidOnly && !/^data:video/.test(v)) return toast('لازم فيديو', true);
  box._m = box.dataset.single || vidOnly ? [v] : [...(box._m || []), v];
  box.querySelector('.mbp').innerHTML = box._m.map(x => /^data:video/.test(x) ? `<video src="${x}" controls class="th"></video>` : `<img src="${x}" class="th" alt="">`).join('');
}, true);
const mediaOf = id => document.getElementById(id)?._m || [];
async function uploadAll(list) { const out = []; for (const v of list) out.push(await uploadAdmin(v)); return out; }
const lazyErr = (e, n) => /relation|does not exist|schema cache|column/i.test(errMsg(e)) ? `شغّل التحديث رقم ${n} في Supabase أولاً` : errMsg(e);

/* ---------- تحميل الجداول الجديدة (عند الحاجة) ---------- */
let DMG = null, DMG_ERR = '', TYRES = null, TYRE_ERR = '', DPLANS = null;
function dmgLoad() {
  sb.from('damages').select('*').order('day', { ascending: false }).order('id', { ascending: false }).then(r => {
    DMG_ERR = r.error ? lazyErr(r.error, 23) : ''; DMG = r.data || []; setTimeout(() => aRender(true), 0);
  });
}
function tyreLoad() {
  sb.from('tyre_changes').select('*').order('created_at', { ascending: false }).limit(400).then(r => {
    TYRE_ERR = r.error ? lazyErr(r.error, 23) : ''; TYRES = r.data || []; setTimeout(() => aRender(true), 0);
  });
}
function dplanLoad() {
  sb.from('debt_plans').select('*').then(r => { DPLANS = r.error ? [] : r.data || []; setTimeout(() => aRender(true), 0); });
}

/* ---------- أضرار المعدات ---------- */
const DMG_WHAT = ['ضرب الكلتش', 'ضرب القير', 'كسر مراية', 'كسر زجاج', 'صدمة / دعسة في البدي', 'كسر صدام', 'كفرات (إهمال)', 'تسريب بسبب إهمال', 'كسر قطعة'];
const DMG_ON = { pending: ['لم يتقرر', 'amber'], worker: ['على العامل', 'red'], company: ['على المؤسسة', ''], shared: ['مناصفة / جزء على العامل', 'red'] };
function fDmg() {
  if (DMG === null) { dmgLoad(); return '<p class="center mut">جاري التحميل…</p>'; }
  if (DMG_ERR) return `<div class="bar warn">${esc(DMG_ERR)}</div>`;
  const D = D_(), f = A.dmgF || {}, act = DMG.filter(x => x.status === 'active');
  const list = DMG.filter(x => (!f.c || x.code === f.c) && (!f.e || x.equipment_id === f.e));
  const yr = rDate().slice(0, 4), sumY = act.filter(x => x.day.startsWith(yr)).reduce((n, x) => n + (+x.cost || 0), 0);
  const onW = act.reduce((n, x) => n + (x.on_whom === 'worker' ? +x.cost || 0 : x.on_whom === 'shared' ? +x.worker_part || 0 : 0), 0);
  const form = isStaffW() ? `<details class="card"${DMG.length ? '' : ' open'}><summary><b>＋ تسجيل ضرر على عامل وقلاب</b></summary><form data-f="dmgAdd" class="frm">
      <label>العامل${wSel('c', '', true)}</label>
      <label>القلاب / المعدة${eSel('e', '')}</label>
      <label>التاريخ<input name="d" type="date" value="${rDate()}"></label>
      <label>وش صار<input name="w" list="dmgw" required placeholder="مثال: ضرب الكلتش"><datalist id="dmgw">${DMG_WHAT.map(x => `<option value="${x}">`).join('')}</datalist></label>
      <label>تكلفة الإصلاح (ريال)<input name="a" type="number" step="0.01" min="0" dir="ltr" placeholder="اختياري — تقدر تضيفها بعدين"></label>
      <label>على مين<select name="o">${Object.entries(DMG_ON).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label>اللي على العامل (للمناصفة)<input name="wp" type="number" step="0.01" min="0" dir="ltr"></label>
      <label>تفاصيل<input name="n" placeholder="مثال: نزّل القير وهو ماشي"></label>
      <label class="full">صور أو فيديو (دليل)${mediaBox('dmgM')}</label>
      <p class="hint full">إذا اخترت «على العامل» ينسجل المبلغ دين عليه في «المديونيات»، وتقدر تحدد له قسط شهري ينخصم من راتبه.</p>
      <button class="btn">حفظ</button></form></details>` : '';
  const card = x => {
    const [l, cl] = DMG_ON[x.on_whom] || DMG_ON.pending, vo = x.status === 'void';
    return `<div class="card sm${vo ? ' void' : ''}" data-hl="dmg-${x.id}"><div class="sp"><b>🔨 ${esc(x.what)}</b><span class="tag ${vo ? '' : cl}">${vo ? 'ملغى' : l}</span></div>
      <small>${x.day} · ${x.equipment_id ? `القلاب <b dir="ltr">${esc(x.equipment_id)}</b> · ` : ''}${x.code ? `<button class="lnk" data-w="${x.code}">${esc(x.person || cName(x.code))}</button>` : esc(x.person || '')}${x.cost != null ? ` · التكلفة <b>${money(x.cost)}</b>` : ''}${x.on_whom === 'shared' && x.worker_part ? ` · على العامل <b class="red">${money(x.worker_part)}</b>` : ''}</small>
      ${x.note ? `<small class="mut">${esc(x.note)}</small>` : ''}${vo && x.void_note ? `<small class="mut">سبب الإلغاء: ${esc(x.void_note)}</small>` : ''}
      ${(x.media || []).length ? `<div class="ph2">${x.media.map(m => thumb(m, 'th sm')).join('')}</div>` : ''}
      ${x.debt_id ? '<small class="mut">💳 مسجل دين عليه في المديونيات</small>' : ''}${x.by_name ? `<small class="mut">سجّله ${esc(x.by_name)}</small>` : ''}
      ${isStaffW() && !vo ? `<div class="acts">${x.on_whom !== 'worker' ? `<button class="ghost xs" data-a="dmgOn" data-id="${x.id}" data-v="worker">على العامل</button>` : ''}${x.on_whom !== 'company' ? `<button class="ghost xs" data-a="dmgOn" data-id="${x.id}" data-v="company">على المؤسسة</button>` : ''}${x.cost == null ? `<button class="ghost xs" data-a="dmgCost" data-id="${x.id}">＋ التكلفة</button>` : ''}<button class="ghost xs" data-a="dmgMedia" data-id="${x.id}">📎 إضافة صورة/فيديو</button><button class="ghost xs red" data-a="dmgVoid" data-id="${x.id}">إلغاء</button></div>` : ''}</div>`;
  };
  return `<h3>أضرار المعدات</h3><p class="mut sm">كل ضرر يسويه العامل في المعدة (ضرب كلتش، كسر، صدمة…) ينسجل على العامل وعلى رقم القلاب، ويطلع في ملف العامل وأرشيف القلاب.</p>${form}
    <div class="kpis"><div><small>تكلفة الأضرار ${yr}</small><b>${money(sumY)}</b></div><div><small>المحمّل على العمال</small><b class="red">${money(onW)}</b></div><div><small>عدد الحالات</small><b>${act.length}</b></div></div>
    <form data-f="dmgFilter" class="card send wrap"><select name="c"><option value="">كل العمال</option>${[...new Set(DMG.map(x => x.code).filter(Boolean))].map(c => `<option value="${c}" ${f.c === c ? 'selected' : ''}>${esc(cName(c))}</option>`).join('')}</select><select name="e"><option value="">كل القلابات</option>${[...new Set(DMG.map(x => x.equipment_id).filter(Boolean))].map(e => `<option ${f.e === e ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select><button class="ghost">عرض</button></form>
    ${list.map(card).join('') || '<p class="mut">ما فيه أضرار مسجلة.</p>'}`;
}
// تظهر في ملف العامل وأرشيف القلاب
function dmgFor(k, v) {
  if (DMG === null) { dmgLoad(); return ''; }
  const L_ = DMG.filter(x => x.status === 'active' && x[k] === v);
  if (!L_.length) return '';
  return `<section class="card"><h3>🔨 أضرار المعدات (${L_.length})</h3>${L_.map(x => `<div class="li"><span>${x.day} · <b>${esc(x.what)}</b>${k === 'code' ? (x.equipment_id ? ` · <span dir="ltr">${esc(x.equipment_id)}</span>` : '') : ' · ' + esc(x.person || cName(x.code))}${x.cost != null ? ' · ' + money(x.cost) : ''} <span class="tag ${(DMG_ON[x.on_whom] || DMG_ON.pending)[1]}">${(DMG_ON[x.on_whom] || DMG_ON.pending)[0]}</span></span><span>${(x.media || []).slice(0, 2).map(m => thumb(m, 'th sm')).join('')}</span></div>`).join('')}</section>`;
}

/* ---------- غسيل القلابات وتغيير الزيت (فيديو إلزامي) ---------- */
let CARE = null, CARE_ERR = '';
const CARE_K = { wash: ['🧽', 'غسيل'], oil: ['🛢', 'تغيير زيت'] }, CARE_DAYS_A = 14;
function careLoad() {
  if (careLoad.busy) return; careLoad.busy = 1;
  sb.from('truck_care').select('*').order('created_at', { ascending: false }).limit(800).then(r => {
    careLoad.busy = 0; CARE_ERR = r.error ? lazyErr(r.error, 26) : ''; CARE = r.error ? [] : r.data || []; setTimeout(() => aRender(true), 0);
  });
}
// القلابات اللي لها 14 يوم أو أكثر بدون غسيل (تبدأ من أول غسيل انسجل في النظام)
function careWashDue() {
  if (CARE === null || CARE_ERR) return [];
  const act = CARE.filter(x => x.status === 'active' && x.kind === 'wash'); if (!act.length) return [];
  const start = act.map(x => x.day).sort()[0], today = rDate(), out = [];
  D_().equipment.filter(e => e.cat !== 'car').forEach(e => {
    const last = act.filter(x => x.equipment_id === e.id).map(x => x.day).sort().pop() || null;
    const n = Math.floor((new Date(today) - new Date(last || start)) / 864e5);
    if (n >= CARE_DAYS_A) out.push({ e: e.id, last, n });
  });
  return out.sort((a, b) => b.n - a.n);
}
function fCare() {
  if (CARE === null) { careLoad(); return '<p class="center mut">جاري التحميل…</p>'; }
  if (CARE_ERR) return `<div class="bar warn">${esc(CARE_ERR)}</div>`;
  const k = A.careK || 'wash', f = A.careF || '', ym = rYM(), [ic, lb] = CARE_K[k];
  const act = CARE.filter(x => x.status === 'active'), list = CARE.filter(x => x.kind === k && (!f || x.equipment_id === f));
  const due = careWashDue();
  const form = isStaffW() ? `<details class="card"><summary><b>＋ تسجيل ${lb} (فيديو)</b></summary><form data-f="careAdd" class="frm"><input type="hidden" name="k" value="${k}">
      <label>القلاب${eSel('e', '')}</label><label>قراءة العداد<input name="m" type="number" step="0.1" min="0" dir="ltr" placeholder="اختياري"></label>
      <label class="full">ملاحظة<input name="n"></label>
      <div class="full"><div class="bar warn">🎥 الفيديو إلزامي: ابدأ بتصوير لوحة القلاب، ${k === 'wash' ? 'بعدين صوّر القلاب من كل جهة بعد الغسيل' : 'بعدين صوّر الزيت الجديد وهو ينصب وعداد القلاب'}.</div>${mediaBox('careM', { video: true })}</div>
      <button class="btn">حفظ</button></form></details>` : '';
  const stat = k === 'wash' ? `<section class="card sm"><b>🧽 حالة الغسيل لكل قلاب</b><p class="mut sm">التذكير لما يعدّي ${CARE_DAYS_A} يوم بدون غسيل. يطلع للإدارة في التنبيهات، وللسواق في جواله.</p>
      <div class="chips">${D_().equipment.map(e => { const last = act.filter(x => x.kind === 'wash' && x.equipment_id === e.id).map(x => x.day).sort().pop(); const d = due.find(z => z.e === e.id);
        return `<button data-a="careF" data-v="${esc(e.id)}" class="${f === e.id ? 'on' : ''} ${d ? 'red' : ''}" dir="ltr" data-hl="care-${esc(e.id)}">${esc(e.id)} · ${last ? last.slice(5) : '—'}${d ? ' · ⚠ ' + d.n + ' يوم' : ''}</button>`; }).join('')}</div></section>` : '';
  return `<h3>الغسيل والزيت</h3><p class="mut sm">السواق والبنشري يسجلونها من جوالهم، والمشرف من هنا. كل تسجيل معه فيديو يبدأ بلوحة القلاب.</p>
    <div class="seg"><button data-a="careK" data-v="wash" class="${k === 'wash' ? 'on' : ''}">🧽 الغسيل</button><button data-a="careK" data-v="oil" class="${k === 'oil' ? 'on' : ''}">🛢 تغيير الزيت</button></div>${form}
    <div class="kpis"><div><small>${lb} ${ym}</small><b>${act.filter(x => x.kind === k && x.day.startsWith(ym)).length}</b></div>${k === 'wash' ? `<div><small>متأخر غسيلها</small><b class="${due.length ? 'red' : ''}">${due.length}</b></div>` : ''}</div>
    ${stat}${f ? `<p><button class="ghost xs" data-a="careF" data-v="">✕ كل القلابات</button></p>` : ''}
    ${list.map(x => `<div class="card sm${x.status === 'void' ? ' void' : ''}"><div class="sp"><b>${ic} <span dir="ltr">${esc(x.equipment_id)}</span> · ${lb}</b><small class="mut">${x.day} ${fT(x.created_at)}</small></div>
      <small>${[x.meter != null ? 'العداد ' + x.meter : '', x.note].filter(Boolean).map(esc).join(' · ')}${x.by_name ? ` · بواسطة <b>${esc(x.by_name)}</b>` : ''}${x.status === 'void' ? ` · <span class="red">ملغى: ${esc(x.void_note || '')}</span>` : ''}</small>
      <div class="ph2">${thumb(x.video_path)}${x.voice_path ? `<audio controls preload="none" data-path="${esc(x.voice_path)}"></audio>` : ''}</div>
      ${isStaffW() && x.status === 'active' ? `<div class="acts"><button class="ghost xs red" data-a="careVoid" data-id="${x.id}">إلغاء</button></div>` : ''}</div>`).join('') || `<p class="mut">ما فيه ${lb} مسجل.</p>`}`;
}
function careFor(e) {
  if (CARE === null) { careLoad(); return ''; }
  const L_ = CARE.filter(x => x.status === 'active' && x.equipment_id === e);
  return L_.length ? `<section class="card"><h3>🧽 الغسيل والزيت</h3>${L_.slice(0, 20).map(x => `<div class="li"><span>${x.day} · ${CARE_K[x.kind][0]} ${CARE_K[x.kind][1]}${x.meter != null ? ' · العداد ' + x.meter : ''}${x.by_name ? ' · ' + esc(x.by_name) : ''}</span>${thumb(x.video_path, 'th sm')}</div>`).join('')}</section>` : '';
}

/* ---------- تغيير الكفرات ---------- */
function fTyres() {
  if (TYRES === null) { tyreLoad(); return '<p class="center mut">جاري التحميل…</p>'; }
  if (TYRE_ERR) return `<div class="bar warn">${esc(TYRE_ERR)}</div>`;
  const f = A.tyF || '', list = TYRES.filter(x => !f || x.equipment_id === f), ym = rYM();
  const mon = TYRES.filter(x => x.status === 'active' && x.day.startsWith(ym));
  const byEq = {}; TYRES.filter(x => x.status === 'active').forEach(x => byEq[x.equipment_id] = (byEq[x.equipment_id] || 0) + (+x.qty || 0));
  const form = isStaffW() ? `<details class="card"><summary><b>＋ تسجيل تغيير كفرات (فيديو)</b></summary><form data-f="tyreAdd" class="frm">
      <label>القلاب${eSel('e', '')}</label><label>كم كفر<input name="q" type="number" min="1" max="20" value="1" dir="ltr"></label>
      <label>المكان<input name="p" placeholder="مثال: خلفي يمين + خلفي يسار"></label>
      <label>الكفر الجديد<select name="s"><option value="">—</option><option>جديد</option><option>مستعمل</option><option>ترقيع / إصلاح</option></select></label>
      <label class="full">ملاحظة<input name="n"></label>
      <div class="full"><div class="bar warn">🎥 الفيديو إلزامي: ابدأ بتصوير لوحة القلاب، بعدين امشِ للكفرات وصوّر كل كفر تغيّر (لين 5 دقائق).</div>${mediaBox('tyM', { video: true })}</div>
      <button class="btn">حفظ</button></form></details>` : '';
  return `<h3>تغيير الكفرات</h3><p class="mut sm">البنشري يسجلها من جواله، والمشرف من هنا. كل تغيير معه فيديو يبدأ بلوحة القلاب.</p>${form}
    <div class="kpis"><div><small>تغييرات ${ym}</small><b>${mon.length}</b></div><div><small>كفرات ${ym}</small><b>${mon.reduce((n, x) => n + (+x.qty || 0), 0)}</b></div></div>
    ${Object.keys(byEq).length ? `<div class="card sm"><b>عدد الكفرات لكل قلاب (كل الفترة)</b><div class="chips">${Object.entries(byEq).sort((a, b) => b[1] - a[1]).map(([e, n]) => `<button data-a="tyF" data-v="${esc(e)}" class="${f === e ? 'on' : ''}" dir="ltr">${esc(e)} · ${n}</button>`).join('')}${f ? '<button data-a="tyF" data-v="">الكل</button>' : ''}</div></div>` : ''}
    ${list.map(x => `<div class="card sm${x.status === 'void' ? ' void' : ''}"><div class="sp"><b>🛞 <span dir="ltr">${esc(x.equipment_id)}</span> · ${x.qty} كفر</b><small class="mut">${x.day} ${fT(x.created_at)}</small></div>
      <small>${[x.positions, x.tyre_state, x.note].filter(Boolean).map(esc).join(' · ')}${x.by_name ? ` · بواسطة <b>${esc(x.by_name)}</b>` : ''}${x.status === 'void' ? ` · <span class="red">ملغى: ${esc(x.void_note || '')}</span>` : ''}</small>
      <div class="ph2">${thumb(x.video_path)}${x.voice_path ? `<audio controls preload="none" data-path="${esc(x.voice_path)}"></audio>` : ''}</div>
      ${isStaffW() && x.status === 'active' ? `<div class="acts"><button class="ghost xs red" data-a="tyreVoid" data-id="${x.id}">إلغاء</button></div>` : ''}</div>`).join('') || '<p class="mut">ما فيه تغييرات مسجلة.</p>'}`;
}
// سجل القلاب (أضرار + كفرات) لنافذة المعدة: يحمّل الجداول أول مرة لو ما تحمّلت
async function eqHistory(e) {
  if (DMG === null) { const r = await sb.from('damages').select('*').order('day', { ascending: false }); if (!r.error) DMG = r.data || []; }
  if (TYRES === null) { const r = await sb.from('tyre_changes').select('*').order('created_at', { ascending: false }).limit(400); if (!r.error) TYRES = r.data || []; }
  if (CARE === null) { const r = await sb.from('truck_care').select('*').order('created_at', { ascending: false }).limit(800); CARE = r.error ? [] : r.data || []; }
  return (DMG ? dmgFor('equipment_id', e) : '') + (TYRES ? tyreFor(e) : '') + careFor(e);
}
function tyreFor(e) {
  if (TYRES === null) { tyreLoad(); return ''; }
  const L_ = TYRES.filter(x => x.status === 'active' && x.equipment_id === e);
  return L_.length ? `<section class="card"><h3>🛞 تغيير الكفرات (${L_.reduce((n, x) => n + (+x.qty || 0), 0)} كفر)</h3>${L_.map(x => `<div class="li"><span>${x.day} · ${x.qty} كفر${x.positions ? ' · ' + esc(x.positions) : ''} · ${esc(x.by_name || '')}</span>${thumb(x.video_path, 'th sm')}</div>`).join('')}</section>` : '';
}

/* ---------- البنشري الخارجي ---------- */
function extJobSheet(id) {
  const j = D_().jobs.find(x => x.id === id); if (!j) return;
  const el = sheet(`<h3>🏪 بنشري خارجي</h3><p class="mut sm">بنشرينا مو قريبين؟ سجّل إن الطلب انحل عند بنشري خارجي عشان تعرفون بعدين. الطلب ينقفل.</p>
    <form class="frm1" id="xf"><label>اسم البنشري أو المحل<input name="n" required></label><label>التكلفة (ريال)<input name="c" type="number" step="0.01" min="0" dir="ltr"></label><label>وش سوّى<input name="w" placeholder="مثال: رقّع الكفر الخلفي"></label></form>
    <div>${mediaBox('xjM', { single: true })}</div><div class="row2"><button class="ghost" id="xc">إلغاء</button><button class="btn" id="xs">حفظ وإقفال الطلب</button></div>`, 'rtl');
  el.q('#xc').onclick = el.close;
  el.q('#xs').onclick = async () => {
    const f = el.q('#xf').elements; if (!f.n.value.trim()) return toast('اكتب اسم البنشري', true);
    el.q('#xs').disabled = true;
    let ph = null; try { const m = mediaOf('xjM'); if (m.length) ph = (await uploadAll(m))[0]; } catch (e) { el.q('#xs').disabled = false; return toast(friendly(e), true); }
    const r = await sb.rpc('job_external', { p_id: id, p_name: f.n.value.trim(), p_cost: f.c.value ? +f.c.value : null, p_note: f.w.value.trim() || null, p_photo: ph });
    if (r.error) { el.q('#xs').disabled = false; return toast(/job_external|function/.test(errMsg(r.error)) ? 'شغّل التحديث رقم 23 في Supabase أولاً' : friendly(r.error), true); }
    el.close(); toast('انسجل البنشري الخارجي وانقفل الطلب ✓'); await aLoad(); aRender(true);
  };
}

/* ---------- المديونيات: كشف حساب + قسط شهري + خصم من الراتب ---------- */
const DB_METHOD = { salary: 'خصم من الراتب', cash: 'نقد', transfer: 'تحويل' };
const planOf = p => (DPLANS || []).find(x => x.person === p);
function debtStatement(p) {
  // كشف حساب: من الأقدم للأحدث، والرصيد بعد كل حركة
  let bal = 0;
  const rows = [...p.rows].sort((a, b) => a.day === b.day ? a.id - b.id : a.day < b.day ? -1 : 1).map(x => { bal += DB_K[x.kind][1] * (+x.amount || 0); return { x, bal }; });
  return `<div class="tsw"><table class="tbl"><tr><th>التاريخ</th><th>الحركة</th><th>عليه +</th><th>سدد −</th><th>الرصيد</th><th></th></tr>${rows.reverse().map(({ x, bal }) => `<tr><td>${x.day}</td><td>${DB_K[x.kind][0]}${x.method ? ` <small class="mut">(${DB_METHOD[x.method] || x.method}${x.for_month ? ' ' + x.for_month : ''})</small>` : ''}${x.item ? ' · ' + esc(x.item) : ''}${x.reason ? `<br><small class="mut">${esc(x.reason)}</small>` : ''}${x.photo_path ? ' ' + thumb(x.photo_path, 'th sm') : ''}</td><td>${DB_K[x.kind][1] > 0 && +x.amount ? money(x.amount) : ''}</td><td>${DB_K[x.kind][1] < 0 ? money(x.amount) : ''}</td><td><b>${money(bal)}</b></td><td>${isStaffW() ? `<button class="ghost xs" data-a="debtVoid" data-id="${x.id}">إلغاء</button>` : ''}</td></tr>`).join('')}</table></div>`;
}
function debtPersonExtra(p) {
  if (DPLANS === null) { dplanLoad(); return ''; }
  const pl = planOf(p.name), ym = rYM(), done = p.rows.some(x => x.kind === 'back' && x.method === 'salary' && x.for_month === ym);
  const left = pl && +pl.monthly > 0 && p.bal > 0 ? Math.ceil(p.bal / +pl.monthly) : null;
  return `<div class="li"><span>📅 القسط الشهري: <b>${pl && +pl.monthly > 0 ? money(pl.monthly) + ' ريال' : 'ما تحدد'}</b>${left ? ` <small class="mut">— يخلص بعد ${left} شهر تقريباً</small>` : ''}${done ? ` <span class="tag green">انخصم قسط ${ym}</span>` : ''}</span>
    ${isStaffW() ? `<span><button class="ghost xs" data-a="planSet" data-v="${esc(p.name)}">⚙ ${pl ? 'تعديل' : 'تحديد'} القسط</button>${pl && +pl.monthly > 0 && p.bal > 0.005 ? `<button class="btn xs" data-a="planDeduct" data-v="${esc(p.name)}" data-r="${esc(p.role || '')}">↩ خصم قسط ${ym}</button>` : ''}</span>` : ''}</div>`;
}
// خصم من الراتب: يتسجل سداد في المديونيات، وإذا هو عامل في التطبيق ينضاف خصم في تمشيطه للشهر نفسه
async function debtPay(person, role, amount, method, month, note) {
  const c = activeCodes().find(x => x.name === person) || D_().codes.find(x => x.name === person);
  const row = { person, code: c ? c.code : null, role: role || null, kind: 'back', amount, day: rDate(), reason: note || null, method, for_month: method === 'salary' ? month : null };
  let r = await sb.from('debts').insert(row).select().single();
  if (r.error && /method|for_month/.test(errMsg(r.error))) return toast('شغّل التحديث رقم 23 في Supabase أولاً', true);
  if (r.error) return toast(friendly(r.error), true);
  let msg = 'انسجل السداد ✓';
  if (method === 'salary' && c && canMoney()) {
    const q = await sb.from('payslip_items').insert({ code: c.code, month, kind: 'deduction', amount, reason: `سداد مديونية${note ? ' — ' + note : ''}` }).select().single();
    if (q.error) msg = 'انسجل السداد، لكن ما انضاف الخصم في التمشيط: ' + friendly(q.error);
    else { await sb.from('debts').update({ slip_item_id: q.data.id }).eq('id', r.data.id); msg = `انسجل السداد ✓ وانضاف خصم ${money(amount)} في تمشيط ${month}`; }
  } else if (method === 'salary' && !c) msg = 'انسجل السداد ✓ — تذكّر تخصمه من راتبه في جدول الرواتب';
  toast(msg); DEBTS = null; return aRender(true);
}
function debtPaySheet(person, role, amount) {
  const ym = rYM();
  const el = sheet(`<h3>↩ سداد من ${esc(person)}</h3><form class="frm1" id="dpf">
    <label>المبلغ<input name="a" type="number" step="0.01" min="0" dir="ltr" value="${amount || ''}" required></label>
    <label>طريقة السداد<select name="m">${Object.entries(DB_METHOD).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
    <label>من راتب شهر<input name="mo" type="month" value="${ym}"></label>
    <label>ملاحظة<input name="n"></label></form>
    <p class="hint">«خصم من الراتب» للعامل اللي في التطبيق ينضاف لحاله خصم في تمشيط الشهر المختار.</p>
    <div class="row2"><button class="ghost" id="dpc">إلغاء</button><button class="btn" id="dps">حفظ</button></div>`, 'rtl');
  el.q('#dpc').onclick = el.close;
  el.q('#dps').onclick = async () => {
    const f = el.q('#dpf').elements, a = +toLatin(f.a.value);
    if (!(a > 0)) return toast('اكتب المبلغ', true);
    el.close(); return debtPay(person, role, a, f.m.value, f.mo.value || ym, f.n.value.trim());
  };
}

/* ---------- الإجراءات ---------- */
const _aActField2 = aActField;
aActField = async function (act, d, el, ev, run) {
  const id = d.id ? +d.id : null;
  switch (act) {
    case 'dmgFilter': A.dmgF = { c: el.c.value, e: el.e.value }; return aRender(true);
    case 'dmgAdd': {
      const code = el.c.value, e = el.e.value || (code ? cOf(code)?.equipment_id : '') || null, what = el.w.value.trim(), cost = el.a.value ? +el.a.value : null, on = el.o.value, wp = el.wp.value ? +el.wp.value : null;
      if (!code && !e) return toast('اختر العامل أو القلاب', true);
      if (!what) return toast('اكتب وش صار', true);
      if (on === 'shared' && !(wp > 0)) return toast('اكتب كم على العامل', true);
      toast('جاري الحفظ…');
      let media; try { media = await uploadAll(mediaOf('dmgM')); } catch (x) { return toast(friendly(x), true); }
      const r = await sb.from('damages').insert({ code: code || null, equipment_id: e, day: el.d.value || rDate(), what, cost, on_whom: on, worker_part: on === 'shared' ? wp : null, note: el.n.value.trim() || null, media }).select().single();
      if (r.error) return toast(lazyErr(r.error, 23), true);
      await dmgDebt(r.data);
      DMG = null; DEBTS = null; toast('انسجل الضرر ✓'); return aRender(true);
    }
    case 'dmgOn': {
      const x = DMG.find(y => y.id === id); if (!x) return;
      let cost = x.cost;
      if (d.v === 'worker' && cost == null) { const a = prompt('كم تكلفة الإصلاح اللي على العامل؟'); if (!a || !(+toLatin(a) > 0)) return; cost = +toLatin(a); }
      const r = await sb.from('damages').update({ on_whom: d.v, cost }).eq('id', id).select().single();
      if (r.error) return toast(friendly(r.error), true);
      await dmgDebt(r.data); DMG = null; DEBTS = null; toast('تم ✓'); return aRender(true);
    }
    case 'dmgCost': {
      const a = prompt('تكلفة الإصلاح (ريال):'); if (!a || !(+toLatin(a) >= 0)) return;
      const r = await sb.from('damages').update({ cost: +toLatin(a) }).eq('id', id).select().single();
      if (r.error) return toast(friendly(r.error), true);
      await dmgDebt(r.data); DMG = null; DEBTS = null; return aRender(true);
    }
    case 'dmgMedia': {
      const v = await pickMediaFile(true); if (!v) return;
      const x = DMG.find(y => y.id === id); toast('جاري الرفع…');
      try { const p = await uploadAdmin(v); const r = await sb.from('damages').update({ media: [...(x.media || []), p] }).eq('id', id); if (r.error) throw r.error; } catch (e) { return toast(friendly(e), true); }
      DMG = null; toast('انحفظ ✓'); return aRender(true);
    }
    case 'dmgVoid': {
      const x = DMG.find(y => y.id === id); const n = prompt('سبب الإلغاء:'); if (!n || !n.trim()) return;
      const r = await sb.from('damages').update({ status: 'void', void_note: n.trim() }).eq('id', id);
      if (r.error) return toast(friendly(r.error), true);
      if (x?.debt_id) await sb.from('debts').update({ status: 'void', void_note: 'انلغى الضرر: ' + n.trim() }).eq('id', x.debt_id);
      DMG = null; DEBTS = null; toast('أُلغي ✓'); return aRender(true);
    }
    case 'careK': A.careK = d.v; A.careF = ''; return aRender(true);
    case 'careF': A.careF = d.v || ''; return aRender(true);
    case 'careAdd': {
      const m = mediaOf('careM'); if (!el.e.value) return toast('اختر القلاب', true);
      if (!m.length) return toast('الفيديو إلزامي', true);
      toast('جاري رفع الفيديو…');
      let p; try { p = (await uploadAll(m.slice(0, 1)))[0]; } catch (x) { return toast(friendly(x), true); }
      const mv = parseFloat(el.m.value);
      const r = await sb.from('truck_care').insert({ kind: el.k.value, equipment_id: el.e.value, meter: isNaN(mv) ? null : mv, note: el.n.value.trim() || null, video_path: p });
      if (r.error) return toast(lazyErr(r.error, 26), true);
      CARE = null; toast('انحفظ ✓'); return aRender(true);
    }
    case 'careVoid': {
      const n = prompt('سبب الإلغاء:'); if (!n || !n.trim()) return;
      const r = await sb.from('truck_care').update({ status: 'void', void_note: n.trim() }).eq('id', id);
      if (r.error) return toast(friendly(r.error), true);
      CARE = null; return aRender(true);
    }
    case 'tyF': A.tyF = d.v || ''; return aRender(true);
    case 'tyreAdd': {
      const m = mediaOf('tyM'); if (!el.e.value) return toast('اختر القلاب', true);
      if (!m.length) return toast('الفيديو إلزامي', true);
      toast('جاري رفع الفيديو…');
      let p; try { p = (await uploadAll(m.slice(0, 1)))[0]; } catch (x) { return toast(friendly(x), true); }
      const r = await sb.from('tyre_changes').insert({ equipment_id: el.e.value, qty: +el.q.value || 1, positions: el.p.value.trim() || null, tyre_state: el.s.value || null, note: el.n.value.trim() || null, video_path: p });
      if (r.error) return toast(lazyErr(r.error, 23), true);
      TYRES = null; toast('انحفظ تغيير الكفرات ✓'); return aRender(true);
    }
    case 'tyreVoid': {
      const n = prompt('سبب الإلغاء:'); if (!n || !n.trim()) return;
      const r = await sb.from('tyre_changes').update({ status: 'void', void_note: n.trim() }).eq('id', id);
      if (r.error) return toast(friendly(r.error), true);
      TYRES = null; return aRender(true);
    }
    case 'jobExt': return extJobSheet(id);
    case 'planSet': {
      const pl = planOf(d.v), a = prompt(`القسط الشهري اللي ينخصم من ${d.v} (ريال)، و 0 لإلغاء القسط:`, pl ? pl.monthly : '');
      if (a == null) return; const v = +toLatin(a); if (isNaN(v) || v < 0) return toast('رقم غير صحيح', true);
      const r = v > 0 ? await sb.from('debt_plans').upsert({ person: d.v, monthly: v, updated_at: new Date().toISOString() }) : await sb.from('debt_plans').delete().eq('person', d.v);
      if (r.error) return toast(lazyErr(r.error, 23), true);
      DPLANS = null; toast('تم ✓'); return aRender(true);
    }
    case 'planDeduct': {
      const pl = planOf(d.v); if (!pl) return;
      const bal = (DEBTS || []).filter(x => x.status === 'active' && x.person === d.v).reduce((n, x) => n + DB_K[x.kind][1] * (+x.amount || 0), 0);
      return debtPaySheet(d.v, d.r, Math.min(+pl.monthly, Math.max(0, Math.round(bal * 100) / 100)));
    }
    case 'debtQuick': return debtPaySheet(d.v, d.r, null);
    case 'debtAdd': {
      if (el.k.value !== 'back') break;
      const person = el.p.value.trim(), amt = +el.a.value || 0;
      if (!person) return toast('اكتب الاسم', true);
      if (!(amt > 0)) return toast('اكتب المبلغ', true);
      return debtPay(person, el.r.value, amt, el.m.value, el.mo.value || rYM(), el.n.value.trim());
    }
    case 'debtVoid': {
      const x = (DEBTS || []).find(y => y.id === id);
      const n = prompt('سبب الإلغاء (مثل: انسجل غلط):'); if (!n || !n.trim()) return;
      const r = await sb.from('debts').update({ status: 'void', void_note: n.trim() }).eq('id', id);
      if (r.error) return toast(friendly(r.error), true);
      if (x?.slip_item_id) { const q = await sb.from('payslip_items').delete().eq('id', x.slip_item_id); if (q.error) toast('انلغى القيد، لكن خصم التمشيط ما انحذف (التمشيط معتمد؟) احذفه يدوياً', true); }
      toast('أُلغي ✓'); DEBTS = null; return aRender(true);
    }
  }
  return _aActField2(act, d, el, ev, run);
};
// الضرر على العامل ← دين عليه في المديونيات (مرة وحدة، ويتحدث لو تغيّر المبلغ)
async function dmgDebt(x) {
  const amt = x.on_whom === 'worker' ? +x.cost || 0 : x.on_whom === 'shared' ? +x.worker_part || 0 : 0;
  if (x.debt_id) {
    if (amt > 0) await sb.from('debts').update({ amount: amt }).eq('id', x.debt_id);
    else await sb.from('debts').update({ status: 'void', void_note: 'الضرر صار على المؤسسة' }).eq('id', x.debt_id);
    if (amt <= 0) await sb.from('damages').update({ debt_id: null }).eq('id', x.id);
    return;
  }
  if (!(amt > 0) || !x.code) return;
  const c = cOf(x.code);
  const r = await sb.from('debts').insert({ person: c?.name || x.person || x.code, code: x.code, role: 'عامل', kind: 'debt', amount: amt, day: x.day, reason: `ضرر معدة${x.equipment_id ? ' ' + x.equipment_id : ''}: ${x.what}`, damage_id: x.id }).select().single();
  if (!r.error) await sb.from('damages').update({ debt_id: r.data.id }).eq('id', x.id);
}
