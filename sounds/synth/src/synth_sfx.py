"""Synthesised sounds for the library: bee buzzes + a whimsical background track.
Usage: python3 synth_sfx.py OUT_DIR"""
import sys, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def smooth_noise(n, rate_hz, seed=None):
    r = np.random.default_rng(seed)
    k = max(2, int(n / SR * rate_hz) + 2)
    pts = r.standard_normal(k)
    x = np.linspace(0, k - 1, n)
    return np.interp(x, np.arange(k), pts)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def reverb(x, secs=1.6, mix=0.25, seed=1):
    r = np.random.default_rng(seed)
    n = int(secs * SR)
    ir = r.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lp(ir, 6000)
    ir /= np.sqrt((ir ** 2).sum())
    wet = fftconvolve(x, ir)[: len(x)]
    return x * (1 - mix) + wet * mix * 3


def norm(x, peak=0.89):
    m = np.abs(x).max()
    return x / m * peak if m > 0 else x


def save(name, st):
    st = np.asarray(st)
    if st.ndim == 1:
        st = np.stack([st, st], 1)
    st = norm(st)
    wav = f'/tmp/claude-0/s/397972049355/scratchpad/{name}.f32'
    st.astype('<f4').tofile(wav)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav,
                    '-b:a', '192k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(wav)


