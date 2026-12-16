/* =====================================================================
   تطبيق الحسابات — رفع ملف الإكسل (ورقة «المصاريف»)
   الفواتير تتسجل في الإكسل، وهنا ينقرا الملف داخل الجوال نفسه
   (ما ينرسل لأي جهة) وتنضاف الفواتير الجديدة بس — ما يتكرر شيء
   ===================================================================== */
'use strict';

/* ---------- قارئ xlsx بسيط (ملف مضغوط فيه XML) ---------- */
async function unzipEntries(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
  let eo = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw Error('الملف مو ملف إكسل (xlsx)');
  const n = dv.getUint16(eo + 10, true); let p = dv.getUint32(eo + 16, true);
  const out = {};
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + el + cl;
    out[name] = async bin => {   // bin: يرجّع البايتات نفسها (للصور) بدل النص
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(start, start + csize);
      if (method === 0) return bin ? data.slice() : dec.decode(data);
      const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const ab = await new Response(s).arrayBuffer();
      return bin ? new Uint8Array(ab) : dec.decode(ab);
    };
  }
  return out;
}
const xmlDoc = s => new DOMParser().parseFromString(s, 'application/xml');
const colIdx = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
async function readXlsx(buf) {
  const Z = await unzipEntries(buf), get = async n => Z[n] ? await Z[n]() : null;
  const ssx = await get('xl/sharedStrings.xml'), ss = [];
  if (ssx) for (const si of xmlDoc(ssx).getElementsByTagName('si')) { let t = ''; for (const x of si.getElementsByTagName('t')) if (x.parentNode.nodeName !== 'rPh') t += x.textContent; ss.push(t); }
  const wb = xmlDoc(await get('xl/workbook.xml')), rels = xmlDoc(await get('xl/_rels/workbook.xml.rels'));
  const tgt = {}; for (const r of rels.getElementsByTagName('Relationship')) tgt[r.getAttribute('Id')] = r.getAttribute('Target');
  const sheets = [];
  for (const s of wb.getElementsByTagName('sheet')) {
    const rid = s.getAttribute('r:id') || [...s.attributes].find(a => /:id$/.test(a.name))?.value;
    let t = tgt[rid] || ''; t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
    sheets.push({ name: s.getAttribute('name'), path: t });
  }
  async function rows(path) {
    const d = xmlDoc(await get(path)), R = [];
    for (const row of d.getElementsByTagName('row')) {
      const ri = +row.getAttribute('r') - 1, arr = [];
      for (const c of row.getElementsByTagName('c')) {
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent;
        let val = null;
        if (t === 's') val = v != null ? ss[+v] : null;
        else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        else if (t === 'str' || t === 'e') val = v ?? null;
        else if (t === 'b') val = v === '1';
        else val = v != null && v !== '' ? +v : null;
        arr[colIdx(c.getAttribute('r'))] = val;
      }
      R[ri] = arr;
    }
    return R;
  }
  return { sheets, rows };
}

