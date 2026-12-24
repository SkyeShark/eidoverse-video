"""System Python: the old cherry in its boat (boat's frame: x to the bow, y to port, z up from the water; the film looks from -y).
Trunk, roots and all limbs are drawn by hand after photographs of old single Yoshino cherries: a short leaning trunk, a low fork, long arms that sag at their ends. They are one skin (a smooth union of tapered stems, lumps, burls, a healed wound), wrapped in quads that run along the wood.
Side branches and twigs grow on them by SeedThree's dials. Flowers stand in clusters on spurs all along the thin wood; where no light comes in there are none.
grow.py  ->  data/cherry_<0 film | 1 game | 2 vr>.npz (treekit's layout + what moves it), data/release.json"""
import sys, os, json, math, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'venue', 'parts'))
from treekit import *
from numba import njit, prange
import _hull as H
TILE = 1.6
# ------------------------------------------------------------------------------------------------ drawn wood: points, radius at the foot, radius at the end, name of the parent
TRUNK = dict(p=[(.34, .03, -.12), (.25, .03, .22), (.15, .00, .56), (.02, -.03, .90), (-.11, .01, 1.22), (-.19, .05, 1.44)], r=(.232, .222, .192, .182, .176, .120))
LIMBS = dict(
 left=dict(p=[(-.06, .00, 1.06), (-.44, -.10, 1.50), (-1.00, -.30, 1.84), (-1.62, -.46, 2.00), (-2.24, -.72, 1.95), (-2.82, -1.00, 1.68), (-3.28, -1.24, 1.24)], r=(.128, .012), on='trunk'),
 front=dict(p=[(.05, -.03, .94), (.22, -.42, 1.50), (.46, -.90, 1.96), (.74, -1.36, 2.14), (1.06, -1.80, 2.06), (1.30, -2.12, 1.80)], r=(.100, .012), on='trunk'),
 right=dict(p=[(-.07, .02, 1.12), (.26, .10, 1.62), (.76, .22, 2.04), (1.34, .12, 2.30), (1.92, .20, 2.30), (2.40, .06, 2.08)], r=(.118, .018), on='trunk'),
 lead=dict(p=[(-.15, .04, 1.24), (-.40, .15, 1.92), (-.64, .24, 2.56), (-.68, .10, 3.18), (-.88, .05, 3.74), (-.98, -.04, 4.08)], r=(.128, .015), on='trunk'),
 lead2=dict(p=[(-.12, .08, 1.26), (.10, .34, 1.88), (.26, .45, 2.50), (.54, .38, 3.14), (.64, .33, 3.70), (.78, .22, 4.02)], r=(.108, .014), on='trunk'),
 back=dict(p=[(-.09, .10, 1.12), (-.27, .60, 1.64), (-.35, 1.18, 1.98), (-.17, 1.72, 2.00), (-.10, 2.20, 1.74)], r=(.088, .016), on='trunk'),
 a1=dict(p=[(-.86, -.25, 1.77), (-1.16, -.04, 2.24), (-1.62, .08, 2.56), (-2.10, -.02, 2.74), (-2.52, .02, 2.68)], r=(.056, .013), on='left'),
 a2=dict(p=[(-1.40, -.40, 1.96), (-1.42, -.84, 2.18), (-1.56, -1.30, 2.12), (-1.62, -1.72, 1.86), (-1.56, -1.98, 1.54)], r=(.046, .010), on='left'),
 a3=dict(p=[(-.48, .18, 2.12), (-.90, .24, 2.66), (-1.38, .12, 3.02), (-1.84, .18, 3.12)], r=(.052, .012), on='lead'),
 a4=dict(p=[(-.64, .22, 2.58), (-.64, -.24, 2.98), (-.80, -.70, 3.22), (-.82, -1.14, 3.18)], r=(.046, .011), on='lead'),
 a5=dict(p=[(.18, .40, 2.20), (.62, .38, 2.72), (1.14, .48, 3.04), (1.62, .36, 3.10)], r=(.050, .012), on='lead2'),
 a6=dict(p=[(.28, .45, 2.56), (.22, .90, 2.96), (.34, 1.36, 3.10), (.28, 1.74, 2.98)], r=(.042, .011), on='lead2'),
 a7=dict(p=[(.64, .18, 1.95), (.92, -.28, 2.32), (1.30, -.74, 2.52), (1.48, -1.22, 2.38)], r=(.046, .011), on='right'),
 a8=dict(p=[(1.04, .17, 2.17), (1.30, .62, 2.52), (1.52, 1.06, 2.58), (1.60, 1.44, 2.40)], r=(.040, .010), on='right'),
 a9=dict(p=[(.40, -.78, 1.86), (.84, -.98, 2.16), (1.34, -1.14, 2.20), (1.76, -1.42, 1.98)], r=(.040, .010), on='front'),
 a10=dict(p=[(.58, -1.10, 2.04), (.22, -1.42, 2.24), (-.18, -1.68, 2.14), (-.50, -1.92, 1.84)], r=(.037, .010), on='front'),
 a11=dict(p=[(-.32, .92, 1.84), (-.78, 1.16, 2.20), (-1.26, 1.30, 2.24), (-1.64, 1.44, 2.02)], r=(.037, .010), on='back'),
 a12=dict(p=[(-.68, .11, 3.12), (-.40, -.04, 3.58), (-.12, -.16, 3.96)], r=(.034, .010), on='lead'),
 a13=dict(p=[(.50, .39, 3.05), (.90, .28, 3.48), (1.22, .32, 3.72)], r=(.032, .010), on='lead2'),
 a14=dict(p=[(-.42, .15, 1.96), (-.62, -.34, 2.36), (-1.00, -.80, 2.62), (-1.28, -1.24, 2.56)], r=(.042, .010), on='lead'),
 b1=dict(p=[(-.66, .17, 2.80), (-.32, -.02, 3.26), (.04, -.18, 3.66), (.26, -.30, 4.02)], r=(.040, .010), on='lead'),
 b2=dict(p=[(.42, .42, 2.86), (.18, .62, 3.36), (-.10, .70, 3.80), (-.26, .62, 4.08)], r=(.038, .010), on='lead2'),
 b3=dict(p=[(.24, .44, 2.44), (.04, .10, 2.96), (-.10, -.34, 3.30), (-.02, -.80, 3.40)], r=(.038, .010), on='lead2'),
 b4=dict(p=[(1.50, .14, 2.28), (1.86, -.22, 2.62), (2.18, -.56, 2.66), (2.36, -.86, 2.46)], r=(.034, .009), on='right'),
 b5=dict(p=[(-.72, .14, 3.20), (-1.12, .30, 3.60), (-1.50, .44, 3.70)], r=(.032, .009), on='lead'),
 b6=dict(p=[(.60, .36, 3.40), (.98, .06, 3.74), (1.18, -.26, 3.78)], r=(.028, .009), on='lead2'),
 b7=dict(p=[(-1.86, -.55, 2.00), (-2.24, -.20, 2.26), (-2.58, .14, 2.24), (-2.86, .38, 2.02)], r=(.034, .009), on='left'),
 b8=dict(p=[(.30, .11, 1.64), (.66, -.32, 2.02), (.98, -.66, 2.10), (1.24, -.98, 1.92)], r=(.038, .010), on='right'),
 a15=dict(p=[(.12, .36, 1.94), (.42, .02, 2.50), (.62, -.42, 2.86), (.62, -.86, 2.92)], r=(.040, .010), on='lead2'))
