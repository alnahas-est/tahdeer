import sys, json, os, asyncio, subprocess, certifi
certifi.where = lambda: '/root/.ccr/ca-bundle.crt'
import edge_tts
VOICE = {'ar': 'ar-SA-HamedNeural', 'en': 'en-US-AndrewNeural', 'ur': 'ur-PK-AsadNeural', 'ps': 'ps-AF-GulNawazNeural'}
def vhash(s):
    h = 5381; b = s.strip().encode('utf-16-le')
    for i in range(0, len(b), 2): h = ((h << 5) + h + (b[i] | b[i+1] << 8)) & 0xffffffff
    return '%08x' % h
async def one(sem, lg, h, text, out, tmp):
    async with sem:
        for a in range(4):
            try:
                # الجودة الأصلية بدون ضغط إضافي (أوضح)، وأبطأ شوي عشان يكون مفهوم
                await edge_tts.Communicate(text, VOICE[lg], rate='-10%').save(tmp)
                if os.path.getsize(tmp) < 2000: raise RuntimeError('empty audio')
                os.replace(tmp, out); return
            except Exception as e:
                await asyncio.sleep(2 + a * 3); err = e
        print('FAILED', lg, h, err)
async def main(js, root, tmpd):
    data = json.load(open(js)); sem = asyncio.Semaphore(5); jobs = []
    for lg, items in data.items():
        d = os.path.join(root, lg); os.makedirs(d, exist_ok=True); want = set()
        for h, text in items:
            assert vhash(text) == h, (lg, text[:30])
            want.add(h + '.mp3'); out = os.path.join(d, h + '.mp3')
            if not os.path.exists(out): jobs.append(one(sem, lg, h, text, out, os.path.join(tmpd, f'{lg}-{h}.mp3')))
        for f in os.listdir(d):
            if f not in want: os.remove(os.path.join(d, f)); print('removed', lg, f)
    print('to generate', len(jobs)); await asyncio.gather(*jobs)
asyncio.run(main(*sys.argv[1:]))
