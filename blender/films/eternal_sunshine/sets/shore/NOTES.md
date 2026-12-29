# The coast

A beach in winter with a house, a lighthouse and its great lens, a row of lamps standing in a tide pool, and sand in which one can write. Night, morning, and the moment when the light has stopped on you.

`parts/` holds it in seven files that open one by one: `ground house light lens row mail things`. `python blender/films/eternal_sunshine/film/make.py unpack` joins them into `shore.blend`, which `shore.py` reads.

```python
import json, sys; sys.path.insert(0, 'blender/films/eternal_sunshine/sets/shore'); import shore
shore.load(sc)                                       # everything, night light. parts=('ground', 'word', 'sky_lamps', 'beam', ...) for some of it; parts=('lens',) leaves world and light of the scene alone
shore.film(sc, samples=32)                           # EEVEE as the place was lit for
shore.night(sc)                                      # or morning(sc), white(sc, at=(x, y, z)); with (sc, f0, f1) it goes from what is there into the new light, keyed
shore.sea(sc, f0, at=0)                              # the sea of this shot; at = second of the 16 s loop at which it begins

S = json.load(open('blender/films/eternal_sunshine/film/strokes.json')); T = shore.times(S['awful'], f0)
shore.write(sc, S['awful'], T)                       # a finger writes in the sand; shore.finger(S['awful'], T)(f) = where its tip is at picture f
shore.wipe(sc, shore.WIPE_UL, .26, f1, f2)           # a palm goes over it; shore.palm(...)(f) = where it is
shore.clean(sc)
```

| call | what |
| --- | --- |
| `lamp(sc, [(f, degrees), ...])`, `sweep(sc, f0, f1, a0, a1)`, `beam(sc, f, level)`, `aim(sc, (x, y, z), f)` | the lighthouse. 0 degrees = at the house, + = left as seen from the house |
| `lens(sc, f, (x, y, z), yaw, level, size=2.4, look=None, sky=0, there=None)` | the great lens, near. `look` = a place its bright pupil turns to, like an eye; `sky` = how bright the day behind it is, for a room of your own |
| `i_level(sc, f, k, level)`, `i_row(sc, f, level)`, `mirror(sc, True, sand=False)` | 24 lamps in the pool, one by one or all; a mirror image of the pool that knows the lamps outside the picture |
| `house(sc, f, there)`, `windows(sc, f, level)` | the house, its light; without it the bare rectangle in the snow stays |
| `mail(sc, n=4200)`, `footprints(sc, True)` | up to 9,000 letters on the beach; the round places where the lighthouse has stood |
| `sand(x, y)`, `ground(x, y)`, `camera(...)`, `plate(sc, 'x.png', 'night')` | heights without and with snow; a camera; a picture of the view |

## Good to know

- x east, y north (the sea), z up; the house stands at the origin. The writing place is x 1.55 .. 5.75, y 10.75 .. 13.75.
- **Every value of the light is a custom property of the scene** (`sh_night`, `sh_day`, `sh_hz` haze, `sh_dry` how far the sand has dried, `sh_lamp`, `sh_beam` ...), read by the materials, linked ones too. Key them as you like after the call.
- **The lens** is real glass prisms, and what one sees through them is worked out in the shader: the line of sight is bent at the first face, bent or thrown back at the second, bent at the third, and then meets the lamp, the far side or the sky. So the bright place wanders over the rings when it turns.
- **The sand remembers** eight changes in a place. The groove is 30 mm wide and 14 mm deep with a raised rim; put the fingertip at `sand(x, y) - shore.DEPTH`. The first `write` of a whole word takes about 10 s.
- **The sea** is a simulation (shallow water equations on this sea floor): breakers, run-up, backwash, and foam that travels with the water, as 384 pictures that repeat.
- **The letters** fell one after the other, each on what lay there already. The first n of them are a whole beach too.
- When another room stands in the house, hide `house_inside` and `house_lampshades`.

## Made with

`build/ground.py` is the shape of the place in plain numpy; everything asks it, `shore.py` too. `swe.py`, `swash.py`, `swash_waves.py` the waves (2 to 4 minutes), `mail_settle.py` the letters (40 s, needs `papers/letters`), `b_*.py` the parts, `b_assemble.py` puts them together, `kit.py` the small language the materials are written in, `fetch.py` gets the CC0 materials and models again. If `ground.py` changes between the dunes and the sea, run waves and letters again.

- In geometry nodes a named attribute that is stored after *Set Position* sees the moved points: do not read a depth from the height there.
- A mirror plane (light probe) under a pool sees the pool from below and mirrors nothing: hide the water from it (`hide_probe_plane`).
- Drops of water on the lens, each with the lamp in it, sparkled from picture to picture. They may shine, but the look through the prisms has to pass them by.

## Limits

- The 8 x 4 m writing place is far finer than the beach round it.
- The south wall of the house has no window: from the land side it shows its light through the gables and over the door.
- The lens throws light and turning shadows, but its glass does not bend the light of other lamps.
