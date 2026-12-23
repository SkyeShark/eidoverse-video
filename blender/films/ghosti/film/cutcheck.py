"""cutcheck.py: does the first or the last picture beside a cut differ from its neighbour more than the shot's own movement explains? (a shutter that was open across the cut) -> one line per suspicious picture"""
import cv2, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); sys.path.insert(0, H); import make as B
cv2.setNumThreads(4); INNER = dict(wake=[193], letter=[504], shelf=[920], lens=[1045], both=[1545], plane=[2113, 2161], chip=[1312], benches=[1728])
def pic(s, f):
    p = os.path.join(G, 'out', 'shots', s, f'f_{f:05d}.jpg'); x = cv2.imread(p); return None if x is None else cv2.GaussianBlur(cv2.resize(x, (480, 270), interpolation=cv2.INTER_AREA), (0, 0), 2).astype(np.float32)
d = lambda a, b: (float(np.abs(a - b).mean()), float(cv2.blur(np.abs(a - b).mean(-1), (31, 31)).max()))
bad = 0
for s, (a, b) in sorted(B.FILMED.items(), key=lambda q: q[1]):
    starts = [a] + INNER.get(s, []); ends = [k - 1 for k in INNER.get(s, [])] + [b]
    for f, k in [(f, 1) for f in starts] + [(f, -1) for f in ends]:
        P = [pic(s, f + k * i) for i in range(4)]
        if any(p is None for p in P): print(s, f, 'missing'); continue
        m, p = d(P[0], P[1]); m1, p1 = d(P[1], P[2]); m2, p2 = d(P[2], P[3]); w, wp = max(m1, m2), max(p1, p2)
        if m > 1.7 * w + .8 or p > 1.8 * wp + 6: bad += 1; print(f'{s:9s} {"first" if k == 1 else "last "} {f}: step {m:.1f} (then {m1:.1f}, {m2:.1f}), worst patch {p:.0f} (then {p1:.0f}, {p2:.0f}); brightness {P[0].mean():.0f} / {P[1].mean():.0f}')
print('suspicious:', bad)
