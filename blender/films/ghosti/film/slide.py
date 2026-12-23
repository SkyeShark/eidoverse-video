"""SNOW THAT SLIDES OFF ME WHEN I MOVE.   slide.off(SN, scene, cap, bones, f0, f1, ...)

A cap of snow (assets/tea/snowon.py) lies on one of my petals, a shoulder, my head, a hand. When what carries it tips or jerks harder than the snow can hold, it lets go: the cap comes apart into lumps
that fit each other, each lump stays in touch with the real moving surface under it, slides down it, goes over the edge and falls; crumbs and powder come off on the way; where it meets me, the bench or
the ground it breaks up. Nothing starts anywhere but where the snow lay, and nothing goes up unless it is thrown up. Everything is worked out once, here, and keyed; any frame draws alone.
What falls is called shed_...: trim.py judges a thing by where it is in the last frame and leaves out what is not in the picture then; names with shed_ it always keeps."""
import math
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector, noise as mnoise
from mathutils.kdtree import KDTree
G_ = np.array([0, 0, -9.81])
BODY, BENCH = ('claude_body', 'claude_head'), ('crest', 'seat_ash', 'seat_walnut')
NEAR = {}                                                       # what a falling lump can meet, once for every third frame (the same for all caps of a shot)


def lumps_of(SN, cap, dg, size, seed, voxel=.0010):
    """the cap as it lies, cut into lumps about `size` across: [(centre, radius, mesh about the centre)] in the cap's own frame"""
    e = cap.evaluated_get(dg); me = e.to_mesh(); n = len(me.vertices); V = np.empty(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); th = np.empty(n); me.attributes['thk'].data.foreach_get('value', th); has = np.empty(n); me.attributes['has'].data.foreach_get('value', has)
    F = np.array([p.vertices[:] for p in me.polygons if len(p.vertices) == 4 and all(has[v] > .5 for v in p.vertices)]); e.to_mesh_clear()          # the bed itself; its loose grains stay behind as powder
    if len(F) < 8: return []
    B = V.copy(); B[:, 2] -= np.maximum(th, .0012); r = np.random.RandomState(seed); c = V[F].mean(1); d1, d2 = V[F[:, 2], :2] - V[F[:, 0], :2], V[F[:, 3], :2] - V[F[:, 1], :2]; ar = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / 2; k = int(np.clip(max(round(ar.sum() / size ** 2), round(np.linalg.norm(np.ptp(c, axis=0)) / size)), 3, 26)); S = [c[r.randint(len(c))]]
    for _ in range(k - 1): S.append(c[np.min([((c - q) ** 2).sum(1) for q in S], 0).argmax()])
    S = np.array(S) + r.normal(size=(len(S), 3)) * size * .10; wob = np.stack([SN._n2(c[:, 0], c[:, 1], 120, seed + 2), SN._n2(c[:, 1], c[:, 0], 120, seed + 3), 0 * c[:, 0]], 1) * size * .34; lab = np.argmin([((c + wob - q) ** 2).sum(1) for q in S], 0)
    sc = bpy.data.scenes.new('snow_cut'); T = []
    for q in range(k):
        f = F[lab == q]
        if len(f) < 4: continue
        E = np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)]); _, inv, cnt = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); rim = E[cnt[inv.ravel()] == 1]; u = np.unique(f); re = np.full(n, -1); re[u] = np.arange(len(u)); m = len(u)
        v = np.concatenate([V[u], B[u]]); g = np.concatenate([re[f], re[f][:, ::-1] + m, np.stack([re[rim[:, 1]], re[rim[:, 0]], re[rim[:, 0]] + m, re[rim[:, 1]] + m], 1)]); ob = SN.mesh('cut', v, g, None, (), sc.collection); md = ob.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = voxel; md.use_smooth_shade = True; sm = ob.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 5; T.append((ob, V[u]))          # snow breaks soft: no edge stays sharp
    sc.frame_set(1); d_ = sc.view_layers[0].depsgraph; out = []
    for ob, skin in T:
        m = bpy.data.meshes.new_from_object(ob.evaluated_get(d_)); v = np.empty(len(m.vertices) * 3)
        if len(m.vertices) < 12: bpy.data.meshes.remove(m); continue
        m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); nn = np.empty(len(v) * 3); m.vertices.foreach_get('normal', nn); nn = nn.reshape(-1, 3)                    # broken faces are rough, the snow's own skin stays as it lay
        kd = KDTree(len(skin)); [kd.insert(p, i) for i, p in enumerate(skin)]; kd.balance(); far = np.array([kd.find(p)[2] for p in v]); far = np.clip((far - .0009) / .0016, 0, 1); no = np.array([mnoise.noise(Vector(p) * 150 + Vector((seed, 0, 0))) * .0017 + mnoise.noise(Vector(p) * 430) * .0009 + mnoise.noise(Vector(p) * 900) * .0004 for p in v]); v = v + nn * ((no - .0003) * far + no * .30 * (1 - far))[:, None]
        o = v.mean(0); m.vertices.foreach_set('co', (v - o).astype(np.float32).ravel()); m.update(); m.materials.clear(); m.materials.append(SN.snow_mat()); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); out.append((o, float(np.linalg.norm(v - o, axis=1).mean()), m))
    for ob, _ in T: q = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(q)
    bpy.data.scenes.remove(sc); return out


