"""pack.py <level folder> <textures folder> <out.glb> kind=ktx2|png [max=4096]        writes one GLB a normal engine reads.
Metres, y up. A node a part, a mesh a material below it; what is set many times uses EXT_mesh_gpu_instancing. COLOR_0 = the tone of each stone and timber, TEXCOORD_1 = its place on the baked light sheet, _LIGHT = baked light in its points
(R lanterns, G and B two groups of candles, A sky; square root of the light / 4). An engine that does not know _LIGHT simply ignores it."""
import hashlib, json, os, struct, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D, TEX, OUTF = sys.argv[1:4]; KW = dict(a.split('=', 1) for a in sys.argv[4:]); KTX = KW.get('kind', 'ktx2') == 'ktx2'; LOOSE = OUTF.endswith('.gltf');      # .gltf: pages lie beside it as PNG files, for engines that do not read KTX2
if LOOSE: KTX = False; os.makedirs(os.path.join(os.path.dirname(OUTF), 'pages'), exist_ok=True)
CAP = int(KW.get('max', 4096)); J = json.load(open(os.path.join(D, 'venue.json'))); Z = np.load(os.path.join(D, 'venue.npz')); MAT = json.load(open(os.path.join(TEX, 'materials.json')))
LIGHT = np.load(os.path.join(D, 'light.npz')) if os.path.exists(os.path.join(D, 'light.npz')) else None
VARY = dict(terrace_stone=.16, glazed_tile=.22, ridge_glaze=.12, drum_stone=.08, gilt=.06, red_paint=.10, bracket_blue=.14, bracket_green=.14, bracket_line=.12); TWO = ('petal', 'ribbon', 'blossom', 'leaf')
G = dict(asset=dict(version='2.0', generator='cafe duet venue, realtime/pack.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='cafe_duet_venue', children=[])], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=[], bufferViews=[], extensionsUsed=['KHR_mesh_quantization', 'EXT_mesh_gpu_instancing', 'KHR_materials_emissive_strength'], extensionsRequired=['KHR_mesh_quantization', 'EXT_mesh_gpu_instancing'])
blob = bytearray()
def view(b, target=None, stride=None):
    while len(blob) % 4: blob.append(0)
    v = dict(buffer=0, byteOffset=len(blob), byteLength=len(b)); blob.extend(b); target and v.__setitem__('target', target); stride and v.__setitem__('byteStride', stride); G['bufferViews'].append(v); return len(G['bufferViews']) - 1
CT = {'f4': 5126, 'u4': 5125, 'u2': 5123, 'i2': 5122, 'u1': 5121, 'i1': 5120}
def acc(a, kind, norm=False, target=34962, minmax=False):
    a = np.ascontiguousarray(a); t = a.dtype.str[1:]; n = a.shape[1] if a.ndim > 1 else 1; w = a.itemsize * n; pad = (-w) % 4; b = a
    if pad and target == 34962: b = np.zeros((len(a), n + pad // a.itemsize), a.dtype); b[:, :n] = a
    v = view(b.tobytes(), target, (w + pad) if target == 34962 and pad else None); r = dict(bufferView=v, componentType=CT[t], count=len(a), type=kind); norm and r.__setitem__('normalized', True)
    if minmax: r['min'], r['max'] = [float(c) if t == 'f4' else int(c) for c in a.min(0)], [float(c) if t == 'f4' else int(c) for c in a.max(0)]
    G['accessors'].append(r); return len(G['accessors']) - 1
# ---- pictures: how fine each page needs to be, from how close one comes to it (colour, relief, roughness; headsets: half)
VRL = CAP <= 2048 and 'vr' in os.path.basename(D.rstrip('/')); CLASS = dict(A=(2048, 2048, 1024), B=(2048, 1024, 1024), C=(1024, 1024, 512), D=(512, 512, 512), E=(256, 256, 256), L=(4096, 2048, 1024))
FINE = dict(hall_floor='A', hall_painting='A', hall_gate='A', terrace_slabs='A', hall_red='B', hall_red_out='B', hall_vine='B', roof_glaze='B', roof_paint='B', terrace_steps='B', terrace_band='B', hall_carve='B', table_top='B', cherry_bloom='B', silk_far='E', silk_far_leaf='E', clock_letter_far='D', boat_rope='D', fallen_petal='E', petal_cherry='E', ribbon='E', carved_stone='C', hall_stone='C', hall_gilt='C', leaf_willow='C', bark_willow='D', leaf_pine='C', bark_pine='D')
def fine(m, role): c = FINE.get(m) or ('L' if m.startswith('granite') else 'C' if MAT[m]['kind'] == 'page' else 'D'); n = CLASS[c][{'color': 0, 'emit': 0, 'normal': 1, 'orm': 2}[role]]; n = min(n, 1024) if role == 'emit' else n; return max(n // 2, 128) if VRL else n
CACHE = os.path.join(TEX, 'ktx'); os.makedirs(CACHE, exist_ok=True)
def picture(f, role, cap):
    src = os.path.join(TEX, f); out = os.path.join(CACHE, f'{f[:-4]}_{cap}' + ('.ktx2' if KTX else '.png')); st = hashlib.md5(open(src, 'rb').read()).hexdigest()
    if os.path.exists(out) and os.path.exists(out + '.of') and open(out + '.of').read() == st: return open(out, 'rb').read()
    im = Image.open(src); k = max(im.size) / cap; tmp = out[:-5 if KTX else -4] + '.in.png'; im = im.resize((max(4, int(im.width / k)), max(4, int(im.height / k))), Image.BOX if k == int(k) else Image.LANCZOS) if k > 1 else im
    if not KTX: im.save(out, optimize=False, compress_level=9)
    else:
        a = im.mode == 'RGBA'; im.save(tmp, compress_level=1); fmt = ('R8G8B8A8' if a else 'R8G8B8') + ('_SRGB' if role in ('color', 'emit') else '_UNORM'); tf = 'srgb' if role in ('color', 'emit') else 'linear'
        rdo = ['--uastc-rdo', '--uastc-rdo-l', '.6'] if os.environ.get('RDO') else []; enc = ['--encode', 'uastc', '--uastc-quality', '1', *rdo, '--zstd', '18', '--threads', '4'] if role in ('normal',) or a else ['--encode', 'basis-lz', '--clevel', '3', '--qlevel', '220']
        r = subprocess.run(['ktx', 'create', '--format', fmt, '--assign-tf', tf, '--generate-mipmap', '--mipmap-wrap', 'wrap', *enc, tmp, out], capture_output=True, text=True); os.remove(tmp)
        if r.returncode: print('KTX', f, r.stderr[-300:]); raise SystemExit(1)
    open(out + '.of', 'w').write(st); return open(out, 'rb').read()
used = [m for m in dict.fromkeys(q['material'] for q in J['meshes'])]; jobs = list(dict.fromkeys((f, r, fine(m, r)) for m in used for r, f in MAT[m]['maps'].items()))
with ThreadPoolExecutor(32) as ex: data = dict(zip(jobs, ex.map(lambda q: picture(*q), jobs)))
tex = {}
same = {}      # pages that are equal to the last byte are stored once
for (f, r, _), b in data.items():
    h = hashlib.md5(b).hexdigest()
    if (h, r) in same: tex[(f, r)] = same[(h, r)]; continue
    if LOOSE: open(os.path.join(os.path.dirname(OUTF), 'pages', f), 'wb').write(b)
    G['images'].append(dict(name=f[:-4], uri='pages/' + f) if LOOSE else dict(name=f[:-4], mimeType='image/ktx2' if KTX else 'image/png', bufferView=view(b))); i = len(G['images']) - 1; G['textures'].append(dict(name=f[:-4], sampler=0, **(dict(extensions=dict(KHR_texture_basisu=dict(source=i))) if KTX else dict(source=i)))); tex[(f, r)] = same[(h, r)] = len(G['textures']) - 1
if KTX: G['extensionsUsed'].append('KHR_texture_basisu'); G['extensionsRequired'].append('KHR_texture_basisu')
mid = {}
for m in used:
    j = MAT[m]; v = VARY.get(m, .09 if j['kind'] == 'page' else 0.); p = dict(baseColorFactor=[min(1., c * (1 + v)) for c in j['color']] + [1.], roughnessFactor=j['rough'], metallicFactor=j['metal']); o = dict(name=m, pbrMetallicRoughness=p, extras=dict(kind=j['kind'], metres=j['metres'], mean=[round(c, 4) for c in j['mean']], vary=v, **({'through': True} if j.get('through') else {}))); t = lambda r: dict(index=tex[(j['maps'][r], r)])
    if 'color' in j['maps']: p['baseColorTexture'] = t('color')
    if 'orm' in j['maps']: p['metallicRoughnessTexture'] = t('orm')
    if 'normal' in j['maps']: o['normalTexture'] = t('normal')
    if 'emit' in j['maps']: o['emissiveTexture'] = t('emit'); o['emissiveFactor'] = [1., 1., 1.]; o['extensions'] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=j.get('power', 1.)))
    if j.get('alpha'): o['alphaMode'] = 'MASK'; o['alphaCutoff'] = .5
    if j.get('through') or m.startswith(TWO): o['doubleSided'] = True
    mid[m] = len(G['materials']); G['materials'].append(o)
# ---- meshes
parts = {}; side = bytearray(); table = []
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, .25 * s]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1 + R[i, i] - R[j, j] - R[k, k], 1e-12)) * 2; q = [0, 0, 0, (R[k, j] - R[j, k]) / s]; q[i] = .25 * s; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
for q in J['meshes']:
    k = q['key']; P, N, U, T, I = (Z[f'{k}:{c}'] for c in 'PNUTI'); v = G['materials'][mid[q['material']]]['extras']['vary']; copies = q['how'] == 'copies'; a = {}; node = dict(name=f'{q["part"]}__{q["name"]}' + (f'__{q["material"]}' if q['name'] != q['material'] else ''))
    if copies: a['POSITION'] = acc(P, 'VEC3', minmax=True)
    else: lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; s = float((hi - lo).max() / 2) or 1.; a['POSITION'] = acc(np.round((P - c) / s * 32767).astype('i2'), 'VEC3', True, minmax=True); node['translation'] = c.tolist(); node['scale'] = [s] * 3
    a['NORMAL'] = acc(np.round(np.clip(N, -1, 1) * 32767).astype('i2'), 'VEC3', True); a['TEXCOORD_0'] = acc(np.stack([U[:, 0], 1 - U[:, 1]], 1).astype('f4'), 'VEC2')
    if 'ids' in q: a['_ID'] = acc(T.astype('f4'), 'SCALAR')
    elif not copies and v: w = np.round((1 - v + 2 * v * T) / (1 + v) * 255).astype('u1'); a['COLOR_0'] = acc(np.stack([w, w, w, np.full_like(w, 255)], 1), 'VEC4', True)
    if f'{k}:K' in Z.files: a['COLOR_0'] = acc(np.round(np.clip(np.c_[Z[f'{k}:K'], np.ones(len(P))], 0, 1) * 65535).astype('u2'), 'VEC4', True)
    if f'{k}:L' in Z.files: L = Z[f'{k}:L']; a['TEXCOORD_1'] = acc(np.round(np.clip(np.stack([L[:, 0], 1 - L[:, 1]], 1), 0, 1) * 65535).astype('u2'), 'VEC2', True)
    if LIGHT is not None and k in LIGHT.files and not copies: a['_LIGHT'] = acc(LIGHT[k], 'VEC4', True)
    p = dict(attributes=a, indices=acc(I.reshape(-1).astype('u2' if len(P) < 65535 else 'u4'), 'SCALAR', target=34963), material=mid[q['material']]); G['meshes'].append(dict(name=node['name'], primitives=[p])); node['mesh'] = len(G['meshes']) - 1
    if copies:
        M = Z[f'{k}:M'].astype('f8'); S = np.linalg.norm(M[:, :3, :3], axis=1); Q = np.array([quat(m[:3, :3] / s) for m, s in zip(M, S)], 'f4'); node['extensions'] = dict(EXT_mesh_gpu_instancing=dict(attributes=dict(TRANSLATION=acc(M[:, :3, 3].astype('f4'), 'VEC3', target=None), ROTATION=acc(Q, 'VEC4', target=None), SCALE=acc(S.astype('f4'), 'VEC3', target=None))))
        node['extras'] = dict(tone=[round(float(t), 3) for t in Z[f'{k}:O']] if len(M) < 400 else [], vary=v, **(dict(things=[J['things'][t]['name'] for t in q['things']]) if 'things' in q else {}))
        if LIGHT is not None and k in LIGHT.files: b = LIGHT[k].tobytes(); table.append(dict(name=node['name'], at=len(side), copies=len(M), points=len(P))); side.extend(b)      # [copy, point, 4]
    elif 'ids' in q: node['extras'] = dict(things=[J['things'][t]['name'] for t in q['ids']])
    if q['part'] not in parts: G['nodes'].append(dict(name=q['part'], children=[])); parts[q['part']] = len(G['nodes']) - 1; G['nodes'][0]['children'].append(parts[q['part']])
    G['nodes'].append(node); G['nodes'][parts[q['part']]]['children'].append(len(G['nodes']) - 1)
