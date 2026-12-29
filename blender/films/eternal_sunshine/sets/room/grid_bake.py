"""takes the white room apart into straight pictures (from above and from four sides, drawn by EEVEE in the light of the film, without the ceiling) and lays them on a light model of the room:
grid.blend (grid_room, grid_far) and tex/grid.exr. The light is in the picture, so a thousand rooms cost nothing.      blender -b --factory-startup -P grid_bake.py -- [az=31] [ppm=350] [smp=96] [keep=1: use the pictures of the last time]     GAIN: how much every surface is made darker or lighter so that it equals the real room seen from above (filmlook.py match=1 measures it)"""
import json, math, os, sys, time
import bpy, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import room, plan_room as P
K = dict(q.split('=', 1) for q in sys.argv[sys.argv.index('--') + 1:] if '=' in q) if '--' in sys.argv else {}
AZ, PPM, SMP, SIZE, PAD = float(K.get('az', 31)), float(K.get('ppm', 350)), int(K.get('smp', 96)), 4096, 6; TMP = os.path.join(HERE, 'dev', 'grid'); os.makedirs(TMP, exist_ok=True); X, Y, Z, W, E_ = P.X, P.Y, P.Z, P.WALL, .006
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; room.load(sc); room.settings(sc, samples=SMP); room.state(sc, 'WHITE'); room.white_light(sc, azimuth=AZ, haze=0); c = room.O('chair'); c.location = (.10, .10, 0); c.rotation_euler = (0, 0, 0)
    if not K.get('keep'): room.probe(sc, 'white', samples=2048)
    room.ceiling(sc, 1, False); sc.frame_set(1); sc.view_layers[0].update(); return sc
# ---------------------------------------------------------------- straight pictures. d: the side one stands on. u, v: ranges across and up in room measures, lo .. hi: how deep one sees
VIEW = dict(T=((0, 0, -1), (0, 1, 0), 0, 1, 1), S=((0, 1, 0), (0, 0, 1), 0, 2, 1), N=((0, -1, 0), (0, 0, 1), 0, 2, -1), E=((-1, 0, 0), (0, 0, 1), 1, 2, 1), W=((1, 0, 0), (0, 0, 1), 1, 2, -1)); AX = dict(T=2, S=1, N=1, E=0, W=0); C = {}
def want(name, d, u, v, lo, hi, ppm=1.0): C[name] = dict(d=d, u=u, v=v, lo=lo, hi=hi, ppm=PPM * ppm)
def item(name, x, y, z, sides='TSNEW', ppm=1.0, top=None, m=.006):
    """a thing in its box: one picture from every side"""
    for d in sides: a, b = dict(T=(x, y), S=(x, z), N=(x, z), E=(y, z), W=(y, z))[d]; r = (x, y, z)[AX[d]]; want(f'{name}_{d}', d, (a[0] - m, a[1] + m), (b[0] - m, b[1] + m), *(top if d == 'T' and top else (r[0] - .004, r[1] + .02 if d == 'T' else r[1] + .004)), ppm)
def spread(a):
    """what is empty in a picture takes the colour of what lies next to it (else the sky shows at the edges of the thin things)"""
    k = np.clip(a[..., 3:4], 0, 1); k = np.where(k > .97, 1.0, 0.0); L = [(a[..., :3] * k, k)]
    while min(L[-1][1].shape[:2]) > 2:
        c, w = L[-1]; h_, w_ = c.shape[:2]; c, w = [np.pad(q, ((0, h_ % 2), (0, w_ % 2), (0, 0)), 'edge') for q in (c, w)]; L.append(tuple(sum(q[i::2, j::2] for i in (0, 1) for j in (0, 1)) / 4 for q in (c, w)))
    up = L[-1][0] / np.maximum(L[-1][1], 1e-6)
    for c, w in L[-2::-1]: big = np.repeat(np.repeat(up, 2, 0), 2, 1)[:c.shape[0], :c.shape[1]]; m = np.clip(w * 4, 0, 1); up = big * (1 - m) + c / np.maximum(w, 1e-6) * m
    return up * (1 - k) + a[..., :3] * k
