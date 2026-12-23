"""find the phrases of a robin's song in a recording: band energy and pitch, then phrases, then notes"""
import sys, wave, numpy as np
def load(p):
    w = wave.open(p); n = w.getnframes(); x = np.frombuffer(w.readframes(n), np.int16).astype(np.float64) / 32768; return x.reshape(-1, w.getnchannels()).mean(1), w.getframerate()
def track(x, sr, hop=.004, win=.0116, lo=1800, hi=9500):
    N = int(win * sr); H = int(hop * sr); w = np.hanning(N); F = 1024 if N <= 1024 else 2048; k = (len(x) - N) // H; ix = np.arange(N)[None] + H * np.arange(k)[:, None]
    out_e, out_f, out_t = [], [], []
    fr = np.fft.rfftfreq(F, 1 / sr); b = (fr >= lo) & (fr <= hi)
    for q in np.array_split(ix, max(1, k // 4000)):
        S = np.abs(np.fft.rfft(x[q] * w, F, axis=1))[:, b]; pk = S.argmax(1); out_e.append(S.max(1)); out_f.append(fr[b][pk]); out_t.append(S.max(1) / (np.median(S, axis=1) + 1e-9))
    e, f, c = map(np.concatenate, (out_e, out_f, out_t)); return np.arange(k) * H / sr, e, f, c
def phrases(t, e, c, gap=.42, thr=None):
    L = 20 * np.log10(e + 1e-7); nf = np.percentile(L, 25); thr = thr or max(nf + 14, np.percentile(L, 97) - 26); on = (L > thr) & (c > 8)
    k = np.nonzero(on)[0]; 
    if len(k) == 0: return [], thr
    s = np.split(k, np.nonzero(np.diff(k) > gap / (t[1] - t[0]))[0] + 1); return [(t[q[0]], t[q[-1]], len(q) / (q[-1] - q[0] + 1), L[q].max()) for q in s if len(q) > 25], thr
if __name__ == '__main__':
    for p in sys.argv[1:]:
        x, sr = load(p); t, e, f, c = track(x, sr); P, th = phrases(t, e, c); L = 20 * np.log10(e + 1e-7); print(p, f'{len(x) / sr:.1f}s floor {np.percentile(L, 25):.0f} thr {th:.0f} dB, {len(P)} phrases')
        for a, b, d, m in P: print(f'   {a:7.2f} - {b:7.2f}  {b - a:5.2f}s  fill {d:.2f}  peak {m:.0f} dB  snr {m - np.percentile(L, 25):.0f}')
