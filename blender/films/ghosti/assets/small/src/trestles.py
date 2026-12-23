"""trestles.py: two low sawhorses, brothers. Beam 100 x 420 mm along Y, its top at 460.0 mm; four splayed legs housed in tapering gains cut in the beam's sides, their
outer edges in one plane with the end boards and the low rungs nailed across them; a stretcher tenoned through both rungs and wedged. trestle_1 has a mended foot.
Modelled as solids in millimetres (signed distances), so every arris is worn a little differently; saw kerfs and drill holes are then really cut."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from shop import *
sys.path.append(os.path.join(ASSETS, 'wood')); import woodlib as WL  # noqa: E402
TOP, HX, HY, DEPTH = 460.0, 50.0, 210.0, 75.0; n3 = WL.n3; unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
ROWS = [0.0425, 0.1255, 0.2075, 0.2915, 0.3745, 0.4575, 0.5444, 0.6274, 0.7109, 0.7925, 0.876, 0.959]                # the photographed boards, 2 m square
PLAN = {1: dict(foot=(155, 214), top=(45.5, 134), jit=(1.5, -2, 0, 2.5), seed=3, rows=dict(top=(4, .50), left=(5, .02), right=(7, .60), legs=((0, .10), (6, .22), (11, .55), (8, .30)), board=((9, .05), (1, .55)), rung=((10, .30), (2, .02)), bar=(3, .30)), mend=(1, -1)),
        2: dict(foot=(153, 213), top=(46.5, 131), jit=(-2, 1, 2, -1.5), seed=17, rows=dict(top=(3, .62), left=(9, .48), right=(2, .52), legs=((8, .62), (11, .08), (1, .12), (7, .04)), board=((6, .62), (10, .02)), rung=((5, .55), (9, .75)), bar=(7, .35)), mend=None)}

def marks(lo, hi, near, fine=1.0, wide=6.0, reach=5.0):
    """sample places from lo to hi: `fine` apart within `reach` of each value in near, `wide` apart elsewhere, passing smoothly"""
    x = [lo]
    while x[-1] < hi: d = min(abs(x[-1] - n) for n in near); x.append(x[-1] + min(wide, max(fine, fine + (d - reach) * .45)))
    return np.array(x)
def mesh(f, frame, grids, probe=4.0):
    """the zero surface of f (world mm) on a grid along the frame's own axes -> part (metres), normals from the field"""
    c, R = np.asarray(frame[0], float), np.asarray(frame[1], float); ix = [np.arange(len(g)) for g in grids]
    def pos(q): return np.stack([np.interp(q[..., k], ix[k], grids[k]) for k in range(3)], -1) @ R + c
    P, Q = WL.surface_nets(lambda q: f(pos(q)), (0, 0, 0), tuple(len(g) - 1 for g in grids), 1.0, 4); P = pos(P); Q = Q.astype(np.int64); g, v = WL.sdf_grad(f, P, .15); P = P - np.clip(v, -.5, .5)[:, None] * g / np.maximum((g * g).sum(1), 1e-9)[:, None]; g, _ = WL.sdf_grad(f, P, .25); N = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)
    A = P[Q]; fn = np.cross(A[:, 2] - A[:, 0], A[:, 3] - A[:, 1]); flip = (fn * N[Q].mean(1)).sum() < 0; Q = Q[:, ::-1] if flip else Q; edge = np.clip((f(P - N * probe) + probe) / probe * 1.5 - .12, 0, 1); cav = np.clip((probe - f(P + N * probe)) / probe * 1.4 - .10, 0, 1)
    return dict(V=P * MM, lv=Q.ravel().astype(np.int32), st=np.arange(len(Q)) * 4, N=N[Q.ravel()], mat=np.zeros(len(Q), np.int32), uv={}, attr=dict(edge=edge, cav=cav))
def obox(name, c, R, half):
    """an oriented box as a cutter (mm)"""
    s_ = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * half; v = (s_ @ np.asarray(R) + c) * MM; F_ = np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); F_ = F_ if np.linalg.det(np.asarray(R)) > 0 else F_[:, ::-1]; me = WL.make_mesh(name, v, [F_]); WL.store_normals(me, np.ones(6, bool), flip=True); return WL.obj(name, me)