def shoot(sc):
    cam = bpy.data.objects.new('cap', bpy.data.cameras.new('cap')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; sc.camera = cam; r = sc.render; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGBA'; r.film_transparent = True; r.resolution_percentage = 100; cam.rotation_mode = 'QUATERNION'; t = time.time()
    for n, c in C.items():
        look, up, iu, iv, sg = VIEW[c['d']]; w, h = [int(round((q[1] - q[0]) * c['ppm'])) + 2 * PAD for q in (c['u'], c['v'])]; c['wh'] = (w, h); p = os.path.join(TMP, n + '.exr')
        if not (K.get('keep') and os.path.exists(p)):
            pos = [0, 0, 0]; pos[iu], pos[iv] = sum(c['u']) / 2, sum(c['v']) / 2; ax = AX[c['d']]; pos[ax] = c['hi'] + .001 if look[ax] < 0 else c['lo'] - .001; right = Vector(look).cross(Vector(up)); cam.location = pos; cam.rotation_quaternion = Matrix((right, Vector(up), -Vector(look))).transposed().to_quaternion()
            cam.data.clip_start, cam.data.clip_end = .001, c['hi'] - c['lo'] + .001; r.resolution_x, r.resolution_y = w, h; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w / c['ppm']; r.filepath = p; bpy.ops.render.render(write_still=True)
        i = bpy.data.images.load(p); a = np.empty(w * h * i.channels, np.float32); i.pixels.foreach_get(a); c['img'] = spread(np.nan_to_num(a.reshape(h, w, i.channels))); bpy.data.images.remove(i)
    print('NOTE', len(C), 'straight pictures in', round(time.time() - t, 1), 's', flush=True)
def pack():
    A = np.zeros((SIZE, SIZE, 3), np.float32); free = [(0, 0, SIZE, SIZE)]
    for n, c in sorted(C.items(), key=lambda q: -max(q[1]['wh'])):
        w, h = c['wh']; fit = [(min(fw - w, fh - h), y, x) for x, y, fw, fh in free if fw >= w and fh >= h]; assert fit, ('the sheet is full at', n); _, y, x = min(fit); A[y:y + h, x:x + w] = c['img']; c['at'] = (x, y); new = []
        for a, b, fw, fh in free:
            if x >= a + fw or x + w <= a or y >= b + fh or y + h <= b: new.append((a, b, fw, fh)); continue
            new += [r for r in ((a, b, x - a, fh), (x + w, b, a + fw - x - w, fh), (a, b, fw, y - b), (a, y + h, fw, b + fh - y - h)) if r[2] > 8 and r[3] > 8]
        free = [r for k, r in enumerate(new) if not any(k != j and o[0] <= r[0] and o[1] <= r[1] and o[0] + o[2] >= r[0] + r[2] and o[1] + o[3] >= r[1] + r[3] and (o != r or j < k) for j, o in enumerate(new))]
    print('NOTE sheet filled to', round(sum(c['wh'][0] * c['wh'][1] for c in C.values()) / SIZE ** 2, 2)); return A
def uv(n, p):
    c = C[n]; _, _, iu, iv, sg = VIEW[c['d']]; a = (p[iu] - c['u'][0]) if sg > 0 else (c['u'][1] - p[iu]); return ((c['at'][0] + PAD + a * c['ppm']) / SIZE, (c['at'][1] + PAD + (p[iv] - c['v'][0]) * c['ppm']) / SIZE)
# real / model, measured in the film's shot white_b at a height of 12.5 m: (a) as the room is, (b) when a lamp without shadow lies over everything from above (sky_of_all in the shot, 1.5)
GAIN = dict(floor=(.944, 1.13), all=(.944, 1.13), wall=(.91, .945), top_n=(.988, 1.19), top_w=(1.02, 1.12), bed=(.835, 1.005), desk=(.94, 1.0), shelf=(.77, 1.08), board=(.77, 1.08), chair=(.90, 1.05), radiator=(.90, 1.0), sill=(.91, 1.05), front=(.91, .95), jamb=(.91, .95), sash=(1.0, 1.0))
class Low:
    def __init__(s): s.v, s.f, s.u, s.g = [], [], [], []
    def face(s, pts, cap): n = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(n, n + len(pts)))); s.u += [uv(cap, p) for p in pts]; s.g += [next((v for k, v in GAIN.items() if cap.startswith(k)), (1, 1))] * len(pts)
    def solid(s, V, F, name, other=None):
        """a thing in room measures: every face takes the picture of the side it looks to (what looks down is left out)"""
        for f in F:
            p = [Vector(V[i]) for i in f]; nr = sum(((p[i] - p[0]).cross(p[i + 1] - p[0]) for i in range(1, len(p) - 1)), Vector())
            if nr.length < 1e-10: continue
            nr.normalize()
            if nr.z < -.35: continue
            d = 'T' if nr.z > .6 else ('N' if nr.y > 0 else 'S') if abs(nr.y) >= abs(nr.x) else ('E' if nr.x > 0 else 'W'); k = f'{name}_{d}'
            if k not in C: k = other or next(q for q in C if q.startswith(name + '_'))
            s.face(p, k)
    def box(s, x, y, z, name, other=None): V = [(a, b, c) for c in z for a, b in ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))]; s.solid(V, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], name, other)
    def tube(s, pts, r, name, n=6):
        P_ = [Vector(p) for p in pts]; V, F, ref = [], [], Vector((0, 0, 1))
        for i, p in enumerate(P_):
            t = (P_[min(i + 1, len(P_) - 1)] - P_[max(i - 1, 0)]).normalized(); a = t.cross(ref) if abs(t.dot(ref)) < .95 else t.cross(Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))); a.normalize(); b = a.cross(t); V += [p + (a * math.cos(q) + b * math.sin(q)) * r for q in [2 * math.pi * k / n for k in range(n)]]
        for i in range(len(P_) - 1):
            for k in range(n): F.append((i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n))
        s.solid(V, F, name)
    def done(s, name, m):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); l = me.uv_layers.new(name='map'); l.data.foreach_set('uv', np.array(s.u, np.float32).ravel()); c = me.color_attributes.new('fit', 'FLOAT_COLOR', 'POINT'); g = np.ones((len(s.v), 4), np.float32); g[:, :2] = s.g; c.data.foreach_set('color', g.ravel()); me.materials.append(m); me.shade_flat(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); print('TRIANGLES', name, sum(len(p.vertices) - 2 for p in me.polygons)); return o
