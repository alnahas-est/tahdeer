/* =====================================================================
   المساعد: يجاوب العامل على أسئلة استخدام التطبيق بلغته
   كله داخل الجوال: ما يرسل شي برا، ويشتغل حتى بدون نت.
   {key} في النص = اسم الزر نفسه في التطبيق بلغة العامل
   ===================================================================== */
'use strict';

const ASST_UI = {
  ar: { btn: 'المساعد', t: '🤖 المساعد', hi: 'هلا {n}! وش تبي تعرف؟ اختر سؤال أو اكتب كلمة.', ph: 'اكتب سؤالك… مثل: بنشري، راتب، تأخير', none: 'ما لقيت جواب لسؤالك.', ask: '✉ أرسل سؤالك للإدارة', asked: 'انرسل سؤالك للإدارة ✓ — الرد يجيك في الرسائل', open: 'افتح', back: '← الأسئلة', more: 'كل الأسئلة' },
  en: { btn: 'Assistant', t: '🤖 Assistant', hi: 'Hi {n}! What do you need? Pick a question or type a word.', ph: 'Type your question… e.g. tyre, salary, late', none: 'No answer found for your question.', ask: '✉ Send your question to management', asked: 'Your question was sent ✓ — the reply comes in Messages', open: 'Open', back: '← Questions', more: 'All questions' },
  ur: { btn: 'مددگار', t: '🤖 مددگار', hi: 'السلام علیکم {n}! آپ کیا جاننا چاہتے ہیں؟ سوال چنیں یا کوئی لفظ لکھیں۔', ph: 'اپنا سوال لکھیں… جیسے: پنکچر، تنخواہ، دیر', none: 'آپ کے سوال کا جواب نہیں ملا۔', ask: '✉ اپنا سوال انتظامیہ کو بھیجیں', asked: 'آپ کا سوال بھیج دیا گیا ✓ — جواب پیغامات میں آئے گا', open: 'کھولیں', back: '← سوالات', more: 'تمام سوالات' },
  ps: { btn: 'مرستندوی', t: '🤖 مرستندوی', hi: 'السلام علیکم {n}! څه غواړئ پوه شئ؟ پوښتنه وټاکئ یا یوه کلمه ولیکئ.', ph: 'خپله پوښتنه ولیکئ… لکه: پنچر، معاش، ناوخته', none: 'ستاسو د پوښتنې ځواب ونه موندل شو.', ask: '✉ خپله پوښتنه اداري ته ولېږئ', asked: 'ستاسو پوښتنه ولېږل شوه ✓ — ځواب به په پیغامونو کې راشي', open: 'خلاص کړئ', back: '← پوښتنې', more: 'ټولې پوښتنې' }
};

