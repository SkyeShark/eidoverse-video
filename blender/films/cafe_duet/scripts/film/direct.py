"""direct.py -- <shot> [scale=50] [n=32] [from=parts]: sets a shot up from the built parts: sky, light, everything that moves (keyed on every frame), camera, lens. Saves film/scenes/<shot>.blend, which roll.py renders on any machine"""
import bpy, importlib, os, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [HERE, os.path.join(ROOT, 'venue'), os.path.join(ROOT, 'venue', 'parts'), os.path.join(ROOT, 'sky_render'), os.path.join(ROOT, 'trees'), os.path.join(ROOT, 'animals', 'crane'), os.path.join(ROOT, 'animals', 'koi')]
A = sys.argv[sys.argv.index('--') + 1:]; full = A[0]; name = full.split('_')[0]; kv = dict(q.split('=', 1) for q in A if '=' in q); T0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
import score as S, shots, lens, stage, anim
sc = bpy.context.scene; shot = shots.SHOT[full]; f0, f1 = S.frames(name); D = os.path.normpath(os.path.join(ROOT, kv.get('from', 'parts' if os.path.isdir(os.path.join(ROOT, 'parts')) else '../venue/film'))); have = lambda p: bool(stage.files(D, p)); parts = [p for p in shot['parts'] if have(p)]; print('NOT THERE YET:', [p for p in shot['parts'] if not have(p)], flush=True)
stage.load(parts, D); stage.look(sc, (1920, 1080), int(kv.get('n', 48)), shot.get('x', .5)); sc.render.resolution_percentage = int(kv.get('scale', 100)); sc.render.fps = S.FPS; sc.frame_start, sc.frame_end = f0, f1; sc.render.dither_intensity = 1.
if shot.get('fine_lens') and 'n' not in kv: sc.eevee.taa_render_samples = 80
def crew(mod, fn='pose'):
    """a builder's own module, when it is there"""
    try: return getattr(importlib.import_module(mod), fn)
    except Exception as e: print(f'STAND-IN for {mod}.{fn}: {repr(e)[:140]}', flush=True)
def try_(what, fn, *a, **k):
    try: return fn and fn(*a, **k)
    except Exception as e: print(f'Error in {what}: {repr(e)[:200]}', flush=True); traceback.print_exc()
# ---- sky and the lamp behind it: the blue hour flows with its true wind; in 'gate' the hours run; 'last' is the minute at which the session was paused
which, power = shot['sky']; F0, F1 = f0 - 2, f1 + 2; import sky
if which == 'blue': L = sky.load('blue', strength=power, stars=shot.get('stars'), moving='film'); sky.lamp(L); sky.run(F0, F1, seconds=(S.t_of(F0) + 1, S.t_of(F1) + 1))
elif name == 'last': L = sky.load('night', strength=power, moving='wind', patch=True); sky.lamp(L); sky.run(F0, F1, seconds=(0, S.t_of(F1) - S.t_of(F0)))
else:
    L = sky.load('night', strength=power, moving='film', moon=shot.get('moon', 1.)); sky.lamp(L)
    def clouds(x, frame):
        """the clouds of another minute than the moon's: in the last minute a small cloud lay before the moon, the clouds of fifty minutes earlier leave it free"""
        import json; w = sc.world
        if 'sky' not in w: return                                                  # the stand-in sky has no clouds
        q = json.loads(w['sky']); N = w.node_tree.nodes; row = q['minutes']; n = len(row); x = min(max(x, row[0]), row[-1]); k = min(max(sum(v <= x for v in row) - 1, 0), n - 2); f = (x - row[k]) / (row[k + 1] - row[k]); gap = q['seconds'][k + 1] - q['seconds'][k]
        for key, v in (('clouds since', f * gap), ('clouds until', (f - 1) * gap), ('clouds share', f)): N[key].outputs[0].default_value = v; N[key].outputs[0].keyframe_insert('default_value', frame=frame)
        for m in N:
            if m.type in ('TEX_ENVIRONMENT', 'TEX_IMAGE') and m.image and m.image.source == 'SEQUENCE' and 'moon' not in m.name: m.image_user.frame_offset = k + m.name.endswith('next'); m.image_user.keyframe_insert('frame_offset', frame=frame)
    for f in range(F0, F1 + 1): m = S.minutes(S.t_of(f)); sky.at(minutes=m, frame=f); clouds(m * 150.9 / 200.9, f)
if 'air' in parts: try_('mist light', crew('anim_air', 'light'), which, power)
if 'lake' in parts: try_('water setup', crew('anim_water', 'setup'), sc, look_down=shot.get('into_water', False), rim=shot.get('rim', 6.))
stage.lamps(sc)
for m in bpy.data.materials: m.use_transparent_shadow = m.name.split('.')[0] in shot.get('fine_shadows', ())      # see-through shadows are dithered anew in every sample, and all shadow maps with them: 3.6 against 1.3 seconds a frame (tests/speed5.py); only the blossoms beside their lantern need them
# ---- the crane: he stands on the terrace, takes off, crosses the moon in the round gate, and in the last shot two of them pass far away
if name in ('crane', 'gate', 'last'):
    try:
        import film_crane
        if name == 'gate': film_crane.PASS['gate'].update(when=58.75, under=0)
        film_crane.setup(sc, name); birds = [o for o in sc.objects if o.type == 'MESH' and 'crane' in [c.name.split('.')[0] for c in o.users_collection]]; print('CRANE', name, len(birds), 'meshes', flush=True)
        if name == 'crane':
            shot['follow'] = (lambda t: film_crane.where('crane', t), 41.7, 1.5, .70)
            from mathutils import Vector; mine = bpy.data.collections.new('crane_only') if full == name else None
            if mine: pass
            mine = mine or bpy.data.collections.new('nobody'); [mine.objects.link(o) for o in birds]      # a white bird under a wide evening sky gathers more light than the screen's sky gives him: the sky above, and the last glow of the sunset behind him; both reach only him
            for n, col, e, way, wide in () if full != name else (('crane_sky', (.68, .80, 1.), .42, (.15, -.62, .77), 50.), ('crane_glow', (1., .60, .40), .95, (-.556, .824, .105), 9.)):
                l = bpy.data.lights.new(n, 'SUN'); l.color = col; l.energy = e; l.angle = __import__('math').radians(wide); l.use_shadow = False; o = bpy.data.objects.new(n, l); o.rotation_euler = Vector(way).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o); o.light_linking.receiver_collection = mine
            for c in bpy.data.collections:
                if c.name.startswith('shadows_venue'): [c.objects.link(o) for o in birds if o.name not in c.objects]
    except Exception as e: print('Error in crane:', repr(e)[:300], flush=True); traceback.print_exc()
