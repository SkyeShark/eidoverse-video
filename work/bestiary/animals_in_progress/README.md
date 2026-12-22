# Animals in progress

> **WIP.** These animals are still being made. The files here are the newest usable state of each one; shapes, colours,
> file names and joints will change. None of them is wired into `Bestiary.create()` yet.

New species for [Creature Creator v2](../../../eidoverse/bestiary/README.md): realistic animals built for real time, on
the same skeleton and joint conventions as the finished bases, so that limbs, wings, heads and cyborg parts can later be
exchanged between them.

| | | |
|---|---|---|
| ![Mexican redknee tarantula](tarantula.jpg) | ![Honey bee](honey_bee.jpg) | ![Monarch wings](monarch_wings.jpg) |
| Mexican redknee tarantula | Honey bee | Monarch, the wings |
| ![Luna moth wings](luna_wings.jpg) | ![Grey wolf, head](wolf_head.jpg) | ![Red deer stag](red_deer_stag.jpg) |
| Luna moth, the wings | Grey wolf, first fur | Red deer stag, clay in a painted coat |
| ![Horse](horse_clay.jpg) | ![Cyborg foreleg](cyborg_foreleg_on_the_wolf.jpg) | ![Cyborg forearm and hand](cyborg_forearm_and_hand.jpg) |
| Horse, clay | Cyborg foreleg for four-legged animals | Cyborg forearm and hand for people |

![The wrist of the cyborg foreleg](cyborg_foreleg_wrist.jpg)

The pictures are previews: some from the engine, some from the modelling tools.

## Models in this folder's neighbours

Paths are under `work/bestiary/`.

| Animal | Files | Triangles | Maps | State |
|---|---|---:|---|---|
| Mexican redknee tarantula (*Brachypelma hamorii*, female) | `tarantula/mexican_redknee_rig.glb` | 14,660 | 3 at 2048 x 1024 | rigged (94 joints), short coat painted, one draw call |
| its bristles | `tarantula/coat_mexican_redknee.glb` | 14,242 | 3 | alpha cards on the same skeleton |
| Honey bee (*Apis mellifera*, worker) | `bee/honey_bee_rig.glb` | 18,614 | 8 | rigged (86 joints), body and wings |
| its fur | `bee/coat_honey_bee_pile.glb` | 12,792 | 3 | alpha cards on the same skeleton |
| Monarch butterfly (*Danaus plexippus*, male) | `lepidoptera/monarch_wings_rig.glb` | 3,416 | 3 at 2048 | the four wings, with two lighter levels; no body yet |
| Luna moth (*Actias luna*) | `lepidoptera/luna_wings_rig.glb` | 3,612 | 3 at 2048 | the four wings, with two lighter levels; no body yet |
| Grey wolf, red deer, horse | pictures only | | | being modelled from bones, muscles, fat and skin |
| Cyborg foreleg, cyborg forearm and hand | pictures only | | | detailed models; the game versions come next |

The animals are authored larger than life (the tarantula 8 times, the bee 50 times, the wings 20 times) so that their
maps and joints keep precision; `extras.bestiary.life_scale` in each file brings them back to life size.

## Looking at them

Every file is plain glTF 2.0 and opens in any glTF viewer or importer. A viewer shows the shapes, the skeleton and the
base maps; the look in the pictures also needs the materials below.

- [`tarantula/runtime/velvet_cuticle.js`](../tarantula/runtime/velvet_cuticle.js): a dense short pile painted into a
  body's maps (no shine where hair grows, a soft edge light, light through the tips).
- [`lepidoptera/runtime/insect_wing.js`](../lepidoptera/runtime/insect_wing.js): clear wings with interference colours
  (bee) and scaled wings (butterfly, moth) whose single scales are computed close up and which let light through.

Both are TSL materials for the engine's three.js build. In a scene script:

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

The bristles and the fur are card meshes whose hair shader lives in the kit's `runtime/coat.js`; joining them to these
bodies is part of the work that is still open.

## Where the shapes come from

Every animal is modelled by the kit's own code from measurements: photographs of living animals, museum specimens and
public-domain anatomical plates are measured and compared with, never copied into a model or a map.
