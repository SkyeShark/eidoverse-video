"""listen.py song.wav: when notes begin, how loud and how low, and where the breath is; -> notes.json"""
import json, sys, wave
import numpy as np
from scipy import ndimage as nd
w = wave.open(sys.argv[1]); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768.; N, h = 2048, 256; win = np.hanning(N); F = np.fft.rfftfreq(N, 1 / sr); S = np.stack([np.abs(np.fft.rfft(x[i:i + N] * win)) for i in range(0, len(x) - N, h)]); t = (np.arange(len(S)) * h + N / 2) / sr; out = {}
for k, (a, b) in dict(bass=(60, 190), middle=(190, 700), high=(700, 5000)).items():
    m = (F >= a) & (F < b); l = np.log1p(40 * S[:, m]); f = np.maximum(0, np.diff(l, axis=0, prepend=l[:1])).sum(1); f = f / (nd.uniform_filter1d(f, 260) + 1e-6 + .15 * f.max()); p = np.where((f == nd.maximum_filter1d(f, 25)) & (f > np.percentile(f, 93)))[0]; e = S[:, m].sum(1); out[k] = [(round(float(t[i]), 2), round(float(f[i]), 2), round(float(e[i:i + 20].max()), 1)) for i in p]; print(k, len(p), [(q[0], q[2]) for q in out[k]])
r = np.sqrt(nd.uniform_filter1d(x ** 2, sr // 4))[::sr // 4]; print('loudness by quarter second:', ' '.join(f'{int(v * 100)}' for v in r)); json.dump(out, open('notes.json', 'w'))
