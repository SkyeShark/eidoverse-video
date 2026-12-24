"""_petals_light.py: the light levels (GAME, VR) of clock, traces and life. After a part is built with the film's materials, lighten() moves every face onto one shared page (assets/ornament/petals_atlas.py: clock_atlas, traces_atlas; 2048 for desktop, 1024 for headsets)
and merge() joins what moves together. The shapes stay what they are; many materials become one or two, many draw calls few."""
SIZE_ = '' if not VR else '_1k'
def atlas(name, page, tint=None, veil=1., through=.34):
    """colour + alpha, normal, occlusion / roughness / metal: as a glTF has it. Desktop: a third of the light goes through what is silk or petal; headsets: a plain surface"""
    s = Shade(name); u = s.uv(); f = lambda k, d, out=0: s.image(f'{PDIR}/{page}_{k}{SIZE_}.png', u, d, out=out); c, a, o = f('colour', False), f('colour', False, 1), f('orm', True); k = s.mix(1., c, s.span(s.tone(), 0., 1., .82, 1.12, smooth=False), 'MULTIPLY'); k = s.mix(1., k, tint, 'MULTIPLY') if tint else k; a = s.mul(a, veil) if veil != 1 else a
    s.set(color=k, rough=s.rgb(o, 1), metal=s.rgb(o, 2), normal=s.relief(f('normal', True), 1.))
    if VR or not through: s.set(alpha=a)
    else: x = s.node('MixShader', ins={0: s.mul(s.sub(1., s.rgb(o, 2)), through), 1: s.b.outputs[0], 2: s.node('BsdfTranslucent', ins={0: k})}); s.l.new(s.node('MixShader', ins={0: a, 1: s.node('BsdfTransparent'), 2: x}), s.o.inputs[0]); s.put(s.o.inputs['Thickness'], s.node('Value'))
    s.m.surface_render_method = 'DITHERED'; s.m.use_backface_culling = False; return s.m
def _spot(x, y, w=.02): return lambda uv, co: np.stack([np.full(len(uv), x) + (uv[:, 0] % 1. - .5) * w, np.full(len(uv), y) + (uv[:, 1] % 1. - .5) * w], -1)
def _to(x, y, k, ky=None): return lambda uv, co: np.stack([x + k * uv[:, 0], y + (ky or k) * uv[:, 1]], -1)
CLOCK_ON = {'silk_rose': _to(0, .5, .5), 'silk_jade': _to(.5, .5, .5), 'silk_leaf': _to(0, 0, .5), 'silk_far': _to(0, .5, .5), 'silk_far_leaf': _to(0, 0, .5), 'clock_letter': _to(.5, .125, .5, .375), 'clock_letter_far': _to(.5, .125, .5, .375),
            'clock_brass': lambda uv, co: np.stack([.505 + .49 * np.clip((co[:, 0] + 1.3) / 2.6, 0, 1), .082 + .030 * np.sin(co[:, 2] * 19.)], -1), 'flower_heart': _spot(.5625, .0195, .01), 'clock_seed': _spot(.6875, .0195, .01), 'clock_gold': _spot(.8125, .0195, .01), 'red_thread': _spot(.9375, .0195, .01)}
def _ribbon(uv, co):
    v = uv[:, 1].reshape(-1, 3).mean(1).repeat(3) if len(uv) % 3 == 0 else uv[:, 1]; up = v > .5; return np.stack([np.where(up, .5, .625) + .125 * np.clip(uv[:, 0], .01, .99), np.where(up, np.clip(uv[:, 1] - .5, .002, .498), np.clip(uv[:, 1], .002, .498))], -1)
_sw = lambda i: _spot((i * 170 + 82) / 2048, .1836, .03)
TRACES_ON = {'petal_cherry': _to(0, .5, .5), 'petal_drift': _to(.5, .5, .5), 'ribbon': _ribbon, 'crane_paper': _to(0, .25, .5, .25), 'old_wax': _sw(0), 'burnt_wick': _sw(1), 'pin_brass': _sw(2), 'husk': _sw(3), 'pin_thread': _sw(4), 'seed_pearl': _sw(5),
             'silk_rose': lambda uv, co: np.stack([.25 + .25 * (uv[:, 0] % .5) / .5, .5 + .25 * (uv[:, 1] % .5) / .5], -1)}
def lighten(rules, main, far=None):
    """every mesh of the part: its faces move from their own pages to the shared one"""
    bpy.context.view_layer.update(); seen = set()
    for o in list(col.objects):
        if o.type != 'MESH' or o.data in seen: continue
        d = o.data; seen.add(d); ms = [m.name.split('.')[0] if m else '' for m in d.materials]
        if not any(n in rules for n in ms): continue
        mi = np.empty(len(d.polygons), 'i4'); d.polygons.foreach_get('material_index', mi); st = np.empty(len(d.polygons), 'i4'); d.polygons.foreach_get('loop_start', st); tot = np.empty(len(d.polygons), 'i4'); d.polygons.foreach_get('loop_total', tot); lm = np.repeat(mi, tot)      # material of every corner (corners lie in the order of the faces)
        uv = np.empty(len(d.loops) * 2, 'f4'); L_ = d.uv_layers['uv'].data; L_.foreach_get('uv', uv); uv = uv.reshape(-1, 2); vi = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', vi); co = np.empty(len(d.vertices) * 3, 'f4'); d.vertices.foreach_get('co', co); M = np.array(o.matrix_world); co = (co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])[vi]
        for i, n in enumerate(ms):
            q = lm == i
            if n in rules and q.any(): uv[q] = rules[n](uv[q], co[q])
        L_.foreach_set('uv', uv.astype('f4').reshape(-1)); f = far and any('far' in n for n in ms); keep_ = [i for i, n in enumerate(ms) if n not in rules]; new = [far if f else main] + [d.materials[i] for i in keep_]; to = {i: (0 if n in rules else 1 + keep_.index(i)) for i, n in enumerate(ms)}
        d.materials.clear(); [d.materials.append(m) for m in new]; d.polygons.foreach_set('material_index', np.array([to.get(int(i), 0) for i in mi], 'i4')); d.update()
def merge(into, others):
    """joins pieces into one object; its shape keys stay (what is joined on does not move with them)"""
    others = [o for o in others if o is not None and o is not into]
    if not others: return into
    for o in [into] + others: o.hide_set(False); o.data = o.data if o.data.users == 1 else o.data.copy()
    with bpy.context.temp_override(active_object=into, object=into, selected_objects=[into] + others, selected_editable_objects=[into] + others): bpy.ops.object.join()
    return into
