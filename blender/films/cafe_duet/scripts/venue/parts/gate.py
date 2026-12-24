"""gate.py: the wall with the moon gate, one bay in from the back, and the two lattice screens beside it. The wall is cut round the drum stones; the ring is eight curved pieces, pinned; four crane boards are let into each face; the screens are four window leaves over a panelled dado."""
use('_hallmats'); use('_timber')
top, bot = L1 - .42, F; DR = [(.0, .372), (.060, .372), (.0601, .262), (.067, .274), (.080, .275), (.088, .264), (.104, .290), (.135, .319), (.168, .334), (.200, .339), (.232, .334), (.265, .319), (.294, .290), (.308, .264), (.314, .272), (.326, .272), (.336, .262), (.340, .250)]
def stone(h):
    """how far drum stone and column reach at h above the floor"""
    if h > .3401: return rad(h - .34, 3.0, RC) - .007
    for (h0, r0), (h1, r1) in zip(DR, DR[1:]):
        if h0 <= h <= h1: return r0 + (r1 - r0) * (h - h0) / max(h1 - h0, 1e-6)
    return .25
_g = os.path.join(PG, 'hgate.json'); GJ = json.load(open(_g)) if os.path.exists(_g) else None; PL = GJ['place'] if GJ else dict(crane=[1000, 596, 900, 960, 2.], dado0=[1935, 620, 768, 896, 1.6], dado1=[1100, 1568, 768, 896, 1.6], dado2=[1905, 1568, 768, 896, 1.6], **{f'strip{i}': [2712, 1090 + 238 * i, 430, 228, 1.] for i in range(4)}); GP = lambda x, y: (x / 3800., 1 - y / 3100.)
# ---- the plank wall: from the ring outwards to the frame, notched round the stones
edge = lambda z: GX - stone(z - F); inside = lambda x, z: bot + .001 < z < top and abs(x) < edge(z); A_ = [math.tau * i / 192 for i in range(192)] + [math.atan2(z - MZ, s * x) % math.tau for s in (-1, 1) for x, z in [(edge(top - .001), top - .001), (edge(bot + .345), bot + .345), (edge(bot + .30), bot + .30), (edge(bot + .2), bot + .2), (edge(bot + .1), bot + .1), (edge(bot + .062), bot + .062), (edge(bot + .03), bot + .002)]]; A_ = sorted(set(round(a, 5) for a in A_))
def reach(a):
    c, s = math.cos(a), math.sin(a); r = MR + .087
    while inside((r + .004) * c, MZ + (r + .004) * s): r += .004
    return r + .003
Rr = [reach(a) for a in A_]; N = len(A_); v, f, uv, nl = [], [], [], []
for sd in (-1, 1):
    for a, r in zip(A_, Rr): v += [((MR + .082) * math.cos(a), YW + sd * .045, MZ + (MR + .082) * math.sin(a)), (r * math.cos(a), YW + sd * .045, MZ + r * math.sin(a))]
U = lambda q, sd: GP(1900 + q[0] * 1000 * (1 if sd < 0 else -1), (top - q[2]) * 1000)
for i in range(N):
    j = (i + 1) % N; o_ = 2 * N
    for q, sd in (((2 * i, 2 * i + 1, 2 * j + 1, 2 * j), -1), ((o_ + 2 * i, o_ + 2 * j, o_ + 2 * j + 1, o_ + 2 * i + 1), 1)): f.append(q); nl += [Vector((0, sd, 0))] * 4; uv += [U(v[k], sd) for k in q]
    for q in ((2 * i + 1, o_ + 2 * i + 1, o_ + 2 * j + 1, 2 * j + 1), (2 * i, 2 * j, o_ + 2 * j, o_ + 2 * i)): a = (A_[i] + A_[j if j else -1]) / 2; k = 1 if q[0] % 2 else -1; f.append(q); nl += [Vector((k * math.cos(a), 0, k * math.sin(a)))] * 4; uv += [GP(30, 1500)] * 4
