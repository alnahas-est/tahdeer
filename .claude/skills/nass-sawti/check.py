"""يقارن ملفات الصوت بنصوصها ويطبع الكلمات المختلفة. الاستخدام: check.py نصوص.tsv مجلد_الأصوات"""
import sys, os, re, glob, difflib, subprocess
import numpy as np
from faster_whisper import WhisperModel


def norm(s):
    s = re.sub('[\u064B-\u0652\u0670\u0640]', '', s)
    s = re.sub('[^\u0621-\u064A ]', ' ', s)
    for a, b in (('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ة', 'ه'), ('ى', 'ي')):
        s = s.replace(a, b)
    return s.split()


def main(tsv, folder):
    files = {os.path.splitext(os.path.basename(f))[0]: f for f in glob.glob(os.path.join(folder, '**', '*.*'), recursive=True)}
    m = WhisperModel('medium', device='cpu', compute_type='int8', cpu_threads=2)
    for line in open(tsv, encoding='utf-8'):
        if '\t' not in line:
            continue
        tag, text = line.rstrip('\n').split('\t', 1)
        if tag not in files:
            print(f'{tag}  (ما لقيت ملف الصوت)')
            continue
        a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', files[tag], '-ac', '1', '-ar', '16000', '-f', 'f32le', '-']), np.float32)
        segs, _ = m.transcribe(a, language='ar', beam_size=5)
        heard = ' '.join(s.text.strip() for s in segs)
        x, y = norm(text), norm(heard)
        sm = difflib.SequenceMatcher(None, x, y)
        diffs = [(' '.join(x[i1:i2]), ' '.join(y[j1:j2])) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != 'equal']
        flag = '' if sm.ratio() > .95 else '  <-- راجع'
        print(f'{tag}  {sm.ratio():.2f}  ' + '، '.join(f'«{a}» ← «{b}»' for a, b in diffs) + flag, flush=True)


if __name__ == '__main__':
    main(*sys.argv[1:3])
