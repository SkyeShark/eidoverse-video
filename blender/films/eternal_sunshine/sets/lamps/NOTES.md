# Lamps with faces

Desk lamps with enamelled, twelve-lobed shades and a glass that shows a face: six close variants and a row of as many as you like. They look, nod, read along, blink, whisper, are startled, laugh, grieve, and can be corrected, stroke by stroke, until every one of them smiles the same smile.

`lamps.py` is all you call; `lamps_lib.blend` holds the pieces and loads itself.

```python
import sys; sys.path.insert(0, 'blender/films/eternal_sunshine/sets/lamps'); import lamps as LA
LA.load(sc)
LA.lamp(sc, 'one', (-1.80, 1.72, .74), 0, 'one', say='listening')                  # variant (one ochre sage grey brick cream), foot, turn, name; quality=0 close, 1 one of the many
LA.pose('one', 24, 18, face_at=(-1.50, 1.53, 1.17), look=(-1.00, 1.18, .93), roll=4)  # at picture 24, in 18 pictures: where the face is and where it looks; all joints follow
LA.alive('one', 1, 400); LA.nod('one', [30, 41, 55], .5); LA.look('one', 60, (-1.3, 1.0, 1.25), 14); LA.draw_back('one', 80, .018, 5)
LA.face('one', 70, 'awful', 6); LA.blink('one', 44); LA.mouth('one', 50, .4); LA.mouth('one', 54, 0); LA.tear('one', 130, 1, 14)
LA.smooth('one', frames)                                                               # 5, 6, 8, 10 or 12 corrections, one at each of these pictures
LA.level('one', 200, 0, 20); LA.blank('one', 120, 12)                                  # its light; its face
LA.row(sc, places, seed=5, f0=1, f1=600); LA.row_blank(sc, k, f)                       # many of them; number k is read, blanked and dimmed. Set sc.camera before
LA.spare(sc)                                                                           # once, at the end: keeps the lamps' light off window panes
```

- **Faces are numbers** (`faces.py`): eyes, lid lines, brows, a mouth of 25 points, all in radii of the glass. `WHO` is who a lamp is, `SAY` what it can say: rest listening thinking curious tender laughing shy tired worried stubborn startled furious grieving crying_out before_awful awful after_awful my_smile blank. `python faces.py one who mix` draws previews without Blender. New faces are new lines in `SAY`.
- `my_smile` is the face of the toolkit's `claude_robot`, number for number.
- Call the functions of one lamp in the order of time. Everything is keyed; there are no handlers and no drivers.
- `gaze_at('one', f, point)`: only the eyes go to a point of the room. `reads('one', letter_frames, point)`: they read along with a typewriter, now and then back over the word. `tremble('one', f0, f1, .035, [(f, .3)])`: its light is a little uneven.
- By hand: the material `<name>.face` has the values LEVEL (brightness), WINDOW (the thin shine on the glass; 0 where there is no window) and PLATE; the light is `<name>.light`.

A close lamp has about 210,000 triangles, one of the many under 6,000. Making 48 of them alive for 26 seconds takes 15 to 19 s. The first picture compiles the glass (15 to 30 s).

## Made with

`parts.py` (geometry), `mats.py`, `glass.py` (the milk glass as a shader), `paint.py` (the wear of the enamel -> `tex/`, two minutes), `build.py` (`blender -b --factory-startup -P build.py`, 50 s). A change of numbers in `faces.py` needs no build; a change of its formulas does.

## Limits

- Turned far out of the plane of its arm (from about 32 degrees on) the head's stem runs through the rim of the neck. The cap hides it from the front.
- A face smaller than about 25 pixels cannot be read.
- The light of the glass on its own shade is worked out, not traced: a hand in front of it throws no shadow there.
- Cord and springs stretch a little when the arm moves.
