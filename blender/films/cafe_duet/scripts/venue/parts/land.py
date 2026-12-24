"""land.py: the mountains round the lake. The rock itself is made as a volume by assets/land/rock.py (near_<level>.npz: mesh and what each point knows: soil, crack, tone of its pillar, height below its top, light it gets from the sky, edge or corner);
here it becomes a mesh with the granite's skin. Far ridges, trees and loose boulders are set by the same script."""
DRAFT = os.environ.get('LAND_DRAFT'); LV = 'vr' if VR else 'game' if GAME else 'draft' if DRAFT else 'film'
_d = np.load(os.path.join(LAND, f'near_{LV}.npz'))
def solid(name, d, m):
    P, Q = d['P'], d['Q']; me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.reshape(-1)); me.loops.add(Q.size); me.loops.foreach_set('vertex_index', Q.reshape(-1)); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start', np.arange(len(Q), dtype='i4') * 4); me.polygons.foreach_set('use_smooth', np.ones(len(Q), bool)); me.update()
    for k in ('soil', 'crack', 'tone', 'down', 'sky', 'curv', 'fresh'): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', d[k].astype('f4'))
    me.normals_split_custom_set_from_vertices(d['N'].tolist()); me.materials.append(m); o = keep(bpy.data.objects.new(name, me)); col.objects.link(o); return o
def granite(name='granite'):
    """pale buff-grey granite: grain (hand), sheets and cracks (metre), stains and water streaks (whole wall), soil and moss where they can lie, a wet dark band with algae at the water"""
    s = Shade(name); p = s.pos(); nz = s.xyz(s.nrm(), 2); z = s.xyz(p, 2); A = lambda k: s.node('Attribute', 'Fac', attribute_name=k); soil, crack, tone, down, sky, curv, fresh = map(A, ('soil', 'crack', 'tone', 'down', 'sky', 'curv', 'fresh'))
    im = lambda ph, k, m, off=0.: s.image(os.path.join(PH, f'{ph}_{k}.jpg'), s.at(p, (1 / m,) * 3, move=(off, off * .7, off * .3)), k != 'diff', box=.35)
    grey = lambda c, t, k=.35, v=1.: s.mix(1., s.node('HueSaturation', ins={'Saturation': k, 'Value': v, 'Color': c}), t, 'MULTIPLY')
    big = s.noise(.055, detail=5.); mid = s.noise(.42, detail=8.); fine = s.noise(2.3, detail=10.)
    c = s.mix(s.span(mid, .42, .60), grey(im('rock_08', 'diff', 1.5), (1.02, .96, .88), .45, 1.0), grey(im('rock_boulder_dry', 'diff', 1.8, .3), (.80, .74, .67), .45, .92)); c = s.mix(.75, c, grey(im('marble_cliff_05', 'diff', 20.), (1.0, .95, .90), .3, 1.45), 'OVERLAY')
    c = s.mix(1., c, s.span(tone, 0., 1., .95, 1.60, smooth=False), 'MULTIPLY'); c = s.mix(s.span(big, .40, .66, 0., .45), c, s.mix(1., c, (.92, .74, .58), 'MULTIPLY'))                                                          # iron in some walls
    run_ = s.noise(1., p, 7., .55, stretch=(1.15, 1.15, .045), warp=.35); run2 = s.noise(1., p, 6., .6, stretch=(.33, .33, .018), warp=.5); wall = s.span(nz, .55, .15); run3 = s.noise(1., p, 5., .6, stretch=(.62, .62, .030), warp=.45); streak = s.mul(s.max(s.max(s.span(run_, .53, .68, 0., .82), s.span(run2, .52, .66, 0., .75)), s.mul(s.span(run3, .40, .60, 0., .88), s.span(down, 14., 1.5))), wall); c = s.mix(s.span(fresh, .12, .75, 0., .80), c, s.mix(1., c, (1.34, 1.17, 1.00), 'MULTIPLY')); streak = s.mul(streak, s.span(fresh, .15, .70, 1., .35)); c = s.mix(streak, c, s.mix(1., c, (.15, .15, .145), 'MULTIPLY'))      # rain water runs down the same ways for ages
    lich = s.mul(s.span(s.add(fine, s.mul(mid, .7)), .86, 1.02), s.span(nz, -.3, .5, .15, .75)); c = s.mix(lich, c, (.155, .165, .120)); c = s.mix(s.span(crack, .55, .04, 0., .88), c, (.020, .021, .018)); c = s.mix(s.span(curv, .10, .75, 0., .28), c, s.mix(1., c, (1.35, 1.32, 1.28), 'MULTIPLY')); c = s.mix(s.span(curv, -.12, -.80, 0., .70), c, (.032, .036, .024))
    green = s.span(s.add(s.add(s.mul(soil, 1.1), s.mul(s.sub(nz, .72), 1.2)), s.mul(s.sub(mid, .5), 1.1)), -.10, .16); turf = s.mix(s.span(fine, .35, .65), (.040, .050, .018), (.095, .088, .040)); turf = s.mix(s.span(big, .4, .6), turf, (.036, .042, .020)); gravel = s.mix(s.span(fine, .3, .7), (.085, .078, .068), (.21, .195, .175)); turf = s.mix(s.span(s.add(z, s.mul(s.sub(mid, .5), 1.3)), .30, 1.05, 1., 0.), turf, gravel); turf = s.mix(s.span(nz, .62, .30), turf, s.mix(s.span(fine, .3, .7), (.026, .027, .016), (.070, .062, .042))); green = s.mul(green, s.span(nz, .22, .50)); c = s.mix(green, c, turf)
    wl = s.span(s.add(z, s.mul(s.sub(mid, .5), .55)), .18, .62, 1., 0.); c = s.mix(wl, c, s.mix(1., c, (.25, .27, .24), 'MULTIPLY')); c = s.mix(s.span(s.add(z, s.mul(s.sub(fine, .5), .3)), .02, .20, .75, 0.), c, (.020, .030, .010))
    c = s.mix(1., c, s.span(sky, .02, .70, .40, 1.20, smooth=False), 'MULTIPLY')
    h = s.add(s.mul(im('marble_cliff_05', 'disp', 20.), .55), s.add(s.mul(im('rock_08', 'disp', 1.5), .035), s.mul(im('rock_boulder_dry', 'disp', 1.8, .3), .030))); h = s.add(h, s.mul(fine, .05)); return s.set(color=c, rough=s.lerp(wl, s.lerp(green, .82, .96), .16), spec=.4, normal=s.bump(h, 1., strength=.75))
