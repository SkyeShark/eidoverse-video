"""boat.py: the old lake sampan the cherry grows from. Flat bottom, three broad planks a side, blunt bow, the stern swept up into two horns; decks fore and aft, the boards of the waist taken out and earth laid in. Grey tung-oiled wood, seams stopped with lime putty, iron clamps, slime at the waterline.
Everything is made in the boat's own frame (_hull.py: x to the bow, y to port, z up from the water) and hangs on the empty 'boat_afloat', so that anim_cherry.pose() can rock it. The mooring line ('boat_line') has four shapes: its end moved along x, y, z by 10 cm, and slack."""
use('_hull')
AUDIT = any('audit.py' in a for a in sys.argv); N1 = lambda f, g, v: v if VR else g if GAME else f
AFLOAT = Matrix.Translation(Vector(BOAT_AT)) @ Matrix.Rotation(BOAT_TURN, 4, 'Z') @ Matrix.Rotation(math.radians(LIST), 4, 'X') @ Matrix.Rotation(math.radians(TRIM), 4, 'Y'); B_ = []; q_ = random.Random(41)
def E(o): B_.extend(o if isinstance(o, list) else [o]); return o
# ------------------------------------------------------------------------------------------------ what it is made of
def _wood():
    s = Shade('old_boat'); u = s.uv(); p = lambda k, d: s.image(os.path.join(PG, f"sampan_{'1k_' if VR else '2k_' if GAME else ''}{k}.png"), u, d); c, o = p('colour', False), p('orm', True); q = s.obj(); n1, n2 = s.noise(3.1, q, 6.), s.noise(26., q, 4.); up = s.xyz(s.nrm(), 2); z = s.add(s.xyz(q, 2), s.add(s.mul(s.sub(n1, .5), .085), s.mul(s.sub(n2, .5), .030)))
    if GAME:      # the light levels read one page, already graded; how deep a point lies comes with the points ('deep', nought where there is none: dry)
        z = s.add(s.sub(.22, s.mul(s.node('Attribute', 'Fac', attribute_name='deep'), .34)), s.mul(s.sub(n2, .5), .045)); wet = s.span(z, .035, .092, 1., 0.); slime = s.mul(s.span(z, .004, .066, 1., 0.), s.span(n2, .28, .55, .55, 1.)); c = s.mix(1., c, s.span(s.tone(), 0., 1., .80, 1.14, smooth=False), 'MULTIPLY'); c = s.mix(1., c, s.span(s.rgb(o, 0), 0., 1., .35, 1.), 'MULTIPLY'); c = s.mix(wet, c, s.mix(1., c, (.42, .41, .38), 'MULTIPLY')); c = s.mix(slime, c, s.mix(s.span(n2, .4, .7), (.010, .017, .006), (.034, .050, .014))); return s.set(color=c, rough=s.lerp(s.max(wet, slime), s.rgb(o, 1), .25), spec=.42, normal=s.relief(p('normal', True), 1.15))
    c = s.node('HueSaturation', ins={'Saturation': .82, 'Value': 1.80, 'Color': c}); c = s.mix(1., c, s.span(s.tone(), 0., 1., .76, 1.14, smooth=False), 'MULTIPLY'); c = s.mix(1., c, s.span(n1, .25, .75, .82, 1.14), 'MULTIPLY'); c = s.mix(s.mul(s.span(up, .5, .95), .22), c, s.mix(1., c, (1.18, 1.22, 1.26), 'MULTIPLY')); tide = s.mul(s.span(z, .070, .100), s.span(z, .110, .155, 1., 0.)); c = s.mix(s.mul(tide, .34), c, (.215, .215, .165)); wet = s.span(z, .035, .092, 1., 0.); c = s.mix(wet, c, s.mix(1., c, (.42, .41, .38), 'MULTIPLY'))
    slime = s.mul(s.span(z, .004, .066, 1., 0.), s.span(n2, .28, .55, .55, 1.)); c = s.mix(slime, c, s.mix(s.span(n2, .4, .7), (.010, .017, .006), (.034, .050, .014))); c = s.mix(1., c, s.span(s.rgb(o, 0), 0., 1., .35, 1.), 'MULTIPLY'); return s.set(color=c, rough=s.lerp(s.max(wet, slime), s.rgb(o, 1), s.span(n2, .3, .7, .16, .34)), spec=.42, normal=s.relief(p('normal', True), 1.15))
