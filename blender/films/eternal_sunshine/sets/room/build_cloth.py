"""lets the cloths of the room fall into place: bed linen (cloth.blend) and the coat on its hook (coat.blend). Run it after build.py, then build.py once more.
    blender -b --factory-startup -P build_cloth.py -- [linen] [coat]"""
import math, os, random, sys, time
import bpy, numpy as np
from mathutils import Matrix, Vector, geometry
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import plan_room as P
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; WANT = A or ['linen', 'coat']; Z0 = .497; BX, BY = (P.BED['x0'] + P.BED['x1']) / 2, (P.BED['y0'] + P.BED['y1']) / 2; TOP = Z0 + .135
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, 0, -9.81); sc.render.fps = 24; bpy.data.materials.new('x'); return sc
def mesh(name, V, F, G, sc):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); l = me.uv_layers.new(name='grain'); l2 = me.uv_layers.new(name='map'); idx = [i for p in me.polygons for i in p.vertices]
    for k, i in enumerate(idx): l.data[k].uv = G[i]; l2.data[k].uv = G[i]
    me.color_attributes.new('w', 'FLOAT_COLOR', 'POINT'); me.materials.append(bpy.data.materials['x']); [setattr(v, 'color', (0, 0, .5, 1)) for v in me.color_attributes['w'].data]; me.shade_smooth(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def grid(name, nu, nv, fn, size, sc): V = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; return mesh(name, V, [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)], [(i / nu * size[0], j / nv * size[1]) for i in range(nu + 1) for j in range(nv + 1)], sc)
def wall(o, thick=.004, friction=20): o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.thickness_inner = .02; o.collision.cloth_friction = friction; o.collision.use_culling = False; return o
def block(sc, name, lo, hi, thick=.004, friction=20):
    V = [(x, y, z) for z in (lo[2], hi[2]) for x, y in ((lo[0], lo[1]), (hi[0], lo[1]), (hi[0], hi[1]), (lo[0], hi[1]))]; me = bpy.data.meshes.new(name); me.from_pydata(V, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return wall(o, thick, friction)
def cloth(o, end, quality=8, mass=.25, tension=15, comp=15, shear=5, bend=.5, pin=None, pressure=None, own=True, friction=8, dist=.004, shrink=0.0, damp=5.0, cq=4):
    m = o.modifiers.new('cloth', 'CLOTH'); s, c = m.settings, m.collision_settings; s.quality = quality; s.mass = mass; s.tension_stiffness = tension; s.compression_stiffness = comp; s.shear_stiffness = shear; s.bending_stiffness = bend; s.air_damping = 1.0; s.tension_damping = s.compression_damping = s.shear_damping = damp; s.bending_damping = .5; s.shrink_min = shrink
    if pin: s.vertex_group_mass = pin; s.pin_stiffness = 1.0
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    c.collision_quality = cq; c.distance_min = dist; c.use_collision = True; c.friction = friction; c.use_self_collision = own; c.self_distance_min = dist * .9; c.self_friction = 5; m.point_cache.frame_start, m.point_cache.frame_end = 1, end; return m
def run(sc, end, what, each=None):
    t = time.time(); sc.frame_start, sc.frame_end = 1, end
    for f in range(1, end + 1):
        if each: each(f)
        sc.frame_set(f)
    print('NOTE', what, end, 'pictures of simulation in', round(time.time() - t, 1), 's', flush=True)
def freeze(sc, o, name, mat, thick=0.0, sub=1, smooth=4, keep=None):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); n = bpy.data.objects.new(name, me); sc.collection.objects.link(n); me.name = name
    if smooth: s = n.modifiers.new('s', 'SMOOTH'); s.factor = .35; s.iterations = smooth
    if sub: s = n.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = sub
    if thick: s = n.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = 0; s.use_rim = True
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(n.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); n.modifiers.clear(); n.data = me2; me2.name = name; me2.shade_smooth(); n['mat'] = mat; z = [v.co.z for v in me2.vertices]; print('NOTE', name, len(me2.polygons), 'faces, z', round(min(z), 3), round(max(z), 3), flush=True); return n
def mattress(sc, hollow):
    L, W, H = 1.90, .84, .135
    def top(u, v): x, y = (u - .5) * L, (v - .5) * W; e, g = min(1, min(u, 1 - u) * L / .055), min(1, min(v, 1 - v) * W / .055); k = math.sqrt(max(0, 1 - (1 - e) ** 2)) * math.sqrt(max(0, 1 - (1 - g) ** 2)); return (BX + x, BY + y, Z0 + H * k + .004 * math.sin(x * 17) * math.sin(y * 15) - hollow * .030 * math.exp(-((x + .15) / .55) ** 2 - ((y - .02) / .22) ** 2))
    return wall(grid('mattress', 76, 36, top, (L, W), sc), .004, 30)
