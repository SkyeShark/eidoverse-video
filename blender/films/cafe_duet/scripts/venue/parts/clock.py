"""clock.py: Turing's painting, made as a thing: a clock of silk flowers that fills the moon gate.
Places, sizes and turns are the painting's (1 pixel = 2.4 mm; its middle is the middle of the gate). Rose on the left: 花 我 愛 你; jade on the right: 玉 你 還 來 嗎; dim ones far back: 月 寒 暖 花 玉. In each heart stands its letter, brush-written, cut from thin gilt metal,
held by five fine stays. Each flower rides on an arched wire that hangs in a pearl on the ring; the ring is carried by its 24 hour marks, which are let into the timber of the gate. Copper on the left, going green to the right. A red thread is tied at 22.
anim_clock.pose() opens the flowers, moves the hand, parts the wreath."""
import json
import anim_clock as AC
use('_petals')
PX, RR = .0024, AC.RR; C0 = AC.CEN; YR = -.030; LET = json.load(open(os.path.join(PDIR, 'letters.json'), encoding='utf-8'))
# key: letter, colour, middle in the painting, height of the letter (pixels), plane of the wire and of the flower's foot in front of the wall (m), petals: O torn, S slate, I small and smooth, G grey leaf, M misty leaf, V olive leaf, each with its angle and its length in pixels
FLOWERS = dict(
    hua=('花', 'rose', (410, 595), 132, .094, .240, 'O87:137 O21:121 O-71:107 O201:114 O151:135 I120:78 I48:86 I178:76 I-19:86 I-95:70 V194:176 M-111:138 G138:152'),
    yu=('玉', 'jade', (737, 622), 132, .090, .238, 'O120:128 O72:133 O28:132 O-3:138 O-36:120 O-70:132 O-107:115 O216:108 O174:106 I106:80 I62:84 I20:90 I-20:88 I-60:78 I-100:76 I215:72 I160:72 V-31:186 G51:150 M-117:136'),
    ni=('你', 'rose', (458, 332), 92, .082, .222, 'O54:126 O-23:92 O195:122 S109:96 S-96:104 I20:66 I150:62 I-60:64 I80:60 V107:156 G178:155 M48:132'),
    ma=('嗎', 'jade', (458, 803), 92, .078, .162, 'O100:109 O35:100 S-12:124 O-57:120 O-99:118 O216:115 O172:100 O131:110 I80:68 I30:70 I-30:70 I-85:68 I195:66 I140:66 G167:138 V-113:170 M-27:165'),
    ai=('愛', 'rose', (237, 470), 98, .074, .146, 'O102:127 O25:114 O-66:102 O-111:101 O183:138 I140:62 I56:76 I-90:80 I210:75 V155:165 G79:168 M-125:150'),
    lai=('來', 'jade', (818, 405), 94, .070, .150, 'O82:113 S134:118 O171:104 O221:106 S-95:92 O-60:98 O-12:118 S36:92 I100:72 I62:74 I150:70 I185:72 I15:76 I-45:76 G95:163 V19:165 M-44:165'),
    ni2=('你', 'jade', (610, 178), 94, .066, .126, 'O153:168 O116:158 O50:165 O14:138 O-32:134 O-85:127 S208:120 I100:82 I40:86 I-30:80 I-95:76 I175:78 I150:70 V74:163 G17:158 M-140:140'),
    huan=('還', 'jade', (748, 838), 98, .062, .122, 'O140:127 O88:108 O38:124 O-8:128 O-50:130 O-92:140 O234:127 O189:139 I105:76 I60:80 I20:84 I-35:80 I-90:78 I200:80 I150:76 V-69:172 G35:163 M228:170'),
    wo=('我', 'rose', (245, 793), 94, .058, .122, 'O94:131 O24:106 S-46:124 S150:128 O-118:110 I60:66 I140:62 I-90:62 I0:64 I200:60 V205:160 M-59:112 G142:154'),
    mini=(None, 'jade', (593, 478), 0, .050, .076, 'O80:44 O20:42 O-40:42 O-100:42 O200:42 O140:44 I110:26 I30:26 I-60:26 I200:26 V60:64 G150:66'),
    yue=('月', 'dim', (248, 235), 86, -.004, -.150, 'G51:150 O13:118 M213:150 V147:142'), han=('寒', 'dim', (866, 195), 86, -.008, -.158, 'M123:146 V60:140 G-38:146'), nuan=('暖', 'dim', (967, 577), 84, -.012, -.150, 'G62:150 V13:128 M-67:152 S161:108'),
    yu3=('玉', 'dim', (565, 1000), 80, -.016, -.158, 'G204:146 M5:146 V-87:98'), hua3=('花', 'dim', (75, 604), 88, -.020, -.150, 'G75:120 M200:116 V-60:110'))
