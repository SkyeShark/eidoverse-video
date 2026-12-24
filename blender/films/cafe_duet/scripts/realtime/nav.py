"""nav.py <level folder> <out.nav>        where one may walk: the place is sampled into 10 cm cells, a body 1.7 m high and 44 cm wide must fit, steps up to 32 cm are taken, and only what can be reached from the table counts.
Out: json line (x0, z0, cell, nx, nz) + two floors of heights in millimetres (uint16, 0 = no footing)."""
import json, os, sys, numpy as np
from collections import deque
from scipy.ndimage import binary_dilation
D, OUT = sys.argv[1:3]; J = json.load(open(os.path.join(D, 'venue.json'))); Z = {k: v for k, v in np.load(os.path.join(D, 'venue.npz')).items()}; CELL, X0, Z0, NX, NZ, NY = .10, -17.5, -17.5, 350, 370, 110; occ = np.zeros((NZ, NX, NY), bool); top = np.zeros((NZ, NX, NY), 'f4'); rng = np.random.default_rng(1)
SOFT = ('petal', 'ribbon', 'cord', 'flame', 'blossom', 'leaf', 'lantern_silk', 'joint_moss')
for q in J['meshes']:
    k = q['key']; P, I = Z[k + ':P'].astype('f8'), Z[k + ':I']
    if q['material'].startswith(SOFT) or q['part'] in ('clock', 'boat', 'cherry', 'roof', 'life', 'traces'): continue
    T = P[I]
    if q['how'] == 'copies': M = Z[k + ':M'].astype('f8'); T = (np.einsum('kab,tcb->ktca', M[:, :3, :3], T) + M[:, None, None, :3, 3]).reshape(-1, 3, 3)
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); a = np.linalg.norm(n, axis=1) / 2; up = n[:, 1] / np.maximum(2 * a, 1e-12); c = np.maximum(np.ceil(a / .0014).astype(int), 1); i = np.repeat(np.arange(len(T)), c); r = np.sqrt(rng.random(len(i)))[:, None]; s = rng.random(len(i))[:, None]; p = T[i, 0] * (1 - r) + T[i, 1] * r * (1 - s) + T[i, 2] * r * s
    x, z, y = ((p[:, 0] - X0) / CELL).astype(int), ((p[:, 2] - Z0) / CELL).astype(int), (p[:, 1] / CELL).astype(int); ok = (x >= 0) & (x < NX) & (z >= 0) & (z < NZ) & (y >= 0) & (y < NY); x, y, z, h, u = x[ok], y[ok], z[ok], p[ok, 1], up[i][ok]; occ[z, x, y] = True; u = u > .6; np.maximum.at(top, (z[u], x[u], y[u]), h[u].astype('f4'))
g = np.mgrid[-2:3, -2:3]; disk = (g[0] ** 2 + g[1] ** 2 <= 5)[:, :, None]; body = binary_dilation(occ, disk); cum = np.concatenate([np.zeros((NZ, NX, 1), 'i4'), np.cumsum(body, 2)], 2)
floor = np.zeros((NZ, NX, NY), bool); zz, xx, yy = np.nonzero(top > 0); h = top[zz, xx, yy]; lo = np.minimum(((h + .45) / CELL).astype(int), NY - 1); hi = np.minimum(((h + 1.68) / CELL).astype(int), NY - 1); free = cum[zz, xx, hi + 1] - cum[zz, xx, lo] == 0; keep = free & (h > 1.40) & (h < 5.7); cells = {}
for z, x, v in zip(zz[keep], xx[keep], h[keep]): cells.setdefault((z, x), []).append(float(v))
for k, v in cells.items():      # one footing a step: the highest of heights that lie close together
    v.sort(); r = [v[0]]
    for a in v[1:]:
        if a - r[-1] < .12: r[-1] = a
        else: r.append(a)
    cells[k] = r
s = (int((9.6 - Z0) / CELL), int((.6 - X0) / CELL)); s = min(cells, key=lambda q: abs(q[0] - s[0]) + abs(q[1] - s[1])); seen = {(s, cells[s][0])}; todo = deque(seen)
while todo:
    (z, x), y = todo.popleft()
    for dz, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        k = (z + dz, x + dx)
        for v in cells.get(k, ()):
            if abs(v - y) <= .32 and (k, v) not in seen: seen.add((k, v)); todo.append((k, v))
N = np.zeros((2, NZ, NX), 'u2'); L = {}
for k, v in seen: L.setdefault(k, []).append(v)
for (z, x), v in L.items(): v = sorted(v); N[0, z, x] = round(v[0] * 1000); N[1, z, x] = round(v[-1] * 1000) if len(v) > 1 else 0
with open(OUT, 'wb') as f: head = json.dumps(dict(x0=X0, z0=Z0, cell=CELL, nx=NX, nz=NZ)).encode(); head += b' ' * (-(len(head) + 1) % 4) + b'\n'; f.write(head); f.write(N.tobytes())
f = lambda a, b: sum(1 for k, v in seen if a < v < b) * CELL * CELL; print(f'NAV {OUT}: {f(0, 1.7):.0f} m2 terrace, {f(1.7, 2.0):.0f} m2 stage, {f(2.0, 5.1):.0f} m2 stairs, {f(5.1, 9):.0f} m2 gallery')
from PIL import Image
Image.fromarray(np.uint8(np.clip(N[0] / 6000 * 255, 0, 255))[::-1]).save(os.path.join(D, 'nav0.png')); Image.fromarray(np.uint8(np.clip(N[1] / 6000 * 255, 0, 255))[::-1]).save(os.path.join(D, 'nav1.png'))