def buzz(dur, f0=225, f0_curve=None, seed=0, bright=1.0):
    """Bee wing buzz: band-limited pulse train with wandering pitch, wingbeat AM and formants."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    wander = 1 + 0.045 * smooth_noise(n, 6, seed) + 0.015 * smooth_noise(n, 25, seed + 1)
    f = f0 * wander * (f0_curve if f0_curve is not None else 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = np.zeros(n)
    for h in range(1, 28):
        amp = (1 / h ** 0.85) * (1 if h % 2 else 0.75)
        if np.any(f * h > SR / 2 - 500):
            amp *= (f * h < SR / 2 - 500)
        sig += amp * np.sin(h * ph + rng.uniform(0, 6.28))
    sig *= 1 + 0.12 * np.sin(ph)  # wing asymmetry
    noise = bp(rng.standard_normal(n), 300, 4000) * 0.12
    sig = sig + noise * (1 + 0.5 * np.sin(ph))
    form = bp(sig, 180, 2600) + 0.6 * bp(sig, 2600, 6000) * bright
    tremolo = 1 + 0.18 * smooth_noise(n, 9, seed + 2)
    return hp(form * tremolo, 170, 4)


def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) ** 1.5
    e[n - nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e


# 1) bee fly-by (left -> right, doppler)
def flyby(dur=2.6, seed=3, ltr=True):
    n = int(dur * SR)
    x = np.linspace(-1, 1, n)
    d = np.sqrt(x ** 2 + 0.06)
    v = np.gradient(x) * SR * 0.35
    doppler = 1 - 0.06 * np.tanh(v * x / d * 8)
    b = buzz(dur, 232, doppler, seed)
    amp = 1 / (d ** 1.6)
    amp /= amp.max()
    b = b * amp * env(n, 0.05, 0.1)
    b = lp(b, 2800) * (1 - amp) + b * amp
    pan = x if ltr else -x
    L = b * np.sqrt((1 - pan) / 2)
    R = b * np.sqrt((1 + pan) / 2)
    return np.stack([reverb(L, 0.8, 0.12, 2), reverb(R, 0.8, 0.12, 3)], 1)


save('bee-flyby-01', flyby(2.6, 3, True))
save('bee-flyby-02', flyby(1.8, 11, False))


# 2) bee hover close (loopable-ish 6s)
def hover(dur=6.0, seed=5):
    n = int(dur * SR)
    b = buzz(dur, 218, None, seed)
    drift = 0.75 + 0.25 * smooth_noise(n, 1.5, seed + 9)
    pan = 0.35 * smooth_noise(n, 0.8, seed + 4)
    b = b * drift * env(n, 0.3, 0.3)
    return np.stack([b * np.sqrt((1 - pan) / 2), b * np.sqrt((1 + pan) / 2)], 1)


save('bee-hover-01', hover())


# 3) wings close-up: faster, higher, brighter flutter (for "200 beats/sec")
def wings(dur=3.0, seed=8):
    n = int(dur * SR)
    curve = np.linspace(0.92, 1.08, n)
    b = buzz(dur, 238, curve, seed, bright=1.6)
    flutter = 1 + 0.35 * np.sin(2 * np.pi * 26 * np.arange(n) / SR)
    b = b * flutter * env(n, 0.15, 0.4)
    return np.stack([b, np.roll(b, 90)], 1)


save('bee-wings-closeup-01', wings())


# 4) hive / swarm ambience (many bees)
def swarm(dur=10.0, k=14):
    n = int(dur * SR)
    L = np.zeros(n); R = np.zeros(n)
    for i in range(k):
        f0 = rng.uniform(190, 260)
        b = buzz(dur, f0, None, 100 + i) * (0.4 + 0.6 * (0.5 + 0.5 * smooth_noise(n, 0.5, 200 + i)))
        p = rng.uniform(-0.8, 0.8)
        L += b * np.sqrt((1 - p) / 2); R += b * np.sqrt((1 + p) / 2)
    e = env(n, 1.0, 1.0)
    L = lp(L, 3500) * e; R = lp(R, 3500) * e
    return np.stack([reverb(L, 1.4, 0.3, 5), reverb(R, 1.4, 0.3, 6)], 1)


save('bee-swarm-hive-01', swarm())


# ---------------- background track ----------------
def note_hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def marimba(m, dur=1.2, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = note_hz(m)
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 5)
         + 0.35 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 18)
         + 0.12 * np.sin(2 * np.pi * f * 9.9 * t) * np.exp(-t * 40))
    a = int(0.004 * SR); s[:a] *= np.linspace(0, 1, a)
    return s * vel


def pluck(m, dur=0.8, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = note_hz(m)
    s = sum((1 / h) * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (6 + 3 * h)) for h in range(1, 7))
    a = int(0.003 * SR); s[:a] *= np.linspace(0, 1, a)
    return s * vel


def pad(ms, dur, vel=1.0, cutoff=1400, seed=0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in ms:
        for det in (-0.08, 0, 0.07):
            f = note_hz(m + det)
            ph = rng.uniform(0, 1)
            s += 2 * ((f * t + ph) % 1) - 1
    s = lp(s, cutoff, 2) / (len(ms) * 3)
    return s * env(n, min(0.8, dur / 3), min(1.0, dur / 3)) * vel


def harp(m, dur=2.5, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = note_hz(m)
    s = sum((0.8 ** h) * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.6 + 0.9 * h)) for h in range(1, 8))
    a = int(0.002 * SR); s[:a] *= np.linspace(0, 1, a)
    return s * vel


def shaker(dur=0.12, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 6000) * np.exp(-t * 45) * vel


def build_track(total, light_end, myst_end):
    """light whimsical (C major) -> mysterious (D minor) -> warm resolve (F major), 100 BPM."""
    n = int(total * SR)
    L = np.zeros(n + SR * 4); R = np.zeros(n + SR * 4)

    def add(sig, at, pan=0.0, g=1.0):
        i = int(at * SR)
        if i >= n:
            return
        sig = sig[: len(L) - i] * g
        L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2)
        R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)

    beat = 60 / 100
    bar = 4 * beat
    light = [([48, 55, 64, 67], [60, 64, 67, 72]), ([45, 52, 60, 64], [57, 60, 64, 69]),
             ([41, 48, 57, 60], [53, 57, 60, 65]), ([43, 50, 59, 62], [55, 59, 62, 67])]
    t = 0.0; bi = 0
    while t < light_end - 0.01:
        bass, ch = light[bi % 4]
        add(pad(ch[:3], bar + 0.6, 0.55, 1100), t, 0, 0.5)
        add(pluck(bass[0] - 12 + 12, 0.7, 0.9), t, 0, 0.55)
        add(pluck(bass[0] + 7, 0.5, 0.6), t + 2 * beat, 0, 0.4)
        # marimba melody: arpeggio pattern with small variations
        patt = [0, 2, 1, 3, 2, 1, 3, 2] if bi % 2 == 0 else [3, 1, 2, 0, 1, 3, 2, 1]
        for k, p in enumerate(patt):
            at = t + k * beat / 2
            if at < light_end:
                add(marimba(ch[p] + 12, 0.9, 0.55 if k % 2 else 0.8), at, 0.25 * (-1) ** k, 0.42)
        for k in range(8):
            at = t + k * beat / 2
            if at < light_end:
                add(shaker(0.1, 0.7 if k % 2 else 0.4), at, 0.4, 0.10)
        t += bar; bi += 1
    # mysterious section
    myst = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]
    t2 = light_end; mi = 0
    add(pad([38, 45], myst_end - light_end + 1.5, 0.9, 400), t2, 0, 0.35)  # drone
    while t2 < myst_end - 0.01:
        ch = myst[mi % 4]
        add(pad(ch[1:], bar + 0.8, 0.7, 900), t2, 0, 0.45)
        for k, p in enumerate([0, 1, 2, 3, 2, 1]):
            at = t2 + k * bar / 6
            if at < myst_end:
                add(harp(ch[p] + 12, 2.2, 0.8), at, -0.3 + 0.12 * k, 0.32)
        t2 += bar; mi += 1
    # warm resolve: F major, slower, ends on a long chord
    t3 = myst_end
    res = [([41, 53], [57, 60, 65, 69]), ([43, 55], [58, 62, 67, 70]), ([45, 57], [57, 60, 64, 69]), ([41, 53], [57, 60, 65, 72])]
    for ri, (bass, ch) in enumerate(res):
        at = t3 + ri * bar
        if at >= total:
            break
        last = ri == len(res) - 1 or at + bar >= total
        d = (total - at + 2.5) if last else bar + 0.6
        add(pad(ch, d, 0.7, 1500), at, 0, 0.5)
        add(pluck(bass[0], 1.2, 1.0), at, 0, 0.5)
        for k, p in enumerate([0, 1, 2, 3]):
            add(marimba(ch[p] + 12, 1.4, 0.6), at + k * beat, 0.2 * (-1) ** k, 0.38)
        if last:
            add(harp(ch[3] + 12, 4, 0.9), at + 4 * beat, 0, 0.3)
            break
    L = reverb(L, 2.2, 0.28, 11)[:n]; R = reverb(R, 2.2, 0.28, 12)[:n]
    out = np.stack([L, R], 1)
    fade = int(2.0 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.3
    return out


if __name__ == '__main__':
    total = float(os.environ.get('TRACK_LEN', 53))
    a = float(os.environ.get('LIGHT_END', 34.1))
    b = float(os.environ.get('MYST_END', 43.5))
    save('music-whimsical-wonder', build_track(total, a, b))
    print('done')
