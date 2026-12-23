"""only the drawing: opens scenes prepared by `do.py <act> <shot> save` and renders them.
  rend.py still <shot>:<frame,frame> ...      -> looks/shots/<shot>_<frame>.png
  rend.py film <shot> [f0 f1] [redo]          -> out/shots/<shot>/f_%05d.jpg (frames that exist are left alone unless redo)
SMP samples, PCT size in percent, LIMIT minutes after which it stops at the next frame (it goes on where it stopped when called again)"""
import os, sys, time, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SMP, PCT, LIMIT = int(os.environ.get('SMP', '32')), int(os.environ.get('PCT', '100')), float(os.environ.get('LIMIT', '14')) * 60; T0 = time.time()
def own_paths():
    """pictures whose path names the computer they were made on are looked for in this folder instead (a scene may be prepared on one machine and rendered on another)"""
    for i in bpy.data.images:
        p = i.filepath.replace('\\', '/')
        if '/films/ghosti/' in p and not os.path.exists(bpy.path.abspath(i.filepath)):
            q = os.path.join(G, p.split('/films/ghosti/')[-1])
            if os.path.exists(q): i.filepath = q; i.reload()
            elif not i.packed_file: print('Error missing picture', q, flush=True)
def open_shot(shot):
    t = time.time(); bpy.ops.wm.open_mainfile(filepath=os.path.join(G, 'out', 'scenes', shot + '.blend'), load_ui=False); sc = bpy.context.scene; [sc.timeline_markers.remove(m) for m in list(sc.timeline_markers)]; sc.eevee.taa_render_samples = max(SMP, SAMPLES.get(shot, 0)); sc.render.resolution_percentage = PCT; sc.render.use_persistent_data = True; own_paths(); import glass, steady, eyes, mouth; glass.clear(dict(wake=.35).get(shot, 1.0)); eyes.right(sc.objects, int(sc['f0']), int(sc['f1'])); mouth.right(sc.objects, int(sc['f0']), int(sc['f1'])); steady.steady(sc, int(sc['f0']), int(sc['f1']))
    cams = [(int(a), int(b), bpy.data.objects[n]) for a, b, n in (q.split(',') for q in sc['cams'].split('|'))]; 
    if not int(sc['toys_or_shop']): import trim; steady.settle(sc, int(sc['f0']), int(sc['f1'])); trim.trim(sc, cams, int(sc['f0']), int(sc['f1']))
    sc.view_settings.exposure += EXPOSE.get(shot, 0.0)
    if shot in UNSEEN:
        for o in sc.objects:
            if o.name.startswith(UNSEEN[shot]): o.hide_render = o.hide_viewport = True
    if int(sc['toys_or_shop']): import thrift; thrift.thrift(sc, int(sc['f0']), int(sc['f1']))
    if shot in ('chip', 'benches', 'family', 'title'): import crisp; crisp.crisp(sc, shot)                         # toys close to the lens: shadows as fine as the picture
    if shot == 'sun': import collar; collar.give_way(sc); glowing_breath()
    if shot in DISC: m_ = bpy.data.objects['hill_moon'].data; m_.use_shadow_jitter, m_.shadow_jitter_overblur, m_.shadow_maximum_resolution = True, 0.0, .008; sc.eevee.shadow_ray_count = 2
    if shot in STEAM: lit_steam(sc, *STEAM[shot])
    if shot in POWDER: lit_powder(sc, POWDER[shot])
    print('STILL opened', shot, round(time.time() - t, 1), 's', flush=True); return sc, cams
def glowing_breath(name='breath', colour=(1.0, .66, .42), strength=.30):
    """breath in front of a low sun does not darken what is behind it: the light comes through it toward us. So it only adds light, warm, as much as it is thick"""
    m = bpy.data.materials.get(name)
    if m is not None: additive(m, colour, strength)
