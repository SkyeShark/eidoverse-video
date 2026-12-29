"""lamps.py: the ones before me. Desk lamps with faces; everything the film calls. World metres, frames; every function keys what it moves. Call the functions of one lamp in the order of time.
  load(sc)                                              once per scene
  lamp(sc, 'one', (x, y, z), yaw, 'one')                a lamp; its foot stands at that place; yaw in degrees: 0 = its arm leans to +x
  pose(name, f, dur, face_at, look, roll)               the face arrives at a place, looking at a point; the arm follows, with weight and a small settling
  look(name, f, target, dur)   draw_back(name, f, metres, dur)   nod(name, frames)   alive(name, f0, f1)   gaze_at(name, f, point)   reads(name, frames, point)
  face(name, f, 'curious' or {...}, dur)   blink(name, f)   mouth(name, f, open)   tear(name, f, there)   level(name, f, value, dur)   tremble(name, f0, f1)   blank(name, f)   smooth(name, f0, f1)
  row(sc, places, seed)   row_blank(sc, k, f)   row_level(sc, k, f, value)   spare(sc): once at the end, keeps their light off the window panes"""
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from bpy_extras import anim_utils
D = os.path.dirname(os.path.abspath(__file__))
if D not in sys.path: sys.path.insert(0, D)
import parts as PA, faces as FA
LIB = os.path.join(D, 'lamps_lib.blend'); L = {}; ROW = []; FPS = 24.0
WATT, WARM = 1.55, (1.0, .845, .530)                       # what the face throws on the page

# ------------------------------------------------------------------ keys
def curves(idb):
    ad = idb.animation_data or idb.animation_data_create()
    if not ad.action: ad.action = bpy.data.actions.new(idb.name)
    if not ad.action_slot: ad.action_slot = ad.action.slots.new(id_type=idb.id_type, name=idb.name)
    return anim_utils.action_ensure_channelbag_for_slot(ad.action, ad.action_slot).fcurves
def fc(idb, path, i=0): C = curves(idb); return C.find(path, index=i) or C.new(path, index=i)
def key(idb, path, i, f, v, how='SINE'):
    """one key; `how` = the way from here to the next one"""
    c = fc(idb, path, i); k = c.keyframe_points.insert(f, v, options={'FAST'}); k.interpolation = how; k.easing = 'EASE_IN_OUT'; return c
def dense(idb, path, i, F, Y):
    """a whole stretch of film at once, straight from picture to picture"""
    c = fc(idb, path, i); k = c.keyframe_points; k.clear(); k.add(len(F)); a = np.empty(2 * len(F), np.float32); a[::2], a[1::2] = F, Y; k.foreach_set('co', a); k.foreach_set('interpolation', np.ones(len(F), np.int32)); c.update()
def value(idb, path, i, f, now): c = curves(idb).find(path, index=i) if idb.animation_data and idb.animation_data.action else None; return c.evaluate(f) if c and len(c.keyframe_points) else now

# ------------------------------------------------------------------ building one
def load(sc=None):
    """the pieces of all lamps, once a file; a new file begins without any lamp"""
    if bpy.data.meshes.get('one_foot_0'): return
    L.clear(); ROW.clear()
    with bpy.data.libraries.load(LIB, link=False) as (a, b): b.meshes = list(a.meshes); b.materials = [m for m in a.materials if m.startswith('lamp_')]
def _ob(n, data, col, parent=None, loc=(0, 0, 0)): o = bpy.data.objects.new(n, data); col.objects.link(o); o.parent = parent; o.location = loc; return o
def lamp(sc, variant='one', place=(0, 0, 0), yaw=0.0, name=None, who=None, quality=0, shadow=True, cord=True, col=None, say='rest'):
    """variant: one, ochre, sage, grey, brick, cream; who: whose features (a name of faces.WHO or an identity), quality 0 = for close views, 1 = one of the many"""
    load(sc); name = name or variant; A = PA.LAMPS[variant]; C = col or bpy.data.collections.new(name)
    if col is None: sc.collection.children.link(C)
    me = lambda p: bpy.data.meshes[f'{variant}_{p}_{quality}']; root = _ob(name, None, C); root.empty_display_size = .05; root.matrix_world = Matrix.Translation(place) @ Matrix.Rotation(math.radians(yaw), 4, 'Z'); o = dict(root=root)
    o['foot'] = _ob(name + '.foot', me('foot'), C, root); o['turn'] = _ob(name + '.turn', me('yoke'), C, root); o['arm1'] = _ob(name + '.arm1', me('arm1'), C, o['turn'], (0, 0, A['hs'])); o['arm2'] = _ob(name + '.arm2', me('arm2'), C, o['arm1'], (0, 0, A['l1'])); o['neck'] = _ob(name + '.neck', me('neck'), C, o['arm2'], (0, 0, A['l2']))
    o['head'] = _ob(name + '.head', me('head'), C, o['neck'], (0, 0, A['neck'])); o['glass'] = _ob(name + '.glass', me('glass'), C, o['head']); o['sp0'] = _ob(name + '.springs', me('spring0'), C, o['turn'], (A['spring_low'][0], 0, A['spring_low'][1])); o['sp1'] = _ob(name + '.spring', me('spring1'), C, o['arm1'], (0, 0, A['l1'] - A['spring2']))
    r = np.random.default_rng(abs(hash((name, variant))) % 2 ** 32 if False else sum(map(ord, name)) * 7919)
    for k, q in o.items():
        if q.type == 'MESH': q.color = (*[c * (1 + (r.uniform(-.03, .03) if quality else 0)) for c in A['color']], 1); q['level'] = 1.0
    o['head'].rotation_mode = 'QUATERNION'; gm = bpy.data.materials['lamp_glass'].copy(); gm.name = name + '.face'; g = o['glass']; g.material_slots[0].link = 'OBJECT'; g.material_slots[0].material = gm; g.visible_shadow = False; K = dict(PA.SHADE, **A['shade'])
    ld = bpy.data.lights.new(name + '.light', 'AREA'); ld.shape = 'DISK'; ld.size = .150; ld.energy = WATT; ld.color = WARM; ld.use_shadow = shadow; ld.specular_factor = .6; z = K['z0'] + K['lift'] + .004; li = _ob(name + '.light', ld, C, o['head'], (0, 0, z)); li.rotation_euler = (math.pi, 0, 0)
    if hasattr(ld, 'use_shadow_jitter'): ld.use_shadow_jitter = shadow and quality == 0
    if quality: ld.use_custom_distance = True; ld.cutoff_distance = 2.2
    who = who if who is not None else (variant if variant in FA.WHO else {'ochre': 'bo', 'sage': 'cleo', 'grey': 'dov', 'brick': 'ems', 'cream': 'hix'}[variant]); idn = who
    l = L[name] = dict(name=name, variant=variant, A=A, o=o, light=li, tree=gm.node_tree, who=idn, h=K['zg'] + K['rise'], ev=[], looks=[], back=[], nods=[], life=[], now={}, say=say, q=quality, inv=root.matrix_world.inverted(), M=root.matrix_world.copy())
    st = FA.state(idn, say); l['now'] = st
    for k, v in st.items(): gm.node_tree.nodes['FACE'].inputs[k].default_value = v
    F = l['M'] @ Vector((.38, -.15, .42)); l['home'] = (F, l['M'] @ Vector((.50, -.17, .20)), 0.0); _apply(l, *_joints(l, np.array([F]), np.array([(l['home'][1] - F).normalized()]), np.zeros(1)))
    if cord: _cord(l, C, root, quality)
    return l
