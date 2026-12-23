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
  { k: 'wash', tab: 'home', kw: 'غسيل غسل تغسيل نظافة نظف القلاب wash clean دھلائی دھونا صفائی وینځل',
    q: { ar: 'غسلت القلاب، كيف أسجله؟', en: 'I washed the truck, how do I record it?', ur: 'گاڑی دھو لی، کیسے درج کروں؟', ps: 'موټر مې ووینځه، څنګه یې ثبت کړم؟' },
    a: { ar: 'اضغط «غسيل القلاب» تحت في الرئيسية. صوّر فيديو يبدأ بلوحة القلاب، بعدين لف حوله وصوّره من كل جهة، واضغط «حفظ». ولو قلابك له أسبوعين بدون غسيل يطلع لك تذكير.',
      en: 'Tap «Truck wash» at the bottom of Home. Record a video that starts with the plate, then walk around the truck and film every side, and tap «Save». If your truck goes two weeks without a wash, you get a reminder.',
      ur: 'ہوم میں نیچے «گاڑی دھلائی» دبائیں۔ ویڈیو بنائیں جو نمبر پلیٹ سے شروع ہو، پھر گاڑی کے چاروں طرف گھوم کر ویڈیو بنائیں اور «محفوظ» دبائیں۔ اگر دو ہفتے تک گاڑی نہ دھلے تو یاد دہانی آئے گی۔',
      ps: 'په کور کې لاندې «د موټر وینځل» کېکاږئ. ویډیو واخلئ چې له نمبر پلیټ پیل شي، بیا د موټر شاوخوا وګرځئ او له هرې خوا ویډیو واخلئ، او «خوندي کول» کېکاږئ. که دوه اونۍ موټر ونه وینځل شي، یادونه به درته راشي.' } },
  { k: 'oilch', tab: 'home', kw: 'زيت تغيير الزيت زيت المكينة oil change engine oil تیل بدلنا انجن تېل بدلول',
    q: { ar: 'غيّرت زيت القلاب، كيف أسجله؟', en: 'I changed the truck oil, how do I record it?', ur: 'گاڑی کا تیل بدلا، کیسے درج کروں؟', ps: 'د موټر تېل مې بدل کړل، څنګه یې ثبت کړم؟' },
    a: { ar: 'اضغط «تغيير الزيت» تحت في الرئيسية. صوّر فيديو يبدأ بلوحة القلاب، بعدين الزيت الجديد وهو ينصب، والعداد. اكتب قراءة العداد لو تقدر، واضغط «حفظ».',
      en: 'Tap «Oil change» at the bottom of Home. Record a video that starts with the plate, then the new oil being poured, and the meter. Type the meter reading if you can, and tap «Save».',
      ur: 'ہوم میں نیچے «تیل بدلنا» دبائیں۔ ویڈیو بنائیں جو نمبر پلیٹ سے شروع ہو، پھر نیا تیل ڈالتے ہوئے اور میٹر۔ ہو سکے تو میٹر ریڈنگ لکھیں اور «محفوظ» دبائیں۔',
      ps: 'په کور کې لاندې «تېل بدلول» کېکاږئ. ویډیو واخلئ چې له نمبر پلیټ پیل شي، بیا د نوي تېلو اچول او میټر. که کولی شئ د میټر شمېر ولیکئ، او «خوندي کول» کېکاږئ.' } },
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
  { k: 'ask', tab: 'home', kw: 'اسال المساعد كم اشتغلت اليوم اوفر اقامتي قلابي ask assistant today hours overtime iqama truck پوچھیں آج کتنے گھنٹے پوښتنه نن',
    q: { ar: 'وش أقدر أسأل المساعد؟', en: 'What can I ask the assistant?', ur: 'میں مددگار سے کیا پوچھ سکتا ہوں؟', ps: 'له مرستندوی څخه څه پوښتلی شم؟' },
    a: { ar: 'اسأله عن نفسك بلغتك: كم اشتغلت اليوم؟ كم الأوفر تايم؟ كم سلفي؟ متى تنتهي إقامتي؟ وش قلابي ووقت دوامي؟ يجاوبك من بياناتك على طول.',
      en: 'Ask about yourself in your language: How long did I work today? How much overtime? My advances? When does my iqama expire? My truck and shift time? It answers from your own data.',
      ur: 'اپنی زبان میں اپنے بارے میں پوچھیں: آج کتنا کام کیا؟ اوور ٹائم کتنا؟ ایڈوانس کتنا؟ اقامہ کب ختم ہوگا؟ میری گاڑی اور ڈیوٹی کا وقت؟ یہ آپ کے اپنے ڈیٹا سے جواب دیتا ہے۔',
      ps: 'په خپله ژبه د خپل ځان په اړه وپوښتئ: نن مې څومره کار وکړ؟ اوور ټایم څومره دی؟ پور مې څومره دی؟ اقامه مې کله پای ته رسېږي؟ زما موټر او د دندې وخت؟ دا ستاسو له خپلو معلوماتو ځواب درکوي.' } },
  { k: 'smart', tab: 'home', kw: 'كم راتبي كم يوم وضعي تنبيه النقطة الحمراء my status salary days red dot tankhwa haziri میری تنخواہ حاضری زما معاش',
    q: { ar: 'كيف أعرف وضعي هالشهر؟', en: 'How do I see my status this month?', ur: 'اس مہینے اپنی صورتحال کیسے دیکھوں؟', ps: 'د دې میاشتې خپل حالت څنګه وګورم؟' },
    a: { ar: 'افتح المساعد، يطلع لك أيامك وساعاتك ومستحقك التقريبي هالشهر. وإذا شفت رقم أحمر على زر المساعد، يعني عندك شي يحتاج انتباهك، اضغط «افتح» ويوديك له.',
      en: 'Open the assistant to see your days, hours and approximate pay this month. A red number on the assistant button means something needs your attention; tap «Open» to go to it.',
      ur: 'مددگار کھولیں، اس مہینے کے دن، گھنٹے اور تقریباً تنخواہ نظر آئے گی۔ مددگار کے بٹن پر سرخ نمبر کا مطلب ہے کسی چیز پر توجہ چاہیے، «کھولیں» دبائیں۔',
      ps: 'مرستندوی خلاص کړئ، د دې میاشتې ورځې، ساعتونه او نږدې معاش به ووینئ. د مرستندوی په تڼۍ سور شمېر دا مانا لري چې یو شی پام ته اړتیا لري، «پرانیزئ» کېکاږئ.' } },
  { k: 'calc', tab: 'month', kw: 'كيف ينحسب راتبي يومية ساعة خصم حساب how salary calculated daily hourly تنخواہ کیسے حساب یومیہ معاش څنګه حساب',
    q: { ar: 'كيف ينحسب راتبي؟', en: 'How is my salary calculated?', ur: 'میری تنخواہ کیسے حساب ہوتی ہے؟', ps: 'زما معاش څنګه حسابېږي؟' },
    a: { ar: 'اليومية هي راتبك الشهري تقسيم ثلاثين. اليوم الكامل ياخذ يومية كاملة، واليوم الناقص ياخذ بقدر ساعاتك، واليوم اللي ما سجلت فيه وما لك عذر ما ينحسب. وإذا اشتغلت الشهر كامل تاخذ راتبك الشهري كامل. وبعدين تنضاف المكافآت والأوفر تايم، وتنخصم السلف والخصومات.',
      en: 'Your daily rate is your monthly salary divided by thirty. A full day gets a full daily rate, a short day is paid by your hours, and a day with no record and no excuse is not paid. If you work the whole month you get your full monthly salary. Then bonuses and overtime are added, and advances and deductions are taken off.',
      ur: 'یومیہ آپ کی ماہانہ تنخواہ کو تیس سے تقسیم کر کے بنتی ہے۔ پورا دن پوری یومیہ لیتا ہے، کم دن آپ کے گھنٹوں کے حساب سے، اور جس دن حاضری درج نہیں اور عذر نہیں وہ شمار نہیں ہوتا۔ پورا مہینہ کام کریں تو پوری ماہانہ تنخواہ ملے گی۔ پھر بونس اور اوور ٹائم جمع ہوتے ہیں، اور ایڈوانس اور کٹوتیاں منہا ہوتی ہیں۔',
      ps: 'ورځنۍ مزد ستاسو میاشتنی معاش په دېرشو ویشل کېږي. بشپړه ورځ بشپړه ورځنۍ مزد اخلي، کمه ورځ ستاسو د ساعتونو په اندازه، او هغه ورځ چې حاضري او عذر نلري نه حسابېږي. که ټوله میاشت کار وکړئ بشپړ میاشتنی معاش اخلئ. بیا انعام او اوور ټایم ورزیاتېږي، او پور او کسرونه ترې کمېږي.' } },
  { k: 'frot', tab: 'month', kw: 'جمعة اوفر تايم كيف ينحسب friday overtime calculated جمعہ اوور ٹائم حساب جمعه اوور ټایم',
    q: { ar: 'الجمعة والأوفر تايم كيف ينحسبون؟', en: 'How are Friday and overtime calculated?', ur: 'جمعہ اور اوور ٹائم کیسے حساب ہوتے ہیں؟', ps: 'جمعه او اوور ټایم څنګه حسابېږي؟' },
    a: { ar: 'الجمعة تنحسب لك حتى لو ما اشتغلت. وإذا اشتغلت يوم الجمعة كل ساعاتك تنحسب أوفر تايم. وفي باقي الأيام، الساعات اللي فوق ساعات الدوام تنحسب أوفر تايم إذا طلبته من الجوال والإدارة ما رفضته. سعر الساعة مكتوب في «{tab_month}».',
      en: 'Friday is paid even if you do not work. If you work on Friday, all your hours count as overtime. On other days, hours above the normal shift count as overtime if you requested it on the phone and the office did not reject it. The hourly rate is shown in «{tab_month}».',
      ur: 'جمعہ کام نہ کریں تب بھی شمار ہوتا ہے۔ اگر جمعہ کو کام کریں تو سارے گھنٹے اوور ٹائم ہوں گے۔ باقی دنوں میں ڈیوٹی سے زیادہ گھنٹے اوور ٹائم بنتے ہیں اگر آپ نے فون سے مانگا اور دفتر نے رد نہیں کیا۔ گھنٹے کا ریٹ «{tab_month}» میں لکھا ہے۔',
      ps: 'جمعه حسابېږي که کار مو نه وي کړی هم. که د جمعې په ورځ کار وکړئ ټول ساعتونه مو اوور ټایم حسابېږي. په نورو ورځو کې د دندې له ساعتونو زیات ساعتونه اوور ټایم دي که مو له ټیلیفون څخه غوښتی وي او دفتر نه وي رد کړی. د ساعت بیه په «{tab_month}» کې لیکل شوې.' } },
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