STEAM = dict(tea=((.80, .87, 1.0), .20, 1.4), hold=((.84, .88, 1.0), .40, 1.6), sun=((1.0, .78, .58), .40, 1.4))   # colour of the light it scatters, how much, how much wider the veils
def lit_steam(sc, colour, strength, wider):
    """steam is fine drops: it never looks darker than what is behind it, it scatters the light of the whole sky toward us. So it only adds light"""
    done = []
    for o in sc.objects:
        if not o.name.startswith('steam_') or o.type != 'MESH' or o.name.startswith('steam_trail'): continue
        for md in o.modifiers:
            if md.type != 'NODES' or md.node_group is None: continue
            for it in md.node_group.interface.items_tree:
                if it.item_type == 'SOCKET' and it.in_out == 'INPUT' and it.name == 'Width':
                    try: w = getattr(md.properties.inputs, it.identifier); w.value = w.value * wider
                    except Exception: md[it.identifier] = md[it.identifier] * wider
        mats = {s_.material for s_ in o.material_slots if s_.material} | {it.default_value for md in o.modifiers if md.type == 'NODES' and md.node_group for it in md.node_group.interface.items_tree if it.item_type == 'SOCKET' and it.in_out == 'INPUT' and it.socket_type == 'NodeSocketMaterial' and it.default_value}
        for m in mats:
            if m.name in done or not m.node_tree: continue
            done.append(m.name); additive(m, colour, strength)
        o.update_tag()
    print('NOTE steam lit:', done)
POWDER = dict(room=.10, steps=.09, sing=.055, pulls=.07)                                                     # how bright lying snow is in the shade at that hour
def lit_powder(sc, lift):
    """snow in the air is as light as the snow it came from: the whole sky lights it. (Flying lumps and powder got only the lamp's light and looked like ash)"""
    done = {}
    for o in sc.objects:
        for md in o.modifiers:
            if md.type != 'NODES' or md.node_group is None or not md.node_group.name.startswith('snowon_play'): continue
            for it in md.node_group.interface.items_tree:
                if it.item_type != 'SOCKET' or it.in_out != 'INPUT' or it.socket_type != 'NodeSocketMaterial': continue
                sl = getattr(md.properties.inputs, it.identifier); m = sl.value
                if m is None or not m.node_tree: continue
                if m.name not in done:
                    c = m.copy(); c.name = m.name + '_air'; done[m.name] = c
                    if any(n.bl_idname == 'ShaderNodeBsdfTransparent' for n in c.node_tree.nodes): additive(c, (.80, .86, 1.0), lift * 1.3)                      # mist: thin, only adds light
                    else:                                                                                              # lumps and grains: solid, the sky's light on top of the lamp's
                        t = c.node_tree; out = next(n for n in t.nodes if n.bl_idname == 'ShaderNodeOutputMaterial' and n.inputs['Surface'].is_linked); was = out.inputs['Surface'].links[0].from_socket; e, a_ = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeAddShader'); e.inputs[0].default_value = (.80, .84, 1.0, 1.0); e.inputs[1].default_value = lift
                        t.links.new(was, a_.inputs[0]); t.links.new(e.outputs[0], a_.inputs[1]); t.links.new(a_.outputs[0], out.inputs['Surface'])
                sl.value = done[m.name]; o.update_tag()
    print('NOTE powder lit:', list(done))
def additive(m, colour, strength):
    t = m.node_tree; mix = next((n for n in t.nodes if n.bl_idname == 'ShaderNodeMixShader' and n.inputs[0].is_linked), None); out = next((n for n in t.nodes if n.bl_idname == 'ShaderNodeOutputMaterial'), None)
    if mix is None or out is None: return False
    thick = mix.inputs[0].links[0].from_socket; e, a, k, c = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeAddShader'), t.nodes.new('ShaderNodeMath'), t.nodes.new('ShaderNodeBsdfTransparent'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = strength; e.inputs[0].default_value = (*colour, 1.0)
    t.links.new(thick, k.inputs[0]); t.links.new(k.outputs[0], e.inputs[1]); t.links.new(c.outputs[0], a.inputs[0]); t.links.new(e.outputs[0], a.inputs[1]); t.links.new(a.outputs[0], out.inputs['Surface']); return True
