"""The winter hill: the set and its light.   import hill
    hill.load(scene, link=True, skip=())             the whole set (every collection in hill.SET) and its light, into this scene
    hill.set_prints(scene, steps)                    the walk's footprints: [(x, y, z, yaw, side, frame), ...]
    hill.freeze_prints(scene, frame)                 the prints as they lie at a frame, for a shot with no new steps
    hill.door(scene, angle, frame)                   the shed door, 0 shut .. 1.9 wide open (radians), keyed
    hill.film(scene, samples=32)                     EEVEE as the set was lit for
    hill.install(scene)                              the world, the two lamps, the stars, the moon and the snowfall, from hill.blend beside this file
    hill.dress(scene, camera, look, f0, f1)          'night' 'late' 'blue' 'gold' 'sunrise', held over f0..f1
    hill.blend(scene, camera, look_a, look_b, f0, f1)   one passes into the other over f0..f1
    hill.star_trails(scene, camera, f0, f1, hours)   the stars wheel, the moon goes down, the village goes to bed
    hill.snowfall(scene, camera, amount, f0, f1)     0..1, held; call again with another amount to fade between
Everything a look changes is a custom property of the scene (hill materials read them), two sun lamps, and inputs of the star
modifiers; all of it is keyed, so any frame renders alone."""
import bpy, math, os
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); BLEND = os.path.join(HERE, 'hill.blend')
SUN_AZ = 0.35; NORTH = math.radians(18.0); LAT = math.radians(51.5); MOON_AZ = (0.50, 0.866)
SE = [-18, -15, -12, -10, -8.5, -7, -6, -5, -4, -3, -2, -1.2, -0.6, 0, 0.6, 1.2, 2.5, 5, 10, 20, 35, 50, 70, 90.0]
def row(el):                                                                  # the sky table's row for a sun (or moon) at el degrees
    el = min(max(el, SE[0]), SE[-1])
    for i in range(len(SE) - 1):
        if el <= SE[i + 1]: return i + (el - SE[i]) / (SE[i + 1] - SE[i])
    return len(SE) - 1.0
