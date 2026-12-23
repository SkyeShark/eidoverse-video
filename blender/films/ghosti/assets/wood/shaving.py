"""shaving.py: the ribbon that comes off my plane, and what lies about afterwards.

    import sys; sys.path.insert(0, '<this folder>')
    import shaving
    shaving.make_shaving(scene, plane_obj, strokes=[(24, 70)], plank=bpy.data.objects['plank_raw'], floor=0.0, surfaces=[(x0, x1, y0, y1, z)])
    shaving.shavings_pile(collection); shavings_scatter(collection); sawdust(collection)

make_shaving reads the plane's own animation (any parent, any keys), works the ribbon out once and writes it as absolute shape
keys with one keyed `eval_time`: every frame renders alone, sub-frames move, nothing runs at render time.
Run as a script it builds shaving.blend and the test pictures: shaving.py -- [--still f,f] [--film] [--samples n] [--tag x]
"""
import math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import woodlib as W
import ribbon as RB
from ribbon import n1, sstep

ASH_LOG = [1, 0, 0, 0.92, -0.010, 1, 0, 0.080, -0.0105, 0, 1, 0.0507]                # where the ash board sat in its tree (bench.py)
ACROSS = 11


def material(name='wood_shaving_ash', through=True):
    """a tenth of a millimetre of ash: it scatters, it lets the lamp through, its pores let through more. through: its shadow lets
    light on to the next turn (the ribbon on the plane); the curls lying about do without, which renders much faster"""
    name = name if through else name + '_lying'; m = bpy.data.materials.get(name)
    if m:
        return m
    m, nb, out = W.new_mat(name)
    w = W.solid_wood(nb, nb.attr('log').outputs['Vector'], dict(W.ASH, pore_dark=0.42, contrast=0.60), oil=0.0)
    col = nb.v('MULTIPLY', w['col'], (1.04, 0.985, 0.84))
    uv = nb.sep(nb.new('ShaderNodeUVMap', uv_map='UVMap').outputs[0])                 # u along (metres), v across 0..1
    # the cap iron breaks its back every millimetre or so: fine creases across the ribbon
    crease = nb.noise(nb.comb(nb.mul(uv[0], 780.0), nb.mul(uv[1], 3.2), 0.5), 2.0, 0.6); ripple = nb.noise(nb.comb(nb.mul(uv[0], 150.0), nb.mul(uv[1], 1.6), 4.5), 2.0, 0.5)
    h = nb.add(nb.add(nb.mul(nb.sub(crease, 0.5), 0.00016), nb.mul(nb.sub(ripple, 0.5), 0.00090)), nb.mul(w['height'], 0.6))
    bp = nb.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 1.0; nb.put(bp.inputs['Height'], h); N = bp.outputs[0]
    thin = nb.mad(nb.sub(ripple, 0.5), 0.55, 1.0)
    p = nb.new('ShaderNodeBsdfPrincipled'); nb.put(p.inputs['Base Color'], nb.scalec(col, nb.mad(nb.sub(crease, 0.5), 0.22, 0.98))); nb.put(p.inputs['Roughness'], nb.mad(w['fibre'], 0.2, 0.42)); nb.put(p.inputs['Normal'], N)
    nb.put(p.inputs['Specular IOR Level'], 0.35)
    t = nb.new('ShaderNodeBsdfTranslucent'); glow = nb.mixc(nb.mul(w['pore'], 0.7), nb.v('MULTIPLY', col, (1.18, 0.93, 0.62)), (0.98, 0.80, 0.52)); nb.put(t.inputs['Color'], nb.scalec(glow, thin)); nb.put(t.inputs['Normal'], N)
    mx = nb.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.38; nb.L.new(p.outputs[0], mx.inputs[1]); nb.L.new(t.outputs[0], mx.inputs[2])
    out.inputs['Thickness'].default_value = 0.0; m.use_backface_culling = False; m.surface_render_method = 'DITHERED'
    if not through:
        m.use_transparent_shadow = False; nb.L.new(mx.outputs[0], out.inputs['Surface']); return m
    # light goes on through it to the turn behind
    lp = nb.new('ShaderNodeLightPath'); tr = nb.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (1.0, 0.80, 0.52, 1); m2 = nb.new('ShaderNodeMixShader')
    nb.put(m2.inputs[0], nb.mul(lp.outputs['Is Shadow Ray'], 0.27)); nb.L.new(mx.outputs[0], m2.inputs[1]); nb.L.new(tr.outputs[0], m2.inputs[2]); nb.L.new(m2.outputs[0], out.inputs['Surface'])
    m.use_transparent_shadow = True
    return m


