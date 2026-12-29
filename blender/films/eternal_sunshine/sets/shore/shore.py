"""THE SHORE: a winter beach with a small house, a sea that runs up the sand, a lighthouse, a place to write in the sand.    import shore
    shore.load(sc, parts=None)                    everything (or the named collections of PARTS) into the scene, night light, the sea running
    shore.night(sc) / white(sc) / morning(sc)     the light. With frames (f0, f1) it passes from what is there at f0 into the new one at f1
    shore.sea(sc, f0, f1, at=0)                   the sea of this shot: `at` = second of the 16 s loop at which it begins (it goes on for ever)
    shore.house(sc, f, there=True)                from frame f on the house stands there, or only the bare place it stood on
    shore.windows(sc, f, level)                   how bright the lamps in the house are (0..1), keyed; lamp by the door too
    shore.lamp(sc, [(f, degrees), ...])           turns the beam: 0 = straight at the house, + = to the left as seen from the house (over the sea); shore.sweep(sc, f0, f1, a0, a1)
    shore.beam(sc, f, level)                      how strong the beam is, keyed;  shore.angle_to((x, y)) degrees for a place;  shore.aim(sc, (x, y, z), f) the axis exactly through it
    shore.write(sc, strokes, times)               strokes as in film/strokes.json; times = [(f0, f1), ...]: the groove opens behind the finger
    shore.wipe(sc, points, width, f0, f1)         the palm goes over it (points in the same metres as the strokes); WIPE_UL takes U and L away
    shore.clean(sc)                               untouched sand again
    shore.finger(strokes, times)(f)               -> where the tip of the finger is (world), between the strokes lifted;  shore.palm(points, f0, f1)(f)
    shore.sand(x, y) / shore.ground(x, y)         height of the sand / of the ground with its snow
    shore.plate(sc, path, light)                  the view to the north for the inside of the windows
    shore.lens(sc, f, place, yaw, level, size=2.4)  the great lens itself, near: its middle, how it is turned (0 = the bull's eye looks south), how it burns (0..1); fetched when first called
    shore.i_level(sc, f, k, level)                lamp k of the row in the still pool, 0 .. 23 from the house to the point (0..1), keyed;  shore.i_row(sc, f, level) all of them;  shore.mirror(sc, on) the pool mirrored exactly
    shore.mail(sc, n=4200, seed=7)                the beach covered with letters, from the door down into the pool; n of them (0 = none, at most 9000; the first 5200 lie thickest before the house); seed is not used, they always lie the same
    shore.footprints(sc, there=True)              the seven bare round places where the tower stood in the night
    shore.film(sc, samples=32)                    EEVEE as the set was lit for
Everything that a light state changes is a custom property of the scene (sh_...) or a lamp; all of it can be keyed by hand."""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); BLEND = os.path.join(HERE, 'shore.blend'); sys.path.insert(0, os.path.join(HERE, 'build')); import ground as G
PARTS = ('ground', 'word', 'grass', 'rocks', 'posts', 'wrack', 'house', 'doorstep', 'house_gone', 'lighthouse', 'beam', 'sky_lamps', 'i_row', 'round_things'); STILL = ('grass', 'rocks', 'posts', 'wrack', 'lighthouse', 'doorstep'); PLACE = ('ground', 'word', 'house', 'lighthouse', 'beam', 'sky_lamps')      # only with one of PLACE does load() bring the world and set night light; a single thing (the lens, the letters) leaves both as they are
WORD = G.WORD; FPS = 24.0
# sh_hz haze: its light and its length (m); sh_low the breath over the cold water; sh_dry how far the sand above the last water has dried; sh_night / sh_day how bright each sky; sh_mistsky how much the haze covers the sky; sh_sea the body of the water; sh_win windows; sh_lamp lantern; sh_beam the visible beam; sh_mist its colour; then the lamps
LOOKS = dict(
 night=dict(sh_hz=(.0290, .0385, .0510), sh_hzl=640.0, sh_low=.0125, sh_dry=0.0, sh_night=3.2, sh_day=0.0, sh_dsat=.7, sh_dtint=(1, 1, 1), sh_mistsky=.34, sh_sea=(.0050, .0088, .0108), sh_win=1.0, sh_lamp=1.0, sh_beam=1.0, sh_mist=(.84, .93, 1.0), moon=.50, sun=0.0, light=1.0, side=1.0, row=1.0),
 white=dict(sh_hz=(1.05, 1.07, 1.08), sh_hzl=20.0, sh_low=0.0, sh_dry=0.0, sh_night=1.0, sh_day=0.0, sh_dsat=.7, sh_dtint=(1, 1, 1), sh_mistsky=40.0, sh_sea=(.30, .32, .33), sh_lamp=6.0, sh_beam=4.0, sh_mist=(.96, .98, 1.0), moon=.30, sun=0.0, light=5.0, side=0.0),
 morning=dict(sh_hz=(.46, .44, .45), sh_hzl=4200.0, sh_low=.0050, sh_dry=.72, sh_night=0.0, sh_day=.46, sh_dsat=.55, sh_dtint=(.96, 1.0, 1.05), sh_mistsky=.12, sh_sea=(.028, .050, .056), sh_win=0.0, sh_lamp=0.0, sh_beam=0.0, sh_mist=(1, 1, 1), moon=0.0, sun=3.0, light=0.0, side=0.0, row=0.0))
