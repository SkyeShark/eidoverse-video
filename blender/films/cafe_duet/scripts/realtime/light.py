"""light.py <level folder>        the raw light of bake_light.py, mended and packed: points inside other timber take the light of their nearest free neighbour, empty places of the sheet are filled from the edge, everything stored as sqrt(light / 4) in 8 bits.
Writes <level folder>/light.npz (one list a mesh; copies: [copy, point, 4]) and sheet.png"""
import json, os, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy.ndimage import distance_transform_edt, uniform_filter
from scipy.spatial import cKDTree
D = sys.argv[1]; Z = {k: v for k, v in np.load(os.path.join(D, 'venue.npz')).items()}; R = np.load(os.path.join(D, 'light_raw.npz')); V, S = R['V'], R['S']; rows = json.load(open(os.path.join(D, 'light_rows.json'))); J = json.load(open(os.path.join(D, 'venue.json'))); enc = lambda v: np.clip(np.sqrt(np.maximum(v, 0) / 4) * 255 + .5, 0, 255).astype('u1')
# ---- the sheet: bottom row first in Blender; texels nobody covers take their nearest covered one; texels swallowed by other timber likewise, a little darker
tot = S.sum(0); n = len(tot); used = np.zeros((n, n), bool)
cov = tot > 1e-5; dark = tot < .004; d, i = distance_transform_edt(dark, return_indices=True); near = d < 7; F = np.where(dark & near, S[:, i[0], i[1]] * np.where(cov, .6, 1.)[None], S); F[:, :3, :6] = 0
def one(a):
    (k, at, n, copies), q = a; v = V[:, at:at + n].T.copy(); P = Z[k + ':P']; C = Z[k + ':C']; s = Z[k + ':S'] if k + ':S' in Z else np.zeros(len(P), 'u1'); Nn = Z[k + ':N']
    if copies: v = v.reshape(copies, -1, 4)
    else: v = v[None]
    bad0 = v.sum(-1) < .006; done = 0
    for c in range(len(v)):
        bad = bad0[c] & (s == 0); good = ~bad0[c] & (s == 0)
        if bad.any() and good.any():      # nearest free point of the same piece (pieces are kept apart by a large step in a fourth direction)
            T = cKDTree(np.c_[P[good] + Nn[good] * .30, C[good] * 1000.]); d, i = T.query(np.c_[P[bad] + Nn[bad] * .30, C[bad] * 1000.], k=1, distance_upper_bound=60.); ok = np.isfinite(d); b = np.nonzero(bad)[0][ok]; v[c][b] = v[c][np.nonzero(good)[0][i[ok]]] * .55; done += ok.sum()
    left = np.zeros(bad0.shape, bool)
    for c in range(len(v)): left[c] = (v[c].sum(-1) < .006) & (s == 0)
    W = np.einsum('kab,nb->kna', Z[k + ':M'][:, :3, :3], P) + Z[k + ':M'][:, None, :3, 3] + .5 * (lambda n: n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9))(np.einsum('kab,nb->kna', Z[k + ':M'][:, :3, :3], Nn)) if copies else (P + .5 * Nn)[None]; return k, v, done, left, W, s, copies
with ThreadPoolExecutor(16) as ex: L = list(ex.map(one, zip(rows, J['meshes'])))
# ---- pieces that have no free point at all (a panel whose corners all sit in its frame) take the light of what stands next to them
good, gl = [], []
for k, v, _, left, W, s, _ in L: g = (~left) & (s == 0)[None] & (v.sum(-1) > .012); good.append(W[g]); gl.append(v[g])
for q in J['meshes']:      # what lies on a floor asks the floor, whose light is on the sheet
    k = q['key']
    if k + ':S' in Z and Z[k + ':S'].any(): m = Z[k + ':S'] > 0; u = Z[k + ':L'][m]; x, y = np.clip((u * n).astype(int), 0, n - 1).T; w = F[:, y, x].T; g = w.sum(1) > .012; good.append((Z[k + ':P'][m] + .5 * Z[k + ':N'][m])[g]); gl.append(w[g])
good, gl = np.concatenate(good), np.concatenate(gl); step = max(1, len(good) // 400000); T = cKDTree(good[::step]); gl = gl[::step]; far = 0
for i, (k, v, d, left, W, s, copies) in enumerate(L):
    if left.any(): q, j = T.query(W[left], k=3, distance_upper_bound=2.6, workers=8); ok = np.isfinite(q[:, 0]); w = 1 / np.maximum(q, .02); w[~np.isfinite(q)] = 0; j = np.where(np.isfinite(q), j, 0); m = (gl[j] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]; b = v[left]; b[ok] = m[ok] * .85; v[left] = b; far += int(ok.sum())
    v[:, s > 0] = 0.; L[i] = (k, enc(v) if copies else enc(v[0]), d)
print(f'{far:,} points lit by their neighbours')
np.savez(os.path.join(D, 'light.npz'), **{k: v for k, v, _ in L})
im = enc(F).transpose(1, 2, 0)[::-1]; Image.fromarray(im, 'RGBA').save(os.path.join(D, 'sheet.png'), compress_level=3); Image.fromarray(im[..., :3]).save(os.path.join(D, 'sheet_rgb.jpg'), quality=92); Image.fromarray(im[..., 3]).save(os.path.join(D, 'sheet_sky.jpg'), quality=92)
print(f'LIGHT packed {D}: {sum(q[2] for q in L):,} points mended, sheet covered {cov.mean():.2f}')
