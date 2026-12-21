# مكتبة الأصوات

مؤثرات صوتية (MP3) من ZapSplat و StoryCut، محفوظة هنا لاستخدامها عند الحاجة في التصميم أو الواجهة أو الفيديو.
اتفاقية الترخيص: `ZapSplat-License-Agreement.pdf` (راجعها قبل النشر؛ الحسابات المجانية في ZapSplat تشترط عادةً ذكر المصدر).

> فهرس أصوات SFXMint: `sfxmint/README.md` و `sfxmint/index.json`.

> فهرس أصوات StoryCut الكامل (الاسم والمدة وصاحب الصوت لكل ملف): `storycut/README.md` و `storycut/index.json`.

> الملفات غير مضافة إلى كاش `sw.js`، فلا تزيد حجم التطبيق إلا إذا استُدعيت.

## الأقسام

| المجلد | المحتوى | العدد | المدة |
|---|---|---|---|
| `mouse-clicks-and-movements/` | نقرات وحركة فأرة | 16 | 0.14 – 6 ث |
| `reception-bell/` | جرس استقبال / مكتب خدمة | 24 | 0.3 – 8.6 ث |
| `gate-squeaks/` | صرير بوابة حديد وإغلاق | 11 | 0.6 – 2.7 ث |
| `reciprocating-saw/` | منشار ترددي (ورشة) | 19 | 0.6 – 17.8 ث |
| `storycut/` | 213 صوت في 21 نوع (ووش، بوب، إشعارات، نجاح، خطأ، تصفيق، كاش، كيبورد…) — CC0 | 213 | 0.1 – 8.6 ث |
| `sfxmint/` | 294 صوت CC0: طبيعة، حيوانات، انتقالات، سحر، رعب، ماء، جمهور، آلات… الفهرس في `sfxmint/README.md` | 294 | 0.1 – 18 ث |
| `synth/` | أصوات مولّدة بالكود: طنين نحل (مرور، تحويم، رفرفة، خلية) + موسيقى خلفية | 6 | 1.8 – 56 ث |
| `voices/` | عينات تعليق صوتي: 10 أصوات × (عربي + إنجليزي)، الدليل في `voices/README.md` | 20 | 14 – 18 ث |

## اختيارات جاهزة حسب الاستخدام

| الاستخدام | الملف | المدة |
|---|---|---|
| نقرة زر خفيفة (UI) | `mouse-clicks-and-movements/zapsplat_technology_computer_mouse_subtle_fast_click_001_63282.mp3` | 0.14 ث |
| نقرة بديلة | `mouse-clicks-and-movements/zapsplat_technology_computer_mouse_plastic_apple_click_003_102767.mp3` | 0.31 ث |
| إشعار / طلب جديد | `reception-bell/zapsplat_bell_small_reception_desk_bell_single_ring_002_15124.mp3` | 0.98 ث |
| تنبيه أقوى (رنتان) | `reception-bell/zapsplat_bell_small_reception_desk_bell_2x_rings_15108.mp3` | 1.5 ث |
| خطأ / رفض | `reception-bell/zapsplat_bell_small_reception_desk_bell_single_ring_broken_15128.mp3` | 0.29 ث |
| انتقال بين مشاهد (سريع) | `storycut/transition/medium-whoosh-transition-425706.mp3` | 0.5 ث |
| انتقال ناعم / عنوان قسم | `storycut/transition/smooth-woosh-transition-800300.mp3` | 1.7 ث |
| ظهور شي بقوة (pop) | `storycut/transition/whoosh-pop-transition-612072.mp3` | 1.2 ث |
| رجوع / تراجع | `storycut/transition/reverse-whoosh-transition-396189.mp3` | 0.7 ث |
| إغلاق / إنهاء | `gate-squeaks/zapsplat_industrial_gate_metal_close_thump_81840.mp3` | 0.65 ث |
| فتح / دخول | `gate-squeaks/zapsplat_industrial_gate_metal_swing_open_or_close_squeaky_004_81849.mp3` | 1.2 ث |
| بدء عمل / تشغيل | `reciprocating-saw/zapsplat_industrial_reciprocating_saw_cordless_battery_insert_114721.mp3` | 1.3 ث |
| خلفية ورشة لفيديو | `reciprocating-saw/zapsplat_industrial_reciprocating_saw_cordless_sawing_into_wooden_plank_long_114729.mp3` | 12.7 ث |

## مثال تشغيل في الواجهة

```js
const sfx = (p, v = 0.5) => { const a = new Audio('sounds/' + p); a.volume = v; a.play().catch(() => {}); };
sfx('reception-bell/zapsplat_bell_small_reception_desk_bell_single_ring_002_15124.mp3');
```