def _ob(sc, n): return sc.objects.get(n) or bpy.data.objects.get(n)
def _curves(idb):
    ad = idb.animation_data
    return [c for l in ad.action.layers for s in l.strips for b in s.channelbags for c in b.fcurves] if ad and ad.action else []
def _key(idb, path, f, interp='LINEAR', index=-1):
    idb.keyframe_insert(path, frame=f, index=index)
    for c in _curves(idb):
        if c.data_path == path and (index < 0 or c.array_index == index):
            for k in c.keyframe_points:
                if abs(k.co.x - f) < .01: k.interpolation = interp
def _set(sc, n, v, f=None, interp='LINEAR'):
    sc[n] = [float(c) for c in v] if isinstance(v, (tuple, list)) else float(v)
    if f is not None: _key(sc, '["%s"]' % n, f, interp)
def _socket(ob, mod, name): m = ob.modifiers[mod]; i = [t.identifier for t in m.node_group.interface.items_tree if t.item_type == 'SOCKET' and t.in_out == 'INPUT' and t.name == name][0]; return getattr(m.properties.inputs, i)
def load(sc, parts=None, link=True):
    """the set into the scene; what never changes stays linked"""
    want = [p for p in (parts or PARTS) if p not in [c.name.split('.')[0] for c in sc.collection.children]]; place = any(p in PLACE for p in (parts or PARTS))
    for ln in (True, False):
        names = [p for p in want if (p in STILL and link) == ln]
        if not names: continue
        with bpy.data.libraries.load(BLEND, link=ln, relative=True) as (a, b):
            b.collections = [n for n in names if n in a.collections]; [print('NOTE shore.blend has no', n) for n in names if n not in a.collections]
            if place and not ln and 'shore_world' not in bpy.data.worlds: b.worlds = ['shore_world']
        for c in b.collections: sc.collection.children.link(c)
    if not place: return want
    if bpy.data.worlds.get('shore_world'): sc.world = bpy.data.worlds['shore_world']
    for f in (1, 2401): _set(sc, 'sh_t', f / FPS, f)
    for c in _curves(sc):
        if c.data_path == '["sh_t"]': c.extrapolation = 'LINEAR'
    vs = sc.view_settings; vs.view_transform = 'AgX'; vs.look = 'AgX - Medium High Contrast'; vs.exposure = 0.0; vs.gamma = 1.0
    if 'house_gone' in (parts or PARTS): house(sc, None, True)
    night(sc); return want
def _now(idb, path, f, value):
    """what an animated value is at a frame (what stands there now if nothing is keyed)"""
    C = sorted((c for c in _curves(idb) if c.data_path == path), key=lambda c: c.array_index); v = [c.evaluate(f) for c in C]
    return value if not v else v[0] if len(v) == 1 else tuple(v)
def _light(sc, k, f=None, interp='LINEAR'):
    for n, v in k.items():
        if n.startswith('sh_'): _set(sc, n, v, f, interp)
    for n, p in (('shore_moon', 'moon'), ('shore_sun', 'sun'), ('beam_light', 'light'), ('shore_side', 'side')):
        o = _ob(sc, n)
        if o is None or p not in k: continue
        o.data.energy = k[p] * (o['full'] if p in ('light', 'side') else 1.0)
        if f is None: o.hide_render = o.data.energy <= 1e-6
        else:
            _key(o.data, 'energy', f, interp)
            if o.data.energy > 1e-6: o.hide_render = False
    o = _ob(sc, 'lamp_spill')
    if o: o.data.energy = o['full'] * k['sh_lamp'] + 1e-6
    if o and f is not None: _key(o.data, 'energy', f, interp)
    if 'row' in k: i_row(sc, f, k['row'], interp)
    for n in ('house_window_light_0', 'house_window_light_1', 'house_porch_light') if 'sh_win' in k else ():
        o = _ob(sc, n)
        if o: o.data.energy = o['full'] * k['sh_win'] + 1e-6
        if o and f is not None: _key(o.data, 'energy', f, interp)
