"""BUILD robin.blend: the rig, the skin, the plumage (curves on Geometry Nodes), wing and tail blades, bill, eyes, feet.
    run_blender.sh build_robin.py [--quick]
Geometry is made in millimetres by robin_geo / plumage / parts and written in metres. Rest pose = perched on the rail,
wings folded, feathers fluffed; origin = the rail's highest line."""
import os, sys, time
import bpy
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import robin_geo as G, plumage as F, parts as P
from robin_geo import nrm, dot, lerp, sstep, srgb, TAU, COL
import materials as M
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
QUICK = '--quick' in argv
T0 = time.time()
def log(*a): print(f'[robin {time.time() - T0:6.1f}]', *a, flush=True)

for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
SC = bpy.context.scene; COLL = bpy.data.collections.new('robin'); SC.collection.children.link(COLL)
MM = .001
LR = (('L', 1.0), ('R', -1.0))


def link(name, data):
    o = bpy.data.objects.new(name, data); COLL.objects.link(o); return o


def mesh(name, V, Fc, mats=(), smooth=True, mi=None):
    me = bpy.data.meshes.new(name); me.from_pydata((np.asarray(V) * MM).tolist(), [], [tuple(int(i) for i in f) for f in Fc]); me.update()
    for m in mats: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if mi is not None: me.polygons.foreach_set('material_index', np.asarray(mi, np.int32))
    return me


KINDS = {'FLOAT': 'value', 'INT': 'value', 'FLOAT_VECTOR': 'vector', 'FLOAT_COLOR': 'color', 'BYTE_COLOR': 'color'}


def attr(d, name, val, kind='FLOAT', dom='POINT'):
    a = d.attributes.new(name, kind, dom); v = np.asarray(val)
    if kind.endswith('COLOR') and v.shape[-1] == 3: v = np.concatenate([v, np.ones(v.shape[:-1] + (1,))], -1)
    a.data.foreach_set(KINDS[kind], v.astype(np.int32 if kind == 'INT' else np.float32).ravel()); return a


def weights(o, W):
    """W {bone: (n,) weights}"""
    for b, w in W.items():
        g = o.vertex_groups.new(name=b); q = np.nonzero(w > 1e-4)[0]; k = np.round(w[q], 3)
        for v in np.unique(k): g.add(q[k == v].tolist(), float(v), 'REPLACE')


# ================================================================================================ the body's skin
B = G.Body(); G.fit_sheet(B); log('body', B.nu, B.nv, 'eye', B.eye_c.round(2), B.eye_axis.round(2))
PADS = {s: F.Patch(sg) for s, sg in LR}

# ================================================================================================ the rig
BONES = []                                                   # (name, head, tail, z axis, parent, deform)
def bone(n, h, t, z=(0, 0, 1), p=None, d=True): BONES.append((n, np.asarray(h, float), np.asarray(t, float), np.asarray(z, float), p, d))


bone('root', (0, 0, 0), (0, -12, 0), (0, 0, 1), None, False)
bone('body', (0, 10, 24), (0, -2, 43), (0, 1, .6), 'root')
bone('chest', (0, -2, 43), (0, -10, 52), (0, 1, .6), 'body')
bone('neck1', (0, -3.5, 48), (0, -6.6, 51.8), (0, 1, .6), 'chest'); bone('neck2', (0, -6.6, 51.8), (0, -9.3, 55.4), (0, 1, .6), 'neck1')
bone('neck3', (0, -9.3, 55.4), (0, -11, 58.6), (0, 1, .6), 'neck2'); bone('head', (0, -11, 58.6), (0, -27, 60), (0, 0, 1), 'neck3')
hinge = P.bill_pt(0, np.array(-4.2), np.array(-.10)); hingeu = P.bill_pt(0, np.array(-1.5), np.array(1.7))
bone('jaw', hinge, P.bill_pt(0, np.array(10.0), np.array(-.3)), (0, 0, 1), 'head'); bone('bill_up', hingeu, P.bill_pt(0, np.array(10.5), np.array(-.2)), (0, 0, 1), 'head')
bone('tongue', P.bill_pt(0, np.array(-6.0), np.array(-.6)), P.bill_pt(0, np.array(6.4), np.array(-.5)), (0, 0, 1), 'jaw')
bone('tail', G.TAIL_ROOT, G.TAIL_ROOT + G.TAIL_DIR * 16, (0, .743, .669), 'body')
TD, TU = G.TAIL_DIR, nrm(np.array([0, .743, .669]))
EYE = {}
for s, sg in LR:
    m = np.array([sg, 1, 1]); c, ax = B.eye_c * m, B.eye_axis * m; E = P.eye_frame(ax); EYE[s] = (c, ax, E)
    bone(f'eye.{s}', c, c + ax * 6, E[:, 1], 'head'); bone(f'lid_lo.{s}', c, c + E[:, 0] * 5, ax, 'head'); bone(f'lid_up.{s}', c, c + E[:, 0] * 5, ax, 'head')
    # tail feathers
    for k in range(1, 7):
        an = np.radians([0.6, 1.5, 2.4, 3.2, 3.9, 4.6][k - 1]) * sg; d = TD * np.cos(an) + np.array([np.sin(an), 0, 0]); ro = np.radians(4 + 6.5 * (k - 1)) * sg; up_ = TU * np.cos(ro) + np.array([np.sin(ro), 0, 0]); h = G.TAIL_ROOT + np.array([sg * (.30 + .36 * k), 0, 0]) - TU * (.10 * k + .035 * k * k) + TD * 1.0
        bone(f'r{k}.{s}', h, h + d * 20, up_, 'tail')
    # the wing's arm, folded
    S_, E_, W_, H_ = (G.sheet(a, b, h)[0] * m for a, b, h in ((5.5, 16.0, -4.0), (20, 11.5, -1.0), (0, 0, -.8), (15.4, -3.2, -.6)))
    nw = G.sheet(8.0, 4.0)[1] * m
    bone(f'wing.{s}', S_, S_ + np.array([0, 8, 0]), nw, 'chest', False); bone(f'humerus.{s}', S_, E_, nw, f'wing.{s}'); bone(f'ulna.{s}', E_, W_, nw, f'humerus.{s}'); bone(f'hand.{s}', W_, H_, nw, f'ulna.{s}')
    aw, nw_ = np.array([0, *G.W_A]), nrm(G.sheet(8.0, 4.0)[1]) ; aw = nrm(aw - (aw @ nw_) * nw_)
    for b_, (a, b) in (('pS', (8.0, 7.0)), ('pE', (17, 5.0)), ('pW', (3.0, 0)), ('pH', (14.0, -2.0))): o_ = G.sheet(a, b, -4.6)[0]; bone(f'{b_}.{s}', o_ * m, (o_ + aw * 4) * m, nw_ * m, f'wing.{s}')
    h = G.sheet(5.0, 1.0, 1.0)[0] * m; bone(f'pad.{s}', h, G.sheet(15.0, 1.0, 1.0)[0] * m, G.sheet(9.0, 1.0)[1] * m, f'ulna.{s}')
    for n in F.BLADES:
        a, b, h_, x, l, wo, wi, L, kd = F.blade_grid(n); q0, q1 = G.sheet(a[0, 6], b[0, 6], F.BLADES[n][7])[0], G.sheet(a[-1, 6], b[-1, 6], F.BLADES[n][7])[0]
        nn = G.sheet(a[14, 6], b[14, 6])[1]; bone(f'{n}.{s}', q0 * m, q1 * m, nn * m, f'hand.{s}' if kd in ('P', 'PC', 'A') else f'ulna.{s}')
    # the leg
    A_, K_, H_ = P.ANKLE * m, P.KNEE * m, P.HIP * m; F0 = P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]
    bone(f'femur.{s}', H_, K_, (0, 0, 1), 'body', False); bone(f'tibia.{s}', K_, A_, (0, 0, 1), f'femur.{s}'); bone(f'tarsus.{s}', A_, F0, (0, -1, 1), f'tibia.{s}')
    for t, cuts in P.TOE_BONES.items():
        pr = f'tarsus.{s}'; C, r, N, Q, rc = P.toe(t, sg); ss = np.linspace(0, P.TOES[t][1], len(C))
        for i in range(len(cuts) - 1):
            at = lambda v: np.array([np.interp(v, ss, C[:, k]) for k in range(3)]); a_, b_ = at(cuts[i]), at(cuts[i + 1])
            if i == 0: a_ = F0 * .55 + a_ * .45
            bone(f'{t}_{i + 1}.{s}', a_, b_, N[int((cuts[i] + cuts[i + 1]) / 2 / P.TOES[t][1] * 69)], pr); pr = f'{t}_{i + 1}.{s}'
