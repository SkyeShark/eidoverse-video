"""how I hold each thing: the palm's place in the prop's own frame. The solved grips are kept in film/grips.json"""
import json, os
from acting import grip, HANDS, curl, frame_of, Place, Matrix, Vector
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grips.json')
G_ = {                                                                                    # name: {side: dict(pos, palm, fingers, ...)}
 'plane':  {'right': dict(pos=(-.214, -.030, .100), palm=(.05, 1, 0), fingers=(1, 0, -.30), start=curl((6, 8, 4), (60, 24, 12), (62, 24, 12), (62, 24, 12), (30, 8, 8, 8))), 'left': dict(pos=(.092, .008, .16), palm=(-.12, -.34, -1), fingers=(.45, -.86, .22))},
 'mallet': {'right': dict(pos=(0, -.030, .010), palm=(0, 1, 0), fingers=(1, 0, .10))},
 'mallet_hit': {'right': dict(pos=(0, -.030, .000), palm=(0, 1, 0), fingers=(.82, 0, .57))},                       # the handle lies across the palm, so the forearm comes from behind the blow
 'chisel': {'left': dict(pos=(0, .030, .205), palm=(0, -1, 0), fingers=(1, 0, .16))},
 'cloth':  {'right': dict(pos=(0, 0, .06), palm=(0, 0, -1), fingers=(1, .1, 0), start='relax')},
}
def solve(a, name, side, obj):
    g = dict(G_[name][side]); p, c = grip(a, side, obj, g.pop('pos'), g.pop('palm'), g.pop('fingers'), **g); D = json.load(open(P)) if os.path.exists(P) else {}; g = G_[name][side]; D[f'{name}/{side}'] = dict(pos=list(p), palm=list(g['palm']), fingers=list(g['fingers']), curls={k: list(v) for k, v in c.items()}); json.dump(D, open(P, 'w'), indent=0); return D[f'{name}/{side}']
def hold(name, side, M=None):
    """(Place riding the prop's path M, finger angles)"""
    g = json.load(open(P))[f'{name}/{side}']; return Place(g['pos'], g['palm'], g['fingers'], M), {k: tuple(v) for k, v in g['curls'].items()}
def prop_from_hand(name, side, pos, palm, fingers):
    """where the prop is when my hand is at this place"""
    g = json.load(open(P))[f'{name}/{side}']; return frame_of(pos, palm, fingers) @ frame_of(g['pos'], g['palm'], g['fingers']).inverted()
