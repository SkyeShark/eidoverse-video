# The air over the valley: fog and clouds

The fog maps in `tex/` are half the size the film was rendered with.

`air.py` puts it into a shot; `air.blend` holds the node groups; `tex/` holds what was marched. Everything else here is how it is made.

## Use it
```python
import sys; sys.path.insert(0, '<this folder>'); import air
# last: after hill.load / hill.dress / hill.blend / hill.star_trails, and after woods.swap
air.put(sc, cam, shot, f0, f1)                    # shot: a name of film/clock.py. The old mist and cirrus go, this shot's fog and clouds come
air.strength(sc, fog=1.0, clouds=1.0)             # how much of each (0 none, .7 thinner, 1.2 more); frame=... keys it
air.relight(sc, shot, f0, f1)                     # only if the look is dressed again after put
```
- It follows the look and the clock by itself: colours are keyed from the look's own scene properties, the drift runs from the frame. No handlers; a saved scene renders any frame alone. Calling `put` twice is safe.
- Fog in the valley: ridge, alone, stories, wheel, steps, sun. Clouds: every shot from door to title but room (it shows no sky). `put` knows; for a shot without fog it only takes the old mist away.
- The clouds are marched only for the directions the shot's camera saw then (`build/view.py`, CAMS). Move the camera and they have to be marched again (`bake.py sky <shot>`, a minute): beyond its window the map repeats its last column, and the sky turns into hard level stripes.
- The number of lit windows is marched in (30; 30 to 2 while the stars wheel). If you key `village` to something else, their glow in the mist stays as it was.

## What it does to the scene
- The far things (whatever wears the hill's haze and reaches beyond 250 m: land, ice, hedges, village, its smoke, the cards or the octahedral woods) become the shot's own objects in collections of the same names; their meshes stay linked. Their materials are copies with the group `AIR Fog <shot>` right behind `HILL Haze`: each surface looks up its own direction and distance, so a tree stands in the fog where it stands in the valley.
- The world gets `AIR Clouds <shot>`, for the eye only: the light on the set stays as it was (the old cirrus still lights it, unseen). `hill_stars`, `hill_star_trails`, `hill_moon_disc`, `hill_morning_star` go out behind the clouds by the same group.
- Scene properties `air_*` (fog), `airc_*` (clouds), all keyed: `air_k1` moon or dawn glow, `air_k2` windows or sun, `air_mean` the sky, `air_fog` and `air_cloud` the strengths.
- The clock is a scene property too: `air_t` = film seconds, keyed once, straight through. (No node tree of mine is animated, so nothing far is worked out again on a frame.)
- `AIR Sky` is a copy of the hill's `HILL Sky` with its own table (`tex/sky_lut.tif`).

## The air, by the clock
| film s | clouds | fog |
| --- | --- | --- |
| 136 - 168 | snow cloud breaking up, moonlit (stratocumulus, 1.15 km up, drifting); its shade wanders over the valley | banks along the river 5 to 15 m deep, silver; thin mist among the houses, their windows glow in it; behind the ridge a whole sea of it |
| 168 - 192 | one low bank, under 5 degrees | the same air; while the stars wheel it passes five hours: silkier, deeper |
| 192 - 228 | thin high bands (5.6 km), lit from below by the coming sun | thickens; pools under the woods to the right |
| 228 - 265 | long ragged banks (2.5 km) leaning down to the sun, a clear place round the sun itself | deepest: roofs, the church and the woods stand out of it; the sun strikes it between 249 and 251 |
Drift 0.7 m/s down the valley. All of it is in `air.py`: `fog_state(t)`, `cloud_state(t)`, `fog_lights(t)`; the colours in `colours()`.

## How it is made, and made again
- `build/bake.py [fog|sky|all] [shot ...]` (system Python, 9 minutes for everything; one shot under a minute) marches and writes `tex/<shot>_fog.exr/.json`, `tex/<shot>_sky.exr/.json`. Then `build/b_air.py` (Blender, CPU) only if windows or sizes changed. A scene already saved reads the new files by itself.
- `build/fog.py` the fog: where it lies, light through it and through the trees (it takes `../hill_woods/data/places.npz` if that is there), march at 48 distances. `build/clouds.py` the clouds. `build/view.py` a software camera over the set's own geometry, `build/looks.py`: the hill's looks as numbers, `build/comp.py` the shader's arithmetic in numpy.
- Looking without the GPU: `build/rough.py out.png <camera> <film s> <look|a+b+t>` (any shot, roughly lit, with this air), `build/strip.py` (variants of the fog side by side), `build/play.py out.mp4 <shot> <look>` (a baked shot moving).
- `build/x_geo.py` reads the hill again (after its land, village or trees change).
- `build/stage.py` + `build/render.py`: the film's shots staged on the CPU, rendered on the GPU.
