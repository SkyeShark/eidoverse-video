"""land_pack.py <land folder> <textures folder> lod=1|2 imp=2048        puts the baked rock, the ridges and the near trees into the same form as the venue (venue.npz, venue.json, light.npz), so that pack.py writes them; the far trees go into forest.json. System Python."""
import json, os, sys, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D, TEX = sys.argv[1:3]; KW = dict(a.split('=') for a in sys.argv[3:]); LOD, IMP = int(KW.get('lod', 1)), int(KW.get('imp', 2048)); TR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'trees'); YUP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], 'f8'); J = json.load(open(os.path.join(D, 'land.json'))); L = {k: v for k, v in np.load(os.path.join(D, 'low.npz')).items()}; R = dict(np.load(os.path.join(D, 'ridges.npz')).items()); tag = os.path.basename(D.rstrip('/'))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); q8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype('u1'); MF = os.path.join(TEX, 'materials.json'); M = json.load(open(MF)); out, info, light = {}, [], {}
c = np.load(os.path.join(D, 'color.npy')).astype('f4'); Image.fromarray(q8(srgb(c))[::-1]).save(os.path.join(TEX, f'granite_{tag}_color.png'), compress_level=1); n = np.load(os.path.join(D, 'normal.npy')).astype('f4'); n[(n.sum(-1) < .05)] = (.5, .5, 1.); Image.fromarray(q8(n)[::-1]).save(os.path.join(TEX, f'granite_{tag}_normal.png'), compress_level=1)
M[f'granite_{tag}'] = dict(kind='page', metres=[1., 1.], through=False, px=list(c.shape[:2]), maps=dict(color=f'granite_{tag}_color.png', normal=f'granite_{tag}_normal.png'), color=[1., 1., 1.], mean=[float(v) for v in c.reshape(-1, 3).mean(0)], rough=.86, metal=0., alpha=False, coat=0.); M['ridge'] = dict(kind='page', metres=[1., 1.], through=False, px=[0, 0], maps={}, color=[1., 1., 1.], mean=[.05, .06, .04], rough=.95, metal=0., alpha=False, coat=0.)
def add(name, mat, P, N, U, I, sky, how='still', **kw):
    k = f'M{len(info)}'; out[k + ':P'], out[k + ':N'], out[k + ':U'], out[k + ':I'] = (P @ YUP.T).astype('f4'), (N @ YUP.T).astype('f4'), U.astype('f4'), I.astype('u4'); out[k + ':T'] = np.full(len(P), .5, 'f4'); info.append(dict(key=k, part='land', name=name, material=mat, how=how, tris=len(I), points=len(P), shadow=False, **{q: v for q, v in kw.items() if q not in ('K', 'M', 'O')})); [out.__setitem__(f'{k}:{q}', kw[q]) for q in ('K', 'M', 'O') if q in kw]
    e = np.zeros((len(P), 4), 'f4'); e[:, 3] = sky; e = q8(np.sqrt(np.maximum(e, 0) / 4)); light[k] = e if how == 'still' else np.repeat(e[None], kw['count'], 0)
# ---- rock in lumps by direction from the island, so that what lies behind the camera is not drawn
ctr = L['P'][L['I']].mean(1); s = np.floor((np.degrees(np.arctan2(ctr[:, 0], ctr[:, 1])) + 180) / 45).astype(int) % 8
for i in np.unique(s): I = L['I'][s == i]; v, w = np.unique(I, return_inverse=True); sk = np.clip((L['sky'][v] if 'sky' in L else np.full(len(v), .5)) * 1.25, .05, 1.); add(f'rock_{i}', f'granite_{tag}', L['P'][v], L['N'][v], L['U'][v], w.reshape(-1, 3), sk)
for k in J['ridges']: add(k, 'ridge', R[k + ':P'], R[k + ':N'], np.zeros((len(R[k + ':P']), 2)), R[k + ':I'], .9, K=R[k + ':K'].astype('f4'))
# ---- near trees: real meshes, bark and boughs
A4 = np.eye(4); A4[:3, :3] = YUP; by = {}
for q in J['near']: _, kind, i, _ = q['mesh'].split('_'); by.setdefault((kind, i), []).append(q)
def leaf_and_bark(n):
    """a page of the trees: beside their library, or beside the finished scene of the film"""
    p = os.path.join(TR, 'textures', n); t = os.path.join(TR, '..', '..', 'venue', 'textures', 'film'); return p if os.path.exists(p) else os.path.join(t, json.load(open(os.path.join(t, 'names.json')))['trees/textures/' + n])
