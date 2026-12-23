"""PREVIEWS WITHOUT THE GPU. Inside Blender flat_export() writes the posed geometry of chosen frames; outside, this file draws it with a
small z-buffer (numba): flat colours, one soft light, glowing things glow. Good enough to judge a performance, and costs the machine nothing.
    in Blender:  from flat import flat_export; flat_export(sc, frames, path)
    outside:     python flat.py <path.npz> <out.jpg | out.mp4> [--cols 6 --w 400 --audio file.wav]"""
import os, sys
import numpy as np

ME = dict(claude_body=(.50, .20, .12, 0.), claude_head=(.62, .24, .14, 0.), oled=(1., .93, .84, 1.), oled_black=(.02, .02, .02, 0.), oled_glint=(1., 1., 1., 1.), oled_teeth=(.8, .85, .9, 1.), oled_dim=(.35, .2, .2, 0.))      # my own colours
def flat_export(sc, frames, path, skip=('head_glass',), res=(960, 540), names=None):
    import bpy
    dg = bpy.context.evaluated_depsgraph_get(); D = {'frames': np.array(frames), 'res': np.array(res)}; topo = {}; cams = []; per = []
    for k, f in enumerate(frames):
        sc.frame_set(int(f)); dg.update(); V, T, C, off = [], [], [], 0
        cam = sc.camera.evaluated_get(dg); M = np.array(cam.matrix_world.inverted()); s = sc.camera.data; fx = s.lens / s.sensor_width * res[0]; cams.append(np.concatenate([M.ravel(), [fx, res[0] / 2, res[1] / 2]]))
        for inst in dg.object_instances:
            o = inst.object
            if o.type not in ('MESH', 'CURVE', 'SURFACE') or o.hide_render or any(o.name.startswith(q) for q in tuple(skip) + ('head_glass',)) or (names and not inst.is_instance and o.name not in names): continue
            try: me = o.to_mesh()
            except RuntimeError: continue
            if me is None or not len(me.polygons): o.to_mesh_clear(); continue
            me.calc_loop_triangles(); n = len(me.vertices); v = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); W = np.array(inst.matrix_world, np.float32); V.append(v @ W[:3, :3].T + W[:3, 3])
            t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); mi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mi); cols = []
            for sl in (o.material_slots or [None]):
                c = (.6, .6, .6, 0.)
                m = sl.material if sl else None
                if m and m.name.split('.')[0] in ME: c = ME[m.name.split('.')[0]]
                elif m: c = m.get('flat') and tuple(m['flat']) or _colour(m)
                cols.append(c)
            cols = np.array(cols or [(.6, .6, .6, 0)], np.float32); T.append(t.reshape(-1, 3) + off); C.append(cols[np.clip(mi, 0, len(cols) - 1)]); off += n; o.to_mesh_clear()
        per.append((np.concatenate(V), np.concatenate(T), np.concatenate(C)))
    for k, (v, t, c) in enumerate(per): D[f'v{k}'] = v; D[f't{k}'] = t; D[f'c{k}'] = (np.clip(c, 0, 4) * 60).astype(np.uint8)
    D['cams'] = np.array(cams, np.float32); os.makedirs(os.path.dirname(path), exist_ok=True); np.savez(path, **D); print('FILM flat', len(frames), 'frames', sum(len(p[1]) for p in per) // len(per), 'tris each ->', path, flush=True)

def _colour(m):
    c, e = (.6, .6, .6), 0.
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                c = tuple(n.inputs['Base Color'].default_value[:3])
                if n.inputs['Emission Strength'].default_value > .2 and sum(n.inputs['Emission Color'].default_value[:3]) > .2: e = 1.; c = tuple(n.inputs['Emission Color'].default_value[:3])
            elif n.type == 'EMISSION' and sum(n.inputs[0].default_value[:3]) > .2: e = 1.; c = tuple(n.inputs[0].default_value[:3])
    return (*c, e)

def _raster():
    import numba as nb
    @nb.njit(cache=True, fastmath=True)
    def go(P, Z, T, C, N, W, H, L):
        zb = np.full((H, W), 1e9, np.float32); im = np.zeros((H, W, 3), np.float32); im[:, :, 0] = .10; im[:, :, 1] = .11; im[:, :, 2] = .14
        for i in range(T.shape[0]):
            a, b, c = T[i, 0], T[i, 1], T[i, 2]; za, zb_, zc = Z[a], Z[b], Z[c]
            if za < .05 or zb_ < .05 or zc < .05: continue
            ax, ay, bx, by, cx, cy = P[a, 0], P[a, 1], P[b, 0], P[b, 1], P[c, 0], P[c, 1]; x0 = max(0, int(min(ax, bx, cx))); x1 = min(W - 1, int(max(ax, bx, cx)) + 1); y0 = max(0, int(min(ay, by, cy))); y1 = min(H - 1, int(max(ay, by, cy)) + 1)
            if x0 > x1 or y0 > y1: continue
            ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(ar) < 1e-7: continue
            d = N[i, 0] * L[0] + N[i, 1] * L[1] + N[i, 2] * L[2]; sh = .30 + .70 * max(0., d) + .16 * max(0., -d) + .10 * N[i, 2]
            if C[i, 3] > .5: sh = 1.25
            r, g, b2 = C[i, 0] * sh, C[i, 1] * sh, C[i, 2] * sh
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    px, py = x + .5, y + .5; w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ar; w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ar; w2 = 1 - w0 - w1
                    if w0 < 0 or w1 < 0 or w2 < 0: continue
                    z = 1. / (w0 / za + w1 / zb_ + w2 / zc)
                    if z < zb[y, x]: zb[y, x] = z; im[y, x, 0] = r; im[y, x, 1] = g; im[y, x, 2] = b2
        return im
    return go

def draw(path, out, cols=6, w=400, audio=None, every=1, fps=None):
    import cv2
    D = np.load(path); go = _raster(); W, H = [int(q) for q in D['res']]; ims = []
    for k in range(0, len(D['frames']), every):
        v, t, c = D[f'v{k}'], D[f't{k}'], D[f'c{k}'].astype(np.float32) / 60; cam = D['cams'][k]; M = cam[:16].reshape(4, 4); fx, cx, cy = cam[16:]; q = v @ M[:3, :3].T + M[:3, 3]; z = -q[:, 2]; zz = np.maximum(z, 1e-3); P = np.stack([cx + fx * q[:, 0] / zz, cy - fx * q[:, 1] / zz], 1).astype(np.float32)
        a, b, d = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, d - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; eye = np.linalg.inv(M)[:3, 3]; f = ((eye - a) * n).sum(1) < 0; n[f] *= -1; L = np.array([-.35, -.55, .76], np.float32)
        im = go(P, z.astype(np.float32), t, c, n.astype(np.float32), W, H, L); u = (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]; h = int(w * H / W); u = cv2.resize(u, (w, h), interpolation=cv2.INTER_AREA).copy(); cv2.putText(u, str(int(D['frames'][k])), (6, h - 7), 0, .42, (90, 200, 255), 1, cv2.LINE_AA); ims.append(u)
    if os.path.isdir(out): [cv2.imwrite(os.path.join(out, f'{int(f):05d}.jpg'), u) for f, u in zip(D['frames'][::every], ims)]
    if out.endswith('.jpg'):
        ims += [np.zeros_like(ims[0])] * (-len(ims) % cols); cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(out, len(ims), 'pictures')
def shadow_view(path, out, light, x=2.68, cols=6, w=400):
    """the shadow my body throws on the wall at `x`, seen square on (y to the left, z up)"""
    import cv2
    D = np.load(path); ims = []; L = np.array(light, np.float32)
    for k in range(len(D['frames'])):
        v, t, c = D[f'v{k}'], D[f't{k}'], D[f'c{k}'].astype(np.float32) / 60; me = (np.abs(c[:, 0] - .50) < .03) & (np.abs(c[:, 1] - .20) < .03) | (np.abs(c[:, 0] - .62) < .03) & (np.abs(c[:, 1] - .24) < .03) | (c[:, 3] > .5) & (np.abs(c[:, 1] - .93) < .03); d = v - L; s = (x - L[0]) / np.where(np.abs(d[:, 0]) < 1e-4, 1e-4, d[:, 0]); p = L + d * s[:, None]; W, H = 960, 540; q = np.stack([W / 2 - (p[:, 1] + .36) * 600, H / 2 - (p[:, 2] - 1.62) * 600], 1); im = np.full((H, W), 210, np.uint8); T = t[me & (d[t[:, 0], 0] > .05)]
        for tri in np.round(q[T] * 8).astype(np.int32): cv2.fillConvexPoly(im, tri, 60, cv2.LINE_AA, 3)
        y0, z0 = -.52, 1.60; cv2.rectangle(im, (int(W / 2 - (y0 + .32 + .36) * 600), int(H / 2 - (z0 + .15 - 1.62) * 600)), (int(W / 2 - (y0 - .32 + .36) * 600), int(H / 2 - (z0 - .15 - 1.62) * 600)), 250, 2); h = int(w * H / W); u = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA); cv2.putText(u, str(int(D['frames'][k])), (6, h - 7), 0, .42, 0, 1, cv2.LINE_AA); ims.append(cv2.cvtColor(u, cv2.COLOR_GRAY2BGR))
    ims += [np.zeros_like(ims[0])] * (-len(ims) % cols); cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]))
if __name__ == '__main__':
    a = sys.argv[1:]; g = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d; draw(a[0], a[1], g('--cols', 6), g('--w', 400), every=g('--every', 1))