# ---- the light levels carry the film's rock on pages of their own (assets/land/bake.py): five regions, colour and relief; the far ridges have their colours in their points. LAND_BARE=1 (bake.py itself): only the ridges, as in the film
BARE = os.environ.get('LAND_BARE'); _b = os.path.join(LAND, f'land_{LV}.npz'); BAKED = np.load(_b) if GAME and not BARE and os.path.exists(_b) else None
def light_mesh(name, P, I, m, N=None, U=None, K=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.reshape(-1)); me.loops.add(I.size); me.loops.foreach_set('vertex_index', I.reshape(-1)); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, I.size, 3, 'i4')); me.polygons.foreach_set('use_smooth', np.ones(len(I), bool))
    if U is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', U[I.reshape(-1)].reshape(-1))
    if K is not None: me.color_attributes.new('colour', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[K, np.ones(len(K))].astype('f4').reshape(-1))
    me.update(calc_edges=True); N is not None and me.normals_split_custom_set_from_vertices(N.tolist()); me.materials.append(m); o = keep(bpy.data.objects.new(name, me)); col.objects.link(o); return o
if BAKED is not None:
    granite()      # hangs on nothing here and is not saved; realtime/export_land.py asks for this skin by name
    for n_ in BAKED['names'].tolist(): s = Shade('land_' + n_); u = s.uv(); pg = lambda k, d: s.image(os.path.join(PG, f'land_{LV}_{n_}_{k}.png'), u, d); light_mesh('land_' + n_, *(BAKED[f'{n_}:{k}'] for k in 'PI'), s.set(color=pg('colour', False), normal=s.relief(pg('normal', True)), rough=.88, spec=.3), BAKED[n_ + ':N'], BAKED[n_ + ':U'])
elif not BARE: solid('land', _d, granite())

# ---- far ridges and the far shore (assets/land/far.py): height fields whose faces look up (engines that draw only front faces would show their trees without the hills), their distance is painted by the haze in air.py and, beyond its reach, by themselves
_f = np.load(os.path.join(LAND, 'far.npz'))
def woods(name, pale, bare=1.):
    """wooded mountains: dark canopy, bare granite where it is steep; pale: how much air lies before it that the haze does not reach any more"""
    s = Shade(name); p = s.pos(); st = s.xyz(s.nrm(), 2); n1, n2 = s.noise(.012, detail=9.), s.noise(.11, detail=6.); rock = s.span(s.add(s.mul(st, -1.), s.mul(n1, .9)), -.34, -.18); c = s.mix(s.span(n2, .36, .64), (.016, .024, .012), (.050, .062, .028)); rock = s.mul(rock, s.span(s.xyz(p, 2), 6., 16., 0., bare)); c = s.mix(rock, c, s.mix(s.span(s.noise(1., p, 6., stretch=(.05, .05, .010)), .4, .62), (.30, .27, .24), (.12, .115, .11))); return s.set(color=s.mix(pale, c, (.52, .60, .72)), rough=.95, spec=.1, normal=s.bump(n2, 5., strength=.6 * (1 - pale)))
