# THE WOOD: the bench, the tools, the shaving

Metres, Z up. Every object sits with its transform applied (rotation 0, scale 1); its location is its assembly or working point.

## Files
| file | what |
| --- | --- |
| `bench.blend` | collection **BENCH** (the finished bench, 34 objects), collection **PLANKS** (`plank_raw`, `plank_planed`) |
| `tools.blend` | collection **TOOLS** |
| `shaving.py` | `make_shaving(...)`, `shavings_pile`, `shavings_scatter`, `curls`, `sawdust` |
| `shaving.blend` | its test: one stroke, frames 1-72 at 24 fps, collections **SHAVINGS** and STAGE |
| `woodlib.py` | the solid-wood materials, mesh and SDF helpers; `ribbon.py` how a shaving moves (plain numpy) |
| `bench.py`, `tools.py` | rebuild the two .blend files |

`shaving.py` needs `woodlib.py` and `ribbon.py` beside it.

## BENCH
Origin on the floor under the middle of the seat; a sitter faces -Y; the back is on +Y. 1.50 x 0.42 m, seat 0.445, top 0.86.

- `seat_ash` (front, living edge), `seat_walnut` (back); `key_1..3` (walnut, ash, walnut; at x = -0.36, 0, 0.36)
- `leg_1` (-X front), `leg_2` (+X front), `leg_3` (+X back), `leg_4` (-X back); all ash
- `wedge_<leg>_<1..3>` walnut: each is a pair of rays mitred at the centre; the three make the star
- `stretcher_left` (-X), `stretcher_right` (+X), `stretcher_mid`; `spindle_1..9` (from -X to +X, ash); `crest` (walnut)

**Putting it together.** The mortises, the key pockets, the spindle holes (seat and crest), the stretcher sockets and the star
slots are all really there. Each object carries `axis`, the unit vector it is drawn OUT along:

    rest = ob.location.copy(); ax = Vector(ob['axis'])
    ob.location = rest + ax * 0.30; ob.keyframe_insert('location', frame=a); ob.location = rest; ob.keyframe_insert('location', frame=b)

Legs come out downward, wedges, keys and spindles upward, the crest along the back's lean, the two boards apart along Y.
Shape key **proud** on every leg and wedge: 1 = the tenon stands 7 mm (the wedges 10 mm) above the seat, before it is planed
flush; 0 = finished. Key it 1 -> 0 as the plane or chisel passes.

**Star close-up:** the star's middle is `bpy.data.objects['wedge_1_1'].location` (leg 1, in the ash) or `wedge_3_1` (leg 3, in the
walnut: the strongest contrast). My camera: 85 mm, 0.24 m away, f/11.

**Oil.** Every BENCH object has `dry` (0 = oiled, 1 = bare wood) and `wipe` (m, object x). With `dry` = 1, key `wipe` from -0.8 to
0.8 on the two seat boards and the oil comes across them with a wet, ragged front. Key them as `ob.keyframe_insert('["wipe"]', frame=f)`.

**SIGNATURE.** The underside of `seat_ash`, centred at x = 0, y = -0.095, 300 x 100 mm. Alpha is ink, colour is its colour:

    n = bpy.data.materials['wood_ash_seat'].node_tree.nodes['SIGNATURE']; n.image = bpy.data.images.load(path)

It reads upright from below with the front edge (-Y) at the top of the letters.

## PLANKS
`plank_raw` and `plank_planed`: 1.55 x 0.22 x 0.045, origin under the middle, living edge on -Y, lying in the same place. It is the same
wood as `seat_ash` (same grain; the seat is this board less 25 mm at each end). The planed face is 0.6 mm lower.
`plank_raw` has `lane_1`..`lane_8` = (y0, y1, x of the iron), its own space: inside a lane, behind the iron, the rough skin is not
drawn and the planed board shows. Show both boards, always: once a lane is keyed the raw one casts no shadow, the planed one casts for both. `make_shaving(plank=plank_raw)` keys the next free lane by itself. A lane starts at x = -9 (nothing planed).

## TOOLS
Each origin is the working point. `grip` (object space, metres) is where the palm's middle goes, `grip_axis` the line the fingers close
round, `grip_radius` its half thickness (front to back, side to side); the plane also has `grip_left...` for the horn, the clamp's are on
`clamp_screw`. `rest_loc` / `rest_rot` lay them out on a bench top.

