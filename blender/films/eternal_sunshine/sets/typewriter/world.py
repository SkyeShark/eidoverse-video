"""THE PAPER WORLD: one stands, 1.7 m tall, on the black letters of the typed word, and the type comes down out of the sky.
    import world; W = world.load(sc); world.light(sc, 'night'); world.strike(sc, 'f', 120); W.stand_a = where my feet go (an empty; it rides the wave)
1 mm of paper = 1.6 m. x along the line, y up the page, z up; 0 = middle of the a, the letters a w f u l stand 4.064 m apart along +x. Everything is a function of the picture number; the blow falls exactly at its frame."""
import bpy, json, math, os, random
import numpy as np
from mathutils import Matrix, Vector
H = os.path.dirname(os.path.abspath(__file__)); PX = 2.54 * 1.6; LETTERS = 'awful'; X_OF = {c: k * PX for k, c in enumerate(LETTERS)}
GROUND = ('pw_near', 'pw_mid', 'pw_far', 'pw_under_near', 'pw_under_far', 'pw_grains', 'pw_threads', 'pw_loose', 'pw_fuzz', 'pw_vessel') + tuple(f'pw_{n}_{c}' for n in ('ink', 'torn') for c in LETTERS)      # what the wave runs through
SPEED, WAVE, AMP = .85, 6.5, .26                                                                    # the wave: metres a picture, its length, its height under the blow
CLOTH_H, CLOTH_W, HOOK = 5.0, 7.5, 12.6                                                             # the white tape: how high it hangs, how wide it is, how far its hooks stand from the blow
PLACE = json.load(open(os.path.join(H, 'world_place.json'))) if os.path.exists(os.path.join(H, 'world_place.json')) else dict(stand={c: [0, 0, 0] for c in LETTERS}, seat={c: [0, 0] for c in LETTERS})
STAND_A = tuple(PLACE['stand']['a'])                                                                # where my soles stand: on the ink of the a; the word runs from there to +x, uphill
class World: pass
_last = {}

# ---------------------------------------------------------------- meshes in one go
def mesh(name, V, F, mats, smooth=True, **vec):
    """V points, F faces (all with the same number of corners); vec: vectors at the points"""
    F = np.asarray(F, np.int32); k = F.shape[1]; me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); me.update(calc_edges=True)
    for n, a in vec.items(): me.attributes.new(n, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.asarray(a, np.float32).ravel())
    for m in mats: me.materials.append(m)
    if smooth: me.shade_smooth()
    return me
def strips(N, n, m, closed=True):
    """faces of N bands of n rings with m points each"""
    j = np.arange(m if closed else m - 1); i = np.arange(n - 1); I, J = np.meshgrid(i, j, indexing='ij'); q = np.stack([I * m + J, (I + 1) * m + J, (I + 1) * m + (J + 1) % m, I * m + (J + 1) % m], -1).reshape(-1, 4); return (q[None] + (np.arange(N) * n * m)[:, None, None]).reshape(-1, 4)
RING = dict(fine=[(-1, 0), (-.90, .58), (-.52, .42), (0, .34), (.52, .42), (.90, .58), (1, 0), (.7, -.5), (-.7, -.5)], mid=[(-1, 0), (-.84, .56), (0, .36), (.84, .56), (1, 0), (0, -.5)], far=[(-1, -.3), (-.6, .5), (.6, .5), (1, -.3)])
def ribbons(D, n, pick, step, ring):
    """flat fibres lying on each other: path and width from the file, a section with rolled rims"""
    R_ = RING[ring]; i = np.unique(np.r_[np.arange(0, 48, step), 47]); P = D[n + '_P'][pick][:, i] * .003; w = D[n + '_W'][pick][:, i] * .0001; z = D[n + '_z'][pick][:, i] * .0005; t = D[n + '_t'][pick]; L = D[n + '_L'][pick]; ident = D[n + '_id'][pick]; ink = D[n + '_ink'][pick][:, i] * .0002; ho = D[n + '_ho'][pick][:, i] / 255.0
    d = np.gradient(P, axis=1); d /= np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9); nr = np.stack([-d[..., 1], d[..., 0]], -1); v = np.array([a for a, b in R_]); h = np.array([b for a, b in R_]); lane = np.array([np.interp(v, np.linspace(-1, 1, 5), e) for e in np.eye(5)]).T      # the heights at the five lanes, read at the points of the section
    N, m = len(P), len(R_); e = np.ones(len(i)); e[[0, -1]] = .25; X = P[..., None, :] + nr[..., None, :] * (v * w[..., None] * e[:, None] / 2)[..., None]; Z = z @ lane.T + h * (t[:, None] * e)[..., None]; V = np.concatenate([X, Z[..., None]], -1).reshape(-1, 3); s = (i / 47.0)[None] * L[:, None] + ident[:, None] * 37.0
    fuv = np.stack([np.broadcast_to(s[..., None], Z.shape), np.broadcast_to(v, Z.shape), np.broadcast_to(ident[:, None, None], Z.shape)], -1).reshape(-1, 3); mx = np.stack([ink @ lane.T, ho @ lane.T, np.broadcast_to((h < 0)[None, None] * 1.0, Z.shape)], -1).reshape(-1, 3); return V, strips(N, len(i), m, ring != 'far'), dict(fuv=fuv, mx=mx)
