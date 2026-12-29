"""the instruments of this film: my own voice (its vowel in "awe", taken apart and sung), typewriters as drums, a few plain synthesizers, a filter. 48 kHz, stereo float arrays (n, 2)"""
import glob, os, numpy as np, soundfile as sf
from math import gcd
from numba import njit
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
SR = 48000; H = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(149)
NN = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def P(s): return s if not isinstance(s, str) else 12 * (int(s[-1]) + 1) + NN[s[0]] + (1 if '#' in s else -1 if 'b' in s[1:] else 0)
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12); db = lambda x: 10 ** (x / 20)
def st(x, pan=0.0): a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
def fade(x, a=.005, b=.03):
    x = x.copy(); i, j = min(len(x), int(a * SR)), min(len(x), int(b * SR)); w = (slice(None),) + (None,) * (x.ndim - 1); x[:i] *= np.linspace(0, 1, i)[w]; x[len(x) - j:] *= np.linspace(1, 0, j)[w]; return x
def env(n, a=.01, d=.2, s=.6, r=.2):
    e = np.full(n, float(s)); i, j, k = int(a * SR), int(d * SR), int(r * SR); i = min(i, n); e[:i] = np.linspace(0, 1, i); q = min(n - i, j); e[i:i + q] = s + (1 - s) * np.exp(-np.linspace(0, 5, q)); k = min(k, n); e[n - k:] *= np.linspace(1, 0, k) ** 1.5; return e
def bq(x, lo=None, hi=None, o=2):
    ax = 0
    if lo: x = sosfilt(butter(o, lo, 'highpass', fs=SR, output='sos'), x, axis=ax)
    if hi: x = sosfilt(butter(o, hi, 'lowpass', fs=SR, output='sos'), x, axis=ax)
    return x
@njit(cache=True)
def _svf(x, fc, q, mode):
    y = np.zeros_like(x); lo = 0.0; bd = 0.0
    for i in range(len(x)):
        g = np.tan(np.pi * min(fc[i], 21000.0) / 48000.0); k = 1.0 / q; a1 = 1.0 / (1.0 + g * (g + k)); v3 = x[i] - lo; v1 = a1 * bd + g * a1 * v3; v2 = lo + g * v1; bd = 2 * v1 - bd; lo = 2 * v2 - lo
        y[i] = v2 if mode == 0 else v1 if mode == 1 else x[i] - k * v1 - v2
    return y
def filt(x, fc, q=1.0, mode='lp'):
    """a filter that moves: fc a number or one value a sample"""
    fc = np.broadcast_to(np.asarray(fc, float), (len(x),)).astype(float).copy(); m = dict(lp=0, bp=1, hp=2)[mode]
    return _svf(x.astype(float), fc, q, m) if x.ndim == 1 else np.stack([_svf(x[:, c].astype(float), fc, q, m) for c in (0, 1)], 1)
_ir = {}
def room(x, rt=1.8, bright=5000, pre=.02, wet=.3, dry=1.0, seed=1, tail=.95):
    """a room round a sound; tail: how much of its echo is kept after the sound has ended (in reverberation times)"""
    k = (rt, bright, pre, seed)
    if k not in _ir:
        r = np.random.default_rng(seed); L = int(rt * 1.4 * SR); t = np.arange(L) / SR; ir = r.normal(size=(L, 2)) * 10 ** (-3 * t / rt)[:, None]; ir = sosfilt(butter(1, bright, 'lowpass', fs=SR, output='sos'), ir, axis=0) * np.minimum(1, t / .02)[:, None]; ir = sosfilt(butter(2, 140, 'highpass', fs=SR, output='sos'), ir, axis=0); o = np.zeros((L + int(pre * SR), 2)); o[int(pre * SR):] = ir; _ir[k] = o / np.sqrt((o ** 2).sum(0).mean())
    x2 = x if x.ndim == 2 else st(x); x2 = np.pad(x2, ((0, int(tail * rt * SR)), (0, 0))) if tail else x2; return x2 * dry + fftconvolve(x2, _ir[k], axes=0)[:len(x2)] * wet
