# The robin

`robin.blend`, collection **`robin`** (no lights, no cameras, no image files: every material is procedural). Metres, Z up,
the bird faces -Y, its left is +X. Origin = the highest line of the rail its feet hold. 13 cm bill to tail.

## Put it in a shot
```python
import sys; sys.path.insert(0, '<this folder>'); import place
rig = place.append_robin()                                  # or append the collection `robin` and the actions by hand
ends = place.play(rig, [('land', 101), ('perch', None), ('sing', None)], x=0.28, bench=bench_root)
# NLA strips one after the other, on assets/wood's crest rail x metres from its middle; ends = [(clip, first, last frame)]
```
The toes are solved to the bench's crest: 26 mm thick, top edges rounded at 11.2 mm, leaning back 14 degrees.
Move, turn or key the object `robin_rig`; everything follows. Keep its scale at 1.

On a rail with SNOW on it: `snowy.py` (this folder). `snowy.Bird(scene, rig, x, bed)` stands it on the bed `snow_crest` instead of the wood under it, works its clips out anew for that
(`land`, `perch`, and the film's own `sing_to_me`, `look_up_to_me`, `guest`), and `press(frame, stands)` gives the bed the print of its real toes. `snowy.stamp` presses anything into the bed, `snowy.hand` a hand.
`film/real.py`, `BIRD_SNOW`: the shots that use it. Draw with `scene.render.hair_type = 'STRIP'` always: as strands every barb is a pixel wide and the bird grows bristles.

## Objects
| object | what |
| --- | --- |
| `robin_rig` | the armature; every action is on it |
| `robin_plumage` | the contour feathers: 393 000 barbs as curves, riding on the skin through Geometry Nodes. The modifier input `Density` (0..1) thins them for a far shot |
| `robin_body` | the skin under them (shape keys `sleek`, `breathe`, `throat`, driven by the control bones) and the feathered arm of the open wing |
| `robin_blades` | 42 modelled feathers a wing and 12 in the tail |
| `robin_head_parts` | bill, mouth, tongue, eyes (iris behind a cornea), lids |
| `robin_foot.L/.R` | shank and toes in one skin, claws |

## Actions (24 fps; each keys every channel, so no clip leaks into the next)
| action | frames | |
| --- | --- | --- |
| `land` | 38 | in from +X and above; feet take the rail at 15, wings folded by 22, puffs up by 34 |
| `perch` | 240 | head turns at 20, 49, 64, 111, 143, 167, 184, 207, 228; a rouse (every feather up, a shake) 66-104; blinks at 57 and 161; bobs at 33, 152, 192. Loops |
| `sing` | 256 | four phrases starting at 5, 72, 149, 209. Its sound is `sing_robin.wav` (start it on the action's frame 1) |
| `look_left_up` | 72 | looks up to its left at 8, cocks its head at 19, holds, looks away at 59 |
| `hop` / `hop_right` | 28 | 12 cm along the rail in two hops, toward +X / -X. The bird ends 0.12 m from its origin: move `robin_rig` by that for the next clip (`place.play` does) |
| `leave` | 32 | looks round, crouches, lets go at 11, out of a close frame by 17, away toward -X and up |

All clips begin and end in one pose (P0); `land` begins and `leave` ends in the air. Wing beats have 12 keys a frame:
render flight with motion blur, `eevee.motion_blur_steps = 8` (3 is enough for the rest), shutter 0.5.

## The song
`sing_robin.wav`: four phrases cut from the film's own CC0 recording (freesound 853039) to this action. `sing_timing.json`:
phrase starts and ends, 100 note onsets (seconds and frames), and per frame the bill's opening, the throat and the voice's
loudness (0..1; bill 1 = 44 degrees). To use only part of it, cut in a pause: frames 57-68, 135-145 or 199-205.

## Controls for posing by hand
`ctl_fluff` location Y: 0 = puffed against the cold, +0.010 = sleek, -0.004 = puffed to the limit. `ctl_ruffle` Y: +0.010 =
every feather on end. `ctl_breathe`, `ctl_throat` Y: +0.010 = full. `head`, `jaw`, `neck1-3`, `tail`, `r1-r6.L/.R`,
`lid_lo`, `lid_up`, toes `II_1.L`... are ordinary bones. Wings are best keyed through `src/solver.py` (one number opens them):
add a function of the frame to `src/motion.py`, as the others are written, and run it with `--only <name>`.

`robin_geo.py` the measured body, colours, rail; `plumage.py` feathers; `parts.py` bill, eyes, feet; `materials.py`,
`plume_nodes.py`, `solver.py` (a state -> every bone), `motion.py` (the clips).

## What it costs (1920x1080, RTX 5090 laptop, the bird about half the frame's height)
A still: 1.2 s at 64 samples. A film frame at 24 samples: 1.5-2 s with `motion_blur_steps = 1`, 3.5 s with 8 (every step
re-evaluates 1.7 million curve points on the CPU, so a crowded machine doubles this). 7 GB of RAM at the peak. For a far shot set
the plumage modifier's `Density` to 0.4 and widen nothing else.

## Light
Render with `scene.render.hair_type = 'STRIP'`. The eyes are glossy and mirror your world: a bright patch of sky or a lamp in front of
the bird gives them their light; with nothing to mirror they go flat black. A sun 10-20 degrees off the lens's axis behind the bird
brings the light through the outline of its feathers.

## Still wrong
- Closer than about 40 cm at 100 mm the breast reads as fine brush strokes: the barbs are there, their hooks and barbules are not.
- The toes fit this crest. On a flat or thinner perch they will float or sink; the angles are in `parts.py` (`on_rail`).
- From dead ahead in bright surroundings the edge of the cornea catches a thin pale line.
- Held still, the open wing shows its simplifications (soft underwing coverts, a plain wrist); in motion it does not.
- In the rouse some feathers pass through their neighbours for a frame or two.
- (The feet press into snow only through `snowy.py`.)