def bent(P, w, roll, ident, th=.045):
    """ribbons free in the air: P[N, m, 3], width, turn about their own axis"""
    d = np.gradient(P, axis=1); d /= np.linalg.norm(d, axis=2, keepdims=True); a = np.cross(d, (0, 0, 1.0)); a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6); b = np.cross(a, d); c, s = np.cos(roll)[..., None], np.sin(roll)[..., None]; a, b = a * c + b * s, b * c - a * s; N, m = P.shape[:2]; t = np.linspace(0, 1, m); g = np.random.default_rng(5); wd = w[:, None] * (1 + .16 * np.sin(t[None] * g.uniform(3, 9, (N, 1)) + g.random((N, 1)) * 6)) * (1 - g.uniform(.25, .75, (N, 1)) * np.clip((t[None] - .9) / .1, 0, 1)); q = [(-1, 0), (-.7, th * 1.5), (0, th), (.7, th * 1.5), (1, 0), (0, -th)]; V = np.stack([P + a * (wd * u / 2)[..., None] + b * (wd * v)[..., None] for u, v in q], 2); L = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1); s_ = t[None] * L[:, None] + ident[:, None] * 31
    fuv = np.stack([np.broadcast_to(s_[..., None], V.shape[:3]), np.broadcast_to(np.array([u for u, v in q]), V.shape[:3]), np.broadcast_to(ident[:, None, None], V.shape[:3])], -1); return V.reshape(-1, 3), strips(N, m, 6), dict(fuv=fuv.reshape(-1, 3), mx=np.tile((-1.0, 0, 0), (N * m * 6, 1)))
def hairs(P, r):
    d = np.gradient(P, axis=1); d /= np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-9); a = np.cross(d, (0, 0, 1.0)); a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6); b = np.cross(a, d); N, m = P.shape[:2]; V = np.stack([P + (a * math.cos(q) + b * math.sin(q)) * r[:, None, None] for q in (0, 2.094, 4.189)], 2); return V.reshape(-1, 3), strips(N, m, 3), dict(fuv=np.tile((0, 0, .5), (N * m * 3, 1)), mx=np.tile((-1.0, 0, 0), (N * m * 3, 1)))
def nap(P, w):
    """the shortest hairs: bands of two points, each turned its own way"""
    N, m = P.shape[:2]; g = np.random.default_rng(6); a = g.uniform(0, 2 * np.pi, N); s = np.stack([np.cos(a), np.sin(a), g.uniform(-.3, .3, N)], -1)[:, None] * (w[:, None] * np.linspace(1, .35, m)[None])[..., None] / 2; V = np.stack([P - s, P + s], 2); I = g.random(N); return V.reshape(-1, 3), strips(N, m, 2, False), dict(fuv=np.repeat(np.c_[I, I * 0, I], m * 2, 0), mx=np.tile((-1.0, 0, 0), (N * m * 2, 1)))
