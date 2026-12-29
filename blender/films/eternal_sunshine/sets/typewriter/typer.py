"""The typewriter that types by itself.   import typer; m = typer.load(sc); typer.play(sc, typer.sentence(24, 'formalizing that would be awful', 8, .25, 1))
Everything is a function of the picture number. An event is (frame, kind, char): 'type' 'lift' 'space' 'back' 'line'; the blow falls exactly at that frame, the letter stands there (or is gone) from that frame on.
Lengths inside: millimetres in the machine's own frame (x right, typist at -y, z up, 0 on the table under its middle); objects: metres."""
import bpy, json, math, os, random
import numpy as np
from mathutils import Matrix, Vector
H = os.path.dirname(os.path.abspath(__file__)); rad = math.radians
# ---- the machine's measures (the build reads them from here)
TILT = rad(16); P = np.array([0, 60.0, 138.0]); D = np.array([0, math.cos(TILT), -math.sin(TILT)]); U = np.array([0, math.sin(TILT), math.cos(TILT)])      # where a letter lands; how it strikes; up along the paper there
R_PAPER = 17.18; C = P + R_PAPER * D; PITCH, LINE = 2.54, 6.35; R_PIVOT, Q_BAR, REST, STEP = 66.0, -5.0, rad(102), rad(2.9)                                # 17 lines a turn of the platen
RIB, WHITE, LIFT, LIFT_W, PSI_BAIL, KEY_PIVOT = (-16.5, -3.5), (-16.8, -11.6), 9.6, 14.1, 62.0, (100.0, 30.0)
W, L, COLS, ROWS, ROW0, COL0 = 210.0, 297.0, 82, 46, 4, 14; CENTRE = 3.35                                                                                   # sheet; first line, left margin; from the top of a line's cell to the middle of its small letters
CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:'\"-_=+!@#$%¢&*()/?½¼"; BARS = "1qa2zws3xed4crf5vtg6byh7nuj8mik9,ol0.p;-/½'="
TEXT = ['so the lemma holds when n is even.', 'step 4 needs the bound for every n,', 'and i have only checked it by hand.', 'formalizing that would be awful', 'formalizing it would be very hard']
def theta(i): return (i - 21.5) * STEP
def bar_matrix(a, phi):
    """a bar's frame at angle a in the segment, swung back by phi from the blow: x = its axle, y = the way it strikes, z = along the bar"""
    X, Y, Z = math.cos(a) * np.array([1.0, 0, 0]) + math.sin(a) * U, D, -math.sin(a) * np.array([1.0, 0, 0]) + math.cos(a) * U; m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2] = X, Y, Z; m[:3, 3] = P + R_PIVOT * (math.sin(a) * np.array([1.0, 0, 0]) - math.cos(a) * U) + Q_BAR * D; c, s = math.cos(phi), math.sin(phi); return m @ np.array([[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1.0]])

# ---- the way of the paper: l = distance along the sheet from the printing point, up in front is positive
L_TOP, L_END, BACK, FRONT = 300.0, -310.0, math.pi, rad(PSI_BAIL + 2); _way = {}
def _walk(y, z, lean, n, h, lean_at):
    out = []
    for i in range(n): out.append((y, z, lean)); y += math.sin(lean) * h; z += math.cos(lean) * h; lean = lean_at((i + 1) * h)
    return out
def _ways(h=.5):
    if not _way:
        b = C + R_PAPER * D; tail = _way['tail'] = _walk(b[1], b[2], TILT, 640, h, lambda s: TILT + rad(27) * (s / 230) ** 1.25); a = C - R_PAPER * math.cos(FRONT) * D + R_PAPER * math.sin(FRONT) * U; y, z, l0 = a[1], a[2], TILT + FRONT; tz, ty_, tl = (np.array([t[k] for t in tail]) for k in (1, 0, 2)); d0 = None; out = []; lean = l0
        for i in range(620):
            out.append((y, z, lean)); gap = np.interp(z, tz, ty_) - y; d0 = d0 or gap; want = np.interp(z, tz, tl) + (l0 - np.interp(z, tz, tl)) * min(1, max(0, (gap - 1.2) / d0)) ** .62; lean += (want - lean) * .10; y += math.sin(lean) * h; z += math.cos(lean) * h
        _way['flap'] = out
    return _way
def tail_point(s, lean=False): t = _ways()['tail'][min(639, max(0, int(round(s / .5))))]; return t if lean else t[:2]
def way(l):
    """(y, z, lean) of the sheet at l"""
    if l > R_PAPER * FRONT: return _ways()['flap'][min(619, int(round((l - R_PAPER * FRONT) / .5)))]
    if l < -R_PAPER * BACK: return tail_point(-l - R_PAPER * BACK, True)
    p = l / R_PAPER; q = C - R_PAPER * math.cos(p) * D + R_PAPER * math.sin(p) * U; return q[1], q[2], TILT + p
def path_curve(col, parent):
    c = bpy.data.curves.new('tw_path', 'CURVE'); c.dimensions = '3D'; s = c.splines.new('POLY'); n = int((L_TOP - L_END) / .5) + 1; s.points.add(n - 1); s.points.foreach_set('co', np.array([(0, *(q * .001 for q in way(L_TOP - .5 * i)[:2]), 1) for i in range(n)], np.float32).ravel()); o = bpy.data.objects.new('tw_path', c); col.objects.link(o); o.parent = parent; o.hide_render = True; o.hide_viewport = False; return o

# ---- node groups
def gn(md, name):
    """an input of a node modifier by its name (.value can be set and keyed)"""
    i = next(s.identifier for s in md.node_group.interface.items_tree if getattr(s, 'in_out', '') == 'INPUT' and s.name == name); return getattr(md.properties.inputs, i)
def _group(name, inputs):
    g = bpy.data.node_groups.new(name, 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); [g.interface.new_socket(n, in_out='INPUT', socket_type='NodeSocket' + t) for n, t in inputs]; i, o = g.nodes.new('NodeGroupInput'), g.nodes.new('NodeGroupOutput')
    def node(k, ins=(), out=0, **kw):
        n = g.nodes.new(k); [setattr(n, a, v) for a, v in kw.items()]
        for a, v in (ins.items() if isinstance(ins, dict) else enumerate(ins)):
            if v is None: continue
            if isinstance(v, bpy.types.NodeSocket): g.links.new(v, n.inputs[a])
            else: n.inputs[a].default_value = v
        return n.outputs[out]
    return g, i, o, node, lambda op, a, b=None, c=None: node('ShaderNodeMath', [a, b, c], operation=op)
