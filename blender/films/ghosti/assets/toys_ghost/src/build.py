"""build.py 1|2 [out.blend]: puts a scene together from sim/, tex/ and the moves, keyed at the film's frames (CPU)"""
import os, sys, time, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *; from mathutils import Matrix, Vector, Quaternion
import zlib
X = {}
def rng(*k): return np.random.default_rng(zlib.crc32(repr(k).encode()))
def orm(n, name, uv): return n.sep(n.img(T(name), uv))
def machine_materials():
    D = {}
    n = NB('toy_steel'); uv = n.uv('UVMap'); o = orm(n, 'steel_orm.png', uv); D['steel'] = n.out(n.bsdf(Base_Color=n.img(T('steel_color.png'), uv, False), Roughness=o[1], Metallic=o[2], Normal=n.nmap(n.img(T('steel_normal.png'), uv), 1.0), Specular_IOR_Level=.45))
    for v in (1, 2, 3): n = NB(f'toy_enamel{v}'); uv = n.uv('UVMap'); o = orm(n, f'enamel{v}_orm.png', uv); nm = n.nmap(n.img(T(f'enamel{v}_normal.png'), uv), 1.0); D[f'enamel{v}'] = n.out(n.bsdf(Base_Color=n.img(T(f'enamel{v}_color.png'), uv, False), Roughness=n.lin(o[1], .25, .62, .60, .80), Metallic=o[2], Normal=nm, Specular_IOR_Level=.34))                          # old dry paint: as a lacquer it mirrored the white cloth beside it and turned cream
    n = NB('toy_concrete'); uv = n.uv('UVMap'); D['concrete'] = n.out(n.bsdf(Base_Color=n.img(T('concrete_color.png'), uv, False), Roughness=n.sep(n.img(T('concrete_rough.png'), uv))[0], Normal=n.nmap(n.img(T('concrete_normal.png'), uv), 1.0), Specular_IOR_Level=.3))
    n = NB('toy_bare'); D['bare'] = n.out(n.bsdf(Base_Color=(.42, .40, .38), Roughness=n.lin(n.noise(n.obj(), 900, 4), .3, .7, .26, .46), Metallic=1.0)); n = NB('toy_void'); D['void'] = n.out(n.bsdf(Base_Color=(.004, .004, .0045), Roughness=1.0, Specular_IOR_Level=0.0))
    def glow(name, col, em, dark):
        n = NB(name); lv = n.new('ShaderNodeValue', name='LEVEL', label='LEVEL'); lv.outputs[0].default_value = 1.0; uv = n.obj(); m = n.out(n.bsdf(Base_Color=dark, Roughness=.16, Coat_Weight=1.0, Coat_Roughness=.05, Emission_Color=em(n), Emission_Strength=lv.outputs[0])); m['flat'] = (*col, 1.); return m
    facing = lambda n: n.new('ShaderNodeLayerWeight').outputs['Facing']
    D['lampglass'] = glow('toy_lamp', (1., .10, .04), lambda n: n.mix(n.ss(.02, .30, facing(n)), (1.6, .20, .045), n.mix(n.ss(.25, .95, facing(n)), (1.0, .030, .008), (.28, .004, .002))), (.16, .005, .003))
    def pane(n, k):                                                                                            # something cold burns low behind each dirty pane
        u = n.sep(n.uv('UVMap')); dx, dy = n.sub(u[0], .5), n.sub(u[1], .30 + .05 * k); g_ = n.f('EXPONENT', n.mul(n.add(n.mul(n.mul(dx, dx), 7.0), n.mul(n.mul(dy, dy), 5.0)), -1.0)); e = n.f('MINIMUM', n.f('MINIMUM', u[0], n.sub(1.0, u[0])), n.f('MINIMUM', u[1], n.sub(1.0, u[1]))); d = n.mul(n.ss(-.02, .20, n.add(e, n.mul(n.sub(n.noise(n.v('SCALE', n.comb(u[0], u[1], float(k)), scale=6.0), 1.0, 4), .5), .35))), n.lin(n.noise(n.v('SCALE', n.comb(n.mul(u[0], 9.0), u[1], float(k)), scale=1.6), 1.0, 4), .3, .7, .62, 1.0)); return n.v('SCALE', n.mix(g_, (.10, .25, .58), (.80, 1.02, 1.18)), scale=n.mul(d, n.add(.35, n.mul(g_, .95))))
    for k in range(4): D[f'glass{k}'] = glow(f'toy_window{k}', (.55, .78, 1.), lambda n, k=k: pane(n, k), (.03, .04, .05))
    for k, c in dict(steel=(.10, .11, .13), enamel1=(.56, .05, .02), enamel2=(.56, .05, .02), enamel3=(.56, .05, .02), concrete=(.36, .35, .33), bare=(.45, .44, .42), void=(.01, .01, .012)).items(): D[k]['flat'] = (*c, 0.)
    return D
