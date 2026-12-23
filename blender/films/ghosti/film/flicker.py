"""flicker.py <shot> [f0 f1]: what trembles from one finished frame to the next although nothing there moves?
second difference over three neighbouring frames, blurred a little (grain does not count, patches do); prints the worst frames and lays the worst places out -> looks/flat/flick_<shot>.jpg"""
import cv2, glob, os, sys, numpy as np
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); shot = sys.argv[1]; F = sorted(glob.glob(os.path.join(G, 'out', 'shots', shot, 'f_?????.jpg'))); num = lambda p: int(os.path.basename(p)[2:7])
if len(sys.argv) > 3: a, b = int(sys.argv[2]), int(sys.argv[3]); F = [p for p in F if a <= num(p) <= b]
rd = lambda p: cv2.GaussianBlur(cv2.resize(cv2.imread(p), (960, 540), interpolation=cv2.INTER_AREA), (0, 0), 1.6).astype(np.float32); P = [None, None]; out = []; worst = np.zeros((540, 960), np.float32); tot = np.zeros((540, 960), np.float32); n = 0
A = rd(F[0]); B = rd(F[1]) if len(F) > 1 else A
for i in range(2, len(F)):
    C = rd(F[i])
    if num(F[i]) - num(F[i - 2]) == 2:
        d2 = np.abs(A - 2 * B + C).max(-1) / 2; mv = np.abs(C - A).max(-1); d = np.where(mv < d2 * 1.2 + 1.0, d2, 0)                      # it came back to where it was: a tremble, not a movement
        if (np.abs(A - B).mean() < 12) and (np.abs(B - C).mean() < 12): out.append((float((d > 2.5).mean() * 100), float(np.percentile(d, 99.9)), num(F[i - 1]))); worst = np.maximum(worst, d); tot += d; n += 1
    A, B = B, C
if not out: print(shot, 'too few frames'); sys.exit()
o = np.array(out); print(f'{shot}: {len(F)} frames, trembling area mean {o[:, 0].mean():.3f} % worst {o[:, 0].max():.2f} % (frame {int(o[o[:, 0].argmax(), 2])}), 99.9th percentile {np.median(o[:, 1]):.1f} / {o[:, 1].max():.1f} of 255; loudest frames', [int(x) for x in o[np.argsort(-o[:, 0])[:6], 2]])
heat = lambda m, s: cv2.applyColorMap(np.clip(m * s, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO); mid = cv2.resize(cv2.imread(F[len(F) // 2]), (960, 540)); cv2.imwrite(os.path.join(G, 'looks', 'flat', f'flick_{shot}.jpg'), np.hstack([mid, heat(tot / n, 60), heat(worst, 12)]))
