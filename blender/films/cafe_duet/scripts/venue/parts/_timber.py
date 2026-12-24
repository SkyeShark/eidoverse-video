"""_timber.py: the carpenter's shop of the hall: squared timbers with broken edges, scribed to the round columns they meet; painted beams joined from drawn pieces; railings, braces, fretwork, base stones, boards.
Rules of the shop: nothing hangs in the air, nothing runs into anything deeper than a tenon (25 mm); a face gets a strip of its page whose borders are its own edges, the grain along the timber; whole motifs only.
(bracket_set, arm, block, tiles, beast at the end belong to the roof and stay only until roof.py has its own.)"""
ROWS_ = [(0, 60), (60, 140), (140, 250), (250, 420), (420, 700), (700, 1000)]      # strips of the red pages, mm
for _k, _v in dict(REDOLD='RED', REDOUT='RED', RAW='WOOD', GILT='GOLD', GRN='GREENP', BLU='BLUEP', PALEP='LINE', SOOT='IRON', PAINT='GREEN', VINE='GREEN', FLOOR='WOOD', DRUM='STONE', GRNW='GREENP', RED='RED').items():      # without _hallmats.py the kit's own materials do
    if _k not in globals(): globals()[_k] = getattr(LIB, _v)
if 'PLACES' not in globals(): PLACES = {}
if 'COLMATS' not in globals(): COLMATS = [LIB.COLUMN] * 3
if 'CARVE' not in globals(): CARVE, CPL = None, {}
if 'VINE_ROWS' not in globals(): VINE_ROWS = False
def rad(z, h, r): return r * (1 - .10 * max(0, min(1, z / h)) ** 1.6)      # a column is slimmer above
def clear(a, b, r):
    """the clear span between two columns"""
    a, b = Vector(a), Vector(b); e = (b - a).normalized(); return tuple(a + e * r), tuple(b - e * r)


# ================================================================================================ squared timbers
def raw_mesh(name, V, F, NL, UV, mats, mi=None):
    """a mesh whose corner normals and texture places are given corner by corner"""
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(map(float, v)) for v in V], [], F); [d.materials.append(m) for m in mats]; d.polygons.foreach_set('use_smooth', [True] * len(F)); w = d.uv_layers.new(name='uv').data; w.foreach_set('uv', np.asarray(UV, 'f4').reshape(-1)); mi is not None and d.polygons.foreach_set('material_index', mi); d.normals_split_custom_set([tuple(map(float, n)) for n in NL]); o = bpy.data.objects.new(name, d); col.objects.link(o); return o
def strip_of(m, B):
    """which strip of a page a face of B millimetres gets: (from, to, page width, page height)"""
    if m.name.startswith(('hall_floor', 'boards')): k = random.randrange(4); y0, y1 = 300 * k + 1, 300 * k + (299 if B > 150 else 1 + B); return (y0, y1, 2400, 1200) if random.random() < .5 or B <= 150 else (y1, y0, 2400, 1200)
    y0, y1 = random.choice([q for q in ROWS_ if B * .74 <= q[1] - q[0] <= max(B * 1.75, 60)] or [min((q for q in ROWS_ if q[1] - q[0] >= B * .74), default=ROWS_[-1], key=lambda q: q[1] - q[0])]); return (y0, y1, 2000, 1000) if random.random() < .5 else (y1, y0, 2000, 1000)
def timber(a, b, h, t, m=None, up=(0, 0, 1), ch=.006, cut=(None, None), caps=True, name='timber', n=None, sag=0., wob=.0011, under=None, faces=(1, 1, 1, 1)):
    """a squared timber: a, b = ends of its middle line, h along 'up', t across. cut = radius of the round column whose AXIS stands at that end: the timber is scribed to it and goes 6 mm in. under: another material below. faces: bottom, right, top, left (0 = nobody sees it)"""
    m = m or RED; a, b = Vector(a), Vector(b); L = (b - a).length; x = (b - a) / L
    if L > 4.8 and name not in ('sleeper', 'fret'):      # nobody has a tree that long: several lengths, a hairline between them
        k = math.ceil(L / 3.7); s = [0.] + [L * (i + random.uniform(-.16, .16)) / k for i in range(1, k)] + [L]; return [timber(a + x * (s[i] + (.0006 if i else 0)), a + x * (s[i + 1] - (.0006 if i < k - 1 else 0)), h, t, m, up, ch, (cut[0] if i == 0 else None, cut[1] if i == k - 1 else None), caps, name, n, sag, wob, under, faces) for i in range(k)][-1]
    y = Vector(up).cross(x).normalized(); z = x.cross(y); H_, W_ = h / 2, t / 2; c = min(ch, H_ * .5, W_ * .5); n = n or (1 if GAME else max(1, min(8, round(L / 1.1))))
    if GAME and min(h, t) <= (.2 if VR else .075): return _plain(a, x, y, z, L, H_, W_, m, cut, name, under, faces)
    P = [(-W_ + c, -H_), (W_ - c, -H_), (W_, -H_ + c), (W_, H_ - c), (W_ - c, H_), (-W_ + c, H_), (-W_, H_ - c), (-W_, -H_ + c)]; N = [-z, -z, y, y, z, z, -y, -y]; e0 = lambda v: 0. if cut[0] is None else math.sqrt(max(cut[0] ** 2 - v * v, 1e-6)) - .006; e1 = lambda v: L if cut[1] is None else L - math.sqrt(max(cut[1] ** 2 - v * v, 1e-6)) + .006; V, S = [], []
    for i in range(n + 1):
        q = i / n; j_ = (0., 0.) if i in (0, n) or GAME else (random.gauss(0, wob), random.gauss(0, wob) - sag * 4 * q * (1 - q))
        for v, w in P: s = e0(v) if i == 0 else e1(v) if i == n else L * q; S.append(s); V.append(a + x * s + y * (v + j_[0]) + z * (w + j_[1]))
    F, NL, UV, MI = [], [], [], []; A = [(strip_of(m if k or not under else under, 1000 * (t if k % 2 == 0 else h)), random.random()) for k in range(4)]
    def side(i, j, k, v0, v1):
        (y0, y1, pw, ph), u0 = A[k]; J = (j + 1) % 8; f = (i * 8 + j, i * 8 + J, (i + 1) * 8 + J, (i + 1) * 8 + j); F.append(f); NL.extend((N[j], N[J], N[J], N[j])); UV.extend((u0 + (S[g] if u0 < .5 else -S[g]) * 1000 / pw, 1 - (y0 + (y1 - y0) * v) / ph) for g, v in zip(f, (v0, v1, v1, v0))); MI.append(1 if under and k == 0 else 0)
    for i in range(n):
        for k in range(4):
            r = c / (t if k % 2 == 0 else h)
            if faces[k]: side(i, 2 * k, k, r, 1 - r)
            if faces[k] or faces[(k + 1) % 4]: side(i, 2 * k + 1, k, 1 - r, 1.)
    if caps:
        for i, g, on in ((0, -1, cut[0] is None), (n, 1, cut[1] is None)):
            if not on and GAME: continue
            f = [i * 8 + j for j in range(8)][::g]; F.append(tuple(f)); NL.extend([x * g] * 8); UV.extend((.31 + P[j % 8][0] / 2., .16 + P[j % 8][1]) for j in f); MI.append(0)
    return raw_mesh(name, V, F, NL, UV, [m, under] if under else [m], MI)