def page(src, dst, size, alpha=False): im = Image.open(leaf_and_bark(src)); im = im.convert('RGBA' if alpha else 'RGB'); k = max(im.size) / size; im = im.resize((int(im.width / k), int(im.height / k)), Image.LANCZOS) if k > 1 else im; im.save(os.path.join(TEX, dst), compress_level=1); return dst
if LOD < 3:
    for (kind, i), g in sorted(by.items()):
        f = os.path.join(TR, 'data', f'tree_{kind}_{i}_{LOD}.npz')
        if not os.path.exists(f): continue
        d = np.load(f); pg = str(d['page']); bk = str(d['bark']) if 'bark' in d.files else kind; Ms = np.array([A4 @ np.array(q['matrix']) @ A4.T for q in g], 'f4'); to = np.array([q['tone'] for q in g], 'f4')
        for what, m in (('b', 'bark_' + bk), ('l', 'leaf_' + pg)):
            if m not in M: p = ('bark_' + bk) if what == 'b' else pg; M[m] = dict(kind='page', metres=[1., 1.], through=what == 'l', px=[0, 0], maps=dict(color=page(p + '_a.png', m + '_color.png', 2048 if LOD == 1 else 1024, what == 'l'), normal=page(p + '_n.png', m + '_normal.png', 1024)), color=[1., 1., 1.], mean=[.05, .06, .04], rough=.8, metal=0., alpha=what == 'l', coat=0.)
            add(f'{kind}_{i}', m, d[what + '_V'].astype('f8'), d[what + '_N'].astype('f8'), d[what + '_UV'], d[what + '_F'], .25 + .65 * d[what + '_ao'], 'copies', M=Ms, O=(to - .8) / .4, count=len(g))
json.dump(M, open(MF, 'w'), indent=1); np.savez(os.path.join(D, 'venue.npz'), **out); np.savez(os.path.join(D, 'light.npz'), **light); json.dump(dict(meshes=info, lamps=[], things=[]), open(os.path.join(D, 'venue.json'), 'w'))
# ---- far trees: where, how large, how turned; one sheet a kind
MO = KW['models']; os.makedirs(MO, exist_ok=True); F = {}; jobs = []
for k, r in J['far'].items():
    jf = os.path.join(TR, 'data', f'imp_{k}.json')
    if not os.path.exists(jf): print('no sheet for', k); continue
    j = json.load(open(jf)); F[k] = dict(sheet=j, at=r); jobs += [(k, 'a', (IMP if k.startswith('pine') else IMP // 2) if j['px'] * j['N'] > 1500 else IMP // 4, 'R8G8B8A8_SRGB', 'srgb'), (k, 'n', (IMP // 2 if k.startswith('pine') else IMP // 4) if j['px'] * j['N'] > 1500 else IMP // 8, 'R8G8B8A8_UNORM', 'linear')]
def sheet(q):
    k, w, size, fmt, tf = q; o = os.path.join(MO, f'imp_{k}_{w}_{size}.ktx2'); s = leaf_and_bark(f'imp_{k}_{w}.png'); st = f'{os.path.getmtime(s)}'; mark = os.path.join(TEX, os.path.basename(o) + '.of')
    if not (os.path.exists(o) and os.path.exists(mark) and open(mark).read() == st): im = Image.open(s).convert('RGBA').resize((size, size), Image.LANCZOS); t = os.path.join(TEX, os.path.basename(o) + '.png'); im.save(t, compress_level=1); r = subprocess.run(['ktx', 'create', '--format', fmt, '--assign-tf', tf, '--encode', 'uastc', '--uastc-quality', '1', '--uastc-rdo', '--uastc-rdo-l', '1.5', '--zstd', '19', '--generate-mipmap', '--levels', '4', t, o], capture_output=True, text=True); r.returncode and print(r.stderr[-200:]); os.remove(t); open(mark, 'w').write(st)
    F[k]['a' if w == 'a' else 'n'] = os.path.basename(o)
with ThreadPoolExecutor(12) as ex: list(ex.map(sheet, jobs))
json.dump(F, open(os.path.join(MO, f'forest_{tag[5:]}.json'), 'w'), separators=(',', ':')); used = {v[k] for g in os.listdir(MO) if g.startswith('forest_') for v in json.load(open(os.path.join(MO, g))).values() for k in ('a', 'n')}; [os.remove(os.path.join(MO, g)) for g in os.listdir(MO) if g.startswith('imp_') and g not in used]; print(f'LAND packed {D}: {sum(q["tris"] * q.get("count", 1) for q in info):,} triangles in {len(info)} draws; {sum(len(v["at"]) for v in F.values())} far trees of {len(F)} kinds')
