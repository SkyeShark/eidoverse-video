"""build.py: everything made, posed, keyed and saved. -> toys_wedding.blend (TOYS_WEDDING under the empty toys_wedding_root, TOYS_WEDDING_CAMS)
    run_blender.sh build.py [--flat 1129,1140,...|every12] [--nosave]"""
import os, sys, time, math
import numpy as np
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(HERE, 'src'))
import geo as G, toys as Y, choreo as C
from choreo import T, R
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; opt = lambda k, d=None: ARG[ARG.index(k) + 1] if k in ARG else d; MM = G.MM; t0 = time.time(); say = lambda *a: print('FILM', f'{time.time() - t0:6.1f}', *a, flush=True)
KS = list(range(C.K0, C.STOP + 1)); FR = [G.FR(k) for k in KS]; N = len(KS); I4 = Matrix.Identity(4)
def m_(M): M = M.copy(); M.translation *= MM; return M
def verts(o): V = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', V); return V.reshape(-1, 3).astype(float) / MM
def same(a, b): return max(abs(a[i][j] - b[i][j]) for i in range(3) for j in range(4)) < 1e-4
def touched(name, Ms, amp=.30, deg=.40, floor=True, flat=False):
    """every new pose has been touched by a hand: a third of a millimetre, less than half a degree; what is not moved stays"""
    seed = sum(ord(c) * (i + 3) for i, c in enumerate(name)); out = []; J = I4; prev = None
    for k, M in zip(KS, Ms):
        if prev is None or not same(M, prev): r = C.rng(91, seed, k); a = r.normal(0, .5, 3) * deg; d = np.clip(r.normal(0, .55, 3), -1.2, 1.2) * amp; a[:2] *= 0 if flat else 1; d[2] = 0 if flat else (abs(d[2]) * .25 if floor else d[2]); J = (d, R(a[2] * (.5 if flat else 1), 'Z') @ R(a[0] * (.3 if floor else 1), 'X') @ R(a[1] * (.3 if floor else 1), 'Y')); prev = M
        Q = M.copy(); p = Q.translation + Vector(J[0]); Q.translation = (0, 0, 0); Q = J[1] @ Q; Q.translation = p; out.append(Q)
    return out
DONE = {}
def put(o, Ms, vis=None, **kw):
    if kw.pop('hand', True): Ms = touched(o.name, Ms, **kw)
    DONE[o.name] = Ms
    first = next((i for i, v in enumerate(vis) if v), 0) if vis is not None else 0; Ms = [T((0, C.SETBACK(KS[max(first, i)]), 0)) @ Ms[max(first, i)] for i in range(N)]; G.key_matrices(o, FR, [m_(M) for M in Ms])
    if vis is not None and not all(vis): G.key_show(o, FR, vis)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24; sc.unit_settings.system = 'METRIC'; sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.frame_start, sc.frame_end = 1129, 1502
TW, TC = G.coll('TOYS_WEDDING'), G.coll('TOYS_WEDDING_CAMS'); sub = lambda n: G.coll('TW_' + n, TW); root = G.empty('toys_wedding_root', TW, size=.05); M = Y.Mats()
def own(o): o.parent = o.parent or root; return o

# ---- seven days
c = sub('days')
for i in range(7):
    o = own(Y.cube(M, c, i, f'day_{i + 1}') if i < 6 else Y.star(M, c, 'day_7_star')); V = verts(o); P = [C.day(i, k, V) for k in KS]; vis = [p[0] and k < 437 for p, k in zip(P, KS)]; put(o, [p[1] for p in P], vis)
say('days')
# ---- the chip
c = sub('chip'); parts = Y.chip(M, c)
for idx, (n, (o, home, tt, how)) in enumerate(parts.items()):
    own(o); V = verts(o); V = V if len(V) < 9000 else V[::3]; P = [C.piece(n, home, tt, how, k, V, idx) for k in KS]
    if n.startswith('pin_N'):                                                                                 # these far legs are plugged into the seven days: when a day leaves, its leg goes with it
        D = DONE[('day_%d' % (int(n[5]) + 1) if n != 'pin_N6' else 'day_7_star')]; a = C.leaves(int(n[5])) - 1 - C.K0; Q = touched(o.name, [p[1] for p in P]); put(o, [Q[i] if i <= a else D[i] @ D[a].inverted() @ Q[a] for i in range(N)], [p[0] for p in P], hand=False); continue
    put(o, [p[1] for p in P], [p[0] for p in P], flat=n == 'slate' or n.startswith(('frame', 'track', 'comb', 'spiral')))
