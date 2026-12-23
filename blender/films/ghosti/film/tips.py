"""ROUND FINGERTIPS for the pictures that come very close. My finger shells are a few hundred triangles each: shaded round, but with a cut outline. Here every triangle becomes a curved patch through its
own three corners, bent the way its corner normals say (so shading and outline agree at last), laid over the old facets as a second skin a hair thicker. In the scene only; the model's file is never touched.
    round_tips(S, 'left', level=5)   after the bake; the new object is called claude_head_tips_<side> and hangs on the same bones, with the same material"""
import bpy, numpy as np
from mathutils import Matrix
FINGERS = ('Index', 'Middle', 'Ring', 'Little'); ALL = tuple(f + l for f in FINGERS for l in ('Proximal', 'Intermediate', 'Distal')) + ('ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal')
def patches(P, N, U, straight, n, out):
    """P, N (t, 3, 3), U (t, 3, 2): corners, their normals, their uv; straight (t, 3): the edge from corner i to the next stays a straight line (a sharp or an open edge); n pieces a side -> points, normals, uvs (t, m, .), triangles (k, 3)"""
    nx = (1, 2, 0); w = lambda i, j: np.einsum('tk,tk->t', P[:, j] - P[:, i], N[:, i]); C = {}
    for i in range(3):
        j = nx[i]; s = straight[:, i, None]; a = (2 * P[:, i] + P[:, j]) / 3; b = (2 * P[:, j] + P[:, i]) / 3; C[i, 0] = np.where(s, a, a - w(i, j)[:, None] * N[:, i] / 3); C[i, 1] = np.where(s, b, b - w(j, i)[:, None] * N[:, j] / 3)
    E = sum(C.values()) / 6; V = P.mean(1); M = E + (E - V) / 2; B = np.array([(i / n, j / n, (n - i - j) / n) for i in range(n + 1) for j in range(n + 1 - i)]); u, v, k = B[:, 0], B[:, 1], B[:, 2]      # weights of corner 0, 1, 2
    t = lambda x, q: x[:, None, :] * q[None, :, None]; X = t(P[:, 0], u ** 3) + t(P[:, 1], v ** 3) + t(P[:, 2], k ** 3) + t(C[0, 0], 3 * u * u * v) + t(C[0, 1], 3 * u * v * v) + t(C[1, 0], 3 * v * v * k) + t(C[1, 1], 3 * v * k * k) + t(C[2, 0], 3 * k * k * u) + t(C[2, 1], 3 * k * u * u) + t(M, 6 * u * v * k)
    Q = t(N[:, 0], u) + t(N[:, 1], v) + t(N[:, 2], k); Q /= np.linalg.norm(Q, axis=2, keepdims=True) + 1e-12; W = t(U[:, 0], u) + t(U[:, 1], v) + t(U[:, 2], k); idx = {}; c = 0
    for i in range(n + 1):
        for j in range(n + 1 - i): idx[i, j] = c; c += 1
    F = [(idx[i, j], idx[i + 1, j], idx[i, j + 1]) for i in range(n) for j in range(n - i)] + [(idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]) for i in range(n - 1) for j in range(n - 1 - i)]; F = np.array(F); a, b, d = B[F[0]] ; flip = np.linalg.det(np.array([a, b, d])) < 0
    return X + Q * out, Q, W, (F[:, ::-1] if flip else F)