def _earth():
    """moss over dark soil: cushions, a nap, wet hollows"""
    s = Shade('boat_earth'); q = s.obj(); a = s.noise(2.6, q, 6.); f = s.noise(150., q, 3.); cush = s.node('TexVoronoi', 'Distance', ins={'Vector': s.node('VectorMath', ins={0: q, 1: s.node('VectorMath', ins={0: s.node('TexNoise', 'Color', ins={'Vector': q, 'Scale': 9.}), 'Scale': .10}, operation='SCALE')}, operation='ADD'), 'Scale': 17.}, feature='SMOOTH_F1'); k = s.span(s.add(a, s.mul(s.sub(f, .5), .10)), .36, .47); m = s.mix(s.span(f, .3, .72), (.020, .040, .009), (.115, .165, .036)); m = s.mix(s.span(s.noise(7., q, 4.), .45, .7), m, s.mix(1., m, (1.7, 1.35, .9), 'MULTIPLY')); m = s.mix(1., m, s.span(cush, .02, .55, 1.15, .42), 'MULTIPLY'); d = s.mix(s.span(s.noise(60., q, 5.), .3, .7), (.012, .008, .005), (.046, .030, .019)); h = s.lerp(k, s.mul(s.noise(45., q, 6.), .4), s.add(s.sub(.9, cush), s.mul(f, .22))); return s.set(color=s.mix(k, d, m), rough=s.lerp(k, .62, .95), spec=.25, normal=s.bump(h, .030, strength=.9))
def _hemp():
    """three strands laid round each other"""
    s = Shade('boat_rope'); u = s.uv(); a, b = s.xyz(u, 0), s.xyz(u, 1); w = s.math('SINE', s.add(s.mul(a, 210.), s.mul(b, 272.))); f = s.noise(900., s.obj(), 3.); return s.set(color=s.mix(1., s.mix(s.span(f, .3, .7), (.105, .080, .052), (.27, .225, .160)), s.span(w, -1., .3, .50, 1.), 'MULTIPLY'), rough=.92, spec=.15, normal=s.bump(s.add(s.mul(w, .5), s.mul(f, .25)), .004))
OLD = _wood(); EARTH_ = _earth(); HEMP = _hemp(); PUTTY = mat('boat_putty', (.24, .215, .175), .9, 0., .3, .3, 30.)
_r = Shade('old_iron'); _x = _r.noise(34., _r.obj(), 7.); OIRON = _r.set(color=_r.mix(_r.span(_x, .30, .75), (.030, .026, .024), (.082, .040, .024)), rough=_r.span(_x, .35, .65, .55, .82), metal=.35, normal=_r.bump(_x, .003, strength=.6))
# ------------------------------------------------------------------------------------------------ how it is made
def sheet(L, t, row, out, m=OLD, name='plank', w=.0035, u0=None):
    """a plank from lines that run along its grain (every line the same number of points), t thick behind them; row = which plank of the page"""
    L = np.array([[tuple(p) for p in l] for l in L], float); k, n = L.shape[:2]; d0 = L[0, -1] - L[0, 0]; d0 = d0 / np.linalg.norm(d0); du = np.gradient(L, axis=1); dv = np.gradient(L, axis=0); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9); fl = float((N * np.asarray(out)).sum()) < 0; N = -N if fl else N; V = np.concatenate([L.reshape(-1, 3), (L - N * t).reshape(-1, 3)]); a = lambda i, j, b=0: b * k * n + i * n + j; F = []
    for i in range(k - 1):
        for j in range(n - 1): F += [(a(i, j), a(i, j + 1), a(i + 1, j + 1), a(i + 1, j)), (a(i, j, 1), a(i + 1, j, 1), a(i + 1, j + 1, 1), a(i, j + 1, 1))]
    for j in range(n - 1): F += [(a(0, j + 1), a(0, j), a(0, j, 1), a(0, j + 1, 1)), (a(k - 1, j), a(k - 1, j + 1), a(k - 1, j + 1, 1), a(k - 1, j, 1))]
    for i in range(k - 1): F += [(a(i, 0), a(i + 1, 0), a(i + 1, 0, 1), a(i, 0, 1)), (a(i + 1, n - 1), a(i, n - 1), a(i, n - 1, 1), a(i + 1, n - 1, 1))]
    o = mesh(name, V, [f[::-1] if fl else f for f in F], m); s = np.concatenate([np.zeros((k, 1)), np.cumsum(np.linalg.norm(np.diff(L, axis=1), axis=-1), 1)], 1) + ((L[:, 0] - L[0, 0]) @ d0)[:, None]; dw = np.diff(L, axis=0); tg = du[:-1] / np.maximum(np.linalg.norm(du[:-1], axis=-1, keepdims=True), 1e-9); dw = dw - tg * (dw * tg).sum(-1, keepdims=True); c = np.concatenate([np.zeros((1, n)), np.cumsum(np.linalg.norm(dw, axis=-1), 0)], 0); B = c[-1].max(); c = c / max(B, 1e-9) * min(B, .296); off = 2 if B > .16 else 2 + q_.uniform(0, 294 - min(B, .29) * 1000); u0 = q_.random() if u0 is None else u0; uv = np.stack([u0 + s / 2.4, 1 - (300 * row + off + c * 1000) / 1200], -1).reshape(-1, 2); uv = np.concatenate([uv, uv + [0, -t / 1.2 * .5]]); W = o.data.uv_layers.new(name='uv').data
    for l in o.data.loops: W[l.index].uv = uv[l.vertex_index]
    return bev(o, w, 2, .7) if w and not VR else o