def _state(sc, name, f0=None, f1=None, **change):
    k = dict(LOOKS[name]); k.update(change)
    if f0 is not None and f1 is not None:                                                        # from whatever stands there at f0
        old = {n: _now(sc, '["%s"]' % n, f0, tuple(sc[n]) if hasattr(sc[n], '__len__') else sc[n]) for n in k if n.startswith('sh_') and n in sc}
        for n, p in (('shore_moon', 'moon'), ('shore_sun', 'sun'), ('beam_light', 'light'), ('shore_side', 'side')):
            o = _ob(sc, n)
            if o: old[p] = _now(o.data, 'energy', f0, o.data.energy) / (o['full'] if p in ('light', 'side') else 1.0)
        _light(sc, old, f0); _light(sc, k, f1)
        if 'row' in k: [_i(sc, q, f0, _now(_ob(sc, 'i_globe_%02d' % q), '["level"]', f0, 1.0)) for q in range(31) if _ob(sc, 'i_globe_%02d' % q)]
    else: _light(sc, k, f0)
    return k
def night(sc, f0=None, f1=None, **change): return _state(sc, 'night', f0, f1, **change)
def white(sc, f0=None, f1=None, at=None, **change):
    """the beam has stopped and stands full on whoever looks (`at`, else the camera): everything pales"""
    k = _state(sc, 'white', f0, f1, **change); at = at if at is not None else tuple(sc.camera.matrix_world.translation) if sc.camera else None
    if at is not None:
        if f1 is not None:                                                                       # it stays where it is until f0, then comes to rest
            for n in ('lamp_turn', 'beam_mist'): o = _ob(sc, n); o.rotation_euler = _now(o, 'rotation_euler', f0, tuple(o.rotation_euler)); _key(o, 'rotation_euler', f0, 'LINEAR')
        aim(sc, at, f1)
    return k
def morning(sc, f0=None, f1=None, **change): return _state(sc, 'morning', f0, f1, **change)
def sea(sc, f0=1, f1=None, at=0.0): o = _ob(sc, 'shore'); _socket(o, 'Water', 'Start').value = float(f0 - at * FPS); o.update_tag()
def house(sc, f=None, there=True):
    for n, on in (('house', there), ('house_gone', not there)):
        c = sc.collection.children.get(n)
        for o in (c.objects if c else []):
            o.hide_render = o.hide_viewport = not on
            if f is not None: _key(o, 'hide_render', f, 'CONSTANT'); _key(o, 'hide_viewport', f, 'CONSTANT')
def mail(sc, n=4200, seed=None, f=None):
    """the letters that the sea has brought back: the first n of those that fell (they lie on each other in that order). The place where I write and kneel, the one where I sit (3.9, 1.35) and the round places are free of them"""
    if n: _need(sc, 'mail')
    o = _ob(sc, 'mail_letters')
    if o is None: return 0
    n = min(int(n), o['all']); _socket(o, 'Mail', 'Count').value = float(n); o.hide_render = o.hide_viewport = not n; o.update_tag()
    if f is not None: _key(o, 'hide_render', f, 'CONSTANT'); _key(o, 'hide_viewport', f, 'CONSTANT')
    return n
def footprints(sc, there=True, f=None):
    """seven bare round places in the snow, 4 m across, round the house and off to the sea; what grew or lay there is gone (f: from this frame on)"""
    if there: _need(sc, 'round_places')
    for n, on in (('round_things', not there), ('round_places', there)):
        c = next((c for c in sc.collection.children if c.name.split('.')[0] == n), None)
        for o in (c.objects if c else []):
            o.hide_render = o.hide_viewport = not on
            if f is not None: _key(o, 'hide_render', f, 'CONSTANT'); _key(o, 'hide_viewport', f, 'CONSTANT')
def windows(sc, f=None, level=1.0):
    _set(sc, 'sh_win', level, f)
    for n in ('house_window_light_0', 'house_window_light_1', 'house_porch_light'):
        o = _ob(sc, n)
        if o: o.data.energy = o['full'] * level + 1e-6; f is not None and _key(o.data, 'energy', f)
def lamp(sc, keys):
    o = _ob(sc, 'lamp_turn'); c = _ob(sc, 'beam_mist'); c.rotation_euler = (0, -c['lift'], 0)                          # the visible cone goes a little over our heads, its light comes down on the beach
    for f, a in keys: o.rotation_euler = (0, o['dip'], o['base'] - math.radians(a)); _key(o, 'rotation_euler', f, 'LINEAR'); _key(c, 'rotation_euler', f, 'LINEAR')
