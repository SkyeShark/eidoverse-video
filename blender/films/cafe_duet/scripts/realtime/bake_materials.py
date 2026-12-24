"""bake_materials.py -- src=work/game out=work/baked [only=a,b] [px=2048]          (Blender with the graphics card: EEVEE)
Every material of the venue is a node recipe. This lays each of them on a flat plate, true to size, and pictures colour, roughness, metal, relief, light and cover one after another: what a game engine reads.
Three kinds: page (hangs on the texture layer 'uv': the plate is the page), solid (hangs on the place in the world: a piece of S metres that is made to repeat), round (hangs on the object's own box: unrolled, turn x height).
Writes <out>/<name>.npz (float16 arrays, bottom row first) and <out>/materials.json; textures.py makes the pictures."""
import bpy, glob, json, os, re, sys, time
import numpy as np
A = dict(q.split('=', 1) for q in sys.argv[sys.argv.index('--') + 1:] if '=' in q); SRC, OUT = os.path.abspath(A['src']), os.path.abspath(A['out']); PX = int(A.get('px', 2048)); ONLY = A['only'].split(',') if 'only' in A else None; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; T0 = time.time()
# true size of the drawn pages in metres (width, height) and how fine they shall be; everything unknown: 2 x 2 m, PX
PAGE = dict(trim_red=(2., 1.), boards=(2.4, 1.2), old_boat=(2.4, 1.2), carved=(1., 1.), decal=(1., 1.), column=(1.07, 3.3), gate_wall=(3.8, 3.1))
SIZE = dict(boards=(4096, 2048), trim_red=(4096, 2048), column=(1024, 2048), gate_wall=(2048, 2048), carved=(2048, 2048), decal=(2048, 2048), old_boat=(2048, 1024), petal_rose=(512, 512), petal_jade=(512, 512), petal_cherry=(256, 256))
SOLID = dict(gilt=(1., 512), iron=(.5, 512), glazed_tile=(1.2, 1024), ridge_glaze=(1.2, 1024), red_paint=(1., 512), bracket_blue=(.8, 512), bracket_green=(.8, 512), bracket_line=(.5, 256), cord=(.2, 128), tea=(.2, 64), clock_brass=(.4, 256), ribbon=(.3, 256))
UP = {'terrace_stone', 'joint_moss', 'boards'}      # these are seen from above: dust and moss as on a floor
SKIP = re.compile(r'^(lake|mist|cliff|steam|imp_|none)')
for f in sorted(glob.glob(os.path.join(SRC, '*.mat.blend'))):
    with bpy.data.libraries.load(f) as (a, b): b.materials = list(a.materials)