/* ---------- قراءة ورقة المصاريف ---------- */
// نفس الأعمدة بالأسماء المستخدمة في ملف الحوكمة وفي ملف المصروفات الشهري
const XL_COLS = { no: ['م', 'التسلسل'], day: ['التاريخ'], inv: ['رقم الفاتورة'], vendor: ['المورد', 'اسم المورد'], vatno: ['الرقم الضريبي'], descr: ['البيان', 'الوصف'], net0: ['بدون ضريبة', 'القيمة'], vat0: ['الضريبة'], total: ['الإجمالي'], pay: ['الدفع', 'طريقة الدفع'], img: ['الصورة', 'الايصالات', 'الإيصالات'], note: ['ملاحظات'], code: ['الكود', 'كود المعدة'], typ: ['نوع المصروف'], ded: ['تُخصم من السائق؟', 'تخصم من السائق؟'], emp: ['اسم الموظف'], fm: ['عن شهر', 'عن الشهر', 'راتب شهر'], net: ['المبلغ المحسوب (بدون ضريبة)'] };
const xlDate = v => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return new Date(Date.UTC(1899, 11, 30) + Math.round(v * 864e5)).toISOString().slice(0, 10);
  const s = toLatin(String(v)).trim();
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/); if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/); if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  return null;
};
const xlNum = v => typeof v === 'number' ? v : num(v);
const xlStr = v => v == null ? '' : String(v).trim();
function xlFind(rowsArr) {
  for (let i = 0; i < Math.min(rowsArr.length, 30); i++) {
    const r = (rowsArr[i] || []).map(xlStr);
    if (r.includes('التاريخ') && r.includes('الإجمالي')) {
      const ix = {}; for (const k in XL_COLS) ix[k] = r.findIndex(h => XL_COLS[k].includes(h));
      if (ix.code >= 0) return { head: i, ix };
    }
  }
  return null;
}
const XL_TGT = { 'إدارة': 'admin', 'صيانة': 'maint', 'عام': 'general', 'مخزون': 'stock' };
function eqFind(tok) {
  tok = toLatin(tok).trim(); if (!tok) return null;
  return AC.d.eq.find(e => e.id === tok) || AC.d.eq.find(e => /^\d+$/.test(tok) && (String(e.plate || '').replace(/\D/g, '') === tok || e.id.replace(/\D/g, '') === tok)) || null;
}
// يحوّل صف الإكسل إلى قيد (أو يرجّع المشكلة)
function xlRow(r, ix, file) {
  const g = k => ix[k] >= 0 ? r[ix[k]] : null;
  const no = xlStr(g('no')), day = xlDate(g('day')), descr = xlStr(g('descr')), typ = xlStr(g('typ')), code = xlStr(g('code'));
  const tRaw = g('total'), total = tRaw == null || tRaw === '' ? NaN : r2(xlNum(tRaw));
  if (!day && !descr && !isFinite(total)) return null;               // صف فاضي
  if (xlStr(g('day')) === 'التاريخ' || code === 'الكود' || code === 'كود المعدة') return null;   // عنوان الأعمدة مكرر وسط الملف
  const at = 'صف ' + (no || '?');
  if (!day) return { err: at + ': التاريخ مو واضح' };
  if (!isFinite(total) || total === 0) return { err: at + ': المبلغ الإجمالي مو واضح' };
  if (!descr) return { err: at + ': البيان فاضي' };
  let net = xlNum(g('net')); if (!isFinite(net)) net = xlNum(g('net0')); if (!isFinite(net)) net = total;
  net = r2(net); const vat = r2(total - net);
  const vatOnly = typ === 'ضريبة فقط';
  let cat = AC.d.cats.find(c => c.name === typ), notes = [];
  if (!cat) { cat = AC.d.cats.find(c => c.name === 'أخرى'); if (typ) notes.push('النوع في الإكسل: ' + typ); }
  const emp = xlStr(g('emp')) || null, ded = xlStr(g('ded')) === 'نعم';
  if (ded) notes.push('تُخصم من السائق');
  if (xlStr(g('note'))) notes.push(xlStr(g('note')));
  if (xlStr(g('img'))) notes.push('صورة الفاتورة في ملفك: ' + xlStr(g('img')));
  // «عن شهر»: 2026-10 أو 10-2026 أو 10/2026
  let fm = g('fm'), fms = null;
  if (fm != null && fm !== '') {
    if (typeof fm === 'number' && fm > 30000) fms = xlDate(fm).slice(0, 7);
    else { const t = toLatin(String(fm)).trim(); let m = t.match(/^(\d{4})[-/](\d{1,2})/); if (m) fms = m[1] + '-' + pad(m[2]); else if ((m = t.match(/^(\d{1,2})[-/](\d{4})/))) fms = m[2] + '-' + pad(m[1]); }
    if (!fms) return { err: at + ': «عن شهر» مو واضح (اكتبه مثل 2026-10)' };
  }
  const p = { day, inv_no: xlStr(g('inv')), vendor: xlStr(g('vendor')), vat_no: xlStr(g('vatno')), descr, net, vat, total, pay: xlStr(g('pay')), cat_id: cat?.id, person: emp, note: notes.join(' — '), src: 'إكسل ' + file + ' · ' + at };
  if (fms) p.for_month = fms;
  if (vatOnly) { p.target = 'general'; p.net = 0; p.vat = total; }
  else if (['رواتب', 'سحبيات'].includes(typ)) p.target = 'worker';
  else if (typ === 'تحويل داخلي') p.target = 'internal';
  else if (ded) { p.target = 'worker'; p.person = emp || descr; }
  else if (XL_TGT[code]) p.target = XL_TGT[code];
  else if (AC.d.eq.some(e => e.owner_name === code)) { p.target = 'owner'; p.person = code; }
  else {
    // 3002+6316 بالتساوي، أو 3002:300+6316:200 بنصيب كل قلاب
    const parts = code.split(/[+،,]/).map(s => s.trim()).filter(Boolean).map(t => { const m = toLatin(t).match(/^(.+?)\s*[:=]\s*([\d.]+)$/); return m ? { tok: m[1].trim(), amt: +m[2] } : { tok: t, amt: null }; });
    if (!parts.length) return { err: at + ': عمود «الكود» فاضي' };
    const eqs = parts.map(x => eqFind(x.tok));
    const miss = parts.filter((x, i) => !eqs[i]).map(x => x.tok);
    if (miss.length) return { err: at + ': الكود «' + miss.join('، ') + '» مو موجود في القلابات' };
    p.target = 'eq';
    const withAmt = parts.filter(x => x.amt != null).length;
    if (withAmt && withAmt < parts.length) return { err: at + ': اكتب نصيب كل القلابات أو لا تكتب لأحد (مثل 3002:300+6316:200)' };
    if (withAmt) {
      // الأنصبة تنحسب على المبلغ بدون ضريبة بنفس النسبة (لو كتبها شامل الضريبة تتعدل لحالها)
      const sumA = parts.reduce((n, x) => n + x.amt, 0); if (!(sumA > 0)) return { err: at + ': الأنصبة صفر' };
      let acc = 0;
      p.split = eqs.map((e, i) => { const a = i === eqs.length - 1 ? r2(net - acc) : r2(net * parts[i].amt / sumA); acc = r2(acc + a); return { eq: e.id, amount: a }; });
    } else {
      const sh = Math.floor(net / eqs.length * 100) / 100;
      p.split = eqs.map((e, i) => ({ eq: e.id, amount: i === eqs.length - 1 ? r2(net - sh * (eqs.length - 1)) : sh }));
    }
  }
  if (/شراء زيت/.test(typ)) { p.item = 'زيت (برميل)'; p.qty = 1; }
  if (/شراء كفرات/.test(typ)) { const m = toLatin(descr).match(/(\d+)\s*كفر/); p.item = 'كفر'; p.qty = m ? +m[1] : 0; }
  // بالسالب مسموح بس لتسوية سحبيات أو رواتب (تنقص اللي على الموظف)
  const negOk = p.target === 'worker' && total < 0 && net < 0;
  return { p, neg: !negOk && (total < 0 || (net <= 0 && !vatOnly)) ? at + ': مبلغ بالسالب أو صفر — ما ينضاف من الملف' : null, key: day + '|' + total.toFixed(2) + '|' + descr };
}