- `plane`: origin at the middle of the mouth line on the sole, travels along +X. `grip` = in the closed tote (right hand), `grip_left` = on the horn. 380 x 62 mm
- `mallet`: origin at the grip, head up +Z, strikes along +-X (`face`); `chisel`: origin at the cutting edge, handle up +Z, flat back on +Y
- `pencil`: origin at the lead's tip, body up +Z; `brush`: origin at the bristles' tip, handle up +Z; `cloth`: origin under its middle
- `clamp`: origin at the fixed jaw's face, bar along +X; children `clamp_slide` (its x = where the screw's foot stands: the opening) and `clamp_screw` (local x: out, turn about X; 3 mm a turn)

## SHAVING
    sys.path.insert(0, 'blender/films/ghosti/assets/wood'); import shaving
    shaving.make_shaving(scene, plane, strokes=[(24, 70)], plank=bpy.data.objects['plank_raw'],
                         floor=0.0, surfaces=[(x0, x1, y0, y1, z)], side=-1, throw=0.55, seed=3)

Key the plane first (any keys, any parent): the ribbon reads its world motion, comes out of the mouth exactly as fast as the plane
travels, and carries the board's own grain. It is written as absolute shape keys with one keyed `eval_time`; every frame renders alone.
Cutting happens only while the plane moves along its own +X; keep the sole on the wood (z = 0 of the plane at the board's top).

- `side` -1: it falls to the plane's right (-Y), +1 to its left. `throw`: how hard it goes. Measured over six seeds: 0.55 lays it 17-28 cm
  to the side and about 11 cm ahead of the mouth, 1.0 about 36 cm, 1.5 about 48 cm; where the bench ends before that it goes on to the
  floor. It usually lies still 30-40 frames after the stroke; one seed in about 25 keeps rocking against a plane that never moves away
  (take another seed).
- `surfaces`: flat tops it may land on (bench top, board); `floor`: the height below them.
- As it stands (`rise_deg` 112, `stand` 0.17) the ribbon leans back over the iron and the coil hangs clear of a hand on the horn, a hand in
  the tote, the horn and the iron for the whole of a 1.3 m stroke (checked every frame, six seeds, fast and slow; it stands about 25 cm
  above the board). Only as it falls at the end does it pass the horn.
- `stand` how far it rises before it curls; `grow` how fast the turns widen; `seed` another ribbon; `hand=((x, y, z), r)` a ball
  in the plane's space it stays out of (default: a hand on the horn).
- `shavings_pile(col)`, `shavings_scatter(col)`, `sawdust(col)`, `curls(col)` (`curl_1..6` to lay by hand): origins on the floor under their middles.

## Cost
1920x1080, 32 samples, once the shaders are built (the first frame of a Blender run takes 5-40 s more): the bench alone about 1.5 s a
frame (the star close up about 2), the plane with its ribbon, the heap and motion blur 2.35 s. BENCH is 0.8 M triangles, TOOLS roughly 2 M (the plane alone 0.84 M), a ribbon 7 k.
Only the ribbon on the plane lets lamplight through its shadow (`wood_shaving_ash`); the curls lying about use the cheaper
`wood_shaving_ash_lying`, and the raw board casts no shadow of its own: together that took my workbench stills from about 6.5 s to under 3.

## Still wrong, or worth knowing
- As the ribbon falls at the end it passes the horn. A hand still holding the horn 5 to 9 frames after the stroke would be passed through.
- Its edges cut a millimetre or two into the cheeks of the plane deep in the throat, in the dark.
- Curls in the heap pass through one another here and there; it shows within about 30 cm against a strong light.
- With the sun low ahead of the camera the glare off the seat hides which board is ash and which is walnut. It is what oil does; a lower
  or higher camera brings them back.
- The scallops on the seat are faint: a lamp or sun from the front, across the boards, shows them; one from the end does not.
- Fine pores fade out with distance for a 50 mm lens at 1080p (Value node `PIXEL_ANGLE_x1000` in each wood material; halve it for 100 mm).
- `plank_raw` takes eight lanes, planed toward its own +X only.
- The stretchers' `axis` is plain down; really they go in with the legs, all four and the H together.
- The rag has one pose.
