"""THE OLD STORY, told by the stars, 175 - 184 s: art/stars/0000.png ... one drawing every three frames, light on black, for the sky behind the bench,
and art/stars/seq/0001.png ... 0216.png, the same as the film asks for them, one a frame.
Silhouettes of star dust with bright stars at their joints. A door and somebody in it; a stranger on the road, a staff in the hand; a bench; the staff is
leaned against its end; something warm, carried over and given from hand to hand; two of them sitting. Then they are only stars again.
The bright stars are real ones: each sets off from the place where a star of the film's sky stands, and goes back there (art/stars/homes.json: which stars, and
when they are away). Feet stand still while they carry somebody, the staff's tip too; the cup is always in a hand."""
import json, math, os, shutil, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import clock as C
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.join(G, 'art', 'stars'); os.makedirs(os.path.join(O, 'seq'), exist_ok=True); W, H, U = 2560, 1200, 78.0; T0, T1 = 175.0, 184.0; GY = .7
sm = lambda x: x * x * (3 - 2 * x)
def K(t, *kv):
    if t <= kv[0][0]: return np.asarray(kv[0][1], float)
    for (a, u), (b, v) in zip(kv, kv[1:]):
        if t <= b: q = sm((t - a) / (b - a)); return np.asarray(u, float) + (np.asarray(v, float) - np.asarray(u, float)) * q
    return np.asarray(kv[-1][1], float)
V = lambda *a: np.array(a, float)
def lerp(A, B, u): return {k: A[k] * (1 - u) + B[k] * u for k in A}
# ------------------------------------------------------------------------------------------------ bodies by their joints; +x is the way they face, z up, a person is about 7.5 high
STAND = dict(hip=V(0, 3.7), neck=V(.10, 6.15), head=V(.22, 7.0), kf=V(.32, 1.95), ff=V(.22, .12), kb=V(-.02, 1.95), fb=V(-.12, .12), ef=V(.75, 4.95), hf=V(1.35, 4.6), eb=V(-.45, 4.9), hb=V(-.25, 3.9))
SITJ = dict(hip=V(0, 2.72), neck=V(.12, 5.05), head=V(.30, 5.92), kf=V(1.75, 2.75), ff=V(1.80, .12), kb=V(1.55, 2.68), fb=V(1.45, .12), ef=V(.62, 3.85), hf=V(1.35, 3.55), eb=V(.35, 3.80), hb=V(1.20, 3.35))
def bent(a, b, l1, l2, side):
    """the joint between a and b (elbow, knee): side +1 or -1 of the line from a to b"""
    d = b - a; L = max(1e-6, float(np.hypot(*d))); n = V(-d[1], d[0]) / L; q = min(L, (l1 + l2) * .999); m = (l1 * l1 - l2 * l2 + q * q) / (2 * q); return a + d / L * m * (L / q) + n * side * math.sqrt(max(0.0, l1 * l1 - m * m))
def tread(b, F, first='ff', lift=.62):
    """a walk as a list of footfalls F (where each foot comes down, the first two are where they stand at the start; ff and fb take turns): the body is halfway between two feet when one lands, a foot
    swings while the body goes from one such place to the next and stands still otherwise. b: where the body is. -> {foot: (place, height, how far its heel is up)}, and the running step with its share"""
    B = [(F[0] + F[1]) / 2] + [(F[j - 1] + F[j]) / 2 for j in range(2, len(F))]; d = 1 if F[-1] > F[0] else -1; n = ('ff', 'fb') if first == 'ff' else ('fb', 'ff'); at_ = {n[1]: F[0], n[0]: F[1]}; out = {}; step, u = 0, 0.0
    for j in range(2, len(F)):
        w = n[(j - 1) % 2]; u_ = (b - B[j - 2]) / (B[j - 1] - B[j - 2]); 
        if u_ >= 1: at_[w] = F[j]; step, u = j - 1, 0.0; continue
        if u_ > 0: q = u_ * u_ * (3 - 2 * u_); L = min(1.0, abs(F[j] - at_[w]) / 2.4); out[w] = (at_[w] + (F[j] - at_[w]) * q, lift * L * math.sin(math.pi * u_) ** 1.2, L * (.75 * math.sin(math.pi * min(1, u_ * 1.5)) - .25 * u_ * u_)); step, u = j - 2, u_
        break
    for w in ('ff', 'fb'): out.setdefault(w, (at_[w], 0.0, 0.0))
    return out, step, u