def plan():
    """which pictures are needed"""
    want('floor', 'T', (-X, X), (-Y, Y), -.03, .004); want('all', 'T', (-X, X), (-Y, Y), -.03, 2.4, .36); want('wall_s', 'N', (-X, X), (0, Z), -Y - .03, -Y + .036); want('wall_n', 'S', (-X, X), (0, Z), Y - .036, Y + .03); want('wall_e', 'W', (-Y, Y), (0, Z), X - .036, X + .06); want('wall_w', 'E', (-Y, Y), (0, Z), -X - .06, -X + .036)
    want('top_n', 'T', (-X - W, X + W), (Y, Y + W), Z - .06, Z + .16); want('top_w', 'T', (-X - W, -X), (-Y, Y), Z - .06, Z + .16)
    for n, cx in zip('we', P.WIN_X):
        a, b = cx - P.WIN_W / 2, cx + P.WIN_W / 2; want('sash_' + n, 'S', (a, b), (P.SILL, P.HEAD), Y + .03, Y + W - .001); want('jamb_a' + n, 'E', (Y, Y + .11), (P.SILL, P.HEAD), a - .02, a + .05, .6); want('jamb_b' + n, 'W', (Y, Y + .11), (P.SILL, P.HEAD), b - .05, b + .02, .6); want('sill_' + n, 'T', (cx - .79, cx + .79), (Y - .10, Y + .11), P.SILL - .03, P.SILL + .012); want('front_' + n, 'S', (cx - .79, cx + .79), (P.SILL - .04, P.SILL + .004), Y - .10, Y - .04)
    D, S, B, R = P.DESK, P.SHELF, P.BED, P.RADIATOR; item('desk', (D['x'] - D['w'] / 2, D['x'] + D['w'] / 2), (D['y'] - D['d'] / 2, D['y'] + D['d'] / 2), (0, D['z']), 'TSEW', top=(D['z'] - .06, D['z'] + .01)); o = room.O('chair'); q = [o.matrix_world @ v.co for v in o.data.vertices]; item('chair', *[(min(v[i] for v in q), max(v[i] for v in q)) for i in range(3)]); item('bed', (B['x0'] - .02, B['x1'] + .02), (B['y0'] - .03, B['y1'] + .03), (0, 1.25), 'TNEW'); item('radiator', (R['x'] - R['w'] / 2, R['x'] + R['w'] / 2 + .09), (1.77, 1.95), (0, R['h']), 'TSEW')
    item('shelf', (S['x0'] - .02, S['x1'] + .02), (-Y, -Y + S['d'] + .03), (0, S['h'] + .024), 'TNEW', top=(S['h'] - .02, S['h'] + .05)); want('shelf_ie', 'E', (-Y, -Y + S['d'] + .01), (0, S['h']), S['x0'] - .001, S['x0'] + .20, .6); want('shelf_iw', 'W', (-Y, -Y + S['d'] + .01), (0, S['h']), S['x1'] - .20, S['x1'] + .001, .6)
    for k, z in enumerate(S['boards']): want(f'board_{k}', 'T', (S['x0'], S['x1']), (-Y, -Y + S['d'] + .01), z - .02, z + .13, .8)