if os.path.exists(os.path.join(D, 'sheet.png')) and not LOOSE:
    a = Image.open(os.path.join(D, 'sheet.png')); sh = OUTF[:-4] + '.sheet.ktx2'; r = subprocess.run(['ktx', 'create', '--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '2', '--zstd', '18', '--generate-mipmap', os.path.join(D, 'sheet.png'), sh], capture_output=True, text=True); print('light sheet', a.size, os.path.getsize(sh) // 1000, 'kB', r.stderr[-200:])
if LOOSE:
    G['buffers'] = [dict(byteLength=len(blob), uri=os.path.basename(OUTF)[:-5] + '.bin')]; [G.pop(k) for k in ('textures', 'images') if not G[k]]; open(OUTF[:-5] + '.bin', 'wb').write(blob); json.dump(G, open(OUTF, 'w'), separators=(',', ':')); print(f'PACKED {OUTF}: {len(blob) / 1e6:.1f} MB of meshes, {len(G["images"])} PNG pages, {sum(os.path.getsize(os.path.join(os.path.dirname(OUTF), i["uri"])) for i in G["images"]) / 1e6:.0f} MB'); raise SystemExit
G['buffers'] = [dict(byteLength=len(blob))]
for k in ('textures', 'images'):
    if not G[k]: G.pop(k)
js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); blob += b'\0' * (-len(blob) % 4)
with open(OUTF, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
base = OUTF[:-4]; open(base + '.light.bin', 'wb').write(bytes(side)); json.dump(dict(copies=table, lamps=J['lamps'], things=J['things']), open(base + '.json', 'w'))
fm = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'pages', 'out')      # where feet went over the stage, and the dance figure: one picture over the whole floor
def floor_map():
    """where that picture lies: where it was drawn, or beside the finished scenes"""
    for n in ('hfloor_map_2k.png', 'hfloor_map.png'):
        if os.path.exists(os.path.join(fm, n)): return os.path.join(fm, n)
        for l in ('desktop', 'film'):
            t = os.path.join(fm, '..', '..', '..', '..', 'venue', 'textures', l); j = os.path.join(t, 'names.json'); k = 'assets/pages/out/' + n
            if os.path.exists(j) and k in (q := json.load(open(j))): return os.path.join(t, q[k])
if 'hall_floor' in used and os.path.exists(os.path.join(fm, 'hfloor_map.json')):
    src = floor_map(); im = Image.open(src).convert('RGB'); k = max(im.size) / min(CAP, 2048); im = im.resize((int(im.width / k), int(im.height / k)), Image.LANCZOS) if k > 1 else im; t = os.path.join(CACHE, 'floor.in.png'); im.save(t); subprocess.run(['ktx', 'create', '--format', 'R8G8B8_UNORM', '--assign-tf', 'linear', '--encode', 'uastc', '--uastc-quality', '2', '--zstd', '19', '--generate-mipmap', t, OUTF[:-4] + '.floor.ktx2'], capture_output=True); os.remove(t); W0 = json.load(open(os.path.join(fm, 'hfloor_map.json'))); q = json.load(open(base + '.json')); q['floor'] = W0; json.dump(q, open(base + '.json', 'w'))
print(f'PACKED {OUTF}: {os.path.getsize(OUTF) / 1e6:.1f} MB, {len(J["meshes"])} meshes, {len(used)} materials, {len(G.get('images', []))} pictures ({sum(len(b) for b in {hashlib.md5(b).hexdigest(): b for b in data.values()}.values()) / 1e6:.1f} MB), points {sum(q["points"] for q in J["meshes"]):,}')
