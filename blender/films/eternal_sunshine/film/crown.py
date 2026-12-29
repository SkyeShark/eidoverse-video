"""my crown with gaps in it, and petals folded out of letters. Works on the loaded copy only, never on my body's file.
    gaps(h, {2: 1, 5: 120})            petal 2 is gone from the start, petal 5 from frame 120 on (0 and 11 the two at the top, 5 and 6 the two lowest)
    paper(sc, h, 2, 'father', f=300)   a letter folded into petal 2's place; it is there from frame 300 on; it moves with the crown"""
import numpy as np
from common import *
import wall
GONE = (1, 4, 7, 9, 10)                                                                      # what is missing in the white rooms
def _head(h): return next(o for o in h.meshes if o.name.startswith('claude_head'))
def gaps(h, when):
    o = _head(h)
    for i, f in when.items():
        m = o.modifiers.get(f'gap_{i}') or o.modifiers.new(f'gap_{i}', 'MASK'); m.vertex_group = f'petal_{i:02d}'; m.invert_vertex_group = True; m.threshold = .5
        if f <= 1: m.show_viewport = m.show_render = True; continue
        for q, on_ in ((1, False), (f - 1, False), (f, True)): m.show_viewport = m.show_render = on_; m.keyframe_insert('show_viewport', frame=q); m.keyframe_insert('show_render', frame=q)
def blade(h, i):
    """petal i as it is carried by its bone at rest: its places in the bone's own frame"""
    o = _head(h); g = o.vertex_groups[f'petal_{i:02d}'].index; M = h.arm.matrix_world.inverted() @ o.matrix_world; B = h.arm.data.bones[f'petal_{i:02d}'].matrix_local.inverted()
    return np.array([tuple(B @ (M @ v.co)) for v in o.data.vertices if any(q.group == g and q.weight > .5 for q in v.groups)])
def frame_of(P):
    """the blade's own axes in its bone's frame: root -> tip, across, out of its face; and its measures"""
    c = P.mean(0); U, S, Vt = np.linalg.svd(P - c, full_matrices=False); return c, Vt, [(P - c) @ v for v in Vt]
def outline(L, W, n=15):
    """a petal as a folded letter has it: a rolled stem that sticks in the empty bracket, straight folded sides, a tip of two folds (x along, y half breadth)"""
    return [(0, .055 * W), (.21 * L, .075 * W), (.27 * L, .27 * W), (.66 * L, .50 * W), (.87 * L, .43 * W), (1.0 * L, .10 * W)]
def paper(sc, h, i, letter_id, f=1, seed=0):
    """two layers: the face of the letter, and behind it the flaps that were folded over"""
    P = blade(h, i); B = h.arm.data.bones[f'petal_{i:02d}'].matrix_local; H0 = h.arm.data.bones[h.humanoid['head']].matrix_local.translation; c, ax, pr = frame_of(P); a, b, k = (Vector(v) for v in ax); C = Vector(c); root = (B.inverted() @ H0) - C
    if a.dot(root) > 0: a = -a; pr[0] = -pr[0]
    if k.dot(root.cross(a).cross(a)) == 0: pass
    x0, x1 = pr[0].min(), pr[0].max(); L, W = (x1 - x0) * 1.04, (pr[1].max() - pr[1].min()) * 1.03; O = outline(L, W); r = np.random.default_rng(seed + i)
    front = (h.arm.data.bones[h.humanoid['head']].matrix_local.translation + Vector((0, -1, 0))) ; fn = (B.inverted().to_3x3() @ Vector((0, -1, 0))); k = k if k.dot(fn) > 0 else -k; b = k.cross(a)
    nx, ny = 26, 9; V, F, UV = [], [], []; hw = lambda x: float(np.interp(x, [q[0] for q in O], [q[1] for q in O])); s = next(q for q in wall.json.load(open(wall.LAY)) if q['id'] == letter_id); uw, uh = W * 1.5 / s['w'], L * 1.0 / s['h']; u0, v0 = .10 + .1 * r.random(), .52 - uh * .5
    def put(x, y, z, u, v): p = C + a * (x0 + x) + b * y + k * z; V.append(B @ p); UV.append((u, v))
    bow = .0035 + .002 * r.random(); th = .0009
    for layer in (0, 1):                                                                       # the face, then the flaps on its back, a hair behind and pulled in at the seam in the middle
        o = len(V)
        for ix in range(nx + 1):
            x = L * (ix / nx); w = hw(x)
            for iy in range(ny + 1):
                t = iy / ny * 2 - 1; y = t * w; z = bow * (1 - t * t) - .006 * (x / L - .5) ** 2 * 4 + .0006 * math.sin(9 * x / L + 3 * t + i) - (th + .0012 * (1 - abs(t)) if layer else 0); put(x, y, z, u0 + (t * w + W / 2) / W * uw * .66 + (.3 if layer else 0), v0 + (1 - x / L) * uh if True else 0)
        F += [((o + ix * (ny + 1) + iy, o + ix * (ny + 1) + iy + 1, o + (ix + 1) * (ny + 1) + iy + 1, o + (ix + 1) * (ny + 1) + iy) if layer else (o + ix * (ny + 1) + iy, o + (ix + 1) * (ny + 1) + iy, o + (ix + 1) * (ny + 1) + iy + 1, o + ix * (ny + 1) + iy + 1)) for ix in range(nx) for iy in range(ny)]
    q = ny + 1; rim = lambda o, ix, side: o + ix * q + (ny if side else 0); n1 = (nx + 1) * q
    F += [(rim(0, ix, sd), rim(0, ix + 1, sd), rim(n1, ix + 1, sd), rim(n1, ix, sd)) for ix in range(nx) for sd in (0, 1)] + [(nx * q + iy, nx * q + iy + 1, n1 + nx * q + iy + 1, n1 + nx * q + iy) for iy in range(ny)] + [(iy, iy + 1, n1 + iy + 1, n1 + iy) for iy in range(ny)]
    o = mesh(f'paper_petal_{i}', V, F, wall.sheet_mat(letter_id, False, thin=.35), UV, False, sc); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); e = o.modifiers.new('edge', 'EDGE_SPLIT'); e.split_angle = 50 * D2R
    o.parent = h.arm; o.matrix_parent_inverse.identity(); g = o.vertex_groups.new(name=f'petal_{i:02d}'); g.add(list(range(len(V))), 1.0, 'REPLACE'); m = o.modifiers.new('arm', 'ARMATURE'); m.object = h.arm
    if f > 1:
        for q_, hid in ((1, True), (f - 1, True), (f, False)): o.hide_render = o.hide_viewport = hid; o.keyframe_insert('hide_render', frame=q_); o.keyframe_insert('hide_viewport', frame=q_)
    return o