def light_room(sc):
    """the room as a few hundred faces"""
    L = Low(); q4 = lambda f, a, b, c, d: [f(a, c), f(b, c), f(b, d), f(a, d)]
    L.face(q4(lambda x, y: (x, y, 0), -X, X, -Y, Y), 'floor'); L.face(q4(lambda x, z: (-x, -Y + E_, z), -X, X, 0, Z), 'wall_s'); L.face(q4(lambda y, z: (X - E_, -y, z), -Y, Y, 0, Z), 'wall_e'); L.face(q4(lambda y, z: (-X + E_, y, z), -Y, Y, 0, Z), 'wall_w'); zt = Z + .002
    L.face(q4(lambda x, y: (x, y, zt), -X - W, X, Y, Y + W), 'top_n'); L.face(q4(lambda x, y: (x, y, zt), -X - W, -X, -Y, Y), 'top_w'); wall = lambda a, b, c, d: L.face(q4(lambda x, z: (x, Y - E_, z), a, b, c, d), 'wall_n') if b > a else None; edge = [-X] + [e for cx in P.WIN_X for e in (cx - P.WIN_W / 2, cx + P.WIN_W / 2)] + [X]
    for a, b in zip(edge[::2], edge[1::2]): wall(a, b, 0, Z)
    for n, cx in zip('we', P.WIN_X):
        a, b = cx - P.WIN_W / 2, cx + P.WIN_W / 2; wall(a, b, 0, P.SILL); wall(a, b, P.HEAD, Z); ys = Y + .095; L.face(q4(lambda x, z: (x, ys, z), a, b, P.SILL, P.HEAD), 'sash_' + n); L.face(q4(lambda y, z: (a, y, z), Y, ys, P.SILL, P.HEAD), 'jamb_a' + n); L.face(q4(lambda y, z: (b, -y, z), -ys, -Y, P.SILL, P.HEAD), 'jamb_b' + n)
        L.face(q4(lambda x, y: (x, y, P.SILL), a, b, Y, ys), 'sill_' + n); L.face(q4(lambda x, y: (x, y, P.SILL), cx - .78, cx + .78, Y - .077, Y), 'sill_' + n); L.face(q4(lambda x, z: (x, Y - .077, z), cx - .78, cx + .78, P.SILL - .03, P.SILL), 'front_' + n)
    D = P.DESK; x0, x1, y0, y1, z = D['x'] - D['w'] / 2, D['x'] + D['w'] / 2, D['y'] - D['d'] / 2, D['y'] + D['d'] / 2, D['z']; L.box((x0, x1), (y0, y1), (z - .027, z), 'desk'); L.box((x0 + .055, x1 - .055), (y0 + .045, y0 + .065), (z - .132, z - .027), 'desk')
    for sx in (x0 + .045, x1 - .065): L.box((sx, sx + .02), (y0 + .055, y1 - .055), (z - .132, z - .027), 'desk')
    for sx in (x0 + .055, x1 - .055):
        for sy in (y0 + .055, y1 - .055): L.box((sx - .025, sx + .025), (sy - .025, sy + .025), (0, z - .027), 'desk')
    S = P.SHELF; t = S['t']; a, b, yf, yb = S['x0'], S['x1'], -Y + S['d'], -Y + .021; L.box((a - .018, b + .018), (-Y, yf + .022), (S['h'], S['h'] + t), 'shelf'); L.face([(b, yb, 0), (a, yb, 0), (a, yb, S['h']), (b, yb, S['h'])], 'shelf_N')
    for x_, inner in ((a, 'shelf_ie'), (b - t, 'shelf_iw')): L.box((x_, x_ + t), (-Y, yf), (0, S['h']), 'shelf')
    L.face([(a + t + .0005, yf, 0), (a + t + .0005, -Y, 0), (a + t + .0005, -Y, S['h']), (a + t + .0005, yf, S['h'])][::-1], 'shelf_ie'); L.face([(b - t - .0005, yf, 0), (b - t - .0005, -Y, 0), (b - t - .0005, -Y, S['h']), (b - t - .0005, yf, S['h'])], 'shelf_iw')
    for k, zz in enumerate(S['boards']): L.face(q4(lambda x, y: (x, y, zz), a + t, b - t, -Y + .012, yf), f'board_{k}'); L.face([(b - t, yf, zz - t), (a + t, yf, zz - t), (a + t, yf, zz), (b - t, yf, zz)], 'shelf_N')
    for n in ('chair',): o = room.O(n); M = o.matrix_world; L.solid([M @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons], n)
    R = P.RADIATOR; n = 17; p = R['w'] / n
    for i in range(n): x_ = R['x'] - R['w'] / 2 + p * (i + .5); yc = R['y'] - .005; L.tube([(x_, yc - .054, .10), (x_, yc - .054, R['h'] - .06), (x_, yc - .03, R['h'] - .022), (x_, yc + .03, R['h'] - .022), (x_, yc + .054, R['h'] - .06), (x_, yc + .054, .10)], .0215, 'radiator', 5)
    bed(L); return L