def sweep(sc, f0, f1, a0, a1): lamp(sc, [(f0, a0), (f1, a1)])
def angle_to(p):
    """degrees for lamp() that bring the beam to a place"""
    x, y = p[0] - G.LIGHT[0], p[1] - G.LIGHT[1]; a = math.degrees(math.atan2(-G.LIGHT[1], -G.LIGHT[0]) - math.atan2(y, x)); return (a + 180) % 360 - 180
def aim(sc, p, f=None):
    """the axis of the beam goes exactly through the place p"""
    o = _ob(sc, 'lamp_turn'); dip = math.atan2(G.LAMP_Z - p[2], math.hypot(p[0] - G.LIGHT[0], p[1] - G.LIGHT[1])); a = angle_to(p); o.rotation_euler = (0, dip, o['base'] - math.radians(a)); c = _ob(sc, 'beam_mist'); c.rotation_euler = (0, 0, 0)
    if f is None: o.animation_data_clear(); c.animation_data_clear()
    else: _key(o, 'rotation_euler', f, 'LINEAR'); _key(c, 'rotation_euler', f, 'LINEAR')
    return a
def beam(sc, f=None, level=1.0):
    _set(sc, 'sh_beam', level, f); o = _ob(sc, 'beam_light'); o.data.energy = o['full'] * level
    if f is not None: _key(o.data, 'energy', f)
# ---------------------------------------------------------------- the row of i
def _i(sc, k, f, level, interp='LINEAR'):
    for n in ('i_globe_%02d' % k, 'i_halo_%02d' % k):
        o = _ob(sc, n)
        if o is None: return
        o['level'] = float(level)
        if f is not None: _key(o, '["level"]', f, interp)
    o = _ob(sc, 'i_light_%02d' % k); o.data.energy = o['full'] * level + 1e-6
    if f is not None: _key(o.data, 'energy', f, interp)
def i_level(sc, f=None, k=0, level=1.0, interp='LINEAR'):
    """how bright lamp k of the row burns; 0 stands before the house, 23 far off toward the point; the seven that go on to the west of the house (24 .. 30) follow lamp 0"""
    _need(sc, 'i_row'); [_i(sc, q, f, level, interp) for q in ((0, *range(24, 31)) if k == 0 else (k,))]
def i_row(sc, f=None, level=1.0, interp='LINEAR'): [_i(sc, q, f, level, interp) for q in range(31)]
def mirror(sc, on=True, sand=False):
    """the pool drawn a second time from below, so that lamps outside the picture are mirrored too; sand: the wet sand before it as well (x -16 .. 24, y 13 .. 16.7)"""
    for n, v in (('pool_mirror', on), ('sand_mirror', on and sand)):
        o = _ob(sc, n)
        if o: o.hide_render = o.hide_viewport = not v
# ---------------------------------------------------------------- the great lens
def _need(sc, *names): L = [n for n in names if n not in [c.name.split('.')[0] for c in sc.collection.children]]; return load(sc, tuple(L)) if L else []
def lens(sc, f=None, place=(3.6, 16.4, 1.2), yaw=0.0, level=.5, size=2.4, look=None, light=None, halo=None, sky=0.0, ease='BEZIER', there=None):
    """the lens of the lighthouse stands (its middle, the lamp, at `place`; its foot 1.467 / 2.4 of its size below) and looks: yaw in degrees, 0 = to the south (-y), + = toward the east; level 0..1: .15 = every prism, a glow behind; 1 = a white sun.
    look: a place (x, y, z) its bright pupil turns to, as an eye does. Who stands exactly there (give it the camera's place) sees the pupil in the middle of the glass; without `look` it is where the ray that comes straight out meets the eye, lower for whoever stands lower;
    there=False: from frame f on it is not in the picture, True: it is (for a camera that rises and would see it from above);
    size: height of the glass (m); light: how strongly it lights what is round it (else as `level`); halo: how far its glow reaches in the damp air (m; else 1.3 close to the house, 4 on the beach); sky: how bright the day behind it is, for a room without the shore's sky (white room about .8)"""
    _need(sc, 'lens'); r = _ob(sc, 'lens'); k = size / 2.4; near = abs(place[0]) < 6.5 and 2.0 < place[1] < 5.0; halo = halo if halo is not None else 1.30 * k if near else 4.0; li = level if light is None else light
    r.location = place; r.rotation_mode = 'XYZ'; r.rotation_euler = (0, 0, math.radians(yaw)); r.scale = (k, k, k); ha = _ob(sc, 'lens_halo'); ha.scale = [halo / k] * 3; keys = [(r, 'location'), (r, 'rotation_euler'), (r, 'scale'), (ha, 'scale')]
    g = Vector((0, 0, 0))
    if look is not None: v = (Vector(look) - Vector(place)) / k; v.rotate(Matrix.Rotation(-math.radians(yaw), 3, 'Z')); g = Vector((v.x, 0, v.z)) * (-.80 / max(abs(v.y), .8)); g = g * min(1.0, .42 / max(g.length, 1e-6))
    for n in ('lens_glass', 'lens_flame', 'lens_halo'): o = _ob(sc, n); o['level'] = float(level); o['amb'] = float(sky); o['gaze'] = list(g); keys += [(o, '["level"]'), (o, '["amb"]'), (o, '["gaze"]')]
    o = _ob(sc, 'lens_flame'); o.location = g; keys.append((o, 'location'))
    for n, p in (('lens_beam', 1.5), ('lens_core', 1.0), ('lens_inner', .7)): o = _ob(sc, n); o.data.energy = o['full'] * max(li, 0) ** p * k * k + 1e-6; keys.append((o.data, 'energy'))
    if f is not None: [_key(o, p, f, ease) for o, p in keys]
    if there is not None:
        for o in [c for c in sc.collection.children if c.name.split('.')[0] == 'lens'][0].objects:
            if o.type == 'EMPTY': continue
            o.hide_render = o.hide_viewport = not there
            if f is not None: _key(o, 'hide_render', f, 'CONSTANT'); _key(o, 'hide_viewport', f, 'CONSTANT')
    return r