def grains(P, d, s):
    a = np.cross(d, (.31, .2, .93)); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(d, a); s = s[:, None]; N = len(P); r_ = np.random.default_rng(3); g = r_.random(N); k1, k2 = r_.uniform(.26, .46, (2, N, 1)); V = np.stack([P + d * s, P - d * s] + [P + d * s * e + (a * math.cos(q) * k1 + b * math.sin(q) * k2) * s for e in (.52, -.52) for q in (.785, 2.356, 3.927, 5.498)], 1); f = [(0, 2 + i, 2 + (i + 1) % 4) for i in range(4)] + [(1, 6 + (i + 1) % 4, 6 + i) for i in range(4)] + [t for i in range(4) for t in ((2 + i, 6 + i, 6 + (i + 1) % 4), (2 + i, 6 + (i + 1) % 4, 2 + (i + 1) % 4))]; f = np.array(f); return V.reshape(-1, 3), (f[None] + (np.arange(N) * 10)[:, None, None]).reshape(-1, 3), dict(fuv=np.repeat(np.c_[g, g, g], 10, 0), mx=np.tile((-1.0, .3, 0), (N * 10, 1)))
def net(A, keep=None):
    """a field of points A[ny, nx, 3] as a surface; only where keep"""
    ny, nx = A.shape[:2]; I, J = np.meshgrid(np.arange(ny - 1), np.arange(nx - 1), indexing='ij'); F = np.stack([I * nx + J, I * nx + J + 1, (I + 1) * nx + J + 1, (I + 1) * nx + J], -1).reshape(-1, 4); V = A[..., :3].reshape(-1, 3)
    if keep is not None: k = keep.ravel(); F = F[k[F].all(1)]
    return V, F
def shrink(V, F, vec):
    """drops points nothing uses"""
    u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(F.shape), {k: a[u] for k, a in vec.items()}
def ground(col, M):
    """builds the ground from world_ground.npz: about 5 million triangles in a few seconds"""
    D = np.load(os.path.join(H, 'world_ground.npz')); out = {}; mid = D['near_P'][:, 24] * .003; d = np.hypot(np.maximum(np.maximum(-4 - mid[:, 0], mid[:, 0] - 14), 0), mid[:, 1] + .3); fine = (d < 5.6) & (D['near_W'].max(1) * .0001 > .17); F_ = D['field_near'] * .0004; b = D['field_box']; F_at = lambda x, y: F_[np.clip(((y - b[2]) / .04).astype(int), 0, F_.shape[0] - 1), np.clip(((x - b[0]) / .04).astype(int), 0, F_.shape[1] - 1)]
    def put(n, V, F, vec, m): o = bpy.data.objects.new(n, mesh(n, V, F, [M[m]], **vec)); col.objects.link(o); out[n] = o; o['now'] = 0.0; o['t3'] = (1e9, 1e9, 1e9); o['t2'] = (1e9, 1e9, 0.0); o['hit'] = (0.0, 0.0, -1e9); return o
    put('pw_near', *ribbons(D, 'near', fine, 1, 'fine'), 'pw_fibre'); put('pw_mid', *ribbons(D, 'near', ~fine, 2, 'mid'), 'pw_fibre'); put('pw_far', *ribbons(D, 'far', slice(None), 4, 'far'), 'pw_fibre')
    for n, k in (('pw_under_near', 'under_near'), ('pw_under_far', 'under_far')): A = D[k]; V, F = net(A); ink = F_at(V[:, 0], V[:, 1]) if 'near' in n else np.full(len(V), -1.0); put(n, V, F, dict(fuv=np.c_[V[:, 0], V[:, 1], np.zeros(len(V))], mx=np.c_[ink, np.full(len(V), .85), np.zeros(len(V))]), 'pw_under')
    put('pw_grains', *grains(D['grain_P'], D['grain_d'], D['grain_s']), 'pw_grain').data.shade_flat(); V, F, vec = hairs(D['thread_P'], D['thread_r']); inked = np.random.default_rng(9).random(len(D['thread_P'])) < .8; vec['mx'][:, 0] = np.repeat(np.where(inked[:, None], D['thread_F'], -1.0).ravel(), 3); vec['fuv'][:, 2] = .5; put('pw_threads', V, F, vec, 'pw_fibre'); put('pw_loose', *bent(D['loose_P'], D['loose_w'], D['loose_r'], D['loose_id']), 'pw_free'); put('pw_fuzz', *nap(D['fuzz_P'], D['fuzz_w']), 'pw_free')
    for c in LETTERS: A = D['pool_' + c]; V, F = net(A, D['poolq_' + c]); put('pw_ink_' + c, *shrink(V, F, dict(fuv=np.c_[V[:, :2], np.zeros(len(V))], mx=np.c_[A[..., 3].ravel(), A[..., 4].ravel(), np.zeros(len(V))])), 'pw_ink'); o = put('pw_torn_' + c, *bent(D[f'torn_{c}_P'], D[f'torn_{c}_w'], D[f'torn_{c}_r'], D[f'torn_{c}_id'], .07), 'pw_free'); o.hide_render = o.hide_viewport = True
    return out, {c: tuple(float(q) for q in D['stand'][k]) for k, c in enumerate(LETTERS)}

