"""anim_steam.py: the two threads of steam (part 'steam'). pose(t, lean=0..1, strength=1., eye=(x, y, z) or None): a pure function of the film's second t. lean 0: each thread goes its own way; 1: they have found each other and rise as one, 25 cm above the table.
strength 0..1.5: how much of it there is; eye: where the camera stands (default: the scene's own camera at that moment, so set the camera first). Call it after anim_fire.pose(t): the steam then flickers with the candle. The pictures it shows: assets/steam/out (needed on every machine that renders)"""
from anim_fire import steam as pose
def film_lean(t):
    """the film's own line: they begin to turn at 46.6 s, have found each other at 50.9 and stay one"""
    x = max(0., min(1., (t - 46.6) / (50.9 - 46.6))); return x
