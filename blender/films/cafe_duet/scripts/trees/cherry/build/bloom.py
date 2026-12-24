"""System Python: the blossom of an old Yoshino cherry (Prunus x yedoensis), modelled petal by petal in metres, and the pages baked from it.
bloom.py bloom    textures/bloom_{a,n,m}.png + data/bloom.json: single flowers from before and behind, petals, buds, the stalks of a cluster, young leaves (film: every flower is a little cup of its own)
bloom.py sprig    textures/sprig_{a,n,m}.png + data/sprig.json: whole flowering twigs from three sides (the light versions)
Measures: petals 15 to 18 mm, notched; flower 33 to 38 mm; stalks 20 to 28 mm; calyx tube 7 mm, wine red; about 26 stamens."""
import sys, os, math, numpy as np
from fine import Fine, nrm, sweep, strands, bent, along
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def grid_faces(nu, nv): i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu - 1), indexing='ij'); q = i * nu + j; return np.stack([np.stack([q, q + 1, q + nu + 1], -1), np.stack([q, q + nu + 1, q + nu], -1)], 2).reshape(-1, 3)
def surf_normals(P): du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); return nrm(np.cross(dv, du))
def outline(t, u):
    """a petal lying flat: along (0..1), half breadth (0..1): claw, broad above the middle, round shoulders, a notch at the tip"""
    q = np.clip((t - .57) / .43, 0, 1); g = np.where(t < .57, .13 + .87 * np.sin(np.pi / 2 * np.clip(t / .57, 0, 1)) ** 1.12, np.sqrt(np.maximum(1 - .90 * q ** 2.25, 0))); x = t * (1 - .035 * np.abs(u) ** 2 * t ** 3 - .105 * np.exp(-(u / .40) ** 2) * t ** 9); return x, u * g
def petal(R, L=.0165, W=.0142, cup=.20, rise=.5, back=.35, nu=15, nv=19, ruffle=1.):
    """foot at the origin, along +x, its face to +z -> points [nv, nu, 3]"""
    u, t = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); x, y = outline(t, u); a = R.rand(4) * 6.28; z = cup * W * .5 * u ** 2 * np.sin(np.pi * np.clip(t * .85 + .12, 0, 1)) + L * (rise * .30 * np.sin(np.pi * .5 * t) - back * .30 * t ** 2.6) + ruffle * .00045 * np.abs(u) ** 2 * t * (np.sin(5.2 * t + a[0] + 2 * np.sign(u)) + .7 * np.sin(9.1 * t + a[1] - np.sign(u))) + ruffle * .0003 * np.sin(3 * u + a[2]) * t ** 2
    vein = .00002 * np.cos(u * 19 / (.35 + .65 * t)) * (1 - .5 * t); return np.stack([x * L, y * W * .5, z + vein], -1), u, t
PALE, ROSE, THROAT = np.array([.850, .800, .818]), np.array([.835, .665, .720]), np.array([.690, .330, .420])
def petal_colour(u, t, R, pink=.5, old=0.):
    """white with a breath of pink, more of it at the rim and the veins; the throat reddens when the flower ages"""
    e = ss(.45, 1.05, np.maximum(np.abs(u) ** 1.5, t ** 3.2)); k = np.clip(pink * (.25 + .75 * e) + .06 * np.cos(u * 19 / (.35 + .65 * t)) * (1 - t * .5), 0, 1)[..., None]; c = PALE * (1 - k) + ROSE * k; q = (ss(.30, .02, t) * (.18 + .72 * old))[..., None]; return (c * (1 - q) + THROAT * q) * (1 + .03 * R.normal())
def frame_to(d, up=(0, 0, 1.)):
    """rows: x, y, z axes of something whose own +z shall look along d"""
    d = nrm(np.asarray(d, float)); a = np.array(up, float); a = np.array([1., 0, 0]) if abs(a @ d) > .95 else a; x = nrm(np.cross(a, d)); return np.stack([x, np.cross(d, x), d])
