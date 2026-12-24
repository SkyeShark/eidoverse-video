"""terrace.py: the round terrace, laid stone by stone, stepping down into the lake. Every stone wears one finished face of the drawn pages (assets/pages/stone_pages.py: terrace_slabs, terrace_steps, terrace_band), true to size, its own arris at its own edge; it has settled a few
millimetres and leans a little. From the top: paving in rings of 1 m, a coping (r 15.00, 130 mm thick) that throws the rain off a carved lotus band, then steps of 320 x 440 mm at z = 1.18, .86, .54, .22 and under water -.10, -.42, -.74. Three brass strips are let into the outer ring of paving.
The stage stands on a low kerb (top T + 20 mm). Moss and black earth live only in the joints. Wet, algae and the running film of water at the edge come from _water.py (same waves as the lake)."""
use('_water')
AUDIT = any('audit.py' in str(a) for a in sys.argv); rg = np.random.default_rng(7); CW = 4 / 3; OUT_ = {}; DEEP = {}
for k in ('slabs', 'steps', 'band'):
    f = os.path.join(PG, f'terrace_{k}_height.npy'); DEEP[k] = np.load(f).astype('f4') / 1000. if os.path.exists(f) and not GAME else None
def relief(page, u, v, most=.012):
    """the drawn height (metres) at a place of a page, for corners that are knocked off and petals that stand out"""
    a = DEEP[page]
    if a is None: return np.zeros_like(u)
    H, W = a.shape; return np.clip(a[np.clip(((1 - v) * H).astype(int), 0, H - 1), (u * W).astype(int) % W], -most, most)
def ends(L, n, b):
    """places along a stone, how far its face has fallen away there, how its normal leans"""
    if VR: s = np.linspace(0, L, n + 1); return s, s * 0, s * 0
    e = np.array([0., b] if GAME else [0., .34 * b, b]); s = np.r_[e, np.linspace(b, L - b, n + 1)[1:-1], L - e[::-1]]; k = np.clip(1 - np.minimum(s, L - s) / b, 0, 1); return s, b * (1 - np.sqrt(1 - k * k)), k * np.where(s < L / 2, -1., 1.)
def arc(am, r_ref):
    """stones that stand on a circle: s metres along it, r from the middle"""
    def place(s, r): a = am + s / r_ref; c, q = np.cos(a), np.sin(a); return np.stack([r * c, YT + r * q], -1), np.stack([c, q], -1), np.stack([-q, c], -1)
    return place
def straight(p, along):
    """stones on a straight line: r counts from the line outwards (to the right of 'along' looking down)"""
    p, t = np.array(p, float), np.array(along, float); o = np.array([t[1], -t[0]])
    def place(s, r): s, r = np.broadcast_arrays(s, r); return p + s[..., None] * t + r[..., None] * o, np.broadcast_to(o, (*s.shape, 2)), np.broadcast_to(t, (*s.shape, 2))
    return place
def walked(x, y):
    """where feet have gone for a hundred and fifty years: along the stage, down the middle to the steps, round the rim"""
    dx, dy = np.maximum(np.abs(x) - 7.65, 0), np.maximum(np.maximum(-10.32 - y, y - 7.12), 0); d = np.hypot(dx, dy); r = np.hypot(x, y - YT); return np.clip(.75 * np.exp(-d / 1.5) + .55 * np.exp(-(x / 2.4) ** 2) * (y < -9) + .25 * np.exp(-((r - 13.9) / .8) ** 2), 0, 1)