/* ---------- أسئلة إضافية: كل شي يحتاجه العامل ---------- */
ASST.push(
  { k: 'closed', tab: 'home', kw: 'مقفول مغلق التسجيل ما يفتح closed locked بند تړل',
    q: { ar: 'مكتوب «التسجيل مغلق»، ليش؟', en: 'It says «Registration closed». Why?', ur: '«حاضری بند ہے» لکھا ہے، کیوں؟', ps: 'لیکل شوي «ثبت بند دی»، ولې؟' },
    a: { ar: 'التسجيل يفتح قبل بداية دوامك بساعتين ويبقى مفتوح لين نهاية الدوام. إذا انتهى دوامك ما تقدر تسجل حضور. وإذا عندك ظرف كلّم المشرف.',
      en: 'Check-in opens two hours before your shift and stays open until the shift ends. After the shift ends you cannot check in. If you have a problem, call your supervisor.',
      ur: 'حاضری شفٹ سے دو گھنٹے پہلے کھلتی ہے اور شفٹ ختم ہونے تک کھلی رہتی ہے۔ شفٹ ختم ہو جائے تو حاضری نہیں لگتی۔ مسئلہ ہو تو سپروائزر سے بات کریں۔',
      ps: 'حاضري له شفټ دوه ساعته مخکې خلاصېږي او د شفټ تر پایه خلاصه وي. چې شفټ پای ته ورسېږي حاضري نه لګېږي. که ستونزه لرئ له سرپرست سره خبرې وکړئ.' } },
  { k: 'forgot', tab: 'home', kw: 'نسيت انصراف امس مفتوح forgot yesterday بھول گیا کل هېر پرون',
    q: { ar: 'نسيت أسجل انصراف أمس', en: 'I forgot to check out yesterday', ur: 'کل کام ختم درج کرنا بھول گیا', ps: 'پرون مې د کار پای ثبتول هېر کړل' },
    a: { ar: 'في الرئيسية يطلع لك كرت فيه يوم أمس ووقت دخولك. اضغط «{checkOut}» اللي فيه وصوّر وجهك. وإذا الوقت غلط كلّم المشرف يعدله.',
      en: 'On Home you will see a card with yesterday and your start time. Tap «{checkOut}» on it and take a selfie. If the time is wrong, ask your supervisor to fix it.',
      ur: 'ہوم میں کل کی تاریخ اور آپ کے آنے کے وقت والا کارڈ نظر آئے گا۔ اس میں «{checkOut}» دبائیں اور سیلفی لیں۔ وقت غلط ہو تو سپروائزر سے ٹھیک کروائیں۔',
      ps: 'په کور کې د پرون نېټې او ستاسو د راتګ وخت کارت ښکاري. په هغه کې «{checkOut}» کېکاږئ او خپل عکس واخلئ. که وخت غلط وي، سرپرست ته ووایاست چې سم یې کړي.' } },
  { k: 'short', tab: 'home', kw: 'ساعات ناقصة نقص عذر طلعت بدري short hours excuse early کم گھنٹے کم ساعتونه',
    q: { ar: 'ساعاتي اليوم ناقصة، وش أسوي؟', en: 'My hours today are short. What do I do?', ur: 'آج میرے گھنٹے کم ہیں، کیا کروں؟', ps: 'نن زما ساعتونه کم دي، څه وکړم؟' },
    a: { ar: 'بعد الانصراف يطلع لك زر أحمر «{shortH}». اضغطه واكتب السبب أو سجّله بصوتك. الإدارة تقرر تحتسب اليوم كامل أو حسب ساعاتك.',
      en: 'After checking out a red button appears. Tap it and write the reason or record your voice. Management decides whether the day counts in full or by your hours.',
      ur: 'کام ختم کرنے کے بعد سرخ بٹن آئے گا۔ اسے دبائیں اور وجہ لکھیں یا آواز ریکارڈ کریں۔ انتظامیہ فیصلہ کرے گی کہ پورا دن گنا جائے یا گھنٹوں کے حساب سے۔',
      ps: 'د کار له پای وروسته سره تڼۍ راځي. هغه کېکاږئ او لامل ولیکئ یا غږ ثبت کړئ. اداره پرېکړه کوي چې ټوله ورځ حسابېږي که د ساعتونو په اندازه.' } },
  { k: 'report', tab: 'home', kw: 'تقرير طبي مستشفى ارفق مرض report medical hospital رپورٹ ہسپتال راپور روغتون',
    q: { ar: 'كيف أرفق التقرير الطبي؟', en: 'How do I attach the medical report?', ur: 'میڈیکل رپورٹ کیسے لگاؤں؟', ps: 'طبي راپور څنګه ورزیات کړم؟' },
    a: { ar: 'إذا سجلت مرض بدون تقرير، يطلع لك في الرئيسية كرت «{attachRep}». اضغطه وصوّر التقرير.',
      en: 'If you reported sick without a report, a card appears on Home. Tap «{attachRep}» and photograph the report.',
      ur: 'اگر بیماری بغیر رپورٹ کے درج کی تو ہوم میں کارڈ آئے گا۔ «{attachRep}» دبائیں اور رپورٹ کی تصویر لیں۔',
      ps: 'که مو ناروغي بې راپوره ثبت کړې وي، په کور کې کارت راځي. «{attachRep}» کېکاږئ او د راپور عکس واخلئ.' } },
  { k: 'exst', tab: 'month', kw: 'عذري قبلوه احتسب رفض حالة excuse accepted rejected status عذر منظور قبول',
    q: { ar: 'عذري قبلوه ولا لا؟', en: 'Was my excuse accepted?', ur: 'کیا میرا عذر منظور ہوا؟', ps: 'زما عذر ومنل شو که نه؟' },
    a: { ar: 'افتح «{tab_month}». جنب اليوم تشوف: «{exP}» يعني ما انرد عليه، «{exA}» يعني انقبل، «{exR}» يعني ما انقبل.',
      en: 'Open «{tab_month}». Next to the day you see: «{exP}» means not decided yet, «{exA}» accepted, «{exR}» not accepted.',
      ur: '«{tab_month}» کھولیں۔ دن کے ساتھ لکھا ہوگا: «{exP}» یعنی ابھی فیصلہ نہیں ہوا، «{exA}» منظور، «{exR}» منظور نہیں۔',
      ps: '«{tab_month}» خلاص کړئ. د ورځې تر څنګ ګورئ: «{exP}» یعنې لا پرېکړه نه ده شوې، «{exA}» ومنل شو، «{exR}» ونه منل شو.' } },
  { k: 'endStop', tab: 'home', kw: 'رجعت للعمل خلص العطل كمل back to work resume واپس کام بیا کار',
    q: { ar: 'رجعت للشغل بعد التوقف', en: 'I am back to work after a stop', ur: 'رکنے کے بعد کام پر واپس آ گیا', ps: 'له درېدو وروسته کار ته راستون شوم' },
    a: { ar: 'في الرئيسية اضغط الزر الأخضر «{endStop}». وقت التوقف ينحسب لحاله.',
      en: 'On Home tap the green «{endStop}» button. The stop time is calculated automatically.',
      ur: 'ہوم میں سبز بٹن «{endStop}» دبائیں۔ رکنے کا وقت خود حساب ہو جاتا ہے۔',
      ps: 'په کور کې شنه تڼۍ «{endStop}» کېکاږئ. د درېدو وخت پخپله حسابېږي.' } },
  { k: 'notruck', tab: 'home', kw: 'ما عندي معدة قلاب معطل خربان no truck broken گاڑی نہیں موټر نشته',
    q: { ar: 'مكتوب ما عندي معدة أو معدتي معطلة', en: 'It says I have no truck, or my truck is broken', ur: 'لکھا ہے میری گاڑی نہیں یا خراب ہے', ps: 'لیکل شوي موټر نلرم یا موټر خراب دی' },
    a: { ar: 'هذا يعني المشرف ما حدد لك معدة اليوم، أو معدتك مسجلة معطلة. كلّم المشرف يعطيك معدة ثانية، وبعدها سجّل حضورك عادي.',
      en: 'It means your supervisor has not assigned you a truck today, or your truck is marked broken. Ask your supervisor for another truck, then check in as usual.',
      ur: 'اس کا مطلب ہے سپروائزر نے آج آپ کو گاڑی نہیں دی، یا آپ کی گاڑی خراب درج ہے۔ سپروائزر سے دوسری گاڑی لیں، پھر عام طرح حاضری لگائیں۔',
      ps: 'دا په دې مانا چې سرپرست نن تاسو ته موټر نه دی ټاکلی، یا ستاسو موټر خراب ثبت دی. له سرپرست بل موټر وغواړئ، بیا عادي حاضري ولګوئ.' } },
  { k: 'maint', tab: 'home', kw: 'تغيير زيت صيانة فلتر تشحيم موعد oil change service maintenance تیل سروس تېل',
    q: { ar: 'طلع لي تنبيه صيانة (زيت، فلتر…)', en: 'I got a maintenance alert (oil, filter…)', ur: 'سروس کا الرٹ آیا (تیل، فلٹر…)', ps: 'د ساتنې خبرتیا راغله (تېل، فلټر…)' },
    a: { ar: 'يعني موعد صيانة معدتك فات. اضغط «{reqTech}» واختر نوع الصيانة، والبنشري يجيك.',
      en: 'It means your truck is due for service. Tap «{reqTech}» and choose the service type; the tyre-man will come.',
      ur: 'یعنی آپ کی گاڑی کی سروس کا وقت گزر گیا۔ «{reqTech}» دبائیں اور سروس کی قسم چنیں، پنکچر والا آ جائے گا۔',
      ps: 'یعنې ستاسو د موټر د ساتنې وخت تېر شوی. «{reqTech}» کېکاږئ او د ساتنې ډول وټاکئ، پنچر والا به راشي.' } },
  { k: 'techCancel', tab: 'home', kw: 'الغاء طلب البنشري اتصل وين البنشري cancel call where tyre-man منسوخ کال لغوه زنګ',
    q: { ar: 'أبي ألغي طلب البنشري أو أتصل فيه', en: 'Cancel or call the tyre-man', ur: 'پنکچر والے کی درخواست منسوخ کرنی ہے یا کال کرنی ہے', ps: 'د پنچر والا غوښتنه لغوه کول یا زنګ وهل' },
    a: { ar: 'طلبك يطلع فوق في الرئيسية. لما البنشري يستلمه يطلع اسمه وزر «{call}» تتصل فيه. وإذا ما تحتاجه اضغط «{cancelReq}».',
      en: 'Your request shows at the top of Home. When the tyre-man accepts it, his name and a «{call}» button appear. If you no longer need it, tap «{cancelReq}».',
      ur: 'آپ کی درخواست ہوم میں اوپر نظر آتی ہے۔ جب پنکچر والا قبول کرے تو اس کا نام اور «{call}» بٹن آئے گا۔ ضرورت نہ ہو تو «{cancelReq}» دبائیں۔',
      ps: 'ستاسو غوښتنه د کور په سر کې ښکاري. چې پنچر والا یې ومني، نوم یې او د «{call}» تڼۍ راځي. که اړتیا نه لرئ «{cancelReq}» کېکاږئ.' } },
  { k: 'rcpt', tab: 'home', kw: 'سند استلام راتب توقيع مخالصة receipt sign salary رسید دستخط تنخواہ رسید لاسلیک',
    q: { ar: 'كيف أوقّع سند استلام الراتب؟', en: 'How do I sign the salary receipt?', ur: 'تنخواہ کی رسید پر دستخط کیسے کروں؟', ps: 'د معاش رسید څنګه لاسلیک کړم؟' },
    a: { ar: 'لما الإدارة تصرف راتبك يطلع لك كرت السند في الرئيسية. اضغطه، اقرأ المبلغ، وقّع بإصبعك وصوّر وجهك.',
      en: 'When management pays your salary, a receipt card appears on Home. Tap it, check the amount, sign with your finger and take a selfie.',
      ur: 'جب انتظامیہ تنخواہ دے تو ہوم میں رسید کا کارڈ آئے گا۔ اسے دبائیں، رقم دیکھیں، انگلی سے دستخط کریں اور سیلفی لیں۔',
      ps: 'کله چې اداره معاش ورکړي، په کور کې د رسید کارت راځي. هغه کېکاږئ، اندازه وګورئ، په ګوته لاسلیک وکړئ او خپل عکس واخلئ.' } },
  { k: 'ts', tab: 'home', kw: 'كشف الدوام تايم شيت طباعة timesheet print ٹائم شیٹ حاضري پاڼه',
    q: { ar: 'وين كشف دوامي (تايم شيت)؟', en: 'Where is my timesheet?', ur: 'میری ٹائم شیٹ کہاں ہے؟', ps: 'زما د حاضرۍ پاڼه چېرته ده؟' },
    a: { ar: 'من يوم 25 لين يوم 10 يطلع لك في الرئيسية كرت «كشف الدوام». اضغطه تشوف أيام الشهر كاملة.',
      en: 'From the 25th to the 10th a timesheet card appears on Home. Tap it to see the whole month.',
      ur: 'مہینے کی 25 سے 10 تاریخ تک ہوم میں ٹائم شیٹ کا کارڈ آتا ہے۔ اسے دبا کر پورا مہینہ دیکھیں۔',
      ps: 'د میاشتې له 25 تر 10 پورې په کور کې د حاضرۍ پاڼې کارت راځي. هغه کېکاږئ او ټوله میاشت وګورئ.' } },
  { k: 'oldmonth', tab: 'month', kw: 'الشهر الماضي شهر قديم previous month old پچھلا مہینہ تېره میاشت',
    q: { ar: 'أبي أشوف دوام الشهر الماضي', en: 'I want to see last month', ur: 'پچھلے مہینے کی حاضری دیکھنی ہے', ps: 'د تېرې میاشتې حاضري ګورم' },
    a: { ar: 'في «{tab_month}» فوق فيه خانة الشهر. اختر الشهر اللي تبيه.',
      en: 'In «{tab_month}» there is a month box at the top. Choose the month you want.',
      ur: '«{tab_month}» میں اوپر مہینے کا خانہ ہے۔ جو مہینہ چاہیے چنیں۔',
      ps: 'په «{tab_month}» کې په سر کې د میاشتې ځای دی. هغه میاشت وټاکئ چې غواړئ یې.' } },
  { k: 'custody', tab: 'docs', kw: 'عهدة جوال عدة مفتاح custody tools items سامان امانت سامان',
    q: { ar: 'وين أشوف العهدة اللي عندي؟', en: 'Where do I see items in my custody?', ur: 'میرے پاس کون سا سامان ہے، کہاں دیکھوں؟', ps: 'زما سره سپارل شوي شیان چېرته وګورم؟' },
    a: { ar: 'في تبويب «{tab_docs}» تحت تشوف العهدة اللي مسلمة لك (جوال، عدة…) وتاريخ استلامها. لا ترجعها إلا للمشرف عشان تنسجل.',
      en: 'In the «{tab_docs}» tab, at the bottom, you see the items given to you (phone, tools…) and when. Return them only to your supervisor so it is recorded.',
      ur: '«{tab_docs}» ٹیب میں نیچے آپ کو دیا گیا سامان (فون، اوزار…) اور تاریخ نظر آتی ہے۔ واپسی صرف سپروائزر کو کریں تاکہ درج ہو۔',
      ps: 'په «{tab_docs}» برخه کې لاندې هغه شیان (ټیلیفون، اوزار…) او نېټه ګورئ چې تاسو ته درکړل شوي. یوازې سرپرست ته یې ورکړئ چې ثبت شي.' } },
  { k: 'qerr', tab: 'home', kw: 'ما انرسل خطأ احمر اعادة الارسال error not sent retry نہیں گیا غلطی ونه لېږل',
    q: { ar: 'طلع لي شريط أحمر: ما انرسل', en: 'A red bar says something was not sent', ur: 'سرخ پٹی آئی: نہیں بھیجا گیا', ps: 'سره پټۍ راغله: ونه لېږل شو' },
    a: { ar: 'اتأكد إن النت شغال واضغط زر إعادة الإرسال اللي في الشريط. إذا بقي نفس الشي صوّر الشاشة وأرسلها للمشرف. لا تسجل خروج.',
      en: 'Make sure the internet is on and tap the retry button in the bar. If it stays, send a screenshot to your supervisor. Do not log out.',
      ur: 'انٹرنیٹ چیک کریں اور پٹی میں دوبارہ بھیجنے والا بٹن دبائیں۔ پھر بھی رہے تو اسکرین کی تصویر سپروائزر کو بھیجیں۔ لاگ آؤٹ نہ کریں۔',
      ps: 'ډاډ ترلاسه کړئ چې انټرنېټ روښانه دی او په پټۍ کې د بیا لېږلو تڼۍ کېکاږئ. که پاتې شو، د سکرین عکس سرپرست ته ولېږئ. مه وځئ.' } },
  { k: 'gps', tab: 'home', kw: 'موقع جي بي اس بعيد الموقع location gps far لوکیشن دور ځای لرې',
    q: { ar: 'يقول ما قدر يحدد موقعي أو إني بعيد', en: 'It says it cannot find my location, or I am far away', ur: 'کہتا ہے لوکیشن نہیں ملی یا میں دور ہوں', ps: 'وایي ځای مې نه شو موندل یا زه لرې یم' },
    a: { ar: 'شغّل الموقع (GPS) في الجوال واسمح للتطبيق يستخدمه. إذا كنت بعيد عن المشروع يتسجل عادي بس توصل ملاحظة للإدارة، فسجل وأنت في الموقع.',
      en: 'Turn on location (GPS) and allow the app to use it. If you are far from the site it still records, but management gets a note, so check in at the site.',
      ur: 'فون میں لوکیشن (GPS) آن کریں اور ایپ کو اجازت دیں۔ پروجیکٹ سے دور ہوں تو حاضری لگ جاتی ہے مگر انتظامیہ کو اطلاع جاتی ہے، اس لیے جگہ پر پہنچ کر لگائیں۔',
      ps: 'په ټیلیفون کې ځای (GPS) روښانه کړئ او ایپ ته اجازه ورکړئ. که له پروژې لرې یاست حاضري لګېږي خو اداري ته خبر ځي، نو په ځای کې حاضري ولګوئ.' } },
  { k: 'install', tab: null, kw: 'تثبيت التطبيق الشاشة الرئيسية ايقونة install home screen icon انسٹال آئیکن نصب',
    q: { ar: 'كيف أحط التطبيق في شاشة الجوال؟', en: 'How do I put the app on my home screen?', ur: 'ایپ فون کی اسکرین پر کیسے لگاؤں؟', ps: 'ایپ د ټیلیفون پر سکرین څنګه کېږدم؟' },
    a: { ar: 'في أندرويد: افتح القائمة (النقاط الثلاث) واختر «إضافة إلى الشاشة الرئيسية». في آيفون: زر المشاركة ثم «Add to Home Screen».',
      en: 'On Android: open the menu (three dots) and choose «Add to Home screen». On iPhone: the Share button, then «Add to Home Screen».',
      ur: 'اینڈرائیڈ میں: مینو (تین نقطے) کھولیں اور «Add to Home screen» چنیں۔ آئی فون میں: شیئر بٹن پھر «Add to Home Screen»۔',
      ps: 'په اندروید کې: مینو (درې ټکي) خلاص کړئ او «Add to Home screen» وټاکئ. په آیفون کې: د شریکولو تڼۍ بیا «Add to Home Screen».' } },
  { k: 'jmedia', tab: 'jobs', tech: true, kw: 'صور الشغل فيديو انجاز تم photos video done finish تصویر ختم عکس',
    q: { ar: 'كيف أصوّر الشغل وأقفل الطلب؟', en: 'How do I photograph the work and close the job?', ur: 'کام کی تصویر لے کر درخواست کیسے بند کروں؟', ps: 'د کار عکس واخلم او غوښتنه څنګه وتړم؟' },
    a: { ar: 'بعد «وصلت» يطلع لك زر صورة وزر فيديو. صوّر الشغل قبل وبعد، بعدين اضغط «{finish}».',
      en: 'After «Arrived» you get photo and video buttons. Photograph the work before and after, then tap «{finish}».',
      ur: '«پہنچ گیا» کے بعد تصویر اور ویڈیو کے بٹن آتے ہیں۔ کام سے پہلے اور بعد کی تصویر لیں، پھر «{finish}» دبائیں۔',
      ps: 'له «ورسېدم» وروسته د عکس او ویډیو تڼۍ راځي. د کار مخکې او وروسته عکس واخلئ، بیا «{finish}» کېکاږئ.' } },
  { k: 'release', tab: 'jobs', tech: true, kw: 'اترك الطلب ما اقدر ارجع release leave job چھوڑ پرېږدم',
    q: { ar: 'استلمت طلب وما أقدر أروح له', en: 'I took a job but cannot go', ur: 'درخواست لی مگر نہیں جا سکتا', ps: 'غوښتنه مې واخیسته خو تللی نه شم' },
    a: { ar: 'اضغط «{release}» في الطلب، يرجع مفتوح لبنشري ثاني.',
      en: 'Tap «{release}» on the job; it becomes open again for another tyre-man.',
      ur: 'درخواست میں «{release}» دبائیں، یہ دوسرے پنکچر والے کے لیے کھل جائے گی۔',
      ps: 'په غوښتنه کې «{release}» کېکاږئ، بیا به بل پنچر والا ته خلاصه شي.' } },
  { k: 'self', tab: 'jobs', tech: true, kw: 'شغل بدون طلب سجل شغل بنفسي self job without request خود کام پخپله کار',
    q: { ar: 'سويت شغل بدون ما أحد يطلبني', en: 'I did a job nobody requested', ur: 'بغیر درخواست کے کام کیا', ps: 'بې له غوښتنې مې کار وکړ' },
    a: { ar: 'في «{tab_jobs}» تحت اضغط «{selfJob}»، اختر المعدة ونوع الشغل وصوّره.',
      en: 'In «{tab_jobs}» at the bottom tap «{selfJob}», choose the truck and the job type and photograph it.',
      ur: '«{tab_jobs}» میں نیچے «{selfJob}» دبائیں، گاڑی اور کام کی قسم چنیں اور تصویر لیں۔',
      ps: 'په «{tab_jobs}» کې لاندې «{selfJob}» کېکاږئ، موټر او د کار ډول وټاکئ او عکس یې واخلئ.' } },
  { k: 'keep', tab: 'jobs', tech: true, kw: 'ما توصلني الطلبات تنبيه صوت notifications alerts not coming اطلاع خبرتیا',
    q: { ar: 'الطلبات الجديدة ما توصلني', en: 'New jobs do not reach me', ur: 'نئی درخواستیں نہیں آتیں', ps: 'نوې غوښتنې نه راځي' },
    a: { ar: 'خل التطبيق مفتوح وقت الدوام والنت شغال، والجوال يصفّر لك أول ما يجي طلب جديد. وارفع صوت الجوال.',
      en: 'Keep the app open during work with internet on; the phone beeps when a new job comes. Turn the volume up.',
      ur: 'کام کے دوران ایپ کھلی رکھیں اور انٹرنیٹ آن رکھیں، نئی درخواست آتے ہی فون آواز دے گا۔ فون کی آواز اونچی رکھیں۔',
      ps: 'د کار پر مهال ایپ خلاص او انټرنېټ روښانه وساتئ، چې نوې غوښتنه راشي ټیلیفون غږ کوي. د ټیلیفون غږ پورته کړئ.' } }
);
// تصحيح: الرسائل نص فقط
(x => { if (x) x.a = { ar: 'في تبويب «{tab_inbox}» اكتب رسالتك واضغط «{send}». ردود الإدارة توصلك في نفس المكان.', en: 'In the «{tab_inbox}» tab write your message and tap «{send}». Replies come in the same place.', ur: '«{tab_inbox}» ٹیب میں پیغام لکھیں اور «{send}» دبائیں۔ جواب وہیں آئے گا۔', ps: 'په «{tab_inbox}» برخه کې خپل پیغام ولیکئ او «{send}» کېکاږئ. ځوابونه همالته راځي.' }; })(ASST.find(x => x.k === 'msg'));