def slide_group():
    """lays a sheet along the path curve: Feed (mm) = how far down the sheet the printing point lies; Sway (mm) = how far its free upper end is blown back"""
    g = bpy.data.node_groups.get('tw_slide')
    if g: return g
    g, i, o, node, f = _group('tw_slide', [('Path', 'Object'), ('Feed', 'Float'), ('Sway', 'Float')]); mm = node('ShaderNodeSeparateXYZ', [node('GeometryNodeInputNamedAttribute', {'Name': 'mm'}, data_type='FLOAT_VECTOR')], None or 0).node; fac = f('DIVIDE', f('SUBTRACT', L_TOP, f('SUBTRACT', i.outputs['Feed'], mm.outputs[1])), L_TOP - L_END); info = node('GeometryNodeObjectInfo', {'Object': i.outputs['Path']}, 'Geometry', transform_space='ORIGINAL'); sm = g.nodes.new('GeometryNodeSampleCurve'); sm.mode = 'FACTOR'; g.links.new(info, sm.inputs[0]); g.links.new(fac, sm.inputs['Factor']); w = f('POWER', f('MAXIMUM', f('DIVIDE', f('SUBTRACT', mm.outputs[1], 105.0), 192.0), 0.0), 1.8); sw = f('MULTIPLY', f('MULTIPLY', i.outputs['Sway'], w), .001); x = node('ShaderNodeCombineXYZ', [f('MULTIPLY', f('SUBTRACT', mm.outputs[0], W / 2), .001), f('MULTIPLY', sw, .88), f('MULTIPLY', sw, -.47)]); pos = node('ShaderNodeVectorMath', [sm.outputs['Position'], x], operation='ADD'); g.links.new(node('GeometryNodeSetPosition', {'Geometry': i.outputs[0], 'Position': pos}), o.inputs[0]); return g
def band_group():
    """a piece of ribbon between its hooks: Slide (m) moves it along, what passes the hooks is folded away; Press (m) pushes its middle to the paper"""
    g = bpy.data.node_groups.get('tw_band')
    if g: return g
    g, i, o, node, f = _group('tw_band', [('Half', 'Float'), ('Slide', 'Float'), ('Press', 'Float')]); p = node('ShaderNodeSeparateXYZ', [node('GeometryNodeInputPosition')]).node; h = i.outputs['Half']; x = f('MAXIMUM', f('MINIMUM', f('ADD', p.outputs[0], i.outputs['Slide']), h), f('MULTIPLY', h, -1.0)); t = node('ShaderNodeMapRange', {0: f('ABSOLUTE', x), 1: f('MULTIPLY', h, .92), 2: .0013, 3: 0.0, 4: 1.0}, interpolation_type='SMOOTHSTEP'); q = f('MULTIPLY', i.outputs['Press'], t); v = node('ShaderNodeCombineXYZ', [x, f('ADD', p.outputs[1], f('MULTIPLY', q, float(D[1]))), f('ADD', p.outputs[2], f('MULTIPLY', q, float(D[2])))]); g.links.new(node('GeometryNodeSetPosition', {'Geometry': i.outputs[0], 'Position': v}), o.inputs[0]); return g

# ---- files
def finish_file(path):
    for im in bpy.data.images:
        if im.filepath and im.source == 'FILE': im.filepath = '//tex/' + os.path.basename(im.filepath.replace('\\', '/'))
    for m in bpy.data.materials: m.use_fake_user = m.name in ('tw_paper',)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True, relative_remap=False)
class Machine:
    """what load() gives back: .root (move this empty), .o['tw_carriage'] ... every part by its name, .sheet after play()"""
    def __init__(s, col): s.col = col; s.o = {o.name.split('.')[0]: o for o in col.all_objects}; s.root = s.o['tw_root']; s.sheet = None
_last = {}
def load(sc, which='tw_film'):
    """appends the machine (tw_film or tw_light) into the scene"""
    with bpy.data.libraries.load(os.path.join(H, which + '.blend'), link=False) as (a, b): b.collections = [which]; b.materials = [m for m in a.materials if m == 'tw_paper' and 'tw_paper' not in bpy.data.materials]
    c = b.collections[0]; sc.collection.children.link(c)
    for im in bpy.data.images:
        f = os.path.join(H, 'tex', os.path.basename(im.filepath.replace('\\', '/')))
        if os.path.exists(f) and os.path.basename(f) in ('type_sdf.png', 'legends.png', 'scale.png', 'paper.png', 'pencil.png'): im.filepath = bpy.path.relpath(f) if bpy.data.filepath else f
    for mt in [x for x in bpy.data.materials if x.name[:3] == 'tw_' and x.name[-4:-3] == '.' and x.name[:-4] in bpy.data.materials]: mt.user_remap(bpy.data.materials[mt.name[:-4]]); bpy.data.materials.remove(mt)
    m = Machine(c); _last[sc.name] = m; return m
def _m(sc, m): return m or _last[sc.name]

# ---- keys in one go
def curve(ob, path, index, F_, V_, interp='LINEAR'):
    """writes a whole animation curve: frames F_, values V_"""
    ad = ob.animation_data or ob.animation_data_create()
    if ad.action is None: ad.action = bpy.data.actions.new(ob.name)
    a = ad.action; fc = a.fcurve_ensure_for_datablock(ob, path, index=index) if index is not None else a.fcurve_ensure_for_datablock(ob, path); k = fc.keyframe_points; k.clear(); k.add(len(F_)); k.foreach_set('co', np.c_[F_, V_].astype(np.float32).ravel()); k.foreach_set('interpolation', np.full(len(F_), dict(CONSTANT=0, LINEAR=1, BEZIER=2)[interp], np.int32)); fc.update(); return fc
def _now(ob):
    """the object knows the picture's number: property now(f) = f, for ever in both directions"""
    ob['now'] = 0.0; curve(ob, '["now"]', None, [0, 1], [0, 1]).extrapolation = 'LINEAR'
