"""my own hands on the cup, close, from their eyes and from three sides: python mine.py frames.. (from looks/flat/tea_0.npz)"""
from holds import *
import act as A
Z = np.load(os.path.join(GUEST, '..', '..', 'looks', 'flat', 'tea_0.npz')); o = dict(np.load(FPV + '/data/act.npz')); fr = [int(a) for a in sys.argv[1:] if a.isdigit()]; ims = []
for f in fr:
    i = int(np.abs(Z['frames'] - f).argmin()); f = int(Z['frames'][i]); v, t, c = Z[f'v{i}'].astype(float), Z[f't{i}'], Z[f'c{i}'].astype(float) / 60; k = o['K'][f - A.PRE][:3, 3] + (0, 0, .035); b = v[t].mean(1); keep = (np.linalg.norm(b - k, axis=1) < .30); cup_ = ((c[:, :3] * 60).round() == (42, 32, 20)).all(1); t, c = t[keep], c[keep]; col = np.where(cup_[keep][:, None], (.62, .50, .34), (.74, .73, .71)); q = f - A.PRE; e = o['eye'][q]
    dk = (np.abs(c[:, :3] * 60 - (37, 14, 8)).max(1) < 1.5); col[dk] = (.80, .79, .77)
    for eye, at, ln, up in ((e, k, 95, (0, 0, 1)), (k + (0, -.42, .10), k, 60, (0, 0, 1)), (k + (.30, -.12, .34), k, 60, (0, 0, 1)), (k + (-.12, -.30, -.30), k, 60, (0, 0, 1))): ims.append(pv.label(pv.shot([(v, t, col)], eye, at, ln, (480, 400), up=up), f))
pv.sheet(ims, FPV + '/tmp/mine.jpg', 4)
