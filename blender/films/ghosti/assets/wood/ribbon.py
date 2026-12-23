"""ribbon.py: how a shaving moves (plain numpy: no bpy, so it can be tuned outside Blender).

A shaving is a thin strip: it bends easily across its width, twists a little, and never bends in its own plane. Every bit keeps
the curl it was cut with (tight at first, looser as the cut settles); it rises straight out of the throat for a hand's breadth
before that curl takes over. Clamped at the throat it is a cantilever, so the moment at any point follows from everything
outboard of it: its weight, the air it is pushed through, the plane speeding up and slowing down, whatever it leans on. That
load bends it with a little lag and overshoot: the waver. At the end of the stroke it slides out of the throat, falls as a free
body through the air, lands, rocks and lies still.
"""
import math
import numpy as np

G = np.array([0.0, 0.0, -9.81])


def n1(x, seed=0, octaves=2):
    x = np.asarray(x, float); s = 0.0; a = 1.0; t = 0.0
    def h(i, sd):
        i = (np.asarray(i, np.int64) * 374761393 + sd * 668265263) & 0xFFFFFFFF; i = ((i ^ (i >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((i ^ (i >> 16)) & 0xFFFFFF) / float(0xFFFFFF)
    for o in range(octaves):
        i = np.floor(x); f = x - i; u = f * f * f * (f * (f * 6 - 15) + 10)
        s = s + a * ((1 - u) * h(i, seed + 17 * o) + u * h(i + 1, seed + 17 * o)); t += a; x = x * 2.03 + 11.7; a *= 0.5
    return 2 * s / t - 1


def sstep(x, a, b):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def rot(w):
    """rotation matrices from rotation vectors (n, 3)"""
    a = np.linalg.norm(w, axis=1); k = w / np.maximum(a, 1e-12)[:, None]; c, s = np.cos(a), np.sin(a); C = 1 - c; x, y, z = k.T
    return np.stack([np.stack([c + x * x * C, x * y * C - z * s, x * z * C + y * s], 1), np.stack([y * x * C + z * s, c + y * y * C, y * z * C - x * s], 1),
                     np.stack([z * x * C - y * s, z * y * C + x * s, c + z * z * C], 1)], 1)


def chain(F0, p0, om, ds):
    """integrate a strip: F0 (columns: tangent, inside of the curl, width), om (n, 3) = curvatures along (t, n, w), ds (n,) -> frames, points at each node"""
    E = rot(om * ds[:, None]); P = E.copy(); d = 1; n = len(E)
    while d < n:
        Q = P.copy(); Q[d:] = P[:-d] @ P[d:]; P = Q; d *= 2
    F = np.concatenate([F0[None], F0[None] @ P])
    a = np.linalg.norm(om, axis=1) * ds * 0.5; ch = np.where(a > 1e-6, np.sin(a) / np.maximum(a, 1e-9), 1.0)
    t = F[:-1, :, 0] + F[1:, :, 0]; t /= np.linalg.norm(t, axis=1, keepdims=True)
    return F, np.concatenate([p0[None], p0 + np.cumsum(t * (ds * ch)[:, None], 0)])


class Path:
    """the way up through the plane: along the iron, off the cap iron's hump, up the throat (plane space, metres)"""
    def __init__(s, rise_deg=87.0, exit_u=0.068):
        s.u = np.linspace(0, exit_u, 69); ang = np.interp(s.u, [0, 0.006, 0.023, 0.045, exit_u], [133.0, 133.0, 92.0, min(rise_deg, 97.0), rise_deg]); k = np.ones(5) / 5
        ang[2:-2] = np.convolve(ang, k, 'valid'); s.a = np.radians(ang); d = np.diff(s.u); m = 0.5 * (s.a[1:] + s.a[:-1]); s.exit = exit_u
        s.x = np.concatenate([[0], np.cumsum(np.cos(m) * d)]); s.z = np.concatenate([[0], np.cumsum(np.sin(m) * d)])
    def at(s, u):
        a = np.interp(u, s.u, s.a); u = np.asarray(u, float); c, n = np.cos(a), np.sin(a); z = 0 * c
        p = np.stack([np.interp(u, s.u, s.x), z, np.interp(u, s.u, s.z)], -1)
        return p, np.stack([np.stack([c, z, n], -1), np.stack([n, z, -c], -1), np.stack([z, z + 1, z], -1)], -1)      # tangent, inside (forward), width


def simulate(M, dt, stroke_steps, width=0.05, side=-1.0, seed=0, ds=0.004, thick=0.00019, stiff=5.5, r0=0.0105, grow=0.031, stem=(0.080, 0.255), rise_deg=112.0,
             throw=0.55, floor=0.0, boxes=(), hand=None, fall_steps=0, feed=None, slip=(7.0, 0.75), hop=None, tumble=0.0, along=0.12, balls=(), skin=0.0):
    """M: (steps, 4, 4) the plane's matrices, dt apart; the first `stroke_steps` cut. Returns dict(X (steps, K, 3), F (steps, K, 3, 3), s (K,), L (steps,), cut).
    boxes: (x0, x1, y0, y1, z) flat tops it may land on; floor: the z below them. hand: (centre xyz in plane space, radius) it must not enter.
    slip: how the cut end leaves the throat (m/s2, m/s at most); hop: the most it may still rise when it is out (m/s; None: as it comes); tumble: rad/s it then tips
    over to its side; along: how much of the throw goes forward; balls: [((x, y, z) in plane space, radius)] what the loose curl may not enter either;
    skin: how far off the plane's wood it stays (m)."""
    rng = np.random.default_rng(seed); path = Path(rise_deg); Ue = path.exit; nT = len(M)
    O, Xax = M[:, :3, 3], M[:, :3, 0] / np.linalg.norm(M[:, :3, 0], axis=1, keepdims=True)
    dL = np.maximum(np.einsum('ij,ij->i', np.diff(O, axis=0, prepend=O[:1]), Xax), 0); dL[stroke_steps:] = 0; L = np.cumsum(dL) if feed is None else feed
    Ltot = L[min(stroke_steps, nT) - 1]; K = max(int(Ltot / ds) + 1, 4); s = np.arange(K) * ds
    V = np.gradient(O, dt, axis=0); k = np.ones(9) / 9
    for c in range(3):
        V[:, c] = np.convolve(np.pad(V[:, c], 4, mode='edge'), k, 'valid')
    Ac = np.gradient(V, dt, axis=0)
    rho = 640.0 * thick * width; EI = 1.0e10 * thick ** 3 / 12 * width * stiff; GJ = EI * 0.42; m = rho * ds
    rc = r0 + grow * s; wob = 1 + 0.16 * n1(s / 0.055 + 3.1, seed + 1) + 0.05 * n1(s / 0.013, seed + 2)
    k0 = wob / rc; t0 = side * (0.75 + 0.9 * n1(s / 0.16, seed + 3)) * (0.030 / (0.020 + rc))
    ug = np.arange(0, Ltot + 0.4, ds); c, cv, q, qv = (np.zeros(len(ug)) for _ in range(4))
    Xs, Fs = np.zeros((nT, K, 3)), np.zeros((nT, K, 3, 3)); prev = None; cut_end = stroke_steps; ub = 0.0; vb = 0.0; state = 'cut'; body = None
    for j in range(nT):
        R, o = M[j, :3, :3], O[j]; R = R / np.linalg.norm(R, axis=0)
        if j >= cut_end and state != 'free':                                       # the last cut end slides up and out
            state = 'slip'; vb = min(vb + slip[0] * dt, slip[1]); ub += vb * dt
        Lj = L[j] + ub
        if state != 'free':
            u = Lj - s; X = np.zeros((K, 3)); F = np.zeros((K, 3, 3))
            un = u < 0                                                             # not cut yet: still in the board, just under the skin
            pl, fl = path.at(np.clip(u, 0, Ue));
            flat = np.stack([np.stack([-1.0 * np.ones(K), 0 * s, 0 * s], -1), np.stack([0 * s, 0 * s, np.ones(K)], -1), np.stack([0 * s, np.ones(K), 0 * s], -1)], -1)
            loc = np.where(un[:, None], np.stack([-u, 0 * u, np.full(K, -0.00035)], 1), pl); fr = np.where(un[:, None, None], flat, fl)
            X[:] = o + loc @ R.T; F[:] = R @ fr
            free = np.nonzero(u > Ue)[0]
            if len(free) > 1:
                kb = free[-1]; idx = np.arange(kb, -1, -1); p0, f0 = path.at(np.array(Ue)); p0 = o + R @ p0; f0 = R @ f0
                du = np.concatenate([[u[kb] - Ue], np.full(kb, ds)]); seg = np.concatenate([[kb], idx[:-1]])
                us = u[seg]; hold = 1 - sstep(us, Ue + stem[0], Ue + stem[1]); kk = k0[seg] * (1 - hold) + hold * 2.2 + np.interp(us, ug, c); tt = t0[seg] * (1 - 0.7 * hold) + np.interp(us, ug, q)
                Fr, P = chain(f0, p0, np.stack([tt, 0 * kk, kk], 1), du); Fr, P = Fr[1:], P[1:]
                X[idx], F[idx] = P, Fr
                # the loads outboard of every point
                vel = (P - prev[idx]) / dt if prev is not None and len(prev) == K and j > 0 else np.tile(V[j], (len(P), 1))
                vel = np.where((np.linalg.norm(vel, axis=1) < 6)[:, None], vel, V[j])
                n = Fr[:, :, 1]; vn = (vel * n).sum(1); drag = -0.5 * 1.2 * 1.25 * width * ds * (np.abs(vn) * vn)[:, None] * n
                lean = side * R[:, 1] * (1.4 * sstep(Lj / max(Ltot, 1e-6), 0.55, 1.0) + (2.6 if state == 'slip' else 0) + 0.9 * n1(j * dt * 2.1 + seed, seed + 9))
                f = m * (G - 0.75 * Ac[j] + lean) + drag
                pl_ = (P - o) @ R; pen = np.clip(0.066 - pl_[:, 2], 0, 0.02) * ((np.abs(pl_[:, 1]) < 0.055) & (pl_[:, 0] > -0.1) & (pl_[:, 0] < 0.13)); f = f + 1.3 * pen[:, None] * R[:, 2]
                for hc, hr in ([((0.098, 0.0, 0.118), 0.050)] if hand is None else [hand]):
                    dv = pl_ - np.asarray(hc); dd = np.linalg.norm(dv, axis=1); f = f + (1.5 * np.clip(hr - dd, 0, 0.03) / np.maximum(dd, 1e-6))[:, None] * (dv @ R.T)
                A = np.cumsum(f[::-1], 0)[::-1]; B = np.cumsum(np.cross(P, f)[::-1], 0)[::-1]; Mo = B - np.cross(P, A)
                de = np.clip((Mo * Fr[:, :, 2]).sum(1) / EI, -26, 26); dq = np.clip((Mo * Fr[:, :, 0]).sum(1) / GJ, -14, 14)
                ce, qe = np.interp(ug, us[1:], de[1:], left=de[0], right=0), np.interp(ug, us[1:], dq[1:], left=dq[0], right=0)
                w = np.clip(24.0 * math.sqrt(0.0010 / (m * len(free) + 0.0003)), 7.5, 24.0)
                cv += dt * (w * w * (ce - c) - 2 * 0.34 * w * cv); c += dt * cv; w *= 0.8; qv += dt * (w * w * (qe - q) - 2 * 0.30 * w * qv); q += dt * qv
            if state == 'slip' and ub > Ue * 0.98:
                state = 'free'
                km = k0 + np.interp(u, ug, c); hold = 1 - sstep(u, Ue + stem[0], Ue + stem[1]); body = dict(k=k0 * (1 - hold) + hold * 2.2 + np.interp(u, ug, c), t=t0 * (1 - 0.7 * hold) + np.interp(u, ug, q))
                body['kv'], body['tv'] = np.zeros(K), np.zeros(K); body['kr'] = k0 * (1 - hold * 0.55); body['ref'] = int(K * 0.62)
                body.update(start(X, prev, dt)); body['throw'] = side * R[:, 1] * throw + R[:, 0] * throw * along; body['w'] = body['w'] - side * tumble * R[:, 0]; body['balls'] = balls; body['skin'] = skin; body['v'] = body['v'] if hop is None else np.array([body['v'][0], body['v'][1], min(body['v'][2], hop)]); body['t'], body['age'] = body['t'], 0.0; body['side'] = side; body['F'] = F[body['ref']].copy()
        else:
            X, F = free_step(body, s, ds, dt, rho, width, floor, boxes, (o, R), rng)
        Xs[j], Fs[j] = X, F; prev = X.copy()
    return dict(X=Xs, F=Fs, s=s, L=L, Ltot=Ltot, path=path)


def start(X, prev, dt):
    com = X.mean(0); a, b = prev - prev.mean(0), X - com; U, S, Vt = np.linalg.svd(a.T @ b); d = np.sign(np.linalg.det(Vt.T @ U.T)); R = Vt.T @ np.diag([1, 1, d]) @ U.T
    w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) * 0.5 / dt
    v = (com - prev.mean(0)) / dt; v *= min(1, 1.6 / max(np.linalg.norm(v), 1e-6)); w *= min(1, 9.0 / max(np.linalg.norm(w), 1e-6))
    return dict(com=com, v=v, w=w)


def free_step(b, s, ds, dt, rho, width, floor, boxes, tool, rng):
    """one step of the loose curl: a body whose curl still quivers, in air, over whatever lies below"""
    if b.get('asleep'):
        return b['rest']
    b['age'] += dt; K = len(s); w0, z = 15.0, 0.16
    b['kv'] += dt * (w0 * w0 * (b['kr'] - b['k']) - 2 * z * w0 * b['kv']); b['k'] = b['k'] + dt * b['kv']
    r = b['ref']; om = np.stack([b['t'], 0 * b['k'], b['k']], 1); sg = np.full(K - 1, ds)
    # grown both ways from a middle piece whose frame the body carries (outward = toward the first cut)
    out = np.arange(r, -1, -1); F1, P1 = chain(b['F'], np.zeros(3), om[out[:-1]], sg[:len(out) - 1]); inn = np.arange(r, K); F2, P2 = chain(b['F'], np.zeros(3), -om[inn[:-1]], -sg[:len(inn) - 1] * -1)
    X, F = np.zeros((K, 3)), np.zeros((K, 3, 3)); X[out], F[out] = P1, F1
    Fb = b['F'].copy(); E = rot(-om[inn[:-1]] * ds); P = E.copy(); d = 1
    while d < len(E):
        Q = P.copy(); Q[d:] = P[:-d] @ P[d:]; P = Q; d *= 2
    Fi = np.concatenate([Fb[None], Fb[None] @ P]); t = Fi[:-1, :, 0] + Fi[1:, :, 0]; t /= np.linalg.norm(t, axis=1, keepdims=True)
    X[inn] = np.concatenate([np.zeros((1, 3)), -np.cumsum(t * ds, 0)]); F[inn] = Fi
    X = X - X.mean(0); m = rho * ds; Mt = m * K
    W, N = F[:, :, 2], F[:, :, 1]
    vel = b['v'] + np.cross(b['w'], X); vn = (vel * N).sum(1); f = -0.5 * 1.2 * 1.25 * width * ds * (np.abs(vn) * vn)[:, None] * N
    f = np.where(np.abs(f) > 0.4 * m / dt * np.abs(vel) + 1e-12, np.sign(f) * 0.4 * m / dt * np.abs(vel), f)
    force, torque = f.sum(0) + Mt * G, np.cross(X, f).sum(0)
    if b['age'] < 0.16:
        force = force + Mt * b['throw'] / 0.16
    # contact: both edges of the strip
    hit = 0; gm = min(max(Mt / 0.0070, 0.02), 1.5)                                # a chip lands as lightly as it weighs
    for e in (-0.5, 0.5):
        Q = X + W * (e * width); A = b['com'] + Q; vq = b['v'] + np.cross(b['w'], Q); g = np.full(K, floor)
        for x0, x1, y0, y1, zt in boxes:
            g = np.where((A[:, 0] > x0) & (A[:, 0] < x1) & (A[:, 1] > y0) & (A[:, 1] < y1) & (A[:, 2] > zt - 0.03), np.maximum(g, zt), g)
        o, R = tool; l = (A - o) @ R; ins = (l[:, 0] > -0.255) & (l[:, 0] < 0.125) & (np.abs(l[:, 1]) < 0.033) & (l[:, 2] < 0.064 + b.get('skin', 0.0)) & (l[:, 2] > -0.01)
        dep = np.clip(g + 0.0004 - A[:, 2], 0, 0.02); on = dep > 0; hit += int(on.sum())
        fn = np.where(on, 26.0 * dep - 0.030 * np.minimum(vq[:, 2], 0) - 0.006 * np.maximum(vq[:, 2], 0), 0); fn = gm * np.maximum(fn, 0)
        vt = vq * (1, 1, 0); vtn = np.linalg.norm(vt, axis=1); ff = -np.minimum(0.45 * fn, gm * 0.022 * vtn)[:, None] * vt / np.maximum(vtn, 1e-6)[:, None]
        fc = ff; fc[:, 2] += fn
        horn = ((l[:, 0] - 0.096) ** 2 + l[:, 1] ** 2 < 0.024 ** 2) & (l[:, 2] > 0.03) & (l[:, 2] < 0.145)          # off the plane, always to the side it fell to
        out_ = np.where(ins, np.clip(0.036 - b['side'] * l[:, 1], 0, 0.04), 0) + np.where(horn, 0.03, 0); up = np.where(ins & (l[:, 2] > 0.056), 0.064 + b.get('skin', 0.0) - l[:, 2], 0)
        for bc, br in b.get('balls', ()):                                              # my hand on the horn: it slides off it, to its side
            dv = l - np.asarray(bc); dd = np.linalg.norm(dv, axis=1); into = np.clip(br - dd, 0, 0.03); horn = horn | (into > 0); fc += gm * 1.2 * (into / np.maximum(dd, 1e-6))[:, None] * (dv @ R.T)
        touch = ins | horn; fc += gm * (0.55 * b['side'] * out_[:, None] * R[:, 1] + 1.6 * up[:, None] * R[:, 2] - 0.0022 * np.where(touch, 1.0, 0.0)[:, None] * vq); hit += int(ins.sum())
        force = force + fc.sum(0); torque = torque + np.cross(Q, fc).sum(0)
    cap = 30 * Mt * 9.81; force = force * min(1.0, cap / max(np.linalg.norm(force), 1e-12)); torque = torque * min(1.0, cap * 0.04 / max(np.linalg.norm(torque), 1e-12))
    I = m * (np.eye(3) * (X ** 2).sum() - X.T @ X) + np.eye(3) * Mt * width ** 2 / 12
    damp = 1 - dt * (0.6 + (3.2 if hit else 0) + ((12.0 * float(sstep(b['age'], 0.35, 0.8)) + 70.0 * float(sstep(b['age'], 0.8, 1.35))) if hit else 0))
    damp = max(damp, 0.0); b['v'] = (b['v'] + dt * force / Mt) * (damp if hit else 1); b['w'] = (b['w'] + dt * np.linalg.solve(I, torque)) * damp
    b['v'] *= min(1.0, 4.0 / max(np.linalg.norm(b['v']), 1e-9)); b['w'] *= min(1.0, 26.0 / max(np.linalg.norm(b['w']), 1e-9))
    if hit and np.linalg.norm(b['v']) > 0.35:
        b['kv'] += dt * 260 * n1(s / 0.08, 5) * np.linalg.norm(b['v'])
    b['com'] = b['com'] + dt * b['v']; b['F'] = rot((b['w'] * dt)[None])[0] @ b['F']
    b['t'] = b['t'] * (1 - 1.5 * dt)
    calm = hit and b['age'] > 1.0 and np.linalg.norm(b['v']) < 0.03 and np.linalg.norm(b['w']) < 0.8
    b['calm'] = b.get('calm', 0.0) + dt if calm else 0.0
    if b['calm'] > 0.10:                                                            # it has come to rest: let it lie
        b['asleep'] = True; b['rest'] = (b['com'] + X, F)
    return b['com'] + X, F


if __name__ == '__main__':                                                        # a wire picture of one stroke, to tune by eye
    import sys, time
    from PIL import Image, ImageDraw
    fps, sub = 24, 10; dt = 1 / fps / sub; f1 = 44; tail = 52; n = (f1 + tail) * sub
    t = np.arange(n) * dt; u = np.clip(t / (f1 / fps), 0, 1); x = -0.62 + 1.24 * (0.12 * u + 0.88 * (u * u * (3 - 2 * u)))
    M = np.tile(np.eye(4), (n, 1, 1)); M[:, 0, 3] = x; M[:, 2, 3] = 0.045
    t0 = time.time(); r = simulate(M, dt, f1 * sub, floor=-0.80, boxes=[(-1.0, 1.0, -0.22, 0.30, 0.0)], seed=int(sys.argv[1]) if len(sys.argv) > 1 else 0); print('SIM', round(time.time() - t0, 2), 's', r['X'].shape, 'Ltot', round(r['Ltot'], 3))
    fr = [6, 12, 18, 24, 30, 36, 42, 45, 48, 51, 54, 58, 62, 68, 76, 90]; im = Image.new('RGB', (1920, 1920), (24, 24, 28)); d = ImageDraw.Draw(im)
    for i, f in enumerate(fr):
        X, F = r['X'][f * sub], r['F'][f * sub]; ox, oy = (i % 4) * 480, (i // 4) * 480; o = M[f * sub, :3, 3]; sc = 900
        far = X[:, 2].min() < -0.1; cz = o[2] + 0.14 if not far else X[:, 2].mean(); cx = o[0] + 0.03 if not far else X[:, 0].mean(); cy = -0.02 if not far else X[:, 1].mean()
        def P(p):                                                                  # seen from the front right, a little above
            q = p - (cx, cy, cz); a, e = math.radians(-58), math.radians(14); rx, ry = q[..., 0] * -math.sin(a) + q[..., 1] * math.cos(a), q[..., 0] * math.cos(a) + q[..., 1] * math.sin(a)
            return np.stack([ox + 240 + sc * rx, oy + 250 - sc * (q[..., 2] * math.cos(e) - ry * math.sin(e))], -1)
        box = np.array([[a, b, c] for a in (-0.255, 0.125) for b in (-0.031, 0.031) for c in (0, 0.062)]) + o
        for a, b in ((0, 1), (0, 2), (0, 4), (1, 3), (1, 5), (2, 3), (2, 6), (3, 7), (4, 5), (4, 6), (5, 7), (6, 7)): d.line([tuple(P(box[a])), tuple(P(box[b]))], fill=(120, 80, 50))
        hz = np.array([[0.098, 0, 0.034], [0.098, 0, 0.141]]) + o; d.line([tuple(q) for q in P(hz)], fill=(150, 100, 60), width=6)
        cutn = r['L'][f * sub] - r['s'] > 0
        A, B = P(X - F[:, :, 2] * 0.025), P(X + F[:, :, 2] * 0.025)
        for k in range(len(X) - 1):
            if cutn[k + 1]:
                sh = int(120 + 110 * abs(F[k, 1, 1] * 0.3 + F[k, 0, 1] * 0.7)); d.polygon([tuple(A[k]), tuple(A[k + 1]), tuple(B[k + 1]), tuple(B[k])], fill=(sh, int(sh * 0.84), int(sh * 0.6)), outline=(90, 70, 45))
        d.text((ox + 6, oy + 6), f'f{f}  L {r["L"][f * sub]:.2f}', fill=(255, 255, 255))
    im.save(sys.argv[2] if len(sys.argv) > 2 else 'sim/ribbon.png'); print('min z', r['X'][-1][:, 2].min().round(4), 'end speed', np.abs(r['X'][-1] - r['X'][-11]).max().round(5))
