/* =====================================================================
   فلوسنا عند الغير — رفع «جدول الفواتير والمستخلصات» من الإكسل
   الملف ينقرا داخل الجوال نفسه (ما ينرسل لأي جهة).
   يفهم الجدول: كل سطر فاتورة، ومعها لين 4 دفعات (تاريخ + مبلغ).
   الدفعة المرحّلة (الزايد من فاتورة ينكتب مرة ثانية على اللي بعدها)
   تنحسب مرة وحدة بس، عشان ما يتضاعف المحوّل.
   ===================================================================== */
'use strict';
const CX_AR_M = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'أبريل': 4, 'إبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'اغسطس': 8, 'أغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'أكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
const cxKey = s => String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/^\s*(شركه|مؤسسه|مجموعه)\s+/, '').replace(/\(.*?\)/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const cxName = s => String(s || '').replace(/\s+/g, ' ').trim();
const cxSame = (a, b) => a && b && (a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))));
const cxPad = n => String(n).padStart(2, '0');
const cxAdd = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// شهر الشغل من «مارس (( 3 ))» أو «3» أو «مارس»
function cxMonth(v) {
  if (typeof v === 'number' && v > 30000) return { m: +xlDate(v).slice(5, 7), y: +xlDate(v).slice(0, 4) };
  const s = toLatin(String(v ?? '')).trim(); if (!s) return null;
  const d = s.match(/(\d{4})[-/](\d{1,2})/); if (d) return { m: +d[2], y: +d[1] };
  const n = s.match(/\b(\d{1,2})\b/); if (n && +n[1] >= 1 && +n[1] <= 12) return { m: +n[1] };
  for (const k in CX_AR_M) if (s.includes(k)) return { m: CX_AR_M[k] };
  return null;
}
function cxFindHead(R) {
  for (let i = 0; i < Math.min(R.length, 30); i++) {
    const r = (R[i] || []).map(xlStr);
    if (r.includes('اسم الشركة') && r.includes('رقم الفاتورة')) {
      const f = (...h) => r.findIndex(x => h.some(t => x === t || x.startsWith(t)));
      const ix = { inv: f('رقم الفاتورة'), day: f('تاريخ الفاتورة'), name: f('اسم الشركة'), mon: f('الفاتورة عن شهر', 'عن شهر'), net: f('المبلغ قبل الضريبة'), vat: f('الضريبة'), total: f('الإجمالي شامل الضريبة', 'الإجمالي'), note: f('ملاحظات'), no: f('م') };
      // الدفعات: «الدفعة N» فوق، وتحتها «التاريخ» و«المبلغ»
      const sub = (R[i + 1] || []).map(xlStr), pays = [];
      r.forEach((h, c) => { if (/^الدفعة/.test(h)) pays.push(sub[c] === 'المبلغ' ? { d: c - 1, a: c } : { d: c, a: c + 1 }); });
      const hasSub = sub.includes('التاريخ') && sub.includes('المبلغ');
      return { head: i, start: i + (hasSub ? 2 : 1), ix, pays };
    }
  }
  return null;
}
// ورقة «ملخص الشركات» (للمقارنة بس)
function cxSummary(R) {
  const out = {};
  for (let i = 0; i < Math.min(R.length, 10); i++) {
    const r = (R[i] || []).map(xlStr), cn = r.indexOf('اسم الشركة'), cr = r.findIndex(x => x.startsWith('المتبقي'));
    if (cn < 0 || cr < 0) continue;
    for (let j = i + 1; j < R.length; j++) { const x = R[j] || [], n = cxName(x[cn]), v = xlNum(x[cr]); if (n && isFinite(v)) out[cxKey(n)] = v; }
    break;
  }
  return out;
}
// يقرا ورقة الفواتير ويرجّع الجهات بفواتيرها وتحويلاتها الحقيقية
function cxParse(R, file, sumR) {
  const H = cxFindHead(R); if (!H) return null;
  const today = typeof rDate === 'function' ? rDate() : new Date().toISOString().slice(0, 10);
  const C = {}, order = [];
  for (let i = H.start; i < R.length; i++) {
    const r = R[i]; if (!r) continue;
    const g = k => H.ix[k] >= 0 ? r[H.ix[k]] : null;
    const name = cxName(g('name')); let total = xlNum(g('total')), net = xlNum(g('net')), vat = xlNum(g('vat'));
    if (!name && !(total > 0)) continue;
    const key = cxKey(name), at = `${file} · سطر ${i + 1}`;
    if (!C[key]) { C[key] = { name, key, inv: [], pay: [], warn: [], carry: 0, carryDays: [], lastYear: null }; order.push(key); }
    const c = C[key];
    if (!name) { c.warn.push(`${at}: بدون اسم شركة — تخطيته`); continue; }
    if (!isFinite(total) && isFinite(net)) total = net + (isFinite(vat) ? vat : 0);
    if (!(total > 0)) { c.warn.push(`${at}: الإجمالي فاضي — تخطيته`); continue; }
    if (!isFinite(net)) net = isFinite(vat) ? total - vat : total;
    total = r2(total); net = r2(net); vat = r2(total - net);
    const invNo = toLatin(xlStr(g('inv'))) || `XL-${i + 1}`;
    // تاريخ الفاتورة
    const mo = cxMonth(g('mon'));
    let day = xlDate(g('day'));
    if (!day) {
      const t = toLatin(xlStr(g('day'))).match(/^(\d{1,2})[-/](\d{1,2})/);
      if (t) {
        const y = c.lastYear || +today.slice(0, 4);
        day = `${y}-${cxPad(t[2])}-${cxPad(t[1])}`;
        c.warn.push(`فاتورة #${invNo}: تاريخها ناقص السنة، اعتبرته ${day}`);
      } else { c.warn.push(`فاتورة #${invNo}: ما فيها تاريخ — تخطيتها`); continue; }
    }
    if (day < '2000-01-01' || day > cxAdd(today, 60)) c.warn.push(`فاتورة #${invNo}: تاريخ الفاتورة غريب (${day})`);
    c.lastYear = +day.slice(0, 4);
    let month = day.slice(0, 7);
    if (mo) { const y = mo.y || (mo.m > +day.slice(5, 7) ? +day.slice(0, 4) - 1 : +day.slice(0, 4)); month = `${y}-${cxPad(mo.m)}`; }
    else c.warn.push(`فاتورة #${invNo}: ما عرفت شهر الشغل، حطيته شهر الفاتورة`);
    if (c.inv.some(x => x.inv_no === invNo)) { c.warn.push(`فاتورة #${invNo} مكررة في الملف — أخذت الأولى بس`); continue; }
    const note = xlStr(g('note')) || null;
    c.inv.push({ inv_no: invNo, inv_day: day, month, net, vat, total, note });
    // الدفعات
    let paidRow = 0, carried = false; const days = [];
    for (const p of H.pays) {
      const a = xlNum(r[p.a]); if (!(a > 0)) continue;
      let d = xlDate(r[p.d]);
      paidRow += a;
      const isCarry = !carried && c.carry > 0.005 && (Math.abs(a - c.carry) < 0.05 || (d && c.carryDays.includes(d)));
      if (isCarry) {
        carried = true;
        if (Math.abs(a - c.carry) >= 0.05) c.warn.push(`فاتورة #${invNo}: المرحّل من الفاتورة اللي قبلها ${money(c.carry)}، والمكتوب ${money(a)} (فرق ${money(Math.abs(a - c.carry))}). اعتمدت مبلغ التحويل الأصلي — تأكد منه`);
        if (d) days.push(d);
        continue;
      }
      if (!d || d < '2000-01-01' || d > cxAdd(today, 7)) {
        const fix = c.pay.length ? c.pay[c.pay.length - 1].day : day;
        c.warn.push(`فاتورة #${invNo}: تاريخ دفعة ${money(a)} غلط (${d || 'فاضي'})، حطيته ${fix}`);
        d = fix;
      }
      days.push(d);
      c.pay.push({ day: d, amount: r2(a), inv_no: invNo });
    }
    const rem = total - paidRow;
    c.carry = rem < -0.005 ? r2(-rem) : 0; c.carryDays = days;
  }
  const list = order.map(k => C[k]).filter(c => c.inv.length || c.pay.length);
  list.forEach(c => {
    c.invoiced = r2(c.inv.reduce((s, x) => s + x.total, 0));
    c.received = r2(c.pay.reduce((s, x) => s + x.amount, 0));
    c.balance = r2(c.invoiced - c.received);
    const sv = sumR && Object.keys(sumR).find(k => cxSame(k, c.key));
    if (sv != null && Math.abs(sumR[sv] - c.balance) > 1) c.warn.push(`ورقة «ملخص الشركات» تقول الباقي ${money(sumR[sv])}، والصحيح من الفواتير والتحويلات ${money(c.balance)} (الملخص ما يشمل كل السطور أو يحسب الدفعة المرحّلة مرتين)`);
    delete c.carry; delete c.carryDays; delete c.lastYear;
  });
  return list;
}

