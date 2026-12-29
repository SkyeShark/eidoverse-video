"""CC0 material and models from Poly Haven -> tex/cc0 (textures, skies) and data/cc0 (models as glTF); writes SOURCES.txt"""
import json, os, urllib.request, concurrent.futures as cf
UA = {'User-Agent': 'Mozilla/5.0 (scene builder)'}; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180).read()
T = {'coast_sand_05': '4k', 'damp_beach_sand': '4k', 'damp_beach_sand_02': '2k', 'coast_sand_01': '2k', 'coast_sand_03': '2k', 'aerial_beach_01': '2k', 'aerial_beach_02': '2k', 'dense_sand': '2k', 'snow_02': '4k', 'snow_01': '2k', 'snow_field_aerial': '2k', 'wood_planks_grey': '4k', 'weathered_planks': '2k', 'old_planks_02': '2k', 'dark_rock_02': '2k', 'rock_boulder_dry': '2k', 'white_plaster_rough_01': '2k', 'rusty_metal_02': '2k', 'shell_floor_01': '2k', 'clean_pebbles': '2k'}
H = {'overcast_soil_puresky': '4k', 'kloppenheim_02_puresky': '4k', 'belfast_sunset_puresky': '4k', 'snow_field_puresky': '4k', 'qwantani_dawn_puresky': '4k', 'kloofendal_overcast_puresky': '4k'}
M = {'rock_face_01': '2k', 'rock_face_02': '2k', 'boulder_01': '2k', 'namaqualand_boulder_04': '2k', 'rock_moss_set_01': '2k', 'rock_moss_set_02': '2k', 'dead_tree_trunk_02': '1k', 'dry_branches_medium_01': '1k'}
jobs = []; src = ['All from Poly Haven, licence CC0 (https://polyhaven.com/license)']
def files(k): return json.loads(get('https://api.polyhaven.com/files/' + k))
for k, r in T.items():
    F = files(k); src.append(f'{k}\thttps://polyhaven.com/a/{k}\tCC0\ttexture')
    for m, s in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('Displacement', 'disp'), ('AO', 'ao')):
        if m not in F: print('NOTE no', k, m); continue
        if m == 'AO': continue
        q = F[m].get(r) or F[m]['2k']; jobs.append((q['jpg']['url'], f'{R}/tex/cc0/{k}_{s}.jpg'))
for k, r in H.items():
    F = files(k); src.append(f'{k}\thttps://polyhaven.com/a/{k}\tCC0\tsky'); jobs.append((F['hdri'][r]['hdr']['url'], f'{R}/tex/cc0/{k}.hdr'))
for k, r in M.items():
    F = files(k); g = F['gltf'][r]['gltf']; src.append(f'{k}\thttps://polyhaven.com/a/{k}\tCC0\tmodel'); jobs.append((g['url'], f'{R}/data/cc0/{k}/{k}.gltf'))
    for p, q in g['include'].items(): jobs.append((q['url'], f'{R}/data/cc0/{k}/{p}'))
def one(j):
    u, p = j
    if os.path.exists(p) and os.path.getsize(p) > 100: return 0
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for t in range(3):
        try: b = get(u); open(p, 'wb').write(b); return len(b)
        except Exception as e: err = e
    print('NOTE failed', u, err); return 0
with cf.ThreadPoolExecutor(6) as ex: n = sum(ex.map(one, jobs))
open(f'{R}/SOURCES.txt', 'w').write('\n'.join(src) + '\n'); print('DONE', len(jobs), 'files', n >> 20, 'MB')
