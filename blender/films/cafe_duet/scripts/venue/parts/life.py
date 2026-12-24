"""life.py: the small life: cherry petals that fall (their hours stand in FALLS), petals that lie loose on the boards in front of the left stair for the wind to take, a moon moth, fireflies. anim_life.pose() moves everything.
The moth is the bestiary's own luna (work/bestiary/lepidoptera, animals crew), here with wings that beat by shape keys; the long-tailed moon moth of southern China is her sister."""
use('_petals')
import json
from mathutils.bvhtree import BVHTree
import anim_life as AL
RL = np.random.default_rng(11); rl = random.Random(11); CH_ = cherry_silk(); fine_l = (4, 6) if not GAME else (2, 2) if not VR else (1, 2)
def loose(name, P, U, F_): d = bpy.data.meshes.new(name); d.from_pydata(P.tolist(), [], F_); d.materials.append(CH_); w = d.uv_layers.new(name='uv').data; [setattr(w[q.index], 'uv', U[q.vertex_index]) for q in d.loops]; d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', np.full(len(P), rl.random(), 'f4')); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); return d
KINDS = [loose(f'petal_kind_{i}', *cherry_petal(RL, *fine_l, k=1.05, tile=t)) for i, t in enumerate((0, 1, 0, 1, 0, 2, 1, 0))]
for i, t in ((8, 1), (9, 0)):      # two that will float like little bowls, seen close
    P, U, F_ = cherry_petal(np.random.default_rng(40 + i), 6, 8, 1., t); r2 = (P[:, 0] ** 2 + P[:, 1] ** 2) / .0084 ** 2; P[:, 2] = .0056 * r2 ** 1.15 + .0007 * np.sin(P[:, 0] * 420 + i) * r2; KINDS.append(loose(f'petal_kind_{i}', P, U, F_))
LOW = [float(min(v.co.z for v in d.vertices)) for d in KINDS]; NK = 8
def add(name, d): o = bpy.data.objects.new(name, d); col.objects.link(o); o['keep'] = 1; return o

# ================================================================================================ petals that fall
REL = json.load(open(os.path.join(HERE, 'cherry_release.json'))) if os.path.exists(os.path.join(HERE, 'cherry_release.json')) else []
if REL: import anim_cherry; REL = anim_cherry.RELEASE
else: REL = [(BOAT_AT[0] + 1.9 * math.cos(i * 2.4), BOAT_AT[1] + 1.9 * math.sin(i * 2.4), 3.4 + .8 * math.sin(i * 1.7)) for i in range(84)]
ca, sa = math.cos(BOAT_TURN), math.sin(BOAT_TURN)
def in_boat(x, y): u, v = (x - BOAT_AT[0]) * ca + (y - BOAT_AT[1]) * sa, -(x - BOAT_AT[0]) * sa + (y - BOAT_AT[1]) * ca; return (u / 3.35) ** 2 + (v / 1.15) ** 2 < 1.
def fall_of(i, twig, t0, T_, b, seed, water=1, a=None, size=1., kind=None, **lies):
    kd = i % NK if kind is None else kind; b = (b[0], b[1], (0. if water else F) + .0006 - LOW[kd] * size); o = add(f'lif_fall_{i:03d}', KINDS[kd]); o['size'] = size; o['twig'], o['t0'], o['T'], o['b'], o['seed'], o['water'] = twig, t0, T_, [float(v) for v in b], float(seed), water; o['a'] = [float(v) for v in (a or REL[twig])]; [o.__setitem__(q_, v_) for q_, v_ in lies.items()]; return o
tch = AL.TOUCH; order = sorted(range(len(REL)), key=lambda k: math.hypot(REL[k][0] - tch[0], REL[k][1] - tch[1]) + .35 * abs(REL[k][2] - 2.3)); hero = order[0]; second = order[min(3, len(order) - 1)]; print('HERO twig', [round(v, 2) for v in REL[hero]], 'second', [round(v, 2) for v in REL[second]], flush=True); k = 0
fall_of(k, hero, 8.90, 2.91, (*tch, 0.), 3.7, size=1.95, kind=8, up=1, yaw=-.70); k += 1; fall_of(k, second, 9.62, 2.83, (tch[0] - .34, tch[1] - .52, 0.), 8.1, size=1.60, kind=9, up=1, yaw=-1.15); k += 1      # the two whose rings the water draws: 11.81 and 12.45
for i in range(30 if not VR else 12):      # others let go now and then between 7.4 and 14 seconds
    tw = rl.randrange(len(REL)); A_ = REL[tw]; T_ = A_[2] / rl.uniform(.95, 1.25); x, y = A_[0] + .24 * T_ + rl.gauss(0, .25), A_[1] + .10 * T_ + rl.gauss(0, .25)
    for _ in range(40):
        if not in_boat(x, y): break
        a_ = math.atan2(y - BOAT_AT[1], x - BOAT_AT[0]) if rl.random() < .8 else -1.2; x += .15 * math.cos(a_); y += .15 * math.sin(a_)
    if math.hypot(x - tch[0], y - tch[1]) < .45: x += .8
    fall_of(k, tw, rl.uniform(6.6, 13.6), T_, (x, y, .0012), 20 + i); k += 1
