/* =====================================================================
   «ورّني كيف»: دليل يأشر على الزر نفسه في الشاشة خطوة بخطوة ويتكلم
   + صوت المساعد: ملفات صوت طبيعية جاهزة في voice/<لغة>/<رقم>.mp3
     (تتولد مرة وحدة من النصوص). إذا ما لقى الملف يرجع لصوت الجوال.
   ===================================================================== */
'use strict';

/* ---------- الصوت ---------- */
function vHash(s) { let h = 5381; s = String(s).trim(); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16).padStart(8, '0'); }
const VOICE_LANGS = ['ar', 'en', 'ur', 'ps'];
let VAUDIO = null, VTOKEN = 0;
function voiceStop() { VTOKEN++; try { VAUDIO && VAUDIO.pause(); } catch (e) { } try { speechSynthesis.cancel(); } catch (e) { } }
// يشغّل ملفات الصوت الطبيعي الجاهزة فقط (بدون صوت الجوال الآلي أبداً).
// text: نص أو قائمة جمل تنقال ورا بعض. الجملة اللي ما لها ملف تنتخطى.
speak = function (text, lg) {
  lg = lg || (S.kind === 'staff' ? 'ar' : S.lang); voiceStop(); const tok = VTOKEN;
  const list = (Array.isArray(text) ? text : [text]).map(x => String(x || '').trim()).filter(Boolean);
  if (!list.length) return;
  if (!VOICE_LANGS.includes(lg)) lg = 'ar';
  if (!VAUDIO) VAUDIO = new Audio();
  let i = 0;
  const next = () => {
    if (tok !== VTOKEN || i >= list.length) return;
    const x = list[i++];
    VAUDIO.onended = next; VAUDIO.onerror = next;
    VAUDIO.src = `voice/${lg}/${vHash(x)}.mp3`;
    const p = VAUDIO.play();
    if (p && p.catch) p.catch(e => { if (tok !== VTOKEN || !e) return; if (e.name === 'NotAllowedError') toast('🔊 ' + (t().listen || '')); });
  };
  next();
};
// أرقام الشروط تختلف من عامل لعامل، فالصوت يقول «المكتوب في الشاشة» بدل الرقم
const VNUM = { ar: 'الرقم المكتوب في الشاشة', en: 'the number shown on the screen', ur: 'اسکرین پر لکھا نمبر', ps: 'په سکرین لیکلی شمېر' };
const voiceNum = (x, lg) => x.replace(/\{(sal|day|hr|std|ot)\}/g, VNUM[lg || S.lang] || VNUM.ar);
// iPhone: أول لمسة تفتح الصوت عشان الخطوات اللي بعدها تتكلم لحالها
document.addEventListener('touchend', function unlock() { if (!VAUDIO) { VAUDIO = new Audio(); VAUDIO.muted = true; VAUDIO.play().catch(() => { }); VAUDIO.muted = false; } document.removeEventListener('touchend', unlock); }, { passive: true });