def mesh_object(name, part, mats, col, scale=.001):
    V, N, F, UV, Mi, names = (X[f'part|{part}|{k}'] for k in ('V', 'N', 'F', 'UV', 'M', 'names')); tri = F[:, 2] == F[:, 3]; lt = np.where(tri, 3, 4); idx = np.concatenate([f[:3] if t else f for f, t in zip(F, tri)]) if tri.any() else F.ravel(); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', (V * scale).astype(np.float32).ravel()); me.loops.add(len(idx)); me.loops.foreach_set('vertex_index', idx.astype(np.int32)); me.polygons.add(len(F)); st = np.r_[0, np.cumsum(lt)[:-1]]; me.polygons.foreach_set('loop_start', st.astype(np.int32)); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', UV[idx].astype(np.float32).ravel()); me.polygons.foreach_set('material_index', Mi.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); [me.materials.append(mats[str(q)]) for q in names]; me.update(calc_edges=True); me.validate(verbose=False); me.normals_split_custom_set_from_vertices(N[:len(me.vertices)].tolist()); return link(bpy.data.objects.new(name, me), col)
def key_hold(o, frames, mats, shown=None):
    """a pose per entry, held until the next; keys only where something changes"""
    o.rotation_mode = 'QUATERNION'; last = None; ls = None; pq = None
    for k, (f, Mx) in enumerate(zip(frames, mats)):
        if last is None or np.abs(np.array(Mx) - last).max() > 1e-7:
            l, q, s = Matrix(Mx).decompose()
            if pq and pq.dot(q) < 0: q.negate()
            pq = q; o.location, o.rotation_quaternion, o.scale = l, q, s; [o.keyframe_insert(p, frame=f) for p in ('location', 'rotation_quaternion', 'scale')]; last = np.array(Mx)
        if shown is not None and shown[k] != ls: o.hide_render = o.hide_viewport = not shown[k]; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f); ls = shown[k]
    set_interp(o, 'CONSTANT')
def follow(o, frames, shown):
    last = None
    for f, h in zip(frames, shown):
        if h != last: o.hide_render = o.hide_viewport = not h; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f); last = h
    set_interp(o, 'CONSTANT')
def shake(name, k, mm=.3, deg=.4):
    q = rng(name, k); a = q.normal(size=3) * math.radians(deg) * .6; return Matrix.Translation(Vector((q.normal() * .6 * mm, q.normal() * .6 * mm, abs(q.normal()) * .15 * mm)) * .001) @ Matrix.Rotation(a[2], 4, 'Z') @ Matrix.Rotation(a[0] * .6, 4, 'X') @ Matrix.Rotation(a[1] * .6, 4, 'Y')