def bed(L):
    """linen as a net of heights over the real one; the iron as thin tubes along the real one"""
    B = P.BED; V, F = [], []
    for o in (room.O('made_cover'), room.O('made_pillow')): n = len(V); M = o.matrix_world; V += [M @ v.co for v in o.data.vertices]; F += [tuple(i + n for i in q.vertices) for q in o.data.polygons]
    t = BVHTree.FromPolygons(V, F); lo = [min(v[i] for v in V) for i in range(3)]; hi = [max(v[i] for v in V) for i in range(3)]; nu, nv = 30, 14; xs, ys = np.linspace(lo[0] + .004, hi[0] - .004, nu + 1), np.linspace(lo[1] + .004, hi[1] - .004, nv + 1); H = {}
    for i, x_ in enumerate(xs):
        for j, y_ in enumerate(ys): h = t.ray_cast(Vector((x_, y_, 2)), Vector((0, 0, -1)))[0]; H[i, j] = Vector((x_, y_, h.z if h else lo[2]))
    G = [H[i, j] for i in range(nu + 1) for j in range(nv + 1)]; L.solid(G, [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)], 'bed'); print('NOTE linen from', [round(v, 3) for v in lo], 'to', [round(v, 3) for v in hi])
    rim = [H[i, 0] for i in range(nu + 1)] + [H[nu, j] for j in range(1, nv + 1)] + [H[i, nv] for i in range(nu - 1, -1, -1)] + [H[0, j] for j in range(nv - 1, 0, -1)]
    for p, q in zip(rim, rim[1:] + rim[:1]): L.solid([(p.x, p.y, lo[2]), (q.x, q.y, lo[2]), q, p], [(0, 1, 2, 3)], 'bed')
    x0, x1, y0, y1 = B['x0'] + .022, B['x1'] - .022, B['y0'] + .022, B['y1'] - .022
    for x_, zt, rails in ((x0, 1.178, (.98, .50)), (x1, .862, (.70, .42))):
        r_ = .13; arc = [(x_, y0 + r_ - r_ * math.cos(a), zt - r_ + r_ * math.sin(a)) for a in np.linspace(0, math.pi / 2, 5)] + [(x_, y1 - r_ + r_ * math.sin(a), zt - r_ + r_ * math.cos(a)) for a in np.linspace(0, math.pi / 2, 5)]; L.tube([(x_, y0, 0)] + arc + [(x_, y1, 0)], .021, 'bed')
        for z_ in rails: L.tube([(x_, y0, z_), (x_, y1, z_)], .010, 'bed', 4)
        for k in range(1, 5): y_ = y0 + (y1 - y0) * k / 5; L.tube([(x_, y_, rails[1]), (x_, y_, rails[0])], .006, 'bed', 4)
    for y_ in (y0, y1): L.box((x0, x1), (y_ - .014, y_ + .014), (.37, .42), 'bed')