/* ---------- الشاشة ---------- */
function xlForm() {
  if (!canW()) return;
  const el = accSheet(`<h3>📥 رفع ملف الإكسل</h3>
    <p class="mut">اختر ملف المصاريف (xlsx). التطبيق يقرا ورقة «المصاريف» بنفس أعمدتها، ويضيف الفواتير الجديدة بس. لو رفعت نفس الملف مرة ثانية ما يتكرر شيء.</p>
    <p class="hint">الملف ينقرا داخل جوالك، وما ينحفظ منه إلا الفواتير.</p>
    <input type="file" id="xf" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
    <button class="btn big" id="xp">اختر الملف</button>
    <div id="xr"></div>
    <div class="row2"><button class="ghost" data-cancel>إغلاق</button><span></span></div>`);
  el.q('[data-cancel]').onclick = () => el.close();
  el.q('#xp').onclick = () => el.q('#xf').click();
  el.q('#xf').onchange = async () => {
    const f = el.q('#xf').files[0]; if (!f) return;
    const box = el.q('#xr'); box.innerHTML = '<p class="center"><span class="spin" style="display:inline-block;width:28px;height:28px"></span></p>';
    try {
      const X = await readXlsx(await f.arrayBuffer());
      let found = null, rowsArr = null;
      for (const s of [...X.sheets].sort((a, b) => (b.name === 'المصاريف') - (a.name === 'المصاريف'))) {
        const R = await X.rows(s.path), h = xlFind(R); if (h) { found = { s, h }; rowsArr = R; break; }
        if (s.name === 'المصاريف') break;
      }
      if (!found) throw Error('ما لقيت ورقة فيها أعمدة: التاريخ، الكود (أو كود المعدة)، الإجمالي');
      const items = [], errs = [];
      for (let i = found.h.head + 1; i < rowsArr.length; i++) {
        const r = rowsArr[i]; if (!r) continue;
        const x = xlRow(r, found.h.ix, f.name.replace(/\.xlsx$/i, '')); if (!x) continue;
        if (x.err) errs.push(x.err); else items.push(x);
      }
      if (!items.length && !errs.length) throw Error('ما فيه فواتير في الملف');
      // اللي مسجل من قبل
      const days = items.map(x => x.p.day).sort(), seen = {};
      if (days.length) {
        const { data, error } = await sb.from('acc_exp').select('day,total,descr').is('rev_of', null).gte('day', days[0]).lte('day', days[days.length - 1]).limit(20000);
        if (error) throw error;
        (data || []).forEach(e => { const k = e.day + '|' + (+e.total).toFixed(2) + '|' + String(e.descr).trim(); seen[k] = (seen[k] || 0) + 1; });
      }
      const add = [], closed = []; let dup = 0;
      for (const x of items) {
        if (seen[x.key] > 0) { seen[x.key]--; dup++; continue; }
        if (x.neg) { errs.push(x.neg); continue; }
        if (isClosed(x.p.day.slice(0, 7))) { closed.push(x); continue; }
        add.push(x);
      }
      const sum = add.reduce((s, x) => s + x.p.total, 0), months = [...new Set(add.map(x => x.p.day.slice(0, 7)))].sort();
      box.innerHTML = `<div class="card sm" style="margin-top:12px"><table class="tb">
        <tr><th>الورقة</th><td>${esc(found.s.name)}</td></tr>
        <tr><th>فواتير جديدة</th><td><b>${add.length}</b> بمجموع ${nf(sum)}${months.length ? '<br><span class="mut sm">' + months.map(ymLabel).join('، ') + '</span>' : ''}</td></tr>
        <tr><th>مسجلة من قبل</th><td>${dup} (ما تتكرر)</td></tr>
        ${closed.length ? `<tr><th>في شهر مقفل</th><td class="red">${closed.length} (ما تنضاف)</td></tr>` : ''}
        ${errs.length ? `<tr><th>فيها مشكلة</th><td class="red">${errs.length} (ما تنضاف)</td></tr>` : ''}</table>
        ${errs.length ? `<details style="margin-top:8px"><summary class="red">المشاكل: صلّحها في الإكسل وارفع الملف مرة ثانية</summary><ul class="sm">${errs.slice(0, 100).map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}
        ${add.length ? `<button class="btn big green" id="xgo" style="margin-top:10px">سجّل ${add.length} فاتورة</button>` : '<p class="center green">✓ كل الفواتير مسجلة من قبل</p>'}</div>`;
      if (add.length) el.q('#xgo').onclick = async () => {
        const b = el.q('#xgo'); b.disabled = true; let ok = 0; const fails = [];
        for (const x of add) {
          b.textContent = `جاري التسجيل ${ok + fails.length + 1} من ${add.length}…`;
          const { error } = await sb.rpc('acc_add_exp', { p: x.p });
          if (error) fails.push(x.p.src.split(' · ').pop() + ': ' + errMsg(error)); else ok++;
        }
        b.remove();
        box.insertAdjacentHTML('beforeend', `<p class="bar">✓ تسجلت ${ok} فاتورة${fails.length ? ` · ما تسجلت ${fails.length}` : ''}</p>${fails.length ? `<ul class="sm red">${fails.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}`);
        if (months.length) AC.ym = months[months.length - 1];
        await accLoad(); render();
      };
    } catch (e) { box.innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; }
    el.q('#xf').value = '';
  };
}