say('chip', len(parts), 'pieces')
if '--nosheet' not in ARG: o = own(Y.sheet(M, c)); P = [C.sheet_at(k) for k in KS]; put(o, [p[1] for p in P], [p[0] for p in P], flat=True)
# ---- the verse, which becomes her skirt
c = sub('verse'); VS = Y.verse(M, c); GIRL = {k: C.girl(k) for k in KS}; DX, DY = C.DOLL
def girl_frame(k):
    p = GIRL[k]; G0 = T((DX, DY, (C.PAPER if k >= 440 else 0))) if k < 453 else T((C.WED[0], C.WED[1], .55)) @ Matrix.Diagonal((C.WED[2],) * 3 + (1,)); H = Y.HIP; L = T((0, 0, H)) @ R(p['lean'], 'Y') @ R(p['pitch'], 'X') @ T((0, 0, -H)); r = C.rng(77, k); J = T((r.normal(0, .16), r.normal(0, .16), 0)) @ R(r.normal(0, .22), 'Z'); return G0 @ J, L
def hoop_kw(v, k):
    p, q = GIRL[k], GIRL[max(k - 1, C.K0)]; w = (1., .8, .55, .3)[v.i]; turn = p['yaw'] - q['yaw'] if k not in (453,) and k > 441 else 0.; turn = turn if abs(turn) < 200 else 0.; return dict(fl=p['fl'], dz=p['dz'] + p['lag'] * w, yaw=(p['yaw'] - .20 * turn * w) if k >= 441 else 0.)
for v, o, bars, dots in VS:
    own(o); a = C.run_out(v, 9999) and int(round((51.75 + .125 * v.i) * 8)); vis = [k >= a for k in KS]; Vw, Ms = [], []; F0 = None
    for k in KS:
        if k < a: P = C.page(v, a)
        elif k < C.SPREAD[v.i]: P = C.page(v, k)
        else: P = C.to_hoop(v, v.W[:, 0], v.W[:, 1], v.W[:, 2], C.hoop_state(v, k), **hoop_kw(v, k))
        Vw.append(None if (k < a and Vw) else G.tube_pts(P, Y.WR, 8) * MM)
        if k >= 441: G0, L = girl_frame(k); Ms.append(G0 @ L @ T((-DX, -DY, 0)))
        else: Ms.append(I4)
    base = Vw[0]; Vw = [base if q is None else q for q in Vw]; G.key_shapes(o, FR, Vw); put(o, Ms, vis, hand=False)
    for (b, s), m in [(q, vb[1]) for q, vb in zip(bars, v.bars)] + [(q, vd[1]) for q, vd in zip(dots, v.dots)]:
        own(b); Q = s.V; Vb = []; vb = []; f0 = next(k for k in KS if C.shown(v, m, k))
        for k in KS:
            vb.append(k >= f0)
            if k < C.SPREAD[v.i]: P = Q + (v.x0, v.y0, C.PAPER) + ((0, 3., 13.) if k <= f0 else (0, 0, 0)); 
            else: P = C.to_hoop(v, Q[:, 0], Q[:, 1], Q[:, 2], C.hoop_state(v, k), **hoop_kw(v, k))
            Vb.append(P * MM)
        G.key_shapes(b, FR, Vb); put(b, Ms, vb, hand=False)
