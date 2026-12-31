/* =====================================================================
   «🆕 الجديد في التطبيق» + «📹 المقاطع التعليمية»
   - أي تعديل أو إضافة: نضيف له عنصر في NEWS (لمين يخص + الشرح بلغته + «ورّني كيف»)
     فيطلع لصاحبه تلقائياً أول ما يفتح التطبيق بعد التحديث، مرة وحدة، وبصوت
   - المقاطع: الرئيس يرفعها من «المزيد ← الجديد والمقاطع» ويختار لمين،
     فتطلع لهم تلقائياً كجديد، وتبقى محفوظة عندهم يرجعون لها متى ما بغوا
   - الفئات: worker (السواق) · tech (البنشري) · supervisor · exec · accountant · owner
   - آمن: بدون أي جهة برّا، الصوت ملفات ثابتة من نفس الموقع، كل النصوص تنهرب (esc)
   ===================================================================== */

const NEWS = [
  { id: 'n241224_open', d: '2026-12-24', to: ['tech'], tour: 'jobs',
    t: { ar: 'دوامك صار مفتوح', ur: 'آپ کا وقت اب کھلا ہے', ps: 'ستاسو وخت اوس خلاص دی', en: 'Your hours are now open' },
    b: { ar: 'سجّل حضورك أي وقت، ما فيه تأخير. وكل شغلة، بنشر أو كفرات أو زيت، صوّر نفسك لما توصل من صفحة الطلبات.',
         ur: 'کسی بھی وقت حاضری لگائیں، دیر کا کوئی مسئلہ نہیں۔ ہر کام پر، پنکچر ہو، ٹائر ہو یا تیل، پہنچ کر درخواستوں والے صفحے سے اپنی تصویر لیں۔',
         ps: 'هر وخت حاضري ولګوئ، ځنډ نشته. د هر کار لپاره، پنچر وي، ټایر وي که تېل، چې ورسېدئ د غوښتنو له پاڼې خپل عکس واخلئ.',
         en: 'Check in any time, no lateness. For every job, flat, tyres or oil, take your photo on arrival from the Jobs page.' } },
  { id: 'n241224_wash', d: '2026-12-24', to: ['worker'], tour: 'wash',
    t: { ar: 'غسيل القلاب وتغيير الزيت', ur: 'گاڑی کی دھلائی اور تیل', ps: 'د موټر مینځل او تېل', en: 'Truck wash and oil change' },
    b: { ar: 'اغسل القلاب مرة كل أسبوعين، وسجّلها من زر الغسيل بفيديو يبدأ بلوحة القلاب. وإذا تأخرت يجيك تذكير.',
         ur: 'ہر دو ہفتے میں ایک بار گاڑی دھلوائیں، اور دھلائی والے بٹن سے ویڈیو بنائیں جو نمبر پلیٹ سے شروع ہو۔ دیر ہوئی تو یاد دہانی آئے گی۔',
         ps: 'په هرو دوو اونیو کې یو ځل موټر ومینځئ، او د مینځلو له تڼۍ ویډیو جوړه کړئ چې له نمبر پلیټ پیل شي. که ناوخته شو یادونه درځي.',
         en: 'Wash the truck every two weeks and record it with the wash button, a video starting with the plate. You get a reminder if late.' } },
  { id: 'n241224_chk', d: '2026-12-24', to: ['worker'], tour: 'chk',
    t: { ar: 'فحص القلاب بالصورة', ur: 'گاڑی کا معائنہ تصویر کے ساتھ', ps: 'د موټر کتنه له عکس سره', en: 'Truck check with a photo' },
    b: { ar: 'إذا اخترت «فيه مشكلة» في فحص القلاب، لازم تصوّر المشكلة صورة أو فيديو قبل التأكيد.',
         ur: 'معائنے میں «مسئلہ ہے» دبایا تو تصدیق سے پہلے مسئلے کی تصویر یا ویڈیو لازمی ہے۔',
         ps: 'که په کتنه کې مو «ستونزه شته» کېکاږلی، د تایید نه مخکې د ستونزې عکس یا ویډیو لازمي ده.',
         en: 'If you mark a problem in the truck check, a photo or video of it is required before confirming.' } },
  { id: 'n241224_vids', d: '2026-12-24', to: ['worker', 'tech'],
    t: { ar: 'مقاطع الشرح عندك', ur: 'وضاحت کی ویڈیوز آپ کے پاس', ps: 'د تشریح ویډیوګانې ستاسو سره', en: 'Help videos for you' },
    b: { ar: 'أي شي جديد في التطبيق يوصلك شرحه هنا، والمقاطع تلقاها في صفحة الوثائق تحت «الجديد ومقاطع الشرح».',
         ur: 'ایپ میں کچھ نیا ہو تو اس کی وضاحت یہیں آئے گی، اور ویڈیوز «کاغذات» والے صفحے میں «نیا اور ویڈیوز» میں ملیں گی۔',
         ps: 'په ایپ کې چې هر نوی شی وي، تشریح یې دلته درځي، او ویډیوګانې د «کاغذونه» په پاڼه کې د «نوي او ویډیوګانې» لاندې دي.',
         en: 'Anything new in the app is explained here, and videos are in the Documents page under “New & videos”.' } },
  { id: 'n241224_arrive', d: '2026-12-24', to: ['supervisor'], tour: 's_arrive',
    t: { ar: 'سجّل وصولك للموقع' },
    b: { ar: 'في «الرئيسية» فوق صارت بطاقة «تسجيل وصولي للموقع». كل ما توصل موقع اضغط «وصلت» وصوّر نفسك.' } },
  { id: 'n241224_cars', d: '2026-12-24', to: ['supervisor', 'owner'], tour: 's_cars',
    t: { ar: 'سيارات المؤسسة الميدانية' },
    b: { ar: 'في «المعدات» صار قسم للوانيت والجمس والدودج والكامري: الاستمارة والتأمين والفحص والبنزين والصيانة والحوادث والمخالفات.' } },
  { id: 'n241224_paid', d: '2026-12-24', to: ['owner', 'accountant'], tour: 'o_paid',
    t: { ar: 'تسجيل استلام الراتب: كاش أو تحويل' },
    b: { ar: 'بعد ما يوقّع العامل ويستلم راتبه، اضغط «تسجيل الاستلام» واختر كاش أو تحويل، والتحويل لازم صورة الحساب أو الحوالة.' } },
  { id: 'n241224_staffvids', d: '2026-12-24', to: ['supervisor', 'exec', 'accountant'],
    t: { ar: 'الجديد ومقاطع الشرح' },
    b: { ar: 'أي تعديل في صفحتك يوصلك شرحه هنا أول ما تفتح التطبيق. والمقاطع التعليمية تلقاها في «المزيد» تحت «الجديد ومقاطع الشرح».' } },
  { id: 'n241224_ownervids', d: '2026-12-24', to: ['owner'],
    t: { ar: 'ترسل الشرح لموظفينك من هنا' },
    b: { ar: 'كل تعديل يوصل شرحه لصاحبه تلقائياً. وترفع المقاطع من «المزيد» ثم «الجديد ومقاطع الشرح»، وتختار لمين، وتطلع لهم لحالها، وتشوف مين شافها.' } }
,
  { id: 'n261227_tsblank', d: '2026-12-27', to: ['owner', 'supervisor'], tour: 's_tsblank',
    t: { ar: 'تطبع التمشيط الفاضي عن العامل' },
    b: { ar: 'لو العامل ما قدر يطبع تمشيطه، تطبعه أنت. من «العمال» اضغط «تماشيط فاضية للطباعة» ويطلع ملف واحد فيه كل العمال، أو من صفحة العامل في «دوام الشهر».' } },
  { id: 'n261227_tsblank_a', d: '2026-12-27', to: ['accountant'], tour: 'a_tsblank',
    t: { ar: 'تطبع التماشيط الفاضية للعمال' },
    b: { ar: 'في «التماشيط» تحت صار زر «تماشيط فاضية للطباعة»، يطلع ملف واحد فيه تمشيط كل عامل بصفحة، لو العامل ما قدر يطبعه بنفسه.' } },
  { id: 'n261229_apprdh', d: '2026-12-29', to: ['owner', 'accountant'], tour: 'o_apprdh',
    t: { ar: 'أيام وساعات تعتمدها بنفسك، وكاش أو تحويل' },
    b: { ar: 'في تمشيط العامل صارت خانة لأيام العمل وخانة للساعات اللي تعتمدها. وطريقة الاستلام: كاش، أو تحويل ويطلع معه رقم الحساب واسم البنك.' } },
  { id: 'n261229_mediadl', d: '2026-12-29', to: ['owner', 'supervisor', 'exec', 'accountant'], tour: 's_mediadl',
    t: { ar: 'تحمّل مقاطع العمال وصورهم' },
    b: { ar: 'تحت كل مقطع يرسله العامل، مثل الغسيل وتغيير الزيت، صار زر «تحميل». والصورة اضغط عليها وتحتها زر «تحميل».' } },
  { id: 'n261229_roll', d: '2026-12-29', to: ['owner', 'supervisor'], tour: 's_roll',
    t: { ar: '📋 تحضير اليوم' },
    b: { ar: 'صفحة جديدة تحضّر فيها العمال اللي ما يعرفون التطبيق: حاضر أو غائب أو إجازة بضغطة، والوقت ينحط تلقائي. وفيها «بلاغ» ترفق فيه صورة أو مقطع بنشر أو عطل أو غسيل، وينسجل في مكانه.' } },
  { id: 'n261229_clixl', d: '2026-12-29', to: ['owner', 'accountant'],
    t: { ar: '📥 جدول الفواتير من الإكسل' },
    b: { ar: 'في تطبيق الحسابات، صفحة «فلوسنا عند الغير»، صار زر «من الإكسل». ترفع جدول الفواتير والمستخلصات، ويطلع لك لكل شركة كم فوترنا وكم حوّلوا وكم باقي، ويعلّم على الأخطاء قبل ما تعتمد.' } },
  { id: 'n261230_look', d: '2026-12-30', to: ['owner', 'supervisor', 'exec', 'accountant'],
    t: { ar: 'شكل جديد للتطبيق' },
    b: { ar: 'التطبيق صار بشكل جديد: الشريط الأصفر فوق يقول لك وين أنت، والأزرار السوداء هي الأوامر، وكل نوع له لونه: الفلوس أصفر، والمشاكل وردي، والمنجز أخضر. وكل شي في مكانه زي قبل.' } },
  { id: 'n261231_sum', d: '2026-12-31', to: ['owner', 'exec', 'accountant'], tour: 'o_sum',
    t: { ar: 'ملخص الشهر في أول الأرشيف' },
    b: { ar: 'لما تنزّل أرشيف الشهر، أول ملف فيه صار «ملخص الشهر»: الحضور والغياب والرواتب في صفحة وحدة، وتحتها اللي يحتاج انتباهك، مثل الرواتب اللي ما انصرفت والمخالفات المفتوحة والوثائق اللي تنتهي.' } },
  { id: 'n261230_look_w', d: '2026-12-30', to: ['worker', 'tech'], tour: 'in',
    t: { ar: 'شكل جديد للتطبيق', ur: 'ایپ کا نیا روپ', ps: 'د اپلیکیشن نوې بڼه', en: 'A new look' },
    b: { ar: 'التطبيق صار بشكل جديد وألوانه أوضح تحت الشمس. كل الأزرار في مكانها، ودائرة تسجيل الحضور صارت سوداء وكبيرة.',
      ur: 'ایپ کا نیا روپ آ گیا ہے، رنگ دھوپ میں زیادہ صاف ہیں۔ سارے بٹن اپنی جگہ پر ہیں، اور حاضری کا دائرہ اب بڑا اور کالا ہے۔',
      ps: 'اپلیکیشن نوې بڼه لري، رنګونه په لمر کې ښه ښکاري. ټولې تڼۍ په خپل ځای دي، او د حاضرۍ دایره اوس لویه او توره ده.',
      en: 'The app has a new look, with colours that are clearer in the sun. All buttons are where they were, and the check-in circle is now big and black.' } }
];