class Way:
    """how a thing moves: its matrix at any moment, and the speed and the acceleration of any point that is fast on it"""
    def __init__(s, SN, scene, ob, a, b):
        side = SN.Aside(scene, [ob]); s.a = a; s.M = [np.array(side.matrix(ob, f)) for f in range(a, b + 2)]; side.close(); s.q = []
        for m in s.M:
            q = Matrix(m[:3, :3].tolist()).to_quaternion()
            if s.q and s.q[-1].dot(q) < 0: q.negate()
            s.q.append(q)
    def at(s, t):
        u = min(max(t - s.a, 0), len(s.M) - 1.0001); i = int(u); u -= i; R = np.array(s.q[i].slerp(s.q[i + 1], u).to_matrix()); return R, s.M[i][:3, 3] * (1 - u) + s.M[i + 1][:3, 3] * u
    def put(s, t, p): R, o = s.at(t); return R @ p + o
    def speed(s, t, p, h=.5): return (s.put(t + h, p) - s.put(t - h, p)) * 24 / (2 * h)
    def push(s, t, p): return (s.put(t + 1, p) - 2 * s.put(t, p) + s.put(t - 1, p)) * 576


class Face:
    """my face as the camera sees it: is a place in front of it?"""
    def __init__(s, SN, scene, cam, a, b, glass='head_glass', grow=1.02):
        g = bpy.data.objects[glass]; side = SN.Aside(scene, [g, cam]); s.a, s.L = a, []
        for f in range(a, b + 1):
            dg = side.at(float(f)); e = g.evaluated_get(dg); me = e.to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); W = np.array(e.matrix_world); v = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; e.to_mesh_clear(); c = v.mean(0); n = np.linalg.svd(v - c, full_matrices=False)[2][2]; eye = np.array(cam.evaluated_get(dg).matrix_world.translation); n = n if n @ (eye - c) > 0 else -n; p = v - c; p = p - (p @ n)[:, None] * n; s.L.append((c, n, np.linalg.norm(p, axis=1).max() * grow, eye))
        side.close()
    def hides(s, f, x, rad=0.0):
        c, n, R, eye = s.L[int(min(max(f - s.a, 0), len(s.L) - 1))]; x = np.atleast_2d(x); d = x - eye; t = ((c - eye) @ n) / (d @ n); q = eye + d * t[:, None]; return (t > 1) & (np.linalg.norm(q - c, axis=1) < R + rad)
    def aside(s, f, x):
        """the level way from the middle of my face past the place x, as the lens sees it"""
        c, n, R, eye = s.L[int(min(max(f - s.a, 0), len(s.L) - 1))]; d = (c - eye) / np.linalg.norm(c - eye); r = np.cross(d, [0, 0, 1.0]); r /= np.linalg.norm(r); return r * (1 if (x - c) @ r > 0 else -1)


