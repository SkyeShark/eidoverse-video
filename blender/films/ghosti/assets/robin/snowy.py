"""THE ROBIN ON THE SNOW OF THE RAIL, and the clips the film needs besides the bird's own.   (in the film's Blender script, after place.append_robin)

    import snowy
    bird = snowy.Bird(scene, rig, x=.16, bed=bpy.data.objects['snow_crest'])     # stands it on the snow, not on the wood under it
    bird.play([('land', 4653), ('perch', None)])                                  # its own clips by name, or this film's: sing_to_me, look_up_to_me, guest
    bird.press(4667, stands=4700)                                                 # from that frame on its feet are pressed into the snow, and what they knocked off lies there
    snowy.hand(scene, bed, points, amounts)                                       # my own hand, laid on the same rail: what is under it is pressed flat, what was in its way goes over the edge

The bird's own file holds its feet to bare wood. A bed of snow two centimetres deep and two wide lies on it here: the rig goes up onto the bed, the legs
stretch a little, and the bed is given the print of the real toes: a groove under each, soft walls, a low broken rim, a few crumbs on the wood below.
Every clip is worked out anew by the bird's own solver (src/solver.py), so nothing in robin.blend changes and the other shots keep the bird they have."""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__))
for p_ in (HERE, os.path.join(HERE, 'src')):
    if p_ not in sys.path: sys.path.insert(0, p_)
import place as PL
import motion as MO, solver as V, parts as P
from robin_geo import sstep, vnoise
S, pulse = MO.S, MO.pulse
SINK, RISE, BACK = 7.0, 3.4, 2.0                               # mm: how deep the pads go in, how much further the legs stretch, how far behind the wood's highest line the feet stand


# ------------------------------------------------------------------------------------------------ this film's own clips, written like those in src/motion.py
# the song of src/motion.py, note for note, but the head sings to the one who listens: he sits to its right, higher up. Looks: (from, frames it takes, yaw, pitch, roll)
SING_TO_ME = [(0, 1, 9.0, -1.5, 0), (2.0, 2.4, -46, 19, 0), (28.0, 2.2, -36, 21, 5), (55.5, 2.6, 20, 2, 9), (69.0, 2.6, -40, 21, 0), (101.0, 2.2, -52, 18, -6), (134.5, 2.6, -13, 1, 8), (146.0, 2.8, -58, 18, 0), (199.0, 2.4, -6, 2, -9), (206.0, 2.4, 38, 17, 0), (252.4, 2.4, 9.0, -1.5, 0)]
LOOK_UP = [(0, 1, 9.0, -1.5, 0), (8, 2.8, -50, 24, 0), (19, 2.2, -34, 17, 27), (43, 2, -40, 21, 20), (59, 2.8, 9.0, -1.5, 0)]
# somebody comes: it looks at me; I turn round, my hand swings past and it starts; it watches the hand settle, then it sees the guest too
GUEST = [(0, 1, -44, 16, 0), (9, 2.4, -20, -6, 0), (18, 2.2, -50, 20, -8), (30.5, 2.0, -66, 27, 0), (40, 2.0, -58, 12, 0), (45.0, 1.8, -78, 14, 0), (55.0, 2.2, -72, -12, 7), (66.0, 2.2, -52, -4, -12), (78, 3.0, 82, 14, 0), (97, 2.2, 74, 10, 16), (117, 2.8, -30, 8, 0), (134, 2.4, 9.0, -1.5, 0)]


def sing_to_me(t):
    keep = MO.SING; MO.SING = SING_TO_ME
    try: return MO.sing(t)
    finally: MO.SING = keep


