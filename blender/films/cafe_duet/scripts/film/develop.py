"""blender -b --factory-startup -P develop.py -- <test|fixed> <shard> <of> [only=shot]: turns the raw light of film/frames/<shot>/f_#####.exr into pictures as Blender's own film would (AgX, medium high contrast), with the exposure of that version (shots.EXPOSE) and a fine dither, so that a night sky shows no steps.
Out: film/dev_<version>/<shot>/f_#####.png. The version 'test' takes clock, boats, crane and steam from their own renders (<shot>_test)"""
import bpy, glob, os, sys, time
import numpy as np, OpenImageIO as oiio, PyOpenColorIO as ocio
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'venue')]; import shots, score as S
A = sys.argv[sys.argv.index('--') + 1:]; ver, k, n = A[0], int(A[1]), int(A[2]); only = next((a[5:] for a in A if a.startswith('only=')), None); T0 = time.time()
C = ocio.Config.CreateFromFile(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'colormanagement', 'config.ocio')); g = ocio.GroupTransform()
def film(x):
    d = ocio.DisplayViewTransform(src='scene_linear', display='sRGB', view='AgX'); p = ocio.LegacyViewingPipeline(); p.setDisplayViewTransform(d); p.setLooksOverrideEnabled(True); p.setLooksOverride('AgX - Medium High Contrast'); p.setLinearCC(ocio.ExposureContrastTransform(style=ocio.EXPOSURE_CONTRAST_LINEAR, exposure=x)); return p.getProcessor(C, C.getCurrentContext()).getDefaultCPUProcessor()
done = 0
for s, _, _ in S.SHOTS:
    if only and s != only: continue
    src = s + '_test' if ver == 'test' and s in shots.TEST else s; cpu = film(shots.EXPOSE[ver][s]); out = os.path.join(HERE, 'dev_' + ver, s); os.makedirs(out, exist_ok=True)
    for i, p in enumerate(sorted(glob.glob(os.path.join(HERE, 'frames', src, 'f_*.exr')))):
        q = os.path.join(out, os.path.basename(p)[:-4] + '.png')
        if i % n != k or os.path.exists(q) and os.path.getmtime(q) > os.path.getmtime(p): continue
        b = oiio.ImageBuf(p); a = np.ascontiguousarray(b.get_pixels(oiio.FLOAT)[..., :3]); h, w, _ = a.shape; cpu.apply(ocio.PackedImageDesc(a, w, h, 3)); r = np.random.default_rng(int(os.path.basename(p)[2:7])); a = a * 255 + r.random(a.shape, np.float32) - r.random(a.shape, np.float32); u = np.clip(a + .5, 0, 255).astype(np.uint8)
        o = oiio.ImageOutput.create(q); sp = oiio.ImageSpec(w, h, 3, oiio.UINT8); sp.attribute('png:compressionLevel', 2); o.open(q, sp); o.write_image(u); o.close(); done += 1
print(f'DEVELOPED {ver} shard {k}: {done} pictures in {time.time() - T0:.0f} s', flush=True)
