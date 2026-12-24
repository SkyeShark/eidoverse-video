"""_fire.py: what the things seen closest are made of: grids with their own normals, glaze, tea, wax, flame, forged iron, silk. Used by table.py and lights.py; every level (film, game, vr) takes fewer rows of the same forms.
One flame = one closed hull whose picture is worked out for every pixel from how near the line of sight passes the flame's axis and at what height: a soft drop from every side, never an outline of flat faces."""
WARE = None
def page_file(page, k):
    """the page of this level: 4K in the film, 2K on a desktop, 1K in a headset"""
    f = os.path.join(PG, f"{page}{'_1k' if VR else '_2k' if GAME else ''}_{k}.png"); return f if os.path.exists(found(f)) else os.path.join(PG, f'{page}_{k}.png')
def lv(film, game, vr): return vr if VR else game if GAME else film
def grid(name, P, m, N=None, UV=None, closed=True, attrs=None, flip=False):
    """a sheet of quads from points (rows, columns, 3); the last column repeats the first when closed. Normals may come from a finer form than the mesh"""
    P = np.asarray(P, 'f8'); R_, C_ = P.shape[:2]; i = (np.arange(R_ - 1)[:, None] * C_ + np.arange(C_ - 1)[None]).reshape(-1); f = np.stack([i, i + 1, i + C_ + 1, i + C_], 1); f = f[:, ::-1] if flip else f
    V = P.reshape(-1, 3); a, b, c, d_ = (V[f[:, k]] for k in range(4)); ok = (np.linalg.norm(np.cross(c - a, d_ - b), axis=1) > 1e-13); f = f[ok]; d = bpy.data.meshes.new(name); d.vertices.add(len(V)); d.vertices.foreach_set('co', V.astype('f4').reshape(-1)); d.loops.add(len(f) * 4); d.loops.foreach_set('vertex_index', f.reshape(-1).astype('i4')); d.polygons.add(len(f)); d.polygons.foreach_set('loop_start', np.arange(0, len(f) * 4, 4, 'i4')); d.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    if UV is not None: d.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(UV, 'f4').reshape(-1, 2)[f.reshape(-1)].reshape(-1))
    for k, v in (attrs or {}).items(): d.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.broadcast_to(np.asarray(v, 'f4'), (R_, C_)).reshape(-1))
    d.update(calc_edges=True); N = grid_normals(P, closed) * (-1 if flip else 1) if N is None else np.asarray(N, 'f8'); d.normals_split_custom_set_from_vertices(N.reshape(-1, 3).astype('f4').tolist()); d.materials.append(m); o = bpy.data.objects.new(name, d); col.objects.link(o); return o
def grid_normals(P, closed=True):
    G = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1) if closed else P; du = np.gradient(G, axis=1); du = du[:, 1:-1] if closed else du; n = np.cross(du, np.gradient(P, axis=0)); l = np.linalg.norm(n, axis=-1, keepdims=True); bad = l[..., 0] < 1e-14; n = n / np.maximum(l, 1e-16)
    if bad.any(): good = np.where(~bad.any(1))[0]; [n.__setitem__(r, n[good[np.argmin(abs(good - r))]].mean(0)) for r in np.where(bad.any(1))[0]]; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
    return n
def melt(objs, name):
    """several grids become one object that keeps all their layers (uv, lit, wear ...)"""
    keys = sorted({a.name for o in objs for a in o.data.attributes if a.domain == 'POINT' and a.data_type == 'FLOAT'}); V, N, U, F, A, MI, ms, off = [], [], [], [], {k: [] for k in keys}, [], [], 0
    for o in objs:
        d = o.data; n = len(d.vertices); co = np.empty(n * 3, 'f4'); d.vertices.foreach_get('co', co); M = np.array(o.matrix_basis); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; no = np.empty(len(d.loops) * 3, 'f4'); d.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); li = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', li); u = np.zeros(len(d.loops) * 2, 'f4'); d.uv_layers.get('uv') and d.uv_layers['uv'].data.foreach_get('uv', u); st = np.empty(len(d.polygons), 'i4'); d.polygons.foreach_get('loop_start', st)
        V.append(co); N.append(no); U.append(u); F.append((li + off, st)); off += n; k_ = [ms.index(m) if m in ms else (ms.append(m), len(ms) - 1)[1] for m in d.materials]; mi = np.empty(len(st), 'i4'); d.polygons.foreach_get('material_index', mi); MI.append(np.array(k_, 'i4')[mi])
        for k in keys: v = np.zeros(n, 'f4'); (a := d.attributes.get(k)) and a.data.foreach_get('value', v); A[k].append(v)
        bpy.data.objects.remove(o)
    d = bpy.data.meshes.new(name); d.vertices.add(off); d.vertices.foreach_set('co', np.concatenate(V).reshape(-1)); li = np.concatenate([f[0] for f in F]); lo = np.cumsum([0] + [len(f[0]) for f in F])[:-1]; st = np.concatenate([f[1] + q for f, q in zip(F, lo)]); d.loops.add(len(li)); d.loops.foreach_set('vertex_index', li); d.polygons.add(len(st)); d.polygons.foreach_set('loop_start', st.astype('i4')); d.polygons.foreach_set('use_smooth', np.ones(len(st), bool)); d.polygons.foreach_set('material_index', np.concatenate(MI)); d.uv_layers.new(name='uv').data.foreach_set('uv', np.concatenate(U))
    for k in keys: d.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(A[k]))
    d.update(calc_edges=True); N = np.concatenate(N); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); d.normals_split_custom_set(N.tolist()); [d.materials.append(m) for m in ms]; o = bpy.data.objects.new(name, d); col.objects.link(o); return o
def around(prof, m, name, n=48, at=(0, 0, 0), warp=None, attrs=None, uvk=(1., 1.)):
    """a turned thing with its own normals; prof = [(r, z)] metres; warp(theta, r, z) -> r, z lets the hand show; the grain or hammer runs true to size"""
    p = np.asarray(prof, 'f8'); t = np.linspace(0, math.tau, n + 1); r, z = np.repeat(p[:, :1], n + 1, 1), np.repeat(p[:, 1:], n + 1, 1); T_ = np.repeat(t[None], len(p), 0)
    if warp: r, z = warp(T_, r, z)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; g = math.tau * p[:, 0].max(); o = grid(name, np.stack([r * np.cos(T_), r * np.sin(T_), z], -1), m, UV=np.stack([T_ / math.tau * round(max(1, g * uvk[0])) if g * uvk[0] > 1 else T_ / math.tau * g * uvk[0], np.repeat(s[:, None], n + 1, 1) * uvk[1]], -1), attrs=attrs); o.location = at; return o
