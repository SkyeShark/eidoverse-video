"""planted.py: measures every finished tree against the rock itself: all points of its crown and wood above the ground are put into the volume of rock.py. -> how many trees have boughs in the rock, how deep; how far each foot is from the ground"""
import sys; FILE = sys.argv[1] if len(sys.argv) > 1 else None; sys.argv = ['rock.py', 'film']
import os, numpy as np, cupy as cp, rock
D = np.load(FILE or os.path.join(rock.OUT, 'plants.npz')); names = D['names'].tolist(); D = {k: D[k] for k in ('kind', 'at', 'size', 'turn', 'zone')}
if FILE:      # the trees of the far shore and the far ridges stand on meshes of their own (far.py), not on this rock: they are known by their places
    from scipy.spatial import cKDTree; far = cKDTree(np.load(os.path.join(rock.OUT, 'far.npz'))['trees'][:, :2]).query(D['at'][:, :2])[0] < .02; print('left out, standing on the far meshes:', int(far.sum())); D = {k: v[~far] for k, v in D.items()}
T = os.path.join(rock.HERE, '..', '..', 'trees', 'data'); mesh = {}; rows = []
for k in range(8): d = np.load(os.path.join(T, f'tree_{names[k]}_2.npz')); mesh[k] = np.concatenate([d['l_V'][::3], d['b_V'][d['b_V'][:, 2] > 1.1][::2]])
for k, p, s, t, z in zip(D['kind'], D['at'], D['size'], D['turn'], D['zone']):
    if k > 7: continue
    v = mesh[k] * s; c, w = np.cos(t), np.sin(t); W = np.stack([v[:, 0] * c - v[:, 1] * w, v[:, 0] * w + v[:, 1] * c, v[:, 2]], 1) + p - np.array([0, 0, 0. if FILE else .1]); f = cp.asnumpy(rock.pts(cp.asarray(np.vstack([W, p - [0, 0, .15], p + [0, 0, .5]]).astype('f4')), .36)[:, 0]); g = f[:-2]; rows.append((k, z, (g > .12).mean(), g.max(), f[-2], f[-1], *p))
r = np.array(rows); print(f'{len(r)} trees; points in rock: mean {r[:, 2].mean() * 100:.2f} %, worst tree {r[:, 2].max() * 100:.1f} %; deepest bough: median {np.median(r[:, 3]):.2f} m, 95 % of the trees under {np.percentile(r[:, 3], 95):.2f} m, worst {r[:, 3].max():.2f} m; feet that stand in the ground: {(r[:, 4] > -.05).mean() * 100:.1f} %, worst gap {-r[:, 4].min():.2f} m')
for z in (0, 1) if FILE else (1, 2, 3, 4, 7): q = r[r[:, 1] == z]; len(q) and print({0: 'impostors', 1: 'near'}[z] if FILE else f'zone {z}', len(q), 'trees, points in rock', round(float(q[:, 2].mean() * 100), 2), '%, deepest', round(float(q[:, 3].max()), 2), 'm, foot gap worst', round(float(-q[:, 4].min()), 2))
bad = r[(r[:, 3] > 1.2) | (r[:, 4] < -.3)]; print('worst ones:', len(bad)); [print('  ', names[int(b[0])], 'deepest', round(float(b[3]), 2), 'foot gap', round(float(-b[4]), 2), 'at', np.round(b[6:9], 1).tolist()) for b in bad[np.argsort(-np.maximum(bad[:, 3], -bad[:, 4]))][:10]]
