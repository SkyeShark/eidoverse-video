"""System Python: where the film's cameras stand and look (from the flat previews' files, which hold every camera), and the window of directions each shot needs"""
import os, sys, json, math, glob, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); G = os.path.dirname(os.path.dirname(ROOT))
def cams(shot):
    out = []
    for p in sorted(glob.glob(os.path.join(G, 'looks', 'flat', shot + '_[0-9].npz'))):
        d = np.load(p); fr = d['frames']; W, H = d['res']
        for f, c in zip(fr, d['cams']): M = np.linalg.inv(c[:16].reshape(4, 4).astype(float)); out.append((int(f), M[:3, 3], M[:3, :3], float(c[16]) / W * 36, W / H))
    return out
def window(shot):
    C = cams(shot); az, el, P = [], [], []
    for f, p, R, lens, asp in C:
        x = np.linspace(-1, 1, 21) * 18 / lens; y = np.linspace(-1, 1, 21) * 18 / lens / asp; X, Y = np.meshgrid(x, y); d = X[..., None] * R[:, 0] + Y[..., None] * R[:, 1] - R[:, 2]; d /= np.linalg.norm(d, axis=-1, keepdims=True); f0 = -R[:, 2]; mid = math.degrees(math.atan2(f0[0], -f0[1])); a = np.degrees(np.arctan2(d[..., 0], -d[..., 1])); a = mid + (a - mid + 180) % 360 - 180; az.append((a.min(), a.max())); el.append(np.degrees(np.arcsin(d[..., 2])).ravel()); P.append(p)
    P = np.array(P); e = np.concatenate(el); return dict(frames=(C[0][0], C[-1][0]), lens=(C[0][3], C[-1][3]), p0=P[0].round(2).tolist(), p1=P[-1].round(2).tolist(), az=(min(a for a, _ in az), max(b for _, b in az)), el=(float(e.min()), float(e.max())))
if __name__ == '__main__':
    for s in ('door', 'gate', 'ridge', 'setdown', 'alone', 'snowface', 'stories', 'wheel', 'blue', 'sing', 'pulls', 'steps', 'room', 'tea', 'hold', 'sun', 'title'):
        try: w = window(s); print('%-9s' % s, w['frames'], 'lens %.0f' % w['lens'][0], 'from', w['p0'], 'to', w['p1'], 'az %.1f..%.1f' % w['az'], 'el %.1f..%.1f' % w['el'])
        except Exception as e: print(s, 'no camera file', e)