def stamens(f, R, put, turn, detail, open_, old):
    n = 26 if detail >= 1 else 14; a = np.arange(n) * 2.39996 + R.normal(size=n) * .2; lean = R.uniform(.10, .62, n) * (.35 + .65 * open_); D = np.stack([np.cos(a) * lean, np.sin(a) * lean, np.ones(n)], 1); B = np.stack([np.cos(a) * .0013, np.sin(a) * .0013, np.zeros(n) + .0002], 1); L = R.uniform(.0062, .0112, n); V, F, N, Pn = strands(B, D, L, np.full(n, .00030), np.stack([np.cos(a) * .15, np.sin(a) * .15, np.full(n, .25)], 1), 3, 3); fc = np.array([.80, .70, .68]) * (1 - .6 * old) + np.array([.66, .24, .32]) * .6 * old; f.add(put(V), F, turn(N), fc, .35)
    tip = Pn[:, -1]; k = 6; q = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1.]]); T = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]); r = .00058; V = (tip[:, None] + q[None] * [r, r * .75, r]).reshape(-1, 3); F = (T[None] + np.arange(n)[:, None, None] * k).reshape(-1, 3); f.add(put(V), F, turn(np.tile(q, (n, 1))), np.array([.74, .47, .11]) * (1 - .5 * old) + np.array([.30, .17, .07]) * .5 * old, 0.)
    V, F, N = sweep(np.array([[0, 0, 0], [0, 0, .005], [0, 0, .0105]]), [.00035, .0002, .0004], 5); f.add(put(V), F, turn(N), [.42, .50, .18], .3)
def flower(f, R, c=(0, 0, 0), face=(0, 0, 1), spin=0., open_=1., old=0., pink=None, size=1., stalk=None, detail=1., lost=0, dust=True):
    """one flower: c = the calyx rim, face = where it looks. stalk: where its foot is fixed (a point), or None"""
    M = frame_to(face); c = np.asarray(c, float); put = lambda P: c + (P.reshape(-1, 3) * size) @ M; turn = lambda N: N.reshape(-1, 3) @ M; pink = R.uniform(.25, .75) if pink is None else pink; nu, nv = (15, 19) if detail >= 1 else (7, 8); off = set(R.permutation(5)[:lost]); el0 = math.radians(74 - 62 * open_)
    for k in range(5):
        if k in off: continue
        P, u, t = petal(R, .0165 * R.uniform(.94, 1.08), .0148 * R.uniform(.93, 1.08), cup=.30 + .55 * (1 - open_) + R.uniform(-.08, .10), rise=.45 + .3 * (1 - open_), back=.5 * open_ * R.uniform(.5, 1.2), nu=nu, nv=nv); el = el0 + R.normal() * .10; roll = .10 + R.normal() * .09; az = math.pi / 2 + k * math.tau / 5 + spin + R.normal() * .05
        cr, sr = math.cos(roll), math.sin(roll); P = P @ np.array([[1, 0, 0], [0, cr, sr], [0, -sr, cr]]); ce, se = math.cos(el), math.sin(el); P = P @ np.array([[ce, 0, se], [0, 1, 0], [-se, 0, ce]]); P = P + [.0016, 0, .0004 + .0002 * (k % 2)]; ca, sa = math.cos(az), math.sin(az); P = P @ np.array([[ca, sa, 0], [-sa, ca, 0], [0, 0, 1]]); N = surf_normals(P); N = N if (N.reshape(-1, 3)[:, 2].mean() > 0) else -N
        f.add(put(P), grid_faces(nu, nv), turn(N), petal_colour(u, t, R, pink, old).reshape(-1, 3), .62, 1)
    if dust: stamens(f, R, put, turn, detail, open_, old)
    red = np.array([.215, .040, .046]) * R.uniform(.8, 1.25) + np.array([.02, .035, .0]) * R.rand(); Z = np.array([.0004, -.0012, -.0036, -.0060, -.0078]); V, F, N = sweep(np.stack([Z * 0, Z * 0, Z], 1), [.00195, .0017, .00155, .00145, .0007], 9); f.add(put(V), F, turn(N), red, .1)
    for k in range(5):
        az = math.pi / 2 + (k + .5) * math.tau / 5 + spin; t = np.linspace(0, 1, 5)[:, None]; w = .0013 * (1 - t ** 1.5) + .0001; x = .0017 + .0050 * t; z = .0002 - .0016 * t * t - .0012 * open_ * t; P = np.stack([np.concatenate([x, x], 1), np.concatenate([-w, w], 1), np.concatenate([z, z], 1)], -1); ca, sa = math.cos(az), math.sin(az); P = P @ np.array([[ca, sa, 0], [-sa, ca, 0], [0, 0, 1]]); N = surf_normals(P); f.add(put(P), grid_faces(2, 5), turn(N), red * 1.25, .2, 1)
    if stalk is not None:
        a = np.asarray(stalk, float); b = put(np.array([[0, 0, -.0078]]))[0]; d = M[2]; m = (a + b) / 2 - d * np.linalg.norm(b - a) * .10; s = np.linspace(0, 1, 7)[:, None]; P = a * (1 - s) ** 2 + 2 * m * s * (1 - s) + b * s ** 2; V, F, N = sweep(P, np.linspace(.00050, .00062, 7) * size, 5); f.add(V, F, N, np.array([.175, .125, .045]) * (1 - s.repeat(5, 0) * .5) + red * s.repeat(5, 0) * .5, .15)
    return f