# ---------------------------------------------------------------- the sand
def sand(x, y): return float(G.land(x, y))
def ground(x, y): return float(G.ground(x, y))
DEPTH = .0140; HALF = .0150                                                                     # a finger: how deep, half how wide
WIPE_UL = [(1.98, .345), (1.80, .372), (1.60, .385), (1.42, .390), (1.285, .375), (1.268, .280), (1.34, .222), (1.52, .205), (1.72, .195), (1.90, .185), (1.975, .150), (1.93, .100), (1.78, .072), (1.58, .062), (1.42, .060), (1.315, .064)]     # three passes of the hand, .26 wide: over the heads of U and L, back through their middle, over their feet to the left
def _pace(t): t = np.clip(t, 0, 1); return .55 * t + .45 * t * t * (3 - 2 * t)                    # a stroke starts and ends a little slower
def _along(P): P = np.asarray(P, float); d = np.hypot(*np.diff(P, axis=0).T); s = np.concatenate([[0], np.cumsum(d)]); return P, s
def _arrive(P, f0, f1, step=.0012):
    """the way in fine steps: places, direction, the frame at which each is reached"""
    P, s = _along(P); q = np.linspace(0, s[-1], max(3, int(s[-1] / step))); X = np.stack([np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])], 1); D = np.gradient(X, axis=0); D /= np.linalg.norm(D, axis=1)[:, None] + 1e-12
    t = np.linspace(0, 1, 400); return X, D, f0 + (f1 - f0) * np.interp(q / s[-1], _pace(t), t), q / s[-1]
