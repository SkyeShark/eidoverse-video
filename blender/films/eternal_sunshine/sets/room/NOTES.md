# The room

One room of a small wooden house by the sea, in every state the film needs: lived in at night, emptied and white by day, with less and less in it, repeated without end. Painted boards with twenty years of dents, dust with clean places where things stood, a brass letter slot with a working flap, a bed whose linen fell there in a simulation.

`room.blend` opens as it is. In a script:

```python
import sys; sys.path.insert(0, 'blender/films/eternal_sunshine/sets/room'); import room
room.load(sc, link=True)                          # objects are the scene's own and can be keyed; link=False copies meshes and pictures too
room.settings(sc, samples=32)                     # EEVEE as the set was looked at
room.state(sc, 'NIGHT')                           # NIGHT WHITE MORNING LESS_1 LESS_2 LESS_3 LESS_4
room.lamps(sc, 40, desk=1, pendant=.6, bed=0)     # light, bulb and shade keyed together at picture 40
room.beam(sc, [(40, 160), (400, 520)])            # the searching light comes in, twice
room.probe(sc, 'night')                           # bakes the light that walls and floor throw back: once a shot, last, before the pictures (needs the graphics card)
```

| call | what |
| --- | --- |
| `show(sc, 'chair_2', True)` | one collection on its own: `bed` `bed_made` `bed_slept` `books` `chair` `chair_2` `coat` `desk` `hook` `lamp_bed` `lamp_desk` `lamp_pendant` `marks` `radiator` `rug` `shelf` `small` (kettle, shells, stones) `wall_clock` `wall_clock_hands` |
| `patches(f)`, `row_patch(k, f)` | where the light of the windows lies on the wall at picture f: `[(x left, x right), ...]`. The place it has just left is the left x |
| `white_light(sc, azimuth=0)` | the light stands still in the windows; `azimuth=31` puts a chair at (.1, .1) into it |
| `morning_light(sc, plate='<a picture of the sea>')` | a real morning; `../shore/plate_morning.jpg` is one |
| `door(sc, 'east', 40, 85)`, `flap(sc, 40, 70)` | the doors, the flap of the letter slot |
| `endless(sc, n)`, `desk_at(k)`, `row_beam`, `row_lamp(sc, k, f, level)` | the room as a row of desks without end |
| `chain(sc, ['LESS_1', 'LESS_2', ...])`, `chain_lamps(sc, k, f, level)` | the same room behind every door, with less in it |
| `ceiling(sc, f, False)`, `grid(sc, 41, 41)`, `grid_at(i, j)` | from picture f on there is no ceiling, and a field of rooms all round; `grid_at` is the place of room (i, j) |
| `air(sc, .03)` | haze |

## Good to know

- `state` switches whole collections and cannot be keyed. What has to vanish inside a shot: key `hide_render` of the objects.
- Dust and pale places are always there: things stand exactly on their clean places. Move a thing and its mark shows.
- The searching light is a spot 29 m away that turns from -50.5 to +50.5 degrees at an even speed. In the row the light is parallel: use `patches` for the room and `row_patch` for the row.
- The rooms without end are two light models (3,100 and 48 triangles) that carry one 4096 x 4096 picture of the real room, taken apart into 47 straight views, light included (`grid_bake.py`). They need no lamp. 41 x 41 rooms draw in about a second.
- One room to the next: 5.36 m in x, 4.16 m in y; the walls are shared.
- `pins.json`: where the pins of the letters sit.

## Made with

`plan_room.py` holds all measures, `shapes.py` makes the shapes, `mats.py` the materials, `maps.py` paints `tex/`, `build_cloth.py` lets linen and coat fall (six minutes), `build.py` puts it together (15 s, no graphics card), `grid_bake.py` makes the rooms without end. A full rebuild needs the CC0 originals named in `SOURCES.txt` (`CC0` = folder of the textures, `CC0M` = folder of the models).

Paint: dents, strokes and stains come from photographs of twelve painted boards; the outlines of the flakes from a photograph of peeling paint, spot by spot: a spot comes off as a whole when the wear of its place reaches its number. Dust: an even, pale, grainy film with photographed hairs and crumbs that takes the gloss away.

## Limits

- In the field of rooms the copies of a figure throw no shadow on the painted floors.
- Shaded parts keep some grain at 32 samples.
- From near, the light patches of `row_beam` have ragged edges.
- The coat has no buttons, pockets or lapels; kettle, stones and radiator are made to be seen from 2 m on.
