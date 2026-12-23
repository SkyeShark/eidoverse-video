"""python simulate.py 1|2 [n] [sub]  the cloth of a scene -> sim/s1.npz / s2.npz (positions and speeds at every frame, the core and the face at every frame)
    OUT=<file>: another place for the result. BASE=<file of an earlier run> FROM=<frame>: goes on from that frame"""
import os, sys, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cloth as C, moves as M
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THICK = {1: .0021, 2: 0.}                                                                  # the toy stage: two layers of cloth never come nearer than their thickness (hem on hem: 2.1 mm) and never get past each other; the last shot is as it was simulated on 12-22
def drape(n, sub, thick):
    f = os.path.join(ROOT, 'sim', f'drape_{n}_{sub}' + (f'_{int(thick * 1e4)}' if thick else '') + '.npz')
    h = C.Hankie(n=n, side=.132, turn=45, seed=11, sub=sub); h.thick = thick; src = os.path.getmtime(C.__file__)
    if os.path.exists(f) and os.path.getmtime(f) > src: d = np.load(f); h.X, h.V, h.Q, h.G = d['X'], d['V'], d['Q'], d['G']; h.An = h.Q[h.hand].copy()
    else: h.drape(frames=44); np.savez(f, X=h.X, V=h.V, Q=h.Q, G=h.G)
    return h
def simulate(scene, n=101, sub=60, out=None, pre=10):
    t0 = time.time(); sub = max(sub, 100) if scene == 1 else sub; h = drape(n, sub, THICK[scene]); p = M.scene1() if scene == 1 else M.scene2(); a, b = (68.0, 76.0) if scene == 1 else (255.75, 265.0)
    if scene == 1: ob = M.seat_planes()
    f0, f1 = int(round(1 + 24 * a)), int(round(1 + 24 * b)); P0 = p.core([a])[0][0]
    h.X = C.from_core(C.to_core(h.X, C.rest()), P0); h.zf = 0.0 if scene == 1 else -1.0; XS = np.zeros((f1 - f0 + 1, n * n, 3), np.float32); PS = np.zeros((f1 - f0 + 1, C.NP)); FS = np.zeros((f1 - f0 + 1, 7)); T = np.arange(f0, f1 + 1); s2 = [np.array([(0, 0, 1, 0), (0, 0, -1, .045), (1, 0, 0, .75), (-1, 0, 0, .75), (0, 1, 0, .2), (0, -1, 0, .2)], float)]
    if scene == 1: gx, gy = np.arange(-.34, .341, .01), np.arange(-.30, .301, .01); A, B = np.meshgrid(gx, gy, indexing='ij'); h.hf = (M.table(A * 1000, B * 1000) * .001, gx[0], gy[0], .01)                       # the real table, plank by plank
    if scene == 2:                                                                                             # the beam, the seat 38 mm below it and the seat's end, the letter g, the star
        gx, gy = np.arange(-.748, .04, .004), np.arange(-.19, .17, .004); A, B = np.meshgrid(gx, gy, indexing='ij'); h.hf = (M.seat_z(A, B), gx[0], gy[0], .004); low = M.TOP - M.LIFT
        s2 = [M.beam_planes(), np.array([(0, 0, 1, low), (0, 0, -1, -(low - .040)), (1, 0, 0, .75), (-1, 0, 0, .7488), (0, 1, 0, .19), (0, -1, 0, .19)], float)]
        c = np.array([M.STAR * .001, 0, M.TOP + .0215]); star = np.array([(0, 1, 0, M.ROW * .001 + .0021), (0, -1, 0, -M.ROW * .001 + .0021)] + [(np.cos(a), 0, np.sin(a), np.cos(a) * c[0] + np.sin(a) * c[2] + .0210) for a in np.radians(np.arange(6) * 60 + 30)]); gee = np.array([(-1, 0, 0, -(M.XG * .001 - .0005)), (1, 0, 0, M.XG * .001 + .060), (0, 1, 0, M.ROW * .001 + .0102), (0, -1, 0, -M.ROW * .001 + .0102), (0, 0, 1, M.TOP + .063)])
        S = C.rest((M.SIT * .001, M.GROW * .001, M.TOP)); S[31] = 5.5; S[19] = 1; S[33] = 45; h.X = C.from_core(C.to_core(h.X, P0), S); h.obstacles(s2)                          # it sits down on the beam once, and remembers that: what is wider than the beam hangs over its edges
        for _ in range(46): h.go(np.repeat(S[None], sub + 1, 0)); h.V *= .9
        h.Q = C.to_core(h.X, S); h.An = h.Q[h.hand].copy(); np.savez(os.path.join(ROOT, 'sim', 'sit.npz'), X=h.X, P=S, n=n); h.X = C.from_core(h.Q, P0); h.V[:] = 0
    for _ in range(pre): h.go(np.repeat(P0[None], sub + 1, 0)); h.V *= .8
    VS = np.zeros_like(XS); k0 = 0
    if os.environ.get('FROM'):                                                                                  # go on from a frame of an earlier run
        B = np.load(os.environ['BASE']); k0 = int(os.environ['FROM']) - f0; XS[:k0 + 1] = B['X'][:k0 + 1]; VS[:k0 + 1] = B['V'][:k0 + 1]; PS[:k0 + 1] = B['P'][:k0 + 1]; FS[:k0 + 1] = B['F'][:k0 + 1]; h.X = B['X'][k0].astype(float); h.V = B['V'][k0].astype(float)
    for k, f in enumerate(T):
        if k and k <= k0: continue
        if k:
            if scene == 1: h.obstacles(ob if (f - 1) / 24 > 72.55 else [])
            else: h.obstacles(s2 + [gee] + ([star] if (f - 1) / 24 > 261.9 else []))
            sb = sub * 2 if scene == 1 and 72.95 < (f - 1) / 24 < 73.70 else sub; h.go(p.core((f - 2 + np.arange(sb + 1) / sb) / 24)[0], sb)                                # (it is flung from ridge to ridge: half the step there)
        c, q = p.core([(f - 1) / 24]); XS[k], PS[k], FS[k] = h.X, c[0], q[0]; VS[k] = h.V
        if not np.isfinite(h.X).all(): print('BLEW UP at', (f - 1) / 24); XS = XS[:k]; T = T[:k]; PS = PS[:k]; FS = FS[:k]; break
    out = out or os.environ.get('OUT') or os.path.join(ROOT, 'sim', f's{scene}.npz'); np.savez(out, X=XS, V=VS, P=PS, F=FS, frames=T, n=n, side=h.side, U=h.U); print('scene', scene, len(T), 'frames', round(time.time() - t0, 1), 's ->', out); return out
if __name__ == '__main__':
    a = [int(q) for q in sys.argv[1:]]; simulate(a[0], *(a[1:]))
