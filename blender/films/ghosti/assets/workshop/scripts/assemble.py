"""assemble.py: every part appended into one file, its light, probes, cameras and air. -> workshop.blend
    run_blender.sh assemble.py [--nobake] [--shoot cam:STATE[,cam:STATE...]] [--res 1920x1080] [--samples 48] [--out looks] [--probe-samples 512]"""
import math
import os
import re
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import workshop_state as ST  # noqa: E402
from drift import snowfall  # noqa: E402
from eidoblend.look import lighting as L  # noqa: E402
from eidoblend.look import render_settings as RS  # noqa: E402

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(k, d=None):
    return ARG[ARG.index(k) + 1] if k in ARG else d


ORDER = ['shell', 'bench', 'on_bench', 'books', 'printer', 'stove', 'tools', 'lamp', 'props', 'outside']
CAMS = {'cam_wake': ((0.1, -1.7, 1.35), (-0.3, 1.0, 1.55), 50), 'cam_desk': ((-0.3, -0.45, 1.75), (-0.3, 0.32, 0.86), 50),
        'cam_shelf': ((-1.75, -0.55, 1.44), (-2.45, -0.55, 1.42), 50), 'cam_gap_I': ((-1.75, 0.1, 1.435), (-2.45, 0.1, 1.42), 100),
        'cam_plane': ((-0.4, -1.75, 1.15), (-0.32, 0.35, 1.02), 40), 'cam_plank': ((1.35, 0.12, 0.985), (-0.3, 0.30, 0.88), 85),
        'cam_wall': ((0.9, -0.9, 1.5), (2.7, -0.34, 1.50), 35), 'cam_leave': ((-1.9, 1.3, 1.5), (1.7, -2.1, 1.02), 28),
        'cam_x_wide': ((2.2, -1.75, 1.62), (-0.9, 0.7, 1.05), 24), 'cam_x_ne': ((-0.9, -1.5, 1.55), (1.9, 1.5, 0.95), 28),
        'cam_x_stove': ((1.25, 0.25, 1.05), (1.75, 1.62, 0.55), 40), 'cam_x_case': ((1.30, 0.35, 1.45), (2.45, 1.10, 0.86), 35),
        'cam_c_letter': ((-0.10, -0.12, 1.27), (-0.080, 0.292, 0.865), 85), 'cam_c_book': ((-0.44, -0.10, 1.38), (-0.450, 0.365, 0.880), 60),
        'cam_c_news': ((0.30, -0.10, 1.36), (0.345, 0.410, 0.870), 55), 'cam_c_pencil': ((0.085, -0.085, 1.02), (0.055, 0.212, 0.864), 100),
        'cam_c_mug': ((-0.80, 0.060, 1.12), (-1.085, 0.575, 0.965), 70), 'cam_c_window': ((-0.62, 0.95, 1.38), (-0.66, 2.2, 1.24), 60)}


def append(name):
    p = os.path.join(K.PARTS, name + '.blend')
    if not os.path.exists(p):
        K.log('no part', name)
        return
    with bpy.data.libraries.load(p, link=False) as (src, dst):
        dst.collections = list(src.collections)
        dst.objects = []
    kids = {ch.name for c in dst.collections if c for ch in c.children}
    root = K.coll('workshop')
    for c in dst.collections:
        if c is None or c.name in kids:
            continue
        base = c.name.split('.')[0]
        have = root.children.get(base)
        if have and have is not c:
            for o in list(c.objects):
                have.objects.link(o)
            for ch in list(c.children):
                have.children.link(ch)
        elif c.name not in root.children:
            root.children.link(c)
    K.log('appended', name, [c.name for c in dst.collections if c])


def dedupe():
    """every part brings its own copy of the shared pictures and materials: keep one of each"""
    seen, n = {}, 0
    for im in list(bpy.data.images):
        if im.source != 'FILE' or im.packed_file:
            continue
        k = (os.path.normcase(os.path.realpath(bpy.path.abspath(im.filepath))), im.colorspace_settings.name)
        if k in seen:
            im.user_remap(seen[k])
            bpy.data.images.remove(im)
            n += 1
        else:
            seen[k] = im
    m_ = 0
    for m in list(bpy.data.materials):
        b = re.sub(r'\.\d{3}$', '', m.name)
        o = bpy.data.materials.get(b)
        if b != m.name and o is not None and len(o.node_tree.nodes) == len(m.node_tree.nodes):
            m.user_remap(o)
            bpy.data.materials.remove(m)
            m_ += 1
    c = bpy.data.collections.get('fir_sources')
    if c is not None:
        for o in list(c.objects):
            bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)
    bpy.data.orphans_purge(do_recursive=True)
    K.log('one of each:', n, 'pictures and', m_, 'materials let go; left', len(bpy.data.images), 'pictures,', len(bpy.data.materials), 'materials')


