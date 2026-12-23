"""THE ROBIN'S POSE SOLVER: a state (where the body is, where the head looks, how far each wing is open and where it is in
its beat, what the feet hold) -> every bone's matrix. Millimetres and degrees; numpy only."""
import numpy as np
from robin_geo import *
import plumage as F, parts as P

PV = np.array([0, 6.0, 24.0]); H0 = np.array([0, -11.0, 58.6])                  # the body turns about the hips; the head about the skull's base
AX, DO = np.array([0, -.80, .60]), np.array([0, .60, .80])                       # the body's long axis (toward the bill) and its back


def rot(axis, deg):
    a = np.radians(deg); x, y, z = nrm(np.asarray(axis, float)); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def tf(R=None, p=(0, 0, 0)):
    M = np.eye(4); M[:3, 3] = p
    if R is not None: M[:3, :3] = R
    return M


def about(R, c): return tf(None, c) @ tf(R) @ tf(None, -np.asarray(c, float))
def ap(M, p): return M[:3, :3] @ np.asarray(p, float) + M[:3, 3]


def minrot(a, b):
    a, b = nrm(a), nrm(b); v = np.cross(a, b); c = a @ b; s = np.linalg.norm(v)
    return np.eye(3) if s < 1e-9 else rot(v, np.degrees(np.arctan2(s, c)))


def quat(R):
    """rotation matrices (..., 3, 3) -> (w, x, y, z)"""
    m = R; t = m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]
    q = np.stack([1 + t, 1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2]], -1); k = q.argmax(-1)
    a = np.stack([np.stack([1 + t, m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1]], -1), np.stack([m[..., 2, 1] - m[..., 1, 2], q[..., 1], m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0]], -1),
                  np.stack([m[..., 0, 2] - m[..., 2, 0], m[..., 0, 1] + m[..., 1, 0], q[..., 2], m[..., 1, 2] + m[..., 2, 1]], -1), np.stack([m[..., 1, 0] - m[..., 0, 1], m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1], q[..., 3]], -1)], -2)
    return nrm(np.take_along_axis(a, k[..., None, None], -2)[..., 0, :])


def frame(o, y, z):
    """a bone's matrix from its head, its direction and its up"""
    y = nrm(y); z = nrm(z - (z @ y) * y); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = np.cross(y, z), y, z, o; return M


REST = dict(pos=(0, 0, 0), yaw=0, pitch=0, roll=0, hyaw=0, hpitch=0, hroll=0, hoff=(0, 0, 0), follow=.25, neck=0, jaw=0, tongue=0, blink=0, tilt=0, tyaw=0, fan=0, fluff=0, ruffle=0, breathe=0, throat=0,
            fold=(0, 0), elev=(0, 0), tip=(0, 0), sweep=(0, 0), twist=(0, 0), spread=(1, 1), flick=(0, 0), droop=(0, 0), footL=None, footR=None, toesL=0, toesR=0, root=(0, 0, 0))


