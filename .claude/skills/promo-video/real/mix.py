import numpy as np, soundfile as sf, sys, os
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'w')
SR = 44100; DUR = 34.5; N = int(SR * DUR)
T = np.arange(N) / SR

def rd(n):
    a, sr = sf.read(os.path.join(W, n + '.wav'), always_2d=True)
    assert sr == SR
    return a[:, :2] if a.shape[1] > 1 else np.repeat(a, 2, 1)

def norm(a, p=1.0): return a / (np.abs(a).max() + 1e-9) * p

def fade(a, fi=.005, fo=.05):
    a = a.copy(); n = len(a); i = min(int(fi * SR), n); o = min(int(fo * SR), n)
    if i: a[:i] *= np.linspace(0, 1, i)[:, None]
    if o: a[-o:] *= np.linspace(1, 0, o)[:, None]
    return a

mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))

def add(buf, a, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); s = 0
    if i < 0: s = -i; i = 0
    a = a[s:]; n = min(len(a), N - i)
    if n <= 0: return
    l, r = np.sqrt(.5 * (1 - pan)) * 1.414, np.sqrt(.5 * (1 + pan)) * 1.414
    buf[i:i + n, 0] += a[:n, 0] * g * l; buf[i:i + n, 1] += a[:n, 1] * g * r

def hit(buf, name, peak_t, at, g, pan=0.0, fo=.08):
    """place a sound so that its transient (peak_t inside the file) lands on `at`"""
    add(buf, fade(norm(rd(name)), .003, fo), at - peak_t, g, pan)

def bed(buf, name, a, b, g, xf=.25, off=0.0):
    s = norm(rd(name))[int(off * SR):]; L = len(s) / SR; t = a
    while t < b:
        seg = s[:int(min(L, b - t + xf) * SR)]; add(buf, fade(seg, xf, xf), t, g); t += L - xf

# ---------------- music (CC0 human-made cinematic percussion) ----------------
m = rd('music')[:N]
mus[:len(m)] += m
# ---------------- ambience / machinery beds ----------------
bed(amb, 'factory-machinery-ambience-01', 8.0, 16.1, .10)
bed(amb, '01422', 8.1, 12.1, .22)                 # truck idle under the dump-truck shots
bed(amb, '00789', 12.1, 16.1, .30, xf=.3)          # loader (JCB) engine
bed(amb, '01422', 20.1, 24.1, .14)
# ---------------- transitions & foley (all recorded, CC0) ----------------
hit(fx, '01255', .33, .05, .22)                    # airy opener
hit(fx, '01241', .47, 1.55, .30, -.3)              # swish on «يبدأ من الأرض»
hit(fx, '01240', .95, 4.02, .32, .3)               # cut to Riyadh
hit(fx, '01237', .67, 5.75, .22, -.2)
hit(fx, '01264', .82, 8.04, .55)                   # riser-hit into the trucks
hit(fx, '01304', .15, 8.04, .45)                   # deep metal hit on the flash
hit(fx, 'rock-crumbling-01', 2.38, 9.0, .55, .2)   # dump bed tipping
hit(fx, '01084', 1.56, 9.3, .45, -.2)              # gravel pouring
hit(fx, '01395', .14, 10.05, .35)                  # loader bucket into truck
hit(fx, '01086', .33, 10.25, .40, .3)
hit(fx, 'sand-pour-01', .4, 11.1, .60)             # soil pouring (C3)
hit(fx, '01242', 1.03, 12.06, .30, -.3)            # cut to loaders
hit(fx, '00781', 2.21, 13.4, .22)                  # engine power-up
hit(fx, '01397', .7, 14.7, .40, .2)                # digging / dust
hit(fx, '01252', .79, 16.08, .55)                  # brand wipe whoosh
hit(fx, '01297', .08, 16.08, .55)                  # impact as the music opens up
hit(fx, 'footsteps-sand-01', 2.12, 16.9, .30, -.2)
hit(fx, '01413', .31, 17.62, .38, .25)             # welding sparks
hit(fx, '01412', .68, 17.9, .22, -.2)
hit(fx, '01391', .22, 19.5, .40, .2)               # hammer on site
hit(fx, '01395', .14, 19.8, .25, -.2)
hit(fx, '01299', .03, 20.3, .40)                   # chip «لودرات»
hit(fx, '01298', .31, 20.92, .36, .2)              # chip «حفّارات»
hit(fx, '01299', .03, 21.72, .42, -.2)             # chip «جاهزة لمشروعك»
hit(fx, '01386', .15, 22.6, .22, .3)               # tools clank on the montage
hit(fx, '01240', .95, 24.12, .40, -.3)             # wipe into the name
hit(fx, '01262', .41, 24.12, .42)
hit(fx, '01241', .47, 26.95, .22, .2)
hit(fx, '01252', .79, 28.1, .50)                   # end-card reveal
hit(fx, '01263', .11, 28.3, .40)                   # logo
hit(fx, '01275', .22, 30.45, .40)                  # tagline stamp (shovel impact w/ lead-in)
hit(fx, '01304', .15, 32.16, .30)                  # last hit
# ---------------- voice ----------------
for i, at in [(1, .35), (2, 4.3), (3, 8.25), (4, 12.25), (5, 16.3), (6, 20.25), (7, 24.35), (8, 30.45)]:
    add(vo, norm(rd(f'vo{i}'), .95), at)
# ---------------- ducking & mix ----------------
def env(x, att=.01, rel=.25):
    e = np.abs(x).max(1); k = int(.03 * SR); e = np.convolve(e, np.ones(k) / k, 'same')
    out = np.empty_like(e); s = 0.0; a = 1 - np.exp(-1 / (att * SR)); r = 1 - np.exp(-1 / (rel * SR))
    for i in range(len(e)):
        c = a if e[i] > s else r; s += c * (e[i] - s); out[i] = s
    return out
ve = env(vo); ve = np.clip(ve / (ve.max() + 1e-9) * 3, 0, 1)
duck_m = 1 - .45 * ve        # music ~ -5 dB under the voice
duck_f = 1 - .35 * ve
endf = np.clip((DUR - T) / 1.6, 0, 1)
mix = mus * .62 * duck_m[:, None] + (fx * .85 + amb * .9) * duck_f[:, None] + vo * 1.05
mix *= endf[:, None]
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
sf.write(sys.argv[1], mix / np.abs(mix).max() * .95, SR, subtype='PCM_24')
print('ok', np.abs(mus).max(), np.abs(fx).max(), np.abs(vo).max())