ROOTS = [(-62, .95, .078), (-18, 1.05, .080), (24, .90, .066), (72, .80, .070), (118, .85, .066), (163, 1.10, .082), (205, .95, .074), (250, .80, .070)]      # azimuth from the bow (degrees), length, radius
BURLS = [((.02, -.21, .80), .085, .030), ((.27, .16, .62), .080, .026), ((-.30, -.02, 1.10), .075, .022), ((.17, -.20, .44), .070, .020), ((-.62, -.10, 1.66), .050, .014), ((-1.30, -.30, 1.90), .042, .012), ((.52, .04, 1.92), .045, .013)]
WOUND = dict(at=(.185, -.150, .690), n=(.62, -.77, .10), a=.076, b=.062, deep=.036)      # where a limb was taken off long ago: the bark has rolled in over the edge
STUBS = [('right', .30, (.10, -.55, .75), .075, .024), ('lead', .28, (-.75, -.25, .35), .060, .022), ('left', .36, (-.1, .2, .95), .055, .018), ('back', .35, (.8, .1, .5), .05, .017)]
# ------------------------------------------------------------------------------------------------ one skin
@njit(cache=True)
def _h(i, j, k): n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791); n = ((n ^ (n >> 13)) * 1274126177) & 0x7fffffff; return ((n >> 8) & 0xffff) / 32767.5 - 1.
@njit(cache=True)
def _n(x, y, z):
    i, j, k = math.floor(x), math.floor(y), math.floor(z); f, g, h = x - i, y - j, z - k; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h); v = 0.
    for a in range(2):
        for b in range(2):
            for c in range(2): v += _h(int(i) + a, int(j) + b, int(k) + c) * (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h)
    return v
@njit(cache=True, parallel=True, fastmath=True)
def field(P, A, B, RA, RB, S, K, ns, bumps, W, out, rad, seam):
    """distance to the skin of the wood (negative inside); rad: how thick the wood is there"""
    for i in prange(len(P)):
        x, y, z = P[i, 0], P[i, 1], P[i, 2]; best = np.full(ns, 1e9); rr = np.zeros(ns)
        for s in range(len(A)):
            ax, ay, az = A[s, 0], A[s, 1], A[s, 2]; bx, by, bz = B[s, 0] - ax, B[s, 1] - ay, B[s, 2] - az; px, py, pz = x - ax, y - ay, z - az; t = min(1., max(0., (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-12))); r = RA[s] + (RB[s] - RA[s]) * t; d = math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - r; q = S[s]
            if d < best[q]: best[q] = d; rr[q] = r
        d = best[0]; w = math.exp(-max(best[0], -.05) / .03); R = rr[0] * w
        for q in range(1, ns):
            e = best[q]; k = K[q]; h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h * h * k * .25; u = math.exp(-max(e, -.05) / .03); w += u; R += rr[q] * u
        lo = best.min(); seam[i] = min(1., max(0., (lo - d) / (.055 * R / max(w, 1e-9) + .002))); R = R / max(w, 1e-9); m = min(R, .20); lump = .60 * _n(x * 6.1, y * 6.1, z * 4.4 + 3) + .34 * _n(x * 13., y * 13., z * 9. + 9) + .20 * _n(x * 27., y * 27., z * 19.); d -= m * .115 * lump
        for b in range(len(bumps)): q = ((x - bumps[b, 0]) ** 2 + (y - bumps[b, 1]) ** 2 + (z - bumps[b, 2]) ** 2) / bumps[b, 3] ** 2; d -= bumps[b, 4] * math.exp(-q) if q < 9 else 0.
        px, py, pz = x - W[0], y - W[1], z - W[2]; o = px * W[3] + py * W[4] + pz * W[5]
        if abs(o) < .12:
            a = (px * W[6] + py * W[7] + pz * W[8]) / W[12]; b_ = (px * W[9] + py * W[10] + pz * W[11]) / W[13]; q = math.sqrt(a * a + b_ * b_) * (1 + .10 * math.sin(3 * math.atan2(a, b_) + 1.))
            if q < 2.2: t = min(1., max(0., (q - .55) / .42)); t = t * t * (3 - 2 * t); f = 1 - min(1., abs(o) / .12) ** 2; d += W[14] * (1 - t) * f; d -= .026 * math.exp(-((q - 1.14) / .20) ** 2) * f
        out[i] = d; rad[i] = R