def round_tips(S, side, links=ALL, level=4, out=.00004):
    h = S.h; o = next(q for q in S.sc.objects if q.type == 'MESH' and q.name.split('.')[0] == 'claude_head'); me = o.data; want = {h.humanoid[side + l] for l in links if side + l in h.humanoid}; names = {g.index: g.name for g in o.vertex_groups}
    own = [names.get(max(v.groups, key=lambda g: g.weight).group) if v.groups else None for v in me.vertices]; T = [p for p in me.polygons if len(p.vertices) == 3 and own[p.vertices[0]] in want]; me.corner_normals; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); cn = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    L = np.array([list(p.loop_indices) for p in T]); VI = np.array([list(p.vertices) for p in T]); P, N, U = co[VI], cn[L].astype(float), uv[L].astype(float); key = np.unique(np.round(P.reshape(-1, 3) * 2e5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1, 3); seen = {}
    for t in range(len(T)):
        for i in range(3): a, b = key[t, i], key[t, (i + 1) % 3]; seen.setdefault((min(a, b), max(a, b)), []).append((t, i, N[t, i] if a < b else N[t, (i + 1) % 3], N[t, (i + 1) % 3] if a < b else N[t, i]))
    straight = np.ones((len(T), 3), bool)
    for q in seen.values():
        if len(q) == 2 and q[0][2] @ q[1][2] > .9990 and q[0][3] @ q[1][3] > .9990: straight[q[0][0], q[0][1]] = straight[q[1][0], q[1][1]] = False
    X, Q, W, F = patches(P, N, U, straight, level, out); t_, m = X.shape[:2]; FF = (F[None] + (np.arange(t_) * m)[:, None, None]).reshape(-1, 3); n_ = bpy.data.meshes.new(f'claude_head_tips_{side}'); n_.from_pydata(X.reshape(-1, 3).tolist(), [], FF.tolist()); lay = n_.uv_layers.new(name=me.uv_layers.active.name); lay.data.foreach_set('uv', W.reshape(-1, 2)[FF.reshape(-1)].astype(np.float32).ravel()); n_.polygons.foreach_set('use_smooth', np.ones(len(FF), bool)); n_.normals_split_custom_set(Q.reshape(-1, 3)[FF.reshape(-1)].tolist()); n_.materials.append(o.material_slots[0].material)
    q = bpy.data.objects.new(f'claude_head_tips_{side}', n_); [c.objects.link(q) for c in o.users_collection]; q.parent = o.parent; q.matrix_parent_inverse = o.matrix_parent_inverse.copy(); q.matrix_basis = o.matrix_basis.copy()
    for b in want: g = q.vertex_groups.new(name=b); g.add((np.where(np.array([own[v[0]] == b for v in VI]))[0][:, None] * m + np.arange(m)).ravel().tolist(), 1.0, 'REPLACE')
    for md in o.modifiers:
        if md.type == 'ARMATURE': a = q.modifiers.new(md.name, 'ARMATURE'); a.object = md.object; a.use_deform_preserve_volume = md.use_deform_preserve_volume
    print('NOTE round fingertips', side, len(T), 'facets ->', len(FF), '| edges kept sharp', int(straight.sum()), 'of', straight.size, '| furthest from the old facets', round(float(np.abs(((X - out * Q) - P[:, None, 0]) @ np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])[:, :, None] / (np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)[:, None, None] + 1e-12)).max() * 1000), 2), 'mm', flush=True); return q
def hand_core(S, side):
    """my hand is made of shells with screw holes and gaps, and a hard lamp drew them as bright little stars into its shadow. A plain core in every part of the hand, a fifth smaller than the part itself, closes the shadow; no camera ever sees it"""
    import bmesh
    h = S.h; o = next(q for q in S.sc.objects if q.type == 'MESH' and q.name.split('.')[0] == 'claude_head'); want = [h.humanoid[side + l] for l in ('Hand',) + ALL if side + l in h.humanoid]; names = {g.index: g.name for g in o.vertex_groups}; P = {b: [] for b in want}
    for v in o.data.vertices:
        if v.groups:
            b = names.get(max(v.groups, key=lambda g: g.weight).group)
            if b in P: P[b].append(v.co)
    V, F, own = [], [], []
    for b, L in P.items():
        if len(L) < 8: continue
        c = sum(L, L[0] * 0) / len(L); bm = bmesh.new(); [bm.verts.new(c + (q - c) * .80) for q in L]; bmesh.ops.convex_hull(bm, input=bm.verts); bm.verts.ensure_lookup_table(); use = {v: i for i, v in enumerate([v for v in bm.verts if v.link_faces])}; n = len(V); V += [tuple(v.co) for v in use]; F += [tuple(use[v] + n for v in f.verts) for f in bm.faces]; own += [b] * len(use); bm.free()
    m = bpy.data.meshes.new(f'standin_core_{side}'); m.from_pydata(V, [], F); q = bpy.data.objects.new(f'standin_core_{side}', m); [c.objects.link(q) for c in o.users_collection]; q.parent = o.parent; q.matrix_parent_inverse = o.matrix_parent_inverse.copy(); q.matrix_basis = o.matrix_basis.copy()
    for b in want: g = q.vertex_groups.new(name=b); g.add([i for i, w in enumerate(own) if w == b], 1.0, 'REPLACE')
    for md in o.modifiers:
        if md.type == 'ARMATURE': a = q.modifiers.new(md.name, 'ARMATURE'); a.object = md.object
    k = bpy.data.materials.new('si_core'); m.materials.append(k); q.visible_camera = q.visible_glossy = q.visible_diffuse = q.visible_transmission = False
    if not S.real: q.hide_render = True
    print('NOTE a core for the shadow of my', side, 'hand:', len(F), 'faces in', len(set(own)), 'parts', flush=True); return q
def satin(S, rough=.47):
    """under the bench lamp the bare metal of my joints mirrored the bulb and burnt out: here, in this picture only, it is satin"""
    if not S.real: return
    for m in bpy.data.materials:
        if m.name.split('.')[0] == 'claude_head' and m.use_nodes and 'satin' not in m:
            nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); r, k = b.inputs['Roughness'].links[0].from_socket, b.inputs['Metallic'].links[0].from_socket; a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = rough; nt.links.new(k, a.inputs[0]); x = nt.nodes.new('ShaderNodeMath'); x.operation = 'MAXIMUM'; nt.links.new(r, x.inputs[0]); nt.links.new(a.outputs[0], x.inputs[1]); nt.links.new(x.outputs[0], b.inputs['Roughness']); m['satin'] = rough; print('NOTE satin metal in', m.name, flush=True)
