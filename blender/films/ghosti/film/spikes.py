"""spikes.py [shots...]: does anything jump from one finished frame to the next? For every shot: how much each frame differs from the one before (whole picture, and the worst patch of 60 x 60 pixels),
and the frames where that is far above what comes before and after. Cuts inside a shot (camera changes) and shots on threes are known and left out."""
import cv2, glob, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); sys.path.insert(0, H); import make as B
num = lambda p: int(os.path.basename(p)[2:7])
for k in sys.argv[1:] or B.ORDER:
    F = sorted(glob.glob(os.path.join(G, 'out', 'shots', k, 'f_?????.jpg')))
    if len(F) < 8: print(f'{k:9s} {len(F)} frames, not yet'); continue
    P, D, W, N = None, [], [], []
    for p in F:
        a = cv2.resize(cv2.imread(p), (480, 270), interpolation=cv2.INTER_AREA).astype(np.float32)
        if P is not None and num(p) == last + 1: d = np.abs(a - P).mean(-1); D.append(d.mean()); W.append(cv2.blur(d, (15, 15)).max()); N.append(num(p))
        P, last = a, num(p)
    D, W, N = np.array(D), np.array(W), np.array(N); out = []
    for i in range(len(D)):
        lo, hi = max(0, i - 6), min(len(D), i + 7); near = np.r_[D[lo:i], D[i + 1:hi]]; nw = np.r_[W[lo:i], W[i + 1:hi]]; m, w = np.percentile(near, 75) if len(near) else 0, np.percentile(nw, 75) if len(nw) else 0
        if (D[i] > 3.0 * m + .8) or (W[i] > 3.2 * w + 9): out.append((int(N[i]), round(float(D[i]), 1), round(float(m), 1), round(float(W[i])), round(float(w))))
    gaps = [num(b) for a, b in zip(F, F[1:]) if num(b) != num(a) + 1]
    print(f'{k:9s} {len(F)} of {B.FILMED[k][1] - B.FILMED[k][0] + 1} frames, mean change {D.mean():.2f}; jumps (frame, change, around it, worst patch, around it): {out[:9]}' + (f'; gaps before {gaps[:6]}' if gaps else ''))