def off(SN, scene, cap, bones, f0, f1, size=.016, hold=(.42, .70), glue=.8, slip=.13, last=60, seed=None, lean=(0, 0, 0), first=None, ground=0.0, others=True, face=None, wind=(.05, .10, 0.0), powder=1.0, sub=10, say=True):
    """between f0 and f1 the cap lets go by itself, as soon as the thing that carries it (the part of me that rides `bones`) tips or jerks enough. hold: how steep it can lie (friction, from lump to lump), glue: what sticks besides
    (m/s2), slip: friction once it moves; lean: a pull to one side (m/s2, world) while it slides, first: no lump goes before this frame. face: a Face; no lump and no crumb comes between it and the lens. -> (first frame, made objects)"""
    bpy.context.view_layer.update(); O = bpy.data.objects; body = [O[n] for n in BODY if n in O]; bench = [O[n] for n in BENCH if n in O]; seed = sum(map(ord, cap.name)) if seed is None else seed; r = np.random.RandomState(seed); end = f1 + last
    way = Way(SN, scene, cap, f0 - 2, end + 2); side = SN.Aside(scene, [cap, *body]); dg = side.at(float(f0)); L = lumps_of(SN, cap, dg, size, seed); lean = np.array(lean, float)
    if not L: side.close(); return None, []
    M0 = way.M[2]; Mi = np.linalg.inv(M0); V, F = SN.tris_of(body, bones, dg); V = V @ Mi[:3, :3].T + Mi[:3, 3]; under = SN.bvh_of(V, F); P = []
    for i, (o, rad, me) in enumerate(L):
        q, n, _, d = under.find_nearest(Vector(o)); n = np.array(n); n = n if (np.array(o) - np.array(q)) @ n > -1e-4 else -n; P.append(dict(i=i, c=np.array(o), rad=rad, me=me, h=min(max(d, .0012), .012), n=n, mu=r.uniform(*hold), go=None))
    # when does each of them let go? the pull it feels against what holds it; once some move nothing keeps the rest
    for f in np.arange(f0, f1 + .01, .25):
        for p in P:
            if p['go'] is not None or (first is not None and f < first): continue
            R, _o = way.at(f); a = G_ - way.push(f, p['c']) + lean * .5; n = R @ p['n']; N = -(a @ n); T = np.linalg.norm(a + n * N)
            if T > p['mu'] * max(N, 0) + glue: p['go'] = f
    go = [p['go'] for p in P if p['go'] is not None]
    if not go: side.close(); return None, []
    f_ = min(go)
    for p in P: p['go'] = f_ + 5.0 + r.uniform(0, 2) if p['go'] is None or p['go'] - f_ > 6 else p['go'] + r.uniform(0, .5)
    s0 = int(math.ceil(min(p['go'] for p in P))); col = SN.home(scene, 'snow_shed'); made = []; fl = SN.Flurry(s0, end, None, ground, wind, seed, me=0); nb = NEAR.setdefault(scene.name, {})
    def near_me(k):
        if k not in nb: dg_ = side.at(float(k)); VV, FF = SN.tris_of(body, None, dg_); m_ = len(FF); ex = SN.tris_of(bench, None, dg_) if bench else None; nb[k] = (SN.bvh_of(np.concatenate([VV, ex[0]]) if ex else VV, np.concatenate([FF, ex[1] + len(VV)]) if ex else FF), m_)
        return nb[k]
    if others: fl.hit, fl.me = near_me(int(s0 + 6))

    def track(p, pull, spin):
        """one lump's way down: [(frame, place, turn, speed)], where it broke, how far it slid, how often it stood before my face"""
        t = float(s0 - 1); R, o = way.at(t); x = R @ p['c'] + o; Q = Matrix(R.tolist()).to_quaternion(); v = way.speed(t, p['c']); w = np.zeros(3); free, on, slid, hid, T, hard = 0, True, 0.0, 0, [], None
        for k in range(s0, end + 1):
            for j in range(sub):
                t = k - 1 + (j + 1) / sub; h = 1 / 24 / sub; R, o = way.at(t)
                if t < p['go']: x = R @ p['c'] + o; Q = Matrix(R.tolist()).to_quaternion(); v = way.speed(t, p['c']); continue
                v = v + (G_ + (pull if free < 3 * sub else 0) - v * np.linalg.norm(v) * .10) * h; x = x + v * h; touch = False
                if on:                                                                             # on what carried it: pressed on it, held back by it, round its edge
                    y = R.T @ (x - o); c_ = under.find_nearest(Vector(y), .05)
                    if c_[0] is not None:
                        qv, nv, d = np.array(c_[0]), np.array(c_[1]), c_[3]; e = y - qv; out = d > 1e-6 and e @ nv > 0 or d > p['h']; dr = e / max(d, 1e-9) if out and d > 1e-6 else nv
                        if d < p['h'] or not out:
                            y = qv + dr * p['h']; x = R @ y + o; dw = R @ dr; vs_ = way.speed(t, y, .25); u = v - vs_; un = u @ dw
                            if un < 0: ut = u - un * dw; l = np.linalg.norm(ut); ut = ut * max(0.0, 1 - slip * -un / max(l, 1e-6)); v = vs_ + ut; touch = True; slid += l * h
                            ax = np.cross(np.array(Q.to_matrix()) @ p['n'], dw); s_ = np.linalg.norm(ax)
                            if s_ > 1e-5: Q = Quaternion(Vector(ax / s_), min(math.asin(min(s_, 1)), .22) * .5) @ Q
                    elif free > 4 * sub: on = False
                free = 0 if touch else free + 1
                if free == 1: w = np.cross(R @ p['n'], v) / max(p['rad'], .004) * .16 + spin; w = w * min(1, 9 / max(np.linalg.norm(w), 1e-6))
                if free: W = Vector(w * h); Q = Quaternion(W.normalized(), W.length) @ Q if W.length > 1e-7 else Q
                if others and free > .8 * sub:                                                      # and then on whatever is in its way
                    bv, m_ = near_me(int(k // 3 * 3)); c_ = bv.ray_cast(Vector(x - v * h), Vector(v).normalized(), np.linalg.norm(v) * h + p['rad'] * .5)
                    if c_[0] is not None:
                        nn = np.array(c_[1]); nn = nn if nn @ v < 0 else -nn; vn = v @ nn
                        if vn < -.75 or p['rad'] < .004: hard = (np.array(c_[0]), nn); break
                        v = (v - vn * nn) * .985 + nn * .04; x = np.array(c_[0]) + nn * p['rad'] * .55
                if x[2] < ground + p['rad'] * .4: hard = (np.array([x[0], x[1], ground]), np.array([0, 0, 1.0])); break
            T.append((k, x.copy(), Q.copy(), v.copy())); hid += int(face is not None and k > p['go'] and face.hides(k, x, p['rad'])[0])
            if hard is not None: break
        return T, hard, slid, hid
    for p in P:
        spin = r.normal(size=3) * 2.2; T, hard, slid, hid = track(p, lean, spin); tries = 0
        while hid and tries < 6: tries += 1; T, hard, slid, hid = track(p, lean + face.aside(int(p['go']), way.put(p['go'], p['c'])) * 5.0 * tries, spin)          # it would come down over my face: it goes off to the side instead
        p.update(slid=slid, hid=hid, tries=tries, dead=T[-1][0] if hard else None); v_ = p['me'].vertices; vs = np.empty(len(v_) * 3); v_.foreach_get('co', vs); vs = vs.reshape(-1, 3); er = 1.0; prev = None
        ob = bpy.data.objects.new(f'shed_{cap.name}_lump_{p["i"]:02d}', p['me']); col.objects.link(ob); ob.rotation_mode = 'QUATERNION'; made.append(ob); ob.scale = (0, 0, 0); ob.keyframe_insert('scale', frame=s0 - 1); SN._interp(ob, s0 - 1, 'CONSTANT')
        for k, x, Q, v in T:
            er = max(.72, er - (.010 if k > p['go'] else 0)); ob.location = x
            if prev is not None and prev.dot(Q) < 0: Q.negate()
            prev = Q; ob.rotation_quaternion = Q; ob.scale = (er,) * 3; [ob.keyframe_insert(a, frame=k) for a in ('location', 'rotation_quaternion', 'scale')]
            if k >= p['go']:                                                                       # (nothing is born in the table's first row: it would hang in the air from the beginning of time)
                Rn = np.array(Q.to_matrix()); fast = 1.6 if k - p['go'] < 6 else .6; m = r.poisson(26 * powder * fast * (p['rad'] / .008) ** 2); pick = r.randint(0, len(vs), m); fl.dust(k + .01 + r.rand(m) * .98, vs[pick] * er @ Rn.T + x, v * r.uniform(.3, .95, (m, 1)) + r.normal(size=(m, 3)) * .05, vt=(.12, .80), life=(20, 60)); m = r.poisson(.9 * powder * fast * p['rad'] / .008); pick = r.randint(0, len(vs), m); fl.lump(k + .01 + r.rand(m) * .98, vs[pick] * er @ Rn.T + x, v * r.uniform(.75, 1.0, (m, 1)) + r.normal(size=(m, 3)) * .06, .0006 + .0024 * r.rand(m) ** 2.2)
        if hard:                                                                                    # it lands and breaks
            k, (c0, nn), R_ = T[-1][0], hard, p['rad']; SN._interp(ob, k, 'CONSTANT'); ob.scale = (0, 0, 0); ob.keyframe_insert('scale', frame=k + 1); v = T[-1][3]; sp = np.linalg.norm(v); vt = v - (v @ nn) * nn
            m = int(7 + R_ * 1500); d = r.normal(size=(m, 3)); d -= np.minimum(d @ nn, 0)[:, None] * nn * 2; fl.lump(k + .01 + r.rand(m) * .7, c0 + nn * R_ * .5 + r.normal(size=(m, 3)) * R_ * .45, d * .10 * (.5 + sp * .22) + vt * .35 + nn * r.uniform(.02, .20, (m, 1)), .0010 + .0052 * (R_ / .009) * r.rand(m) ** 2.2)
            m = int(powder * (40 + R_ * 9000)); d = r.normal(size=(m, 3)); d -= np.minimum(d @ nn, 0)[:, None] * nn * 2; fl.dust(k + .01 + r.rand(m) * .9, c0 + nn * R_ * .4 + r.normal(size=(m, 3)) * R_ * .5, d * .20 * (.4 + sp * .25) + nn * .10, life=(18, 50)); fl.cloud(k, c0 + nn * R_ * .6, vt * .12 + nn * .14, 3, R_ * .8, R_ * 3.2 + .012, .22 * powder, 26, R_ * .5)
    v = SN._value(cap, s0 - 1); SN.put(cap, 'Snow', 'Amount', v, s0 - 1, 'CONSTANT'); SN.put(cap, 'Snow', 'Amount', 0.0, s0, 'CONSTANT'); side.close(); air = fl.run(f'shed_{cap.name}_{s0}', col); made += air
    if face is not None:                                                                            # crumbs, powder and soft puffs that would pass over my face are left out from the start
        for o in air:
            soft = o.name.endswith('_mist'); me = o.data; N = int(getattr(o.modifiers['Play'].properties.inputs, SN._sid(o, 'Play', 'Count')).value); X = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', X); X = X.reshape(-1, N, 3); Z = np.empty(len(me.vertices)); me.attributes['s'].data.foreach_get('value', Z); Z = Z.reshape(-1, N); bad = np.zeros(N, bool)
            for q in range(len(X)): bad |= (Z[q] > 0) & face.hides(s0 + q, X[q], Z[q] * .85 if soft else .002)
            Z[:, bad] = 0; me.attributes['s'].data.foreach_set('value', Z.astype(np.float32).ravel())
    if say: print(f'NOTE slides off: {cap.name} from frame {s0} ({(s0 - 1) / 24:.2f} s), {len(P)} lumps, sliding {1000 * np.mean([p["slid"] for p in P]):.0f} mm on the average, last one lands {max([p["dead"] or 0 for p in P])}' + (f', sent aside {sum(p["tries"] > 0 for p in P)}, still in front of my face {sum(p["hid"] > 0 for p in P)}' if face is not None else ''), flush=True)
    return s0, made
