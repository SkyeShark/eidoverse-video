"""System Python: two round broadleaf trees for the shore, after photographs: 0 a Chinese hackberry, low fork, a wide dome of flat layered twigs; 1 a camphor, a stout bole, rising limbs that carry the leaves in clouds. Trunk and limbs by hand, the rest by SeedThree's dials.
broad.py [0 1]  ->  data/tree_broad_<i>_<level>.npz"""
from kit import *
TREES = [
 dict(parts=('ha0', 'ha1', 'ha2'), trunk=[(0, .62, -.86), (0, 0, 0), (.05, -.10, .7), (-.04, -.24, 1.35)], r=(.27, .215), limbs=[(.80, -8, 5.8, (46, 38, 26, 4), .125), (.95, 62, 5.6, (52, 44, 30, 6), .122), (.98, -78, 5.7, (52, 46, 30, 6), .120), (.92, 128, 5.3, (54, 46, 30, 8), .112), (.92, -142, 5.3, (54, 46, 30, 8), .110), (1., 28, 6.0, (66, 56, 36, 2), .115), (1., -38, 6.0, (66, 56, 36, 2), .112), (1., 172, 5.8, (68, 58, 36, 2), .108), (1., 100, 6.1, (75, 65, 44, 4), .102), (1., -108, 6.1, (75, 65, 44, 4), .100), (1., 10, 6.3, (84, 76, 54, 6), .105), (1., -150, 6.1, (82, 74, 52, 6), .098), (1., 58, 6.1, (78, 69, 48, 4), .098), (.86, 32, 4.4, (30, 20, 6, -8), .078), (.86, -50, 4.4, (30, 20, 6, -8), .076), (.88, 95, 4.2, (32, 22, 6, -8), .074), (.88, -112, 4.2, (32, 22, 6, -8), .074)], roots=[(-24, .6, 1.3), (48, .55, 1.2), (104, .5, 1.0), (-88, .55, 1.2), (160, .45, 1.0), (-150, .45, 1.0)],
      habit=dict(level_=[0, 0, .40, .45], planeTilt=[0, 0, 4, -4], attractionUp=.05, length=[1, 1, .40, .42], lengthMax=[None, None, 2.4, 1.0]), start=.30, reach=.17, tile=1.7, face=1.0, crown=((0, -.35, 4.35), (5.35, 5.35, 3.55))),
 dict(parts=('ca0', 'ca1', 'ca2'), trunk=[(0, .66, -.90), (0, 0, 0), (-.05, -.03, .8), (.05, -.10, 1.5), (.02, -.06, 2.0)], r=(.36, .29), limbs=[(.80, 10, 7.0, (34, 32, 34, 20, 6), .150), (.88, -62, 6.8, (38, 36, 36, 22, 8), .150), (.90, 78, 6.8, (38, 38, 38, 24, 8), .146), (.93, 146, 6.3, (44, 42, 40, 26, 10), .136), (.94, -138, 6.3, (44, 42, 40, 26, 10), .134), (1., 44, 6.9, (58, 50, 42, 22, 0), .140), (1., -26, 6.9, (56, 50, 42, 22, 0), .138), (1., -98, 6.6, (60, 52, 42, 22, 0), .130), (1., 112, 6.6, (60, 52, 42, 22, 0), .128), (1., 178, 6.6, (64, 56, 46, 24, 2), .125), (1., 14, 7.2, (74, 66, 54, 32, 4), .128), (1., -170, 7.0, (80, 72, 58, 34, 4), .122), (1., 84, 6.9, (76, 68, 54, 30, 2), .118), (1., -66, 6.9, (76, 68, 54, 30, 2), .118)], roots=[(-30, .75, 1.7), (28, .70, 1.6), (84, .65, 1.4), (-86, .65, 1.4), (140, .55, 1.2), (-146, .55, 1.2)],
      habit=dict(level_=[0, 0, .10, 0], planeTilt=[0, 0, 0, 0], attractionUp=.40, length=[1, 1, .34, .42], lengthMax=[None, None, 2.2, .95]), start=.42, reach=.15, tile=1.8, face=.85, crown=((0, -.1, 4.9), (6.35, 6.35, 3.95)))]