def upright(b, d, F, first='ff'):
    """joints of somebody walking over the footfalls F with the body at b, facing d (+1 right, -1 left), relative to the hip"""
    T, k, u = tread(b, F, first); J = {q: v.copy() for q, v in STAND.items()}; far = min(1.0, abs(T['ff'][0] - T['fb'][0]) / 2.4); bob = -.16 * far + .05 * math.sin(math.pi * u) * (0 < u < 1); lean = .13 * (0 < u) * min(1.0, 4 * u * (1 - u) + .55)
    for q in ('hip', 'neck', 'head', 'ef', 'hf', 'eb', 'hb'): J[q] = J[q] + V(lean * (J[q][1] - 3.7) / 2.45, bob)
    for f in ('ff', 'fb'): J[f] = V(d * (T[f][0] - b), .12 + T[f][1])
    J['kf'], J['kb'] = (bent(J['hip'], J[f] + V(0, .05), 1.80, 1.77, 1) for f in ('ff', 'fb')); J['up'] = {f: T[f][2] for f in ('ff', 'fb')}; return J, k, u
def bow(J, a):
    """the upper body leaned forward from the hip by a (radians)"""
    J = dict(J); c, s = math.cos(a), math.sin(a)
    for k in ('neck', 'head'): d = J[k] - J['hip']; J[k] = J['hip'] + V(d[0] * c + d[1] * s, -d[0] * s + d[1] * c)
    return J
# ------------------------------------------------------------------------------------------------ drawing
def limb(m, pts, w0, w1, px, col=1.0):
    pts = [px(p) for p in pts]; n = len(pts) - 1
    for i in range(n):
        for q in np.linspace(0, 1, 14): p = pts[i] * (1 - q) + pts[i + 1] * q; w = w0 + (w1 - w0) * (i + q) / n; cv2.circle(m, tuple(int(v * 16) for v in p), int(w * U * 16), col, -1, cv2.LINE_AA, 4)
def fill(m, pts, px, col=1.0): cv2.fillPoly(m, [np.round(np.array([px(p) for p in pts]) * 16).astype(np.int32)], col, cv2.LINE_AA, 4)
def curve(pts, n=10):
    p = np.array(pts); out = []; N = len(p); t = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(N): a, b, c, d = p[i - 1], p[i], p[(i + 1) % N], p[(i + 2) % N]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3))
    return np.concatenate(out)
def foot(m, J, f, L, w, px): a = -J.get('up', {}).get(f, 0.0); limb(m, [J[f] + V(0, .10 * abs(math.sin(a))), J[f] + V(0, .10 * abs(math.sin(a))) + V(L * math.cos(a), -.02 + L * math.sin(a))], *w, px)
def stranger(m, J, px, sit, staff, arm2=None):
    """hooded, a long travelling cloak, a bundle, a staff; arm2: (elbow, hand) of the arm that is otherwise under the cloak"""
    n, h, hp = J['neck'], J['head'], J['hip']; knee = J['kf'] * .5 + J['kb'] * .5
    limb(m, [hp, J['kf'], J['ff']], .30, .15, px); limb(m, [hp, J['kb'], J['fb']], .30, .15, px); [foot(m, J, f, .42, (.13, .09), px) for f in ('ff', 'fb')]
    hemb, hemf = (hp + V(-1.05, -1.75), hp + V(.95, -1.95)) if sit < .5 else (hp + V(-1.0, -.55), knee + V(.15, -.55)); a, b = (hp + V(-1.15, -2.05), V(knee[0] + .55, max(1.35, hp[1] - 2.15))), (hp + V(-.85, -.25), knee + V(.28, -.45)); hb, hf = a[0] * (1 - sit) + b[0] * sit, a[1] * (1 - sit) + b[1] * sit
    fill(m, curve([n + V(-.05, .35), n + V(-.62, -.25), (n + hp) / 2 + V(-.92, .1), hb, (hb + hf) / 2 + V(0, -.12), hf, (n + hp) / 2 + V(.72, .15), n + V(.45, -.15)]), px)
    fill(m, curve([h + V(-.10, 1.00), h + V(-.62, .55), h + V(-.72, -.30), h + V(-.45, -.95), h + V(.18, -.98), h + V(.42, -.55), h + V(.60, .10), h + V(.45, .62)]), px); bun = n + V(-1.15, -.55); fill(m, curve([bun + V(.55, .55), bun + V(-.15, .62), bun + V(-.62, .1), bun + V(-.45, -.6), bun + V(.25, -.72), bun + V(.65, -.1)]), px)
    limb(m, [n + V(.1, -.45), J['ef'], J['hf']], .26, .13, px); limb(m, [staff[0], staff[1]], .065, .055, px)
    if arm2: limb(m, [n + V(-.1, -.45), *arm2], .24, .13, px)
    return [h + V(.02, .98), h + V(.48, .05), n, bun, J['ef'], J['hf'], hb, hf, J['ff'], J['fb'], staff[0], staff[1], J['kf']]
