/* =====================================================================
   مساعد تطبيق الحسابات (acc.html): للرئيس والمحاسب والمدير التنفيذي.
   عربي فقط، أصوات جاهزة من voice/ar/ (نفس نظام باقي المساعدين)،
   و«ورّني كيف» على محرك wguide.js (CTOURS). آمن: بدون اتصال بأي خدمة،
   النصوص ثابتة وعامة، والدليل يأشّر بس وما يضغط أي زر بنفسه.
   ===================================================================== */
'use strict';
// w: يحتاج صلاحية كتابة (الرئيس والمحاسب) · m: للرئيس بس · ro: للمدير التنفيذي (اطلاع)
// خطوة: route الصفحة (#/route)، set قيم في AC، sel العنصر، info خطوة شرح تنتهي بـ«تمام»
const CX = [
  // البداية
  { k: 'c_about', c: 'cstart', q: 'وش هو تطبيق الحسابات؟', kw: 'تطبيق الحسابات شرح وش',
    a: 'هنا حسابات المؤسسة: مصاريف كل شهر، وتكلفة كل قلاب، وأقساط العقود، والفلوس اللي لنا عند الغير، والمخزون. الرئيسية تعطيك ملخص الشهر، والقائمة تحت تنقلك بين الصفحات.' },
  { k: 'c_month', c: 'cstart', q: 'كيف أغيّر الشهر؟', kw: 'شهر قبل تغيير الشهر',
    a: 'فوق في الصفحة فيه اسم الشهر وجنبه سهمين. اضغط السهم تروح للشهر اللي قبل أو اللي بعده.',
    tour: [{ route: 'home', sel: '.mpick', info: 1, s: 'اضغط الأسهم هنا تغيّر الشهر.' }] },
  { k: 'c_lock', c: 'cstart', q: 'وش يعني القفل جنب الشهر؟', kw: 'قفل مقفل شهر',
    a: 'الشهر المقفل خلص حسابه، وما ينضاف فيه ولا ينعدل شي، عشان تبقى أرقامه ثابتة.' },
  { k: 'c_roles', c: 'cstart', q: 'مين يقدر يسجّل ويعدّل هنا؟', kw: 'صلاحيات مين يعدل',
    a: 'الرئيس والمحاسب يسجّلون: يرفعون المصاريف، ويسجّلون السداد والتحويلات والمخزون. العقود وأنواع المصاريف وأسعار المشاريع وبيانات القلابات للرئيس بس. والمدير التنفيذي يشوف بس وما يعدّل.' },
  { k: 'c_ro', c: 'cstart', ro: 1, q: 'ليش ما تطلع لي أزرار الإضافة؟', kw: 'ما اقدر اعدل ازرار اطلاع',
    a: 'حسابك للاطلاع بس: تشوف كل الأرقام والتفاصيل، والتسجيل والتعديل للرئيس والمحاسب.' },

  // المصاريف
  { k: 'c_xl', c: 'cexp', w: 1, q: 'كيف أرفع ملف المصاريف الإكسل؟', kw: 'رفع اكسل ملف مصاريف',
    a: 'اضغط «رفع ملف الإكسل» واختر ملف المصاريف. التطبيق يقرا ورقة المصاريف ويضيف الفواتير الجديدة بس، ولو رفعت نفس الملف مرة ثانية ما يتكرر شي. والملف ينقرا داخل جوالك.',
    tour: [{ route: 'home', sel: 'button[onclick="xlForm()"]', s: 'اضغط «رفع ملف الإكسل».' }, { sel: '#xp', info: 1, s: 'اضغط «اختر الملف» واختر ملف المصاريف.' }] },
  { k: 'c_photos', c: 'cexp', w: 1, q: 'كيف أرفع صور الفواتير؟', kw: 'صور فواتير رفع زيب',
    a: 'اضغط «صور الفواتير». اسم كل صورة لازم يكون رقم الصف في جدول المصاريف، مثل مية وسبعة وستين. اختر الصور كلها مرة وحدة، أو ملف مضغوط فيه الصور، وكل صورة تنحفظ مع صفها.',
    tour: [{ route: 'home', sel: 'button[onclick="phBulk()"]', s: 'اضغط «صور الفواتير».' }, { sel: '#pP', info: 1, s: 'اختر الصور كلها مرة وحدة، واسم كل صورة رقم صفها.' }] },
  { k: 'c_find', c: 'cexp', q: 'كيف أدوّر على مصروف معيّن؟', kw: 'بحث مصروف مورد فاتورة',
    a: 'في «المصاريف» اكتب في خانة البحث اسم المورد، أو رقم الفاتورة، أو رقم القلاب، أو اسم العامل. وتقدر تختار النوع من الأزرار اللي فوق.',
    tour: [{ route: 'exp', sel: '.srch', info: 1, s: 'اكتب هنا اللي تدوّر عليه.' }] },
  { k: 'c_detail', c: 'cexp', q: 'كيف أشوف تفاصيل مصروف وصورة فاتورته؟', kw: 'تفاصيل مصروف صورة فاتورة',
    a: 'في «المصاريف» اضغط على المصروف، وتطلع لك كل تفاصيله: المبلغ والضريبة والنوع والقلاب والمورد، ومين سجّله، وصورة الفاتورة إذا موجودة.',
    tour: [{ route: 'exp', sel: '.abd .card .rw', info: 1, s: 'اضغط على أي مصروف تشوف تفاصيله.' }] },
  { k: 'c_phadd', c: 'cexp', w: 1, q: 'كيف أضيف صورة فاتورة لمصروف واحد؟', kw: 'اضافة صورة فاتورة مصروف',
    a: 'افتح المصروف من «المصاريف»، واضغط «إضافة صورة الفاتورة»، واختر الصورة.' },
  { k: 'c_rev', c: 'cexp', w: 1, q: 'سجّلت مصروف غلط، كيف ألغيه؟', kw: 'غلط الغاء قيد حذف مكرر',
    a: 'ما فيه حذف. افتح المصروف واضغط «إلغاء القيد»، واكتب السبب. ينضاف قيد عكسي بنفس المبلغ بالسالب، ويبقى الاثنين في السجل عشان كل شي يكون واضح.' },
  { k: 'c_expxl', c: 'cexp', q: 'كيف أنزّل مصاريف الشهر إكسل؟', kw: 'تنزيل اكسل مصاريف الشهر',
    a: 'في «المصاريف» انزل تحت واضغط «تنزيل إكسل للشهر».',
    tour: [{ route: 'exp', sel: 'button[onclick="expCsv()"]', info: 1, s: 'اضغط هنا ينزل لك ملف مصاريف الشهر.' }] },
  { k: 'c_types', c: 'cexp', q: 'وش يعني «على القلابات» و«إدارة وعام»؟', kw: 'على القلابات ادارة عام انواع',
    a: 'كل مصروف له جهة: على قلاب أو سيارة معيّنة، أو إدارة وصيانة وعام، أو عامل، أو مخزون. الرئيسية تجمع لك كل جهة لحالها، وتحت تشوف المصاريف حسب النوع بدون ضريبة.' },

  // القلابات
  { k: 'c_eqcost', c: 'ceq', q: 'كيف تنحسب تكلفة القلاب في الشهر؟', kw: 'تكلفة قلاب شهر حساب',
    a: 'تكلفة القلاب في الشهر هي: مصاريفه، واللي انصرف له من المخزون، وقسطه بدون ضريبة. افتح «القلابات» تشوف كل قلاب وتكلفته، واضغط عليه تشوف التفاصيل.',
    tour: [{ route: 'eq', sel: '.abd .card .rw', info: 1, s: 'اضغط على أي قلاب تشوف تكلفته بالتفصيل.' }] },
  { k: 'c_eqedit', c: 'ceq', m: 1, q: 'كيف أعدّل بيانات القلاب وقسطه؟', kw: 'بيانات قلاب قسط عقد صاحب',
    a: 'افتح القلاب من «القلابات»، واضغط «بيانات القلاب». تحدد نوعه، وصاحبه، وعقده، وقسطه الشهري، وهل ينحسب عليه نصيب من المصاريف العامة.' },

  // الأقساط
  { k: 'c_pay', c: 'ccon', w: 1, q: 'كيف أسجّل سداد قسط؟', kw: 'سداد قسط تحويل عقد',
    a: 'اضغط «سداد قسط»، واختر العقد، واكتب المبلغ المحوّل والتاريخ ورقم الحوالة، واضغط حفظ. التطبيق يوزّعه على الأقساط بالترتيب.',
    tour: [{ route: 'home', sel: 'button[onclick="payForm()"]', s: 'اضغط «سداد قسط».' }, { sel: '#pA', info: 1, s: 'اختر العقد، واكتب المبلغ والتاريخ، واضغط حفظ.' }] },
  { k: 'c_late', c: 'ccon', q: 'وش يعني «متأخر» و«المتبقي» في الأقساط؟', kw: 'متأخر متبقي قسط جاي',
    a: 'المتبقي هو كل اللي باقي من العقد. والمتأخر هو الأقساط اللي جا وقتها وما انسددت. والقسط الجاي يطلع لك تاريخه ومبلغه.',
    tour: [{ route: 'con', sel: '.abd .k3', info: 1, s: 'هنا المتبقي، والمتأخر الحين، والمسدد.' }] },
  { k: 'c_noalert', c: 'ccon', q: 'وش يعني عقد «بدون تنبيه»؟', kw: 'بدون تنبيه عقد معلق',
    a: 'عقد ما بدأ سداده للحين، فما ينحسب عليه متأخر. أول ما تبدأ الدفعات، الرئيس يفعّل التنبيه من «تعديل العقد».' },
  { k: 'c_conedit', c: 'ccon', m: 1, q: 'كيف أضيف عقد جديد أو أقساطه؟', kw: 'عقد جديد اقساط جدول',
    a: 'في «الأقساط» تحت اضغط «عقد جديد»، واكتب اسمه وشركته وقيمته. وبعدين افتحه واضغط «أقساط»، وحدد أول استحقاق والمبلغ والعدد وكل كم شهر.',
    tour: [{ route: 'con', sel: 'button[onclick="conEdit()"]', info: 1, s: 'اضغط هنا تضيف عقد جديد.' }] },
  { k: 'c_payrev', c: 'ccon', w: 1, q: 'سجّلت سداد غلط، وش أسوي؟', kw: 'سداد غلط الغاء تحويل',
    a: 'افتح العقد، واضغط على التحويل الغلط، واضغط «إلغاء القيد» واكتب السبب. ينضاف قيد عكسي ويبقى الاثنين في السجل.' },

  // فلوسنا عند الغير
  { k: 'c_cli', c: 'ccli', q: 'وش هي صفحة «فلوسنا عند الغير»؟', kw: 'فلوسنا عند الغير عملاء مستحقات',
    a: 'كل جهة لنا عندها فلوس: فواتير، ومستخلصات، وأرصدة قديمة، وأحكام. تشوف لكل جهة كم فوترنا، وكم حوّلوا، وكم باقي عندهم، ومين متأخر. تلقاها في «المزيد».',
    tour: [{ route: 'more', sel: '.rw[onclick="go(\'cli\')"]', info: 1, s: 'اضغط هنا تفتح فلوسنا عند الغير.' }] },
  { k: 'c_inv', c: 'ccli', w: 1, q: 'كيف أسجّل فاتورة أو مستخلص لنا عند جهة؟', kw: 'فاتورة مستخلص مبلغ لنا تسجيل',
    a: 'في «فلوسنا عند الغير» اضغط «مبلغ لنا عند جهة». اختر الجهة والنوع، واكتب الرقم والمبلغ والضريبة وشهر الشغل، وارفق ملف الفاتورة إذا عندك.',
    tour: [{ route: 'cli', sel: 'button[onclick="invForm()"]', info: 1, s: 'اضغط هنا تسجّل مبلغ لنا عند جهة.' }] },
  { k: 'c_rcv', c: 'ccli', w: 1, q: 'وصلنا تحويل من عميل، كيف أسجّله؟', kw: 'تحويل وصلنا عميل سداد',
    a: 'اضغط «تحويل وصلنا»، واختر العميل، واكتب المبلغ والتاريخ ورقم الحوالة. وتقدر تختار الفاتورة، أو تخليه ينحسب لحاله على أقدم فاتورة مفتوحة.',
    tour: [{ route: 'cli', sel: 'button[onclick="rcvForm()"]', info: 1, s: 'اضغط هنا تسجّل التحويل اللي وصل.' }] },
  { k: 'c_newcli', c: 'ccli', w: 1, q: 'كيف أضيف جهة جديدة أو أحدّث حالتها؟', kw: 'جهة جديدة عميل حالة متابعة',
    a: 'اضغط «جهة جديدة» واكتب بياناتها ومدة السداد. وفي صفحة الجهة اضغط «الحالة والبيانات» تحدد وضعها، مثل متأخرين أو في المحكمة، وتكتب الخطوة الجاية وتاريخها، ويذكّرك فيها التطبيق.',
    tour: [{ route: 'cli', sel: 'button[onclick="cliForm()"]', info: 1, s: 'اضغط هنا تضيف جهة جديدة.' }] },
  { k: 'c_clixl', c: 'ccli', w: 1, q: 'كيف أرفع جدول الفواتير والمستخلصات من الإكسل؟', kw: 'اكسل جدول فواتير مستخلصات رفع شركات دفعات',
    a: 'في «فلوسنا عند الغير» اضغط «من الإكسل» واختر ملف أو أكثر. التطبيق يجمع كل شركة لحالها، ويعرض لك كم فوترنا وكم حوّلوا وكم باقي، والدفعة المرحّلة تنحسب مرة وحدة. لو فيه شي غلط في الملف يعلّم عليه بالأصفر. راجع وبعدين اضغط «اعتماد وتسجيل»، ولو رفعته مرة ثانية ما يتكرر شي.',
    tour: [{ route: 'cli', sel: 'button[onclick="cliXlForm()"]', s: 'اضغط «من الإكسل».' }, { sel: '#cxp', info: 1, s: 'اختر ملف الجدول، أو كل الملفات مرة وحدة.' }] },
  { k: 'c_clilate', c: 'ccli', q: 'كيف أعرف مين متأخر علينا؟', kw: 'متأخر عميل تنبيه ما حول',
    a: 'في «فلوسنا عند الغير» قسم «متأخرات» يطلع لك كل جهة متأخرة، وكم عليها، ومتى آخر تحويل. ونفس التنبيه يطلع في الرئيسية.' },
  { k: 'c_void', c: 'ccli', w: 1, q: 'سجّلت فاتورة أو تحويل غلط، وش أسوي؟', kw: 'الغاء فاتورة تحويل غلط',
    a: 'اضغط «إلغاء» جنب الفاتورة أو التحويل الغلط. ينلغي ويبقى في السجل، وتسجّل الصح من جديد.' },
  { k: 'c_price', c: 'ccli', q: 'وين أسعار المشاريع؟', kw: 'سعر مشروع ساعة رد',
    a: 'في «المزيد»، «المشاريع والأسعار». كل مشروع له سعره بالساعة أو بالرد، ولو تغيّر السعر ينضاف سعر جديد بتاريخه والأيام القديمة تبقى بسعرها. تحديد السعر للرئيس.' },

  // المخزون
  { k: 'c_stockout', c: 'cstock', w: 1, q: 'كيف أصرف كفرات أو زيت لقلاب؟', kw: 'صرف مخزون كفر زيت قلاب',
    a: 'اضغط «صرف من المخزون»، واختر الصنف والكمية والقلاب. السعر يتعبّى لحاله من متوسط المخزون، واكتب التفاصيل مثل مكان الكفر، واضغط حفظ. ينحسب على القلاب.',
    tour: [{ route: 'home', sel: 'button[onclick="stockForm()"]', s: 'اضغط «صرف من المخزون».' }, { sel: '#sQ', info: 1, s: 'اختر الصنف والكمية والقلاب، واضغط حفظ.' }] },
  { k: 'c_stockbuy', c: 'cstock', q: 'كيف أسجّل شراء كفرات أو زيت للمخزون؟', kw: 'شراء مخزون كفرات زيت',
    a: 'الشراء يجي مع ملف المصاريف الإكسل، بنوع شراء كفرات أو شراء زيت للمخزون. ينضاف للمخزون لحاله، وبعدين تصرف منه لكل قلاب.' },
  { k: 'c_stockbal', c: 'cstock', q: 'كيف أعرف كم باقي في المخزون؟', kw: 'رصيد مخزون باقي',
    a: 'في «المزيد»، «المخزون». تشوف لكل صنف: المشترى، والمصروف، والباقي وقيمته، وتحت المصروف في الشهر لكل قلاب.' },

  // 🧮 كيف ينحسب
  { k: 'c_vat', c: 'ccalc', p: 'exp', q: 'الضريبة كيف تنحسب في المصروف؟', kw: 'ضريبة القيمة المضافة خمسة عشر بدون ضريبة شامل',
    a: 'تكتب المبلغ الإجمالي شامل الضريبة، وإذا الفاتورة فيها ضريبة علّم «فيها ضريبة». التطبيق يطلع الضريبة لحاله: الإجمالي ناقص الإجمالي تقسيم واحد وخمسة عشر بالمية، والباقي هو المبلغ بدون ضريبة. والتقارير والتكاليف تنحسب بدون ضريبة.' },
  { k: 'c_clibal', c: 'ccalc', p: 'cli', q: 'الباقي عند الجهة كيف ينحسب؟', kw: 'باقي عند الجهة رصيد عميل حساب متأخر',
    a: 'الباقي يساوي كل اللي فوترناه على الجهة، ناقص كل التحويلات اللي وصلت منها. والتحويل اللي اخترت له فاتورة ينحسب عليها، والباقي ينحسب على أقدم فاتورة مفتوحة. والفاتورة تصير متأخرة إذا عدى تاريخ استحقاقها وفيها باقي.' },
  { k: 'c_pricecalc', c: 'ccalc', p: 'proj', q: 'سعر الساعة في المشروع كيف ينحسب؟', kw: 'سعر الساعة مشروع شهري رد يومية',
    a: 'إذا السعر بالساعة: المبلغ الشهري تقسيم ساعات اليوم ضرب أيام الشهر المتفق عليها. وإذا بالرد: سعر الرد ضرب عدد الردود، ولو فيه يومية تنضاف معها. والسعر الجديد يبدأ من تاريخه والقديم يبقى للأيام اللي قبل.' },
  { k: 'c_stockavg', c: 'ccalc', p: 'stock', q: 'سعر الصرف من المخزون كيف ينحسب؟', kw: 'متوسط سعر مخزون صرف قيمة',
    a: 'سعر الصرف هو متوسط سعر الشراء: كل قيمة المشتريات من الصنف تقسيم كل الكمية المشتراة. والباقي في المخزون يساوي المشترى ناقص المصروف، بالكمية والقيمة.' },
  { k: 'c_concalc', c: 'ccalc', p: 'con', q: 'المتأخر والمتبقي في الأقساط كيف ينحسبون؟', kw: 'متأخر متبقي اقساط حساب مسدد',
    a: 'المتبقي يساوي مجموع كل الأقساط ناقص اللي سددناه. والمتأخر يساوي الأقساط اللي جا موعدها لين اليوم ناقص اللي سددناه. والعقد اللي بدون تنبيه ما ينحسب عليه متأخر.' },
  { k: 'c_hometot', c: 'ccalc', q: 'أرقام الرئيسية في الحسابات وش تعني؟', kw: 'الرئيسية مصاريف الشهر شامل الضريبة على القلابات ادارة',
    a: 'أول رقم مصاريف الشهر شامل الضريبة. وتحته المصاريف على القلابات والسيارات، ومصاريف الإدارة والصيانة والعام، وهذي بدون ضريبة. وتحتها الأقساط: المتأخر الحين والمتبقي كامل والقسط الجاي.',
    tour: [{ route: 'home', sel: '.abd .k3', info: 1, s: 'هذي أرقام الشهر، وتحتها الأقساط.' }] },
  // المزيد والأمان
  { k: 'c_snap', c: 'cmore', q: 'وش هي صور الأشهر؟', kw: 'صور الاشهر نسخة شهر قديم',
    a: 'كل شهر تنحفظ له صورة كاملة من الحسابات. تفتحها وتشوف الحسابات زي ما كانت ذاك الشهر، للعرض بس. تلقاها في «المزيد».' },
  { k: 'c_cats', c: 'cmore', q: 'وين أنواع المصاريف؟', kw: 'انواع المصاريف بند تصنيف',
    a: 'في «المزيد»، «أنواع المصاريف». كل نوع تحت أي بند ينحسب، وهل يدخل في التكاليف. إضافة نوع أو تعديله للرئيس.' },
  { k: 'c_admin', c: 'cmore', q: 'كيف أروح للوحة إدارة العمال؟', kw: 'لوحة ادارة العمال الحضور الرواتب',
    a: 'في «المزيد» اضغط «لوحة إدارة العمال». هناك الحضور والقلابات والتماشيط والرواتب.',
    tour: [{ route: 'more', sel: '.rw[onclick="location.href=\'./#admin\'"]', info: 1, s: 'اضغط هنا تروح للوحة إدارة العمال.' }] },
  { k: 'c_logout', c: 'cmore', q: 'كيف أسجّل خروج؟', kw: 'خروج تسجيل خروج',
    a: 'في «المزيد» تحت اضغط «تسجيل الخروج».',
    tour: [{ route: 'more', sel: '.rw[onclick="accLogout()"]', info: 1, s: 'اضغط هنا تسجّل خروج.' }] },
  { k: 'c_brain', c: 'cstart', q: 'وش أقدر أسأل المساعد عن الأرقام؟', kw: 'اسال كم صرفنا قلاب مصاريف ديزل باقي عند جهة اقساط',
    a: 'اسأله بالكلام ويجاوبك من حسابات الشهر المفتوح. مثل: كم صرفنا على القلاب مية وواحد؟ أو: كم مصاريف الديزل؟ أو: كم باقي عند الجهة الفلانية؟ أو: الأقساط. وتحت الجواب زر يوديك للصفحة.' },
  { k: 'c_smart', c: 'cstart', q: 'وش «الوضع الحين» في المساعد؟', kw: 'الوضع الحين اقساط متاخرة متاخر تحويل ملخص',
    a: 'أول ما تفتح المساعد يعطيك ملخص من بيانات التطبيق: الأقساط المتأخرة، واللي تستحق خلال أسبوع، والجهات المتأخرة في التحويل. اضغط أي سطر يوديك له على طول.' },
  { k: 'c_sec', c: 'cmore', q: 'المساعد يرسل بيانات الحسابات لأحد؟', kw: 'المساعد يرسل بيانات خصوصية امان',
    a: 'لا. المساعد شغال داخل التطبيق بس، والأصوات مسجلة جاهزة، وما يرسل أي مبالغ أو أسماء أو بيانات لأي جهة برّا.' },
  { k: 'c_pass', c: 'cmore', q: 'كيف أحافظ على أمان الحسابات؟', kw: 'امان كلمة المرور حماية',
    a: 'لا تعطي كلمة المرور لأحد، وكل واحد يدخل بحسابه. سجّل خروج من أي جهاز مو حقك. وإذا أحد ترك الشغل، الرئيس يوقف حسابه من لوحة الإدارة.' }
];
const CX_CATS = [['cstart', '🏠', 'البداية'], ['cexp', '🧾', 'المصاريف'], ['ceq', '🚛', 'القلابات'], ['ccon', '📑', 'الأقساط'], ['ccli', '💼', 'فلوسنا عند الغير'], ['cstock', '🗄', 'المخزون'], ['ccalc', '🧮', 'كيف ينحسب'], ['cmore', '⚙', 'المزيد والأمان']];
const CASST = CX.map(x => ({ ...x, p: x.p || (x.tour && x.tour[0].route) || null, q: { ar: x.q }, a: { ar: x.a } }));
const CTOURS = {}; CX.forEach(x => { if (x.tour) CTOURS[x.k] = x.tour.map(st => ({ ...st, s: { ar: st.s } })); });
// كل النصوص اللي لها صوت (يستخدمها مولّد الأصوات tools/voice/texts.js)
function cxTexts() { const s = new Set([PAGE_INTRO]); CX.forEach(x => { s.add(x.a.trim()); (x.tour || []).forEach(t => s.add(t.s.trim())); }); return [...s]; }