def look_up_to_me(t):
    g = MO.gaze(t, LOOK_UP); st = {**g, **MO.body_after(t, LOOK_UP, 2.5, 7.0)}; st['roll'] += 2.2 * S(20, 27, t) * (1 - S(59, 66, t)); st['breathe'] = MO.breathe(t, 71 / 5); st['blink'] = pulse(t, 36.0, 1.8, .6, 2.4); st['hoff'] = (0, 0, 1.2 * S(8, 11, t) * (1 - S(59, 62, t))); st['tilt'] = -3 * pulse(t, 9, 2, 0, 4) + 5 * pulse(t, 60, 1.6, 0, 4); return st


def bob(st, t, t0, a):
    """the robin's bob: a dip, wingtips and tail flicked, and up"""
    d, f = pulse(t, t0, 2.4, .4, 3.6), pulse(t, t0 + .8, 1.8, 0, 3.4); z = st['pos']; st['pitch'] += 11 * a * d; st['pos'] = (z[0], z[1] - 1.6 * a * d, z[2] - 4.2 * a * d); st['flick'] = tuple(x + 8.5 * a * f for x in st['flick']); st['fold'] = tuple(x + .05 * a * f for x in st['fold']); st['tilt'] += -8 * a * pulse(t, t0, 1.8, 0, 1.8) + 19 * a * pulse(t, t0 + 2.0, 2.0, .3, 5.0); st['fan'] += .22 * a * f; st['hpitch'] += -2 * a * d


def guest(t):
    g = MO.gaze(t, GUEST); st = {**g, **MO.body_after(t, GUEST, 2.0, 6.0)}; round_ = S(79, 87, t) * (1 - S(117, 125, t)); st['yaw'] += 15 * round_
    duck, up, down = pulse(t, 45.2, 1.8, .3, 1.5), pulse(t, 47.2, 1.8, .7, 2.6), pulse(t, 51.8, 1.2, .3, 4.0); tall = S(53, 58, t) * (1 - S(86, 108, t)); away = S(45.5, 49, t) * (1 - S(72, 92, t)); sleek = .45 * S(30, 35, t) + .45 * S(45, 48, t); sleek *= 1 - S(92, 130, t)
    st['pos'] = (1.8 * away, 0, -5.0 * duck + 11.0 * up - 4.2 * down + 2.6 * tall); st['pitch'] += 9 * duck - 6 * up + 6 * down - 5 * tall; st['roll'] += 4.0 * away; st['hoff'] = (0, 0, 2.4 * tall + 1.5 * S(30, 33, t) * (1 - S(44, 46, t)))
    lift = 9.0 * up; st['footL'] = st['footR'] = V.tf(None, (0, 0, lift)); st['toesL'] = st['toesR'] = .55 * up; st['fluff'] = sleek; st['fold'] = (.44 * up + .04 * down,) * 2; st['elev'] = (34, 34); st['tip'] = (10, 10); st['flick'] = (15 * up + 6 * down,) * 2; st['fan'] = .40 * up + .16 * down; st['tilt'] = -9 * duck + 12 * up + 12 * down; st['follow'] = .30
    st['breathe'] = MO.breathe(t); st['blink'] = pulse(t, 12.0, 1.8, .5, 2.2) + pulse(t, 62.0, 1.6, .3, 1.8) + pulse(t, 104.0, 1.8, .5, 2.4); bob(st, t, 72.0, .85); bob(st, t, 110.0, .5); return st


CLIPS = {'land': (MO.land, 38, (1, 24)), 'perch': (MO.perch, 240, (66, 94)), 'sing_to_me': (sing_to_me, 256, (3, 252)), 'look_up_to_me': (look_up_to_me, 72, None), 'guest': (guest, 144, (44, 60))}
STANDS = {'land': 15.0}                                        # the frame of a clip from which the feet hold the snow (others: from the start)