def cotton(name, col, seed, R=1.0, strands=4200):
    """a tuft of cotton wool, what an animator uses for smoke: a soft body, and thousands of the finest fibres round it. unit radius"""
    q = np.random.default_rng(seed); n = 10; lob = q.normal(size=(6, 3)); lob = lob / np.linalg.norm(lob, axis=1, keepdims=True) * q.uniform(.30, .52, (6, 1)); lr = q.uniform(.36, .58, 6); lob[0] = 0; lr[0] = .60
    c = q.integers(6, size=strands); d = q.normal(size=(strands, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); a = lob[c] + d * (lr[c] * q.uniform(.55, 1.06, strands) ** .6)[:, None]; t = np.cross(d, q.normal(size=(strands, 3))); t /= np.linalg.norm(t, axis=1, keepdims=True); t = t + d * q.normal(size=(strands, 1)) * .55; b = np.cross(d, t); L = q.uniform(.18, .62, strands); w = q.uniform(2.0, 7.5, strands); ph = q.uniform(0, 6.3, strands); s = np.linspace(-.5, .5, n)[None, :, None]
    x = s * L[:, None, None]; P = a[:, None] + x * t[:, None] + (.055 * np.sin(w[:, None, None] * s * 2 + ph[:, None, None]) + .03 * np.sin(3.1 * w[:, None, None] * s + 2 * ph[:, None, None])) * b[:, None] - .8 * x * x * d[:, None]; P = P.reshape(-1, 3) * R; cu = bpy.data.hair_curves.new(name); cu.add_curves([n] * strands); cu.attributes['position'].data.foreach_set('vector', P.astype(np.float32).ravel()); r = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.tile(.0020 * np.sin(np.linspace(.5, 2.7, n)), strands).astype(np.float32)); return link(bpy.data.objects.new(name, cu), col), (lob, lr)
def cotton_body(name, col, lob, lr, seed):
    """the soft body inside the fibres: a lumpy ball whose edge is not there"""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0); q = np.random.default_rng(seed); D = np.array([v.co[:] for v in bm.verts]); r = np.zeros(len(D))
    for c, k in zip(lob, lr): b = D @ c; disc = b * b - (c @ c - k * k); r = np.maximum(r, np.where(disc > 0, b + np.sqrt(np.maximum(disc, 0)), 0))
    r = np.maximum(r, .45); K_ = [(q.normal(size=3) * f, q.uniform(0, 6.3), a) for f, a in ((3, .05), (5, .04), (8, .03), (13, .022), (21, .015)) for _ in range(3)]; r = r * .98 + sum(a * np.sin(D @ k + p) for k, p, a in K_)
    for v, k in zip(bm.verts, r): v.co = v.co * float(k)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return link(bpy.data.objects.new(name, me), col)
def cotton_materials():
    n = NB('toy_cotton'); a = n.new('ShaderNodeBsdfDiffuse'); n.put(a.inputs[0], (.84, .83, .81)); b = n.new('ShaderNodeBsdfTranslucent'); n.put(b.inputs[0], (.84, .82, .79)); tr = n.new('ShaderNodeBsdfTransparent'); m = n.out(n.shmix(.62, n.shmix(.5, a.outputs[0], b.outputs[0]), tr.outputs[0])); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = True; m['flat'] = (.75, .74, .72, 0.)
    n = NB('toy_cotton_body'); nm = n.bump(n.add(n.noise(n.obj(), 9, 6, .65), n.mul(n.noise(n.obj(), 38, 4, .6), .6)), .10, .9); a = n.new('ShaderNodeBsdfDiffuse'); n.put(a.inputs[0], (.80, .79, .77)); n.put(a.inputs[2], nm); b = n.new('ShaderNodeBsdfTranslucent'); n.put(b.inputs[0], (.80, .78, .75)); n.put(b.inputs[1], nm); f = n.new('ShaderNodeLayerWeight').outputs['Facing']; al = n.mul(n.ss(1.02, .40, n.add(f, n.mul(n.sub(n.noise(n.obj(), 14, 5, .7), .5), .85))), .92); tr = n.new('ShaderNodeBsdfTransparent'); m2 = n.out(n.shmix(al, tr.outputs[0], n.shmix(.45, a.outputs[0], b.outputs[0]))); m2.surface_render_method = 'DITHERED'; m2.use_transparent_shadow = True; m2['flat'] = (.75, .74, .72, 0.); return m, m2