class Skin:
    def __init__(s, stems):
        """stems [(name, points, radii, softness)] the trunk first, then from thick to thin"""
        A, B, RA, RB, S = [], [], [], [], []
        for k, (_, P, r, _k) in enumerate(stems): A.append(P[:-1]); B.append(P[1:]); RA.append(r[:-1]); RB.append(r[1:]); S.append(np.full(len(P) - 1, k))
        s.a = [np.concatenate(q).astype(t) for q, t in ((A, np.float64), (B, np.float64), (RA, np.float64), (RB, np.float64), (S, np.int64))]; s.K = np.array([q[3] for q in stems], float); s.ns = len(stems); s.b = np.array([(*c, r, h) for c, r, h in BURLS], float); n = nrm(np.array(WOUND['n'])); v = nrm(np.array([0, 0, 1.]) - n * n[2]); w = np.cross(n, v); s.w = np.r_[WOUND['at'], n, v, w, WOUND['a'], WOUND['b'], WOUND['deep']].astype(float)
    def d(s, P): P = np.asarray(P, np.float64).reshape(-1, 3); o = np.empty(len(P)); r = np.empty(len(P)); s.seam = np.empty(len(P)); field(P, *s.a, s.K, s.ns, s.b, s.w, o, r, s.seam); return o, r
    def normal(s, P, e=.004): P = np.asarray(P, float).reshape(-1, 3); return nrm(np.stack([s.d(P + np.eye(3)[k] * e)[0] - s.d(P - np.eye(3)[k] * e)[0] for k in range(3)], 1))
    def wound(s, P): q = P - s.w[:3]; a, b, o = q @ s.w[6:9] / s.w[12], q @ s.w[9:12] / s.w[13], q @ s.w[3:6]; q = np.hypot(a, b) * (1 + .10 * np.sin(3 * np.arctan2(a, b) + 1.)); return (1 - ss(.74, .98, q)) * (np.abs(o) < .1)
def tube_on(b, skin, P, r, sides, wood=0., sink=0., cap=False, grow_=2.4, close=0.):
    """a tube along P whose every point is moved out or in to the common skin"""
    n0 = b.n; k = b.tube(P, r, sides, wood=wood, cap=cap); V = b.o['V'][-1]; n = len(P); m = sides + 1; q = V[:n * m].reshape(n, m, 3); D = q - np.asarray(P)[:, None]; l = np.linalg.norm(D, axis=-1, keepdims=True); D = D / l; t = l[..., 0].copy(); R = np.asarray(r)[:, None]
    for _ in range(14): d, _r = skin.d(P[:, None] + D * t[..., None]); t = np.clip(t - np.clip(d.reshape(n, m) * .85, -.35 * R - .004, .35 * R + .004), .30 * R, grow_ * R + .02)
    if sink: t = t - sink * R * (1 - ss(0, .30, np.linspace(0, 1, n)))[:, None]
    if close: t = t * (1 - close * ss(.86, 1., np.linspace(0, 1, n)))[:, None]
    t[:, -1] = t[:, 0]; q[:] = P[:, None] + D * t[..., None]; b.o['V'][-1][:n * m] = q.reshape(-1, 3); skin.d(q.reshape(-1, 3)); b.seams = getattr(b, 'seams', {}); b.seams[len(b.o['V']) - 1] = skin.seam.copy(); N = skin.normal(q.reshape(-1, 3)); b.o['N'][-1][:n * m] = N; w = np.array(b.o['wood'][-1], np.float32); w[:n * m] = np.maximum(w[:n * m], skin.wound(q.reshape(-1, 3))); b.o['wood'][-1] = w; return k
def smooth(P, r, step):
    """points and radii of a drawn stem, evenly stepped"""
    Q = spline(P, step); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.asarray(P, float), axis=0), axis=1))]; x = np.linspace(0, d[-1], len(Q)); return Q, (np.interp(x, d, r) if len(r) == len(P) else r[1] + (r[0] - r[1]) * (1 - np.linspace(0, 1, len(Q)) ** .82))
def wander(P, R, amp, wave=.42):
    """old limbs are never straight: knees where they once turned"""
    n = len(P); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); w = np.clip(np.linspace(0, 1, n) * 4, 0, 1) * np.clip(np.linspace(1, 0, n) * 6, 0, 1) ** .5; o = np.stack([rough(n, R, max(2., wave / (L / n))) for _ in range(3)], 1) * [1, 1, .7]; return P + o * amp * w[:, None]
def root(a, L, r0, R):
    n = 22; s = np.linspace(0, 1, n); az = math.radians(a) + .55 * rough(n, R, 6.) * s; st_ = np.stack([np.cos(az), np.sin(az)], 1) * L / (n - 1); q = np.array(H.TREE) + np.vstack([[0, 0], np.cumsum(st_[1:], 0)]); r = r0 * (1 - s) ** .72 + .010; z = np.empty(n)
    for i, (x, y) in enumerate(q):
        lim = H.inner(x, .18) - r[i] - .012; q[i, 1] = y = float(np.clip(y, -lim, lim)); q[i, 0] = x = float(np.clip(x, H.AFT + r[i] + .03, H.FORE - r[i] - .03)); z[i] = H.earth(x, y) + r[i] * .22 + .17 * math.exp(-(s[i] * L) / .15) - .075 * ss(.62, 1., s[i]) + .012 * math.sin(9 * s[i] + a)
    return np.stack([q[:, 0], q[:, 1], z], 1), r
HABIT = dict(levels=4, scale=1, scaleV=0, branches=[0, 0, 1, 1], branchSpacing=[0, 0, .145, .100], branchMin=[0, 0, 4, 2], branchMax=[0, 0, 40, 12], length=[1, 1, .34, .44], lengthV=[0, 0, .10, .12], lengthMin=[0, 0, .26, .10], lengthMax=[None, None, 1.0, .40], lengthScaleBase=[1, 1, .85, 1.05], lengthScaleMid=[None, None, 1.10, 1.0], lengthScaleTip=[1, 1, .45, .60], downAngle=[0, 0, 54, 50], downAngleV=[0, 0, 13, 14], downAngleProgress=[0, 0, -12, -8],
  azimuthStart=[None, None, 90, 60], rotate=[0, 0, 180, 137], rotateV=[0, 0, 44, 34], branchStart=[0, 0, .22, .14], branchEnd=[1, 1, .985, .97], branchJitter=[0, 0, .016, .03], curve=[0, 0, 0, 0], curveBack=[0, 0, 0, 0], curveV=[0, 0, 74, 46], curveRes=[4, 8, 8, 4], level_=[0, 0, .46, .40], planeTilt=[0, 0, 6, 10], tipUp=[0, 0, .10, .26], attractionUp=0, ratioPower=1.10, flare=0, taper=[1, 1, .86, .80], radialSegments=[24, 10, 4, 3])