def flow(P, step=None, n=6):
    """a flowing line through points, k points a stretch"""
    return np.array([tuple(p) for p in bent(P, 1., n * (2 if GAME else 1))[0]])
def round_edges(prof, r=.0006, n=3):
    """breaks the corners of a turned profile: every inner corner becomes a small arc of n points"""
    if GAME: return prof
    p = [np.array(q, 'f8') for q in prof]; o = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); cos = float(u @ w / (lu * lw + 1e-12))
        if cos < -.985 or min(lu, lw) < 1e-5: o.append(b); continue
        q = min(r, .45 * lu, .45 * lw); s, e = b + u / lu * q, b + w / lw * q; k = 2 if GAME else n; o += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, k)]
    return [tuple(q) for q in o + [p[-1]]]
class Hum:
    """soft noise round a closed ring (theta) and along a height z; smooth, the same for the same seed"""
    def __init__(s, seed, k=(1, 2, 3, 5, 8, 13), fall=.75, lz=.02): r = np.random.default_rng(seed); s.k = np.array(k); s.a = r.normal(0, 1, (len(k), 2)) * (np.arange(1, len(k) + 1) ** -fall)[:, None]; s.f = r.uniform(.3, 1.6, len(k)) / lz * np.linspace(.5, 1.5, len(k)); s.p = r.uniform(0, 6.28, (len(k), 2)); s.n = math.sqrt((s.a ** 2).sum() / 2)
    def __call__(s, t, z=0.): return sum(a[0] * np.cos(k * t + p[0] + 1.3 * np.sin(f * z + p[1])) + a[1] * np.sin(k * t + p[1] + f * z) for k, a, f, p in zip(s.k, s.a, s.f, s.p)) / s.n


# ================================================================================================ materials
def layer(s, name, low=0.):
    """a layer the forms carry (wear, lit, deep ...); the light levels have it baked into their pages and take a plain number"""
    return low if GAME else s.node('Attribute', 'Fac', attribute_name=name)
def baked(name, page, light=0., rough=1.):
    """a surface whose colour, relief, roughness, metal and own light lie on pages (assets/pages/low.py): the light levels' twin of a recipe below"""
    s = Shade(name); u = s.uv(); p = lambda k, d: s.image(page_file(page, k), u, d); o = p('orm', True); s.set(color=s.mix(.8, p('colour', False), s.rgb(o, 0), 'MULTIPLY'), rough=s.mul(s.rgb(o, 1), rough), metal=s.rgb(o, 2), normal=s.relief(p('normal', True)))
    if light: s.set(emit=p('light', False), power=s.mul(s.glow(), light))
    return s.m
def at_flame(s, at, ref=.12):
    """how a wall between a point and a flame lets light through: direction and nearness of a flame that stands at a known place (world metres). Gives (facing away 0..1, 1 / distance squared in units of ref)"""
    L = s.node('VectorMath', out=0, ins={0: at, 1: s.pos()}, operation='SUBTRACT'); d2 = s.node('VectorMath', out=1, ins={0: L, 1: L}, operation='DOT_PRODUCT'); n = s.node('VectorMath', out=0, ins={0: L}, operation='NORMALIZE'); c = s.node('VectorMath', out=1, ins={0: s.nrm(), 1: n}, operation='DOT_PRODUCT'); return s.math('MULTIPLY', s.sub(.30, c), 1 / 1.30, clamp=True), s.math('DIVIDE', ref * ref, s.max(d2, .0016))
def glazed(name, page, through, watts=9., flame_at=(0, 0, 0), sss=.0, coat=.35, rough=1.):
    """a glazed wall from its page; the candle's light comes through where it is thin (blue channel of the page)"""
    s = Shade(name); u = s.uv(); p = lambda k, d: s.image(page_file(page, k), u, d); o = p('orm', True); c = p('colour', False)
    if GAME:
        s.set(color=s.mix(.6, c, s.rgb(o, 0), 'MULTIPLY'), rough=s.rgb(o, 1), normal=s.relief(p('normal', True), 1.), ior=1.52)
        if os.path.exists(found(os.path.join(PG, f'{page}_light.png'))): s.set(emit=s.image(os.path.join(PG, f'{page}_light.png'), u, False), power=s.mul(s.glow(), 4.))
        return s.m
    back, near = at_flame(s, flame_at); k = watts / (4 * math.pi ** 2) / .0144
    return s.set(color=s.mix(.6, c, s.rgb(o, 0), 'MULTIPLY'), rough=s.mul(s.rgb(o, 1), rough), normal=s.relief(p('normal', True), 1.), ior=1.52, coat=coat, coat_rough=.045, sss=sss, sss_radius=(.004, .002, .0012), sss_scale=1., emit=s.mix(1., c, through, 'MULTIPLY'), power=s.mul(s.mul(s.mul(s.mul(back, near), s.rgb(o, 2)), k), s.glow()))
def tea_mat(name, k=(16., 52., 170.), white=(.80, .74, .62)):
    """tea: clear and red-gold; what one sees is the white wall under it through twice the depth (attribute 'deep', metres). Its edge climbs the wall and is almost clear"""
    s = Shade(name)
    if GAME: return s.set(color=(.115, .030, .008), rough=.03, ior=1.33)
    d = s.mul(layer(s, 'deep'), -2.1); c = s.node('CombineColor', ins={i: s.mul(s.node('Math', ins={0: s.mul(d, k[i])}, operation='EXPONENT'), white[i]) for i in range(3)}); return s.set(color=c, rough=.012, ior=1.33, spec=.5)
def iron_mat(name='forged_iron', tint=(.030, .027, .025), rust=.35):
    """hammered black iron: fire scale, planished dents, edges rubbed grey, a little rust in the hollows, a film of old wax"""
    s = Shade(name); g = s.pos(); big, fine = s.noise(38., g, 5.), s.noise(420., g, 4.); dents = s.node('TexVoronoi', ins={'Vector': g, 'Scale': 95., 'Smoothness': .6}, feature='SMOOTH_F1'); w = layer(s, 'wear', .16); rub = s.span(s.add(w, s.mul(s.sub(s.noise(70., g, 6.), .5), .9)), .42, 1.05); k = s.mix(s.span(big, .3, .75), [v * .8 for v in tint], [v * 1.35 for v in tint]); k = s.mix(s.mul(s.span(s.noise(24., g, 8.), .56, .74), rust), k, (.105, .036, .013)); k = s.mix(rub, k, (.20, .18, .16))
    return s.set(color=k, metal=s.lerp(rub, .5, 1.), rough=s.lerp(rub, s.span(big, .3, .7, .40, .56, smooth=False), .32), normal=s.bump(s.add(s.mul(dents, 1.), s.mul(fine, .035)), .0012, strength=.8))
