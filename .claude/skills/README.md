# المهارات (Skills) المشتركة

مهارات Claude المركّبة في المشروع. تشتغل تلقائياً في كل جلسة على هذا المستودع.
لنسخها لمشروع ثاني: `tools/skills/copy-to.sh /path/to/other-repo`

| المهارة | الفائدة | المصدر والرخصة |
|---|---|---|
| brainstorming, writing-plans, executing-plans, systematic-debugging, verification-before-completion, test-driven-development, receiving-code-review | فكرة ← خطة ← تنفيذ ← تحقق، وتصحيح الأخطاء بمنهجية | obra/superpowers (MIT) |
| grill-me, improve-codebase-architecture | استجواب الخطة قبل البدء، وتحسين بنية الكود | mattpocock/skills (MIT) |
| taste-copywriting | نصوص المواقع والواجهات بلغة بسيطة | Leonxlnx/taste-skill (MIT) |
| hyperframes, hyperframes-cli | فيديو وموشن من HTML | heygen-com/hyperframes (Apache-2.0) |
| frontend-design, canvas-design, theme-factory, algorithmic-art, webapp-testing | تصميم واجهات، بوسترات، ثيمات، فن بالكود، فحص المواقع بالمتصفح | anthropics/skills (الرخصة في LICENSE.txt داخل كل مهارة) |
| humanizer | يخلي النص يبان مكتوب بيد إنسان (إنجليزي أساساً) | blader/humanizer (MIT) |
| seo, seo-audit, seo-technical, seo-page, seo-schema, seo-content, seo-local, seo-geo, seo-sitemap, seo-images | فحص وتحسين SEO للمواقع | AgriciDaniel/claude-seo (MIT) |
| find-skills | يدوّر على المهارة المناسبة للطلب ويقترحها، والتركيب بعد موافقة المستخدم. في الجلسة السحابية شغّل البحث بـ `NODE_USE_ENV_PROXY=1 npx -y skills find <كلمة>`، بدونها يفشل | vercel-labs/skills (MIT) |
| fikra-mukhtalifa | يتجاوز أول فكرة متوقعة ويعطي أفكار مبنية على تفاصيل المستخدم | من عندنا، طلب المستخدم 2026-12-28 |
| villa-3d | يحوّل مخطط بيت إلى مجسم 3D بمقاساته تمشي داخله من الجوال | من عندنا، 2026-12-28 |
| ui-ux-pro-max | قاعدة بحث محلية للتصميم: ستايلات، ألوان، خطوط (منها عربي)، قواعد استخدام. للعربي أضف `--rtl` | nextlevelbuilder/ui-ux-pro-max-skill (MIT) |
| stitch-generate-design, stitch-manage-design-system, stitch-extract-design-md, stitch-react-components | Google Stitch: وصف ← شاشات ← كود React. تحتاج مفتاح Stitch من المستخدم (سيرفر MCP: `https://stitch.googleapis.com/mcp`، هيدر `X-Goog-Api-Key`)؛ لا ينحفظ المفتاح في المستودع. extract-design-md يشتغل بدون مفتاح | google-labs-code/stitch-skills (Apache-2.0) |
| agent-browser | يفتح الصفحة ويصورها ويفحصها من سطر الأوامر. يتركب بـ npm عند الحاجة | vercel-labs/agent-browser (Apache-2.0) |
| astryx | نظام تصميم Meta لمشاريع React الجديدة فقط، مو لتطبيق تحضير. يتركب بـ npm عند الحاجة | facebook/astryx (MIT) |
| replica-recon, -architect, -design, -build, -backend, -test, -diff, -entrepreneur, -brand, -launch, -deploy | إعادة بناء فكرة تطبيق يعجب المستخدم من الصفر: تحليل ← تخطيط ← بناء ← فحص ← مقارنة ← شكاوى الناس ← اسم وهوية ← نشر. تبدأ بـ replica-recon. ما تاخذ كود الأصل ولا شعاره ولا نصوصه | Jakeschincariol/replica-skill (MIT) |
| hassin-talabi | يحوّل كلام بسيط إلى برومبت جاهز لأي ذكاء اصطناعي ثاني. بديل إضافة كروم MetaPrompt | من عندنا، 2026-12-29 |
| rajji-assura | يتوقع شكل صورة معفوطة أو ممزقة من فيديو لها، ويرسمها بأداة صور مربوطة (Canva) | من عندنا، 2026-12-29 |
| impeccable | (مركبة من قبل) تدقيق التصميم | — |
| nass-sawti | كتابة نصوص الصوت بالتشكيل عشان تطبيقات الصوت تنطقها صح، وفحص الأصوات بعد توليدها | مكتوبة لهذا المشروع |
| sculta | نماذج 3D لأغراض ومجسمات (فانوس، شعار، أدوات) بالكود، تتصدر صورة أو ملف glb نحركه في الفيديو. ما يصلح للشخصيات. يشتغل بـ `npx -y sculta-3d` | [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) (MIT) |
| hudhud-3d | هدهود 3D (شخصية حكاية) يتحرك ويتكلم: عرف، جناحين، منقار مع الصوت، عيون. Three.js ومؤثرات بدون موسيقى | من شغلنا |
| qalib-ilan | قالب إعلان طولي: مجسمات 3D وكلام يطلع مع الصوت كلمة بكلمة، مع طريقة التصميم المأخوذة من مقطع مرجعي. مثاله إعلان قناة حكاية | من شغلنا، 2026-12-29 |

أدوات SEO البرمجية في `.claude/vendor/claude-seo/`. أول مرة في الجلسة: `.claude/vendor/claude-seo/scripts/claude-seo setup`
(ينشئ `.venv` محلي مستثنى من git). المتصفح المدمج للصفحات المرسومة ما ينزل لأن cdn.playwright.dev محجوب؛ الفحوص الأساسية تشتغل.

ما رُكّب من المقطع وليش:
- Claude Mem: يحتاج خدمة خلفية وقاعدة بيانات دائمة؛ الجلسات السحابية مؤقتة، وعندنا ذاكرة أصلاً.
- last30days: يحتاج مفاتيح مدفوعة (ScrapeCreators / X)، و Reddit و X محجوبة في الشبكة.
- Game Studios: 78 مهارة لتطوير الألعاب؛ ما لها علاقة بشغلنا.
- taste-skill الكبير: 122MB صور وخطاف يشتغل بعد كل رد، ويتداخل مع impeccable. أخذنا taste-copywriting فقط.
- Word/Excel/PowerPoint/PDF و skill-creator من anthropics/skills متوفرة من قبل.
- بقية مهارات Matt و SEO والإضافات (Shopify، DataForSEO…): تُضاف عند الحاجة.
