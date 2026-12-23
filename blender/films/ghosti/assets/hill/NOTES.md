# The hill in winter

The .blend lies here in pieces: `python blender/films/ghosti/unpack.py` puts it together. The flat tree cards of `hill_woods` are not in this copy (`../hill_woods` stands in their place).

Deliverables: `hill.blend` (the set) and `hill.py` (its light and its few moving parts). Everything else here is how they are made.

## Use it in a shot
```python
import sys; sys.path.insert(0, '<this folder>'); import hill
hill.load(scene)                                  # the whole set linked, plus its own copies of what a shot changes; skip=('hill_woods',) leaves a part out
hill.film(scene, samples=32)                      # EEVEE as the set was lit for (AgX Base Contrast, exposure 0; shadow pool 1 GB; persistent data ON: it halves a frame)
hill.dress(scene, cam, 'night', f0, f1)           # 'night' 'late' 'blue' 'gold' 'sunrise', held; any value by name: dress(..., village=12, moon=0.7)
hill.blend(scene, cam, 'blue', 'gold', f0, f1)    # a passage between neighbours
hill.star_trails(scene, cam, f0, f1, hours=5)     # cam_trails is framed for it
hill.snowfall(scene, cam, 0.8, f0, f1)            # call again with another amount: it fades between the calls
hill.set_prints(scene, [(x, y, z, yaw, side, frame), ...])   # yaw = the walker's rotation_euler.z (0 faces -Y); side +1 left, -1 right
hill.door(scene, 0.0, 100); hill.door(scene, 1.7, 130)       # radians, outward
```
- Every look value is a custom property of the SCENE (`scene['village']`, `scene['ms_dens']` ...), so linked materials follow it and you can key any of them by hand after `dress`.
- `dress` also sets the camera's clip range (0.1 m to 26 km) and the pixel size the stars, glints and flakes use. Call it once per camera.
- Lamps: `hill_moon`, `hill_sun` (suns), `shed_lamp` (point, in the shed). Nothing else lights the set but the sky.

## Collections in hill.blend
| collection | what |
| --- | --- |
| `hill_path` | `snow_path` (1 cm snow: the path and 2.7 m about the bench; modifier **SnowPrints**: Prints, Depth, Rim, Size, Detail 0-2) and `prints` (a dozen test steps) |
| `hill_snow` | `snow_near` (2 cm to 12 m), `snow_mid` (5 cm to 32 m), `snow_far` (20 cm to 95 m) |
| `hill_valley` | `valley_land`, `river_ice`, `village`, `hedges` |
| `hill_woods` | `valley_trees_*` (52,000 trees as cards baked from the near ones) |
| `hill_trees` | `conifer_000` ... one empty per tree (move or hide any), `old_oak` |
| `hill_shed` | `shed_root` (empty) and the shed; `shed_lamp`; `shed_smoke_from` (empty at the pipe's mouth) |
| `hill_door` | **`shed_door`**, origin on its hinges, standing free in world space: `rotation_euler.z = shed_door['shut'] - angle` (`hill.door` does it) |
| `hill_wall`, `hill_herm`, `hill_grass`, `hill_air` | wall, posts and `gate` (on `gate_hinge`); `herm`, `herm_snow`; `dry_grass`; `shed_smoke`, `village_smoke`, `valley_mist` |
| `hill_light` | from `hill.py`: the lamps, `hill_stars`, `hill_star_trails`, `hill_moon_disc`, `hill_morning_star`, `snowfall` |

## Files
- The steps of a rebuild: `grow snow land far ground set trees light air grass assemble` (`herm`, `sky`, `cards` only when those change; `cards` needs the GPU).
- `build/hk.py` where everything stands and how high the ground is. `build/bk.py` node kit; sky, haze, snow shaders. `build/kit.py` boards, stones, tubes. `build/mk_*.py` arrays (system Python). `build/b_*.py` Blender.
- `hill.blend` reads `textures/` by relative path: keep the folder together.

## Worth knowing
- EEVEE's subsurface pass compares 16-bit object ids: over about 65,000 instances in a scene, subsurface snow renders BLACK. The woods and hedges are single meshes for that reason. Keep any scatter you add small, or realize it.
- The sun lamps' `shadow_maximum_resolution` is 12 mm: at EEVEE's default (1 mm) the shadow pool overflows and a frame takes a minute.
- North is 18 degrees off +X, so the sky is the true one for 51.5 N: the stars, the moon's going down, the sun's place. Star positions and colours: Hipparcos, 44,861 stars.