/* ---------- نصوص الدليل ---------- */
const GUIDE_UI = {
  ar: { show: '👆 ورّني كيف', end: 'إنهاء', ok: 'تمام', miss: 'هذا الزر ما يطلع لك الحين. اسمع الشرح:', done: 'ممتاز، خلصت ✓', wait: 'سوّ الخطوة اللي فوق…' },
  en: { show: '👆 Show me how', end: 'End', ok: 'OK', miss: 'This button is not showing for you right now. Here is the explanation:', done: 'Great, you are done ✓', wait: 'Do the step above…' },
  ur: { show: '👆 مجھے دکھائیں', end: 'ختم', ok: 'ٹھیک ہے', miss: 'یہ بٹن ابھی آپ کو نظر نہیں آ رہا۔ وضاحت سنیں:', done: 'بہت خوب، مکمل ہو گیا ✓', wait: 'اوپر والا قدم کریں…' },
  ps: { show: '👆 راته وښایاست', end: 'پای', ok: 'سمه ده', miss: 'دا تڼۍ اوس تاسو ته نه ښکاري. وضاحت واورئ:', done: 'ډېر ښه، بشپړ شو ✓', wait: 'پورتنی ګام ترسره کړئ…' }
};
// خطوات مشتركة
const GS = {
  meter: { ar: 'اكتب الرقم اللي في عداد المعدة، بعدين اضغط «{confirm}».', en: 'Type the number on the truck meter, then tap «{confirm}».', ur: 'گاڑی کے میٹر کا نمبر لکھیں، پھر «{confirm}» دبائیں۔', ps: 'د موټر د میټر شمېره ولیکئ، بیا «{confirm}» کېکاږئ.' },
  selfie: { ar: 'خل وجهك قدام الكاميرا واضغط هنا عشان تصوّر، بعدين اضغط مرة ثانية للتأكيد.', en: 'Face the camera and tap here to take the photo, then tap again to confirm.', ur: 'کیمرے کے سامنے چہرہ رکھیں اور تصویر کے لیے یہاں دبائیں، پھر تصدیق کے لیے دوبارہ دبائیں۔', ps: 'کیمرې ته مخ کړئ او د عکس لپاره دلته کېکاږئ، بیا د تایید لپاره بیا کېکاږئ.' }
};
// sel: الزر اللي ينأشر عليه · tab: يفتح التبويب أول · info: خطوة شرح فقط (ينتهي بزر «تمام»)
const TOURS = {
  in: [
    { tab: 'home', sel: '[data-act=in]', s: { ar: 'اضغط هنا على «{checkIn}».', en: 'Tap «{checkIn}» here.', ur: 'یہاں «{checkIn}» دبائیں۔', ps: 'دلته «{checkIn}» کېکاږئ.' } },
    { sel: '.ov.in #nv', s: GS.meter },
    { sel: '.ov.in #cs', s: GS.selfie },
    { sel: '.ov.in .sheet:has(.chk)', s: { ar: 'افحص المعدة: لكل بند اختر «{okk}» أو «{badk}». إذا فيه مشكلة لازم تصوّرها. بعدين اضغط «{confirm}».', en: 'Check the truck: for each item choose «{okk}» or «{badk}». If there is a problem you must photograph it. Then tap «{confirm}».', ur: 'گاڑی چیک کریں: ہر چیز کے لیے «{okk}» یا «{badk}» چنیں۔ مسئلہ ہو تو تصویر لازمی ہے۔ پھر «{confirm}» دبائیں۔', ps: 'موټر وګورئ: د هر شي لپاره «{okk}» یا «{badk}» وټاکئ. که ستونزه وي عکس یې لازمي دی. بیا «{confirm}» کېکاږئ.' } }
  ],
  out: [
    { tab: 'home', sel: '[data-act=out]', s: { ar: 'اضغط هنا على «{checkOut}».', en: 'Tap «{checkOut}» here.', ur: 'یہاں «{checkOut}» دبائیں۔', ps: 'دلته «{checkOut}» کېکاږئ.' } },
    { sel: '.ov.in #nv', s: GS.meter },
    { sel: '.ov.in #cs', s: GS.selfie }
  ],
  stop: [
    { tab: 'home', sel: '[data-act=stop]', s: { ar: 'اضغط «{stop}».', en: 'Tap «{stop}».', ur: '«{stop}» دبائیں۔', ps: '«{stop}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#so)', s: { ar: 'اختر السبب. إذا عطل أو بنشر صوّره، واكتب أو سجّل بصوتك، بعدين اضغط «{confirm}».', en: 'Choose the reason. For a breakdown or flat tyre take a photo, write or record your voice, then tap «{confirm}».', ur: 'وجہ چنیں۔ خرابی یا پنکچر ہو تو تصویر لیں، لکھیں یا آواز ریکارڈ کریں، پھر «{confirm}» دبائیں۔', ps: 'لامل وټاکئ. که خرابي یا پنچر وي عکس واخلئ، ولیکئ یا غږ ثبت کړئ، بیا «{confirm}» کېکاږئ.' } }
  ],
  tech: [
    { tab: 'home', sel: '[data-act=reqTech]', s: { ar: 'اضغط «{reqTech}».', en: 'Tap «{reqTech}».', ur: '«{reqTech}» دبائیں۔', ps: '«{reqTech}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#jo)', s: { ar: 'اختر وش تحتاج، وتقدر تصوّر المشكلة، بعدين اضغط «{send}».', en: 'Choose what you need, you can photograph the problem, then tap «{send}».', ur: 'ضرورت چنیں، مسئلے کی تصویر لے سکتے ہیں، پھر «{send}» دبائیں۔', ps: 'اړتیا وټاکئ، د ستونزې عکس اخیستلی شئ، بیا «{send}» کېکاږئ.' } }
  ],
  wash: [
    { tab: 'home', sel: '[data-act=care][data-k=wash]', s: { ar: 'اضغط «غسيل القلاب».', en: 'Tap «Truck wash».', ur: '«گاڑی دھلائی» دبائیں۔', ps: '«د موټر وینځل» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#co)', s: { ar: 'اضغط «صوّر الفيديو» وابدأ بلوحة القلاب، بعدين اضغط «حفظ».', en: 'Tap «Record video» and start with the plate, then tap «Save».', ur: '«ویڈیو بنائیں» دبائیں اور نمبر پلیٹ سے شروع کریں، پھر «محفوظ» دبائیں۔', ps: '«ویډیو واخلئ» کېکاږئ او له نمبر پلیټ پیل وکړئ، بیا «خوندي کول» کېکاږئ.' } }
  ],
  oilch: [
    { tab: 'home', sel: '[data-act=care][data-k=oil]', s: { ar: 'اضغط «تغيير الزيت».', en: 'Tap «Oil change».', ur: '«تیل بدلنا» دبائیں۔', ps: '«تېل بدلول» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#co)', s: { ar: 'اضغط «صوّر الفيديو» وابدأ بلوحة القلاب، بعدين اضغط «حفظ».', en: 'Tap «Record video» and start with the plate, then tap «Save».', ur: '«ویڈیو بنائیں» دبائیں اور نمبر پلیٹ سے شروع کریں، پھر «محفوظ» دبائیں۔', ps: '«ویډیو واخلئ» کېکاږئ او له نمبر پلیټ پیل وکړئ، بیا «خوندي کول» کېکاږئ.' } }
  ],
  fuel: [
    { tab: 'home', sel: '[data-act=fuel]', s: { ar: 'اضغط «{fuelBtn}».', en: 'Tap «{fuelBtn}».', ur: '«{fuelBtn}» دبائیں۔', ps: '«{fuelBtn}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#fo)', s: { ar: 'صوّر الفاتورة، واكتب المبلغ، بعدين اضغط الزر اللي تحت عشان تحفظ.', en: 'Photograph the receipt, type the amount, then tap the button below to save.', ur: 'رسید کی تصویر لیں، رقم لکھیں، پھر محفوظ کرنے کے لیے نیچے والا بٹن دبائیں۔', ps: 'د رسید عکس واخلئ، پیسې ولیکئ، بیا د خوندي کولو لپاره لاندې تڼۍ کېکاږئ.' } }
  ],
  acc: [
    { tab: 'home', sel: '[data-act=acc]', s: { ar: 'اضغط «{accBtn}».', en: 'Tap «{accBtn}».', ur: '«{accBtn}» دبائیں۔', ps: '«{accBtn}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#ao)', s: { ar: 'صوّر المكان والمعدة من كل الجهات، واكتب أو سجّل وش صار، بعدين اضغط الزر اللي تحت.', en: 'Photograph the place and the truck from all sides, write or record what happened, then tap the button below.', ur: 'جگہ اور گاڑی کی ہر طرف سے تصویریں لیں، لکھیں یا ریکارڈ کریں کیا ہوا، پھر نیچے والا بٹن دبائیں۔', ps: 'د ځای او موټر له هرې خوا عکسونه واخلئ، ولیکئ یا ثبت کړئ چې څه وشول، بیا لاندې تڼۍ کېکاږئ.' } }
  ],
  abs: [
    { tab: 'home', sel: '[data-act=absent]', s: { ar: 'اضغط «{notWorked}».', en: 'Tap «{notWorked}».', ur: '«{notWorked}» دبائیں۔', ps: '«{notWorked}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#xo)', s: { ar: 'اختر السبب، واكتب أو سجّل بصوتك. إذا مريض أرفق التقرير. بعدين اضغط «{send}».', en: 'Choose the reason and write or record your voice. If sick attach the report. Then tap «{send}».', ur: 'وجہ چنیں، لکھیں یا آواز ریکارڈ کریں۔ بیمار ہوں تو رپورٹ لگائیں۔ پھر «{send}» دبائیں۔', ps: 'لامل وټاکئ، ولیکئ یا غږ ثبت کړئ. که ناروغ یاست راپور ورزیات کړئ. بیا «{send}» کېکاږئ.' } }
  ],
  ot: [
    { tab: 'home', sel: 'section:has(#otc)', s: { ar: 'حط علامة هنا إذا بتداوم أوفر تايم.', en: 'Tick here if you are working overtime.', ur: 'اوور ٹائم کرنا ہو تو یہاں نشان لگائیں۔', ps: 'که اوور ټایم کوئ دلته نښه کړئ.' } },
    { sel: '.ov.in .sheet:has(#oto)', s: { ar: 'اختر السبب واضغط «{confirm}».', en: 'Choose the reason and tap «{confirm}».', ur: 'وجہ چنیں اور «{confirm}» دبائیں۔', ps: 'لامل وټاکئ او «{confirm}» کېکاږئ.' } }
  ],
  leave: [
    { tab: 'home', sel: '[data-act=annual]', s: { ar: 'في آخر يوم شغل قبل الإجازة اضغط هنا.', en: 'On your last working day before leave, tap here.', ur: 'چھٹی سے پہلے آخری کام کے دن یہاں دبائیں۔', ps: 'له رخصتۍ مخکې د کار په وروستۍ ورځ دلته کېکاږئ.' } },
    { sel: '.ov.in #y', s: { ar: 'اضغط «{confirm}».', en: 'Tap «{confirm}».', ur: '«{confirm}» دبائیں۔', ps: '«{confirm}» کېکاږئ.' } }
  ],
  pay: [
    { tab: 'month', sel: '.wbody .kpis, .wbody section.card', info: 1, s: { ar: 'هنا أيامك وساعاتك ومستحقك لين اليوم. انزل تحت تشوف كل يوم: ✓ كامل، ⚠ ناقص، ✕ ما سجلت.', en: 'Here are your days, hours and earnings so far. Scroll down to see each day: ✓ full, ⚠ short, ✕ not recorded.', ur: 'یہاں آپ کے دن، گھنٹے اور آج تک کی کمائی ہے۔ نیچے ہر دن دیکھیں: ✓ پورا، ⚠ کم، ✕ درج نہیں۔', ps: 'دلته ستاسو ورځې، ساعتونه او تر نن ګټه ده. لاندې هره ورځ وګورئ: ✓ بشپړه، ⚠ کمه، ✕ نه ده ثبت.' } }
  ],
  adv: [
    { tab: 'inbox', sel: '#vf', s: { ar: 'اكتب مبلغ السلفة هنا واضغط «{send}».', en: 'Type the advance amount here and tap «{send}».', ur: 'یہاں ایڈوانس کی رقم لکھیں اور «{send}» دبائیں۔', ps: 'دلته د پور اندازه ولیکئ او «{send}» کېکاږئ.' } }
  ],
  msg: [
    { tab: 'inbox', sel: '#mf', s: { ar: 'اكتب رسالتك هنا واضغط «{send}». وتقدر تسجّلها بصوتك.', en: 'Write your message here and tap «{send}». You can also record your voice.', ur: 'یہاں پیغام لکھیں اور «{send}» دبائیں۔ آواز بھی ریکارڈ کر سکتے ہیں۔', ps: 'دلته خپل پیغام ولیکئ او «{send}» کېکاږئ. غږ هم ثبتولی شئ.' } }
  ],
  warn: [
    { tab: 'inbox', sel: '.warnrow', s: { ar: 'اضغط على الإنذار واقرأ الخطاب، بعدين أقر بالاستلام بصورة وجهك. وإذا عندك اعتراض اكتبه.', en: 'Tap the warning and read the letter, then confirm receipt with a selfie. If you disagree, write your objection.', ur: 'وارننگ پر دبائیں اور خط پڑھیں، پھر سیلفی سے وصولی کی تصدیق کریں۔ اعتراض ہو تو لکھیں۔', ps: 'پر خبرتیا کېکاږئ او لیک ولولئ، بیا د خپل عکس سره ترلاسه کول تایید کړئ. که اعتراض لرئ ولیکئ.' } }
  ],
  docs: [
    { tab: 'docs', sel: '[data-act=doc]', s: { ar: 'اضغط «{docUpd}» جنب الوثيقة اللي بتخلص.', en: 'Tap «{docUpd}» next to the expiring document.', ur: 'ختم ہونے والے کاغذ کے ساتھ «{docUpd}» دبائیں۔', ps: 'د ختمېدونکي کاغذ تر څنګ «{docUpd}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#ds)', s: { ar: 'اكتب التاريخ الجديد، وصوّر الوثيقة الجديدة، واضغط «{save}».', en: 'Enter the new date, photograph the new document and tap «{save}».', ur: 'نئی تاریخ لکھیں، نئے کاغذ کی تصویر لیں اور «{save}» دبائیں۔', ps: 'نوې نېټه ولیکئ، د نوي کاغذ عکس واخلئ او «{save}» کېکاږئ.' } }
  ],
  lang: [
    { sel: '.whead .lg', info: 1, s: { ar: 'من هنا تختار لغتك.', en: 'Choose your language here.', ur: 'یہاں سے اپنی زبان چنیں۔', ps: 'دلته خپله ژبه وټاکئ.' } }
  ],
  tyre: [
    { tab: 'jobs', sel: '[data-act=tyreNew]', s: { ar: 'اضغط «{tyreBtn}».', en: 'Tap «{tyreBtn}».', ur: '«{tyreBtn}» دبائیں۔', ps: '«{tyreBtn}» کېکاږئ.' } },
    { sel: '.ov.in .sheet:has(#to)', s: { ar: 'اختر القلاب وكم كفر ومكانها، بعدين اضغط زر تصوير الفيديو.', en: 'Choose the truck, how many tyres and where, then tap the video button.', ur: 'ٹرک، ٹائروں کی تعداد اور جگہ چنیں، پھر ویڈیو والا بٹن دبائیں۔', ps: 'ټرک، د ټایرونو شمېر او ځای وټاکئ، بیا د ویډیو تڼۍ کېکاږئ.' } },
    { sel: '.ov.in #cs', s: { ar: 'ابدأ بلوحة القلاب، بعدين امش للكفرات وصوّر كل كفر غيرته. اضغط هنا للبداية، ومرة ثانية للإيقاف، وبعدها تأكيد.', en: 'Start with the number plate, then walk to each tyre you changed. Tap here to start, again to stop, then confirm.', ur: 'پہلے نمبر پلیٹ، پھر ہر بدلے ہوئے ٹائر کی ویڈیو بنائیں۔ شروع کرنے کے لیے یہاں دبائیں، روکنے کے لیے دوبارہ، پھر تصدیق۔', ps: 'لومړی نمبر پلېټ، بیا د هر بدل شوي ټایر ویډیو واخلئ. د پیل لپاره دلته کېکاږئ، د درولو لپاره بیا، بیا تایید.' } },
    { sel: '.ov.in #to', s: { ar: 'اضغط «{save}».', en: 'Tap «{save}».', ur: '«{save}» دبائیں۔', ps: '«{save}» کېکاږئ.' } }
  ],
  jobs: [
    { tab: 'jobs', sel: '[data-act=jobTake]', s: { ar: 'اضغط «{take}» على الطلب.', en: 'Tap «{take}» on the job.', ur: 'درخواست پر «{take}» دبائیں۔', ps: 'پر غوښتنه «{take}» کېکاږئ.' } },
    { sel: '[data-act=jobArrive]', s: { ar: 'لما توصل للمعدة اضغط هنا وصوّر نفسك.', en: 'When you reach the truck tap here and take a selfie.', ur: 'گاڑی کے پاس پہنچ کر یہاں دبائیں اور سیلفی لیں۔', ps: 'چې موټر ته ورسېدئ دلته کېکاږئ او خپل عکس واخلئ.' } },
    { sel: '[data-act=jobDone]', s: { ar: 'بعد ما تخلص اضغط «{finish}» وصوّر الشغل.', en: 'When finished tap «{finish}» and photograph the work.', ur: 'کام ختم ہونے پر «{finish}» دبائیں اور کام کی تصویر لیں۔', ps: 'چې کار پای ته ورسېد «{finish}» کېکاږئ او د کار عکس واخلئ.' } }
  ]
};
// خطوات الأسئلة الإضافية
const S1 = (ar, en, ur, ps) => ({ ar, en, ur, ps });
Object.assign(TOURS, {
  forgot: [
    { tab: 'home', sel: '.warnc [data-act=out]', s: S1('اضغط «{checkOut}» اللي في كرت أمس.', 'Tap «{checkOut}» on yesterday\'s card.', 'کل والے کارڈ میں «{checkOut}» دبائیں۔', 'د پرون په کارت کې «{checkOut}» کېکاږئ.') },
    { sel: '.ov.in #nv', s: GS.meter }, { sel: '.ov.in #cs', s: GS.selfie }],
  short: [
    { tab: 'home', sel: '[data-act=short]', s: S1('اضغط هذا الزر الأحمر.', 'Tap this red button.', 'یہ سرخ بٹن دبائیں۔', 'دا سره تڼۍ کېکاږئ.') },
    { sel: '.ov.in .sheet:has(#xo)', s: S1('اكتب السبب أو سجّله بصوتك، بعدين اضغط «{send}».', 'Write the reason or record your voice, then tap «{send}».', 'وجہ لکھیں یا آواز ریکارڈ کریں، پھر «{send}» دبائیں۔', 'لامل ولیکئ یا غږ ثبت کړئ، بیا «{send}» کېکاږئ.') }],
  report: [{ tab: 'home', sel: '[data-act=report]', s: S1('اضغط هنا وصوّر التقرير الطبي.', 'Tap here and photograph the medical report.', 'یہاں دبائیں اور میڈیکل رپورٹ کی تصویر لیں۔', 'دلته کېکاږئ او د طبي راپور عکس واخلئ.') }],
  exst: [{ tab: 'month', sel: '.wbody .days', info: 1, s: S1('جنب كل يوم فيه عذر تشوف حالته: قيد المراجعة، احتُسب، أو لم يُحتسب.', 'Next to each day with an excuse you see its status: under review, accepted or not accepted.', 'ہر عذر والے دن کے ساتھ اس کی حالت لکھی ہے: زیر غور، منظور یا نامنظور۔', 'د هرې عذر لرونکې ورځې تر څنګ یې حالت لیکل شوی: د کتنې لاندې، ومنل شو یا ونه منل شو.') }],
  endStop: [{ tab: 'home', sel: '[data-act=stopEnd]', s: S1('اضغط «{endStop}».', 'Tap «{endStop}».', '«{endStop}» دبائیں۔', '«{endStop}» کېکاږئ.') }],
  techCancel: [{ tab: 'home', sel: '.wbody .jobc', info: 1, s: S1('هذا طلبك. من هنا تتصل بالبنشري أو تلغي الطلب.', 'This is your request. From here you can call the tyre-man or cancel.', 'یہ آپ کی درخواست ہے۔ یہاں سے پنکچر والے کو کال کریں یا منسوخ کریں۔', 'دا ستاسو غوښتنه ده. له دې ځایه پنچر والا ته زنګ ووهئ یا یې لغوه کړئ.') }],
  rcpt: [{ tab: 'home', sel: '.rcptc[onclick^="wRcptSign"]', s: S1('اضغط على السند، وقّع بإصبعك وصوّر وجهك.', 'Tap the receipt, sign with your finger and take a selfie.', 'رسید پر دبائیں، انگلی سے دستخط کریں اور سیلفی لیں۔', 'پر رسید کېکاږئ، په ګوته لاسلیک وکړئ او خپل عکس واخلئ.') }],
  ts: [{ tab: 'home', sel: '.rcptc[onclick^="wTsOpen"]', s: S1('اضغط هنا تفتح كشف دوامك.', 'Tap here to open your timesheet.', 'ٹائم شیٹ کھولنے کے لیے یہاں دبائیں۔', 'د حاضرۍ پاڼې د خلاصولو لپاره دلته کېکاږئ.') }],
  oldmonth: [{ tab: 'month', sel: '#wym', info: 1, s: S1('من هنا تختار الشهر.', 'Choose the month here.', 'یہاں سے مہینہ چنیں۔', 'دلته میاشت وټاکئ.') }],
  qerr: [{ tab: 'home', sel: '#qre', s: S1('اضغط هنا عشان يعيد الإرسال.', 'Tap here to send again.', 'دوبارہ بھیجنے کے لیے یہاں دبائیں۔', 'د بیا لېږلو لپاره دلته کېکاږئ.') }],
  jmedia: [{ tab: 'jobs', sel: '.jobc:has([data-act=jobDone])', info: 1, s: S1('صوّر الشغل بزر الصورة أو الفيديو، وبعدين اضغط «{finish}».', 'Photograph the work with the photo or video button, then tap «{finish}».', 'تصویر یا ویڈیو بٹن سے کام کی تصویر لیں، پھر «{finish}» دبائیں۔', 'د عکس یا ویډیو تڼۍ سره د کار عکس واخلئ، بیا «{finish}» کېکاږئ.') }],
  release: [{ tab: 'jobs', sel: '[data-act=jobRelease]', s: S1('اضغط هنا عشان يرجع الطلب لبنشري ثاني.', 'Tap here to give the job back for another tyre-man.', 'درخواست دوسرے پنکچر والے کو دینے کے لیے یہاں دبائیں۔', 'غوښتنه بل پنچر والا ته د ورکولو لپاره دلته کېکاږئ.') }],
  self: [{ tab: 'jobs', sel: '[data-act=jobSelf]', s: S1('اضغط «{selfJob}».', 'Tap «{selfJob}».', '«{selfJob}» دبائیں۔', '«{selfJob}» کېکاږئ.') }]
});
TOURS.maint = TOURS.tech;
TOURS.late = TOURS.in; TOURS.chk = TOURS.in;

/* ---------- المحرك ---------- */
// الإدارة (المدير التنفيذي والمشرف) عربي فقط، وجولاتها في ATOURS (aassist.js)
const gStaff = () => S.kind === 'staff';
const gLg = () => gStaff() ? 'ar' : S.lang;
const gT = () => GUIDE_UI[gLg()] || GUIDE_UI.ar;
const gTxt = s => gStaff() ? s.ar : asFill(s[S.lang] || s.ar);
// تطبيق الحسابات (acc.html) له جولاته في CTOURS (cassist.js)، وصفحاته بالرابط (#/route) بدل A.tab
const gAcc = () => typeof CTOURS !== 'undefined';
const gTours = () => gAcc() ? CTOURS : gStaff() ? (typeof ATOURS !== 'undefined' ? ATOURS : {}) : TOURS;
const gList = () => gAcc() ? CASST : gStaff() ? AASST : ASST;
let GUIDE = null;
(function () {
  const st = document.createElement('style');
  st.textContent = `.gring{position:fixed;z-index:99990;border:3px solid #F2B530;border-radius:14px;box-shadow:0 0 0 9999px rgba(10,14,30,.55);pointer-events:none;transition:all .2s;animation:gpulse 1.3s infinite}
@keyframes gpulse{50%{outline:6px solid rgba(242,181,48,.45);outline-offset:4px}}
.ghand{position:fixed;z-index:99991;font-size:34px;pointer-events:none;animation:gtap 1s infinite}@keyframes gtap{50%{transform:translateY(8px)}}
.gbub{position:fixed;inset-inline:12px;z-index:99992;background:#fff;color:#1b1f2e;border-radius:18px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:17px;line-height:1.8}
.gbub .gn{font-size:13px;color:#F2B530;letter-spacing:3px}.gbub .row2{margin-top:8px}.gbub button{min-height:44px}`;
  document.head.appendChild(st);
})();
// العنصر يعتبر ظاهر إذا كان معروض، ولو فيه نافذة مفتوحة لازم يكون داخل آخر نافذة
function gVisible(sel) {
  const ovs = [...document.querySelectorAll('.ov.in')], top = ovs[ovs.length - 1];
  for (const e of document.querySelectorAll(sel)) {
    if (!e.getClientRects().length || e.closest('[hidden]')) continue;
    if (top && !top.contains(e)) continue;
    if (!top && e.closest('.ov')) continue;
    return e;
  }
  return null;
}
function guideEnd(msg) {
  if (!GUIDE) return; clearInterval(GUIDE.iv); cancelAnimationFrame(GUIDE.raf);
  GUIDE.ring.remove(); GUIDE.hand.remove();
  if (msg) { GUIDE.bub.querySelector('.gtx').textContent = msg; GUIDE.bub.querySelector('.row2').innerHTML = ''; speak(msg); const b = GUIDE.bub; setTimeout(() => b.remove(), 2500); }
  else { GUIDE.bub.remove(); voiceStop(); }
  GUIDE = null;
}
function guideStart(k) {
  const steps = gTours()[k]; if (!steps) return;
  guideEnd();
  const U = gT(), ring = document.createElement('div'), hand = document.createElement('div'), bub = document.createElement('div');
  ring.className = 'gring'; hand.className = 'ghand'; hand.textContent = '👆'; bub.className = 'gbub'; bub.dir = gStaff() ? 'rtl' : t().dir;
  bub.innerHTML = `<div class="gn"></div><div class="gtx"></div><div class="row2"><button class="ghost" id="gl">🔊</button><button class="ghost" id="gx">${esc(U.end)}</button></div>`;
  document.body.append(ring, hand, bub);
  const G = GUIDE = { k, steps, i: -1, el: null, ring, hand, bub, t0: Date.now(), gone: 0 };
  bub.querySelector('#gl').onclick = () => G.i >= 0 && speak(gTxt(steps[G.i].s));
  bub.querySelector('#gx').onclick = () => guideEnd();
  const go = i => {
    const st = steps[i];
    if (st.done && st.done() && i < steps.length - 1) return go(i + 1);   // الخطوة متسوية من قبل
    G.i = i; G.el = null; G.t0 = Date.now(); G.gone = 0;
    if (gAcc()) {
      const cur = (location.hash.slice(2) || 'home').split('/')[0];
      const diff = Object.entries(st.set || {}).some(([x, v]) => AC[x] !== v);
      if (st.route && (cur !== st.route || diff)) {
        Object.assign(AC, st.set || {});
        if (cur !== st.route) window.go(st.route); else render();
      }
    } else if (gStaff()) {
      // يفتح الصفحة المطلوبة (ومعها القسم الفرعي في set)، إلا إذا كان فاتح ملف عامل والخطوة تسمح
      const kv = st.keepView === 'slip' ? A.slip : st.keepView ? A.view : null;
      const need = st.tab && !kv && (A.tab !== st.tab || A.view || A.slip || Object.entries(st.set || {}).some(([x, v]) => A[x] !== v));
      if (need) { A.tab = st.tab; A.view = null; A.slip = null; Object.assign(A, st.set || {}); aRender(); window.scrollTo(0, 0); }
    } else if (st.tab && W.tab !== st.tab) { W.tab = st.tab; wRender(); }
    bub.querySelector('.gn').textContent = steps.length > 1 ? '●'.repeat(i + 1) + '○'.repeat(steps.length - i - 1) : '';
    bub.querySelector('.gtx').textContent = gTxt(st.s);
    const r2 = bub.querySelector('.row2'); r2.querySelector('#gk')?.remove();
    if (st.info) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'gk'; b.textContent = U.ok; b.onclick = () => guideEnd(); r2.appendChild(b); }
    speak(gTxt(st.s));
  };
  // يتابع الشاشة: يرسم الدائرة على الزر، وينتقل للخطوة الجاية أول ما تظهر
  const place = () => {
    const e = G.el;
    if (e && document.contains(e) && e.getClientRects().length) {
      const r = e.getBoundingClientRect(), p = 6;
      Object.assign(ring.style, { display: '', left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
      const low = r.top + r.height / 2 > innerHeight / 2;
      Object.assign(bub.style, low ? { top: '12px', bottom: 'auto' } : { bottom: '12px', top: 'auto' });
      Object.assign(hand.style, { display: steps[G.i].info || r.height > 160 ? 'none' : '', left: Math.min(innerWidth - 44, r.left + r.width / 2 - 14) + 'px', top: Math.min(innerHeight - 44, r.bottom - 6) + 'px' });
    } else { ring.style.display = 'none'; hand.style.display = 'none'; }
    G.raf = requestAnimationFrame(place);
  };
  G.iv = setInterval(() => {
    if (GUIDE !== G) return;
    const sd = steps[G.i].done;   // خطوة زرها يبقى ظاهر بعد الضغط: تخلص لما يتحقق شرطها
    if (sd && sd()) { if (G.i < steps.length - 1) go(G.i + 1); else guideEnd(U.done); return; }
    const cur = gVisible(steps[G.i].sel);
    if (cur) {
      if (cur !== G.el) { G.el = cur; G.seen = true; cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      G.gone = 0; return;
    }
    for (let j = G.i + 1; j < steps.length; j++) if (gVisible(steps[j].sel)) { go(j); return; }
    if (!G.seen) { if (Date.now() - G.t0 > 2500 && G.i === 0) { const a = gList().find(x => x.k === k); guideEnd(); return missSheet(a); } return; }
    // آخر خطوة: لما يختفي عنصرها من الصفحة نهائياً يكون خلص
    if (G.i === steps.length - 1 && G.el && !document.contains(G.el)) { if (!G.gone) G.gone = Date.now(); else if (Date.now() - G.gone > 900) return guideEnd(U.done); }
    if (Date.now() - G.t0 > 180000) guideEnd();
  }, 250);
  go(0); G.seen = false; place();
}
function missSheet(a) {
  if (!a) return;
  const U = gT(), T = gStaff() ? L.ar : t(), txt = gStaff() ? a.a.ar : asFill(a.a[S.lang] || a.a.ar), el = sheet(`<p class="mut">${esc(U.miss)}</p><div class="card asans"><b>${esc(a.q[S.lang] || a.q.ar)}</b><p class="big2">${esc(txt)}</p></div><div class="row2"><button class="ghost" id="ml">${esc(T.listen)}</button><button class="btn" id="mc">${esc(T.close)}</button></div>`, T.dir);
  el.q('#ml').onclick = () => speak(txt); el.q('#mc').onclick = () => { voiceStop(); el.close(); };
  speak(txt);
}

/* ---------- كل النصوص اللي لها صوت جاهز (يستخدمها مولّد الأصوات) ---------- */
/* ---------- «وش في هالصفحة؟»: يقرأ الصفحة المفتوحة بنفسه (العناوين والأزرار) ----------
   يشتغل تلقائياً مع أي قسم أو زر ينضاف للتطبيق مستقبلاً، بدون ما نكتب له شي */
const PAGE_INTRO = 'هذي الأشياء الموجودة في هالصفحة. اضغط على أي واحد وأوريك مكانه.';
function pageScan(root) {
  if (!root) return [];
  const out = [], seen = new Set();
  root.querySelectorAll('h2, h3, h4, button, label.btn').forEach(e => {
    if (!e.getClientRects().length || e.closest('.asfab, .ov, .docov, .bnav, nav, .mtabs, td, .codes, .li, .rw, .tsw') || e.matches('.xs, .icb, .lnk, .back, [aria-label="?"], .hq')) return;
    let t = (e.innerText || e.textContent || '').replace(/\s+/g, ' ').replace(/\s*[?؟ⓘ]$/, '').trim();
    if (t.length < 2) return;
    if (t.length > 64) t = t.slice(0, 62) + '…';
    if (seen.has(t)) return; seen.add(t);
    out.push({ t, el: e, h: /^H/.test(e.tagName) });
  });
  return out.slice(0, 40);
}
function pageFlash(el) {
  if (!el || !el.isConnected) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('pgflash'); setTimeout(() => el.classList.remove('pgflash'), 3000);
}
(function () { const s = document.createElement('style'); s.textContent = '.pgflash{outline:3px solid #f59e0b!important;outline-offset:4px;border-radius:10px;animation:pgf 1s ease-in-out 3}@keyframes pgf{50%{outline-color:transparent}}.aspg{display:block;width:100%;text-align:start;padding:10px 12px;margin:4px 0;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--card,#fff);font:inherit}.aspg.h{font-weight:700}.aspgb{width:100%;margin:6px 0 2px}'; document.head.appendChild(s); })();
// قائمة «وش في هالصفحة» داخل المساعد: L_ مكان القائمة، close يقفل المساعد، back يرجع
function pageScanList(L_, root, name, close, back) {
  const items = pageScan(root);
  L_.innerHTML = `<h4 class="ascat">🗂 الموجود في «${esc(name)}»</h4><p class="mut sm">${esc(PAGE_INTRO)}</p>`
    + (items.map((x, i) => `<button class="aspg${x.h ? ' h' : ''}" data-i="${i}">${x.h ? '📌 ' : '🔘 '}${esc(x.t)}</button>`).join('') || '<p class="mut">ما فيه شي ظاهر في هالصفحة الحين.</p>')
    + '<button class="ghost wide" id="aspgb">رجوع</button>';
  L_.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const it = items[+b.dataset.i]; close(); setTimeout(() => pageFlash(it.el), 320); });
  L_.querySelector('#aspgb').onclick = back;
  L_.scrollTop = 0; speak(PAGE_INTRO, 'ar');
}

function voiceTexts() {
  const keep = S.lang, out = {};
  for (const lg of VOICE_LANGS) {
    S.lang = lg; const T = t(), set = new Set();
    ASST.forEach(x => set.add(asFill(x.a[lg] || x.a.ar)));
    Object.values(TOURS).forEach(st => st.forEach(s => set.add(gTxt(s.s))));
    set.add(GUIDE_UI[lg].done);
    if (typeof SM_SAY !== 'undefined' && SM_SAY[lg]) Object.entries(SM_SAY[lg]).forEach(([k, v]) => k !== 'listen' && set.add(v));
    Object.values(T.help || {}).forEach(h => typeof h === 'string' && set.add(h));
    if (lg === 'ar') set.add(PAGE_INTRO);
    if (typeof NEWS !== 'undefined') NEWS.forEach(n => n.b[lg] && set.add(n.b[lg]));
    if (lg === 'ar' && typeof AASST !== 'undefined') { AASST.forEach(x => set.add(x.a.ar)); Object.values(ATOURS).forEach(st => st.forEach(s => set.add(s.s.ar))); }
    (T.terms || []).concat(T.termsNS ? [T.termsNS] : []).forEach(x => set.add(voiceNum(x, lg)));
    out[lg] = [...set].map(s => s.trim()).filter(Boolean);
  }
  S.lang = keep; return out;
}

/* =====================================================================
   محرك الفهم (بديل قريب من الذكاء الصناعي، يشتغل داخل الجوال بدون نت ولا أي جهة برّا)
   - يوحّد الكتابة (أ/ا، ة/ه، ي/ى، أوردو/بشتو)، ويشيل البادئات واللواحق (ال، و، ب… ات، ين، ها…)
   - يعرف المرادفات باللهجة: أشيل = أحذف = ألغي، وين = فين، قلاب = معدة = سيارة…
   - يرتب الأجوبة بوزن الكلمة (الكلمة النادرة أهم)، ويتحمّل غلطة حرف
   - إذا ما لقى جواب جاهز، يدوّر في الصفحة المفتوحة نفسها ويأشّر على الزر
   ===================================================================== */
const NLU_N = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ةۃ]/g, 'ه').replace(/[ىیيې]/g, 'ي').replace(/[کك]/g, 'ك').replace(/[ہھ]/g, 'ه').replace(/[ګگ]/g, 'گ').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\p{L}\p{N}\s]/gu, ' ');
const NLU_SYN = [
  ['add', 'اضيف ضيف اضافه اسجل سجل تسجيل ادخل دخل احط حط اعبي انشئ جديد زود ازيد اكتب add new create register'],
  ['del', 'احذف حذف امسح مسح اشيل شيل اشطب شطب الغي الغاء اكنسل كنسل delete remove cancel'],
  ['edit', 'اعدل عدل تعديل اغير غير تغيير اصلح صحح تصحيح احدث حدث تحديث غلط خطا edit change update wrong'],
  ['where', 'وين فين مكان الاقي القى لقيت اين where'],
  ['see', 'اشوف شوف اعرف عرض اطلع طلع اتابع متابعه see show view check'],
  ['print', 'اطبع طباعه طبع pdf بي دي اف print'],
  ['send', 'ارسل رسل ارسال ابعث بعث اوصل send'],
  ['ok', 'اعتمد اعتماد معتمد اوافق موافقه وافق اقبل قبول approve accept'],
  ['no', 'ارفض رفض مرفوض reject'],
  ['forgive', 'اسامح مسامحه سامح اعفي عفو forgive'],
  ['worker', 'عامل عمال العامل سواق سائق سايق موظف شغيل driver worker مزدور'],
  ['staff', 'مشرف محاسب مدير اداره supervisor accountant manager'],
  ['truck', 'قلاب قلابات معده معدات سياره سيارات شاحنه دينا truck گاڑی موټر'],
  ['pay', 'راتب رواتب معاش فلوس اجر اجره مستحق مستحقات يومية يوميه salary pay تنخواه معاش'],
  ['slip', 'تمشيط تماشيط كشف حساب ورقه timesheet slip'],
  ['adv', 'سلفه سلف قرض دين ديون مديونيه advance loan ایڈوانس پور'],
  ['abs', 'غياب غايب غاب ماجا ماحضر absent'],
  ['late', 'تاخير متاخر تاخر تاخرت late دير'],
  ['ot', 'اوفر اوفرتايم اضافي اضافيه overtime اوور'],
  ['exc', 'عذر اعذار سبب excuse عذر'],
  ['leave', 'اجازه اجازات اجازة اوف عطله leave چھٹي'],
  ['doc', 'اقامه اقامات رخصه رخص وثيقه وثائق بطاقه هويه جواز استماره تامين فحص iqama license document'],
  ['tyre', 'بنشري بنشر كفر كفرات تاير بنچر puncture tyre پنكچر'],
  ['fuel', 'ديزل وقود بنزين تعبئه تفويل diesel fuel'],
  ['warn', 'انذار انذارات جزاء جزاءات عقوبه مخالفه مخالفات خصم warning'],
  ['code', 'كود رمز دخول باسوورد كلمه المرور code login'],
  ['proj', 'مشروع مشاريع موقع مواقع project'],
  ['exp', 'مصروف مصاريف مصروفات فاتوره فواتير expense invoice'],
  ['inst', 'قسط اقساط تقسيط عقد عقود'],
  ['cli', 'عميل عملاء جهه جهات شركه شركات client'],
  ['rcpt', 'سند سندات ايصال استلام توقيع receipt'],
  ['stamp', 'ختم كليشه ترويسه شعار stamp'],
  ['msg', 'رساله رسائل محادثه message'],
  ['phone', 'جوال جواله جوالي تلفون موبايل phone'],
  ['report', 'تقرير تقارير احصائيات report'],
  ['shift', 'شفت شفتات دوام الدوام وقت ليلي نهاري shift'],
  ['att', 'حضور حاضر بصمه بصمت سجلت انصراف خروج attendance'],
  ['photo', 'صوره صور سيلفي كاميرا تصوير photo selfie'],
  ['stock', 'مخزون مستودع زيت كفرات stock'],
  ['month', 'شهر الشهر اشهر نهايه month'],
  ['broke', 'خربان خربت عطل معطل تعطل خراب عطلان broken'],
  ['acc', 'حادث حوادث صدم صدمه accident']
];
const NLU_PRE = ['وبال', 'فال', 'بال', 'كال', 'وال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل'], NLU_SUF = ['يات', 'ات', 'ين', 'ون', 'وا', 'ها', 'هم', 'كم', 'نا', 'ني', 'تي', 'ته', 'يه', 'ه', 'ي', 'ك'];
function nluStem(w) {
  for (const p of NLU_PRE) if (w.startsWith(p) && w.length - p.length >= 3) { w = w.slice(p.length); break; }
  for (const s of NLU_SUF) if (w.endsWith(s) && w.length - s.length >= 3) { w = w.slice(0, -s.length); break; }
  return w;
}
const NLU_MAP = (() => { const m = new Map(); NLU_SYN.forEach(([id, ws]) => NLU_N(ws).split(/\s+/).forEach(w => { m.set(w, id); m.set(nluStem(w), id); })); return m; })();
const NLU_STOP = new Set(NLU_N('كيف متى ليش اللي هذا هذي هاذا هذه عندي ابغى ابي ابغا ودي يبغى ابا لو اذا ممكن طيب يعني شي شيء ايش وش في من على الى عن مع او ثم بس كل هو هي انا انت حق حقي حقه ما لا لما زي مثل كذا هنا هناك يا how what the can and is to a i my کیا کیسے میں میرا ہے کو څنګه زما چېرته څه').split(/\s+/));
// كلمات النص ← جذور + معاني
function nluTok(s) {
  const out = [];
  NLU_N(s).split(/\s+/).forEach(w => {
    if (!w || NLU_STOP.has(w)) return;
    const st = nluStem(w), c = NLU_MAP.get(w) || NLU_MAP.get(st);
    if (c) out.push('#' + c);
    if (st.length >= 2) out.push(st);
  });
  return out;
}
const NLU_IDX = new WeakMap();
function nluIndex(list) {
  let I = NLU_IDX.get(list); if (I) return I;
  const txt = v => v && typeof v === 'object' ? Object.values(v).join(' ') : String(v || '');
  const docs = list.map(x => { const f = new Map(), add = (s, wt) => nluTok(s).forEach(t => f.set(t, Math.max(f.get(t) || 0, wt))); add(txt(x.a), 1); add(x.kw, 2); add(txt(x.q), 3); return f; });
  const df = new Map(); docs.forEach(d => d.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const words = [...df.keys()].filter(t => t[0] !== '#' && t.length >= 4);
  I = { docs, df, n: list.length, words }; NLU_IDX.set(list, I); return I;
}
const nluNear = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
// يرتب القائمة حسب قرب كل سؤال من كلام المستخدم. يرجع [{x, s}] ، s = الدرجة (0..1 تقريباً)
function nluRank(q, list, extra) {
  const I = nluIndex(list); let qt = [...new Set(nluTok(q).concat(extra ? nluTok(extra) : []))]; if (!qt.length) return [];
  // كلمة ما يعرفها: يدوّر على أقرب كلمة فيها غلطة حرف
  qt = qt.flatMap(t => t[0] === '#' || I.df.has(t) || t.length < 4 ? [t] : (I.words.find(w => nluNear(t, w)) ? [I.words.find(w => nluNear(t, w))] : [t]));
  const idf = t => Math.log(1 + I.n / (I.df.get(t) || .5)), max = qt.reduce((s, t) => s + idf(t) * 3, 0) || 1;
  return list.map((x, i) => { const d = I.docs[i]; let s = 0; qt.forEach(t => { const w = d.get(t); if (w) s += idf(t) * w; }); return { x, s: s / max }; })
    .filter(r => r.s > 0.04).sort((a, b) => b.s - a.s).filter((r, i, R) => r.s >= Math.max(.08, R[0].s * .35));
}
// متأكد من الجواب الأول؟ (درجة عالية وفرق واضح عن الثاني)
const nluSure = r => !!(r[0] && ((r[0].s >= 0.45 && (!r[1] || r[0].s >= r[1].s * 1.05)) || (r[0].s >= 0.3 && (!r[1] || r[0].s >= r[1].s * 1.3))));
// يدوّر في الصفحة المفتوحة على زر أو عنوان قريب من الكلام (يشمل أي ميزة جديدة تلقائياً)
function nluPage(q, root) {
  if (!root || typeof pageScan !== 'function') return [];
  const qt = nluTok(q).filter(t => t[0] !== '#' ? t.length >= 3 : true); if (!qt.length) return [];
  return pageScan(root).map(it => { const tt = new Set(nluTok(it.t)); return { it, s: qt.filter(t => tt.has(t) || [...tt].some(w => w.length >= 4 && t.length >= 4 && nluNear(t, w))).length / qt.length }; })
    .filter(r => r.s >= 0.34).sort((a, b) => b.s - a.s).slice(0, 4).map(r => r.it);
}
// واجهة مشتركة: جواب مباشر + «لقيت في هالصفحة»
const NLU_UI = { ar: ['💡 أقرب جواب لسؤالك (وتحته أسئلة قريبة لو مو هذا قصدك)', '🔊 اسمع الجواب', '🔎 لقيت في هالصفحة', 'اضغط عليه وأأشّر لك مكانه', '👆 ورّني كيف'], en: ['💡 Best answer', '🔊 Listen', '🔎 Found on this page', 'Tap to see where it is', '👆 Show me'], ur: ['💡 بہترین جواب', '🔊 سنیں', '🔎 اس صفحے پر ملا', 'دبائیں، جگہ دکھاؤں گا', '👆 دکھائیں'], ps: ['💡 غوره ځواب', '🔊 واورئ', '🔎 په دې پاڼه کې', 'کېکاږئ، ځای به یې وښیم', '👆 راته وښایه'] };
function nluAnsHtml(x, lg) {
  const U = NLU_UI[lg] || NLU_UI.ar, q = x.q[lg] || x.q.ar, a = x.a[lg] || x.a.ar;
  const tour = (typeof ATOURS !== 'undefined' && ATOURS[x.k]) || (typeof CTOURS !== 'undefined' && CTOURS[x.k]) || (typeof TOURS !== 'undefined' && TOURS[x.k]);
  return `<div class="axbr nlua"><small class="mut" style="display:block">${esc(U[0])}</small><b style="display:block;margin-top:4px">${esc(q)}</b><p>${esc(typeof asFill === 'function' && S.kind !== 'staff' ? asFill(a) : a)}</p><button class="btn xs" data-k="${esc(x.k)}">${esc(U[1])}${tour ? ' · ' + esc(U[4]) : ''}</button></div>`;
}
function nluPageHtml(items, lg) {
  if (!items.length) return '';
  const U = NLU_UI[lg] || NLU_UI.ar;
  return `<h4 class="ascat">${esc(U[2])}</h4><p class="mut sm">${esc(U[3])}</p>` + items.map((x, i) => `<button class="aspg" data-pf="${i}">🔘 ${esc(x.t)}</button>`).join('');
}
function nluPageBind(L_, items, close) {
  L_.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { const it = items[+b.dataset.pf]; close(); setTimeout(() => pageFlash(it.el), 320); });
}
