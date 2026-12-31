/* =====================================================================
   هوية المؤسسة: مؤسسة مروان إبراهيم النحاس للمقاولات
   الشعار والألوان وترويسة الخطابات الرسمية
   ===================================================================== */
'use strict';
const BRAND = {
  ar: 'مؤسسة مروان إبراهيم النحاس للمقاولات', short: 'النحاس للمقاولات',
  en: 'MARWAN IBRAHIM ALNAHAS', en2: 'Contracting EST',
  cr: '4650265651', email: 'office@alnahaasco.com',
  gold: '#F2B530', green: '#3F8F63', navy: '#2B3A80', ink: '#141A33'
};
// الشعار (ALNAHAS)، الحروف بالأسود وضربات ملونة بألوان المؤسسة
function logoWord(h = 40, dark = false) {
  const k = dark ? '#fff' : BRAND.ink, w = 8;
  const L = (x1, y1, x2, y2, c = k, sw = w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${sw}"/>`;
  const A = (x, cl, cr) => L(x + 1, 52, x + 19, 4, cl) + L(x + 19, 4, x + 37, 52, cr);
  const g = [
    A(0, k, k) + L(-6, 44, 30, 0, k, 1.4) + L(10, -2, 26, 58, k, 1.4) + L(4, 30, 38, 30, k, 1.4),
    L(52, 4, 52, 52, BRAND.gold) + L(48, 48, 78, 48, BRAND.gold),
    L(92, 52, 92, 4, k) + L(92, 4, 122, 52, BRAND.green) + L(122, 52, 122, 4, k),
    A(134, BRAND.navy, k),
    L(182, 4, 182, 52, k) + L(212, 4, 212, 52, k) + L(182, 28, 212, 28, k),
    A(224, k, BRAND.navy),
    `<path d="M300 8H276Q266 8 266 18V20Q266 28 276 28H290Q300 28 300 38V39Q300 48 290 48H264" fill="none" stroke="${k}" stroke-width="${w}"/>`
  ].join('');
  return `<svg class="lword" viewBox="-8 -4 316 62" height="${h}" role="img" aria-label="ALNAHAS"><g stroke-linecap="butt">${g}</g></svg>`;
}
// أيقونة مربعة صغيرة
// علامة التطبيق (v8): مربع حبر أسود + حرف A أصفر + خط تمزيق
const NOON = 'M408 128L408 246A152 166 0 0 1 104 246L104 206L158 194L158 236A98 116 0 0 0 354 236L354 152ZM256 197L290 236L256 275L222 236Z';
// شعار التطبيق: حرف النون من «النحاس» بخط القلم (النقطة معيّنة داخل الكأس). الحسابات بالألوان المعكوسة
const brandMark = (cls = 'lg-ic') => { const acc = cls === 'lg-hero' && /acc\.html/.test(location.pathname); return `<svg viewBox="0 0 512 512" class="${cls}" role="img" aria-label="${BRAND.short}"><rect width="512" height="512" rx="128" fill="${acc ? '#FFD83D' : '#141518'}"/><path transform="translate(0 -14)" d="${NOON}" fill="${acc ? '#141518' : '#FFD83D'}"/></svg>`; };
ICON.logo = brandMark();
const brandStripe = () => `<div class="bstripe"><i></i><i></i><i></i></div>`;

// ترويسة الخطاب الرسمي (مثل الكليشة المعتمدة)
function letterHead() {
  const s = st();
  return `${brandStripe()}<div class="lhb">
    <div class="lar"><b>${esc(s.company || BRAND.ar)}</b><span>س.ت: ${esc(s.cr_no || BRAND.cr)}</span></div>
    <div class="llogo">${logoWord(46)}</div>
    <div class="len" dir="ltr"><b>${esc(s.company_en || BRAND.en)}</b>${s.company_en ? '' : `<b>${BRAND.en2}</b>`}<span>C.R: ${esc(s.cr_no || BRAND.cr)}</span></div></div>`;
}
function letterFoot() {
  const s = st(), em = [s.email || BRAND.email, s.email2].filter(Boolean);
  return `<div class="lfoot">${s.address ? `<span>📍 ${esc(s.address)}</span>` : ''}${s.phone ? `<span dir="ltr">☎ ${esc(s.phone)}</span>` : ''}${em.map(e => `<span dir="ltr"><svg viewBox="0 0 24 16" width="20" height="13"><rect width="24" height="16" rx="1.5" fill="${BRAND.green}"/><path d="M1 1.5 12 9 23 1.5" stroke="#fff" stroke-width="1.6" fill="none"/></svg> ${esc(e)}</span>`).join('')}</div>${brandStripe()}`;
}
document.title = BRAND.short;
