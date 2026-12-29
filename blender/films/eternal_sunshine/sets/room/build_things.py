# second half of build.py (run by it, same names): furniture, lamps, small things, marks, the repeated modules; saves room.blend
import json, shutil
mats.plain('joint', (.030, .042, .040), .9); TEXD = os.path.join(HERE, 'tex'); hexc = lambda h: tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (0, 2, 4))
def bring(name, asset, c, M, only=None, at=(0, 0, 0), fix=None, pose=None):
    """a CC0 model: its parts joined, set in place, its pictures copied into tex/"""
    with bpy.data.libraries.load(f'{CC}/{asset}/{asset}.blend') as (a, b): b.objects = [n for n in a.objects if not n.startswith(('wdg', 'WGT')) and (only is None or any(n.endswith(q) for q in only))]
    obs = [o for o in b.objects if o and o.type == 'MESH' and len(o.data.polygons) and o.data.materials]; [sc.collection.objects.link(o) for o in b.objects if o and o.name not in sc.collection.objects]; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); parts = []; where = {o.name: o for o in obs}; M = M(where) if callable(M) else M; pose = pose(where) if pose else None
    for o in obs: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(T(*[-q for q in at]) @ M @ (pose(o.name) if pose else Matrix()) @ o.matrix_world); n = bpy.data.objects.new(name, me); c.objects.link(n); parts.append(n)
    for o in b.objects:
        if o: bpy.data.objects.remove(o)
    if len(parts) > 1:
        with bpy.context.temp_override(active_object=parts[0], object=parts[0], selected_objects=parts, selected_editable_objects=parts): bpy.ops.object.join()
    o = parts[0]; o.name = name; o.data.name = name; o.location = at
    for m in o.data.materials:
        for n in m.node_tree.nodes:
            if n.bl_idname == 'ShaderNodeTexImage' and n.image and not n.image.name.startswith('cc0_'):
                base = os.path.basename(n.image.filepath.replace('\\', '/')); src = next((os.path.join(r_, base) for r_, d_, f_ in os.walk(f'{CC}/{asset}') if base in f_), None); dst = os.path.join(TEXD, 'cc0_' + base)
                if src: shutil.copyfile(src, dst); n.image.filepath = dst; n.image.name = 'cc0_' + base
                else: print('NOTE missing picture', base)
        if fix: fix(m)
    return o