def skeleton(R):
    """every stem of the tree: points, radii, level, how far along the wood from the fork (the wind's measure), and the drawn ones' names"""
    P, r = smooth(TRUNK['p'], TRUNK['r'], .024); S = {'trunk': dict(P=P, r=r, level=0, s0=0., name='trunk')}
    for k, d in LIMBS.items():
        q, w = smooth(d['p'], d['r'], .058); q = wander(q, R, .030 if d['r'][0] > .07 else .024); par = S[d['on']]; j = int(np.argmin(np.linalg.norm(par['P'] - q[0], axis=1))); q = q + (par['P'][j] - q[0]) * (1 - ss(0, .45, np.linspace(0, 1, len(q))))[:, None]; rp = float(par['r'][j]);      # it leaves from the very middle of the wood that bears it
        S[k] = dict(j0=int(np.searchsorted(np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))], .55 * rp)) - 1, P=q, r=w * (1 + .06 * rough(len(q), R, 5.)) * np.r_[np.ones(len(q) - 3), .86, .60, .14], level=1, s0=par['s0'] + (0 if d['on'] == 'trunk' else np.linalg.norm(np.diff(par['P'][:j + 1], axis=0), axis=1).sum()), name=k)
    drawn = [dict(points=st(S['trunk']['P'][::4]).tolist(), radii=S['trunk']['r'][::4].tolist(), level=0, grow=False)]
    for k, d in LIMBS.items():
        q = S[k]['P']; L = np.linalg.norm(np.diff(q, axis=0), axis=1).sum(); thick = d['r'][0] > .07; drawn.append(dict(points=st(q[::3]).tolist(), radii=S[k]['r'][::3].tolist(), level=1, parent=0, over=dict(branchStart=(.46 if k == 'front' else .38) if thick else .20, lengthMax=.98 if thick else .82, lengthMin=.26)))
    sk = generate_skeleton(dict(HABIT, drawn=drawn), tree_rng('Yoshino Cherry', 22)); names = ['trunk'] + list(LIMBS); out = []; at_ = {}
    for s in sk['stems']:
        if s['level'] < 2: at_[s['id']] = S[names[s['id']]]; continue
        q = bl(np.array([(p.x, p.y, p.z) for p in s['points']])); par = at_[s['parentId']]; j = int(np.argmin(np.linalg.norm(par['P'] - q[0], axis=1))); e = dict(P=q, r=np.maximum(np.array(s['radii']), .0014) * np.r_[np.ones(len(q) - 1), .35], level=s['level'], s0=par['s0'] + np.linalg.norm(np.diff(par['P'][:j + 1], axis=0), axis=1).sum(), name=None, par=par); at_[s['id']] = e; out.append(e)
    for e in list(S.values()) + out: e['s'] = e['s0'] + np.r_[0, np.cumsum(np.linalg.norm(np.diff(e['P'], axis=0), axis=1))]
    droop(list(S.values()) + out)
    for e in out: e['ok'] = clear(e) and e['par'].get('ok', True)
    return S, [e for e in out if e['ok']]
def droop(E):
    """the weight of the flowers: thin wood far out hangs a little"""
    for e in E:
        if e['level'] >= 1: h = np.hypot(e['P'][:, 0] - .1, e['P'][:, 1]); e['P'][:, 2] -= .055 * np.clip((h - .8) / 1.8, 0, 1.4) ** 1.6 + .05 * np.clip(((e['s'] - e['s0']) if e['level'] == 2 else (e['s0'] - e['par']['s0']) if e['level'] == 3 else 0.) / np.float64(.6), 0, 1) ** 2
def clear(e):
    """no branch in the water, in the boat's deck, or before the lantern"""
    P = e['P']; low = P[:, 2] < .50 + .30 * (np.abs(P[:, 0]) > 1.9) * (np.abs(P[:, 1]) < .8) + .72 * (P[:, 0] < -1.9) * (P[:, 1] > -1.25) * (P[:, 0] > -3.5); lamp = np.linalg.norm(P - LANTERN, axis=1) < .46; return not (low.any() or lamp.any())
LANTERN = np.array([2.02, -1.24, 1.22])
# ------------------------------------------------------------------------------------------------ where flowers stand
def sprouts(S, skin, R, put):
    """old cherries flower straight out of the bark too: a few knots on trunk and limbs, mostly on the upper side"""
    for k, t in (('trunk', .40), ('trunk', .62), ('trunk', .78), ('trunk', .52), ('left', .17), ('left', .30), ('left', .44), ('right', .22), ('right', .40), ('front', .26), ('lead', .16), ('lead', .36), ('lead', .50), ('lead2', .20), ('lead2', .38), ('back', .3)):
        e = S[k]; j = int(t * (len(e['P']) - 1)); p, T = e['P'][j], nrm(e['P'][j + 1] - e['P'][j]); o = nrm(np.cross(T, nrm(R.normal(size=3)))); o = o if o[2] > -.25 and (k != 'trunk' or o[1] < .3) else -o; h = e['r'][j]
        for _ in range(14): h -= .85 * float(skin.d(p + o * h)[0][0])
        for u in range(R.choice([2, 3, 3])): d = nrm(o + R.normal(size=3) * .55 + [0, 0, .15]); put(p + o * (h + .008) + T * R.normal() * .016 + np.cross(T, o) * R.normal() * .010, d, T, e['s'][j], R.choice([4, 5, 5, 6]), -1, .5, 0)
def clusters(S, E, R, skin):
    """a spur every few centimetres round the thin wood, short shoots on the thick: foot, outward, along the wood's heading, stem, how far along"""
    C = dict(p=[], d=[], t=[], s=[], n=[], stem=[], x=[], lvl=[])
    def put(p, d, t, s, n, i, x, lv): [C[k].append(v) for k, v in zip(C, (p, d, t, s, n, i, x, lv))]
    for i, e in enumerate(E):
        P, r, lv = e['P'], e['r'], e['level']; q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L = q[-1]; step = .050; x = (.026 if lv == 3 else .09) if lv >= 2 else L * .22; az = R.rand() * 6.28
        while x < L - .004:
            j = min(np.searchsorted(q, x) - 1 if x > 0 else 0, len(P) - 2); j = max(j, 0); f = (x - q[j]) / max(q[j + 1] - q[j], 1e-9); p = P[j] * (1 - f) + P[j + 1] * f; rr = r[j] * (1 - f) + r[j + 1] * f; T = nrm(P[j + 1] - P[j]); az += 2.39996 + R.normal() * .35; a = nrm(np.cross(T, [0, 0, 1.] if abs(T[2]) < .95 else [1., 0, 0])); b = np.cross(T, a); o = a * math.cos(az) + b * math.sin(az)
            if rr < .032 and (lv >= 2 or rr < .012 or R.rand() < .80):
                n_ = R.choice([1, 2, 2, 3] if lv >= 2 or rr < .012 else [1, 1, 2]); az0 = az
                for u in range(n_):                                                      # a knot of one to three umbels from the same old spur, bare twig to the next one
                    q_ = az0 + u * math.tau / n_ * R.uniform(.8, 1.2); o = a * math.cos(q_) + b * math.sin(q_); d = nrm(o + T * R.uniform(-.10, .60) + [0, 0, .10]); put(p + o * rr * .96 + T * R.normal() * .005, d, T, e['s'][j], R.choice([3, 4, 4, 5, 5, 6]), i, x / L, lv)
            x += (step + 1.9 * max(0., rr - .0045)) * R.uniform(.65, 1.40)
        put(P[-1], nrm(P[-1] - P[-2] + [0, 0, .004]), nrm(P[-1] - P[-2]), e['s'][-1], R.choice([3, 4, 5]), i, 1., lv)
    sprouts(S, skin, np.random.RandomState(77), put); return {k: np.array(v) for k, v in C.items()}