class _Patch:
    def __init__(s, ob):
        s.ob = ob; s.nx, s.ny = ob['nx'], ob['ny']; p = G.PATCH; s.x = np.linspace(p[0], p[0] + p[2], s.nx); s.y = np.linspace(p[1], p[1] + p[3], s.ny); s.X, s.Y = np.meshgrid(s.x, s.y); s.dx = s.x[1] - s.x[0]; s.H = np.zeros((s.ny, s.nx), np.float32); s.log = []; s.wetness = 0
        s.n1 = G.fbm(s.X / .011, s.Y / .011, 801, 3); s.n2 = G.fbm(s.X / .045, s.Y / .045, 811, 3); s.n3 = G.noise(s.X / .0058, s.Y / .0058, 821); s.cr = np.clip((G.noise(s.X / .0085, s.Y / .0085, 831) - .30) / .5, 0, 1)
    def near(s, X, T, reach):
        """for every place of the sand: how far the way is, where along it, when it was there"""
        d = np.full(s.H.shape, 9.0, np.float32); k = np.zeros(s.H.shape, np.int32); r = int(reach / s.dx) + 1; w = (X + np.array(WORD) - (s.x[0], s.y[0])) / s.dx
        for i in range(0, len(X), max(1, int(.0024 / .0012))):
            a, b = int(round(w[i, 0])), int(round(w[i, 1])); x0, x1, y0, y1 = max(a - r, 0), min(a + r + 1, s.nx), max(b - r, 0), min(b + r + 1, s.ny)
            if x0 >= x1 or y0 >= y1: continue
            q = (np.arange(x0, x1)[None] - w[i, 0]) ** 2 + (np.arange(y0, y1)[:, None] - w[i, 1]) ** 2; q = np.sqrt(q) * s.dx; m = q < d[y0:y1, x0:x1]; d[y0:y1, x0:x1][m] = q[m]; k[y0:y1, x0:x1][m] = i
        return d, k
    def put(s, new, t, mask): mask = mask & (np.abs(new - s.H) > 1.5e-5); s.log.append((mask, t, new)); s.H = np.where(mask, new, s.H)
    def stroke(s, P, f0, f1, seed=0):
        X, D, T, q = _arrive(P, f0, f1); d, k = s.near(X, T, .06); m = d < .056; wob = 1 + .16 * s.n2; half = HALF * wob; dep = DEPTH * (1 + .14 * G.noise(q[k] * 9.0, 0 * d + seed, 841)) * (1 - .25 * G.ss(.06, .0, q[k])); u = d / half
        g = -dep * np.clip(1 - u ** 2.4, 0, 1) ** .9 + .0008 * s.n1 * (u < 1) + .0005 * np.sin(u * 9) * (u < .9); rim = np.exp(-((d - half - .0078) / .0070) ** 2) * (.0046 * (.80 + .9 * s.n2) + .0036 * s.cr) + .0014 * s.cr * np.exp(-((d - half - .019) / .012) ** 2)
        e = X[-1] + D[-1] * .018 + np.array(WORD); h = np.hypot(s.X - e[0], s.Y - e[1]); rim = np.where(u > 1, rim, 0) + (u > .8) * np.exp(-(h / .0135) ** 2) * (.0060 + .004 * s.cr); fall = np.clip(1 + s.H / .006, .15, 1)
        new = np.where(u < 1, np.minimum(s.H, g), np.maximum(s.H, 0) * .35 * (d < .026) + np.where(d < .026, np.minimum(s.H, 0), s.H) + rim * fall); s.put(new.astype(np.float32), (T[k] + G.ss(.8, 2.2, u) * .8 - 1.0).astype(np.float32), m)
    def wipe(s, P, width, f0, f1):
        """the flat of a hand: what stood is pressed and carried along, the letters stay as a breath. Every pass of the hand (to the left, back, to the left) takes its whole width with it"""
        X0, D0, T0, q0 = _arrive(P, f0, f1, .002); half = width / 2; w = np.array(WORD); g = np.sign(np.convolve(np.pad(D0[:, 0], 12, 'edge'), np.ones(25) / 25, 'valid')); cut = [0] + [int(i) + 1 for i in np.flatnonzero(np.diff(g) != 0)] + [len(X0)]; cut = [cut[0]] + [c for c, n in zip(cut[1:-1], cut[2:]) if c > 20 and n - c > 20] + [cut[-1]]; far = int(np.argmax(X0[:, 0]))
        for j, (a, b) in enumerate(zip(cut, cut[1:])): s._pass(X0[a:b], D0[a:b], T0[a:b], q0[a:b], half, w, X0[far] if a <= far < b else None, q0[far], b == len(X0))
    def _pass(s, X, D, T, q, half, w, turn, qt, last):
        end, de = X[-1], D[-1]
        if last: more = np.arange(.002, .031, .002); X = np.concatenate([X, end + de * more[:, None]]); D = np.concatenate([D, np.repeat(de[None], len(more), 0)]); T = np.concatenate([T, np.full(len(more), T[-1])]); q = np.concatenate([q, np.full(len(more), q[-1])])        # the front of the hand is straight, not round
        d, k = s.near(X, T, half + .07); m = d < half + .060; side = (s.X - w[0] - X[k][..., 0]) * -D[k][..., 1] + (s.Y - w[1] - X[k][..., 1]) * D[k][..., 0]; u = d / (half * (1 + .09 * G.noise(q[k] * 11.0, 0 * d + 3.0, 843) + .07 * s.n2)); H = s.H; B = H.copy()
        for _ in range(9): B = (np.roll(B, 2, 0) + np.roll(B, -2, 0) + np.roll(B, 2, 1) + np.roll(B, -2, 1)) / 4
        tr = side / half; fing = np.zeros_like(tr); heap = 0.0
        for c, a in ((-.62, .8), (-.22, 1.0), (.18, 1.0), (.56, .85)): fing = fing + a * np.exp(-((tr - c + .03 * np.sin(q[k] * 14 + c * 9)) / .115) ** 2)                                  # four fingers trail through it
        ends = G.ss(.70, .97, q[k]); body = -.0028 - .0007 * (1 - np.clip(u, 0, 1) ** 2) - fing * (.00016 + .0011 * ends ** 3) + .0004 * s.n2 + .00015 * s.n1; new = body + .055 * B; edge = np.exp(-((u - 1.05) / .17) ** 2) * np.clip(.0003 + .0022 * s.n2 + .0009 * s.cr * (s.n2 > -.1), 0, None)
        if turn is not None: hp = turn + np.array([half * .96, 0]) + w; heap = np.exp(-((s.X - hp[0]) / (.020 + .012 * s.n2)) ** 2 - ((s.Y - hp[1]) / (half * .75)) ** 4) * np.clip(.0022 + .009 * s.n2 + .0035 * s.cr, 0, None) * (np.abs(q[k] - qt) < .16)       # what the hand pushed before it lies low and broken where it turned, far from the word
        for c, a in ((-.62, .8), (-.22, 1.0), (.18, 1.0), (.56, .85)) if last else (): z = end + de * (half * .20 + .045 * a) + np.array([-de[1], de[0]]) * c * half + w; h = np.hypot(s.X - z[0], s.Y - z[1]); new = new - .0022 * np.exp(-(h / .010) ** 2)
        M = H
        for _ in range(10): M = np.minimum.reduce([M, np.roll(M, 1, 0), np.roll(M, -1, 0), np.roll(M, 1, 1), np.roll(M, -1, 1)])
        deep = G.ss(-.0050, -.0080, M)
        for _ in range(8): deep = (np.roll(deep, 1, 0) + np.roll(deep, -1, 0) + np.roll(deep, 1, 1) + np.roll(deep, -1, 1)) / 4
        mix = G.ss(1.06, .60, u) * (1 - deep) + G.ss(1.10, .90, u) * deep; done = G.ss(-.0010, -.0022, B);        # a groove under the edge of the hand falls in
        new = new * mix + (np.where(H > 0, H * (1 - .5 * G.ss(1.35, 1.05, u)), H) + edge * (1 - .85 * done)) * (1 - mix) + heap; s.put(new.astype(np.float32), (T[k] - 1.5).astype(np.float32), m)
    def store(s, ev=8):
        n = s.nx * s.ny; T = np.full((ev, n), 1e7, np.float32); Hh = np.zeros((ev, n), np.float32); c = np.zeros(n, np.int32)
        for mask, t, new in s.log: i = np.flatnonzero(mask.ravel()); k = np.minimum(c[i], ev - 1); T[k, i] = t.ravel()[i]; Hh[k, i] = new.ravel()[i]; c[i] += 1
        for k in range(ev):
            for a, v in (('t%d' % k, T[k]), ('h%d' % k, Hh[k])): s.ob.data.attributes[a].data.foreach_set('value', v)
        s.ob.data.update(); return int(c.max())