for i, n in enumerate(('ctl_fluff', 'ctl_ruffle', 'ctl_breathe', 'ctl_throat', 'ctl_fold.L', 'ctl_fold.R')): bone(n, (52 + 0 * i, 10, 20 + 14 * i), (52, 10, 28 + 14 * i), (0, -1, 0), 'root', False)

arm = bpy.data.armatures.new('robin_rig'); rig = link('robin_rig', arm); bpy.context.view_layer.objects.active = rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n, h, t, z, p, d in BONES:
    e = arm.edit_bones.new(n); e.head, e.tail = Vector(h * MM), Vector(t * MM); e.align_roll(Vector(z)); e.use_deform = d
    if p: e.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type = 'STICK'; rig.show_in_front = True
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
CTL = {'ctl_fluff': 'location Y: 0 = puffed against the cold (rest), +0.010 = sleek, -0.004 = puffed to the limit', 'ctl_ruffle': 'location Y: 0 = calm, +0.010 = every feather on end',
       'ctl_fold.L': 'location Y: 0.010 = the left wing is open (its arm feathers show); written by the solver', 'ctl_fold.R': 'the same, right wing', 'ctl_breathe': 'location Y: +0.010 = a full breath in', 'ctl_throat': 'location Y: +0.010 = the throat swollen in song'}
for n, d in CTL.items(): rig.pose.bones[n]['what'] = d
log('rig', len(BONES), 'bones')


def armature(o):
    o.parent = rig; m = o.modifiers.new('rig', 'ARMATURE'); m.object = rig; return m


def driver(kb, bone_):
    f = kb.driver_add('value'); dr = f.driver; dr.type = 'SCRIPTED'; v = dr.variables.new(); v.name = 'v'; v.type = 'TRANSFORMS'; tg = v.targets[0]
    tg.id = rig; tg.bone_target = bone_; tg.transform_type = 'LOC_Y'; tg.transform_space = 'LOCAL_SPACE'; dr.expression = 'v * 100'