def flowers(C, R):
    """every flower of every cluster: middle of the calyx rim, where it looks, spin, size, which picture, how far open"""
    F = dict(c=[], n=[], own=[], spin=[], size=[], kind=[], foot=[]); X = lambda d: (lambda x: np.stack([x, np.cross(d, x), d]))(nrm(np.cross([0, 0, 1.] if abs(d[2]) < .95 else [1., 0, 0], d))); young = R.beta(1.2, 2.2, len(C['p']))
    for i in range(len(C['p'])):
        d = C['d'][i]; M = X(d); n = int(C['n'][i]); q = C['p'][i] + d * .006; a0 = R.rand() * 6.28; old = young[i]
        for k in range(n):
            mid = k == 0 and n > 4; th = math.radians(R.uniform(8, 28) if mid else R.uniform(40, 78)); ph = a0 + k * math.tau / max(n - (n > 4), 1) + R.normal() * .25; e = np.array([math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)]) @ M; e = nrm(e + [0, 0, -.30 * R.uniform(.3, 1.4)]); l = .0318 * R.uniform(.80, 1.18); c = q + e * l; f = nrm(e + R.normal(size=3) * .24 + [0, 0, -.08]); z = R.rand(); kind = -1 if z < .055 else R.choice([0, 1, 2, 3, 4]) if old < .45 else R.choice([0, 1, 2, 5, 6, 7]); [F[k_].append(v) for k_, v in zip(F, (c, f, i, R.rand() * 6.28, R.uniform(.90, 1.08), kind, q))]
    return {k: np.array(v) for k, v in F.items()}
class Bloom:
    """cards of the blossom: points, triangles, uvs from before and from behind"""
    KEYS = ('V', 'F', 'UV', 'UB', 'N', 'own', 'tone')
    def __init__(s, page): s.page = page; s.o = {k: [] for k in s.KEYS}; s.n = 0
    def add(s, V, F, UV, UB, N, own, tone): [s.o[k].append(np.asarray(v)) for k, v in zip(s.KEYS, (V, F + s.n, UV, UB, N, own, tone))]; s.n += len(V)
    def place(s, part, view): c = s.page.parts[part][view]; x, y, w, h = c['at']; x0, x1, y0, y1 = c['win']; z = s.page.size; return lambda a, b: np.stack([(x + (a - x0) / (x1 - x0) * w) / z, (y + (b - y0) / (y1 - y0) * h) / z], -1)
    def cups(s, F, tone, R, deep=.0062):
        """each flower a cup of five triangles, a corner to every petal"""
        k = np.arange(5) * math.tau / 5 + math.pi / 2; r = .0204; X = np.vstack([[0, 0, .0006], np.stack([np.cos(k) * r, np.sin(k) * r, np.full(5, deep)], 1)]); T = np.array([[0, 1 + i, 1 + (i + 1) % 5] for i in range(5)]); n = len(F['c']); f = nrm(F['n']); a = np.where(np.abs(f[:, 2:]) < .95, [[0, 0, 1.]], [[1., 0, 0]]); x = nrm(np.cross(a, f)); y = np.cross(f, x); c, q = np.cos(F['spin'])[:, None], np.sin(F['spin'])[:, None]; x, y = x * c + y * q, y * c - x * q; z = F['size'][:, None, None]; op = R.uniform(.55, 1.5, (n, 1)); W = F['c'][:, None] + (x[:, None] * X[None, :, :1] + y[:, None] * X[None, :, 1:2]) * z + f[:, None] * (X[None, :, 2:] * z * op[..., None])
        rim = nrm(f[:, None] * .80 - (x[:, None] * X[None, 1:, :1] + y[:, None] * X[None, 1:, 1:2]) / r * .42 * op[..., None]); N = np.concatenate([f[:, None], rim], 1); UV = np.zeros((n, 6, 2)); UB = np.zeros((n, 6, 2))
        for k_ in range(8): m = F['kind'] == k_; UV[m] = s.place('flower%d' % k_, 'face')(X[:, 0], X[:, 1])[None]; UB[m] = s.place('flower%d' % k_, 'back')(X[:, 0], -X[:, 1])[None]
        s.add(W.reshape(-1, 3), (T[None] + np.arange(n)[:, None, None] * 6).reshape(-1, 3), UV.reshape(-1, 2), UB.reshape(-1, 2), N.reshape(-1, 3), np.repeat(F['own'], 6), np.repeat(tone[F['own']] + R.normal(size=n) * .12, 6))
    def folds(s, F, tone, R):
        """flowers deep in the crown: one picture folded along its middle"""
        r = .0188; X = np.array([(-r, -r, .0042), (r, -r, .0008), (r, r, .0042), (-r, r, .0008)]); T = np.array([[0, 1, 3], [1, 2, 3]]); n = len(F['c']); f = nrm(F['n']); a = np.where(np.abs(f[:, 2:]) < .95, [[0, 0, 1.]], [[1., 0, 0]]); x = nrm(np.cross(a, f)); y = np.cross(f, x); c, q = np.cos(F['spin'])[:, None], np.sin(F['spin'])[:, None]; x, y = x * c + y * q, y * c - x * q; z = F['size'][:, None, None]; W = F['c'][:, None] + (x[:, None] * X[None, :, :1] + y[:, None] * X[None, :, 1:2]) * z + f[:, None] * X[None, :, 2:] * z; N = nrm(f[:, None] * .88 - (x[:, None] * X[None, :, :1] + y[:, None] * X[None, :, 1:2]) / r * .26); UV = np.zeros((n, 4, 2)); UB = np.zeros((n, 4, 2))
        for k_ in range(8): m = F['kind'] == k_; UV[m] = s.place('flower%d' % k_, 'face')(X[:, 0], X[:, 1])[None]; UB[m] = s.place('flower%d' % k_, 'back')(X[:, 0], -X[:, 1])[None]
        s.add(W.reshape(-1, 3), (T[None] + np.arange(n)[:, None, None] * 4).reshape(-1, 3), UV.reshape(-1, 2), UB.reshape(-1, 2), N.reshape(-1, 3), np.repeat(F['own'], 4), np.repeat(tone[F['own']] + R.normal(size=n) * .12, 4))
    def quads(s, part, view, p, d, up, own, tone, scale=1., foot=(0, 0)):
        """flat pictures: the part's own +x along d (side pictures: u = up)"""
        c = s.page.parts[part][view]; x0, x1, y0, y1 = c['win']; n = len(p); d = nrm(d); w = nrm(np.cross(up, d)); u = np.cross(d, w); g = u if view == 'side' else w; q = np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]); W = p[:, None] + (d[:, None] * (q[None, :, :1] - foot[0]) + g[:, None] * (q[None, :, 1:] - foot[1])) * np.reshape(scale, (-1, 1, 1)); uv = np.tile(s.place(part, view)(q[:, 0], q[:, 1]), (n, 1)); N = np.repeat(np.cross(d, g), 4, 0); F = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(n)[:, None, None] * 4).reshape(-1, 3); s.add(W.reshape(-1, 3), F, uv, uv, N, np.repeat(own, 4), np.repeat(tone, 4))
    def done(s): return {k: np.concatenate(v).astype(np.int32 if k in ('F', 'own') else np.float32) for k, v in s.o.items()}
