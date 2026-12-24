"""hall_carve.py: the carved things of the hall photographed straight from the front onto one page, for the light levels: brace (queti), vase and cloud (strut), cloud band of the window leaves, one stretch of the fretwork.
1. blender -b --factory-startup --gpu-backend vulkan -P assets/pages/hall_carve.py      renders out/carve/{colour,normal,ao,rough,metal}.png from the FILM geometry (VENUE unset), 2048 square = 1024 mm
2. python3 assets/pages/hall_carve.py                                                   puts them together: hcarve_colour.png (cover in alpha, colours bled outwards), hcarve_normal.png, hcarve_orm.png, hcarve.json (places in metres from the upper left corner)"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('PAGES_OUT') or os.path.join(HERE, 'out'); TMP = os.path.join(OUT, 'carve'); os.makedirs(TMP, exist_ok=True)
PLACE = dict(queti=[.015, .015], strut=[.82, .445], fret=[.02, .600, .459, .27]); SIDE = 1.024
try: import bpy
except ImportError: bpy = None
if bpy:
    V = os.path.join(HERE, '..', '..', 'venue'); sys.path.insert(0, V); bpy.ops.wm.read_factory_settings(use_empty=True); import dims, kit, random; random.seed(4); kit.begin('carve'); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}
    def use(name): f = os.path.join(V, 'parts', name + '.py'); s = open(f, encoding='utf-8').read(); ns.update({k: getattr(kit.LIB, k) for k in kit.Library.MAKERS if k not in ns and re.search(rf'\b{k}\b', s)}); exec(compile(s, f, 'exec'), ns)
    ns['use'] = use; use('_hallmats'); use('_timber'); put, sc = ns['put'], bpy.context.scene; put('queti', (PLACE['queti'][0], 0, -PLACE['queti'][1])); put('strut', (PLACE['strut'][0], 0, -PLACE['strut'][1])); ns['fret'](3 * .459, .27, 'fret_page'); put('fret_page', (PLACE['fret'][0] - .459, 0, -PLACE['fret'][1]));
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = SIDE; o = bpy.data.objects.new('c', c); o.location = (SIDE / 2, -3, -SIDE / 2); o.rotation_euler = (1.5707963, 0, 0); sc.collection.objects.link(o); sc.camera = o; r = sc.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x = r.resolution_y = 2048; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; sc.view_settings.view_transform = 'Raw'; sc.eevee.taa_render_samples = 48; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0.
    def shoot(ch):
        for m in bpy.data.materials:
            if not m.use_nodes or 'Principled BSDF' not in m.node_tree.nodes: continue
            n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; out = n['Material Output']; e = n.get('shoot') or n.new('ShaderNodeEmission'); e.name = 'shoot'; [l.remove(q) for q in list(e.inputs[0].links)]
            if ch == 'ao': a = n.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .035; a.samples = 32; l.new(a.outputs['AO'], e.inputs[0])
            elif ch == 'normal':
                src = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else n.new('ShaderNodeNewGeometry').outputs['Normal']; x = n.new('ShaderNodeSeparateXYZ'); k = n.new('ShaderNodeCombineXYZ'); l.new(src, x.inputs[0]); q = n.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = (.5, .5, -.5); q.inputs[2].default_value = (.5, .5, .5); l.new(x.outputs[0], k.inputs[0]); l.new(x.outputs[2], k.inputs[1]); l.new(x.outputs[1], k.inputs[2]); l.new(k.outputs[0], q.inputs[0]); l.new(q.outputs[0], e.inputs[0])
            else:
                i = b.inputs[dict(colour='Base Color', rough='Roughness', metal='Metallic')[ch]]
                if i.links: l.new(i.links[0].from_socket, e.inputs[0])
                else: v = i.default_value; e.inputs[0].default_value = tuple(v)[:3] + (1.,) if hasattr(v, '__len__') else (v, v, v, 1.)
            l.new(e.outputs[0], out.inputs[0])
        sc.view_settings.view_transform = 'Standard' if ch == 'colour' else 'Raw'; r.filepath = os.path.join(TMP, ch + '.png'); bpy.ops.render.render(write_still=True); print('SHOT', ch, flush=True)
    [shoot(c_) for c_ in ('colour', 'normal', 'ao', 'rough', 'metal')]
else:
    import numpy as np, subprocess; from PIL import Image; from scipy import ndimage as nd
    rd = lambda k: np.asarray(Image.open(os.path.join(TMP, k + '.png')).convert('RGBA'), 'f4') / 255.
    c = rd('colour'); a = c[..., 3]; i = nd.distance_transform_edt(a < .6, return_distances=False, return_indices=True); fill = lambda z: z[i[0], i[1]]; col = np.clip(fill(c[..., :3]), 0, 1); n = fill(rd('normal')[..., :3]) * 2 - 1; n[..., 2] = np.maximum(n[..., 2], .15); n /= np.linalg.norm(n, axis=-1, keepdims=True); orm = np.stack([fill(rd(k)[..., 0]) for k in ('ao', 'rough', 'metal')], -1); q = lambda z: (np.clip(z, 0, 1) * 255 + .5).astype('u1')
    Image.fromarray(np.dstack([q(col), q(a)])).save(os.path.join(OUT, 'hcarve_colour.png')); Image.fromarray(q(n * .5 + .5)).save(os.path.join(OUT, 'hcarve_normal.png')); Image.fromarray(q(orm)).save(os.path.join(OUT, 'hcarve_orm.png')); json.dump(dict(side=SIDE, **PLACE), open(os.path.join(OUT, 'hcarve.json'), 'w')); Image.fromarray(q(col * a[..., None] + .35 * (1 - a[..., None]))).save(os.path.join(OUT, 'hcarve_look.jpg'), quality=92); print('PAGE hcarve', c.shape, float((a > .5).mean()))
