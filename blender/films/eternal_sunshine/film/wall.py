"""the letters on the south wall: every sheet a thin curled piece of paper on its pins. Behind the travelling light the ink is gone (the pen's dent stays).
    wall = letters(sc)                      all sheets of papers/layout.json, pins, in the collection 'letters'
    ink(sc, f, a, b0, b)                    keys the light's trailing edges: ink is gone where x < a, and where b0 < x < b (world x on the wall)
    from_patches(sc, patches, f0, f1)       the same from room.patches(f): [(x_left, x_right), (x_left, x_right)]
    letter(sc, id, name)                    one sheet by itself (lying flat, x to the right, y up), for a hand, a floor, a petal"""
import json, random, zlib
from common import *
LAY = os.path.join(R, 'papers', 'layout.json'); LET = os.path.join(R, 'papers', 'letters')
def _img(path, data=False):
    im = bpy.data.images.get(os.path.basename(path)) or bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return im
def sheet_mat(i, wipes=True, paper=None, ink_=None, thin=.25):
    """paper with ink on it; wipes: the ink listens to the scene's ink_a, ink_b0, ink_b"""
    name = f'sheet_{i}' + ('' if wipes else '_still')
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = material(name, True); n = N(m); out = n('ShaderNodeOutputMaterial'); b = n('ShaderNodeBsdfPrincipled'); uv = n('ShaderNodeUVMap', uv_map='uv'); P = n('ShaderNodeTexImage', image=_img(paper or os.path.join(LET, i + '_paper.jpg'))); K = n('ShaderNodeTexImage', image=_img(ink_ or os.path.join(LET, i + '_ink.png'))); K.image.alpha_mode = 'CHANNEL_PACKED'
    for t in (P, K): n.link(uv.outputs[0], t.inputs[0]); t.interpolation = 'Cubic'
    k = K.outputs['Alpha']
    if wipes:
        x = n('ShaderNodeSeparateXYZ', in0=n('ShaderNodeNewGeometry').outputs['Position']).outputs[0]; ns = n('ShaderNodeTexNoise', in_Scale=70.0); g = n('ShaderNodeNewGeometry'); n.link(g.outputs['Position'], ns.inputs['Vector']); x = n.math('ADD', x, n.math('MULTIPLY', n.math('SUBTRACT', ns.outputs[0], .5), .05))
        at = lambda q: n('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=q).outputs['Fac']; soft = lambda lo, hi, v: n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', in0=v, in1=lo, in2=hi, in3=0.0, in4=1.0).outputs[0]
        before = lambda q: soft(-.012, .012, n.math('SUBTRACT', at(q), x)); one, two = before('ink_a'), n.math('MULTIPLY', before('ink_b'), n.math('SUBTRACT', 1.0, before('ink_b0'))); gone = n.math('MAXIMUM', one, two); k = n.math('MULTIPLY', k, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', gone, .972)))
    mx = n('ShaderNodeMix', data_type='RGBA'); n.link(k, mx.inputs[0]); n.link(P.outputs[0], mx.inputs[6]); n.link(K.outputs[0], mx.inputs[7]); n.link(mx.outputs[2], b.inputs['Base Color'])
    fib = n('ShaderNodeTexNoise', in_Scale=900.0, in_Detail=3.0); b1 = n('ShaderNodeBump', in_Strength=.10, in_Distance=.0002); n.link(fib.outputs[0], b1.inputs['Height']); b2 = n('ShaderNodeBump', invert=True, in_Strength=.55, in_Distance=.00012); n.link(K.outputs['Alpha'], b2.inputs['Height']); n.link(b1.outputs[0], b2.inputs['Normal']); n.link(b2.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .82; b.inputs['Specular IOR Level'].default_value = .25
    if thin:                                                                                                    # light from behind comes through a little
        tr = n('ShaderNodeBsdfTranslucent'); n.link(mx.outputs[2], tr.inputs[0]); ms = n('ShaderNodeMixShader', in0=thin); n.link(b.outputs[0], ms.inputs[1]); n.link(tr.outputs[0], ms.inputs[2]); n.link(ms.outputs[0], out.inputs[0])
    else: n.link(b.outputs[0], out.inputs[0])
    m.use_backface_culling = False; return m
def curled(w, h, r, one, nx=12, ny=16, amount=1.0):
    """(u, v, d): places on the sheet and how far they stand off the wall: flat at its pins, the free corners and the lower edge come forward, each a little differently"""
    a, b, c = (abs(r.gauss(0, .010)) + .003) * amount, (abs(r.gauss(0, .012)) + .004) * amount, r.uniform(.001, .006) * amount; e = r.uniform(-.004, .006) * amount; q = [(r.uniform(1.6, 3.0)) for _ in range(3)]; G = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny; t = 1 - v; d = c * t ** q[0] + a * (t ** q[1]) * max(0, 1 - 1.6 * u) ** 2 + b * (t ** q[2]) * max(0, 1.6 * u - .6) ** 2 + e * math.sin(math.pi * u) * (.3 + .7 * t)
            if one: d += .006 * amount * (abs(u - .5) * 2) ** 2 * v
            G.append(((u - .5) * w, (v - .5) * h, max(d, 0.0) + .0004 * t))
    return G
def grid_mesh(name, G, uvs, nx, ny, mat, place, col=None):
    F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return mesh(name, [place(*g) for g in G], F, mat, uvs, True, col=col)
def pins(sc, places, col):
    """steel shafts, round heads of glass or enamel"""
    cols = dict(red=(.55, .03, .02), white=(.75, .72, .65), blue=(.02, .10, .35), steel=(.55, .55, .56)); P = {k: ([], []) for k in cols}; r = random.Random(3)
    for x, y, z in places:
        k = r.choice(('red', 'white', 'blue', 'steel', 'steel')); V, F = P[k]; n = 10; R0 = .0032 if k != 'steel' else .0042; o = len(V); prof = [(.0, .0), (.0010, .0), (.0010, .004), (R0 * .7, .0045), (R0, .0045 + R0 * .7), (R0 * .75, .0045 + R0 * 1.5), (.0, .0045 + R0 * 1.8)] if k != 'steel' else [(.0, .0), (.0006, .0), (.0006, .0016), (R0, .0018), (R0 * .92, .0024), (R0 * .5, .0030), (0, .0032)]
        tx, tz = r.uniform(-.25, .25), r.uniform(-.1, .35)
        for rr, d in prof: V += [(x + rr * math.cos(6.28318 * i / n) + tx * d, y + d, z + rr * math.sin(6.28318 * i / n) + tz * d) for i in range(n)]
        F += [(o + j * n + i, o + j * n + (i + 1) % n, o + (j + 1) * n + (i + 1) % n, o + (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    for k, (V, F) in P.items():
        if not V: continue
        m = material('pin_' + k); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*cols[k], 1); b.inputs['Roughness'].default_value = .22 if k != 'steel' else .30; b.inputs['Metallic'].default_value = float(k == 'steel'); mesh('pins_' + k, V, F, m, None, True, col=col)
def letters(sc, y=-2.0, only=None):
    col = bpy.data.collections.new('letters'); sc.collection.children.link(col); L = json.load(open(LAY)); PN = []
    for q in ('ink_a', 'ink_b0', 'ink_b'): sc[q] = -9.0
    for s in L:
        if only and s['id'] not in only: continue
        r = random.Random(zlib.crc32(s['id'].encode())); w, h = s['w'], s['h']; c, k = math.cos(s['rot'] * D2R), math.sin(s['rot'] * D2R); G = curled(w, h, r, s['pins'] == 1)
        place = lambda u, v, d: (s['x'] - (u * c - v * k), y + s['lift'] + d, s['z'] + u * k + v * c)                          # (one looks south: the sheet's right hand is the smaller x)
        o = grid_mesh('sheet_' + s['id'], G, [(i / 12, j / 16) for j in range(17) for i in range(13)], 12, 16, sheet_mat(s['id']), place, col); o['id'] = s['id']; sd = o.modifiers.new('thick', 'SOLIDIFY'); sd.thickness = .00018; sd.offset = 0
        for u in ((0,) if s['pins'] == 1 else (-.36, .36)): x_, y_, z_ = place(u * w, h * .5 - .008, .0); PN.append((x_, y + s['lift'] + .0002, z_))
    pins(sc, PN, col); return col
def ink(sc, f, a, b0, b):
    for q, v in (('ink_a', a), ('ink_b0', b0), ('ink_b', b)): sc[q] = float(v); sc.keyframe_insert(f'["{q}"]', frame=f)
def from_patches(sc, patches, f0, f1):
    P = [sorted(patches(f)) for f in range(f0, f1 + 1)]; b0 = P[0][1][0]; A = B = -9.0
    for f, p in zip(range(f0, f1 + 1), P): A, B = max(A, p[0][0]), max(B, p[1][0]); ink(sc, f, A, b0, B)
def letter(sc, i, name=None, w=None, h=None, curl=.5, seed=1, still=True):
    """one sheet lying on z = 0, its middle at the origin, x to its right, y up the page"""
    s = next(q for q in json.load(open(LAY)) if q['id'] == i); w, h = w or s['w'], h or s['h']; r = random.Random(seed); G = curled(w, h, r, False, amount=curl); return grid_mesh(name or 'letter_' + i, G, [(a / 12, b / 16) for b in range(17) for a in range(13)], 12, 16, sheet_mat(i, not still), lambda u, v, d: (u, v, d))
