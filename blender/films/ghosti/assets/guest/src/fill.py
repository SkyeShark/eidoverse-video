"""fill.py: hands cannot reach into a cup's hollow or a pot's belly: the cavities of the distance grids are filled -> data/prop_cup.npz, prop_pot.npz (key 'D')"""
import numpy as np, os
from scipy import ndimage as nd
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for n in ('cup', 'pot'):
    q = dict(np.load(f'{G}/data/prop_{n}.npz')); D, lo, h = q.get('D0', q['D']), q['lo'], float(q['h']); I = np.indices(D.shape).reshape(3, -1).T * h + lo; r = np.hypot(I[:, 0], I[:, 1]).reshape(D.shape); z = I[:, 2].reshape(D.shape)
    if n == 'cup':
        V = q['V']; vr = np.hypot(V[:, 0], V[:, 1]); zs = np.linspace(0, V[:, 2].max(), 40); ro = np.array([vr[np.abs(V[:, 2] - a) < .002].max() for a in zs]); S = np.maximum(np.maximum(r - np.interp(z, zs, ro), -z), z - V[:, 2].max()); E = np.where(S < 0, np.minimum(D, S), D)
    else:
        free = D > .0065; lab, k = nd.label(free); out = lab == lab[0, 0, 0]; near = nd.distance_transform_edt(~out) * h; E = np.where((near > .0095) & (D > -.004), -.004 - np.minimum(near - .0095, .02), D); body = (r < .055) & (z > .006) & (z < .080); E = np.where(body, np.minimum(E, -.004), E)
    print(n, 'filled', int(((E < 0) & (D > 0)).sum()), 'cells'); q['D0'] = D; q['D'] = E.astype(np.float32); np.savez_compressed(f'{G}/data/prop_{n}.npz', **q)
