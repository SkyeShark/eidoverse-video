"""python export.py 1|2: everything Blender needs, computed here (its python has no scipy or shapely): sim/x1.npz, sim/x2.npz"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cloth as C, moves as M
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ghost(p): return lambda t: (lambda P: np.array([P[0], P[1], P[2] + .036]) + (P[3:12].reshape(3, 3) @ [0, 0, 0]))(p.core([t])[0][0])
def pack(D, name, part):
    V, N, F, UV, Ms = part.get(); names = list(dict.fromkeys(Ms)); F = F.copy(); gn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g2 = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 0]]); w = ((gn + g2) * N[F].mean(1)).sum(1) < 0; F[w] = np.where((F[w][:, 2] == F[w][:, 3])[:, None], F[w][:, [0, 2, 1, 1]], F[w][:, ::-1])          # every face looks the way its normals say
    m = np.array(Ms); UV = UV.copy()
    for q in names:                                                                                            # a window's glass has its own square of picture
        if q.startswith('glass'): i = np.unique(F[m == q]); a = UV[i].min(0); UV[i] = (UV[i] - a) / (UV[i].max(0) - a + 1e-9)
    if w.any(): print('  turned', name, int(w.sum()), 'of', len(w))
    D[f'part|{name}|V'], D[f'part|{name}|N'], D[f'part|{name}|F'], D[f'part|{name}|UV'], D[f'part|{name}|M'], D[f'part|{name}|names'] = V.astype(np.float32), N.astype(np.float32), F.astype(np.int32), UV.astype(np.float32), np.array([names.index(q) for q in Ms], np.int32), np.array(names)
def cam_tracks(D, shots, g):
    D['cams'] = np.array([s.name for s in shots])
    for s in shots: fr = np.arange(s.f0, s.f1 + 1); T = (fr - 1) / 24; D[f'cam|{s.name}|f'] = fr; D[f'cam|{s.name}|pos'] = np.array([s.pos(t) for t in T]); D[f'cam|{s.name}|at'] = np.array([s.at(t) for t in T]); D[f'cam|{s.name}|focus'] = np.array([s.focus(t, g) for t in T]); D[f'cam|{s.name}|lens'] = np.array([getattr(s, 'lens', lambda t: s.l)(t) for t in T]); D[f'cam|{s.name}|fstop'] = s.n
def one():
    import machine as K, machine_mesh as MM, cams
    D = {}; [pack(D, k, p) for k, p in MM.parts().items()]; ks = np.arange(545, 609); ts = ks / 8; D['t'] = ts; D['frames'] = 1 + 3 * ks; poses = [K.pose(t) for t in ts]
    for n in poses[0]: D[f'pose|{n}'] = np.array([p[n][0] for p in poses]); D[f'shown|{n}'] = np.array([p[n][1] for p in poses])
    D['lamp'] = np.array([K.lamp(t) for t in ts]); D['windows'] = np.array([K.windows(t) for t in ts]); p = M.scene1(); g = ghost(p); D['ghost'] = np.array([g(t) for t in ts]); D['XC'] = K.XC; cam_tracks(D, cams.SHOTS, g); np.savez(os.path.join(ROOT, 'sim', 'x1.npz'), **D); print('exported scene 1:', len(D), 'arrays')
def glint(D, W=1920):
    """how bright the painted point of light in the eyes is: less, the faster the eyes cross the picture (it would be drawn out into a line); it comes back slowly when the ghost rests, and there is none in an eye that closes"""
    import pre; from scipy.ndimage import gaussian_filter1d, minimum_filter1d; q = np.load(os.path.join(ROOT, 'sim', 'g2.npz')); e = np.unique(q['F'][q['M'] == 5]); fr = q['frames']; V = q['V'][:, e].astype(float); V = np.stack([V[:, :len(e) // 2].mean(1), V[:, len(e) // 2:].mean(1)], 1); at = {int(f): k for k, f in enumerate(D['cam|cam_title|f'])}; P = []
    for f, v in zip(fr, V): k = at[int(f)]; m = pre.look(D['cam|cam_title|pos'][k], D['cam|cam_title|at'][k]); p = v @ m[:3, :3].T + m[:3, 3]; P.append(D['cam|cam_title|lens'][k] / 36 * W * p[:, :2] / -p[:, 2:])
    P = np.array(P); d = np.linalg.norm(np.diff(P, axis=0), axis=2).max(1); v = np.maximum(np.r_[d[:1], d], np.r_[d, d[-1:]]); u = np.clip((v - 8) / 18, 0, 1); a = 1 - u * u * (3 - 2 * u); a = gaussian_filter1d(minimum_filter1d(a, 3), 1.2); bl = M.scene2().core((fr - 1) / 24)[1][:, 2]; D['glint|f'] = fr; D['glint|v'] = np.minimum(a, np.clip(1 - 2.2 * bl, 0, 1))
def two():
    import title_mesh as TM
    D = {}; TM.export(D, pack); p = M.scene2(); g = ghost(p); cam_tracks(D, TM.shots(), g); glint(D); np.savez(os.path.join(ROOT, 'sim', 'x2.npz'), **D); print('exported scene 2:', len(D), 'arrays')
if __name__ == '__main__': (one if sys.argv[1] == '1' else two)()