def rnd(a, b, r): return np.minimum(np.maximum(a, b), -r) + np.sqrt(np.maximum(a + r, 0) ** 2 + np.maximum(b + r, 0) ** 2)
def plank(F, half, r, seed, wob=.6, dents=()):
    """a board in the frame F (rows: along, across, through; origin c): (field in world mm, local coordinates)"""
    c, R = F; R = np.asarray(R, float); g = np.random.default_rng(seed); L, W, H = half
    def loc(p): return (p - c) @ R.T
    def f(p, grow=0.0, soft=True):
        q = loc(p); a = np.abs(q) - np.array([L, W, H]) - grow
        if not soft: return a.max(-1)
        k = np.stack([q[..., 0] * .008, q[..., 1] * .035, q[..., 2] * .035], -1); a[..., 1] += wob * n3(k, seed, 2) + .3 * wob; a[..., 2] += .6 * wob * n3(k + 7, seed + 1, 2) + .2 * wob; rr = r * (1.0 + .55 * n3(q * .021 + 3, seed + 2, 2)); d = rnd(a[..., 1], a[..., 2], np.maximum(rr, .5)); d = rnd(d, a[..., 0], max(1.0, r * .7))
        for (x, y, z), nn, dep, w in dents: v = q - np.array([x, y, z], float); d = np.maximum(d, v @ unit(nn) + dep * np.exp(-(v[..., 0] / w) ** 2) - 6 * (1 - np.exp(-(v[..., 0] / w) ** 2)) - .8 * n3(q * .22, seed + 5, 2))
        return d
    return f, loc