/* ---------- الأقسام ---------- */
const AS_CATS = [
  ['day', '🕐', { ar: 'الدوام والحضور', en: 'Attendance', ur: 'حاضری', ps: 'حاضري' }, ['in', 'late', 'closed', 'out', 'forgot', 'short', 'ot', 'abs', 'report', 'exst', 'leave']],
  ['truck', '🚛', { ar: 'المعدة والأعطال', en: 'Truck & breakdowns', ur: 'گاڑی اور خرابی', ps: 'موټر او خرابي' }, ['chk', 'stop', 'endStop', 'tech', 'techCancel', 'maint', 'notruck', 'fuel', 'acc', 'wash', 'oilch']],
  ['money', '💰', { ar: 'الراتب والسلفة', en: 'Salary & advance', ur: 'تنخواہ اور ایڈوانس', ps: 'معاش او پور' }, ['smart', 'ask', 'pay', 'calc', 'frot', 'oldmonth', 'adv', 'rcpt', 'ts']],
  ['msgs', '✉️', { ar: 'الرسائل والإنذارات', en: 'Messages & warnings', ur: 'پیغامات اور وارننگ', ps: 'پیغامونه او خبرتیاوې' }, ['msg', 'warn']],
  ['docs', '📄', { ar: 'الوثائق والعهدة', en: 'Documents & custody', ur: 'کاغذات اور سامان', ps: 'کاغذونه او شیان' }, ['docs', 'custody']],
  ['app', '📱', { ar: 'الجوال والتطبيق', en: 'Phone & app', ur: 'فون اور ایپ', ps: 'ټیلیفون او ایپ' }, ['net', 'qerr', 'gps', 'phone', 'lang', 'install']],
  ['techc', '🔧', { ar: 'للبنشري', en: 'For the tyre-man', ur: 'پنکچر والے کے لیے', ps: 'د پنچر والا لپاره' }, ['jobs', 'jmedia', 'tyre', 'release', 'self', 'keep'], true]
];
// اقتراحات حسب وضع العامل الحين (من اللي ظاهر في شاشته)
function asSuggest() {
  const has = s => !!document.querySelector('.wk ' + s), out = [];
  const add = (c, k) => c && !out.includes(k) && out.push(k);
  add(has('#qre'), 'qerr');
  add(has('.warnc [data-act=out]'), 'forgot');
  add(has('[data-act=report]'), 'report');
  add(has('[data-act=short]'), 'short');
  add(has('.rcptc[onclick^="wRcptSign"]'), 'rcpt');
  add((W.warns || []).some(w => !w.ack_at), 'warn');
  add(has('.bar.bad [data-tab-go=docs]'), 'docs');
  add(has('[data-act=in]'), 'in');
  add(has('[data-act=stopEnd]'), 'endStop');
  add(has('.row2 [data-act=out]'), 'out');
  add(has('[data-act=stop]'), 'stop');
  add(S.me?.is_tech, 'jobs');
  add(true, 'tech');
  return out.slice(0, 4);
}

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
// البحث بمحرك الفهم (wguide.js): مرادفات، جذور الكلمات، غلطة حرف، وحروف إنجليزية للأوردو والبشتو
function asRank(q, list) {
  const ex = asNorm(q).split(/\s+/).map(w => SM_ROMAN[w]).filter(Boolean).join(' ');
  return typeof nluRank === 'function' ? nluRank(q, list, ex) : [];
}
function asSearch(q, list) { return asRank(q, list).map(r => r.x); }

