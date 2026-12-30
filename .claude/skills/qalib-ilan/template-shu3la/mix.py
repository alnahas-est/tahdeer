# python3 -I mix.py  -> mix.wav from ad.json: voice on top, each cue peak-normalised then scaled. cue = [file, at, gain, dur, fade_in, fade_out]
import json, subprocess, sys, os
import numpy as np
SR = 48000; LIB = os.environ.get('SOUNDS', '/tmp/claude-sounds/sounds'); c = json.load(open('ad.json')); N = int(SR * c['duration']); out = np.zeros((N, 2)); duck = np.zeros(N)
def load(p, norm=None):
    a = ["ffmpeg", "-v", "error", "-i", p] + (["-af", norm] if norm else []) + ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def put(buf, x, at):
    i = int(at * SR); x = x[:max(0, N - i)]; buf[i:i + len(x)] += x
for s in c['scenes']:
    for n, at in s['voice']:
        x = load(f'voice/{n}.mp3', 'highpass=f=80,loudnorm=I=-15:TP=-1.5:LRA=11'); put(out, x, at)
        e = np.convolve(np.abs(x).max(1), np.ones(4800) / 4800, 'same'); i = int(at * SR); k = min(len(e), N - i); duck[i:i + k] = np.maximum(duck[i:i + k], np.clip(e[:k] / 0.08, 0, 1))
fx = np.zeros((N, 2))
for q in c['sfx']:
    f, at, g, d, fi, fo = (q + [None, 0.005, 0.15][len(q) - 3:])[:6] if len(q) < 6 else q
    x = load(f if os.path.exists(f) else f'{LIB}/{f}')
    if d:
        while len(x) < d * SR: x = np.vstack([x, x])
        x = x[:int(d * SR)]
    x = x / max(1e-6, np.abs(x).max()) * g; L = len(x); a, b = min(L, int(fi * SR) + 1), min(L, int(fo * SR) + 1); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-b:] *= np.linspace(1, 0, b)[:, None]
    put(fx, x, at)
out += fx * (1 - 0.45 * duck)[:, None]
out = np.tanh(out * 1.05) * 0.95; e = int(0.3 * SR); out[-e:] *= np.linspace(1, 0, e)[:, None]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "mix.wav"], input=out.astype(np.float32).tobytes(), check=True)