def recolour(hue=.5, sat=1.0, val=1.0, tint=None, k=.0):
    def fix(m):
        t = m.node_tree; b = next((n for n in t.nodes if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None)
        if b is None or not b.inputs['Base Color'].is_linked or m.get('seen'): return
        s = b.inputs['Base Color'].links[0].from_socket; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value, h.inputs['Saturation'].default_value, h.inputs['Value'].default_value = hue, sat, val; t.links.new(s, h.inputs['Color']); out = h.outputs[0]
        if tint: x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = k; x.inputs[7].default_value = (*tint, 1); t.links.new(out, x.inputs[6]); out = x.outputs[2]
        t.links.new(out, b.inputs['Base Color']); m['seen'] = 1
    return fix
# ---------------------------------------------------------------- desk
def desk(c):
    D = P.DESK; s = Shape('desk'); x, y, w, d, z = D['x'], D['y'], D['w'], D['d'], D['z']; x0, y0 = x - w / 2, y - d / 2; U = lambda p: ((p[0] - x0) / w, (p[1] - y0) / d); t = .027
    edges = [y0, y0 + .215, y0 + .445, y0 + d]
    for a, b in zip(edges, edges[1:]): s.box((w, b - a - .0004, t), (x, (a + b) / 2, z - t / 2), 'desk_top', .0045, seg=3, cuts=(8, 2, 1), U=U)
    lx, ly = w / 2 - .055, d / 2 - .055
    for sx in (-1, 1):
        for sy in (-1, 1):
            V, F, G, W = [], [], [], []; top, bot, r_ = .029, .0185, .004; px, py = x + sx * lx, y + sy * ly; off = RND.uniform(0, 6); row = RND.randrange(12)
            for k, (zz, hw) in enumerate([(0, bot - .003), (.004, bot), (.30, bot + .0045), (z - t - .115, top), (z - t, top)]):
                ring = [(-hw + r_, -hw), (hw - r_, -hw), (hw, -hw + r_), (hw, hw - r_), (hw - r_, hw), (-hw + r_, hw), (-hw, hw - r_), (-hw, -hw + r_)]
                for i, (qx, qy) in enumerate(ring): V.append((px + qx, py + qy, zz)); G.append((off + zz, row * 1.9 / 12 - .05 + i * .015)); W.append((.75, .4 if zz < .005 else 0, RND.random() * .1 + .4))
            for k in range(4):
                for i in range(8): j = (i + 1) % 8; F.append((k * 8 + i, k * 8 + j, (k + 1) * 8 + j, (k + 1) * 8 + i))
            F.append(tuple(range(7, -1, -1))); s.put(V, F, G, W, 'desk')
    zt = z - t; s.box((w - .17, .020, .105), (x, y + ly, zt - .0525), 'desk', .002)
    for sx in (-1, 1): s.box((.020, d - .17, .105), (x + sx * lx, y, zt - .0525), 'desk', .002)
    s.box((w - .17, .020, .020), (x, y - ly, zt - .010), 'desk', .002); s.box((w - .17, .020, .014), (x, y - ly, zt - .098), 'desk', .002)
    for sx in (-1, 1): s.box((.25, .020, .073), (x + sx * .431, y - ly, zt - .0555), 'desk', .002)
    s.box((.602, .019, .070), (x, y - ly - .003, zt - .0555), 'desk', .003, cuts=(6, 1, 1))
    for sx in (-1, 1): s.lathe(fine([(0, 0), (.008, 0), (.0075, .006), (.0085, .010), (.0140, .015), (.0155, .021), (.0125, .026), (.006, .0285), (0, .029)]), 'brass', T(x + sx * .15, y - ly - .0125, zt - .0555) @ R(90, 'X'), 22, touch=.7)
    return s.done(c)
desk(own('desk')); print('BUILT desk', flush=True)
# ---------------------------------------------------------------- shelf and books
def shelf(c):
    S = P.SHELF; s = Shape('shelf'); t, d, H = S['t'], S['d'], S['h']; x0, x1 = S['x0'], S['x1']; w = x1 - x0; yb = -Y + .012; y0 = -Y + .002; n = len(S['boards']); m = 'shelf'
    for x in (x0 + t / 2, x1 - t / 2): s.box((t, d, H), (x, -Y + d / 2, H / 2), m, .0025, cuts=(1, 3, 12))
    s.box((w - 2 * t, .004, H - .05), (x0 + w / 2, -Y + .0080, H / 2 + .024), 'joint', .001)
    for q in range(9): bw_ = (w - 2 * t) / 9; s.box((bw_ - .0010 - RND.random() * .0012, .010, H - .05), (x0 + t + bw_ * (q + .5) + RND.gauss(0, .0003), -Y + .0150 + RND.gauss(0, .0004), H / 2 + .024), m, .0019, seg=3, cuts=(1, 1, 8))                                                         # joints of the back boards
    for i, z in enumerate(S['boards']):
        U = lambda p, i=i: ((p[0] - x0 - t) / (w - 2 * t), 1 - (i + min(.999, max(.001, (p[1] + Y) / d))) / n)
        s.box((w - 2 * t - .0006, d - .012, t), (x0 + w / 2, -Y + .012 + (d - .012) / 2, z - t / 2), 'shelf_top', .0028, seg=3, cuts=(10, 2, 1), U=U)
    s.box((w + .036, d + .022, t), (x0 + w / 2, -Y + (d + .022) / 2, H + t / 2), 'shelf', .005, seg=3, cuts=(10, 2, 1)); s.box((w + .016, .012, .020), (x0 + w / 2, -Y + d + .004, H - .010), m, .004); s.box((w - 2 * t, .018, S['boards'][0] - t), (x0 + w / 2, -Y + d - .020, (S['boards'][0] - t) / 2), m, .003)
    return s.done(c)
shelf(own('shelf'))
CLOTH = ['4a2320', '2f3d33', '26323f', '6b5a3c', '57534a', '3a2a22', '70706a', '7a4a2a', '2c2c30', '8a7c5e', '44505a', '5b2f2f', '36453c', 'a39a80', '6f7f7c']
def books(c):
    s = Shape('books'); S = P.SHELF
    for q in P.books():
        r = random.Random(q['seed']); t, h, d = q['t'], q['h'], q['d']; col = hexc(r.choice(CLOTH)); pap = q['kind'] == 'p'; col = tuple(min(1, v * r.uniform(.8, 1.25)) for v in col); b = .0011 if pap else .0026; over = 0 if pap else .0032; rnd = 0 if pap else min(.006, t * .22); bz = S['boards'][q['board']]
        if 'lie' in q: M = T(q['x'], -Y + q['back'], bz + q['lie']) @ R(q.get('turn', 0)) @ T(-h / 2, 0, t) @ R(90, 'Y') @ T(t / 2, 0, 0)
        else: a = q['lean']; M = T(q['x'], -Y + q['back'], bz) @ (T(-t / 2, 0, 0) @ R(-a, 'Y') @ T(t / 2, 0, 0) if a else T())
        # cover seen from above, spine toward the room (+y)
        n = 8; back = [(-t / 2 + t * k / n, d + rnd * math.sin(math.pi * k / n) - .0006) for k in range(n + 1)]; gut = .0 if pap else .0016
        outer = [(-t / 2, 0), (-t / 2, d - .012), (-t / 2 + gut, d - .0075), (-t / 2, d - .003)] + back[0:] + [(t / 2, d - .003), (t / 2 - gut, d - .0075), (t / 2, d - .012), (t / 2, 0)]; inner = [(x_ * (1 - 2 * b / t), min(y_, d - .001) - (b if y_ > d - .002 else 0)) for x_, y_ in outer]; m = len(outer); V, G, W, Mx, F, gilt = [], [], [], [], [], []
        o1, sun, gs = r.uniform(0, 6), r.uniform(.2, 1), r.random(); bands = sorted(r.uniform(.05, .95) for k in range(3)); lines = [] if pap or gs < .35 else ([.10, .115, .88, .895] if gs < .7 else [.16, .30, .84, .86]); zs = sorted({0, .0012, h * .5, h - .0012, h} | {h * v_ + e for v_ in lines for e in (-.0011, -.0008, .0008, .0011)})
        for z in zs:
            for i, (x_, y_) in enumerate(outer): spine = 4 <= i <= m - 5; V.append((x_, y_, z)); G.append((o1 + z, i * .01 + (x_ if spine else y_))); tip = min(1, max(0, 1 - min(z, h - z) / .004)); W.append((max(tip * (1 if spine else .7), .8 if i in (0, m - 1) else 0), .6 if i in (2, m - 3) else 0, sun if spine else 0)); Mx.append((i / (m - 1), z / h)); gilt.append(1.0 if spine and any(abs(z - h * v_) < .0009 for v_ in lines) else 0.0)
        L = len(zs)
        for k in range(L - 1):
            for i in range(m - 1): F.append((k * m + i, (k + 1) * m + i, (k + 1) * m + i + 1, k * m + i + 1))
        nb = len(V)
        for z in (0, h): V += [(x_, y_, z) for x_, y_ in inner]; G += [(o1, i * .01) for i in range(m)]; W += [(.7, 0, 0)] * m; Mx += [(0, 0)] * m; gilt += [0] * m
        for i in range(m - 1): F.append((i, i + 1, nb + i + 1, nb + i)); F.append(((L - 1) * m + i, nb + m + i, nb + m + i + 1, (L - 1) * m + i + 1)); F.append((nb + i, nb + i + 1, nb + m + i + 1, nb + m + i))
        F.append((0, nb, nb + m, (L - 1) * m)); F.append((m - 1, (L - 1) * m + m - 1, nb + 2 * m - 1, nb + m - 1)); s.put(V, F, G, W, 'book_cloth', M, Mx, col=np.repeat([col], len(V), 0), gilt=np.array(gilt))
        pt = t - 2 * b - .0004; ph = h - 2 * over; e = .0018; V = [(x_, y_, z) for z in (over, over + ph) for x_, y_ in ((-pt / 2, over + e), (-pt / 2, d - b - .001), (pt / 2, d - b - .001), (pt / 2, over + e), (0, over))]; F = [(0, 1, 6, 5), (3, 4, 9, 8), (4, 0, 5, 9), (4, 3, 2, 1, 0), (5, 6, 7, 8, 9)]; s.put(V, F, [(x_ + .5, z) if y_ < over + .01 else (x_ + .5, y_) for x_, y_, z in V], [(0, .15, .5)] * 10, 'book_pages', M, col=np.zeros((10, 3)), gilt=np.zeros(10))
    return s.done(c, angle=50)
books(own('books')); print('BUILT shelf, books', flush=True)
# ---------------------------------------------------------------- chairs, bed
chair = bring('chair', 'painted_wooden_chair_02', own('chair'), T(P.CHAIR[0], P.CHAIR[1], 0) @ R(180) @ Matrix.Scale(.45 / .5848, 4) @ T(.015, -.032, 0), only=['painted_wooden_chair_02'], at=(P.CHAIR[0], P.CHAIR[1], 0), fix=recolour(.5, .75, .85))
c2 = bpy.data.objects.new('chair_2', chair.data); own('chair_2').objects.link(c2); c2.location = (1.3, .95, 0)
bed = own('bed'); BX, BY = (P.BED['x0'] + P.BED['x1']) / 2, (P.BED['y0'] + P.BED['y1']) / 2; bring('bed_frame', 'old_bed_frame', bed, T(BX, BY, 0) @ R(90) @ T(-.0045, .0025, 0), only=['old_bed_frame'], at=(BX, BY, 0), fix=recolour(.5, .35, 1.05))
def linen():
    """mattress and pillow; the cloths come from build_cloth.py when it has run"""
    import numpy as np; slept, made = own('bed_slept', bed), own('bed_made', bed); f = os.path.join(HERE, 'cloth.blend'); z0 = .497
    def mattress(name, c, hollow):
        s = Shape(name); L, W_, H = 1.876, .816, .127; nu, nv = 60, 30; r_ = random.Random(5)
        def top(u, v): x_, y_ = (u - .5) * L, (v - .5) * W_; e = min(1, min(u, 1 - u) * L / .055); g = min(1, min(v, 1 - v) * W_ / .055); k = math.sqrt(max(0, 1 - (1 - e) ** 2)) * math.sqrt(max(0, 1 - (1 - g) ** 2)); return (BX + x_, BY + y_, z0 + H * .45 + H * .55 * k + .004 * math.sin(x_ * 17) * math.sin(y_ * 15) - hollow * .030 * math.exp(-((x_ + .15) / .55) ** 2 - ((y_ - .02) / .22) ** 2))
        s.sheet(top, nu, nv, 'ticking', size=(L, W_)); s.sheet(lambda u, v: (BX + (u - .5) * L, BY + (v - .5) * W_, z0 + H * .45 - H * .43 * math.sqrt(max(0, 1 - (1 - min(1, min(u, 1 - u) * L / .055)) ** 2)) * math.sqrt(max(0, 1 - (1 - min(1, min(v, 1 - v) * W_ / .055)) ** 2))), nu, nv, 'ticking', size=(L, W_)); n0 = len(s.f) // 2; s.f[n0:] = [q[::-1] for q in s.f[n0:]]; return s.done(c, angle=80)
    mattress('mattress_slept', slept, 1.0); mattress('mattress_made', made, 0.0)
    if os.path.exists(f):
        with bpy.data.libraries.load(f) as (a, b): b.objects = a.objects
        for o in b.objects: (slept if o.name.startswith('slept') else made).objects.link(o); [o.material_slots[i].__setattr__('material', bpy.data.materials[o['mat']]) for i in range(len(o.material_slots))]
        print('NOTE cloth from the simulation:', [o.name for o in b.objects])
    else:                                                                                                       # stand-ins until then
        for c, hollow in ((slept, 1), (made, 0)):
            s = Shape(('slept' if hollow else 'made') + '_pillow'); fn = lambda sg: (lambda u, v: (BX - .74 + (v - .5) * .40 * (1 - .10 * (2 * u - 1) ** 2), BY + (u - .5) * .64, z0 + .185 + sg * .062 * (max(0, 1 - (2 * u - 1) ** 4) * max(0, 1 - (2 * v - 1) ** 4)) ** .5 - (hollow * .045 * math.exp(-((u - .5) / .2) ** 2 - ((v - .45) / .25) ** 2) if sg > 0 else 0)))
            s.sheet(fn(1), 36, 26, 'sheet', size=(.64, .42)); s.sheet(fn(-1), 36, 26, 'sheet', size=(.64, .42)); n0 = len(s.f) // 2; s.f[:n0] = [q[::-1] for q in s.f[:n0]]; s.done(c, angle=80)
linen(); print('BUILT chairs, bed', flush=True)
# ---------------------------------------------------------------- lamps. Bulbs and shades are objects of their own: the colour of the object is the level of the lamp
def lit(o): o.color = (1, 1, 1, 1); return o
def glow(name, c, M, r_=.028, at=None):
    s = Shape(name); k = r_ / .028; s.lathe([(q[0] * k, q[1] * k) for q in fine([(0, -.052), (.010, -.051), (.019, -.045), (.026, -.034), (.0285, -.022), (.026, -.008), (.019, .006), (.0145, .016), (.0135, .024)])], 'bulb', M, 32); o = lit(s.done(c, at=at)); o.visible_shadow = False; return o
def pendant(c):
    s = Shape('pendant_cord'); s.tube([(.004 * math.sin(k), .003 * math.cos(k * 1.3), Z - .02 - (Z - .02 - 2.155) * k / 10) for k in range(11)], .0032, 'cord', 8); s.lathe([(0, Z - .001), (.045, Z - .001), (.046, Z - .010), (.034, Z - .024), (.010, Z - .034), (0, Z - .034)], 'shade_in', None, 28); s.lathe([(0, 2.160), (.013, 2.158), (.016, 2.140), (.0205, 2.136), (.0205, 2.000), (.017, 1.985), (0, 1.985)], 'black', None, 24); s.done(c)
    a = Shape('pendant_shade'); out = [(r_, z + .086) for r_, z in [(.024, 2.052), (.030, 2.050), (.040, 2.038), (.060, 2.018), (.100, 1.985), (.145, 1.945), (.172, 1.915), (.180, 1.900), (.1825, 1.892)]]; a.lathe(out[::-1], 'shade_out', None, 48); a.lathe([(r_ - .0016, z - .0008) for r_, z in out], 'shade_in', None, 48); a.tube([(.1825 * math.cos(q), .1825 * math.sin(q), 1.9775) for q in np.linspace(0, 2 * math.pi, 49)[:-1]], .0016, 'shade_out', 6, closed=True); lit(a.done(c)); glow('pendant_bulb', c, T(0, 0, 1.955))
pendant(own('lamp_pendant'))
def bedlamp(c):
    yb, zb = -1.50, 1.42; s = Shape('bedlamp_arm'); s.lathe([(0, .011), (.020, .010), (.036, .006), (.040, 0)], 'shade_out', T(-X, yb, zb) @ R(90, 'Y'), 28); pts = [(-X + .008, yb, zb), (-X + .05, yb, zb + .004), (-X + .10, yb, zb + .030), (-X + .15, yb, zb + .052), (-X + .20, yb, zb + .048), (-X + .225, yb, zb + .020)]; s.tube([Vector(p) for p in pts], .0055, 'brass', 12); s.lathe([(0, .026), (.012, .024), (.017, .012), (.017, -.022), (0, -.022)], 'brass', T(-X + .230, yb, zb), 20); s.done(c)
    M = T(-X + .232, yb, zb - .004) @ R(-14, 'Y'); a = Shape('bedlamp_shade'); out = [(.016, .010), (.024, .006), (.038, -.012), (.054, -.045), (.066, -.082), (.070, -.092)]; a.lathe(out[::-1], 'shade_out', M, 36); a.lathe([(r_ - .0014, z - .0006) for r_, z in out], 'shade_in', M, 36); lit(a.done(c)); glow('bedlamp_bulb', c, M @ T(0, 0, -.034), .021)
bedlamp(own('lamp_bed'))
def desklamp(c):
    fx, fy, fr = P.LAMP_FOOT; z = P.DESK['z']; s = Shape('desklamp_foot'); s.lathe([(0, .030), (.014, .030), (.0165, .026), (.030, .0235), (fr - .012, .017), (fr - .003, .012), (fr, .006), (fr - .001, 0), (0, 0)][::-1], 'shade_out', T(fx, fy, z), 40); s.lathe([(0, .034), (.011, .034), (.012, .026)][::-1], 'steel', T(fx, fy, z), 20); s.done(c)
    def head(w):
        dg_ = bpy.context.evaluated_depsgraph_get(); ev = lambda n: bpy.data.meshes.new_from_object(w[n].evaluated_get(dg_), depsgraph=dg_); h = w['geo_lamp-head']; me = ev('geo_lamp-head'); me.transform(h.matrix_world); k = next(i for i, m in enumerate(me.materials) if m.name.endswith('_light')); nr = sum((q.normal * q.area for q in me.polygons if q.material_index == k), Vector()).normalized()
        pv = ev('geo_top-pivot'); pv.transform(w['geo_top-pivot'].matrix_world); mid = sum((v.co for v in pv.vertices), Vector()) / len(pv.vertices); return mid, nr
    def tilt(w):
        p, look = head(w); flat = Vector((look.x, look.y, 0)).normalized(); down = Matrix.Rotation(math.asin(max(-1, min(1, look.z))) - math.radians(-66), 4, Vector((0, 0, 1)).cross(flat)); m = T(*p) @ down @ T(*-p); return lambda n: m if n.startswith('geo_lamp-head') else Matrix()
    def place(w): p, look = head(w); want = math.atan2(P.TYPER['y'] - .02 - fy, P.TYPER['x'] + .10 - fx); return T(fx, fy, z + .030 + .054) @ Matrix.Rotation(want - math.atan2(look.y, look.x), 4, 'Z') @ Matrix.Scale(.86, 4)
    o = bring('desklamp', 'desk_lamp_arm_01', c, place, only=None, fix=recolour(.80, .62, .42), pose=tilt); return o, None
dl, DM = desklamp(own('lamp_desk'))
def split_bulb(o, name):
    import bmesh
    k = next(i for i, m in enumerate(o.data.materials) if m.name.endswith('_light')); ps = [p for p in o.data.polygons if p.material_index == k]; A_ = sum(p.area for p in ps); mid = sum((p.center * p.area for p in ps), Vector()) / A_; nr = sum((p.normal * p.area for p in ps), Vector()); me = o.data.copy()
    for m_, keep in ((o.data, False), (me, True)):
        bm = bmesh.new(); bm.from_mesh(m_); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.material_index == k) != keep], context='FACES'); bm.to_mesh(m_); bm.free()
    b = bpy.data.objects.new(name, me); o.users_collection[0].objects.link(b); b.matrix_world = o.matrix_world; me.materials.clear(); me.materials.append(bpy.data.materials['bulb']); [setattr(p, 'material_index', 0) for p in me.polygons]; b.color = (1, 1, 1, 1); b.visible_shadow = False; lo, hi = [Vector([f(v.co[i] for v in me.vertices) for i in range(3)]) for f in (min, max)]; print('NOTE bulb of the desk lamp: middle', tuple(round(v, 3) for v in mid), 'faces', len(ps), 'looks to', tuple(round(v, 2) for v in nr.normalized()), 'from', tuple(round(v, 3) for v in lo), 'to', tuple(round(v, 3) for v in hi), flush=True); return b