def host(m, J, px, sit, arms):
    """bare headed, hair in a knot, a long plain dress, sleeves"""
    n, h, hp = J['neck'], J['head'], J['hip']; knee = J['kf'] * .5 + J['kb'] * .5
    limb(m, [hp, J['kf'], J['ff']], .26, .12, px); limb(m, [hp, J['kb'], J['fb']], .26, .12, px); [foot(m, J, f, .36, (.11, .08), px) for f in ('ff', 'fb')]
    cv2.circle(m, tuple(int(v * 16) for v in px(h)), int(.50 * U * 16), 1.0, -1, cv2.LINE_AA, 4); cv2.circle(m, tuple(int(v * 16) for v in px(h + V(-.52, .42))), int(.25 * U * 16), 1.0, -1, cv2.LINE_AA, 4); limb(m, [h + V(-.05, -.3), n + V(0, -.1)], .17, .20, px)
    lo, hi = min(J['ff'][0], J['fb'][0]), max(J['ff'][0], J['fb'][0]); a, b = (V(min(hp[0] - .95, lo - .30), .55), V(max(hp[0] + .95, hi + .30), .55)), (hp + V(-.45, -.15), V(knee[0] + .32, 1.05)); hb, hf = a[0] * (1 - sit) + b[0] * sit, a[1] * (1 - sit) + b[1] * sit; up = V(knee[0] + .35, knee[1] + .30)
    if sit < .5:                                                                                              # the cloth hangs from hip to hem, and a knee that comes forward (or a heel that stays behind) pushes it out
        z = 1.95; side = lambda a, b, d, x: V((lambda q: max(q * d, x * d) * d)(a[0] + (b[0] - a[0]) * (a[1] - z) / (a[1] - b[1])), z); kn = side(hp + V(.55, .1), hf, 1, max(J['kf'][0], J['kb'][0]) + .21); bk = side(hp + V(-.55, .1), hb, -1, min(J['kf'][0], J['kb'][0]) - .21)
        fill(m, curve([n + V(.42, -.1), n + V(-.42, -.1), n * .55 + hp * .45 + V(-.52, 0), hp + V(-.55, .1), bk, hb, (hb + hf) / 2 + V(0, -.1), hf, kn, hp + V(.55, .1), n * .55 + hp * .45 + V(.55, .05)]), px)
    else: fill(m, curve([n + V(.42, -.1), n + V(-.42, -.1), n * .5 + hp * .5 + V(-.52, 0), hp + V(-.55, -.15), hp + V(.5, -.40), V(knee[0] - .25, 1.0), V(knee[0] + .35, 1.0), up, hp + V(.75, .42), n * .5 + hp * .5 + V(.55, .1)]), px)
    for e, q in arms: limb(m, [n + V(0, -.35), e, q], .24, .11, px)
    return [h + V(0, .5), h + V(.45, -.1), h + V(-.62, .55), n, arms[0][0], arms[0][1], arms[1][1], hp, hb, hf, J['ff'], J['kf']]
