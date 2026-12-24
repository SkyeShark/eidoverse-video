"""_rooftop.py: what stands on the ridges and hangs from the corners (run by roof.py, which gives HIPS, TIP, Lr, xr, CREST): ridge ends, figures, sleeve heads, bells."""
BD_ = os.path.join(ROOT, 'assets', 'roof', 'out'); SUF = {'film': 'film', 'game': 'game', 'vr': 'vr'}[LEVEL]
def figure(n):
    """a ceramic figure from assets/roof/out/<n>_<level>.npz (points, faces, uv), kept as a part"""
    f = os.path.join(BD_, f'{n}_{SUF}.npz')
    if not os.path.exists(f): return False
    if n not in PARTS: z = np.load(f); F = [tuple(int(i) for i in q if i >= 0) for q in z['f']]; o = solid(n, z['v'], F, z['uv'], M_('BEAST'), 3.2); join([o], n)
    return True
# ---- old plain ridge end until the sculpted one is there
for sx in (-1, 1):
    at_ = Vector((sx * (xr - .02), YR, Z0 + CREST + ARC(xr)))
    if figure('chiwen'): put('chiwen', at_, 0 if sx < 0 else math.pi); continue
    Q = [(.10, -.18), (.16, .10), (.12, .32), (.20, .55), (.17, .80), (.04, 1.0), (-.12, 1.06), (-.24, .98), (-.25, .86), (-.16, .82), (-.13, .90), (-.05, .88), (.0, .76), (-.05, .62), (-.18, .54), (-.24, .46), (-.42, .43), (-.44, .36), (-.30, .34), (-.42, .27), (-.42, .20), (-.24, .16), (-.22, -.18)]; o = smooth_part(slab([(a * sx, b) for a, b in (Q if sx > 0 else Q[::-1])], .20, GLAZEM, 'chiwen'), .035, 4); o.location = at_
ROW = ('rider', 'dragon', 'phoenix', 'lion', 'horse', 'seahorse')
for c_, (fr, bk, hp) in enumerate(HIPS):
    s_ = [0.]; [s_.append(s_[-1] + (b - a).length) for a, b in zip(fr, fr[1:])]; at = lambda q: Vector([float(np.interp(q, s_, [p[i] for p in fr])) for i in range(3)]); out = (fr[0] - fr[-1]); out.z = 0; out.normalize(); ang = math.atan2(out.y, out.x)
    for i, n in enumerate(ROW):
        q = .035 + .305 * i; p = at(q); d = (at(q + .05) - at(q - .05)).normalized(); pitch = math.atan2(-d.z, math.hypot(d.x, d.y))
        if figure(n): put(n, None, matrix=Matrix.Translation(p + up(FT + .105)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(pitch * .8, 4, 'Y'))
    if figure('chuishou'): q = s_[-1] - .112; p = at(q); d = (at(q) - at(q - .1)).normalized(); put('chuishou', None, matrix=Matrix.Translation(p + up(FT + .036 + .036)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(math.atan2(d.z, math.hypot(d.x, d.y)) * .9, 4, 'Y') @ Matrix.Scale(1.18, 4))
    (tp_, hh), dr, sx, sy = TIP[c_]
    if figure('taoshou'): put('taoshou', None, matrix=Matrix.Translation(tp_ + up(hh * .5)) @ Matrix.Rotation(math.atan2(dr.y, dr.x), 4, 'Z'))
# ---- the front end of each hip: two blocks with running scrolls, the upper one shaped like a prow, over them the last tile with its round end; below, on the diagonal, the small tile that closes the corner
def prow(at, st, name):
    """a block along the hip: st = [(place along it, half width, foot, top), ...] from its nose inwards; scrolls on its cheeks"""
    V, F, W = [], [], []; x, y, w, h = SCROLL; u0 = x + 4; L0 = st[0][0]
    for q, hw, z0, z1 in st: p, d = at(q); s_ = Vector((d.y, -d.x, 0)).normalized(); V += [tuple(p + s_ * hw + up(z0)), tuple(p + s_ * hw * 1.05 + up(z1)), tuple(p - s_ * hw * 1.05 + up(z1)), tuple(p - s_ * hw + up(z0))]
    uvs = lambda q, z, z0: guv(u0 + (q - L0) * 1000 * .98, y + h - 2 - (z - z0) * 1000 * min(1., (h - 4) / 1000 / max(1e-6, st[-1][3] - st[-1][2])))
    for i in range(len(st) - 1):
        a, b = 4 * i, 4 * i + 4; (q0, _, l0, h0), (q1, _, l1, h1) = st[i], st[i + 1]; z0 = st[-1][2]; F += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1), (a + 2, a + 3, b + 3, b + 2), (a + 3, a, b, b + 3)]; W += [uvs(q0, l0, z0), uvs(q0, h0, z0), uvs(q1, h1, z0), uvs(q1, l1, z0)] + [guv(x + 10 + 200 * q_, PLAIN[1] + 10 + 40 * e) for q_, e in ((0, 0), (0, 1), (1, 1), (1, 0))] + [uvs(q0, h0, z0), uvs(q0, l0, z0), uvs(q1, l1, z0), uvs(q1, h1, z0)] + [guv(x + 10 + 200 * q_, PLAIN[1] + 10 + 40 * e) for q_, e in ((0, 0), (0, 1), (1, 1), (1, 0))]
    F.append((3, 2, 1, 0)); W += [guv(u0 + 70, y + h - 3), guv(u0 + 70, y + 3), guv(u0 + 190, y + 3), guv(u0 + 190, y + h - 3)]; return solid(name, V, F, W, GLAZEM, .5)