// tab: التبويب اللي يفتحه زر «افتح» · tech: للبنشري بس · kw: كلمات بحث إضافية
const ASST = [
  { k: 'in', tab: 'home', kw: 'حضور دوام بداية سيلفي عداد check in start attendance حاضری شروع حاضري',
    q: { ar: 'كيف أسجل بداية الدوام؟', en: 'How do I check in?', ur: 'کام شروع کیسے درج کروں؟', ps: 'د کار پیل څنګه ثبت کړم؟' },
    a: { ar: 'في الرئيسية اضغط الدائرة الكبيرة «{checkIn}». اكتب قراءة العداد، وصوّر وجهك، وبعدين افحص المعدة: لكل بند اختر سليم أو فيه مشكلة. لازم تكون قريب من موقع المشروع والـ GPS شغال.',
      en: 'On Home tap the big circle «{checkIn}». Type the meter reading, take a selfie, then check the truck: for each item choose OK or Problem. You must be near the site with GPS on.',
      ur: 'ہوم میں بڑے دائرے «{checkIn}» کو دبائیں۔ میٹر ریڈنگ لکھیں، اپنی سیلفی لیں، پھر گاڑی چیک کریں: ہر چیز کے لیے ٹھیک یا مسئلہ چنیں۔ پروجیکٹ کی جگہ کے قریب ہوں اور GPS آن ہو۔',
      ps: 'په کور کې لویه دایره «{checkIn}» کېکاږئ. د میټر شمېره ولیکئ، خپل عکس واخلئ، بیا موټر وګورئ: د هر شي لپاره سم یا ستونزه وټاکئ. د پروژې ځای ته نږدې اوسئ او GPS روښانه وي.' } },
  { k: 'late', tab: 'home', kw: 'تأخير متأخر جيت متأخر late delay دیر ناوخته',
    q: { ar: 'جيت متأخر، أقدر أسجل؟', en: 'I came late, can I check in?', ur: 'میں دیر سے آیا، کیا حاضری لگا سکتا ہوں؟', ps: 'زه ناوخته راغلم، حاضري لګولی شم؟' },
    a: { ar: 'إيه، تقدر تسجل في أي وقت لين نهاية دوامك بدون إذن. ساعاتك تنحسب من وقت ما سجلت فعلاً.',
      en: 'Yes, you can check in any time until your shift ends, no permission needed. Your hours count from when you actually checked in.',
      ur: 'جی ہاں، شفٹ ختم ہونے تک کسی بھی وقت حاضری لگا سکتے ہیں، اجازت کی ضرورت نہیں۔ آپ کے گھنٹے اصل حاضری کے وقت سے گنے جائیں گے۔',
      ps: 'هو، تر شفټ پای پورې هر وخت حاضري لګولی شئ، اجازې ته اړتیا نشته. ستاسو ساعتونه له هغه وخته حسابېږي چې حاضري مو لګولې.' } },
  { k: 'chk', tab: 'home', kw: 'فحص كفرات زيت مشكلة صورة فيديو check oil tyre problem photo چیک تیل ٹائر تصویر تېل ټایر عکس',
    q: { ar: 'في الفحص لقيت مشكلة (كفر، زيت…)، وش أسوي؟', en: 'The truck check has a problem (tyre, oil…). What do I do?', ur: 'چیک میں مسئلہ ملا (ٹائر، تیل…)، کیا کروں؟', ps: 'په کتنه کې ستونزه وموندل شوه (ټایر، تېل…)، څه وکړم؟' },
    a: { ar: 'اختر «فيه مشكلة» وصوّرها صورة أو فيديو، التصوير إلزامي. الصورة توصل للبنشري والمشرف لحالها مع الطلب.',
      en: 'Choose «Problem» and take a photo or video of it — this is required. It goes to the tyre-man and supervisor automatically.',
      ur: '«مسئلہ» چنیں اور اس کی تصویر یا ویڈیو لیں — یہ لازمی ہے۔ یہ خود بخود پنکچر والے اور سپروائزر کو پہنچ جائے گی۔',
      ps: '«ستونزه» وټاکئ او عکس یا ویډیو یې واخلئ — دا لازمي ده. دا پخپله پنچر والا او سرپرست ته ورسېږي.' } },
  { k: 'out', tab: 'home', kw: 'انصراف نهاية خروج check out end رخصت چھٹی',
    q: { ar: 'كيف أسجل نهاية الدوام؟', en: 'How do I check out?', ur: 'کام ختم کیسے درج کروں؟', ps: 'د کار پای څنګه ثبت کړم؟' },
    a: { ar: 'في آخر الدوام اضغط «{checkOut}»، واكتب قراءة العداد، وصوّر وجهك. إذا ساعاتك ناقصة يطلب منك تكتب العذر أو تسجله بصوتك.',
      en: 'At the end of work tap «{checkOut}», type the meter reading and take a selfie. If your hours are short it asks for your excuse (text or voice).',
      ur: 'کام کے آخر میں «{checkOut}» دبائیں، میٹر ریڈنگ لکھیں اور سیلفی لیں۔ اگر گھنٹے کم ہوں تو عذر لکھیں یا آواز میں ریکارڈ کریں۔',
      ps: 'د کار په پای کې «{checkOut}» کېکاږئ، د میټر شمېره ولیکئ او خپل عکس واخلئ. که ساعتونه کم وي، عذر ولیکئ یا په غږ یې ثبت کړئ.' } },
  { k: 'stop', tab: 'home', kw: 'توقف عطل خربان وقفت breakdown stop broken خراب رکا خراب ودرېد',
    q: { ar: 'المعدة خربت أو وقفت عن الشغل', en: 'The truck broke down / I stopped working', ur: 'گاڑی خراب ہو گئی یا کام رک گیا', ps: 'موټر خراب شو یا کار ودرېد' },
    a: { ar: 'اضغط «{stop}» واختر السبب، وصوّر العطل. إذا تبي بنشري اضغط «{reqTech}». ولما ترجع للشغل اضغط «{endStop}».',
      en: 'Tap «{stop}», pick the reason and photograph the problem. For a tyre-man tap «{reqTech}». When you are back to work tap «{endStop}».',
      ur: '«{stop}» دبائیں، وجہ چنیں اور خرابی کی تصویر لیں۔ پنکچر والے کے لیے «{reqTech}» دبائیں۔ کام پر واپس آ کر «{endStop}» دبائیں۔',
      ps: '«{stop}» کېکاږئ، لامل وټاکئ او د خرابۍ عکس واخلئ. د پنچر والا لپاره «{reqTech}» کېکاږئ. کله چې کار ته راستون شوئ «{endStop}» کېکاږئ.' } },
  { k: 'tech', tab: 'home', kw: 'بنشري بنشر كفر مبنشر tyre flat puncture پنکچر ٹائر پنچر ټایر',
    q: { ar: 'كيف أطلب بنشري؟', en: 'How do I call the tyre-man?', ur: 'پنکچر والے کو کیسے بلاؤں؟', ps: 'پنچر والا څنګه راوبلم؟' },
    a: { ar: 'في الرئيسية اضغط «{reqTech}»، واختر وش تحتاج، وتقدر تضيف صورة. الطلب يوصل للبنشري والمشرف، وتشوف حالته في الرئيسية.',
      en: 'On Home tap «{reqTech}», choose what you need and you can add a photo. It goes to the tyre-man and supervisor; you see its status on Home.',
      ur: 'ہوم میں «{reqTech}» دبائیں، ضرورت چنیں، تصویر بھی لگا سکتے ہیں۔ درخواست پنکچر والے اور سپروائزر کو جاتی ہے، اس کی حالت ہوم میں دیکھیں۔',
      ps: 'په کور کې «{reqTech}» کېکاږئ، اړتیا وټاکئ، عکس هم ورزیاتولی شئ. غوښتنه پنچر والا او سرپرست ته ځي، حالت یې په کور کې ګورئ.' } },
  { k: 'fuel', tab: 'home', kw: 'ديزل وقود بنزين تعبئة فاتورة diesel fuel ڈیزل تیل ډیزل',
    q: { ar: 'عبّيت ديزل، كيف أسجله؟', en: 'I filled diesel, how do I record it?', ur: 'ڈیزل بھروایا، کیسے درج کروں؟', ps: 'ډیزل مې واچاوه، څنګه یې ثبت کړم؟' },
    a: { ar: 'اضغط «{fuelBtn}»، وصوّر الفاتورة، واكتب المبلغ. اللترات اختيارية.',
      en: 'Tap «{fuelBtn}», photograph the receipt and type the amount. Litres are optional.',
      ur: '«{fuelBtn}» دبائیں، رسید کی تصویر لیں اور رقم لکھیں۔ لیٹر لکھنا اختیاری ہے۔',
      ps: '«{fuelBtn}» کېکاږئ، د رسید عکس واخلئ او پیسې ولیکئ. لیټر لیکل اختیاري دي.' } },
  { k: 'acc', tab: 'home', kw: 'حادث صدمة اصطدام accident crash حادثہ ټکر پېښه',
    q: { ar: 'صار لي حادث', en: 'I had an accident', ur: 'میرا حادثہ ہو گیا', ps: 'ما ته پېښه وشوه' },
    a: { ar: 'أول شي سلامتك. بعدين اضغط «{accBtn}»، وصوّر المكان والمعدة من كل الجهات، واكتب أو سجّل بصوتك وش صار. الإدارة توصلها لحظتها.',
      en: 'Your safety first. Then tap «{accBtn}», photograph the place and the truck from all sides, and write or record what happened. Management gets it at once.',
      ur: 'پہلے اپنی حفاظت۔ پھر «{accBtn}» دبائیں، جگہ اور گاڑی کی ہر طرف سے تصویریں لیں، اور لکھیں یا آواز میں بتائیں کیا ہوا۔ انتظامیہ کو فوراً پہنچ جاتا ہے۔',
      ps: 'لومړی خپل خوندیتوب. بیا «{accBtn}» کېکاږئ، د ځای او موټر له هرې خوا عکسونه واخلئ، او ولیکئ یا په غږ ووایاست چې څه وشول. اداري ته سمدستي رسېږي.' } },
  { k: 'abs', tab: 'home', kw: 'غياب مرض ما داومت عذر مستشفى absent sick excuse hospital غیر حاضر بیمار عذر ناروغ',
    q: { ar: 'ما داومت اليوم (مرض أو ظرف)', en: 'I did not work today (sick or personal)', ur: 'آج کام نہیں کیا (بیمار یا ذاتی وجہ)', ps: 'نن مې کار ونه کړ (ناروغ یا شخصي لامل)' },
    a: { ar: 'اضغط «{notWorked}» واختر السبب. إذا مريض أرفق التقرير الطبي، وتقدر ترفقه بعدين. والإدارة تقرر تحتسب اليوم أو لا.',
      en: 'Tap «{notWorked}» and choose the reason. If sick, attach the medical report (you can add it later). Management decides if the day counts.',
      ur: '«{notWorked}» دبائیں اور وجہ چنیں۔ بیمار ہوں تو میڈیکل رپورٹ لگائیں (بعد میں بھی لگا سکتے ہیں)۔ انتظامیہ فیصلہ کرے گی کہ دن گنا جائے یا نہیں۔',
      ps: '«{notWorked}» کېکاږئ او لامل وټاکئ. که ناروغ یاست طبي راپور ورزیات کړئ (وروسته هم کېدای شي). اداره پرېکړه کوي چې ورځ حسابېږي که نه.' } },
  { k: 'ot', tab: 'home', kw: 'أوفر تايم اضافي overtime اوور ٹائم اوور ټایم',
    q: { ar: 'كيف أسجل أوفر تايم؟', en: 'How do I record overtime?', ur: 'اوور ٹائم کیسے درج کروں؟', ps: 'اوور ټایم څنګه ثبت کړم؟' },
    a: { ar: 'بعد ما تسجل الحضور، حط علامة على «{otToggle}» واختر السبب. ولا تسجل نهاية الدوام إلا وقت ما تطلع فعلاً.',
      en: 'After checking in, tick «{otToggle}» and choose the reason. Only check out when you actually leave.',
      ur: 'حاضری کے بعد «{otToggle}» پر نشان لگائیں اور وجہ چنیں۔ کام ختم اسی وقت درج کریں جب واقعی جائیں۔',
      ps: 'له حاضرۍ وروسته «{otToggle}» نښه کړئ او لامل وټاکئ. د کار پای هغه وخت ثبت کړئ چې واقعاً ځئ.' } },
  { k: 'leave', tab: 'home', kw: 'اجازة سنوية سفر leave vacation travel چھٹی سفر رخصت',
    q: { ar: 'بروح إجازة سنوية', en: 'I am going on annual leave', ur: 'میں سالانہ چھٹی پر جا رہا ہوں', ps: 'زه کلنۍ رخصتۍ ته ځم' },
    a: { ar: 'في آخر يوم شغل اضغط «{annualBtn}». الطلب يروح للإدارة، ولما ترجع تسجل حضورك عادي.',
      en: 'On your last working day tap «{annualBtn}». The request goes to management; when you return just check in as usual.',
      ur: 'آخری کام کے دن «{annualBtn}» دبائیں۔ درخواست انتظامیہ کو جاتی ہے، واپسی پر عام طرح حاضری لگائیں۔',
      ps: 'د کار په وروستۍ ورځ «{annualBtn}» کېکاږئ. غوښتنه اداري ته ځي، کله چې راستانه شوئ عادي حاضري ولګوئ.' } },
  { k: 'pay', tab: 'month', kw: 'راتب فلوس مستحق ساعات خصم salary pay money hours تنخواہ پیسے معاش پیسې',
    q: { ar: 'وين أشوف راتبي وساعاتي؟', en: 'Where do I see my salary and hours?', ur: 'تنخواہ اور گھنٹے کہاں دیکھوں؟', ps: 'معاش او ساعتونه چېرته وګورم؟' },
    a: { ar: 'في تبويب «{tab_month}» تشوف كل أيام الشهر وساعاتك ومستحقك لين اليوم. ✓ يوم كامل، ⚠ ناقص، ✕ بدون تسجيل.',
      en: 'In the «{tab_month}» tab you see every day, your hours and what you have earned so far. ✓ full, ⚠ short, ✕ not recorded.',
      ur: '«{tab_month}» ٹیب میں مہینے کے تمام دن، گھنٹے اور آج تک کی کمائی دیکھیں۔ ✓ پورا دن، ⚠ کم، ✕ درج نہیں۔',
      ps: 'په «{tab_month}» برخه کې د میاشتې ټولې ورځې، ساعتونه او تر نن پورې ګټه وګورئ. ✓ بشپړه ورځ، ⚠ کمه، ✕ نه ده ثبت.' } },
  { k: 'adv', tab: 'inbox', kw: 'سلفة سلف قرض advance loan ایڈوانس قرض پور',
    q: { ar: 'أبي سلفة', en: 'I want a salary advance', ur: 'مجھے ایڈوانس چاہیے', ps: 'پور (ایډوانس) غواړم' },
    a: { ar: 'روح تبويب «{tab_inbox}»، واكتب المبلغ في خانة طلب السلفة واضغط إرسال. الرد يجيك في الرسائل.',
      en: 'Go to the «{tab_inbox}» tab, type the amount in the advance request box and send. The reply comes in Messages.',
      ur: '«{tab_inbox}» ٹیب میں جائیں، ایڈوانس کی جگہ رقم لکھیں اور بھیجیں۔ جواب پیغامات میں آئے گا۔',
      ps: '«{tab_inbox}» برخې ته لاړ شئ، د پور په ځای کې پیسې ولیکئ او ولېږئ. ځواب به په پیغامونو کې راشي.' } },
  { k: 'msg', tab: 'inbox', kw: 'رسالة اتواصل الادارة مشرف message contact manager پیغام رابطہ پیغام',
    q: { ar: 'كيف أكلم الإدارة؟', en: 'How do I contact management?', ur: 'انتظامیہ سے کیسے بات کروں؟', ps: 'له ادارې سره څنګه خبرې وکړم؟' },
    a: { ar: 'في تبويب «{tab_inbox}» اكتب رسالتك أو سجّلها بصوتك. ردود الإدارة توصلك في نفس المكان.',
      en: 'In the «{tab_inbox}» tab write your message or record your voice. Replies come in the same place.',
      ur: '«{tab_inbox}» ٹیب میں پیغام لکھیں یا آواز ریکارڈ کریں۔ جواب وہیں آئے گا۔',
      ps: 'په «{tab_inbox}» برخه کې خپل پیغام ولیکئ یا غږ ثبت کړئ. ځوابونه همالته راځي.' } },
  { k: 'warn', tab: 'inbox', kw: 'انذار تظلم خطاب عقوبة warning objection letter وارننگ اعتراض خبرتیا',
    q: { ar: 'جاني إنذار، وش أسوي؟', en: 'I got a warning, what do I do?', ur: 'مجھے وارننگ ملی، کیا کروں؟', ps: 'ما ته خبرتیا راغله، څه وکړم؟' },
    a: { ar: 'افتح «{tab_inbox}» واضغط «اقرأ الخطاب»، وبعدين أقر بالاستلام بصورة وجهك. إذا عندك اعتراض اكتب تظلمك وتوصل الإدارة.',
      en: 'Open «{tab_inbox}», tap to read the letter, then confirm receipt with a selfie. If you disagree, write your objection and it goes to management.',
      ur: '«{tab_inbox}» کھولیں، خط پڑھیں، پھر سیلفی سے وصولی کی تصدیق کریں۔ اگر اعتراض ہو تو لکھیں، انتظامیہ کو پہنچ جائے گا۔',
      ps: '«{tab_inbox}» خلاص کړئ، لیک ولولئ، بیا د خپل عکس سره ترلاسه کول تایید کړئ. که اعتراض لرئ ولیکئ، اداري ته به ورسېږي.' } },
  { k: 'docs', tab: 'docs', kw: 'اقامة رخصة تجديد وثيقة كرت iqama license document renew اقامہ لائسنس کاغذ جواز',
    q: { ar: 'إقامتي أو رخصتي بتخلص', en: 'My iqama or licence is expiring', ur: 'میرا اقامہ یا لائسنس ختم ہو رہا ہے', ps: 'زما اقامه یا لایسنس ختمېږي' },
    a: { ar: 'في تبويب «{tab_docs}» اضغط «تحديث» جنب الوثيقة، واكتب التاريخ الجديد وصوّر الوثيقة الجديدة.',
      en: 'In the «{tab_docs}» tab tap «Update» next to the document, enter the new date and photograph the new document.',
      ur: '«{tab_docs}» ٹیب میں کاغذ کے ساتھ «تازہ کریں» دبائیں، نئی تاریخ لکھیں اور نئے کاغذ کی تصویر لیں۔',
      ps: 'په «{tab_docs}» برخه کې د کاغذ تر څنګ «تازه» کېکاږئ، نوې نېټه ولیکئ او د نوي کاغذ عکس واخلئ.' } },
  { k: 'net', tab: 'home', kw: 'نت انترنت شبكة ما انرسل offline internet network انٹرنیٹ نیٹ ورک انټرنېټ',
    q: { ar: 'ما فيه نت، يضيع اللي سجلته؟', en: 'No internet — will my records be lost?', ur: 'انٹرنیٹ نہیں، کیا میرا ریکارڈ ضائع ہو جائے گا؟', ps: 'انټرنېټ نشته، زما ثبت به ورک شي؟' },
    a: { ar: 'لا، كل شي ينحفظ في جوالك وينرسل لحاله أول ما يجي النت. تشوف فوق عدد اللي ينتظر الإرسال. لا تحذف التطبيق ولا تسجل خروج قبل ما ينرسل.',
      en: 'No. Everything is saved on your phone and sent automatically when internet returns. The top bar shows how many are waiting. Do not delete the app or log out before they are sent.',
      ur: 'نہیں۔ سب کچھ فون میں محفوظ رہتا ہے اور انٹرنیٹ آتے ہی خود بھیج دیا جاتا ہے۔ اوپر انتظار والی تعداد نظر آتی ہے۔ بھیجنے سے پہلے ایپ نہ ہٹائیں نہ لاگ آؤٹ کریں۔',
      ps: 'نه. هر څه په ټیلیفون کې ساتل کېږي او چې انټرنېټ راشي پخپله لېږل کېږي. پورته د انتظار شمېر ښکاري. تر لېږلو مخکې ایپ مه ړنګوئ او مه وځئ.' } },
  { k: 'phone', tab: null, kw: 'جوال جديد كود دخول مقفول phone code login locked new فون کوڈ لاگ ان ټیلیفون کوډ',
    q: { ar: 'غيرت جوالي أو الكود ما يفتح', en: 'New phone or my code does not work', ur: 'نیا فون لیا یا کوڈ نہیں کھلتا', ps: 'نوی ټیلیفون مې واخیست یا کوډ نه خلاصېږي' },
    a: { ar: 'الكود مربوط بجوال واحد عشان ما أحد يسجل عنك. إذا غيرت جوالك كلّم المشرف أو الإدارة يعطونك كود جديد.',
      en: 'Your code is linked to one phone so nobody can check in for you. If you change phones, ask your supervisor or management for a new code.',
      ur: 'آپ کا کوڈ ایک فون سے جڑا ہے تاکہ کوئی آپ کی جگہ حاضری نہ لگائے۔ فون بدلیں تو سپروائزر یا انتظامیہ سے نیا کوڈ لیں۔',
      ps: 'ستاسو کوډ له یو ټیلیفون سره تړلی دی چې بل څوک ستاسو پر ځای حاضري ونه لګوي. که ټیلیفون بدل کړئ، له سرپرست یا ادارې نوی کوډ واخلئ.' } },
  { k: 'lang', tab: 'home', kw: 'لغة عربي اردو بشتو انجليزي language urdu pashto زبان ژبه',
    q: { ar: 'كيف أغير اللغة؟', en: 'How do I change the language?', ur: 'زبان کیسے بدلوں؟', ps: 'ژبه څنګه بدله کړم؟' },
    a: { ar: 'فوق في أعلى الشاشة اختر: عربي، EN، اردو، أو بشتو.', en: 'At the top of the screen choose: عربي, EN, اردو or بشتو.',
      ur: 'اسکرین کے اوپر چنیں: عربي، EN، اردو یا بشتو۔', ps: 'د سکرین په سر کې وټاکئ: عربي، EN، اردو یا بشتو.' } },
  { k: 'tyre', tab: 'jobs', tech: true, kw: 'تغيير كفرات فيديو لوحة tyre change video plate ٹائر ویڈیو ټایر ویډیو',
    q: { ar: 'كيف أسجل تغيير الكفرات؟', en: 'How do I record a tyre change?', ur: 'ٹائر بدلنا کیسے درج کروں؟', ps: 'د ټایر بدلول څنګه ثبت کړم؟' },
    a: { ar: 'في تبويب «{tab_jobs}» اضغط «{tyreBtn}». اختر القلاب وكم كفر، وصوّر فيديو: ابدأ بلوحة القلاب، بعدين امش للكفرات وصوّر كل كفر غيرته. الفيديو إلزامي ولين 5 دقائق.',
      en: 'In the «{tab_jobs}» tab tap «{tyreBtn}». Choose the truck and how many tyres, then record a video: start with the number plate, then walk to each tyre you changed. Video is required, up to 5 minutes.',
      ur: '«{tab_jobs}» ٹیب میں «{tyreBtn}» دبائیں۔ ٹرک اور ٹائروں کی تعداد چنیں، پھر ویڈیو بنائیں: پہلے نمبر پلیٹ، پھر ہر بدلا ہوا ٹائر۔ ویڈیو لازمی ہے، 5 منٹ تک۔',
      ps: 'په «{tab_jobs}» برخه کې «{tyreBtn}» کېکاږئ. ټرک او د ټایرونو شمېر وټاکئ، بیا ویډیو واخلئ: لومړی نمبر پلېټ، بیا هر بدل شوی ټایر. ویډیو لازمي ده، تر 5 دقیقو.' } },
  { k: 'jobs', tab: 'jobs', tech: true, kw: 'طلبات استلام وصلت انجاز jobs take arrived done درخواست غوښتنې',
    q: { ar: 'كيف أستلم طلب وأقفله؟', en: 'How do I take and finish a job?', ur: 'درخواست کیسے لوں اور ختم کروں؟', ps: 'غوښتنه څنګه واخلم او پای ته یې ورسوم؟' },
    a: { ar: 'في «{tab_jobs}» اضغط استلام على الطلب، ولما توصل اضغط وصلت، وبعد ما تخلص صوّر الشغل واضغط تم.',
      en: 'In «{tab_jobs}» tap Take on the job, tap Arrived when you get there, and after finishing photograph the work and tap Done.',
      ur: '«{tab_jobs}» میں درخواست پر لیں دبائیں، پہنچ کر پہنچ گیا دبائیں، کام ختم کر کے تصویر لیں اور مکمل دبائیں۔',
      ps: 'په «{tab_jobs}» کې پر غوښتنه واخلئ کېکاږئ، چې ورسېدئ ورسېدم کېکاږئ، او د کار له پای وروسته عکس واخلئ او بشپړ کېکاږئ.' } }
];