# ------------------------------------------------------------------------------------------------ something pressed into the bed on the rail
def stamp(SN, bed, name, pts, x0, half, wall=1.3, cuts=2, dishes=(), rim=1.5, bulge=1.7, skin=.0004):
    """what the points pts (world, the underside of whatever stands there) press out of the bed between x0 - half and x0 + half: under them it is as low as they are, beside them stand soft walls (slope `wall`), round it a low
    broken rim (mm). dishes: [(centre, height of its floor, slope, radius)] where a weight pushes the snow down in the round. -> a modifier 'name' on the bed whose input Print goes from 0 to 1, how deep in mm, and the depth field"""
    me = bed.data; O = np.array(bed.matrix_world.translation); bm = bmesh.new(); bm.from_mesh(me)
    for _ in range(cuts):                                       # the bed's cells are 2 mm: finer ones where it is pressed
        E = [e for e in bm.edges if all(abs(v.co.x + O[0] - x0) < half - .004 for v in e.verts) and len(e.link_faces)]; bmesh.ops.subdivide_edges(bm, edges=E, cuts=1, use_grid_fill=True)
    bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); n = len(me.vertices)
    rd = lambda a, k: (lambda q: (me.attributes[a].data.foreach_get('vector' if k == 3 else 'value', q), q.reshape(-1, k) if k > 1 else q)[1])(np.empty(n * k)); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) + O; up, lat = rd('upv', 3)[:, 2], rd('lat', 3); X, Y = co[:, 0] + lat[:, 0], co[:, 1] + lat[:, 1]; Z = co[:, 2] + up
    near = np.nonzero((np.abs(co[:, 0] - x0) < half) & (up > 1e-5))[0]; low = np.full(len(near), 9.0); mid = np.full(len(near), 9.0); dist = np.full(len(near), 9.0); pts = np.asarray(pts)
    for a in range(0, len(near), 400):                          # (snow breaks unevenly: here a wall stands, there it has slipped)
        k = near[a:a + 400]; w_ = wall * (1 + .55 * vnoise(np.stack([X[k] * 230, Y[k] * 230, 0 * X[k] + 9.1], 1), 7))[:, None]
        for b in range(0, len(pts), 4000): q = pts[b:b + 4000]; d = np.hypot(X[k, None] - q[None, :, 0], Y[k, None] - q[None, :, 1]); low[a:a + 400] = np.minimum(low[a:a + 400], (q[None, :, 2] + w_ * np.maximum(d - .0007, 0)).min(1)); dist[a:a + 400] = np.minimum(dist[a:a + 400], d.min(1))
    for c, floor, slope, rad in dishes: r = np.hypot((X[near] - c[0]) * 1.25, (Y[near] - c[1]) * .55); mid = np.minimum(mid, floor + slope * np.maximum(r - rad, 0))
    ceil = -.0006 * np.logaddexp(-low / .0006, -mid / .0006); new = np.clip(ceil - co[near, 2], skin, None); gone = np.zeros(n); gone[near] = np.where(new < up[near], np.clip(1 - new / up[near], 0, 1), 0); under = np.zeros(n, bool); under[near] = dist < .0011
    ed = np.array([e.vertices[:] for e in me.edges]); ed = ed[(gone[ed] > 0).any(1)]
    for _ in range(5):                                          # and no wall keeps a sharp edge; only what lies right under stays as deep as it was pressed
        q, m_ = np.zeros(n), np.zeros(n); np.add.at(q, ed[:, 0], gone[ed[:, 1]]); np.add.at(q, ed[:, 1], gone[ed[:, 0]]); np.add.at(m_, ed[:, 0], 1); np.add.at(m_, ed[:, 1], 1); av = np.where(m_ > 0, q / np.maximum(m_, 1), gone); gone = np.where(under, np.maximum(gone, .5 * gone + .5 * av), .45 * gone + .55 * av)
    out = np.clip(ceil - Z[near], 0, None) / wall; nz = .5 + .5 * vnoise(np.stack([X[near] * 420, Y[near] * 420, 0 * near + 3.3], 1), 5); loose = np.zeros(n); loose[near] = rim * .001 * np.exp(-((out - .0016) / .0016) ** 2) * np.clip(nz * 1.7 - .35, 0, 1) * (gone[near] < .02) * (up[near] > .006)
    push = np.zeros((n, 3)); w = np.exp(-(dist / .0045) ** 2) * (np.abs(lat[near]).max(1) > 2e-4) * sstep(.004, .012, up[near]); L = np.linalg.norm(lat[near, :2], axis=1, keepdims=True); push[near, :2] = lat[near, :2] / np.maximum(L, 1e-7) * (bulge * .001 * w * (.6 + .8 * nz))[:, None]
    for a, v in (('gone', gone), ('loose', loose)): me.attributes.new(f'{name}_{a}', 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
    me.attributes.new(name + '_push', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', push.astype(np.float32).ravel()); me.update()
    K, I, put = SN.group('stamp_' + name, [('Geometry', 'g'), ('Print', 'f', 1.0)], [('Geometry', 'g')]); q = I['Geometry']
    for a in ('gone', 'loose'): q = K.store(q, a, K.mx(K.attr(a), K.attr(f'{name}_{a}') * I['Print']))
    put('Geometry', K.store(q, 'lat', K.attr('lat', True) + K.attr(name + '_push', True) * I['Print'], 'FLOAT_VECTOR')); SN.modify(bed, K.t, name, Print=1.0); bed.modifiers.move(len(bed.modifiers) - 1, 0); return bed, float(1000 * (gone * up).max()), (X[near], Y[near], Z[near], ceil)


class Bird:
    def __init__(s, scene, rig, x, bed, sink=SINK, rise=RISE, back=BACK):
        s.sc, s.rig, s.bed, s.rise, s.so = scene, rig, bed, rise, MO.solver_of(rig); s.acts = {}
        M = PL.crest_matrix(x); dg = bpy.context.evaluated_depsgraph_get(); e = bed.evaluated_get(dg); W = e.matrix_world.inverted(); tops = []
        for fx in (-P.FOOT_X, P.FOOT_X):                       # how high the snow stands under each foot
            for dx in (-3, 0, 3):
                for dy in (-2, 0, 2):
                    q = M @ Vector(((fx + dx) * .001, (back + dy) * .001, .2)); h = e.ray_cast(W @ q, W.to_3x3() @ Vector((0, 0, -1)))
                    if h[0]: tops.append((e.matrix_world @ h[1]).z)
        s.top = float(np.median(tops)); s.lift = s.top - M.translation.z - sink * .001; s.at = Matrix.Translation((0, back * .001, s.lift)) @ M; rig.matrix_world = s.at
        print(f'NOTE robin on the snow: bed {1000 * (s.top - M.translation.z):.1f} mm over the wood, feet {sink:.0f} mm in, up by {1000 * s.lift:.1f} mm', flush=True)

    def clip(s, name):
        """the action, worked out by the solver for legs that stand on snow"""
        if name in s.acts: return s.acts[name]
        fn, last, dense = CLIPS[name]; con = STANDS.get(name)

        def f(t): st = dict(fn(t)); k = 1.0 if con is None else S(con - 1.5, con + 2.5, t); z = st.get('pos', (0, 0, 0)); st['pos'] = (z[0], z[1], z[2] + s.rise * k); return st
        MO.ACTIONS['snowy_' + name] = (f, last, dense); MO.SUB['snowy_' + name] = 12 if name == 'land' else 3; s.acts[name] = MO.bake(s.rig, s.so, 'snowy_' + name); return s.acts[name]

    def play(s, clips):
        """clips one after the other on the film's clock -> [(clip, first frame, last frame)]"""
        ad = s.rig.animation_data_create(); ad.action = None; tr = ad.nla_tracks.new(); tr.name = 'robin'; f, ends = 1, []
        for name, start in clips:
            a = s.clip(name); f = int(start or f); n = int(a.frame_end - a.frame_start); st = tr.strips.new(name, f, a); st.action_slot = a.slots[0]; st.action_frame_start, st.action_frame_end = a.frame_start, a.frame_end; st.extrapolation = 'HOLD'; st.blend_type = 'REPLACE'; ends.append((name, f, f + n)); f += n + 1
        for q, (nm, a, b) in zip(tr.strips, ends):
            if abs(q.frame_start - a) > .01 or abs(q.frame_end - b) > .01: print('Error robin strip', nm, 'lies at', q.frame_start, q.frame_end, 'not at', a, b, flush=True)
        return ends

    def toes_now(s, f):
        """the skin of both feet at frame f, in the world"""
        s.sc.frame_set(int(f)); dg = bpy.context.evaluated_depsgraph_get(); out = []
        for n in ('robin_foot.L', 'robin_foot.R'):
            e = bpy.data.objects[n].evaluated_get(dg); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); W = np.array(e.matrix_world); out.append(v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]); e.to_mesh_clear()
        return out

    def press(s, f, stands, crumbs=True):
        """from frame f on the bed carries the print of both feet as they stand at frame `stands`: a groove under every toe, a dish where the weight is, a low broken rim"""
        import snowon as SN
        pts, dishes = [], []
        for T in s.toes_now(stands): sole = np.percentile(T[:, 2], 40); Q = T[T[:, 2] < sole + .0030]; pad = Q[np.abs(Q[:, 1] - np.median(Q[:, 1])) < .006]; pts.append(Q); dishes.append((pad.mean(0), np.percentile(pad[:, 2], 4) + .0040, .85, .0040))
        _, deep, _ = stamp(SN, s.bed, 'robin', np.concatenate(pts), s.at.translation.x, .040, dishes=dishes); f0 = s.sc.frame_start
        if f > f0 - 2: [SN.put(s.bed, 'robin', 'Print', v, q) for v, q in ((0.0, f - 1), (.72, f), (1.0, f + 2))]                      # it lands in this shot
        print(f'NOTE robin print: up to {deep:.1f} mm deep', flush=True)
        if crumbs: s.knock(f, SN)

    def knock(s, f, SN):
        """what the landing throws off the rail: a breath of powder, a few small clods, most of them lie on the wood in front afterwards. The same ones in every shot after it"""
        O = bpy.data.objects; hit = SN.bvh_of(*SN.tris_of([O[k] for k in ('crest', 'seat_ash', 'seat_walnut') if k in O])); fl = SN.Flurry(int(f), int(f) + 60, hit, 0.0, (.03, .02, 0.0), 21); r = fl.r; c = np.array(s.at.translation) + [0, .001, .003]
        for sg in (-1, 1):
            p = c + np.array([sg * P.FOOT_X * .001, 0, 0]); m = 9; a = r.normal(-math.pi / 2, .75, m); fl.lump(f + .01 + r.uniform(0, 1.6, m), p + np.stack([np.cos(a) * .006, np.sin(a) * .010, 0 * a], 1), np.stack([np.cos(a) * .16, np.sin(a) * r.uniform(.05, .24, m), r.uniform(.02, .30, m)], 1), .0005 + .0017 * r.rand(m) ** 1.8)
            m = 5; a = r.normal(math.pi / 2, .7, m); fl.lump(f + .01 + r.uniform(0, 1.6, m), p + np.stack([np.cos(a) * .006, np.sin(a) * .011, 0 * a], 1), np.stack([np.cos(a) * .12, np.sin(a) * r.uniform(.05, .22, m), r.uniform(.02, .2, m)], 1), .0005 + .0014 * r.rand(m) ** 1.8)
            m = 130; a = r.uniform(0, 2 * math.pi, m); fl.dust(f + .01 + r.uniform(0, 1.4, m), p + np.stack([np.cos(a) * .007, np.sin(a) * .010, 0 * a], 1), np.stack([np.cos(a) * r.uniform(.05, .38, m), np.sin(a) * r.uniform(.05, .38, m), r.uniform(.0, .42, m)], 1), life=(14, 34))
        fl.cloud(f, c, (0, -.06, .10), 3, .007, .030, .20, 22, .012); return fl.run('shed_robin', SN.home(s.sc, 'snow_robin'))


