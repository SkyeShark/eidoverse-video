"""THE HANDKERCHIEF. A fine linen square simulated over a hidden, animated core (position based dynamics, small steps, numba, one thread).

The core is a surface of revolution (a round head on a soft tapering body) in its own little space; one smooth map PHI carries that space
into the world: squash, bend, turn, place. A cloth point that gets inside is pushed out in the core's space and brought back, so cloth lies on
a body that stretches and leans, and is carried along by friction exactly as the surface under it moves. Two arm points push the cloth out
from inside when the ghost needs hands. SI units.

P, the core at one moment, 40 numbers: 0-2 base (middle of the hem on the ground), 3-11 rotation (rows), 12-14 scale (w, d, h), 15-16 bend of
the top (m), 17 pivot height, 18 rest-length scale of the cloth, 19 glue, 20-23 left arm tip (body space, m) and its radius, 24-27 right,
28-30 wind, 31 gravity, 32 friction on the ground, 33 how strongly the cloth remembers its drape (1/s2), 34 how much it is carried along by the body (1/s), 35 the hem as well damped as the crown (0 or 1)"""
import numpy as np, numba as nb, math

NP = 40
ZH, RH, RB, H = .0476, .0212, .0170, .0688            # the core: head centre, head radius, body radius at the hem, top
F = dict(fastmath=True, cache=True)

@nb.njit(**F)
def phi(q0, q1, q2, P):
    x, y, z = q0 * P[12], q1 * P[13], q2 * P[14]; u = z / (H * P[14]); b = u * math.sqrt(u) if u > 0 else 0.0
    x += P[15] * b; y += P[16] * b; z -= .35 * (P[15] ** 2 + P[16] ** 2) / H * b; z -= P[17]
    return P[0] + P[3] * x + P[4] * y + P[5] * z, P[1] + P[6] * x + P[7] * y + P[8] * z, P[2] + P[17] + P[9] * x + P[10] * y + P[11] * z

@nb.njit(**F)
def phinv(p0, p1, p2, P):
    a, b_, c = p0 - P[0], p1 - P[1], p2 - P[2] - P[17]
    x = P[3] * a + P[6] * b_ + P[9] * c; y = P[4] * a + P[7] * b_ + P[10] * c; z = P[5] * a + P[8] * b_ + P[11] * c + P[17]
    k = .35 * (P[15] ** 2 + P[16] ** 2) / H; zz = z
    for _ in range(3):
        u = zz / (H * P[14]); b = u * math.sqrt(u) if u > 0 else 0.0; zz = z + k * b
    u = zz / (H * P[14]); b = u * math.sqrt(u) if u > 0 else 0.0
    return (x - P[15] * b) / P[12], (y - P[16] * b) / P[13], zz / P[14]

@nb.njit(**F)
def body_r(z):
    u = z / ZH; u = 0.0 if u < 0 else 1.0 if u > 1 else u; return RB + (RH - RB) * u * u * (3 - 2 * u)

