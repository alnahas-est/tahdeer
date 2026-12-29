# Beak values per frame from the voice line: python3 -I env.py line.mp3 [fps]  -> env.json
import subprocess, sys, json, numpy as np
src = sys.argv[1]; fps = int(sys.argv[2]) if len(sys.argv) > 2 else 30
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", "24000", "-f", "s16le", "-"], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
hop = 24000 // fps; n = len(a) // hop
e = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop]**2)) for i in range(n)])
e = np.clip(e / np.percentile(e, 95), 0, 1); o = []; v = 0
for x in e: v += (x - v) * (0.7 if x > v else 0.35); o.append(round(float(v), 3))
json.dump(o, open("env.json", "w")); print(n, "frames")
