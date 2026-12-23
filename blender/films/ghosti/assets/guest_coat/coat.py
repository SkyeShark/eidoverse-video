"""coat.py: puts the real coat on the guest.   import sys; sys.path.insert(0, '<this folder>'); import coat
    coat.hands(hands)                      after guest.load(scene, 'hands', ...): the two sleeves take the place of sleeve_L / sleeve_R and follow every hold
    coat.tea(hands)                        after guest.tea(hands, K, pot): the cloth of the pour and the giving on the film's clock (frames 5461 - 5664)
    coat.play(hands, 'give', f0, speed)    beside guest.play(hands, 'mitt_give', f0, speed); also 'pour_tea'
    coat.figure(fig)                       after guest.load(scene, 'near' or 'figure'): the whole coat takes the place of the stand-in body, arms, lap and buttons; it follows the rig's dials by itself
    coat.hair(fig)                         the hair between hat and collar, on the head's bone"""
import os, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); FILE = os.path.join(HERE, 'coat.blend')
HOLD = dict(rest='rest', hold_pot='hold_pot', offer='offer', open='open', hold_pot_l='hold_pot_l')
def _append(name, rig, file=None):
    with bpy.data.libraries.load(file or FILE, link=False) as (a, b): b.collections = [name]
    sc = rig.users_scene[0] if rig.users_scene else bpy.context.scene; sc.collection.children.link(b.collections[0]); sc.render.hair_type = 'STRIP'; return b.collections[0]
def cages(rig): return [o for o in rig.children if o.name.startswith('sleeve_') and '_cage' in o.name]
def hands(rig, file=None):
    """the stand-in sleeves go, the real ones ride the same rig"""
    for o in list(rig.children_recursive):
        if o.name.startswith('sleeve_'): bpy.data.objects.remove(o)
    c = _append('GUEST_COAT_HANDS', rig, file)
    for o in c.objects: o.parent = rig
    for o in c.objects:
        if 'rig' in o.modifiers: o.modifiers['rig'].object = rig
        if '_cage' not in o.name: continue
        s = o.name.split('_')[1]; clips = [k for k in o.keys() if isinstance(o[k], float)]
        for kb in o.data.shape_keys.key_blocks:
            if kb.name not in HOLD or rig.get(f'{kb.name}_{s}') is None: continue
            d = kb.driver_add('value').driver; d.type = 'SCRIPTED'; v = d.variables.new(); v.name = 'v'; v.targets[0].id = rig; v.targets[0].data_path = f'["{kb.name}_{s}"]'
            for i, k in enumerate(clips): w = d.variables.new(); w.name = f'c{i}'; w.targets[0].id = o; w.targets[0].data_path = f'["{k}"]'
            d.expression = 'v' + ''.join(f'*(c{i}<=0)' for i in range(len(clips)))
    return c
def clock(rig, clip, keys):
    """keys: [(scene frame, the performance's own frame)], straight lines between them; off before the first and after the last"""
    for o in cages(rig):
        if clip not in o.keys(): continue
        p = f'["{clip}"]'
        for f, v in [(keys[0][0] - 1, 0.)] + list(keys) + [(keys[-1][0] + 1, 0.)]: o[clip] = float(v); o.keyframe_insert(p, frame=f)
        a = o.animation_data.action
        for l in a.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        if fc.data_path == p:
                            for k in fc.keyframe_points: k.interpolation = 'LINEAR'
                            fc.keyframe_points[0].interpolation = fc.keyframe_points[-2].interpolation = 'CONSTANT'; fc.update()
