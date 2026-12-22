# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. The redknee tarantula is the first one wired into the runtime (see below).

New species for [Creature Creator v2](../../../eidoverse/bestiary/README.md): realistic animals built for real time, on
the same skeleton and joint conventions as the finished bases, so that limbs, wings, heads and cyborg parts can later be
exchanged between them.

| | | |
|---|---|---|
| ![Mexican redknee tarantula](tarantula.jpg) | ![Honey bee](honey_bee.jpg) | ![Monarch butterfly](monarch.jpg) |
| Mexican redknee tarantula | Honey bee | Monarch, whole for the first time |
| ![Grey wolf](wolf_head.jpg) | ![Red deer stag](red_deer_stag.jpg) | ![Luna moth wings](luna_wings.jpg) |
| Grey wolf, his face in the first grown winter coat (sculpt) | Red deer stag, clay in a painted coat | Luna moth, the wings |
| ![Cyborg foreleg](cyborg_foreleg_on_the_wolf.jpg) | ![Cyborg hand](cyborg_hand.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) |
| Cyborg foreleg for four-legged animals | Cyborg hand, close | Cyborg forearm and hand for people |

![The horse from the bones out](horse_from_bones_to_skin.jpg)

The mammals are built from the inside out: measured bones, named muscles, fat and fascia, then the hide.

![The wrist of the cyborg foreleg](cyborg_foreleg_wrist.jpg)

![The redknee tarantula, close](tarantula_face.jpg)

The redknee in the engine, close: 28,446 triangles with every bristle, two draw calls.

The pictures are previews: some from the engine, some from the modelling tools.

## Models in this folder's neighbours

Paths are under `work/bestiary/`.

| Animal | Files | Triangles | Maps | State |
|---|---|---:|---|---|
| Mexican redknee tarantula (*Brachypelma hamorii*, female) | `tarantula/mexican_redknee_rig.glb` | 14,648 / 6,678 / 2,191 | 3 at 2048 x 1024 | rigged (94 joints), walks, short coat painted, two lighter levels, one draw call |
| its bristles | `tarantula/coat_mexican_redknee.glb` | 13,798 | 3 | alpha cards on the same skeleton, eight levels, one draw call |
| Honey bee (*Apis mellifera*, worker) | `bee/honey_bee_rig.glb` | 18,742 | 8 | rigged (86 joints), body and wings |
| its fur | `bee/coat_honey_bee_pile.glb` | 14,584 | 3 | alpha cards on the same skeleton |
| Monarch butterfly (*Danaus plexippus*, male) | `lepidoptera/monarch_wings_rig.glb` | 3,416 | 3 at 2048 | the four wings, with two lighter levels; the body is being finished |
| Luna moth (*Actias luna*) | `lepidoptera/luna_wings_rig.glb` | 3,612 | 3 at 2048 | the four wings, with two lighter levels; no body yet |
| Grey wolf, red deer, horse | pictures only | | | being modelled from bones, muscles, fat and skin |
| Cyborg foreleg, cyborg forearm and hand | pictures only | | | detailed models; the game versions come next |

The animals are authored larger than life (the tarantula 8 times, the bee 50 times, the wings 20 times) so that their
maps and joints keep precision; `extras.bestiary.life_scale` in each file brings them back to life size.

## Looking at them

Every file is plain glTF 2.0 and opens in any glTF viewer or importer. A viewer shows the shapes, the skeleton and the
base maps; the look in the pictures also needs the materials below.

- [`velvet_cuticle.js`](../../../eidoverse/bestiary/runtime/velvet_cuticle.js), in the runtime: a dense short pile
  painted into a body's maps (no shine where hair grows, a soft edge light, light through the tips).
- [`body_lod.js`](../../../eidoverse/bestiary/runtime/body_lod.js), in the runtime: a body's lighter levels, triangle
  lists over the same points, chosen by the animal's size on the screen.
- [`lepidoptera/runtime/insect_wing.js`](../lepidoptera/runtime/insect_wing.js): clear wings with interference colours
  (bee) and scaled wings (butterfly, moth) whose single scales are computed close up and which let light through.

The tarantula comes through the runtime, bristles, walk and lighter levels included. In a scene script:

```js
const { create } = await import(new URL('bestiary/runtime/bestiary.js', EIDOVERSE_DIR).href);
const spider = await create({
    path: 'work/bestiary/tarantula/mexican_redknee_rig.glb',
    coat: { path: 'work/bestiary/tarantula/coat_mexican_redknee.glb' },
    size: 'hero', seed: 7, auto: false,
});
scene.add(spider.group);
spider.speed(spider.manifest.gait.walkSpeed);        // and spider.update(t) in every frame
```

The wings wear their material directly:

```js
const load = async (path) => {
    const b = Deno.readFileSync(path);
    return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
};
const { dressWings } = await import(new URL('work/bestiary/lepidoptera/runtime/insect_wing.js', new URL('../', EIDOVERSE_DIR)).href);
const monarch = await load('work/bestiary/lepidoptera/monarch_wings_rig.glb');
dressWings(monarch.scene);
scene.add(monarch.scene);
```

The bee's fur is a card mesh for the same hair shader (the kit's `runtime/coat.js`); wiring the bee in is the next step.

## Where the shapes come from

Every animal is modelled by the kit's own code from measurements: photographs of living animals, museum specimens and
public-domain anatomical plates are measured and compared with, never copied into a model or a map.
