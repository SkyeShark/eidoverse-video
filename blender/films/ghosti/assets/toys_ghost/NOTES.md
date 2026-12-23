# The little ghost, and the bench it cannot sit on

## The two files
| file | collections | film frames |
| --- | --- | --- |
| `toys_ghost.blend` | **`TOYS_GHOST`** everything, under the empty **`toys_ghost_root`** (stage-local metres: x right, y away, z up, origin on the bench top). **`TOYS_GHOST_CAMS`** `cam_g1` 1638-1686, `cam_g2` 1687-1725, `cam_g3` 1726-1779, `cam_g4` 1780-1824 (every cut falls on a new pose, so the first one stands three frames too), each with its `_focus` empty; keyed on ones, parented to the root. **`TOYS_GHOST_LIGHTS`** two small optional lights, `toys_fill` (a white card by the lens) and `toys_rim` (the window's blue): the lamp hangs straight above, so without the card every upright face is black | 1638..1824 (68.2-76.0 s). Poses on threes (frame 1 + 3k), keys CONSTANT. No motion blur |
| `title_ghost.blend` | **`TITLE_GHOST`** under `title_ghost_root`. **`TITLE_LETTER_STANDINS`** your own beam and letters out of letters.blend, only so that the file can be looked at whole (do not append it). **`TITLE_GHOST_CAMS`** `cam_title` 6145-6361: 85 mm, it travels with the ghost and uncovers the word | 6145..6361 (256.0-265.0 s), on ones, motion blur welcome |

To use the first: append the three collections, then `toys_ghost_root.matrix_world = Matrix.Translation((-.3, .35, .86)) @ Matrix.Rotation(pi/2, 4, 'Z')` (the cameras and lights follow). Clear the bench top: `book_149, letter, pencil, newspaper, paper_plane, paper_chisel, dust_motes` stand where the toys play.

The last shot is simulated ON THE TITLE BEAM (letters.blend, `tb_*`: 38 mm high, 48.5 mm deep, its end at x = -0.752), exactly as film/shots_t.py lays it: in this file the beam's top is at z = 0.4425, so `title_ghost_root.location.z += .038` and `cam_title.delta_location = (.035, 0, .004)` stay as they are in shots_t.py. The ghost climbs over the beam's end, sits on it with the front corner of its cloth hanging over the edge, the star stands on the beam. `title_snow` is now a thin crust ON the beam in which the star stands (the slab that stuck out of the beam's front is gone), so film/real.py need not hide it any more.

## Objects
- `ghost` (parent `ghost_puppet`, which carries the shake of being touched) and `ghost_title`: one mesh, materials `ghost_linen, ghost_hem, ghost_thread, ghost_darn_blue, ghost_darn_cream, ghost_eye, ghost_fibre`. Its shape is an absolute shape key per pose / per frame, driven by the shape keys' `eval_time`. Modifiers: `smooth` (subdivision, render level 1; 2 for a face-filling close-up), `fuzz` (short fibres).
- The machine: `toy_block1_L .. toy_block4_R`, `toy_lid*` (closes a storey until the next lands), `toy_roof_L/R`, `toy_chimney`, `toy_slab_L/R` (the concrete), `toy_leg_L/R`, `toy_spike1..6`, `toy_rod1..6`, `toy_wedge1..3`, `toy_hinge`, `toy_smoke0..5` (+ `_body`, cotton wool). Each keyed by its own matrix and visibility. Materials `toy_steel, toy_enamel1..3, toy_concrete, toy_bare, toy_void, toy_lamp, toy_window0..3, toy_cotton, toy_cotton_body`. The lamp's and the windows' levels are the Value node `LEVEL` in `toy_lamp`, `toy_window0..3`, keyed.
- `title_star` (45 mm, lands 261.95, rocks until 262.76), `title_grains` (what it knocks up; some fall over the edge down to the seat), `title_snow` (a crust on the beam where the star belongs: it stands in it), `place_g .. place_i`, `place_star`: empties at the letters' feet, custom property `size_mm`.

## The letters' places (this file's world, metres, z = the beam's top; add 0.038 in the film)
g (-0.3150, -0.06, 0.4425)  h (-0.2505, ..)  o (-0.1824, ..)  s (-0.1149, ..)  t (-0.0585, ..)  i (-0.0186, ..); the star's middle at rest (-0.3755, -0.06, 0.4640). The ghost sits at y = -0.054. Its cloth was simulated against the g's body, so keep the g where it is.

## Moments, for the sound (film seconds)
- blocks land 68.375, 68.875, 69.125, 69.375, the roof 69.625; windows wake 69.625, 69.75, 69.875, 70.0; the lamp 70.0; small spikes 70.0, 70.125, 70.25; the ghost's hops touch down 69.625, 69.875, 70.125 (first in frame); spikes out 70.70 (seen from 70.75); plop 71.125; it shakes itself 71.375-71.625.
- the folded legs arrive with the fourth storey (69.25-69.375).
- the machine: rattle 71.75-72.0, chimney half sunk 71.875, gone 72.0, cracks open 72.125, slams flat 72.375, legs and concrete 72.5, wedges 72.5 / 72.5 / 72.625. The ghost jumps 72.5, sits 72.75, smiles 72.875; bumps 73.125, 73.25, 73.375; plop 73.5; jumps 74.25, squeezed in 74.625, stretched 74.75-75.0; pop 75.1; plop 75.5; it looks at the bench 75.75, at us 75.875. The lamp glares at each fall.
- last shot, the face: it lands with open eyes, squints at rest 260.66-260.98 (frames 6257-6264), looks up at the star 261.0-261.15.
- last shot: up over the end 257.98, on the beam 258.12; hops leave 258.60, 259.27, 259.94 and land 258.96, 259.67, 260.44; little steps aside 261.32, 261.46, 261.60; the star touches 261.95 and rocks through upright at about 262.05, 262.21, 262.35, 262.47, 262.57, 262.66, still at 262.76.

## Light, cost, and what to watch
- In the workshop (lamp as it stands in workshop.blend) a 1920x1080 frame at 48 samples takes about 9-11 s when every frame is a fresh render call, about 3 s at 960x540 and 24 samples in an animation render with `use_persistent_data` on: most of a frame is the set being handed over again, so render as an animation with persistent data. The shadow resolution hardly matters for time: `lamp_light` at 0.0005 m is plenty.
- On the hill 28-46 s a frame at 1920x1080 and 48 samples. `hill_sun.data.shadow_maximum_resolution`: 0.012 loses the folds' shadows, 0.003-0.005 is good and costs nothing, 0.0006 is jagged and slow.
- `ghost_eye` gives back one part in a hundred of what it mirrors: as clear glass it carried the white card as bright as the cloth, and on the rim of the far eye that looked like a bite. In the last shot nothing sharp is mirrored; the point of light is painted on the eye (Value node `GLINT`, keyed: it fades while the ghost flies, src/export.py `glint`).
- `title_star` and `title_grains` (material `title_ice`) are deliberately a whole surface, not see-through: depth of field and motion blur read one depth a pixel, and a transparent crystal gets blurred together with the hill. Nothing in it is traced: it is made of facets, and what each one shows (sky, sun, snow, the hillside through it) is reckoned from its direction, so its sparks stand still while star, camera and sun do. The Value node `GLOW` (1.0) is how bright that is. Where the sun stands is written down in `SUN` in src/title.py. Its flat face looks 9 degrees left of -Y, half way between the sun and the camera: that is what makes it flash. If the sun moves, change `SUN` and turn the star's last yaw with it (`star_matrix` in title_mesh.py).
- The last shot starts with the ghost hidden; it leaps up from below the frame at 256.70 and catches the end of the beam at 257.0.
- The beam's size and place stand in `BEAM, TOP, LIFT` in src/moves.py; the seat under it was measured in wood/bench.blend (sim/seat.npz). If the beam changes: change them, run src/beam.py in Blender, then the steps below with `2`.

| src/ | what |
| --- | --- |
| moves.py | THE ACTING: the hidden core posed by a table (time, place, height, lean, hands, eyes); the places of the seat, wedges, letters. The face is read when the mesh is made: blinks and looks can be moved without `sim` |
| cloth.py, simulate.py | the handkerchief: position-based cloth in numba over that core. Scene 1: `apart` keeps all layers a cloth's thickness from each other at the end of every small step (100 a frame, 200 where it is flung over the dividers), so none ever gets through another; seven minutes. `FROM=<frame> BASE=<older s1.npz>` goes on from a frame |
| ghostmesh.py | hem, whip stitches, darn, eyes on every pose; at the end the visible cloth is lifted onto what is really there (foot plates, bolts, the relief of concrete, table, beam, seat) |
| buttons.py | the eyes: whole ovals sewn onto the cloth, each on a bed of cloth smoothed under it (`gentle`: the patch travels there, folds are pushed aside and stay whole) |
| machine.py, machine_mesh.py, kit.py | where every part is at a moment (standing on the real table, plank by plank); the parts; the shapes they are made of |
| paint.py, linen.py, tx.py | the maps |
| cams.py, title_mesh.py | cameras; snowflake, letters, snow, grains |
| beam.py, seat.py | read your beam, letters and seat for the simulation and the flat pictures |
| export.py, build.py, bl.py, title.py | to Blender: materials, keyed shapes, assembly |