def save(p):
    """saved with every picture's path relative to the file"""
    bpy.ops.wm.save_as_mainfile(filepath=p, compress=True, relative_remap=True)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=p, compress=True, relative_remap=False)
    bad = [im.name for im in bpy.data.images if im.source == 'FILE' and not im.packed_file and not im.filepath.startswith('//')]
    out = [im.name for im in bpy.data.images if im.source == 'FILE' and not im.packed_file and not os.path.realpath(bpy.path.abspath(im.filepath)).startswith(os.path.realpath(K.WS))]
    K.log('SAVED', os.path.basename(p), f'{os.path.getsize(p) / 1e6:.0f} MB', 'absolute paths:', bad or 'none', 'outside this folder:', out or 'none')


def full(o, w):
    o.data.energy = w
    o['full'] = float(w)
    return o


def leave_out(light, name, objects):
    """the light passes these objects by (light linking, travels with the light when it is appended)"""
    x = bpy.data.collections.new(name)
    for n in objects:
        if n in bpy.data.objects:
            x.objects.link(bpy.data.objects[n])
    light.light_linking.receiver_collection = x
    for lk in x.collection_objects:
        lk.light_linking.link_state = 'EXCLUDE'


def lights(sc):
    c = K.coll('lights', K.coll('workshop'))
    lamp = full(L.point(sc, 'lamp_light', (-0.3, 0.15, 1.852), 62.0, radius=0.020, kelvin_k=3200, collection=c), 62.0)
    lamp.data.use_shadow = True
    # the shade's inside is lit by its own glow, not by a light a hand's breadth from it
    leave_out(lamp, 'lamp_light_leaves_out', ('lamp_inside', 'sill_snow', 'bar_snow'))      # (lamplit, the sill's snow reads as sand)
    lamp.data.shadow_maximum_resolution = 0.00025                                             # a card's shadow, close, without steps
    moon = L.sun(sc, elevation_deg=21.5, azimuth_deg=-9, strength=0.55, kelvin_k=9500, angle_deg=0.6, name='moon', collection=c)
    moon.data.use_temperature = False
    moon.data.color = (0.42, 0.60, 1.0)
    full(moon, 0.55)
    w = L.area(sc, 'window_sky', (-0.4, 2.52, 1.62), (-0.35, 0.2, 0.85), 6.0, size=1.6, size_y=1.25, kelvin_k=12000, spread_deg=150, collection=c)
    w.data.use_temperature = False
    w.data.color = (0.30, 0.50, 1.0)
    full(w, 6.0)
    d = L.area(sc, 'door_sky', (1.75, -3.0, 1.45), (1.55, -1.0, 0.6), 9.0, size=1.6, size_y=1.9, kelvin_k=12000, spread_deg=150, collection=c)
    d.data.use_temperature = False
    d.data.color = (0.33, 0.53, 1.0)
    full(d, 9.0)
    e = full(L.point(sc, 'embers_light', (1.667, 1.541, 0.437), 5.0, radius=0.030, kelvin_k=1550, collection=c), 5.0)
    e.data.use_custom_distance = False
    leave_out(e, 'embers_light_leaves_out', ('stove_embers', 'stove_ashbed'))                # the coals show their own glow
    sh = full(L.spot(sc, 'shadow_light', (0.4, -0.3, 1.45), (2.7, -0.3, 1.50), 135.0, cone_deg=118, blend=0.35, radius=0.0045, kelvin_k=3100, collection=c), 135.0)
    sh.data.use_shadow = True
    s = full(L.spot(sc, 'shelf_key', (-1.05, -1.25, 1.92), (-2.45, 0.05, 1.38), 92.0, cone_deg=95, blend=0.9, radius=0.05, kelvin_k=3200, collection=c), 92.0)
    s.data.use_shadow = True
    # nothing outside shadows the sky lights' own windows
    return c


def world(sc):
    w = bpy.data.worlds.new('workshop_world')
    sc.world = w
    nt = w.node_tree or None
    if nt is None:
        w.use_nodes = True
        nt = w.node_tree
    bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (0.020, 0.040, 0.095, 1)
    bg.inputs[1].default_value = 0.55


def probes(sc):
    c = K.coll('probes', K.coll('workshop'))
    for n in ST.PROBES:
        p = L.add_room_probe(sc, n, (-2.7, -2.1, 0.0), (2.7, 2.1, 3.0), wall=0.16, spacing=0.25, samples=int(opt('--probe-samples', 512)), collection=c)
        p.data.clamp_indirect = 6.0
        p.data.intensity = {'probe_DARK': 1.5, 'probe_LAMP': 1.5, 'probe_SHADOW': 1.0}[n]
    s = L.add_sphere_probe(sc, 'room_reflections', (0.15, -0.62, 1.45), box=(6.0, 6.0, 3.6), collection=c)
    s.data.clip_start = 0.05