const cxCanW = () => typeof cW === 'function' ? cW() : canW();
const cxList = () => CASST.filter(x => x.ro ? !canW() : x.m ? isMgrA() && cxCanW() : x.w ? cxCanW() : true);
const cxNorm = s => (s || '').toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
function cxSearch(q, list) { return nluRank(q, list).map(r => r.x); }
function cxSuggest() {
  const p = (location.hash.slice(2) || 'home').split('/')[0], out = [];
  const by = { home: ['c_xl', 'c_pay', 'c_month'], exp: ['c_find', 'c_rev', 'c_photos'], eq: ['c_eqcost', 'c_eqedit'], con: ['c_pay', 'c_late', 'c_payrev'], cli: ['c_inv', 'c_rcv', 'c_clilate'], stock: ['c_stockout', 'c_stockbuy'], more: ['c_snap', 'c_admin'] };
  out.push(...(by[p] || by.home));
  if (!canW()) out.unshift('c_ro');
  const L_ = cxList(); return out.filter(k => L_.some(x => x.k === k)).slice(0, 3);
}
// الوضع الحين في الحسابات: أقساط متأخرة، وجهات متأخرة في التحويل (من البيانات المحمّلة، ما يطلع شي برّا)
function cxLive() {
  const out = [];
  try {
    if (typeof conStat === 'function') {
      const late = (AC.d.cons || []).map(c => [c, conStat(c)]).filter(([, x]) => x.overdue > 0.005);
      if (late.length) out.push([`💳 ${late.length} عقد عليه أقساط متأخرة: ${money(late.reduce((n, [, x]) => n + x.overdue, 0))} ريال`, 'con']);
      const soon = (AC.d.cons || []).map(c => conStat(c).next).filter(n => n && n.due >= rDate() && n.due <= addDays(rDate(), 7));
      if (soon.length) out.push([`📅 ${soon.length} قسط يستحق خلال أسبوع`, 'con']);
    }
    if (typeof cliStat === 'function') {
      const cl = (AC.d.cli || []).map(c => [c, cliStat(c)]).filter(([, x]) => x.overdue > 0.005).sort((a, b) => b[1].overdue - a[1].overdue);
      cl.slice(0, 3).forEach(([c, x]) => out.push([`💼 ${c.name}: متأخر ${money(x.overdue)} ريال`, 'cli/' + c.id]));
    }
  } catch (e) { }
  return out;
}
// عقل مساعد الحسابات: «كم صرفنا على 101؟» «كم مصاريف الديزل؟» «كم باقي عند فلان؟» «الأقساط» (من بيانات الشهر المفتوح)
function cxBrain(q) {
  const nf = x => money(x), nf0 = x => Math.round(+x || 0).toLocaleString('en-US');
  if (typeof AC === 'undefined' || !AC.d || !AC.d.exp) return null;
  const n = cxNorm(q).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), mlb = typeof ymLabel === 'function' ? ymLabel(AC.ym) : AC.ym;
  const toks = n.split(/\s+/).filter(w => w.length >= 3);
  // قلاب
  const m = n.match(/(\d{2,5})/), eq = m && (AC.d.eq || []).find(e => String(e.id).replace(/\D/g, '').endsWith(m[1]));
  if (eq && typeof eqMonthCost === 'function') { const c = eqMonthCost(eq.id); return { t: `🚛 ${eq.id} — ${mlb}`, l: [`المصاريف: ${nf(c.exp)}`, `من المخزون: ${nf(c.stock)}`, `القسط بدون ضريبة: ${nf(c.inst)}`, `المجموع: ${nf(c.total)}`, ...Object.entries(c.byGrp).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([g, v]) => `· ${g}: ${nf(v)}`)], go: [['🚛 افتح القلاب', 'eq/' + encodeURIComponent(eq.id)]] }; }
  // جهة لنا عندها فلوس
  const cli = typeof cliStat === 'function' && (AC.d.cli || []).find(c => cxNorm(c.name).split(/\s+/).filter(w => w.length >= 3).some(w => toks.includes(w)));
  if (cli) { const s = cliStat(cli); return { t: `💼 ${cli.name}`, l: [`فوترنا: ${nf(s.invoiced)}`, `وصلنا: ${nf(s.received)}`, `الباقي عندهم: ${nf(s.balance)}`, s.overdue > 0.005 ? `⚠ متأخر: ${nf(s.overdue)}${s.lastPay ? ' · آخر تحويل ' + s.lastPay : ''}` : '✅ ما عليهم متأخر', ...(s.credit > 0.005 ? [`رصيد لهم زيادة: ${nf(s.credit)}`] : [])], go: [['💼 افتح الجهة', 'cli/' + cli.id]] }; }
  // الأقساط
  if (/قسط|اقساط/.test(n) && typeof conStat === 'function') {
    const cs = (AC.d.cons || []).filter(c => c.active).map(c => ({ c, s: conStat(c) })), od = cs.filter(x => x.s.overdue > 0.005);
    const nx = cs.filter(x => x.c.alerts && x.s.next).sort((a, b) => a.s.next.due.localeCompare(b.s.next.due))[0];
    return { t: '📑 الأقساط', l: [`المتأخر الحين: ${nf0(od.reduce((s_, x) => s_ + x.s.overdue, 0))}${od.length ? ' (' + od.map(x => x.c.name).join('، ') + ')' : ''}`, `المتبقي كامل: ${nf0(cs.reduce((s_, x) => s_ + x.s.remaining, 0))}`, ...(nx ? [`القسط الجاي: ${nx.c.name} · ${nf0(nx.s.next.left)} · ${nx.s.next.due}`] : [])], go: [['📑 الأقساط', 'con']] };
  }
  // نوع مصروف: «كم صرفنا على الديزل»
  const live = expLive(AC.d.exp), cat = (AC.d.cats || []).find(c => cxNorm(c.name).split(/\s+/).filter(w => w.length >= 3).some(w => toks.some(t => t === w || (t.length >= 4 && (t.startsWith(w) || w.startsWith(t))))));
  if (cat && /كم|صرف|مصروف|مصاريف/.test(n)) { const L = live.filter(e => e.cat_id === cat.id); return { t: `🧾 ${cat.name} — ${mlb}`, l: [`المجموع بدون ضريبة: ${nf(L.reduce((s_, e) => s_ + +e.net, 0))}`, `شامل الضريبة: ${nf(L.reduce((s_, e) => s_ + +e.total, 0))}`, `عدد القيود: ${L.length}`], go: [['🧾 المصاريف', 'exp']] }; }
  if (/كم صرفنا|مصاريف الشهر|اجمالي|المجموع|كم المصاريف/.test(n)) { const E = AC.d.exp; return { t: `🧾 مصاريف ${mlb}`, l: [`شامل الضريبة: ${nf(E.reduce((s_, e) => s_ + +e.total, 0))}`, `بدون ضريبة: ${nf(E.reduce((s_, e) => s_ + +e.net, 0))}`, `عدد القيود: ${live.length}`], go: [['🏠 الرئيسية', 'home']] }; }
  return null;
}
function cxSheet() {
  const list = cxList(), cats = CX_CATS.filter(c => list.some(x => x.c === c[0]));
  const el = accSheet(`<div class="asst"><h3>🤖 المساعد</h3><p class="mut">هلا ${esc((S.me?.name || '').split(' ')[0])}، اسأل أو اختر الموضوع.</p>
    <input id="asq" class="bigtext" type="search" placeholder="اسأل أي شي… مثل: كم صرفنا على 101؟" autocomplete="off">
    <div id="asl" class="asl"></div><div id="asa" hidden></div>
    <button class="ghost wide" id="asx">إغلاق</button></div>`);
  const L_ = el.q('#asl'), A_ = el.q('#asa'), inp = el.q('#asq');
  const qBtn = x => `<button class="asq" data-k="${esc(x.k)}">${CTOURS[x.k] ? '👆 ' : ''}${esc(x.q.ar)}</button>`;
  let cat = null;
  const showList = () => {
    A_.hidden = true; L_.hidden = false; inp.hidden = false; voiceStop();
    const q = inp.value.trim();
    if (q) { let br = null; try { br = cxBrain(q); } catch (e) { br = null; } const rk = br ? [] : nluRank(q, list), sure = nluSure(rk), r = (br ? cxSearch(q, list) : rk.map(z => z.x)).slice(sure ? 1 : 0, 8), pf = !br && !sure ? nluPage(q, document.querySelector('.acc .abd')) : [];
      L_.innerHTML = (sure ? nluAnsHtml(rk[0].x, 'ar') : '') + nluPageHtml(pf, 'ar') + (br ? `<div class="axbr"><b>🤖 ${esc(br.t)}</b>${br.l.map(x => `<p>${esc(x)}</p>`).join('')}<div class="row2">${br.go.map(([l, g]) => `<button class="btn xs" data-cr="${esc(g)}">${esc(l)}</button>`).join('')}</div></div>` : '') + (r.map(qBtn).join('') || (br || sure || pf.length ? '' : '<p class="mut">ما لقيت سؤال قريب. جرّب كلمة ثانية، أو اختر من الأقسام.</p>'));
      L_.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { voiceStop(); el.close(); setTimeout(() => go(b.dataset.cr), 200); }); nluPageBind(L_, pf, () => { voiceStop(); el.close(); }); }
    else if (cat) {
      const c = cats.find(x => x[0] === cat);
      L_.innerHTML = `<h4 class="ascat">${c[1]} ${esc(c[2])}</h4>` + list.filter(x => x.c === cat).map(qBtn).join('') + '<button class="ghost wide" id="ascb">رجوع</button>';
      el.q('#ascb').onclick = () => { cat = null; showList(); };
    } else {
      const pg = (location.hash.slice(2) || 'home').split('/')[0], pn = ((document.querySelector('.ach .brand b') || {}).textContent || '').replace(/[?؟\s]+$/, ''), here = list.filter(x => x.p === pg);
      const sug = cxSuggest().map(k => list.find(x => x.k === k)).filter(x => x && !here.includes(x));
      const live = cxLive();
      L_.innerHTML = (live.length ? `<h4 class="ascat">📊 الوضع الحين</h4><div class="card smst">${live.map(([tx, r]) => `<button class="axl" data-cr="${esc(r)}">${esc(tx)} ‹</button>`).join('')}</div>` : '') + (pn ? `<h4 class="ascat">📍 أنت في «${esc(pn)}»</h4><button class="btn aspgb" id="aspg">🗂 وش في هالصفحة؟ (أوريك كل شي فيها)</button>${here.map(qBtn).join('')}` : '')
        + (sug.length ? `<h4 class="ascat">💡 يمكن تحتاج الحين</h4>${sug.map(qBtn).join('')}` : '')
        + `<h4 class="ascat">كل المواضيع</h4><div class="ascats">${cats.map(c => `<button class="ascard" data-c="${c[0]}"><span>${c[1]}</span><b>${esc(c[2])}</b></button>`).join('')}</div>`;
      L_.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; showList(); L_.scrollTop = 0; });
      L_.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { voiceStop(); el.close(); setTimeout(() => go(b.dataset.cr), 200); });
      const pb = L_.querySelector('#aspg'); if (pb) pb.onclick = () => pageScanList(L_, document.querySelector('.acc .abd'), pn, () => { voiceStop(); el.close(); }, showList);
    }
    L_.querySelectorAll('[data-k]').forEach(b => b.onclick = () => showAns(b.dataset.k));
  };
  const showAns = k => {
    const x = CASST.find(y => y.k === k); if (!x) return;
    const txt = x.a.ar;
    L_.hidden = true; inp.hidden = true; A_.hidden = false;
    A_.innerHTML = `<div class="card asans"><b>${esc(x.q.ar)}</b><p class="big2">${esc(txt)}</p></div>
      ${CTOURS[k] ? `<button class="btn wide" id="asg">${esc(GUIDE_UI.ar.show)}</button>` : ''}
      <div class="row2"><button class="ghost" id="asp">🔊 اسمع</button><button class="ghost" id="asb">رجوع</button></div>`;
    A_.querySelector('#asp').onclick = () => speak(txt, 'ar');
    A_.querySelector('#asb').onclick = showList;
    const g = A_.querySelector('#asg'); if (g) g.onclick = () => { el.close(); setTimeout(() => guideStart(k), 350); };
    speak(txt, 'ar');
  };
  inp.oninput = showList;
  el.q('#asx').onclick = () => { voiceStop(); el.close(); };
  showList();
}