TURN = dict(yue=(.05, .0), han=(-.06, 0.), hua=(.05, .02), yu=(-.05, .03), ai=(.10, -.02), lai=(-.10, -.02), ni=(.05, -.08), ni2=(-.02, -.12), huan=(-.07, .09), ma=(.03, .09), wo=(.11, .08))      # each looks a little towards the table

ASIDE = dict(ni=(-.20, 0., 0.), ni2=(-.13, 0., 0.), wo=(.0, 0., -.10), ma=(.10, 0., 0.))      # parted, neighbours lean so that the edge of the one in front lifts off the one behind

# ================================================================================================ materials
def aged(name='clock_brass'):
    """the wires and the ring: copper on the left (rose gold), brass in the middle, to the right more and more green with verdigris that sits in the hollows and on top; rubbed bright where the wreath moves"""
    s = Shade(name); p = s.pos(); x = s.xyz(p, 0); n1, n2 = s.noise(1.7, p, 4.), s.noise(38., p, 6.); f = s.span(s.add(x, s.mul(s.sub(n1, .5), .9)), -.55, .75); m = s.stops(f, (0., (.86, .43, .25)), (.45, (.74, .50, .22)), (1., (.50, .42, .20))); g = s.mul(s.span(s.add(n2, s.mul(f, .30)), .56, .74), s.lerp(f, .10, .92)); g = s.math('ADD', g, s.mul(f, .18), clamp=True)
    return s.set(color=s.mix(g, m, s.mix(n2, (.055, .30, .26), (.20, .56, .47))), metal=s.lerp(g, 1., .12), rough=s.lerp(g, s.span(n2, .3, .7, .20, .42), .72), normal=s.bump(n2, .0012, strength=.5))
def gilt_letter(name, metal, rough=1., glow=1.):
    """thin gilt metal with the hairs of the brush engraved. It is there only as far as it is written (object colour alpha); where the brush stands just now it glows. Object colour red: a last warmth that stays"""
    s = Shade(name); u = s.uv(); o = s.image(f'{PDIR}/letters_page_orm{R2K}.png', u, True); w = s.rgb(o, 0); prog = s.node('ObjectInfo', 'Alpha'); keep_ = s.rgb(s.node('ObjectInfo', 'Color'), 0); b = s.rgb(o, 2); dirt = s.span(b, .0, .30, 0., 1.); leaf = s.noise(9., s.obj(), 5.); metal = s.mix(s.mul(dirt, .62), s.mix(s.span(leaf, .42, .66), metal, s.mix(1., metal, (.90, .72, .52), 'MULTIPLY')), (.13, .055, .022)); d = s.sub(s.mul(prog, 1.05), w); on = s.span(d, 0., .008); tip = s.mul(s.span(d, .0, .16, 1., 0.), s.span(prog, .985, 1., 1., 0.))
    s.set(color=metal, metal=1., rough=s.math('ADD', s.mul(s.rgb(o, 1), .82 * rough), s.mul(dirt, .18), clamp=True), normal=s.relief(s.image(f'{PDIR}/letters_page_normal{R2K}.png', u, True), 1.), alpha=s.mul(on, s.span(b, .7, .8, 1., 0.)), emit=s.stops(tip, (0., (1., .78, .46)), (.12, (1., .34, .07)), (.45, (1., .32, .055)), (1., (1., .54, .18))), power=s.mul(s.add(s.mul(s.pow(tip, 2.0), 1.7), keep_), glow)); s.m.surface_render_method = 'DITHERED'; return s.m