def cross(s, F, width, seed, curl=1.0, ends=(True, True), half=ACROSS):
    """offsets of a ribbon's section from its middle line: across (fraction of half width) and out of its face, (K, half)"""
    v = np.linspace(-1, 1, half)[None]; S = s[-1]
    ed = []
    for e in (0, 1):
        a = 1 - 0.030 * (0.5 + 0.5 * n1(s / 0.030, seed + 3 + e, 3)) - 0.016 * np.abs(n1(s / 0.0042, seed + 7 + e, 2))
        nick = np.maximum(n1(s / 0.019 + 5 * e, seed + 11 + e, 2) - 0.50, 0) * 0.42                  # where the grain tore
        ed.append(a - nick)
    tip = np.ones_like(s)
    if ends[0]:
        tip = tip * np.sqrt(np.clip(s / 0.030, 0.0, 1)) ** 1.2
    if ends[1]:
        tip = tip * np.clip((S - s) / 0.012, 0.0, 1) ** 0.6
    wid = np.where(v < 0, ed[0][:, None], ed[1][:, None]) * (0.08 + 0.92 * tip[:, None])
    y = v * wid * width / 2
    cup = 0.0022 * (width / 0.05) * curl * (0.55 + 0.45 * n1(s / 0.09, seed + 21))[:, None] * v ** 2
    z = cup + 0.00075 * W.n3(np.stack(np.broadcast_arrays(s[:, None] / 0.016, v * 1.4, 0.3), -1), seed + 31, 2) * (0.35 + 0.65 * v ** 2)
    return y, z


def strip(name, X, F, s, width, seed, log, mat, col, on=None, **kw):
    """the ribbon's mesh from its middle line and frames; on: how much of the cockle is let through, per node"""
    y, z = cross(s, F, width, seed, **kw)
    if on is not None:
        z = z * on[:, None]
    P = X[:, None] + y[..., None] * F[:, None, :, 2] + z[..., None] * F[:, None, :, 1]
    K, m = y.shape; me = W.make_mesh(name, P.reshape(-1, 3), [W.grid_faces(K, m, closed_v=False)])
    W.put_attr(me, 'log', log.reshape(-1, 3), 'POINT')
    uv = np.stack(np.broadcast_arrays(s[:, None], np.linspace(0, 1, m)[None]), -1).reshape(-1, 2)[W.loops(me)]; me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    me.shade_smooth(); o = W.obj(name, me, col, [mat]); return o, (y, z)


def sample(scene, ob, f0, f1, sub):
    """the object's world matrices, `sub` steps a frame, from its own animation"""
    keep = scene.frame_current; M = []
    for f in range(f0 - 1, f1 + 2):
        scene.frame_set(f); M.append(np.array(ob.matrix_world))
    scene.frame_set(keep); M = np.array(M); n = (f1 - f0) * sub + 1; t = np.arange(n) / sub + 1; i = np.minimum(t.astype(int), len(M) - 3); f = (t - i)[:, None]
    p = M[:, :3, 3]; a, b, c, d = p[i - 1], p[i], p[i + 1], p[np.minimum(i + 2, len(M) - 1)]
    out = np.tile(np.eye(4), (n, 1, 1)); out[:, :3, 3] = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
    R = M[i, :3, :3] * (1 - f[..., None]) + M[i + 1, :3, :3] * f[..., None]; x = R[:, :, 0] / np.linalg.norm(R[:, :, 0], axis=1, keepdims=True); z = np.cross(x, R[:, :, 1]); z /= np.linalg.norm(z, axis=1, keepdims=True)
    out[:, :3, 0], out[:, :3, 1], out[:, :3, 2] = x, np.cross(z, x), z
    return out


