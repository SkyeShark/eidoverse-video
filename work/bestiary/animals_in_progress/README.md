# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. The redknee tarantula, the honey bee and a cyborg foreleg are in the runtime (see
> below); all the others are here as WIP model files, exactly as far as they have come.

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
| Grey wolf in his winter coat (sculpt); [his face](wolf_head.jpg) | the same wolf as a real-time model in the engine: about 42,600 triangles with all his fur, 4 draw calls | A tabby cat (sculpt; stripes, tone, coat length and eye colour are numbers) |
| ![Brown bear](brown_bear.jpg) | ![Four llamas](llama.jpg) | ![Desert bighorn ram](desert_bighorn.jpg) |
| Brown bear, real-time model in the engine: about 40,200 triangles with his fur | Four llamas from one file: each coat is a row of numbers. 39,097 triangles with their wool, 4 draw calls | Desert bighorn ram (sculpt in a stand-in coat) |
| ![African elephant](african_elephant.jpg) | ![African elephant, from the front](african_elephant_front.jpg) | ![Tiger shark](tiger_shark.jpg) |
| African elephant bull, first full-size round in the engine: 21,342 triangles, 2 draw calls | low sun through his ears | Tiger shark: 13,848 triangles with her teeth, one draw call |
| ![Bay horse](horse.jpg) | ![The horse's light mesh](horse_light_mesh.jpg) | ![Red deer stag](red_deer_stag.jpg) |
| Bay horse in the engine, first coat of paint: 25,211 triangles with mane and tail | his light mesh, drawn in loops | Red deer stag, clay in a painted coat |

The mammals are built from the inside out: measured bones, named muscles, fat and fascia, then the hide. A sculpt with
grown hair is only the master: the game version gets a light mesh drawn over it in quads, baked and painted maps, and a
coat of alpha cards laid as hanging locks.

![The horse's legs from the bones to the hide](horse_from_bones_to_skin.jpg)

## Cyborg parts

| | | |
|---|---|---|
| ![Cyborg foreleg in the middle of a step](cyborg_foreleg_step.jpg) | ![Cyborg leg for people](cyborg_leg_for_people.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) |
| **In the runtime:** a foreleg with a paw for four-legged animals, about 11,900 triangles near, 5,300 and 1,100 farther away, one draw call. Tendons, leaf spring and muscles follow the joints ([the detailed model it is made from](cyborg_foreleg_on_the_wolf.jpg)) | Lower leg with foot for people: standing, on tiptoe, pushing off, sitting. 8,912 triangles; its fine relief is drawn into the maps, there is no sculpt | Forearm and hand for people in studio light, sun and grey daylight: 10,846 triangles, one draw call |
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
| Grey wolf in winter coat | `grey_wolf_WIP.glb`, `grey_wolf_fur_WIP.glb` | 18,969 | 42,595 | 118 | 16.8 | stands; walks next | underfur too dark, thighs and belly too bare, claws too long |
| Brown bear | `brown_bear_WIP.glb`, `brown_bear_fur_WIP.glb` | 16,733 | 40,225 | 56 | 16.4 | stands, stands up, sits | eyes too dark, one tone all over |
| Tabby cat | `tabby_cat_WIP.glb`, `tabby_cat_fur_WIP.glb` | 16,160 | 32,372 | 118 | 7.9 | first fur on the light mesh, half-size maps | too dark and coarse, dark corners at the eyes |
| Llama, four coats | `llama_WIP.glb`, `llama_fur_WIP.glb` | 19,381 | 39,097 | 58 | 15.8 | stands; walks next | the black coat loses the face's shape |
| Desert bighorn ram | `desert_bighorn_WIP.glb`, `desert_bighorn_fur_WIP.glb` | 21,379 | 26,345 | 58 | 9.2 | stands | rump patch and tone still being painted |
| Bay horse | `horse_WIP.glb`, `horse_fur_WIP.glb` | 19,493 | 26,253 | 60 | 5.7 | first coat of paint, half-size maps | no satin shine, black stockings end too sharply, mane too short |
| Red deer stag | `red_deer_stag_WIP.glb` | 23,541 |  | 60 | 3.9 | bare: his coat is being painted | no coat yet |
| African elephant bull | `african_elephant_WIP.glb` | 21,342 |  | 64 | 7.9 | first full-size round | the net of wrinkles too even, too little dust, eye without lids |
| Tiger shark | `tiger_shark_WIP.glb` | 13,800 |  | 41 | 1.7 | whole, with teeth; learns to swim | a little slim for a grown female |
| Red-tailed hawk | `red_tailed_hawk_WIP.glb` | 19,308 |  | 167 | 17.8 | sits well | DO NOT LET HIM FLY YET: his wings are being built again |
| Monarch butterfly | `monarch_WIP.glb`, `monarch_fur_WIP.glb` | 7,736 | 11,916 | 94 | 7.7 | whole, at rest and wings open; flies next | flight |
| Luna moth | `luna_moth_WIP.glb`, `luna_moth_fur_WIP.glb` | 7,464 | 11,904 | 106 | 8.1 | whole, at rest and wings open; flies next | belly too grey |
| Yucca moth | `yucca_moth_WIP.glb` | 7,962 |  | 137 | 3.9 | whole, her hair is part of the file | shoulders look like porcelain |
| Cyborg forearm and hand for people | `cyborg_forearm_and_hand_WIP.glb` | 10,846 |  | 23 | 3.4 | whole; the grip is next | not mounted by the runtime yet |
| Cyborg lower leg for people | `cyborg_lower_leg_WIP.glb` | 9,225 |  | 11 | 2.9 | stands, steps, sits | not mounted by the runtime yet |

An animal with its fur, in a scene script of this kit:

```js
const M = 'work/bestiary/animals_in_progress/models/';
const wolf = await create({ path: M + 'grey_wolf_WIP.glb', auto: false,
    coat: { path: M + 'grey_wolf_fur_WIP.glb' } });        // leave `coat` out where there is no fur file
scene.add(wolf.group);                                      // life size, in metres; and wolf.update(t) in every frame
```

They stand; walking, flying and swimming come next and are not in these files yet. In a plain glTF viewer the body shows with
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

## Where the shapes come from

Every animal is modelled by the kit's own code from measurements: photographs of living animals, museum specimens and
public-domain anatomical plates are measured and compared with, never copied into a model or a map.
