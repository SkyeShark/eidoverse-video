"""_petals.py: silk. The flowers of the clock (Bloom: a whole flower that opens from the bud) and the fallen petals of the cherry (petal_mesh).
How a flower opens without its petals ever cutting through each other: all petals of a whorl lie on ONE surface, a funnel that opens (angle from the flower's axis, foot to tip); every petal sits on it a hair above the next one on its one side and a hair below on
its other side, like the wrapped petals of a real hibiscus bud. Cups, waves and uneven opening belong to the funnel, not to the petal, so neighbours always bend together."""
PDIR = os.path.join(ORN, 'petals'); R2K = '_2k' if GAME else ''


def _pchip(xk, yk, x):
    """a smooth line through points that never overshoots them"""
    xk, yk, x = (np.asarray(a, float) for a in (xk, yk, x)); h = np.diff(xk); d = np.diff(yk) / h; m = np.zeros_like(yk); w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
    with np.errstate(all='ignore'): m[1:-1] = np.where(d[:-1] * d[1:] > 0, (w1 + w2) / (w1 / d[:-1] + w2 / d[1:]), 0.)
    m[0], m[-1] = d[0], d[-1]; i = np.clip(np.searchsorted(xk, x) - 1, 0, len(h) - 1); t = (x - xk[i]) / h[i]; return (2 * t ** 3 - 3 * t ** 2 + 1) * yk[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i] + (3 * t ** 2 - 2 * t ** 3) * yk[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1]