const asT = () => ASST_UI[S.lang] || ASST_UI.ar;
// يبدّل {key} باسم الزر في التطبيق، بدون الإيموجي اللي في أوله
function asFill(s) {
  const T = t();
  return s.replace(/\{(\w+)\}/g, (m, k) => {
    const v = k.startsWith('tab_') ? (T.tabs || {})[k.slice(4)] : T[k];
    return typeof v === 'string' ? v.replace(/^[^\p{L}\p{N}]+/u, '').trim() : m;
  });
}
// تطبيع للبحث: يشيل التشكيل ويوحّد الحروف العربية والأردية
const asNorm = s => (s || '').toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[ةۃ]/g, 'ه').replace(/[ىیيې]/g, 'ي').replace(/[کك]/g, 'ك').replace(/[ہھ]/g, 'ه').replace(/[ګگ]/g, 'گ').replace(/[^\p{L}\p{N}\s]/gu, ' ');
function asSearch(q, list) {
  const STOP = new Set(['كيف', 'متى', 'وين', 'ليش', 'اللي', 'هذا', 'هذي', 'عندي', 'ابغى', 'ابي', 'ابغا', 'how', 'what', 'the', 'can', 'and', 'کیا', 'کیسے', 'میں', 'میرا', 'څنګه', 'زما', 'چېرته']);
  const words = asNorm(q).split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  if (!words.length) return list;
  return list.map(x => {
    const hay = asNorm([x.kw, ...Object.values(x.q), x.a[S.lang] || x.a.ar].join(' '));
    return [x, words.reduce((n, w) => n + (hay.includes(w) ? 1 : w.length > 4 && hay.includes(w.slice(0, -1)) ? .5 : 0), 0)];
  }).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x);
}

