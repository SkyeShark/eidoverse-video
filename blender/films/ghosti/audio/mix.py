"""THE MIX: my voice, the score, and recorded sound for everything that touches anything, on the film's clock -> audio/mix.wav (48 kHz)
every recording is public domain (foley/SOURCES.tsv)"""
import json, os, sys, subprocess, glob
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'film')]                 # needs pedalboard, soundfile, scipy and ffmpeg
import pedalboard as pb; from scipy.signal import butter, sosfiltfilt, fftconvolve, resample  # noqa: E402
import clock as C; from ear import load, D  # noqa: E402
SR = 48000; END = C.END; N = int((END + .5) * SR); rng = np.random.default_rng(56); _c = {}
def rec(n):
    if n not in _c:
        p = os.path.join(D, n + '.ogg'); p = p if os.path.exists(p) else n; _c[n] = load(p)[0]
    return _c[n]
def filt(y, lc=None, hc=None):
    if lc: y = sosfiltfilt(butter(2, lc, 'highpass', fs=SR, output='sos'), y)
    if hc: y = sosfiltfilt(butter(2, hc, 'lowpass', fs=SR, output='sos'), y)
    return y
BUS = {k: np.zeros((N, 2)) for k in ('in', 'out', 'toy', 'amb')}
def ev(t, name, a, dur, db, pan=0.0, bus='in', lc=60, hc=None, pitch=1.0, fi=.004, fo=.05, stretch=None):
    """a piece of a recording at film time t; db: its loudness (rms of its loudest 60 ms), dBFS"""
    y = rec(name)[int(a * SR):int((a + dur * pitch) * SR)].astype(np.float64)
    if len(y) < 40: return
    if pitch != 1.0: y = resample(y, int(len(y) / pitch))
    if lc or hc: y = filt(np.pad(y, 400), lc, hc)[400:-400]
    w = min(len(y), int(.06 * SR)); c = np.cumsum(np.concatenate([[0], y ** 2])); r = np.sqrt((c[w:] - c[:-w]).max() / w) + 1e-9; y = y * 10 ** (db / 20) / r; a_ = min(len(y) // 2, int(fi * SR)); b_ = min(len(y) // 2, int(fo * SR)); y[:a_] *= np.linspace(0, 1, a_); y[-b_:] *= np.linspace(1, 0, b_) ** 1.5; g = (pan + 1) * np.pi / 4; i = int(t * SR); m = min(len(y), N - i)
    if m > 0 and i >= 0: BUS[bus][i:i + m] += y[:m, None] * np.array([np.cos(g), np.sin(g)]) * 1.414
def bed(name, t0, t1, db, a=0.0, L=None, bus='amb', lc=None, hc=None, f0=.8, f1=.8, pan=0, xf=1.5):
    """a loop of a quiet recording under a scene, crossfaded into itself"""
    y = rec(name)[int(a * SR):(int((a + L) * SR) if L else None)].astype(np.float64); y = filt(y, lc, hc); y *= 10 ** (db / 20) / (np.sqrt(np.mean(y ** 2)) + 1e-9); n = int((t1 - t0) * SR); x = int(xf * SR); out = np.zeros(n + len(y)); p = 0; e = np.sqrt(np.linspace(0, 1, x)); y = y.copy(); y[:x] *= e; y[-x:] *= e[::-1]
    while p < n: out[p:p + len(y)] += y; p += len(y) - x
    out = out[:n]; a_, b_ = int(f0 * SR), int(f1 * SR); out[:a_] *= np.linspace(0, 1, a_) ** 1.5; out[-b_:] *= np.linspace(1, 0, b_) ** 1.5; i = int(t0 * SR); m = min(n, N - i); L_, R_ = out, np.roll(out, int(.013 * SR)); BUS[bus][i:i + m] += np.stack([L_ * (1 - .5 * max(0, pan)), R_ * (1 + .5 * min(0, pan))], 1)[:m]
SV = 'servo/520514'; servo = lambda t, d=.4, db=-46, pan=0, bus='in', p=1.25, k=0: ev(t, SV, (.22, 1.42, 2.44, 3.80, 6.0, 7.22, 10.32, 14.42)[k % 8], min(d, .45), db, pan, bus, 250, 6500, p, .05, .10)
PET = [os.path.join(D, f'petal_{k}.wav') for k in (1, 2)]; petal = lambda t, db=-40, pan=0, bus='in', k=0, p=1.0: ev(t, PET[k % 2], 0, .5, db, pan, bus, 200, 9000, p, .003, .08)
snow = [('snowsteps/611277', .12, .42), ('snowsteps/611277', 1.62, .55), ('snowsteps/611277', 2.88, .55), ('snowsteps/611277', 5.16, .46), ('snowsteps/611277', 7.84, .52), ('snowsteps/611277', 8.66, .46), ('snowsteps/611277', 10.58, .48), ('snowsteps/611277', 13.14, .54)]
def step(t, db=-27, pan=0, k=0, hc=None, bus='out'): n, a, d = snow[k % 8]; ev(t - .05, n, a, d, db, pan, bus, 90, hc, 1 + .05 * ((k * 7) % 5 - 2) / 2, .01, .12)

def build():
    # ---- the workshop, asleep and then awake
    bed('night/845502', 0, 47.2, -50, 5, 60, hc=500, f0=2.0); bed('stove/620007', 0, 59.0, -47, 2, None, hc=6000, f0=2.5, f1=.01, pan=.4); bed('stove/620007', 62.3, 136.3, -46, 12, None, hc=6000, f0=.9, f1=.4, pan=.4); bed('night/845502', 62.4, 136.2, -52, 40, 60, hc=500, f0=2, f1=.3)
    for k in range(6): petal(3.70 + .115 * k, -41 + k * .5, (-1) ** k * .3, 'in', k, .94 + .03 * k)
    servo(3.35, .45, -47, 0, k=1); servo(4.85, .3, -50, -.1, k=2); servo(5.72, .35, -50, .1, k=3); servo(7.75, .45, -45, -.1, k=5); servo(8.45, .4, -47, -.1, k=6)
    ev(9.285, 'chain/573222', 33.00, .12, -21, -.05, 'in', 200); ev(9.37, 'chain/573222', 33.14, .5, -36, -.05, 'in', 300); [ev(9.64 + .21 * k, 'chain/573222', 29.55 + .1 * k, .10, -47 - 2 * k, -.05, 'in', 900) for k in range(5)]
    petal(9.42, -39, 0, k=1); petal(10.35, -43, 0, k=0); servo(10.0, .35, -48, 0, k=2); servo(10.75, .35, -49, 0, k=4)
    for k in range(4): ev(12.95 + .13 * k, SV, 1.42 + .1 * k, .10, -50, .15, 'in', 600, 7000, 1.7); ev(13.62 + .11 * k, SV, 2.5 + .1 * k, .10, -51, -.1, 'in', 600, 7000, 1.6)
    ev(15.72, 'blocks/692828', .02, .05, -36, 0, 'in', 400, None, 1.6)                                          # they fit
    ev(17.86, 'pages/477176', 5.06, .22, -38, .08); ev(18.02, 'pages/477176', 13.28, .72, -34, .05); ev(20.95, 'pages/477176', 6.94, .4, -42); ev(24.4, 'pages/477176', 11.32, .3, -42)
    ev(25.1, 'pages/840192', .14, 1.3, -36, .1); ev(27.45, 'thud/732784', 4.42, .10, -44, .1, 'in', 120, 1800, 1.8, .002, .06); ev(28.7, 'wipe/844975', 5.34, .8, -45, .1, 'in', 900, 7000, 1, .15, .2); ev(29.65, 'wipe/844975', 25.6, 1.4, -43, .15, 'in', 900, 7000, 1, .2, .2)
    r = np.random.default_rng(3)                                                                                 # a fingertip over the backs of the books: where it touches one, and not over the card, the gaps and the upright
    for t in (31.7, 32.0, 32.1, 33.1, 33.2, 33.4, 34.6, 34.7, 34.8, 35.0, 35.1, 35.3, 35.4, 35.5, 35.7, 35.8, 36.0, 36.3): ev(t, 'blocks/705352', 1.97, .055, -42 + r.uniform(-3, 2), -.2 + .06 * (t - 32), 'in', 250, 3800, r.uniform(1.1, 1.7), .001, .04)
    ev(34.5, 'blocks/692828', .02, .08, -42, -.05, 'in', 200, 3000, .95); ev(37.02, 'thud/732784', 12.12, .5, -40, .05, 'in', 50, 420, .8, .02, .3); servo(38.5, .3, -50, .1, k=3); servo(43.4, .4, -46, 0, k=5); petal(46.60, -37, .1, k=0); petal(46.72, -40, -.1, k=1)
    # ---- the toys: the week, the chip, the verse, the wedding
    cube = lambda t, db, pan, p=1.0: ev(t, 'blocks/745028', 0, .10, db, pan, 'toy', 150, None, p)
    [cube(t, -25, -.5 + .16 * k, .92 + .04 * (k % 3)) for k, t in enumerate((47.625, 47.875, 48.0, 48.125, 48.375, 48.625))]
    ev(48.875, 'chain/573222', 29.45, .3, -24, .45, 'toy', 700, None, .8); cube(48.885, -29, .45, 1.25); [ev(t, 'chain/573222', 29.55, .12, -36 - 3 * k, .45, 'toy', 1200, None, .9) for k, t in enumerate((49.0, 49.125, 49.25))]
    ev(49.375, 'wipe/844975', 6.52, .40, -36, 0, 'toy', 300, 5000, .9, .05, .1); ev(49.60, 'thud/732784', 19.4, .3, -26, 0, 'toy', 60, 1800, 1.1, .002, .15)
    [ev(t, 'chain/573222', 9.6, .3, -31, -.3 + .2 * k, 'toy', 1200, None, .8 + .06 * k, .001, .15) for k, t in enumerate((49.75, 49.875, 50.0, 50.125))]; ev(50.5, 'thud/732784', 4.42, .2, -24, 0, 'toy', 60, 1600, 1.0, .002, .1); cube(50.75, -27, .1, 1.3)
    t = 50.125; k = 0
    while t < 51.95: ev(t, ('latch/397602', 'latch/397595')[k % 2], (6.27, 11.75, 24.24, 29.0)[k % 4] if k % 2 == 0 else (4.70, 10.43, 6.63, 13.0)[k % 4], .05, -36 + r.uniform(-3, 2), r.uniform(-.5, .5), 'toy', 500, None, 1.5 + .2 * (k % 3), .001, .03); t += .125 if t < 50.7 else .0625 if t < 51.4 else .125; k += 1
    [ev(t, 'marble/661650', .99, .10, -36, .2, 'toy', 400, None, 1.5) for t in (51.5, 51.625, 51.75, 51.875)]; ev(51.30, 'pages/477176', 5.06, .3, -37, .3, 'toy')
    for k in range(4): ev(51.75 + .125 * k, 'chain/573222', 10.9, .35, -33, .1 + .1 * k, 'toy', 900, None, .7 + .05 * k, .01, .2)
    for k in range(6): ev(52.52 + .2 * k, 'wipe/844975', 21.0, .5, -43, .1 + .05 * k, 'toy', 1500, None, 1.6, .06, .15)
    [ev(t, 'blocks/692828', .02, .08, -31, -.1 + .1 * k, 'toy', 300, None, 1.6 + .1 * k) for k, t in enumerate((55.0, 55.02, 55.125, 55.145))]; ev(55.25, 'blocks/692828', .02, .1, -28, 0, 'toy', 200, None, 1.5); [cube(t, -34, .05, 1.6) for t in (56.25, 56.5)]
    ev(58.25, 'confetti/416453', 20, .74, -30, 0, 'toy', 500, None, 1, .02, .004); ev(56.62, 'confetti/416453', 21, 1.6, -38, 0, 'toy', 700, None, 1, .2, .1)
    for t, q in ((56.625, 0), (56.875, 1), (57.25, 0), (57.5, 1), (58.0, 0), (58.02, 1), (58.625, 0), (58.65, 1)): ev(t, 'blocks/705352', (1.96, 2.27)[q], .10, -28 + (2 if t > 58.5 else 0), (-.3, .3)[q], 'toy', 120, None, 1.1)
    # 59.0: nothing
    ev(62.65, 'pages/477176', 16.18, .55, -37); ev(64.2, 'pages/477176', 19.58, .4, -41); ev(65.5, 'pages/389807', .26, .28, -40); servo(65.7, .3, -50, k=1)
    # ---- the machine, the ghost
    steel = lambda t, db, pan, p, d=.2: ev(t, 'latch/397602', (28.97, 38.12, 33.6, 19.56)[int(t * 8) % 4], d, db, pan, 'toy', 80, None, p, .001, .13)
    [(steel(t, -24 + k, .35, .55 + .03 * k), ev(t, 'thud/732784', 19.4, .2, -29, .35, 'toy', 50, 900, .9, .002, .12)) for k, t in enumerate((68.375, 68.875, 69.125, 69.375))]; steel(69.625, -22, .35, .5, .3); [ev(t, 'latch/397595', 4.70, .05, -36, .3, 'toy', 600, None, 1.8, .001, .03) for t in (69.63, 69.75, 69.875, 70.0)]
    soft = lambda t, db, pan, p=1.0: ev(t, 'flap/701647', 9.92, .24, db, pan, 'toy', 60, 2800, p); [soft(t, -36, -.6 + .15 * k, 1.2) for k, t in enumerate((69.625, 69.875, 70.125))]; [steel(t, -33, .2, 1.1, .1) for t in (70.0, 70.125, 70.25)]
    ev(70.70, 'latch/397602', 38.12, .22, -19, .2, 'toy', 120, None, .8); ev(70.70, 'chain/573222', 9.6, .5, -29, .2, 'toy', 1800, None, .6, .001, .4); ev(70.76, 'flap/701647', 3.84, .35, -36, -.1, 'toy'); soft(71.125, -28, -.4, .8); [ev(71.375 + .09 * k, 'flap/701647', 7.8, .12, -40, -.4, 'toy', 300) for k in range(3)]
    [steel(71.75 + .0625 * k, -36 + k, .3, 1.0, .06) for k in range(4)]; ev(72.0, 'chain/573222', 9.6, .3, -30, .3, 'toy', 700, None, .6); steel(72.125, -25, .3, .7); steel(72.375, -19, .3, .45, .35); ev(72.375, 'thud/732784', 19.4, .3, -22, .3, 'toy', 45, 900, .8, .002, .2); ev(72.5, 'thud/732784', 4.42, .2, -24, .2, 'toy', 60, 1600, .9, .002, .1); [cube(t, -25, .1 + .15 * k, .9) for k, t in enumerate((72.5, 72.52, 72.625))]
    ev(72.5, 'flap/701647', 6.28, .2, -39, -.2, 'toy'); soft(72.75, -34, -.1, 1.1); [ev(t, 'blocks/692828', .02, .07, -34, -.2 + .15 * k, 'toy', 200, 3000, 1.1) for k, t in enumerate((73.125, 73.25, 73.375))]; soft(73.5, -28, .5, .8); ev(74.25, 'flap/701647', 7.8, .15, -38, .4, 'toy'); ev(74.625, 'wipe/844975', 25.8, .40, -40, .1, 'toy', 500, None, 1.4); ev(75.10, 'flap/701647', 8.2, .3, -31, .1, 'toy'); soft(75.5, -27, .5, .78)
    # ---- the work
    ev(77.03, 'thud/732784', 4.42, .16, -32, -.1, 'in', 70, 900, 1.3, .002, .1); ev(78.35, 'wipe/844975', 31.38, .45, -45, 0, 'in', 300, 6000, .9, .15, .2); ev(82.22, 'thud/732784', 4.42, .16, -31, 0, 'in', 80, 1400, 1.5, .002, .08)
    for k, a in enumerate((1.44, 5.50, 10.10, 1.44, 5.50)): t = 84.25 + 2 * k; ev(t, 'plane/847375', a, 1.12, -24 if k < 3 else -21, -.3 + .1 * k, 'in', 90, None, 1.0, .05, .12); ev(t + 1.25, 'wipe/844975', 6.52, .4, -44, .1, 'in', 300, 4000, .8, .08, .15)
    for k, t in enumerate((95.0, 96.0, 97.0)): ev(t, 'mallet/530437', (28.88, 21.89, 32.30)[k], .30, -18, .15, 'in', 50, None, .90 + .04 * k, .001, .18); ev(t + .02, 'creak/504137', .1, .25, -38, .1, 'in', 200)
    ev(98.62, 'blocks/692828', .02, .1, -32, 0, 'in', 200); [ev(t, 'thud/732784', 19.4, .2, -27, 0, 'in', 80, 1800, 1.4, .002, .12) for t in (99.0, 100.0)]; ev(100.85, 'wipe/844975', 6.52, .38, -42, 0, 'in', 500, 7000); ev(101.55, 'wipe/844975', 5.34, .32, -43, 0, 'in', 500, 7000)
    for k, t in enumerate((103.0, 104.0, 105.0)): ev(t, 'mallet/535629', (6.12, 7.53, 7.96)[k] - .01, .22, -18, .05, 'in', 90, None, 1.0 + .10 * k, .001, .14); ev(t, 'blocks/745028', 0, .08, -26, .05, 'in', 300, None, 1.1 + .14 * k)
    ev(106.75, 'wipe/844975', 7.72, .34, -42, 0, 'in', 700, 8000); ev(108.35, 'wipe/844975', 25.6, 1.4, -36, .4, 'in', 150, 4500, .7, .2, .3); ev(109.9, 'wipe/844975', 31.38, 1.4, -37, -.1, 'in', 150, 4500, .8, .3, .4)
    # ---- the word
    ev(112.3, 'pages/477176', 13.28, .5, -42); K = (114.55, 0.0), (116.55, 12.5), (116.98, 12.6), (117.50, 15.0)
    for k in range(15): t = float(np.interp(k, [q[1] for q in K], [q[0] for q in K])); ev(t, 'charcoal/729110', (20.76, 22.14, 11.34, 5.6, 19.1, 20.98, 22.4)[k % 7], .17, -27, -.35 + .05 * k, 'in', 200, None, 1.05 if k % 2 else .95, .02, .05)
    servo(118.7, .45, -48, -.6, k=2); servo(120.0, .4, -47, -.5, k=4); [petal(121.10 + .03 * k, -40, -.4 + .1 * k, 'in', k, 1 + .04 * k) for k in range(5)]; petal(119.28, -45, -.5, k=1); petal(123.74, -42, -.2, k=0, p=1.12)
    wood = lambda t, db, pan, p=1.0: ev(t, 'blocks/745028', 0, .09, db, pan, 'toy', 160, None, p)
    [wood(126.2 + .125 * k, -31, .1 + .04 * k, 1.45 + .1 * (k % 2)) for k in range(6)]; [wood(127.9 + .125 * k, -31, .35 - .03 * k, 1.45 + .1 * (k % 2)) for k in range(6)]; [wood(129.5 + .125 * k, -31, .15, 1.45 + .1 * (k % 2)) for k in range(5)]
    for t, p in ((127.97, 1.0), (128.04, .92), (128.10, 1.06), (129.87, .95), (129.94, 1.04), (131.47, 1.0), (131.54, .9), (133.37, 1.02), (133.44, .94), (133.5, .98)): wood(t, -25, -.2, p); wood(128.25, -30, -.5, 1.5)
    ev(127.9, 'marble/661650', .99, .62, -30, -.6, 'toy', 120, None, .75, .05, .08); ev(130.12, 'mallet/535629', 2.83, .2, -31, .25, 'toy', 100); [ev(t, 'mallet/530437', 28.88, .22, -21, p, 'toy', 60, None, 1.25) for t, p in ((131.78, .5), (131.84, -.3), (131.90, -.6))]; ev(133.2, 'marble/661650', 1.9, .5, -33, -.6, 'toy', 120, None, .8, .05, .1); ev(134.05, 'creak/504137', .1, .3, -36, 0, 'toy'); ev(135.0, 'creak/556763', 2.51, .5, -45, 0, 'toy', 300, 4000, .8, .1, .2)
    # ---- out
    ev(136.02, 'door/452604', 5.58, .44, -24, .1, 'in', 70); ev(136.3, 'door/370731', 1.02, 1.0, -33, .1, 'in', 90, 5000, .8, .1, .3); bed('night/670307', 136.1, 214, -43, 3, None, 'amb', hc=5000, f0=.8, f1=3); bed('night/845502', 136.1, 200, -45, 10, 90, 'amb', f0=.7, f1=8)
    [step(136.333 + .6667 * k, (-30 if k < 2 else -24) - .5 * max(0, k - 3), -.05, k) for k in range(7)]; [step(141.0 + .6667 * k, -36 + 2.0 * k, .1, k + 3) for k in (0, 1, 4, 5, 6, 7)]; petal(142.05, -44, .05, 'out', 1); petal(143.35, -42, .05, 'out', 0); [step(146.0 + .6667 * k, -45, -.35 + .04 * k, k + 1, 2500) for k in range(11)]; [ev(t, 'creak/556763', a, .4, -43, .1, 'out', 250, 5000, .85, .05, .15) for t, a in ((137.4, 2.51), (142.0, 4.69), (143.2, 2.51), (144.4, 5.72))]
    ev(154.22, 'thud/732784', 19.4, .5, -26, 0, 'out', 45, 900, .9, .004, .3); step(154.25, -23, 0, 4); ev(155.38, 'creak/504137', .1, .3, -33, .1, 'out'); step(155.42, -31, .1, 6); [step(t, -28, p, k) for k, (t, p) in enumerate(((156.35, -.2), (156.85, -.3), (157.35, -.4), (157.85, -.3), (158.3, -.2), (158.72, -.1), (159.0, -.15)))]; ev(159.5, 'creak/556763', 9.03, .4, -33, -.1, 'out', 150, 5000, .8, .02, .2); servo(159.2, .45, -46, -.1, 'out', 1.1, 7)
    # ---- first light
    bed('night/845502', 199, 257, -48, 60, 60, 'amb', lc=200, f0=6, f1=6); ev(192.95, 'wings/832945', 4.76, 1.5, -34, .6, 'out', 250, None, 1.35, .1, .15); ev(194.18, 'wings/498180', 24.66, .3, -38, .3, 'out', 200, None, 1.3, .02, .15)
    rb = os.path.join(H, '..', 'assets', 'robin', 'sing_robin.flac')
    if os.path.exists(rb): _c['robin_song'] = load(rb)[0]; ev(198.5, 'robin_song', 0, 8.3, -24, .28, 'out', 900, None, 1, .02, .1); ev(206.95, 'robin_song', 8.45, 2.3, -28, .3, 'out', 900, None, 1, .02, .3)
    for k in range(6): t = 199.35 + .42 * k; petal(t, -39, .1, 'out', k, 1 + .03 * k); ev(t + .16, 'brush/439552', 3.92, .16, -33, .1, 'out', 80, 3000, .8 + .05 * (k % 3), .005, .1); ev(t + .42, 'thud/732784', 12.12, .22, -37, .15, 'out', 60, 700, 1.1, .01, .15)
    # ---- the guest
    petal(171.12, -44, .1, 'out', 1); ev(171.30, 'brush/439552', 3.92, .22, -36, -.15, 'out', 80, 3000, .9, .01, .14); ev(172.00, 'thud/732784', 12.12, .24, -39, -.2, 'out', 60, 700, 1.0, .01, .15)                 # in the night: a petal lifts, its slab of snow slides off and lands
    for t, db, p in ((202.2, -34, .95), (202.4, -33, .82), (215.5, -31, .72), (216.7, -38, 1.1)): ev(t, 'brush/439552', 3.92, .2, db, .05, 'out', 80, 3000, p, .005, .12); ev(t + .5, 'thud/732784', 12.12, .24, db - 3, .05, 'out', 60, 700, 1.05, .01, .15)                 # snow sliding off my crown, my head, my shoulder
    ev(215.98, 'wings/498180', 24.66, .3, -41, .2, 'out', 250, None, 1.4, .02, .12); [petal(t, -45, .1, 'out', k, 1.02 + .04 * k) for k, t in enumerate((204.0, 204.35, 204.7))]                 # the robin ducks as my hand comes; three petals bow in the pause of its song
    [step(213.15 + .60 * k, -37 + 2.0 * k, .45 - .05 * k, k + 2) for k in range(7)]; servo(215.2, .45, -46, -.1, 'out', 1.2, 2); petal(215.55, -39, 0, 'out', 0); ev(221.9, 'creak/556763', 2.51, .35, -34, -.1, 'out', 150, 5000, .9); ev(222.4, 'creak/556763', 4.69, .35, -35, -.1, 'out', 150, 5000, .95)
    ev(222.66, 'thud/732784', 12.12, .2, -39, 0, 'out', 60, 900, 1.1, .01, .12); ev(222.76, 'brush/249903', .92, .66, -25, .1, 'out', 120, None, .8, .02, .15); ev(223.42, 'brush/439552', 3.92, .7, -39, .25, 'out', 120, 3500, .85, .06, .35); ev(223.92, 'brush/249903', .92, .6, -25, .2, 'out', 120, None, .85, .02, .15);                 # my hand comes down into the snow; a stroke; the heap glides on by itself; the second stroke
    [ev(t, 'thud/732784', 12.12, .3, g, .4, 'out', 50, 800, p, .01, .2) for t, g, p in ((224.14, -31, .95), (224.30, -34, 1.05), (225.28, -31, .9), (225.42, -36, 1.1))];                 # it goes over the far end and lands
    [ev(t, 'brush/439552', 4.24, .18, g, .3, 'out', 80, 2500) for t, g in ((223.95, -34), (224.12, -31), (224.28, -34), (224.66, -36), (225.02, -33), (225.18, -31))]; [ev(t, 'blocks/692828', .02, .10, -28, .1, 'out', 120, 2500, .75) for t in (225.62, 226.0)]
    ev(227.75, 'creak/556763', 9.03, .4, -31, .3, 'out', 120, 5000, .75, .02, .2); ev(228.0, 'flap/330639', 25.58, .34, -36, .3, 'out', 100, 5000); ev(228.33, 'tea/788672', 5.0, 2.05, -28, .15, 'out', 200, None, 1, .10, .25); ev(230.55, 'tea/608918', 6.84, .2, -37, .2, 'out', 300); ev(231.08, 'blocks/692828', .02, .12, -29, .3, 'out', 90, 2200, .72); ev(231.09, 'tea/608918', 6.84, .16, -39, .3, 'out', 400); ev(231.88, 'tea/608918', 3.92, .3, -35, .15, 'out', 300); [ev(t, 'flap/701647', 7.8, .15, -45, .1, 'out', 200, 3000) for t in (232.96, 233.99)]; [ev(t, 'tea/608918', 6.84, .12, db, 0, 'out', 700, None, p) for t, db, p in ((234.46, -34, 1.15), (235.00, -38, 1.25), (235.67, -36, 1.05))]; ev(234.80, 'flap/701647', 7.8, .15, -45, .1, 'out', 200, 3000)
    ev(245.6, 'bell/847110', 0, 9, -39, -.35, 'out', 150, 2600, 1, .1, 4.0)                                      # down in the valley, a long way off
    ev(257.9, 'flap/701647', 7.8, .15, -41, -.6, 'out', 200, 4000); ev(258.12, 'flap/701647', 9.92, .24, -35, -.5, 'out', 60, 2500, 1.0); [(ev(a, 'flap/701647', 7.8, .12, -43, -.4 + .2 * k, 'out', 200, 4000), ev(b, 'flap/701647', 9.92, .24, -34, -.35 + .2 * k, 'out', 60, 2500, 1.05 - .08 * k)) for k, (a, b) in enumerate(((258.60, 258.96), (259.27, 259.67), (259.94, 260.44)))]; [ev(t, 'wipe/844975', 6.52, .14, -43, .1, 'out', 400, 5000) for t in (261.32, 261.46, 261.60)]; ev(261.95, 'chain/573222', 29.45, .5, -33, .1, 'out', 1500, None, 1.1, .002, .4)

def ir(rt, seed, bright, pre=.004):
    r = np.random.default_rng(seed); L = int(rt * 1.3 * SR); t = np.arange(L) / SR; y = r.normal(size=(L, 2)) * 10 ** (-3 * t / rt)[:, None]; y = sosfiltfilt(butter(1, bright, 'lowpass', fs=SR, output='sos'), y, axis=0); y = sosfiltfilt(butter(2, 180, 'highpass', fs=SR, output='sos'), y, axis=0); o = np.zeros((L + int(pre * SR), 2)); o[int(pre * SR):] = y; [o.__setitem__(int((pre + r.uniform(.002, .022)) * SR), o[int((pre + .01) * SR)] + r.normal(size=2) * 5 * .8 ** k) for k in range(10)]; return o / np.sqrt((o ** 2).sum(0).mean())
def wet(y, i): return np.stack([fftconvolve(y[:, c], i[:, c])[:len(y)] for c in (0, 1)], 1)
def master(y, gain):
    """gain, a slow gentle hand on the loud parts, then a ceiling that sees peaks coming (6 ms) and lets go slowly"""
    from scipy.ndimage import maximum_filter1d, minimum_filter1d, gaussian_filter1d
    y = y * 10 ** (gain / 20)
    for _ in range(2):
        p = np.sqrt(sosfiltfilt(butter(1, 3.0, fs=SR, output='sos'), (y ** 2).mean(1)).clip(1e-12)); L = 20 * np.log10(p); over = np.clip(L + 17.0, 0, None); y = y * 10 ** (-over * .30 / 20)[:, None] if _ == 0 else y
    up = resample(np.pad(np.abs(y).max(1), 0), len(y)); pk = maximum_filter1d(np.abs(up) * 1.06 + 1e-9, int(.012 * SR)); g = np.minimum(1.0, 10 ** (-3.7 / 20) / pk); g = minimum_filter1d(g, int(.006 * SR)); g = gaussian_filter1d(g, .0022 * SR); return np.clip(y * g[:, None], -.78, .78)
def soft(y, th): a = np.abs(y); return np.where(a > th, np.sign(y) * (th + (1 - th) * np.tanh((a - th) / (1 - th))), y)
if __name__ == '__main__':
    build(); vo = np.zeros((N, 2))
    for k, t in C.SAY.items():
        v, _ = sf.read(os.path.join(H, 'vo', k + '.flac')); i = int(t * SR); m = min(len(v), N - i); vo[i:i + m] += v[:m, None]
    chain = pb.Pedalboard([pb.HighpassFilter(75), pb.LowShelfFilter(170, 1.5), pb.PeakFilter(2900, 1.6, .8), pb.HighShelfFilter(9000, 1.5), pb.Compressor(-23, 2.4, 6, 90)]); vo = chain(vo.T.astype(np.float32), SR).T.astype(np.float64); talk = (np.abs(vo).max(1) > .01).astype(float); k = int(.35 * SR); c = np.cumsum(np.concatenate([[0], talk])); env = np.clip((c[k:] - c[:-k]) / (.10 * SR), 0, 1); env = np.concatenate([np.zeros(k // 2), env, np.zeros(N - len(env) - k // 2)]); env = sosfiltfilt(butter(1, 2.2, fs=SR, output='sos'), env)
    room, hall = ir(.42, 4, 5200), ir(.9, 5, 3800, .012); inside = (np.arange(N) / SR < 136.0); vo = vo * .92 + wet(vo * inside[:, None], room) * .040 + wet(vo * ~inside[:, None], hall) * .018
    mus, _ = sf.read(os.path.join(H, 'music', 'music.flac'), always_2d=True); mus = np.pad(mus[:N], ((0, max(0, N - len(mus))), (0, 0))); mus = mus * 10 ** ((-1.0 - 4.2 * env[:, None]) / 20)
    [BUS.__setitem__(q, soft(BUS[q] * 1.0, .22) if q != 'amb' else BUS[q]) for q in BUS]; fx = BUS['in'] + wet(BUS['in'], room) * .20 + BUS['toy'] + wet(BUS['toy'], room) * .13 + BUS['out'] + wet(BUS['out'], hall) * .05 + BUS['amb']; a, b = int(59.0 * SR), int(60.9 * SR); fx[a:b] = 0
    y = vo * 1.12 + mus * .92 + fx * 1.0; y *= np.concatenate([np.ones(int(263.6 * SR)), np.linspace(1, 0, N - int(263.6 * SR)) ** 1.3])[:, None]
    p = os.path.join(H, 'mix_raw.wav'); sf.write(p, y.astype(np.float32), SR, subtype='FLOAT')
    def lufs(q): e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', q, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, creationflags=0x08000000).stderr; import re; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'LRA:\s+(-?[\d.]+) LU', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
    I, R, T = lufs(p); z = master(y, -15.0 - I); sf.write(os.path.join(H, 'mix.wav'), z, SR, subtype='PCM_24'); print('raw', I, 'LUFS, range', R, 'peak', T, '-> master', lufs(os.path.join(H, 'mix.wav')))
    for nm, q in (('voice', vo), ('music', mus), ('fx', fx)): print(nm, 'rms while talking', round(20 * np.log10(np.sqrt(np.mean(q[env > .8] ** 2)) + 1e-9), 1), 'else', round(20 * np.log10(np.sqrt(np.mean(q[env < .1] ** 2)) + 1e-9), 1))
