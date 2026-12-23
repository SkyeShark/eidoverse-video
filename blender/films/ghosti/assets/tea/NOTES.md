# The tea, and the snow that settles on things

Deliverables: `tea.blend`, `snowon.blend`, `snowon.py`. Everything else here is how they are made.

## In a shot
    sys.path.insert(0, '.../blender/films/ghosti/assets/tea'); import snowon
Call each function AFTER everything it has to watch is keyed (my body, the pot, the cup, the bench). They look at time in a small side scene, so
they are quick in a heavy file (a second or two each; the sweep about 12 s, snow_on_me about 5 s). Everything is baked into meshes and node inputs:
any frame renders alone, the .blend carries it all. The light of the floating things and the sparkle read the hill's scene properties (`key_dir`, `px_ang`, `spk`, `spk_rough`):
call `hill.dress` / `hill.blend` as usual. `snowon.QUICK = True` before anything is made leaves the crumbs off, for flat rehearsals.

| call | what you get |
| --- | --- |
| `caps = snowon.snow_on_me(scene, h, frame)` | h = the character handle or its armature. Looks at the pose I hold at `frame` and lays snow where it would lie: dict `shoulder_l/_r`, `thigh_l/_r`, `hand_l/_r`, `heap`, `petal_00`..`petal_11` (a petal too steep or sheltered may be missing). Objects `snow_<name>`, collection `snow_on_me`, each a child of its bone. **`frame` decides where the snow lies**: give the pose my petals keep. If they open during the shot and nothing shakes them (`snowface`: folded at the start, open at the end) pass a frame near its END: at the low amounts of its beginning there are only grains anyway. `still=(f0, f1)` lays snow only on what faces up all through. `forearms=True` adds `forearm_l/_r` (for the long night, while my arms lie still; off by default) |
| `beds = snowon.snow_on_bench(scene)` | needs the bench's own objects in the scene, where they stand: dict `seat`, `crest`, `stretcher_left/_mid/_right`; clear from x -0.62 to -0.14 (`clear=(a, b)` or None). Same thing ready made: collection `snow_on_bench` in snowon.blend |
| `snowon.amount(caps_or_bed, v, f)` | THE KEYED VALUE, 0..1 (one object, a list or a dict). A bed keyed once is worked out once; while it grows it is worked out every frame (all of them together about 0.4 s a frame). 0 to 0.1: single grains; 0.1 to 0.35: a dusting that closes; then depth |
| `snowon.shed(scene, cap, f, push=None)` | at f the cap breaks loose (it keys the cap's own amount to 0 there). push = first shove in m/s, world; default a little outward and forward. Best 4 frames before the petal reaches the top of its lift. Collection `snow_shed` |
| `snowon.let_go(scene, caps, f0, f1, tilt=36)` | after your own sheds: every cap whose carrier tips more than `tilt` degrees from where its snow settled lets go by itself at that frame (petals 6 to 11 when they rise at the end of `sing`: without it their snow stands upright on them). -> {name: frame} |
| `snowon.sweep(scene, hand_fn, f0, f1, wide=1.0)` | hand_fn(f) = my palm's world matrix (x the fingers, z out of the palm: `S.a.palm_frame` as it is). A palm that passes less than 7 cm over the wood is taken to touch it. It clears a lane as wide as the hand lies across its way, about 20 cm; `wide=1.6` clears that many times more. Needs the bench and `snow_seat`. Collection `snow_sweep`. See "The sweep my arm can make" |
| `snowon.set_down(scene, f)` | f = about when the bench lands. With `leg_1`..`leg_4` in the scene it watches each foot: a rim, crumbs and powder when it lands, and again whenever it is dragged. Sits on `snow_path` if the hill is in the file. In every later shot: `snowon.set_down(scene, f0 - 60, powder=False)`, the rims alone, or the feet stand on the snow without a mark |
| `snowon.tea_set(scene, f0, f1, cup=S.cup, pot=(.13, .06, 205), other=(.40, -.08, 40))` | THE TEA THINGS IN ONE CALL: brings TEA in, puts `cup_1` on the path of the cup I hold (a function f -> matrix), stands the pot and `cup_2` on the seat at (x, y, yaw) (or on a function, or None = left out), fills the cups, steams cups and spout. |
| `snowon.level(tea_obj, v, f)` | 0 empty (no tea at all) .. 1 = 9 mm under the rim. The tea stays level when the cup tips |
| `snowon.pour(scene, spout_fn, cup, f0, f1, from_level=0, to_level=.8)` | spout_fn(f) = `snowon.spout(teapot matrix at f)`. Keys the level, the rings and where they start. Collection `tea_pour`. Where to hold the pot: `lip = snowon.lip_over(cup matrix, yaw)`, then `snowon.pot_at(lip, tilt, yaw)` is the teapot's matrix (tilt 58 to 64 pours) |
| `snowon.steam(scene, source, f0, f1, strength)` | source = the cup object, or a function f -> matrix: `lambda f: snowon.spout(M(f))` with `width=.007` for the spout. strength a number or [(frame, value), ...]. Collection `steam` |
| `snowon.breath(scene, matrix_fn, [f, ...])` | matrix_fn(f) = the mouth, x the way the breath goes; one puff at each frame. Collection `breath` |

## The sweep my arm can make
From my place (hips at x -0.51) my palm reaches x +0.15 on the seat, not further, and a lane along the bench can't be made with the fingers forward (the hand misses by 30 cm). What works, with a miss
under 6 mm: the arm out to my left, fingers pointing out along +X, palm toward the front, two strokes from the back of the seat to the front and over the edge, so that the snow pours off in front of the lens.
`src/strokes.py`: `stroke(S, a)` has the lines for the actor (left hand, spine, hips; its numbers are tuned), `STROKES` the frames; `snowon.sweep(scene, lambda q: a.palm_frame(q, 'left'), *STROKES, wide=1.6)`
clears x -0.12 to +0.38.

## In the film's shots (`film/real.py`, `dress_up`)
- `snowface`: `snow_on_me(sc, arm, F(174.3))`, the pose the petals end in; laid on the folded petals of f0 the snow would stand on their faces when they open.
- `sing`: after the six sheds, `let_go(sc, caps, f0, f1)`: petals 7 to 11 drop theirs as they rise (frames 4861 to 4863).
- `room`: the strokes above.
- `tea`, `hold`, `sun`: `tea_set(sc, f0, f1, cup=S.cup, other=...)`; the steam trails the cup when it moves and reaches my glass in `hold`.
- after `room` the bench still has snow where nobody touched it: `snow_on_bench(sc, clear=(-.72, .62))` in `tea`, `hold`, `sun` (crest, stretchers and the seat's far end stay white).
- every shot after `setdown`: `set_down(sc, f0 - 60, powder=False)`.
- `wheel`, `blue`, `sing`, `pulls`: `forearms=True` if you want them; then shed `forearm_l` with `hand_l` in `steps`.

## In the files
- `tea.blend`, collection **TEA**: `teapot` (origin: middle of its foot; spout to +X, handle to -X; 230 x 143 x 113 mm with the lid) > `teapot_lid` (child; origin on the ledge it sits on: lift it along its z); `cup_1` > `tea_1`; `cup_2` > `tea_2` (78 x 72 mm). Materials `tea_glaze`, `tea_liquor`. No images: every texture is computed from the masks the sculpt left on the vertices.
- `snowon.blend`: collection **snow_on_bench**, and every material and node group of the module (`snowon_*`).