split_bulb(dl, 'desklamp_bulb')
# ---------------------------------------------------------------- radiator
def radiator(c):
    r_ = P.RADIATOR; s = Shape('radiator'); n = 17; p = r_['w'] / n; z0, z1 = .075, r_['h']; yc = r_['y'] - .005; hw = .052
    for i in range(n):
        x = r_['x'] - r_['w'] / 2 + p * (i + .5); lp = [(x, yc + hw * math.cos(math.radians(a)), z1 - hw - .026 + (hw + .004) * math.sin(math.radians(a))) for a in np.linspace(0, 180, 9)] + [(x, yc + hw * math.cos(math.radians(a)), z0 + hw + .026 + (hw + .004) * math.sin(math.radians(a))) for a in np.linspace(180, 360, 9)]; s.tube(lp, .0215, 'iron', 12, closed=True, joint=.12)
        for zz in (z0 + .055, z1 - .055): s.tube([(x - p / 2 + .001, yc, zz), (x + p / 2 - .001, yc, zz)], .027, 'iron', 14, joint=.35)
        if i in (0, n - 1):
            for sy in (-1, 1): s.tube([(x, yc + sy * hw, z0 + .06), (x, yc + sy * (hw + .004), .03), (x, yc + sy * (hw + .008), .001)], [.021, .015, .022], 'iron', 12, joint=.3)
    xe = r_['x'] + r_['w'] / 2; s.tube([(xe, yc, z0 + .055), (xe + .05, yc, z0 + .055)], .013, 'steel', 12); s.lathe([(0, 0), (.019, 0), (.021, .006), (.021, .030), (.015, .036), (.012, .042), (.012, .052), (.024, .054), (.026, .060), (.024, .070), (0, .072)], 'brass', T(xe + .055, yc, z0 + .035), 24, touch=.5); s.tube([(xe + .055, yc, z0 + .04), (xe + .055, yc, 0)], .0105, 'iron', 12); s.lathe([(.011, .006), (.022, .004), (.024, 0)][::-1], 'steel', T(xe + .055, yc, .0), 20); return s.done(c)