say('verse')
# ---- the daughter
c = sub('daughter'); D = Y.daughter(M, c); [own(o) for o in D.values()]; W0 = {k: girl_frame(k) for k in KS}
def B_(k): p = GIRL[k]; G0, L = W0[k]; return G0 @ T((0, 0, p['dz'])) @ L @ R(p['yaw'], 'Z')
on = lambda k, *w: GIRL[k]['on'] and all(GIRL[k][q] is not False and GIRL[k][q] is not None for q in w); bo = lambda k: GIRL[k]['body'] or 0.
put(D['body'], [B_(k) @ T((0, 0, Y.HIP + bo(k))) for k in KS], [on(k, 'body') for k in KS], floor=False, amp=.1, deg=.2)
put(D['belt'], [B_(k) @ T((0, 0, 104.4 + min(0, bo(k)))) for k in KS], [on(k, 'body') and k >= 441 for k in KS], hand=False)
put(D['neck'], [B_(k) @ T((0, 0, 139. + bo(k) + .4 * GIRL[k]['up'])) @ Matrix.Diagonal((1, 1, 1 + max(0, GIRL[k]['up']) / 9., 1)) for k in KS], [on(k, 'head') for k in KS], hand=False)
put(D['head'], [B_(k) @ T((0, 0, 140.4 + bo(k) + GIRL[k]['up'])) @ R(GIRL[k]['hy'], 'Z') @ R(GIRL[k]['hr'], 'Y') @ R(GIRL[k]['hp'], 'X') @ T((0, 0, 12.9)) for k in KS], [on(k, 'head') for k in KS], floor=False, amp=.12, deg=.45)
for n in ('eye_L', 'eye_R'): o = D[n]; o.parent = D['head']; G.key_matrices(o, FR, [Matrix.Diagonal((1, 1, .14 if GIRL[k]['blink'] else 1, 1)) for k in KS]); G.key_show(o, FR, [on(k, 'head') for k in KS])
zs = {n: verts(D[n]).mean(0) for n in ('eye_L', 'eye_R')}
def lid(n, shut):
    """a closed eye is a slit that lies on the skin, as flat as it is low: standing out like the open bead it threw a wedge of shadow down her cheek"""
    y = 19.5 * (-1 if n == 'eye_L' else 1); a = math.radians(y); return T(Vector(zs[n]) + Vector((math.sin(a), -math.cos(a), 0)) * .15) @ R(y, 'Z') @ Matrix.Diagonal((1, .30, .14, 1)) if shut else T(zs[n]) @ R(y, 'Z')
for n in zs: o = D[n]; a_ = math.radians(19.5 * (-1 if n == 'eye_L' else 1)); V = verts(o) - zs[n]; V = np.stack([math.cos(a_) * V[:, 0] + math.sin(a_) * V[:, 1], -math.sin(a_) * V[:, 0] + math.cos(a_) * V[:, 1], V[:, 2]], 1); o.data.vertices.foreach_set('co', (V * MM).astype(np.float32).ravel()); o.data.update(); G.key_matrices(o, FR, [m_(lid(n, False)) for k in KS])          # (each bead looks along its own -Y)
lm = bpy.data.materials.new('toy.lid'); lm.use_nodes = True; q_ = lm.node_tree.nodes['Principled BSDF']; q_.inputs['Base Color'].default_value = (.010, .0075, .0055, 1); q_.inputs['Roughness'].default_value = .95; q_.inputs['Specular IOR Level'].default_value = 0.
for n in zs:                                                                                               # shut, it is a matt line of its own: on the bead the lamp's point of light looked like a gap in it
    o = D[n]; s_ = o.copy(); s_.data = o.data.copy(); s_.animation_data_clear(); s_.name = 'girl_lid' + n[3:]; s_.data.materials.clear(); s_.data.materials.append(lm); o.users_collection[0].objects.link(s_); s_.parent = o.parent
    G.key_matrices(s_, FR, [m_(lid(n, True)) for k in KS]); G.key_show(s_, FR, [on(k, 'head') and bool(GIRL[k]['blink']) for k in KS]); o.animation_data_clear(); G.key_matrices(o, FR, [m_(lid(n, False)) for k in KS]); G.key_show(o, FR, [on(k, 'head') and not GIRL[k]['blink'] for k in KS])
o = D['curl']; G.key_matrices(o, FR, [m_(T((0, 0, 13.4)) @ R(GIRL[k]['curl'], 'Y')) for k in KS]); G.key_show(o, FR, [on(k, 'head') for k in KS])
sk = Y.skirt_shape(); so = own(sk.make('girl_skirt', M.crepe_rose, c)); Vs = []
pe = own(Y.skirt_shape(under=True).make('girl_petticoat', M.crepe_cream, c)); Vu = []
for k in KS:
    p = GIRL[k]; kw = dict(lift=p['lift'], open_=p['open'], drop=p['lag'] * .6)
    for q, u in ((Vs, False), (Vu, True)): V = Y.skirt_shape(p['fl'], under=u, **kw).V.copy(); z0 = 32. if 'hem' in p else 0.; V[:, 2] = (V[:, 2] - z0) * p['squat'] + p.get('hem', 0.); q.append(V * MM)
