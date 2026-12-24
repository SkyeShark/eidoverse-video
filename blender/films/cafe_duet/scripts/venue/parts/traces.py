"""traces.py: what the wedding left. Cherry petals where the wind gathers them (against the step of the stage, by the stairs' feet, in the corners beside the gate, along the joints; thin in the middle), laid one by one on the real built surfaces with rays;
red silk ribbons tied round the gallery rail, moving like the cloth they are; burnt-down candles; a hairpin with a silk blossom; a folded paper crane; seventeen little paper boats with a light in them near the steps, two of them side by side.
anim_traces.pose() moves ribbons and boats."""
use('_petals')
from mathutils.bvhtree import BVHTree
RT = np.random.default_rng(17); rt = random.Random(17)

# ================================================================================================ materials
def cards(name='petal_drift'):
    s = Shade(name); u = s.uv(); c, a = (s.image(f'{PDIR}/drift_petals_colour.png', u, out=i) for i in (0, 1)); s.set(color=s.node('HueSaturation', ins={'Value': s.span(s.tone(), 0., 1., .8, 1.08, smooth=False), 'Color': c}), rough=.55, alpha=a); s.m.surface_render_method = 'DITHERED'; return s.m
def ribbon_silk(name='ribbon'):
    s = Shade(name); u = s.uv(); e = '' if not GAME else '_2k'; c, a = (s.image(f'{PDIR}/ribbon_page_colour{e}.png', u, out=i) for i in (0, 1)); weave = s.noise(900., s.at(s.uv(), (1., 22., 1.)), 2.) if not GAME else None
    c = s.node('HueSaturation', ins={'Value': 1.55, 'Saturation': .97, 'Color': c}); s.set(color=c, rough=.32, spec=.6, aniso=.55, sheen=.55, sheen_rough=.35, sheen_tint=(1., .62, .5), normal=s.relief(s.image(f'{PDIR}/ribbon_page_normal{e}.png', u, True), .9)); x = s.node('MixShader', ins={0: .30, 1: s.b.outputs[0], 2: s.node('BsdfTranslucent', ins={0: s.mix(1., c, (1., .55, .5), 'MULTIPLY')})}); s.l.new(s.node('MixShader', ins={0: a, 1: s.node('BsdfTransparent'), 2: x}), s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value')); s.m.surface_render_method = 'DITHERED'; return s.m
def paper(name, tint=(1, 1, 1), power=0., at_=(0, 0, 0)):
    """mulberry paper with its long fibres. A flame behind it: white-gold where it stands close, orange, then a deep red-brown towards the ends; where the paper lies double or threefold (attribute 'layer') less comes through; the fibres show dark"""
    s = Shade(name); u = s.uv(); page = s.image(f'{PDIR}/paper_page.png', u); c = s.mix(1., page, tint, 'MULTIPLY'); g = s.obj(); cr = s.noise(26., g, 3., .45); s.set(color=c, rough=.84, normal=s.bump(s.add(cr, s.mul(s.noise(210., g, 3.), .12)), .010, strength=.55))
    if power:
        d = s.node('VectorMath', out=1, ins={0: g, 1: at_}, operation='DISTANCE'); near = s.math('DIVIDE', 1., s.add(1., s.pow(s.mul(d, 1 / .0215), 2.35))); lay = s.node('Attribute', 'Fac', attribute_name='layer'); lum = s.pow(s.xyz(page, 1), 2.2); t = s.mul(s.mul(near, s.span(lay, 0., 1., 1., .30, smooth=False)), s.mul(lum, s.span(cr, .3, .7, .78, 1.18)))
        s.set(emit=s.mix(1., s.stops(t, (0., (.42, .060, .012)), (.10, (.85, .19, .032)), (.30, (1., .38, .085)), (.75, (1., .62, .24))), tint, 'MULTIPLY'), power=s.mul(s.mul(t, power), s.glow()))
    return s.m
CHERRY_, RIBBON_ = cherry_silk(), ribbon_silk(); OLDWAX = mat('old_wax', (.30, .016, .012), .46, 0., .22, .10, 60.); WICK = mat('burnt_wick', (.012, .010, .009), .9); PIN = mat('pin_brass', (.80, .54, .22), .30, 1., .15, .05, 60.)


def one(objs, name, keepit=True):
    """several pieces become one object with several materials; its origin stays where the pieces have their 0"""
    ds = join(objs, name); V, F, U, MI, T_, N, b = [], [], [], [], [], [], 0; d = bpy.data.meshes.new(name)
    for k, e in enumerate(ds):
        n = len(e.vertices); co = np.empty(n * 3, 'f4'); e.vertices.foreach_get('co', co); V.append(co.reshape(-1, 3)); li = np.empty(len(e.loops), 'i4'); e.loops.foreach_get('vertex_index', li); F.append(li.reshape(-1, 3) + b); uv = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers['uv'].data.foreach_get('uv', uv); U.append(uv); nn = np.empty(len(e.loops) * 3, 'f4'); e.corner_normals.foreach_get('vector', nn); N.append(nn.reshape(-1, 3)); MI += [k] * (len(li) // 3); b += n
        t = np.empty(n, 'f4'); e.attributes['tone'].data.foreach_get('value', t); T_.append(t); d.materials.append(e.materials[0])
    d.from_pydata(np.concatenate(V).tolist(), [], np.concatenate(F).tolist()); d.uv_layers.new(name='uv').data.foreach_set('uv', np.concatenate(U)); d.polygons.foreach_set('material_index', MI); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(T_)); d.normals_split_custom_set(np.concatenate(N).tolist()); o = bpy.data.objects.new(name, d); col.objects.link(o)
    if keepit: o['keep'] = 1
    return o

# ================================================================================================ the ground: the parts as they are built (film level), felt with rays
class Ground:
    def __init__(s, names):
        s.t = []; old = {k: set(getattr(bpy.data, k)) for k in ('objects', 'meshes', 'materials', 'images', 'collections', 'lights', 'node_groups')}
        for n in names:
            f = part_file(n)
            if not os.path.exists(f): print('GROUND: not built', n, flush=True); continue
            with bpy.data.libraries.load(f, link=False) as (a, b): b.collections = [c for c in a.collections if c == n]
            for c in b.collections: c and sc.collection.children.link(c)
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        for o in set(bpy.data.objects) - old['objects']:
            if o.type != 'MESH' or not o.visible_shadow and 'flame' in o.name: continue
            if all(abs(o.matrix_world[i][j] - (i == j)) < 1e-6 for i in range(3) for j in range(4)): s.t.append((BVHTree.FromObject(o, dg), [min(q[i] for q in o.bound_box) for i in range(3)], [max(q[i] for q in o.bound_box) for i in range(3)]))
            elif len(o.data.polygons) < 60000: V = [o.matrix_world @ v.co for v in o.data.vertices]; s.t.append((BVHTree.FromPolygons(V, [tuple(p.vertices) for p in o.data.polygons]), [min(v[i] for v in V) for i in range(3)], [max(v[i] for v in V) for i in range(3)]))
        for k in ('collections', 'objects', 'meshes', 'lights', 'materials', 'node_groups', 'images'): g = getattr(bpy.data, k); [g.remove(x) for x in set(g) - old[k] if k != 'images' or not x.users]
    def down(s, x, y, z0, z1):
        """the first surface below z0 and not below z1: (height, normal)"""
        best = None; p = Vector((x, y, z0))
        for t, lo, hi in s.t:
            if lo[0] <= x <= hi[0] and lo[1] <= y <= hi[1] and hi[2] >= z1 and lo[2] <= z0:
                h = t.ray_cast(p, Vector((0, 0, -1)), z0 - (best[0] if best else z1))
                if h[0] is not None: best = (h[0].z, h[1])
        return best
    def free(s, x, y, z, up):
        for t, lo, hi in s.t:
            if lo[0] <= x <= hi[0] and lo[1] <= y <= hi[1] and hi[2] >= z and lo[2] <= z + up and t.ray_cast(Vector((x, y, z + .0015)), Vector((0, 0, 1)), up)[0] is not None: return False
        return True
T0_ = __import__('time').time(); GR = Ground(['hall', 'terrace', 'stairs', 'gate', 'table']); print(f'GROUND: {len(GR.t)} surfaces in {__import__("time").time() - T0_:.0f} s', flush=True)

# ================================================================================================ fallen petals
PV, PF, PU, PT, NPV = [], [], [], [], 0; HEAP = {}
def petal_at(x, y, z, n, fine=1, stand=0., k=1., zk=1.):
    """one petal lies at (x, y, z) on a surface with the normal n: curled like a little shell, on its back or on its face; its lowest point touches"""
    global NPV
    nu, nv = ((3, 4), (4, 6))[fine > 1] if fine else (2, 2) if not GAME else (1, 2) if not VR else (1, 1); P, U, G_ = cherry_petal(RT, nu, nv, k); P = P * ((1, 1, -zk) if RT.random() < .42 else (1, 1, zk)); a, b, c = RT.uniform(0, 6.283), RT.normal(0, .13) * zk + stand, RT.normal(0, .13) * zk
    M = np.array((Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(b, 3, 'X') @ Matrix.Rotation(c, 3, 'Y'))); P = P @ M.T; P = P @ np.array(Vector((0, 0, 1)).rotation_difference(n).to_matrix()).T; key = (round(x / .012), round(y / .012)); h = HEAP.get(key, 0); HEAP[key] = h + 1; P += np.array([x, y, z + .00025 + .0013 * h]) - np.array(n) * float((P @ np.array(n)).min())
    PV.append(P); PU.append(U); PT.append(np.full(len(P), RT.random(), 'f4')); PF.extend([tuple(NPV + i for i in f) for f in G_]); NPV += len(P)
FOOT_ = YA - GE - .028 - 4.35; DECK = (X + .45 - .08, YF - .22 + .08); RIMD = (X + .45 + .08, YF - .22 - .08, YB + .42 + .08)      # stair foot, inner line of the stage's frame, its outer line
def rect(x, y, x0, x1, y0, y1): return math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))
def drift_deck(x, y):
    """how many petals the wind leaves here on the stage, 0..1. It comes over the water from the cherry boat: from the left and the front"""
    e = lambda d, s, w: w * math.exp(-max(d, 0.) / s); g = .5 + .5 * math.tanh(-.30 * x - .16 * (y + 3)); w = .020 + .055 * max(0., noise.noise((x * .55, y * .55, 3.)) + .12) + e(x + DECK[0], .30, .75) + e(DECK[0] - x, .22, .40) + e(y - DECK[1], .24, .70)
    if y < YW: w += e(YW - .11 - y, .15, .75) * (1 if abs(x) < XI else 0)
    for s in (-1, 1): d = rect(x, y, s * SX - SW - .04, s * SX + SW + .04, FOOT_ - .12, YA); w += e(d, .11, 1.2 if s < 0 else .6) + e(d, .40, .32 if s < 0 else .15) + e(d, 1.2, .07)
    for a, b in COLS: d = math.hypot(x - a, y - b) - .37; w += e(d, .10, .40) if d < .6 else 0
    return w * (.45 + .85 * g)
