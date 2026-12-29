"""my body against itself: arm in chest, hand in hip, one hand's fingers in the other's; how deep, and when"""
import numpy as np, time, os, sys, subprocess
IN_BLENDER = 'bpy' in sys.modules or os.path.basename(sys.executable).lower().startswith('blender')
if IN_BLENDER:
    import bpy
    def njit(**k): return lambda f: f
    prange = range
else:
    from numba import njit, prange, set_num_threads
    set_num_threads(2)
@njit(parallel=True, fastmath=True, cache=True)
def winding(P, T):
    """how many times the surface goes round each point (1 inside a closed shell, 0 outside; honest about small holes)"""
    out = np.zeros(len(P))
    for i in prange(len(P)):
        s = 0.0; px, py, pz = P[i]
        for t in range(len(T)):
            ax, ay, az = T[t, 0, 0] - px, T[t, 0, 1] - py, T[t, 0, 2] - pz; bx, by, bz = T[t, 1, 0] - px, T[t, 1, 1] - py, T[t, 1, 2] - pz; cx, cy, cz = T[t, 2, 0] - px, T[t, 2, 1] - py, T[t, 2, 2] - pz
            la, lb, lc = np.sqrt(ax * ax + ay * ay + az * az), np.sqrt(bx * bx + by * by + bz * bz), np.sqrt(cx * cx + cy * cy + cz * cz)
            det = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); den = la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb
            s += 2.0 * np.arctan2(det, den)
        out[i] = s / (4 * np.pi)
    return out
@njit(parallel=True, fastmath=True, cache=True)
def depth(P, T):
    """distance from each point to the nearest triangle, and which one"""
    out = np.zeros(len(P)); who = np.zeros(len(P), np.int64)
    for i in prange(len(P)):
        best = 1e9; b_ = 0; p = P[i]
        for t in range(len(T)):
            a, b, c = T[t, 0], T[t, 1], T[t, 2]; ab0, ab1, ab2 = b[0] - a[0], b[1] - a[1], b[2] - a[2]; ac0, ac1, ac2 = c[0] - a[0], c[1] - a[1], c[2] - a[2]; ap0, ap1, ap2 = p[0] - a[0], p[1] - a[1], p[2] - a[2]
            if (ap0 * ap0 + ap1 * ap1 + ap2 * ap2) > (np.sqrt(best) + .12) ** 2 and best < 1e8: continue
            d1 = ab0 * ap0 + ab1 * ap1 + ab2 * ap2; d2 = ac0 * ap0 + ac1 * ap1 + ac2 * ap2; d00 = ab0 * ab0 + ab1 * ab1 + ab2 * ab2; d01 = ab0 * ac0 + ab1 * ac1 + ab2 * ac2; d11 = ac0 * ac0 + ac1 * ac1 + ac2 * ac2; dn = d00 * d11 - d01 * d01
            if dn < 1e-18: continue
            v = (d11 * d1 - d01 * d2) / dn; w = (d00 * d2 - d01 * d1) / dn
            if v < 0: v = 0.0
            if w < 0: w = 0.0
            if v + w > 1: q = v + w; v /= q; w /= q
            x, y, z = ap0 - v * ab0 - w * ac0, ap1 - v * ab1 - w * ac1, ap2 - v * ab2 - w * ac2; dd = x * x + y * y + z * z
            if dd < best: best = dd; b_ = t
        out[i] = np.sqrt(best); who[i] = b_
    return out, who
FING = ('Thumb', 'Index', 'Middle', 'Ring', 'Little')
def is_hand(n, s): return n.startswith(s) and (n[len(s):].startswith(FING) or n[len(s):] == 'Hand' or n[len(s):].startswith('Wrist'))
def is_fore(n, s): return n.startswith(s + 'LowerArm') or n.startswith(s + 'Forearm') or n.startswith(s + 'Elbow')
def is_leg(n, s): return n.startswith((s + 'UpperLeg', s + 'LowerLeg', s + 'Knee', s + 'Shin', s + 'Ankle', s + 'Foot', s + 'Toe'))
def is_arm(n): return any(is_hand(n, s) or is_fore(n, s) or n.startswith((s + 'UpperArm', s + 'Shoulder')) for s in ('left', 'right'))
def gather(sc, frames, path):
    """in Blender: every frame's body, written down for the check outside (Blender's own Python has no compiler)"""
    obs = [o for o in sc.objects if o.name.split('.')[0] in ('claude_body', 'claude_head')]; own = []; tris = []; n0 = 0; X = []
    for o in obs:
        nm = {g.index: g.name for g in o.vertex_groups}; own += [nm.get(max(v.groups, key=lambda g: g.weight).group, '?') if len(v.groups) else '?' for v in o.data.vertices]
        m = o.data; m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, np.int64); m.loop_triangles.foreach_get('vertices', t); tris.append(t.reshape(-1, 3) + n0); n0 += len(m.vertices)
    for f in frames:
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); out = []
        for o in obs:
            e = o.evaluated_get(dg); m = e.to_mesh(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); W = np.array(e.matrix_world, np.float32); out.append(v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]); e.to_mesh_clear()
        X.append(np.concatenate(out))
    np.savez(path, X=np.array(X, np.float32), own=np.array(own), tri=np.concatenate(tris), frames=np.array(list(frames)))
