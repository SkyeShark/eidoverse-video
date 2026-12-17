# Human Creator · WIP 790

This preview adds two adjustable human bases to the [Bestiary](../README.md). It has its own
entry point, so existing `Bestiary.create` scenes keep their original models and controls.

![Two portraits at rest, smiling and blinking, rendered using the public scene](preview.png)

The rows show the F and M bases at age 68 with face seed 4. Both use the same animated smile.
The example uses a dark, opaque studio material below the neck. It contains no garment simulation.
[Watch the forward reach](reach.mp4) to see the earlier and revised underarm fit in a separate
geometry study at normal and half speed.

## Try the portrait

From the repository root, follow the [installation guide](../../../docs/SETUP.md) and run

```sh
python eido.py doctor --gpu-only
deno run --allow-read eidoverse/bestiary/human_creator/check_assets.js
python eido.py render eidoverse/bestiary/human_creator/portrait.json --at 0 --at 1.333 --at 2.033 --jump
```

For the complete three-second smile, omit the three `--at` arguments and `--jump`.
The movie goes to `work/bestiary/portrait790F.mp4`. To try the other base, change
`const sex = 'F'` to `'M'` in [portrait.js](portrait.js). Set a different `outputVideo`
in [portrait.json](portrait.json) to keep both takes. The scene sets up a portrait window,
drives the expressions before the VRM update and divides the nod between the head and neck.

## Use in a scene

Import the module during the native renderer's asynchronous setup, after it has installed
Three.js and the VRM helpers. Here `key` is a directional light already in the scene.

```js
const url = new URL('bestiary/human_creator/candidate790.js', EIDOVERSE_DIR);
const { createHumanCandidate, portraitWindow } = await import(url.href);
portraitWindow(key);
const h = await createHumanCandidate({ sex: 'F', age: 49, face: { seed: 4 }, idles: false });
scene.add(h.group);
```

Call `portraitWindow` once per scene. The cast shares the light uniforms.
Keep the handle and supply a fresh sample before each update, with time in seconds.

```js
h.setPerformance({ focusPoint: { offset: [0, 0.09, 0.92], weight: 1 } });
h.update(t);
```

The offset is in metres relative to the head pivot, along world axes. Calling
`h.setPerformance()` clears the sample. The optional `smileLift`, `independentThumb`,
`reachWeb` and `thumbPressure` channels control correctives. Hand channels accept
`{ L: 0.5, R: 0.5 }` with weights from 0 to 1. They supplement authored joint poses.
For the expression and head curves, see [sampleSmile780](smile780.js) and the scene above.
Use one timeline to drive `h.update(t)`. The preview requires manual updates.

## Contents and limits

- The two bases ship with identity data, eyelid folds, skin detail, brows, lashes,
  scalp layers and alpha-card hair. F defaults to the long side part and M to the short crop.
  The code includes shoulder and hand corrections and age-dependent joint limits.
  The preview does not include the legacy outfit catalogue, robot hands or a forge rebuild.
- Both body files and both skin packs are stored in binary parts under
  [the asset directory](../../../work/bestiary/human_creator). The [loader](read_asset.js)
  reads them directly. No conversion or Git LFS step is required. The verification command
  checks the original SHA-256 values in [the index](split_assets.json). A sparse checkout
  also needs `work/bestiary/human/h3/material/lut/skin_lut_preint.f16`.
- Use a GPU with enough texture and sampler bindings for the layered materials. The renderer
  requests the adapter's supported limits at device creation. Both portraits were checked
  on hardware WebGPU with Deno 2.8.1 and an RTX 5090 Laptop GPU.
- Inspect the silhouette of the long hair and the shadows under the locks beside the neck.
  The cards can show gaps and grain, particularly without temporal antialiasing.
  A small angular step remains below the arm during the forward reach. The local contact
  checks cover the tested lifts only. Extreme combinations of identity and pose need further work.

See [third-party sources and notices](../THIRD_PARTY.md) for model and measurement credits.
