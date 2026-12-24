"""stage_blends.py -- <cafe folder> <release folder> <film|desktop|headset> [part ...]: makes the parts of one level fit to give away.
For every part: its pictures are copied once into <release>/venue/textures/<level>/ and found by relative paths, unused things are thrown out, and the file is saved compressed; a part above LIMIT is split by objects into <part>_1.blend, <part>_2.blend ...
At the end <release>/venue/venue_<level>.blend is written: a small file that links all of them, with sky, cameras and the film's look: open it, and the whole place stands there."""
import bpy, json, os, re, shutil, subprocess, sys, time
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, LEVEL = A[:3]; only = A[3:]; T0 = time.time(); LIMIT = 94e6
FROM = dict(film='parts', desktop='parts_game', headset='parts_vr')[LEVEL]; ORDER = ['terrace', 'hall', 'roof', 'gate', 'stairs', 'lights', 'table', 'clock', 'traces', 'boat', 'land', 'lake', 'air', 'steam', 'life']
SRC, OUT = os.path.abspath(SRC), os.path.abspath(OUT); PARTS, TEX = os.path.join(OUT, 'venue', LEVEL), os.path.join(OUT, 'venue', 'textures', LEVEL); os.makedirs(PARTS, exist_ok=True); os.makedirs(TEX, exist_ok=True)
NAMES = os.path.join(TEX, 'names.json'); TABLE = json.load(open(NAMES)) if os.path.exists(NAMES) else {}; TAKEN = {v.lower(): k for k, v in TABLE.items()}      # where each picture came from, seen from the recipes, and how it is called here: so the recipes find it again
key = lambda p: os.path.relpath(p, SRC).replace(os.sep, '/')
def short(p, ext=None):
    """a clear and unique name for a picture: the file's own; two different files of the same name get their folder before it"""
    k, b = key(p), os.path.basename(p)
    if k in TABLE: return TABLE[k]
    if ext: b = os.path.splitext(b)[0] + ext
    if TAKEN.get(b.lower(), k) != k: b = os.path.basename(os.path.dirname(p)) + '_' + b; assert TAKEN.get(b.lower(), k) == k, (b, p)
    TABLE[k] = b; TAKEN[b.lower()] = k; return b
def give(im):
    p = os.path.normpath(bpy.path.abspath(im.filepath, library=im.library)); assert os.path.exists(p), p
    if os.path.dirname(p) == os.path.normpath(TEX): return p                       # it lies here already: a part built anew with the pictures of the finished scene
    if im.source == 'SEQUENCE':                                                  # thousands of single pictures (steam) become one small film with the same numbers
        who = re.sub(r'_?\d+$', '', os.path.splitext(os.path.basename(p))[0]); q = os.path.join(TEX, short(p, '.mp4') if key(p) in TABLE else who + '.mp4'); TABLE[key(p)] = os.path.basename(q)
        if not os.path.exists(q): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', os.path.join(os.path.dirname(p), who + '_%04d' + os.path.splitext(p)[1]), '-vf', 'scale=in_range=full:out_range=limited,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-g', '24', '-bf', '2', q], check=True)
        im.source = 'MOVIE'; return q
    low = os.path.basename(p).lower()
    if low.endswith('.png') and os.path.getsize(p) > 6e5 and not any(k in low for k in ('normal', '_n.', '_n_', '_a.', '_a_', 'mask', 'height')):      # colour and roughness pages: JPEG 93 without colour subsampling is not to be told from the original and a quarter of its size; relief and anything with an alpha stays lossless
        import OpenImageIO as oiio; b = oiio.ImageBuf(p); sp = b.spec()
        if sp.nchannels == 3 and str(sp.format) == 'uint8':
            q = os.path.join(TEX, short(p, '.jpg'))
            if not os.path.exists(q) or os.path.getmtime(q) < os.path.getmtime(p): b.specmod().attribute('Compression', 'jpeg:93'); b.specmod().attribute('jpeg:subsampling', '4:4:4'); assert b.write(q), b.geterror()
            return q
    q = os.path.join(TEX, short(p)); os.path.exists(q) and os.path.getsize(q) == os.path.getsize(p) or shutil.copy2(p, q); return q
def clean():
    for im in list(bpy.data.images):
        if im.source in ('FILE', 'SEQUENCE', 'MOVIE') and im.filepath and im.users: q = give(im); im.filepath = bpy.path.relpath(q, start=PARTS); im.filepath_raw = im.filepath
    for k in ('texts', 'scenes', 'worlds', 'cameras'):
        for x in list(getattr(bpy.data, k)):
            if k != 'scenes': getattr(bpy.data, k).remove(x)