def _plain(a, x, y, z, L, H_, W_, m, cut, name, under, faces):
    """the same timber for the light levels: four faces, two ends"""
    s0, s1 = (0. if cut[0] is None else math.sqrt(max(cut[0] ** 2 - W_ * W_, 1e-6)) - .006), (L if cut[1] is None else L - math.sqrt(max(cut[1] ** 2 - W_ * W_, 1e-6)) + .006); V = [a + x * s + y * v + z * w for s in (s0, s1) for v, w in ((-W_, -H_), (W_, -H_), (W_, H_), (-W_, H_))]; F, NL, UV, MI = [], [], [], []
    for k, n_ in enumerate((-z, y, z, -y)):
        if not faces[k]: continue
        (y0, y1, pw, ph), u0, J = strip_of(m if k or not under else under, 1000 * 2 * (W_ if k % 2 == 0 else H_)), random.random(), (k + 1) % 4; F.append((k, J, 4 + J, 4 + k)); NL += [n_] * 4; UV += [(u0 + s * 1000 / pw, 1 - (y0 + (y1 - y0) * v) / ph) for s, v in ((s0, .02), (s0, .98), (s1, .98), (s1, .02))]; MI.append(1 if under and k == 0 else 0)
    for f, n_, on in (((3, 2, 1, 0), -x, cut[0] is None), ((4, 5, 6, 7), x, cut[1] is None)):
        if on: F.append(f); NL += [n_] * 4; UV += [(.31, .16), (.33, .16), (.33, .18), (.31, .18)]; MI.append(0)
    return raw_mesh(name, V, F, NL, UV, [m, under] if under else [m], MI)
def photo_uv(o, item, by=None):
    """texture places on the photographed page, straight from x and z of a thing made at y = 0"""
    X0, Z0 = CPL[item][:2]; S_ = CPL['side']; w = (o.data.uv_layers.get('uv') or o.data.uv_layers.new(name='uv')).data
    for l_ in o.data.loops: c = o.matrix_basis @ o.data.vertices[l_.vertex_index].co; w[l_.index].uv = ((X0 + c.x) / S_, 1 - (Z0 - c.z) / S_)
    return o
def card(x0, x1, z0, z1, d, item):
    """two sheets with holes, the front and the back of a carved thing, d apart"""
    V, F = [], []
    for s in (-1, 1): k = len(V); V += [(x, s * d / 2, z) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]; F.append((k, k + 1, k + 2, k + 3) if s < 0 else (k + 3, k + 2, k + 1, k))
    return photo_uv(mesh('card', V, F, CARVE), item)
def sill(a, b, z, h, t, m=None, ins=TE, r=None, **k):
    """a level timber on the line a b (plan), its underside at z. r: a and b are column axes, the ends are scribed to columns of that radius; else it runs ins past both points"""
    a, b = Vector((*a[:2], z + h / 2)), Vector((*b[:2], z + h / 2)); e = (b - a).normalized() * ins; return timber(a, b, h, t, m, cut=(r, r), **k) if r else timber(a - e, b + e, h, t, m, **k)
def post(x, y, z0, z1, s, m=None, g=0., ch=.009, name='post', t=None, **k): return timber((x, y, z0), (x, y, z1), t or s, s, m, up=(math.cos(g + math.pi / 2), math.sin(g + math.pi / 2), 0), ch=ch, name=name, n=1, **k)
def peg(p, d, r=.007, m=None, h=.0016):
    """the end of a wooden pin that holds a joint, a hair proud"""
    if GAME: return
    a = random.random(); p, d = Vector(p), Vector(d).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); n = 8; ring = lambda q, s: [p + d * s + (u * math.cos(a + i * math.tau / n) + v * math.sin(a + i * math.tau / n)) * r * q for i in range(n)]; V = ring(1.05, -.002) + ring(1., h * .6) + ring(.72, h); o = mesh('peg', V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)] + [tuple(2 * n + i for i in range(n)), tuple(range(n - 1, -1, -1))], m or RAW, True); w = o.data.uv_layers.new(name='uv').data; k = random.random()
    for l_ in o.data.loops: c_ = o.data.vertices[l_.vertex_index].co - p; w[l_.index].uv = (k + c_.dot(u) / 2, .2 + c_.dot(v) / 1)
    return o
def nail(x, y, z, r=.0048):
    """a forged nail driven into a board, its head a little sunk or proud"""
    n = 6; a = random.random() * 6; h = random.uniform(.0003, .0009); V = [(x + r * q * math.cos(a + i * math.tau / n), y + r * q * math.sin(a + i * math.tau / n), z + s) for q, s in ((1.1, -.002), (.82, h)) for i in range(n)]; o = mesh('nail', V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))], SOOT, True); o.data.uv_layers.new(name='uv'); return o


# ================================================================================================ painted beams
PIECE = dict(E=380, S=112, B=601, M=1379, F=4800)
def compose(L, long=False):
    """which drawn pieces fill a beam of L nominal millimetres (270 high): from the column inwards, and the stretch that is left (under 4 in 100)"""
    if long: return ['E', 'B'], 'F', L / (2 * (380 + 601) + 4800)
    b, s = min(((b, s) for b in range(3) for s in range(3)), key=lambda q: abs(2 * 380 + 1379 + 2 * (601 * q[0] + 112 * q[1]) - L) + 3 * q[1]); side = ['E'] + {(0, 0): [], (0, 1): ['S1'], (0, 2): ['S1', 'S0'], (1, 0): ['B'], (1, 1): ['B', 'S1'], (1, 2): ['S1', 'B', 'S0'], (2, 0): ['B', 'B'], (2, 1): ['B', 'S1', 'B'], (2, 2): ['S1', 'B', 'S0', 'B']}[b, s]; return side, 'M', L / (2 * 380 + 1379 + 2 * (601 * b + 112 * s))