def drift_ground(x, y):
    e = lambda d, s, w: w * math.exp(-max(d, 0.) / s); d = rect(x, y, -RIMD[0], RIMD[0], RIMD[1], RIMD[2]); g = .5 + .5 * math.tanh(-.22 * x - .12 * (y + 3)); w = .010 + .035 * max(0., noise.noise((x * .4, y * .4, 8.)) + .1) + e(d, .09, 1.25) + e(d, .30, .34) + e(d, .9, .05)
    for a, b in PILLARS: w += e(math.hypot(x - a, y - b) - .46, .10, .55)
    return w * (.22 + 1.15 * g)
def strew(n, box_, weight, z0, zs, band, up, lowest=4, tries=60, fine=1, zfree=.45, top=1., zk=1.):
    """n petals: a place is drawn, kept with its weight; of a few places close by the lowest one holds the petal (joints, hollows)"""
    k = m = 0
    while k < n and m < n * tries:
        m += 1; x, y = rt.uniform(box_[0], box_[1]), rt.uniform(box_[2], box_[3])
        if rt.random() * top > weight(x, y): continue
        best = None
        for i in range(lowest):
            a, b = (x, y) if i == 0 else (x + rt.gauss(0, .022), y + rt.gauss(0, .022)); h = GR.down(a, b, z0, zs - band)
            if h and abs(h[0] - zs) <= band and h[1].z > .8 and (best is None or h[0] < best[2] - .0004): best = (a, b, h[0], h[1])
        if not best or not GR.free(best[0], best[1], best[2], zfree): continue
        w = weight(x, y); f = fine(best[0], best[1]) if callable(fine) else fine; petal_at(*best[:3], best[3], f, stand=rt.gauss(0, .30) * min(1., w) * (zk == 1.), zk=zk); k += 1
    return k
