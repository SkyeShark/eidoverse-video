"""act.py: what the guest does while the tea is poured, frame by frame, as one body (bench space, metres): hips, chest, shoulders, elbows, wrists, how far each mitten is closed, the pot, the cup, their eyes.
Every value is a sum of minimum-jerk moves, so nothing starts, stops or turns with a jerk; the hands ride on what they hold. -> data/act.npz
    python act.py          solves, measures (jerk, bent joints, what comes near what), writes"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE); GUEST = os.path.dirname(FPV); sys.path[:0] = [p for p in (HERE, os.path.join(GUEST, 'src')) if p not in sys.path]
from ksolve import rot
import body as B
F0, F1, PRE = 5473, 5664, 5449                                                                       # the shot, and where the motion begins (the coat needs a run-up)
sec = lambda f: (np.asarray(f, float) - 1) / 24
FR = np.arange(PRE, F1 + 1); TT = sec(FR); N = len(FR)
s5 = lambda u: (lambda u: u * u * u * (10 - 15 * u + 6 * u * u))(np.clip(u, 0, 1))
def keys(v0, *moves):
    """v0, then (from, until, value): overlapping moves add up"""
    v0 = np.asarray(v0, float); x = np.zeros((N,) + v0.shape) + v0; prev = v0
    for a, b, v in moves: v = np.asarray(v, float); x += (s5((TT - a) / (b - a))[(...,) + (None,) * v0.ndim]) * (v - prev); prev = v
    return x
ramp = lambda a, b: s5((TT - a) / (b - a))
u_ = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def Rz(deg): a = np.radians(np.asarray(deg, float)); c, s, o, i = np.cos(a), np.sin(a), 0 * a, 0 * a + 1; return np.stack([np.stack([c, -s, o], -1), np.stack([s, c, o], -1), np.stack([o, o, i], -1)], -2)
def Rx(deg): a = np.radians(np.asarray(deg, float)); c, s, o, i = np.cos(a), np.sin(a), 0 * a, 0 * a + 1; return np.stack([np.stack([i, o, o], -1), np.stack([o, c, -s], -1), np.stack([o, s, c], -1)], -2)
def Ry(deg): a = np.radians(np.asarray(deg, float)); c, s, o, i = np.cos(a), np.sin(a), 0 * a, 0 * a + 1; return np.stack([np.stack([c, o, s], -1), np.stack([o, i, o], -1), np.stack([-s, o, c], -1)], -2)
def mat(R, p): M = np.zeros(np.broadcast_shapes(R.shape[:-2], p.shape[:-1]) + (4, 4)); M[..., :3, :3] = R; M[..., :3, 3] = p; M[..., 3, 3] = 1; return M
def slerp(A, B_, u):
    """rotation (3x3, maybe mirrored the same way) from A to B_"""
    from scipy.spatial.transform import Rotation as Ro
    D = np.einsum('...ji,...jk->...ik', A, B_); v = Ro.from_matrix(D).as_rotvec() * np.asarray(u)[:, None]; return np.einsum('...ij,...jk->...ik', A, Ro.from_rotvec(v).as_matrix())
def mix(A, B_, u, arc=None):
    """a hand going from the place A (4x4 per frame) to the place B_: u 0..1; arc: a bow on the way, metres"""
    p = A[:, :3, 3] * (1 - u[:, None]) + B_[:, :3, 3] * u[:, None] + (0 if arc is None else (16 * (u * (1 - u)) ** 2)[:, None] * np.asarray(arc, float)); return mat(slerp(A[:, :3, :3], B_[:, :3, :3], u), p)
# ------------------------------------------------------------------------------------------------ the times (seconds of the film), tied to the sounds and to my own hands
T = dict(stream=(228.35, 230.25), pot_down=231.08, pot_free=231.20, cup_left=232.96, cup_up=231.90, near=232.95, out=233.95, my_right=234.46, right_off=233.99, move_on=235.05, left_off=234.80)
# ------------------------------------------------------------------------------------------------ the cup: it stands, comes up toward them, is held out to me, and goes home in my hands
CUP0 = np.array([-.040, -.075, .4455])
def cup(): return keys(CUP0, (T['cup_up'] - .02, T['near'], (-.035, -.300, .715)), (T['near'] - .35, T['out'], (-.225, -.375, .780)), (235.05, 235.80, (-.500, -.310, .800)))
TURN = -45.                                                                                        # it turns with my left palm under it as I draw it in: so both my wrists can follow
def turn(): return keys(0., (235.02, 235.84, TURN))
# ------------------------------------------------------------------------------------------------ the pot
LIP = np.array([.1200, 0, .0893]); SPOUT = 118.0; HIGH = .085                                     # how high the lip stands over the cup's rim
def pot():
    tilt = keys(14., (227.05, 228.34, 58.5), (228.40, 230.10, 63.), (230.02, 230.92, 0.)); lift = keys(.030, (227.05, 228.34, .0), (230.15, 230.85, .040)); az = keys(SPOUT, (230.35, 231.08, SPOUT - 10.))
    a = np.radians(np.maximum(tilt, 58.) - 20); vx, vz = np.cos(a) * .55, -np.sin(a) * .55; t = (vz + np.sqrt(vz * vz + 2 * 9.81 * (HIGH + .030))) / 9.81; d = np.stack([np.cos(np.radians(az)), np.sin(np.radians(az)), 0 * az], 1); R_ = Rz(az) @ Ry(tilt); lip = CUP0 - d * (vx * t)[:, None] + np.stack([0 * lift, 0 * lift, .072 + HIGH + lift], 1); p = lip - np.einsum('nij,j->ni', R_, LIP)
    u = ramp(230.30, T['pot_down']); down = np.array([-.122, -.166, .4456]); p = p * (1 - u[:, None]) + down * u[:, None]; h = ramp(230.42, T['pot_down']); p[:, 2] = np.where(u > 0, p[:, 2] + .0, p[:, 2]); return mat(R_, p), tilt
# ------------------------------------------------------------------------------------------------ the holds (holds.npz): the hand's place in the frame of what it holds
H = np.load(FPV + '/data/holds.npz'); JN = ('f1', 'f2', 't_in', 't_out', 't2', 't2_in'); YAW = 66.                              # which way the mittens point round the cup, degrees to the right of the bench's forward
G_ = lambda p: mat(Rz(np.full(N, 180. - YAW)), p)
# (WIDE: fingers straight, the thumb drawn back from the wall it lay on: so a hand comes round the cup and leaves it)
OPEN = dict(f1=16, f2=20, t_in=26, t_out=2, t2=-4, t2_in=6); WIDE = dict(f1=0, f2=2, t_in=66, t_out=-42, t2=4, t2_in=-4); REST = dict(f1=20, f2=26, t_in=10, t_out=-4, t2=0, t2_in=10); jv = lambda d: np.array([d[k] for k in JN], float)
def off(M, back=0., dors=0., up=0., world=(0, 0, 0)): M = M.copy(); M[:, :3, 3] += -M[:, :3, 1] * back + M[:, :3, 2] * dors + np.array(world) + np.array([0, 0, up]); return M
# ------------------------------------------------------------------------------------------------ hips, chest, eyes
PELV = np.array([.405, -.012]); HIPS = 12.                                                         # where they sit and which way the lap points
def torso():
    sc = keys((.292, -.052, .945), (230.25, 231.20, (.188, -.126, .968)), (231.80, 233.05, (.318, -.058, .968)), (232.90, 234.00, (.172, -.172, .952)), (234.75, 236.0, (.318, -.060, .968))); yaw = keys(56., (230.25, 231.20, 60.), (231.80, 233.05, 54.), (232.9, 234.0, 64.), (234.75, 236.0, 56.)); pit = keys(24., (230.25, 231.20, 27.), (231.8, 233.05, 15.), (232.9, 234., 24.), (234.75, 236., 13.)); side = keys(5., (230.25, 231.20, 9.), (231.8, 233.05, 2.), (232.9, 234., 4.), (234.75, 236., 2.))
    br = .0022 * np.sin(2 * np.pi * (TT - 227.3) / 3.6); sc[:, 2] += br; return sc, yaw, pit, side
def bones(sc, yaw, pit, side):
    """bone name -> 4x4 per frame, taking the resting body (body.py, seated at X0, facing -Y) to where it is"""
    X = np.array([B.X0, 0, 0]); hip0, sp0, sh0 = X + (0, .045, .505), X + (0, .070, .73), X + (0, .075, .955); Rh = np.broadcast_to(Rz(-HIPS), (N, 3, 3)); hp = np.broadcast_to(np.array([PELV[0], PELV[1], .505]), (N, 3)); Rc = Rz(-yaw) @ Ry(side) @ Rx(pit); M = {}
    about = lambda R_, a, b: mat(R_, b - np.einsum('nij,j->ni', R_, a)); M['hips'] = about(Rh, hip0, hp); M['legs'] = M['hips']; M['chest'] = about(Rc, sh0, sc); Rs = slerp(Rh, Rc, np.full(N, .5)); a = hp + np.einsum('nij,j->ni', Rh, np.array([0, .012, .225])); b = sc + np.einsum('nij,j->ni', Rc, np.array([0, .004, -.225])); M['spine'] = about(Rs, sp0, (a + b) / 2)
    return M
def solve():
    out = dict(frames=FR); C_ = cup(); P, tilt = pot(); K = mat(Rz(turn()), C_); sc, yaw, pit, side = torso(); M = bones(sc, yaw, pit, side)
    cupR, cupL, potL = G_(C_) @ H['cup_R'], G_(C_) @ H['cup_L'], P @ H['pot_L']; jR, jL, jP = H['cup_R_j'], H['cup_L_j'], H['pot_L_j']
    fw = np.stack([-np.sin(np.radians(yaw)), -np.cos(np.radians(yaw)), 0 * yaw], 1); rt = np.stack([fw[:, 1], -fw[:, 0], 0 * yaw], 1)
    # where they lie at the end: on their own thighs, palms down
    hx = np.array([-np.sin(np.radians(HIPS)), -np.cos(np.radians(HIPS)), 0]); hr = np.array([hx[1], -hx[0], 0]); lap = lambda s, m, a, turn, w: np.broadcast_to(mat(_flat(s, hx, hr, turn), np.array([PELV[0], PELV[1], .668]) + hx * a + hr * m * w)[None], (N, 4, 4))
    lapR, lapL = lap('R', 1, .375, 16., .128), lap('L', -1, .345, -18., .105)
    # the left hand: on the pot; off it sideways; round to the cup; holds it out; lets go last; home
    a1 = off(potL, .030, .058, .030); b0 = off(cupL, .034, .066, .030); t0 = T['pot_free']; c1 = T['cup_left']; L = mix(potL, a1, ramp(t0, t0 + .42)); L = mix(L, b0, ramp(t0 + .12, c1 - .16), (.03, -.03, .15)); L = mix(L, cupL, ramp(c1 - .46, c1)); g = T['left_off']; L = mix(L, off(cupL, .058, .060, .036), ramp(g, g + .42)); L = mix(L, lapL, ramp(g + .20, g + 1.35), (.05, -.05, .05))
    JL = jP + (jv(OPEN) - jP) * ramp(t0 - .04, t0 + .30)[:, None]; JL = JL + (jv(WIDE) - JL) * ramp(c1 - 1.10, c1 - .45)[:, None]; JL = JL + (jL - JL) * ramp(c1 - .28, c1 + .06)[:, None]; JL = JL + (jv(WIDE) - JL) * ramp(g - .10, g + .20)[:, None]; JL = JL + (jv(REST) - JL) * ramp(g + .42, g + 1.1)[:, None]
    # the right hand: round the cup from the first frame on; lets go first, as soon as my hand has it
    g = T['right_off']; away = off(cupR, .050, .058, .010); R_ = mix(cupR, away, ramp(g, g + .50)); ib = int(np.abs(TT - g).argmin()); beside = np.broadcast_to(mat(slerp(cupR[ib:ib + 1, :3, :3], lapR[:1, :3, :3], np.array([.42])), np.array([BESIDE])), (N, 4, 4)); R_ = mix(R_, beside, ramp(g + .16, g + 1.16)); R_ = mix(R_, lapR, ramp(g + .92, g + 2.20))                      # it opens, goes back and aside, and sinks on its own side of the cup, right of it in their picture; only under the picture's edge does it turn home to the lap
    JR = jR + (jv(WIDE) - jR) * ramp(g - .10, g + .20)[:, None]; JR = JR + (jv(REST) - JR) * ramp(g + .42, g + 1.1)[:, None]
    X = np.array([B.X0, 0, 0]); arms = {}
    for s, W, m in (('L', L, 1.), ('R', R_, -1.)):
        S0 = np.einsum('nij,j->ni', M['chest'][:, :3, :3], B.J['sh'] * (m, 1, 1) + X) + M['chest'][:, :3, 3]; w = W[:, :3, 3]; d = w - S0; far = np.linalg.norm(d, axis=1); need = np.maximum(far - .515, 0); need = _soft(far - .505, .02); S = S0 + u_(d) * need[:, None]                       # a long reach brings the shoulder along
        side_ = rt * (-m); out_ = keys(1.7, (231.15, 232.05, .85), (232.4, 233.6, .75), (235.1, 236.0, .9))[:, None] if s == 'L' else keys(.30, (232.2, 233.6, .55), (234.6, 235.5, 1.5))[:, None]; up_ = keys(-1., (230.35, 231.10, 1.1), (231.16, 232.15, -1.)) if s == 'L' else np.full(N, -1.); pole = side_ * out_ + np.array([0, 0, 1.]) * up_[:, None] - fw * .25; E = _ik(S, w, B.L1, B.L2, pole); arms[s] = (S, E, w); out[f'S_{s}'], out[f'E_{s}'], out[f'W_{s}'] = S, E, W; f = u_(E - w)
        # a hand that holds nothing hangs in line with its forearm; one that holds keeps its hold, and bends at the wrist
        free = ramp(T['pot_free'], T['pot_free'] + .40) * (1 - ramp(T['cup_left'] - .62, T['cup_left'] - .02)) + ramp(T['left_off'] + .05, T['left_off'] + .5) if s == 'L' else ramp(T['right_off'] + .05, T['right_off'] + .5); W = relax(W, f, free, 26.); fh = np.einsum('nji,nj->ni', W[:, :3, :3], f); out[f'fore_{s}'] = fh; out[f'reach_{s}'] = need
    out.update(J_L=JL, J_R=JR, K=K, P=P, tilt=tilt, sc=sc, yaw=yaw, pit=pit, **{'M_' + k: v for k, v in M.items()})
    # their eyes: the head hangs forward from the neck and turns after what they look at
    nk = np.einsum('nij,j->ni', M['chest'][:, :3, :3], X + (0, .060, 1.085)) + M['chest'][:, :3, 3]; look = keys((-.004, -.160, .492), (230.35, 231.2, (-.050, -.135, .480)), (231.35, 232.95, (-.060, -.270, .690)), (232.75, 234.10, (-.300, -.330, .890)), (234.55, 235.75, (-.455, -.245, 1.035)))
    v = u_(look - nk); dn = -np.arcsin(v[:, 2]); hd = u_(v * (1, 1, 0)); q = dn * .74; up = np.array([0, 0, 1.]); eye = nk + hd * (.10 * np.cos(q) + .09 * np.sin(q))[:, None] + up * (.09 * np.cos(q) - .10 * np.sin(q))[:, None]; eye = eye - hd * BACK; out.update(eye=eye, look=look, lens=keys(23., (232.8, 235.4, 27.)), neck=nk); return out
BESIDE = (-.050, -.045, .640)                                                                      # where the right mitten sinks to when it has let go: beside the cup, toward the backrest, at the height of their lap
BACK = .055                                                                                        # the lens sits a little further back than real eyes: people see more of themselves than a lens does
def relax(W, f, w, most):
    """turns the hand about its wrist toward the forearm's line (f: wrist to elbow) until it is bent by no more than `most` degrees, by the share w"""
    from scipy.spatial.transform import Rotation as Ro
    y = W[:, :3, 1]; b = np.arccos(np.clip(-(y * f).sum(1), -1, 1)); m = np.radians(most); over = _soft(b - m, .18); ax = u_(np.cross(y, -f)); R_ = Ro.from_rotvec(ax * (over * w)[:, None]).as_matrix(); W = W.copy(); W[:, :3, :3] = np.einsum('nij,njk->nik', R_, W[:, :3, :3]); return W