for c_, (fr, bk, hp) in enumerate(HIPS):
    ln = np.r_[0, np.cumsum([(b - a).length for a, b in zip(fr, fr[1:])])]; d0 = (fr[1] - fr[0]).normalized()
    def at(q, fr=fr, ln=ln, d0=d0): p = fr[0] + d0 * q if q < 0 else Vector([float(np.interp(q, ln, [v[i] for v in fr])) for i in range(3)]); d = d0 if q < .05 else (Vector([float(np.interp(q + .05, ln, [v[i] for v in fr])) for i in range(3)]) - Vector([float(np.interp(q - .05, ln, [v[i] for v in fr])) for i in range(3)])).normalized(); return p, d
    prow(at, [(-.055, .100, .070, .118), (.0, .112, .064, .118), (.17, .114, .062, .118), (.345, .114, .062, .118)], 'hipblock'); prow(at, [(-.120, .078, .152, .179), (-.080, .100, .132, .179), (-.02, .118, .118, .179), (.17, .121, .1175, .179), (.345, .121, .1175, .179)], 'hipblock')
    p, d = at(-.168); y_ = Vector(d); x_ = Vector((d.y, -d.x, 0)).normalized(); z_ = x_.cross(y_).normalized(); M = Matrix([[x_[i], y_[i], z_[i], p[i]] for i in range(3)] + [[0, 0, 0, 1]]); L_ = .185 / TL
    put('cover_clean', None, matrix=M @ Matrix.Translation((0, 0, .168)) @ Matrix.Diagonal((1.13, L_, 1.13, 1))); put('endcap1', None, matrix=M @ Matrix.Translation((0, -.002, .1685)) @ Matrix.Diagonal((1.10, 1.1, 1.10, 1)))
    p, d = at(-.150); M.translation = p; put('cover_clean', None, matrix=M @ Matrix.Translation((0, 0, -.008)) @ Matrix.Diagonal((1.05, .20 / TL, 1.05, 1))); put('endcap4', None, matrix=M @ Matrix.Translation((0, 0, -.008)))
