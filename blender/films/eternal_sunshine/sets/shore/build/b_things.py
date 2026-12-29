"""marram grass, rocks, groyne posts, wrack, pebbles, driftwood -> parts/things.blend: collections `grass` `rocks` `posts` `wrack`; meshes to be scattered lie in `src_*` (not in the scene)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ground as G
R = np.random.RandomState(11)
def m_grass():
    """dead marram: straw, bleached at the tips, a little green low down; snow on what lies"""
    from b_house import geo, bump, finish
    m, N, o = material('shore_marram'); P, Nn = geo(N); tone = N.attr('tone'); sv = N.attr('sv'); oi = N.node('ShaderNodeObjectInfo'); rnd = E(N, oi.outputs['Random']); a = N.mix((.33, .275, .175), (.50, .445, .325), N.ss(-1, 1, tone)); a = N.mix(a, (.20, .205, .115), N.ss(.35, .0, sv) * .55 + N.ss(.6, .95, tone) * .35); a = a * (rnd * .35 + .78) * N.ss(-.1, .45, sv, .45, 1.0)
    d = N.node('ShaderNodeBsdfPrincipled'); lie = N.ss(.45, .95, N.sep(Nn)[2]) * N.ss(.60, .66, N.noise(P, 5.0, 3.0, .6)); N.put(d.inputs['Base Color'], N.mix(a, (.76, .81, .87), lie * .8)); d.inputs['Roughness'].default_value = .62; d.inputs['Specular IOR Level'].default_value = .3; t = N.node('ShaderNodeBsdfTranslucent'); N.put(t.inputs[0], a * (2.1, 1.80, 1.25)); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.ss(.02, .40, sv, .22, .46)); N.t.links.new(d.outputs[0], mx.inputs[1]); N.t.links.new(t.outputs[0], mx.inputs[2]); finish(N, o, mx.outputs[0]); m.use_backface_culling = False; return m
def tuft(name, n, mat, col, seed, tall=.62, spread=.13, seg=6, wide=.0026, wind=(.80, .30)):
    """one tussock: rolled blades that rise from a tight foot, lean with the wind and hang over"""
    r = np.random.RandomState(seed); V, F, T, S = [], [], [], []; w = np.array(wind)
    for k in range(n):
        a = r.uniform(0, 2 * math.pi); q = spread * math.sqrt(r.random()) * np.array([math.cos(a), math.sin(a)]); l = tall * r.uniform(.45, 1.25); out = np.array([math.cos(a), math.sin(a)]) * r.uniform(.05, .55) + w * r.uniform(.25, 1.0) + r.normal(0, .22, 2); lean = np.hypot(*out); out /= lean + 1e-9; el = math.radians(84) - min(lean, 1.3) * r.uniform(.35, .7); droop = r.uniform(.55, 1.75) * (1.2 if r.random() < .2 else 1); dead = r.random() < .10
        if dead: el = r.uniform(.05, .45); droop = .5
        p = np.array([q[0], q[1], -.03]); sd = np.array([-out[1], out[0], 0]) * wide * r.uniform(.7, 1.5) + np.array([0, 0, r.normal(0, .0006)]); b = len(V); ds = l / seg; e = el; t_ = r.uniform(-1, 1); tw = r.normal(0, .5)
        for i in range(seg + 1):
            t = i / seg; c, s = math.cos(tw * t * 2), math.sin(tw * t * 2); side = sd * c + np.array([out[0] * 0, 0, wide]) * s; f = max(1 - t ** 1.8, .06); V += [p + side * f, p - side * f]; T += [t_, t_]; S += [t, t]; p = p + ds * np.array([out[0] * math.cos(e), out[1] * math.cos(e), math.sin(e)]); e -= droop * (t + .15) * 2.0 / seg
        F += [[b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2] for i in range(seg)]
    return mesh_np(name, V, F, dict(tone=T, sv=S), mat=mat, col=col)
def scatter(name, src, pts, col, sway=0.0):
    """instances of a collection's objects on points: attributes pick, turn, size (and tilt x y)"""
    P = np.asarray(pts, float); inn = G.round_at(P[:, 0], P[:, 1]) < .16                          # what stands where the tower will have stood is a thing of its own (shore.footprints takes it away)
    if inn.any() and not name.endswith('_round'): scatter(name + '_round', src, P[inn], collection('round_things'), sway); P = P[~inn]
    ob = mesh_np(name, P[:, :3], np.zeros((0, 4), int), dict(pick=P[:, 3], turn=P[:, 4], size=P[:, 5], tx=P[:, 6] if P.shape[1] > 6 else 0 * P[:, 0], ty=P[:, 7] if P.shape[1] > 7 else 0 * P[:, 0]), smooth=False, col=col)
    N, I, out = group('SHORE Scatter ' + name, [('Geometry', 'g')], [('Geometry', 'g')], 'GeometryNodeTree'); from b_ground import nattr; ci = N.node('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = src; ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ip = N.node('GeometryNodeInstanceOnPoints'); tp = N.node('GeometryNodeMeshToPoints'); N.t.links.new(I['Geometry'].s, tp.inputs[0]); N.t.links.new(tp.outputs[0], ip.inputs['Points']); N.t.links.new(ci.outputs[0], ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value = True; N.put(ip.inputs['Instance Index'], nattr(N, 'pick')); tx, ty = nattr(N, 'tx'), nattr(N, 'ty')
    if sway: t = E(N, N.node('GeometryNodeInputSceneTime').outputs['Seconds']); P_ = E(N, N.node('GeometryNodeInputPosition').outputs[0], True); g = N.noise(P_ * (.10, .10, .10) + N.xyz(t * -.42, t * -.16, 0.0), 1.0, 2.0, .5) - .42; j = N.noise(P_ * 3.0 + N.xyz(t * 1.1, 0.0, t * .8), 1.0, 1.0, .5) - .5; tx = tx - (g * .55 + j * .25) * sway * .4; ty = ty + (g + j * .5) * sway
    er = N.node('FunctionNodeEulerToRotation') ; N.put(er.inputs[0], N.xyz(tx, ty, nattr(N, 'turn'))); N.t.links.new(er.outputs[0], ip.inputs['Rotation']); s = nattr(N, 'size'); N.put(ip.inputs['Scale'], N.xyz(s, s, s)); go = [n for n in N.t.nodes if n.type == 'GROUP_OUTPUT'][0]; N.t.links.new(ip.outputs[0], go.inputs[0]); md = ob.modifiers.new('Scatter', 'NODES'); md.node_group = N.t; print('BUILT', name, len(P)); return ob
def src(name): c = bpy.data.collections.get(name) or bpy.data.collections.new(name); c.use_fake_user = True; return c
def grass(col):
    from b_ground import air_group
    mat = m_grass(); near, far = src('src_marram_near'), src('src_marram_far'); [tuft('marram_%d' % i, [210, 170, 140, 90, 60][i], mat, near, 40 + i, [.62, .55, .70, .45, .50][i], [.11, .10, .13, .07, .16][i]) for i in range(5)]; [tuft('marram_far_%d' % i, 60, mat, far, 60 + i, .62, .16, 3, .0062) for i in range(3)]
    def place(n, x0, x1, y0, y1, seed, dens):
        r = np.random.RandomState(seed); x = r.uniform(x0, x1, n); y = r.uniform(y0, y1, n); u = y - G.coast(x); d = G.dhouse(x, y); crest = np.exp(-((u - 2.2 - .9 * G.noise(x / 6, 0 * x, 77)) / 2.3) ** 2); clump = G.ss(-.10, .42, G.fbm(x / 3.1, y / 2.6, 601, 3)); hum = G.ss(.10, .75, G.dunes(x, y)); p = np.clip(clump * (.10 + .20 * hum) + hum * (.35 + .65 * clump) + crest * (.25 + .7 * clump) * G.ss(3.8, 6.0, np.abs(x)), 0, 1) * G.ss(7.6, 5.2, u) * G.ss(.35, 1.4, d) * dens
        pa = G.path_line(80); m = d < 14; q = np.stack([x, y], 1); dp = np.full(n, 9.0); dp[m] = np.sqrt(((q[m][:, None] - pa[None]) ** 2).sum(-1)).min(1); p = p * G.ss(.35, .8, dp) * (1 - .93 * ((np.abs(x) < 3.6) & (y > 2.0) & (y < 9))); k = r.random(n) < p; return x[k], y[k], r
    out = []
    x, y, r = place(20000, -26, 34, -52, 8, 71, .55); s = G.drift(x, y); z = G.land(x, y) + np.clip(s * .35, 0, .08); out = np.stack([x, y, z, r.randint(0, 5, len(x)), r.normal(0, .35, len(x)), r.uniform(.70, 1.35, len(x)), r.normal(0, .10, len(x)), r.normal(0, .10, len(x))], 1); scatter('marram', near, out, col, .10)
    x, y, r = place(60000, -150, 150, -150, 60, 72, .75); k = ~((x > -26) & (x < 34) & (y > -52)); x, y = x[k], y[k]; z = G.ground(x, y); k = (y - G.coast(x)) < 6; x, y, z = x[k], y[k], z[k]; out = np.stack([x, y, z, r.randint(0, 3, len(x)), r.normal(0, .5, len(x)), r.uniform(.9, 1.9, len(x)), r.normal(0, .1, len(x)), r.normal(0, .1, len(x))], 1); scatter('marram_far', far, out, col)
    k = 0; r = np.random.RandomState(5); q = r.uniform((150, 80), (255, 232), (1500, 2)); pt = G.point(*q.T); m = (pt > 3.2) & (G.fbm(q[:, 0] / 9, q[:, 1] / 9, 620, 3) > .0); q = q[m]; z = G.land(*q.T) + G.point(*q.T); scatter('marram_point', far, np.stack([q[:, 0], q[:, 1], z, r.randint(0, 3, len(q)), r.normal(0, .5, len(q)), r.uniform(.9, 1.6, len(q)), 0 * z, 0 * z], 1), col)
def load_model(k, into, dark=None, split=False, scale=1.0, flat=False):
    """a scanned CC0 model as one (or several) mesh objects, origin at its middle, standing on 0"""
    from b_house import finish
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SHORE, 'data', 'cc0', k, k + '.gltf')); new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH']; res = []; bpy.context.view_layer.update()
    if not split: 
        with bpy.context.temp_override(active_object=ms[0], selected_editable_objects=ms, selected_objects=ms, object=ms[0]): bpy.ops.object.join() if len(ms) > 1 else None
        ms = ms[:1]
    for o in ms:
        me = o.data; me.transform(o.matrix_world); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); c = (V.min(0) + V.max(0)) / 2; c[2] = V[:, 2].min(); V = (V - c) * scale; me.vertices.foreach_set('co', V.ravel()); me.update(); q = bpy.data.objects.new('m_' + k + ('_%d' % len(res) if split else ''), me); into.objects.link(q); res.append(q); print('BUILT', q.name, len(me.polygons), 'faces, size', np.round(V.max(0) - V.min(0), 2))
        for mt in me.materials:
            if mt is None or mt.get('done'): continue
            mt['done'] = 1; N = NT(mt.node_tree); b = [n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; on = [n for n in mt.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'][0]
            for l in list(on.inputs['Surface'].links): mt.node_tree.links.remove(l)
            if dark:
                g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); z = N.sep(P)[2]; Nz = N.sep(E(N, g.outputs['Normal'], True))[2]; lk = b.inputs['Base Color'].links; c = E(N, lk[0].from_socket, True) if lk else E(N, N.node('ShaderNodeRGB').outputs[0], True); L = N.lum(c); n = N.noise(P, 1.3, 4.0, .6); wet = N.ss(1.6, -.3, z + (n - .5) * 1.5); c = N.mix(N.xyz(L, L, L), c, .45) * dark; c = N.mix(c, c * (.42, .43, .42), wet); lie = N.ss(.42, .72, Nz + (n - .5) * .7) * N.ss(.9, 2.6, z + n * 1.4); weed = N.ss(.5, .7, N.noise(P, 2.7, 4.0, .65)) * N.ss(.3, -.7, z); c = N.mix(c, (.020, .026, .010), weed * .8); N.put(b.inputs['Base Color'], N.mix(c, (.76, .81, .88), lie)); rr = b.inputs['Roughness'].links; N.put(b.inputs['Roughness'], N.mix(N.mix(.8, .28, wet), .62, lie))
            finish(N, on, b.outputs[0])
    for o in new:
        if o.name in bpy.data.objects and o not in res: bpy.data.objects.remove(o)
    return res
def rocks(col):
    big = src('src_rocks'); names = []; D = (.42, .44, .47)
    for k in ('boulder_01', 'namaqualand_boulder_04'): names += load_model(k, big, D)
    for k in ('rock_moss_set_01', 'rock_moss_set_02'): names += load_model(k, big, (.50, .515, .55), split=True)
    order = sorted(o.name for o in big.objects); I = {n: order.index(n) for n in order}; S = {o.name: max(o.dimensions[0], o.dimensions[1]) for o in names}; r = np.random.RandomState(3); P = []; M_ = [n for n in order if 'moss' in n and S[n] > .8]; B_ = ['m_boulder_01', 'm_namaqualand_boulder_04']
    def put(name, x, y, want, turn=None, sink=.25, tilt=.12): z = float(G.land(x, y) + (G.point(x, y) if x > 100 else 0)); s = want / S[name]; P.append((x, y, z - sink * want * .32, I[name], r.uniform(0, 6.28) if turn is None else turn, s, r.normal(0, tilt), r.normal(0, tilt)))
    for k in range(46):                                                                       # what has broken off the ledges lies in heaps at their foot: a few great blocks, many small ones round them
        a = r.uniform(1.6, 5.2); q = r.uniform(36, 50); x0, y0 = G.LIGHT[0] + q * math.cos(a), G.LIGHT[1] + q * math.sin(a); w = 1.1 * math.exp(r.normal(.55, .42)); put(r.choice(B_ * 3 + M_), x0, y0, min(w, 5.0), sink=.42)
        for _ in range(r.randint(2, 7)): b_ = r.uniform(0, 6.28); put(r.choice(B_ * 2 + M_), x0 + math.cos(b_) * w * r.uniform(.6, 1.5), y0 + math.sin(b_) * w * r.uniform(.6, 1.5), w * r.uniform(.15, .5), sink=.35)
    for k in range(26):                                                                       # rocks strewn along the bay
        x = r.uniform(74, 200); u = r.uniform(6, 27); put(r.choice(B_ + M_), x, u + float(G.coast(x)), r.uniform(1.5, 6.5))
    for x, u, w, n in ((31, 27.4, 1.5, M_[0]), (33.4, 28.6, 1.0, M_[1]), (36.2, 29.6, 1.9, B_[1]), (41.5, 27.6, 1.6, B_[0]), (43.0, 28.4, .9, M_[1]), (48, 26.2, 2.2, B_[0]), (50, 27.4, 1.4, M_[2]), (55, 25, 2.8, B_[0]), (57.4, 24.0, 1.6, M_[0]), (61, 14.6, 2.6, B_[1]), (63.2, 16.4, 1.7, M_[2])): put(n, x, u + float(G.coast(x)), w)
    scatter('shore_rocks', big, P, col)
def posts(col):
    """two groynes: oak posts going out into the sea, sea-worn, leaning, weed below, snow on their heads"""
    from b_house import Bag, geo, bump, principled, CC
    m, N, o = material('groyne_oak'); P, Nn = geo(N); x, y, z = N.sep(P); t = N.node('ShaderNodeUVMap'); uv = E(N, t.outputs[0], True); c = N.tex(CC('weathered_planks', 'diff'), uv, ext='REPEAT'); h = N.sep(N.tex(CC('weathered_planks', 'disp'), uv, ext='REPEAT'))[0]; L = N.lum(c); n = N.noise(P, 4.0, 4.0, .6); a, b, _ = N.sep(uv); crk = N.noise(N.xyz(a * 2.0, b * 30.0, 0.0), 1.0, 4.0, .65); col_ = N.mix(N.xyz(L, L, L), c, .6) * 1.2 * (crk * 1.1 + .35); wet = N.ss(.0, -.85, z + (n - .5) * .5); weed = N.ss(-.75, -1.15, z + (n - .5) * .55); col_ = N.mix(col_, col_ * (.45, .43, .42), wet); col_ = N.mix(col_, N.mix((.018, .030, .010), (.050, .062, .018), N.noise(P, 30.0, 3.0, .6)), weed * .9); lie = N.ss(.55, .85, N.sep(Nn)[2]) * N.ss(-.5, -.2, z); principled(N, o, N.mix(col_, (.78, .83, .89), lie), N.mix(N.mix(.85, .32, wet), .62, lie), bump(N, h * .4 + crk * .8 + n * .3, .012), spec=.35)
    B = Bag(); r = np.random.RandomState(9)
    for x0, y0, y1, hh in ((-10.5, 9.5, 47, .95), (33, 10.5, 52, .85), (-43, 9, 44, .9)):
        for y in np.arange(y0, y1, 1.12):
            if r.random() < .07: continue
            x = x0 + r.normal(0, .035) + (y - y0) * .035
            if 13.2 < y < 25.4 and (x0 == -10.5 or abs(y - G.row_y(x)) < 1.6): continue                      # none left standing in the pool where the row of lamps goes
            rad = r.uniform(.085, .125); sand = float(G.land(x, y)); top = G.SEA + .30 + hh * (1 - .55 * (y - y0) / (y1 - y0)) + r.normal(0, .09); top = max(top, sand + .35); k = 14; hs = np.array([sand - .4, sand + .02, sand + (top - sand) * .3, sand + (top - sand) * .6, sand + (top - sand) * .88, top - .012, top, top + .004]); rs = rad * np.array([1.0, .97 - r.uniform(0, .10), .95, .93, .90, .87, .74, .01]); lean = r.normal(0, .045, 2); an = np.arange(k) / k * 2 * math.pi; ph = r.uniform(0, 6.28, 3); V, U = [], []
            for j, (hz, q) in enumerate(zip(hs, rs)):
                w = q * (1 + .07 * np.sin(an * 3 + ph[0]) + .05 * np.sin(an * 5 + ph[1] + hz) + .03 * np.sin(an * 9 + ph[2] + hz * 3)); slant = r.normal(0, .02) if j >= 5 else 0; V += [(x + lean[0] * (hz - sand) + w[i] * math.cos(an[i]), y + lean[1] * (hz - sand) + w[i] * math.sin(an[i]), hz + (.05 * math.cos(an[i] + ph[1]) * q / rad if j >= 5 else 0)) for i in range(k)]; U += [(hz * .5 + ph[0], an[i] * rad * .5 + ph[1]) for i in range(k)]
            F = [[j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i] for j in range(len(hs) - 1) for i in range(k)]; B.add(V, F, U, r.uniform(-1, 1))
    B.mesh('groyne_posts', m, col, True)
def wrack(col):
    """what the last high water left: bladder wrack and strap weed, shells, stones, sticks"""
    from b_house import Bag, geo, bump, principled, finish
    m, N, o = material('wrack_weed'); P, Nn = geo(N); tone = N.attr('tone'); n = N.noise(P, 40.0, 3.0, .6); principled(N, o, N.mix((.020, .018, .010), (.062, .046, .020), N.sat(N.ss(-1, 1, tone) * n * 1.7)), N.mix(.24, .62, n), bump(N, n, .003), spec=.5); S = src('src_wrack'); r = np.random.RandomState(21)
    for i in range(6):                                                                        # a heap: straps and forked fronds lying over each other
        B = Bag()
        def strap(p, a, l, w, lift, depth, tone):
            """one frond: broad, thin, a little crimped, forks and goes on narrower"""
            V, U = [], []; seg = 7; tw = r.uniform(0, 6); p = np.array(p, float)
            for j in range(seg + 1): t = j / seg; a += r.normal(0, .20); d = np.array([math.cos(a), math.sin(a)]); s_ = np.array([-d[1], d[0]]); ww = w * (.55 + .75 * math.sin(math.pi * min(t * .8 + .18, 1))) * (1 + .16 * math.sin(t * 21 + tw)); z = max(lift * (1 - .55 * t) + .004 * math.sin(t * 7 + tw), .0012); V += [(p[0] + s_[0] * ww, p[1] + s_[1] * ww, z + .0035 * math.sin(t * 17 + tw)), (p[0], p[1], z + .0028), (p[0] - s_[0] * ww, p[1] - s_[1] * ww, z - .0030 * math.sin(t * 15 + tw))]; U += [(t, 0), (t, .5), (t, 1)]; p[:2] = p[:2] + d * l / seg
            B.add(V, [[3 * j + c, 3 * j + c + 1, 3 * j + c + 4, 3 * j + c + 3] for j in range(seg) for c in (0, 1)], U, tone)
            if r.random() < .5: q = p - np.append(d * l * .1, 0); k_ = 7; rr = r.uniform(.004, .008); an = np.arange(k_) / k_ * 6.283; W_ = [(q[0] + rr * cr * math.cos(x_), q[1] + rr * cr * math.sin(x_), z + rr * h_) for cr, h_ in ((1, .1), (.8, .8), (.1, 1.15)) for x_ in an]; B.add(W_, [[u_ * k_ + v_, u_ * k_ + (v_ + 1) % k_, (u_ + 1) * k_ + (v_ + 1) % k_, (u_ + 1) * k_ + v_] for u_ in range(2) for v_ in range(k_)], [(0, 0)] * len(W_), min(tone + .4, 1))
            if depth: [strap((p[0], p[1], 0), a + sg * r.uniform(.25, .75), l * r.uniform(.5, .85), w * .72, max(lift * .5, .002), depth - 1, tone) for sg in (-1, 1)]
        for k in range([30, 22, 38, 14, 24, 8][i]): q = r.normal(0, [.15, .10, .22, .07, .12, .04][i], 2) * (1.8, .7); strap((q[0], q[1], 0), r.uniform(0, 6.28), r.uniform(.05, .13), r.uniform(.006, .013), abs(r.normal(0, .016)) * (1.6 if i == 2 else 1), r.randint(1, 3), r.uniform(-1, 1))
        B.mesh('weed_%d' % i, m, S, True)
    def ico(sub):
        import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); return V, np.concatenate([F, F[:, 2:]], 1)
    m2, N, o = material('shore_stone'); P, Nn = geo(N); rnd = E(N, N.node('ShaderNodeObjectInfo').outputs['Random']); tc = N.node('ShaderNodeTexCoord'); Q = E(N, tc.outputs['Object'], True); n = N.noise(Q * 2.0 + N.xyz(rnd * 40.0, 0.0, 0.0), 1.0, 5.0, .6); vein = N.ss(.05, .0, N.m('ABSOLUTE', N.noise(Q * 1.1 + N.xyz(0.0, rnd * 30.0, 0.0), 1.0, 2.0, .5) - .5)) * N.ss(.6, .75, rnd); c = N.mix(N.mix((.070, .072, .078), (.24, .20, .165), N.ss(.2, .9, rnd)), (.36, .345, .32), N.ss(.55, .9, N.m('FRACT', rnd * 7.0))); principled(N, o, N.mix(c * (n * 1.0 + .5), (.6, .6, .58), vein * .7), N.mix(.30, .62, n), bump(N, n, .02), spec=.45); ST = src('src_stones')
    for i in range(6):
        V, F = ico(3); s_ = r.uniform(.6, 1.0, 3); s_[2] *= .55; V = V * s_; V = V * (1 + .20 * G.noise(V[:, 0] * 1.1 + i * 7, V[:, 1] * 1.1 + V[:, 2], 700 + i) + .05 * G.noise(V[:, 0] * 3 + i, V[:, 1] * 3 + V[:, 2] * 2, 720 + i))[:, None]; mesh_np('stone_%d' % i, V, F, mat=m2, col=ST)
    m3, N, o = material('shore_shell'); P, Nn = geo(N); rnd = E(N, N.node('ShaderNodeObjectInfo').outputs['Random']); sv = N.attr('sv'); principled(N, o, N.mix(N.mix((.72, .68, .60), (.50, .36, .27), N.ss(.5, .9, rnd)), (.10, .11, .16), N.ss(.80, .86, rnd)) * (N.m('SINE', sv * 60.0) * .10 + .92), .38, spec=.5); SH = src('src_shells')
    for i in range(3):                                                                        # one half of a cockle / a mussel
        nu, nv = 25, 12; V, S_ = [], []
        for a in range(nv + 1):
            for b in range(nu): t = a / nv; ph = (b / (nu - 1) - .5) * math.pi * [.95, 1.0, .55][i]; rib = 1 + (.022 * math.cos(b * math.pi) if i < 2 else 0); rr = t * rib; V.append((rr * math.sin(ph) * [1.05, 1.15, .62][i], rr * math.cos(ph) * [1, .9, 1.45][i] - .5, [.46, .38, .42][i] * math.sin(math.pi * .5 * min(1, 1.35 - 1.15 * t ** 2 if t > .5 else 1.0)) * (1 - t ** 3.2) ** .6 * (1 - .25 * (2 * ph / math.pi) ** 2))); S_.append(t)
        F = [[a * nu + b, a * nu + b + 1, (a + 1) * nu + b + 1, (a + 1) * nu + b] for a in range(nv) for b in range(nu - 1)]; mesh_np('shell_%d' % i, V, F, dict(sv=S_), mat=m3, col=SH)
    clear = lambda x, y: (x > 1.55) & (x < 5.75) & (y > 10.4) & (y < 13.6)                    # nothing big where I kneel and write
    def along(n, x0, x1, seed, w=.32, off=11.15): r = np.random.RandomState(seed); x = r.uniform(x0, x1, n); u = off + .55 * G.noise(x / 2.3, 0 * x + 3.3, 55) + .30 * G.noise(x / 6.1, 0 * x, 57) + r.normal(0, w, n) * (.4 + G.ss(-.3, .5, G.noise(x / 1.3, 0 * x, 58))); return r, x, u + G.coast(x)
    r, x, y = along(520, -46, 62, 1); k = ~clear(x, y) & (G.noise(x / 1.9, 0 * x + 5, 59) > -.25); x, y = x[k], y[k]; scatter('wrack_weed', S, np.stack([x, y, G.land(x, y) + .002, r.randint(0, 6, len(x)), r.normal(0, .5, len(x)), r.uniform(.6, 1.5, len(x)), 0 * x, 0 * x], 1), col)
    r, x, y = along(2600, -46, 62, 2, .75, 11.6); far = r.random(len(x)) < .4; y = np.where(far, y + r.uniform(0, 5, len(x)), y); s_ = np.exp(r.normal(-4.35, .55, len(x))); s_ = np.where(clear(x, y), np.minimum(s_, .011), s_); k = ~(clear(x, y) & (y > 11.95) & (r.random(len(x)) < .85)); x, y, s_ = x[k], y[k], s_[k]; scatter('pebbles', ST, np.stack([x, y, G.land(x, y) - s_ * .12, r.randint(0, 6, len(x)), r.uniform(0, 6.28, len(x)), s_, r.normal(0, .2, len(x)), r.normal(0, .2, len(x))], 1), col)
    r, x, y = along(900, -46, 62, 3, .60, 11.5); s_ = r.uniform(.008, .024, len(x)); k = ~(clear(x, y) & (y > 11.95) & (r.random(len(x)) < .8)); x, y, s_ = x[k], y[k], s_[k]; up = r.random(len(x)) < .3; scatter('shells', SH, np.stack([x, y, G.land(x, y) + .001 + up * s_ * .4, r.randint(0, 3, len(x)), r.uniform(0, 6.28, len(x)), s_, np.where(up, 3.05, 0) + r.normal(0, .15, len(x)), r.normal(0, .15, len(x))], 1), col)
    W = src('src_wood'); load_model('dead_tree_trunk_02', W, (.62, .62, .64)); load_model('dry_branches_medium_01', W, (.75, .75, .76), split=True); order = sorted(o.name for o in W.objects); r = np.random.RandomState(8); P = []; S_ = {o.name: max(o.dimensions[:2]) for o in W.objects}
    for x, u, n, w, a in [(-6.2, 11.3, 'm_dead_tree_trunk_02', 2.6, .35), (17.5, 10.9, 'm_dead_tree_trunk_02', 3.4, 2.7), (-24, 11.4, 'm_dead_tree_trunk_02', 2.0, 1.1)] + [(r.uniform(-34, 40), 11.2 + r.normal(0, .35), r.choice([o for o in order if 'branch' in o]), r.uniform(.25, .9), r.uniform(0, 6.28)) for _ in range(34)]:
        if clear(x, u): continue
        s_ = w / S_[n]; P.append((x, u, float(G.land(x, u)) - (.105 if 'trunk' in n else .03) * w, order.index(n), a, s_, .10 if 'trunk' in n else 0, -.06 if 'trunk' in n else 0))
    scatter('driftwood', W, P, col)
def build():
    from b_ground import air_group
    sc = reset(); air_group(); [f(collection(n)) for n, f in (('grass', grass), ('rocks', rocks), ('posts', posts), ('wrack', wrack))]; save('things.blend'); print('SAVED parts/things.blend')
if __name__ == '__main__': build()
