"""paints the maps of the room (python maps.py [only ...]), out of photographed CC0 textures and plan_room.py. Writes tex/*.png, *.jpg
Everything that tells where something hung, stood or was walked on is made here."""
import math, os, sys, random
import numpy as np, cv2
import plan_room as P
H = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(H, 'tex'); SRC = os.environ.get('CC0', os.path.join(H, 'cc0', 'tex')); os.makedirs(T, exist_ok=True); only = sys.argv[1:]
rng = np.random.default_rng(149); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(h, w, cell, octaves=4, gain=.55, seed=0, aspect=1.0, wrap=False):
    """soft noise 0..1, the largest lumps `cell` dots wide (aspect > 1: longer along the height)"""
    g = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        cy, cx = max(2, cell * aspect / 2 ** o), max(2, cell / 2 ** o); ny, nx = max(2, int(round(h / cy))), max(2, int(round(w / cx)))
        if wrap: s = g.random((ny, nx), np.float32); s = np.pad(s, 3, 'wrap'); big = cv2.resize(s, (int(w * (nx + 6) / nx), int(h * (ny + 6) / ny)), interpolation=cv2.INTER_CUBIC); y0, x0 = int(h * 3 / ny), int(w * 3 / nx); n = big[y0:y0 + h, x0:x0 + w]
        else: n = cv2.resize(g.random((ny + 3, nx + 3), np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        out += amp * n; tot += amp; amp *= gain
    out /= tot; lo, hi = np.percentile(out[::7, ::7], (1, 99)); return np.clip((out - lo) / (hi - lo), 0, 1)
def save(name, *ch, q=None):
    a = [np.clip(c * 255 + .5, 0, 255).astype(np.uint8) for c in ch]; a = a[0] if len(a) == 1 else cv2.merge([a[2], a[1], a[0]]); p = os.path.join(T, name)
    cv2.imwrite(p, a, [cv2.IMWRITE_JPEG_QUALITY, q or 92] if name.endswith('jpg') else [cv2.IMWRITE_PNG_COMPRESSION, 6]); print('SAVED', name, a.shape, os.path.getsize(p) // 1024, 'KB', flush=True)
def read(p, flag=cv2.IMREAD_COLOR): a = cv2.imread(os.path.join(SRC, p), flag); assert a is not None, p; return a
def normal(h, strength, wrap=True):
    """height -> normal map (green up)"""
    p = np.pad(h, 1, 'wrap' if wrap else 'edge'); dx, dy = (p[1:-1, 2:] - p[1:-1, :-2]) * strength, (p[2:, 1:-1] - p[:-2, 1:-1]) * strength; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, n[..., 2] * .5 + .5
want = lambda n: not only or n in only

if want('chip'):                                                                            # how deep a place lies inside a photographed bare spot (> .5) or inside sound paint (< .5): one threshold then peels as much as one likes
    a = read('wood_peeling_paint_weathered/Diffuse_4k.jpg').astype(np.float32); b, g, r = a[..., 0], a[..., 1], a[..., 2]; wood = cv2.GaussianBlur(r - b, (0, 0), 1.2); m = (wood > 14).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); pad = 256
    mm = np.pad(m, pad, 'wrap'); d = cv2.distanceTransform(mm, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - mm, cv2.DIST_L2, 5); d = d[pad:-pad, pad:-pad]
    f = .5 + np.sign(d) * .5 * (1 - np.exp(-np.abs(d) / 26.0)); f = cv2.GaussianBlur(f.astype(np.float32), (0, 0), .8); save('chip.png', f)                    # grain along u
    print('NOTE bare in the photograph', round(float(m.mean()), 3))
if want('flakes'):                                                                          # the same photograph, spot by spot: red = distance to the real outline (.5 = the edge, 48 dots from 0 to 1), green = when this spot comes off (the same for the whole spot), blue = lumps for the second layer
    a = read('wood_peeling_paint_weathered/Diffuse_4k.jpg').astype(np.float32); m = (cv2.GaussianBlur(a[..., 2] - a[..., 0], (0, 0), .9) > 14).astype(np.uint8); pad = 200; mm = np.pad(m, pad, 'wrap'); d = cv2.distanceTransform(mm, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - mm, cv2.DIST_L2, 5); n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8); g = np.random.default_rng(31); up = np.arange(n)
    def root(i):
        while up[i] != i: i = up[i]
        return i
    for p, q in list(zip(lab[:, 0], lab[:, -1])) + list(zip(lab[0], lab[-1])):                # a spot that runs over the rim of the picture is one spot
        if p and q: up[max(root(p), root(q))] = min(root(p), root(q))
    own_ = np.array([root(i) for i in range(n)]); area = np.bincount(own_, st[:, 4].astype(np.float64), n)[own_]; first = own_; lab = np.pad(lab, pad, 'wrap'); rank = np.argsort(np.argsort(area)) / n; lev = (.06 + .94 * (.62 * g.random(n) + .38 * rank))[first]; lev[area < 14] = 1; lev[0] = 1
    _, vor = cv2.distanceTransformWithLabels((1 - (mm & (area[lab] >= 14))).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_CCOMP); own = np.zeros(vor.max() + 1); ok = area[lab] >= 14; ok &= mm > 0; own[vor[ok]] = lev[lab[ok]]; G = own[vor]; c = np.s_[pad:-pad, pad:-pad]; save('flakes.png', .5 + np.clip(d[c], -24, 24) / 48, G[c], noise(4096, 4096, 150, 5, .6, 33, 1, True)); print('NOTE spots', n, 'bare', round(float(m.mean()), 3))
if want('plank'):                                                                           # twelve photographed painted boards, one above the other, grain along u, 1.46 x 1.9 m: red = how light or dark the paint is just here (.5 = like round about), green = the same over larger places, blue = gloss; plank_n = their dents and strokes
    a = read('distressed_painted_planks/Diffuse_4k.jpg').astype(np.float32) / 255; nn = read('distressed_painted_planks/nor_gl_4k.jpg').astype(np.float32) / 255; L = (a * (.07, .72, .21)).sum(-1); N = 4096; col = np.median(L, 0); col = cv2.GaussianBlur(col[None], (0, 0), 3)[0]; P_ = []
    for k in range(14): c0 = int((3 + 71.4 * k) * 4.096); w_ = np.arange(max(0, c0 - 45), min(N, c0 + 45)); P_.append(int(w_[np.argmin(col[w_])]))
    size = lambda q, w, h: np.dstack([cv2.resize(q[..., i], (w, h), interpolation=cv2.INTER_AREA) for i in range(q.shape[2])]); bare = cv2.GaussianBlur(a[..., 2] - a[..., 0], (0, 0), 1.5) > .13; strips = []; pitch = 445
    for k in range(14): x0, x1 = P_[k] + 22, (P_[k + 1] if k < 13 else N + P_[0]) - 22; ix = np.arange(x0, x1) % N; strips.append((float(bare[:, ix].mean()), ix))
    print('NOTE joints at', P_, 'bare', [round(s[0], 3) for s in strips]); keep = sorted(strips, key=lambda s: s[0])[:12]; H_ = 12 * pitch; out = np.zeros((H_, N, 5), np.float32); wt = np.zeros((H_, 1, 1), np.float32)
    for k, (_, ix) in enumerate(keep):
        l = L[:, ix].copy(); b_ = cv2.dilate(bare[:, ix].astype(np.uint8), np.ones((31, 31), np.uint8)); l8 = cv2.inpaint((l * 255).astype(np.uint8), b_, 7, cv2.INPAINT_TELEA).astype(np.float32) / 255; l = np.where(b_ > 0, l8, l); sm = cv2.GaussianBlur(np.pad(l, ((400, 400), (200, 200)), 'reflect'), (0, 0), 60)[400:-400, 200:-200]; fine = l / sm; wide = sm / sm.mean(); nx, ny = nn[:, ix, 2], nn[:, ix, 1]
        S = np.stack([fine, wide, np.zeros_like(l), ny, nx], -1)[::-1].transpose(1, 0, 2)                                  # rows across the board, columns along it
        S = size(S, N, int(.090 / .15833 * pitch)); need = S.shape[0]; ramp = np.minimum(1, np.minimum(np.arange(need) + 1, need - np.arange(need)) / 30.0)[:, None, None]
        for half, q in ((0, S), (1, np.roll(S[:, ::-1] * (1, 1, 1, 1, 1) + (0, 0, 0, 0, 0), 1700, 1))):                  # one board in the middle of its row, another one (turned round) fills the space between two rows
            if half: q = q.copy(); q[..., 3] = 1 - q[..., 3]
            rows = (np.arange(need) + int((k + .5 * half) * pitch) - need // 2) % H_; np.add.at(out, rows, q * ramp); np.add.at(wt, rows, ramp)
    out = (out / wt)[::-1]; out = size(out, N, N); f_ = np.clip(out[..., 0], .4, 1.6); odd = (np.abs(cv2.GaussianBlur(f_, (0, 0), 2.5) - 1) > .040).astype(np.uint8); n_, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(odd, np.ones((5, 5), np.uint8)), 8); big = np.isin(lab, [i for i in range(1, n_) if st[i, 4] > 260 or max(st[i, 2], st[i, 3]) > 34]).astype(np.uint8); hide = cv2.GaussianBlur(cv2.dilate(big, np.ones((11, 11), np.uint8)).astype(np.float32), (0, 0), 4) * .93       # what would be known again the second time one sees it goes
    f_ = 1 + (f_ - 1) * (1 - hide); f_ = np.where(f_ > 1, 1 + .05 * np.tanh((f_ - 1) / .05), 1 - .10 * np.tanh((1 - f_) / .10)); print('NOTE taken out', int(big.sum()), 'dots in', n_, 'places'); out[..., 3] = .5 + (out[..., 3] - .5) * (1 - hide); out[..., 4] = .5 + (out[..., 4] - .5) * (1 - hide); save('plank_d.jpg', f_ / 2, np.clip(out[..., 1], .5, 1.5) / 2, np.clip(.5 + (cv2.GaussianBlur(f_, (0, 0), 2) - 1) * 1.6, 0, 1), q=93); k_ = 1.0; nx, ny = (out[..., 3] - .5) * 2, (out[..., 4] - .5) * 2; nx -= cv2.GaussianBlur(nx, (0, 0), 90); ny -= cv2.GaussianBlur(ny, (0, 0), 90); nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, .1, 1)); save('plank_n.jpg', nx * .5 + .5, ny * .5 + .5, nz * .5 + .5, q=94); print('NOTE paint varies by', round(float(f_.std()), 4), 'dents', round(float(nx.std()), 4), round(float(ny.std()), 4))