# ---------------------------------------------------------------- keys
def curve(ob, path, index, F_, V_, interp='LINEAR'):
    ad = ob.animation_data or ob.animation_data_create()
    if ad.action is None: ad.action = bpy.data.actions.new(ob.name)
    a = ad.action; fc = a.fcurve_ensure_for_datablock(ob, path, index=index) if index is not None else a.fcurve_ensure_for_datablock(ob, path); k = fc.keyframe_points; k.clear(); k.add(len(F_)); k.foreach_set('co', np.c_[F_, V_].astype(np.float32).ravel()); k.foreach_set('interpolation', np.full(len(F_), dict(CONSTANT=0, LINEAR=1, BEZIER=2)[interp], np.int32)); fc.update(); return fc
def _now(ob, path='["now"]'): curve(ob, path, None, [0, 1], [0, 1]).extrapolation = 'LINEAR'
def _input(md, name): i = next(s.identifier for s in md.node_group.interface.items_tree if getattr(s, 'in_out', '') == 'INPUT' and s.name == name); return getattr(md.properties.inputs, i)
def _path(md, name): return f'modifiers["{md.name}"].' + _input(md, name).path_from_id('value').split('].', 1)[1]
def wave(x, y, t, cx):
    """how far the ground is lifted at (x, y), t pictures after a blow at (cx, 0): the same sum as in the material"""
    if t < 0: return 0.0
    r_ = math.hypot(x - cx, y); u = r_ - SPEED * t; return -AMP * math.cos(2 * math.pi * u / WAVE) * math.exp(-(u / 2.6) ** 2 - t / 16.0) / (1 + r_ / 9.0)

# ---------------------------------------------------------------- what the film calls
def load(sc, light_='night', wave_feet=True):
    """brings the paper world into the scene and gives it a sky. Back: W.stand_a (.stand['f'] ...) empties for my feet, W.o parts by name"""
    with bpy.data.libraries.load(os.path.join(H, 'world.blend'), link=False) as (a, b): b.collections = ['paper_world']; b.materials = [m for m in a.materials if m.startswith('pw_')]; b.worlds = ['pw_world']; b.node_groups = [g for g in a.node_groups if g.startswith('pw_')]
    c = bpy.data.collections['paper_world']; sc.collection.children.link(c)
    for im in bpy.data.images:
        f = os.path.join(H, 'tex', os.path.basename(im.filepath.replace('\\', '/')))
        if im.filepath and os.path.exists(f) and os.path.basename(f) in ('w_fibre.png', 'type_sdf.png'): im.filepath = bpy.path.relpath(f) if bpy.data.filepath else f
    M = {m.name.split('.')[0]: m for m in bpy.data.materials if m.name.startswith('pw_')}; g, st = ground(c, M); W = World(); W.sc, W.col, W.strikes, W.stand, W.feet = sc, c, {}, {}, wave_feet; W.o = {o.name.split('.')[0]: o for o in c.objects}; W.o.update(g); W.place = st
    for k, p in st.items(): e = bpy.data.objects.new('stand_' + k, None); e.empty_display_size = .4; e.location = p; c.objects.link(e); W.stand[k] = e
    W.stand_a = W.stand['a']; [_now(o) for o in (*g.values(), W.o['pw_vessel'])]; sc.world = bpy.data.worlds['pw_world']; _last[sc.name] = W; light(sc, light_); _keys(W); return W