radiator(own('radiator'))
# ---------------------------------------------------------------- rug
def rug(c):
    r_ = P.RUG; s = Shape('rug'); M = T(r_['x'], r_['y'], 0) @ R(r_['rot']); w, d = r_['w'], r_['d']; q = random.Random(2); ph = [q.uniform(0, 6) for k in range(8)]
    def h(x, y): e = min(1, min(w / 2 - abs(x), d / 2 - abs(y)) / .02); return .0055 + .0016 * math.sin(x * 9 + ph[0]) * math.sin(y * 7 + ph[1]) + .010 * math.exp(-((x + .52 + .25 * y) / .035) ** 2) * math.exp(-((y - .1) / .30) ** 2) + .003 * (1 - e) * math.sin(x * 11 + y * 13 + ph[2])
    def edge(u, v): x, y = (u - .5) * w, (v - .5) * d; return (x + .006 * math.sin(y * 9 + ph[3]) * abs(2 * u - 1), y + .010 * math.sin(x * 6 + ph[4]) * abs(2 * v - 1), h(x, y))
    s.sheet(edge, 90, 56, 'rug', size=(w, d), M=M)
    for u0 in (0, 1):                                                                                      # knotted ends of the warp
        for k in range(92):
            v = (k + .5) / 92; a = Vector(edge(u0, v)); out = -1 if u0 == 0 else 1; L = q.uniform(.035, .055); b_ = a + Vector((out * L, q.gauss(0, .007), 0)); s.tube([a - Vector((out * .004, 0, 0)), a.lerp(b_, .35) + Vector((0, 0, -.001)), Vector((b_.x, b_.y, .0016))], [.0022, .0019, .0011], 'sheet', 5, M=M)
    for sy in (0, 1): s.tube([Vector(edge(k / 60, sy)) - Vector((0, 0, .003)) for k in range(61)], .0036, 'rug', 6, M=M)
    return s.done(c, angle=70)