def brass_mat(name='old_brass'):
    """brass that has hung in the open for years: brown in the hollows, gold where a sleeve rubs it"""
    s = Shade(name); g = s.pos(); a, b = s.noise(22., g, 7.), s.noise(160., g, 5.); w = layer(s, 'wear', .25); k = s.mix(s.span(a, .32, .70), (.46, .235, .062), (.80, .50, .165)); k = s.mix(s.span(s.add(w, s.mul(s.sub(b, .5), .8)), .4, .9), k, (.93, .66, .28)); k = s.mix(s.span(s.noise(9., g, 9.), .60, .78, 0., .55), k, (.10, .055, .025))
    return s.set(color=s.mix(1., k, s.span(s.tone(), 0., 1., .88, 1.1, smooth=False), 'MULTIPLY'), metal=1., rough=s.span(b, .25, .75, .22, .40, smooth=False), normal=s.bump(s.add(s.mul(b, .5), a), .0006, strength=.5))
def wax_mat(name='candle_wax'):
    """red wax: the flame above lights it from within, orange where it is near and thin, dying to dark red a few centimetres down (attribute 'lit', 1 beside the flame). Molten where 'wet' is 1"""
    if GAME: return baked(name, 'wax', 1.45)
    s = Shade(name); lit = s.node('Attribute', 'Fac', attribute_name='lit'); wet = s.node('Attribute', 'Fac', attribute_name='wet'); x = s.noise(130., s.obj(), 5.); y = s.noise(28., s.obj(), 4.); c = s.mix(y, (.36, .020, .012), (.47, .034, .020)); c = s.mix(s.span(x, .62, .80, 0., .22), c, (.62, .20, .14)); e = s.stops(lit, (0., (.0, .0, .0)), (.10, (.10, .003, .0012)), (.34, (.55, .030, .006)), (.62, (1., .135, .010)), (.84, (1., .30, .022)), (1., (1., .43, .050)))
    fh = s.node('Attribute', 'Fac', attribute_name='fh', attribute_type='OBJECT'); Lv = s.node('VectorMath', out=0, ins={0: s.node('CombineXYZ', ins={2: fh}), 1: s.obj()}, operation='SUBTRACT'); d2 = s.node('VectorMath', out=1, ins={0: Lv, 1: Lv}, operation='DOT_PRODUCT'); ndl = s.math('MULTIPLY', s.node('VectorMath', out=1, ins={0: s.node('VectorMath', out=0, ins={0: Lv}, operation='NORMALIZE'), 1: s.node('TexCoord', 'Normal')}, operation='DOT_PRODUCT'), 1., clamp=True); nz = s.xyz(s.node('TexCoord', 'Normal'), 2); e = s.mix(1., e, s.math('MINIMUM', s.max(s.add(1., s.mul(nz, .80)), .40), 1.65), 'MULTIPLY'); hit = s.mul(ndl, s.math('DIVIDE', .00036, s.max(d2, .0005))); Vo = s.node('VectorMath', out=0, ins={0: s.node('VectorTransform', ins={0: s.node('NewGeometry', 'Incoming')}, vector_type='VECTOR', convert_from='WORLD', convert_to='OBJECT')}, operation='NORMALIZE'); Hv = s.node('VectorMath', out=0, ins={0: s.node('VectorMath', out=0, ins={0: Vo, 1: s.node('VectorMath', out=0, ins={0: Lv}, operation='NORMALIZE')}, operation='ADD')}, operation='NORMALIZE'); gl = s.mul(s.pow(s.math('MULTIPLY', s.node('VectorMath', out=1, ins={0: Hv, 1: s.node('TexCoord', 'Normal')}, operation='DOT_PRODUCT'), 1., clamp=True), 46.), s.math('MULTIPLY', s.math('DIVIDE', .00042, s.max(d2, .0002)), 1., clamp=True)); e = s.mix(1., e, s.mix(s.math('MULTIPLY', s.add(hit, 0.), 1., clamp=True), (0., 0., 0.), (1., .20, .045)), 'ADD'); e = s.mix(1., e, s.mix(gl, (0., 0., 0.), (1., .62, .30)), 'ADD')
    return s.set(color=s.mix(wet, c, (.30, .020, .008)), rough=s.lerp(wet, s.span(x, .3, .7, .30, .42, smooth=False), .035), ior=1.44, coat=s.mul(wet, .6), coat_rough=.02, normal=s.bump(s.add(x, s.mul(y, 1.5)), .0004, strength=.35), sss=.25, sss_radius=(.008, .002, .001), sss_scale=1., emit=e, power=s.mul(s.glow(), .86))
