"""my body sitting on the bench, hands in my lap: the pose the snow is tested on (the film's own pose will differ; snow_on_me reads whatever pose it finds)"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import sys; sys.path[:0] = [GH + '/film', GH + '/assets/tea', GH + '/assets/tea/src']
from common import *
from acting import at, crown, curl, HANDS
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def bench(sc):
    with bpy.data.libraries.load(os.path.join(ASSETS, 'wood', 'bench.blend')) as (a, b): b.collections = ['BENCH']
    sc.collection.children.link(b.collections[0]); return b.collections[0]
def sit(f0=1, f1=1, state='listening', extra=None, name='sit'):
    h, rig, a = me(); a.place(-.38, -.475, 0); a.hips.v0.update(y=-.435, z=-.395, pitch=-6); a.spine.v0.update(pitch=10); a.petals.v0 = crown(state); a.crown_life.v0 = 0.0; a.breath.v0 = 0.0
    a.hand('left', f0, at((-.325, -.345, .640), palm=(-.10, .05, -1), fingers=(-.55, -.80, .02)), 1); a.hand('right', f0, at((-.435, -.345, .640), palm=(.10, .05, -1), fingers=(.55, -.80, .02)), 1); a.fingers('left', f0, 'soft', 1); a.fingers('right', f0, 'soft', 1)
    if extra: extra(a)
    a.bake(f0, f1, name=name); arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; return h, rig, a, arm