def bud(f, R, c=(0, 0, 0), face=(0, 0, 1), size=1., stalk=None):
    """an unopened flower: an egg of rolled petals, deep pink"""
    M = frame_to(face); n, m = 11, 14; t = np.linspace(0, 1, n); r = .0050 * np.sin(np.pi * np.clip(t, .015, .985) ** .92) ** .70; a = np.arange(m) / m * math.tau; k = 1 + .075 * np.cos(2.5 * (a[None] + 2.6 * t[:, None])); P = np.stack([np.cos(a)[None] * r[:, None] * k, np.sin(a)[None] * r[:, None] * k, np.repeat(t[:, None] * .0105, m, 1)], -1); i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); q = i * m + j; w = i * m + (j + 1) % m; F = np.stack([np.stack([q, w, w + m], -1), np.stack([q, w + m, q + m], -1)], 2).reshape(-1, 3); N = nrm(P * [1, 1, .25] + 1e-9); c = np.asarray(c, float); put = lambda Q: c + (Q.reshape(-1, 3) * size) @ M; e = (.5 + .5 * np.cos(2.5 * (a[None] + 2.6 * t[:, None])))[..., None]; f.add(put(P), F, N.reshape(-1, 3) @ M, ((np.array([.70, .27, .38]) * (1 - e) + np.array([.80, .50, .58]) * e) * (.8 + .3 * t[:, None, None])).reshape(-1, 3), .35)
    red = np.array([.22, .040, .046]) * R.uniform(.8, 1.2); Z = np.array([.0014, .0002, -.0030, -.0060, -.0074]); V, F, N = sweep(np.stack([Z * 0, Z * 0, Z], 1), [.0030, .0020, .0015, .0014, .0007], 9); f.add(put(V), F, N @ M, red, .1)
    if stalk is not None: a = np.asarray(stalk, float); b = put(np.array([[0, 0, -.0074]]))[0]; s = np.linspace(0, 1, 6)[:, None]; m = (a + b) / 2 - M[2] * np.linalg.norm(b - a) * .1; P = a * (1 - s) ** 2 + 2 * m * s * (1 - s) + b * s ** 2; V, F, N = sweep(P, .00055 * size, 5); f.add(V, F, N, [.185, .115, .050], .15)
    return f