for i in range(16 if not VR else 6):      # and some the wind has carried as far as the stage
    x, y = rl.uniform(-5.2, 3.0), rl.uniform(-9.6, -5.5); h = rl.uniform(2.4, 4.2); T_ = h / rl.uniform(.75, 1.0)
    if math.hypot(x - tx, y - ty) < .75: x -= 1.3
    fall_of(k, -1, rl.uniform(12.5, 19.) if i < 11 else rl.uniform(33., 44.), T_, (x, y, F + .0030), 70 + i, 0, (x - 1.1 * T_ * .8, y - .5 * T_, F + h)); k += 1
for i in range(24 if not GAME else 0): o = add(f'lif_spare_{i:02d}', KINDS[i % NK]); o.scale = (0, 0, 0)

# ================================================================================================ petals the wind will move, in front of the left stair
def surfaces(names):
    """the built parts the petals lie on, for rays; nothing of them stays in this file"""
    T_ = []; old = {q: set(getattr(bpy.data, q)) for q in ('objects', 'meshes', 'materials', 'collections', 'lights', 'node_groups', 'images')}
    for n in names:
        f = part_file(n)
        if os.path.exists(f):
            with bpy.data.libraries.load(f, link=False) as (a, b): b.collections = [c for c in a.collections if c == n]
            [sc.collection.children.link(c) for c in b.collections if c]
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); T_ = [BVHTree.FromObject(o, dg) for o in set(bpy.data.objects) - old['objects'] if o.type == 'MESH' and all(abs(o.matrix_world[i][j] - (i == j)) < 1e-6 for i in range(3) for j in range(4))]
    for q in ('collections', 'objects', 'meshes', 'lights', 'materials', 'node_groups', 'images'): g = getattr(bpy.data, q); [g.remove(x) for x in set(g) - old[q] if q != 'images' or not x.users]
    return T_
SURF = surfaces(['hall', 'stairs'])
def floor_z(x, y):
    z = [h[0].z for h in (t.ray_cast(Vector((x, y, F + .06)), Vector((0, 0, -1)), .09) for t in SURF) if h[0] is not None]; return max(z) if z else F
EDGE = YA - GE - .028 - 4.35 - .13; WAY = Vector((.93, .36, 0)).normalized(); n_ = 0; tries = 0
while n_ < (210 if not GAME else 40 if not VR else 14) and tries < 6000:
    tries += 1; x, y = rl.uniform(-7.45, -4.30), rl.uniform(-8.40, EDGE - .05); d = rl.uniform(.35, 1.7); wd = (WAY + Vector((0, rl.gauss(0, .22), 0))).normalized(); x1, y1 = x + wd.x * d, y + wd.y * d
    if y1 > EDGE - .02: y1 = EDGE - rl.uniform(.02, .07)
    i = rl.randrange(NK); o = add(f'lif_loose_{n_:03d}', KINDS[i]); q0, q1 = ((Matrix.Rotation(rl.uniform(0, 6.28), 3, 'Z') @ Matrix.Rotation(rl.gauss(0, .10), 3, 'X') @ Matrix.Rotation(rl.gauss(0, .10) + (math.pi if rl.random() < .4 else 0), 3, 'Y')).to_quaternion() for _ in (0, 1)); V = [v.co for v in KINDS[i].vertices]; z0, z1 = floor_z(x, y) - min((q0 @ v).z for v in V) + .0004, floor_z(x1, y1) - min((q1 @ v).z for v in V) + .0004
    front = (Vector((x, y, 0)) - Vector((-7.45, -8.4, 0))).dot(WAY) / 6.5; hop = rl.random()
    for q_, v in dict(x0=x, y0=y, z0=z0, x1=x1, y1=y1, z1=z1, late=front + abs(rl.gauss(0, .07)), dur=rl.uniform(.55, 1.15), hops=rl.choice((1, 2, 2, 3)), high=(.004 if hop < .28 else rl.uniform(.012, .060) if hop < .80 else rl.uniform(.08, .20)), turns=0. if hop < .28 else float(rl.choice((1, 2, 3, 4))), ax=rl.uniform(-1, 1), ay=rl.uniform(-1, 1), q0=list(q0), q1=list(q1)).items(): o[q_] = v
    n_ += 1