_KEPT = {}
def _replay(sc):
    """the whole history of the sand, from the list kept on the object; what this session has already worked out is not done twice"""
    ob = _ob(sc, 'sand_word'); E = json.loads(ob.get('events', '[]')); done, p = _KEPT.get(ob.name_full, ([], None))
    if p is None or p.ob != ob or E[:len(done)] != done: done = []; q = _Patch(ob) if p is None else p; q.ob = ob; q.H = np.zeros_like(q.H); q.log = []; p = q
    for e in E[len(done):]:
        if e[0] == 'stroke': p.stroke(e[1], e[2], e[3], e[4])
        else: p.wipe(e[1], e[2], e[3], e[4])
    _KEPT[ob.name_full] = (E, p); return p.store()
def _strokes(S): return [s['points'] if isinstance(s, dict) else s for s in S]
def write(sc, strokes, times):
    ob = _ob(sc, 'sand_word'); E = json.loads(ob.get('events', '[]')); E += [['stroke', [list(map(float, q)) for q in P], float(a), float(b), len(E) + i] for i, (P, (a, b)) in enumerate(zip(_strokes(strokes), times))]; ob['events'] = json.dumps(E); return _replay(sc)
def wipe(sc, points, width, f0, f1): ob = _ob(sc, 'sand_word'); E = json.loads(ob.get('events', '[]')); E.append(['wipe', [list(map(float, q)) for q in points], float(width), float(f0), float(f1)]); ob['events'] = json.dumps(E); return _replay(sc)
def clean(sc): ob = _ob(sc, 'sand_word'); ob['events'] = '[]'; return _replay(sc)
def times(strokes, f0, speed=.30, lift=5.0):
    """times for a hand of `speed` metres a second, `lift` frames between strokes (more to the next letter)"""
    out = []; f = float(f0); last = None
    for s in strokes: P, q = _along(s['points'] if isinstance(s, dict) else s); L = s.get('i') if isinstance(s, dict) else 0; f += 0 if last is None else lift * (1.9 if L != last else 1.0); d = max(6.0, q[-1] / speed * FPS); d = float(d); out.append((round(float(f), 2), round(float(f) + d, 2))); f += d; last = L
    return out
