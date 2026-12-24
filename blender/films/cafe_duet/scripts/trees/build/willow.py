"""System Python: two weeping willows for the shore, after photographs from lakes in Hangzhou, Beijing and Jinan: 0 leans out over the water (the valley side, -Y), 1 broad with two stems. Trunk and limbs drawn by hand, feeders by SeedThree's dials, curtains of whips that hang by their own weight and end at uneven heights.
willow.py [0 1]  ->  data/tree_willow_<i>_<level>.npz"""
from kit import *
import fine
W_, H_ = fine.CUR_W, fine.CUR_H
TREES = [
 dict(trunk=[(0, .66, -.88), (0, 0, 0), (.08, -.22, 1.2), (-.05, -.62, 2.5), (.03, -.95, 3.3)], r=(.27, .19), floor=(.45, 2.1), limbs=[(.78, 172, 6.6, (77, 73, 50, -8), .135), (.98, -4, 6.0, (58, 46, 26, -28), .135), (1., 34, 5.5, (66, 52, 22, -38), .108), (.92, -46, 5.5, (60, 50, 20, -40), .108), (.86, 96, 5.1, (60, 52, 20, -38), .098), (.88, -108, 5.0, (62, 52, 22, -38), .095), (.95, 140, 5.4, (70, 60, 28, -34), .098), (.97, -150, 5.3, (70, 60, 28, -34), .095), (1., 8, 6.8, (79, 73, 48, -14), .112),
   (1., -72, 5.8, (78, 66, 34, -30), .095), (1., 74, 5.8, (78, 66, 34, -30), .095), (1., -168, 6.7, (85, 80, 58, -6), .105), (1., 62, 6.1, (83, 75, 50, -12), .090), (1., -38, 6.3, (83, 75, 50, -12), .092), (.93, 18, 4.6, (44, 34, 8, -45), .085)], roots=[(-30, .5, 1.2), (40, .5, 1.2), (110, .5, 1.0), (-110, .5, 1.0), (180, .45, 1.0)]),
 dict(trunk=[(0, .62, -.88), (0, 0, 0), (-.06, .05, 1.0), (.05, .02, 1.9), (.02, -.03, 2.6)], r=(.33, .27), floor=(.7, 2.7), limbs=[(.96, 80, 7.2, (70, 68, 54, 4), .165), (.98, -96, 7.4, (68, 68, 56, 4), .170), (.93, 6, 6.0, (52, 48, 24, -32), .125), (.90, 178, 6.0, (54, 48, 24, -32), .122), (.95, 44, 6.0, (62, 54, 28, -28), .112), (.95, -48, 6.0, (62, 54, 28, -28), .112), (.93, 132, 5.8, (62, 54, 28, -28), .110), (.93, -138, 5.8, (62, 54, 28, -28), .110), (.86, 88, 5.6, (36, 42, 16, -34), .110), (.86, -88, 5.6, (36, 42, 16, -34), .110), (1., 20, 7.0, (82, 75, 52, -8), .115), (1., -160, 7.0, (82, 75, 52, -8), .115),
   (1., 112, 6.8, (84, 77, 54, -6), .105), (1., -60, 6.9, (84, 77, 54, -6), .105), (1., 60, 6.4, (76, 66, 38, -20), .098), (1., -120, 6.4, (76, 66, 38, -20), .098)], roots=[(0, .55, 1.3), (62, .5, 1.2), (125, .5, 1.1), (-60, .55, 1.3), (-128, .5, 1.1), (180, .45, 1.0)])]
