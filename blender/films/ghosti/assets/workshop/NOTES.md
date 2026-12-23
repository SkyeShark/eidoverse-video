# THE WORKSHOP

The .blend lies here in pieces: `python blender/films/ghosti/unpack.py` puts it together. `scripts/` is how the room was built (kit.py, the parts, the painters of the maps); it fetches nothing by itself, the CC0 scans it names come from Poly Haven and ambientCG.

`workshop.blend` is the deliverable: Blender 5.2, metres, Z up, EEVEE, AgX, exposure 0. Its
pictures are in `textures/`, `../../art/spines` and `../../art/papers`, by relative path.

## Using it

Append (not link, if you want to key the lights) the collection **`workshop`**: it holds everything below except the cameras
and the stand-in. Then:

```python
import sys; sys.path.insert(0, '<this folder>/scripts')
import workshop_state as WS
WS.set_state('DARK')               # or LAMP, SHADOW, SHELF; with frame=N it is keyed (CONSTANT) at N
WS.set_state('LAMP', frame=43); WS.pull_chain(40)     # the chain is drawn down at 40, the light comes at 43, the chain swings to rest
WS.lamp_level(0.6, frame=50)       # the pendant alone, 0..1: light, bulb and the shade's inside together
WS.door(100, frame=300)            # degrees, outward
WS.flicker(1, 600)                 # the embers' light breathing
WS.hide_wall('south')              # unseen by the camera only; it still closes the room for light. Also north, east, west, roof
WS.render_settings(scene, 32)      # the EEVEE settings the room was lit under (toolkit on sys.path)
WS.trim(scene, cam, (1, 96))       # what that camera never sees left out of the render: a cheaper frame. WS.untrim() brings it back
```

The world is `workshop_world` (a dim blue; only what is outdoors gets it). Append it too, or give the scene a dark one: the
night sky is a dome (`sky_night`) with its own light.

## The states

| state | what is on | its probe (hide_render keyed) |
| --- | --- | --- |
| DARK | moon and sky through the window, embers | `probe_DARK` |
| LAMP | the pendant; moon and window held down | `probe_LAMP` |
| SHADOW | `shadow_light`, a hard 4.5 mm source at (0.4, -0.3, 1.45) aimed at the east wall; its little clamp lamp appears only in this state | `probe_SHADOW` |
| SHELF | LAMP plus `shelf_key`, a warm spot off camera: the pendant's light carried to the books. For cam_shelf and cam_gap_I | `probe_LAMP` |

Lights (collection `lights`, full watts in each object's `['full']`): `lamp_light` `moon` `window_sky` `door_sky` `embers_light`
`shadow_light` `shelf_key`. Glows that go with them: materials `wk.lamp_bulb` (node GLOW), `wk.enamel_in` (LEVEL),
`wk.shadow_bulb` (GLOW), `wk.embers` (GLOW), `wk.window_glass` (MOON_PASS: how much moon the panes let through).
The pendant is set to 3200 K, not 2400: the film is balanced for daylight, and at 2400 my ivory went orange and the books lost
their colours. One number: `lamp_light.data.temperature` (and `shelf_key`, `shadow_light`).
Cheats, so you know them: the chain casts no shadow (it hangs 4 cm from the bulb), the shade's inside glows by itself, the
snow on the window's sill does not take lamplight, the panes let only part of the moon through while the lamp is on.
The probes are baked in the file. If you add something big and still, bake again:
`eidoblend.look.lighting.bake_light_probes(scene, probes=[...], exclude=[air, your robot])` once in each state.

## Collections and names

| collection | what |
| --- | --- |
| `floor` `wall_north` `wall_south` `wall_east` `wall_west` `roof` | the shell; each wall with its own core, skirting and posts. The window is in wall_north (`window_frame`, `window_glass`, `window_frost`, `window_sill`...) |
| `wall_south/door_leaf_coll` | **`door`**: one object, pivot on its hinge pins at the WEST jamb (x 1.277), so from cam_leave the open leaf does not cover the snow |
| `bench` | `bench`, `bench_dog_1..3` (slide along Z), `vice_jaw` (slide along Y to open; carries `vice_bar`, turn it about its Y) |
| `on_bench` | see the close things below |
| `books` | `books_covers`, `books_leaves`, `shelf_case`, `card_1..9`, empties **`gap_I`** (-2.45, 0.1, 1.42) and **`gap_1..gap_9`** (custom property `width`) |
| `printer` | `type_case`, `type_drawer` (carries `wood_type`, slide along X), `ink_slab`, `brayer_1/2`, `ink_tin_1..4`, `palette_knife`, `paper_stack`, `drying_rack`, `sheet_1..8` |
| `stove` | `stove`, `stove_flue`, `stove_embers`, `kettle`, `firewood`, `poker`, empty `embers_at` |
| `tools_north` `tools_south` `furniture` `shavings` `clutter` `sill_things` | every tool its own object; `stool`, `steps`, `basket`, `crate`, `apron`, `broom`... |
| `lamp` | `lamp` (rim at z 1.85), `lamp_inside`, `lamp_bulb`, `lamp_flex`, `lamp_hook`, **`lamp_chain`** (pivot at its top) with `lamp_knob`; empty **`lamp_chain_end`** at the knob, z 1.63 |
| `shadow_lamp` | the small clamp lamp |
| `outside_north` `outside_south` `outside_sky` | hillside, fence, firs, falling snow (`snowfall_north/south`: Geometry Nodes on scene time, inputs speed and flake); the dome |
| `air` | `air_haze` (volume, subtle), `dust_motes` (same system as the snow). Keep both out of probe bakes |
| `probes` | the three volumes and `room_reflections` |
| `marks` | empties on the floor: `mark_stand` (-0.3, 1.05), `mark_plane` (-0.25, -0.33), `mark_shelf` (-1.75, 0.10), `mark_door` (1.70, -1.55); their arrow is the way I face |
| `cams` `standins` | not under `workshop`: `cam_wake cam_desk cam_shelf cam_gap_I cam_plane cam_plank cam_wall cam_leave`, extras `cam_x_*` (wide views) and `cam_c_*` (the close things: letter, book, news, pencil, mug, window); `standin_1m76` at (-0.3, 1.05) |

`cam_shelf` is keyed: y -1.08 to 0.10 over frames 1..192, 0.70 m off. Focus and f-stops are set on the cameras; retune freely.

## The close things (all in `on_bench`, each object's origin at its foot)

| object | pictures (the image node and the image datablock both carry this name) |
| --- | --- |
| `letter` | **LETTER_TEXT**: the whole inner face, landscape 148 x 105 (mine is 1776 x 1260). Crease upright in the middle. Shape key `closing`. For an A6 card that opens to A5, scale the object 1.42: the aspect is the same |
| `book_149` | **PAGE_LEFT**, **PAGE_RIGHT**, 1536 x 2176, the full page 150 x 212.5 mm (keep about 40 px clear at the gutter side) |
| `newspaper` | **NEWS_FRONT**: the half that shows, landscape 372 x 298 mm (mine is 2046 x 1639) |
| `sheet_1..8` (printer) | materials `SHEET_1..8`, node **SHEET_PRINT** (white until given a picture), portrait 255 x 360 mm, sheet_1 is top left |
| `pencil` `mug_brushes` `jar_pencils` `ink_bottle` `dip_pen` `paper_plane` `paper_chisel` | |

Pictures multiply the paper: draw dark on white. To swap one: `bpy.data.images['LETTER_TEXT'].filepath = ...; .reload()`.
They face the reader who stands at the SOUTH side (+Y is up
the page); turn an object 180 degrees for my own point of view behind the bench.