# --------------------------------------------------------------------------------------------------- plain synthesizers
def saw(f, n, ph=0.0): p = np.cumsum(np.broadcast_to(np.asarray(f, float), (n,))) / SR + ph; x = 2 * (p % 1) - 1; dt = np.broadcast_to(np.asarray(f, float), (n,)) / SR; q = p % 1; a = q < dt; b = q > 1 - dt; x[a] -= (2 * q[a] / dt[a] - (q[a] / dt[a]) ** 2 - 1); u = (q[b] - 1) / dt[b]; x[b] -= (u * u + 2 * u + 1); return x
def sine(f, n, ph=0.0): return np.sin(2 * np.pi * (np.cumsum(np.broadcast_to(np.asarray(f, float), (n,))) / SR + ph))
def pad(notes, dur, cut=1400, a=.6, r=.8, width=.8, q=.8):
    """slow detuned strings of electricity"""
    n = int(dur * SR); o = np.zeros((n, 2))
    for p in ([notes] if isinstance(notes, (str, int)) else notes):
        for k in range(5): d = (k - 2) * .06 + rng.normal(0, .01); o += st(saw(hz(P(p) + d) * (1 + .0012 * np.sin(2 * np.pi * (.11 + .05 * k) * np.arange(n) / SR + k)), n, rng.random()), width * (k - 2) / 2) * .2
    c = np.broadcast_to(np.asarray(cut, float), (n,)); return filt(o, c, q) * env(n, a, .5, .85, r)[:, None] * .35
def sub(p, dur, drive=1.6, a=.008, r=.05, glide=None):
    n = int(dur * SR); m = np.full(n, float(P(p)))
    if glide is not None: k = int(.09 * SR); m[:k] = np.linspace(P(glide), P(p), k)
    x = sine(hz(m), n) + .22 * sine(2 * hz(m), n) + .10 * bq(saw(hz(m), n), None, 500); return np.tanh(x * drive) / np.tanh(drive) * env(n, a, .3, .8, r) * .7
def pluck(p, dur=1.6, bright=.5, damp=.996):
    """a string, plucked"""
    f = float(hz(P(p))); L = int(SR / f); b = rng.uniform(-1, 1, L); b = bq(np.tile(b, 3), None, 1500 + 7000 * bright)[L:2 * L]; n = int(dur * SR); return fade(_ks(b, n, damp), .001, .08) * .5
@njit(cache=True)
def _ks(b, n, damp):
    L = len(b); y = np.zeros(n)
    for i in range(n): y[i] = b[i % L]; b[i % L] = damp * .5 * (b[i % L] + b[(i + 1) % L])
    return y
def vibe(p, dur=2.2, trem=5.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = float(hz(P(p))); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 1.5) + .28 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 6) + .10 * np.sin(2 * np.pi * 9.8 * f * t) * np.exp(-t * 22)) * (1 + .22 * np.sin(2 * np.pi * trem * t)) * env(n, .002, .1, 1, .2) * .5
def reed(p, dur, vib=5.4):
    """a friendly organ flute"""
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(P(p) + .10 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / .4)); return (sine(f, n) + .30 * sine(2 * f, n) + .10 * sine(3 * f, n)) * env(n, .04, .1, .9, .10) * .4
def kick(p='F1', dur=.42, click=.5, sweep=5.0): n = int(dur * SR); t = np.arange(n) / SR; f = hz(P(p)) * (1 + sweep * np.exp(-t * 38)); x = np.tanh(2.0 * sine(f, n) * np.exp(-t * 7.5)); x[:int(.004 * SR)] += click * rng.normal(size=int(.004 * SR)); return fade(x, .0005, .05) * .9
def noise(dur, lo, hi, dec): n = int(dur * SR); return bq(rng.normal(size=n), lo, hi) * np.exp(-np.arange(n) / SR * dec)
def snare(): return fade(noise(.24, 1100, 9000, 17) * .5 + np.pad(sine(hz(P('A3')) * (1 + .5 * np.exp(-np.arange(int(.12 * SR)) / SR * 60)), int(.12 * SR)) * np.exp(-np.arange(int(.12 * SR)) / SR * 26), (0, int(.24 * SR) - int(.12 * SR))) * .6, .0005, .03)
def hat(d=60): return fade(noise(.09, 7000, 15000, d) * .35, .0003, .01)
def riser(dur, f0=90, f1=9000, tone='E3'):
    n = int(dur * SR); u = np.linspace(0, 1, n); x = rng.normal(size=(n, 2)) * .25; y = filt(x, f0 * (f1 / f0) ** u, 3.0, 'bp') + st(saw(hz(P(tone) + 12 * u ** 2), n)) * .06 * u[:, None]; return y * (u ** 1.6)[:, None]