def pearl(name='clock_pearl'):
    """a night pearl: milky, with a light of its own that wakes when its flower opens; warm on the left, sea-green on the right"""
    s = Shade(name); f = s.span(s.xyz(s.pos(), 0), -.25, .25); e = s.mix(f, (1., .36, .10), (.06, .62, .46)); r = s.facing(.4); return s.set(color=s.mix(.4, (.74, .66, .58), e), rough=.18, coat=.6, coat_rough=.06, emit=e, power=s.mul(s.glow(), s.span(r, 0., 1., 1.35, .25)))
def velvet(name='flower_heart'): s = Shade(name); return s.set(color=(.012, .006, .010), rough=.9, sheen=.5, sheen_tint=(.35, .10, .16))
AGED, PEARL, HEART = aged(), pearl(), velvet(); GILT = gilt_letter('clock_letter', (1., .87, .58)); GILT2 = gilt_letter('clock_letter_far', (.44, .41, .37), 1.4, .3); GOLDH = mat('clock_gold', (.98, .74, .34), .26, 1., .10, 0., 30.); SEED = mat('clock_seed', (.80, .74, .64), .18, 0., 0., 0., 6., .5)
SILKS = dict(rose=silk_petal('silk_rose', 'rose', bright=1.45), jade=silk_petal('silk_jade', 'jade', bright=1.28), leaf=silk_petal('silk_leaf', 'leaf', bright=1.12)); FAR = [silk_petal('silk_far', 'rose', .7, (.52, .44, .56), .62), silk_petal('silk_far_leaf', 'leaf', .7, (.60, .62, .72), .55)]
THREAD = mat('red_thread', (.50, .018, .014), .6, 0., .15, 0., 200.)

# ================================================================================================ the pieces of a flower
def petals_of(txt, k):
    """'O87:137 ...' -> petals for Bloom. Broad ones for rose, narrower ones where many stand together"""
    P = []; q = [(z[0], *map(float, z[1:].split(':'))) for z in txt.split()]; no = sum(z[0] in 'OS' for z in q); rn = random.Random(k)
    for i, (c, a, L) in enumerate(q):
        if c in 'OS': P.append(('outer', a, L * PX, (.80 if no <= 5 else .68 if no <= 7 else .58) * rn.uniform(.90, 1.10), i % 3 if c == 'O' else 10 + i % 2))
        elif c == 'I': P.append(('inner', a, L * PX, rn.uniform(.54, .68), (3, 4, 3, 4, 5)[i % 5]))
        else: P.append(('leaf', a, L * PX, rn.uniform(.40, .48), {'G': 10, 'M': 11, 'V': 12 + i % 2}[c]))
    return P