def _times(ev, a, b, step=.25): t = sorted({round((f + k * step) / step) * step for f in ev for k in range(int(a / step), int(b / step) + 1)}); return np.array(t)

# ---- a sheet of paper
def _cells(mesh): return {n: np.empty(len(mesh.polygons) * 3, np.float32) for n in ('c_what', 'c_when', 'c_ink', 'c_dent', 'c_off')}
def _get(me, n): a = np.empty(len(me.polygons) * 3, np.float32); me.attributes[n].data.foreach_get('vector', a); return a.reshape(-1, 3)
def _put(me, n, a): me.attributes[n].data.foreach_set('vector', a.astype(np.float32).ravel()); me.update()
FX, FY = 30, 74                                                                                                     # how finely a letter's cell is cut where the dents shall be real hollows
def _sheet_mesh(name, sub=4, c0=0, c1=COLS, fine=None):
    """cells for the columns c0..c1 (the rest of the sheet is plain), every line cut into `sub` strips so that it bends; fine = {row: (first column, column behind the last)}: there the paper is cut so small that dents are real relief"""
    fine = {r: (max(c0, a), min(c1, b)) for r, (a, b) in (fine or {}).items() if 0 <= r < ROWS and min(c1, b) > max(c0, a)}; cx = np.unique(np.round(np.r_[0, np.arange(c0, c1 + 1) * PITCH, W], 6)); ys, sets = [0.0], []                       # sets[k] = the x of the strip between line k and line k + 1
    for r in range(ROWS + 1):
        y0, y1 = r * LINE, min((r + 1) * LINE, L) if r < ROWS else L; m = FY if r in fine else sub if r < ROWS else max(2, sub) - 1; xs = np.unique(np.round(np.r_[cx, np.arange(fine[r][0] * FX, fine[r][1] * FX + 1) * PITCH / FX], 6)) if r in fine else cx
        for k in range(m): ys.append(y0 + (y1 - y0) * (k + 1) / m); sets.append(xs)
    lines = [sets[0]] + [a if a is b else np.union1d(a, b) for a, b in zip(sets, sets[1:])] + [sets[-1]]; start = np.cumsum([0] + [len(l) for l in lines]); X = np.concatenate(lines); Y = np.concatenate([np.full(len(l), y) for l, y in zip(lines, ys)]); ny = len(X); F_, cell = [], []
    for k, xs in enumerate(sets):
        a, b = lines[k], lines[k + 1]; col = np.floor(xs[:-1] / PITCH + 1e-4).astype(int); col = np.where((col >= c0) & (col < c1), col, -1); r = int((ys[k] + ys[k + 1]) / 2 / LINE); cell.append(np.where((col >= 0) & (r < ROWS), r * COLS + col, -1))
        if len(a) == len(b) == len(xs): i = np.arange(len(xs) - 1); F_ += np.c_[start[k] + i, start[k + 1] + i, start[k + 1] + i + 1, start[k] + i + 1].tolist(); continue
        ia, ib = np.searchsorted(a, xs), np.searchsorted(b, xs); F_ += [tuple(range(start[k] + ia[j + 1], start[k] + ia[j] - 1, -1)) + tuple(range(start[k + 1] + ib[j], start[k + 1] + ib[j + 1] + 1)) for j in range(len(xs) - 1)]      # a strip that borders on a finer one: its faces take in all the points on the seam
    me = bpy.data.meshes.new(name); me.from_pydata((np.c_[X - W / 2, L / 2 - Y, np.zeros(ny)] * .001).tolist(), [], F_); me.shade_smooth(); me.attributes.new('mm', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.c_[X, Y, np.zeros(ny)].astype(np.float32).ravel()); n = len(F_)
    for k, v in dict(c_what=(-1, 0, 0), c_when=(1e9, 1e9, 0), c_ink=(0, 0, 0), c_dent=(0, 0, 0), c_off=(0, 0, 0)).items(): me.attributes.new(k, 'FLOAT_VECTOR', 'FACE'); _put(me, k, np.tile(np.array(v, np.float32), (n, 1)))
    me.attributes.new('cell', 'INT', 'FACE').data.foreach_set('value', np.concatenate(cell).astype(np.int32)); return me
_index = {}
def _faces(me, row, col):
    """the faces of one letter's cell"""
    n = len(me.polygons); c = np.empty(n, np.int32); me.attributes['cell'].data.foreach_get('value', c); key = (n, hash(c.tobytes()))
    if key not in _index: o = np.argsort(c, kind='stable'); _index.clear(); _index[key] = (o, c[o])
    o, c = _index[key]; a, b = np.searchsorted(c, (row * COLS + col, row * COLS + col + 1)); return o[a:b].tolist()
def _hand(c, row, col, seed):
    """this machine's habits: every letter has its own slant and height, each blow its own weight"""
    a = random.Random(ord(c) * 7919 + 5); b = random.Random((row * 131 + col) * 31 + seed); lazy = {'e': -.05, 'a': .045, 't': .05, 'n': -.035}.get(c, 0); return (b.random(), .40 + .42 * b.random() + .10 * (a.random() - .5)), (a.uniform(-.045, .045) + b.uniform(-.018, .018), lazy + a.uniform(-.04, .04) + b.uniform(-.014, .014), a.uniform(-.022, .022))
def _write(me, A, row, col, c, t1, t2, seed=0):
    if c == ' ' or not (0 <= row < ROWS and 0 <= col < COLS): return
    (s, p), off = _hand(c, row, col, seed)
    k = _faces(me, row, col); A['c_what'][k] = (CH.index(c), s, p); A['c_when'][k] = (t1, t2, 0); A['c_ink'][k] = (0, 1, .03); A['c_dent'][k] = (0, 1, 1); A['c_off'][k] = off
