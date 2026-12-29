/* =====================================================================
   العملاء والمستحقات
   الفاتورة الضريبية = المطالبة. من لحظة رفعها يصير المبلغ مستحق لنا عند الشركة،
   والتحويلات تنخصم منها (على فاتورة محددة، أو على أقدم فاتورة مفتوحة).
   كل شيء مرتب شهر بشهر.
   ===================================================================== */
'use strict';
const CL = { err: '' };
const cW = () => canW() && !AC.snap;
async function cliLoad() {
  const q = await Promise.all([
    sb.from('acc_clients').select('*').order('name'),
    sb.from('acc_invoices').select('*').order('inv_day').order('id'),
    sb.from('acc_receipts').select('*').order('day').order('id')]);
  const bad = q.find(r => r.error);
  CL.err = bad ? (/relation|does not exist|schema cache/i.test(errMsg(bad.error)) ? 'شغّل تحديث قاعدة البيانات الرابع عشر (fix14) أولاً — ' + errMsg(bad.error) : errMsg(bad.error)) : '';
  AC.d.cli = q[0].data || []; AC.d.inv = q[1].data || []; AC.d.rcv = q[2].data || [];
}
const cliOf = id => (AC.d.cli || []).find(c => c.id === id) || {};
const daysAgo = ds => Math.round((Date.parse(rDate() + 'T12:00:00Z') - Date.parse(String(ds).slice(0, 10) + 'T12:00:00Z')) / 864e5);
const asOf = () => AC.snap ? (AC.snap + '-31' < rDate() ? lastDay(AC.snap) : rDate()) : rDate();
const lastDay = ym => `${ym}-${String(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate()).padStart(2, '0')}`;

// حالة العميل: كل فاتورة كم انسدد منها (المخصص لها أولاً، والباقي على الأقدم)
function cliStat(c) {
  const today = asOf();
  const inv = (AC.d.inv || []).filter(i => i.client_id === c.id && i.status === 'active').map(i => ({ ...i, paid: 0 }));
  const rcv = (AC.d.rcv || []).filter(r => r.client_id === c.id && r.status === 'active');
  let pool = 0;
  for (const r of rcv) {
    const i = r.invoice_id && inv.find(x => x.id === r.invoice_id);
    if (i) { const take = Math.min(+r.amount, +i.total - i.paid); i.paid += take; pool += +r.amount - take; } else pool += +r.amount;
  }
  for (const i of inv) { const take = Math.min(pool, +i.total - i.paid); i.paid += take; pool -= take; }
  inv.forEach(i => { i.rem = r2(+i.total - i.paid); i.st = i.rem <= 0.005 ? 'paid' : i.paid > 0.005 ? 'part' : 'open'; i.late = i.rem > 0.005 && i.due_day < today; i.lateDays = i.late ? daysAgo(i.due_day) : 0; });
  const invoiced = inv.reduce((s, i) => s + +i.total, 0), received = rcv.reduce((s, r) => s + +r.amount, 0);
  const lastPay = rcv.length ? rcv[rcv.length - 1].day : null;
  const overdue = inv.filter(i => i.late).reduce((s, i) => s + i.rem, 0);
  const oldestLate = inv.filter(i => i.late).sort((a, b) => a.due_day < b.due_day ? -1 : 1)[0];
  return { inv, rcv, invoiced: r2(invoiced), received: r2(received), balance: r2(invoiced - received), credit: r2(Math.max(0, pool)), lastPay, overdue: r2(overdue), oldestLate };
}
// تنبيه بالكلام: «ما حوّلت من 75 يوم، عليها 42,000»
function cliAlert(c, s) {
  if (!(s.overdue > 0.005)) return '';
  const since = s.lastPay ? `آخر تحويل قبل ${daysAgo(s.lastPay)} يوم` : 'ما حوّلت ولا مرة';
  return `${esc(c.name)}: متأخر ${money(s.overdue)} ريال · ${since} · أقدم فاتورة متأخرة ${s.oldestLate.lateDays} يوم`;
}
const ST_TAG = { paid: '<span class="stt ok">مدفوعة</span>', part: '<span class="stt next">مدفوعة جزئياً</span>', open: '<span class="stt fut">غير مدفوعة</span>' };
const KIND = { invoice: 'فاتورة ضريبية', claim: 'مستخلص', old: 'رصيد قديم', court: 'حكم محكمة', stop: 'تعويض توقف', other: 'مطالبة أخرى' };
const CASE = { normal: ['عادي', 'ok'], late: ['متأخرين', 'late'], court: ['في المحكمة', 'late'], settle: ['تسوية بأقساط', 'next'], dispute: ['مختلفين عليه', 'fut'], lost: ['ميؤوس منه', 'fut'] };
const caseTag = c => c.case_st && c.case_st !== 'normal' && CASE[c.case_st] ? `<span class="stt ${CASE[c.case_st][1]}">${CASE[c.case_st][0]}</span>` : '';
const stepDue = c => !!(c.next_day && c.next_day <= asOf());
const invTag = i => i.late ? `<span class="stt late">متأخرة ${i.lateDays} يوم</span>` : ST_TAG[i.st];

