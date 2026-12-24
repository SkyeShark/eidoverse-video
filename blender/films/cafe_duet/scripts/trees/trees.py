"""The trees of the lake, for any Blender 5.2 EEVEE scene (metres, z up).      import sys; sys.path.insert(0, '<this folder>'); import trees
    trees.load()                                         once a file: meshes, materials, sheets      (light='game' or 'vr': smaller pages, no film meshes)
    trees.near('pine', 2, (x, y, z), rz, 1.0, lod=0)     the real mesh (lod 0 film, 1 desktop, 2 VR); returns the object, all copies share one mesh
    trees.far([('pine', x, y, z, size, turn, tone), ...])  thousands of impostors as one still mesh a kind; 'pine' picks an individual by its place, 'pine_2' names it; returns the objects
    trees.settle(ground, 'pine', 2, (x, y, z), rz, 1.0)  -> (place, turn, free): moves a foot until its roots hold in the rock (ground: a BVHTree)
    trees.turn(nx, ny)                                   the turn that sets a tree's valley side down a slope whose normal is (nx, ny, ..)
size / scale 1 = as grown (HEIGHT[kind][i] metres), tone 1 = as grown (0.8 darker .. 1.2 lighter). At turn 0 the valley side is -Y: trunks lean that way, roots grip any slope that falls that way, up to the edge of a wall.
The foot is the origin: put it ON the ground, everything below goes in. Nothing to key, no drivers: lamps, world and mist light the trees as they stand, far trees turn to whatever camera looks."""
import bpy, os, json, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); BLEND = os.path.join(HERE, 'trees.blend'); COLLECTION = 'trees'; LEVEL = ('film', 'desk', 'vr'); TONE = (1.0, .88, .74)      # the lighter meshes have fewer cards to shade each other: their tone makes up for it
def _all(what, pre): return sorted(x.name for x in getattr(bpy.data, what) if x.name.startswith(pre))
def load(link=False, blend=None, light=None):
    """bring everything in (append; link=True keeps it in trees.blend). light='game' or 'vr': the light library (trees_game.blend: levels 1 and 2, pages up to 2K; trees_vr.blend: level 2, pages of 1K). -> {kind: number of individuals}"""
    blend = blend or (os.path.join(HERE, 'trees_%s.blend' % light) if light else None)
    if not _all('meshes', 'tree_') or not _all('materials', 'imp_'):
        with bpy.data.libraries.load(blend or BLEND, link=link) as (a, b): b.meshes = [m for m in a.meshes if m.startswith('tree_')]; b.materials = [m for m in a.materials if m.startswith('imp_')]
        for m in list(b.meshes) + list(b.materials):
            if m: m.use_fake_user = True
    return kinds()
def kinds():
    K = {}
    for n in _all('meshes', 'tree_'): k, i, l = n[5:].split('.')[0].rsplit('_', 2); K.setdefault(k, set()).add(int(i))
    return {k: len(v) for k, v in K.items()}
def info(kind, i=0): return json.loads(bpy.data.materials['imp_%s_%d' % (kind, i)]['imp'])
def _into(o, col=None):
    c = col or bpy.data.collections.get(COLLECTION)
    if c is None: c = bpy.data.collections.new(COLLECTION); bpy.context.scene.collection.children.link(c)
    c.objects.link(o); return o
def near(kind, i, location, rz=0.0, scale=1.0, lod=0, tone=1.0, col=None):
    n = next(q for q in ['tree_%s_%d_%s' % (kind, i, LEVEL[l]) for l in (lod, 1, 2, 0)] if q in bpy.data.meshes); lod = LEVEL.index(n.rsplit('_', 1)[1]); o = bpy.data.objects.new(n, bpy.data.meshes[n]); o.location = location; o.rotation_euler = (0, 0, rz); o.scale = (scale,) * 3 if np.isscalar(scale) else scale; o['tree_tone'] = tone * TONE[lod] - 1.0; o.shadow_terminator_normal_offset = 0.04; o.shadow_terminator_geometry_offset = 100.0; return _into(o, col)
