# تعليمات لـ Claude

## الأصوات في الفيديو (تلقائي)

مكتبة الأصوات **منفصلة تماماً عن التطبيق والموقع**: محفوظة في فرع `claude-sounds` فقط، ولا تُدمج في `main` ولا تُضاف لملفات التطبيق أبداً.

عند طلب أي مقطع فيديو أو موشن أو عرض متحرك (عن التطبيق أو عن أي موضوع آخر):
1. نزّل المكتبة خارج ملفات التطبيق:
   `mkdir -p /tmp/claude-sounds && git fetch -q origin claude-sounds && git archive FETCH_HEAD sounds | tar -x -C /tmp/claude-sounds`
2. الأصوات تصير في `/tmp/claude-sounds/sounds/`، والدليل في `sounds/README.md` وفهرس StoryCut في `sounds/storycut/README.md` و `index.json`.
3. اختر الأصوات بنفسك تلقائياً حسب الجدول التالي دون انتظار طلب صريح، ما لم يقل المستخدم «بدون صوت».

لإضافة أصوات جديدة للمكتبة: أضفها في فرع `claude-sounds` فقط (وحدّث دليله)، وحدّث الجدول هنا إن لزم.

المسارات في الجدول نسبةً إلى مجلد `sounds/` في المكتبة.

ربط الحدث بالصوت:

| الحدث في الفيديو | المجلد المقترح |
|---|---|
| مؤشر يتحرك أو ينقر، ظهور زر | `mouse-clicks-and-movements/` أو `storycut/click/` |
| ظهور بطاقة أو عنصر صغير | `storycut/pop/` |
| كتابة نص أو أرقام | `storycut/typing/` (قصير وبصوت منخفض) أو نقرات سريعة |
| إشعار، طلب جديد، تنبيه | `storycut/notification/`، `storycut/ding/`، `reception-bell/` |
| تسجيل حضور، حفظ، إنجاز، اعتماد | `storycut/success/`، `reception-bell/single_ring_002` |
| خطأ، غياب، رفض | `storycut/error/`، `reception-bell/…single_ring_broken_15128.mp3` |
| فلوس، رواتب، مخالصة، دفع | `storycut/cash-register/` |
| تصوير / سيلفي / كاميرا | `storycut/camera-shutter/` |
| انتقال بين مشاهد، عنوان قسم | `storycut/whoosh/`، `storycut/swoosh/`، `storycut/transition/` |
| تراجع / رجوع | `storycut/transition/reverse-whoosh-*` |
| بناء تشويق قبل كشف شي | `storycut/riser/` أو `storycut/drum-roll/` |
| كشف كبير، شعار، لحظة قوية | `storycut/boom/` (بمستوى منخفض) |
| ختام احتفالي | `storycut/applause/` (قصير ومنخفض) |
| تقني / تشويش / تحديث | `storycut/glitch/` |
| فتح/إغلاق، بداية أو نهاية الفيديو | `gate-squeaks/` (`close_thump` للإغلاق، `swing_open_or_close` للفتح) |
| مشاهد العمل والموقع والورشة، خلفية شغل | `reciprocating-saw/` (`battery_insert` لبداية، `sawing_into_*` كخلفية بصوت منخفض) |

لا تستخدم `storycut/laugh/` و `storycut/meme/` و `storycut/record-scratch/` في فيديوهات المؤسسة الرسمية إلا إذا طلب المستخدم أسلوب مزح.

قواعد المزج:
- النقرات والأجراس والإشعارات بمستوى 40–60٪، والووش 30–45٪، والبوم والتصفيق 20–35٪، وأصوات المنشار كخلفية 10–20٪ مع fade in/out.
- لا تكرر نفس الملف في نقرات متتالية؛ بدّل بين الملفات المتشابهة.
- صوت واحد بارز في كل لحظة؛ لا تكدّس الأصوات فوق بعضها.
- أصوات ZapSplat (الترخيص في `ZapSplat-License-Agreement.pdf` داخل المكتبة) اذكر المصدر عند النشر إن لزم؛ أصوات `storycut/` برخصة CC0 (حرة).

## الفيديوهات والملفات الناتجة

- الفيديوهات وأي ملفات ناتجة كبيرة تُحفظ في `video-out/` وتُرسل للمستخدم كملف فقط.
- لا تُضاف إلى Git ولا تُدمج في `main` أبداً (المجلد مستثنى في `.gitignore`)، حتى لو طلب hook رفع الملفات.

