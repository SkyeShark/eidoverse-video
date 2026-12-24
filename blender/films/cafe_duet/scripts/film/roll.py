"""roll.py -- <shot> [from to] [scale=100] [n=48] [step=1] [pics=3: only that many, spread over the shot] [as=png|jpg] [to=folder] [redo=1]: renders a directed shot; frames that lie there are left alone. The first and last frame of a shot keep their shutter on their own side of the cut"""
import bpy, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[sys.argv.index('--') + 1:]; kv = dict(q.split('=', 1) for q in A if '=' in q); q = [a for a in A if '=' not in a]; name = q[0]; T0 = time.time(); bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'scenes', name + '.blend'), load_ui=False); sc = bpy.context.scene; r = sc.render
f0, f1 = sc.frame_start, sc.frame_end; a, b = (int(q[1]), int(q[2])) if len(q) > 2 else (f0, f1); step = int(kv.get('step', 1)); ext = kv.get('as', 'png'); out = os.path.join(HERE, kv.get('to', 'frames'), name); os.makedirs(out, exist_ok=True); r.resolution_percentage = int(kv.get('scale', r.resolution_percentage)); sc.eevee.taa_render_samples = int(kv.get('n', sc.eevee.taa_render_samples)); r.use_persistent_data = True
s = r.image_settings; s.file_format = {'png': 'PNG', 'exr': 'OPEN_EXR'}.get(ext, 'JPEG')
if ext == 'png': s.color_mode, s.color_depth, s.compression = 'RGB', '8', 15      # with Blender's dither: the night sky keeps its steps invisible
elif ext == 'exr': s.color_mode, s.color_depth, s.exr_codec = 'RGB', '16', 'ZIP'      # raw light: developed later, twice (develop.py)
else: s.quality = 92
r.filepath = os.path.join(out, 'f_#####'); path = lambda f: os.path.join(out, f'f_{f:05d}.{ext}')
def whole(f):
    if ext == 'exr': return os.path.exists(path(f)) and os.path.getsize(path(f)) > 200000
    try: return os.path.getsize(path(f)) > 2000 and open(path(f), 'rb').read()[-8:] == (b'IEND\xaeB`\x82' if ext == 'png' else open(path(f), 'rb').read()[-8:])
    except OSError: return False
todo = [f for f in (range(a, b + 1, step) if 'pics' not in kv else sorted({a + 1 + round((b - a - 2) * i / max(1, int(kv['pics']) - 1)) for i in range(int(kv['pics']))})) if kv.get('redo') or not whole(f)]; print(f'OPEN {name} {time.time() - T0:.0f} s, {len(todo)} frames to do', flush=True)
def draw(x, y, st=1): t = time.time(); sc.frame_start, sc.frame_end, sc.frame_step = x, y, st; bpy.ops.render.render(animation=True); print(f'ROLLED {name} {x}-{y}: {(time.time() - t) / ((y - x) // st + 1):.2f} s a frame', flush=True)
if todo:                                                                        # the first picture of a process has false motion in it (blocks along every edge against the sky): one small one is thrown away
    keep = (r.filepath, r.resolution_percentage, sc.eevee.taa_render_samples, s.file_format, s.color_depth if ext == 'png' else None); r.filepath = '/tmp/warm_' + name + '_#####'; sc.eevee.taa_render_samples = 1; sc.frame_start = sc.frame_end = todo[0]; bpy.ops.render.render(animation=True); r.filepath, r.resolution_percentage, sc.eevee.taa_render_samples = keep[:3]
if r.use_motion_blur:
    for f, side in ((f0, 'START'), (f1, 'END')):
        if f in todo: r.motion_blur_position = side; draw(f, f); todo.remove(f)
    r.motion_blur_position = 'CENTER'
while todo:
    n = 1
    while n < len(todo) and n < 200 and 'pics' not in kv and todo[n] - todo[n - 1] == step: n += 1
    draw(todo[0], todo[n - 1], step); todo = todo[n:]
print(f'DONE {name} in {time.time() - T0:.0f} s', flush=True)
