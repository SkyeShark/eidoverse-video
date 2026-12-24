"""export.py -- <part> level=game|vr out=<folder>          (Blender, no graphics card)
Runs one part script of the venue exactly as venue/build.py does, but BEFORE everything is melted together, so that what is set many times stays an instance.
Writes <out>/<part>.npz (arrays) + <part>.json (what they are) + <part>.mat.blend (its materials, for bake_materials.py). Metres, still z up here; pack.py turns the axes."""
import bpy, json, os, random, re, sys, time, zlib
import numpy as np
A = dict(q.split('=', 1) for q in sys.argv[sys.argv.index('--') + 1:] if '=' in q); part = sys.argv[sys.argv.index('--') + 1]; LEVEL = A.get('level', 'game'); os.environ['VENUE'] = LEVEL
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, 'venue'); sys.path.insert(0, V); OUT = A['out']; os.makedirs(OUT, exist_ok=True); T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit                                                                                      # noqa: E402  (needs VENUE)
MIN_COPIES, MIN_SAVED = int(A.get('copies', 6)), int(A.get('saved', 2500))                       # an instance group must have this many copies and save this many triangles, else it is melted
random.seed(part); kit.begin(part); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}
def use(name):
    f = os.path.join(V, 'parts', name + '.py'); s = open(f, encoding='utf-8').read(); ns.update({k: getattr(kit.LIB, k) for k in kit.Library.MAKERS if k not in ns and re.search(rf'\b{k}\b', s)}); exec(compile(s, f, 'exec'), ns)
ns['use'] = use; use(part)
if part == 'clock':
    import anim; anim.clock(1., 22., 0.)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); cache = {}; N = {}; J = dict(part=part, level=LEVEL, merged=[], instanced=[], kept=[], lamps=[], empties=[])
base = lambda o: o.name.split('.')[0]
tone_of = lambda o, M: (zlib.crc32(repr((base(o), [round(c, 3) for c in M[:3, 3].tolist()])).encode()) % 9973) / 9973.
def corners(o, M=None, inv=False):
    """pieces of one object by material: {name: (corner -> point, points, normals, uv)}, in the world or (M None) in its own space"""
    vi, co, no, uv, mi, ms = kit._dump(o, dg, cache)
    if M is not None:
        co = co @ M[:3, :3].T + M[:3, 3]; no = no @ np.linalg.inv(M[:3, :3])
        if np.linalg.det(M[:3, :3]) < 0: q = np.arange(len(vi)).reshape(-1, 3)[:, ::-1].reshape(-1); vi, no, uv, mi = vi[q], no[q], uv[q], mi
    r = {}
    for k, mn in enumerate(ms):
        q = np.repeat(mi == k, 3)
        if q.any(): r[mn or 'none'] = (vi[q], co, no[q], uv[q])
    return r
def glow_of(o, vi):
    """light that a mesh carries in its points (paper boats), one colour a corner, or None"""
    a = o.data.attributes.get('glow')
    if a is None or a.data_type not in ('FLOAT_COLOR', 'BYTE_COLOR') or a.domain != 'POINT': return None
    c = np.empty(len(a.data) * 4, 'f4'); a.data.foreach_get('color', c); return c.reshape(-1, 4)[vi, :3]