raw_mesh('moon_wall', v, f, nl, uv, [GATE])
# ---- the ring: eight pieces, a hair of a joint between them, two pins to each; a gilt bead on both faces
HP = [(0, 0), (0, .068), (.005, .080), (.014, .087), (.021, .088), (.024, .094), (.033, .102), (.046, .105), (.059, .102), (.068, .094), (.070, .086), (.082, .083), (.088, .072), (.093, .064), (.104, .061), (.112, .054), (.112, .030)] if not GAME else [(0, 0), (0, .076), (.018, .088), (.046, .105), (.070, .090), (.092, .064), (.112, .054), (.112, .030)]
PROF = HP + [(a, -b) for a, b in HP[::-1] if b]
def arc_piece(a0, a1, n, prof, m, name):
    k = len(prof); L_ = np.r_[0, np.cumsum([math.hypot(p[0] - q[0], p[1] - q[1]) for p, q in zip(prof, prof[1:] + prof[:1])])]; V = [((MR + a) * math.cos(t), YW + b, MZ + (MR + a) * math.sin(t)) for t in (a0 + (a1 - a0) * i / n for i in range(n + 1)) for a, b in prof]; F_ = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n) for j in range(k)] + [tuple(range(k - 1, -1, -1)), tuple(n * k + j for j in range(k))]; o = mesh(name, V, F_, m, True); bm_fix(o); o.data.set_sharp_from_angle(angle=.60); w = o.data.uv_layers.new(name='uv').data; u0 = random.random()
    for p in o.data.polygons:
        W_ = [divmod(o.data.loops[l_].vertex_index, k) for l_ in p.loop_indices]; wrap = {j for _, j in W_} >= {0, k - 1} and len(W_) == 4
        for l_, (i, j) in zip(p.loop_indices, W_): w[l_].uv = (u0 + (a0 + (a1 - a0) * i / n) * MR / 2, 1 - (.702 + .29 * (L_[k] if wrap and j == 0 else L_[j]) / L_[k]))
    return o
for i in range(8):
    a0 = math.tau * i / 8 + .13; gap = .0006 + .0006 * random.random(); arc_piece(a0 + gap, a0 + math.tau / 8 - gap, 8 if VR else 14 if GAME else 28, PROF, RED, 'moon_ring')
    for da in (-.028, .028): a = a0 + da; [peg(((MR + .046) * math.cos(a), YW + sd * .1045, MZ + (MR + .046) * math.sin(a)), (0, sd, 0), .008, RED) for sd in (-1, 1)]