def toward(az, el): e = math.radians(el); return Vector((-math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e)))
def moon_dir(el): e = math.radians(el); v = Vector((MOON_AZ[0], MOON_AZ[1])).normalized(); return Vector((v.x * math.cos(e), v.y * math.cos(e), math.sin(e)))
MORNING_STAR = dict(az=-0.155, el=4.7)                                        # in the main picture. True for this night: Venus, 46 degrees from the sun: dict(az=0.62, el=24.0)
# sun, moon: heights in degrees; sk/mn gain: how bright the sky lit by each is; lamps: strength and colour
LOOKS = {
 'night':   dict(air=(0.0004, 0.0006, 0.0008), sk_sat=1.0, amb=1.0, sk_tint=(1, 1, 1), sun_el=-18, sk_gain=0.0, sk_floor=(0.0010, 0.0014, 0.0024), moon_el=33.0, mn_gain=0.0100, sk_max=0.035, moon=0.95, moon_col=(0.70, 0.83, 1.0), sun=0.0, sun_col=(1, .6, .3), hz_len=5200, hz_tint=(0.95, 1.0, 1.08), hz_lift=0.05,
                 ms_dens=0.0010, ms_h=9.0, ms_z=-76.0, ms_tint=(1.5, 1.55, 1.65), ms_glow=(0, 0, 0), st_gain=0.8, st_lst=7.6, venus=0.0, ci_dens=0.0, ci_gain=0.0, glow=(0.0070, 0.0040, 0.0016), disc=0.0, village=30, shed=1.0, spk=1.0, spk_rough=0.16, key='moon'),
 'late':    dict(air=(0.0018, 0.003, 0.0031), sk_sat=1.0, amb=3.4, sk_tint=(1, 1, 1), sun_el=-17, sk_gain=0.0, sk_floor=(0.0030, 0.0042, 0.0066), moon_el=1.5, mn_gain=0.0, sk_max=0.05, moon=0.10, moon_col=(0.62, 0.78, 1.0), sun=0.0, sun_col=(1, .6, .3), hz_len=5600, hz_tint=(0.9, 1.0, 1.08), hz_lift=0.05,
                 ms_dens=0.0012, ms_h=9.0, ms_z=-76.0, ms_tint=(1.4, 1.45, 1.5), ms_glow=(0, 0, 0), st_gain=1.7, st_lst=11.0, venus=0.0, ci_dens=0.0, ci_gain=0.0, glow=(0.0012, 0.0008, 0.0004), disc=0.0, village=2, shed=1.0, spk=0.25, spk_rough=0.2, key='moon'),
 'blue':    dict(air=(0, 0, 0), sk_sat=0.46, amb=1.25, sk_tint=(0.80, 0.98, 1.17), sun_el=-8.5, sk_gain=0.055, sk_max=0.42, sk_floor=(0.0010, 0.0013, 0.0020), moon_el=-5, mn_gain=0.0, moon=0.0, moon_col=(0.6, 0.78, 1.0), sun=0.0, sun_col=(1, .6, .3), hz_len=5600, hz_tint=(0.62, 0.72, 0.86), hz_lift=0.035,
                 ms_dens=0.0060, ms_h=7.0, ms_z=-76.0, ms_tint=(0.74, 0.84, 1.0), ms_glow=(0, 0, 0), st_gain=0.0, st_lst=13.4, venus=1.0, ci_dens=0.25, ci_gain=0.0, glow=(0, 0, 0), disc=0.0, village=5, shed=0.9, spk=0.0, spk_rough=0.2, key='sun'),
 'gold':    dict(air=(0, 0, 0), sk_sat=0.95, amb=1.15, sk_tint=(1.0, 0.93, 1.02), sun_el=-1.6, sk_gain=0.130, sk_max=0.80, sk_floor=(0, 0, 0), moon_el=-9, mn_gain=0.0, moon=0.0, moon_col=(0.6, 0.78, 1.0), sun=0.0, sun_col=(1, .5, .22), hz_len=6000, hz_tint=(1.0, 1.0, 1.0), hz_lift=0.02,
                 ms_dens=0.0065, ms_h=7.5, ms_z=-76.0, ms_tint=(1.15, 1.1, 1.1), ms_glow=(0.05, 0.026, 0.014), st_gain=0.0, st_lst=14.0, venus=0.12, ci_dens=0.85, ci_gain=1.9, glow=(0, 0, 0), disc=0.0, village=7, shed=0.7, spk=0.0, spk_rough=0.2, key='sun'),
 'sunrise': dict(air=(0, 0, 0), sk_sat=0.95, amb=1.1, sk_tint=(1, 1, 1), sun_el=0.68, sk_gain=0.140, sk_max=0.95, sk_floor=(0, 0, 0), moon_el=-10, mn_gain=0.0, moon=0.0, moon_col=(0.6, 0.78, 1.0), sun=2.6, sun_col=(1.0, 0.50, 0.20), hz_len=6500, hz_tint=(1.05, 1.0, 0.95), hz_lift=0.02,
                 ms_dens=0.0050, ms_h=8.0, ms_z=-76.0, ms_tint=(1.25, 1.15, 1.05), ms_glow=(0.16, 0.078, 0.030), st_gain=0.0, st_lst=14.2, venus=0.0, ci_dens=0.75, ci_gain=1.5, glow=(0, 0, 0), disc=26.0, village=0, shed=0.6, spk=1.0, spk_rough=0.15, key='sun')}
FLOATS = ('sk_sat', 'amb', 'sk_max', 'hz_len', 'hz_lift', 'ms_dens', 'ms_h', 'ms_z', 'ci_dens', 'ci_gain', 'sk_gain', 'mn_gain', 'spk', 'spk_rough'); VECS = ('air', 'sk_tint', 'sk_floor', 'hz_tint', 'ms_tint', 'ms_glow', 'glow')
def bounce(k):
    """the light the snow throws back up: what walls, trunks and undersides see below the horizon"""
    key, col, el = (k['moon'], k['moon_col'], k['moon_el']) if k['key'] == 'moon' else (k['sun'], k['sun_col'], k['sun_el']); e = key * max(math.sin(math.radians(max(el, 0.0))), 0.0) / math.pi * 0.8
    return tuple(0.80 * (e * col[i] + k['amb'] * (0.8 * k['sk_gain'] * k['sk_tint'][i] * (0.92, 0.93, 1.15)[i] + k['mn_gain'] * (0.66, 0.88, 1.18)[i] + k['sk_floor'][i] + k['air'][i])) for i in range(3))