def _soft(x, k): return np.where(x > k, x, np.where(x < -k, 0., (x + k) ** 2 / (4 * k)))
def _flat(s, fw, rt, turn):
    """a hand lying flat, palm down, its fingers along the thigh, turned inward by `turn` degrees"""
    y = Rz(turn) @ fw; z = np.array([0, 0, 1.]); y = u_(y + z * -.10); z = u_(z - y * (z @ y)); x = np.cross(y, z) * (1 if s == 'L' else -1); return np.stack([x, y, z], 1)
def _ik(S, W, l1, l2, pole): d = W - S; L = np.minimum(np.linalg.norm(d, axis=1), (l1 + l2) * .998); d = u_(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); p = pole - d * (pole * d).sum(1, keepdims=True); p = u_(p); return S + d * x[:, None] + p * np.sqrt(np.maximum(l1 * l1 - x * x, 1e-8))[:, None]
def room(o):
    """how far each arm in its sleeve stays from the thighs, the belly and the other arm (metres; under 0 = through)"""
    def seg(p, q, a, b, n=9): t = np.linspace(0, 1, n); P = p[:, None] * (1 - t)[None, :, None] + q[:, None] * t[None, :, None]; d = b - a; u = np.clip(np.einsum('nki,ni->nk', P - a[:, None], d) / (d * d).sum(1)[:, None], 0, 1); return np.linalg.norm(P - a[:, None] - u[..., None] * d[:, None], axis=2).min(1)
    X = np.array([B.X0, 0, 0]); Lg = o['M_legs']; at = lambda M_, p: np.einsum('nij,j->ni', M_[:, :3, :3], np.asarray(p) + X) + M_[:, :3, 3]; r = {}
    for s in 'LR':
        S, E, W = o['S_' + s], o['E_' + s], o['W_' + s][:, :3, 3]
        for n, m in (('left thigh', 1), ('right thigh', -1)): h, k = at(Lg, B.J['hip'] * (m, 1, 1)), at(Lg, B.J['knee'] * (m, 1, 1)); r[f'{s} forearm, {n}'] = seg(E, W, h, k) - .046 - .088; r[f'{s} elbow, {n}'] = seg(E, E, h, k) - .050 - .088
        a, b = at(o['M_spine'], (0, .055, .66)), at(o['M_chest'], (0, .055, .90)); r[f'{s} forearm, body'] = seg(E, W, a, b) - .046 - .165
    r['forearms'] = np.minimum(seg(o['E_L'], o['W_L'][:, :3, 3], o['E_R'], o['W_R'][:, :3, 3]), 9) - .096; return r