def _cord(l, C, root, q):
    """the cord: off the desk into the foot, out again beside the neck, along both arms with a loop of slack at every joint, into the head"""
    A, o = l['A'], l['o']; r = A['foot_r']; hs, l1, l2, x = A['hs'], A['l1'], A['l2'], A['tube_r'] + .0036
    def spline(cu, P, hooks=()):
        s = cu.splines.new('BEZIER'); s.bezier_points.add(len(P) - 1); s.resolution_u = 4 if q else 120; s.tilt_interpolation = 'LINEAR'
        for b, (p, h, _) in zip(s.bezier_points, P): b.handle_left_type = b.handle_right_type = 'FREE'; b.co = p; b.handle_left = Vector(p) - Vector(h); b.handle_right = Vector(p) + Vector(h)
        if not q:                                          # one turn in 15 mm
            d = 0.0
            for i, b in enumerate(s.bezier_points): d += (b.co - s.bezier_points[i - 1].co).length * 1.05 if i else 0; b.tilt = d / .015 * 6.2832
        return s.calc_length()
    def curve(n, parent):
        cu = bpy.data.curves.new(n, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0029; cu.bevel_resolution = 0 if q else 4; cu.use_fill_caps = True; cu.materials.append(bpy.data.materials['lamp_cord'])
        if not q:                                          # close to the camera it is what it was: two cloth-covered wires twisted round each other
            p = bpy.data.curves.get('lamp_cord_pair') or bpy.data.curves.new('lamp_cord_pair', 'CURVE')
            if not p.splines:
                for s_ in (-1, 1):
                    z = p.splines.new('BEZIER'); z.bezier_points.add(3); z.use_cyclic_u = True; z.resolution_u = 4
                    for i, b in enumerate(z.bezier_points): a_ = i * math.pi / 2; b.handle_left_type = b.handle_right_type = 'AUTO'; b.co = (s_ * .00172 + .00178 * math.cos(a_), .00178 * math.sin(a_), 0)
            po = bpy.data.objects.get('lamp_cord_pair') or bpy.data.objects.new('lamp_cord_pair', p); cu.bevel_mode = 'OBJECT'; cu.bevel_object = po
        return cu, _ob(n, cu, C, parent)
    a = math.radians(A.get('exit', 97)); e = (math.cos(a), math.sin(a)); cu, ob = curve(l['name'] + '.mains', root)
    spline(cu, [((e[0] * (r + .001), e[1] * (r + .001), .0118), (e[0] * .02, e[1] * .02, 0), 0), ((-.030, r + .070, .0030), (-.022, .018, 0), 0), ((-.050, .200, .0030), (.010, .020, 0), 0), ((-.045, .2400, -.012), (0, .004, -.018), 0), ((-.045, .2420, -.30), (0, 0, -.08), 0)]); ob['len'] = float(cu.splines[0].calc_length())
    cu, ob = curve(l['name'] + '.cord', root); P = [((-.034, .026, A['foot_h'] * .80), (-.004, .002, .022), 'root'), ((-.016, 0, .070), (.008, -.002, .030), 'arm1'), ((0, 0, .150), (0, 0, .030), 'arm1'), ((-.010, 0, l1 - .055), (-.006, 0, .022), 'arm1'), ((-x - .004, .003, .060), (.004, 0, .026), 'arm2'), ((-x, 0, l2 * .30 + .003), (0, 0, .030), 'arm2'), ((-x, 0, l2 * .74 + .003), (0, 0, .030), 'arm2'), ((-x - .010, 0, l2 - .030), (-.010, 0, .020), 'arm2'), ((0, A.get('cap_r', .025) + .0010, .0115), (0, -.006, .0062), 'head')]
    bpy.context.view_layer.update(); iv = root.matrix_world.inverted(); W = {k: iv @ o[k].matrix_world for k in ('root', 'arm1', 'arm2', 'head')}; spline(cu, [(W[k] @ Vector(p), W[k].to_3x3() @ Vector(h), k) for p, h, k in P]); o['cord'] = ob; ob['len'] = float(cu.splines[0].calc_length())
    for k in ('arm1', 'arm2', 'head'):
        h = ob.modifiers.new(k, 'HOOK'); h.object = o[k]; h.matrix_inverse = W[k].inverted(); h.vertex_indices_set([i * 3 + j for i, p in enumerate(P) if p[2] == k for j in range(3)])

# ------------------------------------------------------------------ the arm
def _joints(l, F, Dn, roll):
    """from where the face is, where it looks and how it is tilted, to the angles of all joints (arrays over frames)"""
    A = l['A']; I = np.array(l['inv']); F = F @ I[:3, :3].T + I[:3, 3]; d = Dn @ I[:3, :3].T; d /= np.linalg.norm(d, axis=1)[:, None]; B = F - d * l['h']; yaw = np.unwrap(np.arctan2(B[:, 1], B[:, 0])); c, s = np.cos(yaw), np.sin(yaw)
    x, z = np.hypot(B[:, 0], B[:, 1]), B[:, 2]; dx, dy, dz = d[:, 0] * c + d[:, 1] * s, -d[:, 0] * s + d[:, 1] * c, d[:, 2]                      # in the plane of the arm; dy = how far it looks out of that plane
    a3 = np.arctan2(dx + .55, dz * .9 + .02); W = np.stack([x - np.sin(a3) * A['neck'], z - np.cos(a3) * A['neck']], -1); S = np.array((0, A['hs'])); v = W - S; q = np.hypot(*v.T); q = np.clip(q, abs(A['l1'] - A['l2']) + .06, A['l1'] + A['l2'] - .006); phi = np.arctan2(v[:, 0], v[:, 1])
    al = np.arccos(np.clip((A['l1'] ** 2 + q * q - A['l2'] ** 2) / (2 * A['l1'] * q), -1, 1)); a1 = np.clip(phi - al, math.radians(-62), math.radians(72)); E = S + A['l1'] * np.stack([np.sin(a1), np.cos(a1)], -1); a2 = np.arctan2(W[:, 0] - E[:, 0], W[:, 1] - E[:, 1])
    Q = []                                                 # the head in the frame of the neck
    for i in range(len(F)):
        n = Vector((dx[i], dy[i], dz[i])); up = Vector((0, 0, 1)); X = up.cross(n); X = X.normalized() if X.length > 1e-3 else Vector((0, 1, 0)); Y = n.cross(X); M = Matrix((X, Y, n)).transposed(); M = M @ Matrix.Rotation(math.radians(roll[i]), 3, 'Z'); Q.append((Matrix.Rotation(a3[i], 3, 'Y').inverted() @ M).to_quaternion())
        if i and Q[-1].dot(Q[-2]) < 0: Q[-1].negate()
    bx, bz = A['spring_low']; ux, uz = A['spring_up']; px, pz = ux * np.cos(a1) + uz * np.sin(a1) - bx, A['hs'] - ux * np.sin(a1) + uz * np.cos(a1) - bz; r = a2 - a1; tx, tz = -A['tail'] * np.sin(r), A['spring2'] - A['tail'] * np.cos(r)
    return dict(yaw=yaw, a1=a1, a2=a2 - a1, a3=a3 - a2, q=np.array([tuple(k) for k in Q]), s0=np.arctan2(px, pz), l0=np.hypot(px, pz), s1=np.arctan2(tx, tz), l1=np.hypot(tx, tz)),
CH = (('turn', 'rotation_euler', 2, 'yaw'), ('arm1', 'rotation_euler', 1, 'a1'), ('arm2', 'rotation_euler', 1, 'a2'), ('neck', 'rotation_euler', 1, 'a3'), ('sp0', 'rotation_euler', 1, 's0'), ('sp0', 'scale', 2, 'l0'), ('sp1', 'rotation_euler', 1, 's1'), ('sp1', 'scale', 2, 'l1'))
def _apply(l, J, F=None):
    o = l['o']
    for ob, p, i, k in CH:
        if F is None: v = getattr(o[ob], p); v[i] = J[k][0]; setattr(o[ob], p, v)
        else: dense(o[ob], p, i, F, J[k])
    if F is None: o['head'].rotation_quaternion = J['q'][0]
    else: [dense(o['head'], 'rotation_quaternion', i, F, J['q'][:, i]) for i in range(4)]
def _ease(u): u = min(1.0, max(0.0, u)); return u * u * u * (u * (6 * u - 15) + 10)
def _slerp(a, b, u):
    q = a.rotation_difference(b); return Quaternion().slerp(q, u) @ a if a.angle(b) < 3.1 else (a.lerp(b, u) + Vector((0, 0, 1e-3))).normalized()
def _bake(l):
    """the whole motion of one lamp again from its list of wishes: where it wants to be, pulled along by a spring, plus its own small life"""
    st = [e[0] - e[1] for e in l['ev'] + l['looks'] + l['back']] + [a for a, b, _ in l['life']] + [n[0] - 2 for n in l['nods']]; en = [e[0] + 34 for e in l['ev'] + l['looks'] + l['back']] + [b for a, b, _ in l['life']] + [n[0] + 14 for n in l['nods']]
    if not st: return
    f0, f1 = int(math.floor(min(st))), int(math.ceil(max(en))); sub = 4; ev, lk, bk = (sorted(l[k], key=lambda e: e[0]) for k in ('ev', 'looks', 'back')); F0, P0, R0 = l['home']; lead = 2.0; r = np.random.default_rng(sum(map(ord, l['name']))); ph = r.uniform(0, 6.28, 9)
    def val(E, i, t, home, get, mix):                      # where wish i has got to at time t
        while i >= 0 and t <= E[i][0] - E[i][1]: i -= 1
        if i < 0: return home
        fa, du = E[i][:2]; u = _ease((t - fa + du) / du) if du > 0 else 1.0; return get(E[i]) if u >= 1 else mix(val(E, i - 1, fa - du, home, get, mix), get(E[i]), u)
    arc = lambda a, b, u: a.lerp(b, u) + Vector((0, 0, 1)) * ((b - a).length * .10 * math.sin(math.pi * u))
    def goal(t):
        F = val(ev, len(ev) - 1, t, F0, lambda e: e[2], arc); ro = val(ev, len(ev) - 1, t, R0, lambda e: e[4], lambda a, b, u: a + (b - a) * u); d = val(lk, len(lk) - 1, t, (P0 - F).normalized(), lambda e: (e[2] - F).normalized(), _slerp); F = F - d * val(bk, len(bk) - 1, t, 0.0, lambda e: e[2], lambda a, b, u: a + (b - a) * u); return F, d, ro
    x, d, ro = goal(f0 + lead); v, dv, rv = Vector(), Vector(), 0.0; X, N, RR = [], [], []; h = 1 / FPS / sub; w, z = [2 * math.pi * k for k in (2.3, 2.3, 1.9)], (.58, .58, .42); wd, zd = 2 * math.pi * 2.9, .62
    for f in range(f0, f1 + 1):
        t = f / FPS; am = sum(a for p, q, a in l['life'] if p <= f <= q); g = max([math.exp(-max(0, f - n) / 4.2) * (1 - math.exp(-max(0, f - n + 2) / 1.1)) * a for n, a in l['nods'] if n - 2 <= f <= n + 16] or [0]); s = lambda k, w_: math.sin(t * w_ + ph[k])
        X.append(x + Vector((s(0, 1.1) + s(1, 2.7) * .4, s(2, .9) + s(3, 2.3) * .4, s(4, 1.6) * .8 + s(5, 3.4) * .3)) * .0007 * am); n = d + Vector((s(6, 1.3), s(7, 1.0), s(8, 1.7))) * .0035 * am + Vector((0, 0, -1)) * .030 * g; N.append(n.normalized()); RR.append(ro + s(3, .8) * .35 * am)
        for k in range(sub):
            G, gd, gr = goal(f + (k + 1) / sub + lead); a = Vector([w[i] ** 2 * (G[i] - x[i]) - 2 * z[i] * w[i] * v[i] for i in range(3)]); v += a * h; x = x + v * h; a = (gd - d) * wd ** 2 - dv * (2 * zd * wd); dv += a * h; d = (d + dv * h).normalized(); rv += ((gr - ro) * wd ** 2 * .6 - 2 * zd * wd * .8 * rv) * h; ro += rv * h
    Fr = np.arange(f0, f1 + 1); _apply(l, *_joints(l, np.array(X), np.array(N), np.array(RR)), Fr); l['track'] = (f0, X, N)

# ------------------------------------------------------------------ moving
def pose(name, f, dur=18, face_at=None, look=None, roll=0.0):
    """the middle of its glass arrives at face_at on frame f, looking at the point `look`; roll in degrees (the head on one side)"""
    l = L[name]
    if face_at is not None: l['ev'].append((f, max(dur, 1), Vector(face_at), None, float(roll)))
    if look is not None: l['looks'].append((f, max(dur, 1), Vector(look)))
    _bake(l)
def look(name, f, target, dur=10, eyes=True):
    """turns to a point; the eyes go first"""
    l = L[name]
    if eyes and l.get('track'):
        f0, X, N = l['track']; i = min(len(X) - 1, max(0, int(f - dur - f0))); n, to = N[i], (Vector(target) - X[i]).normalized(); xa = Vector((0, 0, 1)).cross(n); xa = xa.normalized() if xa.length > 1e-3 else Vector((1, 0, 0)); ya = n.cross(xa); g = (max(-.085, min(.085, to.dot(xa) * .16)), max(-.075, min(.075, to.dot(ya) * .14)))
        gaze(name, f - dur + 3, g, 3); gaze(name, f + 2, (0, 0), max(4, dur * .6))
    l['looks'].append((f, max(dur, 1), Vector(target))); _bake(l)
def draw_back(name, f, metres=.018, dur=5): l = L[name]; l['back'].append((f, max(dur, 1), float(metres))); _bake(l)
def nod(name, frames, amount=1.0): l = L[name]; l['nods'] += [(int(f), amount) for f in (frames if hasattr(frames, '__iter__') else [frames])]; _bake(l)
def alive(name, f0, f1, amount=1.0): l = L[name]; l['life'].append((f0, f1, amount)); _bake(l)

# ------------------------------------------------------------------ the face
def _path(k): return f'nodes["FACE"].inputs["{k}"].default_value'
PART = lambda k: 'brow' if k[:2] in ('LB', 'RB') else 'eye' if k[0] in 'LR' or k in ('GZ', 'BL') else 'mark' if k[0] in 'DT' else 'mouth'
WHEN = dict(brow=(0.0, .78), eye=(.06, .90), mouth=(.14, 1.0))                                            # the brow goes first, the mouth comes last
def _to(l, new, f, dur, only=None, how='SINE'):
    """the face goes to these numbers, arriving on frame f; dur 0 = a cut"""
    t = l['tree']
    for k, v in new.items():
        if k in ('BL', 'DB', 'DS', 'T1', 'T2') or (only and not only(k)): continue
        old = l['now'][k]; a, b = WHEN[PART(k)]
        for i in range(3):
            if (k == 'GZ' and i < 2) or abs(old[i] - v[i]) < 1e-5: continue
            if dur <= 0: key(t, _path(k), i, f - 1, old[i], 'CONSTANT'); key(t, _path(k), i, f, v[i], 'CONSTANT')
            else: key(t, _path(k), i, f - dur + a * dur, old[i], how); key(t, _path(k), i, f - dur + b * dur, v[i], 'CONSTANT')
        l['now'][k] = tuple(v)
def face(name, f, expression, dur=8, **more):
    """expression: a name of faces.SAY, 'my_smile', 'blank', a dict of the knobs of faces.X, or the numbers of a whole face"""
    l = L[name]; st = expression if isinstance(expression, dict) and 'LE1' in expression else FA.state(l['who'], expression, **more); l['say'] = expression if isinstance(expression, str) else 'own'; _to(l, st, f, dur); return st
def gaze(name, f, xy, dur=3):
    l = L[name]; old = l['now']['GZ']
    for i in range(2): key(l['tree'], _path('GZ'), i, f - dur, value(l['tree'], _path('GZ'), i, f - dur, old[i])); key(l['tree'], _path('GZ'), i, f, xy[i])
    l['now']['GZ'] = (*xy, old[2])
def gaze_at(name, f, target, dur=3):
    """only its eyes go to a point of the room; the head stays as it is"""
    l = L[name]
    if l.get('track'): f0, X, N = l['track']; i = min(len(X) - 1, max(0, int(f - f0))); x, n = X[i], N[i]
    else: x, n = l['home'][0], (l['home'][1] - l['home'][0]).normalized()
    a = Vector((0, 0, 1)).cross(n); a = a.normalized() if a.length > 1e-3 else Vector((1, 0, 0)); b = n.cross(a); to = (Vector(target) - x).normalized(); g = np.array((to.dot(a) * .17, to.dot(b) * .15)); k = float(np.hypot(*(g / (.095, .080)))); g = g / k if k > 1 else g; gaze(name, f, (float(g[0]), float(g[1])), dur); return g
def reads(name, frames, target, seed=1):
    """its eyes read along while the machine types: frames = one for every letter; a tiny jump at each letter, now and then back over the word and forward again. target = where the letters land"""
    r = random.Random(seed); T = Vector(target); back = 0
    for k, f in enumerate(frames):
        if back <= 0 and k > 5 and r.random() < .13: back = 4
        gaze_at(name, f + 1, T + Vector(((-.045 + .012 * (4 - back)) if back > 0 else r.uniform(-.006, .006), 0, r.uniform(-.004, .004))), 1.5); back -= 1
def blink(name, f, dur=7, both=(1, 1)):
    """shut on frame f"""
    t = L[name]['tree']; c = max(1.0, dur * .3)
    for i in range(2):
        if both[i]: [key(t, _path('BL'), i, f + a, v, 'SINE') for a, v in ((-c, 0), (0, 1), (max(1, dur * .12), 1), (dur - c, 0))]
def mouth(name, f, open=.5, dur=3):
    """opens (0 .. 1) for a word it whispers: the line swells in its middle and follows its own crooked way; only a wide open mouth (over .6) becomes a round one"""
    l = L[name]; b = l.setdefault('shut', {k: l['now'][k] for k in l['now'] if PART(k) == 'mouth'}) if open > 0 else l.pop('shut', None)
    if b is None: return
    new = FA.whisper(b, open)
    _to(l, new, f, dur, lambda k: PART(k) == 'mouth')
def tear(name, f, there=1.0, dur=16, run=0.0):
    """a tear wells up under its left eye (as one looks at it); run: how far it has run down (radii of the glass). 0 = none"""
    l = L[name]; t = l['tree']; key(t, _path('T2'), 0, f - max(dur, 1), l['now']['T2'][0]); key(t, _path('T2'), 0, f, there, 'CONSTANT'); y0 = l['now']['T1'][1]; y1 = l['now']['LE1'][1] + max(-1.0, l['now']['LE4'][0]) * abs(l['now']['LE2'][1]) - .044 - run
    key(t, _path('T1'), 1, f - max(dur, 1), y0 if l['now']['T2'][0] > 0 else y1 + .012); key(t, _path('T1'), 1, f, y1, 'CONSTANT'); key(t, _path('T1'), 2, f - max(dur, 1), .030 if l['now']['T2'][0] > 0 else .012); key(t, _path('T1'), 2, f, .030, 'CONSTANT'); l['now']['T2'] = (there, *l['now']['T2'][1:]); l['now']['T1'] = (l['now']['T1'][0], y1, .030)
def level(name, f, value_, dur=10):
    """how bright it burns, 0 .. 1. To 0 it goes like an old lamp: a quick fall, a brown afterglow, dark glass"""
    l = L[name]; g0, g1 = l.get('lv', 1.0), max(0.0, value_) ** 2; steps = [(f - dur, g0), (f, g1)] if g1 > 0 or dur < 5 else [(f - dur, g0), (f - dur + 1.5, g0 * .34), (f - dur + 3, g0 * .15), (f - dur * .62, g0 * .072), (f - dur * .30, g0 * .026), (f, 0.0)]
    for ff, g in steps:
        s = math.sqrt(max(g, 0)); low = (1 - s) ** 2; col = (1.0, max(.05, WARM[1] - .30 * low), max(.02, WARM[2] - .36 * low)); key(l['tree'], 'nodes["LEVEL"].outputs[0].default_value', 0, ff, g, 'LINEAR'); key(l['light'].data, 'energy', 0, ff, WATT * g, 'LINEAR'); [key(l['light'].data, 'color', i, ff, col[i], 'LINEAR') for i in range(3)]
        for q in ('head',): key(l['o'][q], '["level"]', 0, ff, g, 'LINEAR')
    l['lv'] = g1
def tremble(name, f0, f1, amount=.035, dips=()):
    """its light is alive between these frames: a slow unevenness (amount, share of the brightness), and dips = [(frame, depth)] where it sinks and flutters, as when the word hurts: tremble('one', 1, 200, .035, [(131, .28)]). Outside of it the light stands still. Call it after every level() of the shot"""
    l = L[name]; F = np.arange(int(f0), int(f1) + 1); r = np.random.default_rng(sum(map(ord, name)) + 5); a, b, c = r.uniform(0, 6.28, 3); t = F / FPS; m = 1 + amount * (.55 * np.sin(t * 2.1 + a) + .30 * np.sin(t * 5.3 + b) + .15 * np.sin(t * 13.0 + c)) * np.clip(np.minimum(F - f0, f1 - F) / 8, 0, 1)
    for f, d in dips: x = F - f; m = m * (1 - d * np.where(x < 0, np.clip(1 + x / 3, 0, 1), np.exp(-np.maximum(x, 0) / 8.0) * (.72 + .28 * np.cos(np.maximum(x, 0) * 1.75))))
    for idb, path, k in ((l['tree'], 'nodes["LEVEL"].outputs[0].default_value', 1.0), (l['light'].data, 'energy', WATT), (l['o']['head'], '["level"]', 1.0)):
        q = fc(idb, path); y = np.array([q.evaluate(float(f)) for f in F]) if len(q.keyframe_points) else np.full(len(F), l.get('lv', 1.0) * k); [q.keyframe_points.remove(p) for p in list(q.keyframe_points)[::-1] if f0 <= p.co[0] <= f1]
        for f, v in zip(F, y * m): p_ = q.keyframe_points.insert(float(f), float(v), options={'FAST'}); p_.interpolation = 'LINEAR'
        q.update()
def blank(name, f, dur=0):
    """the face is gone; the light stays. dur > 0: its lines get thinner from their edges inwards, the eyes go last"""
    l = L[name]; p = _path('GZ'); key(l['tree'], p, 2, f - max(dur, 1), l['now']['GZ'][2], 'CONSTANT' if dur <= 0 else 'LINEAR'); key(l['tree'], p, 2, f, 0.0, 'CONSTANT'); l['now']['GZ'] = (*l['now']['GZ'][:2], 0.0)
def plate(name, f, there=1.0, dur=14):
    """its glass is an empty grey plate (1) or what it was (0)"""
    l = L[name]; p = 'nodes["PLATE"].outputs[0].default_value'; key(l['tree'], p, 0, f - max(1, dur), l.get('plate', 0.0)); key(l['tree'], p, 0, f, there, 'CONSTANT'); l['plate'] = there

STEPS = {5: ['brows flat, crease', 'eyes middle', 'eyes mine', 'mouth L', 'mouth R'],
         6: ['brows flat, crease', 'eyes middle', 'eye L mine', 'eye R mine', 'mouth L', 'mouth R'],
         8: ['brows flat', 'crease', 'eye L middle', 'eye R middle', 'eye L mine', 'eye R mine', 'mouth L', 'mouth R'],
         10: ['brow L flat', 'brow R flat', 'crease', 'eye L middle', 'eye R middle', 'eye L mine', 'eye R mine', 'mouth flat', 'mouth L', 'mouth R'],
         12: ['brow L flat', 'brow R flat', 'crease', 'eye L middle', 'eye R middle', 'brow L gone', 'brow R gone', 'eye L mine', 'eye R mine', 'mouth flat', 'mouth L', 'mouth R']}
def smooth(name, f0, f1=None, to='my_smile', mark=1.0, notice=True):
    """somebody goes over the face and makes it pleasant. Every step has the size of one correction: a brow laid flat; a tear, a crease taken away; an eye opened to the middle; the eye made mine; the crooked mouth laid straight; one half of the smile, then the other. A jump on one picture,
    a strip of tape that shows for a moment, a stillness. The being notices it only the first time (notice). f0, f1: from .. to (ten steps); or a list of frames, one for each letter that is taken back (5, 6, 8, 10 or 12 steps; other lengths take the next smaller, spread). -> [(frame, what)]"""
    l = L[name]; F = [round(x) for x in f0] if hasattr(f0, '__iter__') else [round(f0 + (f1 - f0) * i / 9) for i in range(10)]; n = len(F); k = max((q for q in STEPS if q <= n), default=5); S = STEPS[k]; F = [F[min(n - 1, round(i * (n - 1) / max(1, k - 1)))] for i in range(k)] if n > 1 else F * k
    new = FA.state(l['who'], to) if isinstance(to, str) else to; old = dict(l['now']); own = FA.state(l['who'], 'rest'); t = l['tree']; done = []; rg = np.random.default_rng(7); is_ = lambda k_, *w: PART(k_) == 'eye' and k_[0] in w and k_[1] != 'K' and k_ != 'GZ'
    for i, (f, st) in enumerate(zip(F, S)):
        go = {}; D_ = []; W = st.split(); side = 'L' if ' L' in st else 'R' if ' R' in st else 'LR'; at = lambda c: (old[c + 'E1'][0], old[c + 'E1'][1])
        if 'brow' in st:
            for c in side:
                b1, b2, b3 = (own[c + q] for q in ('B1', 'B2', 'B3'))
                if 'flat' in st: go.update({c + 'B1': (b1[0], b1[1] - .010, b1[2] * .94), c + 'B2': (0, -.004, 0), c + 'B3': (b3[0] * .88 if b3[0] > 0 else b3[0], b3[1], 1)})
                else: go.update({c + q: new[c + q] for q in ('B1', 'B2', 'B3')})
                D_.append((old[c + 'B1'][0], (old[c + 'B1'][1] + b1[1]) / 2, .085, 2.1))
        if 'crease' in st:
            for c in 'LR': go.update({c + 'K3': (old[c + 'K3'][0], old[c + 'K3'][1], 0.0)}); D_.append((old[c + 'K1'][0], old[c + 'K1'][1] - .01, .060, 2.2))
            if old['T2'][0] > 0: D_ = [(old['T1'][0], old['T1'][1], .075, 1.0)]; key(t, _path('T2'), 0, f - 1, old['T2'][0], 'CONSTANT'); key(t, _path('T2'), 0, f, 0.0, 'CONSTANT'); l['now']['T2'] = (0.0, *old['T2'][1:])
        if 'eye' in st:
            for c in side:
                if 'middle' in st:                         # opened, but only to the middle, and looking straight: calm, its own
                    go.update({q: own[q] for q in new if is_(q, c)}); go[c + 'E3'] = (.86, 0, -.55); go[c + 'E4'] = (-1.3, 0, .10); g = own[c + 'G1']; go[c + 'G1'] = (g[0], min(g[1], own[c + 'E2'][1] * .74 - g[2] * 1.3), g[2])
                else: go.update({q: new[q] for q in new if is_(q, c)}); go.update({c + q: new[c + q] for q in ('B1', 'B2', 'B3')})
                D_.append((*at(c), .19 if 'middle' in st else .33, .95 if 'middle' in st else .72))
        if 'mouth' in st:
            for q in new:
                if PART(q) != 'mouth': continue
                if q[0] == 'M':
                    j = int(q[1:]); u = j / (FA.NM - 1) * 2 - 1
                    if 'flat' in st: go[q] = (u * .120, -.440, FA.T * .92)
                    elif side == 'L': w = max(0.0, min(1.0, (15 - j) / 3)); o = l['now'][q]; go[q] = tuple(a + (b - a) * w for a, b in zip(o, new[q]))
                    else: go[q] = new[q]
                else: go[q] = new[q]
            sg = -1 if side == 'L' else 1; D_ = [(0 if side == 'LR' else sg * .128, -.445, .125, 2.2 if side == 'LR' else 1.15)]
        _to(l, go, f, 0)
        if mark > 0 and D_:
            x = sum(d[0] for d in D_) / len(D_); y = sum(d[1] for d in D_) / len(D_); r = max(d[2] for d in D_); asp = D_[0][3] if len(D_) == 1 else (abs(D_[0][0] - D_[1][0]) / 2 + D_[0][2] * D_[0][3]) / r
            for q, v in enumerate((x, y, r)): key(t, _path('DB'), q, f, v, 'CONSTANT')
            key(t, _path('DS'), 0, f - 1, 0.0, 'CONSTANT'); key(t, _path('DS'), 0, f, mark, 'CONSTANT'); key(t, _path('DS'), 0, f + 3, mark, 'SINE'); key(t, _path('DS'), 0, min(f + 15, F[i + 1] - 2 if i + 1 < len(F) and F[i + 1] - f > 6 else f + 15), 0.0, 'CONSTANT'); key(t, _path('DS'), 1, f, float(rg.uniform(-.06, .06)), 'CONSTANT'); key(t, _path('DS'), 2, f, asp, 'CONSTANT')
        done.append((f, st))
    if notice:                                             # only the first touch is felt: it stops, looks up to where it was touched, forgets
        a = F[0]; e = (F[2] if len(F) > 2 else F[-1]) - 1; q = max(6, min(26, e - a)); l['back'].append((a + 3, 3, .007 + (sorted(l['back'])[-1][2] if l['back'] else 0.0))); l['back'].append((a + q + 14, 16, sorted(l['back'], key=lambda z: z[0])[-2][2] if len(l['back']) > 1 else 0.0)); _bake(l)
        if old['LE3'][0] > .2: gaze(name, a + 4, (-.030, .050), 2); gaze(name, a + q, (0.0, 0.0), 5)
        else: key(t, _path('GZ'), 1, a + 1, l['now']['GZ'][1]); key(t, _path('GZ'), 1, a + 4, .022); key(t, _path('GZ'), 1, a + q, 0.0)
    gaze(name, F[-1], (0.0, 0.0), 2); l['say'] = to if isinstance(to, str) else 'own'; return done

# ------------------------------------------------------------------ many
BEINGS = [('ochre', 'ivo', 'laughing'), ('grey', 'cleo', 'furious'), ('cream', 'ems', 'tender'), ('brick', 'dov', 'grieving'), ('sage', 'gil', 'stubborn'), ('grey', 'jun', 'crying_out'), ('ochre', 'ada', 'curious'), ('brick', 'hix', 'startled'), ('cream', 'fen', 'thinking'), ('sage', 'bo', 'shy'), ('grey', 'kit', 'tired')]      # shade, features, mood: from the nearest to the farthest
AGAIN = ['worried', 'tired', 'laughing', 'curious', 'grieving', 'thinking', 'tender', 'furious', 'crying_out', 'stubborn', 'startled', 'shy', 'listening']
def row(sc, places, seed=1, f0=1, f1=240, near=8, life=True, cheat=.30, close=2):
    """up to 48 lamps with their foot at these places (x, y, z[, yaw]); the nearest are the beings of the portraits (BEINGS), the others their relatives; all reading what it types, nodding, blinking, now and then a glance at a neighbour. `near`: how many (the ones next to the camera) throw real shadows. `cheat`: how far they turn from their page towards the camera (0 .. 1), so that one sees the faces. `close`: how many of the nearest are the full model"""
    r = np.random.default_rng(seed); C = bpy.data.collections.new('lamps_row'); sc.collection.children.link(C); cam = sc.camera.matrix_world.translation if sc.camera else Vector(places[0][:3]); order = sorted(range(len(places)), key=lambda i: (Vector(places[i][:3]) - cam).length); base_ = len(ROW); rank = {i: q for q, i in enumerate(order)}
    for i, p in enumerate(places):
        n = f'row{base_ + i:02d}'; yaw = p[3] if len(p) > 3 else 0.0; q_ = rank[i]; v_, w_, m_ = BEINGS[q_ % len(BEINGS)]; m_ = m_ if q_ < len(BEINGS) else AGAIN[(q_ * 7 + seed) % len(AGAIN)]; id_ = FA.WHO[w_] if q_ < len(BEINGS) else FA.variation(w_, seed * 100 + q_); l = lamp(sc, v_, p[:3], yaw, n, FA.bold(id_, 1.25 + .10 * min(q_, 5), 1.5 + .22 * min(q_, 5)), 0 if q_ < close else 1, q_ < near, True, C, m_); ROW.append(n); M = l['M']; j = lambda s: r.uniform(-s, s)
        F = M @ Vector((.37 + j(.03), -.15 + j(.035), .43 + j(.045))); pg = M @ Vector((.50, -.15, .19)); tc = (cam - F).normalized(); ch = lambda q: F + ((q - F).normalized() * (1 - cheat) + tc * cheat).normalized() * .3; page = ch(pg); l['home'] = (F, page, j(9))
        if not life: _apply(l, *_joints(l, np.array([F]), np.array([(page - F).normalized()]), np.array([l['home'][2]]))); continue
        l['life'].append((f0, f1, 1.0)); f = f0 + r.integers(0, 40); line = 0
        while f < f1:                                      # it reads along the line it types, and back
            du = int(r.integers(46, 80)); l['looks'].append((f + du, du, ch(M @ Vector((.555, -.15 + j(.01), .185))))); l['looks'].append((f + du + 7, 6, ch(M @ Vector((.445, -.15 + j(.01), .183))))); k = f
            while k < f + du: k += int(r.integers(4, 15)); l['nods'].append((k, float(r.uniform(.35, 1.1))))
            f += du + 8
            if r.random() < .22 and f < f1 - 40: q = int(r.integers(16, 34)); r.random(); s = 1 if (cam - F).dot(M.to_3x3() @ Vector((1, 0, 0))) > 0 else -1; l['looks'].append((f + 9, 9, M @ Vector((.38 + s * 2.4, -.15 - r.uniform(.1, .5), .45)))); l['looks'].append((f + 9 + q, 10, page)); f += q + 12
        _bake(l); f = f0 + r.integers(5, 60)
        while f < f1: blink(n, int(f)); f += r.integers(38, 130)
    return ROW[base_:]
def row_blank(sc, k, f, thin=12, stay=12, dim=14):
    """the light is on it from frame f: it holds still, its features get thinner from the edge inwards and are gone (thin), the milk glass stays lit for half a second (stay), then it dims to an empty grey plate (dim). Does all of it; no row_level needed after it"""
    n = ROW[k] if isinstance(k, int) else k; l = L[n]; l['nods'] = [x for x in l['nods'] if x[0] < f]; l['looks'] = [x for x in l['looks'] if x[0] - x[1] < f]; l['life'] = [(a, min(b, f), c) for a, b, c in l['life'] if a < f]; _bake(l); t = l['tree']
    for i in range(2):                                     # no blink any more once the light is there
        c = curves(t).find(_path('BL'), index=i)
        if c: [c.keyframe_points.remove(p) for p in list(c.keyframe_points)[::-1] if p.co[0] > f - 3]; key(t, _path('BL'), i, f, 0.0, 'CONSTANT')
    blank(n, f + thin, thin); level(n, f + thin + stay + dim, 0, dim); plate(n, f + thin + stay + dim, 1.0, dim); l['read'] = f
def row_level(sc, k, f, value_, dur=10):
    n = ROW[k] if isinstance(k, int) else k
    if value_ == 0 and L[n].get('read') is not None: return                                              # row_blank has done it
    level(n, f, value_, dur)
def spare(sc, names=None, objects=None):
    """the light of the lamps does not fall on the window panes (their smudges would turn its shine into a bright cloud). Call it once when lamps and room are there"""
    ob = objects or [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('glass_')]
    if not ob: return
    c = bpy.data.collections.get('lamps_not_on') or bpy.data.collections.new('lamps_not_on')
    for o in ob:
        if o.name not in c.objects: c.objects.link(o)
    for k in c.collection_objects: k.light_linking.link_state = 'EXCLUDE'
    for n in (names or list(L)): L[n]['light'].light_linking.receiver_collection = c
def middle(name): l = L[name]; bpy.context.view_layer.update(); return l['o']['glass'].matrix_world @ Vector((0, 0, l['h']))
