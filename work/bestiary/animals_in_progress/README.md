# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. The redknee tarantula and the honey bee are in the runtime and come by name (see
> below); the others are shown while they grow.

New species for [Creature Creator v2](../../../eidoverse/bestiary/README.md): realistic animals built for real time, on
the same skeleton and joint conventions as the finished bases, so that limbs, wings, heads and cyborg parts can later be
exchanged between them.

| | | |
|---|---|---|
| ![Mexican redknee tarantula](tarantula.jpg) | ![Honey bee](honey_bee.jpg) | ![Monarch butterfly](monarch.jpg) |
| Mexican redknee tarantula, `species: 'tarantula'` | Honey bee, `species: 'honey_bee'` | Monarch butterfly |
| ![Yucca moth on a petal](yucca_moth.jpg) | ![Luna moth wings](luna_wings.jpg) | ![Red-tailed hawk](red_tailed_hawk.jpg) |
| Yucca moth at rest on a petal, in the engine: 7,934 triangles, one draw call | Luna moth, the wings | Red-tailed hawk, the first whole bird, in the engine |
| ![Grey wolf](grey_wolf.jpg) | ![Grey wolf, his face](wolf_head.jpg) | ![Brown bear](brown_bear.jpg) |
| Grey wolf in his winter coat (sculpt) | his face (sculpt) | Brown bear (sculpt) |
| ![Llama](llama.jpg) | ![Desert bighorn ram](desert_bighorn.jpg) | ![Tiger shark](tiger_shark.jpg) |
| Llama in his wool (sculpt) | Desert bighorn ram (sculpt in a stand-in coat) | Tiger shark, the light mesh with its first maps: 13,848 triangles, one draw call |
| ![Red deer stag](red_deer_stag.jpg) | ![The horse from the bones out](horse_from_bones_to_skin.jpg) | ![The horse's light mesh](horse_light_mesh.jpg) |
| Red deer stag, clay in a painted coat | The horse from the bones out | his light mesh, drawn in loops |

The mammals are built from the inside out: measured bones, named muscles, fat and fascia, then the hide. A sculpt with
grown hair is only the master: the game version gets a light mesh drawn over it, baked and painted maps, and a coat of
alpha cards.

## Cyborg parts

| | | |
|---|---|---|
| ![Cyborg foreleg, folded as in a step](cyborg_foreleg_step.jpg) | ![Cyborg plating on a horse](cyborg_plating_on_a_horse.jpg) | ![Cyborg plating on a wolf](cyborg_plating_on_a_wolf.jpg) |
| Foreleg for four-legged animals, game version in the engine, folded as in a step: 11,747 triangles near, 5,236 and 905 farther away, one draw call | Plating for any back, here on a horse's test body: under 3,000 triangles, one 1024 page | the same program on a wolf's |
| ![Cyborg foreleg](cyborg_foreleg_on_the_wolf.jpg) | ![Cyborg hand](cyborg_hand.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) |
| The detailed foreleg on the wolf | The detailed hand, close | Forearm and hand for people |

![The wrist of the cyborg foreleg](cyborg_foreleg_wrist.jpg)

![The redknee tarantula, close](tarantula_face.jpg)

The redknee in the engine, close: 28,446 triangles with every bristle, two draw calls.

The pictures are previews: some from the engine, some from the modelling tools.

## Models in this folder's neighbours

Paths are under `work/bestiary/`.

| Animal | Files | Triangles | Maps | State |
|---|---|---:|---|---|
| Mexican redknee tarantula (*Brachypelma hamorii*, female) | `tarantula/mexican_redknee_rig.glb` | 14,648 / 6,678 / 2,191 | 3 at 2048 x 1024 | in the runtime: walks, short coat painted, two lighter levels, one draw call (94 joints) |
| its bristles | `tarantula/coat_mexican_redknee.glb` | 13,798 | 3 | alpha cards on the same skeleton, eight levels, one draw call |
| Honey bee (*Apis mellifera*, worker) | `bee/honey_bee_rig.glb` | 18,742 | 8 | in the runtime: walks, clear wings with interference colours, compound eyes (86 joints); lighter levels and flight are still to come |
| its fur | `bee/coat_honey_bee_pile.glb` | 14,584 | 3 | alpha cards on the same skeleton |
| Monarch butterfly (*Danaus plexippus*, male) | `lepidoptera/monarch_wings_rig.glb` | 3,416 | 3 at 2048 | the four wings, with two lighter levels; the body is being finished |
| Luna moth (*Actias luna*) | `lepidoptera/luna_wings_rig.glb` | 3,612 | 3 at 2048 | the four wings, with two lighter levels; the body is being finished |
| Yucca moth, red-tailed hawk, tiger shark, grey wolf, brown bear, llama, desert bighorn, red deer, horse | pictures only | | | being made |
| Cyborg foreleg, plating, forearm and hand | pictures only | | | the game versions are being made |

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

The butterfly's and the moth's wings wear their material directly until their bodies are ready:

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