def props(k):
    """a look -> the scene's custom properties"""
    p = {n: float(k[n]) for n in FLOATS}; p.update({n: tuple(float(c) for c in k[n]) for n in VECS}); s = toward(SUN_AZ, k['sun_el']); m = moon_dir(k['moon_el']); h = Vector((s.x, s.y, 0)).normalized(); g = Vector((m.x, m.y, 0)).normalized()
    p.update(sk_row=row(k['sun_el']), mn_row=row(k['moon_el']), sk_el=float(k['sun_el']), sk_dir=tuple(s), sk_az=tuple(h), mn_az=tuple(g), disc=float(k['disc']), village=float(k['village']), shed=float(k['shed']), key_dir=tuple(m if k['key'] == 'moon' else s), key_col=tuple(c * (k['moon'] if k['key'] == 'moon' else k['sun']) / math.pi for c in (k['moon_col'] if k['key'] == 'moon' else k['sun_col'])), gr=bounce(k), st_gain=float(k['st_gain']), venus=float(k['venus']), st_seen=float(k['st_gain'])); return p
def _key(idb, path, f, interp='CONSTANT', group=None):
    idb.keyframe_insert(path, frame=f); ad = idb.animation_data; act = ad.action
    for l in act.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    if fc.data_path == path:
                        for kp in fc.keyframe_points:
                            if abs(kp.co.x - f) < 0.01: kp.interpolation = interp
def _set(scene, name, v, f=None, interp='CONSTANT'):
    scene[name] = v if isinstance(v, float) else [float(c) for c in v]
    if f is not None: _key(scene, '["%s"]' % name, f, interp)
def _obj(scene, name): return scene.objects.get(name) or bpy.data.objects.get(name)
def install(scene, link=False):
    """bring the world, lamps, stars, moon and snowfall into the scene (once)"""
    if bpy.data.worlds.get('hill_world') is None or bpy.data.collections.get('hill_light') is None:
        with bpy.data.libraries.load(BLEND, link=False) as (a, b):
            b.worlds = [w for w in a.worlds if w == 'hill_world']; b.collections = [c for c in a.collections if c == 'hill_light']
    scene.world = bpy.data.worlds['hill_world']; c = bpy.data.collections['hill_light']
    if c.name not in [k.name for k in scene.collection.children]: scene.collection.children.link(c)
    vs = scene.view_settings; scene.display_settings.display_device = 'sRGB'; vs.view_transform = 'AgX'; vs.exposure = 0.0; vs.gamma = 1.0
    return c
def _camera(scene, cam, f=None):
    if cam is None: return
    cam.data.clip_end = max(cam.data.clip_end, 26000.0); cam.data.clip_start = max(cam.data.clip_start, 0.1); r = scene.render; _set(scene, 'px_ang', float(cam.data.sensor_width / cam.data.lens / max(r.resolution_x, r.resolution_y)), f)
def _inp(ob, mod, name):
    m = ob.modifiers[mod]
    for it in m.node_group.interface.items_tree:
        if it.item_type == 'SOCKET' and it.in_out == 'INPUT' and it.name == name: return m, it.identifier
    raise KeyError(name)
def set_input(ob, mod, name, v, f=None, interp='CONSTANT'):
    """a Geometry Nodes modifier's input by its name, keyed when f is given"""
    m, i = _inp(ob, mod, name); p = getattr(m.properties.inputs, i); p.value = v
    if f is not None: _key(ob, 'modifiers["%s"].properties.inputs.%s.value' % (mod, i), f, interp)
    ob.update_tag()
def _lamp(scene, name, d, strength, col, f, interp):
    ob = _obj(scene, name); q = (-Vector(d)).to_track_quat('-Z', 'Y'); ob.rotation_mode = 'QUATERNION'
    if ob.rotation_quaternion.dot(q) < 0: q.negate()
    ob.rotation_quaternion = q; ob.data.energy = strength; ob.data.color = col
    ob.data.shadow_maximum_resolution = 0.008; ob.hide_render = strength <= 1e-4
    if f is not None: _key(ob, 'hide_render', f)
    if f is not None: _key(ob, 'rotation_quaternion', f, interp); _key(ob.data, 'energy', f, interp); _key(ob.data, 'color', f, interp)
