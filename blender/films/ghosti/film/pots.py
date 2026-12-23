"""THE POTS ON MY BENCH ARE STONEWARE. The pencil jar and the ink bottle were clear glass so thin that nobody saw it: the pencils stood in the air. Now they are thrown and glazed, by the hands that also made the teapot: cream with iron specks, a brown rim, bare clay at the foot; the ink bottle in brown salt glaze, as ink was sold for two hundred years."""
import bpy
def clay(name, body, tone, rim, foot, speck, amount):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); ln = nt.links.new
    def N(k, **kw):
        n = nt.nodes.new('ShaderNode' + k); [setattr(n, a, b) for a, b in kw.items()]; return n
    def mix(a, b, f):
        n = N('Mix', data_type='RGBA'); A, B = [s for s in n.inputs if s.type == 'RGBA'][:2]; F = n.inputs[0]
        for s, v in ((A, a), (B, b)): (ln(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', (*v, 1)))
        ln(f, F); return next(s for s in n.outputs if s.type == 'RGBA')
    def ramp(v, a, b, up=True):
        n = N('MapRange', clamp=True); n.interpolation_type = 'SMOOTHSTEP'; ln(v, n.inputs[0]); n.inputs[1].default_value, n.inputs[2].default_value = a, b; n.inputs[3].default_value, n.inputs[4].default_value = (0, 1) if up else (1, 0); return n.outputs[0]
    tc = N('TexCoord'); o, g = tc.outputs['Object'], N('SeparateXYZ'); ln(tc.outputs['Generated'], g.inputs[0]); z = g.outputs['Z']
    def noise(scale, detail=2.0): n = N('TexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; ln(o, n.inputs['Vector']); return n.outputs[0]
    wob = N('Math', operation='MULTIPLY_ADD'); ln(noise(60), wob.inputs[0]); wob.inputs[1].default_value = .05; ln(z, wob.inputs[2])                       # the glaze line is not straight
    c = mix(body, tone, ramp(noise(26, 4), .38, .66)); c = mix(c, speck, ramp(noise(520, 0), 1 - amount, 1 - amount + .03)); c = mix(c, tuple(.55 * s for s in speck), ramp(noise(230, 0), 1.03 - amount, 1.06 - amount))
    c = mix(c, rim, ramp(wob.outputs[0], .955, .985)); bare = ramp(wob.outputs[0], .085, .105, up=False); c = mix(c, foot, bare)
    b = N('BsdfPrincipled'); out = N('OutputMaterial'); ln(b.outputs[0], out.inputs[0]); ln(c, b.inputs['Base Color'])
    r = N('Mix', data_type='FLOAT'); r.inputs[2].default_value, r.inputs[3].default_value = .30, .86; ln(bare, r.inputs[0]); ln(r.outputs[0], b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .0
    h = N('Bump'); h.inputs['Strength'].default_value = .16; h.inputs['Distance'].default_value = .0006; w = N('TexWave', wave_type='BANDS', bands_direction='Z'); w.inputs['Scale'].default_value = 62; w.inputs['Distortion'].default_value = 1.2; ln(o, w.inputs['Vector']); ln(w.outputs[0], h.inputs['Height']); ln(h.outputs[0], b.inputs['Normal'])      # the rings the fingers left on the wheel
    return m
def glaze():
    for n, m in (('jar_glass', lambda: clay('stoneware_jar', (.50, .43, .33), (.60, .54, .44), (.13, .055, .022), (.30, .185, .11), (.10, .045, .02), .33)), ('ink_bottle_glass', lambda: clay('stoneware_ink', (.17, .078, .032), (.26, .135, .06), (.09, .04, .018), (.24, .15, .09), (.05, .022, .012), .36))):
        o = bpy.data.objects.get(n)
        if o is None: continue
        o.data = o.data.copy(); o.data.materials.clear(); o.data.materials.append(m()); o.visible_shadow = True; print('NOTE stoneware', n)