def air(sc):
    """the room's air: a breath of dust in it, enough for the lamp's light to have a body"""
    c = K.coll('air', K.coll('workshop'))
    me = bpy.data.meshes.new('air_haze')
    x, y = 2.68, 2.08
    prof = [(-y, 0.02), (y, 0.02), (y, 2.28), (0, 3.06), (-y, 2.28)]
    V = [(sx * x, a, b) for sx in (-1, 1) for a, b in prof]
    F = [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)]
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('air_haze', me)
    c.objects.link(o)
    K.fix_normals(o)
    M = K.Mat('wk.air')
    M.N.remove(M.bsdf)
    v = M.N.new('ShaderNodeVolumePrincipled')
    v.inputs['Color'].default_value = (0.95, 0.93, 0.90, 1)
    v.inputs['Anisotropy'].default_value = 0.35
    P = M.obj()
    n = M.noise(P, 1.4, 3.0)
    M.L.new(M.lin(n, 0.3, 0.7, 0.0022, 0.0060), v.inputs['Density'])
    v.inputs['Density Attribute'].default_value = ''
    M.L.new(v.outputs[0], M.out.inputs['Volume'])
    me.materials.append(M.mat)
    o.visible_shadow = False
    # motes: a few hundred specks that hang and turn in the lamp's light, lit by it like anything else
    D = K.Mat('wk.mote')
    dm = D.done(D.rgb((0.80, 0.74, 0.64)), 0.9)
    m = snowfall('dust_motes', (-1.9, -1.35, 0.92), (1.5, 1.45, 2.05), 520, 77, dm, c, speed=0.012, flake=0.00013, sway=0.035, wind=0.006, subdiv=1)
    m.hide_probe_volume = True
    return o


def standin(sc):
    """1.76 m of grey, where I will stand behind the bench"""
    c = K.coll('standins')
    import bmesh
    bm = bmesh.new()

    def ball(p, r, s=(1, 1, 1)):
        g = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
        for v in g['verts']:
            v.co = Vector((v.co.x * r * s[0] + p[0], v.co.y * r * s[1] + p[1], v.co.z * r * s[2] + p[2]))

    def limb(a, b, r0, r1, n=14):
        for i in range(n + 1):
            t = i / n
            ball(tuple(a[k] * (1 - t) + b[k] * t for k in range(3)), r0 * (1 - t) + r1 * t)
    ball((0, -0.01, 1.625), 0.135, (1, .60, 1))
    limb((0, 0, 1.38), (0, 0, 1.50), 0.055, 0.045, 6)
    ball((0, 0, 1.30), 0.165, (1.12, .62, .80)); ball((0, 0, 1.18), 0.150, (1.05, .64, 1)); ball((0, 0, 1.04), 0.130, (1, .68, 1)); ball((0, 0, 0.94), 0.150, (1.08, .70, .72))
    for s in (-1, 1):
        ball((s * .185, 0, 1.345), .058)
        limb((s * .195, 0, 1.335), (s * .245, .02, 1.10), .050, .041); limb((s * .245, .02, 1.10), (s * .225, -.16, .925), .041, .031); ball((s * .215, -.215, .905), .048, (.8, 1.1, .45))
        limb((s * .09, 0, .92), (s * .10, 0, .50), .078, .055); limb((s * .10, 0, .50), (s * .10, .01, .09), .055, .040); ball((s * .10, -.05, .045), .06, (.8, 1.9, .75))
    me = bpy.data.meshes.new('standin_1m76')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('standin_1m76', me)
    c.objects.link(o)
    r = o.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', 0.013, True
    s = o.modifiers.new('s', 'CORRECTIVE_SMOOTH')
    s.iterations, s.use_only_smooth = 8, True
    me.materials.append(K.plain('wk.standin', (0.32, 0.32, 0.32), 0.6))
    o.location = (-0.3, 1.05, 0)
    o.hide_probe_volume = True
    return o


FOCUS = {'cam_wake': ((-0.3, 0.98, 1.62), 2.8), 'cam_desk': ((-0.3, 0.32, 0.875), 5.6), 'cam_shelf': ((-2.45, 0.0, 1.42), 4.0), 'cam_gap_I': ((-2.452, 0.1, 1.42), 5.6),
         'cam_plane': ((-0.35, 0.05, 0.90), 3.5), 'cam_plank': ((-0.35, 0.30, 0.88), 3.2), 'cam_wall': ((2.68, -0.34, 1.5), 4.0), 'cam_leave': ((1.7, -2.05, 1.0), 4.0),
         'cam_c_letter': ((-0.085, 0.27, 0.866), 6.3), 'cam_c_book': ((-0.45, 0.33, 0.885), 6.3), 'cam_c_news': ((0.33, 0.36, 0.870), 6.3), 'cam_c_pencil': ((0.055, 0.212, 0.864), 7.1),
         'cam_c_mug': ((-1.06, 0.55, 0.95), 5.6), 'cam_c_window': ((-0.66, 2.19, 1.24), 5.0)}


