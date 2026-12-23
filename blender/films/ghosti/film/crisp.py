"""the four shots with toys are filmed from a hand's breadth away: a wire is a few pixels wide and so is its shadow. The economy's shadow maps (thrift.py: 1 mm and 10 mm a point; 8 mm on the hill) are coarser than
the picture there: a wire's shadow became a row of dashes, the ghost's shadow and the edge of the paper a staircase. Here the lamps that draw these shadows get maps as fine as the picture. The lamps that draw
the sharp ones are also sampled from another point of their bulb each time (MOVING), so a shadow is a sharp line where the thing touches and goes soft with distance, and thin things are never stepped over.
The moon and the window stand behind the letters' paper and reach nothing in that picture (tT5_reaches.py); they came through it all the same and lay on the beam as blue frost: they are away (BEHIND).
That needs many samples: 64 a picture (these shots are drawn on threes, so it is no more work than 21 on ones); the title is on ones and has no such lamp: 48."""
import bpy
FINE = dict(chip=dict(lamp_light=.0002), benches=dict(lamp_light=.0003, toys_fill=.0006, toys_rim=.0006), family=dict(key_family=.0004, lamp_light=.0004, hostile_key=.0003, hostile_rim=.0008, fill_family=.0015), title=dict(hill_sun=.003))                                    # (on the hill 3 to 5 mm looks good and costs nothing; at 0.6 mm it came out jagged and slow)
MOVING = ('lamp_light', 'key_family', 'hostile_key')
BEHIND = dict(family=('moon', 'window_sky'))
def crisp(sc, shot):
    note = []
    for o in sc.objects:
        n = o.name.split('.')[0]; r = FINE.get(shot, {}).get(n)
        if o.type == 'LIGHT' and n in BEHIND.get(shot, ()): o.hide_render = True; note.append((o.name, 'away'))
        if o.type != 'LIGHT' or r is None: continue
        d = o.data; d.use_shadow = True; d.shadow_maximum_resolution = r; d.shadow_filter_radius = 1.0
        if n in MOVING: d.use_shadow_jitter = True; d.shadow_jitter_overblur = 10.0
        note.append((o.name, r))
    if shot == 'title': sc.eevee.motion_blur_max = 96                                                         # the ghost leaps up to 140 pixels a frame; the shutter is open for half of it
    print('NOTE fine shadows:', note, '| samples', sc.eevee.taa_render_samples, flush=True)
