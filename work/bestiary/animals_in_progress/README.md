# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. Tarantula, honey bee, monarch, luna moth, tiger shark, light versions of octopus,
> axolotl and stag beetle, and a cyborg foreleg are in the runtime (see below); all the others are here as WIP model files,
> exactly as far as they have come.

New species for [Creature Creator v2](../../../eidoverse/bestiary/README.md): realistic animals built for real time, on
the same skeleton and joint conventions as the finished bases, so that limbs, wings, heads and cyborg parts can later be
exchanged between them.

| | | |
|---|---|---|
| ![Grey wolf](grey_wolf_game.jpg) | ![Coyote](coyote.jpg) | ![Brown bear](brown_bear.jpg) |
| Grey wolf in his winter coat | **New:** coyote | Brown bear |
| ![Six cats](tabby_cat.jpg) | ![A tabby cat's face](tabby_cat_face.jpg) | ![Cottontail rabbit](cottontail_rabbit.jpg) |
| Six cats out of one file: fifteen coats, each a row of numbers | the tabby, close | **New:** desert cottontail rabbit |
| ![Bay horse](horse.jpg) | ![Thirteen coats of the horse](horse_coats.jpg) | ![Desert bighorn ram](desert_bighorn.jpg) |
| Horse, bay | his coats, painted while the engine runs | Desert bighorn ram ([leaping up his slope](desert_bighorn_leap.jpg)) |
| ![Red deer stag](red_deer_stag.jpg) | ![The stag's face](red_deer_stag_face.jpg) | ![Red deer calf](red_deer_calf.jpg) |
| Red deer stag in October | his face | **New:** his calf; the hind is among the models too |
| ![African elephant](african_elephant.jpg) | ![African elephant, walking](african_elephant_walk.jpg) | ![Llama](llama.jpg) |
| African elephant bull | in the middle of a step | Llama |
| ![Desert tortoise](desert_tortoise.jpg) | ![Komodo dragon](komodo_dragon.jpg) | ![Alligator lizard](alligator_lizard.jpg) |
| **New:** desert tortoise, looking out | **New:** Komodo dragon | **New:** Arizona alligator lizard |
| ![Platypus](platypus.jpg) | ![Tiger shark](tiger_shark.jpg) | ![Red-tailed hawk](red_tailed_hawk.jpg) |
| **New:** platypus, frames of her first swim | Tiger shark, in the runtime: `species: 'tiger_shark'` | Red-tailed hawk on his **new wings** |
| ![Monarch butterfly](monarch.jpg) | ![Luna moth](luna_moth.jpg) | ![Yucca moth](yucca_moth.jpg) |
| Monarch, in the runtime: `species: 'monarch'` | Luna moth, in the runtime: `species: 'luna'` | Yucca moth gathering pollen |
| ![Tarantula hawk](tarantula_hawk.jpg) | ![Harvester ants](harvester_ant.jpg) | ![Mexican redknee tarantula](tarantula.jpg) |
| **New:** tarantula hawk wasp (her model follows: her wings need a kind the runtime does not have yet) | **New:** red harvester ants on their road | Mexican redknee tarantula, `species: 'tarantula'` ([close](tarantula_face.jpg)) |
| ![Giant desert hairy scorpion](desert_hairy_scorpion.jpg) | ![The scorpion under ultraviolet light](desert_hairy_scorpion_ultraviolet.jpg) | ![Honey bee](honey_bee.jpg) |
| **New:** giant desert hairy scorpion | she glows under ultraviolet light | Honey bee, `species: 'honey_bee'` |

The mammals are built from the inside out: measured bones, named muscles, fat and fascia, then the hide. A sculpt with
grown hair is only the master: the game version gets a light mesh drawn over it in quads, baked and painted maps, and a
coat of alpha cards laid as hanging locks.

![The horse's legs from the bones to the hide](horse_from_bones_to_skin.jpg)

## An animal that does not exist

![The strobilisk](strobilisk.jpg)

The strobilisk, a little pine cone on four legs: the cone is its ear and its face, and it opens toward what it listens to.
It is still a sculpt; there is no model file of it yet.

## Cyborg parts

![A horse on four cyborg legs, standing and trotting](cyborg_horse_on_four_legs.jpg)

A horse on four cyborg legs, standing and trotting, in the engine. The left legs are among the models.

| | | |
|---|---|---|
| ![Ten looks for every part](cyborg_looks.jpg) | ![Cyborg plates on the wolf](cyborg_plates_on_the_wolf.jpg) | ![Cyborg foreleg in the middle of a step](cyborg_foreleg_step.jpg) |
| **New:** ten looks for every kind of part, in real metals and paints (pictures only, the runtime gets them next) | Plates that fit any back, every line on them drawn, no sculpt. The sets for the stag beetle and the axolotl are among the models | **In the runtime:** a foreleg with a paw for four-legged animals |
| ![Cyborg leg with a split hoof](cyborg_leg_with_a_split_hoof.jpg) | ![Cyborg leg with a hoof](cyborg_leg_with_a_hoof.jpg) | ![Cyborg leg for people](cyborg_leg_for_people.jpg) |
| **New:** a foreleg with a split hoof, on the stag | a foreleg with a hoof for a horse; **new:** the hind leg | Lower leg with foot for people |
| ![The cyborg hand holds things](cyborg_hand_holds.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) | ![Cyborg plating on a stag beetle](cyborg_plating_on_a_beetle.jpg) |
| Forearm and hand for people, holding a book and a screwdriver beside a living hand | the same in studio light, sun and grey daylight | Plates on the stag beetle |

The model files here are left ones; the right ones come next.

The pictures are previews: some from the engine, some from the modelling tools.

## WIP models: take them as they stand today

> **WORK IN PROGRESS.** These are checkpoints, not finished models. Every file has `_WIP` in its name and says so inside; the
> next checkpoint overwrites it under the same name. Shapes, colours, joints and names will still change.

All of them are real-time models: a light mesh drawn in quads, lighter levels inside the file, joints, maps of 2048 (some of
1024 while they are being painted). Files are in [`models/`](models/); the fur is a second file on the same joints.

| Model | Files | Triangles | With fur | Joints | MB | State | Still wrong |
|---|---|---:|---:|---:|---:|---|---|
| Grey wolf in winter coat | `grey_wolf_WIP.glb`, `grey_wolf_fur_WIP.glb` | 19,061 | 43,617 | 118 | 17.6 | new coat without a beard, snarls with his own teeth; walks and trots in our tests | breast fur too broad; top of the front legs: the elbow leaves the chest in long steps and the skin there steps; being repaired on every walking animal |
| Coyote | `coyote_WIP.glb`, `coyote_fur_WIP.glb` | 19,061 | 41,545 | 118 | 17.5 | NEW: stands, walks, trots, lopes, howls | coat still grainy; top of the front legs: the elbow leaves the chest in long steps and the skin there steps; being repaired on every walking animal |
| Brown bear | `brown_bear_WIP.glb`, `brown_bear_fur_WIP.glb` | 23,901 | 47,001 | 67 | 17.0 | long locks, round head, a real mouth inside, stands up | muzzle a little broad, mouth line |
| Tabby cat, fifteen coats | `tabby_cat_WIP.glb`, `tabby_cat_fur_WIP.glb` | 16,292 | 30,058 | 118 | 12.7 | fifteen coats from one file, yawns, hisses, walks | lifts the hind foot too high in the walk, ear pockets ragged |
| Desert cottontail rabbit | `cottontail_rabbit_WIP.glb`, `cottontail_rabbit_fur_WIP.glb` | 7,792 | 19,602 | 115 | 7.1 | NEW: feeds, washes, hops, runs | front legs stick in the bound; being repaired |
| Desert tortoise | `desert_tortoise_WIP.glb` | 9,338 |  | 45 | 5.9 | NEW: walks, draws in, looks out, bites | rings of the shell too flat and brown |
| Llama, four coats | `llama_WIP.glb`, `llama_fur_WIP.glb` | 20,210 | 39,926 | 76 | 16.2 | walks, kneels, lies down, calls | wool of the neck in broad flakes |
| Desert bighorn ram | `desert_bighorn_WIP.glb`, `desert_bighorn_fur_WIP.glb` | 21,996 | 26,990 | 65 | 8.6 | climbs and leaps up a slope | horns too white |
| Horse, sixteen coats | `horse_WIP.glb`, `horse_fur_WIP.glb` | 20,037 | 33,843 | 67 | 9.4 | soft short coat, mouth with teeth and tongue | front legs stick and jump in the trot; top of the front legs: the elbow leaves the chest in long steps and the skin there steps; being repaired on every walking animal |
| Red deer stag | `red_deer_stag_WIP.glb`, `red_deer_stag_fur_WIP.glb` | 24,045 | 42,829 | 67 | 14.8 | wet October coat, roars; walks, trots, canters in our tests | neck mane too thin; top of the front legs: the elbow leaves the chest in long steps and the skin there steps; being repaired on every walking animal |
| Red deer hind | `red_deer_hind_WIP.glb`, `red_deer_hind_fur_WIP.glb` | 19,696 | 25,704 | 65 | 8.3 | NEW: red coat, walks in our tests | coat too smooth |
| Red deer calf | `red_deer_calf_WIP.glb`, `red_deer_calf_fur_WIP.glb` | 19,276 | 24,772 | 65 | 8.0 | NEW: spotted coat, walks in our tests | neck too thick |
| African elephant bull | `african_elephant_WIP.glb` | 24,282 |  | 81 | 9.7 | wrinkled all over, torn ears, walks in our tests | soles of the feet, pink line at the mouth |
| Platypus | `platypus_WIP.glb`, `platypus_fur_WIP.glb` | 14,216 | 25,512 | 63 | 9.4 | NEW: dry and wet, swims and dives in our tests, glows under ultraviolet light | grey under water |
| Komodo dragon | `komodo_dragon_WIP.glb` | 24,064 |  | 143 | 15.3 | NEW: walks, tastes the air, opens his mouth | mouth opens less wide than in life |
| Arizona alligator lizard | `alligator_lizard_WIP.glb` | 15,248 |  | 93 | 4.7 | NEW: walks, breathes, blinks, threatens | head a little too brown |
| Tiger shark | `tiger_shark_WIP.glb` | 14,560 |  | 43 | 1.9 | whole; in the runtime as `species: 'tiger_shark'`, swims by herself | gill slits look drawn, tail fin without rays |
| Red-tailed hawk | `red_tailed_hawk_WIP.glb` | 25,264 |  | 175 | 18.1 | NEW WINGS: flies, turns, lands in our tests | upper side too dark, eyes too yellow, tail one flat plate |
| Monarch butterfly | `monarch_WIP.glb`, `monarch_fur_WIP.glb` | 7,736 | 11,916 | 124 | 7.7 | whole; in the runtime as `species: 'monarch'`: sits, drinks, flies, lands | cream of the hind wings too yellow |
| Luna moth | `luna_moth_WIP.glb`, `luna_moth_fur_WIP.glb` | 7,988 | 12,428 | 124 | 8.4 | whole; in the runtime as `species: 'luna'`: rests, warms up, flies | fleece coarse from near |
| Yucca moth | `yucca_moth_WIP.glb` | 7,958 |  | 137 | 4.0 | whole; gathers pollen and carries it to the next flower in our tests | body too blue |
| Red harvester ant | `harvester_ant_WIP.glb` | 6,980 |  | 66 | 3.0 | NEW: walks a trail with a seed in our tests, saw jaws | walk over uneven ground next |
| Giant desert hairy scorpion | `desert_hairy_scorpion_WIP.glb` | 14,744 |  | 89 | 3.7 | NEW: closed joints that bend, glows under ultraviolet light | shell not yet waxy; walk and sting next |
| Cyborg forearm and hand for people | `cyborg_forearm_and_hand_WIP.glb` | 10,944 |  | 43 | 3.4 | whole, holds a mug, a book, a screwdriver | not mounted by the runtime yet; the right side comes next |
| Cyborg lower leg for people | `cyborg_lower_leg_WIP.glb` | 9,761 |  | 12 | 3.0 | stands, steps, sits | not fitted to the Human Creator's people yet; the right side comes next |
| Cyborg foreleg with a hoof, for a horse | `cyborg_leg_with_a_hoof_WIP.glb` | 11,988 |  | 28 | 2.8 | whole, bears weight, trots in our tests; drawn, no sculpt | not mounted by the runtime yet; the right side comes next |
| Cyborg hind leg with a hoof, for a horse | `cyborg_hind_leg_with_a_hoof_WIP.glb` | 11,962 |  | 31 | 2.8 | NEW: the hock is a lever with two cords; drawn, no sculpt | not mounted by the runtime yet; the right side comes next |
| Cyborg foreleg with a split hoof, for a stag | `cyborg_leg_with_a_split_hoof_WIP.glb` | 11,982 |  | 30 | 2.8 | NEW: the two claws part under his weight; drawn, no sculpt | not mounted by the runtime yet; the right side comes next |
| Cyborg plates for the stag beetle | `cyborg_plates_for_the_stag_beetle_WIP.glb` | 2,900 |  | 3 | 0.7 | NEW: `runtime/plating.js` lays them on him; they part along his wing cases | flatten when seen very obliquely |
| Cyborg plates for the axolotl | `cyborg_plates_for_the_axolotl_WIP.glb` | 2,908 |  | 21 | 0.7 | NEW: `runtime/plating.js` lays them on him | flatten when seen very obliquely |

An animal with its fur, in a scene script of this kit:

```js
const M = 'work/bestiary/animals_in_progress/models/';
const wolf = await create({ path: M + 'grey_wolf_WIP.glb', auto: false,
    coat: { path: M + 'grey_wolf_fur_WIP.glb' } });        // leave `coat` out where there is no fur file
scene.add(wolf.group);                                      // life size, in metres; and wolf.update(t) in every frame
```

They stand as they are born. Tiger shark, monarch and luna moth move by themselves, through the runtime by name; how the
four-legged ones walk is being repaired and comes with a later checkpoint. The zero point of the mammals lies on the ground
between their feet, that of the butterfly and the moths at the roots of their wings, that of the shark in the middle of her
body: hang them in air or water, or set them down by their own box. In a plain glTF viewer the body shows with its painted
fur; the fur cards need the kit ([`coat.js`](../../../eidoverse/bestiary/runtime/coat.js)).

## Models that are in the runtime by name, and first parts

Paths are under `work/bestiary/`.

| Animal | Files | Triangles | Maps | State |
|---|---|---:|---|---|
| Mexican redknee tarantula (*Brachypelma hamorii*, female) | `tarantula/mexican_redknee_rig.glb` | 14,648 / 6,678 / 2,191 | 3 at 2048 x 1024 | in the runtime: walks, short coat painted, two lighter levels, one draw call (94 joints) |
| its bristles | `tarantula/coat_mexican_redknee.glb` | 13,798 | 3 | alpha cards on the same skeleton, eight levels, one draw call |
| Honey bee (*Apis mellifera*, worker) | `bee/honey_bee_rig.glb` | 18,742 | 8 | in the runtime: walks, clear wings with interference colours, compound eyes (86 joints); lighter levels and flight are still to come |
| its fur | `bee/coat_honey_bee_pile.glb` | 14,584 | 3 | alpha cards on the same skeleton |
| Monarch butterfly (*Danaus plexippus*, male) | `lepidoptera/monarch_wings_rig.glb` | 3,416 | 3 at 2048 | [the four wings](monarch_wings.jpg) alone, with two lighter levels; the whole animal: `models/monarch_WIP.glb` |
| Luna moth (*Actias luna*) | `lepidoptera/luna_wings_rig.glb` | 3,612 | 3 at 2048 | [the four wings](luna_wings.jpg) alone, with two lighter levels; the whole animal: `models/luna_moth_WIP.glb` |
| Stag beetle, light version | `realtime/stag_beetle/out/stag_beetle_light.glb` | 19,898 / 6,554 / 2,447 | 6 | in the runtime: `species: 'stag_beetle'` is this one now (3 draw calls); the version of 49,568 triangles is `variant: 'cinematic'` |
| Octopus, light version | `realtime/octopus/out/octopus_light.glb` | 29,900 / 9,900 / 2,448 | 25 | in the runtime: `species: 'octopus'` is this one now (5, 3 and 2 draw calls, a fifth of the texture memory); the version of 237,880 triangles is `variant: 'cinematic'` |
| Axolotl, light version | `realtime/axolotl/out/axolotl_light.glb` | 19,874 / 6,597 / 2,448 | 9 | in the runtime: `species: 'axolotl'` is this one now; the version of 77,636 triangles is `variant: 'cinematic'` |
| Cyborg foreleg with a paw | `cyborg_parts/quadruped_leg/game/build/wolf_sprung_paw_L.glb` (brings the maps), `..._R.glb`, `axolotl_sprung_paw_L.glb`, `..._R.glb` | 11,881 / 5,286 / 1,074 and 11,300 / 4,984 / 1,018 | 3 at 2048, shared | in the runtime: any chain of the kind `leg_fore` whose hand stands up or lies flat |
| Tiger shark | `animals_in_progress/models/tiger_shark_WIP.glb` | 14,560 / 5,168 / 1,526 / 366 | 3 | in the runtime: swims from the numbers in her own file, one draw call (43 joints) |
| Monarch, luna moth, whole | `animals_in_progress/models/monarch_WIP.glb`, `luna_moth_WIP.glb` and their fur | 11,916 and 12,428 with hair | | in the runtime: sit, drink or warm up, fly, land |

The animals are authored larger than life (the tarantula 8 times, the bee 50 times, the wings 20 times) so that their
maps and joints keep precision; `extras.bestiary.life_scale` in each file brings them back to life size.

## Looking at them

The tarantula and the bee come through the runtime by name, each in its own coat. In a scene script:

```js
const { create } = await import(new URL('bestiary/runtime/bestiary.js', EIDOVERSE_DIR).href);
const bee = await create({ species: 'honey_bee', size: 'hero', seed: 7, auto: false });
scene.add(bee.group);
bee.walkTo(0.6, 0.5, { speed: 0.3 });                // metres, at her size; and bee.update(t) in every frame

const spider = await create({ species: 'tarantula', size: 'hero', seed: 7, auto: false });
spider.speed(spider.manifest.gait.walkSpeed);        // straight on, at her own pace
const bare = await create({ species: 'tarantula', coat: false });          // without the bristles

const shark = await create({ species: 'tiger_shark', auto: false });       // she swims: speed, turn, depth, swimTo, circle, bite
shark.speed(0.9); shark.turn(0.3);
const moth = await create({ species: 'luna', auto: false });               // or 'monarch': moth.life.sit(4), .fly([...], { land })

const G = 'work/bestiary/cyborg_parts/quadruped_leg/game/build/axolotl_sprung_paw_';
const cyborg = await create({ species: 'axolotl', auto: false,             // one cyborg foreleg (two: add the _R)
    cyborg: { parts: [{ kind: 'mech_leg', chain: 'leg_fore_L', path: G + 'L.glb' }] } });
```

What makes their look, all in `eidoverse/bestiary/runtime/`:

- [`velvet_cuticle.js`](../../../eidoverse/bestiary/runtime/velvet_cuticle.js): a dense short pile painted into a
  body's maps (no shine where hair grows, a soft edge light, light through the tips).
- [`insect_wing.js`](../../../eidoverse/bestiary/runtime/insect_wing.js): clear wings with interference colours (bee)
  and scaled wings (butterfly, moth) whose single scales are computed close up and which let light through. Any creature
  whose material says `wing: { kind }` wears it.
- [`wing_life.js`](../../../eidoverse/bestiary/runtime/wing_life.js): how a butterfly or a moth lives: sits, opens its wings,
  drinks, cleans a feeler, takes off, sails, lands.
- [`swim.js`](../../../eidoverse/bestiary/runtime/swim.js) and [`shark_skin.js`](../../../eidoverse/bestiary/runtime/shark_skin.js):
  anything that swims with its body, from numbers in its own file; a skin of tiny teeth, wet or under water.
- [`plating.js`](../../../eidoverse/bestiary/runtime/plating.js) and [`plate_rest.js`](../../../eidoverse/bestiary/runtime/plate_rest.js):
  `wearPlating(creature, { path })` lays a set of cyborg plates on an animal; each stays rigid and rests on the moving skin.
- [`body_lod.js`](../../../eidoverse/bestiary/runtime/body_lod.js): a body's lighter levels, triangle lists over the
  same points, chosen by the animal's size on the screen, where it is now and not where it started.
- [`coat.js`](../../../eidoverse/bestiary/runtime/coat.js): fur and bristles as alpha cards.
- [`mech_foreleg.js`](../../../eidoverse/bestiary/runtime/mech_foreleg.js): what follows in a cyborg leg (tendons, leaf
  spring, muscles, kneecap), from the angles of its joints alone: no simulation, nothing runs while it stands still.
  [`mech_person_leg.js`](../../../eidoverse/bestiary/runtime/mech_person_leg.js) does the same for the lower leg for people;
  its `wearPersonLeg(person, { path })` is ready for the day the leg is fitted to the people of the Human Creator.
- [`true_motion.js`](../../../eidoverse/bestiary/runtime/true_motion.js): where a skinned mesh was a frame ago. Three.js
  r184 counts a travelling creature's own step twice, which smears it under temporal anti-aliasing; `create()` puts that
  right for body, coat and mounted parts (`trueMotion: false` leaves it as three.js writes it).

The butterfly's and the moth's wings can also be worn alone, on anything; they take their material directly:

```js
const load = async (path) => {
    const b = Deno.readFileSync(path);
    return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
};
const { dressWings } = await import(new URL('bestiary/runtime/insect_wing.js', EIDOVERSE_DIR).href);
const monarch = await load('work/bestiary/lepidoptera/monarch_wings_rig.glb');
dressWings(monarch.scene);
scene.add(monarch.scene);
```

Every file is plain glTF 2.0 and opens in any glTF viewer or importer too. A viewer shows the shapes, the skeleton and
the base maps; the look in the pictures also needs the materials above.