def row(o, r):
    """moves a squared or round timber's picture to one plank of the page"""
    for d in o.data.uv_layers['uv'].data: v = 1 - d.uv[1]; d.uv[1] = 1 - ((v * 4 % 1) * .92 + .04 + r) / 4
    return o
deck_aft = lambda x: .298 + .165 * (AFT - x); deck_fore = lambda x: sheer(x) - .034
line = lambda f, a, b, n: [f(a + (b - a) * i / (n - 1)) for i in range(n)]; mir = lambda P, s: [(p[0], s * p[1], p[2]) for p in P]
XB = lambda t: 2.64 + .36 * t; XS = lambda t: -2.47 - .27 * t                                # where the bow and the stern cut the planks off
T_ = (0., .335, .67, 1.); ns = N1(40, 16, 9)
for sd in (-1, 1):
    for k in range(3):      # the three broad planks; the uppermost runs on into the horn
        L = []
        for t in ((T_[k] + .004, (T_[k] + T_[k + 1]) / 2, T_[k + 1] - .004) if not VR else (T_[k], T_[k + 1])): x0 = XS(t) - .035 if k < 2 else -2.80 - .50 * ((t - .67) / .33) ** .8; L.append(mir(line(lambda x: side(x, t), x0, XB(t) + .02, ns), sd))
        E(sheet(L, .032, (0, 1, 0)[k] if sd < 0 else (1, 0, 1)[k], (0, sd, -.1), name='side_plank', w=.004))
    if not VR: [E(sheet([mir(line(lambda x: side(x, t + e, -.004), XS(t) + .03, XB(t) - .02, ns), sd) for e in (-.014, .014)], .010, 0, (0, sd, 0), PUTTY, 'caulking', 0)) for t in T_[1:3]]
    x0, x1 = -3.27, 3.11; cap = lambda e, z: mir(line(lambda x: (x, side(x, 1.)[1] + e, sheer(x) + z), x0, x1, ns), sd); E(sheet([cap(.036, .021), cap(-.008, .025), cap(-.052, .022)] if not VR else [cap(.036, .023), cap(-.052, .023)], .023, 3, (0, 0, 1), name='rail_cap', w=.006)); W_ = tube(mir(line(lambda x: side(x, 1 - .030 / (sheer(x) - keel(x)), .008), -3.10, 2.985, ns), sd), .029, OLD, 'wale', smooth=False, n=N1(12, 12, 9)); E(row(W_, 3))
    if not VR:
        for a, b, f, dz in ((AFT - .015, -2.50, deck_aft, .0275), (FORE + .015, 2.68, deck_fore, .0275)): E(sheet([mir(line(lambda x: (x, inner(x, f(x) - dz) + e, f(x) - dz), a, b, 10), sd) for e in (.004, -.034)], .032, 3, (0, 0, 1), name='riser', w=.003))
for k in range(4): E(sheet([line(lambda x: (x, foot(x) * (-1 + (k + e) / 2.), keel(x) + .001), -2.46, 2.61, N1(18, 12, 7)) for e in (.006, .994)], .034, 3, (0, 0, -1), name='bottom_plank', w=0))
def across(f, a, b, n=5): return [f(a + (b - a) * i / (n - 1)) for i in range(n)]
for t0, t1, r in ((-.075, .50, 3), (.507, .955, 0)): E(sheet([across(lambda y: (XB(t) - .004 - .010 * (y / .3) ** 2, y, side(XB(t), t)[2]), -(side(XB(t), t)[1] - .031), side(XB(t), t)[1] - .031) for t in (t0, t1)], .036, r, (1, 0, -.6), name='bow_board', w=.004))
for t0, t1, r in ((.02, .33, 3), (.337, .65, 1), (.657, .955, 0)): E(sheet([across(lambda y: (XS(t) + .004, y, side(XS(t), t)[2]), -(side(XS(t), t)[1] - .031), side(XS(t), t)[1] - .031) for t in (t0, t1)], .036, r, (-1, 0, -.5), name='stern_board', w=.004))
for x, s in ((AFT, 1), (FORE, -1)):
    Z = [keel(x) + .002, -.10, .06, sheer(x) - .062 if x > 0 else deck_aft(x) - .030]; [E(sheet([across(lambda y: (x, y, z), -inner(x, z) + .002, inner(x, z) - .002, 4) for z in Z[a:b]], .030, r, (s, 0, 0), name='bulkhead', w=.003)) for a, b, r in ((0, 2, 3), (1, 4, 1))]
def cross(x, top, w=.095, h=.072, r=3, let=.004):
    zc = top - h / 2; hy = inner(x, zc) + let; return E(sheet([[(x + e, -hy, top), (x + e, 0, top + .006), (x + e, hy, top)] for e in (-w / 2, w / 2)], h, r, (0, 0, 1), name='cross_beam', w=.008))