for i, pale in (('F1', .0), ('F2', .10), ('F3', .50), ('S1', .0), ('S2', .16)):
    if BAKED is not None:
        s = Shade('land_ridge'); m_ = bpy.data.materials.get('land_ridge_far') or s.set(color=s.node('Attribute', 'Color', attribute_name='colour'), rough=.95, spec=.1); m_.name = 'land_ridge_far'; q_ = 'land_far_' + i; light_mesh(q_, BAKED[q_ + ':P'], BAKED[q_ + ':I'], m_, K=BAKED[q_ + ':K']); continue
    V_ = _f[i]; ka, kr = (8, 4) if VR else (4, 2) if GAME else (1, 1); V_ = V_[::ka, ::kr]; a, b = V_.shape[:2]; g = np.arange(a * b).reshape(a, b); o = mesh('land_far_' + i, V_.reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4).tolist(), woods('woods_' + i, pale, .25 if i[0] == 'S' else 1.), True); keep(o)
# ---- plants: assets/land/rock.py has chosen them (plants.npz: kind, foot, size, turn; every crown tested against the rock; zone 1 ledges and tops, 2 cracks in faces, 3 talus, 4 spurs, 5 shrubs, 6 grass, 7 willows at the water). Near ones are real trees, far ones octahedral impostors
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.join(ROOT, 'trees')); import trees
_L = np.load(os.path.join(LAND, 'plants.npz')); KIN = trees.load(light='vr' if VR else 'game' if GAME else None); rnd = np.random.default_rng(22); GROUND = BVHTree.FromPolygons(_d['P'].tolist(), _d['Q'].tolist())
def foot(x, y, z):
    """the ground of THIS level under a place found on the finest one"""
    p = Vector((x, y, z + 2.5))
    for _ in range(6):      # through every face that looks down: the underside of an overhang is no ground
        h = GROUND.ray_cast(p, Vector((0, 0, -1)), 7.)
        if h[0] is None: return None
        if h[1].z > .1: return h[0].z
        p = h[0] - Vector((0, 0, .02))
def plant():
    far, n = [], {}; NEAR = 0. if VR else 58. if GAME else 84.; share = dict(zip(range(1, 8), (1., 1., .6, .4, .10, 0., 1.) if VR else (1., 1., .8, .7, .28, .10, 1.) if GAME else (1.,) * 7)); names = _L['names'].tolist()
    for k, (x, y, z), s_, f, tone, zone, h_ in zip(_L['kind'].tolist(), _L['at'].tolist(), _L['size'].tolist(), _L['turn'].tolist(), _L['tone'].tolist(), _L['zone'].tolist(), _L['keep'].tolist()):
        if h_ > share[zone]: continue
        kind, i = names[k].split('_')
        if kind in ('pine', 'willow', 'broad'):      # a tree gets a real footing: past overhangs, toward the hill, until its roots hold (trees.settle); one that finds none is left out
            at, f, free = trees.settle(GROUND, kind, int(i), (x, y, z), f, s_)
            if at is None or free > .3 * s_: n['no footing'] = n.get('no footing', 0) + 1; continue
            p = tuple(at)
        else:
            g = foot(x, y, z)
            if g is None: continue
            p = (x, y, g - .05 - .09 * s_)
        if math.hypot(x, y + 10) < NEAR and kind in ('pine', 'willow', 'broad') and zone != 4: keep(trees.near(kind, int(i), p, f, s_, 2 if GAME else 1, tone, col)); n['near ' + kind] = n.get('near ' + kind, 0) + 1
        else: far.append((names[k], *p, s_, f, tone)); n[kind] = n.get(kind, 0) + 1
    for x, y, z, sz in _f['trees'].tolist():
        a, b, c, e = rnd.random(4)
        if a > (.3 if VR else .6 if GAME else 1.): continue
        far.append((('willow_0' if z < 1.6 and b < .5 else 'broad_%d' % (b < .22) if b < .46 else 'pine_%d' % (3 if b < .8 else 0)) if y < -40 else f'pine_{(3, 3, 0, 1)[int(b * 4)]}', x, y, z - .2, sz * (.9 if y < -40 else 1.), c * 6.28, .8 + .3 * e))
    for o in trees.far(far, 'forest', col): keep(o)
    print('LAND plants', n, 'impostors in all', len(far), flush=True)
if not BARE: plant()

# ---- the evening sky behind the camera, on the land only (light linking): the engine lights rock with the mean of the whole sky and so loses which face looks where. anim_air.light() sets it for the sky in use
l_ = bpy.data.lights.new('land_fill', 'SUN'); l_.color = (.62, .73, 1.); l_.energy = .34; l_.angle = math.radians(60); l_.use_shadow = False; l_.volume_factor = 0.; o = bpy.data.objects.new('land_fill', l_); a_, e_ = math.radians(-152.), math.radians(36.); o.rotation_euler = Vector((math.sin(a_) * math.cos(e_), math.cos(a_) * math.cos(e_), math.sin(e_))).to_track_quat('Z', 'Y').to_euler(); col.objects.link(o); o.light_linking.receiver_collection = col
