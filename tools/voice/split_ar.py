"""يقسّم تسجيل عربي طويل (ملف واحد أو عدة أجزاء بالترتيب) إلى جمل ar-script.json.

الاستخدام:
  python3 -I tools/voice/split_ar.py <من رقم> <ملف1> [ملف2 ...] --out <مجلد>
  مثال: python3 -I tools/voice/split_ar.py 1 part1.mp3 --out /tmp/ar_split
        python3 -I tools/voice/split_ar.py 45 part2.mp3 --out /tmp/ar_split
بعدها: python3 -I tools/voice/import_ar.py /tmp/ar_split voice

الطريقة: يلقى كل الوقفات (الصمت) في التسجيل، ويختار منها نقاط القطع اللي تخلي طول كل
قطعة أقرب ما يكون لطول جملتها في الصوت المولّد (voice/ar)، مع تفضيل الوقفات الطويلة.
"""
import json, math, os, re, subprocess, sys

args = sys.argv[1:]
out = args[args.index('--out') + 1]; args = args[:args.index('--out')]
start_n, files = int(args[0]), args[1:]
here = os.path.dirname(os.path.abspath(__file__))
script = json.load(open(os.path.join(here, 'ar-script.json')))
voice_ar = os.path.join(here, '..', '..', 'voice', 'ar')

def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)

def silences(f):
    r = subprocess.run(['ffmpeg', '-i', f, '-af', 'silencedetect=noise=-38dB:d=0.35', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    e = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    return list(zip(s, e))

# ندمج الأجزاء في ملف واحد مؤقت
os.makedirs(out, exist_ok=True)
whole = os.path.join(out, '_whole.wav')
if len(files) == 1:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', files[0], '-ac', '1', '-ar', '44100', whole], check=True)
else:
    lst = os.path.join(out, '_list.txt')
    tmp = []
    for i, f in enumerate(files):
        t = os.path.join(out, f'_p{i}.wav'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', '44100', t], check=True); tmp.append(t)
    sil = os.path.join(out, '_sil.wav'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-t', '1.5', '-i', 'anullsrc=r=44100:cl=mono', sil], check=True)
    open(lst, 'w').write(''.join(f"file '{os.path.abspath(t)}'\nfile '{os.path.abspath(sil)}'\n" for t in tmp))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, whole], check=True)

total = dur(whole)
sil = silences(whole)
# بداية ونهاية الكلام
speech_start = sil[0][1] if sil and sil[0][0] < 0.05 else 0.0
speech_end = sil[-1][0] if sil and sil[-1][1] >= total - 0.05 else total
cands = [((a + b) / 2, b - a) for a, b in sil if a > speech_start + 0.2 and b < speech_end - 0.2]

# الأطوال المتوقعة من الصوت المولّد
by_n = {x['n']: x for x in script}
ref = []
for n in range(start_n, max(by_n) + 1):
    f = os.path.join(voice_ar, by_n[n]['h'] + '.mp3')
    ref.append((n, dur(f) if os.path.exists(f) else max(1.5, len(by_n[n]['txt']) * 0.075)))

def plan(N):
    """نختار N-1 وقفة: أقل فرق بين طول القطع والطول المتوقع، ونفضّل الوقفات الطويلة."""
    exp = [r[1] for r in ref[:N]]
    scale = (speech_end - speech_start) / (sum(exp) + 0.9 * (N - 1))
    pts = [(speech_start, 9.0)] + cands
    M = len(pts)
    INF = float('inf')
    # dp[k][j]: أحسن تكلفة لما تنتهي الجملة k عند الوقفة j
    dp = [[INF] * M for _ in range(N)]; bk = [[-1] * M for _ in range(N)]
    def seg_cost(a, b, k):
        d = pts[b][0] - pts[a][0] if b < M else speech_end - pts[a][0]
        e = exp[k] * scale + 0.9 * scale
        if d <= 0.3: return INF
        return (math.log(d / e)) ** 2 * 6
    gap_bonus = lambda j: -min(pts[j][1], 2.5) * 1.2
    for j in range(1, M):
        dp[0][j] = seg_cost(0, j, 0) + gap_bonus(j)
    for k in range(1, N - 1):
        for j in range(1, M):
            best, bi = INF, -1
            for i in range(1, j):
                if dp[k - 1][i] == INF: continue
                c = dp[k - 1][i] + seg_cost(i, j, k)
                if c < best: best, bi = c, i
            if bi >= 0: dp[k][j], bk[k][j] = best + gap_bonus(j), bi
    best, bj = INF, -1
    for j in range(1, M):
        if dp[N - 2][j] == INF: continue
        c = dp[N - 2][j] + seg_cost(j, M, N - 1)
        if c < best: best, bj = c, j
    if bj < 0: return None, INF
    cuts = [bj]
    for k in range(N - 2, 0, -1): cuts.append(bk[k][cuts[-1]])
    cuts = [pts[j][0] for j in reversed(cuts)]
    return cuts, best / N

# كم جملة فيه؟ نجرّب كل الأعداد الممكنة ونختار أنسبها
best = None
for N in range(2, min(len(ref), len(cands) + 1) + 1):
    cuts, c = plan(N)
    if cuts is None: continue
    if best is None or c < best[1]: best = (N, c, cuts)
N, cost, cuts = best
bounds = [speech_start] + cuts + [speech_end]
print(f'لقيت {N} جملة (من {start_n} إلى {start_n + N - 1})، الدقة: {"ممتازة" if cost < .15 else "مقبولة" if cost < .4 else "راجعها"}')
for k in range(N):
    a, b = max(0, bounds[k] - 0.15), min(total, bounds[k + 1] + 0.2)
    n = ref[k][0]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', whole, os.path.join(out, f'{n}.wav')], check=True)
    exp = ref[k][1] * (bounds[-1] - bounds[0]) / sum(r[1] for r in ref[:N])
    flag = '' if 0.6 < (b - a) / exp < 1.6 else '  ⚠ راجعها'
    print(f'{n:>4}: {b - a:5.1f} ث (المتوقع {exp:4.1f}){flag}')
for f in os.listdir(out):
    if f.startswith('_'): os.remove(os.path.join(out, f))