SAMPLES = dict(chip=48, benches=48, family=48, title=40, leg=40, plane=40, oil=40, wall=32, **{k: 28 for k in ('keyin', 'wedge', 'word', 'hands', 'wake', 'both', 'book', 'shelf')})       # soft shadows without sand: the lamps are taken from another point for every sample
EXPOSE = dict(tea=.90, hold=.40)                                                                                   # stops of light added when I saw the finished pictures
UNSEEN = dict(sun=('tea_2', 'cup_2', 'guest_body_coat', 'guest_body_trim', 'guest_lap_', 'guest_arm_'))            # what this camera never sees (checked with rays): the coat under the blanket, the lap, the cup in front
DISC = {'alone', 'stories', 'wheel', 'snowface'}                                                                   # every sample takes the moonlight from another point of the moon's disc: a true half shadow, the same in every shot, and quiet (one fine map for all samples overflowed, and the tree's shadow changed its softness from frame to frame)
STILLNESS = {'alone', 'stories', 'wheel', 'snowface', 'ridge', 'hold', 'sun'}                          # nothing moves fast in these: no motion blur
SHUTTER = dict(title=.28)                                                                                          # the small ghost keeps its face when it hops
def shutter(sc, shot):
    """the open shutter of the film: with one step the engine smears the finished picture afterwards (torn edges, scratched glints, rings round fingertips); with several it really looks several times"""
    sc.render.use_motion_blur = not bool(sc['threes']) and shot not in STILLNESS; sc.eevee.motion_blur_steps = max(sc.eevee.motion_blur_steps, int(os.environ.get('BLUR', dict(hands=8, title=8, plane=6).get(shot, 4))))
    if shot in SHUTTER: sc.render.motion_blur_shutter = SHUTTER[shot]
def cam_for(cams, f): return next((c for a, b, c in cams if a <= f <= b), cams[-1][2])
if argv[0] == 'still':
    for q in argv[1:]:
        shot, fr = q.split(':')
        try:
            sc, cams = open_shot(shot); shutter(sc, shot)                                                       # single pictures look as they will in the film
            for i, f in enumerate(fr.split(',')):
                sc.camera = cam_for(cams, int(f)); still(sc, int(f), os.path.join(G, 'looks', 'shots', f'{shot}_{int(f):05d}.png'))
                if i == 0 and int(sc['toys_or_shop']) and os.environ.get('WB', ''):                      # the same picture under other white balances, to compare
                    v = sc.view_settings; was = (v.use_white_balance, v.white_balance_temperature); v.use_white_balance = True
                    for w in os.environ.get('WB', '').split(','): v.white_balance_temperature = float(w); bpy.data.images['Render Result'].save_render(os.path.join(G, 'looks', 'shots', f'{shot}_{int(f):05d}_wb{w}.png'), scene=sc)
                    v.use_white_balance, v.white_balance_temperature = was
        except Exception as e: print('Error in', shot, repr(e)[:200], flush=True)
