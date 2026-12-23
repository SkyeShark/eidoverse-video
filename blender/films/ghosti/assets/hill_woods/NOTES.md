# The woods in the distance

Deliverables: `woods.blend` (collection `woods_far`, sheets in `textures/` by relative path) and `woods.py`.

## Use it in a shot
```python
import sys; sys.path.insert(0, '<this folder>'); import woods
hill.load(sc, link=True); ...                     # the hill as always
woods.swap(sc, cam)                               # the flat cards (hill_woods) are left out of the view layer, these trees stand in their place
```
- Call it any time after `hill.load`, before or after `hill.dress` / `hill.blend`. Nothing to key, nothing to repeat for another camera: `cam` is not even used.
- `woods.swap(sc, cam, link=False)` brings the trees in as the shot file's own data (about 57 MB of mesh) instead of linking them.
- `woods.swap(sc, cam, haze=<node group>)` puts another group in place of `HILL Haze` in every tree material (inputs `Shader`, `Amount`; output `Shader`). This is the place for the new air.
- `woods.back(sc)` shows the flat cards again. `hill.load(skip=('hill_woods',))` is fine too.

## What it is
- 134,000 trees and bushes, 17 kinds, one quad each: 123 still meshes `woods_<kind>_<wedge>` (a kind of tree, an eighth of the land), sorted near to far. 17 materials `woods_<kind>`, one shader.
- An octahedral impostor: 12 x 12 orthographic views over the upper half of the sphere (44 of them round the horizon, the rings drawn toward it: 0, 7, 21, 41, 63, 80 degrees), 256 px a view (128 for bushes). The shader takes the three nearest views, follows this pixel's own ray into each view's plane, shifts it by the depth it finds there, blends by weight x coverage.
- The quad turns on the GPU (the material's Displacement output, method Displacement): in the camera's passes it faces the camera, in a lamp's shadow pass it faces the lamp and shows the lamp the views taken from the lamp's side. So the shadows on the fields are those of the trees, for the moon and for the sun, and no frame costs any evaluation. Motion vectors stay those of a still thing.
- Sheets of a kind: `imp_<kind>_a.png` R coverage, G whiteness (snow over the dark of the tree), B A the normal's right and up in its own view; `_b.png` (half size) the light each point can see from any direction, c0 + c.L (it gives the shade boughs throw on each other, and how much sky a point sees); `_d.png` (half size) depth. Colour: `dark` of the kind, `SNOW`, mixed by whiteness.
- Attributes on the quads: `foot` (x y z), `stand` (size, turn, build = width against height), `mix` (snow, how hemmed in, tone).
- Light: Diffuse + Translucent (lamps, with their shadows) and an Emission that makes up the sky's part where the crown sees sky but not the lamp. Everything reads the scene's properties the hill already keys (`key_dir`, `key_col`, `amb`, `gr`, `sk_*`, `hz_*`, `ms_*`).

## Kinds
`spruce_a b c d` (21 to 7.6 m), `near_a near_c` (the conifers of the knoll, finer snow), `pine_a`, `oak` (the old oak by the bench, same seed) `oak_b beech ash alder birch_a birch_b`, bushes `thorn_a b c`.

## Files (build/)
- `b_dump.py` (Blender, CPU) the hill's own trees as arrays. `grow.py` (system Python) all kinds: SeedThree's skeletons and needle sprays, twigs, snowfall -> `data/src_*.npz`. `see.py` a lit picture of them.
- `capture.py KIND ...` the sheets, on the CPU with a small rasteriser (`rast.py`): under a minute a kind.
- `place.py` where each tree stands, from the hill's `data/far.npz` -> `data/places.npz`.
- `b_woods.py` (Blender, CPU, 15 s) -> `woods.blend`. `nodeval.py KIND` works the material out in numpy to check the wiring.
- `valley.py out.png --cam r5behind --look night [--crop x0,y0,x1,y1 --zoom 3]` the valley with these woods WITHOUT the GPU: the shader's own arithmetic, the hill's light, haze and AgX (`aview.py`, `alooks.py` are the air builder's). Not in it: stars, the shed, the near trees.
Rebuild after a change of a tree: `grow.py K; capture.py K; b_woods.py`. After a change of places: `place.py; b_woods.py`.
