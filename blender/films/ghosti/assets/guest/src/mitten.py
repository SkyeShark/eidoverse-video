"""mitten.py: knits the left mitten, dresses it on the hand at rest -> data/mitten_rest.npz (cage corners, stitches, weights later)"""
import os, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import kgraph, ksolve as Q
from view import view, tri, sheet, capsule_mesh
REST = dict(f1=10, f2=14, t_out=0, t_in=0, t2=0)
def stiff(K, st=(.55, .75, .10), co=(.22, .30, .06)): return np.array(st)[K], np.array(co)[K]
def dress(k, pose, X=None, its=1500, grow=600, s0=.25, props=None, pk=None, off=1.7, poff=1.3, **kw):
    A = k if isinstance(k, dict) else k.arrays(); X = (A['P'] if X is None else X).copy(); V = np.zeros_like(X); w = np.ones(len(X)); kst, kco = stiff(A['K'])
    props = np.zeros((0, 8)) if props is None else np.asarray(props, float); pk = np.zeros(len(props), np.int64) if pk is None else np.asarray(pk, np.int64)
    pin = kw.get('pin'); 
    if pin is not None: w[pin] = 0
    return Q.solve(X, V, w, A['E'].astype(np.int64), A['L'], kst, kco, A['B'].astype(np.int64), A['BL'], kw.get('kb', .16), Q.capsules(pose), 7.0, s0, 1.0, grow, off, props, pk, poff, kw.get('floor', -1e9), its, kw.get('damp', .90), 0.0, kw.get('fr', .3), *kw.get('grid', (np.zeros((1, 1, 1), np.float32), np.eye(4)[:3], np.zeros(3), 1.0)), kw.get('rep', np.zeros((0, 2), np.int64)))
def colours(k, F2S):
    c = np.array([s['col'] for s in k.S] + [1] * 64); pal = np.array([(.80, .74, .62), (.10, .095, .10)]); return pal[c[np.minimum(F2S, len(c) - 1)]]
if __name__ == '__main__':
    k = kgraph.mitten(); A = k.arrays(); T, I = tri(k.F); C = colours(k, I); t = time.time(); X = dress(k, REST); print('solved', round(time.time() - t, 1), 's'); d = np.linalg.norm(X[A['E'][:, 0]] - X[A['E'][:, 1]], axis=1) / A['L']
    for q in (0, 1): m = A['K'] == q; print(('along', 'up')[q], np.percentile(d[m], [1, 25, 50, 75, 99]).round(2))
    np.savez(os.path.join(G, 'data', 'mitten_rest.npz'), X=X); c = X.mean(0); ims = []
    for e in ((0, 0, 1), (.0, .0, -1), (1, .1, .15), (.6, .5, .6), (.7, .2, -.7), (0, 1, .05)):
        ims.append(view([(X, T, C)], c + np.array(e) / np.linalg.norm(e) * 620, c, 60, (640, 640), up=(0, 1, 0) if abs(e[1]) < .9 else (0, 0, 1), light=(.4, .5, .8 if e[2] >= 0 else -.8)))
    sheet(ims, os.path.join(G, 'tmp', 'mitten_rest.jpg'), 3)