cross(BEAM, sheer(BEAM) - .006, .100, .078); cross(AFT - .045, sheer(AFT) + .001, .092, .075); cross(FORE + .045, sheer(FORE) - .060, .092, .070); cross(2.10, sheer(2.10) - .060, .085, .060)
# decks: boards across, each its own width; the fore deck is crowned a little so that the rain runs off
def deck(a, b, f, crown, r=2):
    x = a; i = 0
    while x < b - .06:
        w = min(q_.uniform(.135, .195), b - x); w = b - x if b - x - w < .07 else w; h0, h1 = (inner(q, f(q)) - .006 - q_.uniform(0, .010) for q in (x + .002, x + w - .003)); dz = q_.uniform(-.0015, .003); tw = q_.uniform(-.002, .002); n = N1(5, 3, 2); E(sheet([[(xx + q_.uniform(-.0012, .0012), h * (2 * j / (n - 1) - 1), f(xx) + dz + tw * (2 * j / (n - 1) - 1) + crown * (1 - (2 * j / (n - 1) - 1) ** 2)) for j in range(n)] for xx, h in ((x + .002, h0), (x + w - .003, h1))], .026, r, (0, 0, 1), name='deck_board', w=.004, u0=.013 + .5 * (i % 2))); x += w; i += 1
deck(FORE - .03, 2.735, deck_fore, .010); deck(-2.545, AFT - .10, deck_aft, 0.)
E(sheet([[(2.80 + e, y, sheer(2.80) + .004) for y in (-side(2.80, 1.)[1] + .03, 0, side(2.80, 1.)[1] - .03)] for e in (-.05, .06)], .066, 3, (0, 0, 1), name='bow_beam', w=.009)); zs_ = .835; E(sheet([[(-2.765 + e, y, zs_) for y in (-.545, 0, .545)] for e in (-.048, .048)], .080, 3, (0, 0, 1), name='stern_beam', w=.009)); E(lathe([(.012, -.05), (.012, .055), (.019, .062), (.020, .078), (.010, .088)], OIRON, (-2.765, -.12, zs_), 14, 'oar_pin'))
# iron: clamps over the seams, straps round the corners
def strap(P, n, w, t, name='strap'):
    """a forged band along P, lying on a surface with the normal n; two nails hold it"""
    P = [Vector(p) for p in P]; n = Vector(n).normalized(); L = [[p + d * e + n * t for p in P] for e in (-w / 2, w / 2) for d in [(P[-1] - P[0]).normalized().cross(n)]]
    if name == 'strap' and not GAME:
        for p in (P[0].lerp(P[-1], .16), P[0].lerp(P[-1], .84)): o = E(lathe([(.0001, .0042), (.0045, .0036), (.0068, .0014), (.0072, -.002)], OIRON, p + n * t, 9, 'strap_nail')); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    return E(sheet(L, t + .003, 0, n, OIRON, name, .0012 if not GAME else 0))
if not VR:
    for sd in (-1, 1):
        for t in T_[1:3]:
            x = -2.25 + q_.uniform(0, .2)
            while x < 2.45:
                h = .036 / (sheer(x) - keel(x)); lean = q_.uniform(-.014, .014); P = [side(x + lean * s_, t + h * s_) for s_ in (-1, 0, 1)]; nn = Vector(side(x, t, .01)) - Vector(side(x, t)); strap(mir(P, sd), (nn.x, sd * nn.y, nn.z), .011, .0035, 'clamp'); x += q_.uniform(.30, .52) * N1(1, 2, 3)
        for t in (.20, .80): a = Vector(side(XB(t) - .16, t)); b = Vector(side(XB(t) + .018, t)); nn = Vector(side(2.6, t, .01)) - Vector(side(2.6, t)); strap(mir([a, (a + b) / 2, b], sd), (nn.x, sd * nn.y, nn.z), .034, .003)
        for x in (AFT - .10, -2.42): strap(mir([side(x, .72), side(x, .80), side(x, .885)], sd), (0, sd, -.25), .032, .003)
# the long oar lies along the port side, its blade out over the stern
OA, OB = Vector((1.82, .43, deck_fore(1.82) + .040)), Vector((-2.765, .27, zs_ + .032)); od = (OB - OA).normalized(); ol = (OB - OA).length; E(row(tube([OA + od * (ol * s_) + Vector((0, 0, .010 * math.sin(math.pi * s_))) for s_ in (0, .02, .3, .6, .9, 1.06, 1.12)], [.021, .027, .030, .033, .032, .026, .016], OLD, 'oar_loom', smooth=False, n=N1(12, 10, 9)), 3)); on = (Vector((.0, .35, 1.)) - od * od.dot(Vector((.0, .35, 1.)))).normalized(); oy = on.cross(od)
E(sheet([[OA + od * s_ + oy * (w_ * e) + on * .0355 for s_, w_ in ((ol - .62, .026), (ol - .3, .036), (ol + .05, .062), (ol + .45, .078), (ol + .85, .080), (ol + 1.05, .070), (ol + 1.10, .050))] for e in (-1, 1)], .020, 3, on, name='oar_blade', w=.004))
def helix(c, ax, r, turns, pitch, n=14):
    ax = Vector(ax).normalized(); a = ax.orthogonal().normalized(); b = ax.cross(a); m_ = max(3, int(turns * n)); return [Vector(c) + (a * math.cos(math.tau * i / n) + b * math.sin(math.tau * i / n)) * r + ax * (pitch * i / n) for i in range(m_ + 1)]
