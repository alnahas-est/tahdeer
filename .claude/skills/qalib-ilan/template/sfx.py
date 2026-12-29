# Synthesized sounds the library lacks: python3 -I sfx.py  -> flaps.wav (wing flaps), hoop.wav (hoopoe "hoop-hoop-hoop")
import numpy as np, wave
from numpy.fft import rfft, irfft
sr = 44100
def save(n, x):
    w = wave.open(n, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
rng = np.random.default_rng(3); x = np.zeros(sr)
for k in range(6):
    t0 = int(sr * k / 6); L = int(sr * 0.09); n = rng.standard_normal(L); F = rfft(n); f = np.fft.rfftfreq(L, 1 / sr)
    F *= np.exp(-((np.log(f + 1) - np.log(700)) ** 2) / 0.9); n = irfft(F, L)
    x[t0:t0+L] += n / np.abs(n).max() * np.sin(np.linspace(0, np.pi, L)) ** 2 * np.exp(-np.linspace(0, 3, L)) * (0.7 + 0.06 * k)
save('flaps.wav', x * 0.9)
y = np.zeros(int(sr * 0.6))
for k in range(3):
    t0 = int(sr * k * 0.19); L = int(sr * 0.12); tt = np.arange(L) / sr; ph = 2 * np.pi * np.cumsum(520 - 500 * tt) / sr
    y[t0:t0+L] += (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)) * np.minimum(1, tt / 0.015) * np.exp(-tt * 14)
save('hoop.wav', y / np.abs(y).max() * 0.8)