# ---- skin mesh: the loft and the two forearm pads in one object
nu, nv = B.nu, B.nv; V = [B.B.reshape(-1, 3)]; Fc = [(i * nv + j, i * nv + (j + 1) % nv, (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv)]
tipc = B.B[-1].mean(0) + G.TAIL_DIR * .5; V.append(tipc[None]); Fc += [((nu - 1) * nv + j, (nu - 1) * nv + (j + 1) % nv, nu * nv) for j in range(nv)]
off = nu * nv + 1; OFF = {}
for s, sg in LR:
    S = PADS[s]; OFF[s] = off; V.append(S.B.reshape(-1, 3))
    q = [(off + i * S.nv + j, off + i * S.nv + j + 1, off + (i + 1) * S.nv + j + 1, off + (i + 1) * S.nv + j) for i in range(S.nu - 1) for j in range(S.nv - 1)]
    Fc += q if sg > 0 else [f[::-1] for f in q]; off += S.nu * S.nv
ARM = F.ArmSkin(); AOFF = {}; V_ARM = F.ARM_FOLDED
BP = {b[0]: b for b in BONES}
def arm_rest():
    """the open arm's points carried back to the folded wing (left side)"""
    Pf = np.array([BP[f'{b}.L'][1] for b in ('pS', 'pE', 'pW', 'pH')]); y = nrm(BP['pS.L'][2] - BP['pS.L'][1]); z = nrm(BP['pS.L'][3] - (BP['pS.L'][3] @ y) * y); l = np.cross(y, z); Po = np.array([F.OPEN_S, F.OPEN_E, F.OPEN_W, F.OPEN_H])
    r = ARM.B[..., :2] - ARM.w @ Po; return ARM.w @ Pf + V_ARM * (r[..., :1] * l + r[..., 1:] * y + ARM.B[..., 2:] * z)
AR = arm_rest()
for s, sg in LR:
    AOFF[s] = off; V.append((AR * [sg, 1, 1]).reshape(-1, 3)); q = [(off + i * ARM.nv + j, off + i * ARM.nv + (j + 1) % ARM.nv, off + (i + 1) * ARM.nv + (j + 1) % ARM.nv, off + (i + 1) * ARM.nv + j) for i in range(ARM.nu - 1) for j in range(ARM.nv)]; Fc += q if sg > 0 else [f[::-1] for f in q]; off += ARM.nu * ARM.nv
V = np.concatenate(V); rnd = np.random.default_rng(3)
qq, tt = np.broadcast_to(B.q[:, None], (nu, nv)), np.broadcast_to(B.th[None], (nu, nv))
c0, _ = G.colours(B.O, qq, tt, B, np.full((nu, nv, 4), .5)); sk = np.concatenate([c0.reshape(-1, 3), c0[-1].mean(0)[None], np.tile(COL['pad'], (off - nu * nv - 1, 1))]) * .42
me = mesh('robin_body', V, Fc, [M.skin()]); attr(me, 'col', sk, 'FLOAT_COLOR'); body = link('robin_body', me)
# weights: how far up the neck a point lies decides who carries it
p = V[:nu * nv]; tau = (p - np.array([0, -3.5, 48.0])) @ nrm(np.array([0, -.58, .815]))
def hat(a, b, c, d): return sstep(a, b, tau) * (1 - sstep(c, d, tau))
W = {'chest': sstep(-16, -3, tau) * (1 - sstep(-3, 3, tau)), 'neck1': hat(-3, 3, 3, 8), 'neck2': hat(3, 8, 8, 12.5), 'neck3': hat(8, 12.5, 12.5, 17), 'head': sstep(12.5, 17, tau)}
W['body'] = 1 - sum(W.values()); q_, chi = qq.ravel(), B.reg['chi'].ravel(); tl = sstep(13.4, 16.0, q_); W = {k: w * (1 - tl) for k, w in W.items()}; W['tail'] = tl
jw = W['head'] * sstep(1.75, 2.35, chi) * (1 - sstep(1.0, 3.4, q_)) * .85; W['jaw'] = jw; W['head'] = W['head'] - jw
n = len(V); W = {k: np.concatenate([w, np.zeros(n - len(w))]) for k, w in W.items()}; W['tail'][nu * nv] = 1
for s, _ in LR: w = np.zeros(n); w[OFF[s]:OFF[s] + PADS[s].nu * PADS[s].nv] = 1; W[f'pad.{s}'] = w
for s, _ in LR:
    for k, b_ in enumerate(('pS', 'pE', 'pW', 'pH')): w = np.zeros(n); w[AOFF[s]:AOFF[s] + ARM.nu * ARM.nv] = ARM.w[..., k].ravel(); W[f'{b_}.{s}'] = w
weights(body, W)
body.shape_key_add(name='Basis')
def key(name, D, b):
    k = body.shape_key_add(name=name); X = V.copy(); X[:nu * nv] += D.reshape(-1, 3); X[nu * nv] = X[(nu - 1) * nv:nu * nv].mean(0) + G.TAIL_DIR * .5
    k.data.foreach_set('co', (X * MM).astype(np.float32).ravel()); k.slider_min, k.slider_max = -1, 2; driver(k, b); return k
sp = B.sp(B.q)[:, None]; mid = np.stack([0 * sp[..., 0], sp[..., 2] + (sp[..., 0] - sp[..., 2]) * .54, sp[..., 3] + (sp[..., 1] - sp[..., 3]) * .54], -1)
kq = np.interp(B.q, [0, 1, 3, 4.5, 6, 8, 10, 13, 15, 17], [1, .97, .93, .87, .77, .74, .74, .78, .9, 1])[:, None, None]
SLK = (B.B - mid) * (kq - 1); key('sleek', SLK, 'ctl_fluff')
br = (B.reg['breast'] * .75 + B.reg['belly'] * .8 * (1 - sstep(11, 14, qq)) + .25 * B.reg['vent'] * sstep(5, 8, qq) * (1 - sstep(11, 14, qq)))[..., None]
key('breathe', B.N * np.clip(br, 0, 1) * 1.15, 'ctl_breathe')
th_ = B.reg['vent'] * np.exp(-((qq - 3.4) / 1.5) ** 2) * np.exp(-(B.B[..., 0] / 9.5) ** 2); key('throat', (B.N * 1.0 + np.array([0, -.4, -.45])) * th_[..., None] * 2.3, 'ctl_throat')
armature(body)
log('skin', len(V))

# ================================================================================================ the plumage
rg = np.random.default_rng(12)
R_ = B.reg; ones = np.ones((nu, nv)); face, head, belly, breast, rump, flank = (R_[k] for k in ('face', 'head', 'belly', 'breast', 'rump', 'flank')); vent = R_['vent']
def mix(back, crown, breast_, belly_, face_, cheek, rump_):
    a = lerp(back, crown, head); a = lerp(a, breast_, breast); a = lerp(a, belly_, belly); a = lerp(a, cheek, vent * head); a = lerp(a, face_, face); return lerp(a, rump_, rump)
DENS = 1.0 if QUICK else .82
FS = dict(sp=mix(1.95, 1.12, 1.70, 1.95, .74, .98, 2.0) * DENS, L=mix(9.6, 4.6, 9.8, 14.0, 2.3, 4.0, 11.5), hw=mix(2.15, .95, 1.62, 2.05, .50, .86, 2.2), loose=mix(.16, .20, .58, 1.0, .25, .32, .62),
          cup=mix(.050, .09, .05, .035, .12, .10, .04), streak=mix(.20, .50, .16, .10, .15, .18, .15), th=R_['th'])
wa, wb = F.wing_ab(B.B); side_ = np.abs(B.B[..., 0]) > 6; inw = np.where(side_, F.poly_in(wa, wb, F.FOLDED), -9.0)
under = sstep(1.0, 4.0, inw)                                                                       # skin the folded wing covers
FS['th'] = lerp(FS['th'], np.minimum(FS['th'], 1.5), under); FS['L'] = lerp(FS['L'], np.minimum(FS['L'], 7.0), under); FS['sp'] = lerp(FS['sp'], np.maximum(FS['sp'], 2.3), under)
de, away = B.eye_dist(B.O); ok = (de > 3.35) & (B.q[:, None] > .18) & ~((B.q[:, None] > 15.0) & (R_['chi'] > 1.15) & (R_['chi'] < 2.45))
FS['L'] = FS['L'] * lerp(1.0, .60, sstep(14.2, 16.6, B.q))[:, None]
B.wrap = True
u, v = F.scatter(B, FS['sp'], ok, 5); at = lambda A: B.at(A, u, v)
print('roots', len(u))


def flow(u, v):
    """the lie of the plumage: from the bill back over the body, parted round the eye, tucked over the wing's edges"""
    t = nrm(B.at(B.Pu, u, v))                                                                      # u runs bill -> tail
    p = B.at(B.B, u, v); d, aw = B.eye_dist(p); t = t + aw * (1.5 * np.exp(-((d - 2.9) / 1.5) ** 2))[:, None]
    a, b = F.wing_ab(p); s = np.where(p[:, 0] >= 0, 1.0, -1.0); big = np.abs(p[:, 0]) > 6
    up_ = np.stack([0 * a, np.full_like(a, G.W_B[0]), np.full_like(a, G.W_B[1])], -1)
    top = np.interp(a, [-5, 3, 14, 26, 37, 45], [6.5, 11, 12.3, 11.6, 9.6, 7.2]); over = big * np.exp(-((b - top - 2.5) / 3.6) ** 2) * sstep(-8, 2, a) * (1 - sstep(26, 40, a))
    lo = np.interp(a, [-5, 6, 16, 28, 40, 55], [-5.5, -7.6, -8.6, -9.6, -9.4, -8.6]); undr = big * np.exp(-((b - lo + 2.0) / 2.6) ** 2) * sstep(-2, 6, a) * (1 - sstep(28, 42, a))
    return nrm(t - up_ * (.75 * over)[:, None] + up_ * (.42 * undr)[:, None])


def grow(S, u, v, T, L, hw, Th, loose, cup, streak, col, dark, nb, npt, flow_=None, over=True, t0=.30, w0=.055):
    C, Tt, Bt, Nt = F.march(S, u, v, T, L, flow=flow_); kap = F.lateral_drop(S, u, v, Bt[:, 0]); ov = None
    if over:                                                                                       # feathers rooted outside the folded wing climb over its edge
        a, b = F.wing_ab(C); i = np.where(np.abs(C[..., 0]) > 6, F.poly_in(a, b, F.FOLDED), -9); ov = 2.0 * sstep(-1.0, 3.0, i) * (1 - sstep(.0, 1.5, i[:, :1])) * (1 - .55 * sstep(20, 45, a))
    return F.barbs(C, Tt, Bt, Nt, kap, L, hw, Th, loose, cup, col, dark, streak, nb, npt, rg, ov, t0, w0)


ALL = dict(P=[], n=[], c=[], r=[], size=[], root=[], tri=[], bar=[], T=[], amp=[], arm=[])
def add(res, root, tri, bar, T, amp, arm=0.0):
    P_, n_, c_, r_ = res; f, J, K_ = r_.shape
    for k, x in zip('Pncr', (P_, n_, c_, r_)): ALL[k].append(x.reshape(-1, *x.shape[3:]).astype(np.float32))
    ALL['size'].append(np.full(f * J, K_)); rep = lambda x: np.repeat(np.asarray(x), J, axis=0)
    ALL['root'].append(rep(root)); ALL['tri'].append(rep(tri)); ALL['bar'].append(rep(bar)); ALL['T'].append(rep(T)); ALL['amp'].append(rep(amp)); ALL['arm'].append(np.full(f * J, arm))


def tri_of(u, v, nv_, off=0, wrap=True):
    i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j; j1 = (j + 1) % nv_ if wrap else j + 1; lo = fu + fv < 1; id_ = lambda a, b: off + a * nv_ + b
    t = np.where(lo[:, None], np.stack([id_(i, j), id_(i, j1), id_(i + 1, j)], -1), np.stack([id_(i + 1, j1), id_(i + 1, j), id_(i, j1)], -1))
    b = np.where(lo[:, None], np.stack([1 - fu - fv, fv, fu], -1), np.stack([fu + fv - 1, 1 - fv, 1 - fu], -1)); return t, b


qr = np.interp(u, np.arange(nu), B.q); thr = v / nv * TAU; Pr = B.at(B.O, u, v); rr = rg.random((len(u), 4)); col, org = G.colours(Pr, qr, thr, B, rr)
dk = lerp(np.broadcast_to(COL['down'], col.shape), col * .38, .45); T = flow(u, v)
Lr = at(FS['L']) * np.clip(rg.normal(1, .10, len(u)), .75, 1.3); hw = at(FS['hw']) * np.clip(rg.normal(1, .10, len(u)), .75, 1.3); Thr = at(FS['th']) * (.84 + .26 * rg.random(len(u))); lo = np.clip(at(FS['loose']) * (.7 + .6 * rg.random(len(u))), 0, 1.1)
edge_ = np.exp(-(G.poly_sd(Pr[:, 1], Pr[:, 2], G.ORANGE) / 3.2) ** 2) * (org > .5); Lr = Lr * (1 - .26 * edge_)      # the orange ends in short teeth, not in drips
stray = (edge_ < .2) & (rg.random(len(u)) < .10 * np.clip(at(FS['loose']) * 1.5 - .3, 0, 1)) & (at(under) < .2); Lr = np.where(stray, Lr * 1.22, Lr); Thr = np.where(stray, Thr * 1.42, Thr); lo = np.where(stray, lo + .35, lo)      # tufts that will not lie down
# a feather in front of the eye stops short of it
Rt = B.at(B.B, u, v); d0, aw = B.eye_dist(Rt); hd = -(T * aw).sum(1); miss = np.sqrt(np.maximum(d0 ** 2 * (1 - hd ** 2), 0)); hit = (hd > 0) & (miss < 3.0) & (d0 < 9); Lr = np.where(hit, np.minimum(Lr, np.maximum(d0 - 3.05, .7)), Lr)
Lr = np.where(d0 < 5.5, np.minimum(Lr, 2.4), Lr)
fl = lerp(.10, 1.0, at(R_['body'])) * (1 - .5 * at(under)); amp = np.stack([fl * np.clip(.7 + 1.2 * at(FS['loose']), 0, 1.5), fl, rg.random(len(u))], -1)
tri, bar = tri_of(u, v, nv)
cls = np.where(at(FS['hw']) < .75, 0, np.where(at(FS['hw']) < 1.35, 1, np.where(at(under) > .6, 4, np.where(at(FS['loose']) > .55, 3, 2))))
CLS = {0: (12, 4, .040, .32), 1: (19, 4, .043, .36), 2: (31, 4, .049, .45), 3: (33, 5, .049, .42), 4: (15, 4, .070, .45)}                    # barbs a side, points a barb, radius, where on the shaft they begin
for k, (nb, npt, w0, t0) in CLS.items():
    m = cls == k; z = np.nonzero(m)[0]; nb = int(nb * (.7 if QUICK else 1)); w0 = w0 * (1.2 if QUICK else 1)
    for q in np.array_split(z, max(1, len(z) // 900)) if len(z) else []:
        res = grow(B, u[q], v[q], T[q], Lr[q], hw[q], Thr[q], lo[q], at(FS['cup'])[q], at(FS['streak'])[q], col[q], dk[q], nb, npt, flow, True, t0, w0); add(res, Rt[q], tri[q], bar[q], T[q], amp[q])
    log('class', k, 'feathers', m.sum(), 'barbs', m.sum() * (2 * nb + 1))
# round the eye: a pale ring of tiny feathers on the lid's edge, then dense short ones, where nothing upstream covers the skin
UV = np.stack(np.meshgrid(np.arange(nu, dtype=float), np.arange(nv, dtype=float), indexing='ij'), -1)
dB, awB = B.eye_dist(B.B); sp_ = np.full((nu, nv), .56); near = (dB > 2.9) & (dB < 7.4); a_, b_ = F.scatter(B, sp_, near, 77, 40); R2 = B.at(B.B, a_, b_); d2, aw2 = B.eye_dist(R2); T2 = nrm(flow(a_, b_) + aw2 * (2.2 * np.exp(-((d2 - 2.9) / 1.2) ** 2))[:, None])
keep = ((T2 * aw2).sum(1) > -.35) | (d2 < 4.0); a_, b_, R2, d2, aw2, T2 = (q[keep] for q in (a_, b_, R2, d2, aw2, T2)); n_ = len(a_); x = rg.random((n_, 4)); T2 = np.where(((T2 * aw2).sum(1) < .25)[:, None] & (d2 < 4.2)[:, None], nrm(T2 + aw2 * 1.1), T2)
c2, _ = G.colours(B.at(B.O, a_, b_), np.interp(a_, np.arange(nu), B.q), b_ / nv * TAU, B, x); M2 = np.where(R2[:, :1] >= 0, 1.0, -1.0) * np.array([1.0, 0, 0]) + np.array([0, 1.0, 1.0]); E2 = P.eye_frame(B.eye_axis); upw, fwd = (aw2 * M2) @ E2[:, 1], (aw2 * M2) @ E2[:, 0]
ring = .30 * np.exp(-((d2 - 3.05) / .42) ** 2) * np.clip(.80 + .35 * upw - .45 * fwd, .25, 1.0) * (.75 + .25 * x[:, 0]); c2 = lerp(c2, COL['ring'] * (.95 + .25 * x[:, 1:2]), ring[:, None])
k_ = sstep(2.9, 6.5, d2); res = grow(B, a_, b_, T2, lerp(.95, 2.7, k_) * (.85 + .3 * x[:, 2]), lerp(.30, .72, k_), lerp(.16, 1.0, k_) * (.8 + .4 * x[:, 3]), np.full(n_, .22), np.full(n_, .10), np.full(n_, .12), c2, c2 * .62, 10, 4, None, False, .04, .036); t_, br_ = tri_of(a_, b_, nv); add(res, R2, t_, br_, T2, np.zeros((n_, 3))); log('round the eyes', n_)
for s, sg in LR:                                                                                   # and the ring itself: a fine pale line of feathers on the lid's edge
    c, ax, E = EYE[s]; na = 190; g = (np.arange(na) + rg.random(na) * .5) / na * TAU; rad = np.where(np.arange(na) % 2 == 0, 2.93, 3.12); dr = np.cos(g)[:, None] * E[:, 0] * 1.03 + np.sin(g)[:, None] * E[:, 1]; X = c + ax * np.sqrt(G.EYE_R ** 2 - rad ** 2)[:, None] + dr * rad[:, None]
    g_ = np.linalg.norm(B.B[:80] - X[:, None, None], axis=-1).reshape(na, -1).argmin(1); u0, v0 = (g_ // nv).astype(float), (g_ % nv).astype(float); st = np.linspace(-1, 1, 21); du, dv = np.meshgrid(st, st, indexing='ij'); W_ = np.linalg.norm(B.at(B.B, u0[:, None] + du.ravel(), v0[:, None] + dv.ravel()) - X[:, None], axis=-1).argmin(1); uu, vv = np.clip(u0 + du.ravel()[W_], 0, None), v0 + dv.ravel()[W_]
    up_, fw_ = np.sin(g), np.cos(g); fade = np.clip(.86 + .30 * up_ - .42 * fw_, .30, 1.0) * (.8 + .2 * rg.random(na)); cc, _ = G.colours(B.at(B.O, uu, vv), np.interp(uu, np.arange(nu), B.q), vv / nv * TAU, B, rg.random((na, 4))); cc = lerp(cc, COL['ring'], fade[:, None]); N_ = nrm(B.at(B.N, uu, vv)); t_, br_ = tri_of(uu, vv, nv)
    res = grow(B, uu, vv, dr, np.full(na, .80) * (.8 + .4 * rg.random(na)), np.full(na, .15), np.full(na, .12), np.full(na, .35), np.full(na, .1), np.full(na, .05), cc, cc * .8, 5, 4, None, False, .02, .021); add(res, B.at(B.B, uu, vv), t_, br_, dr, np.zeros((na, 3)))
# the forearm's small coverts
for s, sg in LR:
    S = PADS[s]; sp_ = np.full((S.nu, S.nv), 1.35); ok_ = (S.q < 1.02) & (S.a < 13.5); a_, b_ = F.scatter(S, sp_, ok_, 9 + int(sg)); n_ = len(a_); TA = np.array([0, *G.W_A]); T_ = np.tile(TA, (n_, 1))
    x = rg.random((n_, 4)); nz = F.vnoise(S.at(S.B, a_, b_) / 3.2, 41)[:, None]; cc = lerp(lerp(COL['pad'], COL['olive'], .5), COL['olive_hi'], np.clip(.25 + .5 * (x[:, 1:2] - .5) + .35 * nz, 0, 1)) * (.84 + .30 * x[:, :1]); ff = lerp(1.0, .8, sstep(4, 12, S.at(S.a, a_, b_)))
    res = grow(S, a_, b_, T_, np.full(n_, 6.6) * (.85 + .3 * x[:, 2]), np.full(n_, 1.75), np.full(n_, 1.0) * ff, np.full(n_, .16), np.full(n_, .06), np.full(n_, .34), cc, cc * .3, 26, 5, None, False, .3, .042)
    t_, br_ = tri_of(a_, b_, S.nv, OFF[s], False); add(res, S.at(S.B, a_, b_), t_, br_, T_, np.stack([np.full(n_, .15), np.full(n_, .5), x[:, 3]], -1), 2.0 * sg)
# small feathers over the bill's root, all round it
na = 74; g = (np.arange(na) + rg.random(na) * .7) / na * TAU; k_ = np.where(np.arange(na) % 2 == 0, 1.0, .90); rx, ru, rd = 2.02, 2.02, 1.50; dr = np.stack([rx * np.cos(g), np.where(np.sin(g) > 0, ru, rd) * np.sin(g)], -1) * k_[:, None]
X = P.bill_pt(dr[:, 0], np.where(np.arange(na) % 2 == 0, -2.6, -1.7), dr[:, 1]); N_ = nrm(np.outer(dr[:, 0] / rx ** 2, [1, 0, 0]) + np.outer(dr[:, 1] / 4.0, P.BILL_U)); L_ = np.where(np.sin(g) > .3, 2.7, 2.3) * (.8 + .4 * rg.random(na)); T_ = nrm(P.BILL_D * 1.0 + N_ * .10); ss = np.linspace(0, 1, 10)[None, :, None]
C = X[:, None] + T_[:, None] * ss * L_[:, None, None] + N_[:, None] * (ss * (1 - ss)) * .55 - np.outer(np.ones(na), P.BILL_D * 0)[:, None] ; Tt = nrm(np.gradient(C, axis=1)); Nt = np.broadcast_to(N_[:, None], C.shape); Nt = nrm(Nt - dot(Nt, Tt)[..., None] * Tt)
g_ = np.linalg.norm(B.B[1:26] - X[:, None, None], axis=-1).reshape(na, -1).argmin(1) + nv; uu, vv = (g_ // nv).astype(float) + .01, (g_ % nv) + .01; t_, b_ = tri_of(uu, vv, nv); x = rg.random((na, 3)); cc = lerp(COL['orange'], COL['orange_hi'], x[:, :1]) * (.86 + .2 * x[:, 1:2])
res = F.barbs(C, Tt, np.cross(Nt, Tt), Nt, np.full(na, .25), L_, np.full(na, .42), np.full(na, .10), np.full(na, .45), np.full(na, .1), cc, cc * .5, np.full(na, .12), 9, 5, rg, None, .10, .036); add(res, B.at(B.B, uu, vv), t_, b_, T_, np.zeros((na, 3)))
# the arm's coverts, above and below, laid out on the open wing and carried back into the fold
sp_ = np.full((ARM.nu, ARM.nv), 2.25); ok_ = ARM.top | (ARM.x > .16); a_, b_ = F.scatter(ARM, sp_, ok_, 31); n_ = len(a_); Po = ARM.at(ARM.B, a_, b_); topw = ARM.at(ARM.top.astype(float), a_, b_) > .5; an_ = np.radians(np.interp(Po[:, 0], [0, 12, 32, 48], [-14, -8, 10, 58])); To = np.stack([np.sin(an_), np.cos(an_), 0 * an_], -1)
x = rg.random((n_, 4)); cc = np.where(topw[:, None], lerp(COL['pad'], COL['olive_hi'], x[:, 1:2] * .5), lerp(srgb('#cdb894'), srgb('#d9cdb8'), x[:, 1:2])) * (.88 + .24 * x[:, :1]); L_ = np.where(topw, 6.6, 7.4) * (.88 + .24 * x[:, 2])
P_, n__, c_, r_ = grow(ARM, a_, b_, To, L_, np.full(n_, 2.4), np.full(n_, .8), np.where(topw, .14, .4), np.full(n_, .05), np.full(n_, .2), cc, cc * .3, 14, 4, None, False, .28, .060); tl_, bl_ = tri_of(a_, b_, ARM.nv, 0, True)
VO, VR = ARM.B.reshape(-1, 3), AR.reshape(-1, 3)
def frames(VV_, T__, coef=None):
    e1, e2 = VV_[tl_][:, 1] - VV_[tl_][:, 0], VV_[tl_][:, 2] - VV_[tl_][:, 0]; N = nrm(np.cross(e1, e2))
    if coef is None: T__ = T__ - dot(T__, N)[:, None] * N; a, b, c = dot(e1, e1), dot(e1, e2), dot(e2, e2); x_, y_ = dot(T__, e1), dot(T__, e2); D = np.maximum(a * c - b * b, 1e-12); coef = np.stack([(c * x_ - b * y_) / D, (a * y_ - b * x_) / D], -1)
    T = nrm(coef[:, :1] * e1 + coef[:, 1:] * e2); return np.stack([T, np.cross(N, T), N], -1), coef
Fo, cf = frames(VO, To); Fr, _ = frames(VR, None, cf); Rm = np.einsum('nij,nkj->nik', Fr, Fo); Qo, Qr = (VO[tl_] * bl_[..., None]).sum(1), (VR[tl_] * bl_[..., None]).sum(1)
Pr_ = np.einsum('nij,nabj->nabi', Rm, P_ - Qo[:, None, None]) + Qr[:, None, None]; nr_ = np.einsum('nij,nabj->nabi', Rm, n__)
for s, sg in LR: m = np.array([sg, 1, 1]); add((Pr_ * m, nr_ * m, c_, r_), Qr * m, tl_ + AOFF[s], bl_, Fr[..., 0] * m, np.stack([np.full(n_, .15), np.full(n_, .5), x[:, 3]], -1), sg)
# filoplumes: single hair-fine filaments that stand clear of the feathers and draw the outline in backlight
nf = 900; w_ = np.linalg.norm(np.cross(B.Pu, B.Pv), axis=-1) * (.25 + 1.0 * R_['body']) * (1 - .92 * under) * (de > 6) * (B.q[:, None] < 14.5); c_ = np.cumsum(w_.ravel()); i_, j_ = np.unravel_index(np.searchsorted(c_, rg.random(nf) * c_[-1]), w_.shape); a_, b_ = np.minimum(i_ + rg.random(nf), nu - 1.01), j_ + rg.random(nf)
R3, N3, T3 = B.at(B.B, a_, b_), nrm(B.at(B.N, a_, b_)), flow(a_, b_); T3 = nrm(T3 + rg.normal(0, .22, (nf, 3))); h3 = B.at(R_['th'], a_, b_); L3 = (4.5 + 5.0 * rg.random(nf)) * lerp(.5, 1, B.at(R_['body'], a_, b_)); s3 = np.linspace(0, 1, 6)[None, :, None]
P3 = R3[:, None] + T3[:, None] * s3 * L3[:, None, None] + N3[:, None] * ((h3 * 1.05 + .5 + 1.3 * rg.random(nf) ** 2)[:, None, None] * (1 - (1 - s3) ** 2.2)) + rg.normal(0, .10, (nf, 6, 3)) * s3; c3, _ = G.colours(B.at(B.O, a_, b_), np.interp(a_, np.arange(nu), B.q), b_ / nv * TAU, B, rg.random((nf, 4)))
res = (P3[:, None], np.broadcast_to(N3[:, None, None], (nf, 1, 6, 3)), np.broadcast_to((c3 * .9 + .04)[:, None, None], (nf, 1, 6, 3)), np.broadcast_to(np.linspace(.019, .007, 6), (nf, 1, 6))); t_, br_ = tri_of(a_, b_, nv); add(res, R3, t_, br_, T3, np.tile([.6, .8, 0], (nf, 1)))
# the bristles at the gape
A = {k: np.concatenate(v_) for k, v_ in ALL.items()}; bl = []
for s, sg in LR:
    for k in range(8):
        l0 = -2.6 + .42 * k; root = P.bill_pt(np.array(sg * (2.5 - .06 * k)), np.array(l0), np.array(.15 + .10 * k)); d = nrm(np.array([sg * (.55 + .05 * k), -.75 + .1 * k * rg.random(), -.45 + .10 * k])); L = 3.2 + 1.2 * rg.random(); t = np.linspace(0, 1, 6)[:, None]
        g_ = np.linalg.norm(B.B[:40].reshape(-1, 3) - root, axis=1).argmin(); bl.append((root + d * L * t + np.array([0, .35, -.55]) * t ** 2 * 1.4, g_, d))
Pb = np.array([b[0] for b in bl]); t_, b_ = tri_of(np.array([b[1] // nv for b in bl], float) + .01, np.array([b[1] % nv for b in bl], float) + .01, nv); nb_ = len(bl)
A['P'] = np.concatenate([A['P'], Pb.reshape(-1, 3)]); A['n'] = np.concatenate([A['n'], np.tile([0, -.3, .9], (nb_ * 6, 1))]); A['c'] = np.concatenate([A['c'], np.full((nb_ * 6, 3), .012)]); A['r'] = np.concatenate([A['r'], np.tile(lerp(.045, .012, np.linspace(0, 1, 6)), nb_)])
A['size'] = np.concatenate([A['size'], np.full(nb_, 6)]); A['root'] = np.concatenate([A['root'], Pb[:, 0]]); A['tri'] = np.concatenate([A['tri'], t_]); A['bar'] = np.concatenate([A['bar'], b_]); A['T'] = np.concatenate([A['T'], np.array([b[2] for b in bl])]); A['amp'] = np.concatenate([A['amp'], np.zeros((nb_, 3))]); A['arm'] = np.concatenate([A['arm'], np.zeros(nb_)])
nc = len(A['size']); log('curves', nc, 'points', len(A['P']))
hc = bpy.data.hair_curves.new('robin_plumage'); hc.add_curves(A['size'].tolist()); hc.set_types(type='POLY')
hc.position_data.foreach_set('vector', (A['P'] * MM).astype(np.float32).ravel()); attr(hc, 'radius', A['r'] * MM); attr(hc, 'col', A['c'], 'BYTE_COLOR'); attr(hc, 'n0', A['n'], 'FLOAT_VECTOR')
X = V[A['tri']]; e1, e2 = X[:, 1] - X[:, 0], X[:, 2] - X[:, 0]; N0 = nrm(np.cross(e1, e2)); T_ = nrm(A['T'] - dot(A['T'], N0)[:, None] * N0)
a, b, c = dot(e1, e1), dot(e1, e2), dot(e2, e2); x, y = dot(T_, e1), dot(T_, e2); D = np.maximum(a * c - b * b, 1e-12); tc = np.stack([(c * x - b * y) / D, (a * y - b * x) / D, 0 * a], -1); T0_ = nrm(tc[:, :1] * e1 + tc[:, 1:2] * e2)
P0 = (X * A['bar'][..., None]).sum(1)
for k in range(3): attr(hc, f'i{k}', A['tri'][:, k], 'INT', 'CURVE')
for k, val in (('wb', A['bar']), ('tc', tc), ('T0', T0_), ('N0', N0), ('P0', P0 * MM), ('amp', A['amp'])): attr(hc, k, val, 'FLOAT_VECTOR', 'CURVE')
attr(hc, 'arm', A['arm'], 'FLOAT', 'CURVE'); attr(hc, 'pick', np.random.default_rng(8).random(nc), 'FLOAT', 'CURVE')
hc.materials.append(M.plumage()); plum = link('robin_plumage', hc); plum.parent = rig
import plume_nodes; plume_nodes.attach(plum, body, rig)
log('plumage in')

# ================================================================================================ wing and tail blades
VV, FF, A1, A2, A3, C1, C2, WB = [], [], [], [], [], [], [], {}; off = 0
def add_blade(name, X, x, s_, wo, wi, L, main, edge, ew, tip, rnd_, flip):
    global off
    nl, na = x.shape; VV.append(X.reshape(-1, 3)); q = [(off + i * na + j, off + i * na + j + 1, off + (i + 1) * na + j + 1, off + (i + 1) * na + j) for i in range(nl - 1) for j in range(na - 1)]; FF.extend(q if not flip else [f[::-1] for f in q])
    A1.append(np.stack([x, s_, np.full_like(x, rnd_)], -1).reshape(-1, 3)); A2.append(np.stack([np.broadcast_to(wo[:, None], x.shape), np.broadcast_to(wi[:, None], x.shape), np.full_like(x, L)], -1).reshape(-1, 3)); A3.append(np.tile([ew, tip, 0], (nl * na, 1)))
    C1.append(np.tile(main, (nl * na, 1))); C2.append(np.tile(edge, (nl * na, 1))); WB[name] = (off, off + nl * na); off += nl * na
q_, qe, bf = COL['quill'], COL['quill_edge'], COL['buff']; rb = np.random.default_rng(21)
STY = {'P': (q_ * .80, qe * .95, .42, 0), 'S': (q_ * .95, qe * 1.05, .75, 0), 'T': (lerp(q_, COL['olive'], .45), COL['olive_hi'], .9, 0), 'PC': (q_ * .62, qe * .7, .30, 0), 'A': (q_ * .55, qe * .7, .30, 0), 'GC': (lerp(q_, COL['olive'], .42), COL['olive'], 1.0, .85), 'MC': (lerp(q_, COL['olive'], .60), COL['olive_hi'], .9, 0)}
for s, sg in LR:
    m = np.array([sg, 1, 1])
    for n in F.BLADES:
        a, b, h, x, l, wo, wi, L, kd = F.blade_grid(n); X = G.sheet(a, b, h)[0] * m; mc, ec, ew, tip = STY[kd]; j = .90 + .2 * rb.random(); add_blade(f'{n}.{s}', X, x, l, wo, wi, L, mc * j, ec * j, ew, tip * (rb.random() * .5 + .6), rb.random(), sg > 0)
    for k in range(1, 7):
        x, l, H, wo, wi, L = F.rectrix(k); nm = f'r{k}.{s}'; bh = next(b for b in BONES if b[0] == nm); d = nrm(bh[2] - bh[1]); up_ = nrm(bh[3] - (bh[3] @ d) * d); out = nrm(np.cross(d, up_)); out = out * np.sign(out[0]) * sg
        X = bh[1] + d * (l - 1.0)[..., None] + out * x[..., None] + up_ * H[..., None]; j = .92 + .16 * rb.random(); add_blade(nm, X, x, l, wo, wi, L, COL['tail'] * j, COL['quill_edge'] * .85 * j, .55, 0, rb.random(), sg < 0)
VV = np.concatenate(VV); me = mesh('robin_blades', VV, FF, [M.blade()])
for nme, val, kd in (('fuv', A1, 'FLOAT_VECTOR'), ('fw', A2, 'FLOAT_VECTOR'), ('fk', A3, 'FLOAT_VECTOR'), ('fc', C1, 'FLOAT_COLOR'), ('fe', C2, 'FLOAT_COLOR')): attr(me, nme, np.concatenate(val), kd)
blades = link('robin_blades', me)
for n, (i, j) in WB.items(): g = blades.vertex_groups.new(name=n); g.add(list(range(i, j)), 1.0, 'REPLACE')
armature(blades); log('blades', len(VV))

# ================================================================================================ bill, mouth, eyes
VV, FF, mi, WW, off = [], [], [], {}, 0
def part(V_, F_, m_, w_):
    global off
    VV.append(V_); FF.extend([tuple(i + off for i in f) for f in F_]); mi.extend(m_ if hasattr(m_, '__len__') else [m_] * len(F_)); n = len(V_)
    for b, w in w_.items(): WW.setdefault(b, []).append((off, np.broadcast_to(np.asarray(w, float), (n,))))
    off += n
MATS = [M.horn(), M.mouth(), M.globe(), M.cornea(), M.rim(), M.lid()]
for up_, bn in ((True, 'bill_up'), (False, 'jaw')):
    V_, F_, ins, l = P.bill(up_); part(V_, F_, [1 if sum(ins[i] for i in f) > len(f) / 2 else 0 for f in F_], {bn: 1.0} if not up_ else {'bill_up': sstep(-2.5, .5, l), 'head': 1 - sstep(-2.5, .5, l)})
V_, F_, j_ = P.mouth(); part(V_, F_, 1, {'jaw': j_, 'head': 1 - j_}); V_, F_ = P.tongue(); part(V_, F_, 1, {'tongue': 1.0})
R0 = G.EYE_R; a0 = np.degrees(np.arcsin(G.EYE_OPEN / R0))
LID = []
for s, sg in LR:
    c, ax, E = EYE[s]; E_ = E.copy()
    pr = np.radians(np.linspace(0, 178, 60)); ra = np.where(np.degrees(pr) < 40, (R0 - .05) * np.cos(np.radians(40)) / np.maximum(np.cos(pr), .2) - .12 * (1 - np.degrees(pr) / 40), R0 - .05)
    V_, F_, _ = P.cap(E_, c, ra, .5, 178, 60, 64); part(V_, F_, 2, {f'eye.{s}': 1.0})
    V_, F_, _ = P.cap(E_, c, R0 + .10 * np.exp(-(np.linspace(0, 70, 36) / 30) ** 2), .3, 70, 36, 72); part(V_, F_, 3, {f'eye.{s}': 1.0})
    # the bare rim of the lids: a rounded lip round the opening
    t = np.linspace(0, 1, 13); po = a0 - 1.6 + 6.4 * t; V_, F_, _ = P.cap(E_, c, R0 + .03 + .15 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) ** .7, po[0], po[-1], 13, 96, 1.04, .98); part(V_, F_, 4, {'head': 1.0})
    # the lids, slid out of sight: each a shell round the ball that turns about the eye's own long axis
    for nm, turn, rr in (('lid_lo', -101, .14), ('lid_up', 101, .10)):
        q = np.radians(turn); axl = nrm(E_[:, 2] * np.cos(q) + E_[:, 1] * np.sin(q)); Rm = np.stack([E_[:, 0], np.cross(axl, E_[:, 0]), axl], -1)
        t = np.linspace(0, 1, 26); V_, F_, pol = P.cap(Rm, c, np.where(t < .97, R0 + rr, R0 + .02), .5, 53, 26, 72); LID.append((off, np.degrees(pol))); part(V_, F_, 5, {f'{nm}.{s}': 1.0})
VV = np.concatenate(VV); me = mesh('robin_head_parts', VV, FF, MATS, mi=mi); hp = link('robin_head_parts', me); W = {}
for b, L in WW.items():
    w = np.zeros(len(VV))
    for o_, x in L: w[o_:o_ + len(x)] = x
    W[b] = w
weights(hp, W); armature(hp); co = np.zeros((len(VV), 3))
me.shade_smooth()
ll = (VV - P.BILL_O) @ G.nrm(P.BILL_D)
for o_, d_ in LID: ll[o_:o_ + len(d_)] = d_                                                         # on the lids: degrees from the lid's middle
attr(me, 'along', ll)
ec = np.zeros((len(VV), 3))
for s, sg in LR:
    c, ax, E = EYE[s]; q = VV - c; near = np.linalg.norm(q, axis=1) < R0 + 1.2; ec[near] = (q @ E)[near] / R0
attr(me, 'eyeco', ec, 'FLOAT_VECTOR'); log('head parts', len(VV))

# ================================================================================================ the feet: pads, plates and shank fused into one skin
for s, sg in LR:
    pcs, claws = P.foot(sg); V_, F_, o_ = [], [], 0
    for v_, f_ in pcs: V_.append(v_); F_ += [tuple(i + o_ for i in f) for f in f_]; o_ += len(v_)
    me = bpy.data.meshes.new('tmp'); me.from_pydata(np.concatenate(V_).tolist(), [], F_); o = bpy.data.objects.new('tmp', me); SC.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .17 if QUICK else .13; sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 2
    bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = ev.to_mesh(); nV = len(m2.vertices); vb = np.zeros(nV * 3, np.float32); m2.vertices.foreach_get('co', vb); vb = vb.reshape(-1, 3).astype(float); fb = [tuple(f.vertices) for f in m2.polygons]
    ev.to_mesh_clear(); bpy.data.objects.remove(o)
    va, fa, mi_, o_ = [vb], list(fb), [0] * len(fb), len(vb)
    for v_, f_ in claws: va.append(v_); fa += [tuple(i + o_ for i in f) for f in f_]; mi_ += [1] * len(f_); o_ += len(v_)
    VX = np.concatenate(va); me = mesh(f'robin_foot.{s}', VX, fa, [M.leg(), M.claw()], mi=mi_); ft = link(f'robin_foot.{s}', me)
    bn = [b for b in BONES if b[0].endswith('.' + s) and (b[0].split('_')[0] in P.TOES or b[0].startswith(('tarsus', 'tibia')))]; D = []
    for b in bn:
        h, t = b[1], b[2]; e = t - h
        if b[0].split('_')[0] in P.TOES and b[0].split('.')[0] in ('II_2', 'III_3', 'IV_2', 'I_2'): t = t + e * 1.0; e = t - h
        k = np.clip(((VX - h) @ e) / (e @ e), 0, 1); D.append(np.linalg.norm(VX - h - k[:, None] * e, axis=1))
    D = np.array(D); w = np.exp(-(D - D.min(0)) / .28); w[w < .04] = 0; w /= w.sum(0); weights(ft, {b[0]: w[i] for i, b in enumerate(bn)}); armature(ft)
    p_, F0 = VX, P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]; attr(me, 'up', np.clip((VX - F0) @ nrm(P.ANKLE * [sg, 1, 1] - F0), 0, 40)); log('foot', s, len(VX))

SC.render.engine = 'BLENDER_EEVEE'; SC.render.fps = 24; SC.view_settings.view_transform = 'AgX'
out = argv[argv.index('--out') + 1] if '--out' in argv else os.path.join(ROOT, 'robin.blend' if not QUICK else 'tmp/robin_quick.blend'); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True); log('saved', os.path.basename(out), os.path.getsize(out) // 1000, 'KB')