if not VR: [E(tube([p + on * .012 for p in helix(OA + od * s_, od, .046, 3.6, .010, N1(14, 8, 6))], .0042, HEMP, 'lashing', smooth=False, n=N1(6, 6, 6))) for s_ in (ol - .50, ol - .16)]
# the post, the mooring line, the coil
PO = Vector((2.36, .15, 0)); zd = deck_fore(2.36) + .008; E(row(lathe([(.044, -.055), (.045, .12), (.042, .19), (.047, .205), (.047, .228), (.036, .242), (.001, .246)], OLD, PO + Vector((0, 0, zd)), 20, 'post'), 3)); R_ = .0105; KNOT = Vector((2.80, .10, sheer(2.80) + .004 + R_))
E(tube([p + Vector((0, 0, zd + .062)) for p in helix(PO, (0, 0, 1), .045 + R_ * .9, 2.75, .0215, N1(16, 9, 6))] + [PO + Vector((.10, .038, zd + .122)), PO + Vector((.26, .012, zd + .110)), KNOT + Vector((-.06, .004, .001)), KNOT, KNOT + Vector((.06, -.002, 0))], R_, HEMP, 'rope_on_post', smooth=False, n=N1(8, 8, 9)))
co = Vector((1.98, -.24, deck_fore(1.98) + .008)); P = []; nt = N1(20, 12, 9)
for j in range(7 * nt):
    k, a = j / nt, math.tau * j / nt; lay = int(k); r = (.182, .166, .180, .160, .176, .150, .128)[lay] + .006 * math.sin(2 * a + lay * 2.1) + .004 * math.sin(3 * a + lay); z = (0, 0, 1, 1, 2, 0, 0)[lay] * .0185 + R_; r -= (.0, .021, .004, .024, .010, .044, .046)[lay] * .55; P.append(co + Vector((r * math.cos(a) + .006 * math.sin(lay * 1.7), r * math.sin(a), z + .002 * math.sin(4 * a + lay) + .010 * (1 - (r / .182) ** 2) * 0)))
E(tube(P + [co + Vector((.17, .06, .012)), co + Vector((.27, .17, R_)), co + Vector((.32, .30, R_ + .001)), PO + Vector((-.05, -.052, zd + .022)), PO + Vector((.0, -.055, zd + .052))], R_, HEMP, 'rope_coil', smooth=False, n=N1(8, 8, 9)))
# a glazed jar stands by the rail, its mouth tied over with red cloth: from the wedding, nobody has opened it
JX, JY = 1.60, -.36; jz = deck_fore(JX) + .009 * (1 - (JY / inner(JX, deck_fore(JX))) ** 2); tilt = Matrix.Translation(Vector((JX, JY, jz - .003))) @ Matrix.Rotation(-math.atan((deck_fore(JX + .05) - deck_fore(JX - .05)) / .1), 4, 'Y')
def onto(o): o.matrix_world = tilt @ o.matrix_basis; return E(o)
JAR = [(.0585, 0), (.062, .004), (.066, .020), (.088, .062), (.108, .112), (.116, .158), (.112, .200), (.094, .236), (.070, .258), (.060, .268), (.058, .280), (.066, .288), (.068, .296), (.060, .300)]; onto(lathe(JAR, OIRON, (0, 0, 0), 40, 'jar'))
a_ = [math.tau * i / N1(48, 20, 10) for i in range(N1(48, 20, 10))]; fold = lambda a, k: 1 + k * (.24 * math.sin(6 * a + .6) + .13 * math.sin(10 * a + 1.) + .10 * math.sin(4 * a)); rings_ = [(.004, .307, 0), (.040, .3065, .01), (.066, .302, .02), (.0735, .292, .03), (.0700, .281, .05), (.0660, .272, .02), (.074, .262, .16), (.086, .248, .24), (.093, .236, .30)]; rings_ = [rings_[i] for i in (0, 2, 3, 5, 6, 8)] if VR else rings_; nn_ = len(a_); v = []
for r, z, k in rings_:      # the cloth lies on the shoulder of the jar, never in it
    for a in a_: z_ = z - .110 * k * k * (1 + math.cos(4 * a + .8)) + .006 * k * math.sin(5 * a); r_ = r * fold(a, k); r_ = max(r_, float(np.interp(z_, [q[1] for q in JAR], [q[0] for q in JAR])) + N1(.0022, .003, .0045) + .004 * k * (1 + math.sin(6 * a + .6))) if k > .02 else r_; v.append((r_ * math.cos(a), r_ * math.sin(a), z_))
