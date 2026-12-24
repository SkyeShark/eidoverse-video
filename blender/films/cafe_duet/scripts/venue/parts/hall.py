"""hall.py: stage, columns, beams, gallery, railings and benches: their layout (a U open to the lake), built the way a carpenter would raise it. Every part ends IN or ON another one."""
use('_hallmats'); use('_timber')
# ---- stage: a base, sleepers, boards nailed to them, a frame of dressed timber round the edge
fx, fy0, fy1 = X + .45, YF - .22, YB + .42; ex, ey0, ey1 = fx - .08, fy0 + .08, fy1 - .08; SLEEP = [-ex + .06 + (2 * ex - .12) * i / 25 for i in range(26)]
box((0, (ey0 + ey1) / 2, (T + F - .11) / 2), (2 * ex, ey1 - ey0, F - .11 - T), RAW, 'under', w=0)
for x in SLEEP: timber((x, ey0, F - .08), (x, ey1, F - .08), .06, .09, RAW, name='sleeper', n=1)
def cramp(p, along, out):
    """a forged iron cramp across a joint, its ends driven into the wood"""
    if GAME: return
    a, o = Vector(along), Vector(out); p = Vector(p); w = .072; q = [p - a * w - o * .012, p - a * w + o * .0035, p + o * .0042, p + a * w + o * .0035, p + a * w - o * .012]; tube(q, .0062, SOOT, 'cramp', smooth=False, n=8)
def edge(a, b, out):
    """the rim of the stage: a base timber on the stone, on it a nosing with a round edge that covers the ends of the boards; several lengths, their joints apart from each other"""
    a, b, o = Vector((*a, 0)), Vector((*b, 0)), Vector((*out, 0)); up = Vector((0, 0, 1)); timber(a - o * .012 + up * (T + .080), b - o * .012 + up * (T + .080), .160, .136, REDOLD, ch=.010, name='edge'); L = (b - a).length; k = math.ceil(L / 3.4); e = (b - a) / L; s = [0.] + [L * (i + random.uniform(-.2, .2)) / k for i in range(1, k)] + [L]
    for i in range(k): timber(a + e * (s[i] + (.0008 if i else 0)) + up * (F - .074), a + e * (s[i + 1] - (.0008 if i < k - 1 else 0)) + up * (F - .074), .172, .176, REDOLD, ch=.024, name='nosing'); i and cramp(a + e * s[i] + o * .088 + up * (F - .080), e, o)
edge((-fx - .08, fy0), (fx + .08, fy0), (0, -1)); edge((-fx - .08, fy1), (fx + .08, fy1), (0, 1)); edge((-fx, ey0 + .008), (-fx, ey1 - .008), (-1, 0)); edge((fx, ey0 + .008), (fx, ey1 - .008), (1, 0))
deck(-ex, ex, ey0, ey1, F, joists=SLEEP)
# ---- columns on drum stones: every one has aged in its own way; the worst stand where the rain comes in
def column(x, y, z, h, r, base):
    z0 = z + (.34 if base else .0); hh = h - (z0 - z); out = abs(x) > XI + .1 or y > YW + .1; w = random.random(); k = (1 if w < .55 else 2) if out else (0 if w < .72 else 1); o = lathe([(r * .985, 0), (r, .02)] + [(rad(t * hh, hh, r), t * hh) for t in (.15, .3, .45, .6, .75, .9, 1.)], COLMATS[k], (x, y, z0), 48, 'column'); col_uv(o, hh)
    if not GAME:      # no trunk is a perfect circle
        a0, a1 = random.uniform(0, 6), random.uniform(0, 6)
        for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); q = 1 + .006 * math.sin(2 * a + a0 + v.co.z) + .004 * math.sin(3 * a + a1 - 1.7 * v.co.z); v.co.x *= q; v.co.y *= q
    if base: put('drum', (x, y, z), random.choice((0, math.pi / 2, math.pi)))
    else: lathe([(r * 1.02, 0), (r * 1.20, 0), (r * 1.24, .010), (r * 1.20, .022), (r * 1.10, .030), (r * 1.10, .038), (r * 1.02, .046)], REDOUT if out else RED, (x, y, z), 40, 'shoe')
