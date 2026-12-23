"""THE COLLAR GIVES WAY TO THE HAT. When the guest turns to look at me, the hat's ribbed edge sweeps through the blanket's collar: cloth would be pushed aside. Every point of the collar that would
end up inside the hat's brim is put on its outside, a yarn's thickness away; the rest of the blanket is not touched"""
import bpy, numpy as np
def give_way(sc, z0=1.015, z1=1.055, off=.012, soft=None):
    """soft=(f0, f1): also looks through the shot where neighbours are pushed to different sides of the brim (the cloth tore open there and the dark hat showed through), and lets that patch settle: it is
    relaxed as a whole and then put outside the hat once more. Done at the preparation; the call at the drawing finds it and leaves it"""
    b, t = sc.objects.get('guest_blanket'), sc.objects.get('guest_hat_brim_inside')
    if b is None or t is None or b.modifiers.get('round the hat'): return None
    n = len(b.data.vertices); co = np.empty(n * 3); b.data.vertices.foreach_get('co', co); W = np.array(b.matrix_world); z = (co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3])[:, 2]; w = np.clip((z - z0) / (z1 - z0), 0, 1); w = w * w * (3 - 2 * w); g = b.vertex_groups.new(name='collar')
    for k in range(1, 11): i = np.nonzero(np.round(w * 10).astype(int) == k)[0]; (g.add(i.tolist(), k / 10, 'REPLACE') if len(i) else None)
    m = b.modifiers.new('round the hat', 'SHRINKWRAP'); m.target = t; m.wrap_method = 'NEAREST_SURFACEPOINT'; m.wrap_mode = 'OUTSIDE'; m.offset = off; m.vertex_group = 'collar'
    if soft:
        q_ = bpy.data.scenes.new('collar_alone'); seen = set()                                          # a quiet scene with nothing in it but these two and what carries them: the hill is not worked out for every frame
        for o in (b, t):
            while o and o.name not in seen: seen.add(o.name); q_.collection.objects.link(o); o = o.parent
        def pts(f): q_.frame_set(f); e = b.evaluated_get(q_.view_layers[0].depsgraph); me = e.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); return v.reshape(-1, 3)
        F = list(range(soft[0], soft[1] + 1, 18)); m.show_viewport = False; A = [pts(f) for f in F]; m.show_viewport = True; hit = np.zeros(n)
        for f, a in zip(F, A): hit = np.maximum(hit, (np.linalg.norm(pts(f) - a, axis=1) > .0008) * 1.0)
        E = np.empty(len(b.data.edges) * 2, np.int32); b.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); q = hit.copy()
        for _ in range(9): r = q.copy(); np.maximum.at(r, E[:, 0], q[E[:, 1]] - .11); np.maximum.at(r, E[:, 1], q[E[:, 0]] - .11); q = r                                     # and what lies round it, less and less
        g2 = b.vertex_groups.new(name='torn')
        for k in range(1, 11): i = np.nonzero(np.round(np.clip(q, 0, 1) * 10).astype(int) == k)[0]; (g2.add(i.tolist(), k / 10, 'REPLACE') if len(i) else None)
        s1 = b.modifiers.new('settle', 'SMOOTH'); s1.factor = .5; s1.iterations = 34; s1.vertex_group = 'torn'; m2 = b.modifiers.new('round the hat again', 'SHRINKWRAP'); m2.target = t; m2.wrap_method = 'NEAREST_SURFACEPOINT'; m2.wrap_mode = 'OUTSIDE'; m2.offset = off * .75; m2.vertex_group = 'collar'; s2 = b.modifiers.new('settle again', 'SMOOTH'); s2.factor = .5; s2.iterations = 5; s2.vertex_group = 'torn'
        L = lambda v: np.linalg.norm(v[E[:, 0]] - v[E[:, 1]], axis=1); print('NOTE the collar gives way at', int(hit.sum()), 'points; edges torn long, frame by frame:', [int((L(pts(f)) > 2.5 * L(a) + .001).sum()) for f, a in zip(F[::3], A[::3])], flush=True); bpy.data.scenes.remove(q_)
    return int((w > 0).sum())
def below_shoulders(V, B, E, eye, x0=.02, x1=.70, zmin=.80, gap=.010):
    """V: the blanket in one pose of the sip, B: as it hangs at rest, E its edges, eye: the camera (all in the world). While the guest drinks, the front edges ride up on the raised arms and stood out over the shoulders like
    two small ears. Whatever lies in front of the shoulders' ridge and would show above it from the camera is lowered to just below that line of sight, and its neighbours with it, less and less"""
    X = np.arange(x0, x1 + .0001, .006); back = B[:, 1] > .02; rz, ry = np.full(len(X), -9.0), np.zeros(len(X)); sl = (eye[2] - V[:, 2]) / np.maximum(eye[1] - V[:, 1], .5)                  # seen from the camera: how high each point stands on a plane through y = 0
    seen = V[:, 2] - V[:, 1] * sl
    for i, x in enumerate(X):
        k = np.nonzero(back & (np.abs(V[:, 0] - x) < .007) & (V[:, 1] > .02))[0]
        if len(k): j = k[seen[k].argmax()]; rz[i] = seen[j]; ry[i] = V[j, 1]
    ok = rz > -8; rz = np.interp(X, X[ok], rz[ok]); rz = np.convolve(np.pad(rz, 3, mode='edge'), np.ones(7) / 7, 'valid'); lim = np.interp(V[:, 0], X, rz) - gap; ridge = np.interp(V[:, 0], X, ry); front = (V[:, 1] < ridge - .012) & (V[:, 2] > zmin) & (V[:, 0] > x0) & (V[:, 0] < x1) & (V[:, 2] < 1.115); d = np.where(front, np.minimum(lim - seen, 0), 0); most = d.copy(); n = np.bincount(E.ravel(), minlength=len(V)).astype(float)
    for _ in range(60): a = np.bincount(E[:, 0], d[E[:, 1]], minlength=len(V)) + np.bincount(E[:, 1], d[E[:, 0]], minlength=len(V)); d = np.where(V[:, 1] < ridge - .004, np.minimum(most, a / np.maximum(n, 1)), 0)
    return d
def quiet_front(sc, keys=('sip_1', 'sip_2', 'sip_3'), eye=(0.0, 3.46, 1.37)):
    """the poses of the sip in the blanket's own shape keys, put right with below_shoulders (eye: where the camera of `sun` is while the guest drinks)"""
    b = sc.objects.get('guest_blanket')
    if b is None or not b.data.shape_keys or b.data.get('quiet front'): return
    KB = b.data.shape_keys.key_blocks; n = len(b.data.vertices); M = np.array(b.matrix_world); g = lambda k: (lambda q: (k.data.foreach_get('co', q), q.reshape(-1, 3))[1])(np.empty(n * 3)); w = lambda v: v @ M[:3, :3].T + M[:3, 3]; E = np.empty(len(b.data.edges) * 2, np.int32); b.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); rest = w(g(KB[0])); eye = np.array(eye); b.data['quiet front'] = 1
    for k in keys: v = g(KB[k]); d = below_shoulders(w(v), rest, E, eye); v[:, 2] += d / M[2, 2]; KB[k].data.foreach_set('co', v.ravel()); print('NOTE blanket, pose', k, int((d < -.001).sum()), 'points of its front lowered, up to', round(float(-d.min()) * 1000), 'mm', flush=True)
