"""the guest in the tea shot, as they see themselves: one body in one coat, solved frame by frame in assets/guest/fpv (act.py the performance, mitts.py the knitting, coat.py the cloth, build_fpv.py the file).
Here it is only played: the cup's way, the pot's way, their eyes, the steam."""
import os, numpy as np, clock as C
from mathutils import Matrix, Vector
F = C.fr; HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.join(HERE, '..', 'assets', 'guest', 'fpv'); _A = {}
def act():
    if not _A: _A.update(np.load(os.path.join(FPV, 'data', 'act.npz')))
    return _A
class Path:
    """frame -> world matrix, straight between two frames"""
    def __init__(s, name): s.M = act()[name]; s.f0 = int(act()['frames'][0])
    def __call__(s, q):
        x = min(max(float(q) - s.f0, 0.), len(s.M) - 1.); i = min(int(x), len(s.M) - 2); u = x - i; a, b = (Matrix(s.M[j].tolist()) for j in (i, i + 1)); return a if u < 1e-6 else Matrix.LocRotScale(a.to_translation().lerp(b.to_translation(), u), a.to_quaternion().slerp(b.to_quaternion(), u), None)
class Row:
    def __init__(s, name): s.X = act()[name]; s.f0 = int(act()['frames'][0])
    def at(s, q): x = min(max(float(q) - s.f0, 0.), len(s.X) - 1.); i = min(int(x), len(s.X) - 2); u = x - i; v = s.X[i] * (1 - u) + s.X[i + 1] * u; return Vector(v.tolist()) if np.ndim(v) else float(v)
def cup_path():
    """where the cup is, frame by frame (shots_e.cup_path and tea())"""
    return Path('K')
def pot_path(): return Path('P')
def eyes(cam):
    """the film's camera, looking out of their head"""
    cam.p, cam.a, cam.l = Row('eye'), Row('look'), Row('lens'); return cam
def load(sc, light=False):
    """the coat, the sleeves, the mittens, the trousers: everything stands where it belongs. light: only the plain surfaces, for the clip check"""
    import bpy
    with bpy.data.libraries.load(os.path.join(FPV, 'fpv.blend'), link=False) as (a, b): b.collections = ['GUEST_FPV']
    c = b.collections[0]; sc.collection.children.link(c); sc.render.hair_type = 'STRIP'
    for o in c.objects:
        if light and o.type == 'MESH' and o.data.shape_keys: o.animation_data_create()                       # their motion lives in the shape keys; the clip check takes a thing without animation of its own for one that stands still
        if light and any(w in o.name for w in ('yarn', 'fibre', 'fuzz', '_trim')) or (light and o.name.endswith(('sleeve_L', 'sleeve_R', 'fpv_coat'))): o.hide_render = o.hide_viewport = True
        elif light: o.hide_render = False
    return c
def calm(name, f0, f1, base, still=.09, off=(0, 0, 0)):
    """how much steam stands over something that is carried about: it tears off and is gone when the thing moves. base: [(frame, value)] -> the same, one a frame"""
    fr = np.arange(int(f0), int(f1) + 1); M = Path(name); p = np.array([tuple(M(q) @ Vector(off)) for q in range(int(f0) - 1, int(f1) + 2)]); v = np.linalg.norm(p[2:] - p[:-2], axis=1) * 12; w = np.exp(-(v / still) ** 2); w = np.convolve(np.pad(w, 6, 'edge'), np.hanning(15)[1:-1] / np.hanning(15).sum(), 'valid'); w = np.minimum(w, np.exp(-(v / (still * 1.6)) ** 2)); return [(int(q), float(b * k)) for q, b, k in zip(fr, np.interp(fr, [a for a, _ in base], [b for _, b in base]), w)]
def alive(M, f0, f1, base, up=.13, side=.42, off=(0, 0, .06)):
    """how much steam a cup gives off on its way (M: frame -> matrix): carried along it trails behind; lifted faster than steam rises it is wiped away, and comes back as soon as the cup rests. base: [(frame, value)] -> one a frame"""
    fr = np.arange(int(f0), int(f1) + 1); p = np.array([tuple(M(q) @ Vector(off)) for q in range(int(f0) - 1, int(f1) + 2)]); v = (p[2:] - p[:-2]) * 12; w = np.exp(-(np.maximum(v[:, 2], 0) / up) ** 2 - (np.hypot(v[:, 0], v[:, 1]) / side) ** 2); h = np.hanning(11)[1:-1]; w = np.minimum(w, np.convolve(np.pad(w, 4, 'edge'), h / h.sum(), 'valid')); return [(int(q), float(b * k)) for q, b, k in zip(fr, np.interp(fr, [a for a, _ in base], [b for _, b in base]), w)]
def own_sky(shot):
    """the clouds marched for this shot's camera travel inside its scene, under a name of their own (the rented machine still has an older file of that name)"""
    import bpy
    for im in bpy.data.images:
        if im.name.startswith(shot + '_sky'): im.pack(); im.filepath_raw = f'//{shot}_sky_now.exr'; print('NOTE its own sky:', im.name, tuple(im.size), 'packed', im.packed_file is not None, flush=True)
def lighter(ob, k=.26):
    """steam only ever adds light: against bright snow the old kind stood there like a brown thread. Its own soft edges stay"""
    m = ob.modifiers['Steam'] if 'Steam' in ob.modifiers else next(q for q in ob.modifiers if q.type == 'NODES'); mats = [x for x in ob.data.materials if x]; src = mats[0]; new = src.copy(); new.name = 'steam_light'; nt = new.node_tree; mix = next(n for n in nt.nodes if n.type == 'MIX_SHADER'); al = mix.inputs[0].links[0].from_socket; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    M = lambda op, x, y: (lambda n: (setattr(n, 'operation', op), [nt.links.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((x, y))], n.outputs[0])[-1])(nt.nodes.new('ShaderNodeMath'))
    soft = M('MULTIPLY', M('DIVIDE', al, M('ADD', M('MULTIPLY', al, 3.2), 1.0)), k)                                            # never more than a veil, however the sheets lie over each other
    tr, em, ad = nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeAddShader'); em.inputs['Color'].default_value = (.93, .95, 1., 1.); nt.links.new(soft, em.inputs['Strength']); nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs['Surface']); ob.data.materials[0] = new
    for it in m.node_group.interface.items_tree:
        if getattr(it, 'socket_type', '') == 'NodeSocketMaterial' and it.in_out == 'INPUT':
            try: getattr(m.properties.inputs, it.identifier).value = new
            except Exception: m[it.identifier] = new
    return ob