def _sm(a, b, v): t = np.clip((np.asarray(v, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# half width of a petal from the foot to the tip (the painter assets/ornament/petals_clock.py knows the same lines)
OUTLINE = dict(outer=[(0, .10), (.10, .20), (.25, .50), (.42, .80), (.60, .97), (.74, 1.), (.88, .93), (1, .78)], inner=[(0, .12), (.12, .30), (.30, .68), (.50, .95), (.66, 1.), (.82, .86), (.93, .60), (1, .36)], leaf=[(0, .08), (.10, .24), (.28, .66), (.46, .94), (.60, 1.), (.76, .86), (.90, .58), (1, .34)])
# angle from the flower's axis: as a bud, in full bloom
FUNNEL = dict(outer=([(0, 66), (.16, 31), (.42, 4), (.75, -11), (1, -17)], [(0, 34), (.09, 58), (.25, 76), (.55, 84), (.80, 87), (1, 97)]), inner=([(0, 46), (.16, 20), (.42, 1), (.75, -12), (1, -20)], [(0, 20), (.12, 44), (.30, 67), (.65, 77), (1, 88)]),
              leaf=([(0, 80), (.16, 44), (.42, 10), (.75, -4), (1, 3)], [(0, 74), (.12, 90), (.40, 97), (.70, 99), (1, 107)]))
LAG = dict(leaf=(0., .74), outer=(.06, .90), inner=(.18, 1.)); FOOT = dict(leaf=(.0092, -.0085), outer=(.0064, 0.), inner=(.0030, .0065))
GRID = dict(outer=(18, 26), inner=(16, 18), leaf=(8, 20)) if not GAME else dict(outer=(5, 7), inner=(3, 5), leaf=(3, 6)) if not VR else dict(outer=(4, 4), inner=(2, 4), leaf=(2, 4))
NODES = (0., .12, .24, .36, .48, .60, .72, .83, .93, 1.) if not GAME else (0., .24, .48, .72, .93, 1.) if not VR else (0., .48, .93); REST = .93      # the states that are stored; REST is how a flower stands when it has opened


class Bloom:
    """petals: list of (whorl, azimuth in degrees, length in metres, width / length, tile). Tiles 0..2 the big petals of its page, 3..6 the small ones, 10..13 the leaf page"""
    def __init__(s, petals, seed, flat=1.):
        R = np.random.default_rng(seed); s.p = []; s.flat = flat; s.L0 = {}
        for w in ('leaf', 'outer', 'inner'):
            q = sorted([p for p in petals if p[0] == w], key=lambda p: p[1] % 360)
            if not q: continue
            L0 = s.L0[w] = float(np.mean([p[2] for p in q])); cen = np.radians([p[1] % 360 for p in q]); k1, k2 = np.array([2, 3, 4]), np.arange(7, 24, 2)
            f = dict(cen=cen, n=len(q), slow=(k1, R.normal(0, 1, 3) / k1 ** .5, R.uniform(0, 6.28, 3)), wave=(k2, R.normal(0, 1, len(k2)) / len(k2) ** .5, R.uniform(0, 6.28, len(k2)), R.uniform(-3, 3, len(k2))), late=(np.array([1, 2]), R.normal(0, .55, 2), R.uniform(0, 6.28, 2)))
            for (w_, a, L, wl, tile), c in zip(q, cen): s.p.append(dict(w=w, c=c, L=L, W=L * wl, tile=tile, f=f, tone=R.random(), curl=dict(leaf=.25 + .8 * R.random(), outer=float(np.clip(R.normal(0, .8), -1.1, .7)), inner=-.7 * R.random())[w], lean=float(np.clip(R.normal(0, 1), -1, 1)) * (1. if w == 'outer' else .4)))
        shared = {k: s.p[0]['f'][k] for k in ('slow', 'late')} if s.p else {}; [p['f'].update(shared) for p in s.p]; s.tab = {w: s._table(w) for w in s.L0}; s.faces()      # the whole flower bends and lags as one: no whorl swings into the next
    def _table(s, w):
        no, ns = 41, 151; o = np.linspace(0, 1, no)[:, None]; q = np.linspace(0, 1.5, ns)[None]; b, f = (_pchip(*zip(*k), np.minimum(q[0], 1.)) for k in FUNNEL[w]); f = 90 - (90 - f) * s.flat; e = np.clip(o * 1.30 - .30 * (1 - np.minimum(q, 1)), 0, 1); e = e * e * (3 - 2 * e)
        th = np.radians(b[None] * (1 - e) + f[None] * e); ds = q[0, 1]; c = lambda v: np.concatenate([np.zeros((no, 1)), np.cumsum((v[:, 1:] + v[:, :-1]) / 2 * ds, 1)], 1); return th, c(np.sin(th)), c(np.cos(th))
    @staticmethod
    def _look(T, o, q):
        no, ns = T.shape; a = np.clip(o, 0, 1) * (no - 1); b = np.clip(q / 1.5, 0, 1) * (ns - 1); i, j = np.minimum(a.astype(int), no - 2), np.minimum(b.astype(int), ns - 2); a, b = a - i, b - j; return (T[i, j] * (1 - a) + T[i + 1, j] * a) * (1 - b) + (T[i, j + 1] * (1 - a) + T[i + 1, j + 1] * a) * b
    def pose(s, O):
        """points of all petals, foot of the flower at 0, axis +z; O = 0 bud .. 1"""
        out = []
        for p in s.p:
            w, f = p['w'], p['f']; nu, nv = GRID[w]; L0 = s.L0[w]; a0, a1 = LAG[w]; o = float(np.clip((O - a0) / (a1 - a0), 0, 1)); grow = .36 + .64 * float(_sm(0, .92, O)); r0, z0 = FOOT[w]; T_, Rr, Zz = s.tab[w]
            v = np.linspace(0, 1, nv + 1)[:, None] ** .92; u = np.linspace(-1, 1, nu + 1)[None]; q = v * p['L'] / L0; hw = _pchip(*zip(*OUTLINE[w]), v[:, 0])[:, None] * p['W'] / 2 * grow
            # uneven opening: a slow swing round the flower, gone when it is shut or fully open, a trace of it stays
            late = lambda ph: sum(a * np.cos(k * ph + c) for k, a, c in zip(*f['late'])); of = lambda ph: np.clip(o + (.070 * 4 * o * (1 - o) + .030 * o) * late(ph) - .030 * o, 0, 1)
            rc = r0 + L0 * grow * s._look(Rr, of(np.full_like(q, p['c'])), q); ph = p['c'] + u * hw / np.maximum(rc, .0052); oo = of(ph); q2 = q * np.ones_like(ph)
            th, r, z = s._look(T_, oo, q2), r0 + L0 * grow * s._look(Rr, oo, q2), z0 + L0 * grow * s._look(Zz, oo, q2)
            h = (.0011 + .0013 * o + .0034 * 4 * o * (1 - o)) * (ph - p['c']) * f['n'] / math.tau      # the spiral of the layers
            x = np.mod(ph, math.tau); C = np.concatenate([f['cen'] - math.tau, f['cen'], f['cen'] + math.tau]); i = np.searchsorted(C, x); t = (x - C[i - 1]) / np.maximum(C[i] - C[i - 1], 1e-6); mid = .5 - .5 * np.cos(math.tau * t)
            h -= L0 * grow * .082 * o * (_sm(.48, 1.05, q2) if w == 'outer' else _sm(.30, 1.0, q2)) * mid      # edges lift towards the light, the middle of each petal is a valley
            k, a, c = f['slow']; h += L0 * .019 * o * _sm(.15, 1., q2) * sum(b * np.cos(e * ph + g) for e, b, g in zip(k, a, c)); k, a, c, d = f['wave']; h += L0 * .030 * o * _sm(.45, 1.1, q2) ** 1.2 * sum(b * np.cos(e * ph + g + y * q2) for e, b, g, y in zip(k, a, c, d))
            wide = hw / np.maximum(rc, .0052); free = wide.copy()
            for b in s.p:      # how far from its own middle line does no neighbour lie on it
                if b is not p and b['w'] == w: y = q * L0 / b['L']; free = np.minimum(free, abs((b['c'] - p['c'] + math.pi) % math.tau - math.pi) - 1.06 * np.where(y <= 1.02, _pchip(*zip(*OUTLINE[w]), np.minimum(y, 1.)), 0.) * b['W'] / 2 * grow / np.maximum(rc, .0052) - .02)
            free = np.maximum(free, 1e-4)
            h += L0 * o * (.034 * p['curl'] * _sm(.50, 1, v) + .014 * p['lean'] * np.sin(3.1 * v) * _sm(.2, .6, v)) * np.clip(1 - ((ph - p['c']) / free) ** 2, 0, 1) ** 2 * np.minimum(1, free / np.maximum(wide, 1e-4) * 1.6)      # what a petal does alone happens where no neighbour lies on it
            R_ = r + h * np.cos(th); out.append(np.stack([R_ * np.cos(ph), R_ * np.sin(ph), z - h * np.sin(th)], -1).reshape(-1, 3))
        return np.concatenate(out)
    def faces(s):
        F, U, M, N, own, b = [], [], [], [], [], 0; s.first = []
        for i, p in enumerate(s.p):
            nu, nv = GRID[p['w']]; t = p['tile']; leaf = t >= 10; t -= 10 * leaf
            x0, y0, k = ((0, .5, .5), (.5, .5, .5), (0, 0, .5), (.5, 0, .5))[t] if leaf or t < 3 else ((.5, .25, .25), (.75, .25, .25), (.5, 0, .25), (.75, 0, .25))[t - 3]
            v = np.linspace(0, 1, nv + 1) ** .92; u = np.linspace(.004, .996, nu + 1); U.append(np.stack([x0 + k * np.tile(u, nv + 1), y0 + k * np.repeat(.002 + .996 * v, nu + 1)], -1)); N.append(np.full(len(U[-1]), p['tone'], 'f4')); s.first.append(b)
            f = [(b + j * (nu + 1) + e, b + j * (nu + 1) + e + 1, b + (j + 1) * (nu + 1) + e + 1, b + (j + 1) * (nu + 1) + e) for j in range(nv) for e in range(nu)]; F += f; M += [int(leaf)] * len(f); own += [i] * len(f); b += (nu + 1) * (nv + 1)
        s.F, s.U, s.M, s.tones, s.own = F, np.concatenate(U), np.array(M, 'i4'), np.concatenate(N), np.array(own)
    def crossings(s, V, skip=.10):
        """how many faces of different petals cut through each other (the first tenth, inside the calyx, does not count)"""
        from mathutils.bvhtree import BVHTree
        T = [[] for _ in s.p]
        for f, i in zip(s.F, s.own):
            g = GRID[s.p[i]['w']]
            if f[0] - s.first[i] >= skip * g[1] * (g[0] + 1): T[i].append(f)
        B = [BVHTree.FromPolygons(V.tolist(), t) for t in T]; D = {}
        for i in range(len(B)):
            for j in range(i + 1, len(B)):
                n = len(B[i].overlap(B[j]))
                if n: k = s.p[i]['w'][0] + s.p[j]['w'][0]; D[k] = D.get(k, 0) + n
        return D or 0
    def object(s, name, mats):
        """one object with all its states as shape keys; the plain mesh is the open flower"""
        d = bpy.data.meshes.new(name); V = s.pose(REST); d.from_pydata(V.tolist(), [], s.F); [d.materials.append(m) for m in mats]; d.polygons.foreach_set('material_index', s.M); d.polygons.foreach_set('use_smooth', np.ones(len(s.F), bool)); w = d.uv_layers.new(name='uv').data; li = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', li); w.foreach_set('uv', s.U[li].astype('f4').reshape(-1))
        d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', s.tones); o = bpy.data.objects.new(name, d); col.objects.link(o); o['keep'] = 1; o.shape_key_add(name='open', from_mix=False)
        for n in NODES:
            if n != REST: k = o.shape_key_add(name=f'o{round(n * 100):03d}', from_mix=False); k.slider_min = 0.; k.data.foreach_set('co', s.pose(n).astype('f4').reshape(-1)); k.value = 0.
        o.data.shape_keys.name = name + '_keys'; return o


def silk_petal(name, page, thick=.62, tint=None, veil=1., bright=1.):
    """dyed silk, one thread thin: what the lamp in front leaves on it, what the sky behind sends through it, the open weave, dew on the torn rim"""
    s = Shade(name); u = s.uv(); f = lambda k, d, out=0: s.image(f'{PDIR}/{page}_page_{k}{R2K}.png', u, d, out=out); c, a, o = f('colour', False), f('colour', False, 1), f('orm', True); thin, rough, dew = (s.rgb(o, i) for i in range(3))
    k = s.node('HueSaturation', ins={'Hue': s.span(s.math('FRACT', s.mul(s.tone(), 7.3)), 0., 1., .488, .512, smooth=False), 'Value': s.span(s.tone(), 0., 1., .84 * bright, 1.16 * bright, smooth=False), 'Color': c}); k = s.mix(1., k, tint, 'MULTIPLY') if tint else k
    shut = s.sub(1., s.glow()); k = s.mix(s.mul(shut, .85), k, s.node('Gamma', ins={0: k, 1: .50}))      # object colour alpha = how open: a bud is pale outside, the dark heart shows as it opens
    n = s.relief(f('normal', True), 1.1); s.set(color=k, rough=rough, normal=n, spec=.35, sheen=.22, sheen_rough=.4, sheen_tint=(.9, .85, .8), coat=dew, coat_rough=.05)
    through = s.node('BsdfTranslucent', ins={0: s.mix(.55, k, s.node('Gamma', ins={0: k, 1: 1.35})), 'Normal': n}); x = s.node('MixShader', ins={0: s.mul(thin, thick), 1: s.b.outputs[0], 2: through}); a = s.mul(a, veil) if veil != 1 else a
    s.l.new(s.node('MixShader', ins={0: a, 1: s.node('BsdfTransparent'), 2: x}), s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value')); s.m.surface_render_method = 'DITHERED'; return s.m


# ================================================================================================ the cherry's petals: those that lie about (traces.py) and those that fall and blow (life.py)
def cherry_silk(name='petal_cherry'):
    s = Shade(name); u = s.uv(); e = '' if not GAME else '_2k'; c, a = (s.image(f'{PDIR}/cherry_petals_colour{e}.png', u, out=i) for i in (0, 1)); k = s.node('HueSaturation', ins={'Value': s.span(s.tone(), 0., 1., .74, 1.12, smooth=False), 'Color': c})
    s.set(color=k, rough=.52, sheen=.15, normal=s.relief(s.image(f'{PDIR}/cherry_petals_normal{e}.png', u, True), .8)); x = s.node('MixShader', ins={0: .40, 1: s.b.outputs[0], 2: s.node('BsdfTranslucent', ins={0: k})}); s.l.new(s.node('MixShader', ins={0: a, 1: s.node('BsdfTransparent'), 2: x}), s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value')); s.m.surface_render_method = 'DITHERED'; return s.m
def cherry_petal(R_, nu=3, nv=4, k=1., tile=None):
    """one petal of about 17 mm, curled like a little shell, its middle at 0: (points, uv, faces)"""
    S_ = .0168 * k * R_.uniform(.84, 1.16); u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); cup, curl, tw = R_.uniform(.15, 1.0), R_.normal(.25, .35), R_.normal(0, .35); q = 2 * u - 1; Z_ = S_ * (.23 * cup * q ** 2 + .30 * curl * (v - .35) ** 2 + .10 * tw * q * (v - .5)); t = int(R_.choice(4, p=(.42, .36, .13, .09))) if tile is None else tile
    return np.stack([(u - .5) * S_, (v - .5) * S_, Z_], -1).reshape(-1, 3), np.stack([(t % 2 + u) / 2, 1 - (t // 2 + 1 - v) / 2], -1).reshape(-1, 2), [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
