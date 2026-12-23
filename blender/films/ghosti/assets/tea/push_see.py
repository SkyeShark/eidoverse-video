"""push_see.py <out.jpg> <cols> <frames...>: looks at the last simulation again without running it"""
import os, sys
import numpy as np
A = sys.argv[1:]; sys.argv = sys.argv[:1]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import push as P
D = np.load(os.path.join(P.HERE, 'tmp', 'push_raw.npz')); kw = {}
if '--full' in A: A.remove('--full'); kw = dict(box=(0, 0, 1920, 1080), sc=.5)
if '--close' in A: i = A.index('--close'); kw = dict(box=tuple(int(q) for q in A[i + 1].split(',')), sc=float(A[i + 2])); del A[i:i + 3]
P.sheet([int(a) for a in A[2:]], D['X'], D['ST'], D['AL'], A[0], cols=int(A[1]), **kw); X, ST = D['X'], D['ST']; x = X[-1]; on = (x[:, 2] > P.WOOD - .004) & (x[:, 0] < P.XE + .01); print('left on the seat at the end', int(on.sum()), 'never touched', int((on & (ST[-1] == 0)).sum()))
h, a, b = np.histogram2d(x[on, 0], x[on, 1], bins=[np.arange(-.12, .80, .06), np.arange(-.24, .25, .06)]); print('by place (x down, y across)'); [print(f'{q:5.2f}', ' '.join(f'{int(v):4d}' for v in row)) for q, row in zip(a, h)]