def scene1(root, col):
    X.update(np.load(os.path.join(ROOT, 'sim', 'x1.npz'))); ts, frames = X['t'].tolist(), X['frames'].tolist(); mats = machine_materials(); obs = {}; XC = float(X['XC'])
    for name in [k[5:] for k in X if k.startswith('pose|')]:
        o = mesh_object('toy_' + name, name, mats, col); o.parent = root; sh = X[f'shown|{name}'].tolist(); mx = []
        for k, t in enumerate(ts):
            m = Matrix(X[f'pose|{name}'][k].tolist()); busy = 71.95 < t < 72.9 or (name.startswith(('spike', 'rod')) and 70 <= t < 72) or (70.7 < t < 71.3); m = shake('tower' if t < 71.95 else name[-1] if name[-1] in 'LR' else dict(wedge1='L', wedge3='R').get(name, 'mid'), k, .16, .16) @ m if busy else m; mx.append(m)
        key_hold(o, frames, mx, sh); obs[name] = o
    for mat, fn in [('toy_lamp', .62 * X['lamp'])] + [(f'toy_window{k}', .62 * X['windows'][:, k]) for k in range(4)]:
        s = bpy.data.materials[mat].node_tree.nodes['LEVEL'].outputs[0]; last = None
        for v, f in zip(fn, frames):
            v = float(v) * (1 + .05 * rng(mat, f).normal() * (v > 0))
            if v != last: s.default_value = v; s.keyframe_insert('default_value', frame=f); last = v
        set_interp(bpy.data.materials[mat].node_tree, 'CONSTANT')
    # smoke, out of cotton wool: each tuft climbs, swells and is pulled thin
    cm, cb = cotton_materials(); tufts = [cotton(f'toy_smoke{k}', col, 40 + k) for k in range(6)]; top = Vector((XC + 11, 0, 159)) * .001; life = 1.5
    for j, (o, lobes) in enumerate(tufts):
        bd = cotton_body(f'toy_smoke{j}_body', col, *lobes, 40 + j); bd.data.materials.append(cb); bd.parent = o; o.data.materials.append(cm); o.parent = root; mx, sh = [], []; born = 69.875 + j * .375 if j < 5 else 72.0; q = rng('puff', j)
        for k, t in enumerate(ts):
            u = (t - born) / (life if j < 5 else .75); on = 0 <= u < 1 and (t < 72.0 or j == 5 or u > .3); u = max(0.0, u); r = (3.0 + 7.5 * u ** .75 if j < 5 else 4.5 + 9 * u ** .5) * (1 - ss_(.72, 1.0, u) * .55); p = top + Vector((2 + 17 * u ** 1.3 + 2.2 * math.sin(5 * u + j), 3 * math.sin(3 * u + 2 * j), 1 + 40 * u ** .85)) * .001 if j < 5 else top + Vector((4 + 14 * u, 2, -24 + 34 * u ** .6)) * .001
            mx.append(Matrix.LocRotScale(p + Vector(q.normal(size=3) * .0004), Quaternion((q.normal(), q.normal(), q.normal(), q.normal())).normalized() if (k % 2) else Quaternion((1, .1 * j, .2, .3 * u)).normalized(), Vector((r * (1.12 + .25 * u), r * .95, r * (.96 - .12 * u))) * .001)); sh.append(on)
        key_hold(o, frames, mx, sh); follow(bd, frames, sh)
    hand = bpy.data.objects.new('ghost_puppet', None); link(hand, col); hand.parent = root; hand.empty_display_size = .01; g = ghost_object(os.path.join(ROOT, 'sim', 'g1.npz'), 'ghost', col, True); g.parent = hand; key_hold(hand, frames, [Matrix.Translation(c) @ shake('ghost', k) @ Matrix.Translation(-c) for k, c in enumerate(Vector(q) for q in X['ghost'].tolist())])
    return obs
