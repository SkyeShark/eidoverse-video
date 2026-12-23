"""THE TOY THEATRE on my workbench (built and animated by its own shop files), and the last shot of the film on the real bench"""
from stage import *
F = C.fr; ROOT_M = Matrix.Translation((-.30, .35, .86)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')
class Given:
    """a camera that came with its keys"""
    def __init__(s, o): s.ob = o
    def key(s, a, b, name=None): return s.ob
    def pos(s, f): return s.ob.matrix_world.translation
def bring(S, blend, cols):
    with bpy.data.libraries.load(os.path.join(ASSETS, blend)) as (s, d): d.collections = [c for c in s.collections if c in cols]
    for c in d.collections: S.sc.collection.children.link(c)
    return {c.name: c for c in d.collections}
def clear_bench(S):
    """nothing of mine stands where the toys play, or in front of the lens"""
    bpy.context.view_layer.update(); L = {o for c in ('on_bench', 'clutter') if c in bpy.data.collections for k in [bpy.data.collections[c], *bpy.data.collections[c].children_recursive] for o in k.objects if o}
    for n in ('book_149', 'letter', 'pencil', 'newspaper', 'paper_plane', 'paper_chisel', 'jar_pencils', 'mug_brushes', 'dust_motes'): o = bpy.data.objects.get(n); L |= {o, *o.children_recursive} if o else set()
    for o in L: o.hide_render = o.hide_viewport = True
    print('NOTE cleared', len(L), 'things off the bench')
def before(S, n):
    if n == 'title': return
    standin_shop(); [setattr(bpy.data.objects[k], 'hide_render', True) for k in ('letter', 'newspaper')]; [setattr(o, 'hide_render', True) for o in bpy.data.objects['book_149'].children]
def toys(S, blend, cols, root, cams, rng, ones=None):
    bring(S, blend, cols); r = bpy.data.objects[root]; r.matrix_world = ROOT_M; clear_bench(S) if S.real else None; bpy.context.view_layer.update(); S.cams = [(a, b, Given(bpy.data.objects[n])) for n, a, b in cams]; S.range = rng; S.threes = True
    if ones: S.ones_from = ones
def chip(S): toys(S, 'toys_wedding/toys_wedding.blend', ('TOYS_WEDDING', 'TOYS_WEDDING_CAMS'), 'toys_wedding_root', [('cam_w1', 1129, 1257), ('cam_w2', 1258, 1311), ('cam_w3', 1312, 1359), ('cam_w4', 1360, 1502)], (1129, 1502), 1417)
def benches(S): toys(S, 'toys_ghost/toys_ghost.blend', ('TOYS_GHOST', 'TOYS_GHOST_CAMS') + (('TOYS_GHOST_LIGHTS',) if S.real else ()), 'toys_ghost_root', [('cam_g1', 1638, 1686), ('cam_g2', 1687, 1725), ('cam_g3', 1726, 1779), ('cam_g4', 1780, 1824)], (F(68.2), F(76.0) - 1))
def title(S):
    """256 - 265 s: morning on the bench I built: six carved letters somebody left on it, a small ghost, and room for a star"""
    import shots_b as B; f0, f1 = F(256.0), F(265.0) - 1; B.bench_at(S, Matrix(), B.BENCH); bring(S, 'toys_ghost/title_ghost.blend', ('TITLE_GHOST', 'TITLE_GHOST_CAMS')); bpy.context.view_layer.update()
    with bpy.data.libraries.load(os.path.join(ASSETS, 'letters', 'letters.blend')) as (s, d): d.objects = [n for n in s.objects if n in ('L_g', 'L_h', 'L_o', 'L_s', 'L_t', 'L_i', 'L_i_dot', 'tb_back', 'tb_front', 'tb_front_r')]; root = bpy.data.objects['title_ghost_root']; root.location.z += .038; bpy.context.view_layer.update()
    import random; r = random.Random(4)
    for o in d.objects:
        S.sc.collection.objects.link(o)
        if o.name.startswith('L_i_dot'): continue
        if o.name.startswith('tb_'): o.location = (0, -.060, .4425 + .038); continue
        e = bpy.data.objects['place_' + o.name.split('.')[0][2:]]; M = e.matrix_world.copy(); M.translation.z = .4425 + .038; o.matrix_world = M @ Matrix.Rotation(r.uniform(-3, 3) * D2R, 4, 'Z')
    c = next(o for o in bpy.data.objects if o.type == 'CAMERA' and o.name.startswith('cam_title')); c.delta_location = (.035, 0, .004); S.cams = [(f0, f1, Given(c))]; S.range = (f0, f1)
SHOTS = dict(chip=chip, benches=benches, title=title)
