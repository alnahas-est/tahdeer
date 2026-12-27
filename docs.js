/* =====================================================================
   المستندات الرسمية بكليشة المؤسسة
   كل مستند صفحة HTML مستقلة (تنسيقها بداخلها) تنفتح في معاينة، ومنها:
   طباعة / PDF · وورد · صورة PNG · حفظ في أرشيف المؤسسة
   ===================================================================== */
const ORG_CATS = { contracts: 'العقود', client_inv: 'فواتير العملاء', letters: 'الخطابات', timesheets: 'التماشيط', payroll: 'الرواتب', receipts: 'سندات الاستلام', gov: 'الجهات الحكومية', other: 'أخرى' };
const canOrgW = () => ['owner', 'accountant'].includes(S.me?.role);   // يحفظ في الأرشيف

let _logoPng = null;
async function logoPng() {
  if (_logoPng) return _logoPng;
  try {
    const svg = logoWord(46).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('height="46"', 'width="948" height="186"');
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = 948; c.height = 186; c.getContext('2d').drawImage(img, 0, 0, 948, 186);
    _logoPng = c.toDataURL('image/png');
  } catch (e) { _logoPng = ''; }
  return _logoPng;
}
// صورة من التخزين → data URL (عشان تطلع في الوورد والصورة)
async function pathToData(path) {
  if (!path) return '';
  try {
    const { data, error } = await sb.storage.from('media').download(path); if (error) throw error;
    return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(''); f.readAsDataURL(data); });
  } catch (e) { return ''; }
}

const DOC_CSS = `*{box-sizing:border-box}html,body{margin:0;background:#fff}
body{color:#111;font-family:Tahoma,Arial,'Segoe UI',sans-serif;font-size:12.5px;line-height:1.55}
.pg{width:794px;margin:0 auto;padding:0 30px 18px;background:#fff}.pg.land{width:1123px}
.stp{margin:0 -30px 8px}.stp div{height:5px}.stp .s2{height:4px}.stp .s3{height:7px}
table.dh{width:100%;border-collapse:collapse;border-bottom:1.5px solid #c9cedd;margin-bottom:8px}
table.dh td{vertical-align:middle;padding:4px 2px}
td.den{text-align:left;font:bold 12.5px Arial,sans-serif;width:38%;line-height:1.5}
td.dar{text-align:right;font-weight:bold;font-size:14px;width:38%;line-height:1.6}
td.den span,td.dar span{font-weight:normal;font-size:12px;color:#333}
td.dlogo{text-align:center}td.dlogo img{width:200px;height:auto}
.dft{border-top:1.5px solid #c9cedd;margin-top:14px;padding-top:6px;text-align:center;color:#1f4fa0;font-size:11.5px}
.dft span{margin:0 9px;white-space:nowrap}
.ttl{text-align:center;font-weight:bold;font-size:15px;margin:4px 0}
.sub{text-align:center;font-size:12.5px;margin:2px 0 8px}.pgb{page-break-before:always;break-before:page;margin-top:18px}
table.g{width:100%;border-collapse:collapse;margin:6px 0}.g td,.g th{border:1px solid #666;padding:3px 4px;text-align:center;vertical-align:middle}
.g th{background:#e6e9f3;font-size:11.5px}.g .fr td{background:#fff2a8}.g .tot td{font-weight:bold;background:#eef0f7}
.g td.l{text-align:right}.g td.e{direction:ltr;white-space:nowrap}
.box{width:100%;border-collapse:collapse;margin:4px 0 6px}.box td{border:1.5px solid #3D4B80;padding:6px 8px;font-weight:bold}
.box td span{font-weight:normal;color:#444}
.note{border:1px dashed #999;padding:6px 8px;margin:8px 0;font-size:11.5px}.note p{margin:2px 0}
table.sig{width:100%;border-collapse:collapse;margin-top:14px}.sig td{width:33%;text-align:center;padding:4px 8px;vertical-align:top}
.sig b{display:block;margin-bottom:28px}.sig i{display:block;border-top:1px solid #333;margin:0 18px}
.lt p{margin:7px 0;text-align:justify;font-size:14px;line-height:1.9}.lt .to{font-weight:bold;font-size:14.5px}
.lt .sj{text-align:center;font-weight:bold;font-size:15px;text-decoration:underline;margin:12px 0}
.meta{width:100%;font-size:12.5px;margin:2px 0 10px}.meta td{padding:1px 0}
.red{color:#b91c1c}.grn{color:#166534}.mut{color:#555}.sm{font-size:11px}
.signimg{height:70px;max-width:220px}.selfie{width:110px;height:110px;object-fit:cover;border-radius:8px;border:1px solid #bbb}
@media print{.pg,.pg.land{width:auto;margin:0;padding:0 2mm}.stp{margin:0 -2mm 8px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;

function docHead() {
  const s = st(), cr = esc(s.cr_no || BRAND.cr);
  return `<div class="stp"><div style="background:${BRAND.gold}"></div><div class="s2" style="background:${BRAND.green}"></div><div class="s3" style="background:${BRAND.navy}"></div></div>
  <table class="dh" dir="ltr"><tr><td class="den" dir="ltr">${esc(s.company_en || BRAND.en)}<br>${s.company_en ? '' : BRAND.en2 + '<br>'}<span>C.R: ${cr}</span></td>
  <td class="dlogo"><img src="%LOGO%" width="200" alt="ALNAHAS"></td>
  <td class="dar" dir="rtl">${esc(s.company || BRAND.ar)}<br><span>س.ت: ${cr}</span></td></tr></table>`;
}
function docFoot() {
  const s = st(), em = [s.email || BRAND.email, s.email2].filter(Boolean);
  const parts = [s.address ? `<span>${esc(s.address)}</span>` : '', s.phone ? `<span dir="ltr">☎ ${esc(s.phone)}</span>` : '', ...em.map(e => `<span dir="ltr">✉ ${esc(e)}</span>`)].filter(Boolean);
  return `<div class="dft">${parts.join(' ')}</div><div class="stp" style="margin-top:6px;margin-bottom:0"><div class="s3" style="background:${BRAND.navy}"></div></div>`;
}
// صفحة كاملة. opt: {land, css}
async function docWrap(title, body, opt = {}) {
  const logo = await logoPng();
  return `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>@page{size:A4 ${opt.land ? 'landscape' : 'portrait'};margin:8mm}${DOC_CSS}${opt.css || ''}</style></head>
