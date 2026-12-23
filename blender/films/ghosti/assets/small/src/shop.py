"""shop.py: what my builders share (Blender 5.2, metres; the tables are in millimetres)"""
import math, os, sys
import bmesh, bpy, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); TEX = os.path.join(ROOT, 'tex'); ASSETS = os.path.dirname(ROOT); G = os.path.dirname(ASSETS)
for p in (os.path.join(G, '..', '..'), HERE):
    if p not in sys.path: sys.path.insert(0, p)
from eidoblend.props.hardsurface import masses as hs  # noqa: E402
from eidoblend.materials import photo as PH  # noqa: E402
MM = .001
say = lambda *a: print('SMALL', *a, flush=True)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); PH.IMGS.clear(); PH.MEANS.clear(); bpy.context.preferences.filepaths.save_version = 0; return bpy.context.scene

def rounds(o, radius, segments=3, sharp=30):
    """each edge of a cleaned solid gets its own round: radius(mid (mm), convex, na, nb) -> mm (0 none); applied; returns the part's final mesh data"""
    e_, vol = hs.clean(o); e_ and say('open edges', o.name, e_); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); lay = bm.edges.layers.float.get('bevel_weight_edge') or bm.edges.layers.float.new('bevel_weight_edge'); want = []
    for e in bm.edges:
        if len(e.link_faces) != 2: continue
        a = e.calc_face_angle_signed(0.0)
        if abs(a) < math.radians(sharp): continue
        p0, p1 = e.verts[0].co, e.verts[1].co; r = radius((p0 + p1) * 500, a > 0, *[f.normal for f in e.link_faces])
        if not r: continue
        want.append((e, r * math.tan(min(abs(a), math.radians(150)) / 2)))                       # (the outlines are drawn so that no round meets its neighbour)
    top = max([w for _, w in want] + [.01])
    for e, w in want: e[lay] = w / top
    bm.to_mesh(o.data); bm.free(); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method, b.use_clamp_overlap, b.harden_normals = top * MM, segments, 'WEIGHT', False, True; b.loop_slide = False; w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return final(o)

def final(o, mat=0):
    """an object's evaluated mesh as numpy: points, faces, corner normals"""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); me = e.to_mesh(); n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', V); M = np.array(o.matrix_world); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); st = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', st); N = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3) @ np.linalg.inv(M[:3, :3])
    bad = ~np.isfinite(V).all(1) | (np.abs(V) > 50).any(1); bad.any() and say('bad points', o.name, int(bad.sum())); e.to_mesh_clear(); return dict(V=V, lv=lv, st=st, N=N, mat=np.full(len(st), mat, np.int32), uv={})

def one(name, parts, mats, coll, uvs=()):
    """many finished parts -> one object. a part: dict(V, lv, st, N, mat, uv={layer: (loops, 2)}, attr={name: (points,)})"""
    V = np.concatenate([p['V'] for p in parts]); off = np.cumsum([0] + [len(p['V']) for p in parts]); lo = np.cumsum([0] + [len(p['lv']) for p in parts]); me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); lv = np.concatenate([p['lv'] + o for p, o in zip(parts, off)]).astype(np.int32); me.loops.add(len(lv)); me.loops.foreach_set('vertex_index', lv); st = np.concatenate([p['st'] + o for p, o in zip(parts, lo)]).astype(np.int32); me.polygons.add(len(st)); me.polygons.foreach_set('loop_start', st); me.polygons.foreach_set('material_index', np.concatenate([np.broadcast_to(p['mat'], len(p['st'])) for p in parts]).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(st), bool)); me.update(calc_edges=True)
    for u in uvs: q = me.uv_layers.new(name=u); q.data.foreach_set('uv', np.concatenate([p['uv'].get(u, np.zeros((len(p['lv']), 2))) for p in parts]).astype(np.float32).ravel())
    for k in sorted({k for p in parts for k in p.get('attr', {})}): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate([np.broadcast_to(p.get('attr', {}).get(k, 0.), len(p['V'])) for p in parts]).astype(np.float32).ravel())
    n = len(st); chg = me.validate(clean_customdata=False); (chg or len(me.polygons) != n) and say('validate changed', name, n, len(me.polygons)); N = np.concatenate([p['N'] for p in parts]); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    if len(N) == len(me.loops): me.normals_split_custom_set(N.astype(np.float32).tolist())
    [me.materials.append(m) for m in mats]; o = bpy.data.objects.new(name, me); (coll if not isinstance(coll, str) else collection(coll)).objects.link(o); say(name, len(V), 'points', len(st), 'faces', [round(v, 5) for v in V.min(0)], [round(v, 5) for v in V.max(0)]); return o