/* ---------- بطاقة الرئيسية ---------- */
function cliHomeCard() {
  if (CL.err || !(AC.d.cli || []).length) return cW() && !CL.err ? `<div class="card"><div class="sp"><h3>💼 فلوسنا عند الغير</h3><button class="ghost sm" onclick="go('cli')">افتح</button></div><p class="mut sm">كل جهة لنا عندها فلوس: فواتير، مستخلصات، أرصدة قديمة، أحكام محكمة. سجّلها وتابع مين حوّل ومين متأخر.</p></div>` : '';
  const S_ = AC.d.cli.map(c => ({ c, s: cliStat(c) }));
  const bal = S_.reduce((n, x) => n + x.s.balance, 0), od = S_.reduce((n, x) => n + x.s.overdue, 0);
  const al = S_.filter(x => x.s.overdue > 0.005).sort((a, b) => b.s.overdue - a.s.overdue);
  return `<div class="card"><div class="sp"><h3>💼 فلوسنا عند الغير</h3><button class="ghost sm" onclick="go('cli')">التفاصيل</button></div>
    <div class="k3" style="margin:6px 0 4px"><div class="red"><small>متأخر</small><b>${nf0(od)}</b></div><div><small>المستحق كامل</small><b>${nf0(bal)}</b></div><div><small>العملاء</small><b>${AC.d.cli.filter(c => c.active).length}</b></div></div>
    ${al.map(x => `<div class="rw" onclick="go('cli/${x.c.id}')"><div class="ic">⏰</div><div class="t"><small class="red">${cliAlert(x.c, x.s)}</small></div></div>`).join('')}
    ${AC.d.cli.filter(stepDue).map(c => `<div class="rw" onclick="go('cli/${c.id}')"><div class="ic">📌</div><div class="t"><small>${esc(c.name)}: ${esc(c.next_step || 'متابعة')} (${c.next_day})</small></div></div>`).join('')}</div>`;
}