def leaf(f, R, p, d, L=.030, up=(0, 0, 1)):
    """a young leaf, folded, coppery"""
    d = nrm(np.asarray(d, float)); y = nrm(np.cross(up, d)); z = np.cross(d, y); u, t = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 13)); w = .20 * L * np.sin(np.pi * np.clip(t, 0, 1) ** .8) ** .9 * (1 + .06 * np.cos(t * 60)); P = np.asarray(p, float) + d * (t * L)[..., None] + y * (u * w * .72)[..., None] + z * (np.abs(u) * w * .75 - L * .22 * t ** 2)[..., None]; N = surf_normals(P); k = (.5 + .5 * np.abs(u))[..., None]; f.add(P.reshape(-1, 3), grid_faces(9, 13), N.reshape(-1, 3), (np.array([.155, .060, .022]) * (1 - k) + np.array([.170, .105, .030]) * k).reshape(-1, 3) * R.uniform(.8, 1.3), .55, 1); return f
def scales(f, R, p, d):
    """the brown scales a cluster comes out of"""
    X = frame_to(d); n = 7; a = np.arange(n) * 2.4; V, F, N, _ = strands(np.asarray(p) + (np.stack([np.cos(a), np.sin(a), 0 * a], 1) * .0012) @ X, X[2] + (np.stack([np.cos(a), np.sin(a), 0 * a], 1) * .5) @ X, np.full(n, .0055), np.full(n, .0030), np.zeros((n, 3)), 2, 4, .4); f.add(V, F, N, [.105, .060, .032]); return f
def cluster(f, R, p, d, n, detail=1., down=.30, old=0., open_=None, L=.024):
    """an umbel: n flowers on stalks from one spur at p, looking out along d and hanging a little -> [(centre, face)]"""
    d = nrm(np.asarray(d, float)); X = frame_to(d); out = []; p = np.asarray(p, float); scales(f, R, p, d); q = p + d * .005; a0 = R.rand() * 6.28
    for k in range(n):
        th = math.radians(R.uniform(12, 30) if (k == 0 and n > 4) else R.uniform(42, 74)); ph = a0 + k * math.tau / max(n - (n > 4), 1) + R.normal() * .22; e = np.array([math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)]) @ X; e = nrm(e + [0, 0, -down * R.uniform(.4, 1.3)]); c = q + e * L * R.uniform(.82, 1.18) + e * .0078; fc = nrm(e + R.normal(size=3) * .18 + [0, 0, -.12]); o = np.clip(R.normal(.86, .16) if open_ is None else open_, .25, 1.1)
        if R.rand() < .06: bud(f, R, c, fc, R.uniform(.8, 1.05), q)
        else: flower(f, R, c, fc, R.rand() * 6.28, o, old, None, R.uniform(.92, 1.08), q, detail, 0)
        out.append((c, fc))
    return out
