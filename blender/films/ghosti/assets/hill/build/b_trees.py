"""Blender (GPU for the cards): parts/trees.blend. src_* collections (a tree with the snow that lies on it), hill_trees (the conifers about the knoll,
each an empty that shows a source; the old oak), hill_woods (the valley's trees: cards baked from the same trees, faced to the hill)"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hk, bk
from bk import E, group
from mathutils import Matrix
NOBAKE = '--nobake' in sys.argv
def images_of(me):
    out = {}
    for m in me.materials:
        for n in (m.node_tree.nodes if m and m.node_tree else []):
            if n.type == 'TEX_IMAGE' and n.image:
                f = os.path.basename(n.image.filepath or n.image.name).lower()
                for k in ('albedo', 'normal', 'roughness', 'translucency'):
                    if k in f: out.setdefault(k, n.image)
    return out
def bark_material(name, im, tint=(1, 1, 1), snow=0.55):
    m, N, o = bk.material(name); uv = E(N, N.node('ShaderNodeUVMap').outputs[0], True); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); G = E(N, g.outputs['Normal'], True); nx, ny, nz = N.sep(G); c = N.tex(im['albedo'], uv, ext='REPEAT') * tint; c = N.mix(c, c * (0.62, 0.74, 0.58), N.ss(0.45, 0.65, N.noise(P, 1.1, 3.0)) * 0.6)
    wind = N.dot(G, (-0.50, 0.866, 0.12)); f = N.mx(N.ss(0.35, 0.75, nz + (N.noise(P, 14.0, 3.0) - 0.5) * 0.8), N.ss(0.62, 1.05, wind + (N.noise(P, 9.0, 4.0, 0.62) - 0.5) * 1.5)) * snow; c = N.mix(c, (0.84, 0.87, 0.915), f)
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], 0.85); N.put(b.inputs['Specular IOR Level'], 0.25)
    if 'normal' in im: im['normal'].colorspace_settings.name = 'Non-Color'; nt = N.node('ShaderNodeNormalMap'); N.put(nt.inputs['Color'], N.tex(im['normal'], uv, ext='REPEAT')); N.put(nt.inputs['Strength'], 1.1); N.t.links.new(nt.outputs[0], b.inputs['Normal'])
    bk.finish(N, o, b.outputs[0], None); return m
def needle_material(name, im, h):
    """dark winter needles, a little rime on their tips; the crown shades as a volume, the cards never as flat planes"""
    m, N, o = bk.material(name); uv = E(N, N.node('ShaderNodeUVMap').outputs[0], True); c, a = N.tex(im['albedo'], uv, alpha=True); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); q = E(N, N.node('ShaderNodeTexCoord').outputs['Object'], True); l = N.lum(c); c = N.mix(c, N.xyz(l * 0.80, l * 1.0, l * 0.82), 0.55) * (0.42, 0.50, 0.44); c = N.mix(c, (0.62, 0.68, 0.74), N.ss(0.55, 0.75, N.noise(P, 7.0, 3.0, 0.6)) * N.ss(0.05, 0.25, l) * 0.22)
    vt = N.node('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD'); x, y, z = N.sep(q); N.put(vt.inputs[0], N.norm(N.xyz(x, y, (z - h * 0.35) * 0.35 + 0.4))); nr = N.norm(N.mix(E(N, g.outputs['Normal'], True), E(N, vt.outputs[0], True), 0.72))
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], 0.62); N.put(b.inputs['Specular IOR Level'], 0.25); N.t.links.new(nr.s, b.inputs['Normal']); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = True; bk.finish(N, o, b.outputs[0], None, alpha=N.ss(0.30, 0.46, a)); return m
bk.reset(); bk.sky_groups(); P0 = os.path.join(hk.PARTS, 'grown.blend')
with bpy.data.libraries.load(P0) as (a, b): b.collections = [c for c in a.collections if c.startswith('T_')]
snowm = bk.snow_material('hill_snow_boughs', near=False, sss=True, haze=None); src = bk.collection('hill_sources'); H = {}
for c in [c for c in bpy.data.collections if c.name.startswith('T_')]:
    nm = c.name[2:]; S = bk.collection('src_' + nm, src); d = np.load(os.path.join(hk.DATA, 'tree_%s.npz' % nm)); H[nm] = float(d['bark_v'][:, 2].max())
    for o in [o for o in c.objects if o.type == 'MESH']:
        k = 'leaf' if 'foliage' in o.name.lower() else 'bark'; im = images_of(o.data); V, F = d[k + '_v'], d[k + '_f']; uvl = o.data.uv_layers[0].data; uv = np.empty(len(uvl) * 2, np.float32); uvl.foreach_get('uv', uv); uv = uv.reshape(-1, 2); lv = np.empty(len(uvl), np.int32); o.data.loops.foreach_get('vertex_index', lv); pu = np.zeros((len(V), 2), np.float32); pu[lv] = uv
        ob = bk.mesh_np('%s_%s' % (nm, k), V, F, uv=pu, col=S); print(nm, k, sorted(im), len(F)); key = 'hill_%s_%s' % ('needles' if k == 'leaf' else 'bark', nm if k == 'leaf' else nm.split('_')[0] + ('_' + nm.split('_')[1] if nm.startswith('bare') else '')); ob.data.materials.append(bpy.data.materials.get(key) or (needle_material(key, im, H[nm]) if k == 'leaf' else bark_material(key, im, (0.62, 0.58, 0.55) if nm.startswith('fir') else (0.78, 0.76, 0.74))))
    d = np.load(os.path.join(hk.DATA, 'snow_%s.npz' % nm)); bk.mesh_np(nm + '_snow', d['v'], d['f'], mat=snowm, col=S)
    if nm in ('fir_a', 'fir_b', 'fir_c', 'fir_d'):                                       # a lighter snow for the trees that stand further off
        S2 = bk.collection('src_%s_far' % nm, src); d = np.load(os.path.join(hk.DATA, 'snow_%s_far.npz' % nm)); bk.mesh_np(nm + '_far_snow', d['v'], d['f'], mat=snowm, col=S2); [S2.objects.link(q) for q in S.objects if not q.name.endswith('snow')]
    for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)
print('heights', {k: round(v, 2) for k, v in H.items()})
# --- the conifers and the oak
ND = np.load(os.path.join(hk.DATA, 'near.npz')); C = bk.collection('hill_trees'); rng = np.random.RandomState(8); big = ['fir_a', 'fir_b', 'fir_c', 'fir_d']
for i, (x, y, h, rad, yaw, z) in enumerate(ND['trees']):
    k = 'fir_s' if h < 4.6 else big[rng.randint(4)]; s = h / H[k]; dn = min(math.hypot(x, y), math.hypot(x - hk.SHED[0], y - hk.SHED[1]), float(np.min(np.hypot(hk.PATHC[:, 0] - x, hk.PATHC[:, 1] - y)))); k += '_far' if k != 'fir_s' and dn > 17 else ''; e = bpy.data.objects.new('conifer_%03d' % i, None); e.instance_type = 'COLLECTION'; e.instance_collection = bpy.data.collections['src_' + k]; e.location = (x, y, z + 0.18 - 0.085 * h * (1 if h > 4.6 else 0.6)); e.rotation_euler = (rng.normal() * 0.02, rng.normal() * 0.02, yaw); e.scale = (s * rng.uniform(0.92, 1.08),) * 2 + (s,); e.empty_display_size = 0.5; C.objects.link(e)
e = bpy.data.objects.new('old_oak', None); e.instance_type = 'COLLECTION'; e.instance_collection = bpy.data.collections['src_oak']; e.location = (hk.OAK[0], hk.OAK[1], float(ND['z_oak']) - 0.10); e.rotation_euler.z = 0.6; C.objects.link(e)
# --- cards: each tree photographed flat, colour and shape, for the valley
if not NOBAKE:
    sc = bpy.context.scene; r = sc.render; r.engine = 'BLENDER_EEVEE'; r.film_transparent = True; r.resolution_x = r.resolution_y = 512; sc.eevee.taa_render_samples = 24; sc.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; cam = bpy.data.objects.new('cardcam', bpy.data.cameras.new('cardcam')); cam.data.type = 'ORTHO'; cam.data.clip_end = 400; sc.collection.objects.link(cam); sc.camera = cam; lc = bpy.context.view_layer.layer_collection
    def emat(nm, leaf=None, flat=None, normal=False):
        m, N, o = bk.material(nm); e = N.node('ShaderNodeEmission'); g = N.node('ShaderNodeNewGeometry')
        if normal: vt = N.node('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='WORLD', convert_to='CAMERA'); N.t.links.new(g.outputs['Normal'], vt.inputs[0]); v = E(N, vt.outputs[0], True); N.put(e.inputs[0], v * (0.5, 0.5, -0.5) + (0.5, 0.5, 0.5))
        else: N.put(e.inputs[0], flat)
        sh = e.outputs[0]
        if leaf: uv = E(N, N.node('ShaderNodeUVMap').outputs[0], True); c, a = N.tex(leaf, uv, alpha=True); t = N.node('ShaderNodeBsdfTransparent'); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.ss(0.30, 0.46, a)); N.t.links.new(t.outputs[0], mx.inputs[1]); N.t.links.new(sh, mx.inputs[2]); sh = mx.outputs[0]
        N.t.links.new(sh, o.inputs['Surface']); return m
    cards = dict(bare_a=('bare_a',), bare_b=('bare_b',), bare_c=('bare_c',), fir_a=('fir_a',), clump_b=('bare_a', 'bare_b', 'bare_c'), clump_f=('fir_a', 'fir_c', 'fir_d')); spec = {}; srcs = {k.name: k for k in src.children}
    stage = bk.collection('stage'); vl = {c.name: c for c in lc.children}; vl['hill_trees'].exclude = True; vl['hill_sources'].exclude = True
    for cn, ts in cards.items():
        for o in list(stage.objects): bpy.data.objects.remove(o, do_unlink=True)
        put = [(ts[0], 0, 0, 0.4, 1.0)] if len(ts) == 1 else [(ts[j % 3], (j - 4) * 5.4 + rng.normal() * 1.3, rng.normal() * 4, rng.rand() * 6.28, rng.uniform(0.75, 1.12)) for j in range(9)]
        for t, x, y, a, s in put:
            for o in srcs['src_' + t].objects: q = bpy.data.objects.new(o.name + '_b', o.data.copy()); q.matrix_world = Matrix.Translation((x, y, -0.4)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4); stage.objects.link(q); q['k'] = 'snow' if o.name.endswith('snow') else 'leaf' if o.name.endswith('leaf') else 'bark'; q['im'] = o.name
        w = 56.0 if len(ts) > 1 else 1.08 * max(max(abs(v) for v in np.load(os.path.join(hk.DATA, 'tree_%s.npz' % ts[0]))['bark_v'][:, :2].ravel()) * 2 * 1.15, H[ts[0]] * 1.04); hh = w if len(ts) == 1 else w; cam.data.ortho_scale = w; cam.location = (0, -120, w / 2 - 0.35); cam.rotation_euler = (math.pi / 2, 0, 0); spec[cn] = (w, H[ts[0]] - 0.4 if len(ts) == 1 else 15.0)
        for ps in ('albedo', 'normal'):
            for q in stage.objects:
                k = q['k']; leaf = None
                if k == 'leaf': leaf = [n.image for n in bpy.data.objects[q['im']].data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
                q.data.materials.clear(); q.data.materials.append(emat('b_%s_%s_%s' % (ps, k, q.name), leaf, {'snow': (0.80, 0.835, 0.89, 1), 'leaf': (0.030, 0.042, 0.030, 1), 'bark': (0.105, 0.088, 0.075, 1)}[k], ps == 'normal'))
            r.filepath = os.path.join(hk.TEX, 'card_%s_%s.png' % (cn, ps)); bpy.ops.render.render(write_still=True)
    np.save(os.path.join(hk.DATA, 'cards.npy'), spec, allow_pickle=True)
    for o in list(stage.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(stage); bpy.data.objects.remove(cam)
    for m in [m for m in bpy.data.materials if m.name.startswith('b_')]: bpy.data.materials.remove(m)
spec = np.load(os.path.join(hk.DATA, 'cards.npy'), allow_pickle=True).item(); order = ['bare_a', 'bare_b', 'fir_a', 'bare_c', 'clump_b', 'clump_f']; T = np.load(os.path.join(hk.DATA, 'far.npz'))['trees']; W = bk.collection('hill_woods')
for i, cn in enumerate(order):
    w, h = spec[cn]; m, N, o = bk.material('hill_card_' + cn); uv = E(N, N.node('ShaderNodeUVMap').outputs[0], True); c, a = N.tex(bk.img('card_%s_albedo.png' % cn, 'Non-Color'), uv, alpha=True); n = N.tex(bk.img('card_%s_normal.png' % cn, 'Non-Color'), uv) * 2.0 - (1.0, 1.0, 1.0); nx, ny, nz = N.sep(n); rt = N.attr('right', vec=True); fw = N.attr('fwd', vec=True); nw = N.norm(rt * nx + fw * (nz + 0.15) + N.xyz(0.0, 0.0, ny + 0.10)); b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], 0.9); N.put(b.inputs['Specular IOR Level'], 0.1); N.t.links.new(nw.s, b.inputs['Normal']); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = True; bk.finish(N, o, b.outputs[0], alpha=N.ss(0.10, 0.55, a))
    Q = T[T[:, 3] == i]; k = len(Q)
    if not k: continue
    yaw = np.arctan2(-Q[:, 0], Q[:, 1]) + rng.normal(size=k) * 0.12; fl = np.where(rng.rand(k) < 0.5, -1.0, 1.0); s = Q[:, 2] / h; rx = np.column_stack([np.cos(yaw), np.sin(yaw), np.zeros(k)]); fx = np.column_stack([np.sin(yaw), -np.cos(yaw), np.zeros(k)]); base = np.column_stack([Q[:, 0], Q[:, 1], Q[:, 4] - 0.1]); V = np.stack([base + rx * (sx * w / 2 * s)[:, None] + np.array([0, 0, 1.0]) * (zz * s)[:, None] for sx, zz in ((-1, -0.35), (1, -0.35), (1, w - 0.35), (-1, w - 0.35))], 1).reshape(-1, 3); U = np.where(fl[:, None, None] > 0, np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float), np.array([(1, 0), (0, 0), (0, 1), (1, 1)], float)).reshape(-1, 2)
    bk.sectors('valley_trees_' + cn, V, np.arange(4 * k).reshape(-1, 4), dict(right=np.repeat(rx * fl[:, None], 4, 0), fwd=np.repeat(fx, 4, 0)), uv=U, mat=m, col=W, smooth=False, k=8, turn=-0.3927)
for i_ in bpy.data.images:
    if i_.source == 'FILE' and 'SeedThree' in i_.filepath and i_.users: i_.pack()
bk.save('trees.blend'); print('TREES OK', len(T))
