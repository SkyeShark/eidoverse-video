# THE GUEST AS THEY SEE THEMSELVES (tea, 228-236 s)

`fpv.blend` lies here in pieces: `python blender/films/ghosti/unpack.py` puts it together.

One body in one coat. The lens sits at its eyes; whatever they would see of themselves is there: the coat's front, the lap, both sleeves from the shoulder, the jumper in the cuff, the mittens, trousers and boots.
Nothing is posed in Blender. Everything is solved frame by frame first and then played.

| step | what it does |
| --- | --- |
| `src/holds.py`, `cup.py`, `pot.py`, `save_holds.py` | how the mittens hold the cup and the pot's handle: joints, wrist and thumb solved against the real pottery, within what a hand can do -> `data/holds.npz` |
| `src/cup2.py` | the grip that was chosen (g): the cup between the fingers on its far side and both thumbs on the outside of its near wall, nothing over the tea |
| `src/act.py` | the performance: hips, chest, shoulders, elbows, wrists, how far each hand is closed, pot, cup, eyes. Every value is a sum of minimum-jerk moves. Prints how smooth it is, how far each wrist bends and how much room each arm has |
| `src/mitts.py` | the knitting on every frame: carried by the hand, then settled on it and against what it holds |
| `src/coat.py` (`wool2.py`) | the whole coat of `guest_coat` sewn round this body and simulated through the shot, over the true shape of both knitted cuffs |
| `src/prep.py` | cloth with thickness, stitches, buttons; the fine sleeves of `guest_coat` laid on the garment by their shared pattern; jumper, trousers, boots |
| `src/heel.py` | wool spans the ball of the thumb: no bare knob, no notch at the wrist |
| `src/build_fpv.py` (Blender) | `fpv.blend`, collection `GUEST_FPV`: cages with one shape key a frame on an absolute clock, everything else sits on them. World space of the bench, nothing to place |

To change something: edit `act.py`, run it, draw `block.py <frames>` (a sketch, seconds), then `mitts.py`, `coat.py`, `prep.py`, `heel.py` and `build_fpv.py`. `mine.py` shows my own hands on the cup.
The film plays it through `film/tea_guest.py`: `cup_path`, `pot_path`, `eyes` (the camera), `load`, `alive`, `calm` and `lighter` (steam that trails behind a carried cup, is wiped away when it is lifted fast, and only ever adds light), `own_sky`. How I hold the cup: `film/warm.py` (`warm_solve.py` finds it, `warm_hold.json` keeps it).
`clear.py <from> <to>` tells how near the hands come to the cup (its opening counts as solid), `track.py <from> <to> <step>` where they are in the guest's own picture, `wrist.py L:<frame> R:<frame>` shows the wrists.

What decides the action: both hands on a cup that stands on the seat bend the left wrist to its limit, so the right hand lifts it alone and the left joins in front of the chest. The free foot of the cup is where my palm goes; then the right mitten opens, then the left. The right mitten sinks beside the cup, on its right in the guest's picture, and turns home to the lap only below the picture's edge: the thigh lies to the left of the cup in this view, and the straight way led right past the lens.
