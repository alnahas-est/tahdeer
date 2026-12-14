/* =====================================================================
   أرشفة الصور القديمة: تنزيلها ملف ZIP على الجوال ثم مسحها من التخزين
   للرئيس فقط — أوراق العمال (الإقامة والرخصة) لا تُمسح أبداً
   ===================================================================== */
const FREE_BYTES = 1024 * 1024 * 1024; // الخطة المجانية: 1 جيجا للملفات
const MED = { usage: null, loading: false, months: null, saved: {}, busy: null, before: 6 };
const fmtMB = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' ميجا';

async function medUsage(force) {
  if (MED.loading || (MED.usage && !force)) return;
  MED.loading = true;
  const { data, error } = await sb.rpc('media_usage');
  MED.loading = false;
  MED.usage = error ? { err: errMsg(error) } : (data && data[0]) || { files: 0, bytes: 0 };
  if (A.tab === 'set') aRender(true);
}

function aMediaBox() {
  if (!MED.usage) medUsage();
  const u = MED.usage;
  let h = '<h2>🗄 مساحة التخزين والأرشفة</h2><section class="card">';
  if (!u) h += '<p class="mut">جاري الحساب…</p>';
  else if (u.err) h += `<p class="mut">ما قدرت أحسب المساحة. تأكد إنك شغّلت التحديث الخامس في قاعدة البيانات.</p>`;
  else {
    const pct = Math.min(100, Math.round(u.bytes / FREE_BYTES * 100));
    h += `<div class="li"><span>المستخدم: <b>${fmtMB(u.bytes)}</b> من 1024 ميجا (الخطة المجانية)</span><span class="tag ${pct >= 80 ? 'red' : pct >= 60 ? 'amber' : 'green'}">${pct}%</span></div>
      <div class="ubar"><i style="width:${pct}%;background:${pct >= 80 ? 'var(--red)' : pct >= 60 ? 'var(--amber)' : 'var(--green)'}"></i></div>
      <p class="mut sm">${u.files} ملف${u.oldest ? ' · أقدم ملف: ' + String(u.oldest).slice(0, 10) : ''}</p>`;
  }
  if (!isOwnerR()) return h + '<p class="hint">الأرشفة والمسح للرئيس فقط.</p></section>';
  h += `<p class="hint">الطريقة: اختر المدة واضغط «عرض». لكل شهر: اضغط <b>⬇ تنزيل</b> واحفظ الملف في جوالك أو في قوقل درايف، وبعدها يتفعّل زر <b>🗑 مسح</b>. السجلات والتقارير تبقى كاملة، بس الصورة تطلع «مؤرشفة». صور الإقامات والرخص ما تنمسح أبداً.</p>
    <div class="send wrap"><select id="medb">${[3, 6, 12].map(n => `<option value="${n}" ${MED.before === n ? 'selected' : ''}>أقدم من ${n} شهور</option>`).join('')}</select><button class="btn" data-a="medList">عرض</button></div>`;
  if (MED.busy) h += `<p class="tag amber">${esc(MED.busy)}</p>`;
  if (MED.months) {
    const ks = Object.keys(MED.months).sort();
    h += ks.length ? ks.map(m => {
      const x = MED.months[m];
      return `<div class="li"><span><b dir="ltr">${m}</b> · ${x.files.length} ملف · ${fmtMB(x.bytes)}</span><span>
        <button class="btn green xs" data-a="medDown" data-m="${m}" ${MED.busy ? 'disabled' : ''}>⬇ تنزيل</button>
        <button class="btn red xs" data-a="medDel" data-m="${m}" ${MED.saved[m] && !MED.busy ? '' : 'disabled'}>🗑 مسح</button></span></div>`;
    }).join('') : '<p class="mut">ما فيه ملفات أقدم من هذي المدة 👍</p>';
  }
  return h + '</section>';
}

/* اسم مفهوم لكل ملف في أرشيف الصور: مجلد العامل + نوع الملف بالعربي */
const MED_K = { photo: 'صورة', selfie: 'سيلفي', meter: 'صورة العداد', voice: 'رسالة صوتية', media: 'صورة أو مقطع', receipt: 'إيصال', sign: 'توقيع', ack: 'سيلفي استلام إنذار', iqama: 'الإقامة', license: 'الرخصة', passport: 'الجواز', photo2: 'صورة' };
function medMeta(path, names) {
  const p = String(path).split('/'), code = p[0], file = p[p.length - 1], ext = (file.split('.').pop() || 'bin').toLowerCase();
  const k = (file.replace(/\.[^.]+$/, '').split('-').pop() || '').toLowerCase();
  const area = { jobs: 'طلب بنشري', docs: 'وثيقة', warn: 'إنذار', rcpt: 'سند راتب' }[p[1]] || '';
  const kind = [area, MED_K[k] || (area ? '' : 'ملف')].filter(Boolean).join(' - ');
  if (code === 'admin') return { code: '', who: 'الإدارة', folder: 'ملفات الإدارة', kind: kind || 'ملف', ext };
  if (code === 'org') return { code: '', who: 'أرشيف المؤسسة', folder: 'أرشيف المؤسسة', kind: kind || 'ملف', ext };
  const who = names[code] || '';
  return { code, who: who || code, folder: who ? `${who} - ${code}` : code, kind: kind || 'ملف', ext };
}

