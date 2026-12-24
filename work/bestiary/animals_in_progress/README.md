# Animals in progress

> **WIP.** These animals are still being made: what you find here is a usable checkpoint of each one. Shapes, colours,
> file names and joints will change. What is still wrong with an animal stands beside it.

Realistic animals built for real time, part of [Creature Creator v2](../../../eidoverse/bestiary/README.md). You ask for one
by name, and it comes with its joints, its coat, lighter versions for the distance and its own way of moving. Wings, horns,
hides and machine legs can go from one to another.

## First steps

In a scene script's `setup()`:

```js
const { create } = await import(new URL('bestiary/runtime/bestiary.js', EIDOVERSE_DIR).href);

const coyote = await create({ species: 'coyote', auto: false });
scene.add(coyote.group);                     // life size, in metres; feet on y = 0, looking along +z
coyote.speed(0.8);                           // metres a second: 0.8 walks, 2.2 trots, 3.2 lopes, 6 gallops
```

Then call its `update(t)` in every frame, `t` in seconds. Without `auto: false` the engine does that by itself.
`Bestiary.species` lists every name. Small animals come in life size too: `size: 'hero'` shows them large.

Some of the pictures show a checkpoint a few hours older than the file.

| | | |
|---|---|---|
| ![Grey wolf](grey_wolf.jpg) | ![Coyote](coyote.jpg) | ![Brown bear](brown_bear.jpg) |
| Grey wolf | Coyote | Brown bear |
| ![Red deer stag](red_deer_stag.jpg) | ![Red deer hind](red_deer_hind.jpg) | ![Red deer calf](red_deer_calf.jpg) |
| Red deer stag | Red deer hind | Red deer calf |
| ![Desert bighorn ram](desert_bighorn.jpg) | ![Llama](llama.jpg) | ![African elephant](african_elephant.jpg) |
| Desert bighorn ram | Llama | African elephant |
| ![Entelodont](entelodont.jpg) | ![Platypus](platypus.jpg) | ![Desert cottontail](cottontail_rabbit.jpg) |
| Entelodont | Platypus | Desert cottontail |
| ![Brown rat](brown_rat.jpg) | ![Red-tailed hawk](red_tailed_hawk.jpg) | ![Komodo dragon](komodo_dragon.jpg) |
| Brown rat | Red-tailed hawk | Komodo dragon |
| ![Desert tortoise](desert_tortoise.jpg) | ![Arizona alligator lizard](alligator_lizard.jpg) | ![Tiger shark](tiger_shark.jpg) |
| Desert tortoise | Arizona alligator lizard | Tiger shark |
| ![Mexican redknee tarantula](tarantula.jpg) | ![Bold jumping spider](jumping_spider.jpg) | ![Giant desert hairy scorpion](desert_hairy_scorpion.jpg) |
| Mexican redknee tarantula | Bold jumping spider | Giant desert hairy scorpion |
| ![The scorpion under ultraviolet light](desert_hairy_scorpion_ultraviolet.jpg) | ![Tarantula hawk](tarantula_hawk.jpg) | ![Honey bee](honey_bee.jpg) |
| The scorpion under ultraviolet light | Tarantula hawk | Honey bee |
| ![Monarch](monarch.jpg) | ![Luna moth](luna_moth.jpg) | ![Yucca moth](yucca_moth.jpg) |
| Monarch | Luna moth | Yucca moth |
| ![Eastern firefly, the female answers](firefly.jpg) | ![Water strider](water_strider.jpg) | ![Earthworm](earthworm.jpg) |
| Eastern firefly, the female answers | Water strider | Earthworm |
| ![The wolf's five coats (an earlier checkpoint)](grey_wolf_coats.jpg) | ![A bear with a ram's horns](horned_bear.jpg) | ![A coyote with a hawk's wings](winged_coyote.jpg) |
| The wolf's five coats (an earlier checkpoint) | A bear with a ram's horns | A coyote with a hawk's wings |
| ![Stag, ram and llama on machine legs](machine_legs_with_hooves.jpg) | ![A llama on one machine foreleg](machine_foreleg.jpg) |  |
| Stag, ram and llama on machine legs | A llama on one machine foreleg |  |

## The animals

32 of them load by name.

| Animal | `species` | What it does | Still wrong |
|---|---|---|---|
| Grey wolf | `grey_wolf` | walks, trots, gallops, sits, sniffs, howls, snarls, curls up to sleep | the ruff is too sleek; when he howls his neck is a smooth pipe |
| Coyote | `coyote` | walks, trots, lopes, gallops, sits, sniffs, howls, yawns | near by: torn edges under the paws, a hard black corner in the eye, the root of the raised tail; a dark bar on the shoulder like a badge |
| Brown bear | `brown_bear` | walks, ambles, gallops, sits, stands up, sniffs, rubs his back | the outer locks are too long, pale and glossy |
| Desert cottontail | `desert_cottontail` | grazes, hops, bounds, stretches, washes, stands up to look | the ears are too pale when light comes through them |
| Brown rat | `brown_rat` | walks, trots, gallops, sniffs, sits up, eats out of his hands, washes | the coat is too even; dark smudges at bent knees and elbows |
| Llama | `llama` | walks, paces, gallops, grazes, lies down, chews, threatens to spit | near by the eye looks like a glass ball; the white legs look like cotton |
| Desert bighorn ram | `desert_bighorn` | walks, trots, gallops, climbs, leaps over gaps, grazes, lies, threatens | the horns are too smooth from a distance |
| Red deer stag | `red_deer` | walks, trots, gallops, grazes; his antlers are a mesh of their own | grazing, the neck bends in one arc like a trunk (being mended); from the side the body is a barrel without a clear thigh; antler tips too white |
| Red deer hind | `red_deer_hind` | walks, trots, gallops, grazes, looks up | grazing, the neck bends in one arc like a trunk (being mended); the iris is too light |
| Red deer calf | `red_deer_calf` | walks, trots, gallops, grazes, looks up | grazing, the neck bends in one arc like a trunk (being mended); the hair on the crown stands up like a brush |
| African elephant bull | `elephant` | walks, fans his ears, displays, drinks, dozes; the trunk swings, feels, sniffs, reaches | from a distance the face loses its form |
| Entelodont | `entelodont` | a beast that died out in the Miocene: walks, trots, gallops, roots, threatens, lies | a dark hollow in the lower lip; an ear laid back sinks into the neck |
| Platypus | `platypus` | walks on her knuckles, swims, dives, gets wet and dries, glows under ultraviolet light | on land the bill looks like grey plastic with a thick rim |
| Desert tortoise | `desert_tortoise` | walks, draws in and comes out again, looks about, bites | too dark, with a scowling brow |
| Komodo dragon | `komodo_dragon` | walks low and high, runs, basks, rests, rises, tastes the air | the deepest folds of the neck are too black |
| Arizona alligator lizard | `alligator_lizard` | walks, flees like a snake, basks, threatens, holds on in twigs, drops her tail and grows another | each scale has one flat colour with a hard edge |
| Red-tailed hawk | `red_tailed_hawk` | sits, takes off, flaps, glides, circles, lands, folds his wings | bill and open mouth are angular; from below the feathers of the belly end like a saw |
| Tiger shark | `tiger_shark` | swims, turns, dives, circles, follows with her eye, bites | the shut mouth is one clean line; the lower jaw is too smooth |
| Honey bee, worker | `honey_bee` | walks, flies, lands, drinks, cleans herself | the eyes are dull, the legs too thick |
| Mexican redknee tarantula | `tarantula` | walks, feels about with her front legs | thighs and head shield are too black to show their form |
| Tarantula hawk | `tarantula_hawk` | a wasp that hunts tarantulas: walks, flies, lands, drinks, flicks her wings | the shut wings are stiff; the feelers bend in straight pieces |
| Giant desert hairy scorpion | `scorpion` | walks, threatens, stings, glows under ultraviolet light | when she threatens, the near arm swings out too far |
| Bold jumping spider | `jumping_spider` | walks in darts, turns to look, crouches, leaps with a thread behind her, cleans herself | the pattern on her green jaws is too busy |
| Water strider | `water_strider` | rows over the water, turns, jumps, cleans itself; needs a pond from `water_skin.js` for its dimples | nothing we know of |
| Eastern firefly | `firefly` | sits, walks, opens his wing cases, flies, flashes, lands; the female answers | the pale rim of the wing cases is too even |
| Monarch butterfly | `monarch` | sits, drinks, opens his wings, flies, lands | near by the body is too black to show its form |
| Luna moth | `luna` | rests, warms up, flies, lands | the wings are too flat and too bright |
| Yucca moth | `yucca_moth` | sits, flies; given a flower, she gathers pollen and carries it to the next one | a broken dark line along the upper edge of the wing; fine lines in the blur of the beating wings |
| Earthworm | `earthworm` | crawls, feels about, goes into his hole, opens his mouth | from afar the glints on his skin run together |
| Octopus | `octopus` | crawls, changes colour; an older shape, a new one is being made | the arms are too straight and move stiffly |
| Axolotl | `axolotl` | stands, walks, swims | the legs bend at too sharp an angle |
| Stag beetle | `stag_beetle` | walks; also in crystal, ice and armour (`variant: 'crystal'`, `'ice'`, `'cyborg'`) | head and jaws are too smooth |

Still being made, and not public yet: house cat, horse, domestic pig, ground pangolin, roadrunner, western gull, hen, rooster, chick, harvester ant, big-headed ant, carpenter ant, leafcutter ant, ant queen, strobilisk (an animal that does not exist). `create()` says so when you ask for one of them.

## Telling them what to do

Every order holds until the next one. What an animal does is a function of time, so a frame reached by a jump is the frame
reached step by step.

| Who | Orders |
|---|---|
| **four legs**: wolf, coyote, bear, rabbit, rat, llama, bighorn, stag, hind, calf, elephant, entelodont | `c.speed(m/s)`, `c.turn(rad/s)`, `c.walkTo(x, z)`; `c.animal.pose(name, { in: seconds })`, `.look(yaw, pitch)`, `.ears("back")`, `.mouth(degrees)`, `.yawn()`; elephant: `.trunk("sniff")` |
| **reptiles**: Komodo dragon, tortoise, alligator lizard | `speed`, `turn`, `walkTo`; Komodo dragon `c.animal.pose("bask")`, `.tongue("now")`; tortoise `c.animal.hide()`, `.come()`; alligator lizard `c.bask(true)`, `c.flee(x, z)`, `c.threaten({ from })` |
| **swimmers**: platypus, tiger shark | platypus `c.water(height)`, `c.walk()`, `c.swim()`, `c.dive(0.35)`, `c.rest()`; shark `c.swimTo(x, y, z)`, `c.circle(x, y, z, r)`, `c.depth(-2)`, `c.bite()` |
| **fliers**: hawk, honey bee, tarantula hawk | `c.fly(height)`, `c.land()`; hawk `c.flight.plan([...])`; bee also `speed`, `walkTo`; wasp also `speed`, `walkTo` |
| **small lives**: monarch, luna moth, yucca moth, firefly, water strider, jumping spider, earthworm | `c.life.programme([...])`, a list of acts; one act more for firefly, water strider, jumping spider, earthworm: `c.life.do(act, t)`; for monarch, luna moth: `c.life.fly([[x, y, z]], { land })` (a flight needs a landing) and `c.life.sit(seconds)`; the yucca moth only follows a programme; the acts stand at the heads of `wing_life.js`, `flower_life.js`, `firefly_life.js`, `strider_life.js`, `jumper_life.js`, `crawl.js` |
| **the others**: tarantula, scorpion, stag beetle, axolotl, octopus | `speed`, `turn`, `walkTo`; scorpion `c.gait.controls.play("sting")`, `("guard")` |
| **stances** for `c.animal.pose(...)`, besides `stand` | wolf `sit`, `watch`, `sniff`, `howl`, `snarl`, `curl`, `lie`; coyote `watch`, `low`, `sniff`, `howl`, `yawn`, `sit`, `sit_howl`; bear `watch`, `sniff`, `up`, `sit`, `rub`; rabbit `watch`, `sit`, `graze`, `stretch`, `rest`, `up`, `wash`; rat `alert`, `sniff`, `sit`, `rest`, `up`, `eat`, `wash`, `grip`; llama `watch`, `graze`, `flank`, `spit`, `lie`; bighorn `watch`, `graze`, `flank`, `lie`, `flehmen`, `threat`, `gather`, `perch`, `rear`, `lunge`; stag `watch`, `graze`; hind `watch`, `graze`, `look_up`; calf `watch`, `graze`, `look_up`; elephant `alert`, `display`, `drink`, `doze`; entelodont `watch`, `threat`, `root`, `lie`, `sniff`; Komodo dragon `bask`, `rest`, `raised`, `upright` |

```js
coyote.animal.pose('howl');                  // and later pose('stand')
coyote.walkTo(4, 2);                         // metres in the scene

const shark = await create({ species: 'tiger_shark', auto: false });
shark.speed(0.9); shark.turn(0.3); shark.bite();
const hawk = await create({ species: 'red_tailed_hawk', auto: false });
hawk.fly(6);                                // leaves his perch and circles six metres over it; hawk.land() brings him back
const platypus = await create({ species: 'platypus', auto: false });
platypus.water(0.25); platypus.swim();             // the water's surface 0.25 m over her ground
const lizard = await create({ species: 'alligator_lizard', auto: false });
lizard.speed(0.04); lizard.dropTail({ at: 0.2 });       // her tail comes off; regrowTail() gives her a new one
const scorpion = await create({ species: 'scorpion', size: 'hero', auto: false });
scorpion.ultraviolet(1); scorpion.gait.controls.play('sting');        // or 'guard'

// insects, spiders and the worm follow a list of acts: millimetres, degrees and seconds of life
const spider = await create({ species: 'jumping_spider', size: 'hero', auto: false });
spider.life.programme([{ at: [0, 0], heading: 20 }, { stand: 1 }, { walk: { to: [40, 10] } }, { face: [80, 60] }, { crouch: 0.6 }, { thread: 1 }, { jump: { to: [80, 60] } }]);
const worm = await create({ species: 'earthworm', size: 'hero', auto: false });
worm.life.programme([{ hole: [0, 0], heading: 30, out: 60 }, { feel: 2.5 }, { crawl: { to: [80, 40] } }, { rest: 1 }, { touch: 1 }, { home: true }]);
const moth = await create({ species: 'luna', size: 'hero', auto: false });
moth.life.programme([{ sit: 3, at: { at: [0, 0, 0] } }, { fly: [[0, 0.4, 0.8]], land: { at: [0.6, 0.2, 2] } }, { sit: 4 }]);        // places in metres of the scene; a flight needs a landing
```

A whole hive in a few draw calls, for what is small on the screen:

```js
const hive = await Bestiary.swarm({ path: 'work/bestiary/bee/honey_bee_rig.glb', coat: 'work/bestiary/bee/coat_honey_bee_pile.glb', n: 60, level: 2 });
scene.add(hive.group);
const up = new THREE.Vector3(0, 1, 0);
// in every frame, i = 0 .. 59: where each one stands (metres), which way she looks, how far she has walked
hive.update(0, (i, t, o) => { o.p.set((i % 10) * 0.03, 0, Math.floor(i / 10) * 0.03); o.q.setFromAxisAngle(up, i); o.walk = 0.02 * t; });
```

## Remixing them

| What | Who | How | Cost | Still wrong |
|---|---|---|---|---|
| Wings of a hawk, laid on the wearer's own back | any animal with a back; tried on coyote, wolf, bear, llama, stag, axolotl | `wings: true` | about 10,000 triangles, 2 draw calls | every wearer gets the hawk's brown; on short coats the first feathers lie like loose scales; spread, the tips break into thin lines, and the coat behind the shoulder ends in a hard edge |
| Horns of a ram | brown bear, llama | `wearHorns(c, { as })` | 3,562 triangles and their hair, 4 draw calls | only these two heads have a seat yet |
| Hide of a Komodo dragon | any animal; best on short coats | `hide: "komodo", coat: false` | one picture for everybody | an animal built to lie under long fur looks like it wears a sack |
| Plates of the alligator lizard | any bare skin | `plates: true` | no file, no triangles | tried in numbers, not yet looked at on everybody |
| Steel blue of the tarantula hawk | any skin or shell | `sheen: true` | no file, no triangles | nothing we know of |
| Other coats | wolf, rat, stag, llama, entelodont | wolf `fur`: grey, rust, dark, black, white; rat `fur`: wild, black, grey, white, hooded; stag `fur`: wet, summer, dark, sand; llama `colours`: brown, cream, black, grey, patched; entelodont `colours`: dusk, ochre, night | mixed when the animal is made | none we know of |

```js
const winged = await create({ species: 'coyote', wings: true, auto: false });
winged.wings.fold(0, 0.6);                    // 0 spread .. 1 shut, in 0.6 seconds; winged.wings.beat(true) flaps
const { wearHorns } = await import(new URL('bestiary/runtime/horns.js', EIDOVERSE_DIR).href);
const bear = await create({ species: 'brown_bear', auto: false });
const horns = await wearHorns(bear, { as: 'brown_bear' });      // horns.remove() takes them off
const scaled = await create({ species: 'red_deer', hide: 'komodo', coat: false, auto: false });
const plated = await create({ species: 'axolotl', plates: true, auto: false });
const blue = await create({ species: 'tarantula', sheen: true, auto: false });         // the tarantula hawk's steel blue
const black = await create({ species: 'grey_wolf', fur: 'black', auto: false });     // another coat of his own
```

### Machine legs, arms and eyes

Ask for a limb and a side: `'L'`, `'R'` or `'both'`, the wearer's own left and right.

| Part | Limb | Who | Triangles | Still wrong |
|---|---|---|---:|---|
| Foreleg with a paw | `foreleg` | wolf, coyote, bear, rabbit, llama, axolotl | 11,300 to 13,000 each | locks at the collar look pressed on from near |
| Legs with hooves | `foreleg`, `hindleg` | stag, hind, ram, llama | 12,000 each | the short hair at the collar is cut too evenly |
| Digging legs and lens eyes | `foreleg`, `eye` | stag beetle | 8,000 each | nothing we know of |
| Forearm with hand | `arm` | grown people | 10,900 each | the thumb points stiffly forward |

```js
const half = await create({ species: 'grey_wolf', cyborg: { foreleg: 'L' }, auto: false });
const stag = await create({ species: 'red_deer', cyborg: { foreleg: 'both', hindleg: 'both', style: 'black_gold' }, auto: false });
stag.cyborg({ style: 'copper' });                      // another look later on
const digger = await create({ species: 'stag_beetle', cyborg: { foreleg: 'both', eye: 'both' }, auto: false });
const woman = await create({ species: 'human', sex: 'F', age: 30, cyborg: { arm: 'R' }, auto: false });
```

Looks (`style`): `family` (white ceramic and titanium, as drawn), `black_gold`, `gold_black`, `ivory_gold`, `copper`, plain
colours such as `ivory`, `red`, `blue`, `celadon`, and more in
[`cyborg_styles.js`](../../../eidoverse/bestiary/runtime/cyborg_styles.js). Machine parts are for grown people only: `create()`
refuses them for anybody under 18.

## What each one costs

Triangles near by with hair, then the body's lighter versions; draw calls near by; memory of all its pictures on the
graphics card with their smaller copies, uncompressed.

| Animal | Triangles | Lighter versions | Draw calls | Pictures, MB | Joints | Files, MB |
|---|---:|---|---:|---:|---:|---:|
| Grey wolf | 43,511 | 6,875 / 2,828 / 736 | 4 | 151 | 133 | 16.7 |
| Coyote | 41,581 | 6,884 / 2,854 / 738 | 4 | 151 | 118 | 16.1 |
| Brown bear | 45,849 | 5,322 / 2,278 / 930 | 4 | 151 | 67 | 17.6 |
| Desert cottontail | 19,826 | 3,154 / 1,052 | 3 | 83 | 115 | 8.0 |
| Brown rat | 17,794 | 3,034 / 748 / 504 | 3 | 60 | 138 | 6.9 |
| Llama | 44,664 | 7,880 / 2,226 / 1,086 | 4 | 148 | 76 | 16.3 |
| Desert bighorn ram | 26,994 | 9,060 / 3,364 / 768 | 5 | 140 | 69 | 9.6 |
| Red deer stag | 36,497 | 11,122 / 3,210 | 5 | 151 | 69 | 13.2 |
| Red deer hind | 29,468 | 7,358 / 2,350 | 4 | 144 | 65 | 8.5 |
| Red deer calf | 25,264 | 7,358 / 2,350 | 4 | 144 | 65 | 7.5 |
| African elephant bull | 23,966 | 15,200 / 4,370 / 1,142 | 2 | 143 | 93 | 12.2 |
| Entelodont | 30,888 | 13,250 / 4,296 / 540 | 4 | 107 | 74 | 6.7 |
| Platypus | 26,024 | 6,424 / 1,968 / 468 | 4 | 131 | 63 | 9.2 |
| Desert tortoise | 10,810 | 4,988 / 1,540 / 610 | 3 | 84 | 45 | 6.3 |
| Komodo dragon | 24,064 | 8,288 / 2,404 / 684 | 2 | 134 | 143 | 15.3 |
| Arizona alligator lizard | 15,440 | 4,162 / 1,380 / 338 | 1 | 67 | 94 | 4.7 |
| Red-tailed hawk | 25,168 | 9,481 / 2,187 / 629 | 3 | 134 | 175 | 11.0 |
| Tiger shark | 14,560 | 5,168 / 1,526 / 366 | 1 | 50 | 43 | 1.9 |
| Honey bee, worker | 19,896 | 2,628 / 882 / 460 | 4 | 93 | 97 | 8.6 |
| Mexican redknee tarantula | 28,446 | 6,678 / 2,191 | 2 | 48 | 94 | 14.1 |
| Tarantula hawk | 11,970 | 3,086 / 888 / 388 | 3 | 84 | 99 | 7.7 |
| Giant desert hairy scorpion | 14,962 | 5,872 / 1,694 / 430 | 2 | 67 | 89 | 4.1 |
| Bold jumping spider | 9,408 | 2,968 / 1,170 / 310 | 2 | 56 | 80 | 5.7 |
| Water strider | 6,014 | 1,935 / 652 / 232 | 2 | 52 | 52 | 2.7 |
| Eastern firefly | 6,964 | 2,160 / 640 / 246 | 3 | 59 | 74 | 2.9 |
| Monarch butterfly | 11,916 | 1,780 / 368 | 3 | 121 | 124 | 7.7 |
| Luna moth | 12,428 | 1,814 / 488 | 4 | 121 | 124 | 8.4 |
| Yucca moth | 7,958 | 2,000 / 400 | 1 | 67 | 137 | 4.2 |
| Earthworm | 6,346 | 2,309 / 616 / 112 | 1 | 25 | 52 | 1.3 |
| Octopus | 29,901 | 9,900 / 2,448 | 6 | 110 | 203 | 14.5 |
| Axolotl | 19,874 | 6,597 / 2,448 | 3 | 63 | 132 | 9.3 |
| Stag beetle | 19,898 | 6,554 / 2,447 | 3 | 117 | 104 | 22.3 |

## Files

Models are plain glTF 2.0 and open in any viewer: [`models/`](models/) holds `<name>_WIP.glb` and, for a coat of hair cards,
`<name>_fur_WIP.glb`. A viewer shows shapes, joints and base pictures; the look in the renders also needs the materials of
the runtime. The next checkpoint overwrites a file under the same name.

Older files that stay until better ones come: `tabby_cat`, `horse` and `harvester_ant` (they only stand; load them by
`path`), `cyborg_forearm_and_hand`, `cyborg_lower_leg`, `cyborg_leg_with_a_hoof`, `cyborg_hind_leg_with_a_hoof`,
`cyborg_leg_with_a_split_hoof` (single left parts, to look at) and `cyborg_plates_for_the_stag_beetle` / `_axolotl` (plates for the
back, laid on by [`plating.js`](../../../eidoverse/bestiary/runtime/plating.js)).

```js
const M = 'work/bestiary/animals_in_progress/models/';
const horse = await create({ path: M + 'horse_WIP.glb', auto: false, coat: { path: M + 'horse_fur_WIP.glb' } });
const { wearPlating } = await import(new URL('bestiary/runtime/plating.js', EIDOVERSE_DIR).href);
const beetle = await create({ species: 'stag_beetle', auto: false });
await wearPlating(beetle, { path: M + 'cyborg_plates_for_the_stag_beetle_WIP.glb', style: 'black_gold' });
```

## How they are made to move and to look

Everything is in [`eidoverse/bestiary/runtime/`](../../../eidoverse/bestiary/runtime/); the head of each file explains its calls.

- **Walking and running:** `quadruped.js` for four legs, with `leap.js` (rabbits), `rodent.js` (tail, whiskers, hands), `trunk_life.js`
  (trunk, ears, soft feet) and `rough.js` (uneven ground, jumps); `sprawl.js` and `squamate.js` for lizards, `shelled.js` for tortoises,
  `insect_life.js` and `hinge_legs.js` for six and eight legs. No recorded clips: a foot stays where it came down.
- **Air and water:** `bird_flight.js`, `insect_flight.js`, `wing_life.js` (butterflies and moths), `swim.js`, `paddler.js`, `strider_life.js`
  with the water's skin in `water_skin.js`.
- **Small lives:** `jumper_life.js`, `firefly_life.js` and `firefly_meadow.js`, `flower_life.js`, `crawl.js`; `swarm.js` for many of one kind.
- **Coats and skins:** `coat.js` (hair cards), `velvet_cuticle.js` (short pile in the pictures), `wet_coat.js`, `wolf_coat.js`, `rat_coat.js`,
  `coat_colours.js`, `tone_coat.js`; `scaled_skin.js`, `lizard_skin.js`, `horn_scales.js`, `thick_hide.js`, `bristled_hide.js`,
  `scorpion_shell.js`, `steel_pile.js`, `insect_wing.js`, `plumage.js`; `animal_eye.js`.
- **Worn parts:** `worn_wings.js`, `horns.js`, `plated_skin.js`, `cyborg_sides.js`, `cyborg_styles.js`, `cuff_hair.js`, `mech_foreleg.js`,
  `mech_forearm.js`, `plating.js`.
- **For every animal:** `body_lod.js` picks the lighter version by the size on the screen; `true_motion.js` keeps a walking
  animal sharp under temporal anti-aliasing.

The wings of the monarch and the luna moth also exist alone, for anything:

```js
const load = async (path) => {
    const b = Deno.readFileSync(path);
    return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
};
const { dressWings } = await import(new URL('bestiary/runtime/insect_wing.js', EIDOVERSE_DIR).href);
const wings = await load('work/bestiary/lepidoptera/monarch_wings_rig.glb');
dressWings(wings.scene);
scene.add(wings.scene);
```