/* ---------- الشاشة ---------- */
function cliXlForm() {
  if (!cW()) return;
  const el = accSheet(`<h3>📥 رفع جدول الفواتير والمستخلصات</h3>
    <p class="mut">اختر ملف أو أكثر (xlsx) بنفس جدولك: رقم الفاتورة، التاريخ، اسم الشركة، عن شهر، المبالغ، والدفعات. التطبيق يجمع كل شركة لحالها، ويحسب كم فوترنا وكم حوّلوا وكم باقي.</p>
    <p class="hint">الملف ينقرا داخل جوالك وما ينرسل لأي جهة. لو رفعت نفس الملف مرة ثانية ما يتكرر شيء.</p>
    <input type="file" id="cxf" multiple accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
    <button class="btn big" id="cxp">اختر الملفات</button>
    <div id="cxr"></div>
    <div class="row2"><button class="ghost" data-cancel>إغلاق</button><button class="btn" id="cxs" hidden>اعتماد وتسجيل</button></div>`);
  const q = s => el.q(s);
  q('[data-cancel]').onclick = () => el.close();
  q('#cxp').onclick = () => q('#cxf').click();
  let plan = null;
  q('#cxf').onchange = async () => {
    const files = [...q('#cxf').files]; if (!files.length) return;
    const box = q('#cxr'); box.innerHTML = '<p class="center"><span class="spin" style="display:inline-block;width:28px;height:28px"></span></p>'; q('#cxs').hidden = true;
    try {
      const all = {}, bad = [];
      for (const f of files) {
        const X = await readXlsx(await f.arrayBuffer()), fn = f.name.replace(/\.xlsx$/i, '');
        let list = null, sumR = {};
        const sm = X.sheets.find(s => /ملخص/.test(s.name)); if (sm) sumR = cxSummary(await X.rows(sm.path));
        for (const s of [...X.sheets].sort((a, b) => (b.name === 'الفواتير') - (a.name === 'الفواتير'))) { list = cxParse(await X.rows(s.path), fn, sumR); if (list) break; }
        if (!list) { bad.push(fn); continue; }
        for (const c of list) {
          const k = Object.keys(all).find(x => cxSame(x, c.key));
          if (!k) { all[c.key] = c; continue; }
          const a = all[k]; a.inv.push(...c.inv.filter(i => !a.inv.some(x => x.inv_no === i.inv_no))); a.pay.push(...c.pay); a.warn.push(...c.warn);
          a.invoiced = r2(a.inv.reduce((s, x) => s + x.total, 0)); a.received = r2(a.pay.reduce((s, x) => s + x.amount, 0)); a.balance = r2(a.invoiced - a.received);
        }
      }
      const list = Object.values(all);
      if (!list.length) throw Error('ما لقيت في الملف أعمدة: رقم الفاتورة، اسم الشركة' + (bad.length ? ' (' + bad.join('، ') + ')' : ''));
      // المسجل من قبل
      for (const c of list) {
        const ex = (AC.d.cli || []).find(x => cxSame(cxKey(x.name), c.key));
        c.cid = ex ? ex.id : null; c.active = ex ? ex.active : true;
        const invHave = new Set((AC.d.inv || []).filter(i => ex && i.client_id === ex.id && i.status === 'active').map(i => String(i.inv_no)));
        const rcvHave = {}; (AC.d.rcv || []).filter(r => ex && r.client_id === ex.id && r.status === 'active').forEach(r => { const k = r.day + '|' + (+r.amount).toFixed(2); rcvHave[k] = (rcvHave[k] || 0) + 1; });
        c.newInv = c.inv.filter(i => !invHave.has(i.inv_no));
        c.newPay = c.pay.filter(p => { const k = p.day + '|' + p.amount.toFixed(2); if (rcvHave[k] > 0) { rcvHave[k]--; return false; } return true; });
      }
      plan = list;
      const tot = list.reduce((s, c) => s + Math.max(0, c.balance), 0), nI = list.reduce((s, c) => s + c.newInv.length, 0), nP = list.reduce((s, c) => s + c.newPay.length, 0);
      box.innerHTML = `${bad.length ? `<div class="bar warn">ما فهمت: ${bad.map(esc).join('، ')}</div>` : ''}
        <div class="k3" style="margin:8px 0"><div><small>الجهات</small><b>${list.length}</b></div><div class="pr"><small>الباقي لنا كامل</small><b>${nf0(tot)}</b></div><div><small>جديد: فواتير · تحويلات</small><b>${nI} · ${nP}</b></div></div>
        ${list.map((c, n) => `<div class="card sm cxc"><div class="sp"><b>${esc(c.name)}</b>${c.cid ? '<span class="stt ok">موجودة</span>' : '<span class="stt next">جهة جديدة</span>'}</div>
          <div class="tsw"><table class="tbl"><tr><th>فوترنا</th><th>حوّلوا</th><th>الباقي</th></tr><tr><td>${money(c.invoiced)}</td><td>${money(c.received)}</td><td class="${c.balance > 0.005 ? 'red' : ''}">${money(c.balance)}</td></tr></table></div>
          <small class="mut">${c.inv.length} فاتورة (${c.newInv.length} جديدة) · ${c.pay.length} تحويل (${c.newPay.length} جديد)${c.balance < -0.005 ? ' · حوّلوا زيادة' : ''}</small>
          ${c.warn.length ? `<div class="bar warn" style="margin-top:6px">${c.warn.map(w => '⚠ ' + esc(w)).join('<br>')}</div>` : ''}
          <label class="chk2"><input type="checkbox" data-act="${n}" ${c.active ? 'checked' : ''}> نشتغل معهم حالياً</label></div>`).join('')}
        <p class="hint">التحويلات تنخصم من أقدم فاتورة مفتوحة. والدفعة المرحّلة (الزايد اللي انكتب على الفاتورة اللي بعدها) انحسبت مرة وحدة.</p>`;
      q('#cxs').hidden = !(nI + nP) && !list.some(c => !c.cid);
      if (q('#cxs').hidden) box.insertAdjacentHTML('beforeend', '<p class="ok center">كل اللي في الملف مسجل من قبل ✓</p>');
    } catch (e) { box.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; }
  };
  q('#cxs').onclick = async () => {
    if (!plan) return;
    q('#cxs').disabled = true;
    try {
      el.querySelectorAll('[data-act]').forEach(x => plan[+x.dataset.act].active = x.checked);
      let nI = 0, nP = 0;
      for (const c of plan) {
        let cid = c.cid, terms = 30;
        if (!cid) {
          const r = await sb.from('acc_clients').insert({ name: c.name, active: c.active, terms_days: 30, project_ids: [] }); if (r.error) throw r.error;
          const g = await sb.from('acc_clients').select('id,terms_days').eq('name', c.name).order('id', { ascending: false }).limit(1); if (g.error) throw g.error;
          cid = g.data[0].id;
        } else {
          const ex = cliOf(cid); terms = ex.terms_days ?? 30;
          if (!!ex.active !== c.active) { const r = await sb.from('acc_clients').update({ active: c.active }).eq('id', cid); if (r.error) throw r.error; }
        }
        if (c.newInv.length) {
          const r = await sb.from('acc_invoices').insert(c.newInv.map(i => ({ client_id: cid, month: i.month, inv_no: i.inv_no, kind: 'invoice', inv_day: i.inv_day, due_day: cxAdd(i.inv_day, terms), net: i.net, vat: i.vat, total: i.total, note: i.note })));
          if (r.error) throw r.error; nI += c.newInv.length;
        }
        if (c.newPay.length) {
          const r = await sb.from('acc_receipts').insert(c.newPay.map(p => ({ client_id: cid, day: p.day, amount: p.amount, method: 'تحويل', note: 'من جدول الإكسل (فاتورة #' + p.inv_no + ')' })));
          if (r.error) throw r.error; nP += c.newPay.length;
        }
      }
      el.close(); toast(`انسجل ✓ ${nI} فاتورة و${nP} تحويل`); await accLoad(); render();
    } catch (e) {
      q('#cxs').disabled = false;
      q('#cxr').insertAdjacentHTML('afterbegin', `<p class="err">${/kind/.test(errMsg(e)) ? 'شغّل تحديث قاعدة البيانات العشرين (fix20) أولاً' : esc(errMsg(e))} — اللي انسجل قبل الخطأ ما يتكرر لو رفعت الملف مرة ثانية</p>`);
    }
  };
}