def _apply(scene, cam, k, f, interp):
    for n, v in props(k).items(): _set(scene, n, v, f, interp)
    _lamp(scene, 'hill_moon', moon_dir(max(k['moon_el'], 0.6)), k['moon'], k['moon_col'], f, interp); _lamp(scene, 'hill_sun', toward(SUN_AZ, max(k['sun_el'], 0.55)), k['sun'], k['sun_col'], f, interp); _camera(scene, cam, f)
    st = _obj(scene, 'hill_stars'); set_input(st, 'Stars', 'Sidereal hours', float(k['st_lst']), f, interp); set_input(st, 'Stars', 'Pixel', scene['px_ang'], f, interp)
    v = _obj(scene, 'hill_moon_disc'); d = moon_dir(k['moon_el']) * 19000.0; v.location = d; v.rotation_mode = 'QUATERNION'; q = d.to_track_quat('-Z', 'Y'); v.rotation_quaternion = q if v.rotation_quaternion.dot(q) >= 0 else -q
    tr = _obj(scene, 'hill_star_trails'); tr.hide_render = True; st.hide_render = False
    if f is not None: _key(v, 'location', f, interp); _key(v, 'rotation_quaternion', f, interp); _key(tr, 'hide_render', f); _key(st, 'hide_render', f)
def _wipe(scene, f0, f1):
    """forget this module's keys inside a range before it is dressed (again)"""
    if f0 is None: return
    f1 = f0 if f1 is None else f1; names = {'["%s"]' % n for n in props(LOOKS['night'])} | {'["px_ang"]', 'rotation_quaternion', 'location', 'energy', 'color', 'hide_render'}
    for idb in [scene] + [o for n in ('hill_moon', 'hill_sun', 'hill_stars', 'hill_star_trails', 'hill_moon_disc') for o in (_obj(scene, n), _obj(scene, n).data if n in ('hill_moon', 'hill_sun') else None)]:
        ad = idb.animation_data if idb else None
        if not ad or not ad.action: continue
        for l in ad.action.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        if fc.data_path in names or 'modifiers["' in fc.data_path:
                            for i in range(len(fc.keyframe_points) - 1, -1, -1):
                                if f0 - 0.01 <= fc.keyframe_points[i].co.x <= f1 + 0.01: fc.keyframe_points.remove(fc.keyframe_points[i], fast=True)
                            fc.update()
def dress(scene, camera, look, f0=None, f1=None, **change):
    """hold a look over f0..f1. Any value of LOOKS[look] can be changed by name: dress(s, c, 'night', 1, 90, village=12)"""
    install(scene); _wipe(scene, f0, f1); k = dict(LOOKS[look]); k.update(change); _apply(scene, camera, k, f0, 'CONSTANT'); return k
def blend(scene, camera, look_a, look_b, f0, f1, a={}, b={}, pace=None, n=8):
    """look_a at f0 passes into look_b at f1. pace: 0..1 -> 0..1, how far along it is (None: evenly); n: in how many pieces (more of them: no surges)"""
    install(scene); _wipe(scene, f0, f1); A = dict(LOOKS[look_a]); A.update(a); B = dict(LOOKS[look_b]); B.update(b)
    if A['key'] != B['key']: A['spk'] = 0.0 if A['spk'] < B['spk'] else A['spk']; B['spk'] = 0.0 if B['spk'] <= A['spk'] else B['spk']
    for i in range(n + 1):                                                    # brightness passes evenly to the eye, not to the meter
        s = i / n; t = pace(s) if pace else s; k = {}
        for m, x in A.items():
            y = B[m]
            if isinstance(x, str): k[m] = x if t < 0.5 else y
            elif isinstance(x, (tuple, list)): k[m] = tuple(_mix(p, q, t, m) for p, q in zip(x, y))
            else: k[m] = _mix(x, y, t, m)
        _apply(scene, camera, k, f0 + (f1 - f0) * s, 'LINEAR' if i < n else 'CONSTANT')
def _mix(x, y, t, n):
    if n in ('sk_gain', 'mn_gain', 'moon', 'sun', 'sk_floor', 'ms_dens', 'st_gain', 'ms_glow', 'glow', 'disc', 'ci_gain'): e = 1e-4 if n != 'disc' else 0.05; return math.exp(math.log(x + e) * (1 - t) + math.log(y + e) * t) - e
    return x + (y - x) * t
