# Human Creator (WIP)

Adjustable adults for real-time scenes: a woman and a man with their own faces, bodies, ages, skin,
eyes, brows, hair and beards. It has its own entry point, so existing `Bestiary.create` scenes keep
their original models and controls. Part of the [Bestiary](../README.md); work in progress.

![Twelve people made with this module, drawn in the engine](people.png)

## Try it

From the repository root, follow the [installation guide](../../../docs/SETUP.md) and run

```sh
python eido.py doctor --gpu-only
deno run --allow-read eidoverse/bestiary/human_creator/check_assets.js
python eido.py render eidoverse/bestiary/human_creator/people.json --at 1.0
```

[people.js](people.js) puts four strangers side by side; change `SEEDS` for others.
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

The creator makes adults. An age under 18 is refused with an error.

## Hair

Every style is a painted scalp, a low textured form and a few hundred alpha cards in one draw call.
Hanging hair rides a small spring cage that keeps off the head, neck and shoulders.

| Style | Triangles near | far away | Moves |
|---|---:|---:|---|
| `long`, `shoulder`, `bob` | 6,450 | 670 or less | springs |
| `wavy`, `wavy_shoulder`, `wavy_bob` | 6,450 | 670 or less | springs |
| `ringlets` | 5,846 | 354 | springs |
| `ponytail`, `braid` | 5,298, 5,126 | 300 or less | springs |
| `bun` | 4,950 (F), 4,726 (M) | 252 | with the head |
| `afro` | 4,449 (F), 4,482 (M) | 1,121 or less | with the head |
| `crop`, `swept`, `fade` | 3,200, 3,410, 3,072 | 522 or less | with the head |
| `pixie` | 3,139 | 473 | with the head |
| `receded` (M only) | 1,556 | 508 | with the head |
| `buzz` | 793 | 495 | with the head |

All but `receded` are there for both the woman and the man, fitted to each head.
Colours: `black`, `darkbrown`, `brown`, `lightbrown`, `darkblonde`, `blonde`, `red`, `auburn`. Grey comes
by itself with age, first at the temples; `hair: { grey: 0.4 }` sets it by hand. `hair: 'none'` is a shaved head.

## Beards, brows, age

- `beard`: `none`, `shaved` (the shadow of a shaved jaw), `stubble`, `short`, `moustache`, `goatee`.
  Painted hairs in the skin and, from `short` on, up to 2,027 triangles of cards in one draw.
- `brows`: seven shapes (`soft_arch`, `straight`, `high_arch`, `rounded`, `low_heavy`, `fine_high`,
  `upswept`) with `thickness`, `density`, `height`, `arch`, `tail`, `spacing` and `asymmetry`.
- `age` changes the shape of the face as well as the skin: lids, folds, cheeks, jaw line, ears and nose.
- `lips`: `natural` or a lipstick (`nude`, `rose`, `coral`, `red`, `berry`, `plum`, `balm`).

## Contents and limits

- The base files and the two skin packs are stored in binary parts under
  [the asset directory](../../../work/bestiary/human_creator). The [loader](read_asset.js) reads them
  directly; no conversion or Git LFS step is needed. `check_assets.js` compares them with their SHA-256
  values in [the index](split_assets.json). A sparse checkout also needs
  `work/bestiary/human/h3/material/lut/skin_lut_preint.f16`.
- The skin's layered material reads more than sixteen textures, so it needs an adapter with raised
  binding limits. The native renderer asks for them when it creates the device.
- One full skin pack takes about 324 MB of graphics memory per sex. Lighter packs, and lighter levels
  of the body itself, are not in this version yet.
- Bodies are plain skin: put your own clothing on them, or an opaque material as the example scene does.
  The outfits and robot hands of the older humans do not fit this version.
- `long`, `shoulder` and `bob` show too wide a parting from above, and the sides of `crop` lose their single hairs
  a few metres away. In harsh back light the ends of light hair can look dry. Without temporal antialiasing the cards show grain.

See [third-party sources and notices](../THIRD_PARTY.md) for model and measurement credits.