function assistSheet() {
  const U = asT(), T = t(), lg = S.lang, list = ASST.filter(x => !x.tech || S.me?.is_tech);
  const el = sheet(`<div class="asst"><h3>${esc(U.t)}</h3><p class="mut">${esc(U.hi.replace('{n}', (S.me?.name || '').split(' ')[0]))}</p>
    <input id="asq" class="bigtext" type="search" placeholder="${esc(U.ph)}" autocomplete="off">
    <div id="asl" class="asl"></div><div id="asa" hidden></div>
    <button class="ghost wide" id="asx">${esc(T.close)}</button></div>`, T.dir);
  const L_ = el.q('#asl'), A_ = el.q('#asa'), inp = el.q('#asq');
  const showList = () => {
    A_.hidden = true; L_.hidden = false; inp.hidden = false; (window.voiceStop ? voiceStop() : speechSynthesis.cancel?.());
    const q = inp.value.trim(), r = asSearch(q, list);
    L_.innerHTML = (r.map(x => `<button class="asq" data-k="${x.k}">${esc(x.q[lg] || x.q.ar)}</button>`).join('') || `<p class="mut">${esc(U.none)}</p>`)
      + (q ? `<button class="btn wide" id="asm">${esc(U.ask)}</button>` : '');
    L_.querySelectorAll('[data-k]').forEach(b => b.onclick = () => showAns(b.dataset.k));
    const m = el.q('#asm'); if (m) m.onclick = () => { enqueue({ t: 'msg', text: '❓ ' + q }); W.msgs?.unshift({ body: '❓ ' + q, created_at: new Date().toISOString(), from_staff: false }); toast(U.asked); el.close(); wRender(); };
  };
  const showAns = k => {
    const x = ASST.find(y => y.k === k), txt = asFill(x.a[lg] || x.a.ar);
    L_.hidden = true; inp.hidden = true; A_.hidden = false;
    const tour = typeof TOURS !== 'undefined' && TOURS[k];
    A_.innerHTML = `<div class="card asans"><b>${esc(x.q[lg] || x.q.ar)}</b><p class="big2">${esc(txt)}</p></div>
      ${tour ? `<button class="btn wide" id="asg">${esc(gT().show)}</button>` : ''}
      <div class="row2"><button class="ghost" id="asp">${esc(T.listen)}</button>${x.tab ? `<button class="btn" id="aso">${esc(U.open)}</button>` : ''}</div>
      <button class="ghost wide" id="asb">${esc(U.back)}</button>`;
    A_.querySelector('#asp').onclick = () => speak(txt);
    const g = A_.querySelector('#asg'); if (g) g.onclick = () => { el.close(); setTimeout(() => guideStart(k), 280); };
    speak(txt);
    A_.querySelector('#asb').onclick = showList;
    const o = A_.querySelector('#aso'); if (o) o.onclick = () => { (window.voiceStop ? voiceStop() : speechSynthesis.cancel?.()); el.close(); W.tab = x.tab; wRender(); window.scrollTo(0, 0); };
  };
  inp.oninput = showList;
  el.q('#asx').onclick = () => { (window.voiceStop ? voiceStop() : speechSynthesis.cancel?.()); el.close(); };
  showList();
}

// زر المساعد العائم في كل شاشات العامل
(function () {
  const st = document.createElement('style');
  st.textContent = `.asfab{position:fixed;left:14px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:40;display:flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 16px;font:inherit;font-weight:700;font-size:15px;background:#1b1f2e;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer}
.asl{display:flex;flex-direction:column;gap:8px;margin:12px 0;max-height:52vh;overflow:auto}.asq{font:inherit;font-size:16px;text-align:start;padding:12px 14px;border:1px solid #e3e6ee;border-radius:14px;background:#fff;color:inherit;cursor:pointer;min-height:48px}
.asans{margin:10px 0}.asans p{margin:8px 0 0;line-height:1.9}`;
  document.head.appendChild(st);
  const _wRender = wRender;
  wRender = function () {
    _wRender.apply(this, arguments);
    if (S.kind !== 'worker' || !S.me || document.querySelector('.wk .asfab')) return;
    const wk = document.querySelector('.wk'); if (!wk) return;
    const b = document.createElement('button'); b.className = 'asfab'; b.innerHTML = `🤖 <span>${esc(asT().btn)}</span>`; b.onclick = assistSheet;
    wk.appendChild(b);
  };
})();