def collection(name):
    c = bpy.data.collections.get(name)
    if c is None: c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c

def box_uv(p, scale=1.0, frame=None):
    """a UV in metres from each corner's own normal (box projection), for tiled normal maps; p gets uv 'box_m'"""
    V, N = p['V'][p['lv']], p['N']; tot = np.diff(np.append(p['st'], len(p['lv']))); fn = np.add.reduceat(N, p['st'], 0); ax = np.repeat(np.abs(fn).argmax(1), tot); sg = np.repeat(np.sign(np.take_along_axis(fn, np.abs(fn).argmax(1)[:, None], 1))[:, 0], tot); x, y, z = V.T
    u = np.where(ax == 0, y * sg, np.where(ax == 1, -x * sg, x)); v = np.where(ax == 2, y * sg, z); p['uv']['box_m'] = np.stack([u, v], 1) * scale; return p

def grid_part(P, uv, mat=0, closed_u=False, flip=False, sharp=None):
    """a (rows, cols, 3) sheet of points (metres) as a part with smooth normals; uv (rows, cols, 2)"""
    m, n = P.shape[:2]; i, j = np.meshgrid(np.arange(m - 1), np.arange(n if closed_u else n - 1), indexing='ij'); j2 = (j + 1) % n; F = np.stack([i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j], -1).reshape(-1, 4); F = F[:, ::-1] if flip else F
    V = P.reshape(-1, 3); a, b, c, d = (V[F[:, k]] for k in range(4)); fn = np.cross(c - a, d - b); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(4)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-20)
    return dict(V=V, lv=F.ravel().astype(np.int32), st=np.arange(len(F)) * 4, N=N[F.ravel()], mat=np.full(len(F), mat, np.int32), uv={k: q.reshape(-1, 2)[F.ravel()] for k, q in uv.items()})

def sock(m, name): return m.node_tree.nodes['Principled BSDF'].inputs[name]
def objn(M):
    """the true surface normal in the object's own axes (x, y, z sockets)"""
    n = M.N.new('ShaderNodeTexCoord'); return M.sep(n.outputs['Normal'])
def finish(M, col, rough, metal=0., flat=(.6, .6, .6), **ex): m = M.done(col, rough, metal, ex); m['flat'] = tuple(flat) + (0.,); return m
def sdf_part(f, lo, hi, h, mat=0, frame=None, probe=1.2, project=3):
    """a solid given by a signed distance f(p (n, 3) mm) as a part: quads by surface nets, normals from the field; attr edge, cav"""
    p = os.path.join(ASSETS, 'wood'); p in sys.path or sys.path.append(p); import woodlib as WL
    P, Q = WL.surface_nets(f, lo, hi, h, project); g, _ = WL.sdf_grad(f, P, h * .35); N = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12); edge = np.clip((f(P - N * probe) + probe) / probe * 1.5 - .10, 0, 1); cav = np.clip((probe - f(P + N * probe)) / probe * 1.4 - .10, 0, 1); Q = Q.astype(np.int64)
    return dict(V=P * MM, lv=Q.ravel().astype(np.int32), st=np.arange(len(Q)) * 4, N=N[Q.ravel()], mat=np.full(len(Q), mat, np.int32), uv={}, attr=dict(edge=edge, cav=cav))