near = lambda x, y: 2 if (-7.4 < x < -4.0 and -8.4 < y < -5.2) or math.hypot(x - tx, y - ty) < .9 else 1 if (y < -3 and abs(x) < 7.7) or (abs(x) < 3 and y < YW) else 0
Q_ = 1. if not GAME else .16 if not VR else .05; N_ = lambda n: int(n * Q_); fine_ = near if not GAME else 0
cnt = [strew(N_(3300), (-7.55, 7.55, YF - .12, YB + .3), drift_deck, F + 1.2, F, .016, 0, fine=fine_), strew(N_(700), (-7.3, -4.4, -8.6, FOOT_ - .1), lambda x, y: drift_deck(x, y) + .02, F + 1.2, F, .016, 0, fine=fine_),
       strew(N_(5200), (-14.6, 14.6, YT - 14.6, YT + 14.6), lambda x, y: drift_ground(x, y) if (x * x + (y - YT) ** 2 < 14.7 ** 2 and rect(x, y, -RIMD[0], RIMD[0], RIMD[1], RIMD[2]) > .004) else 0., T + 1.2, T, .03, 0, fine=fine_, tries=160),
       strew(N_(3000), (-RIMD[0] - .42, 3.4, RIMD[1] - .42, RIMD[1] + 1.6), lambda x, y: (lambda d: (math.exp(-d / .055) + .34 * math.exp(-d / .17)) * (.30 + .70 * max(0., min(1., .75 - .16 * x + .9 * noise.noise((x * .9, y * .9, 2.))))) if d > .003 else 0.)(rect(x, y, -RIMD[0], RIMD[0], RIMD[1], RIMD[2])), T + 1.2, T, .03, 0, fine=1 if not GAME else 0, tries=200),      # the drift against the front step, thickest at the corner the wind comes from
       strew(N_(420), (-7.6, 2.2, -14.9, RIMD[1] - .45), lambda x, y: .10 + .90 * max(0., noise.noise((x * 1.1, y * 1.1, 5.)) + .10) if x * x + (y - YT) ** 2 < 14.6 ** 2 else 0., T + 1.2, T, .03, 0, lowest=7, fine=1 if not GAME else 0),      # a few on the stones where one comes walking, in patches and in the joints
       strew(N_(420), (-(SX + SW) - .1, SX + SW + .1, FOOT_ - .1, YA), lambda x, y: (.8 if x < 0 else .4) * (.10 + math.exp(-abs(abs(abs(x) - SX) - SW + .10) / .09)), L1 + .3, (F + L1) / 2, H1 / 2 - .05, 0, zfree=.12, fine=fine_),
       strew(N_(13) if not GAME else 5, (tx - .47, tx + .47, ty - .47, ty + .47), lambda x, y: 1. if math.hypot(x - tx, y - ty) < .47 else 0., ZTOP + .4, ZTOP, .004, 0, lowest=1, fine=fine_, zfree=.25, zk=.42)]
def melted(name, V, F_, U, T_, m):
    d = bpy.data.meshes.new(name); d.from_pydata(np.concatenate(V).tolist(), [], F_); d.materials.append(m); li = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', li); d.uv_layers.new(name='uv').data.foreach_set('uv', np.concatenate(U)[li].astype('f4').reshape(-1)); d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(T_)); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); o = bpy.data.objects.new(name, d); col.objects.link(o); o['keep'] = 1; return o
melted('fallen', PV, PF, PU, PT, CHERRY_); print('PETALS on stage, by the stair, on the terrace, against the front step, before it, on the treads, on the table:', cnt, flush=True)
if not GAME:      # bud scales and stalks, brown, among the petals
    V, F_, b = [], [], 0; HUSK = mat('husk', (.16, .075, .030), .7, 0., .3, 0., 300., vary=.3); src = [RT.integers(0, sum(cnt[:5])) for _ in range(520)]      # on stage and terrace, not on the narrow treads
    for i in src: c = PV[i].mean(0) + np.array([RT.normal(0, .012), RT.normal(0, .012), .0004]); a = RT.uniform(0, 6.28); L, w = RT.uniform(.003, .011), RT.uniform(.0006, .0018); d, e = np.array([math.cos(a), math.sin(a), 0]) * L / 2, np.array([-math.sin(a), math.cos(a), 0]) * w / 2; z = np.array([0, 0, .0010]); V += [c - d - e, c - d + e, c + e + z, c - e + z, c + d + e, c + d - e]; F_ += [(b, b + 3, b + 2, b + 1), (b + 3, b + 5, b + 4, b + 2)]; b += 6
    mesh('husks', V, F_, HUSK, True).data.uv_layers.new(name='uv')