def measure(o):
    for k, v in room(o).items(): v = v[F0 - PRE:]; print(f'  {k:24s} least room {v.min() * 1000:5.0f} mm at {F0 + v.argmin()}', '   <-- through' if v.min() < 0 else '')
    i0 = F0 - PRE; dt = 1 / 24; print('frame: speed m/s, then how the speed changes from frame to frame (mm per frame^2) and how that changes (mm per frame^3)')
    for n, X in (('left wrist', o['W_L'][:, :3, 3]), ('right wrist', o['W_R'][:, :3, 3]), ('left elbow', o['E_L']), ('right elbow', o['E_R']), ('left shoulder', o['S_L']), ('right shoulder', o['S_R']), ('eyes', o['eye']), ('pot', o['P'][:, :3, 3]), ('cup', o['K'][:, :3, 3])):
        X = X[i0:]; v = np.linalg.norm(np.diff(X, axis=0), axis=1) / dt; a = np.linalg.norm(np.diff(X, 2, axis=0), axis=1) * 1000; j = np.linalg.norm(np.diff(X, 3, axis=0), axis=1) * 1000; print(f'  {n:14s} speed {v.max():.2f} at {F0 + v.argmax()} | {a.max():5.1f} at {F0 + a.argmax() + 1} | {j.max():5.1f} at {F0 + j.argmax() + 1}')
    for s in 'LR':
        b = np.degrees(np.arccos(np.clip(-o[f'fore_{s}'][:, 1], -1, 1)))[i0:]; S, E, W = o[f'S_{s}'][i0:], o[f'E_{s}'][i0:], o[f'W_{s}'][i0:, :3, 3]; el = 180 - np.degrees(np.arccos(np.clip((u_(S - E) * u_(W - E)).sum(1), -1, 1))); print(f'  {s}: wrist bent at most {b.max():.0f} deg at {F0 + b.argmax()} (at the start {b[0]:.0f}); elbow bent {el.min():.0f}..{el.max():.0f}; shoulder comes along {o["reach_" + s][i0:].max() * 1000:.0f} mm; elbow lowest {E[:, 2].min():.2f}, nearest to the back rail y {E[:, 1].max():.2f}')
if __name__ == '__main__': o = solve(); measure(o); np.savez(FPV + '/data/act.npz', **o); print('saved', N, 'frames')