def letter(c, H, z, foot, key):
    """the letter's plate with softly broken edges, H metres high, z in front of the foot of the flower, and its five stays"""
    q = LET[c]
    if VR:      # one card with the letter cut out by its page
        t = q['tile']; h = H * .5 / .86; o = mesh('letter', [(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)], [(0, 1, 2, 3)], GILT2 if key in DIM else GILT); w = o.data.uv_layers.new(name='uv').data; [setattr(w[i], 'uv', ((t % 4 + u) / 4, 1 - (t // 4 + 1 - v) / 3)) for i, (u, v) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o.name = 'clk_letter_' + key; o['keep'] = 1; return o
    cu = bpy.data.curves.new('letter', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .0020 * H if not GAME else .0065 * H; cu.bevel_depth = .0085 * H if not GAME else 0.; cu.bevel_resolution = 2; cu.fill_mode = 'BOTH' if not GAME else 'FRONT'; cu.resolution_u = 1
    for l in q['lines' if not GAME else 'low']:
        sp = cu.splines.new('POLY'); sp.points.add(len(l) - 1); [setattr(p, 'co', (x * H, y * H, 0, 1)) for p, (x, y) in zip(sp.points, l)]; sp.use_cyclic_u = True
    o = bpy.data.objects.new('letter', cu); col.objects.link(o); bpy.context.view_layer.update(); d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); d.transform(Matrix.Translation((0, 0, z))); m = GILT2 if key in DIM else GILT; d.materials.clear(); d.materials.append(m); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); d.set_sharp_from_angle(angle=.8)
    uv = (d.uv_layers.get('uv') or d.uv_layers.new(name='uv')).data; t = q['tile']; tx_, ty_ = t % 4, t // 4
    for e in d.loops: x, y, _ = d.vertices[e.vertex_index].co; uv[e.index].uv = ((tx_ + x / H * .86 + .5) / 4, 1 - (ty_ + .5 - y / H * .86) / 3)
    [d.uv_layers.remove(w) for w in list(d.uv_layers) if w.name != 'uv']; o = bpy.data.objects.new('letter', d); col.objects.link(o); parts_ = [o]
    if not VR:
        for x, y in q['stay']: g = tube([(.004 * x / max(math.hypot(x, y), .01), .004 * y / max(math.hypot(x, y), .01), foot), (x * H * .35, y * H * .35, foot + (z - foot) * .62), (x * H * .8, y * H * .8, z - .010), (x * H, y * H, z - .0024 * H)], [.0009, .0008, .0007, .0009], m, 'stay', smooth=True, n=5); w = g.data.uv_layers['uv'].data; [setattr(l, 'uv', (.875, .1667)) for l in w]; parts_.append(g)
    n = f'letter_{key}'; join(parts_, n); o = put(n, (0, 0, 0))[0]; o.name = 'clk_letter_' + key; o['keep'] = 1; return o
def arc(b, beta, n, y=lambda u: 0., hook=False):
    """the arched wire from the hub to the pearl at angle b, seen from its pearl; beta: half its bow (30 degrees: the ring's own curve)"""
    eb, nn = AC.e2(b), AC.e2(b + 90); be = math.radians(beta); rho = RR / 2 / math.sin(be); M = eb * RR / 2 + nn * rho * math.cos(be); t0 = -be + .007 / rho; P = []
    if hook: P = [Vector((.0085 * math.cos(q), y(0), .0085 * math.sin(q))) - eb * RR for q in [math.radians(b - 30 + 175 - 26 * i) for i in range(8)][::1]][::-1]; P = P[:-1]
    for i in range(n + 1): u = i / n; t = t0 + (be - t0) * u; p = M + (-nn * math.cos(t) + eb * math.sin(t)) * rho - eb * RR; P.append(Vector((p.x, y(u), p.z)))
    return P
DIM = ('yue', 'han', 'nuan', 'yu3', 'hua3')

# ================================================================================================ flower after flower
CHECK = os.environ.get('CHECK'); rnd = random.Random(22)
for k, (ch, kind, (x, y), lh, ys, yb, txt) in FLOWERS.items():
    far = k in DIM; dx, dz = (x - 550) * PX, (550 - y) * PX; r = min(math.hypot(dx, dz), RR * .985); a = math.degrees(math.atan2(dz, dx)) % 360; d_ = math.degrees(math.asin(r / 2 / RR)); b = (a + 30 - d_) % 360; h = abs(yb - ys)
    B = Bloom(petals_of(txt, k), sum(map(ord, k)) * 7, flat=.80 if not far else .6); hub = bpy.data.objects.new('clk_hub_' + k, None); hub.empty_display_size = .03; col.objects.link(hub)
    # the plane of the wire; a far flower stands behind its wire's loop, which bows back round it
    ywire = ys if not far else yb - .045
    for q_, v in dict(key=k, a=a, r=r, bead=b, ys=-ywire, phase=rnd.uniform(0, 6.28), swing=57. if far else 53. if k == 'mini' else 60., turn=16. if not far else -6., rest=.93, aside=ASIDE.get(k, (0., 0., 0.)), n0=(TURN.get(k, (0, 0))[0], -1., TURN.get(k, (0, 0))[1])).items(): hub[q_] = v
    foot = yb - ywire if not far else .045
    f = B.object('clk_bloom_' + k, [SILKS[kind], SILKS['leaf']] if not far else FAR); f.parent = hub; f.location = (0, 0, foot); f['nodes'] = [float(n) for n in NODES]
    if CHECK: print('CHECK', k, 'petals through petals at', {n: B.crossings(B.pose(n)) for n in (0., .12, .3, .48, .6, .72, .83, .93, 1.)}, flush=True)
    # stalk, cup, heart
    bend = rnd.uniform(-.012, .012); e = [tube([(0, 0, -.001), (bend, .4 * bend, foot * .4), (bend * .5, 0, foot * .8), (0, 0, foot - .006)], [.0030, .0024, .0024, .0030], AGED, 'stalk', smooth=True), *([lathe([(.0030, -.0045), (.0062, -.003), (.0066, .0005), (.0050, .004)], AGED, n=16, name='ferrule')] if not GAME else []),
         *([lathe([(.0028, foot - .010), (.0052, foot - .008), (.0100, foot - .0045), (.0122, foot - .0005), (.0112, foot + .0004)], AGED, n=20, name='cup')] if not GAME else [])]
    e += [lathe([(.0060, foot), (.0085, foot + .003), (.0080, foot + .0065), (.0045, foot + .0090), (.0008, foot + .0096)], HEART, n=16, name='heart')]
    join(e, 'stalk_' + k); [(setattr(o, 'parent', hub), setattr(o, 'name', 'clk_stalk_' + k)) for o in put('stalk_' + k, (0, 0, 0))]
    if ch:
        H = lh * PX * .96; V = B.pose(REST); w = np.abs(V[:, 0]) < H * .50; w &= np.abs(V[:, 1]) < H * .50; zl = float(V[w, 2].max()) + .008; o = letter(ch, H, zl, .008, k); o.parent = hub; Z = []
        for q_ in [i / 10 for i in range(11)]: g_ = .22 + .78 * AC.smooth((q_ / .93 - .18) / .70); W_ = B.pose(q_); w = (np.abs(W_[:, 0]) < H * .53 * g_) & (np.abs(W_[:, 1]) < H * .53 * g_); Z.append(max(g_, (float(W_[w, 2].max()) + .008) / zl) if w.any() else g_)
        o['need'] = Z
        if GAME: o['grow'] = 1
        o.location = (0, 0, foot); o.color = (.1, 0, 0, 1); print(f'FLOWER {k} {ch}: angle {a:.0f}, {r:.2f} m out, pearl at {b:.0f}, letter {H:.3f} m high, {zl * 1000:.0f} mm before the heart', flush=True)
    # its wires: the carrying one with the ring's curve and two hair-thin ones beside it, sown with seed pearls
    Bp = AC.e2(b) * RR; uS = (2 * math.asin(r / 2 / RR)) / math.radians(60); dep = (lambda u: -ys) if not far else (lambda u, uS=uS, ywire=ywire, ys=ys: -(ys + (ywire - ys) * AC.smooth(1 - abs(u - uS) / (min(uS, 1 - uS) + .12 if u < uS else 1.02 - uS)))); e = [tube(arc(b, 30, 30 if not GAME else 12 if not VR else 9, dep, True), .0019 if not far else .0014, AGED, 'wire', smooth=False, n=6)]; sd = []
    for be in ((17 + rnd.uniform(-3, 3)), (38 + rnd.uniform(-3, 4)))[:1 if VR else 2]: e.append(tube(arc(b, be, 24 if not GAME else 8 if not VR else 6, lambda u: -ys + .0016 * math.sin(3 * u)), .0009, AGED, 'hair', smooth=False, n=4 if not GAME else 3))
    if not VR:
        for i in range(9 if not GAME else 1): P = arc(b, rnd.choice((17, 30, 38)), 40, dep); p = P[rnd.randrange(4, 37)]; q = rnd.uniform(.0018, .0036); sd.append(lathe([(.0004, -q), (q * .72, -q * .7), (q, 0), (q * .72, q * .7), (.0004, q)], SEED, p, 10, 'seed'))
    for grp, nm in ((e, 'stem_' + k), (sd, 'seeds_' + k)):
        if grp: join(grp, nm); [(setattr(o, 'name', 'clk_stem_' + k), o.__setitem__('key', k), o.__setitem__('keep', 1)) for o in put(nm, (Bp.x, YW, MZ + Bp.z))]
    # the pin on the ring about which its wire turns, a pearl at the end of the pin
    yp = -ys - .0135 if not far else YR - .0125; rod(C0 + Vector((Bp.x, YR, Bp.z)), C0 + Vector((Bp.x, (yp + .003) if not far else -ys + .004, Bp.z)), .0027, AGED, n=10, name='pin'); o = keep(lathe([(.0002, -.0105), (.0062, -.0085), (.0100, -.003), (.0105, 0), (.0100, .003), (.0062, .0085), (.0002, .0105)] if not GAME else [(.0002, -.0105), (.0078, -.0070), (.0105, 0), (.0078, .0070), (.0002, .0105)] if not VR else [(.0002, -.0105), (.0105, 0), (.0002, .0105)], PEARL, (Bp.x, YW + yp, MZ + Bp.z), 18, 'clk_pearl_' + k)); o['key'] = k; o.color = (1, 1, 1, 1)
    if not GAME: c_ = lathe([(.0030, -.004), (.0070, -.003), (.0098, .0005), (.0104, .0035), (.0096, .0035)], AGED, (Bp.x, YW + yp + .0085, MZ + Bp.z), 16, 'pearl_cup'); c_.rotation_euler.x = math.pi / 2

# ================================================================================================ the ring, its 24 marks, the thread at 22, the hand
NR = 192 if not GAME else 96 if not VR else 48; tube([(RR * math.cos(i * math.tau / NR), YW + YR, MZ + RR * math.sin(i * math.tau / NR)) for i in range(NR)], .0052, AGED, 'hour_ring', True, n=10 if not GAME else 5 if not VR else 3)
for i in range(24):
    p = AC.e2(90 - 15 * (i + 1)); big = (i + 1) % 6 == 0; q0, q1 = RR - (.034 if big else .018), MR + .010; tube([C0 + p * q0 + Vector((0, YR, 0)), C0 + p * (RR + .02) + Vector((0, YR, 0)), C0 + p * q1 + Vector((0, YR, 0))], [.0040 if big else .0022, .0034 if big else .0022, .0040 if big else .0028], AGED, 'hour_mark', smooth=False, n=8 if not GAME else 4)
    if not GAME: o = lathe([(.0090, 0), (.0100, .002), (.0085, .0042), (.0050, .0062)], AGED, C0 + p * (MR + .0005) + Vector((0, YR, 0)), 14, 'mark_foot'); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-p).to_track_quat('Z', 'Y')
    if big or not GAME: o = lathe([(.0006, -.0075), (.0042, -.0045), (.0052, 0), (.0042, .0045), (.0006, .0075)] if big else [(.0004, -.0040), (.0026, -.0020), (.0026, .0020), (.0004, .0040)], AGED, C0 + p * q0 + Vector((0, YR, 0)), 12, 'mark_tip'); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = p.to_track_quat('Z', 'Y')
p22 = AC.e2(90 - 15 * 22); s22 = AC.e2(-15 * 22); K22 = C0 + p22 * (RR + .016) + Vector((0, YR, 0)); [o for o in (tube([K22 + p22 * (.0011 * j) + (s22 * math.cos(1.05 * j) + Vector((0, 1, 0)) * math.sin(1.05 * j)) * .0036 for j in range(0, 19 if not VR else 7)], .0010, THREAD, 'thread', smooth=False, n=5),
    tube([K22 + Vector((0, -.004, 0)), K22 + Vector((.006, -.012, -.004)), K22 + Vector((.010, -.011, -.040)), K22 + Vector((.006, -.010, -.085))], [.0012, .0010, .0009, .0006], THREAD, 'thread_end'), tube([K22 + Vector((0, -.004, 0)), K22 + Vector((-.004, -.013, -.006)), K22 + Vector((-.001, -.012, -.032)), K22 + Vector((-.006, -.011, -.058))], [.0012, .0010, .0009, .0006], THREAD, 'thread_end'))]
HN = 28 if not GAME else 14 if not VR else 10; HTIP = RR - .024; q = [tube([(0, 0, -.150), (0, 0, -.02), (0, 0, .30), (0, 0, .80), (0, 0, HTIP)], [.0034, .0078, .0070, .0056, .0016], GOLDH, 'hand_bar', smooth=False, n=8), tube([(math.copysign(1, math.sin(q_)) * .034 * abs(math.sin(q_)) ** 1.35 * (1 - .28 * math.cos(q_)), 0, HTIP - .150 + .105 * math.cos(q_)) for q_ in [math.tau * i / HN for i in range(HN)]], .0034, GOLDH, 'hand_leaf', True, smooth=False, n=8),
     lathe([(.0008, -.090), (.0068, -.088), (.0085, -.084), (.0068, -.080), (.0060, .030), (.0090, .034), (.0070, .040), (.0006, .042)], AGED, n=18, name='hub_post')]; q[-1].rotation_euler.x = -math.pi / 2; T_ = lambda r_, a0, a1, n: [(r_ * math.cos(math.radians(a0 + (a1 - a0) * i / n)), 0, r_ * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
q += [tube(T_(.034, 0, 360, 36 if not GAME else 16 if not VR else 10)[:-1], .0018, AGED, 'hub_ring', True, smooth=False, n=6), tube(T_(.066, 150, 395, HN + 4), [.0008] + [.0021] * (HN + 3) + [.0008], AGED, 'hub_swirl', smooth=False, n=6), tube([(.034, 0, 0), (.0, 0, 0)], .0016, AGED, 'hub_arm', n=5), tube([(-.034, 0, 0), (0, 0, 0)], .0016, AGED, 'hub_arm', n=5), tube([(0, 0, .034), (0, 0, .066)], .0014, AGED, 'hub_arm', n=5)]
mo = [(.045 * math.cos(math.radians(t)), 0, -.190 + .045 * math.sin(math.radians(t))) for t in range(-160, -19, 10)]; q.append(tube([(x_, 0, z_ + .044) for x_, _, z_ in mo], [.0008] + [.0008 + .0066 * math.sin(math.pi * i / 14) for i in range(1, 14)] + [.0008], GOLDH, 'hand_moon', smooth=False, n=8)); join(q, 'hand'); HP = bpy.data.objects.new('clk_hand', None); HP.empty_display_size = .03; col.objects.link(HP); HP['tip'] = HTIP; HP['ys'] = -.012; [(setattr(o, 'parent', HP), setattr(o, 'name', 'clk_handpart')) for o in put('hand', (0, 0, 0))]
# the light of the pearls on the silk: a few small lamps without shadows beside the pearls, warm on the left, sea-green on the right
if not GAME:
    for k, w in dict(ai=3.4, ni=3.0, wo=2.0, hua=3.6, lai=3.2, ni2=2.0, huan=2.4, ma=2.6, yu=3.6).items():
        hub = bpy.data.objects['clk_hub_' + k]; b = AC.e2(hub['bead']) * RR * .84; o = lamp((b.x, YW - .52, MZ + b.z), (1., .50, .34) if FLOWERS[k][1] == 'rose' else (.40, 1., .84), w, .12, 'clk_light_' + k); o.data.use_shadow = False; o['key'] = k; o['full'] = w
if GAME:      # one page, two materials; what moves together becomes one object
    use('_petals_light'); lighten(CLOCK_ON, atlas('clock_atlas', 'clock_atlas'), atlas('clock_atlas_far', 'clock_atlas', (.55, .50, .60), .62))
    for h in [o for o in col.objects if o.name.startswith('clk_hub_')]: k = h['key']; merge(next(c for c in h.children if c.name.startswith('clk_bloom')), [c for c in h.children if c.name.startswith('clk_stalk')]); s_ = sorted((o for o in col.objects if o.name.startswith('clk_stem_') and o.get('key') == k), key=lambda o: o.name); merge(s_[0], s_[1:])
    s_ = [o for o in col.objects if o.name.startswith('clk_handpart')]; merge(s_[0], s_[1:])
AC.pose(None, open=1., hour=21., away=0.)