class Body:
    def __init__(self, own, tri):
        self.own = own; self.tri = tri; self.names = sorted(set(own)); self.town = own[tri[:, 0]]; idx = {n: i for i, n in enumerate(self.names)}; vi = np.array([idx[n] for n in own]); ti = np.array([idx[n] for n in self.town]); pick = lambda f: np.array([f(n) for n in self.names])
        self.V = lambda f: np.where(pick(f)[vi])[0]; self.T = lambda f: tri[pick(f)[ti]]
def check(sc, frames, limit=.003):
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'logs', f'_self_{os.getpid()}.npz'); gather(sc, frames, p); env = {k: v for k, v in os.environ.items() if not k.startswith('PYTHON')}
    r = subprocess.run(['python', os.path.abspath(__file__), p, str(limit)], capture_output=True, text=True, env=env, creationflags=0x08000000); print(r.stdout.strip() or r.stderr[-600:], flush=True); os.path.exists(p) and os.remove(p)
def look(D, limit):
    X_, frames = D['X'], [int(f) for f in D['frames']]; B = Body(D['own'], D['tri']); t0 = time.time(); worst = {}
    torso = lambda n: not is_arm(n) and n != '?'; PAIR = []
    for s, o in (('left', 'right'), ('right', 'left')):
        PAIR.append((B.V(lambda n: is_hand(n, s) or is_fore(n, s)), B.T(torso), 'my body'))
        PAIR.append((B.V(lambda n: is_hand(n, s) or is_fore(n, s)), B.T(lambda n: is_hand(n, o) or is_fore(n, o) or n.startswith(o + 'UpperArm')), f'my {o} arm'))
        PAIR.append((B.V(lambda n: n.startswith(s + 'UpperArm')), B.T(torso), 'my body'))
        PAIR.append((B.V(lambda n: is_leg(n, s)), B.T(lambda n: is_leg(n, o)), f'my {o} leg'))                      # one leg through the other (a viewer saw it before I did: nothing looked at legs)
    for x, f in zip(X_, frames):
        X = x.astype(np.float64)
        for k, (vi, tri, what) in enumerate(PAIR):
            T = X[tri]; lo, hi = T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0); p = X[vi]; m = ((p > lo) & (p < hi)).all(1)
            if not m.any(): continue
            vv = vi[m][::3]; p = X[vv]
            # only triangles of parts that come near; a part is one bone's pieces, and stays whole so that inside stays inside
            own = B.own[tri[:, 0]]; keep = np.zeros(len(tri), bool); a, b = p.min(0) - .01, p.max(0) + .01
            for n in np.unique(own):
                w = own == n; q = T[w].reshape(-1, 3)
                if (q.min(0) < b).all() and (q.max(0) > a).all(): keep |= w
            if not keep.any(): continue
            T = T[keep]; own = own[keep]; ins = winding(p, T) > .5
            if not ins.any(): continue
            d, who = depth(p[ins], T)
            for q, dd, h in zip(vv[ins], d, who):
                if dd < limit: continue
                key = (str(B.own[q]), str(own[h]), what); w = worst.setdefault(key, {}); w[f] = max(w.get(f, 0), dd)
    R = []
    for (a, b, what), w in worst.items():
        f = max(w, key=w.get); lo = min(w.values()) if len(w) == len(frames) else 0.0
        if a.endswith('UpperArm') or 'UpperArm' in a:                                             # the shoulder joint sits in the chest by design: only what is more than that
            if w[f] - lo < .008: continue
        R.append((w[f], a, b, what, f, len(w)))
    R.sort(reverse=True)
    for d, a, b, what, f, n in R[:int(os.environ.get('SELF_TOP', '14'))]: print(f'NOTE self {1000 * d:.0f} mm: my {a} in {what} ({b}) at frame {f} ({(f - 1) / 24:.2f} s), in {n} of {len(frames)} frames')
    print('NOTE self done', len(R), 'places,', len(frames), 'frames,', round(time.time() - t0), 's')
if __name__ == '__main__' and not IN_BLENDER: look(np.load(sys.argv[1]), float(sys.argv[2]))