# ================================================================================================ the moth
def moth_wings_mat():
    """scales on a skin one can see the lantern through"""
    s = Shade('moth_wing'); c = s.image(os.path.join(PDIR, 'moth', 'wings_albedo.png'), s.uv()); c = s.node('HueSaturation', ins={'Saturation': .95, 'Value': .235, 'Color': c}); s.set(color=c, rough=.62, sheen=.2, sheen_rough=.4, spec=.2); x = s.node('MixShader', ins={0: .52, 1: s.b.outputs[0], 2: s.node('BsdfTranslucent', ins={0: s.mix(1., c, (.86, .92, .86), 'MULTIPLY')})}); s.l.new(x, s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value')); return s.m
def moth_fur_mat():
    """white fur, laid on as a tone; she keeps her back to the lantern, so a third of its light shines through"""
    s = Shade('moth_fur'); c = s.image(os.path.join(PDIR, 'moth', 'albedo_shipped.png'), s.uv()); s.set(color=s.mix(.80, s.mix(1., c, (.4, .4, .4), 'MULTIPLY'), s.mix(s.noise(900., s.obj(), 2.), (.17, .16, .135), (.27, .26, .225))), rough=.9, sheen=.5, sheen_rough=.5, sheen_tint=(1., .96, .88))
    s.l.new(s.node('MixShader', ins={0: .34, 1: s.b.outputs[0], 2: s.node('BsdfTranslucent', ins={0: (.30, .275, .22)})}), s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value')); return s.m
def moth(span=.112):
    """her body and wings out of the bestiary's file, laid flat, facing +y, back +z; a beat of the wings is stored in eight states"""
    f = os.path.join(PDIR, 'moth', 'luna_rig.glb')
    if not os.path.exists(f): print('NO MOTH FILE', f, flush=True); return
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in old]; E = bpy.data.objects.new('lif_moth', None); E.empty_display_size = .05; col.objects.link(E); k = span / 2.189
    for o in [o for o in new if o.type == 'MESH' and 'luna' in (o.name + o.data.name).lower()]:
        wing = 'wing' in o.name.lower(); d = o.data; n = len(d.vertices); co = np.empty(n * 3, 'f4'); d.vertices.foreach_get('co', co); M = np.array(o.matrix_world); P = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        P = P if abs(P[:, 0]).max() > .2 else P; P = np.stack([-P[:, 0], -P[:, 1], P[:, 2]], -1) * k      # glTF forward (+z) came in as -y: turn her to +y
        li = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', li); uv = np.empty(len(d.loops) * 2, 'f4'); d.uv_layers[0].data.foreach_get('uv', uv); m = bpy.data.meshes.new('moth_' + ('wings' if wing else 'body')); m.from_pydata(P.tolist(), [], [tuple(p.vertices) for p in d.polygons if not (wing and d.materials[p.material_index] and 'film' in d.materials[p.material_index].name)])
        keep_ = [p.index for p in d.polygons if not (wing and d.materials[p.material_index] and 'film' in d.materials[p.material_index].name)]; L_ = np.concatenate([np.arange(d.polygons[i].loop_start, d.polygons[i].loop_start + d.polygons[i].loop_total) for i in keep_]); m.uv_layers.new(name='uv').data.foreach_set('uv', uv.reshape(-1, 2)[L_].reshape(-1)); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); m.materials.append(moth_wings_mat() if wing else moth_fur_mat()); q = add('lif_mothpart_' + ('wings' if wing else 'body'), m); q.parent = E
        if wing:
            q.shape_key_add(name='flat', from_mix=False); x, y, z = P.T; s = np.sign(x); r = np.abs(x); hub = .0035; u = np.clip((r - hub) / (span / 2), 0, 1); hind = np.clip((-y + .002) / .05, 0, 1)
            for j in range(8):      # down and up: the hand of the wing lags, the hind edge lags more; wide above, less below
                a = math.tau * j / 8; ang = np.radians(16) + np.radians(58) * np.cos(a - 1.15 * u - .55 * hind); rr = np.maximum(r - hub, 0); bend = np.radians(14) * np.sin(a - .4) * u; X = s * (np.minimum(r, hub) + rr * np.cos(ang + bend)); Z = z + rr * np.sin(ang + bend); tw = np.radians(24) * np.sin(a) * u; Y = y - rr * .10 * np.sin(a) ; Z = Z + (y - .004) * np.sin(tw) * -1.; b = q.shape_key_add(name=f'beat{j}', from_mix=False); b.data.foreach_set('co', np.stack([X, Y, Z], -1).astype('f4').reshape(-1)); b.value = 0.
    for o in new: bpy.data.objects.remove(o)
    return E
if not VR: moth()