LEVELS = (dict(step=.24, trunk=22, root=8, limb=(9, 7), side=(4, 4), fine=(3, 2), gap=.185, size=1.22, cards=('top', 'side', 'end')), dict(step=.36, trunk=14, root=5, limb=(6, 5), side=(3, 3), fine=(3, 2), gap=.28, size=1.48, cards=('top', 'side')), dict(step=.55, trunk=8, root=4, limb=(5, 4), side=(3, 2), fine=None, gap=.42, size=2.32, cards=('top', 'side')))
HABIT = dict(levels=4, scale=1, scaleV=0, branches=[0, 0, 1, 1], branchSpacing=[0, 0, .36, .24], branchMin=[0, 0, 5, 3], branchMax=[0, 0, 18, 10], lengthV=[0, 0, .07, .10], lengthMin=[0, 0, .5, .3], lengthScaleBase=[1, 1, .85, 1], lengthScaleMid=[None, None, 1.0, 1.0], lengthScaleTip=[1, 1, .42, .6], downAngle=[0, 0, 52, 50], downAngleV=[0, 0, 13, 15], rotate=[0, 0, 137, 137], rotateV=[0, 0, 28, 28], branchEnd=[1, 1, .985, .97], branchJitter=[0, 0, .02, .03], curve=[0, 0, 0, 0], curveBack=[0, 0, 0, 0], curveV=[0, 0, 85, 60], curveRes=[4, 8, 6, 4], attractionUpMinLevel=2, ratioPower=1.08, flare=0, taper=[1, 1, .92, 1], radialSegments=[20, 10, 4, 3])
BOUGHS = (104, 107)                                                                      # where in its row of random numbers each tree's boughs begin
def grow(i, page):
    D = TREES[i]
    for level, q_ in enumerate(LEVELS):
        R = np.random.RandomState(400 + i); b = Bark(D['tile']); P = spline(D['trunk'], q_['step']); n = len(P); s = np.linspace(0, 1, n); r0, r1 = D['r']; foot = np.argmin(np.abs(P[:, 2])) / (n - 1); u = np.clip((s - foot) / (1 - foot), 0, 1); r = (r1 + (r0 - r1) * (1 - u) ** 1.1) * (1 + .035 * rough(n, R, 2.4)); r = r * under(s, foot); r[-1] *= .6; fl = flare([(a, .5 * k) for a, k, _ in D['roots']], r0, .60)
        def shape(P_, X, Y, th): k = fl(P_, X, Y, th); g = np.stack([rough(len(th) - 1, R, 2.8) for _ in range(6)]); q = np.linspace(0, 5.001, len(P_)); j = np.minimum(q.astype(int), 4); f = (q - j)[:, None]; m = g[j] * (1 - f) + g[j + 1] * f; k[:, :-1] *= 1 + .05 * m; return k
        b.tube(P, r, q_['trunk'], shape=shape, cap=True); V0, N0 = b.o['V'][0].copy(), b.o['N'][0].copy(); kids = []; drawn = [dict(points=st(P[P[:, 2] > -.02]).tolist(), radii=r[P[:, 2] > -.02].tolist(), level=0, grow=False)]; base = point_on(P, foot)
        kids += rooted(b, D['roots'], base, r0, q_['step'], q_['root'], (.45, .10))
        R = np.random.RandomState(400 + i); R.normal(size=BOUGHS[i]); Pf = spline(D['trunk'], LEVELS[0]['step']); ff = np.argmin(np.abs(Pf[:, 2])) / (len(Pf) - 1)                          # the same boughs at every level
        for t, az, ln, el, rad in D['limbs']: q = limb(point_on(Pf, ff + t * (1 - ff) * .995), ln, az, el, R, bend=R.normal() * 18, kink=14, step=LEVELS[0]['step'] * 1.1, wave=2.6); m = len(q); w = np.linspace(0, 1, m); rr = rad * (1 - .92 * w ** .85) * (1 + .05 * rough(m, R, 2)); drawn.append(dict(points=st(q).tolist(), radii=rr.tolist(), level=1, parent=0, over=dict(branchStart=D['start']))); q = even(q, q_['step'] * 1.1); g = np.interp(np.linspace(0, 1, len(q)), w, rr); g[0] *= 1.4; kids.append(b.tube(q, g, q_['limb'][0 if rad > .11 else 1]))
        S = generate_skeleton(dict(HABIT, branchStart=[0, 0, D['start'], .16], **D['habit'], drawn=drawn), tree_rng('Shore broadleaf', 3 + i))['stems']; pt = lambda s: bl(np.array([(p.x, p.y, p.z) for p in s['points']])); pos, fwd, wood_ = [], [], []; cc, cr = [np.array(v, float) for v in D['crown']]; ph = np.random.RandomState(9 + i).rand(6) * 6.28
        def out(q): a = (q - cc) / cr; w = np.arctan2(a[:, 1], a[:, 0]); return np.linalg.norm(a, axis=1) * (1 + .07 * np.sin(3 * w + ph[0] + 2 * a[:, 2]) + .05 * np.sin(7 * w + ph[1] - 3 * a[:, 2]))          # 1 = the outline the light has shaped: nothing shoots out of it alone
        for s_ in S:
            if s_['level'] < 1: continue
            q = pt(s_); rr = np.maximum(np.array(s_['radii']), .003)
            if s_['level'] > 1:
                e = out(q) > 1.0
                if e[0]: continue
                if e.any(): k = max(1, int(np.argmax(e))); q, rr = q[:k + 1], rr[:k + 1]
                if len(q) < 2 or np.linalg.norm(q[-1] - q[0]) < .08: continue
            n_ = np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
            c = q_['side'] if s_['level'] == 2 else q_['fine'] if s_['level'] == 3 else None
            if c: k = np.unique(np.linspace(0, len(q) - 1, c[1]).round().astype(int)); wood_.append((q[k], rr[k], c[0], s_['level']))
            if s_['level'] == 3 and q_['fine'] is None: q = np.stack([q[0], q[0] + (q[1] - q[0]) * .4])
            m = max(2, int(n_ / D['reach'])); a0 = {1: .80, 2: .45, 3: .18}[s_['level']]
            for t in np.linspace(a0, .97, max(1, int(m * (1 - a0)) + 1)): k = min(int(t * (len(q) - 1)), len(q) - 2); T = nrm(q[k + 1] - q[k]); sd = nrm(np.cross(T, [0, 0, 1.0]) + 1e-6); pos.append(point_on(q, t)); fwd.append(nrm(T * (1.0 if t > .9 else .55) + sd * R.choice([-1, 1]) * R.uniform(.3, 1.0) * (t < .9) + np.array([0, 0, R.normal() * .12 + (.25 if i else .05)])))
        pos, fwd = np.array(pos), np.array(fwd); k = out(pos) < 1.02; pos, fwd = pos[k], fwd[k]; near = np.array([len(q) for q in cKDTree(pos).query_ball_point(pos + fwd * .2, .62)]); k = (near >= np.percentile(near, 9)) | (out(pos) < .80); pos, fwd = pos[k], fwd[k]; T_ = cKDTree(pos)                                                  # a lone shoot above the crown goes: it has too few neighbours
        for q, r_, c_, lv in wood_:                                                               # and its bare twig with it: wood ends where the last leaves are
            n_ = len(q)
            while n_ > 1 and T_.query(q[n_ - 1])[0] > .20: n_ -= 1
            if n_ > 1: b.tube(q[:n_], r_[:n_], c_, sink=.01)
       
        k = thin(pos + fwd * .16, q_['gap'], R.permutation(len(pos))); pos, fwd = pos[k], fwd[k]; L = Leaves(page); c = np.array([0, P[-1, 1], 4.2])
        for p, f in zip(pos, fwd): o = nrm((p - c) * [1, 1, 1.25]); up = nrm(np.array([0, 0, .62]) + o * D['face'] + R.normal(size=3) * .30); f = nrm(f - up * (f @ up) * .75 + o * .25); L.put(D['parts'][R.randint(3)], q_['cards'] if R.rand() < .5 else q_['cards'][:2], p - f * .02, f, up, q_['size'] * R.uniform(.88, 1.14), bool(R.rand() < .5), shift=dict(end=(.17, 0, 0)), turn=dict(side=R.normal() * .4), tone=R.rand())
        b, l = b.done(), L.done(); weld(b, kids, V0, N0, .16); lit(b, l, page, np.array([0, P[-1, 1] * .5, 4.4]), bias=.13); l['ao'] *= (1, .93, .85)[level]; save('broad', i, level, b, l, page, trans=.6)
if __name__ == '__main__':
    rast.set_num_threads(int(os.environ.get('CARD_THREADS', 10))); pg = Page('broad')
    for a in (sys.argv[1:] or '01'): grow(int(a), pg)