def bake_keys(o, frames, coords_of):
    """absolute shape keys, one a frame, played by one keyed eval_time"""
    me = o.data; o.shape_key_add(name='Basis', from_mix=False)
    for f in frames[1:]:
        o.shape_key_add(name=f'f{f}', from_mix=False)
    ks = me.shape_keys; ks.use_relative = False
    for i, kb in enumerate(ks.key_blocks):
        c = coords_of(i).astype(np.float32); kb.data.foreach_set('co', c.ravel()); kb.interpolation = 'KEY_LINEAR'
        if i == 0:
            me.vertices.foreach_set('co', c.ravel())
    at = [kb.frame for kb in ks.key_blocks]
    for i in (0, len(frames) - 1):
        ks.eval_time = at[i]; ks.keyframe_insert('eval_time', frame=frames[i])
    for fc in curves(ks):
        fc.extrapolation = 'CONSTANT'
        for k in fc.keyframe_points:
            k.interpolation = 'LINEAR'
    me.update()


def curves(idb):
    a = idb.animation_data.action
    if hasattr(a, 'layers') and len(a.layers):
        return [fc for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
    return list(a.fcurves)


def key(o, path, v, frame, index=-1, interp='CONSTANT'):
    if path.startswith('["'):
        if index >= 0:
            o[path[2:-2]][index] = v
        else:
            o[path[2:-2]] = v
    else:
        setattr(o, path, v)
    o.keyframe_insert(path, index=index, frame=frame)


def make_shaving(scene, plane_obj, strokes=((1, 48),), width=0.05, plank=None, floor=0.0, surfaces=(), side=-1, throw=0.55, seed=3, fall_frames=64, hand=None,
                 rise_deg=112.0, stand=0.17, curl=0.0105, grow=0.031, stiff=5.5, thickness=0.00019, reveal=True, collection=None, mat=None, name='shaving', substeps=10, each=(), solid=None, **fall):
    """One ribbon a stroke. strokes: [(first, last)] frames in which the plane is cutting, moving along its own +X with its sole
    (z = 0) on the wood. plank: the board it comes off (`plank_raw`): the ribbon carries that board's own grain, and with
    `reveal` its rough skin is gone behind the iron. floor, surfaces [(x0, x1, y0, y1, z)]: world heights it may land on.
    side: -1 it leans and falls to the plane's right (-Y), +1 to its left; throw: how hard (m/s). seed: another ribbon.
    hand: ((x, y, z) in the plane's space, radius) a ball it must not enter (default: the hand on the horn).
    rise_deg: the slope it leaves the throat at (90 straight up; 112 leans it back over the iron, so the coil hangs clear of both hands);
    stand: how far it rises before it curls (m); curl: the radius of the first turn; grow: how fast the turns widen; stiff: how well
    it holds itself up. fall: how it lets go of the plane and tips over (ribbon.simulate: slip, hop, tumble, along, balls); each: one dict a stroke, that stroke's own
    seed, throw, tumble ...; solid: from so many frames after the cut on it wears the cheaper wood whose shadow is whole (the thin one lets some light through its shadow,
    grain by grain: on the bench that looked like sprayed sand). -> [objects]"""
    col = collection or scene.collection; mat = mat or material(); fps = scene.render.fps / scene.render.fps_base; made = []
    A = np.array(plank['log_m'] if plank is not None and 'log_m' in plank else ASH_LOG, float).reshape(3, 4)
    inv = np.linalg.inv(np.array(plank.matrix_world)) if plank is not None else None
    for si, (f0, f1) in enumerate(strokes):
        own = dict(fall, **(each[si] if si < len(each) else {})); sd, th = own.pop('seed', seed + 101 * si), own.pop('throw', throw); last = f1 + fall_frames; M = sample(scene, plane_obj, f0, last, substeps); ns = (f1 - f0) * substeps + 1
        r = RB.simulate(M, 1 / fps / substeps, ns, width=width, side=float(side), seed=sd, throw=th, floor=floor, boxes=surfaces, hand=hand, rise_deg=rise_deg, r0=curl, grow=grow, stiff=stiff, thick=thickness, stem=(0.47 * stand, 1.5 * stand), **own)
        s, L = r['s'], r['L']; K = len(s); y, z = cross(s, None, width, sd)
        # where every bit of it was in the board
        j = np.searchsorted(L[:ns], s).clip(0, ns - 1); born = M[j][:, None, :3, 3] + y[..., None] * M[j][:, None, :3, 1]
        if inv is not None:
            born = born @ inv[:3, :3].T + inv[:3, 3]
        else:
            born = np.stack(np.broadcast_arrays(s[:, None] - 0.4, y - 0.10, 0.045), -1)
        log = born @ A[:, :3].T + A[:, 3]; frames = list(range(f0, last + 1))

        def coords(i):
            q = min(i * substeps, len(L) - 1); X, F = r['X'][q], r['F'][q]; on = sstep(L[q] - s + (1.0 if i > f1 - f0 else 0.0) * 0.02, 0.012, 0.060)[:, None] if i <= f1 - f0 else 1.0
            return (X[:, None] + y[..., None] * F[:, None, :, 2] + (z * on)[..., None] * F[:, None, :, 1]).reshape(-1, 3)
        o, _ = strip(f'{name}_{si + 1}', r['X'][0], r['F'][0], s, width, sd, log, mat, col)
        bake_keys(o, frames, coords); o['length'] = float(r['Ltot'])
        for a in ('hide_render', 'hide_viewport'):
            key(o, a, True, f0 - 1); key(o, a, False, f0)
        if solid is not None:                                                           # the same ribbon a second time (one mesh, one motion), seen from then on
            o2 = bpy.data.objects.new(o.name + '_lying', o.data); col.objects.link(o2); o2.material_slots[0].link = 'OBJECT'; o2.material_slots[0].material = material(through=False)
            for a in ('hide_render', 'hide_viewport'):
                key(o, a, True, f1 + solid); key(o2, a, True, f0 - 1); key(o2, a, False, f1 + solid)
        made.append(o)
        if plank is not None and reveal:
            plank.visible_shadow = False                                            # the planed board under it, the same shape, casts for both
            for m_ in plank.data.materials:
                m_.use_transparent_shadow = False
            plan = lambda q: np.array(inv[:3, :3] @ M[q, :3, 3] + inv[:3, 3]); k = next((k for k in range(1, 9) if f'lane_{k}' in plank and plank[f'lane_{k}'][2] < -8.0 and plank[f'lane_{k}'][1] == 0.0), 8)
            p0 = plan(0); p = f'["lane_{k}"]'; w = width / 2 * 0.985
            plank[f'lane_{k}'] = [float(p0[1] - w), float(p0[1] + w), -9.0]
            plank.keyframe_insert(p, index=2, frame=f0 - 1)
            for f in range(f0, f1 + 1):
                plank[f'lane_{k}'][2] = float(plan((f - f0) * substeps)[0]); plank.keyframe_insert(p, index=2, frame=f)
            for fc in curves(plank):
                if f'lane_{k}' in fc.data_path:
                    for q in fc.keyframe_points:
                        q.interpolation = 'LINEAR' if q.co.x >= f0 else 'CONSTANT'
    return made


# ------------------------------------------------------------------------------------------------ what lies about
def curl_shape(rng, L=None, ds=0.0035):
    """one fallen curl, at rest: -> (X, F, s, width)"""
    q = rng.uniform(); L = L or float(rng.uniform(0.38, 0.80) if q < 0.24 else rng.uniform(0.14, 0.36) if q < 0.68 else rng.uniform(0.05, 0.13)); s = np.arange(0, L, ds); kind = rng.uniform(); sd = int(rng.integers(1e6))
    if kind < 0.60:
        rc = rng.uniform(0.0075, 0.014) + rng.uniform(0.030, 0.085) * s                   # rolled up: tight where the cut began
    elif kind < 0.85:
        rc = rng.uniform(0.016, 0.034) * (1 + 0.35 * n1(s / 0.10, sd + 5))               # a ringlet
    else:
        rc = rng.uniform(0.035, 0.080) * (1 + 0.5 * n1(s / 0.14, sd + 5))                 # hardly curled: a loose strip
    k = (1 + 0.28 * n1(s / 0.05, sd)) / rc; t = rng.uniform(-1, 1) * (4.0 + 13.0 * rng.uniform()) * (0.7 + 0.5 * n1(s / 0.09, sd + 1)) * (0.012 / rc) ** 0.5
    for _ in range(rng.integers(0, 3)):                                              # broken-backed: a kink where it was stepped on or torn
        c = rng.uniform(0.12, 0.88) * L; k = k + rng.choice([-1, 1]) * rng.uniform(35, 120) * np.exp(-((s - c) / 0.004) ** 2)
    om = np.stack([t, 0 * k, k], 1); F, X = RB.chain(np.eye(3), np.zeros(3), om[:-1], np.full(len(s) - 1, ds)); w = float(rng.choice([0.050, 0.046, 0.038, 0.030, 0.021, 0.013], p=[0.30, 0.24, 0.16, 0.13, 0.10, 0.07]))
    return X - X.mean(0), F, s, w


def lay(rng, X, F, w):
    """turned to a pose it could rest in: a roll lies on its side, a wide loose ring lies flat"""
    D = 2.4 * math.sqrt(float(np.sort(np.linalg.eigvalsh(np.cov(X.T)))[-2:].mean())); cup = min(max((D / w - 1.2) / 2.2, 0.10), 0.95)
    ax = F[:, :, 2].mean(0); ax /= max(np.linalg.norm(ax), 1e-6); r = rng.normal(0, 1, 3); r -= r @ ax * ax; r /= np.linalg.norm(r)
    up = ax if rng.uniform() < cup else r + ax * rng.normal(0, 0.24)
    up = up / np.linalg.norm(up) + rng.normal(0, 0.10, 3); up /= np.linalg.norm(up); z = np.array([0, 0, 1.0]); v = np.cross(up, z); c = up @ z
    a = math.atan2(np.linalg.norm(v), c); R = RB.rot((v / max(np.linalg.norm(v), 1e-9) * a)[None])[0]; R = RB.rot(np.array([[0, 0, rng.uniform(0, 2 * math.pi)]]))[0] @ R
    return X @ R.T, np.einsum('ij,kjl->kil', R, F)


def heap(name, n, spread, seed, col, peak=0.0, foot=0.25, mat=None, big_first=True, lengths=None, cell=0.006):
    """n curls let down one after another on what already lies there (a height map), sinking in among it as curls do; the heap
    keeps the low dome that `peak` and `foot` (metres) give it"""
    rng = np.random.default_rng(seed); mat = mat or material(through=False); N = 220; H = np.zeros((N, N)); objs = []; ext = N * cell / 2
    cs = [curl_shape(rng, None if lengths is None else lengths[i % len(lengths)]) for i in range(n)]
    if big_first:
        cs.sort(key=lambda c: -c[2][-1] * rng.uniform(0.6, 1.4))
    for i, (X, F, s, w) in enumerate(cs):
        X, F = lay(rng, X, F, w); r = spread(rng, i, n); X = X + np.array([r[0], r[1], 0]); y, z = cross(s, None, w, seed * 7 + i)
        P = X[:, None] + y[..., None] * F[:, None, :, 2] + z[..., None] * F[:, None, :, 1]; q = P.reshape(-1, 3); ij = np.clip(((q[:, :2] + ext) / cell).astype(int), 0, N - 1); h = H[ij[:, 0], ij[:, 1]]
        ground = -q[:, 2].min() + 0.0002; dome = peak * max(1 - (math.hypot(r[0], r[1]) / foot) ** 2, 0)
        lift = max(ground, min(float(np.quantile(h - q[:, 2], 0.70)), max(dome, ground))); X = X + (0, 0, lift); q = q + (0, 0, lift)
        np.maximum.at(H, (ij[:, 0], ij[:, 1]), q[:, 2] - 0.35 * (q[:, 2] - q[:, 2].min()))
        off = np.array([rng.uniform(-0.6, 0.7), rng.uniform(-0.10, 0.09), rng.uniform(0.078, 0.108)]); log = np.stack([np.broadcast_to(s[:, None], y.shape) + off[0], y + off[1], np.full(y.shape, off[2])], -1)
        objs.append(strip(f'{name}_{i}', X, F, s, w, seed * 7 + i, log, mat, col)[0])
    return objs


def join(name, objs, col):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = objs[0]; o.name = o.data.name = name
    return o


def shavings_pile(col, n=56, radius=0.150, seed=5):
    """a heap of forty-odd curls about 0.45 m across; origin on the floor at its middle"""
    f = lambda rng, i, n: rng.normal(0, 1, 2) * radius * (0.42 + 0.55 * (1 - i / n))
    return join('shavings_pile', heap('p', n, f, seed, col, peak=0.125, foot=0.27), col)


def shavings_scatter(col, n=11, seed=9, spread=(0.62, 0.34)):
    f = lambda rng, i, n: np.array([rng.uniform(-1, 1) * spread[0], rng.uniform(-1, 1) * spread[1]])
    return join('shavings_scatter', heap('s', n, f, seed, col), col)


def curls(col, n=6, seed=21):
    """single curls to lay by hand: curl_1..n, each at rest, origin at the floor under its middle"""
    o = heap('curl', n, lambda rng, i, n: np.zeros(2), seed, col, big_first=False, lengths=[0.36, 0.22, 0.15, 0.30, 0.10, 0.45])
    for i, c in enumerate(o):
        p = W.coords(c.data); p[:, 2] -= p[:, 2].min(); c.data.vertices.foreach_set('co', p.astype(np.float32).ravel()); c.name = c.data.name = f'curl_{i + 1}'; c.data.update()
    return o


def sawdust(col, n=5200, radius=0.17, seed=2):
    """a drift of crumbs and splinters; origin at its middle, on the floor"""
    rng = np.random.default_rng(seed); a, d = rng.uniform(0, 2 * math.pi, n), np.abs(rng.normal(0, 0.55, n)); c = np.stack([np.cos(a) * d * radius * 1.25, np.sin(a) * d * radius * 0.8], 1)
    c = c + 0.05 * np.stack([n1(c[:, 0] / 0.05, 1), n1(c[:, 1] / 0.05, 2)], 1); den = np.exp(-(np.hypot(c[:, 0] / radius, c[:, 1] / radius / 0.7)) ** 2 * 3)
    size = np.exp(rng.normal(math.log(0.00042), 0.42, n)); lon = np.where(rng.uniform(size=n) < 0.30, rng.uniform(2, 6, n), rng.uniform(0.9, 1.6, n))
    box = np.array([[x, y, z] for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]); V = box[None] * np.stack([size * lon, size, size * rng.uniform(0.3, 0.8, n)], 1)[:, None] * rng.uniform(0.6, 1.3, (n, 8, 1))
    R = RB.rot(np.stack([rng.normal(0, 0.35, n), rng.normal(0, 0.35, n), rng.uniform(0, 6.28, n)], 1)); V = np.einsum('nij,nkj->nki', R, V); V[:, :, 2] -= V[:, :, 2].min(1, keepdims=True); V += np.concatenate([c, (den * 0.0011 * rng.uniform(0, 1, n))[:, None]], 1)[:, None]
    q = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); me = W.make_mesh('sawdust', V.reshape(-1, 3), [np.concatenate([q + 8 * i for i in range(n)])])
    W.put_attr(me, 'log', np.repeat(np.stack([rng.uniform(-1, 1, n), rng.uniform(-0.1, 0.1, n), rng.uniform(0.08, 0.11, n)], 1), 8, 0) + V.reshape(-1, 3) * 0.2, 'POINT'); me.uv_layers.new(name='UVMap')
    return W.obj('sawdust', me, col, [material(through=False)])


# ------------------------------------------------------------------------------------------------ the test