/* ---------- الإجراءات ---------- */
const _aActMedia = aActField;
aActField = async function (act, d, el, ev, run) {
  switch (act) {
    case 'medList': {
      MED.before = +document.getElementById('medb').value;
      const cut = new Date(); cut.setMonth(cut.getMonth() - MED.before);
      MED.busy = 'جاري البحث…'; aRender(true);
      const { data, error } = await sb.rpc('media_files', { p_before: cut.toISOString() });
      MED.busy = null;
      if (error) { toast(errMsg(error), true); return aRender(true); }
      MED.months = {};
      (data || []).forEach(f => { const m = String(f.created_at).slice(0, 7); (MED.months[m] = MED.months[m] || { files: [], bytes: 0 }).files.push(f); MED.months[m].bytes += +f.size || 0; });
      return aRender(true);
    }
    case 'medDown': {
      const x = MED.months?.[d.m]; if (!x) return;
      const D = D_(), names = {}; (D.codes || []).forEach(c => names[c.code] = c.name || '');
      const files = [], fails = [];
      const rows = [], seen = {};
      for (let i = 0; i < x.files.length; i++) {
        MED.busy = `جاري التنزيل ${i + 1} من ${x.files.length}…`; if (i % 10 === 0) aRender(true);
        const f = x.files[i];
        const r = await sb.storage.from('media').download(f.name);
        if (r.error || !r.data) { fails.push(f.name); continue; }
        const m = medMeta(f.name, names), at = new Date(f.created_at), dt = rDate(at), tm = fT(at);
        // مجلد لكل عامل، واسم الملف: التاريخ والوقت ونوع الصورة
        let nm = `${m.folder}/${dt} ${tm.replace(':', '.')} ${m.kind}.${m.ext}`.replace(/[\\:*?"<>|]/g, '-');
        if (seen[nm]) nm = nm.replace(/(\.[^.]+)$/, ` (${++seen[nm]})$1`); else seen[nm] = 1;
        files.push({ name: nm, data: new Uint8Array(await r.data.arrayBuffer()), date: at });
        rows.push([m.who, m.code, m.kind, dt, tm, nm, Math.round((+f.size || 0) / 1024), f.name]);
      }
      rows.sort((a, b) => (a[1] + a[3] + a[4]).localeCompare(b[1] + b[3] + b[4]));
      files.push({ name: `فهرس الملفات ${d.m}.xlsx`, data: new Uint8Array(await xlsxBlob({ name: 'فهرس الملفات', title: `فهرس ملفات الأرشيف — ${ymAr(d.m)}`, sub: `${rows.length} ملف`, head: ['العامل', 'الرمز', 'النوع', 'التاريخ', 'الوقت', 'اسم الملف في الأرشيف', 'الحجم (كيلوبايت)', 'المسار الأصلي'], rows, sum: [6] }).arrayBuffer()), date: new Date() });
      MED.busy = 'جاري تجهيز الملف…'; aRender(true);
      const blob = makeZip(files);
      const fname = `tahdeer-media-${d.m}.zip`;
      const file = new File([blob], fname, { type: 'application/zip' });
      let shared = false;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: fname }); shared = true; } catch (e) { }
      }
      if (!shared) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
      MED.busy = null;
      if (fails.length) { toast(`ما نزل ${fails.length} ملف، لن تُمسح`, true); x.files = x.files.filter(f => !fails.includes(f.name)); }
      MED.saved[d.m] = true;
      toast(`نزل ${files.length - 1} ملف (${fmtMB(blob.size)}). تأكد إنه انحفظ قبل المسح`);
      return aRender(true);
    }
    case 'medDel': {
      const x = MED.months?.[d.m]; if (!x || !MED.saved[d.m]) return;
      if (!confirm(`مسح ${x.files.length} ملف من شهر ${d.m}؟\nتأكد إن ملف tahdeer-media-${d.m}.zip محفوظ عندك.\nالمسح نهائي.`)) return;
      let done = 0, bytes = 0;
      for (let i = 0; i < x.files.length; i += 100) {
        const part = x.files.slice(i, i + 100);
        MED.busy = `جاري المسح ${Math.min(i + 100, x.files.length)} من ${x.files.length}…`; aRender(true);
        const { data, error } = await sb.storage.from('media').remove(part.map(f => f.name));
        if (error) { toast(errMsg(error), true); break; }
        const gone = new Set((data || []).map(o => o.name));
        part.forEach(f => { if (gone.has(f.name)) { done++; bytes += +f.size || 0; } });
      }
      MED.busy = null;
      if (done) await sb.from('media_purges').insert({ month: d.m, files: done, bytes });
      delete MED.months[d.m]; delete MED.saved[d.m];
      toast(`انمسح ${done} ملف ووفّرت ${fmtMB(bytes)} ✅`);
      return medUsage(true);
    }
  }
  return _aActMedia(act, d, el, ev, run);
};

const _aSetMedia = aSet;
aSet = function () { return _aSetMedia() + aMediaBox(); };