## صوت المساعد في تطبيق العامل

- المساعد (`wassist.js`) والدليل «ورّني كيف» (`wguide.js`) يشغّلون ملفات صوت جاهزة من `voice/<لغة>/<رقم>.mp3`، والرقم = `vHash(النص)`. ما فيه رجوع لصوت الجوال الآلي أبداً (طلب المستخدم)؛ الجملة اللي ما لها ملف تنسكت.
- **أي تعديل في نص سؤال أو خطوة أو شرح لازم بعده تتولد الأصوات من جديد:**
  1. شغّل سيرفر محلي للتطبيق، وبعدين: `node tools/voice/texts.js /tmp/texts.json <ملف mock لـ supabase-js> http://localhost:PORT/`
  2. `python3 -I tools/voice/gen.py /tmp/texts.json voice /tmp/ttstmp` (يولد الناقص فقط ويحذف القديم اللي ما عاد له نص).
- الأصوات: عربي ar-SA-HamedNeural، أردو ur-PK-AsadNeural، بشتو ps-AF-GulNawazNeural، إنجليزي en-US-AndrewNeural (Microsoft Edge TTS). النصوص ثابتة وعامة؛ لا ترسل أي بيانات عامل لخدمة الصوت.
- **العربي بصوت صاحب المؤسسة:** النصوص المرقمة في `tools/voice/ar-script.json` (رقم ← نص ← hash). لما يرسل تسجيلات باسم رقم الجملة (1.mp3، 2.m4a…) ركّبها بـ `python3 -I tools/voice/import_ar.py <مجلد> voice`. لو تغير نص عربي لازم تطلب منه تسجيل الجملة الجديدة (رقمها يتحدث في ar-script.json)، وإلى ذاك الوقت تنولد بالصوت الآلي. gen.py ما يكتب فوق ملف موجود، فتسجيلاته تبقى.
- لو أرسل **صوتية وحدة** فيها كل الجمل (أو جزئين): `python3 -I tools/voice/split_ar.py 1 ملف.mp3 --out /tmp/arsplit` (للجزء الثاني رقم البداية 45، أو مرر الملفين مع بعض)، راجع المدد المطبوعة، وبعدين import_ar.py على المجلد.
- اختيار المستخدم: أردو صوت 1 (Asad)، بشتو صوت 1 (GulNawaz).
- **مساعد الإدارة** (`aassist.js`): للمدير التنفيذي (صفحة التقارير) والمشرف الميداني فقط، عربي فقط. الأسئلة والأجوبة في مصفوفة `AX`، وخطوات «ورّني كيف» في `tour` (نفس المحرك في wguide.js عبر `ATOURS`). خطوة زرها يبقى ظاهر بعد الضغط: إما `info: 1` (لازم تكون آخر خطوة) أو `done: () => شرط`. `tab` يفتح الصفحة و`set` القسم الفرعي (مثل `{ fsec: 'viols' }`) و`keepView` يترك ملف العامل مفتوح.
- جمل مساعد الإدارة مرقمة في ar-script.json من 107 إلى 220. أي جملة جديدة تنضاف بآخر رقم + 1 (لا تعيد ترقيم القديم). لو أرسل تسجيلات أرقامها تبدأ من 001 مع ملف فهرس (اسم الملف ← الجملة)، طابق بالنص مو بالرقم.

## المهارات المشتركة (Skills)

- مهارات مختارة من مقطع «10 إضافات لـ Claude» مركّبة في `.claude/skills/` (القائمة والمصادر في `.claude/skills/README.md`). استخدمها تلقائياً حسب الشغل: الأفكار والخطط والتنفيذ (superpowers)، التصميم (frontend-design، impeccable، theme-factory)، الفيديو (hyperframes)، الموقع (seo-*)، النصوص (taste-copywriting، humanizer).
- أدوات SEO: أول مرة في الجلسة شغّل `.claude/vendor/claude-seo/scripts/claude-seo setup`.
- لما نبدأ موقع أو مشروع جديد في مستودع ثاني: انسخ المهارات له بـ `tools/skills/copy-to.sh <مسار المستودع الثاني>`.
- كلّم المستخدم بالعربي دائماً، وخيارات الأسئلة بالعربي.