for o, q in ((so, Vs), (pe, Vu)): G.key_shapes(o, FR, q); put(o, [B_(k) for k in KS], [on(k) for k in KS], hand=False)
for sd, n in ((-1, 'L'), (1, 'R')):
    am, lg = [], []; Hs, Ss = [], []
    for k in KS:
        p = GIRL[k]; h = p[n]; S_ = Vector((4.4 * sd, 0, 132.5 + bo(k))); E, H = C.ik(S_, (sd * h[0], h[1], h[2] + bo(k)), 15.8, 14.8, (sd, .45, -.55)); am.append(G.tube_pts(C.limb(S_ - Vector((sd * 2.5, 0, 0)), E, H, 24, 5.), .78, 8) * MM); Hs.append(H)
        dz = p['dz']; air = max(0., dz); G0, L = W0[k]; hip = L @ Vector((5.2 * sd, 0, 94.)); hip.z += dz; f = Vector((7.6 * sd, -1.5, 6.2 + air)); E, f2 = C.ik(hip, f, 45.5, 45.5, (sd * .8, -1., 0)); lg.append(G.tube_pts(C.limb(hip, E, f2, 24, 9.), .95, 8) * MM); Ss.append(T((f2.x, f2.y, f2.z)) @ R(p['toe'], 'X') @ T((0, 0, -6.2)))
    w = Y.wire(C.limb((0, 0, 0), (15, 0, 0), (15, 14, 0), 24, 5.), .78, 8).set(edge=.15, cav=0.); a = own(w.make(f'girl_arm_{n}', M.copper_wire, c)); G.key_shapes(a, FR, am); put(a, [B_(k) for k in KS], [on(k, 'body', 'arms') for k in KS], hand=False)
    w = Y.wire(C.limb((0, 0, 0), (0, 0, -45), (0, 0, -90), 24, 5.), .95, 8).set(edge=.15, cav=0.); b = own(w.make(f'girl_leg_{n}', M.copper_wire, c)); G.key_shapes(b, FR, lg); put(b, [W0[k][0] @ R(GIRL[k]['yaw'], 'Z') for k in KS], [on(k, 'legs') for k in KS], hand=False)
    put(D['hand_' + n], [B_(k) @ T(H) for k, H in zip(KS, Hs)], [on(k, 'body', 'arms') for k in KS], floor=False, amp=.05, deg=.4); put(D['shoe_' + n], [W0[k][0] @ R(GIRL[k]['yaw'], 'Z') @ S_ for k, S_ in zip(KS, Ss)], [on(k, 'legs') for k in KS], amp=.1, deg=.3)
say('daughter')
# ---- the wedding
c = sub('dancers'); wed = [k >= 453 for k in KS]
for who, paint, wm, cr, seed in (('black', M.black, M.iron, M.crepe_rose2, 301), ('red', M.red, M.redwire, M.crepe_ochre, 402)):
    O = Y.dancer(M, c, who, paint, wm, cr, seed); PO = [C.dancer(who, k) for k in KS]; UP = T((0, 0, .55)); PO = [({n: UP @ m for n, m in p[0].items()}, p[1]) for p in PO]
    for n, o in O.items():
        if n in ('face', 'flower'): G.key_show(o, FR, wed); continue
        o.parent = root; put(o, [p[0][n] for p in PO], wed, floor=False, amp=.10 if n in ('body', 'head') else .04, deg=.30 if n in ('body', 'head') else .15)
    for n in ('L', 'R'): w = Y.wire(C.limb((0, 0, 0), (34, 0, 0), (34, 32, 0), 40, 9., (-9, 0, 0)), 1.25, 12).set(edge=.15, cav=0.); a = own(w.make(f'{who}_arm_{n}', wm, c)); G.key_shapes(a, FR, [G.tube_pts(C.limb(*p[1][n][:3], 40, 9., p[1][n][3]), 1.25, 12) * MM for p in PO]); put(a, [p[0]['body'] for p in PO], wed, floor=False, amp=.10, deg=.30)