def tea(rig, shift=0):
    clock(rig, 'tea', [(5461 + shift, 5461), (5664 + shift, 5664)])
    for o in bpy.data.objects:                                                                  # the lap as they see it themselves, when the rest of the figure is hidden
        if o.name.startswith('guest_lap_cage') and o.parent and any(q.name.startswith('guest_body') and q.hide_render for q in o.parent.children):
            ks = o.data.shape_keys; S = sorted((int(k.name[4:]), k) for k in ks.key_blocks if k.name.startswith('tea_') and k.name[4:].isdigit()); S = [(S[0][0] - 6 if S else 5461, ks.key_blocks['tea'])] + S                       # it gives way as the arms pass over it
            for i, (f, k) in enumerate(S):
                for q, v in ([(S[i - 1][0], 0.)] if i else []) + [(f, 1.)] + ([(S[i + 1][0], 0.)] if i + 1 < len(S) else []): k.value = v; k.keyframe_insert('value', frame=q + shift)
            for l in (ks.animation_data.action.layers if ks.animation_data and ks.animation_data.action else ()):
                for st in l.strips:
                    for cb in st.channelbags:
                        for fc in cb.fcurves:
                            for p in fc.keyframe_points: p.interpolation = 'LINEAR'
def play(rig, clip, f0=1, speed=1.0): n = dict(pour_tea=128, give=150)[clip]; clock(rig, clip, [(f0, 1), (f0 + (n - 1) / speed, n)])
GONE = ('guest_body', 'guest_arm_', 'guest_lap', 'guest_button_')
EX = {'breath': 'breath', 'lean_1': 'max(0, 1 - abs(lean - 0.34) / 0.34)', 'lean_2': 'max(0, 1 - abs(lean - 0.67) / 0.33)', 'lean_3': 'max(0, (lean - 0.67) / 0.33)', 'sip_1': 'max(0, 1 - abs(sip - 0.34) / 0.34)', 'sip_2': 'max(0, 1 - abs(sip - 0.67) / 0.33)', 'sip_3': 'max(0, (sip - 0.67) / 0.33)'}
def _drive(kb, rig, expr, names):
    d = kb.driver_add('value').driver; d.type = 'SCRIPTED'
    for n in names: v = d.variables.new(); v.name = n; v.targets[0].id = rig; v.targets[0].data_path = f'["{n}"]'
    d.expression = expr
def figure(rig, file=None):
    from mathutils import Matrix
    eyes = any(o.name.startswith('guest_body') and o.hide_render for o in rig.children_recursive)                                     # their own eyes: only the lap may show
    for o in list(rig.children_recursive):
        if o.name.startswith(GONE): bpy.data.objects.remove(o)
    c = _append('GUEST_COAT_FIGURE', rig, file); dx = rig.data.bones['root'].head_local.x - .27
    for o in c.objects:
        o.parent = rig
        if abs(dx) > 1e-5 and ('_cage' in o.name or o.name.startswith('guest_lap_legs')): o.data.transform(Matrix.Translation((dx, 0, 0)), shape_keys=True)
        if eyes and not o.name.startswith('guest_lap'): o.hide_render = o.hide_viewport = True
        if '_cage' not in o.name: continue
        if 'rig' in o.modifiers: o.modifiers['rig'].object = rig
        ks = o.data.shape_keys.key_blocks
        if eyes and 'tea' in ks: ks['tea'].value = 1.
        sips = sorted((float(k.name[4:]), k) for k in ks if k.name.startswith('sip_') and '.' in k.name)
        for k in ks:
            if k.name in EX: _drive(k, rig, EX[k.name], [n for n in ('lean', 'breath', 'sip') if n in EX[k.name]])
        for i, (u, k) in enumerate(sips): a = sips[i - 1][0] if i else 0.; b = sips[i + 1][0] if i + 1 < len(sips) else None; _drive(k, rig, f'max(0, min(1, (sip - {a:.4f}) / {u - a:.4f}' + (f', ({b:.4f} - sip) / {b - u:.4f}' if b else '') + '))', ['sip'])
    return c
def hair(rig, file=None):
    from mathutils import Matrix
    c = _append('GUEST_HAIR', rig, file); b = rig.data.bones['head']; x0 = rig.data.bones['root'].head_local.x; T = Matrix.Translation((0, b.length, 0))
    for o in c.objects: o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = 'head'; o.matrix_parent_inverse = (b.matrix_local @ T).inverted(); o.location = (x0, .023, 1.123)
    return c