for x, y in COLS: column(x, y, F, H1 - .12, RC, True); column(x, y, L1, H2, RC * .92, False)
# ---- bays: which columns carry a beam between them. The pictures change from bay to bay
def small_queti():
    """the same brace, plainer, for the friezes high up"""
    if CARVE: join([card(0, .622, -.332, .002, .034, 'queti')], 'queti_small'); return
    e = []; P = [(x, z) for x, z in QP[::2]] + [QP[-1]] if QP[-1] not in QP[::2] else QP[::2]; o = slab(P[::-1], .030, BLU, 'queti'); bm_fix(o); C_ = (.24, -.10); i_ = slab([(C_[0] + (x - C_[0]) * .92, C_[1] + (z - C_[1]) * .84) for x, z in P[::-1]], .034, GRN, 'queti'); bm_fix(i_); e += [o, i_]
    for sd in (-1, 1) if not VR else (): e += [ribbon_scroll([(x, sd * .018, z) for x, z in ((.04, -.27), (.10, -.19), (.22, -.13), (.36, -.08), (.56, -.03))], [.010, .015, .015, .012, .007], .010, GILT, 'scroll')] + [ribbon_scroll([(x_, sd * .018, z_) for x_, _, z_ in _spiral(x, z, r, a0, way, 1.2, 9)], r * .24, .009, GILT, 'scroll') for x, z, r, a0, way in ((.085, -.085, .052, -1.6, 1), (.205, -.065, .040, -1.4, -1), (.330, -.048, .028, -1.5, 1), (.150, -.215, .028, 2.2, -1))]
    bpy.context.view_layer.update(); join(e, 'queti_small')
MAKE['queti_small'] = small_queti
def frieze(a, b, z, h):
    L = (Vector(b) - Vector(a)).length; k = f'fret_{round(L * 200)}_{round(h * 100)}'
    if k not in PARTS: fret(L, h, k)
    d = Vector(b) - Vector(a); put(k, (*a, z), math.atan2(d.y, d.x))
