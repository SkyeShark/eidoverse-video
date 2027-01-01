# Human Creator (WIP)

Adjustable adults for real-time scenes: a woman and a man with their own faces, bodies, ages, skin,
eyes, brows, hair and beards. It has its own entry point, so existing `Bestiary.create` scenes keep
their original models and controls. Part of the [Bestiary](../README.md); work in progress.

![Twelve strangers from this module's randomPerson, drawn in real time](people.png)

## Try it

From the repository root, follow the [installation guide](../../../docs/SETUP.md) and run

```sh
python eido.py doctor --gpu-only
deno run --allow-read eidoverse/bestiary/human_creator/check_assets.js
python eido.py render eidoverse/bestiary/human_creator/people.json --at 1.0
```

[people.js](people.js) is a group portrait of five strangers; change the seeds in `WHO` for others and `LIGHT` for an evening or a night.
[clothes.js](clothes.js) shows two people dressed from head to foot, [courier.js](courier.js) two messengers at night.

![Five strangers in a studio's light, a group portrait](group.png)

[portrait.json](portrait.json) is the smile study of the previous version and still runs.

## Make a person

Import the module during the native renderer's asynchronous setup, after it has installed
Three.js and the VRM helpers.

```js
const url = new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR);
const { createHumanCandidate, randomPerson } = await import(url.href);

const h = await createHumanCandidate({
    sex: 'F', age: 34, face: { seed: 611 },
    body: { height_cm: 168, bmi: 23, muscle: 0.5 },
    skin: { tone: 'tan', undertone: 'warm' }, eyes: 'hazel',
    brows: { shape: 'high_arch', thickness: 0.8 },
    hair: { style: 'ponytail', colour: 'darkbrown' }
});
scene.add(h.group);
// every frame, with the time in seconds
h.update(t);
```

`randomPerson(seed)` returns such options for a believable stranger: hair, brows and beard that go
with the age and the skin. The same seed is the same person, and anything given is kept:
`randomPerson(7, { sex: 'M', age: 62 })`.

The living person changes in place: `await h.setAge(60)`, `await h.setIdentity({ body: { bmi: 28 }, face: { seed: 9 } })`,
`h.palette({ hair: 'blonde', eyes: 'blue', makeup: 'evening' })`.

In a scene that is already running, `slices` makes somebody a few milliseconds at a time, between two pictures:

```js
const stop = new AbortController();
const h = await createHumanCandidate({ sex: 'M', age: 50, slices: { ms: 6, breathe: () => nextFrame(), signal: stop.signal } });
```

`breathe` is any function that gives a promise of the next free moment; `slices: true` takes the platform's own. The person is the
same to the last digit. `stop.abort()` ends the making and leaves nothing behind. `h.setIdentity(id, { slices })` does the same
for a change; a signal gives a change up only as long as nothing of it can be seen, after that it is carried to its end.

`h.dispose()` sends them away again and frees everything that was theirs alone; skin maps and hair pages stay for
the next person.

Each person picks their level of detail in `scene.onBeforeRender`. If your scene uses it as well, set yours after they have come
in and call the one you find there:

```js
const was = scene.onBeforeRender;
scene.onBeforeRender = function (...a) { was.apply(this, a); mine(...a); };
```

The creator makes adults. An age under 18 is refused with an error, in whatever part of a call it stands, and nothing has changed.

## Bodies

- `body: { height_cm, bmi, muscle, age }` (or `weight_kg`) is met exactly, by a model built on the ANSUR II survey.
- `seed: 12` in it draws a build of one's own: how far people of one height and weight differ in shoulders, hips, legs,
  arms, neck, hands and feet, and which of these go together, as the survey has it.
- By name, in centimetres: `shoulders_cm`, `chest_cm`, `waist_cm`, `hip_breadth_cm`, `hips_cm`, `thigh_cm`, `calf_cm`,
  `inseam_cm`, `upper_arm_cm`, `forearm_cm`, `neck_cm`, `neck_girth_cm`, `hand_cm`, `foot_cm`, and for the shoulders by themselves
  `shoulder_height_cm` (low or high on the neck) and `deltoids_cm` (across the arms). A value outside what
  people of that height and weight have is brought back to the range's end; height and weight stay.
- `flexibility: { raise: 5 .. 95 }` is how high the arms get, as a percentile of people of that age; nobody gets above 172 degrees.

## Hands

- At rest the fingers are lightly bent, each a little differently; a hand hangs by the thigh or, on somebody who sits, lies on the
  knee, and keeps out of the clothes and of the other hand.
- `h.holdArms('crossed')`, `'hips'` or `'heart'` crosses the arms, puts both palms on the hips or the right one on the breastbone, on
  this person's own body, at any age, over every top of the wardrobe; a hand that lies on cloth goes with it. `h.holdArms(null)` lets
  them hang again. `h.emote('arms_crossed', 4)` does it for four seconds, and `h.gestures` lists what there is. Known limits:
  somebody who sits only does the hand on the heart; over thick sleeves and hoodie folds fingertips stand off the cloth by one to
  four centimetres.
- `nails: { length: 0 .. 1, shape, polish }`: length from cut short to 15 mm more, shape `round`, `square`, `oval` or `almond`,
  polish `clear`, `nude`, `rose`, `coral`, `red`, `cherry`, `plum`, `navy`, `black`, `white` or any colour (`'#rrggbb'`).
  `gloss` goes from 0, matt, to 1, wet; `toes` takes `'same'`, `null` for bare ones, or a colour. Without a word they are short
  and natural, and the colour under them comes from the person's own skin.
- `h.setNails({ length: 0.4 })` changes a living person in under a millisecond, no shader is written; `h.setNails(null)` is short and
  natural again. Near by they are real plates, 1,264 triangles in one draw; from about 2 m on 504, far away painted.

## Mixed features

`sex` is the body a person starts from, no more. From there every feature moves freely:

- `mix: 0.5` carries face and body half way toward the other start, by measured averages; `mix: 0` to `1`. What is this person's
  own stays, so twelve people at one half are twelve different people.
- `mix: { jaw: 0.8, lips: 0, shoulders: 0.6 }` does it part by part: `face` (or `head`, `jaw`, `brow`, `eyes`, `nose`, `lips`,
  `cheeks`) and `body` (or `shoulders`, `chest`, `waist`, `hips`, `limbs`, `hands`, `neck`).
- `build: 'androgynous'`, also `androgynous_slight`, `_broad`, `_curvy`, `_athletic`, `soft_face_strong_frame` and
  `strong_face_soft_frame`: ready mixtures that come out alike from both starts.
- `body: { cup: 0 .. 1 }` from a flat chest to a full one and `body: { larynx_mm: 0 .. 9 }`, on both; beards, brows, lashes, make-up
  and all twenty-two hairstyles are open to everybody. `skin: { pores: 0.4 .. 1.6 }` from fine to coarse.
- `await h.setIdentity({ mix: { jaw: 0.4 } })` changes a living person.

About one in twelve of `randomPerson`'s strangers has features of both; `randomPerson(7, { mixed: 1 })` asks for one.

## Faces

- `face: { seed: 611 }` draws a person about the measured averages of women or men, with a spread a little narrower than
  the surveys'. The eyes' opening is drawn too.
- `ancestry: { white: 0.5, east_asian: 0.5 }` blends three measured averages (also `black`). It moves the average under
  a face; the person stays, and people within one population differ more than the averages do. `randomPerson` picks
  blends that go with the skin, the hair and the eyes.
- `sliders: { nose_breadth: 34, jaw_width: 118 }` sets any of 37 measures by hand, in millimetres or degrees, and holds
  the others: head (`head_length`, `head_breadth`, `head_height`, `vertex_to_menton`), face (`face_width`,
  `face_length`, `face_projection`), jaw and chin (`jaw_width`, `chin_height`, `chin_projection`, `gonial_angle`), cheeks
  (`zygomaxillary_angle`), brow (`brow_ridge`, `brow_overhang`, `forehead_slope`), eyes (`interpupillary`,
  `intercanthal`, `canthal_tilt`, `eye_opening`, `fissure_length`, `orbital_rim`), nose (`nose_breadth`, `nose_length`,
  `nose_protrusion`, `bridge_height`), mouth (`mouth_width`, `upper_vermilion`, `lower_vermilion`, `lip_projection`,
  `corner_drop`, `philtrum`) and ears (`ear_length`, `ear_breadth`, `ear_protrusion`, `lobe_length`, `ear_height`,
  `ear_tilt`). From 8 to 12.5 mm `eye_opening` is met within a quarter of a
  millimetre, beyond that the lids' own limits hold; the default woman's own is 9.5 mm, the default man's 9.6.
- `blend: { with: [{ seed: 12 }], nose: 1, eyes: 0.5 }` gives them somebody else's features, each by a share from 0 to 1:
  `forehead`, `brows`, `eyes`, `nose`, `cheeks`, `mouth`, `jaw`, `ears`, `skull`, or `all`. A donor is a face like any
  other (`seed`, `ancestry`, `sliders`); with several, `nose: [0, 1]` takes the second one's. The result is one whole face:
  lids, teeth and joints fit it, and the person's own age, body and sliders are laid over it.
- `pulls: { nose_tip: [0, 3, 5], jaw_angle: [6, 0, 0] }` shapes a face by hand: named points of the skin, each moved so many
  millimetres, out from the middle, up and forward, both sides alike. The skin around follows and the rest stays. The points:
  `nose_tip`, `nose_bridge`, `nose_root`, `nostril`, `philtrum`, `lip_upper`, `lip_lower`, `lip_corner`, `chin`,
  `chin_under`, `jaw`, `jaw_angle`, `cheekbone`, `cheek`, `eye_inner`, `eye_outer`, `under_eye`, `brow_inner`,
  `brow_middle`, `brow_outer`, `forehead`, `temple`, `ear_top`, `ear_lobe`, `crown`, `back_of_head`.
- `uneven: 1` and no face is its own mirror: a nose that leans, a chin a little aside, one brow, one ear, one corner of the mouth higher than
  the other, one cheek fuller. Or part by part, each from 0 (even) to 2: `{ strength, seed, nose, jaw, cheek, brow, eyes, lids, mouth, ears,
  moves }`; `moves` is how unevenly they smile, one side a little first and a little further. The sizes are those measured on healthy adults: laid
  on its mirror, a face differs by 0.76 mm on the mean (0.28 to 1.30 over 200 strangers). `randomPerson` gives one to everybody; without the word
  both halves are alike.
- `sockets: -1 .. 1.5` from hollow to open; young faces are open by themselves. `lid: { single, corner }`, each 0 to 1:
  a lid without a crease, a fold over the inner corner.
- `eyes: 'green'`, one of `dark_brown`, `brown`, `hazel`, `amber`, `green`, `blue_grey`, `blue`, `grey`, or a colour of your own;
  `eyes: { left: 'blue', right: 'brown' }` for two different ones.
- `pupil: 5` in millimetres (2 to 8); without it they get smaller with age. They are never quite still.
- `face: { teeth: { gap: 1.5, crooked: 0.4, canines: 0.5, length: 0.3, wear: 0.2, seed: 8 } }` gives them a row of teeth of
  their own: a gap in the middle (up to 3 mm), an uneven row, pointed canines, longer or shorter front teeth (-1 to 1),
  ground edges. `randomPerson` draws one for everybody.
- `teeth: 'A1'` (a dentist's shade, `A1` to `D4`, or `bleached`) or a number of years; without it they yellow with age.

## Expressions

```js
h.express('laugh', { amount: 0.8, for: 2 });     // comes, stays two seconds, goes
h.express({ browOuterUpLeft: 0.8 }, { for: 1 }); // or any mix of face controls
h.express(null);                                 // back to rest
```

By name: `smile`, `grin`, `laugh`, `angry`, `sad`, `surprised`, `afraid`, `disgust`, `doubt`, `wink`, `kiss`. `in` and `out` are the
seconds to come and go; every face does it a little unevenly, in its own way. Ask for it (and for `h.say`) once `h.update(t)` has run,
or give the second it begins at: `{ t0: t }`.

At full strength a face moves about as far as people's do: a smile takes the corners of the mouth some 10 mm out, up and back
(measured mean: 9), raised brows go up 6 mm, a frown brings them down by 5, each as a soft field over that person's own face,
with folds and lines.

All 52 face controls that phones and capture tools send (ARKit's names), next to VRM's presets (`happy`, `angry`, `sad`,
`relaxed`, `surprised`, `blink`, `aa`, `ih`, `ou`, `ee`, `oh`):

```js
const face = h.vrm.expressionManager;
face.setValue('mouthSmileLeft', 0.7);
face.setValue('cheekPuff', 1);
face.setValue('jawOpen', 0.4); face.setValue('tongueOut', 1);
```

Lids shut fully on every face, and the eyelids follow the gaze.

By themselves they blink, breathe and look about: small jumps of the eyes, now and then a look aside. Somebody who just stands sways a
little about the ankles, puts the weight on the other leg every ten seconds or so, and lets the head go a quarter of the way with the
eyes, as measured on people who stand. `idles: { blink: true, glance: false, stand: 0.5 }` switches the looks off and halves the
swaying; `h.idles({ stand: false })` stops it on the living person.

```js
h.lookTo([x, y, z]);                 // a place in the world
h.lookTo({ yaw: 70, up: 5 });        // or degrees, to their left and up
h.lookTo(null);                      // ahead again
```

They turn as people do: the eyes are there first, the head sets out a twentieth of a second later, then the chest and the hips, each as
far as the way asks for. `{ body: 0 }` as a second argument leaves chest and hips where they are, `{ quick: 1.5 }` hurries.
`h.setPerformance({ focusPoint: { offset: [x, y, z], weight: 1 } })` holds the eyes alone on something.

## Speech

```js
h.say('Good morning. Did you sleep well?');                    // from the letters alone: sounds, lengths, pauses
h.say('Slowly, please.', { rate: 120, loud: 0.6 });            // words a minute; 0.5 quiet, 1, 1.6 shouted
h.say({ text: 'Maybe five of us.', seconds: 4.2 });            // fitted to a recording of that length
h.say({ text: 'Maybe five of us.', envelope: { fps: 100, values } });      // laid over a recording's loudness
h.say({ phones: [['M', 0, 0.08], ['EY1', 0.08, 0.25], ['B', 0.25, 0.32], ['IY', 0.32, 0.5]] });     // exact times
h.say(null);                                                   // stop
```

Lips shut for M, B and P, the lower lip meets the teeth for F and V, W and "oo" are round. With it come small nods, brows, blinks
and breath (`{ life: 0 }` without them), and an expression stays: `h.express('smile', { for: 6 }); h.say('Welcome!')`. A word in
capitals is said, an abbreviation spelled: "I am NOT going", "the FBI", "8 AM". English for now; it makes no sound itself. The cheeks follow the jaw; how far is judged by eye. Known limit: on some mouths the tongue of a TH is only a thin line.

## Hair

Every style is a painted scalp, a low textured form and a few hundred alpha cards in one draw call. Waves are some thirty locks
of their own that lie over each other.
Hanging hair rides a small spring cage that keeps off the head, neck and shoulders. It shines in its own colour, lock by lock, and
black hair stays black beside its gleam.

| Style | Triangles near | at 40 m | Moves |
|---|---:|---:|---|
| `long`, `shoulder`, `bob` | 7,939, 6,015, 5,655 | 456 or less | springs |
| `long_bangs`, `bob_bangs` | 7,134, 5,194 | 600 or less | springs |
| `wavy`, `wavy_shoulder`, `wavy_bob` | 7,920, 7,773, 7,273 | 754 or less | springs |
| `ringlets` | 5,846 | 354 | springs |
| `ponytail`, `braid` | 5,298, 5,126 | 300 or less | springs |
| `box_braids`, `locs` | 5,308, 4,281 | 650 or less | springs |
| `cornrows` | 3,256 (F), 3,236 (M) | 656 | springs in the ends |
| `bun` | 4,950 (F), 4,726 (M) | 252 | with the head |
| `afro` | 4,654 (F), 4,635 (M) | 1,803 | with the head |
| `crop`, `swept`, `fade` | 3,005, 3,132, 2,785 | 577 or less | with the head |
| `pixie` | 3,099 (F), 3,089 (M) | 619 | with the head |
| `receded` | 1,289 | 543 | with the head |
| `buzz` | 792 | 558 | with the head |

All are there for both the woman and the man, fitted to each head. The bobs have bangs that grow out of the parting; `long_bangs` and
`bob_bangs` have a full straight fringe, cut to each person's own brows. `hair: { style: 'bob_bangs', fringe: 12 }` makes it 12 mm
shorter, anything from -14, into the lashes, to 25; `h.setFringe(12)` does it on a living person. It gives way to raised brows.
Colours: `black`, `darkbrown`, `brown`, `lightbrown`, `darkblonde`, `blonde`, `red`, `auburn`. Grey comes
by itself with age, first at the temples, and hair thins at the crown, on some people hardly, on others early;
`hair: { grey: 0.4, thin: 0.3 }` sets both by hand. `hair: 'none'` is a shaved head.

Any other colour is a dye: `hair: { style: 'bob', colour: '#2f5d8c' }`. Two more go on top, also on braids and locs:
`tips: 'blonde'` or `{ colour, from, to, amount }` for lighter ends, `highlights: 'lightbrown'` or `{ colour, share, amount }`
for single strands. On the living person: `h.palette({ hair: { colour: 'red', tips: null } })`, and `await h.setHair('bob')` is another cut
(`'none'` a bare head); colour, grey and tips stay as they are.

## Beards, brows, age

- `beard`: `none`, `shaved` (the shadow of a shaved jaw), `stubble`, `short`, `moustache`, `goatee`.
  Painted hairs in the skin and, from `short` on, up to 2,027 triangles of cards in one draw.
- `brows`: seven shapes (`soft_arch`, `straight`, `high_arch`, `rounded`, `low_heavy`, `fine_high`,
  `upswept`) with `thickness`, `density`, `height`, `arch`, `tail`, `spacing` and `asymmetry`. `brows: false` leaves them out,
  `h.setBrows(false)` shaves somebody who lives. Near by they are single hairs; as soon as a picture holds a person to the waist the
  skin carries them, without a triangle.
- `age` changes the shape of the face as well as the skin: lids, folds, cheeks, jaw line, ears and nose. Over 40
  the skin wrinkles as one: face, neck, chest and arms, each person in their own way by the face's seed, and
  tendons and veins rise on the backs of the hands. The neck is one picture read by the head's and the body's
  skin alike, so it has no seam. From the fifties on the back rounds and the head comes forward
  (`stance: 0 .. 1` sets it by hand), and they walk at their age's pace with shorter steps. Asked to walk
  slower, `walkTo(x, z, { speed: 0.8 })`, anybody shortens the step; `{ run: true, speed: 2.6 }` sets the run's own pace, and each
  stays until another is asked for. `gait: false` keeps the plain clip.
- `lips`: `natural` or a lipstick (`nude`, `rose`, `coral`, `red`, `berry`, `plum`, `balm`).
- `makeup`: `natural`, `everyday`, `evening`, `gold`, or `{ shadow, liner, blush }`, each by name, by colour or as
  `{ colour, amount }`; the shadow with `shimmer`, the line with `wing` and `lower`. Mascara is
  `lashes: { colour: 'mascara' }`. Nobody wears any by default.
- `lashes: { length, density, curl }` goes on top of a person's own: 1, 1 and 0 leave them as they are, `length: 1.2` is a fifth
  longer, `curl: 12` twelve degrees more.

## Clothes

Every garment is cut from a flat pattern, sewn, and hung on the creator's own woman or man by a cloth simulation. What ships is
a light skinned mesh with the folds, seams and hems in one picture, and the yarn or weave as a small tile over it.

```js
const h = await createHumanCandidate({ sex: 'F', outfit: ['socks', 'sneakers', 'jeans', 'tee'] });     // from the skin outwards
await h.dress({ wear: ['jeans', 'tee'], dye: { tee: 0x2a3f5c } });     // the living person changes; null takes everything off
h.dye({ tee: 0x7c2f3a });                                              // another colour, at once
h.wears();                                                             // { wear: [...], dye: { ... } }
```

| Garment | Triangles near, further, far (her) | (him) | Fabric, drawn thread by thread |
|---|---|---|---|
| `tee` | 8,198, 3,671, 2,364 | 8,932, 3,154, 1,913 | jersey, 84 wales in 60 mm |
| `longsleeve` | 11,572, 3,395, 2,383 | 11,020, 3,631, 1,976 | the same jersey |
| `hoodie` | 11,596, 4,873, 2,605 | 11,584, 4,760, 2,884 | sweatshirt cloth, brushed inside, with ribs and a plaited cord |
| `jumper` | 11,726, 3,594, 2,071 | 11,636, 3,542, 2,331 | two-ply wool, hand knit, with ropes and ribs, a stitch 4.5 mm wide |
| `dress` | 5,756, 2,011, 1,116 | | crepe, plain or printed with small flowers; a wrapped bodice, a waist tied with a belt, a long skirt that swings |
| `ribtop` | 3,372, 1,710, 1,063 | 3,390, 1,809, 1,142 | a fine rib knit, 1.6 mm from ridge to ridge |
| `ribtop_open` | 5,050, 2,218, 1,355 | 5,040, 2,319, 1,434 | the same rib knit, open at the back |
| `rainshell` | 11,494, 3,445, 1,487 | 11,481, 3,511, 1,631 | waxed ripstop, a shoulder of old lorry tarpaulin, ribbed neoprene, copper cord and one line of light |
| `courier` | 9,030, 3,491, 1,585 | 9,231, 3,222, 1,657 | dry twill, with rubber dots over the knees, webbing and an aluminium case |
| `jeans` | 10,452, 3,828, 1,610 | 10,644, 4,000, 1,939 | denim, a 3/1 twill, 25 warp yarns a centimetre |
| `sneakers` | 8,444, 2,124, 804 | the same | cotton canvas, with laces, eyelets and rubber |
| `socks` | 1,536, 448, 188 | the same | ribbed jersey |
| `strapboots` | 8,738, 3,666, 1,360 | 8,750, 3,720, 1,348 | oiled leather, with webbing straps, buckles and a rubber sole |

[clothes.json](clothes.json) shows two people from head to foot, [courier.json](courier.json) the Night courier on both; the renders below are these scenes from this folder:

```sh
python eido.py render eidoverse/bestiary/human_creator/clothes.json --at 1.0
```

![A woman with a full fringe in a flowered summer dress and sneakers, a man in a printed T-shirt and tartan trousers](clothes.png)

![Two messengers at night in slanting rain jackets with a line of light](courier.png)

- A garment follows the body: another height, weight or build takes it along, and it moves with every pose. Skin that lies under
  it in every pose is not drawn. Known limit: beside the outline of a wide sleeve a strip of skin a few millimetres wide can still
  show.
- What has a hood lays it over whatever is worn over it: a hoodie under a rain jacket shows its hood on the jacket's back, as people wear it.
- A sleeve slides down a raised arm and the hem rides up with it: with both arms up nothing hangs in a bag under them.
- An arm hangs on its sleeve: in a hoodie some four degrees farther out than without one. A cuff goes along with the hand that bends in it.
- Things worn together lie in layers and give way to one another: a jumper goes round the shirt under it, a hem hangs outside a belt and
  its loops, trousers fall over a boot's shaft. In a scene that is running, `h.dress(outfit, { slices: true })` does its work between
  two pictures. Known limit: bent far forward or deep in a squat a few square centimetres of the jeans can still show through a hem.
- Hanging hair lies on the cloth, over the shoulder, down the back or on the hood, holds still when the person does, and springs on it. Known
  limit: with both arms high up long hair, thick braids and locs still go into the sleeve.
- `outfit: ['strapboots', 'courier', 'ribtop', 'rainshell']` is an outfit of its own, the Night courier: somebody who carries messages
  across a city on foot, in the rain. A slanting rain jacket mended with old lorry tarpaulin and hand laid copper thread, one thin line of
  light along its edge, a ribbed top, work trousers with a case at the thigh, strap boots.
- `ribtop_open` is the ribbed top with an open back.

### Another cloth

The same jeans in tartan, the same pair in ten year old denim: a garment can be made of another cloth, and every yarn has a colour of its own.

![Six woven cloths on the same jeans, whole and near by: tartan, pinstripe, chalk stripe, glen check, herringbone, houndstooth](cloths.png)

```js
await h.dress({ wear: ['socks', 'sneakers', 'jeans', 'jumper'], cloth: { jeans: 'glen_check' } });
h.dye({ colours: { jeans: { blue: '#8a2f35' } } });                    // one yarn in another colour, in the next picture
```

Jeans take `tartan_red`, `tartan_moss_and_navy`, `tartan_black_and_white`, `tartan_mustard_and_brown`, `flannel_rust_and_moss`,
`flannel_night_and_bone`, `worsted_navy`, `flannel_grey`, `pinstripe`, `chalk_stripe`, `herringbone`, `houndstooth`, `glen_check`, `camel`,
`denim_black` and `denim_ten_years`. They are data, not pictures: the stripes of warp and weft and how the yarns cross
([human_cloth_woven_laid.js](human_cloth_woven_laid.js)); `worn: { jeans: 0.8 }` makes the brushed and the blue ones older.

The dress has `print: 'meadow'`, `'meadow_white'` or `'meadow_green'`.

### Pictures on clothes

![Four people in printed T-shirts: Soup Riot, She was a good Bing, You're absolutely right!, Eridu Lanes](prints.png)

```js
await h.print({ tee: 'soup_riot' });                                                   // one of ours, with its tour list on the back
await h.print({ tee: { picture: 'my_picture.png', at: 'chest', ink: 'water', worn: 0.3 } });       // your own
await h.patch({ jeans: ['mole', { patch: 'knives', at: 'right_thigh' }] });              // sewn on
```

Prints lie on `tee`, `longsleeve` and `hoodie`, patches on `jeans`. `at`: `chest`, `left_chest`, `right_chest`, `belly`, `back`, `neck`,
`left_sleeve`, `right_sleeve`, and `left_thigh` to `right_pocket` for patches; `cm` is the width on the cloth. `worn` runs from 0 (new) to 1 (a
hundred washes): the ink cracks where the cloth bends and flakes off where it rubs. Ours are `soup_riot`, `grandmother_of_knives`,
`nine_hundred_teeth`, `the_beige_death`, `eridu_lanes`, `mole_emperor`, `knife_drawer`, `glacier_mouth`, `cold_joint`, `still_out`,
`raked_gravel`, bands and places that do not exist, and two small greetings, `good_bing` and `absolutely_right`. All drawn for this wardrobe.

## Light

People need a portrait photographer's light more than anything else, and `human_portrait.js` brings one: two lamps, a sky, and the development of the
picture (contrast, exposure, saturation).

```js
const { createHumanCandidate, portraitWindow, portraitStudio } = await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
await renderer.init();
const studio = portraitStudio(renderer, scene, { light: 'evening', at: [0, 1.5, 0], reach: 1, portraitWindow });
const h = await createHumanCandidate({ sex: 'F' });
scene.add(h.group);
studio.expose([h]);
```

- `light`: `studio`, `window`, `evening`, `night`, or an object of your own with the fields of `LIGHTS`.
- `at`: the middle of the faces. `from`: the side the camera stands on, in degrees; 0 is in front of somebody who looks along +z.
- `reach`: half the width in metres that the key's shadow covers: 0.5 for one head, 1 for a group, 1.2 for a whole figure.
- `studio.expose([h, ..])` opens the lens for deep skin, as a photographer does: up to three quarters of a stop for one very deep face, the mean for a group.
- `studio.light('night')` changes the light later. `studio.follow(camera, target)`, called every frame, lets the lamps ride with a camera that is turned by hand;
  in a film they stand still.
- `develop(renderer, [contrast, stops, saturation])` lays only the picture's development on a scene that has its own lamps. `NeutralToneMapping` is made for
  products and presses deep skin toward black.

## As a file

```js
const bytes = await h.toFile({ kind: 'vrm', maps: 1024 });             // a Uint8Array: the living, dressed person for other programs
```

`kind: 'vrm'` is VRM 1.0 with humanoid bones, expressions, look-at and springs, `'glb'` the same person without them. Blender opens both. Skin
under cloth is left out, and where nothing is worn the body wears a plain suit. About 12 to 15 MB with maps of 1024. What our own runtime works
out in every picture (shaders, helper joints, shapes for every pose) becomes pictures, plain joints and shapes, so the file is right for somebody who
stands with their arms down and near it in other poses.

## Contents and limits

- The base files and the two skin packs are stored in binary parts under
  [the asset directory](../../../work/bestiary/human_creator). The [loader](read_asset.js) reads them
  directly; no conversion or Git LFS step is needed. `check_assets.js` compares them with their SHA-256
  values in [the index](split_assets.json). A sparse checkout also needs
  `work/bestiary/human/h3/material/lut/skin_lut_preint.f16`.
- At the distance of a portrait single pores break the skin's gleam, larger on nose, cheeks and chin than on the forehead and growing
  with the years; `skin: { pores: 0.4 .. 1.6, oil: 0 .. 1 }` has them finer or coarser, drier or oilier.
- The skin's layered material reads more than sixteen textures, so it needs an adapter with raised
  binding limits. The native renderer asks for them when it creates the device.
- The skin's maps take 42 MB of graphics memory per sex, block compressed (`skinMaps: 'game'`, chosen by itself
  where the device takes such textures; `globalThis.EIDO_BC` says so). `skinMaps: 'raw'` is the 324 MB film set.
- The body itself has four levels, chosen by its height in the picture: 42,940 triangles close up, 19,530 once she
  fits a 1080 picture, 8,200 below 367 pixels, 2,758 below 151 (the woman; the man is within 400). Whole edge loops
  were taken out of the quads, no vertex moves, and the inside of the mouth is drawn only behind parted lips.
  `h.setDetail('auto' | 0 | 1 | 2 | 3)` sets it by hand, `detail: false` leaves the levels out.
- Without an outfit bodies are plain skin: put your own clothing on them, or an opaque material as the example scene does.
  `h.underCloth()` smooths chest and navel where cloth lies over them; `h.underCloth('suit')` also spans the chest the way
  stretch cloth does, for an opaque suit over the whole body. `h.underCloth(false)` takes either back.
  The outfits and robot hands of the older humans do not fit this version.
- In harsh back light the ends of light hair can look dry. Without temporal antialiasing fine hair ends keep a little grain; ordinary 4x antialiasing is enough for the rest.

See [third-party sources and notices](../THIRD_PARTY.md) for model and measurement credits.