rug(own('rug')); print('BUILT lamps, radiator, rug', flush=True)
# ---------------------------------------------------------------- small things
def small(c):
    q = random.Random(9); s = Shape('mug'); mx, my, mr = P.MUG; z = P.DESK['z']; pr = [(0, .002), (mr - .006, .002), (mr - .003, 0), (mr - .0005, .003), (mr, .010), (mr, .078), (mr + .0008, .081), (mr - .0010, .0825), (mr - .0028, .080), (mr - .0028, .010), (mr - .008, .005), (0, .005)]; M = T(mx, my, z) @ R(150); s.lathe(pr, 'mug', M, 40); s.tube([(mr - .002, 0, .066), (mr + .012, 0, .069), (mr + .023, 0, .060), (mr + .026, 0, .044), (mr + .021, 0, .028), (mr + .010, 0, .020), (mr - .002, 0, .018)], .0042, 'mug', 10, M=M, flat=1.5); s.lathe([(0, .052), (mr - .0029, .052)], 'black', M, 32); s.done(c)
    s = Shape('kettle'); M = T(1.02, 1.985, P.SILL) @ R(200); body = [(0, .002), (.066, .002), (.072, .004), (.075, .010), (.0755, .040), (.071, .075), (.060, .108), (.047, .128), (.040, .133), (.039, .139), (.041, .141)]; s.lathe(fine(body), 'tin', M, 56); s.lathe([(.041, .141), (.037, .146), (.022, .153), (.008, .156), (.007, .160), (.011, .164), (.012, .171), (.008, .176), (0, .177)], 'tin', M, 36, touch=.4); s.tube([(.068, 0, .045), (.092, 0, .066), (.108, 0, .094), (.120, 0, .122), (.128, 0, .130)], [.017, .0135, .0105, .0085, .0080], 'tin', 14, M=M, caps=False)
    bail = [(.052 * math.cos(math.radians(a)) * 1.02, 0, .118 + .098 * math.sin(math.radians(a))) for a in np.linspace(0, 180, 17)]; s.tube(bail, .0024, 'steel', 8, M=M); s.tube(bail[6:11], .0080, 'black', 12, M=M); s.done(c)
    s = Shape('jar'); jx, jy, jr = P.JAR; pr = [(0, .001), (jr - .004, .001), (jr, .005), (jr, .080), (jr - .004, .090), (jr - .006, .094), (jr - .006, .104), (jr - .0045, .106), (jr - .0065, .1075), (jr - .009, .104), (jr - .009, .092), (jr - .003, .078), (jr - .003, .006), (0, .004)]; s.lathe(pr, 'jar_glass', T(jx, jy, z), 36); o = s.done(c); o.visible_shadow = False
    s = Shape('pencils'); cols = ['pencil', 'shade_out', 'black', 'pencil', 'blanket']
    for k in range(6):
        a, lean = q.uniform(0, 6.28), q.uniform(9, 15); L = q.uniform(.125, .175); M = T(jx, jy, z + .0065) @ R(math.degrees(a)) @ T(.012 + .014 * q.random(), 0, 0) @ R(-lean, 'Y') @ R(q.uniform(0, 60)); r1 = .0036; s.tube([(0, 0, 0), (0, 0, L)], r1, cols[k % 5], 6, M=M, caps=True); s.lathe([(r1, 0), (.0016, .012)], 'pencil', M @ T(0, 0, L), 6); s.lathe([(.0016, 0), (0, .005)], 'black', M @ T(0, 0, L + .012), 6)
    s.done(c, angle=30)
    # shells: two whorled ones, turned like snails, and a scallop; stones from the beach
    def whelk(M, size):
        V, F, G, W, n, m = [], [], [], [], 170, 18
        for i in range(n + 1):
            t = i / n; ang = t * 2 * math.pi * 6.2; g = math.exp(3.6 * (t - 1)); cx = .30 * g; r_ = .36 * g; zc = -1.55 * g
            for k in range(m): b = 2 * math.pi * k / m; bump = 1 + .05 * math.sin(k * 5.0) + .035 * math.sin(ang * 9); rr = cx + r_ * math.cos(b) * bump; V.append((rr * math.cos(ang) * size, rr * math.sin(ang) * size, (zc + r_ * 1.35 * math.sin(b) * bump) * size)); G.append((t * .4, k / m * .06)); W.append((.2, .5 if k == m // 2 else 0, .5))
        for i in range(n):
            for k in range(m): F.append((i * m + k, (i + 1) * m + k, (i + 1) * m + (k + 1) % m, i * m + (k + 1) % m))
        s.put(V, F, G, W, 'shell', M)
    s = Shape('shells'); zs = P.SILL; whelk(T(1.52, 1.985, zs + .0165) @ R(40) @ R(84, 'Y') @ T(0, 0, .040), .036); whelk(T(1.62, 1.965, zs + .0115) @ R(-60) @ R(86, 'Y') @ T(0, 0, .030), .025)
    def scallop(u, v, M_): a = math.radians(-68 + 136 * u); r_ = .042 * v; rib = .0011 * math.cos(u * math.pi * 22) * v; return tuple(M_ @ Vector((r_ * math.sin(a), r_ * math.cos(a) - .018, .013 * math.sin(math.pi * min(1, v * 1.02)) * (.5 + .5 * math.cos(a)) + rib + .001)))
    for sc_, M_ in (((0, 0), T(1.76, 1.975, zs) @ R(150)), ((0, 0), T(-.72, 1.99, zs) @ R(70))): s.sheet(lambda u, v, M_=M_: scallop(u, v, M_), 66, 14, 'shell', size=(.09, .045))
    s.done(c, angle=60)
    stones = [('stones_a', 'a_LOD1', T(1.40, 1.955, zs + .0165), .85), ('stones_c', 'c_LOD2', T(1.69, 2.015, zs + .020), .62), ('stones_d', 'd_LOD1', T(-.62, 1.95, zs + .0125), .6)]
    for n, key, M_, k in stones: o = bring(n, 'namaqualand_stones_01', c, Matrix(), only=[key], fix=recolour(.5, .35, .8)); v = np.array([p.co[:] for p in o.data.vertices]); mid = (v.min(0) + v.max(0)) / 2; o.data.transform(M_ @ R(q.uniform(0, 360)) @ Matrix.Scale(k, 4) @ T(-mid[0], -mid[1], -v[:, 2].min() - .0165 / k))
    for k, (x, y, r_) in enumerate([(1.44, 2.02, .013), (1.57, 2.03, .010), (-.66, 2.02, .012), (-1.90, 1.99, .016), (-1.86, 2.02, .010)]):
        s = Shape(f'pebble_{k}'); ph = [q.uniform(0, 6) for i in range(6)]; s.sheet(lambda u, v: (x + r_ * 1.35 * math.sin(math.pi * v) * math.cos(2 * math.pi * u) * (1 + .10 * math.sin(4 * math.pi * u + ph[0])), y + r_ * math.sin(math.pi * v) * math.sin(2 * math.pi * u) * (1 + .08 * math.sin(2 * math.pi * u + ph[1])), P.SILL + r_ * .62 - r_ * .62 * math.cos(math.pi * v)), 26, 16, 'stone', size=(r_ * 7, r_ * 3)); s.done(c, angle=80)
    bring('clock', 'alarm_clock_01', c, T(1.86, -Y + .16, P.SHELF['boards'][3]) @ R(180 + 12), only=['alarm_clock_01', '_hand', 'alarm_clock_01_glass'], fix=recolour(.5, .55, .8))
    s = Shape('hook'); c = own('hook'); hy = -1.15; s.box((.016, .30, .062), (X - .008, hy, 1.700), 'trim', .004); [(s.tube([(X - .016, hy + e, 1.705), (X - .040, hy + e, 1.700), (X - .058, hy + e, 1.712), (X - .062, hy + e, 1.735)], [.0045, .0040, .0036, .0050], 'brass', 10, touch=.5), s.lathe([(0, .004), (.013, .003), (.015, 0)][::-1], 'brass', T(X - .016, hy + e, 1.705) @ R(-90, 'Y'), 18)) for e in (-.09, .09)]; s.done(c)
small(own('small'))
def coat(c):
    """a wool coat hanging from its loop: stand-in shape (folds from a sum of waves) until the simulated one exists"""
    f = os.path.join(HERE, 'coat.blend')
    if os.path.exists(f):
        with bpy.data.libraries.load(f) as (a, b): b.objects = a.objects
        for o in b.objects: c.objects.link(o); [m.__setattr__('material', bpy.data.materials[o['mat']]) for m in o.material_slots]
        return
    s = Shape('coat'); hy = -1.24; zt = 1.705; q = random.Random(4); ph = [q.uniform(0, 6) for k in range(9)]
    def body(u, v):                                                                                        # u round the coat, v from collar to hem
        a = 2 * math.pi * u; w = .055 + .175 * min(1, (v / .16)) ** .8 + .035 * v; d = .028 + .050 * min(1, v / .2) + .020 * v; f = 1 + (.10 * math.sin(5 * a + ph[0]) + .07 * math.sin(9 * a + ph[1] + 2 * v) + .05 * math.sin(14 * a + ph[2])) * min(1, v * 1.8); return (X - .020 - d * f - d * .9 * math.cos(a) * f, hy + w * f * math.sin(a), zt - .02 - .11 * abs(math.sin(a)) * min(1, v / .12) - 1.02 * v)
    s.sheet(body, 96, 50, 'coat', size=(1.1, 1.05))
    for sg in (-1, 1): pts = [(X - .075 - .010 * math.sin(k * .9), hy + sg * (.170 + .050 * min(1, k / 3) + .006 * math.sin(k)), zt - .125 - .060 * k) for k in range(10)]; s.tube(pts, [.030, .050, .056, .055, .053, .052, .050, .049, .048, .047], 'coat', 18, flat=.82)
    s.tube([(X - .045 - .030 * math.sin(math.radians(a)), hy + .075 * math.cos(math.radians(a)), zt - .012 - .030 * math.sin(math.radians(a))) for a in range(0, 181, 15)], .020, 'coat', 12, flat=1.7); s.done(c, angle=80)
coat(own('coat'))
def wall_clock(c, hands):
    """a plain round clock by the door; the hands are things of their own (origin in the middle of the dial; turned about x)"""
    y, z, r = P.WALL_CLOCK; M = T(X, y, z) @ R(-90, 'Y'); s = Shape('wall_clock'); s.lathe([(0, .001), (r - .012, .001), (r - .008, .004), (r - .006, .022), (r - .002, .030), (r + .002, .037), (r + .0015, .043), (r - .004, .0475), (r - .010, .046), (r - .0125, .041), (r - .0135, .031)], 'shade_out', M, 64, joint=lambda a, b: .7 if b < .006 else .5 if a < r - .013 else 0); q = r - .0135; n = 48; V = [(0, 0, .0325)] + [(q * k / 6 * math.cos(2 * math.pi * i / n), q * k / 6 * math.sin(2 * math.pi * i / n), .0325 - .0018 * (k / 6) ** 2) for k in range(1, 7) for i in range(n)]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for k in range(5) for i in range(n)]; s.put(V, F, [(v[0], v[1]) for v in V], [(0, 0, .5)] * len(V), 'dial', M, [(.5 - v[1] / q / 2, .5 + v[0] / q / 2) for v in V]); s.lathe([(.0035, .031), (.0035, .0365), (0, .037)], 'brass', M, 14, touch=.4); s.done(c)
    def hand(name, L, tail, w, h, deg):
        s = Shape(name); V = []; F = []; pr = [(-tail, w * .55), (-tail * .4, w * .42), (0, w * .75), (L * .10, w * .45), (L * .62, w * .62), (L * .80, w * .5), (L, .0006)]
        for x_, b in pr: V += [(x_, -b, h), (x_, 0, h + .0009), (x_, b, h)]
        for k in range(len(pr) - 1): F += [(k * 3 + j, (k + 1) * 3 + j, (k + 1) * 3 + j + 1, k * 3 + j + 1) for j in (0, 1)]
        n0 = len(V); V += [(.0062 * math.cos(a), .0062 * math.sin(a), h + .0004) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]; F.append(tuple(range(n0, n0 + 16))); s.put(V, F, [(v[0], v[1]) for v in V], [(.1, 0, .5)] * len(V), 'black', T(X, y, z) @ R(-90, 'Y')); o = s.done(hands, at=(X, y, z), angle=20); o.rotation_euler = (math.radians(deg), 0, 0); return o
    hand('clock_hour', .074, .018, .0062, .0338, 30 * (4 + 31 / 60)); hand('clock_minute', .112, .024, .0046, .0352, 6 * 31)
    s = Shape('clock_nail'); s.tube([(X + .004, y + .001, z + .088), (X - .016, y + .001, z + .0915)], .0014, 'steel', 7); s.lathe([(0, .0008), (.0030, .0005), (.0032, 0)][::-1], 'steel', T(X - .016, y + .001, z + .0915) @ R(-80, 'Y'), 10); return s
CLOCK_NAIL = wall_clock(own('wall_clock'), own('wall_clock_hands')); print('BUILT small things', flush=True)
# ---------------------------------------------------------------- marks: pin holes, one forgotten pin, lint in the dust
def marks(c):
    s = Shape('wall_pins'); q = random.Random(6); prof_x = [a for a, d in PROF] + [B - a for a, d in reversed(PROF)]; prof_d = [d for a, d in PROF] + [d for a, d in reversed(PROF)]; js = []
    for x, z, name, i in P.pins():
        dep = float(np.interp((x + X) % B, prof_x, prof_d)); y = -Y - dep + .0013; r_ = .0052; k = q.randrange(4); u0, v0 = (k % 2) * .5, (k // 2) * .5; a = q.uniform(-12, 12); M = T(x, y, z) @ R(a, 'Y'); s.put([(r_, 0, -r_), (-r_, 0, -r_), (-r_, 0, r_), (r_, 0, r_)], [(0, 1, 2, 3)], [(0, 0)] * 4, [(0, 0, .5)] * 4, 'pin_hole', M, [(u0, v0), (u0 + .5, v0), (u0 + .5, v0 + .5), (u0, v0 + .5)]); js.append(dict(sheet=name, i=i, x=round(x, 5), z=round(z, 5), y=round(-Y - dep, 5)))
    o = s.done(c, smooth=False); o.visible_shadow = False; json.dump(js, open(os.path.join(HERE, 'pins.json'), 'w'), indent=0)
    p = next(j for j in js if j['sheet'] == 'letter_5' and j['i'] == 1); f = Shape('forgotten_pin'); M = T(p['x'], p['y'], p['z']) @ R(-90, 'X') @ R(9, 'Y') @ R(6, 'X'); f.lathe([(0, -.004), (.0006, -.003), (.0006, .0065), (.0042, .0068), (.0050, .0078), (.0046, .0092), (.0028, .0102), (0, .0105)], 'brass', M, 20, touch=.6)
    q = random.Random(12); n = 18; tear = [(-.021 + .0315 * k / n, -.026 + .024 * (k / n) + q.gauss(0, .0012)) for k in range(n + 1)]                                            # a torn corner of paper under it
    def bit(u, v): i = u * n; k = min(n - 1, int(i)); x_ = tear[k][0] + (tear[k + 1][0] - tear[k][0]) * (i - k); lo = tear[k][1] + (tear[k + 1][1] - tear[k][1]) * (i - k); z_ = lo + (.0085 - lo) * v; return (p['x'] + x_, -Y + .0016 + .006 * ((.0085 - z_) / .035) ** 2 + .0012 * abs(x_ / .02), p['z'] + z_)
    f.sheet(bit, 36, 10, 'book_pages', size=(.03, .03)); f.done(own('forgotten_pin'), angle=60)
    l = Shape('lint'); q = random.Random(31); S = P.SHELF; D = P.DESK; T_ = P.TYPER; bk = P.books()
    def free(b, x, y): return not any(abs(x - g['x']) < (g['t'] if 'lie' not in g else g['h']) / 2 + .003 and y < g['back'] + g['d'] + .004 for g in bk if g['board'] == b)
    spots = [(q.uniform(S['x0'] + .03, S['x1'] - .03), -Y + q.uniform(.02, S['d'] - .01), S['boards'][b], b) for b in range(6) for k in range(70)]; spots = [g for g in spots if free(g[3], g[0], g[1] + Y)] + [g for g in ((q.uniform(D['x'] - .63, D['x'] + .63), q.uniform(1.31, 1.94), D['z'], -1) for k in range(260)) if not (abs(g[0] - T_['x']) < T_['w'] / 2 + .006 and abs(g[1] - T_['y']) < T_['d'] / 2 + .006) and math.hypot(g[0] - P.LAMP_FOOT[0], g[1] - P.LAMP_FOOT[1]) > P.LAMP_FOOT[2] + .008 and math.hypot(g[0] - P.JAR[0], g[1] - P.JAR[1]) > .05]
    for x, y, z, b in spots:
        if q.random() < .5:                                                                                  # a thread
            a, L, bend = q.uniform(0, 6.28), q.uniform(.004, .017), q.uniform(-260, 260); pts = [(x, y, z + .0003)]
            for k in range(6): a += bend * L / 6; x += L / 6 * math.cos(a); y += L / 6 * math.sin(a); pts.append((x, y, z + .0003 + .0010 * abs(math.sin(k * 1.1)) * q.random()))
            l.tube(pts, q.uniform(.00006, .00013), 'dust_bits', 3, caps=False)
        else: r_ = q.uniform(.0002, .0007); l.lathe([(0, 0), (r_, r_ * .5), (0, r_ * 1.1)], 'dust_bits', T(x, y, z), 5)
    o = l.done(c, smooth=False); o.visible_shadow = True
mats.plain('dust_bits', (.40, .37, .32), .95, spot=.5); marks(own('marks')); CLOCK_NAIL.done(C['marks']); print('BUILT marks', flush=True)
# ---------------------------------------------------------------- the pieces that repeat: a row without end walls (2.6 m each), kept outside the scene
mods = bpy.data.collections.new('modules'); mods.use_fake_user = True
for k, (a, b) in (('a', (-X, 0)), ('b', (0, X))):
    c = bpy.data.collections.new('mod_' + k); mods.children.link(c); sc.collection.children.link(c); south('mod_south_' + k, a, b, c); north('mod_north_' + k, a, b, c); floor('mod_floor_' + k, a, b, c, 31 if k == 'a' else 32); ceiling('mod_ceiling_' + k, a, b, c); trims('mod_trims_' + k, a, b, c, ends=False); core('mod_core_' + k, c, a, b, ends=False)
    for n in (('window_w', 'glass_w') if k == 'a' else ('window_e', 'glass_e')): c.objects.link(bpy.data.objects[n])
    sc.collection.children.unlink(c)
print('BUILT modules', flush=True)
# ---------------------------------------------------------------- save, small and with relative paths
bpy.ops.outliner.orphans_purge(do_recursive=True)
for i in bpy.data.images:
    if i.source == 'FILE' and i.filepath: i.filepath = '//tex/' + os.path.basename(i.filepath.replace('\\', '/'))
for me in bpy.data.meshes: me.name = me.name.split('.')[0]
tris = {c.name: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in c.all_objects if o.type == 'MESH') for c in room.children}; print('TRIANGLES', tris, sum(tris.values()))
out = os.path.join(HERE, 'room.blend'); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=out + '_new.blend', compress=True, relative_remap=False); os.replace(out + '_new.blend', out)                      # written beside it first: nobody ever opens half a file; print('SAVED room.blend', os.path.getsize(out) // 1024, 'KB'); print('DONE build')