const NEWS_UI = {
  ar: { hd: '🆕 جديد في التطبيق', list: '🆕 الجديد ومقاطع الشرح', vids: '📹 مقاطع الشرح', news: '🆕 آخر التعديلات', show: 'ورّني كيف', ok: 'فهمت', next: 'التالي', listen: '🔊 اسمع', play: '▶ شاهد المقطع', none: 'ما فيه مقاطع للحين.', close: 'إغلاق', of: 'من', newv: 'مقطع جديد' },
  ur: { hd: '🆕 ایپ میں نیا', list: '🆕 نیا اور ویڈیوز', vids: '📹 وضاحت کی ویڈیوز', news: '🆕 نئی تبدیلیاں', show: 'مجھے دکھائیں', ok: 'سمجھ گیا', next: 'اگلا', listen: '🔊 سنیں', play: '▶ ویڈیو دیکھیں', none: 'ابھی کوئی ویڈیو نہیں۔', close: 'بند کریں', of: 'میں سے', newv: 'نئی ویڈیو' },
  ps: { hd: '🆕 په ایپ کې نوي', list: '🆕 نوي او ویډیوګانې', vids: '📹 د تشریح ویډیوګانې', news: '🆕 نوي بدلونونه', show: 'راته یې وښایه', ok: 'پوه شوم', next: 'بل', listen: '🔊 واورئ', play: '▶ ویډیو وګورئ', none: 'لا ویډیو نشته.', close: 'بندول', of: 'له', newv: 'نوې ویډیو' },
  en: { hd: '🆕 New in the app', list: '🆕 New & videos', vids: '📹 Help videos', news: '🆕 Latest changes', show: 'Show me', ok: 'Got it', next: 'Next', listen: '🔊 Listen', play: '▶ Watch video', none: 'No videos yet.', close: 'Close', of: 'of', newv: 'New video' }
};
const NW = { tuts: null, err: null, shown: false, busy: false };
const nwStaff = () => S.kind === 'staff';
const nwLg = () => nwStaff() ? 'ar' : (NEWS_UI[S.lang] ? S.lang : 'ar');
const nwU = () => NEWS_UI[nwLg()];
const nwTx = o => (o && (o[nwLg()] || o.ar)) || '';
const nwWho = () => nwStaff() ? (S.session?.user?.id || '') : (S.me?.code || '');
function nwAud() {
  if (nwStaff()) return typeof role === 'function' ? role() : S.me?.role;
  return S.me?.is_tech ? 'tech' : 'worker';
}
// اللي شافه محفوظ في الجوال (ويوصل للرئيس في news_seen). أول مرة: يشوف تعديلات آخر ٧ أيام بس
function nwSeen() { try { return JSON.parse(localStorage.getItem('tz-news-' + nwWho()) || '{}'); } catch (e) { return {}; } }
function nwSince() {
  const k = 'tz-news-since-' + nwWho(); let v = localStorage.getItem(k);
  if (!v) { v = addDays(rDate(), -7); localStorage.setItem(k, v); }
  return v;
}
function nwMark(id) {
  const s = nwSeen(); if (s[id]) return; s[id] = Date.now();
  localStorage.setItem('tz-news-' + nwWho(), JSON.stringify(s));
  if (navigator.onLine) sb.from('news_seen').insert({ item: id }).then(() => {}, () => {});
}
async function nwLoadTuts(force) {
  if (NW.busy || (NW.tuts && !force)) return; NW.busy = true;
  try {
    const r = await sb.from('tutorials').select('*').eq('active', true).order('created_at', { ascending: false });
    NW.tuts = r.error ? [] : r.data || []; NW.err = r.error ? (/tutorials|schema/i.test(errMsg(r.error)) ? 'fix31' : errMsg(r.error)) : null;
  } catch (e) { NW.tuts = []; }
  NW.busy = false;
}
// المقاطع اللي تخص هالشخص (الرئيس يشوف الكل)، ولغته أول
function nwMyTuts() {
  const a = nwAud(), lg = nwLg();
  const mine = (NW.tuts || []).filter(v => a === 'owner' || (v.aud || []).includes(a));
  const ok = mine.filter(v => !v.lang || v.lang === 'all' || v.lang === lg);
  return ok.length ? ok : mine;
}
// كل الجديد: التعديلات الثابتة + المقاطع المرفوعة (كل مقطع جديد يطلع كتعديل جديد)
function nwItems() {
  const a = nwAud();
  const n = NEWS.filter(x => x.to.includes(a)).map(x => ({ id: x.id, d: x.d, t: nwTx(x.t), b: nwTx(x.b), tour: x.tour }));
  const v = nwMyTuts().map(x => ({ id: 'v' + x.id, d: rDate(x.created_at), t: x.title, b: x.note || '', vid: x }));
  return n.concat(v).sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : 0);
}
const nwUnseen = () => { const s = nwSeen(), since = nwSince(); return nwItems().filter(x => !s[x.id] && x.d >= since); };

