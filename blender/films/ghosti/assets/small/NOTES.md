# THE SMALL THINGS

`small.blend`: metres, Z up, every picture packed, no lights or cameras. Append a collection or its objects.

| collection | objects | origin |
| --- | --- | --- |
| FLOPPY | `floppy` | middle of its underside, lying flat; label up (+Z), its text and the shutter toward +Y |
| TRESTLES | `trestle_1`, `trestle_2` | floor, under the middle; the beam along Y, its top at 0.4600. They sit at (-0.45, -1.02, 0) and (0.45, -1.02, 0) |
| GRAPHITE | `graphite` | its middle, long axis X; the rubbed face is flat at z = -0.0065 |
| PINNED_SHEET | `sheet_pinned`, `pin_1`..`pin_4` (its children: top left, top right, bottom left, bottom right) | middle of the sheet, its own XY plane, +Z to the viewer |

## Using them

**floppy.** Shape key `tab_closed`: 0 (as delivered) the write window stands open, 1 the little tab covers it. On a real 3.5-inch disk it is the
OPEN window that forbids writing, so open means nobody may overwrite her. Label text is upright with the shutter at the top, as on real ones.

**graphite.** The rubbed face touches the paper when the origin is 6.5 mm above it: in `word()` the height .0072 becomes .0066.

**sheet_pinned.** It is shaped for that very wall (boards and nail heads measured). The boards stand at x = 2.701, not 2.68, so hang it with

    o.matrix_world = Matrix.Translation((2.7012, -.52, 1.60)) @ Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0))).to_4x4() @ Matrix.Rotation(-1.6 * D2R, 4, 'Z')

(also stored on the object: `o['place']`). UV layer `uv` is exactly sheet()'s. Its material `sheet_paper` carries your four pictures from art/word
wired as in rub_material(..., True), with bare paper on the back; node `now` (Value) is the time 0..1. rub_material() on it works too.
If you repaint art/word, run the build again or reload those four images.

In my `sheet_paper` the graphite is a little blinder than in rub_material (roughness .56, metallic .12), because the small hard lamp washed the
left half of the word out. No nail or board touches the paper (the nearest nail head stays 0.3 mm behind it).

**trestles.** The seat of the upside-down bench lies on both beams (0.7 mm of air over the beams, because the seat is dished); nothing else touches.
trestle_1's front right foot (+X, -Y) is the mended one. From the camera in shots_b.leg() (aimed at z 1.08) neither trestle is in the picture: the
frame ends above them. Aimed at (.32, -.76, .80) their upper halves show; at (.12, -.86, .50) both are whole.

**Small shadows.** The lamp's shadow texels are 1 mm, which gives a scalloped edge under things this small. For close shots:

    for n in ('lamp_light', 'shadow_light'): L = bpy.data.objects[n].data; L.shadow_maximum_resolution = .0002; L.shadow_filter_radius = 1.0

| file | what |
| --- | --- |
| src/floppy_shape.py | the disk's outlines |
| src/floppy.py, tex_floppy.py | the disk; its label, moulded marks, scratches |
| src/graphite.py, tex_graphite.py | the graphite |
| src/sheet.py, sheet_shape.py, measure.py | the sheet and pins |
| src/trestles.py, tex_trestle.py | the trestles |
| src/shop.py | shared mesh helpers; build.py, check.py |

Hidden: the pill on the disk's underside, where a real one says ASSEMBLED IN U.S.A., says ASSEMBLED FROM POEMS. The graphite's stamp has a twelve-petalled star beside 6B.