def star_trails(scene, camera, f0, f1, hours=5.0):
    """a long exposure that builds: the stars draw their arcs, the moon goes down behind the wood, the village windows go out"""
    install(scene); _wipe(scene, f0, f1); A = dict(LOOKS['night']); B = dict(LOOKS['late']); n = 12
    for i in range(n + 1):
        t = i / n; k = dict(A); el = 33.0 * (1 - t) ** 1.15 - 3.0 * t; m = max(0.0, math.sin(math.radians(max(el, 0.0))) / math.sin(math.radians(33.0))) ** 0.55 * min(1.0, max(0.0, el / 3.0))
        k.update(moon_el=el, moon=A['moon'] * m, mn_gain=A['mn_gain'] * m, moon_col=tuple(a * m + b * (1 - m) for a, b in zip(A['moon_col'], (1.0, 0.72, 0.46))), sk_floor=tuple(_mix(a, b, t, 'sk_floor') for a, b in zip(A['sk_floor'], B['sk_floor'])), glow=tuple(_mix(a, b, t, 'glow') for a, b in zip(A['glow'], B['glow'])),
                 village=30.0 - 28.0 * t, st_gain=0.55, amb=1.4 + 4.2 * t, spk=0.0, st_lst=A['st_lst'] + hours * t); f = f0 + (f1 - f0) * t; _apply(scene, camera, k, f, 'LINEAR' if i < n else 'CONSTANT')
    st, tr = _obj(scene, 'hill_stars'), _obj(scene, 'hill_star_trails'); st.hide_render = True; tr.hide_render = False
    for f in [f0 + (f1 - f0) * i / n for i in range(n + 1)]: _key(st, 'hide_render', f); _key(tr, 'hide_render', f)
    set_input(tr, 'Trails', 'From hour', A['st_lst'], f0); set_input(tr, 'Trails', 'Pixel', scene['px_ang'], f0)
    set_input(tr, 'Trails', 'To hour', A['st_lst'] + 0.02, f0, 'LINEAR'); set_input(tr, 'Trails', 'To hour', A['st_lst'] + hours, f1, 'LINEAR')
def snowfall(scene, camera, amount, f0=None, f1=None):
    """light snow about the camera; amount 0..1 at f0 (and at f1), linear between calls"""
    install(scene); ob = _obj(scene, 'snowfall'); set_input(ob, 'Snowfall', 'Camera', camera); ob.hide_render = False
    for f in ([None] if f0 is None else [f0] if f1 is None else [f0, f1]): set_input(ob, 'Snowfall', 'Amount', float(amount), f, 'LINEAR')
