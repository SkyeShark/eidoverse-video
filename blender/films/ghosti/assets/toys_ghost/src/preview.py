"""python preview.py 1|2 [every] [t0 t1]  a flat contact sheet of a scene from its simulation, with stand-in blocks for the machine and the letters"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pre, cloth as C, moves as M, machine as K
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def box(a, b):
    a, b = np.array(a, float) * .001, np.array(b, float) * .001; v = np.array([[(a, b)[i][0], (a, b)[j][1], (a, b)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]); q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return v, np.array([(f[0], f[1], f[2]) for f in q] + [(f[0], f[2], f[3]) for f in q])
def prism(w, h, d): v = np.array([(-w, -d, 0), (w, -d, 0), (0, -d, h), (-w, d, 0), (w, d, 0), (0, d, h)]) * .001; return v, np.array([(0, 1, 2), (3, 5, 4), (0, 3, 4), (0, 4, 1), (1, 4, 5), (1, 5, 2), (2, 5, 3), (2, 3, 0)])
def cone(l, r, n=8): a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = np.concatenate([np.stack([np.zeros(n), r * np.cos(a), r * np.sin(a)], 1), [(-l, 0, 0)]]) * .001; return v, np.array([(k, (k + 1) % n, n) for k in range(n)])
ST, RED, CON, WIN = (.09, .095, .11), (.55, .06, .03), (.40, .39, .37), (.55, .75, .95)
def standins():
    p = {}; w, d = K.W2, K.D2
    for b in range(4):
        z0, z1 = K.ZB[b], K.ZB[b + 1]; p[f'block{b + 1}_L'] = [(*box((-w, -d, z0 + .4), (-.2, d, z1 - .4)), ST)]; p[f'block{b + 1}_R'] = [(*box((.2, -d, z0 + .4), (w, d, z1 - .4)), ST)]
    p['block1_L'].append((*box((-23, -d - .5, 3), (-7, -d + 1, 30)), (.02, .02, .025))); p['block2_R'].append((*box((8, -d - 3, 44), (20, -d + 1, 56)), RED, 1.0))
    for s, xs in (('L', (-20, -9)), ('R', (3, 14))): [p[f'block4_{s}'].append((*box((x, -d - .5, 103), (x + 6, -d + 1, 116)), WIN, 1.0)) for x in xs]
    p['roof_L'] = [(*box((-w - 1.5, -d - 1.5, 125), (-.2, d + 1.5, 128)), ST)]; p['roof_R'] = [(*box((.2, -d - 1.5, 125), (w + 1.5, d + 1.5, 128)), ST)]; p['chimney'] = [(*box((8, -6, 124), (20, 6, 158)), ST)]
    p['slab_L'] = [(*box((-10, -d + 1, 1), (.4, d - 1, 124)), CON)]; p['slab_R'] = [(*box((-.4, -d + 1, 1), (10, d - 1, 124)), CON)]
    for k in range(6): v, t = cone(52, 5.0); p[f'spike{k + 1}'] = [(v, t, RED)]
    hl = K.ZS + np.tan(np.radians(K.TILT)) * 100 - 27.2; hr = K.ZS - np.tan(np.radians(K.TILT)) * 100 - 27.2
    p['leg_L'] = [(*box((-2.5, -24, -hl - 1), (0, -14, 0)), ST), (*box((-2.5, 14, -hl - 1), (0, 24, 0)), ST)]; p['leg_R'] = [(*box((0, -24, -hr), (2.5, -14, 0)), ST), (*box((0, 14, -hr), (2.5, 24, 0)), ST)]
    for k in range(3): p[f'wedge{k + 1}'] = [(*prism(K.WB, K.WH, K.D2 - 1), RED)]
    return p
_FT = {}
def face_tris(n, side=.132):
    """the triangles of the crown and the face: the only ones an eye can lie on"""
    if n not in _FT: T = pre.grid_tris(n); u = (np.arange(n) / (n - 1) - .5) * side; c = np.stack([u[T // n].mean(1), u[T % n].mean(1)], 1); fr = -(c[:, 0] + c[:, 1]) / np.sqrt(2); _FT[n] = T[(np.hypot(*c.T) < .056) & (fr > -.004)]
    return _FT[n]
def ray_grid(X, n, o, d):
    """where rays from o along d (m, 3) meet the cloth: nearest hit, as points and normals"""
    T = face_tris(n); a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; e1, e2 = b - a, c - a; out = np.full((len(d), 3), np.nan); nn = np.zeros((len(d), 3))
    for k, q in enumerate(d):
        p = np.cross(q, e2); det = (e1 * p).sum(1); s = o - a; u = (s * p).sum(1) / (det + 1e-18); r = np.cross(s, e1); v = (r @ q) / (det + 1e-18); t = (e2 * r).sum(1) / (det + 1e-18); m = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > .008)
        if m.any(): i = np.argmin(np.where(m, t, 9)); out[k] = o + q * t[i]; w = np.cross(e1[i], e2[i]); w /= np.linalg.norm(w); nn[k] = w * np.sign(w @ q)
    return out, nn
def eyes(X, n, P, F, m=16):
    """two dark ovals lying on the cloth"""
    ex, ey, bl, wide, smile, tilt, yaw = F; o = C.from_core(np.array([[0, 0, C.ZH]]), P)[0]; parts = []; Rm = P[3:12].reshape(3, 3)
    for s in (-1, 1):
        a = np.linspace(0, 2 * np.pi, m, endpoint=False); hw, hh = 7.0 * (1 + .12 * wide), 11.5 * (1 + .18 * wide) * (1 - .86 * min(1, max(0, bl))); u, v = np.concatenate([[0], hw * np.cos(a)]), np.concatenate([[0], hh * np.sin(a)]); tl = np.radians(-tilt); u, v = u * np.cos(tl) - v * np.sin(tl), u * np.sin(tl) + v * np.cos(tl); az, el = np.radians(s * 20 + ex + u), np.radians(5 + ey + v + s * (-tilt) * .35); d = np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], 1) * [P[12], P[13], P[14]]; d = d @ Rm.T; d /= np.linalg.norm(d, axis=1, keepdims=True); p, nr = ray_grid(X, n, o, d); ok = np.isfinite(p).all(1)
        if not ok.all():
            if not ok.any(): continue
            p[~ok] = p[ok].mean(0)
        parts.append((p + nr * .0007, np.array([(0, k + 1, (k + 1) % m + 1) for k in range(m)]), (.012, .011, .012)))
    return parts
_REAL = None
def real():
    """the modelled machine, in flat colours"""
    global _REAL
    if _REAL is None:
        import machine_mesh as MM; col = dict(steel=(.13, .14, .16), enamel=(.60, .06, .03), bare=(.5, .5, .5), concrete=(.40, .39, .37), void=(.01, .01, .012), lampglass=(.8, .05, .02), **{f'enamel{k}': (.60, .06, .03) for k in (1, 2, 3)}); col.update({f'glass{k}': (.55, .75, .95) for k in range(4)}); _REAL = {}
        for k, p in MM.parts().items():
            V, N, F, UV, Ms = p.get(); m = np.array(Ms); _REAL[k] = [(V * .001, np.concatenate([F[m == q][:, [0, 1, 2]], F[(m == q) & (F[:, 2] != F[:, 3])][:, [0, 2, 3]]]), col[q], 1. if q[:5] in ('lampg', 'glass') else 0.) for q in dict.fromkeys(Ms)]
    return _REAL
def table(z=0.0, s=.40, n=40): g = np.linspace(-s, s, n + 1); a, b = np.meshgrid(g, np.linspace(-.35, 1.4, n + 1), indexing='ij'); return np.stack([a.ravel(), b.ravel(), np.full(a.size, z)], 1), pre.grid_tris(n + 1), (.30, .17, .08)
def main(scene, every=3, t0=None, t1=None, cam=None, out=None, cols=6, w=400, W=960, H=540, lay=True, sim=None):
    D = np.load(sim or os.path.join(ROOT, 'sim', f's{scene}.npz')); X, P, F, fr, n = D['X'], D['P'], D['F'], D['frames'], int(D['n']); T = pre.grid_tris(n); ims = []; sp = real() if scene == 1 else None
    for k, f in enumerate(fr):
        t = (f - 1) / 24
        if (f - 1) % every or t < (t0 or -1) - 1e-6 or t > (t1 or 1e9) + 1e-6: continue
        parts = [(X[k].astype(float), T, (.85, .80, .70))] + eyes(X[k].astype(float), n, P[k], F[k])
        if scene == 1:
            for name, (Mx, shown) in K.pose(t).items():
                if shown and name in sp: parts += [(q[0] @ Mx[:3, :3].T + Mx[:3, 3], *q[1:]) for q in sp[name]]
            parts.append(table()); import cams; q = cams.shot_at(int(f)); c = cam or (q.pos(t), q.at(t), q.l)
        else:
            import title_mesh as TM; parts += stage2(t); q = TM.shots()[0]; c = cam or (q.pos(t), q.at(t), q.l)
        ims.append(pre.shot(parts, pre.look(*c[:2]), c[2], label=f'{t:.3f}', W=W, H=H, L=(-.45, -.45, .77) if scene == 1 else (-.35, -.93, .25)))
    if not lay: return ims
    pre.sheet(ims, out or os.path.join(ROOT, 'tmp', f'scene{scene}.jpg'), cols, w)
_S2 = None
def stage2(t):
    global _S2
    import title_mesh as TM
    tr = lambda F: np.concatenate([F[:, [0, 1, 2]], F[F[:, 2] != F[:, 3]][:, [0, 2, 3]]])
    if _S2 is None:
        gx, gy = np.linspace(-.748, .125, 170), np.linspace(-.19, .17, 60); A, B = np.meshgrid(gx, gy, indexing='ij'); Z = M.seat_z(A, B); i, j = np.meshgrid(np.arange(169), np.arange(59), indexing='ij'); k = (i * 60 + j).ravel(); lo = M.LIFT * 1000; seat = (np.stack([A, B, Z], -1).reshape(-1, 3), np.concatenate([np.stack([k, k + 60, k + 61], 1), np.stack([k, k + 61, k + 1], 1)]), (.30, .18, .09)); _S2 = dict(fix=[seat, (*box((-750, -192, 396 - lo), (125, -188, 441 - lo)), (.26, .15, .07)), (*box((-752, -190, 396 - lo), (-748, 170, 443 - lo)), (.22, .13, .06))])
        Q = np.load(os.path.join(ROOT, 'sim', 'beam.npz')); _S2['fix'] += [(Q[k], Q[k[:-2] + '|T'], (.45, .28, .13) if k.startswith('tb_') else (.16, .09, .05)) for k in Q.files if k.endswith('|V')]
        V, N, F, UV, Ms = TM.snow().get(); _S2['fix'].append((V * .001, tr(F), (.75, .80, .88))); V, N, F, UV, Ms = TM.star(.2).get(); _S2['star'] = (V * .001, tr(F))
    out = list(_S2['fix'])
    if t > 259.2: m = TM.star_matrix(t); out.append((_S2['star'][0] @ m[:3, :3].T + m[:3, 3], _S2['star'][1], (.62, .74, .85)))
    return out
if __name__ == '__main__':
    a = sys.argv[1:]; main(int(a[0]), int(a[1]) if len(a) > 1 else 3, float(a[2]) if len(a) > 2 else None, float(a[3]) if len(a) > 3 else None)