@nb.njit(**F)
def apart(X, X0, rad, n, cs, head, nxt, times):
    """no two layers nearer than their thickness: every pair of points (not neighbours in the net) is pushed apart. Called after everything else in every small step, so a layer never gets past another"""
    N = n * n; M = head.shape[0]
    for _ in range(times):
        head[:] = -1
        for k in range(N):
            a, b, c = int(math.floor(X[k, 0] / cs)), int(math.floor(X[k, 1] / cs)), int(math.floor(X[k, 2] / cs)); q = (a * 73856093 ^ b * 19349663 ^ c * 83492791) % M; nxt[k] = head[q]; head[q] = k
        for k in range(N):
            a, b, c = int(math.floor(X[k, 0] / cs)), int(math.floor(X[k, 1] / cs)), int(math.floor(X[k, 2] / cs)); i, j = k // n, k % n
            for da in range(-1, 2):
                for db in range(-1, 2):
                    for dc in range(-1, 2):
                        o = head[((a + da) * 73856093 ^ (b + db) * 19349663 ^ (c + dc) * 83492791) % M]
                        while o >= 0:
                            if o > k and (abs(o // n - i) > 1 or abs(o % n - j) > 1):
                                dx, dy, dz = X[o, 0] - X[k, 0], X[o, 1] - X[k, 1], X[o, 2] - X[k, 2]; r2 = dx * dx + dy * dy + dz * dz; d = rad[k] + rad[o]
                                if 1e-14 < r2 < d * d:
                                    r = math.sqrt(r2); s = .5 * (d - r) / r; X[k, 0] -= s * dx; X[k, 1] -= s * dy; X[k, 2] -= s * dz; X[o, 0] += s * dx; X[o, 1] += s * dy; X[o, 2] += s * dz
                                    for q in range(3): e = ((X[o, q] - X0[o, q]) - (X[k, q] - X0[k, q])) * .05; X[k, q] += e; X[o, q] -= e
                            o = nxt[o]

@nb.njit(**F)
def step(X, V, W, n, h, dt, P, P0, Q, G, Gw, Aw, An, kst, ksh, kb, kbe, rho, planes, npl, oth, omu, self_d, do_self, grid_head, grid_next, sweep, zfloor, hf, hx, hy, hd, rad, thick):
    """one small step. X, V (n*n, 3); W inverse masses; Q, G the glued points' places on the core and their strength"""
    N = n * n; g = P[31]; X0 = X.copy(); D = np.zeros((2, 3)); D0 = np.zeros((2, 3)); ext = np.zeros(2)
    for a in range(2):                                                                                                  # a raised hand draws its own piece of cloth into a point
        for PP, DD in ((P, D), (P0, D0)):
            o = 20 + 4 * a; e = (math.sqrt(PP[o] ** 2 + PP[o + 1] ** 2) - .008) / .017; e = 0.0 if e < 0 else 1.0 if e > 1 else e; e = e * e * (3 - 2 * e); ext[a] = e
            for q in range(3): DD[a, q] = e * (PP[o + q] - An[a, q])
    # ---- air, gravity
    for i in range(n):
        for j in range(n):
            k = i * n + j; a, b = (k + n if i < n - 1 else k), (k - n if i > 0 else k); c, d = (k + 1 if j < n - 1 else k), (k - 1 if j > 0 else k)
            ux, uy, uz = X0[a, 0] - X0[b, 0], X0[a, 1] - X0[b, 1], X0[a, 2] - X0[b, 2]; vx, vy, vz = X0[c, 0] - X0[d, 0], X0[c, 1] - X0[d, 1], X0[c, 2] - X0[d, 2]
            nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx; L = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12; nx /= L; ny /= L; nz /= L
            rx, ry, rz = V[k, 0] - P[28], V[k, 1] - P[29], V[k, 2] - P[30]; vn = rx * nx + ry * ny + rz * nz; q = .75 / rho * abs(vn) * dt + 1.6 * dt; f = -vn * q / (1 + q)
            V[k, 0] += f * nx; V[k, 1] += f * ny; V[k, 2] += f * nz - g * dt
            if P[33] > 0:                                                                                               # it remembers how it lay
                w0, w1 = Aw[k, 0], Aw[k, 1]; tx, ty, tz = phi(Q[k, 0] + w0 * D[0, 0] + w1 * D[1, 0], Q[k, 1] + w0 * D[0, 1] + w1 * D[1, 1], Q[k, 2] + w0 * D[0, 2] + w1 * D[1, 2], P); ox, oy, oz = phi(Q[k, 0] + w0 * D0[0, 0] + w1 * D0[1, 0], Q[k, 1] + w0 * D0[0, 1] + w1 * D0[1, 1], Q[k, 2] + w0 * D0[0, 2] + w1 * D0[1, 2], P0); gg = Gw[k] + 3.0 * (w0 * ext[0] + w1 * ext[1]); kg, cg = P[33] * gg * dt, P[34] * (math.sqrt(gg) if P[35] > .5 else min(1.6, gg)) * dt
                V[k, 0] += kg * (tx - X0[k, 0]) + cg * ((tx - ox) / dt - V[k, 0]); V[k, 1] += kg * (ty - X0[k, 1]) + cg * ((ty - oy) / dt - V[k, 1]); V[k, 2] += kg * (tz - X0[k, 2]) + cg * ((tz - oz) / dt - V[k, 2])
            s = 1 - .9 * dt; V[k, 0] *= s; V[k, 1] *= s; V[k, 2] *= s
            sp = math.sqrt(V[k, 0] ** 2 + V[k, 1] ** 2 + V[k, 2] ** 2)
            if sp > 2.2: V[k, 0] *= 2.2 / sp; V[k, 1] *= 2.2 / sp; V[k, 2] *= 2.2 / sp
            X[k, 0] = X0[k, 0] + V[k, 0] * dt; X[k, 1] = X0[k, 1] + V[k, 1] * dt; X[k, 2] = X0[k, 2] + V[k, 2] * dt
    rs = P[18]; idt2 = 1 / (dt * dt); L0 = h * rs; LD = L0 * math.sqrt(2.0); ast, ash = idt2 / kst, idt2 / ksh
    for it in range(3):
        # ---- threads: warp and weft, then the diagonals (linen gives there)
        for col in range(2):
            c0 = (col + sweep) % 2
            for i in range(n):
                for j in range(c0, n - 1, 2):
                    a = i * n + j; b = a + 1; dx, dy, dz = X[b, 0] - X[a, 0], X[b, 1] - X[a, 1], X[b, 2] - X[a, 2]; L = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; w = W[a] + W[b]; s = (L - L0) / (L * (w + ast)); X[a, 0] += W[a] * s * dx; X[a, 1] += W[a] * s * dy; X[a, 2] += W[a] * s * dz; X[b, 0] -= W[b] * s * dx; X[b, 1] -= W[b] * s * dy; X[b, 2] -= W[b] * s * dz
            for i in range(c0, n - 1, 2):
                for j in range(n):
                    a = i * n + j; b = a + n; dx, dy, dz = X[b, 0] - X[a, 0], X[b, 1] - X[a, 1], X[b, 2] - X[a, 2]; L = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; w = W[a] + W[b]; s = (L - L0) / (L * (w + ast)); X[a, 0] += W[a] * s * dx; X[a, 1] += W[a] * s * dy; X[a, 2] += W[a] * s * dz; X[b, 0] -= W[b] * s * dx; X[b, 1] -= W[b] * s * dy; X[b, 2] -= W[b] * s * dz
        for i in range(n - 1):
            for j in range(n - 1):
                for d in range(2):
                    a = i * n + j + d; b = a + n + 1 - 2 * d; dx, dy, dz = X[b, 0] - X[a, 0], X[b, 1] - X[a, 1], X[b, 2] - X[a, 2]; L = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; w = W[a] + W[b]; s = (L - LD) / (L * (w + ash)); X[a, 0] += W[a] * s * dx; X[a, 1] += W[a] * s * dy; X[a, 2] += W[a] * s * dz; X[b, 0] -= W[b] * s * dx; X[b, 1] -= W[b] * s * dy; X[b, 2] -= W[b] * s * dz
        # ---- bending: a strip wants to be straight; the hem's roll wants it more
        if it == 0:
            for dr in range(2):
                st = 1 if dr == 0 else n
                for c in range(3):
                    for i in range(n):
                        hem = i == 0 or i == n - 1; ab = idt2 / (kbe if hem else kb)
                        for j in range(1 + (c + sweep) % 3, n - 1, 3):
                            m = i * n + j if dr == 0 else j * n + i; a, b = m - st, m + st; w = W[a] + 4 * W[m] + W[b] + ab
                            for q in range(3): e = (X[a, q] - 2 * X[m, q] + X[b, q]) / w; X[a, q] -= W[a] * e; X[m, q] += 2 * W[m] * e; X[b, q] -= W[b] * e
    # ---- the glued crown of the head
    if P[19] > 0:
        for k in range(N):
            if G[k] > 0:
                tx, ty, tz = phi(Q[k, 0], Q[k, 1], Q[k, 2], P); a = 1 - math.exp(-G[k] * P[19] * dt); X[k, 0] += a * (tx - X[k, 0]); X[k, 1] += a * (ty - X[k, 1]); X[k, 2] += a * (tz - X[k, 2])
    # ---- cloth on cloth
    if do_self:
        cs = self_d; M = grid_head.shape[0]; grid_head[:] = -1
        for k in range(N):
            a, b, c = int(math.floor(X[k, 0] / cs)), int(math.floor(X[k, 1] / cs)), int(math.floor(X[k, 2] / cs)); q = (a * 73856093 ^ b * 19349663 ^ c * 83492791) % M; grid_next[k] = grid_head[q]; grid_head[q] = k
        for k in range(N):
            a, b, c = int(math.floor(X[k, 0] / cs)), int(math.floor(X[k, 1] / cs)), int(math.floor(X[k, 2] / cs)); i, j = k // n, k % n
            for cell in range(14):                                                                                      # half the neighbourhood: each pair is met once
                if cell == 0: da, db, dc = 0, 0, 0
                elif cell == 1: da, db, dc = 1, 0, 0
                elif cell < 5: da, db, dc = cell - 3, 1, 0
                else: da, db, dc = (cell - 5) % 3 - 1, (cell - 5) // 3 - 1, 1
                o = grid_head[((a + da) * 73856093 ^ (b + db) * 19349663 ^ (c + dc) * 83492791) % M]
                while o >= 0:
                    if (o > k or cell > 0) and (abs(o // n - i) > 1 or abs(o % n - j) > 1):
                        dx, dy, dz = X[o, 0] - X[k, 0], X[o, 1] - X[k, 1], X[o, 2] - X[k, 2]; r2 = dx * dx + dy * dy + dz * dz
                        if 1e-14 < r2 < cs * cs:
                            r = math.sqrt(r2); s = .5 * (cs - r) / r; X[k, 0] -= s * dx; X[k, 1] -= s * dy; X[k, 2] -= s * dz; X[o, 0] += s * dx; X[o, 1] += s * dy; X[o, 2] += s * dz
                            for q in range(3): e = ((X[o, q] - X0[o, q]) - (X[k, q] - X0[k, q])) * .10; X[k, q] += e; X[o, q] -= e
                    o = grid_next[o]
    # ---- the core, the arms, the things in the world
    th = .0004
    for k in range(N):
        q0, q1, q2 = phinv(X[k, 0], X[k, 1], X[k, 2], P); rho2 = q0 * q0 + q1 * q1; hit = False
        if q2 >= ZH:
            d = math.sqrt(rho2 + (q2 - ZH) ** 2)
            if d < RH + th: s = (RH + th) / (d + 1e-9); q0 *= s; q1 *= s; q2 = ZH + (q2 - ZH) * s; hit = True
        elif q2 > -.004:
            r = math.sqrt(rho2); R = body_r(q2) + th
            if r < R: s = R / (r + 1e-9); q0 *= s; q1 *= s; hit = True
        if hit:
            px, py, pz = phi(q0, q1, q2, P); ox, oy, oz = phi(q0, q1, q2, P0); nx, ny, nz = px - X[k, 0], py - X[k, 1], pz - X[k, 2]; dep = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12; nx /= dep; ny /= dep; nz /= dep
            sx, sy, sz = ox - X0[k, 0], oy - X0[k, 1], oz - X0[k, 2]; vn = sx * nx + sy * ny + sz * nz; sx -= vn * nx; sy -= vn * ny; sz -= vn * nz; sl = math.sqrt(sx * sx + sy * sy + sz * sz) + 1e-12; f = min(1.0, .55 * dep / sl)
            X[k, 0] = px + f * sx * 1.0; X[k, 1] = py + f * sy; X[k, 2] = pz + f * sz
        for a in range(2):
            o = 20 + 4 * a; ra = P[o + 3]
            if ra <= 0: continue
            sg = -1.0 if a == 0 else 1.0; s0x, s0y, s0z = sg * .010, 0.0, .034; tx, ty, tz = P[o], P[o + 1], P[o + 2]
            ax, ay, az = phi(s0x, s0y, s0z, P); bx, by, bz = phi(tx, ty, tz, P); dx, dy, dz = bx - ax, by - ay, bz - az; u = ((X[k, 0] - ax) * dx + (X[k, 1] - ay) * dy + (X[k, 2] - az) * dz) / (dx * dx + dy * dy + dz * dz + 1e-12); u = 0.0 if u < 0 else 1.0 if u > 1 else u
            cx, cy, cz = ax + u * dx, ay + u * dy, az + u * dz; r = ra + (.0105 - ra) * (1 - u) ** 1.25; ex, ey, ez = X[k, 0] - cx, X[k, 1] - cy, X[k, 2] - cz; d = math.sqrt(ex * ex + ey * ey + ez * ez) + 1e-12
            if d < r:
                fx, fy, fz = phi(s0x + u * (tx - s0x), s0y + u * (ty - s0y), s0z + u * (tz - s0z), P0); X[k, 0] = cx + ex * r / d; X[k, 1] = cy + ey * r / d; X[k, 2] = cz + ez * r / d
                sx, sy, sz = (X[k, 0] - X0[k, 0]) - (cx - fx), (X[k, 1] - X0[k, 1]) - (cy - fy), (X[k, 2] - X0[k, 2]) - (cz - fz); ex /= d; ey /= d; ez /= d; vn = sx * ex + sy * ey + sz * ez; f = min(1.0, .9 * (r - d + 2e-5) / (math.sqrt(sx * sx + sy * sy + sz * sz) + 1e-12)); X[k, 0] -= f * (sx - vn * ex); X[k, 1] -= f * (sy - vn * ey); X[k, 2] -= f * (sz - vn * ez)
        for o in range(planes.shape[0]):
            m = npl[o]
            if m == 0: continue
            best = -1e9; bj = 0
            for j in range(m):
                s = planes[o, j, 0] * X[k, 0] + planes[o, j, 1] * X[k, 1] + planes[o, j, 2] * X[k, 2] - planes[o, j, 3]
                if s > best: best = s; bj = j
                if best > oth: break
            if best < oth:
                dep = oth - best; nx, ny, nz = planes[o, bj, 0], planes[o, bj, 1], planes[o, bj, 2]; X[k, 0] += dep * nx; X[k, 1] += dep * ny; X[k, 2] += dep * nz
                sx, sy, sz = X[k, 0] - X0[k, 0], X[k, 1] - X0[k, 1], X[k, 2] - X0[k, 2]; vn = sx * nx + sy * ny + sz * nz; sx -= vn * nx; sy -= vn * ny; sz -= vn * nz; f = min(1.0, omu * dep / (math.sqrt(sx * sx + sy * sy + sz * sz) + 1e-12)); X[k, 0] -= f * sx; X[k, 1] -= f * sy; X[k, 2] -= f * sz
        zg = zfloor
        if hf.shape[0] > 1:                                                                                             # a floor that is not flat
            a, b = (X[k, 0] - hx) / hd, (X[k, 1] - hy) / hd; i, j = int(a), int(b)
            if a >= 0 and b >= 0 and i < hf.shape[0] - 1 and j < hf.shape[1] - 1: a -= i; b -= j; zg = (hf[i, j] * (1 - a) + hf[i + 1, j] * a) * (1 - b) + (hf[i, j + 1] * (1 - a) + hf[i + 1, j + 1] * a) * b
        if X[k, 2] < zg + oth and X[k, 2] > zg - .012:
            dep = zg + oth - X[k, 2]; X[k, 2] = zg + oth; sx, sy = X[k, 0] - X0[k, 0], X[k, 1] - X0[k, 1]; f = min(1.0, P[32] * dep / (math.sqrt(sx * sx + sy * sy) + 1e-12)); X[k, 0] -= f * sx; X[k, 1] -= f * sy
    # ---- the threads between the points: a sharp ridge must not lie in the middle of one (each thread's and each mesh's middle is held off the things in the world as well)
    for o in range(planes.shape[0]):
        m = npl[o]
        if m == 0: continue
        for i in range(n):
            for j in range(n):
                k = i * n + j
                for d in range(3):
                    if d == 0:
                        if j == n - 1: continue
                        k1 = k + 1; k2 = k; k3 = k + 1
                    elif d == 1:
                        if i == n - 1: continue
                        k1 = k + n; k2 = k; k3 = k + n
                    else:
                        if i == n - 1 or j == n - 1: continue
                        k1 = k + n + 1; k2 = k + 1; k3 = k + n
                    cx = .25 * (X[k, 0] + X[k1, 0] + X[k2, 0] + X[k3, 0]); cy = .25 * (X[k, 1] + X[k1, 1] + X[k2, 1] + X[k3, 1]); cz = .25 * (X[k, 2] + X[k1, 2] + X[k2, 2] + X[k3, 2]); best = -1e9; bj = 0
                    for q in range(m):
                        s = planes[o, q, 0] * cx + planes[o, q, 1] * cy + planes[o, q, 2] * cz - planes[o, q, 3]
                        if s > best: best = s; bj = q
                        if best > oth: break
                    if best < oth:
                        dep = oth - best; nx, ny, nz = dep * planes[o, bj, 0], dep * planes[o, bj, 1], dep * planes[o, bj, 2]; X[k, 0] += nx; X[k, 1] += ny; X[k, 2] += nz; X[k1, 0] += nx; X[k1, 1] += ny; X[k1, 2] += nz
                        if d == 2: X[k2, 0] += nx; X[k2, 1] += ny; X[k2, 2] += nz; X[k3, 0] += nx; X[k3, 1] += ny; X[k3, 2] += nz
    if thick > 0: apart(X, X0, rad, n, thick, grid_head, grid_next, 2)
    for k in range(N):
        V[k, 0] = (X[k, 0] - X0[k, 0]) / dt; V[k, 1] = (X[k, 1] - X0[k, 1]) / dt; V[k, 2] = (X[k, 2] - X0[k, 2]) / dt

@nb.njit(**F)
def run(X, V, W, n, h, dt, Ps, Q, G, Gw, Aw, An, kst, ksh, kb, kbe, rho, planes, npl, oth, omu, self_d, zfloor, hf, hx, hy, hd, rad, thick):
    N = n * n; M = 4 * N + 7; head, nxt = np.empty(M, np.int64), np.empty(N, np.int64)
    for s in range(1, Ps.shape[0]):
        old = thick <= 0 and s % 3 == 0
        step(X, V, W, n, h, dt, Ps[s], Ps[s - 1], Q, G, Gw, Aw, An, kst, ksh, kb, kbe, rho, planes, npl, oth, omu, self_d, old, head, nxt, s, zfloor, hf, hx, hy, hd, rad, thick)

@nb.njit(**F)
def to_core(X, P):
    Q = np.empty_like(X)
    for k in range(X.shape[0]): Q[k, 0], Q[k, 1], Q[k, 2] = phinv(X[k, 0], X[k, 1], X[k, 2], P)
    return Q
@nb.njit(**F)
def from_core(Q, P):
    X = np.empty_like(Q)
    for k in range(Q.shape[0]): X[k, 0], X[k, 1], X[k, 2] = phi(Q[k, 0], Q[k, 1], Q[k, 2], P)
    return X

def rest(b=(0, 0, 0)):
    """the core standing still"""
    P = np.zeros(NP); P[0:3] = b; P[3:12] = np.eye(3).ravel(); P[12:15] = 1; P[17] = .030; P[18] = 1; P[20:24] = -.006, 0, .036, .003; P[24:28] = .006, 0, .036, .003; P[31] = 4.5; P[32] = .45; return P

class Hankie:
    """h = Hankie(n, side); h.drape(); h.play(core(t), frames) -> positions"""
    def __init__(s, n=121, side=.130, rho=.095, bend=2.4e-7, sub=60, seed=3, g=4.5, turn=47.0):
        s.n, s.side, s.h, s.rho, s.sub, s.g = n, side, side / (n - 1), rho, sub, g; h = s.h
        m = np.full((n, n), rho * h * h); e = np.zeros((n, n), bool); e[0] = e[-1] = e[:, 0] = e[:, -1] = True; m[e] = .5 * rho * h * h + rho * h * .0045                       # the hem is a little roll: four layers more
        s.W = 1 / m.ravel(); k = bend * (g / 9.81); s.kb, s.kbe = k / h ** 2, 5 * k / h ** 2 * 1.0; s.kst, s.ksh = 60.0, 1.1 * (g / 9.81)                                               # N/m
        u = (np.arange(n) / (n - 1) - .5) * side; a = np.radians(turn); r = np.random.default_rng(seed); X = np.zeros((n, n, 3)); U, Vv = np.meshgrid(u, u, indexing='ij')           # i along x, j along y
        X[..., 0] = U * np.cos(a) - Vv * np.sin(a) + .0009; X[..., 1] = U * np.sin(a) + Vv * np.cos(a) - .0011; X[..., 2] = H + .0012 + sum(.0005 * np.sin(2 * np.pi * (r.uniform(-1, 1) * U + r.uniform(-1, 1) * Vv) / .05 + r.uniform(0, 6)) for _ in range(5))
        s.U = np.stack([U, Vv], -1).reshape(-1, 2); s.X = X.reshape(-1, 3).copy(); s.V = np.zeros_like(s.X); s.Q = np.zeros_like(s.X); s.G = np.zeros(n * n); s.Gw = np.clip(1.25 - np.hypot(U, Vv).ravel() / .088, .34, 1.0); A = np.array([(-.046, 0), (0, -.046)]); s.hand = [int(np.argmin(np.hypot(*(s.U - a).T))) for a in A]; s.Aw = np.stack([np.clip(1 - np.hypot(*(s.U - a).T) / .027, 0, 1) ** 1.45 for a in A], 1); s.An = np.zeros((2, 3)); s.planes, s.npl = np.zeros((1, 8, 4)), np.zeros(1, np.int64); s.oth, s.omu, s.zf = .0005, .25, 0.0; s.hf = (np.zeros((1, 1)), 0.0, 0.0, 1.0); s.rad = np.full(n * n, .46 * h); s.rad[e.ravel()] = 1.00e-3; s.thick = 0.0
    def go(s, Ps, sub=None):
        run(s.X, s.V, s.W, s.n, s.h, 1 / 24 / (sub or s.sub), Ps, s.Q, s.G, s.Gw, s.Aw, s.An, s.kst, s.ksh, s.kb, s.kbe, s.rho, s.planes, s.npl, s.oth, s.omu, .92 * s.h, s.zf, *s.hf, s.rad, s.thick)
    def drape(s, P=None, frames=52):
        """let it fall over the standing core, then remember where the crown lies on it"""
        P = (rest() if P is None else P).copy(); P[31] = s.g; P[19] = 1; Ps = np.repeat(P[None], s.sub + 1, 0); r = np.hypot(*s.U.T); th = r / (RH + .0004); X = from_core(np.zeros((1, 3)), P)
        a = np.arctan2(s.X[:, 1], s.X[:, 0]); s.Q = np.stack([(RH + .0004) * np.sin(th) * np.cos(a), (RH + .0004) * np.sin(th) * np.sin(a), ZH + (RH + .0004) * np.cos(th)], 1); s.G = 300 * np.clip((.011 - r) / .004, 0, 1)
        R_ = RH + .0004; k = -s.X[:, 1]; u = s.X[:, 0]; tp = k / R_; az = np.clip(u / (R_ * np.maximum(np.sin(tp), .45)), -1.4, 1.4); face = np.clip((.014 - np.abs(u)) / .005, 0, 1) * np.clip((k - .009) / .004, 0, 1) * np.clip((.040 - k) / .006, 0, 1)        # the face: one smooth panel laid down the front of the head
        qf = np.stack([R_ * np.sin(tp) * np.sin(az), -R_ * np.sin(tp) * np.cos(az), ZH + R_ * np.cos(tp)], 1); m = (face * 60 > s.G); s.Q[m] = qf[m]; s.G = np.maximum(s.G, face * 60)
        for f in range(frames):                                                                                          # it hangs free first, then the ground comes up under it
            s.zf = -.045 + .045 * min(1, max(0, (f - .55 * frames) / (.30 * frames))); s.go(Ps); s.V *= .93
        s.zf = 0.0; s.stick(P); P[19] = 1; Ps = np.repeat(P[None], s.sub + 1, 0)
        for f in range(10): s.go(Ps); s.V *= .9
        return s
    def stick(s, P):
        s.Q = to_core(s.X, P); s.An = s.Q[s.hand].copy(); r = np.hypot(*s.U.T); el = np.arctan2(s.Q[:, 2] - ZH, np.hypot(s.Q[:, 0], s.Q[:, 1])); front = np.clip(-s.Q[:, 1] / (np.hypot(s.Q[:, 0], s.Q[:, 1]) + 1e-6), 0, 1)
        lo = np.radians(14 - 26 * front ** 2); u = np.clip((el - lo) / np.radians(34), 0, 1); s.G = 420 * u * u * (3 - 2 * u)                                                                    # strong on the crown, gone below the eyes
    def obstacles(s, polys):
        """convex bodies: a list of arrays (m, 4): outward normal and offset"""
        s.planes = np.zeros((max(1, len(polys)), 8, 4)); s.npl = np.zeros(max(1, len(polys)), np.int64)
        for k, p in enumerate(polys): s.planes[k, :len(p)] = p; s.npl[k] = len(p)