def cams(sc):
    c = K.coll('cams')
    for n, (p, at, lens) in CAMS.items():
        cd = bpy.data.cameras.new(n)
        cd.lens, cd.sensor_width, cd.clip_start, cd.clip_end = lens, 36, 0.03, 400
        o = bpy.data.objects.new(n, cd)
        c.objects.link(o)
        o.location = p
        d = (Vector(at) - Vector(p))
        o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        o['aim'] = at
        if n in FOCUS:
            f, stop = FOCUS[n]
            cd.dof.use_dof = True
            cd.dof.focus_distance = (Vector(f) - Vector(p)).dot(d.normalized()) if n != 'cam_shelf' else 0.70
            cd.dof.aperture_fstop = stop
            cd.dof.aperture_blades = 7
    # the track along the books: 0.7 m off, from the first bay to the missing one, 8 s
    o = bpy.data.objects['cam_shelf']
    for f, y in ((1, -1.08), (192, 0.10)):
        o.location.y = y
        o.keyframe_insert('location', index=1, frame=f)
    sc.camera = bpy.data.objects['cam_wake']


def settings(sc, res, samples):
    done = RS.apply_auto_enhance(sc, 'film', resolution=res, samples=samples, exposure=0.0, look='AgX - Base Contrast', motion_blur=False,
                                 volumes={'tile': '16', 'samples': 32})
    sc.render.fps = 24
    sc.frame_start, sc.frame_end = 1, 240
    e = sc.eevee
    e.use_volume_custom_range = True
    e.volumetric_start, e.volumetric_end = 0.1, 7.0
    e.shadow_pool_size = '1024'
    return done


def bake(sc):
    ex = [bpy.data.collections[n] for n in ('air', 'standins') if n in bpy.data.collections]
    for st, pn in (('DARK', 'probe_DARK'), ('LAMP', 'probe_LAMP'), ('SHADOW', 'probe_SHADOW')):
        ST.set_state(st)
        t = time.time()
        L.bake_light_probes(sc, probes=[bpy.data.objects[pn]], exclude=ex)
        K.log('probe', pn, f'{time.time() - t:.1f} s')


def shoot(sc, what, out):
    os.makedirs(out, exist_ok=True)
    for w in what.split(','):
        cam, st, *fr = w.split(':')
        op = fr and fr[0].startswith('door')
        sc.frame_set(int(fr[0]) if fr and not op else 1)
        ST.set_state(st)
        ST.door(float(fr[0][4:]) if op else 0.0)
        sc.camera = bpy.data.objects[cam]
        sc.render.filepath = os.path.join(out, f'{cam}_{st}{"_" + fr[0] if fr else ""}.png')
        sc.render.image_settings.file_format = 'PNG'
        t = time.time()
        bpy.ops.render.render(write_still=True)
        K.log('SHOT', cam, st, f'{time.time() - t:.2f} s')


def main():
    sc = K.fresh()
    K.coll('workshop')
    for n in ORDER:
        append(n)
    dedupe()
    lights(sc)
    world(sc)
    probes(sc)
    air(sc)
    cams(sc)
    standin(sc)
    mk = K.coll('marks', K.coll('workshop'))
    for n, at, face in (('mark_stand', (-0.3, 1.05, 0), 0.0), ('mark_plane', (-0.25, -0.33, 0), math.pi), ('mark_shelf', (-1.75, 0.10, 0), -math.pi / 2), ('mark_door', (1.70, -1.55, 0), 0.0)):
        K.empty(n, at, mk, 0.15, 'SINGLE_ARROW', rot=(math.pi / 2, 0, face))['faces'] = {0.0: '-Y', math.pi: '+Y'}.get(face, '-X')
    res = tuple(int(x) for x in opt('--res', '1920x1080').split('x'))
    settings(sc, res, int(opt('--samples', 48)))
    if '--nobake' not in ARG:
        bake(sc)
    ST.set_state('LAMP')
    save(os.path.join(K.WS, opt('--file', 'workshop.blend')))
    if opt('--shoot'):
        more = os.path.join(K.HERE, 'extra_shots.txt')             # shots added while the job waited its turn
        what = opt('--shoot') + (',' + open(more).read().strip() if os.path.exists(more) else '')
        shoot(sc, what, os.path.join(K.WS, opt('--out', 'looks')))


if __name__ == '__main__':
    main()
