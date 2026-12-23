# THE GUEST, notes for whoever uses or continues it

`guest_near.blend` lies here in pieces: `python blender/films/ghosti/unpack.py` puts it together. What they see of themselves in `tea` is in `fpv/`. guest.py also knows two older files, 'hands' and 'figure', which the film does not use and which are not here.

## In a shot (guest.py does the keying; everything is ordinary keys on the rig's own action)
    import sys; sys.path.insert(0, '<this folder>'); import guest
    me = guest.load(scene, 'near')                           # the wrapped-up figure, already on the bench (bench space). 'near' sits at x +0.27, close enough that the lean nearly touches me at -0.46
                                                             # (don't slide them along the bench: the blanket lies on the curved crest rail of its own seat)
    guest.sun(me)                                            # 244 - 256 s: a sip, a look at me during the line about tomorrow, the lean; four breaths. Change any dial afterwards
    guest.hold(me, cup_2, 'cup')                             # their cup rides in their mittens
Loose pieces: `guest.place(hands, f, 'offer', at, yaw)` any hold anywhere, elbows found from the shoulders; `guest.pose`, `guest.play(rig, action, f0, speed)`, `guest.dial(me, f, lean=..)`, `guest.breathe`, `guest.puff`, `guest.air` (call last: breath stays where it left the mouth).
`scene.render.hair_type` must be 'STRIP' (load() sets it). Appending by hand works too: append the collection and the actions.

## guest_near.blend (x +0.27), collection GUEST (bench space)
`guest_rig`: dials `lean` 0..1, `sip` 0..1, `breath` 0..1, `yaw` (degrees, + toward me), `tip` (+ chin down), `roll` (+ toward me), `puff` 0..1 (age of the last breath, linear over ~76 f). They drive the bones AND the cloth.
Actions `g_sit` (240), `g_look_at_me` (150), `g_lean` (150, holds), `g_sip` (144); `g__arms_sip` belongs to the rig, leave it.
Objects: `guest_blanket` (+ `_nap`), `guest_fringe`, `guest_hat`, `guest_hat_brim`, `guest_cowl` (+ `_fibres`, `_inside`), `guest_pompom`, `guest_head` (a dark form, no face), `guest_body`, `guest_arm_L/R`, `guest_mitten_L/R`, `guest_lap` + `guest_button_0..2`, `guest_breath`.
Shape keys on blanket and fringe: `breath`, `lean_1..3`, `sip_1..3` (settled simulations).

## How it is made (src/)
- `charts.py` the knitting charts. `kgraph.py` knitting as a graph of stitches. `ksolve.py` dresses it on a hand. `mitten.py`, `poses.py` (the holds, solved against the real pot and cup), `hat.py`. `yarn.py` a real two-ply loop per stitch, its fibre map, the hairs. `sleeve.py`.
- `body.py` the body and its dials. `cloth.py`, `blanket.py`, `lap.py` the cloth. `prep_blanket.py` cloth -> mesh, fringe, nap, weave.
- `bl.py` Blender helpers and materials. `build_hands.py`, `build_guest.py`.

The nearer seat: the same from `body.py` on, with `GUEST_X=.27 GUEST_TAG=_near` in the environment and `blanket.py ... --out blanket_near --x .27`, `prep_blanket.py --src blanket_near`.
Textures: yarn, weave and border are drawn here; `cc0/` caban and herringbone wool from Poly Haven.