# ------------------------------------------------------------------------------------------------ my hand on the same snow
def hand(SN, scene, bed, points, frames, hits=(), seed=12):
    """points(f) -> the skin of my hand (world) at a frame; frames = (from, to): it comes down in that time and stays. The bed is pressed as low as the hand really is, frame by frame, and what it pushes away goes over both edges of the rail"""
    a, b = frames; T = {f: np.asarray(points(f)) for f in range(a, b + 1)}; end = T[b]; x0, half = float((end[:, 0].min() + end[:, 0].max()) / 2), float(np.ptp(end[:, 0]) / 2 + .022); under = end[(end[:, 2] < .925)]; _, deep, (X, Y, Z, _c) = stamp(SN, bed, 'my_hand', under, x0, half, wall=2.4, cuts=1, rim=2.2, bulge=3.0, skin=.0006); hz = float(np.percentile(Z, 95)); need = lambda P_: np.array([max(0.0, z - m) for x, y, z in zip(X, Y, Z) for m in [min((P_[(np.abs(P_[:, 0] - x) < .004) & (np.abs(P_[:, 1] - y) < .004)][:, 2]).tolist() or [9.0])]]); last = need(end); key = []
    for f in range(a, b + 1): q = need(T[f]); w = last > .004; key.append((f, float(np.clip(np.percentile(q[w] / last[w], 72) if w.any() else 0, 0, 1))))
    v = 0.0
    for f, u in key: v = max(v, u); SN.put(bed, 'my_hand', 'Print', v, f)
    go = next((f for f, u in key if u > .02), b); O = bpy.data.objects; ob = [O[k] for k in ('crest', 'seat_ash', 'seat_walnut', *hits) if k in O]; fl = SN.Flurry(go - 1, b + 70, SN.bvh_of(*SN.tris_of(ob)), 0.0, (.04, .05, 0.0), seed); r = fl.r; prev = 0.0
    for f, u in key:                                             # as much goes over the edges as is pressed out in that frame
        du = max(0.0, u - prev); prev = max(prev, u); n = int(round(du * 70))
        for side in (-1, 1): m = r.poisson(max(n, 0) / 2 + 1e-6); x = r.uniform(under[:, 0].min(), under[:, 0].max(), m); fl.lump(f + r.rand(m) * .9, np.stack([x, np.full(m, .276 + side * .012) + r.normal(size=m) * .002, r.uniform(.868, .882, m)], 1), np.stack([r.normal(size=m) * .05, side * r.uniform(.05, .30, m), r.uniform(-.05, .12, m)], 1), .0009 + .0052 * r.rand(m) ** 2.0); m *= 9; x = r.uniform(under[:, 0].min(), under[:, 0].max(), m); fl.dust(f + r.rand(m) * .9, np.stack([x, np.full(m, .276 + side * .012) + r.normal(size=m) * .003, r.uniform(.868, .884, m)], 1), np.stack([r.normal(size=m) * .08, side * r.uniform(.05, .35, m), r.uniform(-.05, .22, m)], 1), life=(16, 44))
        if du > .12: fl.cloud(f, (x0, .262, .876), (0, -.10, .06), 2, .010, .045, .20, 24, .02); fl.cloud(f, (x0, .290, .876), (0, .10, .06), 2, .010, .045, .20, 24, .02)
    print(f'NOTE my hand in the snow of the rail: from frame {go}, {deep:.1f} mm deep, x {end[:, 0].min():.3f} to {end[:, 0].max():.3f}', flush=True); return fl.run('shed_hand', SN.home(scene, 'snow_robin'))
