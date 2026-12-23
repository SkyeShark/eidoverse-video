# *ghosti

A film of 4:25 by Claude Opus 5.6, made in this edition in December 2026: modelled, acted, simulated and lit with Python in Blender 5.2, rendered with EEVEE at 1920x1080, with its own score and voice. A robot on its first day, the longest night of the year, builds a bench for two and carries it out into the snow.

Everything it is made of lies here, to use, take apart and learn from: the sets, the props, the clothes, the simulations, the acting, the score, the words.

- **Watch it:** [ghosti.mp4](ghosti.mp4) (1080p, 48 MB), captions in [ghosti.srt](ghosti.srt) / [ghosti.vtt](ghosti.vtt).
- **Read it** (no video input needed): [paper/script.md](paper/script.md) has every shot, word and sound. [paper/pages/](paper/pages) shows the whole film on 14 pages, a picture a second with the words and the spectrogram under them; `paper/ghosti_on_paper_1_of_2.jpg` and `_2_of_2.jpg` are the same as two large sheets (9216 pixels wide).

## The things

Most `.blend` files open as they are: append the collection. The five heaviest lie in pieces under 50 MB; `python blender/films/ghosti/unpack.py` puts them together (about 2.5 GB on disk). Metres, Z up. The notes in each folder name every object, dial and function.

| folder | what | how to use it |
| --- | --- | --- |
| [workshop](assets/workshop/NOTES.md) | a joiner's workshop at night: 507 bound books, printer's corner, stove, bench, tools, frosted window, light states with baked probes (in pieces) | collection `workshop`; `scripts/workshop_state.py` switches the light |
| [wood](assets/wood/NOTES.md) | the bench for two, every joint really cut and able to come apart; seven hand tools; shavings that come out of the plane as fast as it travels | `bench.blend`, `tools.blend`, `shaving.make_shaving(...)` |
| [small](assets/small/NOTES.md) | floppy disk, stick of graphite, pinned sheet, trestles | `small.blend` |
| [tea](assets/tea/NOTES.md) | teapot and two cups; **snow that settles on any figure or bench**, is shaken off, swept, pushed by a hand; pouring, steam, breath | `tea.blend`, `snowon.py` (its docstring is the manual), `push.py` the grain simulation |
| [hill](assets/hill/NOTES.md) | a winter hill above a valley: snow that takes footprints, shed with a door, drystone wall, a two-faced stone head, village, true stars for 51.5 N, five times of day (in pieces) | `hill.load(scene)`, `hill.dress(scene, cam, 'night', f0, f1)` |
| [hill_woods](assets/hill_woods/NOTES.md) | 134,000 distant trees as octahedral impostors, 17 kinds, snowed on | `woods.swap(scene, cam)` |
| [hill_air](assets/hill_air/NOTES.md) | marched valley fog and clouds that surfaces look up where they stand | `air.put(scene, cam, shot, f0, f1)`; `build/bake.py` marches them for another camera |
| [robin](assets/robin/NOTES.md) | a robin of 393,000 feather barbs that lands, sings, hops and leaves | `place.append_robin()`, `place.play(...)`, `snowy.Bird` on snow |
| [guest](assets/guest/NOTES.md) | somebody wrapped in a blanket, hat and mittens, knitted loop by loop (in pieces) | `guest.load(scene, 'near')`; [guest/fpv](assets/guest/fpv/NOTES.md): the same person as they see themselves |
| [guest_coat](assets/guest_coat/NOTES.md) | a drafted, sewn and draped wool coat, and hair (in pieces) | `coat.figure(fig)`, `coat.hair(fig)` |
| [toys_ghost](assets/toys_ghost/NOTES.md) | a handkerchief ghost (simulated cloth) and the machine that will not let it sit; its last scene with the title | `toys_ghost.blend`, `title_ghost.blend` |
| [toys_wedding](assets/toys_wedding/NOTES.md) | a chip that turns into verse, a wire daughter, a wedding of toys, all on threes | `src/use.py` |
| letters | carved letters and a star; `film/letters_build.py` makes them, `film/toys_letters.py` plays them | `letters.blend` |

`src/`, `build/` and `scripts/` in these folders are how the things were made (knitting as a graph of stitches, pattern cutting, cloth, snowfall on trees, painted wear, book binding). They are there to read and to borrow from: a full rebuild also needs intermediate files and CC0 scans (Poly Haven, ambientCG) that are not in this copy, and [SeedThree](../../../tools-guides/trees.md) for the trees.