STATE = dict(  # the sun: from where (azimuth from +x toward +y, height), strength, colour, size; the sky: at the horizon, above, the glow round the sun; what the paper throws back from below; how far one sees
    night=dict(az=126, el=12.0, sun=8.5, col=(1.0, .70, .41), size=1.8, fill=.55, fcol=(.60, .74, 1.0), cold=3.0, horizon=(.150, .170, .205), zenith=(.0085, .0105, .0165), glow=(.78, .50, .27), bounce=(.46, .385, .30), far=29.0),
    white=dict(az=-100, el=14.0, sun=14.0, col=(.90, .96, 1.0), size=1.0, fill=.6, fcol=(.8, .9, 1.0), cold=4.0, horizon=(.62, .70, .80), zenith=(.20, .25, .32), glow=(.80, .88, .95), bounce=(.40, .42, .44), far=70.0))
def light(sc, state, f=None, **q):
    """night: a warm lamp far away, low; white: the light that reads. With f the change is keyed (call it for two frames: from and to). Any number of STATE can be given by name: light(sc, 'night', az=40)"""
    s = dict(STATE[state], **q) if isinstance(state, str) else dict(STATE['night'], **state); W = _last[sc.name]; L = W.o['pw_sun']; g = bpy.data.node_groups['pw_sky']; a, e = math.radians(s['az']), math.radians(s['el']); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); L.rotation_mode = 'QUATERNION'; L.rotation_quaternion = d.to_track_quat('Z', 'Y'); L.data.energy, L.data.color, L.data.angle = s['sun'], s['col'], math.radians(s['size']); W.o['pw_fill'].data.energy, W.o['pw_fill'].data.color, W.o['pw_cold'].data.energy, W.o['pw_cold'].data.color = s['fill'], s['fcol'], s['cold'], s['fcol']
    W.level = dict(pw_sun=s['sun'], pw_fill=s['fill'], pw_cold=s['cold']); N = g.nodes; vals = [(N[n].outputs[0], (*s[n], 1.0)) for n in ('horizon', 'zenith', 'glow', 'bounce')] + [(bpy.data.node_groups['pw_haze'].nodes['D'].outputs[0], s['far'])] + [(N['sun'].inputs[i], d[i]) for i in range(3)]
    for k, v in vals: k.default_value = v
    if f is None and W.strikes: _keys(W)
    if f is not None: L.keyframe_insert('rotation_quaternion', frame=f); [L.data.keyframe_insert(p, frame=f) for p in ('energy', 'color', 'angle')]; [W.o[k].data.keyframe_insert(p, frame=f) for k in ('pw_fill', 'pw_cold') for p in ('energy', 'color')]; [k.keyframe_insert('default_value', frame=f) for k, v in vals]
def strike(sc, letter, f, hang=6, come=8, last=False, high=None, dark=None):
    """the type of this letter comes low over the crest of the hill (come pictures; one sees it from about 14 pictures before the blow), hangs over its letter with the face turned to us (hang pictures), falls in three and strikes at picture f through the white tape, stays two, goes up in six with the ink.
    last: it stays down (the blow that falls on me). high: how high it hangs over the paper (m; None = 3.1 for the f, so that the reader's side sees it in the picture, 4.7 for the others). dark: with this blow every light goes out, for the lens under it (None = when it is the last)"""
    W = _last[sc.name]; W.strikes[letter] = dict(f=int(f), hang=hang, come=come, last=last, high=high or (3.1 if letter == 'f' else HANG[1]), dark=last if dark is None else dark); _keys(W); return W.o['pw_type_' + letter]
def tremble(sc, f, at=(0, 0), k=1.0):
    """how the ground moves at a place at picture f (metres, up): for a camera or a foot that stands there"""
    W = _last[sc.name]; return k * sum(wave(at[0], at[1], f - s['f'], X_OF[c]) for c, s in W.strikes.items())
def ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
DROP = 3.0; HANG = (1.3, 4.7, 27.0)                                                                # where it waits: metres up the hill from its letter, metres over the paper, degrees it is tipped toward us
def fall(t, s):
    """the way of a type, t pictures from the blow, in the frame of its place on the hill: (metres up the hill, height, degrees tipped, sideways shake)"""
    h, c = s['hang'], s['come']; x, z, a = HANG; z = s.get('high', z)
    if t < -(DROP + h): q = min(1.0, max(0.0, (t + DROP + h + c) / c)); k = 1 - q; return x + 38 * k ** 1.9, z + 2.6 * math.sin(math.pi * min(1, q * 1.05)) - 22 * k ** 4.2, a + 62 * k ** 1.5, 0.0
    if t < -DROP: q = (t + DROP + h) / h; w = math.exp(-q * 3.2); return x - .5 * math.sin(q * 5) * w, z - .75 * math.sin(q * 4.2) * w + .35 * q * q, a - 3.2 * math.sin(q * 5.0) * w + 2.0 * q * q, .06 * math.sin(t * 2.4) * w
    if t < 0: k = 1 - ((t + DROP) / DROP) ** 1.9; return x * k, (z + .35) * k, (a + 2.0) * k ** .8, 0.0
    if s['last'] or t < 2: w = math.exp(-t / 1.1); return 0.0, .06 * w * abs(math.sin(t * 2.2)), .5 * w * math.sin(t * 2.6), .06 * math.exp(-t / 2.0) * math.sin(t * 2.9)
    q = min(1.0, (t - 2) / 8.0); return 34 * q ** 2.0, 7.5 * ss(q * 1.6) - 24 * max(0, q - .55) ** 1.6, 80 * q ** .9, 0.0
def seat(c, x=0.0, z=0.0, a=0.0, dy=0.0):
    """the frame of a type on its way (what fall() says); with nothing: where it sets down"""
    z0, sl = PLACE['seat'][c]; return Matrix.Translation((X_OF[c], 0, z0 - .12)) @ Matrix.Rotation(-sl, 4, 'Y') @ Matrix.Translation((x, dy, z)) @ Matrix.Rotation(math.radians(a), 4, 'Y')
def cloth(t, s):
    """the tape: how far it is drawn in from the far side (0 away .. 1 over the letter), how high it hangs, how it flutters, how it sticks to the paper"""
    a = ss((t + 7.5) / 6.2); b = 0.0 if s['last'] else ss((t - 8) / 13.0); return a * (1 - b), CLOTH_H + 4.0 * (1 - a) + 6.0 * b, 1.0 - .7 * a + .5 * b, (0.0 if t < 0 else 1.0 if t < 2.5 else math.exp(-(t - 2.5) / 1.1))
