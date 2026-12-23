"""motion.py: does it hold still? A few consecutive frames of a shot, the change from frame to frame where nothing moves, and what a
frame costs with other settings.   motion.py --file workshop.blend --out looks/motion"""
import os, sys, time
import bpy
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workshop_state as ST
ARG = sys.argv[sys.argv.index('--') + 1:]
opt = lambda k, d=None: ARG[ARG.index(k) + 1] if k in ARG else d
WS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=os.path.join(WS, opt('--file', 'workshop.blend')))
sc, D = bpy.context.scene, bpy.data
out = os.path.join(WS, opt('--out', 'looks/motion')); os.makedirs(out, exist_ok=True)
sc.render.image_settings.file_format = 'PNG'
def shot(name):
    sc.render.filepath = os.path.join(out, name + '.png'); t = time.time(); bpy.ops.render.render(write_still=True); return time.time() - t
def px(name):
    im = D.images.load(os.path.join(out, name + '.png')); a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); w, h = im.size; D.images.remove(im); return a.reshape(h, w, 4)[..., :3] * 255
e = sc.eevee
D.objects['standin_1m76'].hide_render = False
sc.camera = D.objects['cam_plane']; ST.set_state('LAMP')
sc.frame_set(1); shot('warm')
base = dict(s=e.taa_render_samples, tile=e.volumetric_tile_size, vs=e.volumetric_samples, vsh=e.volumetric_shadow_samples)
print('[ws] base', base, flush=True)
def run(tag, **kw):
    for k, v in kw.items():
        setattr(e, k, v)
    T, A = [], []
    for f in (1, 2, 3):
        sc.frame_set(f); T.append(shot(f'{tag}_{f}')); A.append(px(f'{tag}_{f}'))
    d1, d2 = np.abs(A[1] - A[0]).max(-1), np.abs(A[2] - A[1]).max(-1); d = (d1 + d2) / 2
    print(f'[ws] MOTION {tag}: {np.mean(T[1:]):.2f} s a frame; change mean {d.mean():.2f}, 99th {np.percentile(d, 99):.1f}, share over 6 levels {100 * (d > 6).mean():.2f} %', flush=True)
    return A[0]
run('s32', taa_render_samples=32)
run('s64', taa_render_samples=64)
e.taa_render_samples = 32
D.objects['air_haze'].hide_render = True
run('s32_nohaze')
D.objects['air_haze'].hide_render = False
for q, st in (('cam_wake', 'LAMP'), ('cam_wake', 'DARK'), ('cam_shelf', 'SHELF'), ('cam_leave', 'LAMP')):
    sc.camera = D.objects[q]; ST.set_state(st); shot('warm'); run(q + '_' + st)

for q, st in (('cam_wake', 'LAMP'), ('cam_wall', 'LAMP'), ('cam_shelf', 'SHELF'), ('cam_plane', 'LAMP')):
    sc.camera = D.objects[q]; ST.set_state(st); sc.frame_set(1); a_ = None
    shot('warm'); T0 = []
    for f in (1, 2): sc.frame_set(f); T0.append(shot(q + f'_full{f}'))
    n = ST.trim(sc, sc.camera, (1, 192) if q == 'cam_shelf' else (1, 8)); shot('warm'); T1 = []
    for f in (1, 2): sc.frame_set(f); T1.append(shot(q + f'_trim{f}'))
    d = np.abs(px(q + '_full1') - px(q + '_trim1')).max(-1)
    print(f'[ws] TRIM {q}: {n} objects out, {np.mean(T0):.2f} -> {np.mean(T1):.2f} s a frame, difference mean {d.mean():.2f}, over 6 levels {100 * (d > 6).mean():.2f} %', flush=True)
    ST.untrim()