/* ---------- المساعد الذكي: يجاوب من بيانات العامل نفسه (داخل الجوال، ما يطلع شي برّا) ---------- */
const SM_UI = {
  ar: { now: '📊 وضعك الحين', alert: '🔔 يحتاج انتباهك', days: 'هالشهر داومت {d} يوم، ومجموع ساعاتك {h} ساعة.', short: 'منها {n} يوم دوامه ناقص.', ot: 'الأوفر تايم: {h} ساعة.', due: 'مستحقك لين اليوم تقريباً {a} ريال.', dueN: 'هذا من الدوام المسجل بس، قبل الخصومات والسلف والإضافات. الرقم النهائي في التمشيط آخر الشهر.', adv: 'سلف هالشهر: {a} ريال.', advp: 'عندك طلب سلفة ينتظر الموافقة.', warn: 'عندك {n} إنذار ما قريته.', doc: '{k} تنتهي بعد {n} يوم. جدّدها وارفع الجديدة.', docx: '{k} منتهية! جدّدها وارفع الجديدة.', rcpt: 'عندك سند ينتظر توقيعك.', forgot: 'يوم {d} ما سجلت نهاية الدوام. اكتب عذر عشان ما تنخصم.', jobs: 'عندك {n} طلب بنشري ما خلص.', open: 'افتح', ok: 'كل شي تمام ✅ ما عندك شي معلّق.', bub: 'عندك {n} شي يحتاج انتباهك', dk: { iqama: 'إقامتك', license: 'رخصتك', driver_card: 'بطاقة السائق' } },
  en: { now: '📊 Your status now', alert: '🔔 Needs your attention', days: 'This month you worked {d} days, {h} hours in total.', short: '{n} of them were short days.', ot: 'Overtime: {h} hours.', due: 'Your pay so far is about {a} SAR.', dueN: 'Based on recorded attendance only, before deductions, advances and additions. The final amount is in the month-end slip.', adv: 'Advances this month: {a} SAR.', advp: 'You have an advance request waiting for approval.', warn: 'You have {n} unread warning(s).', doc: '{k} expires in {n} days. Renew it and upload the new one.', docx: '{k} has expired! Renew it and upload the new one.', rcpt: 'A receipt is waiting for your signature.', forgot: 'On {d} you did not check out. Send an excuse so it is not deducted.', jobs: 'You have {n} open tyre job(s).', open: 'Open', ok: 'All good ✅ nothing pending.', bub: '{n} thing(s) need your attention', dk: { iqama: 'Your iqama', license: 'Your licence', driver_card: 'Your driver card' } },
  ur: { now: '📊 آپ کی صورتحال', alert: '🔔 توجہ چاہیے', days: 'اس مہینے آپ نے {d} دن کام کیا، کل {h} گھنٹے۔', short: 'ان میں {n} دن کم گھنٹے تھے۔', ot: 'اوور ٹائم: {h} گھنٹے۔', due: 'آج تک آپ کی تنخواہ تقریباً {a} ریال۔', dueN: 'یہ صرف درج حاضری سے ہے، کٹوتی، ایڈوانس اور اضافے سے پہلے۔ آخری رقم مہینے کے آخر میں حساب میں۔', adv: 'اس مہینے ایڈوانس: {a} ریال۔', advp: 'آپ کی ایڈوانس درخواست منظوری کے انتظار میں ہے۔', warn: 'آپ کی {n} وارننگ ابھی نہیں پڑھی۔', doc: '{k} {n} دن میں ختم ہو جائے گا۔ نیا بنوا کر اپلوڈ کریں۔', docx: '{k} ختم ہو چکا ہے! نیا بنوا کر اپلوڈ کریں۔', rcpt: 'ایک رسید آپ کے دستخط کا انتظار کر رہی ہے۔', forgot: '{d} کو آپ نے کام ختم درج نہیں کیا۔ عذر بھیجیں تاکہ کٹوتی نہ ہو۔', jobs: 'آپ کے {n} پنکچر کام باقی ہیں۔', open: 'کھولیں', ok: 'سب ٹھیک ہے ✅ کچھ باقی نہیں۔', bub: '{n} چیز پر توجہ چاہیے', dk: { iqama: 'آپ کا اقامہ', license: 'آپ کا لائسنس', driver_card: 'ڈرائیور کارڈ' } },
  ps: { now: '📊 ستاسو حالت', alert: '🔔 پام ته اړتیا', days: 'په دې میاشت کې مو {d} ورځې کار کړی، ټول {h} ساعته.', short: 'په دوی کې {n} ورځې کم ساعتونه وو.', ot: 'اوور ټایم: {h} ساعته.', due: 'تر نن پورې ستاسو معاش نږدې {a} ریال.', dueN: 'دا یوازې له ثبت شوې حاضرۍ څخه دی، له کسر، پور او زیاتوالي مخکې. وروستۍ اندازه د میاشتې په پای کې په حساب کې.', adv: 'د دې میاشتې پور: {a} ریال.', advp: 'ستاسو د پور غوښتنه منظورۍ ته انتظار کوي.', warn: 'ستاسو {n} خبرتیا لا نه ده لوستل شوې.', doc: '{k} په {n} ورځو کې پای ته رسېږي. نوی یې جوړ او پورته یې کړئ.', docx: '{k} پای ته رسېدلی! نوی یې جوړ او پورته یې کړئ.', rcpt: 'یو رسید ستاسو لاسلیک ته انتظار کوي.', forgot: 'په {d} مو د کار پای نه دی ثبت کړی. عذر ولېږئ چې کسر نشي.', jobs: 'ستاسو {n} د پنچر کارونه پاتې دي.', open: 'پرانیزئ', ok: 'هر څه سم دي ✅ هیڅ پاتې نه دي.', bub: '{n} شیان پام ته اړتیا لري', dk: { iqama: 'ستاسو اقامه', license: 'ستاسو لایسنس', driver_card: 'د ډرایور کارت' } }
};
// جمل ثابتة تنقال بالصوت (الأرقام والأسماء تبقى مكتوبة بس، ما تنقال)
const SM_SAY = {
  ar: { intro: 'هذي الأشياء اللي تحتاج انتباهك. اضغط «افتح» جنب كل وحدة.', rcpt: 'عندك سند ينتظر توقيعك.', forgot: 'فيه يوم ما سجلت فيه نهاية الدوام. اكتب عذر عشان ما تنخصم.', warn: 'عندك إنذار ما قريته. افتحه واقرأه وأقر بالاستلام.', doc: 'فيه وثيقة من وثائقك قربت تنتهي. جدّدها وارفع الجديدة.', docx: 'فيه وثيقة من وثائقك منتهية. جدّدها وارفع الجديدة بسرعة.', jobs: 'عندك طلبات بنشري ما خلصت.', advp: 'طلب السلفة حقك ينتظر الموافقة.', status: 'هذا وضعك هالشهر: أيامك وساعاتك ومستحقك التقريبي لين اليوم. الرقم النهائي يطلع في التمشيط آخر الشهر.', listen: 'اسمع' },
  en: { intro: 'These things need your attention. Tap «Open» next to each one.', rcpt: 'A receipt is waiting for your signature.', forgot: 'There is a day you did not check out. Send an excuse so it is not deducted.', warn: 'You have an unread warning. Open it, read it and confirm receipt.', doc: 'One of your documents is about to expire. Renew it and upload the new one.', docx: 'One of your documents has expired. Renew it and upload the new one quickly.', jobs: 'You have open tyre jobs.', advp: 'Your advance request is waiting for approval.', status: 'This is your status this month: your days, hours and approximate pay so far. The final amount is in the month-end slip.', listen: 'Listen' },
  ur: { intro: 'ان چیزوں پر آپ کی توجہ چاہیے۔ ہر ایک کے ساتھ «کھولیں» دبائیں۔', rcpt: 'ایک رسید آپ کے دستخط کا انتظار کر رہی ہے۔', forgot: 'ایک دن آپ نے کام ختم درج نہیں کیا۔ عذر بھیجیں تاکہ کٹوتی نہ ہو۔', warn: 'آپ کی ایک وارننگ ابھی نہیں پڑھی۔ اسے کھولیں، پڑھیں اور وصولی کی تصدیق کریں۔', doc: 'آپ کا ایک کاغذ جلد ختم ہونے والا ہے۔ نیا بنوا کر اپلوڈ کریں۔', docx: 'آپ کا ایک کاغذ ختم ہو چکا ہے۔ جلدی نیا بنوا کر اپلوڈ کریں۔', jobs: 'آپ کے پنکچر کے کام باقی ہیں۔', advp: 'آپ کی ایڈوانس درخواست منظوری کے انتظار میں ہے۔', status: 'یہ اس مہینے آپ کی صورتحال ہے: دن، گھنٹے اور آج تک کی تقریباً تنخواہ۔ آخری رقم مہینے کے آخر میں حساب میں آئے گی۔', listen: 'سنیں' },
  ps: { intro: 'دې شیانو ته ستاسو پام ته اړتیا ده. د هر یو تر څنګ «پرانیزئ» کېکاږئ.', rcpt: 'یو رسید ستاسو لاسلیک ته انتظار کوي.', forgot: 'یوه ورځ مو د کار پای نه دی ثبت کړی. عذر ولېږئ چې کسر نشي.', warn: 'ستاسو یوه خبرتیا لا نه ده لوستل شوې. خلاصه یې کړئ، ویې لولئ او ترلاسه کول یې تایید کړئ.', doc: 'ستاسو یو کاغذ ژر پای ته رسېږي. نوی یې جوړ او پورته یې کړئ.', docx: 'ستاسو یو کاغذ پای ته رسېدلی. ژر نوی یې جوړ او پورته یې کړئ.', jobs: 'ستاسو د پنچر کارونه پاتې دي.', advp: 'ستاسو د پور غوښتنه منظورۍ ته انتظار کوي.', status: 'دا د دې میاشتې ستاسو حالت دی: ورځې، ساعتونه او تر نن پورې نږدې معاش. وروستۍ اندازه د میاشتې په پای کې په حساب کې راځي.', listen: 'واورئ' }
};
const smSay = () => SM_SAY[S.lang] || SM_SAY.ar;
const smT = () => SM_UI[S.lang] || SM_UI.ar;
const smF = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
// اللي يحتاج انتباه العامل الحين: [نص، تبويب يفتحه، مهم؟]
function smAlerts() {
  const U = smT(), me = S.me || {}, out = [], today = rDate();
  if (!me.code) return out;
  (W.rcpt || []).filter(r => r.status === 'pending').forEach(() => out.push([U.rcpt, 'home', 1, 'rcpt']));
  const v = typeof wView === 'function' ? wView() : W;
  (v.att || []).filter(a => a.in_at && !a.out_at && a.day < today && a.day >= addDays(today, -6) && !(v.excuses || []).some(e => e.day === a.day)).slice(0, 2).forEach(a => out.push([smF(U.forgot, { d: a.day.slice(5).split('-').reverse().join('/') }), 'month', 1, 'forgot']));
  const nw = (W.warns || []).filter(w => !w.ack_at).length; if (nw) out.push([smF(U.warn, { n: nw }), 'home', 1, 'warn']);
  for (const [k, f] of [['iqama', 'iqama_exp'], ['license', 'license_exp'], ['driver_card', 'driver_card_exp']]) {
    const d = me[f]; if (!d) continue;
    const n = Math.round((new Date(d + 'T12:00:00Z') - new Date(today + 'T12:00:00Z')) / 864e5);
    if (n < 0) out.push([smF(U.docx, { k: U.dk[k] }), 'docs', 1, 'docx']); else if (n <= 30) out.push([smF(U.doc, { k: U.dk[k], n }), 'docs', n <= 14 ? 1 : 0, 'doc']);
  }
  if (me.is_tech) { const n = (W.jobs || []).filter(j => j.status === 'open' || j.status === 'arrived').length; if (n) out.push([smF(U.jobs, { n }), 'jobs', 0, 'jobs']); }
  if ((W.advs || []).some(a => a.status === 'pending')) out.push([U.advp, 'inbox', 0, 'advp']);
  return out;
}
// وضع العامل هالشهر من بياناته المسجلة
function smStatus() {
  const U = smT(), me = S.me; if (!me || typeof payCalc !== 'function') return [];
  try {
    const v = wView(), ym = rYM();
    const p = payCalc(me, ym, { att: v.att, stops: v.stops, excuses: v.excuses, leaves: v.leaves, shifts: W.shifts, wins: W.wins, advs: [], items: [], warns: W.warns });
    const out = [smF(U.days, { d: p.present + (p.short || 0), h: Math.round(hNum(p.ms)) }) + (p.short ? ' ' + smF(U.short, { n: p.short }) : '')];
    if (p.otH) out.push(smF(U.ot, { h: p.otH }));
    out.push(smF(U.due, { a: money(p.base + p.otAmt + p.settle) }) + '\n' + U.dueN);
    const adv = (W.advs || []).filter(a => a.month === ym && a.status === 'approved').reduce((n, a) => n + +a.amount, 0);
    if (adv) out.push(smF(U.adv, { a: money(adv) }));
    return out;
  } catch (e) { return []; }
}
// عقل مساعد العامل: يجاوب عن بياناته هو بس، بلغته (حتى لو كتب بحروف إنجليزية)
const WB = {
  ar: { today: 'اليوم', in: 'بدأت {t}', run: 'وللحين شغال', out: 'وخلصت {t}', worked: 'اشتغلت {h}', left: 'باقي لك {h} لين تكمل ساعات الدوام', none: 'ما سجلت حضور اليوم', ot: 'الأوفر تايم هالشهر: {h} ساعة = {a} ريال', ot0: 'ما عندك أوفر تايم هالشهر', adv: 'سلفك هالشهر: {a} ريال', adv0: 'ما عندك سلف هالشهر', advp: 'وفيه طلب ينتظر الموافقة', doc: '{k}: تنتهي {d}', doc0: 'ما فيه تاريخ انتهاء مسجل لوثائقك', truck: 'قلابك: {e}', proj: 'مشروعك: {p}', shift: 'دوامك من {a} إلى {b} ({h} ساعات)', warn: 'عندك {n} إنذار، {u} منها ما قريته', warn0: 'ما عندك إنذارات ✅', h: '{h} ساعة و{m} دقيقة' },
  en: { today: 'Today', in: 'You started at {t}', run: 'and you are still working', out: 'and finished at {t}', worked: 'You worked {h}', left: '{h} left to complete your shift hours', none: 'You have not checked in today', ot: 'Overtime this month: {h} hours = {a} SAR', ot0: 'No overtime this month', adv: 'Advances this month: {a} SAR', adv0: 'No advances this month', advp: 'and a request is waiting for approval', doc: '{k}: expires {d}', doc0: 'No expiry dates recorded for your documents', truck: 'Your truck: {e}', proj: 'Your project: {p}', shift: 'Your shift is from {a} to {b} ({h} hours)', warn: 'You have {n} warning(s), {u} unread', warn0: 'No warnings ✅', h: '{h} h {m} min' },
  ur: { today: 'آج', in: 'آپ نے {t} پر شروع کیا', run: 'اور ابھی کام جاری ہے', out: 'اور {t} پر ختم کیا', worked: 'آپ نے {h} کام کیا', left: 'ڈیوٹی کے گھنٹے پورے ہونے میں {h} باقی', none: 'آج آپ نے حاضری درج نہیں کی', ot: 'اس مہینے اوور ٹائم: {h} گھنٹے = {a} ریال', ot0: 'اس مہینے کوئی اوور ٹائم نہیں', adv: 'اس مہینے ایڈوانس: {a} ریال', adv0: 'اس مہینے کوئی ایڈوانس نہیں', advp: 'اور ایک درخواست منظوری کے انتظار میں ہے', doc: '{k}: {d} کو ختم', doc0: 'آپ کے کاغذات کی ختم ہونے کی تاریخ درج نہیں', truck: 'آپ کی گاڑی: {e}', proj: 'آپ کا پروجیکٹ: {p}', shift: 'آپ کی ڈیوٹی {a} سے {b} تک ({h} گھنٹے)', warn: 'آپ کی {n} وارننگ، {u} ابھی نہیں پڑھی', warn0: 'کوئی وارننگ نہیں ✅', h: '{h} گھنٹے {m} منٹ' },
  ps: { today: 'نن', in: 'تاسو په {t} پیل کړی', run: 'او لا کار کوئ', out: 'او په {t} مو پای ته ورساوه', worked: 'تاسو {h} کار کړی', left: 'د دندې ساعتونو پوره کېدو ته {h} پاتې', none: 'نن مو حاضري نه ده ثبت کړې', ot: 'د دې میاشتې اوور ټایم: {h} ساعته = {a} ریال', ot0: 'په دې میاشت کې اوور ټایم نشته', adv: 'د دې میاشتې پور: {a} ریال', adv0: 'په دې میاشت کې پور نشته', advp: 'او یوه غوښتنه منظورۍ ته انتظار کوي', doc: '{k}: په {d} پای ته رسېږي', doc0: 'ستاسو د کاغذونو د پای نېټه نه ده ثبت شوې', truck: 'ستاسو موټر: {e}', proj: 'ستاسو پروژه: {p}', shift: 'ستاسو دنده له {a} څخه تر {b} پورې ({h} ساعته)', warn: 'تاسو {n} خبرتیاوې لرئ، {u} یې نه دي لوستل شوي', warn0: 'هیڅ خبرتیا نشته ✅', h: '{h} ساعته {m} دقیقې' }
};
const WB_I = [
  ['today', /اليوم|الحين|today|\bnow\b|\baa?j\b|آج|\sنن\s|\sنن؟/],
  ['ot', /اوفر|اضافي|overtime|\bot\b|اوور/],
  ['adv', /سلف|advance|ایڈوانس|پور|qarz|قرض/],
  ['doc', /اقام|رخص|بطاق|وثيق|iqama|licen|card|document|اقامہ|لائسنس|کاغذ|اقامه|لایسنس|کارت/],
  ['truck', /قلاب|معد|مشروع|شفت|وقت الدوام|متى الدوام|truck|project|shift|gari|gaari|گاڑی|پروجیکٹ|موټر|پروژه|ڈیوٹی|دنده/],
  ['warn', /انذار|warning|وارننگ|خبرتیا/]
];
function smBrain(q) {
  const me = S.me; if (!me) return null;
  const n = asNorm(q), raw = ' ' + String(q).toLowerCase() + ' ', it = (WB_I.find(([, r]) => r.test(raw) || r.test(n)) || [null])[0]; if (!it) return null;
  const B = WB[S.lang] || WB.ar, F = smF, ym = rYM(), out = [];
  const hmT = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return F(B.h, { h: Math.floor(m / 60), m: m % 60 }); };
  try {
    const sh = shiftOf(me, W.shifts), s = st();
    if (it === 'today') {
      const ds = shiftDay(sh), a = (wView().att || []).find(x => x.day === ds);
      if (!a || !a.in_at) out.push(B.none);
      else { const ms = netMs(a, sh, wView().stops); out.push(F(B.in, { t: fT(a.in_at) }) + ' ' + (a.out_at ? F(B.out, { t: fT(a.out_at) }) : B.run), F(B.worked, { h: hmT(ms) })); const left = +s.std_hours * 36e5 - ms; if (!a.out_at && left > 0) out.push(F(B.left, { h: hmT(left) })); }
    } else if (it === 'ot') {
      const v = wView(), p = payCalc(me, ym, { att: v.att, stops: v.stops, excuses: v.excuses, leaves: v.leaves, shifts: W.shifts, wins: W.wins, advs: [], items: [], warns: W.warns });
      out.push(p.otH ? F(B.ot, { h: r2(p.otH), a: money(p.otAmt) }) : B.ot0);
    } else if (it === 'adv') {
      const a = (W.advs || []).filter(x => x.month === ym && x.status === 'approved').reduce((s_, x) => s_ + +x.amount, 0);
      out.push(a ? F(B.adv, { a: money(a) }) : B.adv0); if ((W.advs || []).some(x => x.status === 'pending')) out.push(B.advp);
    } else if (it === 'doc') {
      const U = smT(); [['iqama', 'iqama_exp'], ['license', 'license_exp'], ['driver_card', 'driver_card_exp']].forEach(([k, f]) => me[f] && out.push(F(B.doc, { k: U.dk[k], d: me[f] })));
      if (!out.length) out.push(B.doc0);
    } else if (it === 'truck') {
      const eq = typeof myEq === 'function' ? myEq(shiftDay(sh)) : null;
      if (eq) out.push(F(B.truck, { e: eq.id + (eq.plate ? ' · ' + eq.plate : '') })); if (W.proj) out.push(F(B.proj, { p: W.proj.name }));
      out.push(F(B.shift, { a: sh.start, b: sh.end, h: s.std_hours }));
    } else if (it === 'warn') {
      const w = (W.warns || []).filter(x => x.status !== 'cancelled'); out.push(w.length ? F(B.warn, { n: w.length, u: w.filter(x => !x.ack_at).length }) : B.warn0);
    }
  } catch (e) { return null; }
  return out.length ? out : null;
}
// أسئلة عن الوضع (راتب، أيام…) بأي لغة، حتى بحروف إنجليزية
const SM_INTENT = /راتب|مستحق|فلوس|كم يوم|ايام|دوام|حضور|ساعات|tankh|tankhw|salary|pay|money|paisa|paise|days|hours|haziri|hazri|تنخواہ|تنخواه|پیسے|پیسه|معاش|پیسې|حاضری|حاضري|دن|ورځ|ساعت|گھنٹے/i;
// تهجئة أوردو/بشتو بحروف إنجليزية ← كلمات البحث
const SM_ROMAN = { tankhwa: 'تنخواہ', tankha: 'تنخواہ', salary: 'راتب', haziri: 'حاضری', hazri: 'حاضری', chutti: 'چھٹی', chuti: 'چھٹی', gari: 'گاڑی', gaari: 'گاڑی', gadi: 'گاڑی', puncture: 'پنکچر', panchar: 'پنکچر', tyre: 'پنکچر', advance: 'ایڈوانس', paisa: 'پیسے', paise: 'پیسے', late: 'دیر', der: 'دیر', selfie: 'سیلفی', oil: 'تیل', diesel: 'ڈیزل', accident: 'حادثہ', warning: 'وارننگ', leave: 'چھٹی', khatam: 'ختم', shuru: 'شروع', iqama: 'اقامہ', license: 'لائسنس' };