def turn(nx, ny): return math.atan2(nx, -ny)
_FOOT = {}
def settle(ground, kind, i, location, rz=0.0, scale=1.0, drop=2.5):
    """a real footing: `ground` is a BVHTree of the rock (faces look outward), location a place near its surface. Looks down from `drop` metres above, passes the ceilings of overhangs, then moves the foot toward the hill and into the rock until its roots hold.
    -> (location, turn, how far the freest part of the foot still stands from the rock, in metres), or (None, rz, 9) where there is no ground. A good footing is below .2 x scale: roots that grip on the surface; leave out the trees that find none"""
    from mathutils import Vector
    k = '%s_%d' % (kind, i)
    if k not in _FOOT:
        me = next((bpy.data.meshes[n] for n in ('tree_%s_%s' % (k, l) for l in ('vr', 'desk', 'film')) if n in bpy.data.meshes), None); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); V = V[(V[:, 2] < -.10) & (np.hypot(V[:, 0], V[:, 1]) < 2.2)]; _FOOT[k] = V[np.linspace(0, len(V) - 1, min(len(V), 48)).astype(int)] if len(V) else np.zeros((1, 3), np.float32)
    x, y, z = location; p = Vector((x, y, z + drop)); down = Vector((0, 0, -1)); g = None
    for _ in range(8):
        h, n, _j, _d = ground.ray_cast(p, down, drop + 5.0)
        if h is None: return None, rz, 9.0
        if n.z > .10: g = h; break
        p = h + down * .02
    if g is None: return None, rz, 9.0
    best = None
    def free(P):
        m = 0.0
        for v in P:
            v = Vector(v.tolist()); near_, n, _j, d = ground.find_nearest(v)
            if near_ is not None and d > m and (v - near_).dot(n) > 0: m = d
        return m
    for more in (0, .55, -.55, 1.1, -1.1, 1.8, -1.8):                                     # as it was turned; only a tree that finds no hold is turned further
        a = rz + more; c, q = math.cos(a), math.sin(a); F = _FOOT[k] * scale; F = np.stack([F[:, 0] * c - F[:, 1] * q, F[:, 0] * q + F[:, 1] * c, F[:, 2]], 1)
        for into, low in sorted(((u, w) for u in (0, .1, .2, .32, .46, .62, .8) for w in (.04, .14, .26, .40, .55)), key=lambda t: t[0] + .8 * t[1]):
            at = np.array([g.x - q * into * scale, g.y + c * into * scale, g.z - low * scale]); f = free(F + at)
            if best is None or f < best[2] - .02: best = (tuple(float(v) for v in at), a, f)
            if f < .17 * scale: return best
    return best
def far(points, name='far', col=None):
    if not len(points): return []
    N = kinds(); K = [p[0] for p in points]; P = np.array([[float(v) for v in p[1:]] + [1.0] * (7 - len(p)) for p in points]); xyz, size, yaw, tone = P[:, :3], P[:, 3], P[:, 4], P[:, 5]; h = np.modf(np.abs(np.sin(xyz @ [12.9898, 78.233, 37.719]) * 43758.5453))[0]; full = np.array([k if k.rsplit('_', 1)[-1].isdigit() else '%s_%d' % (k, int(q * N[k])) for k, q in zip(K, h)]); out = []; c = np.array([(0, 0), (1, 0), (1, 1), (0, 1)], np.float32)
    for k in sorted(set(full)):
        m = bpy.data.materials['imp_' + k]; J = json.loads(m['imp']); j = np.nonzero(full == k)[0]; n = len(j); me = bpy.data.meshes.new('%s_%s' % (name, k)); s = size[j]; mid = xyz[j] + np.stack([0 * s, 0 * s, s * J['mid'][2]], 1); w = (s * J['E'])[:, None, None]; V = np.repeat(mid[:, None], 4, 1); V = V + w * np.stack([c[:, 0] * 2 - 1, 0 * c[:, 0], c[:, 1] * 2 - 1], 1)[None]
        me.vertices.add(4 * n); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(4 * n); me.loops.foreach_set('vertex_index', np.arange(4 * n, dtype=np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 4); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.tile(c, (n, 1)).ravel()); r = lambda q: np.repeat(np.asarray(q, np.float32), 4, 0).ravel()
        for a, v in (('foot', xyz[j]), ('stand', np.stack([s, yaw[j], 0 * s], 1)), ('mix', np.stack([tone[j] * (1 + .16 * (np.modf(h[j] * 7.31)[0] - .5)), np.modf(h[j] * 13.7)[0] * 2 - 1, 0 * s], 1))): me.attributes.new(a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', r(v))
        me.materials.append(m); me.update(calc_edges=True); o = bpy.data.objects.new(me.name, me); o.shadow_terminator_normal_offset = float(.35 * J['wide'] * J['E'] * s.mean()); o.shadow_terminator_geometry_offset = 100.0; out.append(_into(o, col))
    return out
def cost():
    """triangles of every mesh, and how much memory the sheets take (four bytes a texel with smaller levels; a quarter of that packed as BC7)"""
    t = {n: bpy.data.meshes[n].get('triangles') for n in _all('meshes', 'tree_')}; im = {i.name: i.size[0] * i.size[1] * 4 * 4 / 3 / 1e6 for i in bpy.data.images if i.size[0]}; return t, im
