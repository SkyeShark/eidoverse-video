"""System Python: what grows low on the ledges and at the water: shrubs (0 a dense azalea mound, 1 the same in red flower, 2 a loose tall evergreen) and grass tufts (0 upright sedge, 1 long blades that hang over the edge on the valley side, 2 last year's straw with plumes).
low.py  ->  data/tree_shrub_<i>_<level>.npz, data/tree_grass_<i>_<level>.npz"""
from kit import *
SHRUB = [dict(seed=3, parts=('az0', 'az1', 'az2'), h=.72, stems=13, splay=52, stem=.013, side=7, part=1.0, gap=.074, foot=.26, low=.05, skirt=26), dict(seed=8, parts=('azf', 'az1', 'az0', 'az2', 'azf', 'az1'), h=.62, stems=12, splay=54, stem=.013, side=7, part=1.0, gap=.074, foot=.24, low=.05, skirt=24), dict(seed=5, parts=('la0', 'la1'), h=1.45, stems=9, splay=30, stem=.013, side=6, part=1.05, gap=.13, foot=.22, low=.12, skirt=9)]
LV = (dict(m=(5, 3, 3), rings=(6, 4, 2), gap=1.0, size=1.0, cards=('top', 'side', 'end')), dict(m=(4, 3, 0), rings=(4, 2, 0), gap=1.6, size=1.30, cards=('top', 'side')), dict(m=(3, 3, 0), rings=(3, 2, 0), gap=2.6, size=1.80, cards=('top', 'side')))      # the light levels have no twigs of their own: their sprays sit on the branch
def shrub(i, page):
    D = SHRUB[i]
    for level, q_ in enumerate(LV):
        R = np.random.RandomState(D['seed']); b = Bark(.55); h = D['h']; dials = dict(levels=3, scale=h, scaleV=h * .16, ratio=D['stem'], ratioPower=1.0, baseSplits=D['stems'] - 1, baseSplitAngle=D['splay'], baseSize=.22, flare=.5, branches=[0, D['side'], 1], branchSpacing=[0, 0, .085], branchMin=[0, 0, 2], branchMax=[0, 0, 7], length=[1, .50, .42], lengthV=[0, .12, .1], lengthMin=[0, .12, .07], lengthMax=[None, None, .28], downAngle=[0, 54, 44], downAngleV=[0, 14, 14], rotate=[0, 137, 137], rotateV=[0, 30, 30], curve=[10, 0, 0], curveBack=[0, 0, 0], curveV=[70, 60, 40], curveRes=[7, 5, 3], attractionUp=.45, attractionUpMinLevel=0, taper=[.75, .9, 1], branchStart=[0, D['low'], .2], lengthScaleBase=[1, 1.15, 1], lengthScaleTip=[1, .55, 1], shape=3); S = generate_skeleton(dials, tree_rng('shrub', D['seed']))['stems']; by = {s['id']: s for s in S}; K = [s for s in S if s['level'] == 0]; off = {}
        for j, s in enumerate(K): a = 2.4 * j; ro = D['foot'] * math.sqrt((j + .5) / len(K)); off[s['id']] = np.array([ro * math.cos(a), ro * math.sin(a), 0])
        def root(s):
            while s['parentId'] >= 0: s = by[s['parentId']]
            return s['id']
        P = lambda s: bl(np.array([(p.x, p.y, p.z) for p in s['points']])) + off[root(s)]
        for s in S:
            q = P(s) + np.array([0, 0, -.06]); r = np.maximum(np.array(s['radii']), .0018); nr = q_['rings'][s['level']]
            if nr: k = np.unique(np.linspace(0, len(q) - 1, nr).round().astype(int)); b.tube(q[k], r[k], q_['m'][s['level']], sink=.02 if s['level'] else 0)
        pos, fwd = [], []
        for s in S:
            q = P(s) + np.array([0, 0, -.06])
            if s['level'] == 2: pos.append(q[-2] if level == 0 else q[0]); fwd.append(nrm(q[-1] - q[0]))
            elif s['level'] == 1 or s['level'] == 0: pos.append(q[-2]); fwd.append(nrm(q[-1] - q[-3]))
        Q = np.concatenate([P(s) for s in S if s['level'] < 2]); Q = Q[(Q[:, 2] > .05) & (Q[:, 2] < .34 * h)]                       # leafy down to the ground, from the low stems
        for j in R.permutation(len(Q))[:D['skirt'] * 2]: o_ = nrm(Q[j] * [1, 1, 0]); pos.append(Q[j] - [0, 0, .06]); fwd.append(nrm(o_ + R.normal(size=3) * .45 + [0, 0, .12]))
        pos, fwd = np.array(pos), np.array(fwd); k = thin(pos + fwd * .10, D['gap'] * q_['gap'], R.permutation(len(pos))); pos, fwd = pos[k], fwd[k]; L = Leaves(page)
        for p, f in zip(pos, fwd): out = nrm(np.array([p[0], p[1], .12])); f = nrm(f + out * .35 + R.normal(size=3) * .12); up = nrm(np.array([0, 0, 1.0]) + out * .5 + R.normal(size=3) * .2); L.put(D['parts'][R.randint(len(D['parts']))], q_['cards'], p - f * .02, f, up, D['part'] * q_['size'] * R.uniform(.88, 1.15), bool(R.rand() < .5), shift=dict(end=(.12, 0, 0)), turn=dict(side=R.normal() * .4), tone=R.rand())
        b, l = b.done(), L.done(); lit(b, l, page, np.array([0, 0, h * .5]), n=96, S=512, bias=.05); l['ao'] *= (1, .92, .85)[level]; save('shrub', i, level, b, l, page, bark='pine', trans=.6)