function assistSheet() {
  const U = asT(), T = t(), lg = S.lang, list = ASST.filter(x => !x.tech || S.me?.is_tech);
  const el = sheet(`<div class="asst"><h3>${esc(U.t)}</h3><p class="mut">${esc(U.hi.replace('{n}', (S.me?.name || '').split(' ')[0]))}</p>
    <input id="asq" class="bigtext" type="search" placeholder="${esc(U.ph)}" autocomplete="off">
    <div id="asl" class="asl"></div><div id="asa" hidden></div>
    <button class="ghost wide" id="asx">${esc(T.close)}</button></div>`, T.dir);
  const L_ = el.q('#asl'), A_ = el.q('#asa'), inp = el.q('#asq');
  const UI2 = { ar: ['💡 يمكن تحتاج الحين', 'اختر الموضوع'], en: ['💡 You may need now', 'Choose a topic'], ur: ['💡 شاید ابھی ضرورت ہو', 'موضوع چنیں'], ps: ['💡 ښايي اوس اړتیا ولرئ', 'موضوع وټاکئ'] }[lg] || ['💡', ''];
  const qBtn = x => `<button class="asq" data-k="${x.k}">${typeof TOURS !== 'undefined' && TOURS[x.k] ? '👆 ' : ''}${esc(x.q[lg] || x.q.ar)}</button>`;
  const cats = AS_CATS.filter(c => !c[4] || S.me?.is_tech);
  let cat = null;
  const bindQ = () => L_.querySelectorAll('[data-k]').forEach(b => b.onclick = () => showAns(b.dataset.k));
  const showList = () => {
    A_.hidden = true; L_.hidden = false; inp.hidden = false; (window.voiceStop ? voiceStop() : speechSynthesis.cancel?.());
    const q = inp.value.trim();
    if (q) {
      const rk = asRank(q, list), sure = nluSure(rk), r = rk.map(z => z.x).slice(0, 8);
      const wb = smBrain(q), pf = !wb && !sure ? nluPage(q, document.querySelector('.wk')) : [];
      L_.innerHTML = (wb ? `<div class="axbr"><b>🤖</b>${wb.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : SM_INTENT.test(q) ? smCard() : '') + (sure && !wb ? nluAnsHtml(r[0], lg) : '') + nluPageHtml(pf, lg) + ((sure && !wb ? r.slice(1) : r).map(qBtn).join('') || (SM_INTENT.test(q) || wb || sure || pf.length ? '' : `<p class="mut">${esc(U.none)}</p>`)) + `<button class="btn wide" id="asm">${esc(U.ask)}</button>`;
      el.q('#asm').onclick = () => { enqueue({ t: 'msg', text: '❓ ' + q }); W.msgs?.unshift({ body: '❓ ' + q, created_at: new Date().toISOString(), from_staff: false }); toast(U.asked); el.close(); wRender(); };
    } else if (cat) {
      const c = cats.find(x => x[0] === cat);
      L_.innerHTML = `<h4 class="ascat">${c[1]} ${esc(c[2][lg] || c[2].ar)}</h4>` + c[3].map(k => list.find(x => x.k === k)).filter(Boolean).map(qBtn).join('') + `<button class="ghost wide" id="ascb">${esc(U.back)}</button>`;
      el.q('#ascb').onclick = () => { cat = null; showList(); };
    } else {
      const sug = asSuggest().map(k => list.find(x => x.k === k)).filter(Boolean);
      L_.innerHTML = smAlertsHtml() + smCard() + (sug.length ? `<h4 class="ascat">${esc(UI2[0])}</h4>${sug.map(qBtn).join('')}` : '')
        + `<h4 class="ascat">${esc(UI2[1])}</h4><div class="ascats">${cats.map(c => `<button class="ascard" data-c="${c[0]}"><span>${c[1]}</span><b>${esc(c[2][lg] || c[2].ar)}</b></button>`).join('')}</div>`;
      L_.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; showList(); L_.scrollTop = 0; });
    }
    bindQ();
    if (q && typeof nluPageBind === 'function') nluPageBind(L_, nluPage(q, document.querySelector('.wk')), () => { voiceStop(); el.close(); });
    L_.querySelectorAll('[data-sms]').forEach(b => b.onclick = () => { const V = smSay(); if (b.dataset.sms === 'st') return speak(V.status); const ks = [...new Set(smAlerts().map(x => x[3]))]; speak([V.intro, ...ks.map(k => V[k]).filter(Boolean)]); });
    L_.querySelectorAll('[data-smt]').forEach(b => b.onclick = () => { (window.voiceStop ? voiceStop() : 0); el.close(); W.tab = b.dataset.smt; wRender(); window.scrollTo(0, 0); });
  };
  const smAlertsHtml = () => { const al = smAlerts(), M = smT(); return al.length ? `<h4 class="ascat smh">${esc(M.alert)}<button class="ghost xs" data-sms="al">🔊 ${esc(smSay().listen)}</button></h4>` + al.map(([tx, tab, hi]) => `<div class="smal ${hi ? 'hi' : ''}"><span>${esc(tx)}</span><button class="btn xs" data-smt="${tab}">${esc(M.open)}</button></div>`).join('') : ''; };
  const smCard = () => { const st_ = smStatus(), M = smT(); return st_.length ? `<h4 class="ascat smh">${esc(M.now)}<button class="ghost xs" data-sms="st">🔊 ${esc(smSay().listen)}</button></h4><div class="card smst">${st_.map(x => `<p>${esc(x).replace(/\n/g, '<br><small class="mut">')}${x.includes('\n') ? '</small>' : ''}</p>`).join('')}<button class="ghost xs" data-smt="month">${esc(M.open)}</button></div>` : ''; };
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
.asl{display:flex;flex-direction:column;gap:8px;margin:12px 0;max-height:58vh;overflow:auto}.asq{font:inherit;font-size:16px;text-align:start;padding:12px 14px;border:1px solid #e3e6ee;border-radius:14px;background:#fff;color:inherit;cursor:pointer;min-height:48px}
.asfab{position:fixed}.smdot{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#dc2626;color:#fff;font:700 12px/20px sans-serif;font-style:normal;text-align:center;padding:0 5px}.smbub{position:fixed;left:14px;bottom:calc(146px + env(safe-area-inset-bottom));z-index:41;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:14px;padding:10px 14px;font-weight:700;box-shadow:0 6px 20px #0002;animation:smb .4s ease-out}@keyframes smb{from{transform:translateY(10px);opacity:0}}.smal{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border:1px solid #fde68a;background:#fffbeb;border-radius:14px}.smal.hi{border-color:#fca5a5;background:#fef2f2}.smst p{margin:4px 0;line-height:1.8}.axbr{background:linear-gradient(#eef4ff,#f8faff);border:1px solid #c7d7fe;border-radius:16px;padding:12px 14px;margin:8px 0}.axbr p{margin:4px 0;line-height:1.8}.smh{display:flex;align-items:center;justify-content:space-between;gap:8px}
.asans{margin:10px 0}.asans p{margin:8px 0 0;line-height:1.9}
.ascat{margin:6px 0 0;font-size:15px;color:#6b7280}.ascats{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ascard{font:inherit;display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 8px;border:1px solid #e3e6ee;border-radius:16px;background:#fff;color:inherit;cursor:pointer;min-height:96px}.ascard span{font-size:30px}.ascard b{font-size:15px;text-align:center}`;
  document.head.appendChild(st);
  const _wRender = wRender;
  wRender = function () {
    _wRender.apply(this, arguments);
    if (S.kind !== 'worker' || !S.me || document.querySelector('.wk .asfab')) return;
    const wk = document.querySelector('.wk'); if (!wk) return;
    const b = document.createElement('button'); b.className = 'asfab'; b.innerHTML = `🤖 <span>${esc(asT().btn)}</span>`; b.onclick = assistSheet;
    wk.appendChild(b);
    smBadge(b);
  };
  // نقطة حمراء على زر المساعد إذا فيه شي مهم، وفقاعة مرة وحدة في اليوم
  function smBadge(b) {
    const hi = smAlerts().filter(x => x[2]); if (!hi.length) return;
    const d = document.createElement('i'); d.className = 'smdot'; d.textContent = hi.length; b.appendChild(d);
    const key = 'tz-smbub-' + S.me.code, sig = rDate() + ':' + hi.map(x => x[0]).join('|');
    if (localStorage.getItem(key) === sig) return; localStorage.setItem(key, sig);
    const u = document.createElement('div'); u.className = 'smbub'; u.textContent = '🔔 ' + smF(smT().bub, { n: hi.length }); u.onclick = () => { u.remove(); assistSheet(); };
    b.parentNode.appendChild(u); setTimeout(() => u.remove(), 7000);
  }
})();
