"""form.py -- [day|over|clay ...] cam=<name or x,y,z,tx,ty,tz,lens> ...: the land alone in plain daylight, to be judged beside photographs. day: sun and blue sky; over: overcast; clay=1: without its skin"""
import bpy, math, os, sys, time
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(R, 'venue')); import stage, cams
a = sys.argv[sys.argv.index('--') + 1:]; kv = dict(q.split('=', 1) for q in a if '=' in q and not q.startswith('cam=')); C = [q[4:] for q in a if q.startswith('cam=')]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; P_ = kv.get('parts', 'land,terrace,hall,roof').split(','); D_ = os.path.join(R, 'parts_vr' if kv.get('vr') else 'parts_game' if kv.get('game') else 'parts'); T_ = [p for p in P_ if D_.endswith('parts') and os.path.exists(os.path.join(R, 'parts_try', p + '.blend'))]; stage.load([p for p in P_ if p not in T_], D_); stage.load(T_, os.path.join(R, 'parts_try')); stage.look(sc, tuple(map(int, kv.get('size', '1600x900').split('x'))), int(kv.get('n', 24)), float(kv.get('x', 0.)))
sc.view_settings.look = 'None'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; over = 'over' in a; b.inputs[0].default_value = (.62, .70, .80, 1) if over else (.38, .52, .78, 1); b.inputs[1].default_value = 1.0 if over else .55
d = bpy.data.lights.new('sun', 'SUN'); d.energy = .6 if over else 3.6; d.angle = .3 if over else .01; d.color = (1, .95, .87); o = bpy.data.objects.new('sun', d); az, el = map(float, kv.get('sun', '-150,42').split(',')); o.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); sc.collection.objects.link(o)
if kv.get('clay'):
    m = bpy.data.materials.new('clay'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.42, .40, .37, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9
    for q in bpy.data.objects:
        if q.type == 'MESH' and q.name.startswith('land'): q.data.materials[0] = m
for i, c in enumerate(C):
    if c in cams.CAMS: v = cams.CAMS[c]; nm = c
    else: q = list(map(float, c.split(','))); v = (q[:3], q[3:6], q[6]); nm = f'v{i}'
    t = time.time(); sc.camera = stage.camera(nm, *v); sc.render.filepath = os.path.join(R, 'out', 'land', f'form_{nm}.jpg'); bpy.ops.render.render(write_still=True); print(f'FORM {nm} {time.time() - t:.0f} s', flush=True)