MATS = {}
for m in sorted(bpy.data.materials, key=lambda m: m.name): MATS.setdefault(re.sub(r'\.\d{3}$', '', m.name), m)
# ---- the plate and the camera
E = sc.eevee; sc.render.engine = 'BLENDER_EEVEE'; E.taa_render_samples = 12; E.use_raytracing = False; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.film_transparent = False; sc.view_settings.view_transform = 'Raw' if 'Raw' in [v.identifier for v in type(sc.view_settings).bl_rna.properties['view_transform'].enum_items] or True else 'Standard'; sc.render.resolution_percentage = 100; sc.render.filter_size = .8
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
d = bpy.data.meshes.new('plate'); d.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)]); u = d.uv_layers.new(name='uv').data; [setattr(u[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; plate = bpy.data.objects.new('plate', d); sc.collection.objects.link(plate); d.materials.append(None)
def nodes_of(t):
    for n in t.nodes:
        yield t, n
        if n.type == 'GROUP' and n.node_tree: yield from nodes_of(n.node_tree)
def linked(n, name): return any(o.name == name and o.is_linked for o in n.outputs)
def kind(m):
    q = [n for _, n in nodes_of(m.node_tree)]
    if any(n.type == 'UVMAP' for n in q) or any(n.type == 'TEX_COORD' and linked(n, 'UV') for n in q): return 'page'
    if any(n.type == 'TEX_COORD' and linked(n, 'Generated') for n in q): return 'round'
    return 'solid'
def surface(m):
    """what the material's output is made of: (principled node or None, alpha source or number, emission source, is light let through)"""
    out = next((n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None); s = out and out.inputs[0].links and out.inputs[0].links[0].from_node; alpha, thru = 1., False; emit = None; P = None; todo = [(s, 1.)] if s else []; seen = 0
    while todo and seen < 30:
        n, _ = todo.pop(0); seen += 1
        if n is None: continue
        if n.type == 'BSDF_PRINCIPLED': P = P or n
        elif n.type == 'EMISSION': emit = emit or n
        elif n.type == 'BSDF_TRANSLUCENT': thru = True
        elif n.type in ('MIX_SHADER', 'ADD_SHADER'):
            k = [i.links[0].from_node if i.links else None for i in n.inputs if i.type == 'SHADER']; f = n.inputs[0] if n.type == 'MIX_SHADER' else None
            if f is not None and k and k[0] is not None and k[0].type == 'BSDF_TRANSPARENT': alpha = f.links[0].from_socket if f.links else f.default_value; k = k[1:]
            elif f is not None and len(k) > 1 and k[1] is not None and k[1].type == 'BSDF_TRANSPARENT': alpha = ('inv', f.links[0].from_socket if f.links else f.default_value); k = k[:1]
            todo += [(q, 1.) for q in k]
        elif n.type == 'GROUP': pass
    return P, alpha, emit, thru
def prepare(m, k, up):
    """a copy whose hidden inputs stand still: its own tone in the middle, seen straight on, burning, and (for walls) nothing settled on it"""
    c = m.copy(); t = c.node_tree
    def replace(sock, make):
        L = [l.to_socket for l in sock.links]
        if L: s = make(); [t.links.new(s, q) for q in L]
    def const(v):
        n = t.nodes.new('ShaderNodeCombineXYZ') if hasattr(v, '__len__') else t.nodes.new('ShaderNodeValue')
        if hasattr(v, '__len__'): [setattr(n.inputs[i], 'default_value', q) for i, q in enumerate(v)]
        else: n.outputs[0].default_value = v
        return n.outputs[0]
    def turned():      # the object's own box, unrolled: u once round, v from foot to top
        uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; s = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(uv.outputs[0], s.inputs[0]); a = t.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = 6.283185307; t.links.new(s.outputs[0], a.inputs[0]); r = []
        for op in ('COSINE', 'SINE'): q = t.nodes.new('ShaderNodeMath'); q.operation = op; t.links.new(a.outputs[0], q.inputs[0]); z = t.nodes.new('ShaderNodeMath'); z.operation = 'MULTIPLY_ADD'; z.inputs[1].default_value = .499; z.inputs[2].default_value = .5; t.links.new(q.outputs[0], z.inputs[0]); r.append(z.outputs[0])
        x = t.nodes.new('ShaderNodeCombineXYZ'); t.links.new(r[0], x.inputs[0]); t.links.new(r[1], x.inputs[1]); t.links.new(s.outputs[1], x.inputs[2]); return x.outputs[0]
    for n in list(t.nodes):
        if n.type == 'NEW_GEOMETRY' and not up: replace(n.outputs['Normal'], lambda: const((0., -1., 0.)))
        elif n.type == 'ATTRIBUTE': [replace(o, lambda: const(.5)) for o in n.outputs if o.name in ('Fac', 'Alpha')]
        elif n.type == 'OBJECT_INFO': [replace(o, (lambda v: lambda: const(v))(v)) for o in n.outputs for q, v in (('Alpha', 1.), ('Random', .5)) if o.name == q]
        elif n.type == 'LAYER_WEIGHT': [replace(o, lambda: const(.12)) for o in n.outputs]
        elif n.type == 'TEX_COORD' and k == 'round': replace(n.outputs['Generated'], turned)
    return c
def shoot(c, src, vector=False):
    """one picture of one socket"""
    t = c.node_tree; out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output); e = t.nodes.new('ShaderNodeEmission')
    if vector: q = t.nodes.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = (.5, .5, .5); q.inputs[2].default_value = (.5, .5, .5); t.links.new(src, q.inputs[0]); src = q.outputs[0]
    t.links.new(src, e.inputs[0]); old = out.inputs[0].links[0].from_socket if out.inputs[0].links else None; t.links.new(e.outputs[0], out.inputs[0]); c.surface_render_method = 'DITHERED'; d.materials[0] = c; f = os.path.join(OUT, '_shot.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(im.size[0] * im.size[1] * im.channels, 'f4'); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], im.channels)[..., :3]; bpy.data.images.remove(im); t.nodes.remove(e); old and t.links.new(old, out.inputs[0]); return a
J = json.load(open(os.path.join(OUT, 'materials.json'))) if ONLY and os.path.exists(os.path.join(OUT, 'materials.json')) else {}
for name, m in MATS.items():
    if SKIP.match(name) or not m.use_nodes or (ONLY and name not in ONLY): continue
    t1 = time.time(); k = kind(m); P, alpha, emit, thru = surface(m)
    if k == 'page': sx, sy = PAGE.get(name, (2., 2.)); W, H = SIZE.get(name, (PX, PX)); im = [n.image for _, n in nodes_of(m.node_tree) if n.type == 'TEX_IMAGE' and n.image]; big = max((i.size[0] for i in im), default=W); W, H = (min(W, big), min(H, big)) if name not in SIZE else (W, H)
    elif k == 'round': sx, sy = 1., 1.; W, H = 1024, 512
    else:
        im = [n for _, n in nodes_of(m.node_tree) if n.type == 'TEX_IMAGE' and n.image]; sc_ = [n.inputs['Scale'].default_value[0] for _, n in nodes_of(m.node_tree) if n.type == 'MAPPING' and n.inputs['Scale'].default_value[0] < 5]
        S, px = SOLID.get(name, (1 / max(sc_) if im and sc_ else 1., PX if im else 512)); sx = sy = S; W = H = px
    plate.scale = (sx, sy, 1); plate.location = (0, 0, 3.); cam.location = (sx / 2, sy / 2, 5.); cam.data.ortho_scale = max(sx, sy); sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.pixel_aspect_x = 1.; sc.render.pixel_aspect_y = 1.
    # the picture covers the plate exactly whatever its sides are: squeeze by the pixel's shape
    asp = (sx / W) / (sy / H); sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = (asp, 1.) if asp >= 1 else (1., 1 / asp); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = sx
    c = prepare(m, k, name in UP); PC, alpha, emit, thru = surface(c); R = {}; const = {}
    if emit is not None and PC is None:
        for ch, s in (('emit', emit.inputs[0]),): R[ch] = shoot(c, s.links[0].from_socket) if s.links else None; const['power'] = emit.inputs[1].default_value if not emit.inputs[1].links else 1.
        if emit.inputs[1].links: R['power'] = shoot(c, emit.inputs[1].links[0].from_socket)[..., :1]
    if PC is not None:
        for ch, sock in (('color', 'Base Color'), ('rough', 'Roughness'), ('metal', 'Metallic'), ('normal', 'Normal'), ('emit', 'Emission Color'), ('power', 'Emission Strength'), ('coat', 'Coat Weight'), ('alpha', 'Alpha')):
            s = PC.inputs[sock]
            if s.links: a = shoot(c, s.links[0].from_socket, ch == 'normal'); R[ch] = a if ch in ('color', 'normal', 'emit') else a[..., :1]
            elif ch != 'normal': v = s.default_value; const[ch] = list(v)[:3] if hasattr(v, '__len__') else float(v)
    if isinstance(alpha, tuple): inv, alpha = True, alpha[1]
    else: inv = False
    if isinstance(alpha, bpy.types.NodeSocket): a = shoot(c, alpha)[..., :1]; R['alpha'] = 1 - a if inv else a
    R = {q: v for q, v in R.items() if v is not None}; np.savez(os.path.join(OUT, name + '.npz'), **{q: v.astype('f2') for q, v in R.items()}); J[name] = dict(kind=k, metres=[sx, sy], px=[W, H], maps=list(R), const=const, through=thru, relief='normal' in R); bpy.data.materials.remove(c)
    print(f'BAKED {name}: {k} {sx:.2f} x {sy:.2f} m, {W} x {H}, {list(R)} {time.time() - t1:.1f} s', flush=True)
json.dump(J, open(os.path.join(OUT, 'materials.json'), 'w'), indent=1); os.path.exists(os.path.join(OUT, '_shot.exr')) and os.remove(os.path.join(OUT, '_shot.exr')); print(f'BAKED {len(J)} materials in {time.time() - T0:.0f} s', flush=True)