for sd in (-1, 1): n = 48 if VR else 96 if GAME else 192; tube([((MR + .076) * math.cos(math.tau * i / n), YW + sd * .087, MZ + (MR + .076) * math.sin(math.tau * i / n)) for i in range(n)], .0052, GILT, 'moon_bead', True, n=6 if GAME else 10)
# ---- frame: ground sill between the plinths, head rail, posts standing on the stones
xs = GX - .371; timber((-xs, YW, F + .030), (xs, YW, F + .030), .062, .13, RED, name='gate_sill', faces=(0, 1, 1, 1)); sill((-GX, YW), (GX, YW), top - .07, .07, .13, RED, r=RL_ if 'RL_' in globals() else rad(3, 3.3, RC), name='head')
for s in (-1, 1): timber((s * (GX - .188), YW, F + .3395), (s * (GX - .183), YW, top - .069), .058, .124, RED, up=(1, 0, 0), name='jamb', n=1)
# ---- the crane boards: a disc and the plumes that hang over its rim, 18 mm thick, 5 mm let into the planks; the right way up in all four corners, flying towards the gate
def crane_board(x, z, sd, mir):
    P = (GJ['outline'] if GJ else [[.216 * math.cos(math.tau * i / 40), .216 * math.sin(math.tau * i / 40)] for i in range(40)])[:: 3 if VR else 2 if GAME else 1]; n = len(P); y0, y1 = YW + sd * .040, YW + sd * .058; px, py, _, _, k = PL['crane']; g = mir; Q = [(x + g * a, z + b) for a, b in P]; c = [(a - p0, b - p1) for (a, b), (p0, p1) in zip(Q, Q[-1:] + Q[:-1])]; V = [(a, y0, b) for a, b in Q] + [(a, y1, b) for a, b in Q]; uvf = lambda a, b: GP(px + 450 + a * 1000 * k, py + 446 - b * 1000 * k); F_ = [tuple(n + i for i in range(n)), tuple(range(n - 1, -1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh('crane', V, F_, GATE); bm_fix(o); o.data.set_sharp_from_angle(angle=.7); w = o.data.uv_layers.new(name='uv').data
    for p in o.data.polygons:
        for l_ in p.loop_indices: a, b = P[o.data.loops[l_].vertex_index % n]; w[l_].uv = uvf(a, b) if len(p.loop_indices) == n else uvf(.206 * math.cos(p.index), .206 * math.sin(p.index))
    return o
for sd in (-1, 1):
    for s in (-1, 1): m_ = -s; crane_board(s * 1.565, top - .070 - .236, sd, m_); crane_board(s * 1.495, F + .345, sd, m_)
# ---- the lattice screens
def dado_board(xa, xb, z0, z1, t, m):
    """one board between two columns, cut to the outline of the stones"""
    H_ = sorted({z0, z1} | {F + h for h, _ in DR if z0 < F + h < z1} | {F + .345}); P = [(xa + stone(z - F), z) for z in H_] + [(xb - stone(z - F), z) for z in H_[::-1]]; n = len(P); V = [(x, YW + s * t / 2, z) for s in (-1, 1) for x, z in P]; o = mesh('dado', V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m); bm_fix(o); w = o.data.uv_layers.new(name='uv').data
    for l_ in o.data.loops: c = o.data.vertices[l_.vertex_index].co; w[l_.index].uv = (c.x / 2, 1 - (.705 + (c.z - z0) / (z1 - z0) * .29))
def leaf_lattice(x0, x1, z0, z1, nx, nz):
    """long hexagons, tenoned to each other and to the frame; a small gilt boss on every joint"""
    pw, ph = (x1 - x0) / nx, (z1 - z0) / nz; b = .018; d = .030; B = lambda p, q, w=b: bar2(p, q, w, d); kn = f'hex_{round(pw * 1000)}_{round(ph * 1000)}'; hx, hz, k = pw * .31, ph * .385, ph * .16; h_ = b / 2 + .001
    if kn not in PARTS: join([mitred([(-hx, -hz + k), (0, -hz), (hx, -hz + k), (hx, hz - k), (0, hz), (-hx, hz - k)], b, d, RED)], kn)
    for i in range(nx):
        for j in range(nz):
            c, z = x0 + (i + .5) * pw, z0 + (j + .5) * ph; put(kn, (c, YW, z))
            [B((c + s * (hx + h_ - .003), z), (c + s * pw / 2, z)) for s in (-1, 1)]; B((c, z + hz + h_ - .003), (c, z + ph / 2)); B((c, z - hz - h_ + .003), (c, z - ph / 2))
            if not GAME and j < nz - 1:
                for sd in (-1, 1): o = lathe([(.001, -.002), (.0085, -.001), (.0100, .001), (.0060, .0035), (.001, .0042)], GILT, (c, YW + sd * d / 2, z + ph / 2), 10, 'boss'); o.rotation_euler.x = -sd * math.pi / 2
def lattice(xa, xb, k0):
    """xa, xb: axes of the two columns"""
    ra = lambda h: rad(h - .34, 3.0, RC); z0, z1 = F + .86, top - .07; dado_board(xa, xb, F + .002, z0 - .03, .028, RED); timber((xa + .371, YW, F + .031), (xb - .371, YW, F + .031), .060, .088, RED, name='ground', faces=(0, 1, 1, 1)); cx = (xa + xb) / 2
    sill((xa, YW), (xb, YW), z0 - .07, .07, .086, RED, r=ra(.82), name='rail'); sill((xa, YW), (xb, YW), z1, .07, .086, RED, r=rad(3, 3.3, RC), name='head'); u0, u1 = xa + .168, xb - .168
    for x, s in ((xa, 1), (xb, -1)): timber((x + s * .190, YW, F + .3395), (x + s * .185, YW, z0 - .069), .056, .080, RED, up=(1, 0, 0), name='stile', n=1); timber((x + s * .184, YW, z0 - .001), (x + s * .180, YW, z1 + .001), .046, .080, RED, up=(1, 0, 0), name='stile', n=1)
    a0, a1 = xa + .206, xb - .206; w = (a1 - a0) / 4; hz0, hz1 = F + .345, z0 - .07; low = F + .15; sill((xa + .335, YW), (xb - .335, YW), low - .055, .055, .066, RED, ins=.006, name='rail')
    # dado: four carved panels in frames; the outer two stand clear of the stones
    pw, ph = .43, .43 * 896 / 768; zc = (low + hz1) / 2; P = [cx + (i - 1.5) * .475 for i in range(4)]
    for i, x in enumerate(P):
        px, py, w_, h_, k = PL[f'dado{(i + k0) % 3}']; o = box((x, YW, zc), (pw, .050, ph), GATE, 'dado_panel', w=0); u = o.data.uv_layers['uv'].data
        for p in o.data.polygons:
            for l_ in p.loop_indices: c = o.data.vertices[o.data.loops[l_].vertex_index].co; sg = -1 if p.normal.y > 0 else 1; u[l_].uv = GP(px + w_ * (.5 + sg * c.x / pw * .985), py + h_ * (.5 - c.z / ph * .985)) if abs(p.normal.y) > .9 else GP(px + 6, py + 6)
    for x in [P[0] - .2375] + [(a + b) / 2 for a, b in zip(P, P[1:])] + [P[-1] + .2375]: timber((x, YW, low), (x, YW, hz1), .046, .066, RED, up=(1, 0, 0), name='muntin', n=1); [peg((x, YW + sd * .033, z), (0, sd, 0), .005, RED) for sd in (-1, 1) for z in (low + .02, hz1 - .02)]
    for z in ((low + zc - ph / 2) / 2, (hz1 + zc + ph / 2) / 2): h = abs(zc - ph / 2 - low) if z < zc else abs(hz1 - zc - ph / 2); h > .006 and timber((P[0] - .2145, YW, z), (P[-1] + .2145, YW, z), h, .056, RED, name='filler', n=1)
    # four window leaves: stiles and rails tenoned, pinned, a hair of air between the leaves
    b0, b1 = xa + .205, xb - .203; lw = (b1 - b0) / 4
    for i in range(4):
        x0, x1 = b0 + lw * i + .0015, b0 + lw * (i + 1) - .0015; s_ = .034
        for x in (x0 + s_ / 2, x1 - s_ / 2): timber((x, YW, z0), (x, YW, z1), s_, .058, RED, up=(1, 0, 0), name='leaf_stile', n=1)
        for z in (z0 + s_ / 2, z1 - s_ / 2, z0 + .30): timber((x0 + s_ - .004, YW, z), (x1 - s_ + .004, YW, z), s_ if z != z0 + .30 else .028, .054, RED, name='leaf_rail', n=1); [peg((x, YW + sd * .029, z), (0, sd, 0), .0045, RED) for sd in (-1, 1) for x in (x0 + s_ / 2, x1 - s_ / 2)]
        px, py, w_, h_, k = PL[f'strip{(i + k0) % 4}']; o = box(((x0 + x1) / 2, YW, z0 + .160), (x1 - x0 - 2 * s_ + .006, .020, .254), GATE, 'leaf_panel', w=0); u = o.data.uv_layers['uv'].data; pw_ = x1 - x0 - 2 * s_ + .006
        for p in o.data.polygons:
            for l_ in p.loop_indices: c = o.data.vertices[o.data.loops[l_].vertex_index].co; sg = -1 if p.normal.y > 0 else 1; u[l_].uv = GP(px + w_ * (.5 + sg * c.x / pw_ * .985), py + h_ * (.5 - c.z / .254 * .985)) if abs(p.normal.y) > .9 else GP(px + 6, py + 6)
        leaf_lattice(x0 + s_, x1 - s_, z0 + .314, z1 - s_, 2, 4)
lattice(-XI, -GX, 0); lattice(GX, XI, 1)