def painted(a, b, z, h, t, pics=(0, 1), r=.155, long=False, edge=.022):
    """a beam from column axis to column axis, z = underside. pics: the main picture on the face to the right hand of someone walking from b to a (for a beam along +x: the face towards -y), and on the other face. r: radius of the columns it is scribed to"""
    a, b = Vector((*a, z + h / 2)), Vector((*b, z + h / 2)); D = (b - a).length; x = (b - a) / D; up = Vector((0, 0, 1)); y = up.cross(x); L = D - 2 * r; k = h * 1000 / 270; seq, mid, f = compose(L * 1000 / k, long); H_, W_ = h / 2, t / 2
    def run(pic, flip):
        """the pieces of one face from s = 0 to L: (s0, s1, page x at s0, page x at s1, page y)"""
        G = pic % 2; q = []; s = 0.; left = [(p, False) for p in seq]; row = left + [(mid, False)] + [(p, True) for p, _ in left[::-1]]
        for i, (p, mir) in enumerate(row):
            nm = {'E': f'E{G}', 'B': f'B{(pic + (0 if i * 2 < len(row) else 2)) % 4}', 'M': f'M{pic}'}.get(p, p)
            for nm in (('F0', 'F1') if p == 'F' else (nm,)): X0, Y0, w, _ = PLACES.get(nm, [10, 10, 100, 270]); l_ = w * k * f / 1000; q.append((s, s + l_, *((X0 + w, X0) if mir else (X0, X0 + w)), Y0)); s += l_
        return [(L - s1, L - s0, x1, x0, y0) for s0, s1, x0, x1, y0 in q[::-1]] if flip else q
    left, right = run(pics[0], False), run(pics[1], True); ks = t * 1000 / 150; nm_ = max(1, round(L * 1000 / (200 * ks))); step = L / nm_; cuts = sorted({round(v, 5) for v in [0., L] + [q[1] for q in left] + [q[1] for q in right] + [step * 5 * i for i in range(1, nm_ // 5 + 1)]}); cuts = [c for i, c in enumerate(cuts) if i == 0 or c - cuts[i - 1] > 1e-3]
    q = 1 if GAME else 3; P, N = [], []
    for cy, cz, a0 in ((W_ - edge, -H_ + edge, -90), (W_ - edge, H_ - edge, 0), (-W_ + edge, H_ - edge, 90), (-W_ + edge, -H_ + edge, 180)):
        for i in range(q + 1): e = math.radians(a0 + 90 * i / q); P.append((cy + edge * math.cos(e), cz + edge * math.sin(e))); N.append(y * math.cos(e) + up * math.sin(e))
    n = len(P); V, NL, UV, F = [], [], [], []; end = lambda v: r - math.sqrt(max(r * r - v * v, 1e-6)) + .006; crook = [0. if GAME or i in (0, len(cuts) - 1) else random.gauss(0, .0012) for i in range(len(cuts))]
    for i, c in enumerate(cuts):
        for v, w in P: s = c - end(v) if i == 0 else c + end(v) if i == len(cuts) - 1 else c; V.append(a + x * (r + s) + y * (v + crook[i]) + up * w)
    def lookup(faces, c0, c1):
        mid_ = (c0 + c1) / 2; s0, s1, x0, x1, y0 = next((p for p in faces if p[0] - 1e-4 <= mid_ <= p[1] + 1e-4), faces[-1]); g = lambda s: x0 + (x1 - x0) * (s - s0) / (s1 - s0); return g(c0), g(c1), y0
    side = PLACES.get('side', 2440.)
    for i in range(len(cuts) - 1):
        c0, c1 = cuts[i], cuts[i + 1]
        for j in range(n):
            J = (j + 1) % n; nn = N[j] + N[J]; sy, sz = nn.dot(y), nn.z; f_ = (i * n + j, i * n + J, (i + 1) * n + J, (i + 1) * n + j); F.append(f_); NL += [N[j], N[J], N[J], N[j]]
            if abs(sy) >= abs(sz) - .01: xa, xb, y0 = lookup(right if sy > 0 else left, c0, c1); W = [(xa, y0 + (H_ - P[j][1]) / h * 270), (xa, y0 + (H_ - P[J][1]) / h * 270), (xb, y0 + (H_ - P[J][1]) / h * 270), (xb, y0 + (H_ - P[j][1]) / h * 270)]
            elif sz < 0 and 'U0' in PLACES: X0, Y0, w, hh = PLACES[f'U{0 if long or pics[0] % 2 == 0 else 1}']; m0 = int((c0 + c1) / 2 / (step * 5)) * step * 5; u = lambda c: X0 + (c - m0) / step * 200; W = [(u(c0), Y0 + (P[j][0] + W_) / t * hh), (u(c0), Y0 + (P[J][0] + W_) / t * hh), (u(c1), Y0 + (P[J][0] + W_) / t * hh), (u(c1), Y0 + (P[j][0] + W_) / t * hh)]
            else: W = [(300 + c * 200, 12) for c in (c0, c0, c1, c1)]
            UV += [(u_ / side, 1 - v_ / side) for u_, v_ in W]
    if not GAME:
        for i, g in ((0, -1), (len(cuts) - 1, 1)): f_ = [i * n + j for j in range(n)][::g]; F.append(tuple(f_)); NL += [x * g] * n; UV += [(.1, .995)] * n
    return raw_mesh('beam', V, F, NL, UV, [PAINT])


# ================================================================================================ carved and sawn things
def bm_fix(o):
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()
def ribbon_scroll(pts, w, d, m, name):
    """a carved tendril: a bar bent in the plane of the board, w wide (values along it), d deep, its back rounded"""
    o = tube(pts, [q / 2 for q in w] if hasattr(w, '__len__') else w / 2, m, name, smooth=len(pts) < 10, n=(6 if name == 'curl' else 8) if not GAME else 10 if VR else 8); mw = max(w) if hasattr(w, '__len__') else w; k = d / mw; y0 = pts[0][1]
    for v in o.data.vertices: v.co.y = y0 + (v.co.y - y0) * k
    return o
def _spiral(x, z, r, a0, way, turns=1.25, k=16): k = 7 if GAME else k; return [(x + r * (1 - .86 * i / (k - 1)) * math.cos(a0 + way * turns * math.tau * i / (k - 1)), 0., z + r * (1 - .86 * i / (k - 1)) * math.sin(a0 + way * turns * math.tau * i / (k - 1))) for i in range(k)]
def _leaf(x, z, a, L, w, m, d=.020):
    """a carved leaf, domed, with a groove down the middle"""
    n = 4 if GAME else 6; c, s = math.cos(a), math.sin(a); V, F = [], []; f = lambda t: math.sin(math.pi * t ** .8) ** .8
    for i in range(n + 1):
        t = i / n; q = w / 2 * f(min(max(t, .02), .985)); cx, cz = x + L * t * c - .16 * L * math.sin(math.pi * t) * s, z + L * t * s + .16 * L * math.sin(math.pi * t) * c
        for v, y in ((-1, .0), (-.55, -d * .85), (0, -d * .55), (.55, -d * .85), (1, .0), (.55, d * .85), (0, d * .55), (-.55, d * .85)): V.append((cx - v * q * s, y, cz + v * q * c))
    F = [(i * 8 + j, (i + 1) * 8 + j, (i + 1) * 8 + (j + 1) % 8, i * 8 + (j + 1) % 8) for i in range(n) for j in range(8)] + [tuple(range(8)), tuple(n * 8 + j for j in range(7, -1, -1))]; o = mesh('leaf', V, F, m, True); bm_fix(o); o.data.uv_layers.new(name='uv'); return o
def _scallops(C, k, sag=.17):
    """an edge of round lobes between sharp notches C, bulging to the right of the way"""
    P = []
    for (x0, z0), (x1, z1) in zip(C, C[1:]):
        dx, dz = x1 - x0, z1 - z0
        for i in range(k): t = i / k; h = sag * 4 * t * (1 - t) * (1 + .35 * (.5 - t)); P.append((x0 + dx * t + dz * h, z0 + dz * t - dx * h))
    return P + [C[-1]]
QP = [(0, 0), (.62, 0), (.62, -.020)] + _scallops([(.62, -.034), (.535, -.052), (.425, -.086), (.300, -.140), (.185, -.206), (.085, -.272), (.052, -.330)][::1], 2 if VR else 4 if GAME else 7, -.17)[0:] + [(0, -.330)]
def branch(stem, t, side, r, turns, back=False, k=22):
    """a curl that leaves the stem along its own direction and winds up on the given side (1 left of the way, -1 right)"""
    n = len(stem); i = min(max(int(t * (n - 1)), 1), n - 2); p = Vector((stem[i][0], stem[i][2])); d = Vector((stem[i + 1][0] - stem[i - 1][0], stem[i + 1][2] - stem[i - 1][2])).normalized() * (-1 if back else 1); nn = Vector((-d.y, d.x)) * side; c = p + nn * r; a0 = math.atan2(-nn.y, -nn.x); P = []
    for q in range(k): e = q / (k - 1); rr = r * (1 - .80 * e ** .85); a = a0 + side * turns * math.tau * e; m = c + nn * r * .10 * e; P.append((m.x + rr * math.cos(a), 0., m.y + rr * math.sin(a)))
    return P
def acanthus(x, z, a, L, m, k=1):
    """a leaf of three tongues"""
    return [_leaf(x, z, a + da * k, L * q, L * w, m, .009) for da, q, w in ((-.62, .70, .40), (.62, .70, .40), (0., 1., .46))]
def queti():
    """the brace under a beam beside a column: a frame with a cloud edge, inside it a pierced branch whose curls all grow from one stem, gilt, on green leaves (after garden halls of the Qing; nothing behind it, one sees through)"""
    e = []; t = .046
    if CARVE and GAME:
        e = [card(0, .622, -.332, .002, .034, 'queti')]; P = QP; n = len(P)
        if not VR: c_ = (.22, -.10); V = [(c_[0] + (x - c_[0]) * k, s * t / 2, c_[1] + (z - c_[1]) * k) for s in (-1, 1) for k in (1., .90) for x, z in P]; J = lambda i: (i + 1) % n; o = mesh('queti', V, [(i, J(i), n + J(i), n + i) for i in range(n)] + [(2 * n + i, 3 * n + i, 3 * n + J(i), 2 * n + J(i)) for i in range(n)] + [(i, 2 * n + i, 2 * n + J(i), J(i)) for i in range(n)], CARVE); bm_fix(o); e.append(photo_uv(o, 'queti'))
        bpy.context.view_layer.update(); join(e, 'queti'); return
    def inner(P, w):      # the outline moved inwards by w (P runs clockwise seen from the front)
        n = len(P); Q = []
        for i in range(n):
            a, b, c = (Vector(P[(i + d) % n]) for d in (-1, 0, 1)); u, v = (b - a).normalized(), (c - b).normalized(); nu, nv = Vector((u.y, -u.x)), Vector((v.y, -v.x)); m = (nu + nv).normalized() if (nu + nv).length > 1e-6 else nu; q = b + m * w / max(.62, m.dot(nv)); Q.append((q.x, q.y))
        return Q
    def frame(P, w, t, m, name):
        Q = inner(P, w); n = len(P); V = [(x, s * t / 2, z) for s in (-1, 1) for R_ in (P, Q) for x, z in R_]; I = range(n); J = lambda i: (i + 1) % n; F = [(i, J(i), n + J(i), n + i) for i in I] + [(2 * n + i, 3 * n + i, 3 * n + J(i), 2 * n + J(i)) for i in I] + [(i, 2 * n + i, 2 * n + J(i), J(i)) for i in I] + [(n + i, n + J(i), 3 * n + J(i), 3 * n + i) for i in I]; o = mesh(name, V, F, m); bm_fix(o); o.data.uv_layers.new(name='uv'); return o, Q
    f0, q0 = frame(QP, .010, t, BLU, 'queti'); f1, q1 = frame(q0, .006, t + .004, PALEP, 'queti'); f2, _ = frame(q1, .008, t - .008, GRN, 'queti'); e += [bev(f0, .002, 2, .9), f1, f2]
    stem = [tuple(p) for p in bent([(.034, 0, -.300), (.052, 0, -.236), (.105, 0, -.180), (.185, 0, -.142), (.275, 0, -.106), (.375, 0, -.070), (.475, 0, -.046), (.588, 0, -.026)], .01, 8)[0]]; e.append(ribbon_scroll(stem, [.012 + .010 * math.sin(math.pi * min(1, i / len(stem) * 1.15)) ** .8 for i in range(len(stem))], .034, GILT, 'scroll'))
    for x, z, a, L in ((.058, -.215, 1.75, .072), (.030, -.030, -.75, .070), (.030, -.120, 1.10, .050), (.130, -.030, -.60, .060), (.150, -.160, 1.30, .062), (.128, -.172, -1.20, .050), (.232, -.028, -.60, .052), (.262, -.110, 1.20, .050), (.222, -.128, -1.05, .044), (.345, -.026, -.45, .038), (.372, -.070, 1.15, .034), (.318, -.092, -1.0, .034), (.435, -.024, -.35, .028), (.455, -.050, 1.0, .024), (.410, -.060, -.9, .024)): e += acanthus(x, z, a, L, GRN)
    for t_, side, r, turns, back in ((.225, 1, .046, 1.45, False), (.425, 1, .042, 1.45, False), (.590, 1, .030, 1.40, False), (.730, 1, .021, 1.35, False), (.840, 1, .014, 1.3, False), (.160, -1, .034, 1.40, False), (.350, -1, .027, 1.35, False), (.520, -1, .019, 1.3, False), (.670, -1, .013, 1.25, False)):
        P = branch(stem, t_, side, r, turns, back); n = len(P); e.append(ribbon_scroll(P, [r * (.30 - .15 * i / (n - 1)) for i in range(n)], .030, GILT, 'scroll')); o = lathe([(.001, -.016), (r * .20, -.013), (r * .26, 0), (r * .20, .013), (.001, .016)], GILT, (P[-1][0], 0, P[-1][2]), 12, 'bead'); o.rotation_euler.x = math.pi / 2; e.append(o)
    bpy.context.view_layer.update(); join(e, 'queti')
def fret(w, h, name, bar=.024, d=.032):
    """a fretwork frieze (step pattern) of mortised bars in a red frame, w by h, hung below a beam"""
    if CARVE and VR:
        n = max(2, round(w / (h * 1.7))); s = w / n; X0, Z0, u, v = CPL['fret']; S_ = CPL['side']; V, F, UV, NL = [], [], [], []
        for i in range(n):
            for sd in (-1, 1): k = len(V); V += [(i * s, sd * .012, -h), ((i + 1) * s, sd * .012, -h), ((i + 1) * s, sd * .012, 0), (i * s, sd * .012, 0)]; F.append((k, k + 1, k + 2, k + 3) if sd < 0 else (k + 3, k + 2, k + 1, k)); q = [(X0 / S_, 1 - (Z0 + v) / S_), ((X0 + u) / S_, 1 - (Z0 + v) / S_), ((X0 + u) / S_, 1 - Z0 / S_), (X0 / S_, 1 - Z0 / S_)]; UV += q if sd < 0 else q[::-1]; NL += [(0, sd, 0)] * 4
        join([raw_mesh('fret', V, F, NL, UV, [CARVE])], name); return
    P = []; B = lambda a, b, m=None, k=1.: P.append(timber((a[0], 0, a[1]), (b[0], 0, b[1]), bar * k, d * k, m or GRN, up=(0, 0, 1) if abs(b[0] - a[0]) > abs(b[1] - a[1]) else (1, 0, 0), ch=.004, caps=False, name='fret', n=1)); f = .5 * bar
    B((0, -f), (w, -f), RED, 1.15); B((0, -h + f), (w, -h + f), RED, 1.15); B((f, -bar), (f, -h + bar), RED, 1.15); B((w - f, -bar), (w - f, -h + bar), RED, 1.15); n = max(2, round(w / (h * 1.7))); s = w / n
    for i in range(n):
        x = i * s; a, b = x + s * .26, x + s * .74; m = x + s / 2; mm = GRN if i % 2 == 0 else BLU; [B(*q, m=RED if q[0][0] == q[1][0] == m else mm) for q in (((a - f, -h * .28), (b + f, -h * .28)), ((a - f, -h * .72), (b + f, -h * .72)), ((a, -h * .28 - f), (a, -h * .72 + f)), ((b, -h * .28 - f), (b, -h * .72 + f)), ((x + (bar if i == 0 else f), -h * .5), (a - f, -h * .5)), ((b + f, -h * .5), (x + s - (bar if i == n - 1 else f), -h * .5)), ((m, -bar), (m, -h * .28 + f)), ((m, -h * .72 - f), (m, -h + bar)), ((a + f, -h * .5), (b - f, -h * .5)))]; i and B((x, -bar), (x, -h + bar), BLU if i % 2 == 0 else GRN)
        if not VR:
            for sd in (-1, 1): P.append(lathe([(.001, -.004), (.018, -.003), (.022, .002), (.012, .008), (.001, .010)], GILT, (m, sd * d / 2, -h * .5), 14, 'boss')); P[-1].rotation_euler.x = -sd * math.pi / 2
    bpy.context.view_layer.update(); join(P, name)
def drum():
    """the stone under a column: a square plinth, a drum with a row of studs above and below, everything a little worn"""
    o = [box((0, 0, .03), (.74, .74, .06), STONE, 'plinth_stone', w=.010), lathe(DP[:-1], DRUM, n=48 if VR else 56 if GAME else 96, name='drum'), lathe([(.2505, .3385), (.246, .3404), (.01, .3404)], STONE, n=48 if VR else 56 if GAME else 96, name='drum')]; drum_uv(o[1], DP[:-1]); GAME and [planar_uv(q, .75) for q in (o[0], o[2])]
    for z, q in ((.118, .306), (.282, .306)):
        for i in range(0 if GAME else 36):      # the light levels have them on the page
            a = i * math.tau / 36; s = lathe([(.0125, -.002), (.0115, .004), (.0078, .0085), (.001, .0105)], STONE, (0, 0, 0), 8, 'stud'); d = Vector((math.cos(a), math.sin(a), -.62 if z < .2 else .62)); s.rotation_mode = 'QUATERNION'; s.rotation_quaternion = d.to_track_quat('Z', 'Y'); s.location = (q * math.cos(a), q * math.sin(a), z); o.append(s)
    bpy.context.view_layer.update(); join(o, 'drum')
DP = [(.262, .060), (.274, .067), (.275, .080), (.264, .088), (.290, .104), (.319, .135), (.334, .168), (.339, .200), (.334, .232), (.319, .265), (.290, .294), (.264, .308), (.272, .314), (.272, .326), (.262, .336), (.250, .340), (.01, .340)]
if GAME: DP = [DP[i] for i in ((0, 4, 5, 7, 9, 10, 14, 16) if VR else (0, 2, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16))]
def planar_uv(o, metres):
    """texture places straight from the place: each face looks along its main axis"""
    w = o.data.uv_layers['uv'].data
    for p in o.data.polygons:
        a = max(range(3), key=lambda k: abs(p.normal[k])); i, j = ((1, 2), (0, 2), (0, 1))[a]
        for l_ in p.loop_indices: c = o.data.vertices[o.data.loops[l_].vertex_index].co; w[l_].uv = (c[i] / metres + .5, c[j] / metres + .5)
def drum_uv(o, R):
    """twice round, up along its outline"""
    d = o.data; w = d.uv_layers['uv'].data; L_ = np.interp([z for _, z in R], (.060, .080, .088, .104, .135, .168, .200, .232, .265, .294, .308, .314, .326, .336, .340, .3401), (0, .027, .0405, .071, .1135, .1497, .182, .2145, .2508, .2918, .3213, .3313, .3433, .3574, .3700, .40)); n = len(d.vertices) // len(R)
    for p in d.polygons:
        a0 = math.atan2(p.center.y, p.center.x)
        for l_ in p.loop_indices: k = d.loops[l_].vertex_index; v = d.vertices[k].co; a = math.atan2(v.y, v.x); a += math.tau * round((a0 - a) / math.tau); w[l_].uv = (a / math.tau * 2, min(.998, float(L_[k // n]) / .42)) if len(p.loop_indices) == 4 else (v.x, .97)
def baluster(): p = post(0, 0, 0, .72, .022, RED, ch=.004, name='baluster'); join([p], 'baluster')      # a plain square bar


# ================================================================================================ railings
def bud(p, k=1.):
    """a turned lotus bud on a post: carved, gilt"""
    if GAME: return lathe([(.050 * k, 0), (.032 * k, .032), (.055 * k, .082), (.044 * k, .120), (.001, .156)] if VR else [(.045 * k, 0), (.052 * k, .012), (.031 * k, .030), (.050 * k, .060), (.055 * k, .084), (.044 * k, .120), (.020 * k, .145), (.001, .158)], GILT, p, 24, 'bud')
    return lathe([(.040 * k, 0), (.051 * k, .005), (.052 * k, .014), (.041 * k, .022), (.031 * k, .030), (.034 * k, .040), (.049 * k, .058), (.055 * k, .080), (.053 * k, .100), (.042 * k, .122), (.026 * k, .140), (.011 * k, .152), (.001, .158)], GILT, p, 40, 'bud', 8, .07)
def rail(a, b, z, end=(1, 1), h=.94, m=None, r=None):
    """a railing: posts on a ground sill, a round handrail tenoned into them, a painted panel framed between two rails, a vase and a cloud bracket carry the handrail. end: 1 = a post of its own, 0 = it runs into a column (a, b = the column's axis, r its radius)"""
    m = m or RED; a, b = Vector((*a[:2], 0)), Vector((*b[:2], 0)); e = (b - a).normalized(); g = math.atan2(e.y, e.x); A, B_ = a + e * (0 if end[0] or r is None else r), b - e * (0 if end[1] or r is None else r); L = (B_ - A).length; n = max(1, round(L / 1.28)); P = .092; hp = .24; up = lambda z_: Vector((0, 0, z_)); s_ = Vector((-e.y, e.x, 0))
    timber(A - e * (P / 2 if end[0] else .004) + up(z + .035), B_ + e * (P / 2 if end[1] else .004) + up(z + .035), .07, .10, m, name='ground_rail', faces=(0 if GAME else 1, 1, 1, 1))
    for i in range(n + 1):
        if (i == 0 and not end[0]) or (i == n and not end[1]): continue
        p = A + (B_ - A) * i / n + s_ * random.gauss(0, .0012); post(p.x, p.y, z + .07, z + h + .11, P, m, g); bud((p.x, p.y, z + .11 + h)); 0 < i < n and [peg(p + s_ * s * (P / 2) + up(z + q), s_ * s, .006, m) for s in (-1, 1) for q in (.19, .485, h)]
    for i in range(n):
        in0, in1 = i == 0 and not end[0], i == n - 1 and not end[1]; p = A + (B_ - A) * i / n + e * (0 if in0 else P / 2); q = A + (B_ - A) * (i + 1) / n - e * (0 if in1 else P / 2); w_ = (q - p).length; c = (p + q) / 2; tube([p - e * (.006 if in0 else .022) + up(z + h), c + up(z + h - random.uniform(0, .003)), q + e * (.006 if in1 else .022) + up(z + h)], .034, m, 'handrail', smooth=False, n=16)
        for z_ in (.17, .17 + hp + .05): timber(p - e * (.004 if in0 else .012) + up(z + z_ + .025), q + e * (.004 if in1 else .012) + up(z + z_ + .025), .05, .058, m, n=1)
        k = max(2, 2 * round(w_ / (.5 * hp / .226) - .32)); fw = min(k * .25 * hp / .226, w_ - .10); k = max(2, round(fw / (.25 * hp / .226))); fw = k * .25 * hp / .226; m0, m1 = c - e * fw / 2, c + e * fw / 2; painted_panel(m0, m1, z + .22, hp, .026, k)
        for s0, s1 in ((p, m0), (m1, q)): (s1 - s0).length > .02 and timber(s0 + up(z + .22 + hp / 2), s1 + up(z + .22 + hp / 2), hp + .004, .040, m, ch=.004, n=1, name='stile')
        for t_ in ((.5,) if w_ < .9 else (.27, .73)): o = p + e * w_ * t_; put('strut', (o.x, o.y, z + .51), g, (1, 1, (h - .030 - .51) / .40))
def painted_panel(a, b, z, h, t, n):
    d = b - a; row = 250 * random.randrange(4) if VINE_ROWS else 250; c = (a + b) / 2; L = d.length; o = box((c.x, c.y, z + h / 2), (L, t, h), VINE, 'panel', math.atan2(d.y, d.x), w=0); d_ = o.data; w = d_.uv_layers['uv'].data
    for p in d_.polygons:
        s = -1 if p.normal.y > 0 else 1
        for q in p.loop_indices: v = d_.vertices[d_.loops[q].vertex_index].co; w[q].uv = (s * v.x / L * n * .25 + n * .125, 1 - (row + 2 + (.5 - v.z / h) * 226) / 1000) if abs(p.normal.y) > .9 else (.5, 1 - (row + 8) / 1000)
def strut():
    """between rail and handrail: a turned vase in green with gilt rings, on it a cloud bracket sawn from a board (the old bulb-neck and cloud of the building manuals; the agents had gilt forks there). 400 mm high"""
    if CARVE and GAME:
        v = lathe([(.028, .004), (.020, .022), (.031, .085), (.026, .126), (.015, .158), (.019, .176), (.013, .190)] if not VR else [(.026, 0), (.031, .09), (.014, .188)], CARVE, n=16 if not VR else 16, name='vase'); photo_uv(v, 'strut'); H = [(.013, .186), (.045, .212), (.078, .262), (.128, .280), (.158, .322), (.122, .348), (.104, .368), (.150, .402)]; o = slab([(x, z) for x, z in [(-x, z) for x, z in H] + H[::-1]], .030, CARVE, 'cloud') if not VR else card(-.165, .165, .184, .402, .026, 'strut')
        if not VR: bm_fix(o); photo_uv(o, 'strut'); e_ = [v, card(-.165, .165, .184, .402, .034, 'strut')]; bpy.data.objects.remove(o)
        else: e_ = [v, o]
        bpy.context.view_layer.update(); join(e_, 'strut'); return
    e = [lathe([(.026, 0), (.028, .004), (.028, .014), (.020, .020), (.017, .030), (.024, .052), (.031, .078), (.032, .100), (.026, .126), (.017, .148), (.014, .162), (.019, .172), (.019, .182), (.014, .188)], GRN, n=20, name='vase')]
    for z, r in ((.017, .0265), (.176, .0205)): VR or e.append(lathe([(r - .002, -.0055), (r + .0015, -.003), (r + .0015, .003), (r - .002, .0055)], GILT, (0, 0, z), 20, 'ring'))
    arc = lambda P, k=4: [tuple(p) for p in bent([(x, 0, z) for x, z in P], .01, k)[0]]; H = [(x, z) for A in (arc([(.012, .184), (.018, .200), (.038, .214), (.058, .234), (.070, .260)]), arc([(.074, .262), (.100, .258), (.130, .270), (.152, .294), (.158, .322), (.146, .346), (.122, .350), (.108, .334), (.116, .318)]), arc([(.110, .312), (.094, .322), (.090, .344), (.102, .366), (.128, .380), (.150, .386), (.152, .402)])) for x, _, z in A]; Q = [(-x, z) for x, z in H] + H[::-1]; t = .034
    def moved_in(P, w):
        n = len(P); R_ = []
        for i in range(n): a, b, c = (Vector(P[(i + d) % n]) for d in (-1, 0, 1)); u, v = (b - a).normalized(), (c - b).normalized(); m = Vector((u.y, -u.x)) + Vector((v.y, -v.x)); m = m.normalized() if m.length > 1e-6 else Vector((u.y, -u.x)); q = b + m * w / max(.6, m.dot(Vector((v.y, -v.x)))); R_.append((q.x, q.y))
        return R_
    o = slab(Q, t, GILT, 'cloud'); bm_fix(o); e.append(bev(o, .002, 1, .9)); q_ = moved_in(Q, .0065); q_ = q_ if abs(q_[0][0]) < abs(Q[0][0]) + .02 and max(x for x, _ in q_) < max(x for x, _ in Q) else moved_in(Q, -.0065); c = slab(q_, t + .003, GRN, 'cloud_field'); bm_fix(c); e.append(c)
    if not VR:
        for y_ in (-.0185, .0185):      # a gilt line runs up from the neck into each lobe and winds up there; a bud between them
            for s in (-1, 1): L_ = [(s * a, y_, b) for a, b in ((.004, .206), (.020, .232), (.046, .258), (.078, .274), (.104, .284))] + [(s * (.1235 + .0235 * (1 - .82 * (q / 21) ** .9) * math.cos(-2.05 + 1.42 * math.tau * q / 21)), y_, .3075 + .0235 * (1 - .82 * (q / 21) ** .9) * math.sin(-2.05 + 1.42 * math.tau * q / 21)) for q in range(22)]; L_ = [tuple(v) for v in bent(L_[:5] + L_[5:8], .01, 3)[0]][:-1] + L_[7:]; k_ = len(L_); o = tube(L_, [.0016 + .0022 * math.sin(math.pi * min(1., (i + 1) / k_ * 1.02)) ** .7 for i in range(k_)], GILT, 'curl', smooth=False, n=5); e.append(o)
            e.append(ribbon_scroll([(0, y_, z) for z in (.262, .290, .322, .356)], [.004, .017, .011, .002], .008, GILT, 'curl')); e += [ribbon_scroll([(s * a, y_, b) for a, b in ((.004, .268), (.020, .292), (.028, .322))], [.003, .008, .002], .006, GILT, 'curl') for s in (-1, 1)]
    bpy.context.view_layer.update(); join(e, 'strut')
def col_uv(o, h):
    """a column gets its own page once round and once from top to bottom, turned at random"""
    d = o.data; w = d.uv_layers['uv'].data; k = random.random()
    for p in d.polygons:
        a0 = math.atan2(p.center.y, p.center.x)
        for q in p.loop_indices: v = d.vertices[d.loops[q].vertex_index].co; a = math.atan2(v.y, v.x); a += math.tau * round((a0 - a) / math.tau); w[q].uv = (a / math.tau + k, v.z / h)
def mitred(P, b, d, m, ch=.004, name='lattice'):
    """a closed frame of bars b wide and d deep, mitred at every corner; P = corners in x, z (made at y = 0)"""
    n = len(P); Q = [Vector((x, z)) for x, z in P]; V, F, NL, UV = [], [], [], []; H_, W_ = d / 2, b / 2; C = [(-W_ + ch, -H_), (W_ - ch, -H_), (W_, -H_ + ch), (W_, H_ - ch), (W_ - ch, H_), (-W_ + ch, H_), (-W_, H_ - ch), (-W_, -H_ + ch)]; Nn = [(0, -1), (0, -1), (1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0)]
    for i in range(n):
        a, c = Q[i], Q[(i + 1) % n]; e = (c - a).normalized(); nn = Vector((e.y, -e.x)); L = (c - a).length; t = [math.tan(.5 * u.angle_signed(v)) for u, v in (((a - Q[i - 1]).normalized(), e), (e, (Q[(i + 2) % n] - c).normalized()))]; k = len(V); (y0, y1, pw, ph), u0 = strip_of(m, b * 1000), random.random()
        for j, (s, tj) in enumerate(((0., t[0]), (L, t[1]))):
            for v, w in C: q = a + e * (s + (v * tj if j == 0 else -v * tj)) + nn * v; V.append((q.x, w, q.y))
        for j in range(8):
            J = (j + 1) % 8; F.append((k + j, k + J, k + 8 + J, k + 8 + j)); NL += [Vector((nn.x * Nn[g][0], Nn[g][1], nn.y * Nn[g][0])) for g in (j, J, J, j)]; r0, r1 = ((ch / b, 1 - ch / b) if j % 2 == 0 else (1 - ch / b, 1.)); UV += [(u0 + s / 2, 1 - (y0 + (y1 - y0) * r) / ph) for s, r in ((0, r0), (0, r1), (L, r1), (L, r0))]
    o = raw_mesh(name, V, F, NL, UV, [m]); f0 = o.data.polygons[0]; return o
def bar2(p, q, t=.034, d=.05, m=None): a, b = Vector((p[0], YW, p[1])), Vector((q[0], YW, q[1])); return timber(a, b, t, d, m or RED, up=(0, 0, 1) if abs(b.x - a.x) > abs(b.z - a.z) else (1, 0, 0), ch=.005, name='lattice', n=1)      # a lattice bar in the plane of the gate wall
def deck(xa, xb, ya, yb, z, t=.05, m=None, joists=(), below=None, turn=False):
    """boards along x, none quite like its neighbour: 235 to 335 wide, gaps where they have shrunk, butted on a joist, two nails to every joist (joists: their x places). turn: the whole thing runs along y (give x for y)"""
    m = m or FLOOR; y = ya; at_ = (lambda u, v, w: (v, u, w)) if turn else (lambda u, v, w: (u, v, w))
    while y < yb - .01:
        w = min(random.uniform(.235, .335), yb - y); w = yb - y if yb - y - w < .12 else w; gap = random.choice((.002, .003, .003, .004, .006)); x = xa; first = True
        while x < xb - .01:
            e_ = x + random.uniform(2.4, 4.6) * (random.uniform(.35, 1.) if first else 1.); e_ = min((j for j in joists if j > x + .8), key=lambda j: abs(j - e_), default=e_); e_ = xb if xb - e_ < .7 else e_; first = False; dz = random.gauss(0, .0012); dz1 = dz + random.gauss(0, .0008); g = random.gauss(0, .0007)
            timber(at_(x + .001, y + w / 2 + g, z - t / 2 + dz), at_(e_ - .0015, y + w / 2 - g, z - t / 2 + dz1), t, w - gap, m, ch=.0035, name='board', wob=.0002, under=below, faces=(1 if below or not GAME else 0, 1, 1, 1))
            if not GAME:
                for j in joists:
                    if x - .02 < j < e_ + .02: jx = j + (.022 if j - x < .02 else -.022 if e_ - j < .02 else random.gauss(0, .006)); [nail(*at_(jx + random.gauss(0, .004), y + q + random.gauss(0, .005), z + dz + (dz1 - dz) * (jx - x) / (e_ - x) + .0002)) for q in (.045, w - .05)]
            x = e_
        y += w
MAKE.update(queti=queti, drum=drum, baluster=baluster, strut=strut)


# ================================================================================================ the roof's own things: only until roof.py has its own
def arm(L, h, t, m, name):
    """gong: a bracket arm; its ends curve up in facets, a pale line follows the edge, a notch on top carries the blocks"""
    e = 1.9 * K; P = [(-L / 2, h), (-L / 2, h * .52)] + [(-L / 2 + e * (1 - math.cos(a)), h * .52 * (1 - math.sin(a))) for a in [math.pi / 2 * i / 5 for i in range(1, 6)]] + [(L / 2 - e * (1 - math.cos(a)), h * .52 * (1 - math.sin(a))) for a in [math.pi / 2 * i / 5 for i in range(5, 0, -1)]] + [(L / 2, h * .52), (L / 2, h)]
    n = len(P); c = [(x * (1 - .030 / L), h * .5 + (z - h * .5) * (1 - .022 / h)) for x, z in P]; o = slab(P[::-1], t, LINE, name); smooth_part(o, .003, 2); i = slab(c[::-1], t + .004, m, name + '_field'); smooth_part(i, .0015, 1); return [o, i]
def block(s, h, m, name):
    """dou: a bearing block, square above, hollowed towards its foot"""
    prof = [(.70, 0), (.71, .08), (.75, .2), (.83, .32), (.97, .40), (1, .42), (1, 1)]; v = []; f = []
    for r, z in prof: v += [(x * s / 2 * r, y * s / 2 * r, z * h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for j in range(len(prof) - 1): f += [(4 * j + i, 4 * j + (i + 1) % 4, 4 * j + 4 + (i + 1) % 4, 4 * j + 4 + i) for i in range(4)]
    o = mesh(name, v, f + [(3, 2, 1, 0), tuple(4 * len(prof) - 4 + i for i in range(4))], m); return smooth_part(o, .004, 2)
def bracket_set(name, steps, out=True):
    """dougong: big block, then layer by layer an arm along the wall and an arm outward, small blocks on every arm end; the last outward arm ends in a beak (ang)"""
    P = moved(block(3 * K, 2 * K, BLUEP, 'dou'), (0, 0, 0)); z = 1.2 * K; ah = 1.4 * K
    for s in range(steps + 1):
        c, g = (BLUEP, GREENP) if s % 2 else (GREENP, BLUEP); zz = z + s * 2 * K
        for q in range(-s, s + 1) if s < 2 else (-s, 0, s):
            for L in ((6.2 * K,) if (abs(q) == s) else (9.2 * K,)):
                P += moved(arm(L, ah, K, c, 'gong'), (0, q * 3 * K, zz), 0); P += sum((moved(block(1.45 * K, K, g, 'sheng'), (x, q * 3 * K, zz + ah - .35 * K)) for x in (-L / 2 + .7 * K, L / 2 - .7 * K)), [])
        if s < steps: L = (s + 1) * 6 * K + 1.5 * K; P += moved(arm(L, ah * 1.05, K, g, 'qiao'), (0, 0, zz), math.pi / 2); P += sum((moved(block(1.7 * K, K, c, 'shiba'), (0, y, zz + ah - .3 * K)) for y in (-(s + 1) * 3 * K, (s + 1) * 3 * K)), [])
        else:
            L = steps * 3 * K; Q = [(-L, ah), (-L, 0), (L + 1.2 * K, 0), (L + 3.4 * K, -1.1 * K), (L + 4.3 * K, -1.25 * K), (L + 4.2 * K, -.75 * K), (L + 2.9 * K, .35 * K), (L + 2.0 * K, ah)]; o = smooth_part(slab(Q, K, g, 'ang'), .004, 2); P += moved(o, (0, 0, zz), -math.pi / 2)
    join(P, name); return z + steps * 2 * K + ah + .6 * K
TL, TP = .30, .235
def tiles():
    v = []; f = []; n = 9
    for i in range(n + 1):
        a = math.pi * i / n
        for y, r, z in ((0, .066, .012), (TL * 1.06, .058, .0)): v += [(-r * math.cos(a), y, z + r * math.sin(a) * 1.05 + .012)]
    f += [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]; f.append(tuple(2 * i for i in range(n, -1, -1))); o = mesh('cover', v, f, TILE, True); o.data.set_sharp_from_angle(angle=1.0); s = [o]; v = []; f = []
    for i in range(n + 1): x = (-.5 + i / n) * (TP + .01); z = .050 * (2 * x / TP) ** 2 - .012; v += [(x, -.012, z + .014), (x, TL * 1.08, z), (x, -.012, z + .002)]
    f += [(3 * i, 3 * i + 3, 3 * i + 4, 3 * i + 1) for i in range(n)] + [(3 * i + 2, 3 * i + 5, 3 * i + 3, 3 * i) for i in range(n)]; p = mesh('pan', v, f, TILE, True); p.data.set_sharp_from_angle(angle=1.0); p.location.x = TP / 2; s.append(p); bpy.context.view_layer.update(); join(s, 'tile')
    c = lathe([(.074, 0), (.075, .012), (.066, .018), (.062, .012), (.040, .011), (.034, .018), (.018, .021), (.001, .022)], TILE, n=32, name='wadang'); c.rotation_euler.x = math.pi / 2; c.location = (0, .0, .044); Q = [(-TP / 2, .040), (-TP * .32, .012), (0, -.004), (TP * .32, .012), (TP / 2, .040), (TP * .47, -.010), (TP * .30, -.045), (TP * .13, -.062), (0, -.092), (-TP * .13, -.062), (-TP * .30, -.045), (-TP * .47, -.010)]
    d = smooth_part(slab(Q, .016, TILE, 'drip'), .004, 2); d.location = (TP / 2, -.010, 0); bpy.context.view_layer.update(); join([c, d], 'tile_end')
def beast():
    """a small seated guardian for the corner ridges, plain enough to read as one at ten metres"""
    b = lathe([(.05, 0), (.062, .02), (.060, .06), (.046, .10), (.036, .125), (.001, .13)], TILE, n=20, name='b'); h = lathe([(.001, 0), (.022, .006), (.033, .025), (.030, .045), (.016, .058), (.001, .062)], TILE, (0, -.022, .118), 18, 'h'); s = lathe([(.018, 0), (.016, .02), (.010, .03), (.001, .032)], TILE, (0, -.048, .146), 14, 's'); s.rotation_euler.x = math.pi / 2; e = [b, h, s] + [tube([(x, -.01, .165), (x * 1.5, .0, .195)], [.008, .002], TILE, 'ear') for x in (-.018, .018)] + [tube([(x, -.045, .09), (x * 1.1, -.058, .04), (x * 1.1, -.062, .004)], [.014, .011, .014], TILE, 'leg') for x in (-.024, .024)] + [tube([(0, .045, .03), (0, .075, .08), (0, .055, .13), (0, .075, .16)], [.014, .016, .012, .003], TILE, 'tail')]; bpy.context.view_layer.update(); join(e, 'beast')
MAKE.update(dougong=lambda: bracket_set('dougong', 2), dougong_small=lambda: bracket_set('dougong_small', 1), tile=tiles, tile_end=tiles, beast=beast)