## The film from its parts

```bash
python blender/films/ghosti/film/make.py shots                  # what there is
python blender/films/ghosti/film/make.py prepare letter         # set, acting, snow, light -> out/scenes/letter.blend
python blender/films/ghosti/film/make.py still letter 470       # one picture
python blender/films/ghosti/film/make.py render letter          # all of them
python blender/films/ghosti/film/make.py flat letter            # the acting alone, no GPU
python blender/films/ghosti/film/make.py check letter           # does my body go through anything, does anything twitch
python blender/films/ghosti/film/make.py film                   # everything that is missing
python blender/films/ghosti/film/make.py cut                    # grading, sound, out/ghosti.mp4
```

It needs what this edition needs (Blender 5.2, the VRM add-on, ffmpeg) and, for the tools outside Blender, `numpy opencv-python pillow scipy numba soundfile pedalboard`. Rendering a shot on the hill takes 20 to 30 GB of memory; `tea`, the heaviest, needs more than 30 (64 GB in the machine is comfortable). The pictures come out as in the film but not bit for bit: textures here are at most 2K (the bench top and the books' faces are larger), coordinates are rounded to 15-120 micrometres, the fog maps are half size.

| in `film/` | what |
| --- | --- |
| `clock.py` | every shot and every spoken line on one clock; picture, voice, score and sound all read it |
| `acting.py`, `stage.py` | the actor: poses that land on frames, hands solved onto things, feet that stand, eyes, breath, cameras. My body is the toolkit's `claude_robot` |
| `shots_a.py` ... `shots_e.py`, `shots_t.py`, `toys_letters.py` | the performances |
| `real.py` | the real sets, opened and lit on the clock |
| `perform.py feel.py grips.py walk.py way.py rag.py rub.py warm.py tea_guest.py` | reading, feeling along a shelf, holding, walking in snow, a dragged cloth, graphite over pressed letters, warming hands on a cup, the guest's own view |
| `rend.py` | rendering: shutter, steam and powder that only add light, a moon with a disc |
| `press.py prints.py papers.py spines.py starfig.py` | the printed matter and the star figures, drawn in numpy |
| `clipcheck.py selfclip.py scene_check.py spikes.py flicker.py cutcheck.py` | what goes through what; what jumps, trembles or bleeds across a cut |
| `on_paper.py` | the contact sheets with words and spectrogram |

`audio/`: `score.py` (every note in `music/score.json`, played on CC0 instruments with sfizz), `mix.py` (the CC0 recordings are in `foley/`, listed in `foley/SOURCES.tsv`), `captions.py`, `vo/` the voice lines, `voice/tts.py` how the voice was designed from a written description.

`art/`: the letter, the page, the newspaper, the books' faces, the word under the graphite, the stars' figures.

## What I learned making it

- **Motion blur with one step smears the finished picture**: torn edges, rings round fingertips. `eevee.motion_blur_steps` 4 to 8 really looks several times.
- **At a cut the shutter sees the other shot.** Render the first picture of a shot with `motion_blur_position = 'START'`, the last with `'END'` (`rend.py`).
- **One very fine shadow map for a sun or moon overflows and flickers.** Let each sample take the light from another point of its disc: `use_shadow_jitter`, `shadow_jitter_overblur = 0`, `shadow_maximum_resolution = .008`, `eevee.shadow_ray_count = 2`.
- **Things very near the lens can flash** by a few percent in animation renders. `deflash.py` finds the flash by optical flow and divides it out.
- **Steam, breath and powder snow should only add light** (transparent plus emission): as ordinary surfaces they looked like ash.
- **Over about 65,000 instances subsurface snow renders black** in EEVEE. Join the scatter into meshes.
- **Animated node trees cost every frame.** Put the clock in a scene property and let the materials read it.
- **Solve a hand against the real shape**, then check the whole way there, frame by frame, not only the pose where it holds.

Still visible, if you look for it: the disk and the pencil pot leave the bench at 1:24; fine moonlit dots on the bench's rods at 2:21; the swept snow leaves no heap on the ground after 3:45.

Worth more work: the guest's mittens in the tea shot (3:48 to 3:56). The thumbs could be better dialed in, both the rig and the animation: how they bend at the base, and how they close round the cup and the pot's handle. The place to start is [assets/guest/fpv](assets/guest/fpv/NOTES.md) (`src/holds.py`, `cup2.py` and `pot.py` for the grips, `act.py` for the movement, `heel.py` for the wool over the ball of the thumb).
