/* =====================================================================
   ملفات ZIP وإكسل حقيقية (بدون مكتبات خارجية)
   - makeZip: كاتب ZIP بسيط (بدون ضغط)
   - xlsxBlob / xlsxDown: جدول إكسل مرتب: من اليمين لليسار، عنوان، رؤوس
     ملونة، عرض أعمدة مناسب، أرقام كأرقام، أرقام الهوية والآيبان كنص،
     صف الرؤوس ثابت مع فلتر، وصف إجمالي اختياري، وجاهز للطباعة بالعرض.
   ===================================================================== */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) { // files: [{name, data:Uint8Array, date:Date}]
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = f.date || new Date(), crc = crc32(f.data), sz = f.data.length;
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true);
    lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, nm, f.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true);
    ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(ch.buffer, nm);
    off += 30 + nm.length + sz;
  }
  const cdSize = central.reduce((s, p) => s + (p.byteLength ?? p.length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

const xE = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const xCol = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
const xNum = v => typeof v === 'number' && isFinite(v);
/* عرض تقريبي للنص (العربي أعرض شوي) */
const xLen = v => { const s = xNum(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v ?? ''); return Math.max(...s.split('\n').map(l => l.length * (/[؀-ۿ]/.test(l) ? 1.15 : 1))); };

/* sheets: [{name, title, sub, head:[...], rows:[[...]], sum:[أسماء أو أرقام الأعمدة], widths:{col:w}}] */
function xlsxBlob(sheets) {
  if (!Array.isArray(sheets)) sheets = [sheets];
  const co = (typeof st === 'function' && st()?.company) || (typeof BRAND !== 'undefined' && BRAND.ar) || '';
  const now = new Date(), stamp = (typeof rDate === 'function' ? rDate(now) : now.toISOString().slice(0, 10)) + ' ' + (typeof fT === 'function' ? fT(now) : '');
  const used = {};
  const xml = sheets.map(sh => {
    const head = sh.head || [], rows = (sh.rows || []).map(r => r.map(v => typeof v === 'boolean' ? (v ? 'نعم' : 'لا') : v)), nc = Math.max(head.length, ...rows.map(r => r.length), 1);
    const sumIx = (sh.sum || []).map(k => typeof k === 'number' ? k : head.indexOf(k)).filter(i => i >= 0);
    // عمود فيه كسور ← منزلتين لكل العمود، غير كذا أرقام صحيحة
    const dec = [...Array(nc)].map((_, c) => rows.some(r => xNum(r[c]) && Math.round(r[c]) !== r[c]));
    const L = [...Array(nc)].map((_, i) => xCol(i));
    const cell = (ref, v, s) => v === '' || v == null ? `<c r="${ref}" s="${s}"/>` : xNum(v) ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xE(v)}</t></is></c>`;
    const out = [];
    out.push(`<row r="1" ht="26" customHeight="1">${cell('A1', sh.title || sh.name, 1)}</row>`);
    out.push(`<row r="2" ht="18" customHeight="1">${cell('A2', [co, sh.sub, 'تاريخ التنزيل: ' + stamp].filter(Boolean).join('   ·   '), 2)}</row>`);
    out.push(`<row r="3" ht="34" customHeight="1">${L.map((k, i) => cell(k + '3', head[i] ?? '', 3)).join('')}</row>`);
    rows.forEach((r, i) => {
      const n = i + 4, z = i % 2 ? 3 : 0;
      out.push(`<row r="${n}">${L.map((k, c) => cell(k + n, r[c], xNum(r[c]) ? (dec[c] ? 6 : 5) + z : 4 + z)).join('')}</row>`);
    });
    const last = rows.length + 3;
    let tot = null;
    if (sumIx.length && rows.length) {
      tot = last + 1;
      out.push(`<row r="${tot}" ht="22" customHeight="1">${L.map((k, c) => {
        if (sumIx.includes(c)) { const v = Math.round(rows.reduce((a, r) => a + (xNum(r[c]) ? r[c] : 0), 0) * 100) / 100; return `<c r="${k}${tot}" s="${dec[c] ? 12 : 11}"><f>SUM(${k}4:${k}${last})</f><v>${v}</v></c>`; }
        return cell(k + tot, c === 0 ? 'الإجمالي' : '', 10);
      }).join('')}</row>`);
    }
    const w = L.map((_, c) => { if (sh.widths?.[c] || sh.widths?.[head[c]]) return sh.widths[c] || sh.widths[head[c]]; const m = Math.max(xLen(head[c]) / 1.6, ...rows.map(r => xLen(r[c]))); return Math.min(45, Math.max(7, Math.ceil(m + 2.5))); });
    const endRef = L[nc - 1] + (tot || last);
    let nm = String(sh.name || 'ورقة').replace(/[\[\]:*?\/\\]/g, '-').slice(0, 31); while (used[nm]) nm = nm.slice(0, 28) + ' ' + (++used[nm]); used[nm] = 1; sh._nm = nm;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${endRef}"/>
<sheetViews><sheetView rightToLeft="1" ${sheets.indexOf(sh) ? '' : 'tabSelected="1" '}workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A4" sqref="A4"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>
<cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${out.join('')}</sheetData>
${rows.length ? `<autoFilter ref="A3:${L[nc - 1]}${last}"/>` : ''}<mergeCells count="2"><mergeCell ref="A1:${L[nc - 1]}1"/><mergeCell ref="A2:${L[nc - 1]}2"/></mergeCells>
<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${nc > 7 ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter></worksheet>`;
  });
  const C = '<alignment horizontal="center" vertical="center" wrapText="1"/>', R = '<alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/>';
  const bd = 'applyBorder="1" applyFont="1" applyFill="1" applyAlignment="1"';
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FF1F3A5F"/><name val="Arial"/><family val="2"/></font><font><sz val="10"/><color rgb="FF667085"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><name val="Arial"/><family val="2"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2E7D5B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F6F4"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF1C2"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9D3CE"/></left><right style="thin"><color rgb="FFC9D3CE"/></right><top style="thin"><color rgb="FFC9D3CE"/></top><bottom style="thin"><color rgb="FFC9D3CE"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">${C}</xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1">${C}</xf>
<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" ${bd}>${C}</xf>
<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${R}</xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf>
<xf numFmtId="49" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${R}</xf>
<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf>
<xf numFmtId="165" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf>
<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" ${bd}>${C}</xf>
<xf numFmtId="164" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf>
<xf numFmtId="165" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" ${bd}>${C}</xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const ws = sheets.map((_, i) => `xl/worksheets/sheet${i + 1}.xml`);
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${ws.map(p => `<Override PartName="/${p}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xE(s._nm)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sheets.map((s, i) => (s.rows || []).length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xE(s._nm).replace(/'/g, "''")}'!$A$3:$${xCol(Math.max((s.head || []).length, 1) - 1)}$${s.rows.length + 3}</definedName>` : '').join('')}${sheets.map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xE(s._nm).replace(/'/g, "''")}'!$3:$3</definedName>`).join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ws.map((p, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="${p.slice(3)}"/>`).join('')}<Relationship Id="rId${ws.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': styles
  };
  ws.forEach((p, i) => files[p] = xml[i]);
  const enc = new TextEncoder();
  return new Blob([makeZip(Object.entries(files).map(([n, d]) => ({ name: n, data: enc.encode(d) })))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xlsxDown(name, sheets) {
  const b = xlsxBlob(sheets), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/* بديل ملفات CSV القديمة: أول صف = الرؤوس */
const rowsXlsx = (name, title, rows, opt = {}) => xlsxDown(name, { name: opt.sheet || title, title, sub: opt.sub, head: rows[0], rows: rows.slice(1), sum: opt.sum, widths: opt.widths });
