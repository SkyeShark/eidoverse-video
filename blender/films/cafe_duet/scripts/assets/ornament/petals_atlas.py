"""petals_atlas.py <petals folder>: ONE page for the light levels of the flower clock and one for the wedding's traces, out of the pages the film uses. 2048 (desktop) and 1024 (headsets): colour + alpha, normal, orm (occlusion, roughness, metal) as glTF wants it.
clock_atlas: left above rose, right above jade, left below leaves, right below the letters (4 x 3) and under them a strip: brass from copper to verdigris (left to right as in the gate), dark heart, seed pearl, gold, red thread.
traces_atlas: left above the four cherry petals, right above the drift cards, left below paper (red print, cream), right below the ribbon in two lengths, and a strip: old wax, burnt wick, brass, husk, thread, pearl"""
import os, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image
D = sys.argv[1]; H = 1024; O = lambda n: Image.open(os.path.join(D, n)); lin = lambda im: (np.asarray(im.convert('RGB')).astype('f4') / 255) ** 2.2; i8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1'); s8 = lambda a: i8(np.clip(a, 0, 1) ** (1 / 2.2)); R = np.random.default_rng(3)
def fresh(): return np.zeros((2 * H, 2 * H, 3), 'f4'), np.ones((2 * H, 2 * H), 'f4'), np.full((2 * H, 2 * H, 3), (.5, .5, 1.), 'f4'), np.full((2 * H, 2 * H, 3), (1., .6, 0.), 'f4')
def save(name, C, A, N, M):
    for s, e in ((2 * H, ''), (H, '_1k')):
        Image.fromarray(np.dstack([s8(C), i8(A)])).resize((s, s), Image.LANCZOS).save(f'{D}/{name}_colour{e}.png'); Image.fromarray(i8(N)).resize((s, s), Image.LANCZOS).save(f'{D}/{name}_normal{e}.png'); Image.fromarray(i8(M)).resize((s, s), Image.LANCZOS).save(f'{D}/{name}_orm{e}.png')
def noise(h, w, s, k): q = nd.gaussian_filter(np.random.default_rng(k).standard_normal((h, w)), s, mode='wrap'); return q / q.std()
def fill(C, A):
    """colour runs on under what is cut away, so that no dark seam shows in the small versions"""
    i = nd.distance_transform_edt(A < .3, return_distances=False, return_indices=True); return C[i[0], i[1]]
def ramp(x, st): return np.stack([np.interp(x, [p for p, _ in st], [c[i] for _, c in st]) for i in range(3)], -1)
# ---- the clock
C, A, N, M = fresh()
for k, (y, x) in dict(rose=(0, 0), jade=(0, H), leaf=(H, 0)).items():
    c = O(f'{k}_page_colour_2k.png').resize((H, H), Image.LANCZOS); a = np.clip((np.asarray(c)[..., 3] / 255. - .30) / .28, 0, 1); C[y:y + H, x:x + H] = lin(c) * dict(rose=1.45, jade=1.28, leaf=1.12)[k]; A[y:y + H, x:x + H] = a;      # solid inside, cut at the torn rim: a mask (cutoff .5) is enough
    N[y:y + H, x:x + H] = np.asarray(O(f'{k}_page_normal_2k.png').resize((H, H), Image.LANCZOS)) / 255.; M[y:y + H, x:x + H, 1] = np.asarray(O(f'{k}_page_orm_2k.png').resize((H, H), Image.LANCZOS))[..., 1] / 255.
