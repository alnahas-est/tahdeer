"""يركّب تسجيلات العربي اللي سجلها صاحب المؤسسة بدل الصوت المولّد.

الاستخدام: python3 -I tools/voice/import_ar.py <مجلد التسجيلات> [voice]
- كل ملف اسمه رقم الجملة من ar-script.json (مثال: 12.mp3 أو 12.m4a أو 12.wav).
- ينظّف الصمت في البداية والنهاية، ويوحّد مستوى الصوت، ويحفظه mp3 باسم رقم النص (hash).
"""
import json, os, re, subprocess, sys

src = sys.argv[1]
root = sys.argv[2] if len(sys.argv) > 2 else 'voice'
script = json.load(open(os.path.join(os.path.dirname(__file__), 'ar-script.json')))
by_n = {x['n']: x for x in script}
out_dir = os.path.join(root, 'ar'); os.makedirs(out_dir, exist_ok=True)
done, skipped = [], []
for f in sorted(os.listdir(src)):
    m = re.match(r'^\s*(\d+)\b', os.path.splitext(f)[0].translate(str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')))
    if not m or int(m.group(1)) not in by_n: skipped.append(f); continue
    x = by_n[int(m.group(1))]
    out = os.path.join(out_dir, x['h'] + '.mp3')
    af = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,'
          'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25,areverse,'
          'highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(src, f), '-af', af, '-ac', '1', '-ar', '44100', '-b:a', '64k', out], check=True)
    done.append(x['n'])
rec_p = os.path.join(os.path.dirname(__file__), 'ar-recorded.json')
rec = set(json.load(open(rec_p))) if os.path.exists(rec_p) else set()
rec |= {by_n[n]['h'] for n in done}
json.dump(sorted(rec), open(rec_p, 'w'), indent=0)
missing = sorted(n for n, x in by_n.items() if x['h'] not in rec)
print(f'ركّبت {len(done)} تسجيل.', 'ملفات ما عرفت رقمها:', skipped or 'لا شي')
print('جمل باقي ما لها تسجيل (تبقى بالصوت المولّد):', missing or 'لا شي')
