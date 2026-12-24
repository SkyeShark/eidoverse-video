"""photos.py: fetches the CC0 scans (Poly Haven) the pages are built on, 4K, into photos/<name>_<map>.jpg"""
import json, os, sys, urllib.request as U, concurrent.futures as C
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'photos'); os.makedirs(D, exist_ok=True); H = {'User-Agent': 'asset-fetch/1.0'}
N = sys.argv[1:] or 'wood_peeling_paint_weathered wood_table_worn old_planks_02 dark_wooden_planks green_rough_planks lacquered_cherry_wood worn_tile_floor worn_rock_natural_01 marble_cliff_01 rock_face_03 mossy_rock sakura_bark red_plaster_weathered'.split()
def get(u): return U.urlopen(U.Request(u, headers=H), timeout=90).read()
def one(n):
    f = json.loads(get('https://api.polyhaven.com/files/' + n)); i = json.loads(get('https://api.polyhaven.com/info/' + n)); o = []
    for k, w in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('Displacement', 'disp')):
        p = os.path.join(D, f'{n}_{w}.jpg')
        if k in f and not os.path.exists(p): d = get(f[k]['4k']['jpg']['url']); open(p, 'wb').write(d)
        o.append(w if k in f else '-' + w)
    json.dump(i.get('dimensions') or [2000, 2000], open(os.path.join(D, n + '.json'), 'w')); return n, i.get('dimensions'), o
for r in C.ThreadPoolExecutor(8).map(one, N): print(*r, flush=True)