DUST = {k: np.random.default_rng(i + 40).random((4400, 2)) for i, k in enumerate(('door', 'host', 'trav', 'bench', 'cup'))}
_n = cv2.GaussianBlur(np.random.default_rng(3).normal(size=(H, W)).astype(np.float32), (0, 0), 26); NEB = np.clip(.5 + .30 * _n / _n.std(), 0, 1); DITHER = np.random.default_rng(8).random((H, W, 1)).astype(np.float32) + np.random.default_rng(9).random((H, W, 1)).astype(np.float32) - 1.0
def star(im, u, v, b, big=1.0):
    iu, iv = int(u), int(v)
    if not (18 < iu < W - 19 and 18 < iv < H - 19) or b <= 0: return
    yy, xx = np.mgrid[-17:18, -17:18]; R = np.hypot(xx - (u - iu), yy - (v - iv)); im[iv - 17:iv + 18, iu - 17:iu + 18] += b * (1.5 * np.exp(-(R / (1.7 * big)) ** 2) + .24 * np.exp(-(R / (5.2 * big)) ** 2) + .16 * np.exp(-np.abs(xx - (u - iu)) / (5 * big)) * np.exp(-(yy - (v - iv)) ** 2 / 1.0) + .16 * np.exp(-np.abs(yy - (v - iv)) / (5 * big)) * np.exp(-(xx - (u - iu)) ** 2 / 1.0))
# ------------------------------------------------------------------------------------------------ the real sky behind the drawing
PLANE = dict(D=9000.0, lo=6.4, hi=32.2)                                                                       # how far off the drawing hangs and between which heights (degrees); film/real.py puts it there
def sky_places():
    """where the film's own stars stand on the drawing at that hour of the night: (place in units, magnitude, number in the catalogue)"""
    S = np.load(os.path.join(G, 'assets', 'hill', 'data', 'stars.npz')); eq, mag = S['eq'], S['mag']; la, nn = math.radians(51.5), math.radians(18.0); no, up, we = V(math.cos(nn), math.sin(nn), 0), V(0, 0, 1), V(-math.sin(nn), math.cos(nn), 0); p, mm = no * math.cos(la) + up * math.sin(la), -no * math.sin(la) + up * math.cos(la); th = 7.6 * math.pi / 12; a, b = eq[:, 0] * math.cos(th) + eq[:, 1] * math.sin(th), eq[:, 0] * math.sin(th) - eq[:, 1] * math.cos(th); d = eq[:, 2:3] * p + a[:, None] * mm + b[:, None] * we
    k = np.where((d[:, 1] < -.2) & (mag < 6.2))[0]; d = d[k]; D, t0, t1 = PLANE['D'], math.tan(math.radians(PLANE['lo'])), math.tan(math.radians(PLANE['hi'])); s = D / -d[:, 1]; h = D * (t1 - t0); w = h * W / H; u = (w / 2 - d[:, 0] * s) / w * W; v = (1 - (d[:, 2] * s - D * t0) / h) * H; ok = (u > 60) & (u < W - 60) & (v > 40) & (v < H - 60); return np.stack([(u - W / 2) / U, (H - 30 - v) / U], 1)[ok], mag[k][ok], k[ok]
HOME, BORN = {}, dict(door=175.55, host=175.95, trav=176.35, bench=177.75, cup=178.35); FADE = (182.45, 183.0); BACK = (182.55, 183.50); LIT = .22; GAP = .035
def find_homes():
    """every joint gets a real star of its own, bright and not far from where the joint first stands"""
    from scipy.optimize import linear_sum_assignment
    P, mg, idx = sky_places(); J = [(n, i, p) for n in BORN for i, p in enumerate(first_places(n))]; cost = np.array([np.hypot(*(P - p).T) + 1.6 * np.maximum(0, mg - 4.2) for _, _, p in J]); a, b = linear_sum_assignment(cost); out = {}
    for r, c in zip(a, b): n, i, _ = J[r]; HOME[n, i] = P[c]; out[f'{n}_{i}'] = dict(star=int(idx[c]), mag=round(float(mg[c]), 2), leaves=round(BORN[n] + GAP * i - LIT, 3), back=BACK[1])
    json.dump(out, open(os.path.join(O, 'homes.json'), 'w'), indent=0); print('homes', len(out), 'magnitudes', round(float(np.max([v['mag'] for v in out.values()])), 1), 'mean flight', round(float(np.mean([np.hypot(*(HOME[n, i] - p)) for n, i, p in J])), 1), 'units'); return out