H_FLAME = .041      # a candle flame from its root on the wick to its tip
def flame_mat(name='flame_soft', power=7.0):
    """worked out along the line of sight (object space, metres, z = 0 at the flame's root). Object properties: sway_x, sway_y bend the tip (metres), glow = object colour alpha"""
    s = Shade(name); s.m.surface_render_method = 'BLENDED'; s.m.use_backface_culling = True; s.n.remove(s.b); vm = lambda op, a, b=None, out=0, **k: s.node('VectorMath', out=out, ins={i: v for i, v in ((0, a), (1, b)) if v is not None} | ({'Scale': k['by']} if 'by' in k else {}), operation=op)
    P = s.obj(); V = vm('NORMALIZE', s.node('VectorTransform', ins={0: s.node('NewGeometry', 'Incoming')}, vector_type='VECTOR', convert_from='WORLD', convert_to='OBJECT')); oa = lambda k: s.node('Attribute', 'Fac', attribute_name=k, attribute_type='OBJECT'); sx, sy = oa('sway_x'), oa('sway_y'); flat = s.node('CombineXYZ', ins={0: s.xyz(V, 0), 1: s.xyz(V, 1), 2: 0.}); vv = s.max(vm('DOT_PRODUCT', flat, flat, 1), .12)
    def axis(z): q = s.math('MULTIPLY', z, 1 / H_FLAME, clamp=True); q = s.mul(s.mul(q, q), s.sub(1.6, s.mul(q, .6))); return s.node('CombineXYZ', ins={0: s.mul(sx, q), 1: s.mul(sy, q), 2: 0.})
    z = s.xyz(P, 2)
    for _ in range(2): D = vm('SUBTRACT', P, axis(z)); t = s.math('DIVIDE', vm('DOT_PRODUCT', D, flat, 1), vv); z = s.sub(s.xyz(P, 2), s.mul(s.xyz(V, 2), t))
    D = vm('SUBTRACT', P, axis(z)); t = s.math('DIVIDE', vm('DOT_PRODUCT', D, flat, 1), vv); e = vm('SUBTRACT', D, vm('SCALE', flat, by=t)); b = s.math('SQRT', s.add(s.pow(s.xyz(e, 0), 2.), s.pow(s.xyz(e, 1), 2.))); h = s.mul(z, 1 / H_FLAME)
    R = s.n.new('ShaderNodeFloatCurve'); c = R.mapping.curves[0]; pts = [(0, .0), (.03, .34), (.09, .64), (.18, .89), (.28, 1.), (.41, 1.), (.54, .93), (.67, .78), (.79, .575), (.89, .36), (.955, .19), (1., .0)]; c.points[0].location, c.points[1].location = pts[0], pts[-1]; [c.points.new(*q) for q in pts[1:-1]]; R.mapping.update(); s.put(R.inputs[1], h); q = s.math('DIVIDE', b, s.max(s.mul(R.outputs[0], .0077), .00012))      # 0 on the axis, 1 at the rim
    inside = s.mul(s.span(h, .0, .03), s.span(h, 1., .955)); body = s.mul(s.span(q, 1.04, .50), s.mul(s.span(h, .10, .40), inside)); heart = s.mul(s.span(q, .95, .10), s.mul(s.span(h, .46, .16), s.span(h, .02, .08))); veil = s.mul(s.mul(s.span(q, .62, .93), s.span(q, 1.08, .94)), s.mul(s.span(h, .46, .12), s.span(h, .0, .05)))
    bright = s.mul(body, s.span(h, .14, .54, .16, 1.)); hot = s.mix(s.span(q, .18, .84), (1., .66, .20), (1., .245, .012)); hot = s.mix(s.span(h, .50, .20), hot, (1., .215, .010)); hot = s.mix(s.span(h, .70, 1.), hot, (1., .36, .035)); rimd = s.mul(s.span(q, .30, .98, 1., .30), s.span(h, .66, 1., 1., .62)); E = lambda c_, st: s.node('Emission', ins={0: c_, 1: s.mul(st, s.glow())}); add = lambda a, b_: s.node('AddShader', ins={0: a, 1: b_})
    light = add(E(hot, s.mul(s.mul(bright, rimd), power)), add(E((1., .30, .06), s.mul(heart, .34)), E((.018, .13, .90), s.mul(veil, .34)))); cover = s.math('MULTIPLY', s.add(s.mul(bright, .96), s.mul(heart, .10)), s.math('MINIMUM', s.glow(), 1.), clamp=True); g = s.sub(1., cover); s.l.new(add(s.node('BsdfTransparent', ins={0: s.node('CombineColor', ins={0: g, 1: g, 2: g})}), light), s.o.inputs[0]); return s.m
def ember_mat(name='wick'):
    """a burnt wick: matt black, crumbled, glowing at its tip ('lit')"""
    if GAME: return mat(name, (.014, .011, .010), .9)
    s = Shade(name); x = s.noise(900., s.obj(), 4.); lit = s.node('Attribute', 'Fac', attribute_name='lit'); return s.set(color=s.mix(s.span(lit, -1., -.2), (.20, .07, .035), (.012, .010, .009)), rough=.9, normal=s.bump(x, .0006, strength=.8), emit=s.mix(s.span(lit, .5, 1.), (1., .07, .005), (1., .30, .05)), power=s.mul(s.mul(s.span(s.add(lit, s.mul(s.sub(x, .5), 1.1)), .45, .95), 4.2), s.glow()))
FX = {}
def fx(k):
    """the materials above, made once a part"""
    if k not in FX: FX[k] = dict(IRON=iron_mat, BRASS=brass_mat, WAX=wax_mat, FLAME=flame_mat, WICK=ember_mat, CORE=lambda: core_mat())[k]()
    return FX[k]
def core_mat(name='flame_core'):
    """a small solid drop inside the flame: the camera never sees it (the soft flame covers it), but tea, glaze and lacquer mirror it, for mirrors see only solid things"""
    s = Shade(name); s.n.remove(s.b); s.l.new(s.node('Emission', ins={0: (1., .60, .20), 1: s.mul(s.glow(), 3.4)}), s.o.inputs[0]); return s.m


# ================================================================================================ candle
_SELF = None
def own_light(lamps, objs):
    """the wax of a candle glows by its own rule (WAX); the lamps of the flames leave it out, for a flame is far too near to its own wax for a camera's film"""
    global _SELF
    if _SELF is None: _SELF = bpy.data.collections.new(col.name + '_wax_not_lit_by_flames')
    for o in objs:
        if o.name not in _SELF.objects: _SELF.objects.link(o); _SELF.collection_objects[-1].light_linking.link_state = 'EXCLUDE'
    for l_ in lamps: l_.light_linking.receiver_collection = _SELF
def drip_field(r, h, seed, n_drips, breach):
    """thickness of the frozen runs over the round of a candle, laid over each other in layers: broad where they left the rim, a neck, a heavy bead at the end; most come over the lowest place of the rim"""
    q = np.random.default_rng(seed); D = []; k = min(1., r / .0165)
    for i in range(n_drips): new = i < max(2, round(n_drips * .45)); a = breach + q.normal(0, .34) if new else q.uniform(0, math.tau); L = h * (q.uniform(.38, 1.22) if new else q.uniform(.16, .85)); D.append((a, L, q.uniform(.0024, .0041) * k, q.uniform(.0018, .0031) * k, q.uniform(-.0022, .0022) * k, q.uniform(0, 6.28)))
    def f(t, z):
        tot = 0.
        for a, L, w, th, lean, ph in D: y = h - z; u = y / L; c = a + (lean * (y / .02) + .0011 * k * np.sin(y * 130 + ph) * np.clip(y / .01, 0, 1)) / r; d = ((t - c + math.pi) % math.tau - math.pi) * r; sb = max(.0042 * k / L, .035); bead = np.exp(-((u - 1 + sb) / (sb * 1.15)) ** 2); wid = w * (.60 + .75 * np.exp(-u * 4.5) + .42 * bead); hgt = th * (.46 + .20 * np.exp(-u * 6) + .72 * bead); end = np.clip((1. + .0022 * k / L - u) / (.0042 * k / L), 0, 1); end = np.sqrt(np.clip(1 - (1 - end) ** 2, 0, 1)) * np.clip((y + .002) / .003, 0, 1); tot = tot + (hgt * end * np.maximum(0, 1 - (d / wid) ** 2) ** .62) ** 2.2
        return tot ** (1 / 2.2)
    return f, D