def film(shot, rest):
    sc, cams = open_shot(shot); nums = [int(x) for x in rest if x.lstrip('-').isdigit()]; f0, f1 = int(sc['f0']), int(sc['f1']); a0, b0 = (nums[0], nums[1]) if len(nums) > 1 else (f0, f1); three = bool(sc['threes']); ones = int(sc['ones_from']); shutter(sc, shot)
    out = os.path.join(G, 'out', 'shots', shot); os.makedirs(out, exist_ok=True); r = sc.render; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 97; r.filepath = os.path.join(out, 'f_#####'); r.use_file_extension = True; r.use_overwrite = True; path = lambda f: os.path.join(out, f'f_{f:05d}.jpg'); n = 0; t1 = time.time(); skip = os.path.join(G, 'out', 'SKIP_' + shot)
    def whole(p):                                                                                            # a picture cut off in the middle of writing does not count
        try:
            with open(p, 'rb') as o: o.seek(-2, 2); return o.read() == b'\xff\xd9'
        except OSError: return False
    key = lambda f: f if not three or f >= ones else max(next((a for a, b, c in cams if a <= f <= b), f0), f - (f - 1) % 3)                                          # on threes: the drawn picture this frame shows (poses are keyed at 1, 4, 7 ... of the film, whatever frame a shot begins with; a new camera always gets a new picture)
    todo = sorted({key(f) for f in range(a0, b0 + 1) if 'redo' in rest or not whole(path(f))}); todo = [f for f in todo if 'redo' in rest or not whole(path(f))]; mean = [9.0]
    def draw(a, b, step=1):
        nonlocal n; t = time.time(); sc.camera = cam_for(cams, a); sc.frame_start, sc.frame_end, sc.frame_step = a, b, step; bpy.ops.render.render(animation=True); k = (b - a) // step + 1; n += k; mean[0] = (time.time() - t) / k; print('FILM drew', shot, a, b, round(mean[0], 2), 's each', flush=True)
    def copies():
        if three:
            for f in range(a0, b0 + 1):
                if key(f) != f and os.path.exists(path(key(f))) and ('redo' in rest or not os.path.exists(path(f))): shutil.copyfile(path(key(f)), path(f))
    edge = {}                                                                                                # the pictures on either side of a cut: the shutter may not be open while the scene is still (or already) set for the other shot
    for a, b, c in cams:
        a, b = max(a, f0), min(b, f1)
        if a <= b: edge[b] = 'END'; edge[a] = 'START'
    if 'edges' in rest: todo = sorted(f for f in edge if a0 <= f <= b0)
    if sc.render.use_motion_blur:
        for f in [f for f in todo if f in edge]: r.motion_blur_position = edge[f]; draw(f, f); todo.remove(f)
        r.motion_blur_position = 'CENTER'
    if 'edges' in rest: todo = []
    late = lambda k=1: time.time() - T0 + k * mean[0] > LIMIT or os.path.exists(skip)
    if len(todo) > .8 * len({key(f) for f in range(f0, f1 + 1)}):                                                # a fresh shot: three pictures spread over it first, to be looked at while the rest is drawn
        for u in (.5, .12, .88):
            f = min(todo, key=lambda q: abs(q - (f0 + u * (f1 - f0)))); draw(f, f); todo.remove(f)
    cap = 24; todo_all = set(todo)
    while todo:                                                                                              # the rest in pieces, as an animation: the engine keeps what it has from frame to frame
        a = todo[0]; step = 3 if three and a < ones else 1; L = [a]
        while len(L) < cap and L[-1] + step in todo and cam_for(cams, L[-1] + step) == cam_for(cams, a) and (step == 1 or L[-1] + step < ones): L.append(L[-1] + step)
        room = int((LIMIT - (time.time() - T0)) / mean[0]); L = L[:max(1, room)]
        if late(): print('NOTE', 'to be skipped' if os.path.exists(skip) else 'time is up', 'at frame', a, 'of', b0, flush=True); break
        draw(L[0], L[-1], step); S_ = set(L); todo = [f for f in todo if f not in S_]; cap = 400                                  # the first piece tells how long a picture takes; then as many in one go as fit (every new call costs time and memory)
    copies(); print('FILM', shot, n, 'frames', round((time.time() - t1) / max(1, n), 2), 's each; left', sum(not os.path.exists(path(f)) for f in range(a0, b0 + 1)))
if argv[0] == 'film':                                                                                       # one shot after the other until the time is up
    names = [a for a in argv[1:] if a not in ('redo', 'edges') and not a.lstrip('-').isdigit()]; rest = [a for a in argv[1:] if a not in names]
    for shot in names:
        if time.time() - T0 > LIMIT - 75 or os.path.exists(os.path.join(G, 'out', 'STOP')): print('NOTE no time left for', shot, flush=True); break
        if os.path.exists(os.path.join(G, 'out', 'SKIP_' + shot)): continue
        try: film(shot, rest)
        except Exception as e: import traceback; print('Error in', shot, repr(e)[:300], flush=True); traceback.print_exc()