/* ---------- صفحة العملاء: الشهر المختار ---------- */
function vClients() {
  if (CL.err) return shell('فلوسنا عند الغير', `<div class="bar warn">${esc(CL.err)}</div>`, true);
  const ym = AC.ym, all = (AC.d.cli || []).map(c => ({ c, s: cliStat(c) }));
  const mInv = all.flatMap(x => x.s.inv.filter(i => i.month === ym).map(i => ({ ...i, c: x.c })));
  const mRcv = (AC.d.rcv || []).filter(r => r.status === 'active' && r.day.slice(0, 7) === ym);
  const sumI = mInv.reduce((n, i) => n + +i.total, 0), sumR = mRcv.reduce((n, r) => n + +r.amount, 0), sumRem = mInv.reduce((n, i) => n + i.rem, 0);
  const byC = {}; mInv.forEach(i => (byC[i.client_id] = byC[i.client_id] || []).push(i));
  const al = all.filter(x => x.s.overdue > 0.005).sort((a, b) => b.s.overdue - a.s.overdue);
  const tot = all.reduce((n, x) => n + Math.max(0, x.s.balance), 0), totOd = all.reduce((n, x) => n + x.s.overdue, 0);
  const owing = all.filter(x => x.s.balance > 0.005).sort((a, b) => b.s.balance - a.s.balance);
  const steps = all.filter(x => stepDue(x.c));
  return shell('فلوسنا عند الغير', `
    ${cW() ? `<div class="qa"><button class="main" onclick="invForm()"><i>＋</i>مبلغ لنا عند جهة</button><button onclick="rcvForm()"><i>💰</i>تحويل وصلنا</button><button onclick="cliForm()"><i>🏢</i>جهة جديدة</button><button onclick="cliXlForm()"><i>📥</i>من الإكسل</button></div>` : ''}
    <div class="card"><h3>💼 الملخص: كل اللي لنا عند الغير</h3>
      <div class="k3" style="margin:6px 0 8px"><div class="pr"><small>المجموع لنا</small><b>${nf0(tot)}</b></div><div class="red"><small>منه متأخر</small><b>${nf0(totOd)}</b></div><div><small>الجهات</small><b>${owing.length}</b></div></div>
      ${owing.length ? `<div class="tsw"><table class="tbl"><tr><th>الجهة</th><th>لنا عندهم</th><th>الحالة</th></tr>${owing.map(x => `<tr onclick="go('cli/${x.c.id}')" style="cursor:pointer"><td><b class="lnk">${esc(x.c.name)}</b>${x.c.next_step ? `<br><small class="mut">📌 ${esc(x.c.next_step)}${x.c.next_day ? ' · ' + x.c.next_day : ''}</small>` : ''}</td><td class="${x.s.overdue > 0.005 ? 'red' : ''}">${money(x.s.balance)}</td><td>${caseTag(x.c) || (x.s.overdue > 0.005 ? '<span class="stt late">متأخر</span>' : '<span class="stt ok">ضمن المدة</span>')}</td></tr>`).join('')}</table></div>` : '<p class="empty2">ما فيه شيء مسجل. اضغط «مبلغ لنا عند جهة».</p>'}</div>
    ${steps.length ? `<div class="card"><h3>📌 متابعات حان وقتها</h3>${steps.map(x => `<div class="rw" onclick="go('cli/${x.c.id}')"><div class="t"><b>${esc(x.c.name)}</b><small>${esc(x.c.next_step || 'متابعة')} · ${x.c.next_day}</small></div><span class="mut">‹</span></div>`).join('')}</div>` : ''}
    <div class="sp" style="margin:14px 0 12px"><h3 style="margin:0">شهر بشهر</h3>${monthPick()}</div>
    ${al.length ? `<div class="card"><h3>⏰ متأخرات</h3>${al.map(x => `<div class="rw" onclick="go('cli/${x.c.id}')"><div class="t"><small class="red">${cliAlert(x.c, x.s)}</small></div><span class="mut">‹</span></div>`).join('')}</div>` : ''}
    <div class="k3"><div class="pr"><small>فواتير شغل ${ymLabel(ym)}</small><b>${nf(sumI)}</b></div><div><small>الباقي منها</small><b class="${sumRem > 0.005 ? 'red' : ''}">${nf(sumRem)}</b></div><div><small>تحويلات وصلت في ${ymLabel(ym)}</small><b>${nf(sumR)}</b></div></div>
    <div class="card"><h3>🧾 فواتير شغل ${ymLabel(ym)}</h3>
      ${Object.keys(byC).map(cid => `<div class="cligrp"><b onclick="go('cli/${cid}')" class="lnk">${esc(cliOf(+cid).name)}</b>${byC[cid].map(invRow).join('')}</div>`).join('') || `<p class="empty2">ما فيه فواتير لشغل ${ymLabel(ym)}</p>`}</div>
    <div class="card"><h3>💰 التحويلات اللي وصلت في ${ymLabel(ym)}</h3>${mRcv.map(r => rcvRow(r, true)).join('') || '<p class="empty2">ما وصل شيء هذا الشهر</p>'}</div>
    <div class="card"><h3>🏢 كل الجهات</h3>${all.map(x => `<div class="rw" onclick="go('cli/${x.c.id}')"><div class="ic">🏢</div><div class="t"><b>${esc(x.c.name)}${x.c.active ? '' : ' <span class="tag">موقوف</span>'} ${caseTag(x.c)}</b><small>${(x.c.project_ids || []).map(id => (AC.d.proj.find(p => p.id === id) || {}).name).filter(Boolean).map(esc).join('، ')}${(x.c.project_ids || []).length ? '<br>' : ''}مستحق ${money(x.s.balance)}${x.s.overdue > 0.005 ? ` · <span class="red">متأخر ${money(x.s.overdue)}</span>` : ''}${x.s.lastPay ? ` · آخر تحويل ${x.s.lastPay}` : ''}</small></div><span class="mut">‹</span></div>`).join('') || '<p class="empty2">ما فيه جهات. اضغط «جهة جديدة».</p>'}</div>`, true);
}
const invRow = i => `<div class="li"><span>${i.kind && i.kind !== 'invoice' ? `<span class="tag">${KIND[i.kind] || ''}</span> ` : ''}<b dir="ltr">${/^AUTO-/.test(i.inv_no) ? '' : '#' + esc(i.inv_no)}</b> · <b>${nf(i.total)}</b>${i.rem > 0.005 && i.st !== 'open' ? ` <small class="red">باقي ${money(i.rem)}</small>` : ''}<br><small class="mut">${i.kind && i.kind !== 'invoice' ? 'بتاريخ' : 'فاتورة'} ${i.inv_day} · تستحق ${i.due_day}${i.project_id ? ' · ' + esc((AC.d.proj.find(p => p.id === i.project_id) || {}).name || '') : ''}${i.note ? ' · ' + esc(i.note) : ''}</small></span>
  <span class="cliact">${invTag(i)}${i.file_path ? `<button class="ghost xs" onclick="cliFile('${esc(i.file_path)}')">📄</button>` : ''}${cW() ? `<button class="ghost xs" onclick="cliVoid('acc_invoices',${i.id})">إلغاء</button>` : ''}</span></div>`;