CAN = {}
def candle2(p, r, h, name, watts=9., seed=0, foot=1.55, drips=9, lean=(0., 0.), fine=1., lamp_too=True, turn=0., flame_k=1.):
    """a red candle that has burnt for hours: a cup of molten wax round the wick, a rim that ran over at one side, frozen runs in layers, a foot melted fast to what it stands on. p = middle of the foot (world); lean = tilt in radians. Returns the lamp"""
    key = (r, h, seed, foot, drips, fine); M_ = Matrix.Translation(Vector(p)) @ Matrix.Rotation(lean[0], 4, 'X') @ Matrix.Rotation(lean[1], 4, 'Y') @ Matrix.Rotation(turn, 4, 'Z')
    if key not in CAN: CAN[key] = _candle_mesh(*key)
    d1, d2, root = CAN[key]; wax_o, wk = (bpy.data.objects.new(name + k, d) for k, d in (('_wax', d1), ('_wick', d2)))
    for o in (wax_o, wk): col.objects.link(o); o.matrix_world = M_; keep(o)
    wax_o['fh'] = h + .022; fl = flame_at(M_ @ root, name, flame_k); own_light([], [wax_o, wk])
    if not lamp_too: return fl, None
    l_ = lamp(fl.location + Vector((0, 0, H_FLAME * .60)), (1, .52, .20), watts, .0095, name + '_light'); l_.data.specular_factor = .12; l_.data.volume_factor = 0.; own_light([l_], []); return fl, l_
