"""يولّد الجمل العربية اللي ما لها تسجيل بصوت صاحب المؤسسة، بصوت ElevenLabs (منصور).

الاستخدام: python3 -I tools/voice/el_ar.py [مجلد الأصوات، الافتراضي voice]
- يقرأ ar-script.json، ويتخطى المسجّل (ar-recorded.json) واللي انولّد من قبل (ar-el.json).
- يكتب voice/ar/<hash>.mp3 فوق صوت Microsoft الآلي، ويحفظ الـ hash في ar-el.json.
- المفتاح ما ينحط في أي ملف: بروكسي الجلسة يضيفه للطلب (api.elevenlabs.io).
- النصوص عامة وثابتة فقط؛ ممنوع إرسال أي بيانات عامل.
"""
import json, os, subprocess, sys, tempfile
VOICE = '5HAezIQAaoSgJypcI0NP'   # Mansour - Saudi, Natural & Expressive
MODEL = 'eleven_multilingual_v2'
d = os.path.dirname(os.path.abspath(__file__))
vdir = sys.argv[1] if len(sys.argv) > 1 else 'voice'
script = json.load(open(os.path.join(d, 'ar-script.json')))
load = lambda n: set(json.load(open(os.path.join(d, n)))) if os.path.exists(os.path.join(d, n)) else set()
rec, el = load('ar-recorded.json'), load('ar-el.json')
todo = [x for x in script if x['h'] not in rec and x['h'] not in el]
done = 0
for x in todo:
    out = os.path.join(vdir, 'ar', x['h'] + '.mp3')
    body = json.dumps({'text': x['txt'], 'model_id': MODEL, 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.75}})
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: f.write(body)
    tmp = out + '.part'
    code = subprocess.run(['curl', '-s', '-o', tmp, '-w', '%{http_code}', '-X', 'POST',
        f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_64',
        '-H', 'xi-api-key: proxy-injected', '-H', 'Content-Type: application/json', '--data', '@' + f.name],
        capture_output=True, text=True).stdout
    os.unlink(f.name)
    if code != '200' or os.path.getsize(tmp) < 2000:
        print(f'فشل {x["n"]}: HTTP {code} {open(tmp, errors="ignore").read(200) if os.path.exists(tmp) else ""}')
        if os.path.exists(tmp): os.unlink(tmp)
        continue
    os.replace(tmp, out); el.add(x['h']); done += 1
    print(f'✓ {x["n"]} ({x.get("who", "")})')
json.dump(sorted(el), open(os.path.join(d, 'ar-el.json'), 'w'), indent=0)
print(f'انولّد {done} من {len(todo)}')