def stone(name, page, place, L, prof, u0, flip=False, n=8, b=.009, skirt=.05, dz=0., tilt=(0., 0.), dr=0., close=(), size=4., cw=CW, tone=None, dent=True):
    """prof: rows (r, z, nr, nz, V) up the face and over the top, V the height on the page. close: further corners (r, z) that make it a solid body (joinery check only)"""
    P = np.array(prof, float); s, drop, lean = ends(L, n, b); s0 = s - L / 2; t = (L - s if flip else s) / L * cw; U = np.broadcast_to((u0 + t) / size, (len(P), len(s))).copy(); V = np.broadcast_to(P[:, 4:5], U.shape).copy(); nr, nz = P[:, 2:3], P[:, 3:4]
    h = relief(page, U, V, .020) if page == 'band' and dent and not GAME else relief(page, U, V, .006) * (nz < .9) if page == 'steps' and not GAME else 0.; push = h - drop[None]; r = P[:, :1] + nr * push + dr; z = P[:, 1:2] + nz * push + dz + tilt[0] * s0[None] + tilt[1] * (P[:, :1] - P[0, 0]); xy, o, a = place(s0[None], r); ln = lean[None, :, None]; up = np.sqrt(1 - ln ** 2); N = np.concatenate([up * nr[..., None] * o + ln * a, up * nz[..., None] * np.ones((1, len(s), 1))], -1); X = np.concatenate([xy, z[..., None]], -1)
    if not GAME and skirt:      # the sides that face the joints
        side = lambda j, sg: (lambda xy_, o_, a_: (np.concatenate([xy_, (z[:, j] - nz[:, 0] * skirt)[:, None]], -1), np.concatenate([sg * a_, np.zeros((len(P), 1))], -1)))(*place(np.full(len(P), s0[j]), r[:, j] - nr[:, 0] * skirt)); (x0, n0), (x1, n1) = side(0, -1.), side(-1, 1.); X = np.concatenate([x0[:, None], X, x1[:, None]], 1); N = np.concatenate([n0[:, None], N, n1[:, None]], 1); U = np.c_[U[:, :1], U, U[:, -1:]]; V = np.c_[V[:, :1], V, V[:, -1:]]
    m, k = X.shape[:2]; i = np.arange(m * k).reshape(m, k); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    if AUDIT:      # a closed body for the joinery check
        C = [tuple(q[:2]) for q in P] + list(close); c = 7; xs = np.linspace(-L / 2, L / 2, c); v = [(*place(np.array([x]), np.array([q[0] + dr]))[0][0], q[1] + dz) for x in xs for q in C]; q = len(C); f = [(j * q + e, (j + 1) * q + e, (j + 1) * q + (e + 1) % q, j * q + (e + 1) % q) for j in range(c - 1) for e in range(q)] + [tuple(range(q)), tuple(range((c - 1) * q, c * q))[::-1]]; mesh(name, v, f, LIB.IRON); return
    OUT_.setdefault(page, []).append((X.reshape(-1, 3), N.reshape(-1, 3), np.stack([U, V], -1).reshape(-1, 2), F, rg.random() if tone is None else tone))
def nose(r, zt, zb, b, V0, fold, back, rows=(.10, .22), top=(.13, .27, .40)):
    """riser, rounded arris, tread. V0: the page's bottom of this row of stones, everything in metres"""
    v = lambda q: (V0 + q) / 4.; h = zt - zb; k = fold - h
    if VR: return [(r, zb, 1, 0, v(k)), (r, zt, .7, .7, v(fold)), (r - back, zt, 0, 1, v(fold + back))]
    a = [math.pi / 4] if GAME else [math.pi / 6, math.pi / 3]; a = [] if GAME else a; return [(r, zb, 1, 0, v(k))] + [(r, zb + q, 1, 0, v(k + q)) for q in (() if GAME else rows) if q < h - b] + [(r, zt - b, 1, 0, v(fold - b))] + [(r - b + b * math.cos(q), zt - b + b * math.sin(q), math.cos(q), math.sin(q), v(fold - b + 2 * b * q / (math.pi / 2))) for q in a] + [(r - b, zt, 0, 1, v(fold + b))] + [(r - q, zt, 0, 1, v(fold + q)) for q in (() if GAME else top) if q < back] + [(r - back, zt, 0, 1, v(fold + back))]
def flat(r0, r1, z, b, V0, dep=1.):
    """the top of a paving stone from its outer to its inner edge, with the sides that show in the joint"""
    w = r0 - r1; v = lambda q: (V0 + q / w * dep) / 4.
    if VR: return [(r0, z, 0, 1, v(0)), (r1, z, 0, 1, v(w))]
    e = [0., b] if GAME else [0., .34 * b, b]; k = [1 - q / b for q in e]; mid = [] if GAME else list(np.linspace(b, w - b, 5)[1:-1]); lo = [(r0 - q, z - b * (1 - math.sqrt(1 - c * c)), c, math.sqrt(1 - c * c), v(q)) for q, c in zip(e, k)]; hi = [(r1 + q, z - b * (1 - math.sqrt(1 - c * c)), -c, math.sqrt(1 - c * c), v(w - q)) for q, c in zip(e[::-1], k[::-1])]
    return ([] if GAME else [(r0, z - .05, 1, 0, v(0))]) + lo + [(r0 - q, z, 0, 1, v(q)) for q in mid] + hi + ([] if GAME else [(r1, z - .05, -1, 0, v(w))])