def _candle_mesh(r, h, seed, foot, drips, fine):
    if GAME:      # the same candle in a few rings: its runs, its glow and its pool lie on the page 'wax'
        big = r > .016; q = np.random.default_rng(seed); n = (16 if big else 9) if not VR else (10 if big else 6); t = np.linspace(0, math.tau, n + 1); hr = Hum(seed + 2, (1, 2, 3), .8); lvl = h - .0046; rim = h + .0012 * hr(t) - .003 * np.exp(-(((t - q.uniform(0, 6.28) + math.pi) % math.tau - math.pi) / .5) ** 2); fr = r * foot * (1 + .10 * hr(t + 1.1)); one = np.ones_like(t); side = [(fr, .0001 * one), (fr * .90, .0034 * one), (r * 1.09 * one, .0100 * one), (r * 1.04 * one, h * .55 * one), (r * 1.03 * one, rim - .008), (r * 1.05 * one, rim - .0012)] if not VR else [(fr, .0001 * one), (r * 1.10 * one, .0090 * one), (r * 1.05 * one, rim - .0008)]; top = [(r * .90 * one, rim), (r * .74 * one, lvl * one), (.0004 * one, lvl * one)] if not VR else [(r * .85 * one, rim - .001), (.0004 * one, lvl * one)]
        P = np.stack([np.stack([a * np.cos(t), a * np.sin(t), b], -1) for a, b in side + top]); V = np.stack([np.clip(.9 - (rim - b) / .160 * .9, .004, .899) for a, b in side] + [np.full_like(t, x) for x in np.linspace(.915, .99, len(top))]); U = np.stack([np.broadcast_to(t / math.tau, V.shape), V], -1); w = grid('candle_wax', P, fx('WAX'), UV=U); wl = .0115; k = np.array([[0, 0, lvl - .001], [.0003, 0, lvl + wl * .5], [.0022, .0005, lvl + wl]]) if not VR else np.array([[0, 0, lvl - .001], [.0012, 0, lvl + wl]]); wk = wick_tube(k, np.linspace(.0011, .0008, len(k)), 'candle_wick', np.zeros(len(k))); d1, d2 = w.data, wk.data; bpy.data.objects.remove(w); bpy.data.objects.remove(wk); return d1, d2, Vector((.0004, 0, lvl + wl * .20))
    name = 'candle'; lv = (lambda a, b, c: globals()['lv'](max(3, round(a * (.5 if fine < .5 else 1))), b, c)); q = np.random.default_rng(seed); hu, hr = Hum(seed + 1, lz=.03), Hum(seed + 2, (1, 2, 3, 4, 6), .8); br = q.uniform(0, math.tau); f, D = drip_field(r, h, seed + 3, drips if not VR else max(3, drips // 2), br); C_, Rz = (int(globals()['lv'](112, 26, 10) * (fine if not GAME else max(fine, .62) if not VR else 1)), int(globals()['lv'](64, 14, 5) * (fine if not GAME else max(fine, .5) if not VR else 1))); t = np.linspace(0, math.tau, C_ + 1)[None]
    ang = lambda a: (t - a + math.pi) % math.tau - math.pi; rim = h + .0013 * hr(t) - .0042 * np.exp(-(ang(br) / .34) ** 2) - .0019 * np.exp(-(ang(br + 2.2) / .5) ** 2); lvl = h - .0046; side = lambda z: r * (1 + .055 * (1 - z / h) + .020 * hu(t, z) - .05 * np.exp(-(h - z) / .006)) + f(t, z)
    fr = r * foot * (1 + .10 * hr(t + 1.1)) + sum(.0055 * np.exp(-(ang(a) * r / .0050) ** 2) for a, L, *_ in D if L > .82 * h); ft = .0030 + .0010 * hr(t * 1. + 2.); rows_, lit_ = [], []; k = lv(9, 4, 2); r0 = side(np.full_like(t, .0065))
    for i in range(k): a = math.pi / 2 * i / (k - 1 if k > 1 else 1); u = 1 - math.cos(a); rows_.append((fr * (1 - .055 * u) if i else fr, ft * .8 * math.sin(a) + .0001))
    for i in range(1, lv(7, 3, 2)): u = i / lv(7, 3, 2); w = u * u * (3 - 2 * u); rows_.append((fr * .945 * (1 - u) + r0 * u, ft * .8 + (.0065 - ft * .8) * w ** 1.7))
    for i in range(Rz): z = .0065 + (rim - .0016 - .0065) * (i / (Rz - 1)) ** .92; rows_.append((side(z), z))
    top = rows_[-1][0]; ww = .0021 + .0006 * hr(t * 1. + 4.); k = lv(8, 4, 2)
    for i in range(1, k + 1): a = math.pi * i / k; rows_.append((top - ww * (1 - math.cos(a)) / 2, rim - .0016 + .0016 * math.sin(a)))
    ri = rows_[-1][0]
    for i in range(1, lv(7, 3, 2)): u = i / (lv(7, 3, 2) - 1); rows_.append((ri * (1 - .16 * u ** 1.6), rim * (1 - u) - .0016 * (1 - u) + (lvl - .0002) * u))
    P = np.stack([np.stack([rr * np.cos(t[0]), rr * np.sin(t[0]), np.broadcast_to(zz, rr.shape)], -1).reshape(C_ + 1, 3) for rr, zz in ((np.broadcast_to(a, t.shape), np.broadcast_to(b, t.shape)) for a, b in rows_)])
    top_ = np.array([0, 0, h + .006]); d = np.linalg.norm(P - top_, axis=-1); Rr = np.hypot(P[..., 0], P[..., 1]); w_ = max(1, C_ // 40); bl = np.mean([np.roll(Rr[:, :-1], k_, 1) for k_ in range(-2 * w_, 2 * w_ + 1, w_)], 0); bl = np.c_[bl, bl[:, :1]]; bl = (bl + np.roll(bl, 1, 0) + np.roll(bl, -1, 0)) / 3; cav = np.clip((bl - Rr) / .0009, -1, 1) * np.clip((P[..., 2] - .004) / .004, 0, 1); lit = np.exp(-np.maximum(d - r * .82, 0) / .0098) * np.clip(1.15 - .42 * np.clip((f(t, P[..., 2]) - .0004) / .0030, 0, 1), 0, 1.1) * (1 - .55 * np.maximum(cav, 0) + .16 * np.maximum(-cav, 0)); sil = np.stack([np.ones_like(P[..., 0]) * t / math.tau, P[..., 2] / .1], -1); w1 = grid(name + '_wax', P, fx('WAX'), UV=sil, attrs=dict(lit=np.minimum(lit, 1.), wet=np.exp(-np.maximum(P[..., 2] - lvl, 0) / .0010) * (np.arange(len(P))[:, None] > len(P) - lv(9, 4, 3))))
    k = lv(12, 5, 3); rad_ = np.linspace(1, 0, k)[:, None]; edge = np.hypot(P[-1, :, 0], P[-1, :, 1])[None]; rr = .0013 + (edge * 1.02 - .0013) * rad_; zz = lvl + .0009 * np.exp(-(edge * 1.02 - rr) / .0012) + .0016 * np.exp(-(rr - .0013) / .0011); PP = np.stack([rr * np.cos(t), rr * np.sin(t), zz], -1); w2 = grid(name + '_melt', PP, fx('WAX'), UV=PP[..., :2] * 10, attrs=dict(lit=np.clip(1.0 - .30 * rad_ ** 1.5 * np.ones_like(t), 0, 1), wet=1.))
    wax_o = melt([w1, w2], name + '_wax')
    a = q.uniform(0, 6.28); c_, s_ = math.cos(a), math.sin(a); wl = q.uniform(.0130, .0150); W_ = [(0, 0, lvl - .002), (.0002, 0, lvl + wl * .35), (.0004 * c_, .0004 * s_, lvl + wl * .62), (.0013 * c_, .0013 * s_, lvl + wl * .86), (.0029 * c_, .0029 * s_, lvl + wl * .97)]; L_ = flow(W_, n=5) if not VR else np.array(W_[::2]); n_ = len(L_); rad2 = np.interp(np.linspace(0, 1, n_), (0, .3, .8, 1), (.00125, .00120, .00128, .00100)) * (1 + .13 * np.sin(np.arange(n_) * 2.1) + .10 * np.sin(np.arange(n_) * 4.7 + 1.)); wk = wick_tube(L_, rad2, name + '_wick', np.interp(np.linspace(0, 1, n_), (0, .28, .30, .72, 1), (-1, -1, 0, .12, 1.))); 
    root = Vector((.0006 * c_, .0006 * s_, lvl + wl * .40)); d1, d2 = wax_o.data, wk.data; bpy.data.objects.remove(wax_o); bpy.data.objects.remove(wk); return d1, d2, root
def wick_tube(L_, r_, name, lit):
    n = lv(10, 4, 3); t = np.gradient(L_, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-12); u = np.cross(t, [0., 1., 0.]); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9); w = np.cross(t, u); a = np.linspace(0, math.tau, n + 1); P = L_[:, None] + r_[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None]); P = np.concatenate([P, np.repeat(L_[-1:, None] + t[-1:, None] * r_[-1] * .5, n + 1, 1)]); return grid(name, P, fx('WICK'), attrs=dict(lit=np.r_[lit, lit[-1]][:, None]))
def shared(key, make, name):
    """an object that shares its mesh with all others of its kind"""
    if key not in PARTS: o = make(); PARTS[key] = o.data; bpy.data.objects.remove(o)
    o = bpy.data.objects.new(name, PARTS[key]); col.objects.link(o); return o
def flame_at(root, name, k=1.):
    """the soft flame, and the solid drop inside it for the mirrors"""
    n = lv(14, 6, 5); prof = [(.0002, -.003), (.0085, -.0025), (.0130, .006), (.0140, .016), (.0125, .029), (.0095, .040), (.0050, .049), (.0002, .053)] if not GAME else [(.0002, -.003), (.0130, .010), (.0110, .030), (.0002, .053)]; a = np.linspace(0, math.tau, n + 1); hull = shared('flame_hull', lambda: grid('h', np.array([[(r_ * math.cos(b), r_ * math.sin(b), z) for b in a] for r_, z in prof]), fx('FLAME')), name + '_flame'); hull.location = root; hull.scale = (k,) * 3; keep(hull, False); hull['sway_x'] = 0.; hull['sway_y'] = 0.
    if not GAME: prof = [(.0001, .43), (.22, .455), (.46, .52), (.50, .60), (.36, .75), (.15, .88), (.0001, .95)]; core = shared('flame_core', lambda: grid('h', np.array([[(r_ * .0060 * math.cos(b), r_ * .0060 * math.sin(b), z * H_FLAME) for b in np.linspace(0, math.tau, lv(16, 8, 6) + 1)] for r_, z in prof]), fx('CORE')), name + '_flame_core'); core.location = root; core.scale = (k,) * 3; keep(core, False)
    return hull


# ================================================================================================ silk lantern
RIBS = 24
def silk_mat(name='lantern_silk_red'):
    """red silk pasted over bamboo ribs, a little candle inside. Worked out in the lantern's own space (height 1, foot at 0, the flame at .44): the silk is brightest at the height of the flame, and a heart glows where the eye looks towards the flame itself.
    Ribs and pasted seams stay dark, slubs run round in the weave, dust lies on the shoulders, a printed gold band runs round neck and foot. The strength is the object's colour alpha (glow): 0 is plain red silk at dusk"""
    if GAME: return baked(name, 'lantern', .92)
    s = Shade(name); vm = lambda op, a, b=None, out=0: s.node('VectorMath', out=out, ins={i: v for i, v in ((0, a), (1, b)) if v is not None}, operation=op); u = s.uv(); gu, gv = s.xyz(u, 0), s.xyz(u, 1); P = s.obj(); V = vm('NORMALIZE', s.node('VectorTransform', ins={0: s.node('NewGeometry', 'Incoming')}, vector_type='VECTOR', convert_from='WORLD', convert_to='OBJECT')); z = s.xyz(P, 2); C_ = (0., 0., .44)
    D = vm('SUBTRACT', C_, P); along = vm('DOT_PRODUCT', D, V, 1); miss = vm('LENGTH', vm('CROSS_PRODUCT', D, V), None, 1); d2 = vm('DOT_PRODUCT', D, D, 1); heart = s.math('EXPONENT', s.mul(s.pow(s.mul(miss, 1 / .128), 2.), -1.)); core = s.math('EXPONENT', s.mul(s.pow(s.mul(miss, 1 / .052), 2.), -1.))
    tri = s.math('PINGPONG', gu, .5); rib = s.span(tri, .012, .052); paste = s.span(tri, .070, .088, .72, 1.); seam = s.mul(rib, paste)      # gu counts the ribs: a rib stands at every whole number
    way = s.mul(s.noise(5., P, 3.), .012); q = s.node('CombineXYZ', ins={0: s.mul(gu, .47), 1: s.mul(s.add(gv, way), 118.), 2: 0.}); slub = s.noise(1., q, 4., .62); fine = s.noise(46., P, 5., .6); cloth = s.mul(s.span(slub, .24, .78, .76, 1.17, smooth=False), s.span(fine, .25, .75, .93, 1.07, smooth=False)); age = s.span(s.noise(3.2, P, 7.), .34, .72, .78, 1.10, smooth=False); own = s.span(s.node('TexWhiteNoise', 'Value', ins={1: s.math('FLOOR', gu)}, noise_dimensions='1D'), 0., 1., .90, 1.08, smooth=False)
    dust = s.mul(s.span(s.xyz(s.node('TexCoord', 'Normal'), 2), .30, .95), s.span(s.noise(7., P, 8.), .25, .75, .35, 1.)); ring = s.math('MINIMUM', s.math('ABSOLUTE', s.sub(z, .150)), s.math('ABSOLUTE', s.sub(z, .950))); fret = s.image(os.path.join(PG, 'lantern_band.png'), s.node('CombineXYZ', ins={0: s.mul(gu, .5), 1: s.add(s.mul(s.sub(z, s.node('Mix', ins={0: s.math('GREATER_THAN', z, .5), 2: .118, 3: .918}, data_type='FLOAT')), 1 / .064), 0.), 2: 0.}), True); band = s.mul(s.rgb(fret, 0), s.span(ring, .0325, .0315)); worn = s.span(s.noise(16., P, 6.), .62, .50); gold = s.mul(band, worn)
    fall = s.math('DIVIDE', .235, s.max(d2, .05)); e0 = s.mul(s.mul(fall, seam), s.mul(s.mul(cloth, age), own)); lit = s.mix(s.math('MULTIPLY', e0, .85, clamp=True), (.40, .006, .0015), (.96, .046, .0065)); lit = s.mix(heart, lit, (1., .175, .022)); lit = s.mix(core, lit, (1., .42, .105)); st = s.mul(s.mul(e0, s.add(.42, s.add(s.mul(heart, .85), s.mul(core, 1.5)))), s.mul(s.span(dust, 0., 1., 1., .62), s.span(gold, 0., 1., 1., .03))); k = s.mix(1., s.mix(s.span(slub, .3, .7), (.235, .0085, .0055), (.33, .0135, .008)), s.span(rib, 0., 1., .62, 1.), 'MULTIPLY'); k = s.mix(s.mul(dust, .45), k, (.17, .105, .080)); k = s.mix(gold, k, (.72, .44, .13))
    return s.set(color=k, rough=s.lerp(gold, .52, .30), metal=gold, sheen=.35, sheen_tint=(1., .35, .28), sheen_rough=.45, normal=s.bump(s.add(s.mul(slub, .6), s.mul(fine, .4)), .0016, strength=.55), emit=lit, power=s.mul(s.mul(st, 1.22), s.glow()))
def _lantern_line(n):
    """outline of the silk, height 1: nearly a ball, a little flat above, drawn in to neck and foot"""
    a = np.linspace(0, 1, n); a = .5 - .5 * np.cos(math.pi * a) * (1 - .0) if n > 8 else a; z = .055 + .985 * a; return np.stack([.176 + .357 * np.sin(math.pi * a) ** .70, z], 1)
def silk_body():
    """the silk between ribs is tight, so it is flat there or a little hollow; at neck and foot it is gathered in small folds. One mesh for all lanterns"""
    if 'lantern_silk' in PARTS: return PARTS['lantern_silk']
    per = lv(6, 1, 1); L_ = _lantern_line(lv(46, 13, 8)); n = RIBS * per if not VR else 14; t = np.linspace(0, math.tau, n + 1)[None]; r, z = L_[:, :1], L_[:, 1:]; g = t / math.tau * RIBS; f = (g % 1.) * 2 - 1; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L_, axis=0), axis=1))][:, None]; q = np.sin(math.pi * (z - .055) / .985); fold = np.exp(-np.minimum(z - .055, 1.04 - z) / .030); sag = 1 - (.0125 * q + .004) * (1 - f ** 2) * (0 if VR else 1) + .010 * fold * np.sin(g * math.tau * 3) * (0 if GAME else 1) + .0035 * np.exp(-(1 - np.abs(f)) / .06) * (0 if GAME else 1); R_ = r * sag * (1 + .004 * np.sin(2 * t + .7) + .003 * np.sin(3 * t + z * 2)); P = np.stack([R_ * np.cos(t), R_ * np.sin(t), np.repeat(z, n + 1, 1)], -1); U = np.stack(np.broadcast_arrays(g, s), -1) if not GAME else np.stack(np.broadcast_arrays(t / math.tau, s / s[-1]), -1); o = grid('silk', P, silk_mat(), UV=U); d = o.data; bpy.data.objects.remove(o); PARTS['lantern_silk'] = d; return d