o = mesh('jar_cloth', v, [(i * nn_ + j, i * nn_ + (j + 1) % nn_, (i + 1) * nn_ + (j + 1) % nn_, (i + 1) * nn_ + j)[::-1] for i in range(len(rings_) - 1) for j in range(nn_)], RIBCORD, True); o.data.uv_layers.new(name='uv'); onto(o)
if not VR: onto(tube([(.0685 * math.cos(math.tau * i / 26), .0685 * math.sin(math.tau * i / 26), .2725 + .0015 * math.sin(math.tau * i / 26)) for i in range(26)], .0026, HEMP, 'jar_string', True, n=6)); onto(tube([(.069, 0, .2725), (.080, .006, .266), (.090, .016, .250), (.097, .020, .228), (.101, .026, .206)], .0024, HEMP, 'jar_string', n=6)); onto(tube([(.069, .004, .2725), (.081, -.008, .264), (.092, -.016, .246), (.103, -.017, .220)], .0024, HEMP, 'jar_string', n=6))
# an iron crook at the bow; from it hangs the lantern that lights the blossom
LC = Vector((2.02, -1.24, 1.22)); lk = .40; zf = LC.z - .53 * lk; cx, cy = 2.50, -.486; cz = deck_fore(2.50) + .004; E(tube([(cx, cy, cz), (cx, cy, .62), (cx + .012, cy - .02, 1.00), (cx + .010, cy - .08, 1.36), (cx - .08, cy - .26, 1.61), (cx - .24, cy - .50, 1.69), (cx - .39, cy - .67, 1.635), (LC.x + .020, LC.y + .028, 1.545), (LC.x, LC.y, 1.512), (LC.x - .012, LC.y - .020, 1.530)], [.0130, .0130, .0125, .0115, .0100, .0088, .0076, .006, .005, .0042], OIRON, 'crook', smooth=True, n=10)); E(lathe([(.034, 0), (.034, .006), (.022, .012), (.018, .030), (.0135, .034)], OIRON, (cx, cy, cz - .002), 16, 'crook_foot')); E(tube([(cx + .016 * math.cos(a), cy + .016 * math.sin(a), sheer(2.50) + .012) for a in [math.tau * i / 14 for i in range(14)]], .0045, OIRON, 'crook_ring', True, n=6)); E(tube([LC + Vector((0, 0, .291)), LC + Vector((0, 0, .27)), LC + Vector((0, 0, .226))], .003, RIBCORD, 'cord', smooth=False))
try: use('_fire'); LAMP_ = lantern((LC.x, LC.y, zf), lk, 100, 'boat', (1, .43, .17), hangs=True)      # silk, brass neck and foot, fringe, its light: the lantern of all the others too
except Exception as e_: print('BOAT: the plain lantern instead,', repr(e_)[:160], flush=True); LAMP_ = list(silk_lantern((LC.x, LC.y, zf), lk, 100, 'boat', (1, .43, .17)))
# earth and moss in the waist, sedge at its edge, petals that have come down
nx, ny = N1((60, 28), (22, 12), (10, 6)); X_ = [AFT + .002 + (FORE - AFT - .004) * i / nx for i in range(nx + 1)]; v = []
for x in X_:
    h = inner(x, .15) + .006
    for j in range(ny + 1): y = -h + 2 * h * j / ny; v.append((x, y, earth(x, y) + .010 * noise.fractal(Vector((x * 5, y * 5, 3.)), 1, 2, 4)))