PR = 22.0
def pillow(sc, name, head):
    """a case with feathers in it: two sheets sewn all round, blown up a little, lying down; head: something heavy lies in it"""
    w, d = .66, .43; nu, nv = 44, 30; V, F, G = [], [], []; idx = {}
    for s in (0, 1):
        for i in range(nu + 1):
            for j in range(nv + 1):
                rim = i in (0, nu) or j in (0, nv)
                if rim and s: idx[s, i, j] = idx[0, i, j]; continue
                idx[s, i, j] = len(V); u, v = i / nu, j / nv; h = .012 * (0 if rim else 1); V.append((BX - .72 + (v - .5) * d, BY + (u - .5) * w, TOP + .075 + (h if s else -h))); G.append((u * w, v * d))
        for i in range(nu):
            for j in range(nv): q = (idx[s, i, j], idx[s, i + 1, j], idx[s, i + 1, j + 1], idx[s, i, j + 1]); F.append(q[::-1] if s else q)
    o = mesh(name, V, F, G, sc); cloth(o, 70, 7, .22, 12, 12, 4, .25, pressure=PR, dist=.004, friction=20, damp=8); return o
def linen():
    todo = []; sc = scene(); mattress(sc, 0.0); block(sc, 'rail_a', (BX - .97, BY - .44, .40), (BX + .97, BY - .425, .495)); block(sc, 'rail_b', (BX - .97, BY + .425, .40), (BX + .97, BY + .44, .495))
    # made: one white cover, tight, over the sides; the pillow straight at its end
    c = grid('cover', 104, 66, lambda u, v: (BX + (u - .5) * 1.97, BY + (v - .5) * 1.30, TOP + .022 + .0004 * math.sin(u * 40) * math.sin(v * 31)), (1.97, 1.30), sc); cloth(c, 60, 8, .35, 30, 30, 10, 2.2, shrink=.004, friction=30); run(sc, 60, 'cover'); a = freeze(sc, c, 'made_cover', 'sheet', .0022, 0, 3); c.hide_viewport = c.hide_render = True; bpy.data.objects.remove(c)
    p = pillow(sc, 'p', False); run(sc, 70, 'pillow'); b = freeze(sc, p, 'made_pillow', 'sheet', 0, 1, 2); bpy.data.objects.remove(p); keep = {}
    for o in (a, b): keep[o.name] = (o.data, o['mat'])
    bpy.data.libraries.write(os.path.join(HERE, 'cloth_a.blend'), {a, b}, fake_user=True)
    # slept: the lower sheet pushed into creases, the blanket thrown back over itself toward the foot, a hollow in the pillow
    sc = scene(); mattress(sc, 1.0); block(sc, 'rail_a', (BX - .97, BY - .44, .40), (BX + .97, BY - .425, .495)); block(sc, 'rail_b', (BX - .97, BY + .425, .40), (BX + .97, BY + .44, .495)); r = random.Random(8); ph = [r.uniform(0, 6) for k in range(12)]
    def low(u, v): x, y = (u - .5) * 1.86, (v - .5) * 1.02; w = .010 * math.sin(26 * x + 14 * y + ph[0] + 2 * math.sin(5 * y + ph[1])) + .008 * math.sin(41 * x - 11 * y + ph[2]) + .006 * math.sin(17 * y + 30 * x + ph[3]); return (BX + x * .955, BY + y * .965, TOP + .022 + w * math.exp(-((x + .1) / .62) ** 2))
    s = grid('sheet', 124, 72, low, (1.86, 1.02), sc); cloth(s, 45, 8, .16, 12, 10, 3, .08, friction=35, dist=.003); run(sc, 45, 'lower sheet'); a = freeze(sc, s, 'slept_sheet', 'sheet', 0, 0, 1); bpy.data.objects.remove(s); wall(a, .003, 30)
    LEN, WID, R0 = 1.62, 1.44, .034; ang = math.radians(17); xf, yf = BX + .02, BY + .02; n = Vector((-math.cos(ang), math.sin(ang)))                                              # n points to the head; the fold lies across the bed, a little askew
    def blanket(u, v):
        x, y = BX + .93 - (1 - u) * LEN, BY + (v - .5) * WID; d = (x - xf) * n.x + (y - yf) * n.y; z = TOP + .020                                                                        # d: how far beyond the fold line
        if d > 0:
            if d < math.pi * R0: a_ = d / R0; dd = R0 * math.sin(a_); z += R0 * (1 - math.cos(a_)); move = dd - d
            else: z += 2 * R0; move = -(d - math.pi * R0) - d
            x += n.x * move; y += n.y * move
        return (x, y, z + .004 * math.sin(9 * x + ph[4]) * math.sin(8 * y + ph[5]))
    b = grid('blanket', 108, 96, blanket, (LEN, WID), sc); cloth(b, 90, 9, .55, 18, 18, 8, 1.6, friction=22, dist=.005); run(sc, 90, 'blanket'); bl = freeze(sc, b, 'slept_blanket', 'blanket', .0042, 0, 2); bpy.data.objects.remove(b)
    p = pillow(sc, 'p', True); hd = bpy.data.meshes.new('head'); import bmesh; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=.095); bm.to_mesh(hd); bm.free(); h = bpy.data.objects.new('head', hd); sc.collection.objects.link(h); h.scale = (.95, 1.15, .9); wall(h, .004, 5)
    for f, z in ((1, TOP + .36), (34, TOP + .36), (58, TOP + .128), (70, TOP + .122)): h.location = (BX - .70, BY + .03, z); h.keyframe_insert('location', frame=f)
    run(sc, 70, 'pillow with a head on it'); c = freeze(sc, p, 'slept_pillow', 'sheet', 0, 1, 2); a.modifiers.clear(); c.location.z -= .004
    with bpy.data.libraries.load(os.path.join(HERE, 'cloth_a.blend')) as (q, w): w.objects = q.objects
    bpy.data.libraries.write(os.path.join(HERE, 'cloth.blend'), {a, bl, c, *w.objects}, fake_user=True); os.remove(os.path.join(HERE, 'cloth_a.blend')); print('SAVED cloth.blend')