def real(B, F, m, tone, R, page):
    """the flowers right before the lens: five petals, stamens, calyx and stalk, each a little mesh"""
    G = [(u, t) for t in (0, .22, .46, .70, .88, 1.03) for u in (-1.07, -.56, 0., .56, 1.07)]; u, t = np.array(G).T; from bloom import outline; x, y = outline(t, u); T = np.array([q for j in range(5) for i in range(4) for q in ((j * 5 + i, j * 5 + i + 6, j * 5 + i + 1), (j * 5 + i, j * 5 + i + 5, j * 5 + i + 6))]); L, W = .0170, .0148
    for i in np.nonzero(m)[0]:
        f, c, z, own = nrm(F['n'][i]), F['c'][i], F['size'][i], F['own'][i]; a = np.array([0, 0, 1.]) if abs(f[2]) < .95 else np.array([1., 0, 0]); X = nrm(np.cross(a, f)); M = np.stack([X, np.cross(f, X), f]); o = np.clip(R.normal(.88, .13), .35, 1.05); el0 = math.radians(74 - 62 * o); tn = tone[own] + R.normal() * .1; kind = 'petal%d' % (R.choice([0, 1, 2]) if F['kind'][i] < 5 else 3); uv = B.place(kind, 'face')(x * .017, y * .82 * .5 * .017)
        for k in range(5):
            cup, rise, bk = .26 + .5 * (1 - o) + R.uniform(-.06, .10), .45, .5 * o * R.uniform(.5, 1.2); zz = cup * W * .5 * u ** 2 * np.sin(np.pi * np.clip(t * .85 + .12, 0, 1)) + L * (rise * .30 * np.sin(np.pi * .5 * t) - bk * .30 * t ** 2.6) + .00045 * np.abs(u) ** 2 * t * np.sin(4 * t + R.rand() * 6 + 2 * np.sign(u)); P = np.stack([x * L * R.uniform(.95, 1.07), y * W * .5 * R.uniform(.94, 1.06), zz], 1); r_ = .10 + R.normal() * .09; P = P @ np.array([[1, 0, 0], [0, math.cos(r_), math.sin(r_)], [0, -math.sin(r_), math.cos(r_)]]); e = el0 + R.normal() * .10; P = P @ np.array([[math.cos(e), 0, math.sin(e)], [0, 1, 0], [-math.sin(e), 0, math.cos(e)]]); P = P + [.0016, 0, .0004 + .0002 * (k % 2)]; q = F['spin'][i] + k * math.tau / 5 + R.normal() * .05; P = P @ np.array([[math.cos(q), math.sin(q), 0], [-math.sin(q), math.cos(q), 0], [0, 0, 1]]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, j], fn) for j in range(3)]; N = nrm(N); N = N if N[:, 2].mean() > 0 else -N; B.add(c + (P * z) @ M, T, uv, uv, N @ M, np.full(len(P), own), np.full(len(P), tn))
        old = int(F['kind'][i] >= 5); g = R.rand() * 3.14
        for j in range(3): d = M[0] * math.cos(g + j * math.pi / 3) + M[1] * math.sin(g + j * math.pi / 3); B.quads('stamens%d' % old, 'side', c[None] + f * .0002, d[None], f[None], np.array([own]), np.array([.5]), z)
    return B
def stalks(B, F, m, R):
    """calyx and stalk of the flowers before the lens, as wood"""
    out = []
    for i in np.nonzero(m)[0]: f = nrm(F['n'][i]); c = F['c'][i]; z = F['size'][i]; a = F['foot'][i]; e = c - f * .0078 * z; mid = (a + e) / 2 - f * np.linalg.norm(e - a) * .10; P = np.array([c + f * .0003, c - f * .0045 * z, e, mid, a]); out.append((P, np.array([.0020, .0016, .0008, .00058, .0006]) * z, F['own'][i]))
    return out
