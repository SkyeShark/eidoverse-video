"""stage.py -- [camera ...] [key=value ...]: puts the built parts together and takes pictures.
keys: parts=hall,gate (only these)  skip=land,boat  sky=plain|blue|night  size=1280x720  n=48 (samples)  out=<folder>  x=0.35 (exposure)  save=<file.blend>  game=1 | vr=1 (the light parts)  clip=.02"""
import bpy, math, os, re, sys, time
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
from dims import *
def files(folder, n):
    """the file of a part, or its pieces (land_1.blend, land_2.blend ...) where it was too large for one"""
    f = os.path.join(folder, n + '.blend'); return [f] if os.path.exists(f) else sorted(os.path.join(folder, q) for q in (os.listdir(folder) if os.path.isdir(folder) else ()) if re.fullmatch(re.escape(n) + r'_\d+\.blend', q))
def load(names, folder):
    """brings the parts in and gives each picture and material one single place in memory"""
    sc = bpy.context.scene
    for n in names:
        fs = files(folder, n)
        if not fs: print('NOT BUILT YET', n, flush=True); continue
        for f in fs:
            with bpy.data.libraries.load(f, link=False) as (a, b): b.collections = [c for c in a.collections if c == os.path.basename(f)[:-6]]
            if len(fs) == 1: [sc.collection.children.link(c) for c in b.collections if c]; continue
            if n not in bpy.data.collections: sc.collection.children.link(bpy.data.collections.new(n))
            for c in b.collections: [bpy.data.collections[n].objects.link(o) for o in c.objects]; bpy.data.collections.remove(c)
    first = {}
    for im in list(bpy.data.images):
        k = (os.path.normpath(bpy.path.abspath(im.filepath)), im.colorspace_settings.name) if im.filepath else None
        if k: (im.user_remap(first[k]), bpy.data.images.remove(im)) if k in first else first.setdefault(k, im)
    for group in (bpy.data.materials, bpy.data.node_groups):
        first = {}
        for m in sorted(group, key=lambda m: m.name): k = re.sub(r'\.\d{3}$', '', m.name); (m.user_remap(first[k]), group.remove(m)) if k in first else first.setdefault(k, m)
def look(sc, size=(1280, 720), n=48, x=.35):
    """the camera and film side, the same for every picture of the venue"""
    E = sc.eevee; sc.render.engine = 'BLENDER_EEVEE'; E.taa_render_samples = n; E.use_raytracing = True; E.volumetric_end = 900; E.volumetric_tile_size = '4'; E.volumetric_samples = 96; E.use_volumetric_shadows = False; E.shadow_pool_size = '1024'
    try: o = E.ray_tracing_options; o.resolution_scale = '1' if n >= 48 else '2'; o.trace_max_roughness = .6
    except Exception as e: print('ray options:', e)
    v = sc.view_settings; v.view_transform = 'AgX'; v.look = 'AgX - Medium High Contrast'; v.exposure = x; r = sc.render; r.resolution_x, r.resolution_y = size; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; r.use_persistent_data = True
def lamps(sc):
    """what throws a shadow in the light of which lamp, and how fine. Measured (tests/speed3.py): 28 lamps throwing the shadow of the whole mountain range cost 2.7 of 3.7 seconds a frame, and the eye cannot tell the pictures apart. Lanterns: the venue. Candles: the venue without its roof. Sun and moon: everything"""
    sc.eevee.shadow_resolution_scale = .5; far = {'land', 'lake', 'air', 'life', 'crane', 'koi'}; own = {o.name: c.name for c in sc.collection.children for o in c.all_objects}; made = {}
    for l in [o for o in sc.objects if o.type == 'LIGHT' and o.data.type in ('POINT', 'SPOT', 'AREA')]:
        home = own.get(l.name, ''); small = l.data.energy < 60; key = (home if home in ('boat', 'cherry') else 'venue', small); l.data.shadow_maximum_resolution = .0005 if l.name.startswith('table') else .002 if small else .004
        if key not in made:
            made[key] = bpy.data.collections.new('shadows_' + '_'.join(map(str, key)))
            for o in sc.objects:
                q = own.get(o.name, '')
                if o.type in ('MESH', 'CURVE') and q not in far and (q in ('boat', 'cherry')) == (key[0] != 'venue') and not (small and q == 'roof'): made[key].objects.link(o)
        l.light_linking.blocker_collection = made[key]
def plain_sky(sc):
    """a gradient that stands in when no real sky is asked for"""
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; t, s, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB'); l.new(t.outputs['Generated'], s.inputs[0]); l.new(s.outputs['Z'], r.inputs[0]); l.new(r.outputs[0], n['Background'].inputs[0]); e = r.color_ramp.elements; e[0].position = 0.; e[0].color = (.36, .2, .17, 1); e[1].position = .75; e[1].color = (.012, .028, .075, 1)
    for p, c in ((.1, (.16, .13, .19, 1)), (.3, (.035, .06, .13, 1))): e.new(p).color = c
    n['Background'].inputs[1].default_value = .75
def camera(name, p, q, lens): c = bpy.data.cameras.new(name); c.lens = lens; c.clip_end = 5000; c.clip_start = .03; o = bpy.data.objects.new(name, c); o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
ALL = ['terrace', 'hall', 'roof', 'gate', 'stairs', 'lights', 'table', 'clock', 'traces', 'boat', 'land', 'lake', 'air', 'steam', 'life']
def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; kv = dict(q.split('=', 1) for q in a if '=' in q); T0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; import cams, anim
    names = [n for n in (kv['parts'].split(',') if 'parts' in kv else ALL) if n not in kv.get('skip', '').split(',')]; load(names, os.path.join(ROOT, 'parts_vr' if kv.get('vr') else 'parts_game' if kv.get('game') else 'parts')); look(sc, tuple(map(int, kv.get('size', '1280x720').split('x'))), int(kv.get('n', 48)), float(kv.get('x', .35))); lamps(sc)
    if kv.get('sky', 'plain') == 'plain': plain_sky(sc)
    else: sys.path.insert(0, os.path.join(ROOT, 'sky_render')); import sky; sky.load(which=kv['sky'])
    'clock' in names and anim.clock(1., float(kv.get('hour', 21.)), float(kv.get('away', 0.))); print(f'STAGE ready in {time.time() - T0:.0f} s: {len(bpy.data.objects)} objects, {len(bpy.data.materials)} materials, {len(bpy.data.images)} pictures', flush=True)
    out = kv.get('out', os.path.join(ROOT, 'out', 'lead')); os.makedirs(out, exist_ok=True); 'save' in kv and bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, kv['save']), compress=True)
    if 'cam' in kv: v = list(map(float, kv['cam'].split(','))); cams.CAMS['own'] = (v[:3], v[3:6], v[6]); a.append('own')
    for c in [q for q in a if '=' not in q]: t = time.time(); sc.camera = camera(c, *cams.CAMS[c]); sc.render.filepath = os.path.join(out, f'{c}.jpg'); bpy.ops.render.render(write_still=True); print(f'LOOK {c} {time.time() - t:.0f} s', flush=True)
if __name__ == '__main__': main()