if GAME:      # a card with a dozen petals stands for a handful
    CARDS = cards(); V, F_, U, T_, b = [], [], [], [], 0
    for bx, w, z0, zs, band, n in (((-7.45, 7.45, YF - .05, YB + .2), drift_deck, F + 1.2, F, .016, 520), ((-14, 14, YT - 14, YT + 14), lambda x, y: drift_ground(x, y) if x * x + (y - YT) ** 2 < 14.2 ** 2 and rect(x, y, -RIMD[0], RIMD[0], RIMD[1], RIMD[2]) > .13 else 0., T + 1.2, T, .03, 460)):
        n = n if not VR else n // 3; k = m = 0
        while k < n and m < n * 200:
            m += 1; x, y = rt.uniform(*bx[:2]), rt.uniform(*bx[2:])
            if rt.random() > w(x, y): continue
            s_ = rt.uniform(.09, .14) * (1.5 if VR else 1); a = rt.uniform(0, 6.28); c = [(x + s_ * math.cos(a + q * math.pi / 2), y + s_ * math.sin(a + q * math.pi / 2)) for q in range(4)]; h = [GR.down(*p, z0, zs - band) for p in c]
            if any(q is None or abs(q[0] - zs) > band for q in h) or not GR.free(x, y, zs + band, .4): continue
            z = max(q[0] for q in h) + .0022 + .0002 * (k % 9); t = rt.randrange(4); V.append(np.array([(*p, z) for p in c])); U.append(np.array([((t % 2 + i) / 2, (t // 2 + j) / 2) for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))])); T_.append(np.full(4, rt.random(), 'f4')); F_.append((b, b + 1, b + 2, b + 3)); b += 4; k += 1
    melted('drift_cards', V, F_, U, T_, CARDS)

# ================================================================================================ ribbons
RIBS = [np.load(os.path.join(PDIR, f'ribbon_{i}.npz')) for i in (1, 2, 3)]; RW = float(RIBS[0]['width'])
def band(P, N, w, pleat, name, phase=0., nu=12, vv=(.1, .3), closed=False):
    """a gathered piece of ribbon laid along P (points), its outer side along N, w wide, with pleats that run along it"""
    nu = nu if not GAME else 4 if not VR else 2; V, F_, uv = [], [], []; n = len(P)
    for j, (p, q) in enumerate(zip(P, N)):
        a, b = P[(j - 1) % n] if closed or j else P[0], P[(j + 1) % n] if closed or j < n - 1 else P[-1]; t = (Vector(b) - Vector(a)).normalized(); q = (Vector(q) - t * Vector(q).dot(t)).normalized(); s = t.cross(q); W_ = w[j] if hasattr(w, '__len__') else w
        for i in range(nu + 1): u = i / nu * 2 - 1; h = pleat * math.cos(u * 8.6 + phase + .5 * math.sin(j * .9)) * (1 - .5 * u * u) - .30 * W_ * u * u * .5; V.append(tuple(Vector(p) + s * (u * W_ / 2) + q * (h + pleat))); uv.append((.12 + .76 * i / nu, vv[0] + (vv[1] - vv[0]) * j / max(1, n - 1)))
    for j in range(n if closed else n - 1):
        for i in range(nu): a = j * (nu + 1) + i; b = (j + 1) % n * (nu + 1) + i; F_.append((a, a + 1, b + 1, b))
    o = mesh(name, V, F_, RIBBON_, True); w_ = o.data.uv_layers.new(name='uv').data; [setattr(w_[q.index], 'uv', uv[q.vertex_index]) for q in o.data.loops]; return o
def ribbon(p, out, along, kind, seed, r=.034):
    """tied round a rail (its axis through p along `along`, radius r), the knot on the side `out`: one turn and a half of gathered silk, a knot, two loose tails. Its frame: x along the rail, -y out, z up"""
    q = random.Random(seed); D_ = RIBS[kind]; M = Matrix((Vector(along), -Vector(out), Vector((0, 0, 1)))).transposed().to_4x4(); M.translation = Vector(p) + Vector((0, 0, 0)); e = []; m = 26 if not GAME else 12 if not VR else 7; R_ = r + .0012
    for lean, off, k in ((.30, -.0055, 0), (-.34, .0060, 1)):      # two turns that cross behind the knot
        P = [Vector((off + lean * R_ * math.sin(a), -(R_ + .0011 * k) * math.cos(a), (R_ + .0011 * k) * math.sin(a))) for a in [math.tau * i / m for i in range(m)]]; e.append(band(P, [Vector((0, c.y, c.z)) for c in P], .0165, .0011, 'turn', q.uniform(0, 6), closed=True, vv=(.2 + .3 * k, .36 + .3 * k)))
    c = Vector((0, -(R_ + .0085), -.0035)); tilt = q.uniform(.45, .75) * q.choice((-1, 1)); ax = Vector((math.sin(tilt), 0, math.cos(tilt))); sd = Vector((math.cos(tilt), 0, -math.sin(tilt))); P = [c + (sd * .0105 * math.cos(a) + Vector((0, -1, 0)) * .0088 * math.sin(a)) + ax * .0016 * math.sin(2 * a) for a in [math.tau * i / (18 if not GAME else 8) for i in range(18 if not GAME else 8)]]
    e.append(band(P, [x - c for x in P], .0190, .0014, 'knot', q.uniform(0, 6), closed=True, vv=(.55, .62)))
    if not VR: P = [c + Vector((.0075 * math.sin(tilt * 1.4) * u, -.0100 - .0022 * math.cos(u * 1.5), .0125 * u)) for u in [i / 4 - 1 for i in range(9)]]; e.append(band(P, [Vector((0, -1, .3 * x.z / .01)) for x in P], [.004 + .0085 * math.sin(math.pi * (i + .6) / 9.2) for i in range(9)], .0009, 'knot_lap', q.uniform(0, 6), vv=(.64, .67)))      # the lap that comes out over the knot
    o = one(e, f'tra_tie_{seed}', False); o.matrix_world = M; o.name = 'ribbon_tie'
    # the two tails: the simulated silk; the light levels take every second thread
    nu, step_u, step_v = int(D_['nu']), 1 if not GAME else 2 if not VR else 5, 1 if not GAME else 3 if not VR else 7; idx, F_, U, b0, b = [], [], [], 0, 0; mir = q.choice((-1, 1))
    for nv, L in zip(D_['nv'], D_['lengths']):
        J = sorted(set(list(range(0, nv, step_v)) + [int(nv)])); I = list(range(0, nu + 1, step_u)); g = len(I)
        for j in J: idx += [b0 + j * (nu + 1) + i for i in I]; U += [(.005 + .99 * i / nu, min(.999, (L * (1 - j / nv)) / .75 + .002)) for i in I]
        F_ += [(b + j * g + i, b + j * g + i + 1, b + (j + 1) * g + i + 1, b + (j + 1) * g + i) for j in range(len(J) - 1) for i in range(g - 1)]; b0 += (nv + 1) * (nu + 1); b += len(J) * g
    at_ = np.array([c.x, c.y + .0010, c.z + .0025]); mr = np.array([mir, 1, 1]); V = D_['rest'][idx] * mr + at_; F_ = F_ if mir > 0 else [f[::-1] for f in F_]; o = mesh(f'tra_ribbon_{seed}', V, F_, RIBBON_, True); w = o.data.uv_layers.new(name='uv').data; [setattr(w[k.index], 'uv', U[k.vertex_index]) for k in o.data.loops]; o.matrix_world = M; K_ = 12 if not GAME else 7 if not VR else 4; o['keep'] = 1; o['moves'] = K_
    o['time'] = [float(v) for v in D_['time'][:, :K_].reshape(-1)]; o['start'] = q.uniform(0, 12); o['pace'] = q.uniform(.90, 1.08); o.shape_key_add(name='hang', from_mix=False)
    for k in range(K_): s = o.shape_key_add(name=f'move{k:02d}', from_mix=False); s.slider_min, s.slider_max = -3., 3.; s.data.foreach_set('co', (V + D_['moves'][k][idx] * mr).astype('f4').reshape(-1)); s.value = 0.
    return o
zr = L1 + .94
def rail_free(p, out, along, r=.034, reach=.30):
    """the nearest place on the rail where a ribbon can go round it: nothing stands against the rail there (posts, cloud brackets) and nothing hangs in the way of its tails"""
    p, out, al = Vector(p), Vector(out), Vector(along); up = Vector((0, 0, 1)); hits = lambda a, d, l: any(t.ray_cast(a, d, l)[0] is not None for t, lo, hi in GR.t if all(lo[i] - .7 <= a[i] <= hi[i] + .7 for i in range(3)))
    for k in range(int(reach / .01) + 1):
        for s in ((1, -1) if k else (1,)):
            c = p + al * (.01 * k * s); ok = True
            for x in (-.022, -.011, 0., .011, .022):
                for a in range(12):
                    d = out * math.cos(a * math.tau / 12) + up * math.sin(a * math.tau / 12)
                    if hits(c + al * x + d * (r + .0025), d, .012): ok = False; break
                if not ok: break
                if hits(c + al * x * 1.6 + out * (r + .016), -up, .70): ok = False; break
            if ok: return c
    print('NO FREE PLACE on the rail near', [round(v, 2) for v in p], flush=True); return p
for i, (x, kind) in enumerate(((-3.42, 0), (-2.12, 1), (-1.96, 2), (-.66, 1), (.78, 2), (2.18, 0), (3.55, 1))): ribbon(rail_free((x, YW - GO, zr), (0, -1, 0), (1, 0, 0)), (0, -1, 0), (1, 0, 0), kind, 40 + i)
for i, (s, y, kind) in enumerate(((-1, -.36, 1), (-1, 1.58, 0), (-1, 2.92, 2), (1, -.42, 2), (1, 1.24, 1), (1, 1.40, 0), (1, 2.86, 1))): ribbon(rail_free((s * (XI - GO), y, zr), (-s, 0, 0), (0, -s, 0)), (-s, 0, 0), (0, -s, 0), kind, 60 + i)

# ================================================================================================ burnt-down candles on the frame of the stage and by the stair's foot
def stub(x, y, z, h, seed):
    q = random.Random(seed); r = .011; k = 20 if not GAME else 9 if not VR else 6; prof = [(r * 2.5, 0), (r * 2.3, .0022), (r * 1.7, .0045), (r * 1.18, .0075), (r * 1.02, .012), (r, h * .75), (r * 1.06, h - .003), (r * .98, h), (r * .72, h - .0015), (r * .35, h - .006), (.0008, h - .007)]; o = lathe(prof, OLDWAX, (x, y, z), k * (2 if GAME else 1), 'stub'); ph = q.uniform(0, 6)
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x); g = 1 + (.17 * math.sin(2 * a + ph) + .13 * math.sin(3 * a + 2 * ph) + .08 * math.sin(5 * a)) * max(0, 1 - v.co.z / .008); v.co.x *= g; v.co.y *= g
        if v.co.z > h * .8: v.co.z -= .30 * h * max(0, math.cos(a - ph)) * .6
    if not VR:
        for i in range(3 if not GAME else 1): a = q.uniform(0, 6.28); l = q.uniform(.4, .9) * h; tube([(x + r * math.cos(a), y + r * math.sin(a), z + h * .88 - l * t) for t in (0, .4, .85, 1)], [.0014, .0024, .0026, .0034], OLDWAX, 'stub_run', n=6)
        tube([(x, y, z + h - .009), (x + .0008, y, z + h + .002), (x + .003 * math.cos(ph), y + .003 * math.sin(ph), z + h + .007)], [.0010, .0010, .0008], WICK, 'stub_wick', n=5)
for i, (x, y, h) in enumerate(((-7.22, YF - .235, .034), (-7.15, YF - .205, .019), (-7.06, YF - .240, .047), (6.42, YF - .225, .024), (6.50, YF - .245, .041), (6.57, YF - .205, .015), (6.68, YF - .230, .030), (1.62, YF - .228, .021), (1.70, YF - .210, .037))):
    g = GR.down(x, y, F + .3, F - .05); g and stub(x, y, g[0] - .0004, h, i)

# ================================================================================================ small lost things
def crane(x, y, yaw, size=.066):
    """the folded paper crane: two wings, neck with a bent head, tail; every face is paper with a thickness, creases sharp"""
    P = dict(hump=(0, 0, .40), f=(0, .36, .05), b=(0, -.36, .05), wl=(-1.05, .06, .60), wr=(1.05, .04, .34), bl=(-.13, 0, .0), br=(.13, 0, .0), nl=(-.055, .33, .16), nr=(.055, .33, .16), n1=(0, 1.02, .98), hd=(0, 1.22, .74), hu=(0, 1.00, .86), tl=(-.05, -.33, .16), tr=(.05, -.33, .16), t1=(0, -1.10, .92), k=(0, .42, .03), kt=(0, -.42, .03))
    F_ = [('hump', 'f', 'wl'), ('b', 'hump', 'wl'), ('f', 'hump', 'wr'), ('hump', 'b', 'wr'), ('f', 'bl', 'wl'), ('bl', 'b', 'wl'), ('br', 'f', 'wr'), ('b', 'br', 'wr'), ('f', 'hump', 'nl'), ('hump', 'f', 'nr'), ('nl', 'n1', 'k'), ('k', 'n1', 'nr'), ('nl', 'nr', 'n1'), ('n1', 'hd', 'hu'), ('tl', 'kt', 't1'), ('kt', 'tr', 't1'), ('tr', 'tl', 't1'), ('hump', 'b', 'tl'), ('b', 'hump', 'tr'), ('nl', 'k', 'bl'), ('k', 'nr', 'br'), ('kt', 'tl', 'bl'), ('tr', 'kt', 'br'), ('bl', 'k', 'br'), ('br', 'kt', 'bl')]
    V, G, uv = [], [], []
    for f_ in F_:
        b = len(V); p = [Vector(P[i]) for i in f_]; V += [tuple(v * size) for v in p]; G.append((b, b + 1, b + 2)); e1 = (p[1] - p[0]).normalized(); n = e1.cross(p[2] - p[0]).normalized(); e2 = n.cross(e1); uv += [(.52 + (.45 * ((v - p[0]).dot(e1) * .30 + .33 + .07 * (len(G) % 5))) % .46, (.5 + (v - p[0]).dot(e2) * .30 + .11 * len(G)) % 1.) for v in p]
    o = mesh('paper_crane', V, G, paper('crane_paper')); w = o.data.uv_layers.new(name='uv').data; [setattr(l, 'uv', uv[i]) for i, l in enumerate(w)]
    if not GAME: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .00035
    g = GR.down(x, y, F + .5, F - .02); o.rotation_euler = (0, math.radians(7), yaw); bpy.context.view_layer.update(); lo = min((o.matrix_world @ v.co).z for v in o.data.vertices); o.location = (x, y, g[0] - lo + .0003)
crane(.62, -6.95, 3.35)
def hairpin(x, y, yaw):
    """a brass pin with two prongs, wound with red thread, a silk blossom and three seed pearls at its head. It lies on the boards"""
    g = GR.down(x, y, F + .5, F - .02)[0]; M = Matrix.Translation((x, y, g)) @ Matrix.Rotation(yaw, 4, 'Z'); rr = .0013; e = [tube([(-.004, -.118, rr), (-.0052, -.060, rr), (-.0050, -.012, .0030), (-.0030, .004, .0052), (0, .0085, .0058), (.0030, .004, .0052), (.0050, -.012, .0030), (.0058, -.060, rr), (.0070, -.112, rr)], [.0005, .0012, .0013, .0013, .0013, .0013, .0013, .0012, .0005], PIN, 'pin'), tube([(.0036 * math.cos(1.2 * i), -.002 - .0007 * i, .0040 + .0030 * math.sin(1.2 * i)) for i in range(16)], .0006, mat('pin_thread', (.46, .016, .012), .6), 'pin_thread', smooth=False, n=5)]
    for a, b, c, q in ((-.012, .016, .0044, .0042), (.013, .014, .0036, .0034), (.004, -.006, .0115, .0030)): e.append(lathe([(.0004, -q), (q * .72, -q * .7), (q, 0), (q * .72, q * .7), (.0004, q)], mat('seed_pearl', (.80, .74, .66), .16, 0., 0., 0., 6., .6), (a, b, max(c, q)), 12, 'seed'))
    B = Bloom([('outer', a, .021, .92, i % 3) for i, a in enumerate((90, 162, 234, 306, 18))] + [('inner', a, .012, .8, 3 + i % 2) for i, a in enumerate((54, 126, 198, 270, 342))], 5, flat=.45); V = B.pose(.72); d = bpy.data.meshes.new('pin_bloom'); d.from_pydata((V * 1. + np.array([0, .008, .0075])).tolist(), [], B.F); d.materials.append(silk_petal('silk_rose', 'rose')); w = d.uv_layers.new(name='uv').data; [setattr(w[q.index], 'uv', B.U[q.vertex_index]) for q in d.loops]; d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); o = bpy.data.objects.new('pin_bloom', d); col.objects.link(o); e.append(o)
    bpy.context.view_layer.update(); lo = min((o_.matrix_world @ v.co).z for o_ in e for v in o_.data.vertices); [setattr(o_, 'matrix_world', M @ Matrix.Translation((0, 0, .0002 - lo)) @ o_.matrix_world) for o_ in e]
hairpin(-2.28, -5.30, 2.2)

# ================================================================================================ seventeen paper boats, each with a light
def paper_boat(name, m, L=.15):
    """the boat every child folds: two skins that meet at bow and stern and bulge a little, a flat bottom, a brim turned up outside (three layers), the peak in the middle (two sheets that part at their foot); a stump of candle stands before the peak"""
    a, w, h = L / 2, L * .185, L * .245; V, F_, U, LY, MI = [], [], [], [], []; nu, nv = (18, 5) if not GAME else (6, 2) if not VR else (4, 1); q = random.Random(name)
    wob = lambda x, y, z: Vector((0, 1, 0)) * (.0011 * noise.noise((x * 38, y * 60 + 3, z * 38)) if not GAME else 0.)
    def sheet(P, uv, layer, k=0):      # P[j][i]
        n, m_, b0 = len(P), len(P[0]), len(V)
        for j in range(n):
            for i in range(m_): V.append(tuple(P[j][i] + wob(*P[j][i]))); U.append(uv(j / (n - 1), i / (m_ - 1))); LY.append(layer(j / (n - 1), i / (m_ - 1)) if callable(layer) else layer)
        F_.extend([(b0 + j * m_ + i, b0 + j * m_ + i + 1, b0 + (j + 1) * m_ + i + 1, b0 + (j + 1) * m_ + i) for j in range(n - 1) for i in range(m_ - 1)]); MI.extend([k] * ((n - 1) * (m_ - 1)))
    def side(sd, u, v, out=0.):      # u -1 bow .. 1 stern, v 0 bottom edge .. 1 rim
        e = abs(u); top = Vector((u * a, sd * w * (1 - e ** 1.75), h * (.80 + .46 * e ** 2.3))); foot = Vector((u * a * .50, sd * w * .42 * (1 - e ** 2.2), 0.)); p = foot.lerp(top, v); return p + Vector((0, sd * (.0026 * math.sin(math.pi * v) * (1 - e) + out), 0))
    uu = [-1 + 2 * i / nu for i in range(nu + 1)]; r0, r1 = q.random() * .4, q.random() * .8; tex = lambda x0, x1, y0, y1: (lambda j, i: (.52 + .46 * ((x0 + (x1 - x0) * i + r0) % 1.), (y0 + (y1 - y0) * j + r1) % 1.))
    for sd in (-1, 1):
        P = [[side(sd, u, j / nv) for u in (uu if sd < 0 else uu[::-1])] for j in range(nv + 1)]; sheet(P, tex(0, .52, 0, .22), lambda j, i: .12 + .30 * (abs(2 * i - 1) > .72))
        P = [[side(sd, u, 1.004 - .36 * j * (1 - .42 * abs(u)) / 2, .0007 + .0011 * j / 2) for u in (uu if sd < 0 else uu[::-1])] for j in range(3 if not VR else 2)]; sheet(P, tex(.1, .62, .3, .4), .92)
    sheet([[Vector((x * a * .50, y * w * .42 * (1 - abs(x) ** 2.2), .0002)) for x in uu] for y in (-1, 0, 1)], tex(0, .3, .5, .6), .55)
    for sd in (-1, 1): m2 = 5 if not GAME else 2; P = [[Vector((x * a * .56 * (1 - j / m2), sd * .0034 * (1 - j / m2) * (1 - x * x) + sd * .0002, h * (.16 + 1.92 * j / m2))) for x in ([-1, -.5, 0, .5, 1] if sd < 0 else [1, .5, 0, -.5, -1])] for j in range(m2 + 1)]; sheet(P, tex(.2, .5, .6, .85), .34)
    def turned(prof, k, n):
        b0 = len(V); [(V.append((r * math.cos(math.tau * i / n), -.0092 + r * math.sin(math.tau * i / n), z)), U.append((.9, .5)), LY.append(0.)) for r, z in prof for i in range(n)]; F_.extend([(b0 + j * n + i, b0 + j * n + (i + 1) % n, b0 + (j + 1) * n + (i + 1) % n, b0 + (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]); MI.extend([k] * ((len(prof) - 1) * n))
    n = 14 if not GAME else 6 if not VR else 4; turned([(.0058, .0006), (.0058, .0105), (.0053, .0118), (.0024, .0108), (.0004, .0106)], 1, n); turned([(.0005, .0128), (.0027, .0158), (.0036, .0200), (.0029, .0265), (.0014, .0330), (.0002, .0385)], 2, n)
    d = bpy.data.meshes.new(name); d.from_pydata(V, [], F_); [d.materials.append(x) for x in (m, BWAX, BFLAME)]; d.polygons.foreach_set('material_index', MI); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); d.set_sharp_from_angle(angle=.6); w_ = d.uv_layers.new(name='uv').data; [setattr(w_[l.index], 'uv', U[l.vertex_index]) for l in d.loops]; d.attributes.new('layer', 'FLOAT', 'POINT').data.foreach_set('value', LY); d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', [.5] * len(V))
    if GAME:      # the light levels carry the glow in the points: one unlit material, one draw call a boat
        P = np.array(V); near = 1 / (1 + (np.linalg.norm(P - np.array(AT_), axis=1) / .0215) ** 2.35); t = near * (1 - .7 * np.array(LY)) * .82; st = [(0, (.42, .060, .012)), (.10, (.85, .19, .032)), (.30, (1., .38, .085)), (.75, (1., .62, .24))]; tint = np.array(dict(boat_rose=(1., .46, .50), boat_jade=(.36, .96, .72)).get(name, (1, 1, 1))); k = np.stack([np.interp(t, [q_ for q_, _ in st], [c[i] for _, c in st]) for i in range(3)], -1) * tint * (3.3 * t)[:, None] + .035 * tint; first = {i: m_ for f, m_ in zip(F_, MI) for i in f}
        for i, m_ in first.items(): k[i] = k[i] if m_ == 0 else (.62, .30, .11) if m_ == 1 else (3., 1.6, .5)
        d.attributes.new('glow', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([k, np.ones((len(k), 1))], 1).astype('f4').reshape(-1)); d.materials.clear(); d.materials.append(BLIGHT); d.polygons.foreach_set('material_index', [0] * len(d.polygons))
    o = bpy.data.objects.new(name, d); col.objects.link(o); o['keep'] = 1; return o
def boat_flame():
    s = Shade('boat_flame'); z = s.xyz(s.obj(), 2); return s.set(color=(0, 0, 0), rough=1., spec=0., emit=s.stops(s.span(z, .015, .044, smooth=False), (0., (.9, .30, .10)), (.35, (1., .62, .24)), (1., (1., .36, .06))), power=s.mul(s.glow(), 9.))
BFLAME = boat_flame(); AT_ = (0, -.0092, .024); BWAX = Shade('boat_wax').set(color=(.62, .50, .36), rough=.5, emit=(1., .42, .12), power=.55); 
def boat_light(): s = Shade('boat_light'); c = s.node('Attribute', 'Color', attribute_name='glow'); return s.set(color=(0, 0, 0), rough=1., spec=0., emit=c, power=s.glow())
BLIGHT = boat_light() if GAME else None
PAPERS = dict(plain=paper('boat_paper', power=3.3, at_=AT_), rose=paper('boat_paper_rose', (1., .46, .50), 4.6, AT_), jade=paper('boat_paper_jade', (.36, .96, .72), 4.8, AT_)); PROTO = {}
# x, y (where it swims at second 37 of the film), paper, turned to. The first two swim side by side; five more keep them company (a picture 1.5 m wide holds them: camera (1.05, -21.05, .36) -> (-.12, -19.25, .07), 50 mm); the others have strayed along the steps
SPOTS = [(-.33, -19.27, 'rose', 17), (-.135, -19.345, 'jade', 23), (.40, -19.02, 'plain', -35), (-.80, -19.52, 'plain', 62), (.13, -19.83, 'plain', 104), (.72, -19.60, 'plain', 12), (-.66, -18.80, 'plain', 150)]
SPOTS += [(r * math.cos(math.radians(q)), YT + r * math.sin(math.radians(q)), 'plain', turn) for q, r, turn in ((-99.5, 18.9, 80), (-80.6, 19.4, 100), (-75.8, 18.0, -60), (-72.0, 19.8, 33), (-66.8, 18.2, 75), (-63.0, 20.4, 170), (-58.4, 18.6, -15), (-54.0, 20.9, 120), (-50.4, 18.4, 48), (-44.0, 18.9, -40))]
for i, (x, y, k, turn) in enumerate(SPOTS):
    if k not in PROTO: PROTO[k] = paper_boat(f'boat_{k}', PAPERS[k]); PROTO[k].name = 'proto_' + k
    E = bpy.data.objects.new(f'tra_boat_{i:02d}', None); E.empty_display_size = .1; col.objects.link(E); way, pace = (math.radians(-8.), .0030) if i < 2 else (math.radians(rt.uniform(-40, 24)), rt.uniform(.0016, .0036) if i < 7 else rt.uniform(.003, .010)); x -= 37 * pace * math.cos(way); y -= 37 * pace * math.sin(way); o = bpy.data.objects.new(f'paperboat_{i:02d}', PROTO[k].data); col.objects.link(o); o.parent = E; o.visible_shadow = False; o['keep'] = 1; o.color = (1, 1, 1, 1); s_ = 1. if i < 2 else rt.uniform(.86, 1.08); o.scale = (s_,) * 3
    for q_, v in dict(x=x, y=y, z=-.0065, turn=math.radians(turn), phase=1.3 if i < 2 else rt.uniform(0, 6.28), way=way, pace=pace, light=1. if i < 2 else rt.uniform(.75, 1.1)).items(): E[q_] = v
    if not GAME and i in (0, 5, 11): l = lamp((0, 0, .10), (1., .46, .17), .55, .03, f'boat_light_{i}'); l.data.use_shadow = False; l.data.specular_factor = 0.; l.parent = E; l['full'] = .55
for o in PROTO.values(): bpy.data.objects.remove(o)
if GAME: use('_petals_light'); lighten(TRACES_ON, atlas('traces_atlas', 'traces_atlas'))
import anim_traces as AT; AT.pose(0., lit=1.)
