"""heel.py: the knitting over the ball of the thumb. Where the thumb is drawn across the hand, its joint stood out as a bare knob with a notch before it; wool spans such a place. The cage round the joint is let go and drawn
smooth between its firm surroundings, frame by frame; how much follows from how sharp it was"""
import numpy as np
from scipy.sparse import coo_matrix, diags
def spanner(X0, T, centre, inner=24., outer=52., its=70, keep=None):
    """X0: the knitting at rest (mm), T its triangles, centre: the joint (mm) -> fn(X (n, 3)) -> X smoothed there"""
    n = len(X0); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A.data[:] = 1.; d = np.asarray(A.sum(1)).ravel(); L = diags(1 / np.maximum(d, 1)) @ A; r = np.linalg.norm(X0 - centre, axis=1); w = np.clip((outer - r) / (outer - inner), 0, 1); w = w * w * (3 - 2 * w)
    if keep is not None: w = w * keep
    q = np.where(w > 0)[0]; Lq = L[q]; wq = w[q][:, None]
    def go(X):
        Y = X.copy(); a = Y[q].copy()
        for i in range(its):                                                                     # a membrane, then pushed out again a little: smooth, but not hollow
            D = Lq @ Y - Y[q]; Y[q] += .62 * wq * D
            if i % 2: D = Lq @ Y - Y[q]; Y[q] -= .50 * wq * D
        return Y
    go.w = w; return go
