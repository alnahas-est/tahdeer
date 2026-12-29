/* =====================================================================
   «📋 تحضير اليوم» — الرئيس أو المشرف يحضّر العمال اللي ما يعرفون التطبيق
   - كل عامل سطر: حاضر / غائب / إجازة بضغطة، والوقت من دوامه تلقائي
   - اللي سجّل من جواله يطلع جاهز ✓
   - «📎 بلاغ»: يرفق صورة أو مقطع (بنشر، كفر، عطل، غسيل، زيت) وينسجل تلقائي
     في نفس مكانه في التطبيق: طلبات البنشري تروح للبنشري، والغسيل والزيت لسجل المعدة
   ===================================================================== */
'use strict';

const canRoll = () => ['owner', 'supervisor'].includes(role());
const ROLL_RK = { flat: ['🛞', 'بنشر كفر', 'job'], tyre: ['🔄', 'تغيير كفر', 'job'], other: ['🔧', 'عطل في القلاب', 'job'], wash: ['🧽', 'غسيل القلاب', 'care'], oil: ['🛢', 'تغيير الزيت', 'care'] };

function rollRows() {
  const D = D_(), ds = A.day || rDate();
  return D.codes.filter(c => c.status === 'active' && (!c.start_date || c.start_date <= ds) && (!A.proj || String(c.project_id) === String(A.proj)))
    .sort((x, y) => (x.name || '').localeCompare(y.name || '', 'ar'))
    .map(c => ({ c, a: attOf(c.code, ds), lv: leaveOn(D.leaves.filter(l => l.code === c.code), ds) }));
}
const rollDone = r => !!(r.a && (r.a.in_at || ['absent', 'leave', 'manual'].includes(r.a.status))) || !!r.lv;

// بطاقة في «الرئيسية»: كم باقي ما انحضّر
function rollCard() {
  if (!canRoll() || (A.day && A.day !== rDate())) return '';
  const L = rollRows(), left = L.filter(r => !rollDone(r)).length;
  return `<button class="card rollc ${left ? 'warn' : ''}" data-hl="rollcard" data-t="roll"><b>📋 تحضير اليوم</b><span>${left ? `باقي ${left} من ${L.length} عامل ما انحضّروا — اضغط وحضّرهم` : `كل العمال انحضّروا ✓ (${L.length})`}</span></button>`;
}

