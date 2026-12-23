"""reliefs.py: the height maps feel.py lays my fingertips on, made from the real things (only to be made again when one of them changes)
   quick.sh tC2_dump.py shelf <a.npz> books_covers books_leaves card_2 card_5 shelf_case ;  python reliefs.py shelf <a.npz>   -> shelf_relief.npz  (how far the backs stand out, seen square on, 1 mm)
   quick.sh tC2_dump.py book <b.npz> book_149                                            ;  python reliefs.py page <b.npz>    -> page_relief.npz   (the open book from above, its own frame, .5 mm)
   quick.sh tC15_paper.py <c.npz>                                                        ;  python reliefs.py news <c.npz>    -> news_relief.npz   (the newspaper's front and back, its own frame, 1 mm)"""
import os, sys, numpy as np, numba as nb
H_ = os.path.dirname(os.path.abspath(__file__))
@nb.njit
def lay(A, B, C, T, Z):
    """triangles (A across, B down, in cells; C height) into Z, the highest wins"""
    H, W = Z.shape
    for i in range(len(T)):
        a, b, c = T[i]; ax, ay, bx, by, cx, cy = A[a], B[a], A[b], B[b], A[c], B[c]; ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(ar) < 1e-9: continue
        for y in range(max(0, int(min(ay, by, cy))), min(H - 1, int(max(ay, by, cy)) + 1) + 1):
            for x in range(max(0, int(min(ax, bx, cx))), min(W - 1, int(max(ax, bx, cx)) + 1) + 1):
                w0 = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / ar; w1 = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / ar; w2 = 1 - w0 - w1
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                h = w0 * C[a] + w1 * C[b] + w2 * C[c]
                if h > Z[y, x]: Z[y, x] = h
if __name__ == '__main__':
    D = np.load(sys.argv[2]); k = sys.argv[1]; names = sorted({q.split('|')[0] for q in D.files if '|' in q})
    if k == 'shelf':
        y0, y1, z0, z1, s = -1.10, .30, 1.26, 1.60, .0005; Z = np.full((int(round((z1 - z0) / s)), int(round((y1 - y0) / s))), -2.75, np.float32)
        for n in names: V = D[n + '|v'].astype(np.float64); lay((V[:, 1] - y0) / s, (z1 - V[:, 2]) / s, V[:, 0], D[n + '|t'], Z)
        h, w = Z.shape; X = Z[:h // 2 * 2, :w // 2 * 2].reshape(h // 2, 2, w // 2, 2).max((1, 3)); np.savez_compressed(os.path.join(H_, 'shelf_relief.npz'), X=X, y0=y0, z1=z1, s=.001)
    elif k == 'page':
        n = 'book_149'; I = np.linalg.inv(D[n + '|M']); V = D[n + '|v'] @ I[:3, :3].T + I[:3, 3]; x0, y0, s = -.19, -.165, .0005; Z = np.zeros((560, 760), np.float32); lay((V[:, 0] - x0) / s, (V[:, 1] - y0) / s, V[:, 2], D[n + '|t'], Z); np.savez_compressed(os.path.join(H_, 'page_relief.npz'), H=Z, x0=x0, y0=y0, s=s)
    else:
        V = D['v'].astype(np.float64); x0, y0, s = -.195, -.155, .001; T_, B_ = (np.full((310, 390), -9., np.float32) for _ in range(2)); lay((V[:, 0] - x0) / s, (V[:, 1] - y0) / s, V[:, 2], D['t'], T_); lay((V[:, 0] - x0) / s, (V[:, 1] - y0) / s, -V[:, 2], D['t'], B_); np.savez_compressed(os.path.join(H_, 'news_relief.npz'), top=T_, back=-B_, x0=x0, y0=y0, s=s)
    print('done', k)