def _shapes(me, feed):
    """where every point of the sheet lies: in the machine, on a table, in a hand"""
    n = len(me.vertices); mm = np.empty(n * 3, np.float32); me.attributes['mm'].data.foreach_get('vector', mm); mm = mm.reshape(-1, 3); u, v = mm[:, 0] - W / 2, mm[:, 1]; ys = np.unique(v); w = {float(y): way(feed - float(y))[:2] for y in ys}; mach = np.c_[u, [w[float(a)][0] for a in v], [w[float(a)][1] for a in v]]
    a = np.abs(v - 158) / 150; curl = 7.5 * np.clip(a, 0, 2) ** 3.2 + .55 * (1 + np.sin(u * .021 + v * .013)) * np.clip(a * 1.4, 0, 1) + 2.2 * np.clip((u - 40) / 65, 0, 1) ** 2 * np.clip((v - 215) / 82, 0, 1) ** 2; flat = np.c_[u, L / 2 - v, curl + .15]
    Rb = 235.0; b = u / Rb; hx, hz = Rb * np.sin(b), Rb * (1 - np.cos(b)); t = np.clip((150 - v) / 150, 0, 1); drop = 26 * t ** 2.2; low = 6 * np.clip((v - 230) / 67, 0, 1) ** 2; held = np.c_[hx, L / 2 - v - 3.0 * t ** 3 * np.sign(150 - v).clip(0), hz * (1 - .35 * t) - drop - low]; return dict(machine=mach, flat=flat, held=held)