o = mesh('earth', v, [(i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1) for i in range(nx) for j in range(ny)], EARTH_, True); w = o.data.uv_layers.new(name='uv').data; [setattr(w[l.index], 'uv', (v[l.vertex_index][0], v[l.vertex_index][1])) for l in o.data.loops]; E(o)
SEDGE = mat('sedge', (.050, .082, .022), .6, 0., .4, 0., 40., vary=.4)
if not VR:
    for x, y, k, hh in ((-1.22, -.60, 20, .20), (-.98, .66, 15, .22), (1.16, -.62, 18, .17), (1.24, .46, 13, .21), (.74, .72, 11, .14), (-.36, -.74, 9, .12)):
        v, f = [], []
        for i in range(k if not GAME else k // 2):
            a, l, th = q_.uniform(0, 6.28), hh * q_.uniform(.55, 1.15), q_.uniform(.15, .9); b0 = Vector((x + q_.gauss(0, .025), y + q_.gauss(0, .016), earth(x, y) - .004)); d = Vector((math.cos(a), math.sin(a), 0)); s_ = Vector((-d.y, d.x, 0)) * .0022; n0 = len(v)
            for t in (0, .4, .75): p = b0 + d * (l * th * t * t) + Vector((0, 0, l * t * (1 - .35 * th * t))); v += [p - s_ * (1 - t * .6), p + s_ * (1 - t * .6)]
            v.append(b0 + d * (l * th) + Vector((0, 0, l * (1 - .45 * th)))); f += [(n0, n0 + 1, n0 + 3, n0 + 2), (n0 + 2, n0 + 3, n0 + 5, n0 + 4), (n0 + 4, n0 + 5, n0 + 6)]
        o = mesh('sedge', v, f, SEDGE, True); o.data.uv_layers.new(name='uv'); E(o)
import json
def petal_mesh(name, L, W, cup, curl, m, nu=6, nv=8):
    """a petal: foot at the origin, grows along +y, cupped across, curling at the tip"""
    v = [((i / nu * 2 - 1) * W / 2, L * t_ * (1 - .10 * curl * t_), cup * W * .5 * (i / nu * 2 - 1) ** 2 * math.sin(math.pi * (.2 + .7 * t_)) + curl * L * (.10 * math.sin(math.pi * t_) - .30 * t_ ** 3)) for t_ in [j / nv for j in range(nv + 1)] for i in range(nu + 1)]; uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    o = mesh(name, v, [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], m, True); w = o.data.uv_layers.new(name='uv').data
    for q in o.data.loops: w[q.index].uv = uv[q.vertex_index]
    d = o.data; bpy.data.objects.remove(o); return d
PP = 'fallen' if GAME else 'bloom'; _bj = json.load(open(os.path.join(ROOT, 'trees', 'cherry', 'data', PP + '.json')))      # the light levels have a little page of their own for the fallen petals
def _fallen():
    s = Shade('fallen_petal'); u = s.uv(); x = s.node('TexImage', out=None, ins={0: u}); x.image = bpy.data.images.load(found(os.path.join(ROOT, 'trees', 'cherry', 'textures', PP + '_a.png')), check_existing=True); x.image.alpha_mode = 'CHANNEL_PACKED'; c = s.mix(1., x.outputs[0], s.mix(s.tone(), (.88, .86, .86), (.74, .60, .62)), 'MULTIPLY'); s.set(color=s.mix(1., c, (.80,) * 3, 'MULTIPLY'), rough=.55, spec=.3); tr = s.node('BsdfTranslucent', ins={0: s.mix(1., c, (.45, .32, .35), 'MULTIPLY')}); s.l.new(s.node('MixShader', ins={0: x.outputs[1], 1: s.node('BsdfTransparent'), 2: s.node('AddShader', ins={0: s.b.outputs[0], 1: tr})}), s.o.inputs[0]); s.m.surface_render_method = 'DITHERED'; return s.m
FALLEN = _fallen()
def _to_page(d, k):
    c = _bj['parts'][f'petal{k}']['face']; x, y, w, h = c['at']; x0, x1, y0, y1 = c['win']; z = _bj['size']
    for q in d.uv_layers['uv'].data: a, b = q.uv; q.uv = ((x + (b * .017 - x0) / (x1 - x0) * w) / z, (y + ((a * 2 - 1) * .00697 - y0) / (y1 - y0) * h) / z)
    return d
PT = [_to_page(petal_mesh('fallen', .0170 * a, .0145 * a, b, c, FALLEN, *N1((3, 3), (1, 1), (1, 1))), k) for k, (a, b, c) in enumerate(((1., .30, .25), (.94, .15, -.2), (1.05, .5, .5), (1., .4, -.1)))]
def fallen(p, n, name='fallen'): o = bpy.data.objects.new(name, q_.choice(PT)); col.objects.link(o); o.location = Vector(p); n = Vector(n).normalized(); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), q_.uniform(0, 6.28)); return o
bpy.context.view_layer.update(); dg_ = bpy.context.evaluated_depsgraph_get(); lying = []      # where a petal dropped from above comes to rest: on boards, moss, rail, rope and oar
for _ in range(N1(640, 210, 60)):
    x, y = q_.uniform(-2.9, 2.95), q_.gauss(-.05, .46); hit, h_, n_, _i, ob, _m = bpy.context.scene.ray_cast(dg_, Vector((x, y, 1.02)), Vector((0, 0, -1)))
    if hit and h_.z > .10 and n_.z > .55 and ob.name.split('.')[0] not in ('sedge', 'crook', 'boat_silk', 'boat_neck', 'boat_foot') and math.hypot(x - TREE[0], y - TREE[1]) > .33 and h_.z < sheer(x) + .16: lying.append((h_ + n_ * .0001, n_))
for h_, n_ in lying: E(fallen(h_, n_ + Vector((q_.gauss(0, .05), q_.gauss(0, .05), 0))))
# ------------------------------------------------------------------------------------------------ put together
if AUDIT:
    bpy.context.view_layer.update()
    for o in B_ + LAMP_: o.matrix_world = AFLOAT @ o.matrix_world
else:
    root_ = bpy.data.objects.new('boat_afloat', None); root_.empty_display_size = .3; root_.matrix_world = AFLOAT; col.objects.link(root_)
    for d in join(B_, 'boat_hull'):
        if GAME and d.materials[0].name.startswith('old_boat'): z_ = np.empty(len(d.vertices) * 3, 'f4'); d.vertices.foreach_get('co', z_); d.attributes.new('deep', 'FLOAT', 'POINT').data.foreach_set('value', np.clip((.22 - z_[2::3]) / .34, 0, 1).astype('f4'))
        o = keep(bpy.data.objects.new(d.name, d)); o.parent = root_; col.objects.link(o)
    for o in LAMP_: o.parent = root_