def freeze_prints(scene, frame):
    """for a shot in which nobody takes a step: the pressed snow as it lies at `frame`, a still mesh that costs nothing (set_prints brings it back to life)"""
    sn = _obj(scene, 'snow_path'); scene.frame_set(frame); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(sn.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.name = 'snow_path_frozen'; sn.data = me; md = sn.modifiers['SnowPrints']; md.show_render = md.show_viewport = False
SET = ('hill_snow', 'hill_valley', 'hill_woods', 'hill_trees', 'hill_shed', 'hill_wall', 'hill_herm', 'hill_grass', 'hill_air')   # still: link these
OWN = ('hill_path', 'hill_door')                                               # what a shot changes (the snow the walk presses, the door): always the shot's own copy
def load(scene, link=True, skip=()):
    """every part of the set, linked (light on the shot's file) or appended, and its light"""
    here = [k.name for k in scene.collection.children]; got = []
    for names, ln in ((SET, link), (OWN, False)):
        want = [c for c in names if c not in skip and c not in here]
        with bpy.data.libraries.load(BLEND, link=ln) as (a, b): b.collections = [c for c in a.collections if c in want]
        got += b.collections
    for c in got: scene.collection.children.link(c)
    install(scene)
    if 'hill_door' in [c.name for c in got]: _hang(scene)
    if 'hill_path' in [c.name for c in got]: set_prints(scene, [])                 # unbroken snow until a walk is given
    return got
def _hang(scene):
    """the door stands on its own hinges in the shot: a parent that is not in the scene is never evaluated, and the door would land at the origin"""
    d = _obj(scene, 'shed_door'); p = d.parent
    if p is not None: m = p.matrix_basis @ d.matrix_parent_inverse @ d.matrix_basis; d.parent = None; d.rotation_mode = 'XYZ'; d.matrix_basis = m
    if 'shut' not in d: d['shut'] = float(d.rotation_euler.z)
    return d
def door(scene, angle, frame=None, interp='BEZIER'):
    """0 shut, about 1.9 wide open, outward; the room's lamp spills through it"""
    d = _hang(scene); d.rotation_euler.z = d['shut'] - angle
    if frame is not None: d.keyframe_insert('rotation_euler', index=2, frame=frame); [setattr(k, 'interpolation', interp) for k in _curve(d, 'rotation_euler', 2).keyframe_points if abs(k.co.x - frame) < 0.01]
    return d
def _curve(idb, path, index=0):
    for l in idb.animation_data.action.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    if fc.data_path == path and fc.array_index == index: return fc
def set_prints(scene, steps, detail=1):
    """the walk: steps = [(x, y, z, yaw, side, frame), ...]; yaw = the walker's rotation_euler.z (0 faces -Y), side +1 left, -1 right; a print appears when its frame comes.
    Only the snow about the steps stays live; the rest of the path becomes a still mesh. detail 2 for a close shot of a few prints."""
    import numpy as np
    sn, ob = _obj(scene, 'snow_path'), _obj(scene, 'prints'); full = bpy.data.meshes.get('snow_path_full')
    me = bpy.data.meshes.new('prints'); me.from_pydata([tuple(s[:3]) for s in steps], [], []); [me.attributes.new(n, 'FLOAT', 'POINT').data.foreach_set('value', [float(s[i]) for s in steps]) for n, i in (('yaw', 3), ('side', 4), ('frame', 5))]; ob.data = me
    if full is None: full = sn.data; full.name = 'snow_path_full'; full.use_fake_user = True
    n = len(full.vertices); V = np.empty(n * 3, np.float32); full.vertices.foreach_get('co', V); V = V.reshape(-1, 3); F = np.empty(len(full.loops), np.int32); full.loops.foreach_get('vertex_index', F); F = F.reshape(-1, 4); N = np.empty(n * 3, np.float32); full.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); A = {}
    for k in ('trod', 'dirt'): A[k] = np.empty(n, np.float32); full.attributes[k].data.foreach_get('value', A[k])
    P = np.array([s[:2] for s in steps], np.float32).reshape(-1, 2); d = np.full(n, 9.0, np.float32)
    for i in range(0, len(steps), 16): q = P[i:i + 16]; d = np.minimum(d, np.sqrt(((V[:, None, 0] - q[None, :, 0]) ** 2 + (V[:, None, 1] - q[None, :, 1]) ** 2)).min(1))
    fd = d[F].mean(1); out = []
    for name, keep, still in (('snow_path', fd < 0.345, False), ('snow_path_still', fd >= 0.305, True)):              # the two overlap by four cells; the live one dips under
        f = F[keep]; u = np.unique(f); m = np.full(n, -1, np.int32); m[u] = np.arange(len(u)); v = V[u].copy(); f = m[f]
        if not still: v[:, 2] -= np.clip((d[u] - 0.300) / 0.045, 0, 1) * 0.0018
        o = bpy.data.meshes.new(name); o.vertices.add(len(v)); o.vertices.foreach_set('co', v.ravel()); o.loops.add(f.size); o.loops.foreach_set('vertex_index', f.ravel()); o.polygons.add(len(f)); o.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); o.update(calc_edges=True); o.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
        for k, w in A.items(): o.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', w[u])
        for mt in full.materials: o.materials.append(mt)
        if still: o.normals_split_custom_set_from_vertices(N[u])
        out.append(o)
    sn.data = out[0]; st = _obj(scene, 'snow_path_still')
    if st is None: st = bpy.data.objects.new('snow_path_still', out[1]); (sn.users_collection[0] if sn.users_collection else scene.collection).objects.link(st)
    st.data = out[1]; set_input(sn, 'SnowPrints', 'Prints', ob); set_input(sn, 'SnowPrints', 'Detail', int(detail)); md = sn.modifiers['SnowPrints']; md.show_render = md.show_viewport = bool(steps); return ob
def film(scene, samples=32):
    """EEVEE as this set was lit for: ray tracing and Fast GI on, soft traced shadows, no bloom of its own"""
    r = scene.render; r.engine = 'BLENDER_EEVEE'; e = scene.eevee; e.taa_render_samples = samples; e.use_raytracing = True; e.ray_tracing_method = 'SCREEN'; o = e.ray_tracing_options; o.resolution_scale = '2'; o.trace_max_roughness = 0.35; o.screen_trace_quality = 0.4; o.use_denoise = True
    e.use_fast_gi = True; e.fast_gi_method = 'GLOBAL_ILLUMINATION'; e.fast_gi_resolution = '2'; e.fast_gi_ray_count = 2; e.fast_gi_step_count = 8; e.fast_gi_distance = 4.0; e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 8; e.shadow_resolution_scale = 1.0; e.shadow_pool_size = '1024'; r.use_persistent_data = True; r.filter_size = 1.5
    vs = scene.view_settings; vs.view_transform = 'AgX'; vs.look = 'AgX - Base Contrast'; vs.exposure = 0.0; vs.gamma = 1.0