def make(k, coll):
    S = PLAN[k]; g = np.random.default_rng(S['seed']); parts = []; fx, fy = S['foot']; tx_, ty = S['top']; legs = []
    ap, am = unit((tx_ - fx, -(fy - ty), TOP)), unit((-(tx_ - fx), -(fy - ty), TOP)); n0 = unit(np.cross(ap, am)); n0 = n0 if n0[1] > 0 else -n0                                                        # the plane both legs of an end lie in (for the +Y end)
    for i, (sx, sy) in enumerate(((1, -1), (-1, -1), (1, 1), (-1, 1))):
        j = S['jit'][i]; foot, top = np.array([sx * fx, sy * fy, 0.]), np.array([sx * tx_, sy * ty, TOP]); a = unit(top - foot); w = n0 * np.array([1, sy, 1.]) * sy; w = unit(w - a * (w @ a)); t = unit(np.cross(a, w)); t = t * np.sign(t[0] * sx); c = (foot + top) / 2 + a * 0; L = np.linalg.norm(top - foot) / 2 + 30
        ch = [((-L + 30 + g.uniform(60, 330), -30.5 * g.choice([-1, 1]), 11.5), (0, g.choice([-1, 1]) * 1.0, 1.0), g.uniform(2.5, 6), g.uniform(7, 16)) for _ in range(3)]; ch = [((x, 30.5 * np.sign(nn[1]), 11.5), nn, dp, wd) for (x, y, z), nn, dp, wd in ch]; ch = [] if S['mend'] == (sx, sy) else ch; legs.append(dict(c=c, R=(a, w, t), half=(L, 30.5 + .4 * j, 11.8), sx=sx, sy=sy, f=None, dents=ch))
        legs[-1]['f'], legs[-1]['loc'] = plank((c, legs[-1]['R']), legs[-1]['half'], 2.6, S['seed'] * 10 + i, .7, ch)
    # ---- the beam
    def beam(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; s = S['seed']; k1 = np.stack([x * .03, y * .007, z * .03], -1); sag = 1.1 * np.clip(.5 + .8 * n3(np.stack([x * .02, y * .012, z * 0], -1), s + 30, 2), 0, 1) * np.exp(-(y / 150) ** 2); top = z - TOP + sag; side = np.abs(x) - HX + .5 + .5 * n3(k1, s + 31, 2); bot = TOP - DEPTH - z + .4 + .4 * n3(k1 + 9, s + 32, 2); end = np.abs(y) - HY + .6 + .6 * n3(p * .03, s + 33, 2)
        rt = 4.2 + 2.6 * n3(np.stack([y * .021, x * .01, z * 0], -1), s + 34, 2); d = rnd(side, top, np.maximum(rt, 1.2)); d = np.maximum(d, rnd(side, bot, 2.2)); d = rnd(d, end, 3.0)
        for (cx, cy, cz), nn, dep, w in CH: v = p - np.array([cx, cy, cz], float); e = np.exp(-(v[..., 1] / w) ** 2) if abs(cy) < 200 else np.exp(-(v[..., 0] / w) ** 2); d = np.maximum(d, v @ unit(nn) + dep * e - 9 * (1 - e) - 1.1 * n3(p * np.array([.16, .05, .16]), s + 36, 2))
        return d
    CH = [((50, g.uniform(-90, 90), 460), (1, 0, 1), g.uniform(5, 8), g.uniform(14, 26)), ((-50, g.uniform(-100, 100), 460), (-1, 0, 1), g.uniform(4, 7), g.uniform(10, 22)), ((g.uniform(-25, 25), -210, 460), (0, -1, 1), g.uniform(6, 11), g.uniform(16, 26)), ((50, -210, 460), (1, -1, .8), g.uniform(8, 13), 60)]
    b = mesh(beam, ((0, 0, 0), np.eye(3)), (marks(-54, 54, (-50, 50), 1.1, 7, 8), marks(-215, 215, (-210, 210), 1.3, 3.4, 8), marks(380, 464, (385, 460), 1.1, 7, 7))); o = one('beam_', [b], [], coll); WL.put_attr(o.data, 'nrm', b['N'], 'CORNER'); y = -175.0; cut = [obox('n', l['c'], l['R'], np.array(l['half']) + (5, .32, .30)) for l in legs]
    while y < 180:                                                                              # saw kerfs: started at an arris, run out in the top; a few went right across
        y += g.uniform(16, 70); s_ = g.choice([-1, 1]); an = g.normal(0, .07); ln = g.uniform(14, 62) if g.random() < .8 else 110; wd = g.uniform(.65, 1.0); x0, x1 = s_ * 56, s_ * (56 - ln); q = np.array([(x0, y - wd), (x1, y + an * (x1 - x0) - wd * .6), (x1, y + an * (x1 - x0) + wd * .6), (x0, y + wd)]); u_, v_ = q[1] - q[0], q[2] - q[1]; q = q if u_[0] * v_[1] - u_[1] * v_[0] > 0 else q[::-1]; dp = g.uniform(3, 15); near = np.abs(q[:, 0] - x0) < 1; cut.append(WL.prism('k', q * MM, np.where(near, TOP - dp, TOP - (dp if ln > 100 else 0.6)) * MM, .47))
    for _ in range(8): x, y_, d_ = g.uniform(-40, 40), g.uniform(-190, 190), g.choice([3, 4, 5, 6, 8, 10]); dp = g.uniform(5, 26); cut.append(WL.cone('h', np.array([x + g.normal(0, .6), y_, TOP - dp]) * MM, np.array([x, y_, TOP + 5]) * MM, d_ / 2 * MM, d_ / 2 * MM, 20))
    for _ in range(2): z_, y_, d_ = g.uniform(405, 446), g.uniform(-60, 60), g.choice([6, 8, 10]); sx = g.choice([-1, 1]); cut.append(WL.cone('h', np.array([sx * 30, y_, z_]) * MM, np.array([sx * 56, y_, z_]) * MM, d_ / 2 * MM, d_ / 2 * MM, 20))
    o = WL.boolean(o, cut); say('cuts', len(cut)); WL.finish(o); at = {}
    for a_ in ('edge', 'cav'): q = np.empty(len(o.data.vertices), np.float32); o.data.attributes[a_].data.foreach_get('value', q); at[a_] = q
    b = final(o); b['attr'] = at; bpy.data.objects.remove(o); R = S['rows']; wrap(b); wood(b, (0, 1, 0), dict(z=R['top'], x=(R['left'], R['right'])), 0, g); parts.append(b)
    # ---- the legs, housed in it
    for i, l in enumerate(legs):
        a, w, t = l['R']; mend = S['mend'] == (l['sx'], l['sy']); u0, u1 = 78.0, 128.0
        def leg(p, l=l): z = p[..., 2]; return rnd(rnd(l['f'](p), z - (TOP - .3 - .10 * np.maximum(np.abs(p[..., 0]) - 40, 0)), 3.2), -z, 2.2)
        def split(p, l=l):                                                                        # < 0: the new foot, half-lapped over the old leg's end; > 0: the old wood
            q = l['loc'](p); h = q[..., 0] + l['half'][0] - 30; return np.maximum(np.minimum(h - u0, np.maximum(-q[..., 2] - .15, h - u1)), h - u1)
        Lh, Wh, Th_ = l['half']; ug = lambda *near: marks(-Lh + 12, Lh - 12, near, 1.6, 8, 12); wg, tg = marks(-Wh - 3, Wh + 3, (-Wh, Wh), .8, 7, 3.5), marks(-Th_ - 3, Th_ + 3, (-Th_, Th_), .8, 5, 3.2); FR = (l['c'], l['R']); foot_u, top_u = -Lh + 30, Lh - 30
        fo = (lambda p, leg=leg, split=split: rnd(leg(p), -(split(p) - .10), .35)) if mend else leg; q = mesh(fo, FR, (ug(foot_u, top_u) if not mend else marks(foot_u + 70, Lh - 12, (foot_u + u0, foot_u + u1, top_u), 1.0, 8, 6), wg, tg if not mend else marks(-Th_ - 3, Th_ + 3, (-Th_, 0, Th_), .7, 5, 3))); wood(q, a, dict(x=(R['legs'][i], (R['legs'][i][0], R['legs'][i][1] + .3)), y=(R['legs'][i][0], R['legs'][i][1] + .12)), 1, g, frame=(a, w, t)); parts.append(q)
        if mend:
            nf = lambda p, leg=leg, split=split: rnd(leg(p), split(p) + .10, .5); q = mesh(nf, FR, (marks(-Lh + 12, foot_u + u1 + 8, (foot_u, foot_u + u0, foot_u + u1), 1.0, 7, 6), wg, marks(-Th_ - 3, Th_ + 3, (-Th_, 0, Th_), .7, 5, 3))); wood(q, a, dict(new=True), 3, g, frame=(a, w, t)); parts.append(q)
            for s1, s2 in ((89, -13), (116, 12)): c = l['c'] + a * (s1 - l['half'][0] + 30) + w * s2 + t * l['half'][2]; parts.append(screw(c, t, a, g.uniform(0, 3)))
        for s1, s2 in ((TOP - 20, -14), (TOP - 47, 12)):                                          # two nails through each leg into the beam
            c = l['c'] + a * ((s1 - TOP / 2) / a[2]) + w * (s2 + g.normal(0, 2)) + t * (l['half'][2] - .25); parts.append(nail(c, t, g))
    # ---- end boards, rungs, the stretcher with its wedges
    for e, sy in enumerate((-1, 1)):
        n = unit(n0 * np.array([1, sy, 1.])); up = unit(np.cross(n, (1, 0, 0))); up = up * np.sign(up[2]); xh = np.array([1., 0, 0]); base = np.array([0, sy * fy, 0.]) + n * (30.5 + 1.2)                    # on the plane of the legs' outer edges, at the floor
        lx = lambda z: fx - z * (fx - tx_) / TOP + 11.5; vh = lambda z: z / up[2]
        for kind, z0, z1, th in (('board', 302, 384.2, 8.5), ('rung', 116, 156, 8.0)):
            v0, v1 = vh(z0), vh(z1); c = base + n * (th + .15) + up * (v0 + v1) / 2; hl = lx(z0) + (0 if kind == 'board' else 5); F = (c, (xh, up, n)); row = R[kind][e]; f0, loc = plank(F, (hl, (v1 - v0) / 2, th), 2.0, S['seed'] * 10 + 40 + e + 5 * (kind == 'rung'), .6, [((g.uniform(-60, 60), (v1 - v0) / 2, th), (0, 1, 1), 3.2, 10)])
            def f(p, f0=f0, loc=loc, kind=kind, z0=z0, z1=z1, v0=v0, v1=v1):
                d = f0(p); q = loc(p); 
                if kind == 'board': zz = z0 + (q[..., 1] + (v1 - v0) / 2) * up[2]; sl = np.abs(q[..., 0]) - (lx(zz) - 2.0); d = rnd(d, sl * .97, 2.0); d = rnd(d, p[..., 2] - (TOP - DEPTH - .1), 1.0)
                else: d = np.maximum(d, -np.maximum(np.abs(p[..., 0]) - 9.5, np.abs(p[..., 2] - 136) - 13.6))                          # the mortise
                return rnd(d, np.abs(p[..., 1]) - 249.4, 1.0)
            hv = (v1 - v0) / 2; q = mesh(f, F, (marks(-hl - 3, hl + 3, (-hl, -9.5, 9.5, hl) if kind == 'rung' else (-hl + 6, hl - 6), 1.0, 7, 5 if kind == 'rung' else 14), marks(-hv - 3, hv + 3, (-hv, -13.5, 13.5, hv) if kind == 'rung' else (-hv, hv), .8, 7, 3.4), marks(-th - 3, th + 3, (-th, th), .8, 5, 3))); wood(q, xh, dict(y=row, z=(row[0], row[1] + .1)), 1, g, frame=(xh, up, n)); parts.append(q)
            for sx in (-1, 1):
                for m, (dz) in enumerate(((z1 - z0) * .27, (z1 - z0) * .74) if kind == 'board' else ((z1 - z0) * .5,)): z_ = z0 + dz; x_ = sx * (lx(z_) - 14 + g.normal(0, 2)); parts.append(nail(base + n * (2 * th - .1) + up * vh(z_) + xh * x_, n, g))
    ye = lambda z: fy - z * (fy - ty) / TOP                                                                                 # leg centre at a height
    en = [(np.array([0, sy * fy, 0.]) + unit(n0 * np.array([1, sy, 1.])) * 31.7, unit(n0 * np.array([1, sy, 1.]))) for sy in (-1, 1)]; yout = ye(136) + 31.7 + 16 + 5.0
    def bar(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; k1 = np.stack([x * .04, y * .006, z * .04], -1); ax = np.abs(x) - 9.0 + .3 * n3(k1, S['seed'] + 50, 2); az = np.abs(z - 136) + .4 * n3(k1 + 5, S['seed'] + 51, 2); out = np.maximum(*[(p - b0) @ n_ for b0, n_ in en]) + .1; body = np.maximum(rnd(ax, az - 22, 1.8), out); d = rnd(np.minimum(body, rnd(ax, az - 13, 1.0)), np.abs(y) - yout, 1.2); return np.maximum(d, -np.maximum(np.maximum(np.abs(x - .1) - 1.62, np.abs(z - 136) - 12.2), (yout - 14.6) - np.abs(y)))      # shoulders cut to the slant of the rungs
    ys = ye(136) + 31.7; q = mesh(bar, ((0, 0, 136), np.stack([np.array([0, 1., 0]), np.array([1., 0, 0]), np.array([0, 0, 1.])])), (marks(-yout - 3, yout + 3, (-yout, -yout + 14.6, -ys, ys, yout - 14.6, yout), 1.0, 8, 7), marks(-12, 12, (-9, -1.6, 1.8, 9), .6, 3, 1.6), marks(-25, 25, (-22, -13, 13, 22), .8, 6, 2.5))); wood(q, (0, 1, 0), dict(x=(R['bar'], (R['bar'][0], R['bar'][1] + .1)), z=(R['bar'][0], R['bar'][1] + .2)), 1, g); parts.append(q)
    for sy in (-1, 1):                                                                            # a walnut wedge standing in each tenon's end
        w0 = hs.prism_section('w', [(sy * (yout - 14), 124.5), (sy * (yout - 14), 147.5), (sy * (yout + 1.6), 147.0), (sy * (yout + 1.6), 125.2)], -1.3, 1.5); q = rounds(w0, lambda m, c, a, b: .4 if c else 0, 2); q['mat'][:] = 4; parts.append(q)
    # ---- glue that ran, paint that dripped (thin beads lying on the sides)
    for m, sx, y_, z1, L, wd in [(5, g.choice([-1, 1]), g.uniform(-190, 190), g.uniform(440, 453), g.uniform(12, 44), g.uniform(1.8, 3.4)) for _ in range(5)] + [(6, g.choice([-1, 1]), g.uniform(-190, 190), g.uniform(436, 452), g.uniform(10, 40), g.uniform(1.6, 2.8)) for _ in range(4)]:
        if any(l['sx'] == sx and abs(y_ - l['sy'] * (ty + 6)) < 46 for l in legs): continue
        parts.append(drip(sx, y_, z1, L, wd, m, g))
    for l in legs:                                                                                # squeezed out of the housing
        if g.random() < .8: a, w, t = l['R']; s2 = -np.sign(w[1]) * l['sy']; parts.append(drip(l['sx'], (l['c'] + a * ((TOP - 18 - TOP / 2) / a[2]) + w * s2 * 34.8)[1], TOP - g.uniform(16, 30), g.uniform(12, 30), 2.3, 5, g))
    [p.setdefault('uv', {}) for p in parts]; [p.setdefault('attr', {}) for p in parts]; nails = [p['c'] for p in parts if 'c' in p]
    for p in parts[:1 + 4 + 1 + 6]:
        if 'edge' in p['attr'] and len(nails): V = p['V']; st = np.zeros(len(V)); [np.maximum(st, np.exp(-(((V - c) @ np.array([1, 1, 0]) * 0 + np.linalg.norm((V - c) * np.array([1, 1, .55]), axis=1)) / .0065) ** 2), out=st) for c in nails]; p['attr']['stain'] = st
    o = one(f'trestle_{k}', parts, materials(k), coll, ('UVMap', 'wrap')); return o

def wrap(p):
    """the beam unrolled: u along it (430 mm), v round it (75 left side, 100 top, 75 right side)"""
    V, N = p['V'][p['lv']] / MM, p['N']; tot = np.diff(np.append(p['st'], len(p['lv']))); fn = np.repeat(np.add.reduceat(N, p['st'], 0), tot, 0); up = np.abs(fn[:, 2]) >= np.abs(fn[:, 0]); v = np.where(up, 125 + V[:, 0], np.where(fn[:, 0] < 0, 75 - (TOP - V[:, 2]), 175 + (TOP - V[:, 2]))); p['uv']['wrap'] = np.stack([V[:, 1] / 430 + .5, 1 - v / 250], 1)
def wood(p, along, rows, slot, g, frame=None):
    """lays each long face on one photographed board at real size, the grain along `along`; ends get the sawn-end picture"""
    V, N = p['V'][p['lv']], p['N']; tot = np.diff(np.append(p['st'], len(p['lv']))); f = np.add.reduceat(N, p['st'], 0); f = f / np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-9); a = unit(along); R = np.stack(frame) if frame is not None else np.stack([a, np.array([1., 0, 0]), np.array([0, 0, 1.])]); q = (V - p['V'].mean(0)) @ R.T; m = np.abs(f @ R.T); end = (m[:, 0] > .72) & ((m[:, 0] > m[:, 1]) & (m[:, 0] > m[:, 2])); side = m[:, 1] > m[:, 2]; E, Sd = np.repeat(end, tot), np.repeat(side, tot); sg = np.repeat((f @ R[1]) > 0, tot); uv = np.zeros((len(V), 2)); p['mat'] = np.where(end, 2 if slot != 3 else 3, slot).astype(np.int32)
    if rows.get('new'): uv[:, 0] = .30 + q[:, 0] / .60; uv[:, 1] = np.where(Sd, .5 + q[:, 2] / .1025 * .9, .52 + q[:, 1] / .1025 * .9); p['uv']['UVMap'] = uv; return p
    def lay(mask, row, across): r, x = row; uv[mask, 0] = x + .13 + q[mask, 0] / 2.0; uv[mask, 1] = 1 - (ROWS[r % 12] + .0415 + np.clip(across[mask], -.078, .078) / 2.0)
    broad = rows.get('z') or rows.get('x')[0] if frame is None else None
    if frame is None: lay(~Sd, rows['z'], q[:, 1]); lay(Sd & sg, rows['x'][1], q[:, 2]); lay(Sd & ~sg, rows['x'][0], q[:, 2])
    elif 'x' in rows: sg2 = np.repeat((f @ R[2]) > 0, tot); lay(~Sd & sg2, rows['x'][0], q[:, 1]); lay(~Sd & ~sg2, rows['x'][1], q[:, 1]); lay(Sd, rows['y'], q[:, 2] + .03)
    else: sg2 = np.repeat((f @ R[2]) > 0, tot); lay(~Sd & sg2, rows['y'], q[:, 1]); lay(~Sd & ~sg2, rows['z'], q[:, 1]); lay(Sd, (rows['z'][0], rows['z'][1] + .2), q[:, 2] - .02)
    i, j = g.integers(0, 2, 2); uv[E, 0] = (j + .5) / 2 + np.clip(q[E, 1], -.075, .075) / .32; uv[E, 1] = 1 - ((i + .5) / 2 - np.clip(q[E, 2], -.075, .075) / .32); p['uv']['UVMap'] = uv; return p
def onto(p, c, n, spin=0.0):
    n = unit(n); x = unit(np.cross((0, 0, 1.) if abs(n[2]) < .9 else (1., 0, 0), n)); y = np.cross(n, x); cs, s = math.cos(spin), math.sin(spin); R = np.stack([x * cs + y * s, -x * s + y * cs, n]); p['V'] = p['V'] @ R + np.asarray(c) * MM; p['N'] = p['N'] @ R; p['c'] = np.asarray(c) * MM; return p
def nail(c, n, g):
    """the head of an old cut nail, hammered: not round, not quite flat, a hair under or over the wood"""
    seg = 14; a = np.arange(seg) * 2 * math.pi / seg; r = 3.0 * (1 + .10 * np.cos(2 * a + g.uniform(0, 6)) + .06 * np.cos(3 * a + g.uniform(0, 6))); pr = ((0.02, .62), (.45, .60), (.80, .42), (.98, .12), (1.0, -.35)); P = np.stack([np.stack([r * k * np.cos(a), r * k * np.sin(a) * .86, np.full(seg, z) + .10 * k * np.cos(a + 1)], -1) for k, z in pr]); p = grid_part(P * MM, {}, 4 if False else 7, closed_u=True, flip=True); return onto(p, np.asarray(c) - unit(n) * g.uniform(.0, .28), n, g.uniform(0, 3))
def screw(c, n, along, spin):
    """a slotted countersunk screw"""
    o = hs.prism_plan('s', [(4.1 * math.cos(t), 4.1 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 32, endpoint=False)], -.72, .16); o = hs.boolean(o, hs.box('c', (-9, -.55, -.52), (9, .55, 2)), 'DIFFERENCE'); p = rounds(o, lambda m, cv, a, b: .22 if cv and m.z > -.5 else 0, 2); p['mat'][:] = 8; return onto(p, c, n, spin)
def drip(sx, y, z1, L, wd, mat, g):
    b = np.linspace(0, 1, 26); a = np.linspace(-1, 1, 11); w = wd * (.55 + .30 * np.exp(-b * 7) + .55 * np.exp(-((b - .93) / .10) ** 2)) * np.sqrt(np.clip(np.minimum(b / .03, (1 - b) / .045), 0, 1)); h = (.45 + .30 * b + .75 * np.exp(-((b - .92) / .11) ** 2)) * np.clip(np.minimum(b / .06, 1), 0, 1); cx = 1.0 * np.sin(b * 3 + y) * L / 40; A, Bb = np.meshgrid(a, b); H = h[:, None] * np.sqrt(np.clip(1 - A ** 2, 0, 1)) * np.sqrt(np.clip((1 - Bb) / .05, 0, 1)); P = np.stack([sx * (HX - .75 + H * 1.25), y + cx[:, None] + A * w[:, None], z1 - Bb * L], -1); return grid_part(P * MM, {}, mat, flip=sx < 0)

# ------------------------------------------------------------------------------------------------ surfaces
def tx(M, f, vec, color=False, ext='REPEAT'): n = M.tex(os.path.join(TEX, f), vec, color=color, interp='Linear'); n.extension = ext; return n.outputs[0]
def layers(M, c, r, h, dist, k, new=False):
    """what every board has been through: greyed, rubbed pale and smooth on the arrises, dirt where nothing wipes, dust on what faces up, rust round the nails"""
    P = M.obj(); e, cav, st = M.attr('edge').outputs['Fac'], M.attr('cav').outputs['Fac'], M.attr('stain').outputs['Fac']; big, mid, fine = M.noise(P, 5., 4., rough=.55), M.noise(P, 38., 5., rough=.62), M.noise(P, 260., 4., rough=.62); z = M.sep(P)[2]
    c = M.value(c, M.add(.80, M.mul(M.sub(big, .3), .55))); worn = M.mul(e, M.sm(M.add(M.mul(mid, .7), M.mul(fine, .3)), .36, .60)); c = M.mixc(M.mul(worn, .55 if not new else .2), c, (.330, .245, .165, 1.)); c = M.mixc(M.mul(M.mul(cav, M.sm(mid, .2, .55)), .75), c, (.022, .016, .011, 1.)); c = M.mixc(M.mul(M.inv(M.sm(M.add(z, M.mul(M.sub(mid, .5), .05)), .0, .075)), .50 if not new else .25), c, (.055, .040, .028, 1.)); c = M.mixc(M.mul(st, M.sm(fine, .25, .7)), c, (.030, .016, .009, 1.))
    d = M.mul(M.mul(M.sm(M.wnz()[2], .55, .95), M.sm(mid, .34, .72)), .34); c = M.mixc(d, c, (.300, .255, .200, 1.)); r = M.mixf(M.mul(worn, .7), r, .46); r = M.mixf(d, r, .92); M.bump(M.add(h, M.mul(M.sub(fine, .5), .10)), dist, 1.0); return c, r
def old_wood(name, tone, wrap_=None, paint=(.10, .165, .205)):
    M = PH.Mat(name); u = M.uv('UVMap'); c = M.tint(tx(M, 'pine_col.jpg', u, True), tone); h = M.m('ADD', tx(M, 'pine_h.jpg', u), 0.0); r = M.add(.66, M.mul(M.sub(h, .5), .5)); 
    if wrap_:
        w = M.uv('wrap'); m = M.sep(tx(M, f'beam_{wrap_}.png', w, ext='EXTEND')); hh = tx(M, f'beam_{wrap_}h.png', w, ext='EXTEND'); fine = M.noise(M.obj(), 300., 4., rough=.6); lay = lambda q, lo, hi: M.mul(M.sm(q, lo, hi), M.sm(M.add(fine, M.mul(h, .5)), .48, .60))
        a, b_, g_ = lay(m[0], .25, .7), lay(m[1], .25, .7), M.sm(m[2], .3, .8); c = M.mixc(M.mul(a, .88), c, (.500, .465, .395, 1.)); c = M.mixc(M.mul(b_, .92), c, (*paint, 1.)); c = M.mixc(M.mul(g_, .62), c, M.tint(c, (.62, .42, .20))); r = M.mixf(M.mx(a, b_), r, .58); r = M.mixf(g_, r, .24); h = M.add(M.mul(h, .55), M.mul(hh, 1.45)); c, r = layers(M, c, r, h, .0011, 1)
    else: c, r = layers(M, c, r, h, .0008, 1)
    return finish(M, c, r, 0., (.30, .24, .17), **{'Specular IOR Level': .35})
def end_wood(name, tone): M = PH.Mat(name); u = M.uv('UVMap'); c = M.tint(tx(M, 'pine_end.jpg', u, True), tone); h = tx(M, 'pine_end_h.jpg', u); h = M.m('ADD', h, 0.); c, r = layers(M, c, .84, h, .0009, 1); return finish(M, c, r, 0., (.20, .15, .10), **{'Specular IOR Level': .25})
def new_wood(name='trestle.new_foot'): M = PH.Mat(name); u = M.uv('UVMap'); c = M.tint(tx(M, 'pine_new.jpg', u, True), (.92, .88, .80)); h = M.m('ADD', tx(M, 'pine_new_h.jpg', u), 0.); c, r = layers(M, c, .60, h, .0004, 1, True); return finish(M, c, r, 0., (.58, .42, .25))
def simple(name, col, rough, metal=0., spots=None, **ex):
    M = PH.Mat(name); P = M.obj(); n, f = M.noise(P, 420., 4., rough=.65), M.noise(P, 2200., 3., rough=.6); c = M.mixc(M.sm(n, .38, .66), (*col, 1.), (*(spots or tuple(v * .6 for v in col)), 1.)); M.bump(f, .00012, .8); return finish(M, c, M.add(rough, M.mul(M.sub(n, .5), .25)), metal, tuple(min(1, v * 1.6) for v in col), **ex)
_shared = {}
def materials(k):
    tone = {1: (1.0, .97, .92), 2: (.90, .91, .93)}[k]
    if not _shared or any(m.name not in bpy.data.materials for m in list(_shared.values())[:1]): _shared.update(new=new_wood(), wedge=simple('trestle.wedge', (.075, .042, .024), .5), glue=simple('trestle.glue', (.30, .165, .050), .20, 0., (.42, .27, .11), **{'Coat Weight': .4, 'Coat Roughness': .12, 'Subsurface Weight': .35, 'Subsurface Scale': .0015}), nail=simple('trestle.nail', (.040, .028, .022), .62, .75, (.095, .038, .016)), screw=simple('trestle.screw', (.50, .47, .42), .33, 1., (.33, .29, .24)))
    drips = simple(f'trestle.paint_{k}', (.50, .465, .395) if k == 1 else (.42, .27, .065), .5, 0., (.44, .40, .33) if k == 1 else (.36, .22, .05))
    return [old_wood(f'trestle.beam_{k}', tone, k, (.095, .160, .200) if k == 1 else (.40, .255, .060)), old_wood(f'trestle.wood_{k}', tuple(v * w for v, w in zip(tone, (.92, .90, .88)))), end_wood(f'trestle.end_{k}', tone), _shared['new'], _shared['wedge'], _shared['glue'], drips, _shared['nail'], _shared['screw']]
def build(coll='TRESTLES'):
    hs.start('bench', scene=bpy.context.scene); out = [make(k, coll) for k in (1, 2)]; [bpy.data.collections.remove(bpy.data.collections[c]) for c in ('bench', 'bench_tmp') if c in bpy.data.collections]; out[0].location = (-.45, -1.02, 0); out[1].location = (.45, -1.02, 0); return out
if __name__ == '__main__': fresh(); build(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tmp', 'trestles.blend'))