RL, RU = rad(3, 3.3, RC), rad(2.6, 2.8, RC * .92); inwards = lambda a, b: 1 if (a[1] == b[1] and a[1] > 0) else 0
for i, (a, b) in enumerate(BAYS):
    near, far = (i * 3 + (i // 3)) % 4, (i * 3 + 2 + i // 5) % 4; near = {3: 1, 4: 3, 5: 0, 6: 2, 7: 1}.get(i, near); g = math.atan2(b[1] - a[1], b[0] - a[0]); out = abs(a[0]) > XI and abs(b[0]) > XI or a[1] == YB == b[1]; m = REDOUT if out else RED
    painted(a, b, L1 - .42, .27, .15, (near, far), RL); sill(a, b, L1 - .15, .10, .20, m, r=RL); p, q = clear(a, b, RL); wall = a[1] == YW == b[1] and abs(a[0]) <= XI and abs(b[0]) <= XI
    if not wall: put('queti', (*p, L1 - .42), g); put('queti', (*q, L1 - .42), g + math.pi)
    painted(a, b, L2 - .33, .25, .14, ((near + 1) % 4, (far + 1) % 4), RU); sill(a, b, L2 - .08, .08, .24, m, r=RU); p, q = clear(a, b, RU - .003); frieze(p, q, L2 - .33, .27); [setattr(o, 'visible_shadow', False) for s in (1, -1) for o in put('queti_small', (*(p if s > 0 else q), L2 - .60), g if s > 0 else g + math.pi, (.46, 1., .46))]
a, b = (-XI, YA), (XI, YA); p, q = clear(a, b, RU - .003); painted(a, b, L2 - .46, .38, .20, (0, 0), RU, long=True, edge=.030); sill(a, b, L2 - .08, .08, .26, r=RU); frieze(p, q, L2 - .46, .30); [put('queti', (*(p if s < 0 else q), L2 - .76), 0 if s < 0 else math.pi, .75) for s in (-1, 1)]      # small: the upper candles burn 12 cm below them (their flames end at L2 - 1.13), and years of soot lie on them (_hallmats.mineral)
# ---- gallery: joists let into the beams, boards on them (their undersides never saw paint), a moulded edge
def gallery(xa, xb, ya, yb):
    alongx = (xb - xa) > (yb - ya); n = round(((xb - xa) if alongx else (yb - ya)) / .46); J = [(xa + (xb - xa) * i / n) if alongx else (ya + (yb - ya) * i / n) for i in range(1, n)]
    for v in J: timber((v, ya + .092, L1 - .10), (v, yb - .092, L1 - .10), .10, .08, RAW, name='joist', n=1) if alongx else timber((xa + .092, v, L1 - .10), (xb - .092, v, L1 - .10), .10, .08, RAW, name='joist', n=1)
    return J
e = GE; J = gallery(-X, X, YW, YB); deck(-X - e, X + e, YW - e, YB + e, L1, joists=[-X - e + .05] + J + [X + e - .05], below=RAW)
for s in (-1, 1): xa, xb = sorted((s * XI, s * X)); J = gallery(xa, xb, YA, YW); deck(YA - e, YW - e, xa - e, xb + e, L1, joists=[YA - e + .05] + J + [YW - e - .05], below=RAW, turn=True)
RIM = [((-X - e, YB + e), (X + e, YB + e), 1), ((-XI + e, YW - e), (XI - e, YW - e), 0)] + [((s * (X + e), YA - e), (s * (X + e), YB + e), 1) for s in (-1, 1)] + [((s * (XI - e), YA - e), (s * (XI - e), YW - e), 0) for s in (-1, 1)] + [((min(s * (XI - e), s * (X + e)), YA - e), (max(s * (XI - e), s * (X + e)), YA - e), 0) for s in (-1, 1)]
for a, b, out in RIM: m = REDOUT if out else RED; ins = .03 if a[1] == b[1] else -.03; sill(a, b, L1 - .14, .146, .06, m, ins=ins, ch=.010); sill(a, b, L1 - .19, .05, .036, GILT, ins=.018 if a[1] == b[1] else -.018, ch=.012)
o_ = GO; R_ = lambda a, b, ends, m: rail(a, b, L1, ends, m=m); R_((-X - o_, YB + o_), (X + o_, YB + o_), (1, 1), REDOUT); R_((-XI + o_, YW - o_), (XI - o_, YW - o_), (1, 1), RED); P_ = .046
for s in (-1, 1): R_((s * (X + o_), YA - o_), (s * (X + o_), YB + o_ - P_), (1, 0), REDOUT); R_((s * (XI - o_), YA - o_), (s * (XI - o_), YW - o_ - P_), (1, 0), RED); R_((s * (XI - o_) + s * P_, YA - o_), (s * (SX - SW), YA - o_), (0, 1), RED); R_((s * (SX + SW), YA - o_), (s * (X + o_) - s * P_, YA - o_), (1, 0), RED)
# ---- veranda railing behind the moon gate, and the leaning benches along both arms: from column to column
for a, b in BAYS[:3]:      # posts just clear of the drum stones; above the stones two short rails tie them to the columns
    p, q = clear(a, b, .43); rail(p, q, F, (1, 1), m=REDOUT)
    for c_, p_ in ((a, p), (b, q)): c3, p3 = Vector((*c_, 0)), Vector((*p_, 0)); d_ = (p3 - c3).normalized(); r_ = rad(.6, 3, RC); up = lambda z: Vector((0, 0, F + z)); tube([c3 + d_ * (r_ - .006) + up(.94), c3 + d_ * .30 + up(.94), p3 - d_ * .024 + up(.94)], .034, REDOUT, 'handrail', smooth=False, n=16); timber(c3 + d_ * (r_ - .004) + up(.485), p3 - d_ * .034 + up(.485), .05, .058, REDOUT, n=1)
def bench(a, b, s):
    """a seat between two columns, its back a row of slats sawn to a goose neck that leans out over the water. Seat green, back red, as the agents had it"""
    r = rad(.1, 3, RC); (x, ya), (_, yb) = a, b; L = yb - ya; z = F + .44; sill(a, b, z - .10, .10, .07, REDOUT, r=r); xs = x - s * .115; timber((xs, ya + r - .004, z + .021), (xs, yb - r + .004, z + .021), .042, .34, GRNW, ch=.012, name='seat'); n = max(2, round(L / .95))
    for i in range(n + 1): y = ya + .50 + (L - 1.0) * i / n; post(x - s * .140, y, F, z + .001, .055, GRNW, math.pi / 2, ch=.006, name='leg', t=.25)
    timber((x - s * .27, ya + .40, F + .406), (x - s * .27, yb - .40, F + .406), .07, .030, GRNW, name='apron', n=1)
    B = lambda t_: Vector((x + s * (.030 + .215 * math.sin(t_ * 1.95) + .095 * t_), 0, z + .064 + .47 * t_)); n = round((L - 2 * r) / .125); T_ = [i / (4 if GAME else 9) for i in range(5 if GAME else 10)]; pts = [B(t_) for t_ in T_]
    for i in range(n + 1): y = ya + r + .04 + (L - 2 * r - .08) * i / n; slat([(p.x, p.z) for p in pts], y, .030, .021, REDOUT)
    for t_, h_, w_ in ((.0, .045, .042), (.40, .022, .036), (1.02, .058, .062)): q = B(t_); timber((q.x, ya, q.z), (q.x, yb, q.z), h_, w_, REDOLD if t_ > 1 else REDOUT, ch=min(.018, h_ * .33), cut=(rs := (_reach(q.x - x, q.z - F)), rs), name='benchrail')
    for y, k in ((ya, 1), (yb, -1)):      # forged straps hold the back to the columns
        q = B(1.02); d = q.x - x; rr = rad(.9, 3, RC); y1 = y + k * .13; tube([(x + s * (rr - .004) * .80, y + k * rr * .58, q.z - .034), (x + s * (rr + .035), y1 + k * .01, q.z - .036), (q.x, y1 + k * .02, q.z - .034), (q.x + s * .020, y1 + k * .02, q.z - .033)], .0065, SOOT, 'strap')
def _reach(dx, h): r = rad(h - .34, 3, RC); return r if abs(dx) < r * .8 else None
def slat(P, y, h, t, m):
    """one bent slat, sawn from a board: P = its line (x, z), h across the bend, t along the bench"""
    n = len(P); V, F_ = [], []; Q = [Vector(p) for p in P]
    for i in range(n): d = (Q[min(i + 1, n - 1)] - Q[max(i - 1, 0)]).normalized(); w = Vector((-d.y, d.x)); [V.append((Q[i].x + w.x * a * h / 2, y + b * t / 2, Q[i].y + w.y * a * h / 2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    F_ = [(i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple(4 * n - 4 + j for j in range(4))]; o = mesh('slat', V, F_, m); bm_fix(o); d = o.data; w = d.uv_layers.new(name='uv').data; u0 = random.random()
    for p in d.polygons:
        for q, l_ in enumerate(p.loop_indices): k = d.loops[l_].vertex_index; w[l_].uv = (u0 + (k // 4) / (n - 1) * .30, 1 - (.004 + .052 * ((k % 4 in (1, 2)) if abs(p.normal.y) > .5 else (k % 4 in (2, 3)))))
    return o if GAME else bev(o, .003, 1, .7)
for s in (-1, 1): bench((s * X, YA), (s * X, YM), s); bench((s * X, YM), (s * X, YW), s); bench((s * X, YW), (s * X, YB), s)
# ---- red wax that fell from the candle holders over the years: on the plinths and boards in front of each column
if not GAME:
    WAXOLD = mat('hall_old_wax', (.30, .020, .013), .30, 0., .12, 0., 60., .3, .10)
    from mathutils.bvhtree import BVHTree; V_, F_ = [], []
    for o in col.objects:
        if o.name.startswith('board') and abs(o.data.vertices[0].co.z - F) < .1: k = len(V_); V_ += [tuple(v.co) for v in o.data.vertices]; F_ += [tuple(k + i for i in p.vertices) for p in o.data.polygons]
    planks = BVHTree.FromPolygons(V_, F_)
    for x, y in INNER:
        g = -math.pi / 2 if y == YW else (0 if x < 0 else math.pi); c, s_ = Vector((math.cos(g), math.sin(g))), Vector((-math.sin(g), math.cos(g)))
        for z0, near in ((F, .345),):
            for _ in range(24):
                q = c * (near + abs(random.gauss(.03, .075))) + s_ * random.choice((-.17, 0, 0, .17, random.uniform(-.2, .2))) + Vector((random.gauss(0, .018), random.gauss(0, .018))); d = q.length; on = z0 == F and max(abs(q.x), abs(q.y)) < .362
                if d < near or (z0 == F and .362 <= max(abs(q.x), abs(q.y)) < .378): continue
                h_ = planks.ray_cast(Vector((x + q.x, y + q.y, F + .02)), Vector((0, 0, -1)))[0]
                if not on and (h_ is None or h_.z < F - .006): continue      # it fell into a gap
                r = random.choice((.0025, .003, .004, .005, .007, .009)); lathe([(r * 1.10, -.0006), (r, .0004), (r * .78, r * .13), (r * .4, r * .19), (.0004, r * .20)], WAXOLD, (x + q.x, y + q.y, (F + .0600 if on else h_.z)), 14, 'wax_drop')