def strands(at, r0, r1, L_, n, m, name, seed=1, th=.0011, wave=.004, z_in=0., seg=None):
    """silk threads that hang in a ring or a bundle: r0 where they are bound, r1 where they end"""
    q = np.random.default_rng(seed); seg = seg or lv(7, 3, 1); V = []; F = []; U = []; k = 3; t = np.linspace(0, 1, seg + 1)
    for i in range(n):
        a = math.tau * (i + q.uniform(-.3, .3)) / n if r0 > .02 else q.uniform(0, math.tau); f = 1. if r0 > .02 else math.sqrt(q.uniform(0, 1)); l_ = L_ * q.uniform(.93, 1.03); ph, am = q.uniform(0, 6.28), wave * q.uniform(.3, 1.2); rr = f * (r0 + (r1 - r0) * t ** .7); X = rr * math.cos(a) + am * np.sin(t * 5 + ph) * t; Y = rr * math.sin(a) + am * np.cos(t * 4 + ph) * t; Z = z_in - l_ * t; b = len(V)
        for j in range(seg + 1): w = th * (1 - .35 * t[j]); V += [(X[j] + w * math.cos(c), Y[j] + w * math.sin(c), Z[j]) for c in (a, a + 2.09, a + 4.19)]
        F += [(b + 3 * j + c, b + 3 * j + 3 + c, b + 3 * j + 3 + (c + 1) % 3, b + 3 * j + (c + 1) % 3) for j in range(seg) for c in range(3)]
    o = mesh(name, V, F, m, True); u = o.data.uv_layers.new(name='uv').data; [setattr(l_, 'uv', (o.data.vertices[v.vertex_index].co.x * 3, o.data.vertices[v.vertex_index].co.z)) for l_, v in zip(u, o.data.loops)]; o.location = at; return o