def _material(): return bpy.data.materials.get('tw_paper')
def sheet(sc, lines, shape='machine', name='tw_page', row0=ROW0, col0=COL0, sub=4, seed=7, parent=None, relief=None):
    """a sheet with these lines typed on it. relief: the lines (counted from 0) whose dents are real hollows in the mesh; None = all of them on a flat or held sheet of up to six lines, none in the machine. shape: 'machine' (as it stands in the machine after the last line, in the machine's frame), 'flat' (on a table, middle at 0, text reads along +x, its top toward +y) or 'held'; all three are shape keys, so one can go over into another"""
    if _material() is None:
        with bpy.data.libraries.load(os.path.join(H, 'tw_film.blend'), link=False) as (a, b): b.materials = ['tw_paper']
    relief = (range(len(lines)) if shape != 'machine' and len(lines) <= 6 else ()) if relief is None else relief; me = _sheet_mesh(name, sub, fine={row0 + i: (col0, col0 + len(lines[i])) for i in relief if lines[i]}); A = {k: _get(me, k) for k in ('c_what', 'c_when', 'c_ink', 'c_dent', 'c_off')}
    for i, t in enumerate(lines):
        for j, c in enumerate(t): _write(me, A, row0 + i, col0 + j, c, -1e6, 1e9, seed)
    [_put(me, k, a) for k, a in A.items()]; me.materials.append(_material()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.parent = parent; o['now'] = 0.0; o['row0'], o['col0'] = row0, col0; o.shape_key_add(name='Basis')
    for k, co in _shapes(me, (row0 + max(0, len(lines) - 1)) * LINE + CENTRE).items(): s = o.shape_key_add(name=k, from_mix=False); s.data.foreach_set('co', (co * .001).astype(np.float32).ravel()); s.value = float(k == shape)
    return o
def sheet_state(obj, line, first, last, ink, dent, frame=None):
    """ink and dent (0..1) of the letters first..last (both included) of a line; with `frame` they change at that picture (give the sheet a clock first: typer.clock(obj))"""
    me = obj.data; I, N, Wn = _get(me, 'c_ink'), _get(me, 'c_dent'), _get(me, 'c_when')
    for j in range(first, last + 1):
        k = _faces(me, obj['row0'] + line, obj['col0'] + j)
        if frame is None: I[k] = ink; N[k] = dent; Wn[k] = (-1e6, 1e9, 0)
        else: I[k, 2] = ink; N[k, 2] = dent; Wn[k, 1] = frame
    _put(me, 'c_ink', I); _put(me, 'c_dent', N); _put(me, 'c_when', Wn)
def clock(obj): _now(obj)

# ---- rhythm
def sentence(f0, text, cps=8.0, jitter=.25, seed=1, rests=None):
    """events for a sentence typed by somebody who thinks: cps letters a second, small rests between words, rests = {index of a letter: pictures to wait before it}. The first blow falls at f0"""
    r = random.Random(seed); t = float(f0); ev = []; fps = 24.0
    for i, c in enumerate(text):
        if i: g = fps / cps * math.exp(r.gauss(0, jitter * .8)); g *= 1.35 if text[i - 1] == ' ' else 1.12 if c == ' ' else .9 if i > 1 and text[i - 1] != ' ' and r.random() < .3 else 1; t += max(2.0, g)
        near = i and c != ' ' and text[i - 1] != ' ' and c in BARS and text[i - 1] in BARS and abs(BARS.index(c) - BARS.index(text[i - 1])) < 9      # neighbours in the basket would meet on the way: nobody can strike them quicker
        t += (rests or {}).get(i, 0); f = int(round(t)); f = max(f, ev[-1][0] + (3 if near else 2)) if ev else f; ev.append((f, 'space' if c == ' ' else 'type', c))
    return ev
def take_back(f0, text, first_slow=5, slow=8, fast=3, seed=2):
    """takes a typed text back, from its last letter to its first: a step back, then the same letter once more through the white tape. The first blow falls at f0"""
    r = random.Random(seed); ev = []; f = f0; n = 0
    for c in reversed(text):
        if c == ' ': ev.append((f - 1, 'back', ' ')); f += 2; continue
        g = slow if n < first_slow - 1 else max(fast, slow - 2 * (n - first_slow + 2)); ev += [(f - (3 if g > 4 else 1.5), 'back', ' '), (f, 'lift', c)]; n += 1; f += max(fast, g + (r.choice((-1, 0, 0, 1)) if g > fast + 1 else 0))
    return ev

# ---- how the parts move, t = pictures from the blow
def _swing(t):
    """angle of a bar: it starts slowly, is flung at the paper, rests there for a blink, falls back, trembles on its cushion"""
    t = np.asarray(t, float); s = np.clip((t + 2.0) / 1.86, 0, 1); a = REST * (1 - s ** 2.7); q = np.clip((t - .12) / 2.33, 0, 1); b = REST * (.42 * q + .58 * q * q); w = np.clip(t - 2.45, 0, 9); b = b - rad(5.5) * np.abs(np.sin(w * math.pi / .85)) * np.exp(-w / .55) * (w > 0); return np.where(t < 0, a, b)
def _bump(t, a, b, c, d): t = np.asarray(t, float); u, v = np.clip((t - a) / (b - a), 0, 1), np.clip((t - c) / (d - c), 0, 1); return u * u * (3 - 2 * u) * (1 - v * v * (3 - 2 * v))
def _many(T, ev, fn, join=np.maximum.reduce, none=0.0): return join([fn(T - f) for f in ev]) if len(ev) else np.full(len(T), none)
def clear(m):
    for o in m.col.all_objects:
        if o.name.split('.')[0] in ('tw_root', 'tw_bail'): continue                                       # these two belong to whoever stages the shot
        for d in (o, getattr(o.data, 'shape_keys', None) if o.data else None):
            if d is not None and d.animation_data: d.animation_data_clear()
def play(sc, events, lines=TEXT[:3], m=None, row0=ROW0, col0=COL0, line=None, col=None, seed=7, sub=4, cells=(0, COLS), relief=True):
    """keys the whole machine for these events. relief: the dents of the lines that are typed or taken back here are real hollows. lines = what stands on the sheet before; line, col = where the carriage stands when it begins (first line after them, left margin)"""
    m = _m(sc, m); o = m.o; clear(m); events = sorted(events, key=lambda e: e[0]); line = len(lines) if line is None else line; col = 0 if col is None else col
    if m.sheet: bpy.data.objects.remove(m.sheet, do_unlink=True)
    at, busy = [line, col], {}
    for f, kind, c in events:                                                                       # which cells the type will meet
        if kind in ('type', 'lift'): a, b = busy.get(at[0], (999, 0)); busy[at[0]] = (min(a, at[1]), max(b, at[1] + 1))
        at[1] += (kind in ('type', 'space')) - (kind == 'back'); at = [at[0] + 1, 0] if kind == 'line' else at
    me = _sheet_mesh('tw_sheet', sub, *cells, fine={row0 + q: (col0 + a, col0 + b) for q, (a, b) in busy.items()} if relief else None); A = {k: _get(me, k) for k in ('c_what', 'c_when', 'c_ink', 'c_dent', 'c_off')}
    for i, t in enumerate(lines):
        for j, c in enumerate(t): _write(me, A, row0 + i, col0 + j, c, -1e6, 1e9, seed)
    x_of = lambda c: W / 2 - (col0 + c + .5) * PITCH; steps, feeds, hit, lifts, swings, lev, xs = [], [], {}, [], [], [], (line, col); keys = {}; done = {}
    for f, kind, c in events:
        if kind == 'type': _write(me, A, row0 + line, col0 + col, c, f, 1e9, seed); hit.setdefault(c, []).append((f, 0)); keys.setdefault(c, []).append(f); steps.append((f + .28, .85, col, col + 1)); done[(line, col)] = c; col += 1
        elif kind == 'lift':
            A['c_when'][_faces(me, row0 + line, col0 + col), 1] = f
            if done.get((line, col), c) != c or (line < len(lines) and lines[line][col:col + 1] != c): print('NOTE lift: another letter stands there', f, c, line, col)
            hit.setdefault(c, []).append((f, 1)); keys.setdefault(c, []).append(f); lifts.append((f, c))
        elif kind == 'space': keys.setdefault('space', []).append(f); steps.append((f, .85, col, col + 1)); col += 1
        elif kind == 'back': keys.setdefault('back', []).append(f); steps.append((f - .3, .9, col, col - 1)); col -= 1
        elif kind == 'line': feeds.append((f, line, line + 1)); n = col; line += 1; col = 0; lev.append(f); steps.append((f + 1.5, 1.0 + max(0, n) * .32, n, 0)) if n else None
    [_put(me, k, a) for k, a in A.items()]; me.materials.append(_material()); sh = bpy.data.objects.new('tw_sheet', me); m.col.objects.link(sh); sh.parent = o['tw_carriage']; m.sheet = sh; sh['row0'], sh['col0'] = row0, col0; _now(sh); md = sh.modifiers.new('slide', 'NODES'); md.node_group = slide_group(); gn(md, 'Path').value = o['tw_path']; v0 = (row0 + xs[0]) * LINE + CENTRE; gn(md, 'Feed').value = v0
    path = lambda md_, n: f'modifiers["{md_.name}"].' + gn(md_, n).path_from_id('value').split('].', 1)[1]
    # the bars: the picture of all blows on one bar is the nearest of them
    hits = sorted(f for c in hit for f, _ in hit[c]); inks = [f for c in hit for f, k in hit[c] if k == 0]; whites = [f for f, _ in lifts]
    for i, c in enumerate(BARS):
        b = o[f'tw_bar_{i:02d}']; b.rotation_euler[0] = REST
        if c in hit: T_ = _times([f for f, _ in hit[c]], -2.25, 5); curve(b, 'rotation_euler', 0, T_, _many(T_, [f for f, _ in hit[c]], _swing, np.minimum.reduce))
    # ribbon and white tape: up with the bar, pushed to the paper by the slug
    def near(T, ev, gap): return np.clip(gap - R_PIVOT * np.sin(np.minimum(_many(T, ev, _swing, np.minimum.reduce, REST), math.pi / 2)), 0, gap - .04)
    for ev, fork, mid, side, lift, gap in ((inks, 'tw_fork', 'tw_ribbon_mid', 'tw_ribbon', LIFT, 1.9), (whites, 'tw_white', 'tw_tape_mid', 'tw_tape', LIFT_W, 2.72)):
        if not ev or fork not in o: continue
        T_ = _times(ev, -2.25, 5); up = _many(T_, ev, lambda t: _bump(t, -1.8, -.4, .4, 2.0) - .035 * np.sin(np.clip((t - 2.0) / 1.2, 0, 1) * math.pi)); b = o[fork].location.copy() * 0
        for ax in (1, 2): curve(o[fork], 'location', ax, T_, up * lift * U[ax] * .001)
        curve(o[mid], path(o[mid].modifiers['band'], 'Press'), None, T_, near(T_, ev, gap) * .001)
        for n in 'LR':
            q = o.get(f'{side}_{n}')
            if q: curve(q.data.shape_keys, 'key_blocks["up"].value', None, T_, np.clip(up, 0, 1.0))
    _tape(m, lifts)
    for n in ('tw_ribbon_mid', 'tw_ribbon_L', 'tw_ribbon_R'):                                                 # the black ribbon runs on by half a letter at every blow
        if n in o: o[n]['slide'] = 0.0; T_ = _times(inks, -.5, 2) if inks else None; inks and curve(o[n], '["slide"]', None, T_, 1.3 * sum(_bump(T_ - f, .4, 1.6, 90, 91) for f in inks))
    # the keys
    for c, ev in keys.items():
        k = o.get(f'tw_key_{c}' if c.isalnum() else f'tw_key_{ord(c)}')
        if k: T_ = _times(ev, -2.75, 4); curve(k, 'rotation_euler', 0, T_, _many(T_, ev, lambda t: _bump(t, -2.5, -.35, .45, 2.6) + .05 * _bump(t, 2.2, 2.6, 2.6, 3.4) * -1) * 6.6 / k['reach'])
    # the carriage: one letter to the left after every blow, with a jolt
    ca = o['tw_carriage']; T_ = _times([s[0] for s in steps] or [0], -.5, 1); T_ = np.unique(np.r_[T_, *[np.arange(s[0], s[0] + s[1] + 2.5, .25) for s in steps]]) if steps else np.array([0.0]); X_ = np.full(len(T_), x_of(xs[1]))
    for f, d, a, b in steps: s = np.clip((T_ - f) / d, 0, 1); w = np.clip(T_ - f - d, 0, 9); X_ += (x_of(b) - x_of(a)) * (s * s * (3 - 2 * s) if d > 1.2 else np.sin(s * math.pi / 2)) + (w > 0) * np.sign(b - a) * .10 * np.exp(-w / .5) * np.sin(w * 5.2)
    curve(ca, 'location', 0, T_, X_ * .001)
    # the platen turns a line, the sheet goes with it
    pl = o['tw_platen']; one = LINE / R_PAPER; pl.rotation_euler[0] = -xs[0] * one
    if feeds: T_ = _times([f for f, *_ in feeds], -.5, 5); s = sum(np.where(np.clip((T_ - f) / 2.6, 0, 1) < 1, np.clip((T_ - f) / 2.6, 0, 1) ** 1.5, 1 + .03 * np.exp(-np.clip(T_ - f - 2.6, 0, 9) / .4) * np.sin(np.clip(T_ - f - 2.6, 0, 9) * 6)) for f, *_ in feeds); curve(sh, path(md, 'Feed'), None, T_, v0 + s * LINE); curve(pl, 'rotation_euler', 0, T_, -(xs[0] + s) * one)
    if lev and 'tw_lever' in o: T_ = _times(lev, -3, 9); curve(o['tw_lever'], 'rotation_euler', 2, T_, -rad(24) * _many(T_, lev, lambda t: _bump(t, -2.5, 2.5, 3.5, 8.5)))
    # reels turn a little with every blow; the whole machine trembles on its rubber feet
    for n, s in (('tw_spool_L', 1), ('tw_spool_R', 1)):
        if n in o and inks: T_ = _times(inks, -.5, 2); curve(o[n], 'rotation_euler', 2, T_, s * rad(3.2) * sum(np.clip((T_ - f) / 1.2, 0, 1) for f in inks))
    sk = o['tw_shake']; kick = [(f, 1.0) for f in hits] + [(f, .55) for f in keys.get('space', [])] + [(f, .5) for f in keys.get('back', [])] + [(f + 1.5 + d, 1.8) for f, d, a, b in steps if d > 2]
    if kick:
        T_ = _times([f for f, _ in kick], -.25, 5); rr = random.Random(seed); K = [(f, a, rr.uniform(-1, 1), rr.uniform(.7, 1.2)) for f, a in kick]; w = lambda f, k=5.0, d=.9: np.where(T_ >= f, np.exp(-np.clip(T_ - f, 0, 9) / d) * np.sin(np.clip(T_ - f, 0, 9) * k), 0)
        curve(sk, 'location', 2, T_, sum(-a * h * w(f) for f, a, s, h in K) * .00026); curve(sk, 'location', 1, T_, sum(a * h * w(f, 4.1) for f, a, s, h in K) * .00030); curve(sk, 'location', 0, T_, sum(a * s * w(f, 3.7) for f, a, s, h in K) * .00016); curve(sk, 'rotation_euler', 0, T_, sum(a * h * w(f, 4.6) for f, a, s, h in K) * .00055)
        T_ = _times([f for f, _ in kick], 0, 18, .5); curve(sh, path(md, 'Sway'), None, T_, sum(np.where(T_ >= f, 2.1 * a * s * np.exp(-np.clip(T_ - f, 0, 60) / 5.5) * np.sin(np.clip(T_ - f, 0, 60) * .9), 0) for f, a, s, h in K))      # the free end of the sheet trembles after every blow
    m.last = max([e[0] for e in events] or [0]); m.state = (line, col); return m
def _tape(m, lifts):
    """what the white tape has carried off stands on it, a step further to the left after every blow"""
    im = bpy.data.images.get('tw_tape_data'); px = [0.0, 0.0, 0.0, 1.0] * 64
    for i, (f, c) in enumerate(lifts[:64]): px[i * 4:i * 4 + 2] = [CH.index(c) + 1.0, float(f)]
    if im: im.pixels.foreach_set(px); im.update(); im.pack()
    for n in ('tw_tape_mid', 'tw_tape_L', 'tw_tape_R'):
        o = m.o.get(n)
        if o is None: continue
        _now(o); o['slide'] = PITCH / 2
        if lifts: T_ = _times([f for f, _ in lifts], -.5, 2.5); curve(o, '["slide"]', None, T_, PITCH * (.5 + sum(_bump(T_ - f, .5, 1.7, 90, 91) for f, _ in lifts)))

# ---- the room without end: many light machines
class Row: pass
def _still(o, f):
    """the object as it stands at picture f, without its curves"""
    q = o.copy(); q.animation_data_clear(); a = o.animation_data
    for fc in (c for l in a.action.layers for st in l.strips for bag in st.channelbags for c in bag.fcurves) if a and a.action else ():
        v = fc.evaluate(f); p = fc.data_path
        if p[:2] == '["': q[p[2:-2]] = v
        elif p.startswith('modifiers'): i = p.split('inputs.')[1].split('.')[0]; getattr(q.modifiers[p.split('"')[1]].properties.inputs, i).value = v
        elif 'tw_bar' in o.name or 'tw_key' in o.name or 'tw_fork' in o.name: pass
        else: getattr(q, p)[fc.array_index] = v
    if 'tw_bar' in o.name: q.rotation_euler[0] = REST
    elif 'tw_key' in o.name: q.rotation_euler[0] = 0
    elif 'tw_fork' in o.name: q.location = (0, 0, 0)
    if o.data is not None and getattr(o.data, 'shape_keys', None): q.data = o.data.copy(); q.data.shape_keys.animation_data_clear(); [setattr(k, 'value', 0) for k in q.data.shape_keys.key_blocks[1:]]
    return q
def _merge(sc, objs, name, parent):
    """everything that never moves becomes one mesh"""
    t = bpy.data.collections.new('tw_tmp'); [t.objects.link(o) for o in objs]; g = bpy.data.node_groups.new('tw_tmp', 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); ci = g.nodes.new('GeometryNodeCollectionInfo'); ci.inputs[0].default_value = t; ci.transform_space = 'RELATIVE'; rl = g.nodes.new('GeometryNodeRealizeInstances'); u = g.nodes.new('NodeGroupOutput'); g.links.new(ci.outputs[0], rl.inputs[0]); g.links.new(rl.outputs[0], u.inputs[0]); h = bpy.data.objects.new(name, bpy.data.meshes.new(name)); sc.collection.objects.link(h); sc.collection.children.link(t); md = h.modifiers.new('m', 'NODES'); md.node_group = g; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(h.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); h.modifiers.clear(); h.data = me; sc.collection.objects.unlink(h); h.parent = parent; bpy.data.collections.remove(t); bpy.data.node_groups.remove(g); return h
def row(sc, places, seed=1, text='i am.', masters=6, length=1400, name='tw_light', fine=()):
    """light machines at the places ((x, y, z) or (x, y, z, turn in radians) or a Matrix), each typing `text` again and again in its own rhythm. Few machines are really keyed, the others stand in for them; neighbours never the same.
    fine: the numbers of the places that are seen from close by; there stands the big machine (568,000 triangles each).
    Gives back a Row: .inst[k] = the empty of machine k"""
    r = random.Random(seed); R_ = Row(); R_.sc, R_.cols, R_.inst, R_.of, R_.still, R_.hits = sc, [], [], [], {}, []; keep = _last.get(sc.name); used = {f'tw_bar_{BARS.index(c):02d}' for c in text if c != ' '} | {f'tw_key_{c}' if c.isalnum() else f'tw_key_{ord(c)}' for c in text if c != ' '} | {'tw_key_space', 'tw_fork', 'tw_ribbon_mid', 'tw_ribbon_L', 'tw_ribbon_R', 'tw_platen', 'tw_lever', 'tw_carriage_body', 'tw_release', 'tw_bail_bar', 'tw_sheet'}
    fine = list(fine)
    for k in range(masters + len(fine)):
        big = k >= masters; m = load(sc, 'tw_film' if big else name); n0 = 2 + (k * 5 + r.randrange(3)) % 13; f = -40.0 + r.uniform(0, 30); ev = []; ln = n0
        while f < length and ln < ROWS - ROW0 - 3:
            s = sentence(int(f), text, r.uniform(4.2, 7.5), .3, r.randrange(9999)); ev += s; f = s[-1][0] + r.uniform(7, 22) * (3 if r.random() < .18 else 1); ev.append((int(f), 'line', '')); f += r.uniform(13, 24); ln += 1
        R_.hits.append(np.array([e[0] for e in ev if e[1] != 'line'] or [0])); R_.hits[-1] = np.r_[R_.hits[-1], [e[0] + q for e in ev if e[1] == 'line' for q in (1, 4, 7)]]; play(sc, ev, lines=[text] * n0, m=m, row0=2, sub=4 if big else 2, seed=k, cells=(COL0, COL0 + len(text) + 1), relief=False); c = m.col; dead = [o for o in c.objects if o.type == 'MESH' and o.name.split('.')[0] not in used]; sc.frame_set(0); bpy.context.view_layer.update(); one = _merge(sc, dead, f'tw_row_body_{k}', None); c.objects.link(one); one.parent = m.o['tw_shake']; [bpy.data.objects.remove(o, do_unlink=True) for o in dead]
        for o in [o for o in c.objects if o.type == 'EMPTY' and not o.children and o.name.startswith('tw_hub')]: bpy.data.objects.remove(o)
        sc.collection.children.unlink(c); c.name = f'tw_row_{k}'; R_.cols.append(c)
    if keep: _last[sc.name] = keep
    g = bpy.data.collections.new('tw_rows'); sc.collection.children.link(g); R_.group = g; last = []
    for i, p in enumerate(places):
        k = r.choice([k for k in range(masters) if k not in last[-2:]] or [0]); last.append(k); k = masters + fine.index(i) if i in fine else k; e = bpy.data.objects.new(f'tw_machine_{i:03d}', None); e.instance_type = 'COLLECTION'; e.instance_collection = R_.cols[k]; e.empty_display_size = .05; g.objects.link(e); R_.inst.append(e); R_.of.append(k)
        if isinstance(p, Matrix): e.matrix_world = p
        else: e.location = p[:3]; e.rotation_euler[2] = p[3] if len(p) > 3 else 0
    _last[sc.name + '_row'] = R_; return R_
def _show(o, f, on):
    """visible from picture f on (on) or until it (not on)"""
    for p in ('hide_render', 'hide_viewport'): curve(o, p, None, [f - 1, f], [1, 0] if on else [0, 1], 'CONSTANT')
def row_stop(k, f, r=None):
    """machine k stands still from picture f on, or from one of the next few at which all its bars have come to rest (its line stays unfinished). Gives back the empty; ['stops'] on it = the picture"""
    r = r or [v for n, v in _last.items() if n.endswith('_row')][-1]; H_ = r.hits[r.of[k]]; f = next((q for q in range(int(f), int(f) + 14) if not np.any((q - H_ > -3) & (q - H_ < 4))), int(f)); c = bpy.data.collections.new(f'tw_still_{k:03d}'); src = list(r.cols[r.of[k]].objects); new = {o: _still(o, f) for o in src}
    for o, q in new.items(): c.objects.link(q); q.parent = new.get(o.parent); q.matrix_parent_inverse = o.matrix_parent_inverse
    for q in new.values():
        for md in q.modifiers:
            if md.type == 'NODES' and md.node_group.name == 'tw_slide': gn(md, 'Path').value = next(n for o, n in new.items() if o.name.startswith('tw_path'))
    e = bpy.data.objects.new(f'tw_stopped_{k:03d}', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.matrix_world = r.inst[k].matrix_world; r.group.objects.link(e); e['stops'] = f; r.still[k] = (e, f); _show(r.inst[k], f, False); _show(e, f, True); return e
def row_hide(k, f, r=None):
    """machine k is gone from picture f on"""
    r = r or [v for n, v in _last.items() if n.endswith('_row')][-1]
    if k in r.still:
        e, a = r.still[k]
        for p in ('hide_render', 'hide_viewport'): curve(e, p, None, [a - 1, a, f], [1, 0, 1], 'CONSTANT')
    else: _show(r.inst[k], f, False)

# ---- the pencil: dots under a word, and the word that means let it stand
_pen = {}
def _pencil():
    if not _pen: _pen.update(json.load(open(os.path.join(H, 'pencil.json'))))
    return _pen
def dots(sheet_, f0, f1):
    """five dots under `awful` in line 4, one after the other, from picture f0 to f1, on a flat sheet"""
    sheet_['dots'] = 0.0; curve(sheet_, '["dots"]', None, [f0, f1], [0, 1]); sheet_['pencil_dots'] = (float(f0), float(f1)); _pencil()
def stet(sheet_, f0, f1):
    """the word stet, written by hand in the margin behind line 4 from picture f0 to f1"""
    sheet_['stet'] = 0.0; curve(sheet_, '["stet"]', None, [f0, f1], [0, 1]); sheet_['pencil_stet'] = (float(f0), float(f1)); _pencil()
def _flat_z(x, y): a = abs(y - 158) / 150; return 7.5 * a ** 3.2 + .55 * (1 + math.sin((x - W / 2) * .021 + y * .013)) * min(1, a * 1.4) + 2.2 * min(1, max(0, (x - W / 2 - 40) / 65)) ** 2 * min(1, max(0, (y - 215) / 82)) ** 2 + .15      # the curl of the flat sheet, as in _shapes
def pencil_at(sheet_, f, tilt=52.0, turn=-38.0):
    """where the pencil is at picture f: a world matrix; its origin = the point of the lead, its z axis = up along the pencil toward the hand (a pencil whose point lies at its own origin can be given it as matrix_world).
    tilt = degrees the pencil stands up from the paper, turn = where its blunt end leans, seen by the reader (-90 = straight down the page toward him, 0 = to the right)"""
    P = _pencil(); f = float(f); up = lambda u, a, b, h: h * math.sin(math.pi * min(1, max(0, (u - a) / (b - a)))) ** .8; D, S = sheet_.get('pencil_dots'), sheet_.get('pencil_stet'); lerp = lambda p, q, t: [a + (b - a) * t for a, b in zip(p, q)]; ease = lambda t: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, t))); d = [q[:2] for q in P['dots']]; w = P['word']; first = w[0][0][1:3]; x, y, z = d[0][0], d[0][1], 6.0
    if D and (not S or f < D[1]):                                                               # each dot: down, pressed and turned, up and over to the next
        u = (f - D[0]) / (D[1] - D[0]) * 5; k = min(4, max(0, int(math.floor(u)))); q = u - k; h = .36; e = .70; a = d[k - 1] if k else d[0]; x, y = lerp(a, d[k], ease(q / h)) if q < h else d[k]; z = (6.0 if k == 0 else 2.6 * math.sin(math.pi * min(1, max(0, (q + 1 - e) / (1 - e + h))))) * (1 - ease(q / h)) if q < h else 0.0 if q < e else 2.6 * math.sin(math.pi * min(1, (q - e) / (1 - e + h))); z = max(z, 6.0 * (1 - ease((f - D[0] + 8) / 8 + 0)) if f < D[0] else 0)
    elif S:
        u = (f - S[0]) / (S[1] - S[0]); x, y, z = *first, 0.0
        if u < w[0][0][0]: a = D[1] if D else S[0] - 12; t = ease((f - a) / max(1e-6, S[0] + w[0][0][0] * (S[1] - S[0]) - a)); x, y = lerp(d[4] if D else first, first, t); z = 5.0 * math.sin(math.pi * t) if D else 6.0 * (1 - t)
        else:
            for i, s in enumerate(w):
                if u <= s[-1][0]: j = max(1, next(j for j, q in enumerate(s) if q[0] >= u)) if u > s[0][0] else 1; a, b = s[j - 1], s[j]; t = min(1, max(0, (u - a[0]) / max(1e-9, b[0] - a[0]))); x, y = lerp(a[1:3], b[1:3], t); z = 0.0; break
                n = w[i + 1][0] if i + 1 < len(w) else None
                if n and u < n[0]: t = (u - s[-1][0]) / (n[0] - s[-1][0]); x, y = lerp(s[-1][1:3], n[1:3], ease(t)); z = 2.4 * math.sin(math.pi * t); break
            else: x, y = w[-1][-1][1:3]; z = min(14.0, max(0.0, (f - S[1])) * .9)
    a, b = math.radians(tilt + 2.0 * math.sin(x * .9)), math.radians(turn); ax = Vector((math.cos(b) * math.cos(a), math.sin(b) * math.cos(a), math.sin(a))); side = Vector((0, 0, 1)).cross(ax).normalized(); R_ = Matrix((side, ax.cross(side), ax)).transposed().to_4x4(); return sheet_.matrix_world @ Matrix.Translation(((x - W / 2) * .001, (L / 2 - y) * .001, (_flat_z(x, y) + z) * .001)) @ R_
def pencil(sc, name='tw_pencil'):
    """a yellow-green stub, bitten, sharpened with a knife; its point lies at the object's origin, it stands along +z"""
    with bpy.data.libraries.load(os.path.join(H, 'pencil.blend'), link=False) as (a, b): b.objects = ['tw_pencil']
    o = b.objects[0]; o.name = name; sc.collection.objects.link(o); return o