o = np.asarray(O('letters_page_orm_2k.png').resize((H, 768), Image.LANCZOS)) / 255.; b = o[..., 2]; dirt = np.clip(b / .30, 0, 1)[..., None]; leaf = np.clip(noise(768, H, 14, 1) * .5 + .5, 0, 1)[..., None]; g = np.array([1., .87, .58]); c = g * (1 - .12 * leaf); c = c * (1 - .62 * dirt * (b < .6)[..., None]) + np.array([.13, .055, .022]) * .62 * dirt * (b < .6)[..., None]
C[H:H + 768, H:] = c; A[H:H + 768, H:] = np.clip((.80 - b) / .10, 0, 1); N[H:H + 768, H:] = np.asarray(O('letters_page_normal_2k.png').resize((H, 768), Image.LANCZOS)) / 255.; M[H:H + 768, H:, 1] = np.clip(o[..., 1] * .9 + .08, 0, 1); M[H:H + 768, H:, 2] = 1.
y0 = H + 776; x = np.linspace(-1.3, 1.3, H)[None] * np.ones((160, 1)); n1, n2 = noise(160, H, 40, 5), noise(160, H, 2.2, 6); f = np.clip((x + .30 * n1 + .55) / 1.3, 0, 1); gr = np.clip(np.clip((n2 * .5 + .5 + .30 * f - .66) / .16, 0, 1) * (.10 + .82 * f) + .18 * f, 0, 1)[..., None]
C[y0:y0 + 160, H:] = ramp(f, ((0, (.86, .43, .25)), (.45, (.74, .50, .22)), (1, (.50, .42, .20)))) * (1 - gr) + np.array([.11, .42, .36]) * gr; M[y0:y0 + 160, H:, 1] = .30 + .42 * gr[..., 0]; M[y0:y0 + 160, H:, 2] = 1 - .88 * gr[..., 0]
for i, (c, ro, me) in enumerate((((.012, .006, .010), .9, 0.), ((.80, .74, .64), .2, 0.), ((.98, .74, .34), .28, 1.), ((.50, .018, .014), .6, 0.))): xx = H + i * 256; C[y0 + 168:, xx:xx + 256] = c; M[y0 + 168:, xx:xx + 256, 1] = ro; M[y0 + 168:, xx:xx + 256, 2] = me
save('clock_atlas', fill(C, A), A, N, M)
# ---- the traces
C, A, N, M = fresh(); c = O('cherry_petals_colour_2k.png').resize((H, H), Image.LANCZOS); C[:H, :H] = lin(c); A[:H, :H] = np.asarray(c)[..., 3] / 255.; N[:H, :H] = np.asarray(O('cherry_petals_normal_2k.png').resize((H, H), Image.LANCZOS)) / 255.; c = O('drift_petals_colour.png').resize((H, H), Image.LANCZOS); C[:H, H:] = lin(c); A[:H, H:] = np.asarray(c)[..., 3] / 255.; M[:H, :, 1] = .54
p = O('paper_page.png'); C[H:H + 512, :H] = lin(p.resize((H, 512), Image.LANCZOS)); M[H:H + 512, :H, 1] = .84; r = O('ribbon_page_colour_2k.png'); rn = O('ribbon_page_normal_2k.png')      # 256 x 2048: laid in two halves side by side, the frayed end in the second
for j in (0, 1): q = r.crop((0, j * 1024, 256, (j + 1) * 1024)); C[H:, H + 256 * j:H + 256 * (j + 1)] = lin(q) * 1.5; A[H:, H + 256 * j:H + 256 * (j + 1)] = np.asarray(q)[..., 3] / 255.; N[H:, H + 256 * j:H + 256 * (j + 1)] = np.asarray(rn.crop((0, j * 1024, 256, (j + 1) * 1024))) / 255.; M[H:, H + 256 * j:H + 256 * (j + 1), 1] = .38
for i, (c, ro, me) in enumerate((((.30, .016, .012), .46, 0.), ((.012, .010, .009), .9, 0.), ((.80, .54, .22), .30, 1.), ((.16, .075, .030), .7, 0.), ((.46, .016, .012), .6, 0.), ((.80, .74, .66), .16, 0.))): C[H + 520:H + 776, i * 170:i * 170 + 164] = c; M[H + 520:H + 776, i * 170:i * 170 + 164, 1] = ro; M[H + 520:H + 776, i * 170:i * 170 + 164, 2] = me
save('traces_atlas', fill(C, A), A, N, M); print('atlases ok')
