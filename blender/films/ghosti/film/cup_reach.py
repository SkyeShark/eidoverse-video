"""how do two hands warm themselves on a cup? Every place of either palm round and under the real cup, and how much room my wrist has left there at each station of its way (as the guest hands it to me, before my face, held
out, at my chest), for every turn of the round cup and several stances of my trunk. All at once in numpy.   cup_reach.py -> looks/flat/cup_reach.npz"""
import os, sys, itertools, time, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
import numpy as np
from acting import HA, frame_of
from eidoblend.characters import robot_dof as dof
from eidoblend.characters._math import q_from_three, quat_from_euler
import shots_e as E_
from shots_d import seated
class S_: pass
S = S_(); S.v = {}; S.mode = 'flat'; S.real = False; S.sc = fresh(); getattr(E_, 'before', lambda S, n: None)(S, 'hold'); S.h, S.rig, S.a = me(); a = S.a; rig = S.rig; H = rig.body.H; t0 = time.time(); X = E_.MEX - .13; seated(S, a, X); a.floors = []; V = E_.real_cup(S, Move(TR(X, -.3, .8)))
# ------------------------------------------------------------------------------------------------ the arm, many at once (hands.reach and its wrist, word for word)
def mul(p, q): a_, b, c, d = np.moveaxis(p, -1, 0); e, f, g, h = np.moveaxis(q, -1, 0); return np.stack([a_ * e - b * f - c * g - d * h, a_ * f + b * e + c * h - d * g, a_ * g - b * h + c * e + d * f, a_ * h + b * g - c * f + d * e], -1)
def rot(q, v): w, r = q[..., :1], q[..., 1:]; t = 2 * np.cross(r, v); return v + w * t + np.cross(r, t)
def aa(ax, an): an = np.asarray(an)[..., None] / 2; return np.concatenate([np.cos(an), np.sin(an) * ax], -1)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def dev(b):
    R, box = dof.ARM['wristCoupled'], dof.ARM['wristDev']; x = [r['flexion'] for r in R]; lo, hi = np.interp(b, x, [r['dev_min'] for r in R]), np.interp(b, x, [r['dev_max'] for r in R]); o = (b < x[0]) | (b > x[-1]); return np.where(o, box[0], np.maximum(box[0], lo)), np.where(o, box[1], np.minimum(box[1], hi))