c = sub('stage'); W = Y.wheel(M, c)
for r, o in enumerate(W[:4]): own(o); put(o, [T((0, Y.WH['y'], Y.WH['z'])) @ R(C.wheel_deg(r, k), 'Y') for k in KS], wed, floor=False, amp=.12, deg=.12)
own(W[4]); BK = C.SETBACK(460); W[4].location = (0, (Y.WH['y'] + BK) * MM, Y.WH['z'] * MM); G.key_show(W[4], FR, wed)
for n, o in Y.stand(M, c).items(): own(o); o.location = ({'post_mid': 0, 'post_L': -Y.SPAN, 'post_R': Y.SPAN}[n] * MM, (Y.WH['y'] + (11.6 if n == 'post_mid' else -9.) + BK) * MM, .45 * MM); G.key_show(o, FR, wed)
h = own(Y.wire(G.spline([(0, Y.WH['y'] + 8., 295.), (0, Y.WH['y'] + 2., 292.), (0, Y.WH['y'] - 6., 287.), (0, Y.WH['y'] - 10.6, 281.6), (0, Y.WH['y'] - 9.2, 278.6), (0, Y.WH['y'] - 6.6, 280.4)], 8), .75, 10).set(edge=.2, cav=0.).make('post_hook', M.brass, c)); h.location.y = BK * MM; G.key_show(h, FR, wed)
th, FL = Y.bunting(M, c, Y.WH['y'] - 9.); own(th); th.location.y = BK * MM; G.key_show(th, FR, wed)
for i, (o, p, sl) in enumerate(FL): own(o); put(o, [T(p) @ R(-sl, 'Y') @ R(C.flag_deg(i, k)[0] * .35, 'Y') @ R(C.flag_deg(i, k)[1], 'X') for k in KS], wed, floor=False, amp=.05, deg=.3)
say('stage')
c = sub('confetti'); CF = Y.confetti(M, c); PA = C.Paper([q[1] for q in CF], lambda t: C.cam_w4(t)[0], V=[verts(q[0]) for q in CF]); say('paper placed', PA.placed, 'of', PA.n)
for i, (o, kind, z) in enumerate(CF): own(o); P = [PA.at(i, k) for k in KS]; put(o, [p[1] for p in P], [p[0] and k >= 453 for p, k in zip(P, KS)], floor=False, amp=.2, deg=.6)
say('paper')
# ---- the cameras
for n, f0, f1 in C.SHOTS:
    cd = bpy.data.cameras.new(n); cd.sensor_width = 36; cd.clip_start, cd.clip_end = .02, 60.; cd.dof.use_dof = True; cd.dof.aperture_blades = 7; o = bpy.data.objects.new(n, cd); TC.objects.link(o); o.parent = root; o.rotation_mode = 'QUATERNION'; fr = list(range(f0, f1 + 1)); L, Q, F = [], [], []; prev = None
    for f in fr:
        p, a, lens, fo, stop = C.CAM[n]((f - 1) / 24.); q = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y')
        if prev is not None and prev.dot(q) < 0: q.negate()
        prev = q; L.append(Vector(p) * MM); Q.append(q); d = q @ Vector((0, 0, -1)); F.append((Vector(fo) - Vector(p)).dot(d) * MM)
    G.curves_of(o, 'location', 3, fr, L); G.curves_of(o, 'rotation_quaternion', 4, fr, Q); G.curves_of(cd, 'dof.focus_distance', 1, fr, F); cd.lens, cd.dof.aperture_fstop = lens, stop; mk = sc.timeline_markers.new(n, frame=f0); mk.camera = o
    if n == 'cam_w1': sc.camera = o
sc.frame_set(1129); nv = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == 'MESH'); say('objects', len(bpy.data.objects), 'points', nv)
if '--nosave' not in ARG:
    for im in bpy.data.images:
        if im.filepath: im.pack(); im.filepath = im.filepath_raw = '//tex/' + os.path.basename(bpy.path.abspath(im.filepath))
    p = os.path.join(HERE, opt('--file', 'toys_wedding.blend')); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=p, compress=True); say('SAVED', f'{os.path.getsize(p) / 1e6:.1f} MB')
if '--flat' in ARG:
    sys.path.insert(0, os.path.abspath(os.path.join(HERE, '..', '..', 'film'))); from flat import flat_export; f = opt('--flat'); fr = list(range(1129, 1503, int(f[5:]))) if f.startswith('every') else [int(q) for q in f.split(',')]
    me = bpy.data.meshes.new('bench'); me.from_pydata([(-.34, -1, 0), (.34, -1, 0), (.34, 1, 0), (-.34, 1, 0)], [], [(0, 1, 2, 3)]); b = bpy.data.objects.new('bench', me); sc.collection.objects.link(b); m = bpy.data.materials.new('b'); m['flat'] = (.42, .27, .15, 0.); me.materials.append(m)
    class Sc:                                                                                                 # the camera bound at each frame
        pass
    flat_export(sc, fr, os.path.join(HERE, 'tmp', opt('--name', 'all') + '.npz')); say('flat', len(fr))