# ---- what grows on an old roof: a few tufts of grass and one or two small ferns where dust has gathered
if not VR:
    GR_ = mat('roof_grass', (.085, .115, .030), .75, 0., .45, 0., 40., vary=.35); r_ = random.Random(12)
    def blade(p, a, L, w, bend, V, F, W):
        d = Vector((math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)) * w; i = len(V); k = 4 if not GAME else 2
        for j in range(k + 1): t = j / k; c = p + d * L * bend * t * t + up(L * (t - .35 * bend * t * t)); e = s_ * (1 - t ** 1.6) + s_ * .06; V += [tuple(c - e), tuple(c + e)]
        for j in range(k): F.append((i + 2 * j, i + 2 * j + 1, i + 2 * j + 3, i + 2 * j + 2)); W += [(0, 0), (.01, 0), (.01, .01), (0, .01)]
    def frond(p, a, L, V, F, W):
        d = Vector((math.cos(a), math.sin(a), 0)); sd = Vector((-d.y, d.x, 0)); n = 11 if not GAME else 5; at_ = lambda t: p + d * L * (.25 * t + .75 * t * t) + up(L * (.95 * t - .62 * t * t)); 
        for j in range(n):
            t = (j + .6) / n; c = at_(t); l_ = L * .30 * math.sin(math.pi * min(1, t * .85 + .12)); f_ = (at_(min(1, t + .05)) - at_(t - .05)).normalized()
            for g in (-1, 1): i = len(V); q = c + sd * g * l_ + f_ * l_ * .35 - up(l_ * .18); m = (c + q) / 2; V += [tuple(c), tuple(m + f_ * l_ * .17), tuple(q), tuple(m - f_ * l_ * .13)]; F.append((i, i + 1, i + 2, i + 3)); W += [(0, 0), (.01, 0), (.01, .01), (0, .01)]
        i = len(V); V += [tuple(at_(0) - sd * .0016), tuple(at_(0) + sd * .0016), tuple(at_(.5) + sd * .0014), tuple(at_(1.)), tuple(at_(.5) - sd * .0014)]; F += [(i, i + 1, i + 2, i + 4), (i + 4, i + 2, i + 3)]; W += [(0, 0)] * 7
    for side, u, d, kind, n in ((0, -3.29, 4.98, 'g', 17), (0, -1.645, .32, 'g', 9), (0, 2.82, 5.0, 'f', 6), (3, -1.875, 3.02, 'g', 13), (3, 1.17, .55, 'f', 5), (0, -5.17, 2.10, 'g', 8), (2, 1.41, 4.95, 'g', 15), (1, .47, 4.2, 'f', 6), (1, -2.34, 1.4, 'g', 10), (0, 5.64, 1.05, 'g', 7)):
        nr = round(2 * (hy if side % 2 else hx) / TP); tp = 2 * (hy if side % 2 else hx) / nr; of = (nr % 2) / 2; u = (round(u / tp - of) + of) * tp; p = Vector(S(side, u, d)) + up(.004); V, F, W = [], [], []
        for _ in range(n if not GAME else n // 2 + 1): q = p + Vector((r_.gauss(0, .014), r_.gauss(0, .014), 0)); a = r_.uniform(0, math.tau); frond(p, a, r_.uniform(.09, .17), V, F, W) if kind == 'f' else blade(q, a, r_.uniform(.06, .21), r_.uniform(.0016, .0030), r_.uniform(.1, .8), V, F, W)
        solid('grass', V, F, W, GR_, .5)
# ---- bells: cast bronze, hung on a forged hook under the tip of the upper corner beam. bell_<n> and clapper_<n> swing about their own hanging point (anim_roof.py)
BZ = M_('BRONZE')
def bell(i, p):
    p = Vector(p); keepb = []; n = 72 if not GAME else 16 if not VR else 10
    tube([p + up(.030), p, p + up(-.028), p + Vector((.014, 0, -.045)), p + Vector((.002, 0, -.062)), p + Vector((-.012, 0, -.048))], [.0055, .0055, .005, .005, .005, .003], IRON, 'bellhook')
    z0 = p.z - .056; prof = [(.0785, -.196), (.0815, -.190), (.0800, -.178), (.0735, -.160), (.0690, -.130), (.0665, -.100), (.0640, -.072), (.0600, -.052), (.0500, -.036), (.0360, -.028), (.0200, -.024), (.0120, -.022)]; m = len(prof); V, F = [], []; lob = lambda a: .5 + .5 * math.cos(6 * a)
    for r, z in prof: V += [(r * (1 + .02 * lob(a) * max(0, (-z - .12) / .07)) * math.cos(a), r * (1 + .02 * lob(a) * max(0, (-z - .12) / .07)) * math.sin(a), z + (.017 * lob(a) if z < -.17 else 0.)) for a in [math.tau * k / n for k in range(n)]]
    inn = [(.0745, -.194), (.066, -.150), (.060, -.080), (.045, -.045), (.002, -.034)]
    for r, z in inn: V += [(r * math.cos(a), r * math.sin(a), z + (.017 * lob(a) if z < -.17 else 0.)) for a in [math.tau * k / n for k in range(n)]]
    rows = list(range(m)); q = lambda a, b, fl: F.extend([(a * n + k, a * n + (k + 1) % n, b * n + (k + 1) % n, b * n + k)[::-1 if fl else 1] for k in range(n)]); [q(j, j + 1, False) for j in range(m - 1)]; q(m, 0, False); [q(j, j + 1, True) for j in range(m, m + len(inn) - 1)]; F.append(tuple((m - 1) * n + k for k in range(n)))
    o = mesh(f'bell_{i}', V, F, BZ, True); o.data.set_sharp_from_angle(angle=.7); w = o.data.uv_layers.new(name='uv').data
    for l_ in o.data.loops: c = o.data.vertices[l_.vertex_index].co; w[l_.index].uv = (math.atan2(c.y, c.x) * .08, c.z)
    o.location = (p.x, p.y, z0); keep(o); K_ = [o]
    if not VR:
        for z, r, t in ((-.058, .0620, .0022), (-.105, .0672, .0022), (-.112, .0677, .0014), (-.158, .0733, .0024)): e = tube([(r * math.cos(a), r * math.sin(a), z) for a in [math.tau * k / (n if not GAME else 16) for k in range(n if not GAME else 16)]], t, BZ, 'bellband', True, n=8); e.parent = o
        for k in range(12 if not GAME else 0): a = math.tau * (k + .5) / 12; e = lathe([(.0052, 0), (.0046, .002), (.003, .0036), (.0004, .0042)], BZ, (.0650 * math.cos(a), .0650 * math.sin(a), -.082), 10, 'stud'); e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = Vector((math.cos(a), math.sin(a), .08)).to_track_quat('Z', 'Y'); e.parent = o
    e = tube([(.011 * math.cos(a), 0, -.020 + .016 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]], .0042, BZ, 'bellloop', smooth=False); e.parent = o
    # the clapper: a rod with a cross that strikes, below it the fish that catches the wind
    c = tube([(0, 0, -.034), (0, 0, -.12), (0, 0, -.205)], .0022, IRON, f'clapper_{i}', smooth=False); c.location = (p.x, p.y, z0); keep(c)
    for a in (0, math.pi / 2): e = box((0, 0, -.165), (.104, .010, .006), BZ, 'cross', a, w=.0015); e.parent = c
    fish = [(0., 0.), (.018, -.006), (.036, -.022), (.046, -.045), (.040, -.070), (.024, -.090), (.010, -.102), (.020, -.118), (.040, -.140), (.014, -.134), (0., -.126), (-.014, -.134), (-.040, -.140), (-.020, -.118), (-.010, -.102), (-.024, -.090), (-.040, -.070), (-.046, -.045), (-.036, -.022), (-.018, -.006)]
    if not GAME:      # a cast fish: smooth outline, gill, eye, side line, rays in its tail
        n_ = len(fish); W_ = [fish[q % n_] for q in range(-1, n_ + 2)]; b_ = bent([(x, 0, z) for x, z in W_], .001, 5)[0]; fish = [(q.x, q.z) for q in b_[5:-6]]; fs = []
        for g in (1, -1): T_ = lambda P, r: fs.append(tube([(x, g * .0022, z) for x, z in P], r, BZ, 'fishline')); T_([(-.022, -.030), (-.008, -.036), (.006, -.036), (.022, -.030)], .0011); T_([(0, -.040), (.003, -.065), (0, -.098)], .0009); [T_([(q * .3, -.112), (q, -.133)], .0008) for q in (-.022, -.011, .011, .022)]; [T_([(q, -.052 - .4 * abs(q)), (q * .8, -.070 - .4 * abs(q))], .0007) for q in (-.028, -.016, .016, .028)]
        for g in (1, -1): q = tube([(.012 + .0045 * math.cos(a), g * .0022, -.020 + .0045 * math.sin(a)) for a in [math.tau * k / 14 for k in range(14)]], .0011, BZ, 'fisheye', True, n=6); fs.append(q)
        for q in fs: q.location = (0, 0, -.203); q.rotation_euler.z = .6; q.parent = c
    e = smooth_part(slab(fish[::-1], .0036, BZ, 'fish'), .0010, 1); e.location = (0, 0, -.203); e.rotation_euler.z = .6; e.parent = c
def weld(o):
    """bell and bands, or clapper, cross and fish, become one mesh with the same hanging point (light levels: one draw call each)"""
    import bmesh; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); kids = list(o.children)
    for q in [o] + kids: me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); q is o or me.transform(q.matrix_basis); bm.from_mesh(me); bpy.data.meshes.remove(me)
    d = bpy.data.meshes.new(o.name); [setattr(f, 'material_index', 0) or setattr(f, 'smooth', True) for f in bm.faces]; bm.to_mesh(d); bm.free(); d.materials.append(BZ); d.set_sharp_from_angle(angle=.7); o.modifiers.clear(); o.data = d; [bpy.data.objects.remove(q) for q in kids]
for c_, ((tp_, hh), dr, sx, sy) in TIP.items(): bell(c_, tp_ - dr * .13 + up(-.012))
if GAME:
    swing = [o for o in col.objects if o.name.startswith(('bell_', 'clapper_')) and not o.parent]; [weld(o) for o in swing]