def first_places(n): S = {}; scene(BORN[n] + .60, S); return S[n]
# ------------------------------------------------------------------------------------------------ who does what, when
XH = 8.6                                                                                                      # the door
FEET_T = [-10.92, -10.58, -8.07, -5.56, -3.05, -.54, -.20]; FEET_H = [8.72, 8.38, 6.49, 4.60, 2.71, .82, 1.14]        # where their feet come down, one after the other; the last two are where they stand when they sit down
WHEN_T, WHEN_H = (176.95, 178.75), (178.72, 180.02)
def way(t, T, x0, x1): (a, b) = T; q = max(0.0, min(1.0, (t - a) / (b - a))); e = .16; f = lambda q: (q * q / (2 * e) if q < e else q - e / 2 if q < 1 - e else 1 - e / 2 - (1 - q) ** 2 / (2 * e) - e / 2) / (1 - e); return x0 + (x1 - x0) * f(q)
def scene(t, say=None):
    """-> [(name, draw(mask) -> joints in units, anchor of its dust)] and the cup"""
    L = []
    def put(name, draw, x, m_, at_): L.append((name, draw, x, m_, at_))
    # the door
    A = [V(1.55 * math.cos(a), 5.6 + 1.75 * math.sin(a)) for a in np.linspace(0, math.pi, 13)]
    put('door', lambda m, px: (limb(m, [V(1.55, 0)] + A + [V(-1.55, 0)], .10, .10, px), [V(1.55, 0), V(1.55, 2.8)] + A[::2] + [V(-1.55, 2.8), V(-1.55, 0)])[1], XH, 1, None)
    # the bench
    def bench(m, p): limb(m, [V(-3.5, 2.42), V(3.5, 2.42)], .15, .15, p); [limb(m, [V(a, 2.4), V(b, .05)], .10, .075, p) for a, b in ((-2.8, -3.2), (2.8, 3.2), (-2.55, -2.65), (2.55, 2.65))]; limb(m, [V(-3.25, 4.75), V(0, 4.92), V(3.25, 4.75)], .12, .12, p); [limb(m, [V(q * .90, 2.5), V(q, 4.8)], .035, .035, p) for q in np.linspace(-3.0, 3.0, 9)]; return [V(-3.5, 2.42), V(3.5, 2.42), V(-3.2, .05), V(3.2, .05), V(-3.25, 4.75), V(3.25, 4.75), V(0, 4.92)]
    # ---- the stranger: gathers whole, sets off, stops in front of the seat, sits back on it with the staff in the hand, leans the staff against the end of the rail, takes the cup with both hands
    F = FEET_T; x0, x1 = (F[0] + F[1]) / 2, (F[-1] + F[-2]) / 2; x = way(t, WHEN_T, x0, x1); J, k, u = upright(x, 1, F); st = float(K(t, (178.78, 0), (179.26, 1))); hipx = x + (-2.1 - x1) * st
    def sitting(J, q, feet):
        """standing (q 0) to sitting (1): the feet stay where they are, the hips go back and down, the back leans forward meanwhile"""
        j = lerp({a: v for a, v in J.items() if a != 'up'}, SITJ, q); j.update(feet); j['up'] = {}; j = bow(j, .30 * math.sin(math.pi * q)); z = lambda f, dx, dz: bent(j['hip'], j[f] + V(0, .05), 1.80, 1.77, 1) * (1 - q) + V(feet[f][0] + dx, dz) * q; j['kf'], j['kb'] = z('ff', -.05, 2.75), z('fb', .02, 2.68); return j
    if st > 0: J = sitting(J, st, {f: V(J[f][0] + x - hipx, .12) for f in ('ff', 'fb')})
    X = lambda p: p + V(hipx, 0)                                                                              # his own frame -> the picture's
    J['head'] = J['head'] + V(.10, .05) * float(K(t, (179.55, 0), (179.85, 1))) + V(.06, -.12) * float(K(t, (180.95, 0), (181.35, 1)))
    # the staff: with the hand while he walks. It goes forward with the back foot and stands while the other one swings
    B = [(a_ + b_) / 2 for a_, b_ in zip(F, F[1:])]; PL = [x0 + 1.62, B[1] + 1.90, B[3] + 1.90, x1 + 1.62]; i = k // 2; q = u * u * (3 - 2 * u)
    if x >= x1: tipw, sw = V(PL[3], .05), .5
    elif k % 2 == 0: tipw, sw = V(PL[i] + (PL[i + 1] - PL[i]) * q, .05 + .42 * math.sin(math.pi * u)), q
    else: tipw, sw = V(PL[i + 1], .05), 1 - u
    swing = .32 * (sw - .5) * 2 * min(1.0, (x - x0) / .8, (x1 - x) / .8 + 1e-9); handw = X(V(1.32 + swing, 4.55))
    set_ = float(K(t, (178.80, 0), (179.40, 1))); lay = float(K(t, (179.26, 0), (179.42, 1)))
    REST = (V(-3.44, .05), V(-3.27, 4.86))                                                                    # its tip on the ground, and the end of the rail it leans on
    up_ = lambda a, b, L_=6.6: a + (b - a) / np.hypot(*(b - a)) * L_                                          # the top of a staff that stands on a and goes through b
    if set_ > 0:                                                                                              # carried back beside him as he sits, upright, a hand's breadth off the ground, then set down
        tipw = V(PL[3], .05) * (1 - set_) + REST[0] * set_ + V(0, .26 * math.sin(math.pi * set_)); a_ = V(tipw[0] + (handw[0] - PL[3]) * (1 - set_), 4.55 - .10 * set_); handw = a_ * (1 - lay) + (REST[0] + (REST[1] - REST[0]) * .90) * lay
    staff = (up_(tipw, handw), tipw)
    # ---- the one who lives there: faces left, comes out with a cup, bends down to him and gives it, sits
    F2 = FEET_H; y0, y1 = (F2[0] + F2[1]) / 2, (F2[-1] + F2[-2]) / 2; hx = way(t, WHEN_H, y0, y1); Q, k2, u2 = upright(hx, -1, F2); s = float(K(t, (180.70, 0), (181.22, 1))); hip2 = hx + (2.55 - y1) * s; low = float(K(t, (179.86, 0), (180.10, 1), (180.45, 1), (180.72, 0)))
    if s > 0: Q = sitting(Q, s, {f: V(Q[f][0] - hx + hip2, .12) for f in ('ff', 'fb')})
    n3 = Q['neck']; Q = bow(Q, .20 * low); Q['head'] = Q['head'] + V(.07, -.06) * low + V(.16, -.03) * float(K(t, (181.2, 0), (181.6, 1)))
    Y = lambda p: V(hip2 - p[0], p[1]); Yi = Y                                                                # her own frame, seen in a mirror
    n2 = Q['neck']; ca = float(K(t, (178.30, 0), (178.70, 1))); op = 1 - ca
    # ---- the cup: hers, close before her; then both have it; then his
    hers = Y(n3 + V(1.22, -1.32)); GIVE = V(-.46, 4.26); reach = float(K(t, (179.90, 0), (180.09, 1))); c = hers * (1 - reach) + GIVE * reach; take = float(K(t, (180.55, 0), (181.00, 1))); c = c * (1 - take) + V(-.72, 3.68) * take
    let = float(K(t, (180.37, 0), (180.66, 1)))                                                               # she opens her hands: first off the cup to her own side, then down to her
    gr = lambda c, q: (c + V(.40, .06) + V(.22, .03) * q, c + V(.20, -.24) + V(.34, -.16) * q)
    h1, h0 = gr(c if let < 1e-6 else GIVE, min(1.0, let * 2.2)); lap1, lap0 = Q['neck'] + V(.62, -1.78), Q['neck'] + V(.50, -1.92)
    if s > 0: lap1, lap0 = lap1 * (1 - s) + SITJ['hf'] * s, lap0 * (1 - s) + SITJ['hb'] * s
    h1, h0 = Yi(h1), Yi(h0); q = sm(min(1.0, max(0.0, (let - .35) / .65))); h1, h0 = h1 * (1 - q) + lap1 * q, h0 * (1 - q) + lap0 * q
    sh = n2 + V(0, -.35); e1, e0 = bent(sh, h1, 1.12, 1.02, -1), bent(sh, h0, 1.12, 1.02, -1)
    if op > 0:                                                                                                # at first her hands are on the door posts
        o1, o0 = (n2 + V(.85, -1.05), n2 + V(1.55, -.75)), (n2 + V(-.75, -.75), n2 + V(-1.35, -.05)); e1, h1 = o1[0] * op + e1 * ca, o1[1] * op + h1 * ca; e0, h0 = o0[0] * op + e0 * ca, o0[1] * op + h0 * ca
    # his arms: the staff's hand; both to the cup when she bends down; then it rides in them
    ask = float(K(t, (179.78, 0), (180.09, 1))); g1, g0 = c + V(-.40, .04), c + V(-.20, -.25); shp = X(J['neck'] + V(.1, -.45)); free = float(K(t, (179.44, 0), (179.74, 1))); knee1, knee0 = V(hipx, 0) + SITJ['hf'], V(hipx, 0) + SITJ['hb']
    f1 = handw if t < 179.44 else (handw * (1 - free) + (knee1 - V(.25, -.05)) * free); f1 = f1 * (1 - ask) + g1 * ask; f0 = X(V(.25, 3.3)) * (1 - st) + knee0 * st; f0 = f0 * (1 - ask) + g0 * ask; back = f1[0] < shp[0] - .1
    J['hf'] = f1 - V(hipx, 0); J['ef'] = bent(shp, f1, 1.02, .98, 1 if back else -1) - V(hipx, 0); arm2 = None
    if st > 0: arm2 = (bent(shp + V(-.2, 0), f0, 1.02, .98, -1) - V(hipx, 0), f0 - V(hipx, 0))
    rel = lambda p: p - V(hipx, 0); sf = (rel(staff[0]), rel(staff[1]))
    put('host', lambda m, px: host(m, Q, px, s, [(e1, h1), (e0, h0)]), hip2, -1, hip2)
    put('bench', bench, 0, 1, None)
    if t > BORN['trav'] - LIT: put('trav', lambda m, px: stranger(m, J, px, st, sf, arm2), hipx, 1, hipx)
    if t > BORN['cup'] - LIT: put('cup', lambda m, px: (fill(m, curve([c + V(-.40, .34), c + V(-.30, -.10), c + V(0, -.26), c + V(.30, -.10), c + V(.40, .34), c + V(0, .30)]), px), [c + V(-.40, .34), c + V(.40, .34)])[1], 0, 1, float(c[0]))
    if say is not None:
        m = np.zeros((8, 8), np.float32)
        for name, draw_, x_, m_, _ in L: say[name] = [V(x_ + m_ * p[0], p[1] + GY) for p in draw_(m, lambda p: V(0, 0))]
        say.update(feet_t=[X(J['ff']), X(J['fb'])], feet_h=[Y(Q['ff']), Y(Q['fb'])], tip=tipw, staff_hand=handw, his=[f1, f0], hers=[Y(h1), Y(h0)], c=c, hip_t=hipx, hip_h=hip2)
    return L, c
