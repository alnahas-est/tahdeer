"""يطلع الجمل العربية اللي لسا ما سجلها صاحب المؤسسة، ملف لكل صفحة (العمال، البنشري، المدير-التنفيذي، المشرف-الميداني، الرئيس).

الاستخدام: python3 -I tools/voice/pending_ar.py [مجلد الإخراج، الافتراضي video-out]
- يقارن ar-script.json بقائمة المسجّل ar-recorded.json (import_ar.py يحدّثها تلقائياً).
- كل ملف: «نص-<الصفحة>-جديد.txt» الجمل بالترتيب بدون أرقام وبين كل جملة سطر فاضي.
"""
import json, os, sys
d = os.path.dirname(__file__)
out = sys.argv[1] if len(sys.argv) > 1 else 'video-out'
script = json.load(open(os.path.join(d, 'ar-script.json')))
rec_p = os.path.join(d, 'ar-recorded.json')
rec = set(json.load(open(rec_p))) if os.path.exists(rec_p) else set()
el_p = os.path.join(d, 'ar-el.json')   # المولّد بصوت ElevenLabs (el_ar.py) ما يحتاج تسجيل
if os.path.exists(el_p): rec |= set(json.load(open(el_p)))
by = {}
for x in script:
    if x['h'] not in rec: by.setdefault(x.get('who', 'عام'), []).append(x)
os.makedirs(out, exist_ok=True)
for who, xs in by.items():
    f = os.path.join(out, f'نص-{who}-جديد.txt')
    open(f, 'w').write('\n\n'.join(x['txt'] for x in xs) + '\n')
    print(f'{who}: {len(xs)} جملة (من {xs[0]["n"]} إلى {xs[-1]["n"]}) ← {f}')
if not by: print('كل الجمل مسجّلة.')