def far_room():
    """for the distance: a box with the picture of everything on its floor"""
    L = Low(); q4 = lambda f, a, b, c, d: [f(a, c), f(b, c), f(b, d), f(a, d)]; zt = Z + .002; L.face(q4(lambda x, y: (x, y, 0), -X, X, -Y, Y), 'all'); L.face(q4(lambda x, z: (-x, -Y, z), -X, X, 0, Z), 'wall_s'); L.face(q4(lambda y, z: (X, -y, z), -Y, Y, 0, Z), 'wall_e'); L.face(q4(lambda y, z: (-X, y, z), -Y, Y, 0, Z), 'wall_w'); L.face(q4(lambda x, z: (x, Y - E_, z), -X, X, 0, Z), 'wall_n')
    for n, cx in zip('we', P.WIN_X): L.face(q4(lambda x, z: (x, Y - .012, z), cx - P.WIN_W / 2, cx + P.WIN_W / 2, P.SILL, P.HEAD), 'sash_' + n)
    L.face(q4(lambda x, y: (x, y, zt), -X - W, X, Y, Y + W), 'top_n'); L.face(q4(lambda x, y: (x, y, zt), -X - W, -X, -Y, Y), 'top_w'); B, S, D = P.BED, P.SHELF, P.DESK
    L.box((B['x0'], B['x1']), (B['y0'], B['y1']), (.40, .64), 'bed'); L.box((S['x0'], S['x1']), (-Y, -Y + S['d']), (0, S['h']), 'shelf'); L.box((D['x'] - .65, D['x'] + .65), (D['y'] - .33, D['y'] + .33), (.70, .74), 'desk'); return L