# ------------------------------------------------------------------------------------------------ the three levels
def tree(level, pages, state):
    R = np.random.RandomState(7 + level); S, E, C, F = state['S'], state['E'], state['C'], state['F']; skin = state['skin']; b = Bark(TILE); near = level == 0; meta = []                                  # meta: for every tube, how far along the wood each ring stands
    def tube(P, r, n, s, on=False, **k): b.tile = float(np.clip(np.max(r) * 22, .75, TILE)) if np.max(r) < .1 else TILE; (tube_on(b, skin, P, r, n, **k) if on else b.tube(P, r, n, **k)); nv = len(b.o['V'][-1]); m = (n + 1) * len(P); meta.append(np.r_[np.repeat(s, n + 1), np.full(nv - m, s[-1])])
    t = S['trunk']; j = np.arange(0, len(t['P'])) if near else np.unique(np.r_[np.arange(0, len(t['P']), (3, 7)[level - 1]), len(t['P']) - 1]); tube(t['P'][j], t['r'][j], (64, 16, 9)[level], t['s'][j] * 0, on=True, close=.5)
    for P, r, _ in state['roots']: k = np.unique(np.r_[np.arange(2, len(P), (1, 3, 5)[level]), len(P) - 1]); tube(P[k], r[k] * np.r_[np.ones(len(k) - 1), .3], (12, 6, 4)[level], np.zeros(len(P[k])), on=True, grow_=2.0)
    for e in list(S.values())[1:]:
        thick = e['r'][0] > .07; k = (1 if thick else 1, 3 if thick else 4, 8)[level]; j = np.unique(np.r_[np.arange(max(e['j0'], 0), len(e['P']), k), len(e['P']) - 1]); tube(e['P'][j], e['r'][j], ((20 if thick else 10), (8 if thick else 5), (5 if thick else 3))[level], np.maximum(e['s'][j] - .25, 0), on=True, sink=.05, grow_=(2.4, 1.9, 1.35)[level])
    if near:
        for P, r in state['stubs']: tube(P, r, 10, np.full(len(P), .1), wood=ss(.45, .8, np.linspace(0, 1, len(P))), cap=True)
    for e in E:
        P, r, n = e['P'], e['r'] * (1. if near else 1.12), len(e['P']); g = r.copy(); g[0] *= 1.45; l = np.linalg.norm(np.diff(P, axis=0), axis=1).sum()
        if near: j = np.unique(np.linspace(0, n - 1, 6).astype(int)) if e['level'] == 2 else np.unique(np.linspace(0, n - 1, 4 if l > .2 else 3).astype(int)); tube(P[j], g[j], 5 if r[0] > .012 else 4 if r[0] > .008 else 3, np.maximum(e['s'][j] - .25, 0), sink=float(r[0]) * .6)
        elif (e['level'] == 2 and (level == 1 or l > .5)) or (level == 1 and l > .32): j = np.unique(np.linspace(0, n - 1, (4 if e['level'] == 2 else 2) if level == 1 else 3).astype(int)); tube(P[j], g[j], 3, np.maximum(e['s'][j] - .25, 0))
    page = pages['bloom' if near else 'sprig']; B = Bloom(page); tone = R.beta(2, 2, len(C['p']))
    if near:
        hero = np.linalg.norm(C['p'] - CLOSE, axis=1); hero = hero < np.sort(hero)[HERO]; hf = hero[F['own']] & (F['kind'] >= 0); m = (F['kind'] >= 0) & ~hf; out_ = C['open'][F['own']] > np.quantile(C['open'], .50); B.cups({k: v[m & out_] for k, v in F.items()}, tone, R); B.folds({k: v[m & ~out_] for k, v in F.items()}, tone, R); real(B, F, hf, tone, R, page)
        for P, r, own in stalks(B, F, hf, R): tube(P, r, 4, np.full(len(P), 1.), wood=np.array([-1., -1, -.85, -.45, -.3])); meta[-1] = np.full(len(meta[-1]), -1. - own)      # wood < 0: green and red, not bark
        q = F['kind'] < 0; i = np.nonzero(q)[0]; k = R.randint(3, size=len(i))
        for a in range(3): w = i[k == a]; d = nrm(F['c'][w] - F['foot'][w]); up = nrm(np.cross(d, R.normal(size=(len(w), 3)))); B.quads('bud%d' % a, 'side', F['foot'][w], up, d, F['own'][w], tone[F['own'][w]], 1.05, foot=(0, -.024))
        i = np.nonzero(~hero & (C['open'] > np.quantile(C['open'], .35)))[0]; k = R.randint(4, size=len(i))
        for a in range(4): w = i[k == a]; B.quads('stalks%d' % a, 'face', C['p'][w], C['d'][w], nrm(R.normal(size=(len(w), 3))), w, tone[w], .92)
        tip = np.nonzero((C['x'] == 1.) & (R.rand(len(C['x'])) < .55))[0]; k = R.randint(3, size=len(tip))
        for a in range(3):
            w = tip[k == a]; up = nrm(R.normal(size=(len(w), 3)) * .5 + [0, 0, 1.])
            for v in ('face', 'side'): B.quads('leaves%d' % a, v, C['p'][w], C['t'][w], up, w, tone[w], R.uniform(.8, 1.15, len(w)))
    else:
        L = Leaves(page); own = []
        for i, e in enumerate(state['all']):
            P = e['P']; l = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); w = np.nonzero(C['stem'] == i)[0]
            if not len(w): continue
            x0 = C['x'][w].min() * l; gap, big = (.123, 1.11) if level == 1 else (.318, 1.99); n = max(1, int(round((l - x0) / gap)))
            for k in range(n):
                x = x0 + (l - x0) * (k + .2 + .1 * R.rand()) / n; near_ = np.abs(C['x'][w] * l - x).min()
                if near_ > gap: continue
                p = point_on(P, min(x / l, 1.)); q = point_on(P, min((x + .06) / l, 1.)); T = nrm(q - p) if np.linalg.norm(q - p) > .01 else nrm(P[-1] - P[-2]); up = nrm(R.normal(size=3) * .55 + [0, 0, 1.]); part = 'abcd'[R.randint(4)]; j = w[np.argmin(np.abs(C['x'][w] * l - x))]; L.put(part, ('top', 'side') + (('end',) if level == 1 and R.rand() < .35 else ()), p, T, up, big * R.uniform(.92, 1.10), bool(R.rand() < .5), shift=dict(end=(.07, 0, 0)), turn=dict(side=R.normal() * .25), tone=tone[j]); own.append(j)
        q = L.done(); B.add(q['V'], q['F'], q['UV'], q['UV'], q['N'], np.array(own)[q['own']], q['tone'])
    bark, l = b.done(), B.done(); bark['seam'] = np.concatenate([np.r_[getattr(b, 'seams', {}).get(i, np.zeros(0)), np.zeros(len(v))][:len(v)] for i, v in enumerate(b.o['V'])]).astype(np.float32); s_ = np.concatenate(meta).astype(np.float32); page.trans = .5; mid = np.array([-.25, 0, 2.2]); lit(bark, l, page, mid, bias=.045 if near else .08, S=768)
    fl = s_ < 0; ow = np.where(fl, -1 - s_, 0).astype(int); sway = lambda s: (np.clip(s, 0, 4.) / 3.2) ** 1.5; bark['sway'] = np.where(fl, sway(np.maximum(C['s'][ow] - .25, 0)), sway(np.maximum(s_, 0))).astype(np.float32); bark['pivot'] = np.where(fl[:, None], C['p'][ow], bark['V']).astype(np.float32); beat = np.random.RandomState(5).rand(len(C['p'])); bark['beat'] = np.where(fl, beat[ow], 0).astype(np.float32); l['sway'] = sway(np.maximum(C['s'][l['own']] - .25, 0)).astype(np.float32); l['pivot'] = C['p'][l['own']].astype(np.float32); l['beat'] = beat[l['own']].astype(np.float32); l['ao'] = np.clip(l['ao'], 0, 1)
    if near: l['near'] = hero[l['own']].astype(np.float32)
    if fl.any(): bark['ao'][fl] = np.interp(ow[fl], np.arange(len(C['p'])), np.bincount(l['own'], l['ao'], len(C['p'])) / np.maximum(np.bincount(l['own'], minlength=len(C['p'])), 1))
    p = os.path.join(DATA, 'cherry_%d.npz' % level); np.savez(p, **{'b_' + k: v for k, v in bark.items()}, **{'l_' + k: v for k, v in l.items()}, page=page.name, bark='cherry', trans=.5); np.savez(os.path.join(DATA, 'tree_cherry_%d_0.npz' % level), **{'b_' + k: v for k, v in bark.items() if k in ('V', 'F', 'N', 'UV', 'ao', 'size')}, b_wood=np.maximum(bark['wood'], 0), **{'l_' + k: v for k, v in l.items() if k in ('V', 'F', 'UV', 'N', 'ao', 'tone', 'B')}, page=page.name, bark='cherry', trans=.5)
    V = np.concatenate([bark['V'], l['V']]); print('CHERRY level %d: wood %d + bloom %d = %d triangles; %d clusters, %d flowers; x %.2f..%.2f  y %.2f..%.2f  top %.2f' % (level, len(bark['F']), len(l['F']), len(bark['F']) + len(l['F']), len(C['p']), len(F['c']), V[:, 0].min(), V[:, 0].max(), V[:, 1].min(), V[:, 1].max(), V[:, 2].max()), flush=True); return bark, l