# ---- what moves. A builder's own module is used when it is there, else a simple stand-in
def fire(t):
    out = []
    for n, g in S.glow(t).items():
        anim.burn(n, g); out += [(o.data, 'energy') if o.type == 'LIGHT' else (o, 'color') for o in anim.by(n + '_')]
    return out
for o in sc.objects:
    if o.name.startswith(tuple(shot.get('without', ('no such thing',)))): o.hide_render = True
poses, control = [], {}
def moves(part, mod, stand_in=None, later=0., **c):
    if part in parts:
        p = crew(mod) or stand_in
        if p and later: q = p; p = lambda t, **k: q(t + later, **k); p.__module__ = q.__module__
        if p: poses.append(p); control[p] = c
opens = dict(hua=S.OPEN['花'], wo=S.OPEN['我'], ai=S.OPEN['愛'], ni=S.OPEN['你'], yu=S.OPEN['玉'], ni2=S.OPEN['你2'], huan=S.OPEN['還'], lai=S.OPEN['來'], ma=S.OPEN['嗎'], **dict(zip(('yue', 'hua3', 'mini', 'han', 'nuan', 'yu3'), S.DIM)))
moves('lights', 'anim_fire', fire, wake=S.WAKE); moves('clock', 'anim_clock', None, hour=S.hour, away=S.away, opens={k: v - .25 for k, v in opens.items()}, dur=1.7)
moves('lake', 'anim_water', lambda t: anim.clock_time('lake', t), rings=tuple((*shots.TOUCH, t, k) for t, k in S.RING)); moves('air', 'anim_air', lambda t: anim.clock_time('mist', t)); moves('boat', 'anim_cherry'); moves('traces', 'anim_traces'); moves('life', 'anim_life'); moves('roof', 'anim_roof'); moves('steam', 'anim_steam', None, lean=S.lean); moves('land', 'anim_land')
def controls(p, f): t = S.t_of(f); return {k: (v(t) if callable(v) else v) for k, v in control[p].items()}
t1 = time.time(); anim.bake(poses, F0, F1, S.t_of, controls); print(f'MOVES keyed in {time.time() - t1:.0f} s: {[p.__module__ for p in poses]}', flush=True)
for o in sc.objects:                                                             # what stands still in this shot needs no keys: every frame then costs less
    for x in (o, o.data):
        a = getattr(x, 'animation_data', None)
        if a and a.action:
            try: cs = [c for l in a.action.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
            except Exception: cs = list(getattr(a.action, 'fcurves', []))
            if cs and all(max(abs(k.co.y - c.keyframe_points[0].co.y) for k in c.keyframe_points) < 1e-6 for c in cs): x.animation_data_clear()
sc.camera = lens.shoot(name, shot, f0, f1, S.t_of); lens.glass(sc, **shot.get('glass', {})); r = sc.render; r.use_motion_blur = True; r.motion_blur_shutter = .5; sc.eevee.use_bokeh_jittered = shot.get('fine_lens', False); sc.eevee.bokeh_overblur = 6.      # through an open aperture steam and flames need the true lens (many rays), else they get the blur of what lies behind them
sc.eevee.motion_blur_steps = shot.get('steps', 1)      # more steps smear the edges against the sky into blocks (tests/blocks.py)
if 'track' in shot and full == name:                                                             # where things stand in the picture, for the words that belong to them
    import json; from bpy_extras.object_utils import world_to_camera_view as see; from mathutils import Vector; at = {}
    for k, w in shot['track'].items():
        if isinstance(w, str): o = bpy.data.objects.get(w); w = o and o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8 if o.type == 'MESH' else Vector())
        if w is None: print('NO SUCH THING to track:', k); continue
        q = [];
        for f in range(f0, f1 + 1): sc.frame_set(f); v = see(sc, sc.camera, Vector(w)); q.append((round(v.x * 1920, 2), round((1 - v.y) * 1080, 2)))
        at[k] = dict(first=f0, at=q)
    os.makedirs(os.path.join(HERE, 'tracks'), exist_ok=True); json.dump(at, open(os.path.join(HERE, 'tracks', name + '.json'), 'w')); sc.frame_set(f0)
os.makedirs(os.path.join(HERE, 'scenes'), exist_ok=True); out = os.path.join(HERE, 'scenes', full + '.blend'); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True, relative_remap=False); lit = [o for o in sc.objects if o.type == 'LIGHT' and o.data.type != 'SUN']; print(f'DIRECTED {full}: frames {f0}-{f1}, {len(sc.objects)} objects, {len(lit)} lamps ({sum(o.data.use_shadow for o in lit)} with shadow), {os.path.getsize(out) / 1e6:.0f} MB, {time.time() - T0:.0f} s', flush=True)