def panes():
    """the two windows flat before the wall, for the one room whose window wall is the back of the real room's"""
    L = Low()
    for n, cx in zip('we', P.WIN_X): L.face([(cx + sx * P.WIN_W / 2, Y - .010, z) for sx, z in ((-1, P.SILL), (1, P.SILL), (1, P.HEAD), (-1, P.HEAD))], 'sash_' + n)
    return L
def material(path):
    import mats
    n = mats.Net('grid_light'); im = bpy.data.images.load(path); im.name = 'grid.exr'; im.colorspace_settings.name = 'Linear Rec.709'; tx = n.node('TexImage', {0: n.uv('map')}, extension='EXTEND'); tx.image = im; P_ = n.node('NewGeometry').outputs['Position']; eye = n.node('VectorTransform', {0: (0, 0, 0)}, vector_type='POINT', convert_from='CAMERA', convert_to='WORLD').outputs[0]
    d = n.node('VectorMath', {0: n.node('VectorMath', {0: P_, 1: eye}, operation='SUBTRACT').outputs[0], 1: (1, 1, 0)}, operation='MULTIPLY').outputs[0]; d = n.node('VectorMath', {0: d}, operation='LENGTH').outputs[1]; R_ = n.node('Value', name='reach', label='reach'); R_.outputs[0].default_value = 61.0; h = n.math('SUBTRACT', 1.0, n.math('EXPONENT', n.math('MULTIPLY', n.math('POWER', n.math('DIVIDE', n.math('MAXIMUM', n.math('SUBTRACT', d, 9.0), 0.0), R_.outputs[0]), 1.6), -1.0)))
    w = n.node('RGB', name='white', label='white'); w.outputs[0].default_value = (4.4, 4.35, 4.25, 1); g = n.node('Value', name='gain', label='gain'); g.outputs[0].default_value = 1.0; o_ = n.node('Value', name='from_above', label='from_above'); o_.outputs[0].default_value = 0.0; f_ = n.split(n.attr('fit').outputs[0]); fit = n.mul(g.outputs[0], n.add(f_[0], n.mul(n.sub(f_[1], f_[0]), o_.outputs[0]))); c = n.node('Mix', {0: h, 6: n.node('VectorMath', {0: tx.outputs[0], 3: fit}, operation='SCALE').outputs[0], 7: w.outputs[0]}, data_type='RGBA').outputs[2]; e = n.node('Emission', {0: c, 1: 1.0}); n.t.links.new(e.outputs[0], n.out.inputs['Surface']); n.m.use_backface_culling = True; return n.m
if __name__ == '__main__':
    sc = scene(); plan(); shoot(sc); A = pack(); L = light_room(sc); F = far_room(); print('NOTE light in the sheet: mean', A.mean((0, 1)).round(2), 'highest', float(A.max()).__round__(1)); A = np.minimum(A, 24.0)
    i = bpy.data.images.new('grid_sheet', SIZE, SIZE, alpha=False, float_buffer=True); px = np.ones((SIZE, SIZE, 4), np.float32); px[..., :3] = A; i.pixels.foreach_set(px.ravel()); s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_depth = '16'; s.color_mode = 'RGB'; s.exr_codec = 'DWAA'; path = os.path.join(HERE, 'tex', 'grid.exr'); i.save_render(path, scene=sc); print('SAVED tex/grid.exr', os.path.getsize(path) // 1024, 'KB')
    s.file_format = 'JPEG'; s.quality = 85; i.save_render(os.path.join(HERE, 'dev', 'grid_sheet.jpg'), scene=sc); m = material(path); a, b, c = L.done('grid_room', m), F.done('grid_far', m), panes().done('grid_panes', m)
    keep = {a, b, c}; out = os.path.join(HERE, 'grid.blend'); bpy.data.images['grid.exr'].filepath = '//tex/grid.exr'; bpy.data.libraries.write(out + '_new', keep, path_remap='NONE', fake_user=True, compress=True); os.replace(out + '_new', out); print('SAVED grid.blend', os.path.getsize(out) // 1024, 'KB'); print('DONE grid')