ss_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def cameras(root, col):
    for name in X['cams'].tolist():
        F, pos, at, fo_, ln = (X[f'cam|{name}|{k}'] for k in ('f', 'pos', 'at', 'focus', 'lens')); c = link(bpy.data.objects.new(name, bpy.data.cameras.new(name)), col); fo = link(bpy.data.objects.new(name + '_focus', None), col); fo.empty_display_size = .01; c.parent = fo.parent = root; d = c.data; d.sensor_width = 36; d.clip_start, d.clip_end = .01, 200; d.dof.use_dof = True; d.dof.aperture_fstop = float(X[f'cam|{name}|fstop']); d.dof.aperture_blades = 7; d.dof.focus_object = fo; c.rotation_mode = 'QUATERNION'; prev = None
        for f, p, a, u, l in zip(F.tolist(), pos.tolist(), at.tolist(), fo_.tolist(), ln.tolist()):
            q = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y')
            if prev and prev.dot(q) < 0: q.negate()
            prev = q; c.location, c.rotation_quaternion = p, q; d.lens = l; fo.location = u; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); d.keyframe_insert('lens', frame=f); fo.keyframe_insert('location', frame=f)
        c['frames'] = f'{F[0]}-{F[-1]}'; m = bpy.context.scene.timeline_markers.new(name, frame=int(F[0])); m.camera = c
def lights1(root):
    """two small photographer's lights for the toys, apart from everything else so they can be left out: a white card near the lens, a breath of the blue window behind"""
    c = coll('TOYS_GHOST_LIGHTS')
    for name, loc, to, w, size, k in (('toys_fill', (-.46, -.66, .40), (-.02, 0, .05), 1.7, .34, 3300), ('toys_rim', (.52, .42, .34), (0, 0, .06), .75, .22, 9000)):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = w; d.size = size; d.use_temperature = True; d.temperature = k; d.shadow_maximum_resolution = .0003; o = link(bpy.data.objects.new(name, d), c); o.parent = root; o.matrix_local = Matrix.LocRotScale(Vector(loc), (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y'), None)
def main():
    which = int(argv[0]); out = argv[1] if len(argv) > 1 else ('toys_ghost.blend' if which == 1 else 'title_ghost.blend'); t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24; sc.unit_settings.system = 'METRIC'; name = 'TOYS_GHOST' if which == 1 else 'TITLE_GHOST'; col = coll(name); cc = coll(name + '_CAMS'); root = link(bpy.data.objects.new('toys_ghost_root' if which == 1 else 'title_ghost_root', None), col); root.empty_display_size = .05
    if which == 1: scene1(root, col); cameras(root, cc); lights1(root); sc.frame_start, sc.frame_end = 1638, 1824
    else: import title; title.build(root, col, X, mesh_object); cameras(root, cc); sc.frame_start, sc.frame_end = 6145, 6361
    from eidoblend.look.render_settings import apply_auto_enhance
    apply_auto_enhance(sc, 'film', samples=48); sc.render.use_motion_blur = which == 2; sc.frame_set(sc.frame_start)
    for im in bpy.data.images:
        if im.source == 'FILE' and not im.packed_file and im.filepath: im.pack()
        if im.packed_file: im.filepath = '//tex/' + os.path.basename(im.filepath.replace('\\', '/'))
    p = os.path.join(ROOT, out); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=p, compress=True); print('BUILT', out, round(os.path.getsize(p) / 1e6, 1), 'MB', len(bpy.data.objects), 'objects', round(time.time() - t0, 1), 's', flush=True)
if __name__ == '__main__': main()