CLOSE = np.array([1.72, -1.38, 1.86]); HERO = 120                                            # the blossoms the film comes close to: over the lantern
def light(C, F, S, E, R):
    """clusters where no light comes in are left out: an old crown blooms in its shell"""
    c = C['p'] + C['d'] * .03; n = len(c); M = nrm(R.normal(size=(n, 3))); X = nrm(np.cross(M, R.normal(size=(n, 3)))); Y = np.cross(M, X); q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * .026; V = (c[:, None] + X[:, None] * q[None, :, :1] + Y[:, None] * q[None, :, 1:]).reshape(-1, 3); T = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(n)[:, None, None] * 4).reshape(-1, 3); s = Soup(V, T, mid=(-.25, 0, 2.2)).light(96, 512); return s.open_at(c, .06)[:, 0]
def main():
    t0 = time.time(); rast.set_num_threads(int(os.environ.get('CARD_THREADS', 24))); R = np.random.RandomState(22); S, E = skeleton(R); roots = [(*root(a, L, r, R), a) for a, L, r in ROOTS]; order = [('trunk', S['trunk']['P'], S['trunk']['r'], 0.)] + [('root', P, r, .085) for P, r, _ in roots] + [(k, S[k]['P'], S[k]['r'], float(np.clip(S[k]['r'][0] * 1.0, .03, .11))) for k in LIMBS]; skin = Skin(order); stubs = []
    for k, t, d, L, r in STUBS: e = S[k]; p = point_on(e['P'], t); q = np.linspace(0, 1, 6)[:, None]; stubs.append((p + nrm(np.array(d)) * q * (L + float(np.interp(t, np.linspace(0, 1, len(e['r'])), e['r']))), r * np.array([1.6, 1.35, 1.1, 1., 1.05, .95])))
    allE = E + [S[k] for k in LIMBS]; C = clusters(S, allE, R, skin); o = light(C, None, S, E, R); lo = float(np.quantile(o, .12)); keep = (o > lo + .16 * R.rand(len(o)) - .06) | (C['stem'] < 0); print('openness', np.percentile(o, (2, 10, 25, 50, 75, 95)).round(3)); print('%d side branches, %d twigs, %.0f m of them; clusters %d, in the light %d   %.0fs' % (sum(e['level'] == 2 for e in E), sum(e['level'] == 3 for e in E), sum(np.linalg.norm(np.diff(e['P'], axis=0), axis=1).sum() for e in E), len(o), keep.sum(), time.time() - t0), flush=True); C['open'] = o; C = {k: v[keep] for k, v in C.items()}; w = [H.sheer(p[0]) - .02 if abs(p[1]) < H.wide(p[0]) else .06 for p in C['p']]; k = C['p'][:, 2] > np.array(w) + .07; C = {q: v[k] for q, v in C.items()}
    F = flowers(C, R); pages = {k: Page(k) for k in ('bloom', 'sprig')}; state = dict(S=S, E=E, C=C, F=F, skin=skin, roots=roots, stubs=stubs, all=allE); lv = [int(a) for a in sys.argv[1:]] or [0, 1, 2]
    for a in lv: tree(a, pages, state)
    o = light(C, None, S, E, R); i = np.nonzero((o > .28) & (C['p'][:, 2] > 1.1))[0]; q = [i[0]]; d = np.linalg.norm(C['p'][i] - C['p'][q[0]], axis=1)
    while len(q) < 84: j = int(np.argmax(d)); q.append(i[j]); d = np.minimum(d, np.linalg.norm(C['p'][i] - C['p'][i[j]], axis=1))                 # spread evenly over the open side of the crown
    json.dump([[round(float(v), 3) for v in C['p'][k] + C['d'][k] * .04] for k in q], open(os.path.join(DATA, 'release.json'), 'w')); print('done %.0fs' % (time.time() - t0), flush=True)
if __name__ == '__main__': main()