class Arm:
    def __init__(s, side):
        s.side = side; s.m = 1 if side == 'left' else -1; s.u = np.array(H[side + 'LowerArm'] - H[side + 'UpperArm']); s.w = np.array(H[side + 'Hand'] - H[side + 'LowerArm']); ax, (lo, hi) = HA.elbow_axis(rig, side); s.ax = np.array(ax); s.K = np.linspace(max(lo, 0), hi, 400); s.span = np.linalg.norm(s.u + rot(aa(s.ax, s.K), np.broadcast_to(s.w, (400, 3))), axis=1); W = rig.arms.wrist[side]; s.B, s.Bi, s.sA, s.sD = np.array(W['B']), np.array(W['Bi']), W.get('sgnA', 1), W.get('sgnD', 1)
    def stand(s, rec): rec['N'][s.side + 'Shoulder'] = Quaternion(); p, W = rig.bone_world(rec, s.side + 'Shoulder'); s.Wsi = np.array(W.inverted()); s.S = np.array(p + W @ (Vector(H[s.side + 'UpperArm']) - Vector(H[s.side + 'Shoulder']))); o = W @ Vector((s.m, 0, 0)); s.pole = np.array([.4 * o.x, .4 * o.y, -1.])
    def room(s, wrist, turn, psi, full=False):
        """least room of the wrist, degrees; wrist (..., 3), turn (..., 4), psi (n,) -> (..., n)"""
        D = wrist - s.S; L = np.linalg.norm(D, axis=-1); k = np.interp(-L, -s.span, s.K); bad = (L > s.span[0] - .002) | (L < s.span[-1] + .001); qe = aa(s.ax, k); vc = s.u + rot(qe, np.broadcast_to(s.w, D.shape)); n = unit(D); a_, b = unit(vc), n; W0 = unit(np.concatenate([1 + (a_ * b).sum(-1, keepdims=True), np.cross(a_, b)], -1)); e0 = rot(W0, np.broadcast_to(s.u, D.shape)); pp = s.pole - n * (n @ s.pole)[..., None]; ep = e0 - n * (e0 * n).sum(-1, keepdims=True); base = np.arctan2((np.cross(ep, pp) * n).sum(-1), (ep * pp).sum(-1))
        R = aa(n[..., None, :], base[..., None] + psi); La = mul(mul(R, W0[..., None, :]), qe[..., None, :]); inv = La * np.array([1, -1, -1, -1]); q = mul(inv, turn[..., None, :]); q3 = np.stack([q[..., 0], q[..., 1], q[..., 3], -q[..., 2]], -1)
        if s.m < 0: q3 = q3 * np.array([1, 1, -1, -1])
        w, x, y, z = np.moveaxis(unit(mul(mul(np.broadcast_to(s.Bi, q3.shape), q3), np.broadcast_to(s.B, q3.shape))), -1, 0); m13 = 2 * (x * z + w * y); A = np.degrees(np.arctan2(-2 * (y * z - w * x), 1 - 2 * (x * x + y * y))); B_ = np.degrees(np.arcsin(np.clip(m13, -1, 1))); C_ = np.degrees(np.arctan2(-2 * (x * y - w * z), 1 - 2 * (y * y + z * z))); lo, hi = dev(s.sA * B_)
        if s.sD < 0: lo, hi = -hi, -lo
        g = np.minimum(np.minimum(dof.ARM['wristRoll'][1] - np.abs(A), dof.ARM['wristFlex'][1] - np.abs(B_)), np.minimum(hi - C_, C_ - lo)); g = np.where(bad[..., None], -99., g)
        return (np.minimum(g, s.shoulder(mul(R, W0[..., None, :]), k)), g) if full else g
    def shoulder(s, Wua, k):
        """room at the shoulder's three stops, degrees (robot_dof.ArmDOF.apply); how close the elbow hangs to my side costs nothing until it is in it"""
        A = dof.ARM; q = mul(np.broadcast_to(s.Wsi, Wua.shape), Wua); q = np.stack([q[..., 0], q[..., 1], q[..., 3], -q[..., 2]], -1); q = q * (np.array([1, 1, -1, -1]) if s.m < 0 else 1); d = rot(q, np.broadcast_to([1., 0, 0], q.shape[:-1] + (3,))); RY, nRY, U = np.array(A['RY']), np.array(A['nRY']), np.array(A['U']); wrap = lambda x: (x + np.pi) % (2 * np.pi) - np.pi; fd = np.degrees(k) + rig.arms.elbow['rest']; h = A['hang']; sm = lambda a_, b_, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a_) / (b_ - a_), 0, 1)); rmin = (h['rollMin'] + (A['roll'][0] - h['rollMin']) * sm(*h['flex'], fd))[..., None]; plo, phi = A['pitch']; base = np.arctan2(d[..., 2], d[..., 1]) - np.arctan2(RY[2], RY[1]); best = None
        for c in (wrap(base + np.pi / 2), wrap(base - np.pi / 2)):
            p = np.clip(c, plo * D2R, phi * D2R); d0 = np.stack([d[..., 0], d[..., 1] * np.cos(-p) - d[..., 2] * np.sin(-p), d[..., 1] * np.sin(-p) + d[..., 2] * np.cos(-p)], -1); q_ = unit(d0 - RY * (d0 @ RY)[..., None]); rr = np.degrees(np.arctan2(np.cross(U, q_) @ nRY, q_ @ U)); rho = np.clip(rr, rmin, A['roll'][1]); sw = mul(aa(np.array([1., 0, 0]), p), aa(np.broadcast_to(nRY, p.shape + (3,)), rho * D2R - A['rollT'])); t = mul(sw * np.array([1, -1, -1, -1]), q); tau = np.degrees(wrap(2 * np.arctan2(t[..., 1], t[..., 0]))); clear = np.maximum(sm(*h['flex'], fd)[..., None], sm(*h['roll'], rho)); tmin = h['twistMin'] + (A['twist'][0] - h['twistMin']) * clear
            m = np.minimum(np.minimum(np.where(rr >= rmin - .4, 20., rr - rmin), A['roll'][1] - rr), np.minimum(np.minimum(tau - tmin, A['twist'][1] - tau), np.minimum(np.degrees(c) - plo, phi - np.degrees(c)))); best = m if best is None else np.maximum(best, m)
        return best
def rec_of(sp, hp):
    sp = dict(dict(pitch=5.0, yaw=0.0, lean=0.0), **sp); hi = dict(dict(x=0.0, y=-.47, z=-.385, yaw=0.0, pitch=-3.0, roll=0.0), **hp); N = {n: Quaternion() for n in S.h.humanoid}; N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ')); N['spine'] = q_from_three(quat_from_euler(sp['pitch'] * D2R, sp['yaw'] * D2R, -sp['lean'] * D2R, 'XZY')); return {'N': N, 'off': Vector((hi['x'], -hi['y'], hi['z'] - .012)), 'M': Matrix.Translation((X, -.50, 0))}