<body><div class="pg${opt.land ? ' land' : ''}">${docHead()}${body}${docFoot()}</div></body></html>`.replace(/%LOGO%/g, logo);
}

/* ---------- التصدير ---------- */
function dlBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const safeName = s => String(s || 'document').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80);
function docPrint(html) {
  const w = window.open('', '_blank'); if (!w) return toast('اسمح بالنوافذ المنبثقة للطباعة', true);
  w.document.open(); w.document.write(html.replace('</body>', '<script>window.onload=function(){setTimeout(function(){print()},300)}<\/script></body>')); w.document.close();
}
// وورد: ملف MHTML بامتداد .doc — يفتح في وورد بالصور والجداول
function docWord(html, name) {
  const parts = [], b64 = s => btoa(unescape(encodeURIComponent(s)));
  let i = 0;
  const body = html.replace(/src="data:(image\/[a-z+]+);base64,([^"]+)"/g, (m, mime, data) => {
    const fn = `file:///C:/doc_files/img${++i}.${mime.includes('png') ? 'png' : 'jpg'}`;
    parts.push({ fn, mime, data }); return `src="${fn}"`;
  }).replace('<html ', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" ')
    .replace('</head>', '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--></head>');
  const B = '----=_NextPart_TAHDEER', wrap = s => s.replace(/.{1,76}/g, '$&\r\n');
  let m = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Location: file:///C:/doc.htm\r\nContent-Transfer-Encoding: base64\r\nContent-Type: text/html; charset="utf-8"\r\n\r\n${wrap(b64(body))}\r\n`;
  parts.forEach(p => { m += `--${B}\r\nContent-Location: ${p.fn}\r\nContent-Transfer-Encoding: base64\r\nContent-Type: ${p.mime}\r\n\r\n${wrap(p.data)}\r\n`; });
  m += `--${B}--\r\n`;
  dlBlob(new Blob([m], { type: 'application/msword' }), safeName(name) + '.doc');
}
// صورة PNG: الصفحة تنرسم داخل SVG ثم على canvas (بدون مكتبات)
// يرسم المستند على كانفس (×2) ويرجّع أيضاً مواضع فواصل الصفحات (.pgb) بالبكسل
async function docCanvas(html, land) {
  const W = land ? 1123 : 794;
  const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:-99999px;top:0;width:${W}px;height:600px;border:0`;
  document.body.appendChild(f);
  try {
    await new Promise(r => { f.onload = r; f.srcdoc = html; });
    const d = f.contentDocument; await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    const H = Math.ceil(d.documentElement.scrollHeight) + 2, k = 2;
    const breaks = [...d.querySelectorAll('.pgb')].map(e => Math.round((e.getBoundingClientRect().top + d.documentElement.scrollTop - 9) * k));
    const xml = new XMLSerializer().serializeToString(d.documentElement);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = W * k; c.height = H * k;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, W * k, H * k);
    return { c, breaks };
  } finally { f.remove(); }
}
async function docPngBlob(html, land) { const { c } = await docCanvas(html, land); return await new Promise(r => c.toBlob(r, 'image/png')); }
// PDF حقيقي بدون مكتبات: كل صفحة صورة JPEG على ورقة A4
async function docPdfBlob(html, land) {
  const { c, breaks } = await docCanvas(html, land);
  const PW = land ? 842 : 595, PH = land ? 595 : 842, M = 18;
  const cuts = [0, ...breaks.filter(y => y > 0 && y < c.height), c.height], pages = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const h = cuts[i + 1] - cuts[i], pc = document.createElement('canvas'); pc.width = c.width; pc.height = h;
    pc.getContext('2d').drawImage(c, 0, cuts[i], c.width, h, 0, 0, c.width, h);
    const jb = await new Promise(r => pc.toBlob(r, 'image/jpeg', 0.92));
    pages.push({ w: pc.width, h, data: new Uint8Array(await jb.arrayBuffer()) });
  }
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xE2\xE3\n');
  const N = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`));
  pages.forEach((pg, i) => {
    const pn = 3 + i * 3, im = pn + 1, cn = pn + 2;
    const s = Math.min((PW - 2 * M) / pg.w, (PH - 2 * M) / pg.h), w = pg.w * s, h = pg.h * s, x = (PW - w) / 2, y = PH - M - h;
    obj(pn, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /I${i} ${im} 0 R >> >> /Contents ${cn} 0 R >>`));
    obj(im, () => { put(`<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.data.length} >>\nstream\n`); put(pg.data); put('\nendstream'); });
    const cs = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /I${i} Do Q`;
    obj(cn, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  });
  const n = 3 + N * 3, xref = len;
  put(`xref\n0 ${n}\n0000000000 65535 f \n` + offs.slice(1, n).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  put(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function docPdf(html, name, land) {
  try { dlBlob(await docPdfBlob(html, land), safeName(name) + '.pdf'); }
  catch (e) { toast('ما قدرنا نطلع PDF على هذا الجهاز — جرّب الطباعة', true); }
}
async function docPng(html, name, land) {
  try { const b = await docPngBlob(html, land); if (!b) throw new Error('png'); dlBlob(b, safeName(name) + '.png'); }
  catch (e) { toast('ما قدرنا نطلع الصورة على هذا الجهاز — استخدم PDF', true); }
}
// حفظ نسخة في أرشيف المؤسسة: org/<الشهر>/<التصنيف>/...
async function orgSave(blob, { cat, title, ym, ext, note }) {
  ym = ym || rYM();
  const path = `org/${ym}/${cat}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw error;
  const r = await sb.from('org_files').insert({ month: ym, cat, title, path, mime: blob.type, size: blob.size, note: note || null });
  if (r.error) throw r.error;
  if (typeof P !== 'undefined' && P.org) { P.org = null; if (A.tab === 'org' && !document.querySelector('.docov')) aRender(true); }
  return path;
}
async function docArchive(html, meta) {
  try { const pdf = meta.cat === 'timesheets'; await orgSave(pdf ? await docPdfBlob(html, meta.land) : new Blob([html], { type: 'text/html' }), Object.assign({ ext: pdf ? 'pdf' : 'html' }, meta)); toast(`انحفظ في الأرشيف ← ${ORG_CATS[meta.cat]} (${meta.ym || rYM()})`); return true; }
  catch (e) { toast(friendly(e), true); return false; }
}

/* ---------- المعاينة ----------
   d: {title, html, land, cat, ym, name, archived} */
function docShow(d) {
  const el = document.createElement('div'); el.className = 'docov';
  el.innerHTML = `<div class="dtool"><button class="icb" id="dx" aria-label="إغلاق">✕</button><b>${esc(d.title)}</b>
    <div class="dbtn">${d.cat === 'timesheets' ? `<button class="btn xs" id="dpf">⬇ PDF</button><button class="ghost xs" id="di">⬇ PNG</button>${S.kind === 'worker' ? '' : '<button class="ghost xs" id="dp" aria-label="print">🖨</button>'}` : `<button class="btn xs" id="dp">PDF / طباعة</button><button class="ghost xs" id="dw">وورد</button><button class="ghost xs" id="di">صورة</button>`}
    ${d.cat && canOrgW() && !d.archived ? `<button class="ghost xs" id="da">حفظ في الأرشيف</button>` : ''}</div></div>
    <div class="dwrap"><iframe title="معاينة"></iframe></div>`;
  document.body.append(el);
  const f = el.querySelector('iframe'), wrap = el.querySelector('.dwrap'), W = d.land ? 1123 : 794;
  const fit = () => {
    const k = Math.min(1, (wrap.clientWidth - 16) / W), h = f.contentDocument?.documentElement?.scrollHeight || 1100;
    f.style.width = W + 'px'; f.style.height = h + 'px'; f.style.transform = `scale(${k})`; f.style.marginBottom = `${-h * (1 - k)}px`;
    f.style.marginInline = k < 1 ? '8px' : 'auto';
  };
  f.onload = () => { fit(); setTimeout(fit, 300); };
  f.srcdoc = d.html;
  addEventListener('resize', fit);
  el.close = () => { removeEventListener('resize', fit); el.remove(); if (typeof P !== 'undefined' && !P.org && A.tab === 'org' && S.kind !== 'worker') aRender(true); };
  el.querySelector('#dx').onclick = () => el.close();
  const dp = el.querySelector('#dp'); if (dp) dp.onclick = () => docPrint(d.html);
  const dw = el.querySelector('#dw'); if (dw) dw.onclick = () => docWord(d.html, d.name || d.title);
  const dpf = el.querySelector('#dpf'); if (dpf) dpf.onclick = async () => { dpf.disabled = true; await docPdf(d.html, d.name || d.title, d.land); dpf.disabled = false; };
  el.querySelector('#di').onclick = async e => { const b = e.target; b.disabled = true; await docPng(d.html, d.name || d.title, d.land); b.disabled = false; };
  const a = el.querySelector('#da');
  if (a) a.onclick = async () => { a.disabled = true; if (await docArchive(d.html, { cat: d.cat, title: d.title, ym: d.ym, land: d.land })) a.remove(); else a.disabled = false; };
  if (window.navPushOverlay) navPushOverlay(el);
  return el;
}

/* ---------- التمشيط بالكليشة (نموذج المؤسسة) ---------- */
const enDate = ds => { const [y, m, d] = ds.split('-'); return `${d}/${m}/${y}`; };
const h2 = ms => ms > 0 ? (Math.round(ms / 36e5 * 100) / 100).toString() : '';
const EXC_AR = { pending: 'قيد المراجعة', hours: 'حسب ساعات عمله', full: 'يوم كامل', p75: '75%', half: 'نصف يوم', custom: 'مبلغ محدد', reject: 'مرفوض' };
const excWord = e => !e ? '' : e.forgiven_at ? `رُفض العذر ثم سومح (${EXC_AR[e.decision] || ''})${e.forgive_note ? ': ' + e.forgive_note : ''}` : 'عذر: ' + (EXC_AR[e.decision] || '');
// c: العامل، p: نتيجة payCalc، extra: {eq (المعدات), proj}
function tsBody(c, p, ym, extra = {}) {
  const s = st(), std = +s.std_hours * 36e5, nd = p.days.length;
  const eq = (extra.eq || []).find(e => e.id === c.equipment_id);
  const tot = { br: 0, reg: 0, ot: 0, net: 0 };
  const rows = p.days.map(d => {
    const a = d.a && d.a.in_at ? d.a : null, gross = a && a.out_at ? new Date(a.out_at) - new Date(a.in_at) : 0;
    const net = d.h || 0, br = gross ? Math.max(0, gross - net) : 0, reg = Math.min(net, std), ot = d.ot || 0;
    const otc = d.fri ? net : ot, rg = d.fri ? 0 : reg;
    if (d.kind !== 'pre' && d.kind !== 'na') { tot.br += br; tot.reg += rg; tot.ot += otc; tot.net += net; }
    const st2 = d.kind === 'leave' ? 'إجازة' : d.kind === 'susp' ? 'موقوف' : d.kind === 'sick' ? 'مرضي' : (d.kind === 'abs' || d.kind === 'none') && !a ? 'غياب' : '';
    const note = [d.other ? 'في مشروع آخر' : '', st2, d.late ? `تأخر ${d.late}د` : '', d.forgot ? 'ما سجّل خروج' : '', excWord(d.e)].filter(Boolean).join(' · ');
    const truck = a?.equipment_id || '';
    return `<tr class="${d.fri ? 'fr' : ''}"><td class="e">${enDate(d.ds)}${truck ? ` / <b>${esc(truck)}</b>` : ''}</td>
      <td class="e">${a ? fT(a.in_at, 'en') : ''}</td><td class="e">${a && a.out_at ? fT(a.out_at, 'en') : ''}</td>
      <td>${h2(br)}</td><td>${h2(rg)}</td><td>${h2(otc)}</td><td>${h2(net)}</td>
      <td class="l sm" dir="rtl">${esc(note)}</td><td></td><td></td></tr>`;
  }).join('');
  const first = `${ym}-01`, last = `${ym}-${String(nd).padStart(2, '0')}`;
  return `<div class="ttl" dir="auto">((${esc(extra.client || 'Modern Building Leaders')}))</div>
  ${extra.cr ? `<div class="sub" dir="ltr">C.R: <b>${esc(extra.cr)}</b> — السجل التجاري</div>` : ''}
  <div class="ttl" dir="ltr">TIMESHEET : From the date ${enDate(first)} To date ${enDate(last)}</div>
  ${extra.proj ? `<div class="sub">المشروع: <b>${esc(extra.proj)}</b></div>` : ''}
  <table class="box"><tr><td>الاسم / Name: <span>${esc(c.name_en || '')}${c.name_en && c.name ? ' — ' : ''}${esc(c.name || '')}</span></td>
    <td>رقم الإقامة / Iqama: <span dir="ltr">${esc(c.iqama_no || '—')}</span></td>
    <td>القلاب / Truck: <span dir="ltr">${esc(c.equipment_id || '—')}${eq?.plate ? ' — ' + esc(eq.plate) : ''}</span></td></tr></table>
  <table class="g" dir="ltr"><tr><th>Date / Truck</th><th>Time Start</th><th>Time End</th><th>Duty Break Hrs</th><th>Regular Working Hrs</th><th>Over Time Hrs</th><th>Total Using Hrs</th><th>ملاحظات</th><th>Driver Signature<br>توقيع السائق</th><th>Client Foreman Signature<br>توقيع فورمين الشركة</th></tr>
  ${rows}<tr class="tot"><td colspan="3">TOTAL</td><td>${h2(tot.br)}</td><td>${h2(tot.reg)}</td><td>${h2(tot.ot)}</td><td>${h2(tot.net)}</td><td colspan="3" dir="rtl">أيام العمل: ${p.present} · غياب: ${p.abs} · إجازة: ${p.lvDays}</td></tr></table>
  <div class="note"><p dir="ltr">Note: The Client Foreman signature confirms the hours and the Truck No. stated for that day. If the driver worked on a different truck, write its number in the date box.</p>
  <p>ملاحظة: توقيع فورمين الشركة يؤكد ساعات العمل ورقم القلاب المدوّن لذلك اليوم. إذا عمل السائق على قلاب آخر يُكتب رقمه في خانة التاريخ.</p></div>
  <table class="sig" dir="ltr"><tr><td><b>Field Supervisor<br>مشرف الميدان</b><i></i></td><td><b>Institution Supervisor<br>مشرف المؤسسة</b><i></i></td><td><b>General Manager<br>المدير العام</b><i></i></td></tr></table>`;
}
/* ---------- تمشيط المؤسسة الفاضي (نفس نموذج المؤسسة) — العامل يطبعه ويعبّيه بخط يده ---------- */
const PLATE_EN = { 'ا': 'A', 'أ': 'A', 'إ': 'A', 'آ': 'A', 'ب': 'B', 'ح': 'J', 'د': 'D', 'ر': 'R', 'س': 'S', 'ص': 'X', 'ط': 'T', 'ع': 'E', 'ق': 'G', 'ك': 'K', 'ل': 'L', 'م': 'Z', 'ن': 'N', 'ه': 'H', 'ة': 'H', 'و': 'U', 'ى': 'V', 'ي': 'V' };
function plateEn(pl) {
  const s = toLatin(pl || ''); if (!/[؀-ۿ]/.test(s)) return s.trim();
  const d = (s.match(/\d+/g) || []).join(''), L = [...s].map(ch => PLATE_EN[ch]).filter(Boolean).join(' ');
  return [d, L].filter(Boolean).join(' ');
}
const TSF_CSS = `.tsf{font-family:Arial,Helvetica,sans-serif;color:#000}
.tsf .t1{text-align:center;font:bold 15px 'Times New Roman',Times,serif;margin:14px 0 0}
.tsf .cr{text-align:center;font:bold 12px Arial,sans-serif;margin:1px 0 0}
.tsf .t2{font:bold 15px 'Times New Roman',Times,serif;margin:2px 0 10px 4px}
.tsf table{border-collapse:collapse}
.tsf .ib{width:92%;margin:0 auto 10px}.tsf .ib td{border:1.5px solid #000;padding:3px 8px;text-align:center;font-weight:bold;font-size:13px}
.tsf .ib td:first-child{text-align:left}.tsf .ib td:last-child{font-family:'Times New Roman',serif;font-size:14px}
.tsf .gt{width:100%}.tsf .gt th,.tsf .gt td{border:1px solid #000;font-size:12px;line-height:1.15}
.tsf .gt th{font-weight:bold;padding:2px 3px;vertical-align:top;text-align:center;font-size:13px}
.tsf .gt th small{display:block;font-size:9px}
.tsf .gt td{height:19.5px;padding:0 3px}.tsf .gt td.d{font-weight:bold;white-space:nowrap;text-align:left;width:22%}
.tsf .gt td.d.f span{background:#ffff00}.tsf .gt tr.tt td{font-weight:bold;text-align:left;padding-left:16%}
.tsf .nt{font-size:10.5px;font-weight:bold;margin:6px 0 0;line-height:1.5}.tsf .nt p{margin:0 4px}
.tsf .sg{width:100%;margin-top:10px}.tsf .sg td{font-weight:bold;font-size:13px;width:33%;padding:2px 4px}`;
function tsFormBody(c, ym, extra = {}) {
  const nd = daysIn(ym), P = extra.project || {}, eq = (extra.eq || []).find(e => e.id === c.equipment_id) || {};
  const dd = i => `${pad(i)}/${ym.slice(5)}/${ym.slice(0, 4)}`;
  const rows = Array.from({ length: nd }, (_, k) => { const i = k + 1, fri = isFri(`${ym}-${pad(i)}`);
    return `<tr><td class="d${fri ? ' f' : ''}"><span>${dd(i)} /Truck:</span></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`; }).join('');
  const client = P.client_name || P.name || 'Modern Building Leaders';
  return `<div class="tsf" dir="ltr">
  <div class="t1">((((${esc(client)}))))</div>${P.client_cr ? `<div class="cr">C.R: ${esc(P.client_cr)}</div>` : ''}
  <div class="t2">TIMESHEET : From the date ${dd(1)} To date&nbsp; ${dd(nd)}</div>
  <table class="ib"><tr><td>${esc(c.name_en || c.name || '')}</td><td>${esc(c.iqama_no || '')}</td><td>${esc(plateEn(eq.plate) || c.equipment_id || '')}</td></tr></table>
  <table class="gt"><tr><th style="width:22%">date</th><th>Time<br>Start</th><th>Time<br>End</th><th>Duty<br>Break<br>Hrs</th><th>Regular<br>Working<br>Hrs</th><th>Over<br>Time<br>Hrs</th><th>Total<br>Using<br>Hrs</th><th>Driver<br>Signature</th><th>Client<br>Foreman<br>Signature<small dir="rtl">توقيع فورمين الشركة</small></th></tr>
  ${rows}<tr class="tt"><td colspan="9">TOTAL</td></tr></table>
  <div class="nt"><p>Note: The Client Foreman signature confirms the hours and the Truck No. stated for that day. If the driver worked on a different truck, write its number in the date box.</p>
  <p dir="rtl">ملاحظة: توقيع فورمين الشركة يؤكد ساعات العمل ورقم القلاب المدوّن لذلك اليوم. إذا عمل السائق على قلاب آخر يُكتب رقمه في خانة التاريخ.</p></div>
  <table class="sg"><tr><td>Field Supervisor:</td><td style="text-align:center">Institution Supervisor:</td><td style="text-align:right">General Manager:</td></tr></table></div>`;
}
async function tsFormDoc(c, ym, extra) {
  const title = `Timesheet ${c.name_en || c.name || c.code} ${ym}`;
  return { title, name: title, land: false, cat: 'timesheets', ym, html: await docWrap(title, tsFormBody(c, ym, extra), { css: TSF_CSS }) };
}
// تماشيط فاضية لعدة عمال في ملف واحد (كل عامل صفحة بالكليشة) — للإدارة تطبعها عن العمال
async function tsFormMany(list, ym, extra) {
  const logo = await logoPng(), title = `Timesheets ${ym}`, eqs = extra.eq || [], pjs = extra.projects || [];
  const pages = list.map((c, k) => `<div class="pg${k ? ' pgb' : ''}">${docHead()}${tsFormBody(c, ym, { eq: eqs, project: pjs.find(p => p.id === c.project_id) || {} })}${docFoot()}</div>`).join('');
  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>@page{size:A4 portrait;margin:8mm}${DOC_CSS}${TSF_CSS}</style></head><body>${pages}</body></html>`.replace(/%LOGO%/g, logo);
  return { title, name: title, land: false, cat: 'timesheets', ym, html };
}
// كل يوم يتبع المشروع اللي سجّل فيه العامل؛ الأيام بدون تسجيل تتبع آخر مشروع قبلها
function tsSplit(c, p) {
  let cur = (p.days.find(d => d.a?.project_id) || {}).a?.project_id ?? c.project_id ?? null;
  p.days.forEach(d => { if (d.a?.project_id) cur = d.a.project_id; d._pj = cur; });
  const ids = [...new Set(p.days.filter(d => d.kind !== 'na' && d.kind !== 'pre').map(d => d._pj))];
  return ids.length ? ids : [c.project_id ?? null];
}
// صفحة لكل مشروع اشتغل فيه العامل خلال الشهر
function tsPages(c, p, ym, extra = {}) {
  const ids = tsSplit(c, p), pj = id => (extra.projects || []).find(x => x.id === id) || {};
  const ex = P0 => ({ ...extra, proj: P0.name || (ids.length === 1 ? extra.proj : ''), client: P0.client_name, cr: P0.client_cr });
  if (ids.length <= 1) return tsBody(c, p, ym, ex(pj(ids[0])));
  return ids.map((id, k) => {
    const days = p.days.map(d => d._pj === id ? d : { ...d, a: null, e: null, h: 0, ot: 0, kind: 'na', other: d.kind !== 'na' && d.kind !== 'pre' });
    const own = days.filter(d => !d.other && d.kind !== 'na' && d.kind !== 'pre');
    const p2 = { ...p, days, present: own.filter(d => d.a?.in_at).length, abs: own.filter(d => (d.kind === 'abs' || d.kind === 'none') && !d.a).length, lvDays: own.filter(d => d.kind === 'leave').length };
    return `<div class="${k ? 'pgb' : ''}">${tsBody(c, p2, ym, ex(pj(id)))}</div>`;
  }).join('');
}
async function tsDoc(c, p, ym, extra) {
  const title = `تمشيط ${c.name || c.code} — ${ym}`;
  return { title, name: `Timesheet ${c.name_en || c.code} ${ym}`, land: true, cat: 'timesheets', ym, html: await docWrap(title, tsPages(c, p, ym, extra), { land: true }) };
}

/* ---------- الخطاب الحر ---------- */
function letterBody(L) {
  const s = st();
  return `<table class="meta"><tr><td>التاريخ: ${esc(L.date || '')} م</td><td style="text-align:left">${L.ref ? 'الرقم: ' + esc(L.ref) : ''}</td></tr></table>
  <div class="lt">${L.to ? `<p class="to">${esc(L.to)}</p>` : ''}${L.salam ? '<p>السلام عليكم ورحمة الله وبركاته، وبعد:</p>' : ''}
  ${L.subject ? `<p class="sj">الموضوع: ${esc(L.subject)}</p>` : ''}
  ${String(L.body || '').split(/\n{1,}/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('')}
  ${L.salam ? '<p>وتقبلوا فائق الاحترام والتقدير،،،</p>' : ''}</div>
  <table class="sig"><tr><td></td><td></td><td><b>${esc(L.signer || s.signer || '')}<br><span style="font-weight:normal">${esc(L.job || s.signer_job || '')}</span></b><i></i><div class="sm mut" style="margin-top:4px">التوقيع والختم</div></td></tr></table>`;
}
function letterForm(pre = {}) {
  const s = st(), today = rDate();
  const el = sheet(`<h3>✍ خطاب جديد بكليشة المؤسسة</h3><form class="frm1" id="lf">
    <label>إلى (الجهة)<input name="to" value="${esc(pre.to || '')}" placeholder="السادة / شركة … المحترمين"></label>
    <label>الموضوع<input name="subject" value="${esc(pre.subject || '')}"></label>
    <label>نص الخطاب<textarea name="body" rows="8" placeholder="اكتب الخطاب… كل سطر فقرة">${esc(pre.body || '')}</textarea></label>
    <div class="row2"><label>التاريخ<input name="date" type="date" value="${pre.date || today}"></label><label>رقم الخطاب<input name="ref" value="${esc(pre.ref || '')}" dir="ltr"></label></div>
    <div class="row2"><label>اسم الموقّع<input name="signer" value="${esc(pre.signer || s.signer || '')}"></label><label>الصفة<input name="job" value="${esc(pre.job || s.signer_job || '')}"></label></div>
    <label class="chkl"><input type="checkbox" name="salam" ${pre.salam === false ? '' : 'checked'}> التحية والختام الرسمي</label>
    </form><div class="row2"><button class="ghost" id="lc">إلغاء</button><button class="btn" id="lg">معاينة الخطاب</button></div>`, 'rtl');
  el.q('#lc').onclick = el.close;
  el.q('#lg').onclick = async () => {
    const o = {}; new FormData(el.q('#lf')).forEach((v, k) => o[k] = v); o.salam = !!o.salam;
    if (!o.body.trim()) return toast('اكتب نص الخطاب', true);
    const title = 'خطاب' + (o.subject ? ': ' + o.subject : '') + (o.to ? ' — ' + o.to : '');
    el.close();
    docShow({ title, name: title, cat: 'letters', ym: (o.date || today).slice(0, 7), html: await docWrap(title, letterBody(o)) });
  };
}