def thread_mat(name='silk_thread', c=(.40, .022, .014)): s = Shade(name); g = s.obj(); x = s.noise(60., g, 3.); return s.set(color=s.mix(x, [v * .6 for v in c], [min(1, v * 1.35) for v in c]), rough=.42, sheen=.5, spec=.4)
def lantern(p, k, watts, name, colour=(1, .36, .125), hangs=False, turn=0.):
    """a silk lantern k metres high, its foot at p: silk, brass neck and foot, a fringe, its light. Returns every object, so that a hanging one can swing as a whole. Silk lets the light through: it casts no shadow"""
    x, y, z = p; O = Vector(p); B = fx('BRASS'); o = bpy.data.objects.new(name + '_silk', silk_body()); col.objects.link(o); o.location = p; o.scale = (k,) * 3; o.rotation_euler.z = turn; keep(o, False); n = lv(44, 18, 9); E_ = [o]
    neck = [(.150, 1.000), (.182, 1.004), (.192, 1.014), (.192, 1.030), (.184, 1.036), (.184, 1.074), (.192, 1.080), (.194, 1.094), (.186, 1.104), (.160, 1.106), (.156, 1.100), (.150, 1.040)]; foot = [(.150, .098), (.150, .010), (.158, .000), (.186, .002), (.194, .012), (.192, .026), (.184, .032), (.184, .066), (.192, .072), (.190, .088), (.180, .094), (.150, .098)]
    if GAME: neck, foot = ([(.160, .996), (.191, 1.012), (.191, 1.032), (.183, 1.042), (.183, 1.072), (.193, 1.086), (.186, 1.104), (.150, 1.104)], [(.150, .000), (.190, .003), (.193, .024), (.183, .034), (.183, .064), (.191, .080), (.170, .096)]) if not VR else ([(.176, .998), (.192, 1.020), (.190, 1.092), (.150, 1.104)], [(.150, .000), (.192, .010), (.186, .090)]); n = lv(0, 14, 8)
    for pr, nm in ((neck, 'neck'), (foot, 'foot')): pr = round_edges([(a * k, b * k) for a, b in pr], .004 * k, 2); a = np.array(pr); w = np.zeros(len(a)); d = np.gradient(a, axis=0); w = np.clip(np.abs(np.gradient(np.unwrap(np.arctan2(d[:, 1], d[:, 0])))) * .6, 0, 1); q = around(pr, B, name + '_' + nm, n, p, attrs=dict(wear=w[:, None])); keep(q); E_.append(q)
    if hangs and GAME: f = around([(.186 * k, .012 * k), (.187 * k, -.050 * k), (.193 * k, -.112 * k)][::-1], fx('THREAD_GOLD'), name + '_fringe', n, p); keep(f, False); E_.append(f)
    if hangs and not GAME: f = strands(O + Vector((0, 0, .004 * k)), .186 * k, .196 * k, .115 * k, lv(150, 44, 0), fx('THREAD_GOLD'), name + '_fringe', seed=3, th=lv(.0013, .0034, 0) * (k / .62) ** .5, wave=.003); keep(f, False); E_.append(f)
    l_ = lamp(O + Vector((0, 0, .47 * k)), colour, watts, .10 * k, name + '_light'); l_.data.volume_factor = .06 if hangs else 1.; E_.append(l_); return E_      # a hanging one is seen from near: the mist in front of its own silk would only veil it
def tassel(p, L_, m, name, seed=2, r=.013):
    """a bound bundle of silk threads with a brass cap; p = where it hangs from"""
    O = Vector(p); E_ = [keep(around(round_edges([(.0008, .020), (.0045, .018), (.0095, .010), (.0125, -.002), (.0130, -.016), (.0118, -.020), (.0100, -.020)][::-1], .0015, 3), fx('BRASS'), name + '_cap', lv(24, 10, 6), p, attrs=dict(wear=.5)))]; n = 110; E_.append(keep(strands(O + Vector((0, 0, -.012)), r * .80, r * 1.55, L_, n, m, name + '_threads', seed, .0011, .006) if not GAME else around([(.0004, -.012 - L_), (r * 1.5, -.012 - L_), (r * 1.25, -.012 - L_ * .5), (r * 1.02, -.030), (r * .8, -.012)] if not VR else [(r * 1.5, -.012 - L_), (r * .9, -.012)], m, name + '_threads', lv(0, 8, 5), p), False))
    if not GAME: E_.append(keep(around(round_edges([(r * .8, -.040), (r * 1.06, -.039), (r * 1.10, -.036), (r * 1.10, -.028), (r * 1.06, -.025), (r * .8, -.024)], .001, 2), fx('BRASS'), name + '_bind', lv(24, 10, 6), p, attrs=dict(wear=.6))))
    return E_
_fx = fx
def fx(k):
    if k == 'THREAD_GOLD' and k not in FX: FX[k] = thread_mat('fringe_gold', (.62, .30, .06))
    if k == 'THREAD_RED' and k not in FX: FX[k] = thread_mat('tassel_red', (.40, .020, .012))
    return FX[k] if k in FX else _fx(k)