def finger(strokes, times):
    S = [_along(P) for P in _strokes(strokes)]; T = list(times)
    def at(i, f): P, s = S[i]; a, b = T[i]; q = float(_pace((f - a) / max(1e-6, b - a))) * s[-1]; return np.array([np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])]) + WORD
    def place(f):
        for i, (a, b) in enumerate(T):
            if f < a:
                p1 = at(i, a)
                if i == 0: h = min(1.0, (a - f) / 14.0); p = p1; z = .10 * h * h * (3 - 2 * h)
                else: b0 = T[i - 1][1]; t = (f - b0) / max(1e-6, a - b0); e = t * t * (3 - 2 * t); p0 = at(i - 1, b0); p = p0 + (p1 - p0) * e; z = (.022 + .09 * float(np.hypot(*(p1 - p0)))) * math.sin(math.pi * t)
                break
            if f <= b: p = at(i, f); z = 0.0; break
        else: p = at(len(T) - 1, T[-1][1]); h = min(1.0, (f - T[-1][1]) / 14.0); z = .10 * h * h * (3 - 2 * h)
        return Vector((p[0], p[1], sand(p[0], p[1]) - DEPTH * (z < .006) * (1 - z / .006) + z))
    return place
def palm(points, f0, f1):
    P, s = _along(points)
    def place(f): q = float(_pace((f - f0) / max(1e-6, f1 - f0))) * s[-1]; x, y = np.interp(q, s, P[:, 0]) + WORD[0], np.interp(q, s, P[:, 1]) + WORD[1]; return Vector((x, y, sand(x, y) - .0030))
    return place
# ---------------------------------------------------------------- pictures
def film(sc, samples=32, res=(1920, 1080)):
    r = sc.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y = res; r.resolution_percentage = 100; r.fps = 24; e = sc.eevee; e.taa_render_samples = samples; e.use_raytracing = True; e.ray_tracing_method = 'SCREEN'; o = e.ray_tracing_options; o.resolution_scale = '2'; o.trace_max_roughness = .30; o.screen_trace_quality = .35; o.use_denoise = True
    e.use_fast_gi = True; e.fast_gi_method = 'GLOBAL_ILLUMINATION'; e.fast_gi_resolution = '2'; e.fast_gi_ray_count = 2; e.fast_gi_step_count = 8; e.fast_gi_distance = 3.0; e.use_shadows = True; e.shadow_ray_count = 1; e.shadow_step_count = 6; e.shadow_pool_size = '1024'; e.shadow_resolution_scale = 1.0; r.use_persistent_data = True; r.filter_size = 1.5
    vs = sc.view_settings; vs.view_transform = 'AgX'; vs.look = 'AgX - Medium High Contrast'; vs.exposure = 0.0; vs.gamma = 1.0
def camera(sc, pos, at, lens=35.0, fstop=None, focus=None, name='shore_cam'):
    c = bpy.data.objects.get(name) or bpy.data.objects.new(name, bpy.data.cameras.new(name)); name in sc.collection.objects or sc.collection.objects.link(c); c.data.lens = lens; c.data.sensor_width = 36; c.data.clip_start = .04; c.data.clip_end = 20000; c.location = pos; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = (Vector(at) - Vector(pos)).to_track_quat('-Z', 'Y'); c.data.dof.use_dof = bool(fstop)
    if fstop: c.data.dof.aperture_fstop = fstop; c.data.dof.focus_distance = focus or (Vector(at) - Vector(pos)).length
    sc.camera = c; return c
def plate(sc, path, light='night', res=(4096, 2048), f=1):
    """what lies outside the north windows, seen from inside the house, without the house"""
    old = sc.camera, sc.render.resolution_x, sc.render.resolution_y; c = camera(sc, (0, 1.0, 1.4), (0, 100, 1.4), name='shore_plate_cam'); c.data.lens = 18 / math.tan(math.radians(50)); (morning if light == 'morning' else night)(sc); house(sc, None, False); H = [o for n in ('house_gone',) for o in sc.collection.children[n].objects]; [setattr(o, 'hide_render', True) for o in H]
    sc.render.resolution_x, sc.render.resolution_y = res; sc.frame_set(f); im = sc.render.image_settings; im.file_format = 'JPEG' if path.lower().endswith('jpg') else 'PNG' if path.lower().endswith('png') else 'OPEN_EXR'; sc.render.filepath = path; bpy.ops.render.render(write_still=True); house(sc, None, True); sc.camera, sc.render.resolution_x, sc.render.resolution_y = old