def store(key, chunks):
    """chunks = [(vi, co, no, uv, tone, piece)] -> flat arrays, one row a corner; pack.py welds them"""
    off = 0; I, C, NO, UV, TO, PI = [], [], [], [], [], []
    for vi, co, no, uv, tone, piece in chunks:
        q, inv = np.unique(vi, return_inverse=True); I.append(inv.reshape(-1) + off); C.append(co[q]); NO.append(no); UV.append(uv); TO.append(np.full(len(vi), tone, 'f4')); PI.append(np.full(len(vi), piece, 'i4')); off += len(q)
    n = np.concatenate(NO); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    N[key + ':vi'] = np.concatenate(I).astype('i4'); N[key + ':co'] = np.concatenate(C).astype('f4'); N[key + ':no'] = n.astype('f4'); N[key + ':uv'] = np.concatenate(UV).astype('f4'); N[key + ':tone'] = np.concatenate(TO); N[key + ':piece'] = np.concatenate(PI); return int(sum(len(c[0]) for c in chunks) // 3)
objs = [o for o in kit.col.objects if o.type == 'MESH' and len(o.data.polygons)]; still, copies = [], {}
for o in objs:
    if o.get('keep') or o.parent or o.animation_data:
        M = np.array(o.matrix_world); r = corners(o); key = f'k{len(J["kept"])}'; t = [store(f'{key}:{i}', [(*c, tone_of(o, M), 0)]) for i, c in enumerate(r.values())]; [N.__setitem__(f'{key}:{i}:glow', g) for i, c in enumerate(r.values()) if (g := glow_of(o, c[0])) is not None]
        J['kept'].append(dict(key=key, name=base(o), full=o.name, mesh=o.data.name, materials=list(r), tris=t, matrix=M.tolist(), color=list(o.color), parent=base(o.parent) if o.parent else None, shadow=bool(o.visible_shadow), props={k: (v if isinstance(v, (int, float, str)) else list(v)) for k, v in o.items() if not k.startswith('_')}, lo=[float(c) for c in np.min([v[:] for v in o.bound_box], 0)], hi=[float(c) for c in np.max([v[:] for v in o.bound_box], 0)]))
    elif o.modifiers or np.linalg.det(np.array(o.matrix_world)[:3, :3]) < 0: still.append(o)
    else: copies.setdefault(o.data.name, []).append(o)
for name, g in copies.items():
    g[0].data.calc_loop_triangles(); n = len(g[0].data.loop_triangles)
    if len(g) >= MIN_COPIES and n * (len(g) - 1) >= MIN_SAVED:
        for i, (mn, c) in enumerate(corners(g[0]).items()):
            key = f'i{len(J["instanced"])}'; t = store(key, [(*c, .5, 0)]); Ms = np.array([np.array(o.matrix_world) for o in g], 'f4'); N[key + ':M'] = Ms; N[key + ':T'] = np.array([tone_of(o, m) for o, m in zip(g, Ms)], 'f4'); J['instanced'].append(dict(key=key, name=base(g[0]), material=mn, tris=t, count=len(g), shadow=bool(g[0].visible_shadow)))
    else: still += g
by = {}; names = {}
for i, o in enumerate(still):
    M = np.array(o.matrix_world); t = tone_of(o, M); names[i] = base(o)
    for mn, c in corners(o, M).items(): by.setdefault((mn, bool(o.visible_shadow)), []).append((*c, t, i))
for i, ((mn, sh), c) in enumerate(by.items()): key = f'm{i}'; t = store(key, c); J['merged'].append(dict(key=key, material=mn, tris=t, shadow=sh, pieces=len(c)))
J['names'] = [names[i] for i in range(len(still))]
for o in kit.col.objects:
    if o.type == 'LIGHT': J['lamps'].append(dict(name=base(o), kind=o.data.type, at=list(o.matrix_world.translation), color=list(o.data.color), watts=o.data.energy, radius=getattr(o.data, 'shadow_soft_size', 0.)))
    elif o.type == 'EMPTY': J['empties'].append(dict(name=base(o), matrix=np.array(o.matrix_world).tolist(), props={k: v for k, v in o.items() if isinstance(v, (int, float))}))
np.savez(os.path.join(OUT, part + '.npz'), **N); json.dump(J, open(os.path.join(OUT, part + '.json'), 'w'))
mats = {m for m in bpy.data.materials if m.users}; bpy.data.libraries.write(os.path.join(OUT, part + '.mat.blend'), mats, path_remap='ABSOLUTE', fake_user=True)
ti = sum(q['tris'] * q['count'] for q in J['instanced']); ts = sum(q['tris'] for q in J['instanced']); tm = sum(q['tris'] for q in J['merged']); tk = sum(sum(q['tris']) for q in J['kept'])
print(f'EXPORT {part} {LEVEL}: drawn {ti + tm + tk:,} triangles = melted {tm:,} in {len(J["merged"])} + instanced {ti:,} (stored {ts:,}) in {len(J["instanced"])} + single {tk:,} in {len(J["kept"])}; {len(J["lamps"])} lamps; {time.time() - T0:.0f} s', flush=True)
for q in sorted(J['instanced'], key=lambda q: -q['tris'] * q['count'])[:6]: print(f'   x{q["count"]} {q["name"]} / {q["material"]}: {q["tris"]} each', flush=True)