// زر المساعد العائم في تطبيق الحسابات
(function () {
  if (typeof render !== 'function' || typeof accBoot !== 'function') return;
  const st = document.createElement('style');
  st.textContent = `.axbr{background:linear-gradient(#eef4ff,#f8faff);border:1px solid #c7d7fe;border-radius:16px;padding:12px 14px;margin:8px 0}.axbr p{margin:4px 0;line-height:1.7}.axbr .row2{margin-top:8px}.axl{display:block;width:100%;text-align:start;font:inherit;padding:8px 4px;border:0;border-bottom:1px solid #eef0f4;background:none;color:inherit;cursor:pointer}.axl:last-child{border:0}.smst{padding:8px 12px}
.asfab{position:fixed;left:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:40;display:flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 16px;font:inherit;font-weight:700;font-size:15px;background:#1b1f2e;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer}
.asl{display:flex;flex-direction:column;gap:8px;margin:12px 0;max-height:58vh;overflow:auto}.asq{font:inherit;font-size:16px;text-align:start;padding:12px 14px;border:1px solid #e3e6ee;border-radius:14px;background:#fff;color:inherit;cursor:pointer;min-height:48px}
.asans{margin:10px 0}.asans p{margin:8px 0 0;line-height:1.9}.big2{font-size:17px}
.ascat{margin:6px 0 0;font-size:15px;color:#6b7280}.ascats{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ascard{font:inherit;display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 8px;border:1px solid #e3e6ee;border-radius:16px;background:#fff;color:inherit;cursor:pointer}.ascard span{font-size:26px}
@media print{.asfab{display:none!important}}`;
  document.head.appendChild(st);
  const fab = () => {
    const acc = document.querySelector('.acc');
    if (S.me && acc && !acc.querySelector('.asfab')) {
      const b = document.createElement('button'); b.className = 'asfab'; b.innerHTML = '🤖 <span>المساعد</span>'; b.onclick = cxSheet;
      acc.appendChild(b);
    }
  };
  const _render = render;
  render = function () { const r = _render.apply(this, arguments); fab(); return r; };
  // الصفحة الأولى ممكن تنرسم قبل ما يتحمّل هذا الملف
  fab(); setTimeout(fab, 1500);
})();
