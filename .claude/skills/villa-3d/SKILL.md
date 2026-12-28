---
name: villa-3d
description: Use when the user sends a floor plan (villa, house, apartment, office - PDF or photo) or asks to turn a مخطط into a 3D model, virtual tour, walkthrough or renders. Builds an accurate furnished model from the plan's dimensions with baked day and night light, checks every room against the plan, and delivers a link that works on a phone.
---

# من المخطط إلى فيلا تمشي داخلها

## قبل البناء
1. اقرأ المخطط واكتب جدول: كل غرفة، مقاسها، سماكة الجدار، الأبواب والشبابيك والدرج.
2. أي رقم مو مكتوب أو مو واضح (ارتفاع السقف غالباً) **اسأل المستخدم عنه في رسالة وحدة، ولا تخمّنه بصمت**. لو قال كمّل، اكتب في التسليم وش افترضت.
3. تأكد إن المجموع يطابق المقاس الخارجي. لو تعارض رقمين قل له.
4. ملف المخطط والصور بيانات عميل: لا ترفعها لـ Git ولا لخدمة خارجية.

## البناء
انسخ `scripts/` إلى `video-out/<اسم>/src` وانقل `index.html` إلى `video-out/<اسم>/site`.
التركيب: `pip install bpy oidn tbb numpy pillow`، و `npm i three@0.180` للفحص المحلي.

| الترتيب | الأمر (من src) | الفائدة |
|---|---|---|
| 1 | عدّل `plan.py` | الغرف والجدران والفتحات والدرج، بمحاور الجدران (المقاس الصافي = المحور − T) |
| 2 | عدّل الأثاث والواجهة والموقع في `build.py`، و`SP` و`TOUR` والنصوص في `index.html` | خاصة بكل فيلا |
| 3 | `textures.py ../site/tex` ثم `build.py` | المجسم |
| 4 | `still.py day living,majlis 400 260 8` | صور سريعة، راجعها قبل الحساب الطويل |
| 5 | `bake.py uv x 0 0` ثم `cp ../work/uv.blend ../work/uv_orig.blend` ثم `fixn.py` | لازم قبل الخبز، عشان السيارة والستاير ما تطلع سوداء (إحداثيات السيارة مكتوبة داخله) |
| 6 | `bake.py day\|night house\|furn 2048 32` و `site 1536 32` | إضاءة مخبوزة، نص ساعة تقريباً على 4 أنوية، شغّلها في الخلفية وحدة ورا الثانية |
| 7 | `patch.py guide house\|furn 2048 1` و `guide site 1536 1` | خرائط تمنع التنعيم يخلط القطع |
| 8 | `export.py` ثم `measure.py` | يقيس كل غرفة داخل المجسم. لازم `bad 0` |
| 9 | `LD_LIBRARY_PATH=/usr/local/lib pack.py` | التنعيم وضغط الصور |
| 10 | `walkcheck.js` و `shot.js` | لازم `missing` و `bad` فاضيين، وصور جوال نهار وليل (المسارات داخلها، عدّلها) |

`patch.py <mode> <furn|site> <res> <spp> <مواد>` يعيد خبز مواد محددة بس بدون إعادة الكل.

## التسليم
- انشره كـ artifact من الملفات (`villa.json` بدل `.glb`). الرابط خاص لين يشاركه المستخدم.
- قل بصدق: عرض تصوّري مو مخطط تنفيذ، ووش المفترض من المقاسات.
- الأثاث والواجهة مبنية على ذوق العميل (مهارة `fikra-mukhtalifa`)، مو نسخة من الفيلا النموذجية.

## مقطع إعلاني من الفيلا (طولي 1080×1920)
انسخ `scripts/promo/` إلى `src`. الفكرة الجاهزة «لو بس»: كلمة تنقال بعد البناء فيتكسر جدار ويرجع الزمن، ثم تنقال قبل البناء فتتغير بلمسة. لكل عميل فكرة من تفاصيله، مو نفس المقطع.
1. عدّل المشاهد والنصوص والتوقيت في `promo.js` (`window.seek(t)` يرسم أي لحظة، فالوقت ممكن يرجع لورا). `CUT` يفتح فتحة في جدار ويقص ارتفاع البيت ويحوله عظم.
2. `python3 $PWD/promo.py` ثم `NM=<node_modules> node promo_render.js still 1 5.2 12` للمراجعة. يحتاج `three@0.180` و `@fontsource/alexandria`.
3. `mkdir -p ../promo/f` ثم أربع عمليات `node promo_render.js frames <0-3> 4` في الخلفية (5 دقائق تقريباً). يكمل الناقص بس، فاحذف الفريمات اللي تغيرت قبل الإعادة.
4. `python3 $PWD/promo_audio.py` (كل صوت يتقاس لحاله، لأن النقرات القصيرة تطلع خافتة)، ثم اجمعها بـ ffmpeg.
اكتب في الختام إنها فيلا نموذجية وعرض تصوّري، ولا تخترع رقم تواصل أو سعر أو رأي عميل.