def coat():
    """cut flat like a coat: back and fronts from one outline with the sleeves on, sewn at shoulders, sides and sleeves, open in front; hung by the loop in its neck"""
    sc = scene(); hy = -1.24; zt = 1.722; xw = P.X - .012; r = random.Random(3)
    half = [(0, 0), (.085, .012), (.115, -.006), (.235, -.062), (.250, -.075), (.505, -.455), (.545, -.505), (.420, -.585), (.392, -.548), (.262, -.300), (.268, -.52), (.300, -1.06), (0, -1.075)]      # neck, shoulder, sleeve down to the cuff, arm pit, side, hem
    step = .017
    def edge(a, b): n = max(1, int(round(math.dist(a, b) / step))); return [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    right = [p for a, b in zip(half, half[1:]) for p in edge(a, b)] + [half[-1]]; left = [(-x, z) for x, z in right[::-1]][1:-1]; out = right + left; mid = [(0, -k * 1.075 / 63) for k in range(1, 63)]                      # the middle line is a line of points: there the fronts part
    def inside(p): return bool(geometry.intersect_point_tri_2d) and _pip(p, out)
    def _pip(p, poly):
        c = False; x, y = p
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i], poly[i - 1]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
        return c
    from mathutils.kdtree import KDTree
    kd = KDTree(len(out) + len(mid)); [kd.insert((x, z, 0), i) for i, (x, z) in enumerate(out + mid)]; kd.balance(); pts = []
    for j in range(80):
        for i in range(-36, 37):
            p = ((i + (.5 if j % 2 else 0)) * step + r.gauss(0, .0006), .02 - j * step * .87 + r.gauss(0, .0006))
            if _pip(p, out) and kd.find((p[0], p[1], 0))[2] > step * .62: pts.append(p)
    n0 = len(out); verts = [Vector(p) for p in out + mid + pts]; nm = len(mid); E = [(i, (i + 1) % n0) for i in range(n0)]; chain = [0] + [n0 + k for k in range(nm)] + [out.index(half[-1])]; E += list(zip(chain, chain[1:])); V2, _, F2, *_ = geometry.delaunay_2d_cdt(verts, E, [], 1, 1e-5); F2 = [tuple(f) for f in F2]; assert len(V2) == len(verts), (len(V2), len(verts))
    openv = {i for i in range(n0) if (abs(out[i][0]) <= .116 and out[i][1] > -.02) or (out[i][1] < -1.05) or (abs(out[i][0]) > .40 and out[i][1] < -.50 and min(math.dist((abs(out[i][0]), out[i][1]), q) for q in edge((.545, -.505), (.420, -.585)) + [(.420, -.585)]) < .006)}      # neck, hem, cuffs stay open
    V = [(xw - .012, hy - p.x, zt + p.y) for p in V2]; G = [(p.x + 1, p.y + 2) for p in V2]; F = [f for f in F2]; m = {}
    for i, p in enumerate(V2):
        sewn = i < n0 and i not in openv
        if sewn: m[i, 0] = m[i, 1] = i; continue
        bulge = .050 * min(1.0, kd.find((p.x, p.y, 0))[2] / .05 if i >= n0 + nm else .5)
        for side in ((0, 1) if (i in chain) else (0,)): m[i, side] = len(V); V.append((xw - .030 - bulge - (.010 if side else 0), hy - p.x + (.0 if i not in chain else (-.020 if side == 0 else .012)), zt + p.y)); G.append((p.x + 1, p.y + 2))
        if i not in chain: m[i, 1] = m[i, 0]
    for f in F2: side = 0 if sum(V2[i].x for i in f) > 0 else 1; F.append(tuple(m[i, side] for i in f)[::-1])
    o = mesh('coat', V, F, G, sc); g = o.vertex_groups.new(name='pin'); near = [i for i in range(len(V)) if i < n0 and abs(V2[i].x) < .052 and V2[i].y > -.02] + [i for i in range(n0 + nm, len(V2)) if abs(V2[i].x) < .040 and V2[i].y > -.030]; g.add(near, 1.0, 'REPLACE'); print('NOTE coat', len(V), 'points', len(F), 'faces, held at', len(near), flush=True)
    block(sc, 'wall', (P.X, hy - 1.2, 0), (P.X + .1, hy + 1.2, 2.5), .004, 12); block(sc, 'hookboard', (P.X - .016, hy - .06, 1.669), (P.X + .02, hy + .24, 1.731), .003, 12); cloth(o, 150, 9, .55, 22, 22, 12, 2.4, pin='pin', friction=10, dist=.0055, damp=9); o.modifiers['cloth'].settings.air_damping = 2.5; run(sc, 150, 'coat'); a = freeze(sc, o, 'coat', 'coat', .0035, 0, 2)
    # collar: turned over, follows the neck; buttons on the left front
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).data; neck = [i for i in range(n0) if abs(out[i][0]) <= .116 and out[i][1] > -.02]; neck.sort(key=lambda i: out[i][0]); C = [Vector(ev.vertices[i].co) for i in neck]; nv = 8; V, F, G = [], [], []
    for k, p in enumerate(C):
        t = k / (len(C) - 1); s = (t - .5) * 2
        for j in range(nv + 1): v = j / nv; rise = .038 * math.sin(math.pi * min(1, v * 1.35)) * (1 - .3 * s * s); V.append((p.x - .006 - .040 * v * (1 - .2 * s * s) - .010 * abs(s) * v, p.y - s * .018 * v, p.z + rise - .052 * v ** 1.7)); G.append((k * .017, v * .09))
    for k in range(len(C) - 1):
        for j in range(nv): F.append((k * (nv + 1) + j, k * (nv + 1) + j + 1, (k + 1) * (nv + 1) + j + 1, (k + 1) * (nv + 1) + j))
    b = freeze(sc, mesh('collar', V, F, G, sc), 'coat_collar', 'coat', .004, 1, 1); bpy.data.libraries.write(os.path.join(HERE, 'coat.blend'), {a, b}, fake_user=True); print('SAVED coat.blend')
for w in WANT: {'linen': linen, 'coat': coat}[w]()
print('DONE cloth')