def pick(cracked, n=12, keep_=.28):
    """one of the page's stones; the cracked ones seldom"""
    c = int(rg.integers(n))
    while c in cracked and rg.random() > keep_: c = int(rg.integers(n))
    return c
GAP = 0. if GAME else .009; settle = lambda k=.0016: 0. if GAME else float(np.clip(rg.normal(0, k), -2.2 * k, 2.2 * k)); lean_ = lambda k=.0011: (float(rg.normal(0, k)), float(rg.normal(0, k))) if not GAME else (0., 0.)
JOINTS = []; RINGS = [R - .75, R - 1.0, R - 1.25]
# ---- paving: rings of a metre, joints never in line
r0 = R - .64; hidden = lambda x, y: abs(x) < 7.5 and -10.2 < y < 7.0
for k in range(7):
    r1 = r0 - 1.; n = round(math.tau * r0 / CW); L = math.tau * r0 / n; st = rg.random() * math.tau
    for i in range(n):
        a = st + math.tau * i / n; da = math.pi / n; co = [(q * math.cos(a + e), YT + q * math.sin(a + e)) for q in (r0, r1) for e in (-da, 0, da)]
        if all(hidden(*c) for c in co): continue
        c = pick((2, 7, 9)); fl = bool(rg.random() < .5); dz = 0. if GAME else settle(); tl = lean_(); pl = arc(a, r0); stone('slab', 'slabs', pl, L - GAP, flat(r0 - GAP / 2, r1 + GAP / 2, T, .009, 4 - (c // 3 + 1) * 1.), (c % 3) * CW, fl, 1 if GAME else 4, .009, dz=dz, tilt=tl, close=[(r1 + GAP / 2, 1.316), (r0 - GAP / 2, 1.316)])
        JOINTS.append(('spoke', a + da, r1, r0))
        if k == 0:      # the brass strips lie in this ring and follow every stone
            for j, q in enumerate(RINGS):
                w = .015; gone = rg.random() < .05; e = .0005 if gone else .0009; lo, hi = (.5 - .284, .5 - .287) if gone else (.5 - .288, .5 - .258); g = [(q + w, T + e, 0, 1, lo * 2), (q - w, T + e, 0, 1, hi * 2)]; stone('ring', 'band', pl, L - GAP, g, float(rg.random()) * 2, False, 1 if VR else 2 if GAME else 6, .009, 0., dz=dz + (.0006 if GAME else 0), tilt=(tl[0], tl[1]), close=[(q - w, T - .004), (q + w, T - .004)], size=2., cw=L, dent=False)
    JOINTS.append(('hoop', r0)); r0 = r1
# ---- coping and the carved band under it
n = 71; L = math.tau * R / n; st = rg.random(); PET = 8
for i in range(n):
    c = int(rg.integers(3)); a = st + math.tau * i / n; b = .020; pr = nose(R, T, T - .13, b, 0., .13, .64 - GAP / 2, (.06,), (.14, .30, .46)); pr = pr if VR else [(R - .06, T - .13, 0, -1, .001 / 4.)] + pr + ([] if GAME else [(R - .64 + GAP / 2, T - .05, -1, 0, pr[-1][4])]); stone('coping', 'steps', arc(a, R), L - GAP, pr, c * CW, bool(rg.random() < .5), 1 if GAME else 8, .012, dz=settle(.0008), tilt=(lean_(.0006)[0], 0.), dr=settle(.0012), close=[(R - .64 + GAP / 2, T - .13)])
    JOINTS.append(('spoke', a + math.pi / n, R - .64, R - .012))
rows = [(14.842, 1.180), (14.842, 1.200), (14.846, 1.2215), (14.850, 1.236), (14.862, 1.270), (14.884, 1.303), (14.915, 1.334), (14.945, 1.355), (14.962, 1.370)]; ln_ = np.r_[0, np.cumsum([math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(rows, rows[1:])])]; want = np.linspace(0, ln_[-1], 3 if VR else 5 if GAME else 12); rr, zz = np.interp(want, ln_, [q[0] for q in rows]), np.interp(want, ln_, [q[1] for q in rows]); gr, gz = np.gradient(rr), np.gradient(zz); q = np.hypot(gr, gz); LB = math.tau * 14.93 / n
for i in range(n):
    a = st + .5 * math.tau / n + math.tau * i / n; stone('band', 'band', arc(a, 14.93), LB - GAP * .5, [(rr[j], zz[j], gz[j] / q[j], -gr[j] / q[j], 1 - (.250 - want[j]) / .5) for j in range(len(want))], (i * PET % 12) / 12 * 2., False, 4 if VR else 8 if GAME else PET * 4, .004, .04, dr=settle(.0010), close=[(14.5, 1.370), (14.5, 1.180)], size=2., cw=PET / 12 * 2.)
# ---- steps, four above and three below the water
for k, (o_, zt) in enumerate(((.42, 1.18), (.86, .86), (1.30, .54), (1.74, .22), (2.18, -.10), (2.62, -.42), (3.06, -.74))):
    if (VR and k > 4) or (GAME and k > 5): continue
    r = R + o_; n = round(math.tau * r / CW); L = math.tau * r / n; st = rg.random(); wet = k > 3
    for i in range(n):
        c = pick((4, 10)); c = (9 + c % 3 if k == 3 else c % 9) if GAME else c; a = st + math.tau * i / n; pr = nose(r, zt, zt - .32, .015, 4 - (c // 3 + 1) * .8, .32, .48, () if wet else (.10, .22), (.22,) if wet else (.13, .27, .40)); pr = pr if k else pr[:-1] + [(r - .60, zt, 0, 1, pr[-1][4])]; stone('step', 'steps', arc(a, r), L - GAP, pr, (c % 3) * CW, bool(rg.random() < .5), 1 if GAME else 3 if wet else 7, .012, .06, dz=settle(.0014) if not wet else settle(.004), tilt=(lean_(.0009)[0], 0.), dr=settle(.0016) if k != 3 else settle(.0006), close=[(r - .94, zt), (r - .94, zt - .32)])
        k < 5 and JOINTS.append(('drop', a + math.pi / n, r, zt))
# ---- the kerb the stage stands on
fx, fy0, fy1 = X + .45, YF - .22, YB + .42; w0, w1 = .20, -.078
for p, q in (((-fx - w0, fy0), (fx + w0, fy0)), ((fx + w0, fy1), (-fx - w0, fy1)), ((fx, fy0 - w1), (fx, fy1 + w1)), ((-fx, fy1 + w1), (-fx, fy0 - w1))):
    d = np.subtract(q, p); Lg = float(np.hypot(*d)); d = d / Lg; n = round(Lg / CW)
    for i in range(n): c = int(rg.integers(3)); m = np.add(p, d * (i + .5) * Lg / n); b = .007; stone('kerb', 'steps', straight(m, d), Lg / n - GAP * .4, [(w0, T - .003, 1, 0, .107 / 4), (w0, T + .02 - b, 1, 0, (.13 - b) / 4), (w0 - b, T + .02, 0, 1, (.13 + b) / 4), (w1, T + .02, 0, 1, (.13 + w0 - w1) / 4)], c * CW, bool(rg.random() < .5), 1 if GAME else 5, .006, .03, close=[(w1, T - .003)])
# ---- what fills the joints
def filling():
    """black earth and cushions of moss, a hair below the stone or bulging out of it"""
    q = np.random.default_rng(3); X_, N_, U_, F_ = [], [], [], []; off = 0
    def strip(P, D, up, w, bulge):      # P: points along the joint, D: direction across it, up: normals
        nonlocal off
        m = len(P); al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u0, v0 = q.random() * 2, q.uniform(.06, .14); h = np.convolve(np.clip(q.normal(0, 1, m + 4), 0, 2.5), (.25, .5, .25), 'same')[2:-2] * bulge
        for j, e in enumerate((-1, 0, 1)): X_.append(P + D * e * w + up * (-.010 + (h if e == 0 else h * 0))[:, None]); N_.append(up * 1.); U_.append(np.stack([(u0 + al) / 2, np.full(m, (v0 + e * w) / .5)], 1))
        i = np.arange(m - 1); F_.extend([np.stack([off + j * m + i, off + j * m + i + 1, off + (j + 1) * m + i + 1, off + (j + 1) * m + i], 1) for j in (0, 1)]); off += 3 * m
    for J in JOINTS:
        if J[0] == 'hoop': r = J[1]; m = int(math.tau * r / .15); a = np.linspace(0, math.tau, m + 1); rad_ = np.stack([np.cos(a), np.sin(a), a * 0], 1); P = rad_ * r + [0, YT, T]; strip(P, rad_ * -1, np.tile([0., 0., 1.], (m + 1, 1)), .018, .011)
        elif J[0] == 'spoke': a, r1, r0_ = J[1:]; m = max(3, int((r0_ - r1) / .16)); c = np.array([math.cos(a), math.sin(a), 0.]); P = np.linspace(r0_, r1, m)[:, None] * c + [0, YT, T]; strip(P, np.tile([-c[1], c[0], 0.], (m, 1)), np.tile([0., 0., 1.], (m, 1)), .016, .009)
        else:
            a, r, zt = J[1:]; c = np.array([math.cos(a), math.sin(a), 0.]); pr = [(r, zt - .32, 1, 0), (r, zt - .16, 1, 0), (r, zt - .02, 1, 0), (r - .02, zt, 0, 1), (r - .22, zt, 0, 1), (r - .46, zt, 0, 1)]; P = np.array([c * g[0] + [0, YT, g[1]] for g in pr]); up = np.array([c * g[2] + [0, 0, g[3]] for g in pr]); strip(P, np.tile([-c[1], c[0], 0.], (6, 1)), up, .017, .004)
    OUT_.setdefault('band', []).append((np.concatenate(X_), np.concatenate(N_), np.concatenate(U_), np.concatenate(F_), .5))
if not GAME and not AUDIT: filling()
def weeds():
    """here and there a tuft of thin grass or a small fern has found a joint, away from the paths"""
    q = np.random.default_rng(15); X_, N_, U_, F_ = [], [], [], []; off = 0; n = 0
    while n < 85:
        J = JOINTS[int(q.integers(len(JOINTS)))]
        if J[0] == 'drop': a, r, zt = J[1:]; up_ = q.random() < .5; r = r - .455 + .02 * q.random() if up_ else r + .012; z = zt if up_ else zt - .32; a += q.normal(0, .02) if up_ else 0.
        elif J[0] == 'spoke': a, r = J[1], q.uniform(J[2], J[3]); z = T
        else: a, r, z = q.uniform(0, math.tau), J[1], T
        x, y = r * math.cos(a), YT + r * math.sin(a)
        if z < .5 or hidden(x, y) or walked(np.array([x]), np.array([y]))[0] > .30 * q.random() + .05: continue
        n += 1; big = q.uniform(.5, 1.25)
        for b in range(int(q.integers(9, 20))):
            g, L = q.uniform(0, math.tau), big * q.uniform(.025, .085); w = q.uniform(.0011, .0022); out = q.uniform(.25, 1.1); d = np.array([math.cos(g), math.sin(g), 0.]); sd = np.array([-d[1], d[0], 0.]); o_ = np.array([x, y, z - .008]) + np.array([q.normal(0, .010), q.normal(0, .010), 0.])
            for j in range(4): t = j / 3; p = o_ + d * L * out * t ** 1.6 + np.array([0, 0, L * (t - .35 * out * t * t)]); ww = w * (1 - t) ** .7 + 1e-5; X_ += [p - sd * ww, p + sd * ww]; N_ += [d * -.4 + np.array([0, 0, .9])] * 2; U_ += [(n * .37 % 1, t), (n * .37 % 1, t)]
            F_ += [(off + 2 * j, off + 2 * j + 1, off + 2 * j + 3, off + 2 * j + 2) for j in range(3)]; off += 8
    m = Shade('joint_grass'); u = m.xyz(m.uv(), 1); c = m.mix(u, (.012, .022, .006), m.mix(m.xyz(m.uv(), 0), (.050, .078, .018), (.095, .090, .030))); m.set(color=c, rough=.6, spec=.25); m.l.new(m.node('MixShader', ins={0: .3, 1: m.b.outputs[0], 2: m.node('BsdfTranslucent', ins={0: c})}), m.o.inputs['Surface'])
    o = mesh('terrace_grass', [tuple(float(k) for k in p) for p in X_], F_, m.m, True); w = o.data.uv_layers.new(name='uv').data; w.foreach_set('uv', np.array([U_[i] for f in F_ for i in f], 'f4').reshape(-1)); o.data.normals_split_custom_set_from_vertices([tuple(float(k) for k in v / np.linalg.norm(v)) for v in N_]); keep(o, False)
if not GAME and not AUDIT: weeds()
if GAME and not VR and not AUDIT:      # dark earth behind the steps, so that no sky shines through where two broken corners meet
    a = np.linspace(0, math.tau, 97); c, q = np.cos(a), np.sin(a)
    for r, zt, h in [(R, T, .125)] + [(R + o, z, .33) for o, z in ((.42, 1.18), (.86, .86), (1.30, .54), (1.74, .22), (2.18, -.10))]:
        P = [(r - .03, zt - h, 1., 0.), (r - .03, zt - .03, .7, .7), (r - .55, zt - .03, 0., 1.)]; X = np.stack([np.stack([p[0] * c, YT + p[0] * q, np.full(97, p[1])], -1) for p in P]); N = np.stack([np.stack([p[2] * c, p[2] * q, np.full(97, p[3])], -1) for p in P]); U = np.stack([np.stack([a * r / 2, np.full(97, .14 + .1 * i)], -1) for i in range(3)]); i = np.arange(3 * 97).reshape(3, 97); OUT_['band'].append((X.reshape(-1, 3), N.reshape(-1, 3), U.reshape(-1, 2), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), .5))
# ---- the body inside
prof = [(17.56, -2.6), (17.56, -1.06), (17.12, -1.06), (17.12, -.74), (16.68, -.74), (16.68, -.42), (16.24, -.42), (16.24, -.10), (15.80, -.10), (15.80, .22), (15.36, .22), (15.36, .54), (14.92, .54), (14.92, .86), (14.48, .86), (14.48, 1.32), (.02, 1.32)]
if AUDIT: lathe([(a - (.0 if i in (0, 16) else .0), b) for i, (a, b) in enumerate(prof)], LIB.IRON, (0, YT, 0), 96, 'core')
elif not GAME: lathe(prof, mat('terrace_core', (.012, .010, .008), .95), (0, YT, 0), 96, 'terrace_core')
# ---- the stone itself, as the light meets it
def terrace_stone(page):
    s = Shade('terrace_' + page); u = s.uv(); im = lambda k, d: s.image(os.path.join(PG, f"terrace_{page}_{k}{'_1k' if VR else '_2k' if GAME else '_4k'}.png"), u, d); c, o, nm = im('colour', False), im('orm', True), im('normal', True); ao, ro, me = (s.rgb(o, i) for i in range(3)); c = s.mix(1., c, s.span(s.tone(), 0., 1., .86, 1.13, smooth=False), 'MULTIPLY')
    if GAME: c = s.mix(.5, c, ao, 'MULTIPLY'); return s.set(color=c, rough=ro, metal=me, normal=s.relief(nm))
    z = s.xyz(s.pos(), 2); up = s.xyz(s.nrm(), 2); walk = s.tone('walk'); near_ = s.span(s.node('CameraData', 'View Distance'), 2.5, 11., 1., .40); big = s.noise(.21, detail=8., rough=.55); mid = s.noise(1.9, detail=7.); c = s.mix(s.span(big, .47, .70, 0., .42), c, s.mix(1., c, (.56, .55, .53), 'MULTIPLY')); c = s.mix(s.mul(walk, .30), c, s.mix(1., c, (1.22, 1.17, 1.08), 'MULTIPLY')); c = s.mix(.38 if page == 'band' else .55, c, ao, 'MULTIPLY'); c = s.mix(1., c, (1.22, 1.22, 1.21), 'MULTIPLY') if page == 'band' else c      # stains run over many stones; feet have cleaned their way
    ro = s.sub(ro, s.mul(walk, .20)); ro = s.sub(ro, s.span(big, .40, .62, .16, 0.)); st = near_ if page != 'band' else 1.
    if page == 'steps':      # the lake's own mark on the lowest steps
        now = clock_node(s); d, th, ex, ey, r = round_island(s); wob = s.mul(s.sub(mid, .5), .16); w1 = s.span(s.sub(z, wob), .035, .125, 1., 0.); w2 = s.span(s.sub(z, s.mul(wob, 1.6)), .16, .52, .72, 0.); al = s.mul(s.span(s.add(z, s.mul(wob, .7)), -.005, .085, 1., 0.), s.span(s.noise(7., detail=5.), .34, .60, .45, 1.))
        c = s.mix(w2, c, s.mix(1., c, (.50, .49, .47), 'MULTIPLY')); c = s.mix(w1, c, s.mix(1., c, (.52, .53, .50), 'MULTIPLY')); c = s.mix(s.mul(al, .86), c, s.mix(s.noise(23., detail=3.), (.010, .020, .006), (.030, .046, .012))); k = s.math('EXPONENT', s.mul(s.pow(s.math('ABSOLUTE', s.mul(s.sub(z, s.add(.205, s.mul(wob, .35))), 1 / .007)), 2.), -1.)); c = s.mix(s.mul(k, s.span(mid, .45, .62, 0., .34)), c, (.42, .40, .34))      # dark and damp, algae at the water, a pale line of lime where a higher lake once stood
        ro = s.lerp(w2, ro, .46); ro = s.lerp(w1, ro, .20); H = None
        for i in range(4): h = s.sub(s.mul(lap_height(s, th, s.sub(now, .38 * i), LAP[np.argsort(-LAP[:, 4])[:9]]), strength(s, th, ex, ey, s.sub(now, .38 * i))), .0045 * i); H = h if H is None else s.max(H, h)
        film = s.span(s.sub(z, s.add(H, s.mul(s.sub(s.noise(38., detail=3.), .5), .010))), -.002, .005, 1., 0.); ro = s.lerp(film, ro, .055); c = s.mix(s.mul(film, .7), c, s.mix(1., c, (.62, .64, .62), 'MULTIPLY')); pud = s.mul(s.mul(s.span(z, .245, .26, 1., 0.), s.span(up, .93, .97)), s.span(s.noise(1.25, detail=4.), .54, .60)); ro = s.lerp(pud, ro, .035); c = s.mix(s.mul(pud, .6), c, s.mix(1., c, (.5, .5, .5), 'MULTIPLY')); st = s.lerp(s.max(pud, s.mul(film, .55)), near_, .06)      # the running film, slow to dry at its upper rim; puddles on the lowest tread
    c, ro, under = sunk(s, c, s.math('ADD', ro, 0., clamp=True)); return s.set(color=c, rough=ro, metal=me, normal=s.relief(nm, st), spec=s.lerp(under, .5, .06))
if not AUDIT:
    for page, S_ in OUT_.items():
        off = np.cumsum([0] + [len(q[0]) for q in S_])[:-1]; X_, N_, U_, tn = np.concatenate([q[0] for q in S_]), np.concatenate([q[1] for q in S_]), np.concatenate([q[2] for q in S_]), np.concatenate([np.full(len(q[0]), q[4], 'f4') for q in S_]); F_ = np.concatenate([q[3] + k for q, k in zip(S_, off)]); d = bpy.data.meshes.new('terrace_' + page); d.vertices.add(len(X_)); d.vertices.foreach_set('co', X_.astype('f4').reshape(-1)); d.loops.add(F_.size); d.loops.foreach_set('vertex_index', F_.reshape(-1).astype('i4')); d.polygons.add(len(F_)); d.polygons.foreach_set('loop_start', np.arange(0, F_.size, 4, 'i4')); d.polygons.foreach_set('use_smooth', np.ones(len(F_), bool))
        d.uv_layers.new(name='uv').data.foreach_set('uv', U_[F_.reshape(-1)].astype('f4').reshape(-1)); d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', tn); d.attributes.new('walk', 'FLOAT', 'POINT').data.foreach_set('value', walked(X_[:, 0], X_[:, 1]).astype('f4')); d.update(calc_edges=True); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); d.normals_split_custom_set_from_vertices(N_.astype('f4').tolist()); d.materials.append(terrace_stone(page)); o = keep(bpy.data.objects.new('terrace_' + page, d)); col.objects.link(o)