# ================================================================================================ fireflies
def spark():
    """a small core and a soft glow round it that only ever adds light"""
    s = Shade('firefly_core'); s.set(color=(.02, .02, .01), rough=.6, emit=(.52, 1., .13), power=s.mul(s.glow(), 60.)); a = s.m; s = Shade('firefly_glow'); f = s.math('SUBTRACT', 1., s.facing(.5)); g = s.add(s.mul(s.pow(f, 2.6), .16), s.mul(s.pow(f, 14.), 2.2)) if not GAME else s.add(s.pow(f, 3.2), s.mul(s.pow(f, 60.), 26.)); e = s.node('Emission', ins={0: (.42, 1., .10), 1: s.mul(s.mul(g, s.glow()), .30 if not GAME else .85)}); s.l.new(s.node('AddShader', ins={0: s.node('BsdfTransparent'), 1: e}), s.o.inputs[0]); s.n.remove(s.b); s.m.surface_render_method = 'BLENDED'; return a, s.m
CORE, GLOW = spark(); core = lathe([(.0004, -.0052), (.0018, -.0040), (.0022, -.0010), (.0019, .0030), (.0004, .0052)], CORE, n=8 if not GAME else 12 if not VR else 16, name='fly_core'); halo = lathe([(.052 * math.sin(math.pi * i / 10) + 1e-4, -.052 * math.cos(math.pi * i / 10)) for i in range(11)][::1 if not GAME else 2], GLOW, n=16 if not GAME else 16 if not VR else 28, name='fly_glow'); CO, HA = core.data, halo.data; [bpy.data.objects.remove(o) for o in (core, halo)]
#        x      y     z    how wide, how tall it roams, lowest
PLACES = [(-3.4, -11.6, 2.25, 1.3, .35), (2.6, -11.9, 2.05, 1.5, .30), (4.6, -8.7, 2.75, 1.1, .35), (-5.4, -9.3, 2.85, 1.0, .30), (1.2, -5.4, 2.7, 1.2, .30), (-1.9, -3.2, 2.9, 1.1, .35), (.4, -4.6, 2.75, .8, .25), (2.1, -5.0, 2.55, .8, .25), (1.2, -2.9, 2.90, .9, .28), (3.2, -2.9, 2.80, .8, .28), (2.4, -1.5, 3.10, .8, .28), (-.8, 8.3, 2.6, 1.5, .45), (1.5, 9.4, 2.9, 1.4, .5), (-2.6, 10.6, 2.2, 1.6, .45),      # round the stage, behind the gate
          (9.5, -13.2, 1.95, 1.6, .35), (-9.8, -12.4, 2.0, 1.6, .4), (6.2, -17.6, .75, 1.8, .30), (-4.8, -18.6, .70, 2.0, .30), (.6, -21.5, .80, 2.2, .35), (-2.6, -30.5, 1.30, 2.0, .5), (4.4, -28.0, 1.10, 2.2, .45), (-17.4, -14.4, 1.7, 1.7, .5), (-23.6, -9.2, 1.9, 1.7, .55),      # over the steps, the water, by the cherry
          (1.6, -41.0, 1.6, 1.8, .45), (-1.8, -44.5, 2.3, 1.8, .5), (12.5, 3.4, 2.3, 1.8, .5), (-12.8, 4.6, 2.2, 1.8, .5), (3.3, 14.5, 2.0, 2.0, .6), (-6.4, 13.2, 2.1, 2.0, .6),
          (-6.3, -33.5, 1.5, 1.8, .5), (7.2, -32.5, 1.3, 1.9, .45), (-8.8, -26.5, 1.7, 1.8, .5), (9.8, -25.5, 1.6, 1.8, .5), (3.1, -36.5, 1.1, 1.7, .4), (-4.0, -39.5, 1.9, 1.7, .5)]
for i, (x, y, z, w, h) in enumerate(PLACES):
    if VR and i % 2: continue
    E = bpy.data.objects.new(f'lif_fly_{i:02d}', None); E.empty_display_size = .03; col.objects.link(E); deck = abs(x) < 7.4 and -10.2 < y < 7; isle = x * x + (y - YT) ** 2 < 16.9 ** 2
    for q_, v in dict(x=x, y=y, z=z, wide=w, tall=h, phase=rl.uniform(0, 12.), every=rl.uniform(5.1, 7.2), late=rl.uniform(0, 5.), floor=(F if deck else T if isle else 0.) + .18).items(): E[q_] = v
    for d, n in ((CO, 'core'), (HA, 'glow'))[1 if GAME else 0:]: o = add(f'fly_{n}_{i:02d}', d); o.parent = E; o.visible_shadow = False; o.color = (1, 1, 1, 0)
    if not GAME and i in (0, 4, 18): l = lamp((0, 0, 0), (.52, 1., .16), .22, .02, f'fly_light_{i}'); l.data.use_shadow = False; l.parent = E; l['full'] = .22
if GAME: use('_petals_light'); lighten(TRACES_ON, atlas('traces_atlas', 'traces_atlas'))
AL.pose(0.)