def _keys(W):
    """writes every curve anew from the list of blows"""
    order = sorted(W.strikes.items(), key=lambda q: q[1]['f']); T3 = [W.strikes.get(c, dict(f=1e9))['f'] for c in 'awf']; T2 = [W.strikes.get(c, dict(f=1e9))['f'] for c in 'ul'] + [0.0]
    for n in GROUND:
        o = W.o[n]; o['t3'] = [float(q) for q in T3]; o['t2'] = [float(q) for q in T2]
        if order: [curve(o, '["hit"]', i, [-1e5] + [s['f'] for c, s in order], [(0.0, 0.0, -1e9)[i]] + [(X_OF[c], 0.0, float(s['f']))[i] for c, s in order], 'CONSTANT') for i in range(3)]
    for c in LETTERS:
        s = W.strikes.get(c); e, ink, torn = W.o['pw_type_' + c], W.o['pw_ink_' + c], W.o['pw_torn_' + c]
        if not s:
            for o in [e] + list(e.children): o.hide_render = o.hide_viewport = True
            continue
        f = s['f']; T = np.arange(f - s['hang'] - s['come'] - DROP, f + (11 if not s['last'] else 90), .25); K = [seat(c, *fall(t - f, s)).decompose() for t in T]; e.rotation_mode = 'XYZ'; [curve(e, 'location', i, T, [k[0][i] for k in K]) for i in range(3)]; ang = np.unwrap([k[1].to_euler('YXZ').y for k in K]); curve(e, 'rotation_euler', 1, T, ang)
        for o in [e] + list(e.children): [curve(o, p, None, [T[0] - 1, T[0], T[-1]], [1, 0, 0 if s['last'] else 1], 'CONSTANT') for p in ('hide_render', 'hide_viewport')]
        [curve(ink, p, None, [f - 1, f + 1], [0, 1], 'CONSTANT') for p in ('hide_render', 'hide_viewport')]; [curve(torn, p, None, [f - 1, f + 1], [1, 0], 'CONSTANT') for p in ('hide_render', 'hide_viewport')]; d = W.o['pw_dust_' + c]; d.matrix_world = seat(c); md = d.modifiers['dust']; curve(d, _path(md, 'Now'), None, [0, 1], [0, 1]).extrapolation = 'LINEAR'; _input(md, 'Hit').value = float(f); [curve(d, p, None, [f - 1, f, f + 100], [1, 1 if s['dark'] else 0, 1], 'CONSTANT') for p in ('hide_render', 'hide_viewport')]
    t = W.o['pw_tape']; md = t.modifiers['cloth']; shown = [(-1e5, 1)]
    if order:
        rows = []; end = [n['f'] - 15 for _, n in order[1:]] + [1e9]
        for j, (c, s) in enumerate(order):
            for q in np.arange(-14.5, 22 if not s['last'] else 90, .25):
                if s['f'] + q > end[j]: break
                a, h, fl, st = cloth(q, s); way = fall(q, s); low = seat(c).inverted() @ seat(c, *way); rows.append((s['f'] + q, a, h, min(60.0, min((low @ Vector((e_, 0, 0))).z for e_ in (-2.4, 2.4)) + 9.0 * max(0.0, way[0] - 1.8)), st, fl, float(LETTERS.index(c)), j * PX))
            shown += [(s['f'] - 14, 0), (min(end[j], s['f'] + (21 if not s['last'] else 1e5)), 1)]
        A = np.array(rows); place = [(s['f'] - 14.5, *seat(c).to_translation(), seat(c).to_euler().y) for c, s in order]
        for i, (p, k) in enumerate((('location', 0), ('location', 1), ('location', 2), ('rotation_euler', 1))): curve(t, p, k, [q[0] for q in place], [q[i + 1] for q in place], 'CONSTANT')
        for i, n in enumerate(('In', 'Hooks', 'Type', 'Stick', 'Flutter', 'Letter')): curve(t, _path(md, n), None, A[:, 0], A[:, i + 1], 'CONSTANT' if n == 'Letter' else 'LINEAR')
        curve(t, _path(md, 'Now'), None, [0, 1], [0, 1]).extrapolation = 'LINEAR'; _now(t); curve(t, '["slide"]', None, A[:, 0], A[:, 7], 'CONSTANT'); g = [_glyph(c) for c, s in order] + [-1] * 5; f_ = [float(s['f']) for c, s in order] + [1e9] * 5; t['g3'], t['g2'], t['h3'], t['h2'] = [float(q) for q in g[:3]], [float(q) for q in g[3:5]] + [0.0], f_[:3], f_[3:5] + [0.0]
    [curve(t, p, None, [a for a, b in shown], [b for a, b in shown], 'CONSTANT') for p in ('hide_render', 'hide_viewport')]
    out = min([s['f'] for _, s in order if s['dark']] or [0])                                        # the lights go out under the last type
    for idb, path, full in [(W.o[k].data, 'energy', W.level[k]) for k in ('pw_sun', 'pw_fill', 'pw_cold') if k in getattr(W, 'level', {})] + [(W.sc.world.node_tree, 'nodes["Background"].inputs[1].default_value', 1.0), (bpy.data.node_groups['pw_haze'], 'nodes["air"].inputs[1].default_value', 1.0)]:
        if out: curve(idb, path, None, [out - 1, out], [full, 0.0], 'CONSTANT')
    for c, e in W.stand.items() if W.feet else ():                                                                    # the places for feet ride the wave
        x, y, z = W.place[c]
        if order: T = np.unique(np.concatenate([np.arange(s['f'] - 1, s['f'] + 60, .5) for _, s in order])); curve(e, 'location', 2, T, [z + sum(wave(x, y, q - s['f'], X_OF[k]) for k, s in order) for q in T])
def _glyph(c): return "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:'\"-_=+!@#$%¢&*()/?½¼".index(c)
