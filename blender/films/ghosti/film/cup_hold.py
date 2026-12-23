"""designs of the hold (film/warm.py) on my real body at the stations of the cup's way: for each the best stance of my trunk, turn of the cup and swing of the elbows (film/cup_reach.py's arm), what is missed, and flat pictures.
  DES='[{"n":"a","L":{..},"R":{..}}]' cup_hold.py [stations]  -> looks/flat/hold_<n>_<station>.npz"""
import os, sys, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
keep_ = sys.argv; import cup_reach as T
from cup_reach import *
import warm
from flat import flat_export
a.calm = False; t0 = time.time(); ST = json.loads(os.environ.get('ST', 'null')) or dict(taken=[.01, -.31, .80], face=[.01, -.38, .99], speak=[.03, -.365, .925], out=[.07, -.375, .905], chest=[.0, -.225, .845]); pick = argv or ['face']; cam = Cam(S.sc, (.37, -.40, 1.18), (X + .055, -.215, 1.05), 34, None, breath=0).key(18, 22, 'c'); S.sc.camera = cam
CAP = float(os.environ.get('CAP', '8')); TRK = [(y, l, p) for y in (-10, -5, 0, 5) for l in (0,) for p in (3, 8, 13)]; TZ_ = np.arange(-60, 61, 5); PSI = np.arange(-90, 91, 6) * D2R
def fit(h, c, home=(0, 0, 7), rz0=0.):
    """the best (room, trunk, turn, swivels) for both hands at a place of the cup"""
    best = None; q = {}
    for s in h: (p, n, d), _ = h[s]; turn = a._turn(s, Vector(n), Vector(d)); q[s] = (np.array(Vector(p) - turn @ a.hm[s].palm_centre), np.array(turn))
    Z = aa(np.array([0, 0, 1.]), TZ_ * D2R)
    for t in TRK:
        r = rec_of(dict(yaw=t[0], lean=t[1], pitch=t[2]), {}); G_ = {}
        for s in q: AR[s].stand(r); G_[s] = AR[s].room(rot(Z, q[s][0]) + np.array([X + c[0], c[1], c[2]]), mul(Z, np.broadcast_to(q[s][1], Z.shape)), PSI, True)[0] - .02 * np.abs(PSI * R2D)
        m = np.minimum(*[G_[s].max(-1) for s in q]); w = np.minimum(m, CAP) - .05 * np.abs(TZ_ - rz0) - .10 * (abs(t[0] - home[0]) + abs(t[1] - home[1]) + .6 * abs(t[2] - home[2])); i = int(np.argmax(w))
        if best is None or w[i] > best[0]: best = (float(w[i]), round(float(m[i]), 1), t, int(TZ_[i]), {s: round(float(PSI[G_[s][i].argmax()] * R2D)) for s in q})
    return best
if __name__ == '__main__':
    for D in json.loads(os.environ['DES']):
        h, rep = warm.hold(a, V, D['L'], D['R'], D.get('first', 'left'))
        for st in pick:
            c = ST[st]; b = fit(h, c); print('STILL', D['n'], st, 'room', b[1], 'trunk yaw lean pitch', b[2], 'cup turned', b[3], 'elbows', b[4]); M = TR(X + c[0], c[1], c[2], rz=b[3]); K = lambda f, M=M: M; P = warm.places(K, h)
            for s in P: a.handp[s].v0, a.curls[s].v0 = P[s]; a.handp[s].keys = []; a.swivel[s].v0 = b[4][s] * (1 if s == 'left' else -1)
            a.spine.v0 = dict(yaw=b[2][0], lean=b[2][1], pitch=b[2][2]); a.look(1, lambda q, M=M: M.to_translation() + Vector((0, 0, .07))); r = a.bake(20, 21, name='h', pre=30, verbose=False); key_matrix(bpy.data.objects['cup_root'], K, 19, 22); print('STILL', D['n'], st, 'miss mm', r['hand_miss_mm'], 'deg', r['hand_turn_miss_deg'], round(time.time() - t0, 1), 's'); flat_export(S.sc, [21], os.path.join(G, 'looks', 'flat', f'hold_{D["n"]}_{st}.npz'))