LEVELS = (dict(step=.20, trunk=22, root=8, limb=(10, 8), side=(4, 4), fine=(3, 2), gap=.30, wide=1.0, sub=3, top=.21), dict(step=.32, trunk=14, root=5, limb=(7, 5), side=(3, 3), fine=(3, 2), gap=.42, wide=1.35, sub=2, top=.34), dict(step=.5, trunk=9, root=4, limb=(5, 4), side=(3, 2), fine=None, gap=.52, wide=2.05, sub=1, top=.62))
HABIT = dict(levels=4, scale=1, scaleV=0, branches=[0, 0, 1, 1], branchSpacing=[0, 0, .40, .24], branchMin=[0, 0, 5, 3], branchMax=[0, 0, 18, 9], length=[1, 1, .36, .44], lengthV=[0, 0, .08, .12], lengthMin=[0, 0, .7, .35], lengthMax=[None, None, 2.1, .95], lengthScaleBase=[1, 1, .8, 1], lengthScaleTip=[1, 1, .62, .8], downAngle=[0, 0, 48, 52], downAngleV=[0, 0, 14, 16], rotate=[0, 0, 137, 137], rotateV=[0, 0, 30, 30], branchStart=[0, 0, .30, .14], branchEnd=[1, 1, .98, .97], branchJitter=[0, 0, .02, .03], curve=[0, 0, 0, 0], curveBack=[0, 0, 0, 0], curveV=[0, 0, 60, 40], curveRes=[4, 8, 7, 4], attractionUp=-.95, attractionUpMinLevel=2, ratioPower=1.05, flare=0, taper=[1, 1, .9, 1], radialSegments=[20, 10, 4, 3])
def hang(L, R, p, d, end, sub, wide, tone):
    """one ribbon of whips: it leaves along the twig and falls; its lowest piece is a tip, above it middle pieces, joined where the whips cross the edge"""
    h = nrm(np.array([d[0], d[1], 0]) + 1e-6); reach = R.uniform(.18, .55); drop = p[2] - end
    if drop < .7: return False
    n = 60; t = np.linspace(0, 1, n); a = R.normal() * .05, R.normal() * .05; Q = p + np.stack([h[0] * reach * (1 - np.exp(-t * 6)) + a[0] * np.sin(t * 4), h[1] * reach * (1 - np.exp(-t * 6)) + a[1] * np.sin(t * 5), .10 * np.sin(np.pi * np.clip(t * 5, 0, 1)) - drop * t ** 1.05], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; ln = s[-1]; at = lambda x: np.stack([np.interp(x, ln - s[::-1], Q[::-1, i]) for i in range(3)], -1)          # x = way up from the lowest end
    yaw = R.uniform(-1.1, 1.1); side = np.array([-h[1] * math.cos(yaw) - h[0] * math.sin(yaw), h[0] * math.cos(yaw) - h[1] * math.sin(yaw), 0]); face = np.array([side[1], -side[0], .25]); m = int(math.ceil(ln / H_)); flip = R.rand() < .5; pg = L.page
    for j in range(m):
        part = 'tip%d' % R.randint(2) if j == 0 else 'mid%d' % R.randint(2); c = pg.parts[part]['face']; X, Y, W, H = c['at']; x0, x1, y0, y1 = c['win']; k = max(1, sub - 1) if (j + 2) * H_ <= ln else sub if (j + 1) * H_ <= ln else max(1, int(round(sub * (ln - j * H_) / H_))); u = np.linspace(j * H_, min((j + 1) * H_, ln), k + 1); P = at(u); v, tt = [], []
        for q, x in zip(P, u):
            z = -H_ + (x - j * H_); sway = side + face * .10 * math.sin(x * 2.3 + yaw)
            for e in (-1, 1): v.append(q + sway * e * W_ / 2 * wide); y = e * W_ / 2 * (-1 if flip else 1); tt.append(((X + (y - x0) / (x1 - x0) * W) / pg.size, (Y + (z - y0) / (y1 - y0) * H) / pg.size))
        f = np.concatenate([[(2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2)] for i in range(k)]); o = L.o; o['V'].append(np.array(v)); o['F'].append(f + L.n); o['UV'].append(np.array(tt)); o['N'].append(np.tile(nrm(face), (len(v), 1))); o['own'].append(np.full(len(v), L.k)); o['tone'].append(np.full(len(v), tone)); L.n += len(v); L.k += 1
    return True
BOUGHS = (110, 115)                                                                      # where in its row of random numbers each tree's boughs begin
def grow(i, page):
    D = TREES[i]
    for level, q_ in enumerate(LEVELS):
        R = np.random.RandomState(300 + i); b = Bark(1.6); P = spline(D['trunk'], q_['step']); n = len(P); s = np.linspace(0, 1, n); r0, r1 = D['r']; foot = np.argmin(np.abs(P[:, 2])) / (n - 1); u = np.clip((s - foot) / (1 - foot), 0, 1); r = (r1 + (r0 - r1) * (1 - u) ** 1.1) * (1 + .04 * rough(n, R, 2.4)); r = r * under(s, foot); r[-1] *= .55; fl = flare([(a, .45 * k) for a, k, _ in D['roots']], r0, .55)
        def shape(P_, X, Y, th): k = fl(P_, X, Y, th); g = np.stack([rough(len(th) - 1, R, 2.6) for _ in range(6)]); q = np.linspace(0, 5.001, len(P_)); j = np.minimum(q.astype(int), 4); f = (q - j)[:, None]; m = g[j] * (1 - f) + g[j + 1] * f; k[:, :-1] *= 1 + .06 * m; return k
        b.tube(P, r, q_['trunk'], shape=shape, cap=True); V0, N0 = b.o['V'][0].copy(), b.o['N'][0].copy(); kids = []; drawn = [dict(points=st(P[P[:, 2] > -.02]).tolist(), radii=r[P[:, 2] > -.02].tolist(), level=0, grow=False)]; base = point_on(P, foot)
        kids += rooted(b, D['roots'], base, r0, q_['step'], q_['root'], (.45, .10))
        R = np.random.RandomState(300 + i); R.normal(size=BOUGHS[i]); Pf = spline(D['trunk'], LEVELS[0]['step']); ff = np.argmin(np.abs(Pf[:, 2])) / (len(Pf) - 1)                          # the same boughs at every level
        for t, az, ln, el, rad in D['limbs']: q = limb(point_on(Pf, ff + t * (1 - ff) * .995), ln, az, el, R, bend=R.normal() * 16, kink=13, step=LEVELS[0]['step'] * 1.15, wave=2.6); m = len(q); w = np.linspace(0, 1, m); rr = rad * (1 - .95 * w ** .8) * (1 + .05 * rough(m, R, 2)); drawn.append(dict(points=st(q).tolist(), radii=rr.tolist(), level=1, parent=0)); q = even(q, q_['step'] * 1.15); g = np.interp(np.linspace(0, 1, len(q)), w, rr); g[0] *= 1.4; kids.append(b.tube(q, g, q_['limb'][0 if rad > .1 else 1]))
        S = generate_skeleton(dict(HABIT, drawn=drawn), tree_rng('Weeping Willow', 5 + i))['stems']; pt = lambda s: bl(np.array([(p.x, p.y, p.z) for p in s['points']])); pos, fwd, tops = [], [], []
        for s_ in S:
            if s_['level'] < 1: continue
            q = pt(s_); rr = np.maximum(np.array(s_['radii']), .003); c = q_['side'] if s_['level'] == 2 else q_['fine'] if s_['level'] == 3 else None
            if c: k = np.unique(np.linspace(0, len(q) - 1, c[1]).round().astype(int)); b.tube(q[k], rr[k], c[0], sink=.01)
            if s_['level'] == 3 and q_['fine'] is None: q = np.stack([q[0], q[0] + (q[1] - q[0]) * .4])                                          # the lightest mesh has no fine twigs: its curtains hang from the branch
            m = max(2, int(s_['length'] / .16)) if s_['level'] > 1 else max(2, int(s_['length'] * .6 / .2))
            for t in (np.linspace(.12, .99, m) if s_['level'] > 1 else np.linspace(.42, .99, m)): k = min(int(t * (len(q) - 1)), len(q) - 2); pos.append(point_on(q, t)); fwd.append(nrm(q[k + 1] - q[k]))
        pos, fwd = np.array(pos), np.array(fwd); L = Leaves(page); c = np.array([0, P[:, 1].mean(), 0]); order = np.argsort(-pos[:, 2] - .8 * np.hypot(pos[:, 0], pos[:, 1] - c[1]) + R.rand(len(pos)) * 1.6); keep = thin(pos * [1, 1, .42], q_['gap'], order); lob = R.rand(3) * 6.28; tr = np.linalg.norm(pos[:, :2] - np.array([np.interp(pos[:, 2], P[:, 2], P[:, 0]), np.interp(pos[:, 2], P[:, 2], P[:, 1])]).T, axis=1)
        for p, f in zip(pos[keep], fwd[keep]): a = math.atan2(p[1], p[0]); lo, hi = D['floor']; e = lo + (hi - lo) * (.5 + .28 * math.sin(2 * a + lob[0]) + .22 * math.sin(5 * a + lob[1])) + R.normal() * .28; far_ = np.hypot(*(p[:2] - c[:2])); e = max(e, .25) + max(0, 1.6 - far_) * 1.1; mx = R.uniform(2.2, 5.6); hang(L, R, p, f, max(e, p[2] - mx), q_['sub'], q_['wide'] * R.uniform(.9, 1.1), R.rand())
        for s_ in S:                                                                                                # every bough ends in leaves
            if s_['level'] in (1, 2): q = pt(s_); L.put('top%d' % R.randint(2), ('top', 'side'), q[-2], nrm(q[-1] - q[-3]), (0, 0, 1), (1.1, 1.3, 1.7)[level], bool(R.rand() < .5), turn=dict(side=R.normal() * .4), tone=R.rand())
        k = thin(pos, q_['top'], R.permutation(len(pos)))
        for p, f in zip(pos[k], fwd[k]):
            if p[2] > 3.6: L.put('top%d' % R.randint(2), ('top', 'side'), p, nrm(f + [0, 0, .25] + R.normal(size=3) * .2), (0, 0, 1), (1.0, 1.25, 1.8)[level] * R.uniform(.85, 1.15), bool(R.rand() < .5), turn=dict(side=R.normal() * .5), tone=R.rand())
        b, l = b.done(), L.done(); weld(b, kids, V0, N0, .14); lit(b, l, page, np.array([0, c[1], 4.4]), bias=.16, reach=.2); l['B'] = nrm(l['B'] + np.array([0, 0, .25])).astype(np.float32); l['ao'] *= (1, .95, .88)[level]; save('willow', i, level, b, l, page, trans=.8)
if __name__ == '__main__':
    rast.set_num_threads(int(os.environ.get('CARD_THREADS', 10))); pg = Page('willow')
    for a in (sys.argv[1:] or '01'): grow(int(a), pg)