class Solver:
    def __init__(s, names, parents, M0):
        s.n, s.par, s.M0 = names, parents, np.asarray(M0, float); s.ix = {n: i for i, n in enumerate(names)}
        s.Li = np.array([np.linalg.inv(M0[i] if p < 0 else np.linalg.inv(M0[p]) @ M0[i]) for i, p in enumerate(parents)])
        s.eye = {}; s.blades = {}
        for sd, sg in (('L', 1.0), ('R', -1.0)):
            E = s.M0[s.ix[f'eye.{sd}']]; s.eye[sd] = (E[:3, 3], E[:3, 1])
            B = []
            for n in list(F.BLADES) + ['pad']:
                if n == 'pad': a0, b0, da, db, h = 5.0, 1.0, 1.0, 0.0, 1.0; (bo, an, ho) = (lerp(F.OPEN_W, F.OPEN_E, .5) + [0, -3.8], -3.0, 1.3); inner = True
                else: a0, b0, _, a1, b1, _, _, h, kd = F.BLADES[n]; da, db = a1 - a0, b1 - b0; bo, an, ho = F.open_spec(n); inner = kd not in ('P', 'PC', 'A'); h *= .74
                B.append((s.ix[f'{n}.{sd}'], (16 - b0, a0 - 5.5), np.degrees(np.arctan2(-db, da)), h, bo, an, ho, inner))
            s.blades[sd] = dict(i=np.array([b[0] for b in B]), bf=np.array([b[1] for b in B]), af=np.array([b[2] for b in B]), hf=np.array([b[3] for b in B]), bo=np.array([b[4] for b in B]), ao=np.array([b[5] for b in B]), ho=np.array([b[6] for b in B]), inn=np.array([b[7] for b in B]))
        s.Sf, s.Ef, s.Wf, s.Hf = np.array([0, 0.]), np.array([4.5, 14.5]), np.array([16, -5.5]), np.array([19.2, 9.9]); s.So, s.Eo, s.Wo, s.Ho = F.OPEN_S, F.OPEN_E, F.OPEN_W, F.OPEN_H
        s.toe = {sd: {t: [s.ix[f'{t}_{i + 1}.{sd}'] for i in range(len(c) - 1)] for t, c in P.TOE_BONES.items()} for sd in 'LR'}

    # ---- one wing: a planar linkage of arm, forearm and hand, each feather turning on the bone that carries it
    def wing(s, M, TB, sd, st):
        k = 0 if sd == 'L' else 1; sg = 1.0 if sd == 'L' else -1.0; ph, el, tp, sw, tw, sp = (float(st[q][k]) for q in ('fold', 'elev', 'tip', 'sweep', 'twist', 'spread')); D = s.blades[sd]; S0 = s.M0[s.ix[f'wing.{sd}']][:3, 3]
        TF = TB @ about(rot(DO, sg * st['flick'][k]) @ rot((1, 0, 0), -st['droop'][k]), S0); S3 = ap(TB, S0); R = TB[:3, :3]
        for b in ('wing', 'humerus', 'ulna', 'hand', 'pS', 'pE', 'pW', 'pH'): i = s.ix[f'{b}.{sd}']; M[i] = TF @ s.M0[i]
        i = D['i']; MR = TF @ s.M0[i]
        if ph <= 1e-4: M[i] = MR; return
        q = np.clip(ph, 0, 1); an = lambda v: np.arctan2(v[..., 0], v[..., 1])
        def link(f0, f1, o0, o1, e):
            vf, vo = f1 - f0, o1 - o0; a = lerp(an(vf), an(vo), e); return np.linalg.norm(lerp(vf, vo, 0)) * (1 - e) + np.linalg.norm(vo) * e, a
        L1, a1 = link(s.Sf, s.Ef, s.So, s.Eo, q); L2, a2 = link(s.Ef, s.Wf, s.Eo, s.Wo, q); L3, a3 = link(s.Wf, s.Hf, s.Wo, s.Ho, q ** 1.15); u = lambda a: np.array([np.sin(a), np.cos(a)])
        E = L1 * u(a1); W = E + L2 * u(a2); H = W + L3 * u(a3)
        def local(p, o, a): d = p - o; return np.stack([d[..., 0] * np.cos(a) - d[..., 1] * np.sin(a), d[..., 0] * np.sin(a) + d[..., 1] * np.cos(a)], -1)
        def globl(p, o, a): return o + np.stack([p[..., 0] * np.cos(a) + p[..., 1] * np.sin(a), -p[..., 0] * np.sin(a) + p[..., 1] * np.cos(a)], -1)
        inn = D['inn']; bi = globl(lerp(local(D['bf'], s.Ef, an(s.Wf - s.Ef)), local(D['bo'], s.Eo, an(s.Wo - s.Eo)), q), E, a2); bh = globl(lerp(local(D['bf'], s.Wf, an(s.Hf - s.Wf)), local(D['bo'], s.Wo, an(s.Ho - s.Wo)), q), W, a3)
        base = np.where(inn[:, None], bi, bh); ang = np.radians(lerp(D['af'], D['ao'] * np.where(inn, 1, lerp(.72, 1.0, sp)), q)); h = lerp(D['hf'], D['ho'], q)
        X = R @ np.array([sg, 0, 0]); A = R @ AX; Dn = R @ DO; el = lerp(-72.0, el, sstep(0, .55, ph))
        def plane(e, sweep, tw_):
            e, sweep, tw_ = np.radians([e, sweep, tw_]); l = X * np.cos(e) + Dn * np.sin(e); n = -X * np.sin(e) + Dn * np.cos(e); l2 = l * np.cos(sweep) + A * np.sin(sweep); c = -A * np.cos(sweep) + l * np.sin(sweep); return l2, c * np.cos(tw_) - n * np.sin(tw_), n * np.cos(tw_) + c * np.sin(tw_)
        l1, c1, n1 = plane(el, sw, tw); l2, c2, n2 = plane(el + tp * q, sw * 1.15, tw * 1.35); W3 = S3 + l1 * W[0] + c1 * W[1]
        p1 = S3 + base[:, :1] * l1 + base[:, 1:] * c1 + h[:, None] * n1; p2 = W3 + (base[:, :1] - W[0]) * l2 + (base[:, 1:] - W[1]) * c2 + h[:, None] * n2; iw = inn[:, None]
        o = np.where(iw, p1, p2); y = np.where(iw, np.sin(ang)[:, None] * l1 + np.cos(ang)[:, None] * c1, np.sin(ang)[:, None] * l2 + np.cos(ang)[:, None] * c2); z = np.where(iw, n1, n2)
        w = float(sstep(0, .38, ph)); o = lerp(MR[:, :3, 3], o, w); y = nrm(lerp(MR[:, :3, 1], y, w)); z = lerp(MR[:, :3, 2], z, w); z = nrm(z - dot(z, y)[:, None] * y); G_ = np.tile(np.eye(4), (len(i), 1, 1)); G_[:, :3, 0], G_[:, :3, 1], G_[:, :3, 2], G_[:, :3, 3] = np.cross(y, z), y, z, o; M[i] = G_
        for b, p0, p1_, n in (('humerus', S3, S3 + l1 * E[0] + c1 * E[1], n1), ('ulna', S3 + l1 * E[0] + c1 * E[1], W3, n1), ('hand', W3, W3 + (H[0] - W[0]) * l2 + (H[1] - W[1]) * c2, n2)):
            j = s.ix[f'{b}.{sd}']; m = M[j].copy(); f = frame(p0, p1_ - p0, n); y_ = lerp(m[:3, 1], f[:3, 1], w); z_ = lerp(m[:3, 2], f[:3, 2], w); M[j] = frame(lerp(m[:3, 3], p0, w), y_, z_)
        for b, p0, c_, n in (('pS', S3, c1, n1), ('pE', S3 + l1 * E[0] + c1 * E[1], c1, n1), ('pW', W3, c1, n1), ('pH', W3 + (H[0] - W[0]) * l2 + (H[1] - W[1]) * c2, c2, n2)): j = s.ix[f'{b}.{sd}']; m = M[j].copy(); M[j] = frame(lerp(m[:3, 3], p0, w), lerp(m[:3, 1], c_, w), lerp(m[:3, 2], n, w)); M[j][:3, :3] *= lerp(1.0, 1 / F.ARM_FOLDED, w)
        j = s.ix[f'pad.{sd}']; M[j][:3, :3] *= lerp(1.0, .30, float(sstep(.10, .45, ph)))

    def leg(s, M, TB, sd, foot, toes):
        T = foot; ix = lambda b: s.ix[f'{b}.{sd}']; iF, iT, iS = ix('femur'), ix('tibia'), ix('tarsus'); H_, K0, A0 = s.M0[iF][:3, 3], s.M0[iT][:3, 3], s.M0[iS][:3, 3]; sg = 1.0 if sd == 'L' else -1.0
        F0 = P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]; Lt, Ls = np.linalg.norm(K0 - A0), np.linalg.norm(A0 - F0); H, K, Fo = ap(TB, H_), ap(TB, K0), ap(T, F0); d = np.linalg.norm(K - Fo)
        if d > Lt + Ls - .4: K = Fo + (K - Fo) * (Lt + Ls - .4) / d; d = Lt + Ls - .4
        if d < abs(Lt - Ls) + 2: K = Fo + nrm(K - Fo) * (abs(Lt - Ls) + 2); d = abs(Lt - Ls) + 2
        u = (Fo - K) / d; a = (Lt ** 2 - Ls ** 2 + d ** 2) / (2 * d); h = np.sqrt(max(Lt ** 2 - a ** 2, 0)); u0 = nrm(F0 - K0); b = TB[:3, :3] @ ((A0 - K0) - ((A0 - K0) @ u0) * u0); b = nrm(b - (b @ u) * u); A = K + u * a + b * h; RB = TB[:3, :3]
        for i, p, q_, r0 in ((iF, H, K, RB), (iT, K, A, RB), (iS, A, Fo, T[:3, :3])): m = r0 @ s.M0[i][:3, :3]; M[i] = tf(minrot(m[:, 1], q_ - p) @ m, p)
        for t, bones in s.toe[sd].items():
            Q = T; sp = (10, 24, 30) if t != 'I' else (12, 30)
            for k, i in enumerate(bones):
                g = toes * sp[k] * (1.0 if toes > 0 else 1.25); m0 = s.M0[i]; Q = Q @ about(rot(m0[:3, 0], g), m0[:3, 3]); M[i] = Q @ m0

    def __call__(s, **kw):
        st = {**REST, **kw}; M = s.M0.copy(); ix = s.ix; RT = tf(None, st['root'])
        TB = RT @ tf(None, st['pos']) @ about(rot((0, 0, 1), st['yaw']) @ rot((1, 0, 0), st['pitch']) @ rot((0, 1, 0), st['roll']), PV); M[ix['root']] = RT @ s.M0[ix['root']]
        d = st['follow'] * (ap(TB, H0) - ap(RT, H0)) + ap(RT, H0) - H0 + np.asarray(st['hoff'], float); TH = tf(None, d) @ about(rot((0, 0, 1), st['hyaw']) @ rot((1, 0, 0), -st['hpitch']) @ rot((0, 1, 0), st['hroll']), H0)
        for b in ('body', 'chest', 'tail'): M[ix[b]] = TB @ s.M0[ix[b]]
        for b, w in (('neck1', .20), ('neck2', .46), ('neck3', .74)):
            i = ix[b]; a, c = TB @ s.M0[i], TH @ s.M0[i]; y, z = lerp(a[:3, 1], c[:3, 1], w), lerp(a[:3, 2], c[:3, 2], w); M[i] = frame(lerp(a[:3, 3], c[:3, 3], w), y, z)
        for b in ('head', 'eye.L', 'eye.R'): M[ix[b]] = TH @ s.M0[ix[b]]
        J = st['jaw']; X = (1, 0, 0); j, u = ix['jaw'], ix['bill_up']; TJ = TH @ about(rot(X, 34.0 * J), s.M0[j][:3, 3]); M[j] = TJ @ s.M0[j]; M[ix['tongue']] = TJ @ about(rot(X, -10.0 * J - 5 * st['tongue']), s.M0[ix['tongue']][:3, 3]) @ s.M0[ix['tongue']]; M[u] = TH @ about(rot(X, -10.0 * J), s.M0[u][:3, 3]) @ s.M0[u]
        for sd in 'LR':
            c, ax = s.eye[sd]
            for nm, full, a0 in (('lid_lo', 94.0, -101), ('lid_up', 20.0, 101)):
                i = ix[f'{nm}.{sd}']; f = s.M0[i][:3, 1]; up = np.cross(f, ax); up = up if up[2] > 0 else -up; q = np.radians(a0); axl = ax * np.cos(q) + up * np.sin(q); sgn = np.sign(np.cross(f, axl) @ ax); M[i] = TH @ about(rot(f, sgn * full * st['blink']), c) @ s.M0[i]
            sg = 1.0 if sd == 'L' else -1.0; TR = s.M0[ix['tail']][:3, 3]; TT = TB @ about(rot((0, .743, .669), st['tyaw']) @ rot(X, st['tilt']), TR)
            for k in range(1, 7): i = ix[f'r{k}.{sd}']; M[i] = TT @ about(rot((0, .743, .669), sg * st['fan'] * (1.0 + 6.4 * (k - 1))), s.M0[i][:3, 3]) @ s.M0[i]
            s.wing(M, TB, sd, st); s.leg(M, TB, sd, RT if st['foot' + sd] is None else st['foot' + sd], st['toes' + sd])
        M[ix['tail']] = TT @ s.M0[ix['tail']]
        B = np.zeros_like(M)
        for i, p in enumerate(s.par): B[i] = s.Li[i] @ (M[i] if p < 0 else np.linalg.inv(M[p]) @ M[i])
        for n, v_ in (*((q, st[q]) for q in ('fluff', 'ruffle', 'breathe', 'throat')), ('fold.L', st['fold'][0]), ('fold.R', st['fold'][1])): i = ix['ctl_' + n]; B[i] = np.eye(4); B[i][1, 3] = 10.0 * v_
        return M, B