if want('traces'):                                                                          # photographed traces: scratches, mottled tarnish, fingers (red, green, blue: traces.jpg); hairs and crumbs in dust (lint.jpg)
    def acg(i, m): a = cv2.imread(os.path.join(SRC, i, f'{i}_2K-JPG_{m}.jpg'), cv2.IMREAD_GRAYSCALE); assert a is not None, (i, m); a = a.astype(np.float32) / 255; lo, hi = np.percentile(a, (1, 99.6)); print('NOTE', i, m, a.shape, round(float(a.mean()), 3), round(float(lo), 3), round(float(hi), 3)); return np.clip((a - lo) / max(1e-3, hi - lo), 0, 1)
    q = lambda a, n: cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA); save('traces.jpg', q(acg('Scratches004', 'Opacity'), 1024), q(acg('SurfaceImperfections014', 'Color'), 1024), q(acg('Fingerprints006', 'Opacity'), 1024), q=92); save('lint.jpg', q(acg('SurfaceImperfections013', 'Opacity'), 2048), q=92)
if want('wood'):
    a = read('raw_wooden_floor_01/Diffuse_4k.jpg'); cv2.imwrite(os.path.join(T, 'wood_c.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 92]); n = read('raw_wooden_floor_01/nor_gl_4k.jpg'); cv2.imwrite(os.path.join(T, 'wood_n.jpg'), n, [cv2.IMWRITE_JPEG_QUALITY, 93])
    a = read('wood_table_worn/Diffuse_2k.jpg'); cv2.imwrite(os.path.join(T, 'desk_c.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 93]); a = read('wood_table_worn/Rough_2k.jpg'); cv2.imwrite(os.path.join(T, 'desk_r.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 92]); a = read('wood_table_worn/nor_gl_2k.jpg'); cv2.imwrite(os.path.join(T, 'desk_n.jpg'), a, [cv2.IMWRITE_JPEG_QUALITY, 93])
    for k, s in (('linen', 'rough_linen'), ('wool', 'caban'), ('herring', 'poly_wool_herringbone')):
        for m, e in (('nor_gl', 'n'), ('Diffuse', 'c')): cv2.imwrite(os.path.join(T, f'{k}_{e}.jpg'), cv2.resize(read(f'{s}/{m}_2k.jpg'), (1024, 1024), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print('SAVED wood, desk, cloth')
if want('brush'):                                                                           # brush strokes along the board, sagged paint, dust under the paint: a tile of half a metre
    N = 2048; h = .50 * noise(N, N, 7, 3, .6, 1, 90, True) + .30 * noise(N, N, 26, 2, .5, 2, 40, True) + .35 * noise(N, N, 240, 2, .5, 3, 2.0, True); g = np.random.default_rng(4); nib = np.zeros((N, N), np.float32)
    for i in range(420): x, y, r_ = g.integers(0, N), g.integers(0, N), g.uniform(1.2, 3.4); cv2.circle(nib, (int(x), int(y)), int(math.ceil(r_)), float(g.uniform(.3, 1)), -1, cv2.LINE_AA)
    h = h + .16 * cv2.GaussianBlur(nib, (0, 0), 1.3); h = h.T.copy(); n = normal(h, 3.2); save('brush_n.jpg', *n, q=94); save('brush_h.jpg', (h - h.min()) / (h.max() - h.min()), q=92)
if want('grime'):                                                                           # what one sees on old paint from near: red = specks, green = hair cracks along the grain, blue = scuffs. A tile of 1.2 m
    N = 3072; g = np.random.default_rng(77); sp = np.zeros((N, N), np.float32); cr = np.zeros((N, N), np.float32); sc_ = np.zeros((N, N), np.float32); mass = noise(N, N, 700, 3, .6, 78, 1, True)
    for i in range(5200):
        x, y = g.integers(0, N, 2); r_ = g.gamma(1.6, .55) + .35
        if g.random() < .25 + .9 * mass[y, x]: cv2.circle(sp, (int(x * 8), int(y * 8)), int(r_ * 8), float(g.uniform(.25, .95)), -1, cv2.LINE_AA, 3)
    for i in range(520):                                                                    # cracks run with the grain and jump over from ring to ring
        x, y = float(g.integers(0, N)), float(g.integers(0, N)); L = g.gamma(2, 70); k = g.uniform(.25, 1)
        if g.random() > .15 + mass[int(y), int(x)] ** 2: continue
        P_ = [(x, y)]; n_ = int(L / 7)
        for q in range(n_): x += 7; y += g.normal(0, .55) + (g.choice((-3, 3)) if g.random() < .03 else 0); P_.append((x, y))
        for ox in (-N, 0): cv2.polylines(cr, [np.round((np.array(P_) + (ox, 0)) * 8).astype(np.int32)], False, float(k), 1, cv2.LINE_AA, 3)
    for i in range(110):
        x, y, a_, L = g.integers(0, N), g.integers(0, N), g.normal(0, .9), g.uniform(20, 260); cv2.line(sc_, (int(x), int(y)), (int(x + L * math.cos(a_)), int(y + L * math.sin(a_))), float(g.uniform(.15, .6)), int(g.integers(1, 5)), cv2.LINE_AA)
    sc_ = cv2.GaussianBlur(sc_, (0, 0), 1.4) * noise(N, N, 14, 3, .6, 79, 1, True) + .35 * smooth(.62, .95, noise(N, N, 210, 4, .6, 80, 1, True)); save('grime.png', cv2.GaussianBlur(sp, (0, 0), .55), cv2.GaussianBlur(cr, (0, 0), .45), sc_)
if want('dust'):                                                                            # dust as it lies: fine grain, small lumps, fibres. A tile of 12 cm
    N = 1536; f = np.zeros((N, N), np.float32); g = np.random.default_rng(8)
    for i in range(330):                                                                    # lint: thin bent threads
        x, y, a_, L, bend = g.integers(0, N), g.integers(0, N), g.uniform(0, 6.28), g.uniform(30, 190), g.uniform(-.03, .03); pts = [(x, y)]
        for k in range(int(L / 6)): a_ += bend + g.normal(0, .10); x += 6 * math.cos(a_); y += 6 * math.sin(a_); pts.append((x, y))
        q = np.array(pts, np.float32)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): cv2.polylines(f, [np.round((q + (ox, oy)) * 8).astype(np.int32)], False, float(g.uniform(.35, 1)), 1 if g.random() < .8 else 2, cv2.LINE_AA, 3)
    grain = g.random((N, N)).astype(np.float32); fine = cv2.GaussianBlur(np.pad(grain, 8, 'wrap'), (0, 0), 1.1)[8:-8, 8:-8]; fine = (fine - fine.mean()) / fine.std(); mid = noise(N, N, 22, 3, .6, 9, 1, True); lump = smooth(1.5, 3.2, fine) 
    h = .5 + .10 * fine + .22 * (mid - .5) + .30 * lump; h = np.maximum(h, .55 + .4 * cv2.GaussianBlur(f, (0, 0), .7)); save('dust_h.jpg', np.clip(h, 0, 1), q=93); save('dust_n.jpg', *normal(np.clip(h, 0, 1), 5.5), q=94)
    print('NOTE dust mean', float(h.mean()))

def streaks(h, w, seed, cell=9): return noise(h, w, cell, 3, .6, seed, 60)
def wall_common(h, w, px, seed):
    """age of a painted wall, z from the top row down: yellow and soot above, knocks and wear below"""
    z = (P.Z - (np.arange(h) + .5) / px)[:, None]; x = ((np.arange(w) + .5) / px)[None]; big = noise(h, w, int(.9 * px), 4, .55, seed); run = streaks(h, w, seed + 1, max(3, int(.012 * px)))
    soot = .34 + .26 * smooth(1.2, 2.5, z) + .34 * (big - .5) + .16 * (run - .5) + .22 * smooth(2.38, 2.55, z)                              # smoke rises; the ceiling corner is darkest
    soot = soot + .22 * np.exp(-np.minimum(x, w / px - x) / .12) + .18 * np.exp(-z / .10)
    wear = .10 + .30 * np.exp(-z / .30) + .10 * (noise(h, w, int(.35 * px), 3, .6, seed + 2) - .5) + .10 * np.exp(-np.minimum(x, w / px - x) / .07)
    return x, z, np.broadcast_to(soot, (h, w)).astype(np.float32).copy(), np.broadcast_to(wear, (h, w)).astype(np.float32).copy()
def rect(xx, zz, cx, cz, w, h, rot, soft):
    a = math.radians(rot); u = (xx - cx) * math.cos(a) + (zz - cz) * math.sin(a); v = -(xx - cx) * math.sin(a) + (zz - cz) * math.cos(a); d = np.maximum(np.abs(u) - w / 2, np.abs(v) - h / 2); return 1 - smooth(-soft, soft * .6, d), u, v, d
if want('south'):
    px = 1000; h, w = int(P.Z * px), int(2 * P.X * px); x, z, soot, wear = wall_common(h, w, px, 21); xw = x - P.X; pale = np.zeros((h, w), np.float32); line = np.zeros((h, w), np.float32); r = random.Random(7); wob = noise(h, w, 60, 3, .6, 31) - .5; fine = noise(h, w, 9, 2, .6, 32) - .5
    S = P.sheets(); ghosts = [dict(s, x=s['x'] + r.uniform(-.035, .035), z=s['z'] + r.uniform(-.03, .03), rot=s['rot'] + r.uniform(-4, 4), ghost=True) for s in r.sample(S, 16)]
    for s in ghosts + S:                                                                    # every sheet has kept the light and the smoke off its place, some for years, some for a season
        k = r.uniform(.28, .5) if s.get('ghost') else min(1.0, max(.34, r.gauss(.74, .2))); soft = r.uniform(.0016, .0055) * (1.6 if s.get('ghost') else 1); R = .5 * math.hypot(s['w'], s['h']) + .03
        i0, i1, j0, j1 = int((P.Z - s['z'] - R) * px), int((P.Z - s['z'] + R) * px), int((s['x'] + P.X - R) * px), int((s['x'] + P.X + R) * px); i0, j0 = max(0, i0), max(0, j0); sl = np.s_[i0:i1, j0:j1]
        m, u, v, d = rect(xw[:, j0:j1], z[i0:i1], s['x'], s['z'], s['w'], s['h'], s['rot'], soft); d2 = d + .0028 * wob[sl] + .0012 * fine[sl]; m = 1 - smooth(-soft, soft * .6, d2)
        curl = 1 - .34 * smooth(.35, 1, np.abs(u) / (s['w'] / 2)) * smooth(0, 1, -v / (s['h'] / 2)) * r.uniform(.3, 1)                                                          # the lower corners stood off the wall: there the smoke came in
        pale[sl] = 1 - (1 - pale[sl]) * (1 - k * m * curl); top = np.exp(-np.abs(v - s['h'] / 2 - .0012) / .0016) * (np.abs(u) < s['w'] / 2 + .001); side = np.exp(-np.abs(d2) / .0013)
        line[sl] = np.maximum(line[sl], (.55 * top + .30 * side) * k)                                                                                                             # and along its edges the dust lay
    rub = np.exp(-((z - .72) / .10) ** 2) * (smooth(-2.5, -2.2, xw) - smooth(-.7, -.4, xw)); soot += .24 * rub * noise(h, w, 260, 3, .6, 44); behind = smooth(.985, .995, xw) * (1 - smooth(2.505, 2.515, xw)) * (z < P.SHELF['h']); pale = np.maximum(pale, .55 * behind)
    lamp = np.exp(-(((xw + 2.32) / .22) ** 2 + ((z - 1.72) / .42) ** 2)); soot += .22 * lamp; soot += .10 * line; wear += .10 * rub
    save('wall_s.png', pale, wear, np.clip(soot, 0, 1))
if want('dial'):                                                                            # the face of the wall clock: enamel, a little yellow, hair cracks from the holes, nobody's name on it
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    N = 2048; im = Image.new('L', (N, N), 0); dr = ImageDraw.Draw(im); F_ = ImageFont.truetype(os.environ.get('FONTS', os.path.join(H, 'cc0')) + '/PT_Serif-Web-Bold.ttf', 236); R_ = N / 2
    for k in range(60):
        a = math.radians(6 * k); r0, r1, t = (.845, .930, 17) if k % 5 == 0 else (.885, .930, 6); q = [(R_ + R_ * r * math.sin(a) + s * t * .5 * math.cos(a), R_ - R_ * r * math.cos(a) + s * t * .5 * math.sin(a)) for r, s in ((r0, -1), (r1, -1), (r1, 1), (r0, 1))]; dr.polygon(q, fill=255)
    for r in (.930, .945): dr.ellipse([R_ - R_ * r, R_ - R_ * r, R_ + R_ * r, R_ + R_ * r], outline=255, width=5)
    for k in range(1, 13): a = math.radians(30 * k); dr.text((R_ + .690 * R_ * math.sin(a), R_ - .690 * R_ * math.cos(a)), str(k), font=F_, fill=255, anchor='mm')
    ink = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255; n = 1024; yy, xx = np.mgrid[0:n, 0:n] / n * 2 - 1; rr = np.hypot(xx, yy); g = np.random.default_rng(5); cr = np.zeros((n, n), np.float32); a_ = noise(n, n, 260, 4, .6, 610)
    for k in range(15):
        a = g.uniform(0, 6.28); r = g.choice((.02, .93)); x, y = n / 2 * (1 + r * math.cos(a)), n / 2 * (1 + r * math.sin(a)); a = a + (math.pi if r > .5 else 0) + g.normal(0, .3); q = [(x, y)]
        for j in range(int(g.gamma(2, 14))): a += g.normal(0, .12); x += 6 * math.cos(a); y += 6 * math.sin(a); q.append((x, y))
        cv2.polylines(cr, [np.round(np.array(q) * 8).astype(np.int32)], False, float(g.uniform(.25, .8)), 1, cv2.LINE_AA, 3)
    ink = ink * (.90 - .25 * smooth(.6, .95, noise(n, n, 40, 3, .6, 611))); rust = np.exp(-rr / .05) * .8 + smooth(.93, 1.0, rr) * a_ * .9; col = np.stack([.80 - .10 * a_, .775 - .135 * a_, .70 - .20 * a_], -1); col = col * (1 - .75 * cr[..., None]); col = col * (1 - ink[..., None]) + np.array([.030, .027, .025]) * ink[..., None]; col = col * (1 - rust[..., None]) + np.array([.20, .095, .035]) * rust[..., None]; save('dial.jpg', *[np.clip(col[..., i], 0, 1) ** (1 / 2.2) for i in range(3)], q=93)
if want('walls'):
    px = 500
    for name, L, seed in (('n', 2 * P.X, 51), ('e', 2 * P.Y, 61), ('w', 2 * P.Y, 71)):
        h, w = int(P.Z * px), int(L * px); x, z, soot, wear = wall_common(h, w, px, seed); pale = np.zeros((h, w), np.float32); u = x - L / 2
        if name == 'n':
            for cx in P.WIN_X:                                                              # damp under the sill, runs from its ends, smoke over the radiator
                under = np.exp(-(P.SILL - z) / .16) * (z < P.SILL) * (np.abs(u - cx) < .80); wear += .30 * under * noise(h, w, 60, 3, .6, 81); soot += .30 * under * streaks(h, w, 82, 7); near = np.exp(-np.maximum(np.maximum(np.abs(u - cx) - .73, z - 2.2), P.SILL - .1 - z).clip(0) / .05); wear += .08 * near
            r_ = P.RADIATOR; soot += .30 * np.exp(-((u - r_['x']) / .5) ** 4) * np.exp(-np.abs(z - .78) / .10); pale = np.maximum(pale, .35 * (np.abs(u - r_['x']) < .47) * (z < .6))
        else:
            y = u if name == 'w' else -u                                                   # seen from inside: the west wall has y to the right, the east wall to the left; the map runs along +y (see builder)
            dist = np.maximum(np.abs(u - P.DOOR_Y) - P.DOOR_W / 2 - .09, 0); hand = np.exp(-(dist / .10)) * np.exp(-((z - 1.12) / .22) ** 2); soot += .34 * hand; wear += .16 * hand + .12 * np.exp(-dist / .05) * np.exp(-z / .5)
            if name == 'w': soot += .20 * np.exp(-((u + 1.5) / .3) ** 2 - ((z - 1.65) / .3) ** 2)
            else:                                                                           # where the coat hung and the clock: the wall behind them never saw smoke
                m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.round([((a + L / 2) * px * 16, (P.Z - b) * px * 16) for a, b in P.COAT]).astype(np.int32)], 255, cv2.LINE_8, 4); d = cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(255 - m, cv2.DIST_L2, 5); d = d / px + .010 * (noise(h, w, 34, 3, .6, 66) - .5); coat = smooth(-.012, .010, d) * (.62 + .38 * smooth(.45, 1.5, z)); pale = np.maximum(pale, .80 * coat); soot += .20 * np.exp(-((u + 1.29) / .34) ** 2 - ((z - 1.25) / .62) ** 2) + .16 * np.exp(-np.abs(d) / .010) * (d < 0)
                cy, cz, cr = P.WALL_CLOCK; d = np.hypot(u - cy, z - cz) - cr + .0016 * (noise(h, w, 20, 2, .6, 67) - .5); pale = np.maximum(pale, .92 * (1 - smooth(-.004, .003, d))); soot += .16 * np.exp(-((u - cy) / .3) ** 2 - ((z - cz - .1) / .3) ** 2) + .20 * np.exp(-np.abs(d - .002) / .003) + .13 * np.exp(-np.abs(u - cy) / .06) * smooth(0, .02, z - cz - cr) * np.exp(-(z - cz - cr).clip(0) / .12)
        if name == 'n': soot = .12 + .46 * np.clip(soot, 0, 1.2)                                # (seen against the light it would look like brown wood)
        save(f'wall_{name}.png', pale, np.clip(wear, 0, 1), np.clip(soot, 0, 1))
if want('floor'):
    px = 500; h, w = int(2 * P.Y * px), int(2 * P.X * px); y = (P.Y - (np.arange(h) + .5) / px)[:, None]; x = ((np.arange(w) + .5) / px)[None] - P.X
    def path(pts, width):
        d = np.full((h, w), 9.0, np.float32)
        for (ax, ay), (bx, by) in zip(pts, pts[1:]): t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
        return np.exp(-(d / width) ** 2)
    big = noise(h, w, 260, 4, .6, 91); door_e, door_w, desk, bed = (2.5, -.30), (-2.5, -.30), (-1.25, .82), (-1.45, -.92)
    walk = np.maximum.reduce([path([door_e, (.9, .02), (-.35, .35), desk], .36), .85 * path([desk, (-1.05, -.05), bed], .30), .75 * path([bed, (.1, -.75), (1.0, -1.25), (2.0, -1.45)], .28), .80 * path([door_w, (-1.6, -.1), desk], .28), .9 * path([(2.35, -.30), (1.9, -.30)], .42), 1.0 * path([(-1.52, .95), (-1.08, .95)], .25)])
    keep = np.zeros((h, w), np.float32)
    def under(cx, cy, w_, d_, rot, s, soft=.02): m = rect(x, y, cx, cy, w_, d_, rot, soft)[0]; keep[:] = np.maximum(keep, s * m); return m
    under((P.BED['x0'] + P.BED['x1']) / 2, -1.52, 1.92, .80, 0, .95, .06); under(-1.3, 1.70, 1.22, .50, 0, .55, .08); rug = under(P.RUG['x'], P.RUG['y'], P.RUG['w'], P.RUG['d'], P.RUG['rot'], .85, .012); under(1.75, -1.86, 1.50, .28, 0, .95, .006); under(1.3, 1.86, .95, .14, 0, .6, .05)
    wall_d = np.minimum(P.X - np.abs(x), P.Y - np.abs(y)); wear = .15 + .82 * walk * (.62 + .55 * big) * (1 - keep) + .05 * (big - .5); wear = wear * (1 - .75 * keep); r = random.Random(3); dent = np.zeros((h, w), np.float32)
    for lx, ly, rad in [(-2.46, -1.90, .020), (-2.46, -1.10, .020), (-.54, -1.90, .020), (-.54, -1.10, .020), (-1.90, 1.34, .024), (-.70, 1.34, .024), (-1.90, 1.90, .024), (-.70, 1.90, .024)]: cv2.circle(dent, (int((lx + P.X) * px), int((P.Y - ly) * px)), int(rad * px), 1.0, -1, cv2.LINE_AA)
    for k in range(46): cx, cy = -1.3 + r.gauss(0, .16), 1.0 + r.gauss(0, .12); a = r.uniform(-.6, .6); L = r.uniform(.05, .22); cv2.line(wear, (int((cx + P.X) * px), int((P.Y - cy) * px)), (int((cx + P.X + L * math.sin(a)) * px), int((P.Y - cy + L * math.cos(a)) * px)), r.uniform(.6, .95), 1, cv2.LINE_AA)       # the chair's feet
    dirt = .16 + .55 * np.exp(-wall_d / .05) + .20 * walk + .34 * (noise(h, w, 420, 4, .6, 95) - .5) + .42 * np.exp(-np.abs(rect(x, y, P.RUG['x'], P.RUG['y'], P.RUG['w'], P.RUG['d'], P.RUG['rot'], .01)[3]) / .012) * (rug < .98) + .35 * dent + .25 * path([(2.45, -.3), (2.1, -.3)], .4) * noise(h, w, 50, 3, .6, 96); dirt = dirt * (1 - .5 * keep)
    dust = np.clip(.12 + .55 * np.exp(-wall_d / .16) + .5 * keep * (rug < .5) + .2 * (noise(h, w, 120, 3, .6, 97) - .5) - .5 * walk, 0, 1)
    save('floor.png', np.clip(wear + .3 * dent, 0, 1), np.clip(dirt, 0, 1), dust)
def dusty(h, w, px, feet, seed, edge=.004):
    """dust on a board: thinner where hands went, thicker along the back; feet = list of (function giving the distance to an outline (negative inside), how clean 0..1)"""
    y = ((np.arange(h) + .5) / px)[:, None]; x = ((np.arange(w) + .5) / px)[None]; lay = .76 + .13 * (noise(h, w, int(.05 * px), 4, .6, seed) - .5) + .16 * (noise(h, w, int(.30 * px), 2, .5, seed + 1) - .5); wob = (noise(h, w, int(.016 * px), 4, .62, seed + 2) - .5) * .0011; ridge = np.zeros((h, w), np.float32); crumbs = .16 + 1.25 * smooth(.50, .92, noise(h, w, int(.0045 * px), 2, .6, seed + 3)) * smooth(.25, .75, noise(h, w, int(.05 * px), 2, .6, seed + 4))
    for fn, clean, soft in feet: d = fn(x, y) + wob; lay = lay * (1 - clean * (1 - smooth(-soft, soft * .7, d))); ridge = np.maximum(ridge, clean * np.exp(-((d - .0020) / .0015) ** 2) * crumbs)                       # the clean place, and the little bank along its edge
    return x, y, lay, ridge
if want('desk'):
    px = 2500; D = P.DESK; h, w = int(D['d'] * px), int(D['w'] * px); x0, y1 = D['x'] - D['w'] / 2, D['y'] + D['d'] / 2; box = lambda cx, cy, bw, bd, rad: (lambda x, y: (lambda u, v: np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - rad)(np.abs(x + x0 - cx) - bw / 2 + rad, np.abs(y1 - y - cy) - bd / 2 + rad)); disc = lambda cx, cy, rad: (lambda x, y: np.hypot(x + x0 - cx, y1 - y - cy) - rad)
    TY = P.TYPER; feet = [(box(TY['x'], TY['y'], TY['w'], TY['d'], .022), .95, .0036), (disc(*P.LAMP_FOOT), .90, .003), (disc(*P.MUG), .55, .003), (disc(*P.JAR), .85, .003), (box(-1.72, 1.62, .13, .19, .002), .0, .003)]
    x, y, lay, ridge = dusty(h, w, px, feet, 200); xw, yw = x + x0, y1 - y; front = smooth(0, .11, yw - 1.29); lay *= .30 + .70 * front                      # the front edge is wiped by sleeves
    hand = np.exp(-(((xw + 1.02) / .10) ** 2 + ((yw - 1.36) / .05) ** 2)) + np.exp(-(((xw + 1.58) / .10) ** 2 + ((yw - 1.37) / .05) ** 2)); lay *= 1 - .7 * hand; back = np.exp(-(yw.max() - yw) / .03); lay += .16 * back
    round_ = np.zeros((h, w), np.float32)                                                   # four feet of rubber: darker rounds inside the clean place, and rings where a mug and a glass stood
    for sx in (-1, 1):
        for sy in (-1, 1): d = np.hypot(xw - TY['x'] - sx * (TY['w'] / 2 - .035), yw - TY['y'] - sy * (TY['d'] / 2 - .035)); round_ = np.maximum(round_, (1 - smooth(.0085, .0105, d)) * .95); round_ = np.maximum(round_, .5 * np.exp(-((d - .0098) / .0010) ** 2))
    ringn = noise(h, w, 90, 3, .6, 210)
    for cx, cy, rad, k in ((-1.02, 1.47, .037, .55), (-1.035, 1.478, .037, .35), (-1.70, 1.42, .040, .5), (P.LAMP_FOOT[0], P.LAMP_FOOT[1], P.LAMP_FOOT[2] - .004, .75)): d = np.hypot(xw - cx, yw - cy); round_ = np.maximum(round_, k * np.exp(-((d - rad) / .0016) ** 2) * smooth(.25, .6, ringn))
    worn = .55 * np.exp(-(yw - 1.29) / .035) + .45 * hand + .35 * np.exp(-(((xw - TY['x']) / .30) ** 2 + ((yw - 1.33) / .05) ** 2)) + .18 * (noise(h, w, 700, 4, .6, 211) - .3); save('desk_dust.png', np.clip(lay + .22 * ridge, 0, 1), np.clip(round_, 0, 1), np.clip(worn, 0, 1))
if want('shelf'):
    S = P.SHELF; px = 2000; bw, bd = S['x1'] - S['x0'] - 2 * S['t'], S['d']; h, w = int(bd * px), int(bw * px); rows = []; B = P.books()
    for b in range(len(S['boards'])):
        feet = []; r = random.Random(b + 40); x0 = S['x0'] + S['t']                          # image: x to the east, top row = the back of the shelf (the wall)
        run = sorted([q for q in B if q['board'] == b and 'lie' not in q], key=lambda q: q['x']); lie = [q for q in B if q['board'] == b and q.get('lie') == 0]
        def box2(cx, w_, y0, y1, rad=.002, rot=0.0):
            cy, d_ = (y0 + y1) / 2, y1 - y0; a = math.radians(rot)
            def fn(x, y): X_, Y_ = x + x0 - cx, y - cy; u, v = np.abs(X_ * math.cos(a) + Y_ * math.sin(a)) - w_ / 2 + rad, np.abs(-X_ * math.sin(a) + Y_ * math.cos(a)) - d_ / 2 + rad; return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - rad
            return fn
        for q in run: foot = q['t'] * (.62 if q['lean'] else 1); feet.append((box2(q['x'] + (q['h'] * math.sin(math.radians(q['lean'])) if False else 0), q['t'] - .0004, q['back'], q['back'] + q['d']), min(.96, max(.70, r.gauss(.88, .07))), .0022))
        for q in lie: feet.append((box2(q['x'], q['h'], .03, .03 + q['d'], .003, -q['turn']), .90, .0026))
        x, y, lay, ridge = dusty(h, w, px, feet, 300 + 7 * b); lay *= .62 + .38 * smooth(0, .05, bd - y); lay += .14 * np.exp(-y / .02); wear = .30 * np.exp(-(bd - y) / .012) + .2 * noise(h, w, 300, 4, .6, 330 + b)
        finger = np.zeros((h, w), np.float32); fw = (noise(h, w, 40, 3, .6, 340 + b) - .5) * .004
        for k in range(3):                                                                  # here somebody pulled a book out: three or four fingers side by side, over the edge
            cx, slant = r.uniform(.12, bw - .12), r.uniform(-.25, .25)
            for q in range(r.choice((3, 3, 4))): fx, L_ = cx + q * r.gauss(.0185, .001), r.uniform(.018, .052); yy_ = bd - y; d = np.abs(x + fw - fx - slant * yy_) - .0052 - .0012 * np.sin(yy_ * 90 + q); end = smooth(L_ + .006, L_ - .006, yy_ + fw * 2); finger = np.maximum(finger, r.uniform(.55, .9) * (1 - smooth(-.0022, .0022, d)) * end)
        rows.append((lay * (1 - finger) + .20 * ridge, wear, ridge))
    save('shelf_dust.png', *[np.clip(np.concatenate([q[i] for q in rows], 0), 0, 1) for i in range(3)])
if want('pin'):                                                                             # four pin holes: a dark hole, paint pushed up round it, a little rust below
    N = 256; out = np.zeros((2 * N, 2 * N, 3), np.float32); a = np.zeros((2 * N, 2 * N), np.float32); g = np.random.default_rng(12); yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); hgt = np.zeros((2 * N, 2 * N), np.float32)
    for i in range(4):
        n = noise(N, N, 40, 3, .6, 400 + i) - .5; ang = np.arctan2(yy - 128, xx - 128); rad = np.hypot(xx - 128, yy - 128) * (1 + .22 * n) + 5 * n; hole = 1 - smooth(9, 13, rad); rim = np.exp(-((rad - 19) / 6) ** 2); rust = np.exp(-(rad / 30) ** 2) * .75 + .55 * np.exp(-((xx - 128 - 4 * n) / (5 + .03 * (yy - 128))) ** 2) * smooth(128, 150, yy) * (1 - smooth(170, 246, yy)) * (i % 2)
        s = np.s_[(i // 2) * N:(i // 2 + 1) * N, (i % 2) * N:(i % 2 + 1) * N]; al = np.clip(hole + .75 * rust + .35 * rim, 0, 1); col = np.stack([.30 - .24 * hole + .28 * rim, .175 - .14 * hole + .30 * rim, .095 - .07 * hole + .28 * rim], -1); out[s] = col; a[s] = al; hgt[s] = -hole + .5 * rim
    img = np.dstack([out[..., 2], out[..., 1], out[..., 0], a]); cv2.imwrite(os.path.join(T, 'pin.png'), np.clip(img * 255, 0, 255).astype(np.uint8)); save('pin_n.png', *normal(cv2.GaussianBlur(hgt, (0, 0), 2), 7, False)); print('SAVED pin.png')
if want('glass'):                                                                           # one window (1.30 x 1.26): salt that has run and dried, dust in the corners of the panes
    px = 1600; h, w = int(1.26 * px), int(1.30 * px); n1, n2 = noise(h, w, 500, 5, .6, 500), noise(h, w, 9, 3, .7, 501); drops = np.zeros((h, w), np.float32); g = np.random.default_rng(502)
    for i in range(5200): x, y, r_ = g.integers(0, w), g.integers(0, h), g.gamma(2.0, 1.1) + .8; cv2.circle(drops, (int(x), int(y)), int(round(r_)), float(g.uniform(.25, .8)), 1 if r_ > 2 else -1, cv2.LINE_AA)
    for i in range(150):
        x, y = g.integers(0, w), g.integers(0, h); L = int(g.uniform(80, 700)); xs = x
        for k in range(0, L, 6): xs2 = xs + g.normal(0, .8); cv2.line(drops, (int(xs), int(y + k)), (int(xs2), int(y + k + 6)), float(.35 * (1 - k / L) + .05), 1, cv2.LINE_AA); xs = xs2
    film = .10 + .34 * smooth(.35, .95, n1) + .10 * n2 * n1; save('glass.png', np.clip(film + .55 * cv2.GaussianBlur(drops, (0, 0), .8), 0, 1), noise(h, w, 210, 3, .5, 503), noise(h, w, 170, 3, .5, 504))
if want('rug'):                                                                             # a rag rug: strips of old cloth beaten together, woven across
    px = 900; R = P.RUG; h, w = int(R['d'] * px), int(R['w'] * px); r = random.Random(11); C = [(.36, .12, .10), (.55, .47, .34), (.10, .16, .22), (.62, .58, .50), (.22, .28, .26), (.45, .24, .12), (.14, .11, .10), (.50, .40, .36), (.18, .22, .32)]; img = np.zeros((h, w, 3), np.float32); hg = np.zeros((h, w), np.float32); x = 0; row = 0; yy = np.arange(h)[:, None] / px; cur = r.choice(C); left = 0
    while x < w:
        t = max(5, int(r.gauss(.0085, .0012) * px))
        if left <= 0: cur = r.choice(C); left = r.choice([3, 5, 8, 12, 14, 22])
        left -= 1; c = np.array(cur) * r.uniform(.8, 1.2); xs = np.arange(t)[None] / t; ph = (row % 2) * math.pi; warp = .5 + .5 * np.sin(yy / .0105 * math.pi + ph); band = np.sin(xs * math.pi) ** .6; hh = band * (.45 + .55 * warp); s = np.s_[:, x:min(w, x + t)]; k = min(w, x + t) - x; tone = .72 + .38 * hh; mot = (noise(h, t, 14, 3, .6, 600 + row, 5) - .5) * .35
        img[s] = (c[None, None] * (tone + mot)[..., None])[:, :k]; hg[s] = hh[:, :k]; x += t; row += 1
    worn = noise(h, w, 330, 3, .5, 620)[..., None]; img = img * (.85 + .3 * worn); img = img * .9 + .05; save('rug_c.jpg', np.clip(img[..., 0], 0, 1) ** (1 / 2.2), np.clip(img[..., 1], 0, 1) ** (1 / 2.2), np.clip(img[..., 2], 0, 1) ** (1 / 2.2), q=93); save('rug_n.jpg', *normal(cv2.GaussianBlur(hg, (0, 0), .8), 2.6, False), q=94)
print('DONE maps')