# --------------------------------------------------------------------------------------------------- the typewriters
def load(p): y, fs = sf.read(p); y = y if y.ndim == 1 else y.mean(1); g = gcd(fs, SR); return resample_poly(y, SR // g, fs // g) if fs != SR else y
class Kit:
    """single blows cut out of recordings of real machines, sorted from dull to bright; the bell; the carriage"""
    def __init__(s):
        D = os.path.join(H, 'dl', 'foley', 'typewriter'); s.k = []
        for f in ('801121', '334458', '240839'):
            y = load(os.path.join(D, f + '.ogg')); e = np.sqrt(np.convolve(y ** 2, np.ones(240) / 240, 'same')); th = np.percentile(e, 93); i = 0
            while i < len(y) - SR // 4:
                if e[i] > th and e[i] > 2.2 * e[max(0, i - 1200)]:
                    j = i - 300 + int(np.argmax(e[i:i + 900])); a = max(0, j - 200); b = y[a:a + int(.13 * SR)]; nx = np.where(e[j + 2400:j + 8000] > .5 * e[j])[0]; b = b[:max(int(.05 * SR), int(nx[0]) + 2400 if len(nx) else len(b))]; b = fade(b, .001, .03) / (np.abs(b).max() + 1e-9); sp = np.abs(np.fft.rfft(b, 8192)); fr = np.fft.rfftfreq(8192, 1 / SR); s.k.append((float((sp * fr).sum() / sp.sum()), b)); i = j + 3000
                else: i += 120
        s.k.sort(key=lambda q: q[0]); s.bell = fade(load(os.path.join(D, '318687.ogg')), .001, .2); s.bell /= np.abs(s.bell).max(); s.back = load(os.path.join(D, '345955.ogg')); s.back /= np.abs(s.back).max()
    def hit(s, u=.5, pitch=1.0):
        """u 0 dull .. 1 bright"""
        b = s.k[int(np.clip(u * len(s.k) + rng.integers(-3, 4), 0, len(s.k) - 1))][1]
        return b if pitch == 1 else np.interp(np.arange(0, len(b) - 1, pitch), np.arange(len(b)), b)
# --------------------------------------------------------------------------------------------------- my voice
class Voice:
    """the vowel of "awe" as I say it, taken apart once (pitch, colour, breath) and put together again at any pitch"""
    def __init__(s, fs=24000):
        import pyworld as pw; s.pw, s.fs = pw, fs; best = {}
        for kind, files in dict(aw=('0_*', '1_*'), ah=('2_*',), mm=('3_*',), oo=('4_*',)).items():
            for p in sum((glob.glob(os.path.join(H, 'voice', 'aw', f + '.wav')) for f in files), []):
                y, f = sf.read(p); y = y if f == fs else resample_poly(y, fs, f); y = y.astype(float); f0, t = pw.harvest(y, fs, f0_floor=70, f0_ceil=400, frame_period=5.0); f0 = pw.stonemask(y, f0, t, fs); sp = pw.cheaptrick(y, f0, t, fs); ap = pw.d4c(y, f0, t, fs); e = np.log(sp.sum(1) + 1e-12); L = 36
                for i in range(0, len(f0) - L, 4):
                    if (f0[i:i + L] > 0).all(): l = np.log(sp[i:i + L] + 1e-12); c = e[i:i + L].mean() - e.max() - 1.5 * l.std(0).mean() - .02 * f0[i:i + L].std(); (kind not in best or c > best[kind][0]) and best.__setitem__(kind, (c, sp[i:i + L].copy(), ap[i:i + L].copy(), os.path.basename(p), i, float(f0[i:i + L].mean())))
        s.v = {k: (b[1] / b[1].sum(1).mean(), b[2]) for k, b in best.items()}; print('NOTE vowels', {k: (b[3], b[4], round(b[5])) for k, b in best.items()}, flush=True)
    def _shift(s, sp, r):
        """the same throat, a little larger or smaller"""
        n = sp.shape[1]; x = np.arange(n); return np.stack([np.interp(np.clip(x / r, 0, n - 1), x, q) for q in np.log(sp + 1e-14)]).__iadd__(0) if r == 1 else np.exp(np.stack([np.interp(np.clip(x / r, 0, n - 1), x, q) for q in np.log(sp + 1e-14)]))
    def sing(s, notes, vowel='aw', vib=.22, port=.10, body=1.0, seed=0, breath=1.0, scoop=.6):
        """notes: [(start, pitch, length), ...] one breath, gliding from note to note -> mono at 48 kHz, beginning at the first note's start"""
        r = np.random.default_rng(seed); t0 = notes[0][0]; end = notes[-1][0] + notes[-1][2] - t0 + .25; n = int(end / .005); t = np.arange(n) * .005; m = np.full(n, float(P(notes[0][1]))); a = np.zeros(n)
        for k, (x, p, L) in enumerate(notes):
            x -= t0; i = int(x / .005); g = max(1, int(port / .005)); m[i:] = P(p); a[int(x / .005):int((x + L) / .005)] = 1
            if k: q = P(notes[k - 1][1]); u = np.linspace(0, 1, g); m[i:i + g] = (q + (P(p) - q) * (u * u * (3 - 2 * u)))[:len(m[i:i + g])]
            else: g = int(.10 / .005); m[i:i + g] -= scoop * np.linspace(1, 0, g) ** 2
        k = np.hanning(23); k /= k.sum(); a = np.convolve(a, k, 'same') ** .8; v = vib * np.sin(2 * np.pi * (5.1 + .3 * r.random()) * t + r.uniform(0, 6)) * np.clip((t - .25) / .5, 0, 1); w = np.convolve(r.normal(size=n + 80), np.ones(80) / 80, 'same')[:n] * .5; f0 = hz(m + v + w)
        sp, ap = s.v[vowel]; L = len(sp); i = np.abs((np.arange(n) * .55 + r.integers(0, L)).astype(int) % (2 * L - 2) - (L - 1)); S_ = s._shift(sp[i], body) if body != 1 else sp[i]; e = 1 + .06 * np.convolve(r.normal(size=n + 60), np.ones(60) / 60, 'same')[:n] * 7; y = s.pw.synthesize(f0.astype(float), np.ascontiguousarray(S_ * (e ** 2)[:, None]), np.ascontiguousarray(np.clip(ap[i] ** (1 / breath), 0, 1)), s.fs, 5.0)
        y = resample_poly(y, SR, s.fs); g = np.interp(np.arange(len(y)) / SR, t, a); y = y * g; return y / (np.abs(y).max() + 1e-9)
    def choir(s, notes, vowel='aw', voices=5, width=.9, seed=0, **k):
        """several of me, none exactly like the other"""
        o = None
        for j in range(voices):
            r = np.random.default_rng(seed * 100 + j); dt = r.uniform(0, .035); y = s.sing([(x + dt, P(p) + r.normal(0, .07), L) for x, p, L in notes], vowel, seed=seed * 100 + j, body=float(r.uniform(.92, 1.10)), **k); y = np.pad(y, (int(dt * SR), 0)); z = st(y, width * ((j + .5) / voices * 2 - 1)) / voices ** .6
            if o is None: o = z
            else: m = max(len(o), len(z)); o = np.pad(o, ((0, m - len(o)), (0, 0))); o[:len(z)] += z
        return o
    def tune(s, path, pitch, keep=.12, body=1.0, speed=1.0, reverse=False):
        """a spoken line laid on a note (keep: how much of its own melody is left); pitch None: as it was said"""
        y, f = sf.read(path); y = resample_poly(y, s.fs, f) if f != s.fs else y; y = y.astype(float); f0, t = s.pw.harvest(y, s.fs, f0_floor=70, f0_ceil=420, frame_period=5.0); sp = s.pw.cheaptrick(y, f0, t, s.fs); ap = s.pw.d4c(y, f0, t, s.fs); v = f0 > 0
        if pitch is not None and v.any(): med = np.median(f0[v]); f0[v] = hz(P(pitch) + keep * 12 * np.log2(f0[v] / med))
        if body != 1: sp = s._shift(sp, body)
        z = s.pw.synthesize(f0, np.ascontiguousarray(sp), np.ascontiguousarray(ap), s.fs, 5.0 / speed); z = resample_poly(z, SR, s.fs); z = z / (np.abs(z).max() + 1e-9); return z[::-1].copy() if reverse else z