function aRoll() {
  const ds = A.day || rDate(), L = rollRows(), tm = x => x ? new Date(x).toLocaleTimeString('ar-SA', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : '';
  const n = k => L.filter(k).length;
  const row = r => {
    const { c, a, lv } = r, app = a && a.status === 'present' && a.in_at;
    const st = lv && !a ? '<span class="tag">🌴 إجازة</span>'
      : !a ? '<span class="tag red">ما انحضّر</span>'
      : a.status === 'absent' ? '<span class="tag red">✕ غائب</span>'
      : a.status === 'leave' ? '<span class="tag">🌴 إجازة</span>'
      : app ? `<span class="tag green">📱 سجّل من جواله ${tm(a.in_at)}</span>`
      : `<span class="tag green">✍ حاضر ${tm(a.in_at)}${a.out_at ? ' – ' + tm(a.out_at) : ''}</span>`;
    const btn = (v, l, on) => `<button class="${on ? 'btn' : 'ghost'} xs" data-a="rollSet" data-c="${c.code}" data-v="${v}">${l}</button>`;
    return `<div class="card rollr" data-hl="roll-${c.code}"><div class="sp"><span><b>${esc(c.name || c.code)}</b> <small class="mut">${esc(c.equipment_id || '')}</small></span>${st}</div>
      <div class="acts">${app ? '' : btn('manual', '✓ حاضر', a?.status === 'manual') + btn('absent', '✕ غائب', a?.status === 'absent') + btn('leave', '🌴 إجازة', a?.status === 'leave')}
      <button class="ghost xs" data-a="rollEdit" data-c="${c.code}">✏ الوقت والتفاصيل</button><button class="btn dark xs" data-a="rollRep" data-c="${c.code}">📎 بلاغ بصورة أو مقطع</button></div></div>`;
  };
  return `<div class="sp"><h2>📋 تحضير اليوم</h2>${projSel()}</div>
    <div class="row2"><label class="fl">اليوم<input type="date" data-ch="day" value="${ds}" max="${rDate()}" min="${A.ym}-01"></label></div>
    <p class="mut sm">اللي سجّل من جواله يطلع جاهز. واللي ما يعرف التطبيق: اضغط «حاضر» ووقته ينحط من دوامه تلقائي، وتقدر تعدّله من «الوقت والتفاصيل». كل شي يدخل في التمشيط والرواتب لحاله.</p>
    <div class="kpis"><div><small>حاضر</small><b>${n(r => r.a && (r.a.in_at || r.a.status === 'manual') && !['absent', 'leave'].includes(r.a.status))}</b></div><div><small>غائب</small><b>${n(r => r.a?.status === 'absent')}</b></div><div><small>ما انحضّر</small><b>${n(r => !rollDone(r))}</b></div></div>
    ${n(r => !rollDone(r)) ? `<button class="btn green wide" data-hl="rollall" data-a="rollAll">✓ حضّر الباقين كلهم حاضر (${n(r => !rollDone(r))})</button>` : ''}
    ${L.map(row).join('') || '<p class="mut">ما فيه عمال مفعّلين.</p>'}`;
}

function rollTimes(c, ds) {
  const sh = shiftOf(c, D_().shifts), inA = at(ds, sh.start), outA = shiftEnd(ds, sh);
  return { in_at: inA.toISOString(), out_at: c.open_shift ? null : (Date.now() > +outA ? outA.toISOString() : null) };
}
async function rollSave(c, ds, status) {
  const a = attOf(c.code, ds);
  if (a && a.status === 'present' && a.in_at) return { error: null };   // سجّل من جواله: ما نلمسه
  const o = status === 'manual' ? Object.assign({ status, equipment_id: a?.equipment_id || c.equipment_id || null, note: a?.note || 'تحضير الإدارة' }, a?.in_at ? {} : rollTimes(c, ds))
    : { status, in_at: null, out_at: null, note: a?.note || 'تحضير الإدارة' };
  return a?.id ? sb.from('attendance').update(o).eq('id', a.id) : sb.from('attendance').insert({ ...o, code: c.code, day: ds, project_id: c.project_id });
}

async function rollAct(act, d) {
  const ds = A.day || rDate(), c = d.c ? cOf(d.c) : null;
  if (!canRoll()) return toast('التحضير للرئيس والمشرف', true);
  if (act === 'rollSet') {
    const r = await rollSave(c, ds, d.v); if (r.error) return toast(friendly(r.error), true);
    toast({ manual: '✓ حاضر', absent: 'انسجل غائب', leave: 'انسجل إجازة' }[d.v]); await aLoad(); return aRender(true);
  }
  if (act === 'rollAll') {
    const L = rollRows().filter(r => !rollDone(r));
    if (!await confirmSheet(`تحضير ${L.length} عامل «حاضر» بوقت دوامهم؟ اللي غاب منهم عدّله بعدين.`)) return;
    let bad = 0; for (const r of L) { const x = await rollSave(r.c, ds, 'manual'); if (x.error) bad++; }
    toast(bad ? `انحضّر ${L.length - bad}، وما زبط ${bad}` : `انحضّر ${L.length} ✓`, !!bad); await aLoad(); return aRender(true);
  }
  if (act === 'rollEdit') return editDay(c.code, ds);
  if (act === 'rollRep') return rollReport(c);
}

// بلاغ من الإدارة بصورة أو مقطع: ينسجل في مكانه (طلب بنشري أو سجل غسيل/زيت)
function rollReport(c) {
  const D = D_();
  const el = sheet(`<h3>📎 بلاغ — ${esc(c.name || c.code)}</h3>
    <p class="b">وش الموضوع؟</p><div class="chips">${Object.entries(ROLL_RK).map(([k, [i, l]]) => `<button type="button" data-rk="${k}">${i} ${l}</button>`).join('')}</div>
    <label class="fl">القلاب<select id="rpe">${D.equipment.map(e => `<option ${c.equipment_id === e.id ? 'selected' : ''}>${esc(e.id)}</option>`).join('')}</select></label>
    <p class="mut sm" id="rph">صوّر أو اختر صورة أو مقطع من جوالك.</p>${mediaBox('rpM')}
    <label class="fl">ملاحظة (اختياري)<input id="rpn" maxlength="300"></label>
    <div class="row2"><button class="ghost" id="rpx">إلغاء</button><button class="btn" id="rpo" disabled>حفظ وإرسال</button></div>`, 'rtl');
  let k = null;
  el.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { k = b.dataset.rk; el.querySelectorAll('[data-rk]').forEach(x => x.classList.toggle('on', x === b)); el.q('#rpo').disabled = false;
    el.q('#rph').textContent = ROLL_RK[k][2] === 'care' ? '🎥 مقطع إلزامي: ابدأ بلوحة القلاب.' : 'صورة أو مقطع للمشكلة. ينرسل طلب للبنشري تلقائي.'; });
  el.q('#rpx').onclick = () => el.close();
  el.q('#rpo').onclick = async () => {
    const m = mediaOf('rpM'), eq = el.q('#rpe').value, note = el.q('#rpn').value.trim() || null, care = ROLL_RK[k][2] === 'care';
    if (care && !m.some(x => /^data:video/.test(x))) return toast('الغسيل والزيت لازم مقطع فيديو', true);
    if (!care && !m.length && !note) return toast('أرفق صورة أو مقطع أو اكتب ملاحظة', true);
    const b = el.q('#rpo'); b.disabled = true; b.textContent = 'جاري الرفع…';
    let paths = []; try { paths = await uploadAll(care ? m.filter(x => /^data:video/.test(x)).slice(0, 1) : m.slice(0, 1)); } catch (x) { b.disabled = false; b.textContent = 'حفظ وإرسال'; return toast(friendly(x), true); }
    const r = care ? await sb.from('truck_care').insert({ kind: k, equipment_id: eq, note: note ? note + ' (من الإدارة عن ' + (c.name || c.code) + ')' : 'من الإدارة عن ' + (c.name || c.code), video_path: paths[0] })
      : await sb.from('jobs').insert({ code: c.code, kind: k, equipment_id: eq || null, note: note || ROLL_RK[k][1], photo_path: paths[0] || null });
    if (r.error) { b.disabled = false; b.textContent = 'حفظ وإرسال'; return toast(care ? lazyErr(r.error, 26) : friendly(r.error), true); }
    if (care && typeof CARE !== 'undefined') CARE = null;
    el.close(); toast(care ? 'انسجل في سجل القلاب ✓' : 'انرسل طلب للبنشري ✓ وتلقاه في «الميدان»'); await aLoad(); aRender(true);
  };
}