/* =====================================================================
   صور الفواتير دفعة وحدة — نفس طريقة المحاسب: اسم الصورة = رقم «م» للصف
   167.jpg للصف 167، والصورة الثانية لنفس الصف 167.2.jpg
   تختار الصور كلها (أو ملف ZIP فيه الصور) وكل صورة تنحفظ مع مصروفها
   ===================================================================== */
const PH_EXT = /\.(jpe?g|png|webp|heic|heif|pdf)$/i;
const phFile = s => (String(s || '').match(/^إكسل (.+?) · صف /) || [])[1] || null;
const phRowOf = s => { const m = String(s || '').match(/· صف (\d+)$/); return m ? String(+m[1]) : null; };
const phNote = s => { const m = String(s || '').match(/صورة الفاتورة في ملفك: ([^—]+)/); return m ? phBase(m[1]) : null; };
const phBase = n => toLatin(String(n || '').split('/').pop()).replace(PH_EXT, '').trim().toLowerCase();
function phKey(name) {      // «167.jpg» ← صف 167 · «167.2.jpg» ← صف 167 الصورة الثانية
  const b = phBase(name), m = b.match(/^\D{0,6}?(\d+)(?:\s*[.\-_ (]+\s*(\d+)\)?)?\s*$/);
  return m ? { row: String(+m[1]), n: +(m[2] || 1), base: b } : { row: null, n: 1, base: b };
}
const phHash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
const phPath = (e, f) => `acc/${e.day.slice(0, 7)}/exp/${e.id}/${(f.k.row ? f.k.row + '-' + f.k.n : 'f-' + phHash(f.k.base))}.${f.pdf ? 'pdf' : 'jpg'}`;
// تصغير الصورة قبل الرفع (عشان المساحة)
function phShrink(blob) {
  return new Promise(res => {
    const im = new Image(), u = URL.createObjectURL(blob);
    im.onload = () => { const w = Math.min(1600, im.width), h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); c.toBlob(b => res(b), 'image/jpeg', 0.72); };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); };
    im.src = u;
  });
}
async function phUp(path, blob) {
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, upsert: false });
  if (error && !/exists|Duplicate/i.test(errMsg(error))) throw error;
}
async function phBulk() {
  if (!canW()) return;
  const lo = ymAdd(AC.ym, -1) + '-01', hi = ymAdd(AC.ym, 2) + '-01';
  const r = await sb.from('acc_exp').select('id,day,descr,total,src,note,photos,rev_of').gte('day', lo).lt('day', hi);
  if (r.error) return toast(errMsg(r.error), true);
  const revd = new Set(r.data.filter(e => e.rev_of).map(e => e.rev_of)), ex = r.data.filter(e => !e.rev_of && !revd.has(e.id));
  const files = {};
  ex.forEach(e => { const f = phFile(e.src); if (!f) return; const x = files[f] = files[f] || { n: 0, inM: 0 }; x.n++; if (e.day.slice(0, 7) === AC.ym) x.inM++; });
  const fl = Object.entries(files).sort((a, b) => b[1].inM - a[1].inM);
  const el = accSheet(`<h3>📷 رفع صور الفواتير</h3>
    <p class="mut">نفس طريقة المحاسب: <b>اسم الصورة = رقم «م» للصف</b> في جدول المصاريف. مثال: <span dir="ltr">167.jpg</span> تنحفظ مع الصف 167، والصورة الثانية لنفس الصف <span dir="ltr">167.2.jpg</span>.</p>
    ${fl.length ? `<div class="fg"><label>ملف الإكسل اللي الصور تبعه</label><select id="pF">${fl.map(([f, x]) => `<option value="${esc(f)}">${esc(f)} (${x.n} صف)</option>`).join('')}</select></div>`
      : '<p class="bar warn">ما لقيت مصاريف مرفوعة من ملف إكسل في هذا الشهر. ارفع ملف الإكسل أول، أو غيّر الشهر.</p>'}
    <p class="hint">اختر الصور كلها مرة وحدة من الجوال أو الكمبيوتر، أو ملف ZIP فيه مجلد الصور. ينفع PDF بعد.</p>
    <input type="file" id="pI" multiple accept="image/*,.pdf,.zip,application/zip,application/pdf" hidden>
    <button class="btn big" id="pP" ${fl.length ? '' : 'disabled'}>اختر الصور أو ملف ZIP</button>
    <div id="pR"></div>
    <div class="row2"><button class="ghost" data-cancel>إغلاق</button><button class="btn" id="pG" hidden>رفع وحفظ</button></div>`);
  el.q('[data-cancel]').onclick = () => el.close();
  if (!fl.length) return;
  let list = [];
  const pool = () => {
    const f = el.q('#pF').value, byRow = {}, byNote = {};
    ex.forEach(e => { if (phFile(e.src) === f) { const n = phRowOf(e.src); if (n) byRow[n] = e; } const nb = phNote(e.note); if (nb && e.day.slice(0, 7) === AC.ym || nb && phFile(e.src) === f) byNote[nb] = byNote[nb] || e; });
    return { byRow, byNote };
  };
  const match = () => {
    const { byRow, byNote } = pool();
    list.forEach(x => { x.e = (x.manual && byRow[x.manual]) || byNote[x.k.base] || (x.k.row && byRow[x.k.row]) || null; x.path = x.e && phPath(x.e, x); x.had = !!(x.e && (x.e.photos || []).includes(x.path)); });
    const ok = list.filter(x => x.e && !x.had), had = list.filter(x => x.had), bad = list.filter(x => !x.e);
    el.q('#pR').innerHTML = `<div class="kpis"><div><small>تنربط الحين</small><b>${ok.length}</b></div><div><small>محفوظة من قبل</small><b>${had.length}</b></div><div><small>ما لقيت صفها</small><b class="${bad.length ? 'red' : ''}">${bad.length}</b></div></div>
      ${ok.length ? `<details class="card sm"><summary>وش راح ينحفظ (${ok.length})</summary>${ok.map(x => `<div class="li"><span dir="ltr">${esc(x.name)}</span><small>صف ${esc(phRowOf(x.e.src) || '—')} · ${esc(x.e.descr)} · ${nf(x.e.total)}</small></div>`).join('')}</details>` : ''}
      ${bad.length ? `<div class="card sm"><b>صور ما عرفت صفها</b><p class="mut sm">اكتب رقم الصف جنبها، أو اتركها وما تنرفع.</p>${bad.map(x => `<div class="li"><span dir="ltr">${esc(x.name)}</span><input class="xs" data-man="${x.i}" inputmode="numeric" placeholder="رقم الصف" style="width:90px" value="${esc(x.manual || '')}"></div>`).join('')}</div>` : ''}`;
    el.q('#pR').querySelectorAll('[data-man]').forEach(i => i.onchange = () => { list[+i.dataset.man].manual = String(+toLatin(i.value) || '') || null; match(); });
    el.q('#pG').hidden = !ok.length; el.q('#pG').textContent = `رفع وحفظ ${ok.length} صورة`;
  };
  el.q('#pF').onchange = () => list.length && match();
  el.q('#pP').onclick = () => el.q('#pI').click();
  el.q('#pI').onchange = async () => {
    const fs = [...el.q('#pI').files]; if (!fs.length) return;
    el.q('#pR').innerHTML = '<p class="center"><span class="spin" style="display:inline-block;width:28px;height:28px"></span></p>';
    list = [];
    try {
      for (const f of fs) {
        if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) {
          const Z = await unzipEntries(await f.arrayBuffer());
          for (const [n, get] of Object.entries(Z)) if (PH_EXT.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)) list.push({ name: n.split('/').pop(), get: async () => new Blob([await get(true)], { type: /\.pdf$/i.test(n) ? 'application/pdf' : 'image/' + (n.split('.').pop().toLowerCase().replace('jpg', 'jpeg')) }) });
        } else if (PH_EXT.test(f.name) || /^image\//.test(f.type)) list.push({ name: f.name, get: async () => f });
      }
    } catch (e) { el.q('#pR').innerHTML = `<p class="bar warn">${esc(errMsg(e))}</p>`; return; }
    list.forEach((x, i) => { x.i = i; x.k = phKey(x.name); x.pdf = /\.pdf$/i.test(x.name); });
    if (!list.length) { el.q('#pR').innerHTML = '<p class="bar warn">ما لقيت صور في اللي اخترته</p>'; return; }
    match();
  };
  el.q('#pG').onclick = async () => {
    const ok = list.filter(x => x.e && !x.had); if (!ok.length) return;
    const b = el.q('#pG'); b.disabled = true; el.q('[data-cancel]').disabled = true;
    const by = {}, fail = [];
    let i = 0;
    for (const x of ok) {
      b.textContent = `⏳ ${++i}/${ok.length}`;
      try {
        let blob = await x.get();
        if (x.pdf) { if (blob.size > 8e6) throw Error('PDF أكبر من 8 ميقا'); blob = new Blob([blob], { type: 'application/pdf' }); }
        else { blob = await phShrink(blob); if (!blob) throw Error('الصيغة ما تنقرا (لو HEIC حوّلها JPG)'); }
        await phUp(x.path, blob);
        (by[x.e.id] = by[x.e.id] || []).push(x.path);
      } catch (e) { fail.push(x.name + ': ' + errMsg(e)); }
    }
    let saved = 0;
    for (const [id, paths] of Object.entries(by)) {
      const q = await sb.rpc('acc_exp_photos', { p_id: +id, p_add: paths });
      if (q.error) fail.push('قيد ' + id + ': ' + (/acc_exp_photos|function/.test(errMsg(q.error)) ? 'شغّل تحديث قاعدة البيانات الحادي والعشرين (fix21) أولاً' : errMsg(q.error)));
      else saved += paths.length;
    }
    el.q('[data-cancel]').disabled = false;
    if (fail.length) { el.q('#pR').innerHTML = `<p class="bar ${saved ? '' : 'warn'}">انحفظ ${saved} صورة</p><div class="card sm"><b>ما انحفظ:</b>${fail.map(f => `<div class="li"><small>${esc(f)}</small></div>`).join('')}</div>`; b.hidden = true; }
    else { el.close(); toast(`انحفظت ${saved} صورة ✓`); }
    await accLoad(); render();
  };
}
// صورة لفاتورة وحدة من داخل المصروف
async function expPhAdd(id) {
  const e = AC.d.exp.find(x => x.id === id); if (!e) return;
  const d = await pickImage(); if (!d) return;
  const path = `acc/${e.day.slice(0, 7)}/exp/${e.id}/m-${Date.now().toString(36)}.${extOf(d)}`;
  try {
    await up(path, d);
    const q = await sb.rpc('acc_exp_photos', { p_id: id, p_add: [path] }); if (q.error) throw q.error;
    toast('انحفظت الصورة ✓'); await accLoad(); render(); expShow(id);
  } catch (er) { toast(/acc_exp_photos|function/.test(errMsg(er)) ? 'شغّل تحديث قاعدة البيانات الحادي والعشرين (fix21) أولاً' : errMsg(er), true); }
}
async function expPhDel(id, path) {
  if (!confirm('تشيل هذي الصورة من المصروف؟')) return;
  const q = await sb.rpc('acc_exp_photos', { p_id: id, p_add: [], p_del: path });
  if (q.error) return toast(errMsg(q.error), true);
  toast('انشالت ✓'); await accLoad(); render(); expShow(id);
}
