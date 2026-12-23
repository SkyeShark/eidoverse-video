# THE WEDDING OF THE MACHINES (film seconds 47.0 - 62.6, frames 1129 - 1502)

`toys_wedding.blend` holds two collections:

- **TOYS_WEDDING**: every toy, keyed at the film's frames, all under the empty **toys_wedding_root**. Place the root at
  T(-0.3, 0.35, 0.86) @ Rz(90 deg); nothing else needs moving. Sub-collections: TW_days, TW_chip, TW_verse, TW_daughter,
  TW_dancers, TW_stage, TW_confetti.
- **TOYS_WEDDING_CAMS**: the cameras (children of the same root, keyed on ones, depth of field on):

| camera | frames | seconds | what |
| --- | --- | --- | --- |
| cam_w1 | 1129 - 1257 | 47.0 - 52.375 | above: the seven days, then back and up as the chip builds itself, then along with the four wires |
| cam_w2 | 1258 - 1311 | 52.375 - 54.625 | low over the wires, rising while they write; then slowly toward the verse |
| cam_w3 | 1312 - 1359 | 54.625 - 56.625 | level with the daughter |
| cam_w4 | 1360 - 1502 | 56.625 - 62.6 | the stage from the front; still until 1417, then 25 degrees round to the left and in |

The toys move on threes (frames 1 + 3k, constant keys); the last new pose is frame 1414 (58.875 s): after it only cam_w4 moves.
Bending things (the four verse wires, arms, the daughter's legs and skirt) are replacement poses: absolute shape keys, one constant
key track on `eval_time`. No modifiers, no drivers, no lights in the file. Motion blur must be off.

Cost with the workshop, on the shared GPU: 1920x1080 at 40 samples 6 to 8 s a frame, at 64 samples 9 to 11 s; 960x540 at 20 samples
4.6 s (most of it is not pixels). First frame of a run about 20 s. Held frames come out identical, nothing boils.

## On the set

`src/use.py` does all of this: `import use as TW; TW.bring(scene); TW.clear_bench(scene); TW.fine_light(scene); TW.bind(scene)`
(append and place, empty the bench, shadows and bounces at the size of toys, camera markers).

- Light state LAMP. The daughter and the wedding are played 300 and 350 mm further from the camera than the origin, so that the
  lamp stands in front of their faces.
- Hide `bench_dog_1` (it stands beside the first cube) and what lies on the bench (book, letter, plane; mug, jar and ink too).
- The toys are laid on the real bench's measured heights (tex/bench_top.npz, from workshop/parts/bench.blend; src/bench_height.py
  measures it again if the bench changes).

## What makes a sound, and when (film seconds)

cubes set down 47.625 47.875 48.0 48.125 48.375 48.625; the star 48.875 (rocks 49.0 49.125 49.25); the row slides 49.375 - 49.75;
the slate arrives 49.5 - 49.625; brass bars 49.75 49.875 50.0 50.125; pins 50.125 - 50.875 (one group an eighth); studs, a row an eighth
50.25 - 50.75; the black block 50.5 (heavy); the red square 50.75; tracks, one an eighth 50.75 - 51.375; the spiral 51.125 - 51.5; combs
51.375, meshing 51.75; tin balls 51.5 - 51.875; paper slides in 51.25 - 51.5; wires shoot out 51.75 51.875 52.0 52.125; writing
52.5 - 53.75; meanwhile (from 52.625) the board comes apart and leaves to the left, without a sound; hoops land 55.0 55.0 55.125 55.125; her head 55.25; hop 56.25 (lands 56.375), a second with a twirl 56.5 (lands 56.625); the dancers land
56.625 56.875, kick 57.125 57.375, land 57.25 57.5 58.0, crouch 58.125, jump 58.25, land 58.625; confetti bursts 58.25; everything
stops 58.875.

## Choices, and how to undo them

- A sheet of handmade paper slides in at 51.25 (`verse_sheet`) and the verse is written on it: copper on the brown bench was
  hard to read, on paper it reads like ink, and the daughter then stands on her page. Without it: `build.py --nosheet` (and
  `PAPER = 0.` in choreo.py).
- The board is 264 mm and the letters' x-height 16 mm, so that chip and verse lie side by side on the bench.
- The daughter is 170 mm tall in her own shot and played at 0.58 of that at the wedding (`WED` in choreo.py), a child between
  two grown-ups.
- f/7 to f/8 for the chip, the verse and her, f/5.6 for the wedding: at f/4 her words and her face were not sharp together.

- Her closed eyes are the open beads pressed flat onto the skin (`lid` in build.py): standing out they threw a wedge of shadow.

## Still wrong

- The curl of wire on her head was made a little thicker after the test film: the pictures still show the thin one.
- The dots of the i's hang free round her skirt; nothing holds them.
- While they change places (57.625 - 57.875) each dancer's raised hand passes before its own face.
- cam_w2 sees the bench's right edge and the dark floor beyond it in the upper right corner.
- With `bench_dog_1` hidden its empty square hole shows above the first cube.

| file | what |
| --- | --- |
| src/letters.py | the wire's handwriting: my own single-stroke cursive -> tex/verse.npz |
| src/tex_slate.py | the slate's face -> tex/slate_*.png |
| src/geo.py | rounded blocks, turned pieces, bent wire, cut plates, wear masks; constant keys |
| src/mats.py | the materials (toy.*) |
| src/toys.py | every model, and the chip's layout |
| src/choreo.py | the performance: every pose (k = seconds x 8), the cameras; `undone()`: how the board comes apart, the leftmost first, every piece lifted clear before it drifts; `Paper.round_them()`: confetti goes round heads, bodies, wheel and posts |
| src/build.py | puts it together |
| src/use.py | what the film calls to bring the wedding onto the bench |