# ---- the page of single things
def page_bloom():
    from cards import page
    R = np.random.RandomState(11); P = {}; W = .0215                                      # every flower tile shows +-W about the axis, so that one mapping serves them all
    for i, (o, old, lost) in enumerate(((1.0, .18, 0), (.94, .30, 0), (1.05, .45, 0), (.82, .10, 0), (.70, .05, 0), (1.0, .85, 0), (.90, .60, 0), (1.05, 1., 1))): f = flower(Fine(), np.random.RandomState(40 + i), open_=o, old=old, lost=lost, pink=(.35, .6, .3, .75, .85, .25, .5, .3)[i]).done(); P['flower%d' % i] = (f, dict(face='top', back='under'), dict(trim=(-W, W, -W, W), shade=(.62, .60, .7), stations=2))
    for i in range(4):                                                                    # a petal for the flowers right before the lens: flat, true outline, veins
        f = Fine(); q, u, t = petal(np.random.RandomState(70 + i), 1., .82, 0, 0, 0, 41, 61, 0.); q = q * .017; q[..., 2] = .000018 * np.cos(u * 23 / (.35 + .65 * t)) * (1 - .4 * t) + .000030 * np.sin(13 * t + 5 * u * u) * u ** 2; f.add(q, grid_faces(41, 61), surf_normals(q) * [1, 1, 1], petal_colour(u, t, R, (.3, .5, .7, .45)[i], (.15, .3, .5, .9)[i]).reshape(-1, 3), .62, 1); P['petal%d' % i] = (f.done(), dict(face='top'), dict(scale=1.45, shade=(.9, .6, .7), stations=2))
    for i in range(2):                                                                    # stamens, from the side and from above
        r = np.random.RandomState(80 + i); f = Fine(); flower(f, r, open_=1., old=(.1, .7)[i], lost=5); g = f; P['stamens%d' % i] = (g.done(), dict(side='side'), dict(scale=1.45, trim=(-.0085, .0085, -.0002, .0125), shade=(.75, .6, .7), stations=2))
    for i in range(3): P['bud%d' % i] = (bud(Fine(), np.random.RandomState(90 + i), stalk=(.004 * (i - 1), 0, -.024)).done(), dict(side='side'), dict(shade=(.6, .6, .7), stations=2))
    for i in range(4):                                                                    # what holds a cluster together: scales, stalks, the backs of the calyces
        r = np.random.RandomState(100 + i); f = Fine(); scales(f, r, (0, 0, 0), (1, 0, 0)); n = (4, 5, 3, 4)[i]
        for k in range(n): a = (k / (n - 1) - .5) * 2 * math.radians(62) + r.normal() * .1; e = np.array([math.cos(a), math.sin(a), r.normal() * .1]); c = np.array([.005, 0, 0]) + e * .0315 * r.uniform(.9, 1.1); flower(f, r, c, e, 0, 1, 0, .4, 1, (.005, 0, 0), .5, 5, False)
        P['stalks%d' % i] = (f.done(), dict(face='top'), dict(shade=(.6, .6, .7), stations=2))
    for i in range(3):
        r = np.random.RandomState(120 + i); f = Fine(); V, F, N = sweep(np.array([[-.004, 0, 0], [.003, 0, 0], [.012, 0, .001]]), [.0016, .0018, .0010], 7); f.add(V, F, N, [.10, .055, .035])
        for k in range((2, 3, 4)[i]): a = r.normal() * .5 + (k - 1) * .75; leaf(f, r, (.004 + .003 * k, 0, .0005), (math.cos(a), math.sin(a), .35 + .3 * r.rand()), r.uniform(.018, .034))
        P['leaves%d' % i] = (f.done(), dict(face='top', side='side'), dict(shade=(.55, .6, .7), stations=2))
    page('bloom', P, 2048, 7600)
# ---- the page of flowering twigs
def sprig(seed, L=.135, step=.027, detail=.5, leafy=False):
    """a piece of a flowering twig along +x"""
    R = np.random.RandomState(seed); f = Fine(); P = bent((-.02, 0, 0), (1, R.normal() * .08, .04), L + .02, (0, 0, .05), R, 9, .22); V, F, N = sweep(P, np.linspace(.0030, .0016, 9) * (1 + .10 * R.normal(size=9)), 7); f.add(V, F, N, np.array([.105, .066, .046]) * np.repeat(R.uniform(.8, 1.2, 9), 7)[:, None]); n = int(L / step); az = R.rand() * 6.28
    for k in range(n): p, T = along(P, np.array([(k + .55 + R.normal() * .15) / n * .97 + .02])); az += 2.39996 + R.normal() * .3; X = frame_to(T[0]); d = nrm(X[0] * math.cos(az) + X[1] * math.sin(az) + T[0] * .45); cluster(f, R, p[0] + d * .002, d, R.choice([3, 4, 4, 5]), detail, .30, R.choice([0, 0, .2, .7]))
    if leafy: leaf(f, R, P[-1], P[-1] - P[-2] + [0, 0, .01], .026); leaf(f, R, P[-1], P[-1] - P[-2] + [0, .012, .004], .022)
    return f.done()
def page_sprig():
    from cards import page
    page('sprig', {k: (sprig(s, L, leafy=lf), dict(top='top', side='side', end='end'), dict(shade=(.50, .52, .8), stations=3)) for k, s, L, lf in (('a', 3, .135, False), ('b', 14, .135, True), ('c', 27, .120, False), ('d', 41, .145, False))}, 2048, 6000)
if __name__ == '__main__':
    from rast import set_num_threads
    set_num_threads(int(os.environ.get('CARD_THREADS', 24))); {'bloom': page_bloom, 'sprig': page_sprig}[sys.argv[1]]()