AR = {s: Arm(s) for s in ('left', 'right')}
if __name__ == '__main__':
    # the same numbers as hands.reach?
    r0 = rec_of({}, {}); rng = np.random.default_rng(1); dmax = 0
    for s in AR:
        AR[s].stand(r0)
        for _ in range(30): w = Vector((X + rng.uniform(-.1, .1), rng.uniform(-.4, -.25), rng.uniform(.75, 1.0))); q = Quaternion(rng.normal(size=4)).normalized(); psi = rng.uniform(-1, 1); r = HA.reach(rig, {'N': dict(r0['N']), 'off': r0['off'], 'M': r0['M']}, s, w, q, swivel=psi); g = AR[s].room(np.array(w)[None], np.array(q)[None], np.array([psi]))[0, 0]; dmax = max(dmax, abs(g - r['margin_deg']) if r['reach_short_m'] < 1e-6 and g > -90 else 0)
    print('STILL numpy arm against the real one: off by at most', round(float(dmax), 3), 'deg')
    wrong = [0, 0, 0]
    for s in AR:
        for _ in range(400):
            m_ = 1 if s == 'left' else -1; w = Vector((X + rng.uniform(-.08, .08), rng.uniform(-.42, -.25), rng.uniform(.75, 1.0))); n = Vector((-m_, rng.uniform(-1, 1), rng.uniform(0, 1))).normalized(); d = Vector((rng.uniform(-.5, .5), -1, rng.uniform(0, 1.2))).normalized(); q = a._turn(s, n, d); psi = rng.uniform(-1.4, 1.4); full = float(AR[s].room(np.array(w)[None], np.array(q)[None], np.array([psi]), True)[0][0, 0]); pr = {'N': dict(r0['N']), 'off': r0['off'], 'M': r0['M']}; HA.reach(rig, pr, s, w, q, swivel=psi); Np = HA.arm_preview(rig, pr['N'], s, None); p, W = rig.bone_world({'N': Np, 'off': r0['off'], 'M': r0['M']}, s + 'Hand'); ok = (p - w).length < .0015 and W.rotation_difference(q).angle < 1.5 * D2R; wrong[0 if (full > 0) == ok else 1 if full > 0 else 2] += 1
    print('STILL whole arm: right', wrong[0], 'said yes but no', wrong[1], 'said no but yes', wrong[2])
    ST = json.loads(os.environ.get('ST', 'null')) or dict(taken=(.01, -.31, .80), face=(.01, -.385, .965), out=(.07, -.37, .92), chest=(.01, -.225, .90))
    TR_ = [(y, l, p) for y in (-10, 0, 10) for l in (-6, 0, 6) for p in (3, 9, 15)]; TZ = np.arange(-180, 180, 5); PSI = np.arange(-80, 81, 10) * D2R; surf = HA.Surface(S.cup_obj, Matrix()); O = {}
    for side in ('left', 'right'):
        hm = a.hm[side]; L = hm.pts[side + 'Hand'][::2]; I, PW, TQ = [], [], []
        for el, fa, sl in itertools.product((0, 15, 30, 45, 60, 75, 88), range(-40, 181, 20), (-.004, .012)):
            e = el * D2R; n = Vector((-math.cos(e), 0, math.sin(e))); up = Vector((math.sin(e), 0, math.cos(e))); d = (Vector((0, -1, 0)) * math.cos(fa * D2R) + up * math.sin(fa * D2R)).normalized()
            if side == 'right': n, d = Vector((-n.x, n.y, n.z)), Vector((-d.x, d.y, d.z))
            c0 = Vector((0, 0, .036 if el < 50 else .02)) - d * sl; turn = a._turn(side, n, d); R = np.array(turn.to_matrix()); base = L @ R.T - np.array(turn @ hm.palm_centre); s = .09
            while s > -.02:
                q = float(surf.sdf(base + np.array(c0 - n * s)).min())
                if q <= .0006: break
                s -= max(q * .8, .0004)
            pos = c0 - n * s; I.append((el, fa, sl, *pos, *n, *d)); PW.append(np.array(pos - turn @ hm.palm_centre)); TQ.append(np.array(turn))
        PW, TQ = np.array(PW), np.array(TQ); Zq = aa(np.array([0, 0, 1.]), TZ * D2R); M_ = np.zeros((len(I), len(ST), len(TR_), len(TZ)), np.float32); PS = np.zeros_like(M_)
        for j, t in enumerate(TR_):
            AR[side].stand(rec_of(dict(yaw=t[0], lean=t[1], pitch=t[2]), {}))
            for i, c in enumerate(ST.values()): w = rot(Zq[None], PW[:, None]) + np.array([X + c[0], c[1], c[2]]); q = mul(np.broadcast_to(Zq[None], w.shape[:2] + (4,)), np.broadcast_to(TQ[:, None], w.shape[:2] + (4,))); f_ = AR[side].room(w, q, PSI, True)[0]; M_[:, i, j] = f_.max(-1); PS[:, i, j] = PSI[f_.argmax(-1)] * R2D
        O[side + '_I'], O[side + '_M'], O[side + '_P'] = np.array(I), M_, PS; print('STILL', side, len(I), 'places', round(time.time() - t0, 1), 's', flush=True)
    np.savez(os.path.join(G, 'looks', 'flat', 'cup_reach.npz'), ST=np.array(list(ST.values())), TR=np.array(TR_), TZ=TZ, names=np.array(list(ST)), **O)
