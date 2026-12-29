"""a picture of a sound: python audio/view.py in.wav out.png [t0 t1]: spectrogram (30 Hz .. 16 kHz, log), loudness, and the film's shots and spoken lines above it"""
import os, sys, numpy as np, soundfile as sf
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'film')); import clock as C, json
y, fs = sf.read(sys.argv[1]); y = y.mean(1) if y.ndim > 1 else y; t0, t1 = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (0, len(y) / fs); W, HH = 2300, 420; y = y[int(t0 * fs):int(t1 * fs)]; n = 4096; hop = max(1, len(y) // W); w = np.hanning(n); fr = np.geomspace(30, 16000, HH); b = np.fft.rfftfreq(n, 1 / fs); S = np.zeros((HH, W), np.float32)
for i in range(W):
    a = i * hop - n // 2; s = y[max(0, a):a + n]; s = np.pad(s, (0, n - len(s))); m = np.abs(np.fft.rfft(s * w)); S[:, i] = np.interp(fr, b, m)
D = 20 * np.log10(S + 1e-4); D = np.clip((D - D.max() + 82) / 82, 0, 1); im = np.stack([np.clip(D * 2.2 - .5, 0, 1), np.clip(D * 1.6 - .55, 0, 1) ** 1.3, np.clip(np.sin(D * 3.1) * .8, 0, 1)], -1)[::-1]; I = Image.new('RGB', (W, HH + 170), (14, 14, 16)); I.paste(Image.fromarray((im * 255).astype(np.uint8)), (0, 60)); d = ImageDraw.Draw(I); X = lambda t: (t - t0) / (t1 - t0) * W
e = np.sqrt(np.array([np.mean(y[i * hop:(i + 1) * hop] ** 2) for i in range(W)]) + 1e-9); q = 20 * np.log10(e); d.line([(i, HH + 160 - max(0, (v + 50)) * 2) for i, v in enumerate(q)], fill=(240, 200, 90)); [d.text((4, HH + 160 - (v + 50) * 2 - 6), f'{v}', fill=(120, 120, 120)) for v in (-40, -30, -20, -10)]
for k, (nm, _, mk) in enumerate(C.SHOTS):
    if t0 <= C.BEGIN[nm] < t1: d.line([(X(C.BEGIN[nm]), 0), (X(C.BEGIN[nm]), HH + 60)], fill=(255, 255, 255)); d.text((X(C.BEGIN[nm]) + 3, 2 + 13 * (k % 2)), nm, fill=(255, 220, 120))
L = json.load(open(os.path.join(H, 'vo', 'lines.json')))
for t, k in C.LINES:
    if t0 <= t < t1: s = L.get(k, {}).get('sec', .6); d.rectangle([X(t), 32, X(t + s), 40], fill=(90, 190, 240)); d.text((X(t), 42), k, fill=(150, 210, 240))
I.save(sys.argv[2])
