"""scene_tea.py: the film's own tea (228 - 236 s) with the coat on; shared by the looks and the checks"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
GUEST = os.path.join(G, '..', 'guest'); [sys.path.insert(0, p) for p in (GUEST, G, os.path.join(G, '..', 'hill'), os.path.join(G, '..', 'tea'), FILM) if p not in sys.path]
import guest, coat
from stage import Move, TR, Cam
import clock as CK; fr = CK.fr; MEX = -.38
import tea_guest; cup_path = tea_guest.cup_path                                                    # the film's own version of the pour (film/tea_guest.py)
def things(sc, names=('teapot', 'teapot_lid', 'cup_1', 'tea_1')):
    with bpy.data.libraries.load(os.path.join(G, '..', 'tea', 'tea.blend')) as (s, d): d.objects = list(names)
    [sc.collection.objects.link(o) for o in d.objects]; return d.objects
def tea(sc, file=None, fig=True, props=True):
    """-> hands' rig, cup path, the film's camera"""
    f = None
    if fig: f = guest.load(sc, 'figure'); guest.eyes(f); coat.figure(f, file)
    h = guest.load(sc, 'hands', at=(.38, 0, .445)); K = cup_path(); pot = cup = None
    if props:
        pot, lid, cup, t = things(sc); a, b = fr(227.5), fr(236) - 1
        for q in range(a, b + 1, 2): cup.matrix_world = K(q); cup.keyframe_insert('location', frame=q); cup.keyframe_insert('rotation_euler', frame=q)
    pot_at = tea_guest.play(guest, h, K, pot); coat.hands(h, file); coat.tea(h)
    c = Cam(sc, (.38, -.14, 1.22), (.02, -.16, .52), 30, 2.8, focus=lambda q: K(q).to_translation(), breath=.005).to(fr(233.6), at=(-.22, -.34, .84), dur=36).to(fr(236) - 1, at=(-.44, -.24, 1.02), dur=40); return h, K, c, dict(pot=pot, cup=cup, pot_at=pot_at, fig=f)
