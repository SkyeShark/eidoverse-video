# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. The redknee tarantula, the honey bee, light versions of octopus, axolotl and stag beetle
> and a cyborg foreleg are in the runtime (see below); all the others are here as WIP model files, exactly as far as they
> have come.

New species for [Creature Creator v2](../../../eidoverse/bestiary/README.md): realistic animals built for real time, on
the same skeleton and joint conventions as the finished bases, so that limbs, wings, heads and cyborg parts can later be
exchanged between them.

| | | |
|---|---|---|
| ![Mexican redknee tarantula](tarantula.jpg) | ![Honey bee](honey_bee.jpg) | ![Monarch butterfly](monarch.jpg) |
| Mexican redknee tarantula, `species: 'tarantula'` | Honey bee, `species: 'honey_bee'` | Monarch butterfly: 11,916 triangles with all his hair |
| ![Luna moth](luna_moth.jpg) | ![Yucca moth on a petal](yucca_moth.jpg) | ![Red-tailed hawk](red_tailed_hawk.jpg) |
| Luna moth, whole, in the engine: 11,904 triangles with all her wool | Yucca moth at rest on a petal: 7,962 triangles, one draw call | Red-tailed hawk, sitting (his flight is being built again) |
| ![Grey wolf, sculpt](grey_wolf.jpg) | ![Grey wolf, game version](grey_wolf_game.jpg) | ![Tabby cat](tabby_cat.jpg) |
| Grey wolf in his winter coat (sculpt); [his face](wolf_head.jpg) | the same wolf as a real-time model in the engine: 42,621 triangles with all his fur, 4 draw calls | A tabby cat as a real-time model: 30,984 triangles with her fur; stripes, tone, coat length and eye colour are numbers ([her face](tabby_cat_face.jpg)) |
| ![Brown bear](brown_bear.jpg) | ![Four llamas](llama.jpg) | ![Desert bighorn ram](desert_bighorn.jpg) |
| Brown bear, real-time model in the engine: 40,293 triangles with his fur | Four llamas from one file: each coat is a row of numbers. 39,097 triangles with their wool, 4 draw calls | Desert bighorn ram, real-time model: 26,175 triangles with his fur |
| ![African elephant](african_elephant.jpg) | ![African elephant, from the front](african_elephant_front.jpg) | ![Tiger shark](tiger_shark.jpg) |
| African elephant bull in his third skin: 22,854 triangles, 2 draw calls | the same, from the front | Tiger shark, swimming in the engine: 13,800 triangles with her teeth, one draw call |
| ![Bay horse](horse.jpg) | ![The horse's light mesh](horse_light_mesh.jpg) | ![Red deer stag](red_deer_stag.jpg) |
| Bay horse in the engine: 30,125 triangles with mane and tail | his light mesh, drawn in loops | Red deer stag in his autumn coat: 39,849 triangles with his fur |

The mammals are built from the inside out: measured bones, named muscles, fat and fascia, then the hide. A sculpt with
grown hair is only the master: the game version gets a light mesh drawn over it in quads, baked and painted maps, and a
coat of alpha cards laid as hanging locks.

![The horse's legs from the bones to the hide](horse_from_bones_to_skin.jpg)

## Cyborg parts

| | | |
|---|---|---|
| ![Cyborg foreleg in the middle of a step](cyborg_foreleg_step.jpg) | ![Cyborg leg for people](cyborg_leg_for_people.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) |
| **In the runtime:** a foreleg with a paw for four-legged animals, about 11,900 triangles near, 5,300 and 1,100 farther away, one draw call. Tendons, leaf spring and muscles follow the joints ([the detailed model it is made from](cyborg_foreleg_on_the_wolf.jpg)) | Lower leg with foot for people: standing, on tiptoe, pushing off, sitting. 9,761 triangles; its fine relief is drawn into the maps, there is no sculpt | Forearm and hand for people in studio light, sun and grey daylight: 10,846 triangles, one draw call |
| ![Cyborg leg with a hoof](cyborg_leg_with_a_hoof.jpg) | ![Where the cyborg leg meets the horse](cyborg_leg_with_a_hoof_cuff.jpg) | |
| **New:** a foreleg with a hoof for a horse: 11,974 triangles, drawn, no sculpt | where it meets the horse: his short hair lies over the cuff | |
| ![Cyborg plating on a stag beetle](cyborg_plating_on_a_beetle.jpg) | ![Cyborg plating on a horse](cyborg_plating_on_a_horse.jpg) | ![Cyborg hand](cyborg_hand.jpg) |
| Plating that fits any back: on the stag beetle it parts along his wing cases. 1,996 triangles, drawn, no sculpt | the same program on a horse's test body, and [on a wolf's](cyborg_plating_on_a_wolf.jpg) | The detailed hand, close |

![The wrist of the cyborg foreleg](cyborg_foreleg_wrist.jpg)

![The redknee tarantula, close](tarantula_face.jpg)

The redknee in the engine, close: 28,446 triangles with every bristle, two draw calls.

The pictures are previews: some from the engine, some from the modelling tools.

## WIP models: take them as they stand today

> **WORK IN PROGRESS.** These are checkpoints, not finished models. Every file has `_WIP` in its name and says so inside; the
> next checkpoint overwrites it under the same name. Shapes, colours, joints and names will still change.

All of them are real-time models: a light mesh drawn in quads, lighter levels inside the file, joints, maps of 2048 (some of
1024 while they are being painted). Files are in [`models/`](models/); the fur is a second file on the same joints.

| Model | Files | Triangles | With fur | Joints | MB | State | Still wrong |
|---|---|---:|---:|---:|---:|---|---|
| Grey wolf in winter coat | `grey_wolf_WIP.glb`, `grey_wolf_fur_WIP.glb` | 18,969 | 42,621 | 118 | 16.8 | stands and turns his head; walks next | throat fur hangs like a beard, chest and ruff too narrow |
| Brown bear | `brown_bear_WIP.glb`, `brown_bear_fur_WIP.glb` | 16,733 | 40,293 | 56 | 16.8 | stands, stands up, sits | hide shines through the fur when the sun is behind him, bald edge at the muzzle |
| Tabby cat | `tabby_cat_WIP.glb`, `tabby_cat_fur_WIP.glb` | 16,292 | 30,984 | 118 | 13.4 | fine fur on the light mesh | rings round the eyes, too brown, paws too simple |
| Llama, four coats | `llama_WIP.glb`, `llama_fur_WIP.glb` | 19,381 | 39,097 | 69 | 15.9 | stands; his walk and lying down are being finished | the black coat loses the face's shape |
| Desert bighorn ram | `desert_bighorn_WIP.glb`, `desert_bighorn_fur_WIP.glb` | 21,219 | 26,175 | 58 | 8.9 | whole, painted | eye without lids, small ears, horns too striped, tail only painted on |
| Bay horse | `horse_WIP.glb`, `horse_fur_WIP.glb` | 19,493 | 30,125 | 60 | 6.8 | red coat, full black mane and tail | body and legs are being baked again |
| Red deer stag | `red_deer_stag_WIP.glb`, `red_deer_stag_fur_WIP.glb` | 23,541 | 39,849 | 60 | 13.7 | autumn coat with neck mane | haunch a little broad |
| African elephant bull | `african_elephant_WIP.glb` | 22,854 |  | 64 | 8.4 | third skin: dust, hanging folds; takes his first steps | folds across the trunk crumpled instead of level rings, ear hem too even |
| Tiger shark | `tiger_shark_WIP.glb` | 13,800 |  | 43 | 1.8 | whole, with teeth; swims in our tests | skin pattern still being painted |
| Red-tailed hawk | `red_tailed_hawk_WIP.glb` | 19,248 |  | 167 | 17.7 | sits well | DO NOT LET HIM FLY YET: these are his old wings, the new ones fly in clay and are not in this file |
| Monarch butterfly | `monarch_WIP.glb`, `monarch_fur_WIP.glb` | 7,736 | 11,916 | 110 | 7.8 | whole, at rest and wings open; flies next | flight |
| Luna moth | `luna_moth_WIP.glb`, `luna_moth_fur_WIP.glb` | 7,988 | 12,428 | 124 | 8.3 | whole, at rest and wings open; flies next | flight |
| Yucca moth | `yucca_moth_WIP.glb` | 7,958 |  | 137 | 3.9 | whole, satin white, her hair is part of the file | her life at the flower is still being filmed |
| Cyborg forearm and hand for people | `cyborg_forearm_and_hand_WIP.glb` | 10,846 |  | 43 | 3.4 | whole, grips a mug | not mounted by the runtime yet |
| Cyborg lower leg for people | `cyborg_lower_leg_WIP.glb` | 9,761 |  | 12 | 3.0 | stands, steps, sits | the runtime moves its parts, but it is not fitted to the Human Creator's people yet |
| Cyborg foreleg with a hoof, for a horse | `cyborg_leg_with_a_hoof_WIP.glb` | 11,974 |  | 28 | 1.6 | whole, bears weight; drawn, no sculpt | fine lines on the hoof show steps close by; not mounted by the runtime yet |

An animal with its fur, in a scene script of this kit:

```js
const M = 'work/bestiary/animals_in_progress/models/';
const wolf = await create({ path: M + 'grey_wolf_WIP.glb', auto: false,
    coat: { path: M + 'grey_wolf_fur_WIP.glb' } });        // leave `coat` out where there is no fur file
scene.add(wolf.group);                                      // life size, in metres; and wolf.update(t) in every frame
```

They stand; walking, flying and swimming come next and are not in these files yet. The zero point of the mammals lies on the
ground between their feet, that of the butterfly and the moths at the roots of their wings, that of the shark in the middle of her body: hang them in air or water, or set them
down by their own box; a floor at height 0 cuts their wings off. In a plain glTF viewer the body shows with
its painted fur; the fur cards need the kit ([`coat.js`](../../../eidoverse/bestiary/runtime/coat.js)).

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
| Cyborg plating | pictures only | | | being made |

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
- [`body_lod.js`](../../../eidoverse/bestiary/runtime/body_lod.js): a body's lighter levels, triangle lists over the
  same points, chosen by the animal's size on the screen.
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