def grass(i, page):
    """a tuft: cards of the clump set round its foot, bent outward; each a slice of the whole tuft"""
    part = 'gr%d' % i; n = ((6, 4, 3), (7, 5, 4), (6, 4, 4))[i]
    for level in range(3):
        R = np.random.RandomState(70 + i); L = Leaves(page); V, T, F, d = page.card(part, 'face'); O = page.parts[part]['face']['outline']; z1 = O[-1][0]
        for k in range(n[level]):
            a = math.pi * (k + R.rand() * .5) / n[level]; c, s = math.cos(a), math.sin(a); sc = R.uniform(.82, 1.12); st_ = 5 if level == 0 else 3 if level == 1 else 2; z = np.linspace(O[0][0], z1, st_); lo, hi = np.interp(z, [o[0] for o in O], [o[1] for o in O]), np.interp(z, [o[0] for o in O], [o[2] for o in O]); x0, x1, y0, y1 = page.parts[part]['face']['win']; X, Y, W, H = page.parts[part]['face']['at']; bow = R.normal() * .10
            for side in ((-1, 1) if level < 2 else (0,)):                                    # two halves that fold a little, so the tuft is no flat cross
                e0, e1 = (lo, 0 * lo) if side < 0 else (0 * hi, hi) if side > 0 else (lo, hi); v, t = [], []
                for zz, p, q in zip(z, e0, e1):
                    for w in (p, q): r_ = w * sc; y = bow * (zz / z1) ** 2 * z1 + .10 * abs(w) * (1 if side else 0); g = np.array([r_ * c - y * s, r_ * s + y * c, zz * sc]); g[2] -= (.55 * max(0, -g[1]) ** 1.5 + .10 * max(0, -g[1])) * (1.6 if i == 1 else .25); v.append(g); t.append(((X + (w - x0) / (x1 - x0) * W) / page.size, (Y + (zz - y0) / (y1 - y0) * H) / page.size))
                m = 2 * (len(z) - 1); f = np.concatenate([[(2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2)] for j in range(len(z) - 1)]); o = L.o; o['V'].append(np.array(v) + [0, 0, -.03]); o['F'].append(f + L.n); o['UV'].append(np.array(t)); o['N'].append(np.tile([s, -c, .3], (len(v), 1))); o['own'].append(np.full(len(v), L.k)); o['tone'].append(np.full(len(v), R.rand())); L.n += len(v)
            L.k += 1
        l = L.done(); b = Bark(.5); b.tube(np.array([[0, 0, -.10], [0, 0, -.04], [0, 0, .015]]), np.array([.012, .016, .003]), 4); b = b.done(); lit(b, l, page, np.array([0, 0, .25]), n=96, S=512, bias=.06, reach=.1); z = l['V'][:, 2]; l['ao'] = np.clip(l['ao'] * (.55 + .9 * np.clip(z / .3, 0, 1)), 0, 1).astype(np.float32); l['B'] = nrm(l['B'] + np.array([0, 0, .6])).astype(np.float32); save('grass', i, level, b, l, page, bark='pine', trans=.8)
if __name__ == '__main__':
    rast.set_num_threads(int(os.environ.get('CARD_THREADS', 10))); pg = Page('low'); [shrub(i, pg) for i in range(3)]; [grass(i, pg) for i in range(3)]