def lighten(ob):
    """numbers that only steer a material (soil, cracks, tone ...) need no more than 256 steps; so written, a mountain of a million points packs to two thirds"""
    import numpy as np
    for m in {o.data for o in ob if o.type == 'MESH' and len(o.data.vertices) > 200000}:
        for a in m.attributes:
            if a.data_type == 'FLOAT' and a.domain == 'POINT': v = np.empty(len(a.data), np.float32); a.data.foreach_get('value', v); a.data.foreach_set('value', (np.round(v * 255) / 255).astype(np.float32))
FAR = ('land', 'cliff', 'lake_bed', 'tree', 'pine', 'rock', 'shore', 'far')
def for_the_lake(ob):
    """what venue/anim_water.py's setup() does before a shot, once and for all: the round probe that answers for the lake where the picture ends sees only sky, cliffs and the dark under the water; the mist in the mirror is as bright as the real one at the blue hour"""
    for o in ob:
        if o.type == 'MESH' and not o.name.startswith(FAR): o.hide_probe_sphere = True
    m = bpy.data.materials.get('mist_in_the_mirror')
    if m: m.node_tree.nodes['glow'].inputs[0].default_value = (.044, .052, .092, 1.)
def write(path, col):
    """nothing in the file may point to a place that only exists on this machine"""
    far = [i.filepath for i in bpy.data.images if i.users and i.filepath and not i.packed_file and not i.filepath.startswith('//')]; assert not far, far[:5]
    return put(path, col)
def put(path, col): bpy.data.libraries.write(path, {col}, path_remap='NONE', fake_user=False, compress=True); return os.path.getsize(path)
report = {}
for part in ORDER:
    f = os.path.join(SRC, FROM, part + '.blend')
    if only and part not in only or not os.path.exists(f): (not only) and print('NOT THERE', LEVEL, part, flush=True); continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(f, link=False) as (a, b): b.collections = [c for c in a.collections if c == part]
    col = bpy.data.collections[part]; bpy.context.scene.collection.children.link(col); clean(); ob = list(col.all_objects); lighten(ob); for_the_lake(ob); tri = 0
    for o in ob:
        if o.type == 'MESH': o.data.calc_loop_triangles(); tri += len(o.data.loop_triangles)
    for old in os.listdir(PARTS):
        if re.fullmatch(part + r'(_\d+)?\.blend', old): os.remove(os.path.join(PARTS, old))
    size = write(os.path.join(PARTS, part + '.blend'), col); files = [part + '.blend']
    if size > LIMIT:
        os.remove(os.path.join(PARTS, part + '.blend')); n = int(size // LIMIT) + 1
        while True:
            tops = [o for o in ob if o.parent is None]; kids = lambda o: [o] + [k for c in o.children for k in kids(c)]; same = {}; [same.setdefault(o.data.name if o.type == 'MESH' else o.name, []).append(o) for o in tops]; weigh = lambda g: sum({q.data.name: len(q.data.vertices) for o in g for q in kids(o) if q.type == 'MESH'}.values()) + 100; bins = [[0, []] for _ in range(n)]      # things that share a mesh stay in one file
            for g in sorted(same.values(), key=weigh, reverse=True): b = min(bins, key=lambda q: q[0]); b[0] += weigh(g); b[1] += [k for o in g for k in kids(o)]
            files, big = [], 0
            for i, (w, members) in enumerate(bins):
                c = bpy.data.collections.new(f'{part}_{i + 1}'); [c.objects.link(o) for o in members]; s = write(os.path.join(PARTS, f'{part}_{i + 1}.blend'), c); files.append(f'{part}_{i + 1}.blend'); big = max(big, s); bpy.data.collections.remove(c)
            if big < 99e6 or n > 9: break
            n += 1
        size = sum(os.path.getsize(os.path.join(PARTS, q)) for q in files)
    report[part] = dict(files=files, triangles=tri, objects=len(ob), megabytes=round(size / 1e6, 1), materials=len({s.material.name for o in ob if o.type == 'MESH' for s in o.material_slots if s.material})); print('STAGED', LEVEL, part, report[part], f'{time.time() - T0:.0f} s', flush=True)
j = os.path.join(PARTS, 'contents.json'); have = json.load(open(j)) if os.path.exists(j) else {}; have.update(report); json.dump(have, open(j, 'w'), indent=1); json.dump(dict(sorted(TABLE.items())), open(NAMES, 'w'), indent=0); print('LEVEL', LEVEL, 'triangles', sum(v['triangles'] for v in have.values()), 'MB', round(sum(v['megabytes'] for v in have.values())), 'textures', round(sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(TEX) for f in fs) / 1e6), 'MB', f'{time.time() - T0:.0f} s', flush=True)