const rcvRow = (r, withC) => `<div class="li"><span>${withC ? `<b>${esc(cliOf(r.client_id).name)}</b> · ` : ''}${r.day} · <b>${nf(r.amount)}</b>${r.invoice_id ? ` · على فاتورة #${esc(((AC.d.inv || []).find(i => i.id === r.invoice_id) || {}).inv_no || '')}` : ''}<br><small class="mut">${[r.method, r.ref, r.note].filter(Boolean).map(esc).join(' · ')}</small></span>
  ${cW() ? `<button class="ghost xs" onclick="cliVoid('acc_receipts',${r.id})">إلغاء</button>` : ''}</div>`;

/* ---------- صفحة عميل: شهر بشهر ---------- */
function vClient(id) {
  const c = cliOf(id); if (!c.id) return shell('غير موجود', '', true);
  const s = cliStat(c), months = {};
  s.inv.forEach(i => { const m = months[i.month] = months[i.month] || { inv: [], rcv: [] }; m.inv.push(i); });
  s.rcv.forEach(r => { const k = r.day.slice(0, 7), m = months[k] = months[k] || { inv: [], rcv: [] }; m.rcv.push(r); });
  const keys = Object.keys(months).sort().reverse();
  return shell(c.name, `
    ${cW() ? `<div class="qa"><button class="main" onclick="invForm(${id})"><i>＋</i>مبلغ لنا عندهم</button><button onclick="rcvForm(${id})"><i>💰</i>تحويل وصلنا</button><button onclick="cliForm(${id})"><i>✏</i>الحالة والبيانات</button></div>` : ''}
    ${s.overdue > 0.005 ? `<div class="bar bad">⏰ ${cliAlert(c, s)}</div>` : ''}
    ${(c.case_st && c.case_st !== 'normal') || c.case_note || c.next_step ? `<div class="card sm"><b>الوضع:</b> ${caseTag(c) || 'عادي'}${c.case_note ? `<p class="note">${esc(c.case_note)}</p>` : ''}${c.next_step ? `<p class="${stepDue(c) ? 'red' : 'mut'} sm" style="margin:6px 0 0">📌 الخطوة الجاية: ${esc(c.next_step)}${c.next_day ? ' · ' + c.next_day : ''}</p>` : ''}</div>` : ''}
    <div class="k3"><div class="pr"><small>فوترنا</small><b>${nf(s.invoiced)}</b></div><div><small>حوّلوا</small><b>${nf(s.received)}</b></div><div><small>الباقي عندهم</small><b class="${s.balance > 0.005 ? 'red' : ''}">${nf(s.balance)}</b></div></div>
    ${s.credit > 0.005 ? `<p class="hint">رصيد زايد لهم (حوّلوا أكثر من الفواتير): ${money(s.credit)}</p>` : ''}
    <div class="card"><h3>شهر بشهر</h3><div class="tsw"><table class="tbl"><tr><th>شهر الشغل</th><th>الفواتير</th><th>انسدد</th><th>الباقي</th><th>الحالة</th></tr>
      ${keys.filter(k => months[k].inv.length).map(k => { const I = months[k].inv, t = I.reduce((n, i) => n + +i.total, 0), r = I.reduce((n, i) => n + i.rem, 0), late = I.some(i => i.late);
        return `<tr><td>${ymLabel(k)}</td><td>${money(t)}</td><td>${money(t - r)}</td><td class="${r > 0.005 ? 'red' : ''}">${money(r)}</td><td>${r <= 0.005 ? ST_TAG.paid : late ? '<span class="stt late">متأخر</span>' : t - r > 0.005 ? ST_TAG.part : ST_TAG.open}</td></tr>`; }).join('') || '<tr><td colspan="5" class="mut">ما فيه فواتير</td></tr>'}</table></div></div>
    ${keys.map(k => `<div class="card"><h3>${ymLabel(k)}</h3>
      ${months[k].inv.length ? `<small class="mut">🧾 فواتير شغل الشهر</small>${months[k].inv.map(invRow).join('')}` : ''}
      ${months[k].rcv.length ? `<small class="mut">💰 تحويلات وصلت في الشهر</small>${months[k].rcv.map(r => rcvRow(r)).join('')}` : ''}</div>`).join('')}
    <div class="card sm"><small class="mut">${[c.vat_no && 'الرقم الضريبي ' + c.vat_no, c.cr_no && 'س.ت ' + c.cr_no, c.contact, c.phone, 'مدة السداد ' + c.terms_days + ' يوم'].filter(Boolean).map(esc).join(' · ')}${c.note ? '<br>' + esc(c.note) : ''}</small></div>`, true);
}

/* ---------- النماذج ---------- */
function cliForm(id) {
  if (!cW()) return;
  const c = id ? cliOf(id) : { name: '', terms_days: 30, project_ids: [], active: true, case_st: 'normal' };
  const el = accSheet(`<h3>${id ? 'الحالة والبيانات' : 'جهة جديدة'}</h3>
    <div class="fg"><label>اسم الجهة (شركة أو شخص)</label><input id="cN" value="${esc(c.name || '')}"></div>
    <div class="fg"><label>وضع الفلوس عندهم</label><select id="cK">${Object.keys(CASE).map(k => `<option value="${k}" ${(c.case_st || 'normal') === k ? 'selected' : ''}>${CASE[k][0]}</option>`).join('')}</select></div>
    <div class="fg"><label>تفاصيل الوضع</label><textarea id="cKN" rows="2" placeholder="مثال: حكم لصالحنا، تسوية بأقساط لين فبراير 2027">${esc(c.case_note || '')}</textarea></div>
    <div class="f2"><div class="fg"><label>الخطوة الجاية</label><input id="cNS" value="${esc(c.next_step || '')}" placeholder="نكلم المحاسب حقهم"></div><div class="fg"><label>متى</label><input id="cND" type="date" value="${c.next_day || ''}"></div></div>
    <div class="f2"><div class="fg"><label>الرقم الضريبي</label><input id="cV" value="${esc(c.vat_no || '')}" dir="ltr"></div><div class="fg"><label>السجل التجاري</label><input id="cR" value="${esc(c.cr_no || '')}" dir="ltr"></div></div>
    <div class="f2"><div class="fg"><label>المسؤول</label><input id="cC" value="${esc(c.contact || '')}"></div><div class="fg"><label>الجوال</label><input id="cP" value="${esc(c.phone || '')}" dir="ltr"></div></div>
    <div class="fg"><label>مدة السداد بعد الفاتورة (يوم)</label><input id="cT" inputmode="numeric" value="${c.terms_days ?? 30}" dir="ltr"></div>
    <div class="fg"><label>المشاريع</label><div class="chips">${AC.d.proj.map(p => `<label class="chk2"><input type="checkbox" value="${p.id}" ${(c.project_ids || []).includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<small class="mut">ما فيه مشاريع</small>'}</div></div>
    <div class="fg"><label>ملاحظات</label><input id="cO" value="${esc(c.note || '')}"></div>
    ${id ? `<label class="chk2"><input type="checkbox" id="cA" ${c.active ? 'checked' : ''}> نشتغل معهم حالياً</label>` : ''}
    <p class="err" id="cE"></p><div class="row2"><button class="ghost" data-cancel>إلغاء</button><button class="btn" id="cS">حفظ</button></div>`);
  el.q('[data-cancel]').onclick = () => el.close();
  el.q('#cS').onclick = async () => {
    const name = el.q('#cN').value.trim(); if (!name) return el.q('#cE').textContent = 'اكتب اسم الجهة';
    const t = parseInt(toLatin(el.q('#cT').value), 10);
    const row = { name, vat_no: toLatin(el.q('#cV').value.trim()) || null, cr_no: toLatin(el.q('#cR').value.trim()) || null, contact: el.q('#cC').value.trim() || null, phone: toLatin(el.q('#cP').value.trim()) || null,
      terms_days: isFinite(t) ? Math.min(365, Math.max(0, t)) : 30, project_ids: [...el.q('.chips').querySelectorAll('input:checked')].map(x => +x.value), note: el.q('#cO').value.trim() || null,
      case_st: el.q('#cK').value, case_note: el.q('#cKN').value.trim() || null, next_step: el.q('#cNS').value.trim() || null, next_day: el.q('#cND').value || null };
    if (id) row.active = el.q('#cA').checked;
    el.q('#cS').disabled = true;
    const r = id ? await sb.from('acc_clients').update(row).eq('id', id) : await sb.from('acc_clients').insert(row);
    if (r.error) { el.q('#cS').disabled = false; return el.q('#cE').textContent = /case_st|case_note|next_step|next_day/.test(errMsg(r.error)) ? 'شغّل تحديث قاعدة البيانات العشرين (fix20) أولاً' : errMsg(r.error); }
    el.close(); toast('تم الحفظ ✓'); await accLoad(); render();
  };
}
async function cliUpload(file, ym, title) {
  const ext = (file.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'pdf';
  const path = `org/${ym}/client_inv/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type || 'application/pdf', upsert: false });
  if (error) throw error;
  const r = await sb.from('org_files').insert({ month: ym, cat: 'client_inv', title, path, mime: file.type || null, size: file.size });
  if (r.error) throw r.error;
  return path;
}
// الفاتورة تنربط بالمشروع، والشركة تنعرف من المشروع تلقائياً (وإذا ما لها سجل ينسوى لها)
const cliOfProj = pid => (AC.d.cli || []).find(c => (c.project_ids || []).includes(pid));
function invForm(cid, pid) {
  if (!cW()) return;
  const cl = (AC.d.cli || []).filter(c => c.active || c.id === cid);
  if (!pid && cid) { const ps = cliOf(cid).project_ids || []; if (ps.length === 1) pid = ps[0]; }
  const el = accSheet(`<h3>＋ مبلغ لنا عند جهة</h3><p class="hint">فاتورة، مستخلص، رصيد قديم، حكم محكمة… أي فلوس لنا عند أحد. ينحفظ ويصير مستحق عندهم لين يحوّلون.</p>
    <div class="fg"><label>وش نوعه؟</label><select id="iK">${Object.keys(KIND).map(k => `<option value="${k}">${KIND[k]}</option>`).join('')}</select></div>
    <div class="fg"><label>المشروع</label><select id="iP">${AC.d.proj.map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.name)}${p.active === false ? ' (موقوف)' : ''}</option>`).join('')}<option value="" ${!pid && AC.d.proj.length && cid ? 'selected' : ''}>بدون مشروع — شغل قديم أو مشروع مو في التطبيق</option></select></div>
    <div class="fg"><label>الجهة</label><select id="iC">${cl.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="new">＋ جهة جديدة</option></select></div>
    <div class="fg" id="iNewW" hidden><label>اسم الجهة الجديدة</label><input id="iNew"></div>
    <div class="f2"><div class="fg"><label>شهر الشغل</label><input id="iM" type="month" value="${AC.ym}" max="${rYM()}"></div><div class="fg"><label id="iNL">رقم الفاتورة</label><input id="iN" dir="ltr"></div></div>
    <div class="fg"><label>التاريخ</label><input id="iD" type="date" value="${rDate()}" max="${rDate()}"></div>
    <div class="f2"><div class="fg"><label>المبلغ بدون ضريبة</label><input id="iA" inputmode="decimal" dir="ltr"></div><div class="fg"><label>الضريبة</label><input id="iV" inputmode="decimal" dir="ltr" placeholder="15٪ تلقائي"></div></div>
    <p class="hint" id="iKH" hidden>إذا المبلغ ما فيه ضريبة اكتب الضريبة 0. وإذا ما تعرف المبلغ بالضبط، اكتب التقريبي وصلّحه بعدين.</p>
    <p class="hint" id="iT"></p>
    <div class="fg"><label>تاريخ الاستحقاق</label><input id="iDue" type="date"></div>
    <div class="fg"><label>المرفق: الفاتورة أو الحكم أو الكشف (PDF أو صورة)</label><input id="iF" type="file" accept=".pdf,image/*"></div>
    <div class="fg"><label id="iOL">ملاحظات</label><input id="iO"></div>
    <p class="err" id="iE"></p><div class="row2"><button class="ghost" data-cancel>إلغاء</button><button class="btn" id="iS">حفظ</button></div>`);
  const q = s => el.q(s), P = () => +q('#iP').value || null, isNew = () => q('#iC').value === 'new';
  const terms = () => isNew() ? (curPrice(P())?.pay_days || 30) : (cliOf(+q('#iC').value).terms_days ?? 30);
  let dueTouched = false;
  const K = () => q('#iK').value;
  q('#iK').onchange = () => { const inv = K() === 'invoice'; q('#iNL').textContent = inv ? 'رقم الفاتورة' : 'رقم المرجع (اختياري)'; q('#iOL').textContent = inv ? 'ملاحظات' : 'عن إيش؟ (السبب)'; q('#iKH').hidden = inv; if (!inv && q('#iV').value.trim() === '') q('#iV').value = '0'; if (inv && q('#iV').value === '0') q('#iV').value = ''; calc(); };
  const showNew = () => { q('#iNewW').hidden = !isNew(); };
  const calc = () => {
    const n = num(q('#iA').value), v = q('#iV').value.trim() === '' ? r2(n * .15) : num(q('#iV').value);
    q('#iT').innerHTML = n > 0 ? `الإجمالي شامل الضريبة: <b>${money(r2(n + v))}</b>` : '';
    if (!dueTouched) { const d = new Date(q('#iD').value + 'T12:00:00Z'); if (!isNaN(d)) { d.setUTCDate(d.getUTCDate() + terms()); q('#iDue').value = d.toISOString().slice(0, 10); } }
  };
  // تغيير المشروع يختار شركته
  const onProj = () => {
    const p = P(); if (!p) { showNew(); return calc(); }
    const c = cliOfProj(p);
    if (c) q('#iC').value = c.id; else { q('#iC').value = 'new'; if (!q('#iNew').value) q('#iNew').value = curPrice(p)?.client || ''; }
    showNew(); calc();
  };
  q('#iP').onchange = onProj; q('#iC').onchange = () => { showNew(); calc(); };
  ['#iA', '#iV', '#iD'].forEach(s => q(s).addEventListener('input', calc));
  q('#iDue').oninput = () => dueTouched = true;
  if (cid) { showNew(); calc(); } else if (!cl.length && !P()) { q('#iC').value = 'new'; showNew(); calc(); } else onProj();
  q('[data-cancel]').onclick = () => el.close();
  q('#iS').onclick = async () => {
    const net = num(q('#iA').value), vat = q('#iV').value.trim() === '' ? r2(net * .15) : num(q('#iV').value), no = toLatin(q('#iN').value.trim()), m = q('#iM').value, pid = P();
    const newName = q('#iNew').value.trim();
    if (isNew() && !newName) return q('#iE').textContent = 'اكتب اسم الجهة';
    if (!no && K() === 'invoice') return q('#iE').textContent = 'اكتب رقم الفاتورة';
    if (K() !== 'invoice' && !q('#iO').value.trim()) return q('#iE').textContent = 'اكتب عن إيش هذا المبلغ';
    if (!(net > 0) || !(vat >= 0)) return q('#iE').textContent = 'اكتب المبلغ';
    if (!/^\d{4}-\d{2}$/.test(m)) return q('#iE').textContent = 'اختر شهر الشغل';
    let c = isNew() ? (AC.d.cli || []).find(x => x.name.trim() === newName) : cliOf(+q('#iC').value);
    if (no && c && (AC.d.inv || []).some(i => i.client_id === c.id && i.inv_no === no && i.status === 'active')) return q('#iE').textContent = 'رقم الفاتورة مسجل من قبل لهذي الشركة';
    const f = q('#iF').files[0];
    if (!f && K() === 'invoice' && !confirm('ما رفعت ملف الفاتورة. تحفظ بدون ملف؟')) return;
    const ref = no || 'AUTO-' + Date.now().toString(36);
    q('#iS').disabled = true;
    try {
      if (!c) { // شركة جديدة تنسوى تلقائياً ومربوطة بالمشروع
        const r = await sb.from('acc_clients').insert({ name: newName, project_ids: pid ? [pid] : [], terms_days: Math.min(365, curPrice(pid)?.pay_days || 30) });
        if (r.error) throw r.error;
        const g = await sb.from('acc_clients').select('*').eq('name', newName).order('id', { ascending: false });
        c = (g.data || [])[0]; if (!c) throw Error('ما قدرت أسوي سجل الشركة');
        AC.d.cli = [...(AC.d.cli || []), c];
      } else if (pid && !(c.project_ids || []).includes(pid)) { // اربط المشروع بالشركة
        const r = await sb.from('acc_clients').update({ project_ids: [...(c.project_ids || []), pid] }).eq('id', c.id);
        if (r.error) throw r.error;
      }
      const pn = pid ? (AC.d.proj.find(p => p.id === pid) || {}).name : '';
      const path = f ? await cliUpload(f, m, `${KIND[K()]}${no ? ' ' + no : ''} — ${c.name}${pn ? ' — ' + pn : ''} — شغل ${ymLabel(m)}`) : null;
      const r = await sb.from('acc_invoices').insert({ client_id: c.id, project_id: pid, month: m, inv_no: ref, kind: K(), inv_day: q('#iD').value, due_day: q('#iDue').value || q('#iD').value, net: r2(net), vat: r2(vat), total: r2(net + vat), file_path: path, note: q('#iO').value.trim() || null });
      if (r.error) throw r.error;
      el.close(); toast('انحفظ ✓'); await accLoad(); render();
    } catch (e) { q('#iS').disabled = false; q('#iE').textContent = /acc_invoices_no|duplicate/.test(errMsg(e)) ? 'رقم الفاتورة مسجل من قبل لهذي الجهة' : /kind/.test(errMsg(e)) ? 'شغّل تحديث قاعدة البيانات العشرين (fix20) أولاً' : errMsg(e); }
  };
}
/* ---------- فواتير المشروع (تنعرض في صفحة المشروع) ---------- */
function cliProjCard(pid) {
  if (CL.err) return '';
  const inv = (AC.d.cli || []).flatMap(c => cliStat(c).inv.filter(i => i.project_id === pid).map(i => ({ ...i, c })));
  const tot = inv.reduce((n, i) => n + +i.total, 0), rem = inv.reduce((n, i) => n + i.rem, 0), late = inv.filter(i => i.late).reduce((n, i) => n + i.rem, 0);
  const byM = {}; inv.forEach(i => (byM[i.month] = byM[i.month] || []).push(i));
  const c = cliOfProj(pid);
  return `<div class="card"><div class="sp"><h3>🧾 الفواتير والمستحقات</h3>${cW() ? `<button class="ghost sm" onclick="invForm(${c ? c.id : 'null'},${pid})">＋ فاتورة</button>` : ''}</div>
    ${c ? `<p class="sm" style="margin:0 0 8px">الشركة: <b class="lnk" onclick="go('cli/${c.id}')">${esc(c.name)}</b></p>` : ''}
    ${inv.length ? `<div class="k3"><div><small>فوترنا</small><b>${nf(tot)}</b></div><div><small>انسدد</small><b>${nf(tot - rem)}</b></div><div class="${late > 0.005 ? 'red' : ''}"><small>${late > 0.005 ? 'باقي (متأخر ' + money(late) + ')' : 'باقي'}</small><b>${nf(rem)}</b></div></div>
      ${Object.keys(byM).sort().reverse().map(m => `<div class="cligrp"><b>شغل ${ymLabel(m)}</b>${byM[m].map(invRow).join('')}</div>`).join('')}`
    : '<p class="empty2">ما انرفعت فواتير لهذا المشروع</p>'}</div>`;
}
function rcvForm(cid) {
  if (!cW()) return;
  const cl = (AC.d.cli || []); if (!cl.length) { toast('سجّل العميل أول'); return cliForm(); }
  const el = accSheet(`<h3>💰 تحويل وصلنا من عميل</h3>
    <div class="fg"><label>العميل</label><select id="rC">${cl.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    <p class="hint" id="rH"></p>
    <div class="f2"><div class="fg"><label>المبلغ</label><input id="rA" inputmode="decimal" dir="ltr"></div><div class="fg"><label>التاريخ</label><input id="rD" type="date" value="${rDate()}" max="${rDate()}"></div></div>
    <div class="fg"><label>على أي فاتورة؟</label><select id="rI"></select></div>
    <div class="f2"><div class="fg"><label>طريقة التحويل</label><input id="rM" placeholder="تحويل بنكي / شيك"></div><div class="fg"><label>رقم الحوالة</label><input id="rR" dir="ltr"></div></div>
    <div class="fg"><label>ملاحظات</label><input id="rO"></div>
    <p class="err" id="rE"></p><div class="row2"><button class="ghost" data-cancel>إلغاء</button><button class="btn" id="rS">حفظ</button></div>`);
  const q = s => el.q(s);
  const fill = () => { const c = cliOf(+q('#rC').value), s = cliStat(c), open = s.inv.filter(i => i.rem > 0.005);
    q('#rH').innerHTML = `الباقي عندهم: <b>${money(s.balance)}</b>${s.overdue > 0.005 ? ` · <span class="red">متأخر ${money(s.overdue)}</span>` : ''}`;
    q('#rI').innerHTML = `<option value="">تلقائي: على أقدم فاتورة مفتوحة</option>` + open.map(i => `<option value="${i.id}">#${esc(i.inv_no)} · شغل ${ymLabel(i.month)} · باقي ${money(i.rem)}</option>`).join(''); };
  q('#rC').onchange = fill; fill();
  q('[data-cancel]').onclick = () => el.close();
  q('#rS').onclick = async () => {
    const a = num(q('#rA').value); if (!(a > 0)) return q('#rE').textContent = 'اكتب المبلغ';
    q('#rS').disabled = true;
    const r = await sb.from('acc_receipts').insert({ client_id: +q('#rC').value, invoice_id: +q('#rI').value || null, day: q('#rD').value, amount: r2(a), method: q('#rM').value.trim() || null, ref: q('#rR').value.trim() || null, note: q('#rO').value.trim() || null });
    if (r.error) { q('#rS').disabled = false; return q('#rE').textContent = errMsg(r.error); }
    el.close(); toast('انسجل التحويل ✓'); await accLoad(); render();
  };
}
async function cliVoid(tbl, id) {
  const n = prompt(tbl === 'acc_invoices' ? 'سبب إلغاء الفاتورة (مثل: انسجلت غلط / إشعار دائن):' : 'سبب إلغاء التحويل:'); if (!n || !n.trim()) return;
  const r = await sb.from(tbl).update({ status: 'void', void_note: n.trim() }).eq('id', id);
  if (r.error) return toast(errMsg(r.error), true);
  toast('أُلغي ✓'); await accLoad(); render();
}
async function cliFile(path) {
  const { data, error } = await sb.storage.from('media').createSignedUrl(path, 600);
  if (error) return toast(errMsg(error), true);
  window.open(data.signedUrl, '_blank');
}