# the line to the island: an iron ring in the riser of the third step
KW = AFLOAT @ (KNOT + Vector((.06, -.002, 0))); an = math.atan2(KW.y - YT, KW.x) + .015; RG = Vector((16.30 * math.cos(an), YT + 16.30 * math.sin(an), .455)); rn = Vector((math.cos(an), math.sin(an), 0)); rs = Vector((-rn.y, rn.x, 0))
tube([RG - rn * .028, RG + rn * .018, RG + rn * .034 + Vector((0, 0, .010)), RG + rn * .042 + Vector((0, 0, .0)), RG + rn * .034 - Vector((0, 0, .012)), RG + rn * .016 - Vector((0, 0, .012))], .0075, OIRON, 'ring_eye', smooth=False, n=8); rc = RG + rn * .040 - Vector((0, 0, .068)); rv = (Vector((0, 0, 1)) + rn * -.18).normalized(); tube([rc + rs * (.060 * math.cos(math.tau * i / 28)) + rv * (.060 * math.sin(math.tau * i / 28)) for i in range(28)], .0070, OIRON, 'mooring_ring', True, n=8); RT = rc - rv * .060 + rn * .006
def line_(d=Vector((0, 0, 0)), sag=.26, n=N1(60, 26, 12)):
    a = KW + d; b = RT + rn * .016 + Vector((0, 0, -.004)); L = []
    for i in range(n + 1): t = i / n; p = a.lerp(b, t); p.z -= sag * 4 * t * (1 - t) * (1 - .18 * (2 * t - 1)); L.append(p)
    return L
tail = [RT + rs * (.020 * math.cos(a)) + Vector((0, 0, .019 * math.sin(a))) + rn * (.010 + .004 * a) for a in np.linspace(0, 9.6, N1(22, 14, 8))] + [RT + rn * .055 + rs * .02 + Vector((0, 0, -.04))] + [Vector((q.x, q.y, .2325)) for q in (RT + rn * .085 + rs * .035, RT + rn * .130 + rs * .075, RT + rn * .125 + rs * .150, RT + rn * .090 + rs * .215)]; tube(tail, .0095, HEMP, 'rope_knot', smooth=False, n=N1(8, 8, 9))
lo = keep(tube(line_(), R_, HEMP, 'boat_line', smooth=False, n=N1(8, 8, 9)))
if not AUDIT:
    lo.shape_key_add(name='Basis'); nv_ = len(lo.data.vertices); base = np.empty(nv_ * 3, 'f4'); lo.data.vertices.foreach_get('co', base)
    for nm, d, sg in (('x', Vector((.1, 0, 0)), .26), ('y', Vector((0, .1, 0)), .26), ('z', Vector((0, 0, .1)), .26), ('slack', Vector((0, 0, 0)), .36)): ob = tube(line_(d, sg), R_, HEMP, 'x', smooth=False, n=N1(8, 8, 9)); c_ = np.empty(nv_ * 3, 'f4'); ob.data.vertices.foreach_get('co', c_); bpy.data.objects.remove(ob); k_ = lo.shape_key_add(name=nm); k_.slider_min = -5; k_.slider_max = 5; k_.value = 0.; k_.data.foreach_set('co', c_)
    # petals on the water round the boat (they drift with 'boat_petals_afloat')
    FL = []; wl = lambda x: side(x, min(1., max(0., -keel(x) / (sheer(x) - keel(x)))))[1]
    for _ in range(N1(260, 90, 30)):
        x, y = q_.gauss(-.3, 1.7), q_.gauss(-.7, 1.5)
        w_ = Matrix.Translation(Vector(BOAT_AT)) @ Matrix.Rotation(BOAT_TURN, 4, 'Z') @ Vector((x, y, 0))
        if math.hypot(w_.x + .13 - (BOAT_AT[0] + 1.7), w_.y + .05 - (BOAT_AT[1] - 2.7)) < .32: continue      # room for the one petal that comes down there in the film
        if abs(x) < 2.75 and abs(y) < (wl(x) if -2.5 < x < 2.6 else .3) + .03: continue
        o = fallen(Matrix.Translation(Vector(BOAT_AT)) @ Matrix.Rotation(BOAT_TURN, 4, 'Z') @ Vector((x, y, .0022)), (q_.gauss(0, .05), q_.gauss(0, .05), 1), 'afloat'); FL.append(o)
    for d in join(FL, 'boat_petals'): o = keep(bpy.data.objects.new('boat_petals_afloat', d), False); col.objects.link(o)
if not AUDIT: use('cherry')      # the tree comes with its boat: load the part 'boat' alone, never 'cherry' beside it ('cherry' by itself is the tree without the boat)