def draw(t):
    end = float(K(t, (BACK[0], 0), (BACK[1], 1))); out_ = float(K(t, (BACK[1] - .02, 0), (BACK[1] + .30, 1))); gone = float(K(t, (FADE[0], 0), (FADE[1], 1))); im = np.zeros((H, W), np.float32); r = np.random.default_rng(int(round(t * 8))); L, c = scene(t)
    for name, fn, x, m_, at_ in L:
        """the stars light up where they live and fly to the joints; dust fills the whole shape while they come"""
        born = BORN[name]; m = np.zeros((H, W), np.float32); px = lambda p: V(W / 2 + (x + m_ * p[0]) * U, H - 30 - (p[1] + GY) * U); joints = fn(m, px); g = float(K(t, (born + .25, 0), (born + .85, 1))) * (1 - gone); wob = r.normal(0, .25, 2)
        if g > 0:
            e = cv2.GaussianBlur(m, (0, 0), 1.3); inner = cv2.GaussianBlur(m, (0, 0), 13); rim = np.clip(e - inner, 0, 1); im += g * (e * (.075 + .10 * NEB) + rim * .34 + cv2.GaussianBlur(m, (0, 0), 22) * .045); ys, xs = np.where(cv2.resize(m, (W // 8, H // 8), interpolation=cv2.INTER_AREA) > .5)
            if len(xs):
                q = DUST[name]; x0, x1 = (xs.min() * 8, xs.max() * 8 + 8) if at_ is None else (W / 2 + at_ * U - 235, W / 2 + at_ * U + 235); q = q[:420] if name == 'cup' else q if at_ is not None else q[:2600]; px_ = x0 + q[:, 0] * max(260, x1 - x0); py_ = (H - 30 - GY * U + 14) - q[:, 1] * 640 if name != 'cup' else H - 30 - (c[1] + GY) * U - 60 + q[:, 1] * 120; k = (px_ >= 1) & (px_ < W - 2) & (py_ >= 1) & (py_ < H - 2); px_, py_, w_ = px_[k].astype(int), py_[k].astype(int), q[k, 0]; ins = m[py_, px_] > .6; tw = .35 + .65 * np.modf(w_[ins] * 971.3 + t * .7)[0]; im[py_[ins], px_[ins]] += g * .75 * tw; im[py_[ins], px_[ins] + 1] += g * .25 * tw
        for i, p in enumerate(joints):
            lit = float(K(t, (born + GAP * i - LIT, 0), (born + GAP * i, 1))) * (1 - out_); u = float(K(t, (born + GAP * i, 0), (born + .60 + GAP * i, 1))) * (1 - end); a = HOME[name, i]; w = V(x + m_ * p[0], p[1] + GY); q = a + (w - a) * u; star(im, W / 2 + q[0] * U + wob[0] * u, H - 30 - q[1] * U + wob[1] * u, lit * (.42 + .50 * u) * (.80 + .20 * math.sin(7 * t + 2.1 * i + len(name))))
    w = float(K(t, (BORN['cup'] + .75, 0), (BORN['cup'] + 1.35, 1))) * (1 - float(K(t, (182.15, 0), (182.6, 1))))             # its steam: goes before the cup does
    if w > 0:
        p = lambda q: V(W / 2 + q[0] * U, H - 30 - (q[1] + GY) * U); S_ = np.zeros((H, W), np.float32)
        for j in (-1, 0, 1): q = [p(c + V(.17 * j + .13 * math.sin(3.0 * v + 5 * t + 1.3 * j), .48 + v * 1.55)) for v in np.linspace(0, 1, 14)]; [cv2.line(S_, tuple(int(z * 16) for z in q[i]), tuple(int(z * 16) for z in q[i + 1]), float(1 - i / 13), 3, cv2.LINE_AA, 4) for i in range(13)]
        im += w * (cv2.GaussianBlur(S_, (0, 0), 2) * .55 + cv2.GaussianBlur(S_, (0, 0), 7) * .5)
    return im
def picture(im):
    c = np.clip(im, 0, 1.6) / 1.6; rgb = c[..., None] * np.array([.90, .965, 1.0], np.float32) * 255; return np.clip(np.round(rgb + DITHER * np.minimum(1.0, rgb.max(-1, keepdims=True) * 2.5)), 0, 255).astype(np.uint8)      # (fine grain instead of steps: the wide glow lies in the darkest few of the 256 tones)
if __name__ == '__main__':
    find_homes(); n = int(round((T1 - T0) * 8)); only = [int(q) for q in sys.argv[1:] if q.isdigit()]; d = os.environ.get('OUT', O); A = []
    for k in (only or range(n)):
        im = picture(draw(T0 + k / 8)); cv2.imwrite(os.path.join(d, f'{k:04d}.png'), im); v = cv2.resize(np.clip(im.astype(np.float32) * 1.5, 0, 255).astype(np.uint8), (640, 300), interpolation=cv2.INTER_AREA); cv2.putText(v, f'{T0 + k / 8:.3f}', (8, 292), 0, .5, (90, 120, 255), 1); A.append(v)
    if not only and d == O: [shutil.copyfile(os.path.join(O, f'{(i - 1) // 3:04d}.png'), os.path.join(O, 'seq', f'{i:04d}.png')) for i in range(1, 217)]
    A += [np.zeros_like(A[0])] * (-len(A) % 4); cv2.imwrite(os.environ.get('SHEET', os.path.join(G, 'looks', 'stars.jpg')), np.vstack([np.hstack(A[i:i + 4]) for i in range(0, len(A), 4)])); print('stars', len(only) or n)
