# THE GUEST'S COAT and the hair at their neck

`coat.blend` lies here in pieces: `python blender/films/ghosti/unpack.py` puts it together. The film uses `coat.figure` and `coat.hair`; the sleeves for the mittens (`coat.hands`, `coat.tea`) belong to an older file of the guest that is not here.

A straight, roomy winter coat of slate-blue heather melton: drafted flat, meshed, sewn round the body and draped in the film's own poses. `coat.blend` holds the result, `coat.py` puts it on.

## In a shot
    import sys; sys.path.insert(0, '<this folder>'); import guest, coat          # guest = ../guest
    # the tea, 228 - 236 s
    fig = guest.load(scene, 'figure'); guest.eyes(fig); coat.figure(fig)          # through their eyes: only the lap of the coat, its stitching and the knees show
    hands = guest.load(scene, 'hands', at=(.38, 0, .445)); pot_at = tea_guest.play(guest, hands, K, teapot)      # film/tea_guest.py
    coat.hands(hands); coat.tea(hands)                                            # the real sleeves and the lap; their cloth runs on the film's clock (frames 5461 - 5664)
    # the sunrise, 244 - 256 s
    me = guest.load(scene, 'near'); guest.sun(me); coat.figure(me); coat.hair(me)
Other uses: any hold (`guest.pose`, `guest.place`) needs only `coat.hands(hands)`: the folds follow the rig's own dials. For the two spare performances key the cloth beside them:
`guest.play(hands, 'mitt_give', f0, speed); coat.play(hands, 'give', f0, speed)`; the same with `'mitt_pour_tea'` / `'pour_tea'`. `coat.tea(hands, shift=n)` if the shot moves by n frames.
`guest.eyes` before `coat.figure` (that is how it knows to hide the body and lay the lap back), `coat.figure` before `coat.tea` (it keys the lap too). `scene.render.hair_type = 'STRIP'` (set by the module).

**If the pour or the cup's path changes** (`film/tea_guest.py`) the cloth must be simulated again, or the cuffs will pass through it (about twelve minutes on one core, no GPU).

## In coat.blend (nothing in it points at the guest's rigs; coat.py ties it on)
| collection | what |
| --- | --- |
| `GUEST_COAT_HANDS` | `sleeve_L/R_cage`: the cloth's middle surface with every keyed shape (hidden in renders; it moves with the bone `fore_L/R`); dials on it: `tea`, `give`, `pour_tea` = the performance's own frame number, 0 = off. Seated on it by the node group `coat_seat`: `sleeve_L/R` (cloth, rolled and turned hem, lining), `sleeve_L/R_trim` (strap, horn button, every stitch as thread, a few snow crystals and drops), `sleeve_L/R_fuzz` (hairs), `sleeve_L/R_jumper` (a dark rib deep in the cuff) |
| `GUEST_COAT_FIGURE` | `guest_lap_cage` with the shapes `lean_1..3`, `sip_1..3`, `breath`, `tea` (the lap laid back for their own eyes) and `tea_<frame>` (it gives way to the arms); `guest_body_coat`, `guest_lap_coat`, `guest_lap_trim` (stitching, lower buttons), `guest_body_trim` (upper buttons), `guest_lap_legs` (trousers, boots); `guest_arm_L/R_cage`, `_coat`, `_trim`: sleeves with nine shapes along `sip`. The names are the stand-in's own on purpose: `guest.eyes` hides what it should |
| `GUEST_HAIR` | `guest_hair`: strands as curves, on the bone `head` |

The wool can be turned without rebuilding: in `coat_melton` and `coat_melton_far` the value nodes `k_light` (brightness, 1), `k_heather` (how mixed the fibres are), `k_sheen`.

## What was done so that it could be anybody
One straight coat with no waist, no shaping at bust or hip, dropped shoulders and a wide sleeve; slate blue, plain thread, horn; hair to the jaw, brown, pressed by the hat. From behind the blanket covers all of it but a finger's breadth of hair.

## How it is made (src/, system Python unless it says Blender)
- `pattern.py` the draft in centimetres. `mesh2d.py` a flat piece -> even triangles. `wool.py` the cloth (position based, grain, bending, thickness, friction).
- `export_poses.py` (Blender) the hands' rig frame by frame -> `data/poses.npz`. `hands.py --clip tea,give,pour_tea,holds --side LR` the sleeves -> `data/sim_*`. `slip.py` lets the shoulder give so that the hem stays at the wrist.
- `detail.py` the melton fibre by fibre, the lining's twill, the sewn sleeve's relief (seams, puckers, hem, the strap's dent, worn-in creases, pills) -> `textures/`. `trim.py` strap, button, stitches, snow.
- `prep_hands.py` simulation -> cage, shapes, visible cloth. `figure.py` the whole coat sewn on the seated body under their blanket; `figure_sleeves.py` its sleeves along the sip; `lap_tea.py` the lap under the two moving arms; `prep_figure.py`; `hairdo.py`.
- `build.py` (Blender) -> `coat.blend`. `mats.py` the materials.
