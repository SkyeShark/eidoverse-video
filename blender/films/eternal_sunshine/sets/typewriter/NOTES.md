# The typewriter, the sheet, the pencil, and the world inside the paper

A portable typewriter that really types: 44 bars that rise and strike, a carriage that runs, a bell's worth of small shakes, ink that stays, and a white tape that lifts letters off again and leaves their dents. A pencil that marks the sheet. And the sheet itself as a landscape, 1600 times larger, in which the steel letters come down from the sky.

| file | what |
| --- | --- |
| `tw_film.blend` | collection `tw_film`: the machine for close views, 542,000 triangles, 169 parts under the empty `tw_root` |
| `tw_light.blend` | collection `tw_light`: the same machine for the many, 13,240 triangles, same names, same movement |
| `typer.py` | typing, taking back, sheets, rows of machines, the pencil. Every measure of the machine stands at its top |
| `pencil.blend` | a chewed pencil stub, 82 mm, its point at the origin |
| `world.blend`, `world_ground.npz`, `world.py` | the world inside the paper |
| `tex/type_sdf.png` | distance fields of 88 letters: ink, dents and raised type all come from it |

## Typing

```python
import sys; sys.path.insert(0, 'blender/films/eternal_sunshine/sets/typewriter'); import typer
m  = typer.load(sc)                                    # m.root is the empty to move; m.o['tw_carriage'] ... every part by its name
ev = typer.sentence(24, 'formalizing that would be awful', cps=8, jitter=.25, seed=1, rests={26: 20})      # waits 20 pictures before letter 26
ev += typer.take_back(ev[-1][0] + 30, 'formalizing that would be awful', first_slow=5)
f  = ev[-1][0]; ev += [(f + 20, 'line', '')] + typer.sentence(f + 40, 'formalizing it would be very hard', 8, .25, 2)
typer.play(sc, ev)                                     # one call with all events of the shot
```

- Origin: under the middle of the machine on the table, the typist at -y. Every letter lands at (0, .060, .138); the paper there leans back 16 degrees.
- `play(sc, events, lines=..., line=, col=)`: `lines` = what stands there before, `line`, `col` = where the carriage begins. A second call begins anew.
- `sheet(sc, lines, 'machine' | 'flat' | 'held')`: a sheet of its own; the three shapes are shape keys of one mesh. `sheet_state(sheet, line, first, last, ink, dent, frame)`: letters inked, lifted, only dented.
- No letter has a key. The sheet carries the property `now` (one straight line); every cell of the mesh knows when it was typed and when it was lifted. Retime a shot by moving `now`.
- `row(sc, places, text='i am.', fine=[k])`: many machines, six of them really keyed, the others instances; `row_stop(k, f)`, `row_hide(k, f)`.
- Two bars never touch: checked for all pairs, every quarter of a picture (`check.py`; smallest gap 3.3 mm at nine letters a second). Events written by hand should keep neighbouring bars three pictures apart.
- **Dents are real hollows** in the mesh, .085 mm deep. They show in light that comes 10 to 14 degrees above the paper, from a lamp whose cone is no wider than needed, with `shadow_maximum_resolution` .00002. What lies behind the sheet must stay .1 mm away, or it shows through as a false letter.
- The metal is metal: it shows what stands round it. In an empty dark world it is black. Give it a room or a light probe.

## The pencil

`typer.dots(sheet, f0, f1)` and `typer.stet(sheet, f0, f1)` draw the five dots and the word; `typer.pencil(sc)` is the stub, `typer.pencil_at(sheet, f, tilt=52, turn=-38)` where it is while it draws (origin = the point, z = up along the wood).

## The world inside the paper

```python
import world
W = world.load(sc)                                     # 1 unit = 1 m, 1 mm of paper = 1.6 m; the ground (8 to 9 million triangles) is made from the paths of its fibres in 5 to 9 s
for c, f in (('l', -400), ('u', -300), ('f', 120), ('w', 170)): world.strike(sc, c, f)       # the steel comes down at picture f, through the white tape, and takes the letter
world.strike(sc, 'a', 216, last=True)                  # this one stays down
somebody.parent = W.stand_a                            # an empty on the a that rides the wave of every blow
world.light(sc, 'night', az=126)                       # or 'white'; with f=... keyed
```

- The letters stand 4.064 m apart along +x, 0 = the middle of the a, +y = up the page. From the a on the ground climbs 10 to 14 degrees, so that the word faces whoever stands there.
- A blow, in pictures: at -14 the type is seen, from -9 to -3 it hangs over its letter, at 0 it lands, at 2 it lifts, by 8 it is gone. The tape sticks to the letter and lets go. Two blows need 38 pictures between them.
- What stays: a clean bed .34 m deep with a breath of ink along its rim.
- `world.tremble(sc, f, (x, y))`: how high the ground stands there, for a camera on the ground. `world.X_OF`, `world.STAND_A`: places.

## What a picture costs

RTX PRO 4500, 1920 x 1080, 32 samples: the machine .6 to 1.3 s, a flat sheet with hollows and pencil 1.9 s, twenty light machines with twenty lamps 1.8 s, the paper world .9 s in an animation (single pictures 1.4 to 2.5 s; the first one after loading takes up to 30 s).

## Made with

`keys.py` and `glyphs.py` (keyboard and type), `paper_tile.py` (100,000 fibres), `build.py`, `kit.py`, `mats.py` (`blender -b --factory-startup -P build.py`, with `-- light` for the light one), `pencil_strokes.py`, `pencil_build.py`, `world_ground.py` (fibres that settle like pulp on a sieve, up to a minute), `world_build.py`.

## Limits

- Behind the type in the paper world the steel bar runs into the hill: hidden from the word and from the reader's side, visible from high above.
- The ink of the paper world is a skin of its own; nearer than 2 m it hovers over some fibres.
- The light machine becomes polygonal nearer than about .8 m: use `fine=[k]` there.
- Under the basket the mechanism is there only in part: no wires from the bars to the levers, no springs.