function nwVideo(v) {
  const U = nwU(), el = sheet(`<h3>📹 ${esc(v.title)}</h3>${v.note ? `<p class="mut">${esc(v.note)}</p>` : ''}<video class="docimg" controls playsinline preload="metadata" style="width:100%;max-height:70vh;background:#000"></video>
    <button class="ghost wide" id="vx">${esc(U.close)}</button>`, nwStaff() ? 'rtl' : t().dir);
  sb.storage.from('media').createSignedUrl(v.video_path, 3600).then(({ data }) => { if (data?.signedUrl) { const e = el.q('video'); e.src = data.signedUrl; } });
  el.q('#vx').onclick = () => { el.q('video').pause(); el.close(); };
}
function nwBody(x) {
  const U = nwU();
  return `<div class="card asans"><b>${esc(x.t)}</b>${x.b ? `<p class="big2">${esc(x.b)}</p>` : ''}
    <div class="row2">${x.b ? `<button class="ghost" data-nl>${esc(U.listen)}</button>` : ''}${x.tour && nwTours()[x.tour] ? `<button class="btn dark" data-ns>👆 ${esc(U.show)}</button>` : ''}${x.vid ? `<button class="btn" data-nv>${esc(U.play)}</button>` : ''}</div></div>`;
}
const nwTours = () => nwStaff() ? (typeof ATOURS !== 'undefined' ? ATOURS : {}) : (typeof TOURS !== 'undefined' ? TOURS : {});
function nwBind(el, x, after) {
  el.q('[data-nl]') && (el.q('[data-nl]').onclick = () => speak(x.b));
  el.q('[data-ns]') && (el.q('[data-ns]').onclick = () => { nwMark(x.id); voiceStop(); el.close(); setTimeout(() => guideStart(x.tour), 300); });
  el.q('[data-nv]') && (el.q('[data-nv]').onclick = () => { nwMark(x.id); voiceStop(); nwVideo(x.vid); });
}
// تطلع لحالها: وحدة وحدة، وبصوت
function nwPop() {
  const list = nwUnseen(); if (!list.length) return;
  const U = nwU(); let i = 0;
  const el = sheet(`<h3>${esc(U.hd)}</h3><p class="mut sm" id="nn"></p><div id="nb"></div><div class="row2"><button class="ghost" id="nk">${esc(U.ok)}</button></div>`, nwStaff() ? 'rtl' : t().dir);
  el.classList.add('newsov');
  const show = () => {
    const x = list[i]; el.q('#nn').textContent = list.length > 1 ? `${i + 1} ${U.of} ${list.length}` : '';
    el.q('#nb').innerHTML = nwBody(x); nwBind(el, x);
    el.q('#nk').textContent = i < list.length - 1 ? U.next + ' ←' : U.ok;
    if (x.b) speak(x.b);
  };
  el.q('#nk').onclick = () => { nwMark(list[i].id); voiceStop(); if (++i < list.length) show(); else el.close(); };
  show();
}
async function nwTick() {
  if (window.__noNews) return;   // للاختبارات فقط
  if (!(nwStaff() ? S.session : S.me?.code)) return;
  if (NW.who !== nwWho()) { NW.who = nwWho(); NW.shown = false; NW.tuts = null; }
  if (NW.shown) return;
  if (document.querySelector('.ov.in, .ov') || (typeof GUIDE !== 'undefined' && GUIDE)) return;
  NW.shown = true;
  await nwLoadTuts();
  setTimeout(() => { if (!document.querySelector('.ov')) nwPop(); else NW.shown = false; }, 1200);
}
// القائمة الكاملة: آخر التعديلات + كل المقاطع (يرجع لها متى ما بغى)
async function nwList() {
  await nwLoadTuts(true);
  const U = nwU(), own = nwAud() === 'owner' && nwStaff();
  const items = nwItems().filter(x => !x.vid).slice(0, 12), tuts = nwMyTuts();
  const el = sheet(`<h3>${esc(U.list)}</h3>
    ${own ? `<button class="btn wide" id="nwu">⬆ رفع مقطع تعليمي جديد</button>${NW.err === 'fix31' ? '<div class="bar warn">شغّل التحديث رقم 31 في Supabase عشان تشتغل المقاطع.</div>' : ''}` : ''}
    <h4>${esc(U.vids)}</h4>${tuts.length ? tuts.map(v => `<div class="li"><span><b>${esc(v.title)}</b><br><small class="mut">${rDate(v.created_at)}${own ? ' · ' + esc(nwAudTxt(v)) : ''}</small>${own ? `<br><small class="mut" data-nsn="${v.id}">…</small>` : ''}</span><span class="hr"><button class="btn xs" data-play="${v.id}">▶</button>${own ? `<button class="ghost xs red" data-del="${v.id}">حذف</button>` : ''}</span></div>`).join('') : `<p class="mut">${esc(U.none)}</p>`}
    <h4>${esc(U.news)}</h4>${items.map(x => `<details class="card sm"><summary><b>${esc(x.t)}</b> <small class="mut">${x.d}</small></summary>${nwBody(x).replace(/^<div class="card asans">/, '<div>')}</details>`).join('')}
    <button class="ghost wide" id="nwx">${esc(U.close)}</button>`, nwStaff() ? 'rtl' : t().dir);
  el.q('#nwx').onclick = () => { voiceStop(); el.close(); };
  el.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { const v = tuts.find(x => String(x.id) === b.dataset.play); if (v) { nwMark('v' + v.id); nwVideo(v); } });
  el.querySelectorAll('details').forEach((d, k) => { const x = items[k]; const q = s => d.querySelector(s); d.q = q; d.close = () => el.close(); nwBind(d, x); });
  if (own) {
    el.q('#nwu').onclick = () => { el.close(); nwUpload(); };
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!await confirmSheet('حذف المقطع؟ ما عاد يطلع لأحد.')) return;
      const r = await sb.from('tutorials').update({ active: false }).eq('id', b.dataset.del);
      if (r.error) return toast(errMsg(r.error), true); toast('انحذف'); el.close(); nwList();
    });
    // مين شاف كل مقطع
    sb.from('news_seen').select('who,item').like('item', 'v%').then(({ data }) => {
      (tuts || []).forEach(v => { const s = el.q(`[data-nsn="${v.id}"]`); if (!s) return; const w = (data || []).filter(x => x.item === 'v' + v.id).map(x => nwName(x.who));
        s.textContent = w.length ? `👁 شافه ${w.length}: ${w.join('، ')}` : '👁 ما شافه أحد للحين'; });
    });
  }
}
const NW_AUD = { worker: 'السواقين', tech: 'البنشري', supervisor: 'المشرف الميداني', exec: 'المدير التنفيذي', accountant: 'المحاسب' };
const NW_LANG = { all: 'كل اللغات', ar: 'عربي', ur: 'أردو', ps: 'بشتو', en: 'إنجليزي' };
const nwAudTxt = v => (v.aud || []).map(a => NW_AUD[a] || a).join('، ') + ' · ' + (NW_LANG[v.lang || 'all'] || v.lang);
function nwName(who) {
  const D = typeof D_ === 'function' ? D_() : null; if (!D) return who;
  const c = (D.codes || []).find(x => x.code === who); if (c) return c.name || c.code;
  const s = (D.staff || []).find(x => x.id === who); return s ? (s.name || s.email) : '—';
}
function nwUpload() {
  const el = sheet(`<h3>⬆ رفع مقطع تعليمي</h3>
    <label class="fl">عنوان المقطع<input id="ut" maxlength="120" placeholder="مثال: شرح الغسيل وتغيير الزيت"></label>
    <label class="fl">ملاحظة قصيرة (اختياري)<input id="un" maxlength="300"></label>
    <p class="b">لمين؟</p><div class="chips">${Object.entries(NW_AUD).map(([k, l]) => `<button data-au="${k}">${l}</button>`).join('')}</div>
    <label class="fl">لغة المقطع<select id="ul">${Object.entries(NW_LANG).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
    <button class="btn dark wide" id="uf">🎬 اختر ملف الفيديو (أقصى حد 50 ميقا)</button><p class="mut sm" id="ufn"></p>
    <div class="row2"><button class="ghost" id="uc">إلغاء</button><button class="btn" id="uo" disabled>رفع وإرسال</button></div>`, 'rtl');
  const aud = new Set(); let file = null;
  const ok = () => el.q('#uo').disabled = !(file && aud.size && el.q('#ut').value.trim());
  el.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { const k = b.dataset.au; aud.has(k) ? aud.delete(k) : aud.add(k); b.classList.toggle('on', aud.has(k)); ok(); });
  el.q('#ut').oninput = ok;
  el.q('#uf').onclick = () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'video/mp4,video/webm,video/quicktime';
    f.onchange = () => { const x = f.files[0]; if (!x) return; if (!/^video\//.test(x.type)) return toast('ملف فيديو فقط', true); if (x.size > 50e6) return toast('المقطع أكبر من 50 ميقا', true);
      file = x; el.q('#ufn').textContent = '✓ ' + x.name + ' · ' + Math.round(x.size / 1e5) / 10 + ' ميقا'; ok(); };
    f.click();
  };
  el.q('#uc').onclick = () => el.close();
  el.q('#uo').onclick = async () => {
    const b = el.q('#uo'); b.disabled = true; b.textContent = 'جاري الرفع…';
    const ext = (/\.(mp4|webm|mov)$/i.exec(file.name) || [, 'mp4'])[1].toLowerCase(), path = `tutorials/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const u = await sb.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
    if (u.error) { b.disabled = false; b.textContent = 'رفع وإرسال'; return toast('ما انرفع: ' + errMsg(u.error), true); }
    const r = await sb.from('tutorials').insert({ title: el.q('#ut').value.trim(), note: el.q('#un').value.trim() || null, aud: [...aud], lang: el.q('#ul').value, video_path: path });
    if (r.error) { b.disabled = false; b.textContent = 'رفع وإرسال'; return toast(/tutorials|schema/i.test(errMsg(r.error)) ? 'شغّل التحديث رقم 31 في Supabase أولاً' : errMsg(r.error), true); }
    el.close(); toast('تم ✅ يطلع لهم أول ما يفتحون التطبيق'); NW.tuts = null; nwList();
  };
}
const nwEntry = () => `<button class="btn wide newsbtn" data-news>${esc(nwU().list)}${(() => { const n = nwUnseen().length; return n ? ` <b class="dot">${n}</b>` : ''; })()}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-news]'); if (b) { e.preventDefault(); e.stopPropagation(); nwList(); } }, true);

/* الربط: بعد أي رسم للصفحة يشيك على الجديد، ومدخل دائم في «المزيد» و«الوثائق» */
if (typeof wRender === 'function') { const _w = wRender; wRender = function () { const r = _w.apply(this, arguments); nwTick(); return r; }; }
if (typeof wDocs === 'function') { const _d = wDocs; wDocs = function () { return nwEntry() + _d.apply(this, arguments); }; }
if (typeof aRender === 'function') { const _a = aRender; aRender = function () { const r = _a.apply(this, arguments); nwTick(); return r; }; }
if (typeof aMore === 'function') { const _m = aMore; aMore = function () { return nwEntry() + _m.apply(this, arguments); }; }
if (typeof aExecMore === 'function') { const _x = aExecMore; aExecMore = function () { return nwEntry() + _x.apply(this, arguments); }; }
