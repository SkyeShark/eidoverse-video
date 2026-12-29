"""THE LETTERS ON THE BEACH, first half (python3, numba): sixteen different ones -> tex/mail_front.jpg, tex/mail_back.jpg (4 x 4 cells); then they fall one after the other, each comes to lie on what is there already
(sand, snow, still water, letters under it), bends over it, curls with the damp -> data/mail.npz (one mesh). In the order in which they fell: the first n of them are a whole beach too.    mail_settle.py [how many]"""
import os, sys, json, math, time
import numpy as np, cv2, numba as nb
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(HERE, 'build')); import ground as G
PAP = os.path.join(HERE, '..', '..', 'papers', 'letters'); TEX = os.path.join(HERE, 'tex'); CELL = 1024; PX = 6.0; ALL = int(sys.argv[1]) if len(sys.argv) > 1 else 9000
IDS = ['envelope_0', 'envelope_1', 'envelope_2', 'envelope_3', 'envelope_4', 'envelope_6', 'father', 'someone', 'ask', 'letter_9', 'thankyou', 'note_4', 'daughter', 'sentence', 'card_3', 'page_2']
HOW = [9, 9, 8, 8, 8, 7, 4, 4, 4, 6, 4, 6, 2, 3, 4, 5]                                                    # how often each
SIZE = dict(envelope=(.162, .114), father=(.148, .210), someone=(.148, .210), ask=(.148, .210), letter=(.148, .210), thankyou=(.125, .176), note=(.125, .176), daughter=(.148, .105), sentence=(.175, .123), card=(.148, .105), page=(.210, .297))
def size(i): return SIZE[i if i in SIZE else i.split('_')[0]]
def atlas():
    """paper and ink in one, and what the other side looks like"""
    A = np.full((4 * CELL, 4 * CELL, 3), 200, np.uint8); B = A.copy(); box = []; r = np.random.RandomState(3)
    for k, i in enumerate(IDS):
        w, h = size(i); s = min((CELL - 24) / max(w, h), PX * 1000); W, H = int(w * s), int(h * s); p = cv2.resize(cv2.imread(f'{PAP}/{i}_paper.jpg'), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; q = cv2.imread(f'{PAP}/{i}_ink.png', cv2.IMREAD_UNCHANGED); q = cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; al = q[..., 3:]; f = p * (1 - al) + q[..., :3] * al
        L = p.mean(-1, keepdims=True); back = cv2.flip(p, 1) * .55 + cv2.GaussianBlur(cv2.flip(p, 1), (0, 0), 9) * .45; ink = cv2.GaussianBlur(cv2.flip(al[..., 0], 1), (0, 0), 1.6)[..., None]; back = back * (1 - .10 * ink)                       # the writing shines through a little
        if i.startswith('envelope'):                                                                          # the back of an envelope: four flaps, the upper one glued down over the others
            sh = np.ones((H, W), np.float32); c = np.array([[W * .5, H * .60]]); low = np.array([[0, H], [W * .42, H * .47], [W * .58, H * .47], [W, H]], np.int32); top = np.array([[0, 0], [W * .46, H * .585], [W * .54, H * .585], [W, 0]], np.int32)
            for poly, d in ((low, .13), (top, .22)): m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [poly], 255, cv2.LINE_AA); m = m.astype(np.float32) / 255; soft = cv2.GaussianBlur(m, (0, 0), 7); sh *= 1 - d * np.clip(soft - m, 0, 1); line = cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(m, (0, 0), .8), cv2.CV_32F)), (0, 0), .7); sh *= 1 - .22 * np.clip(line * 4, 0, 1); sh *= 1 + .025 * m
            back = back * sh[..., None]
        y, x = (k // 4) * CELL + (CELL - H) // 2, (k % 4) * CELL + (CELL - W) // 2
        for M, im in ((A, f), (B, back)):
            M[y - 12 if y % CELL >= 12 else y:y + H + 12, x - 12 if x % CELL >= 12 else x:x + W + 12] = np.clip(im.reshape(-1, 3).mean(0) * 255, 0, 255); M[y:y + H, x:x + W] = np.clip(im * 255 + .5, 0, 255)
        box.append((x / (4 * CELL), 1 - (y + H) / (4 * CELL), W / (4 * CELL), H / (4 * CELL)))
    cv2.imwrite(os.path.join(TEX, 'mail_front.jpg'), A, [cv2.IMWRITE_JPEG_QUALITY, 91]); cv2.imwrite(os.path.join(TEX, 'mail_back.jpg'), B, [cv2.IMWRITE_JPEG_QUALITY, 88]); print('BUILT mail_front.jpg mail_back.jpg', len(IDS), flush=True); return box
RES = .0125; X0, X1, Y0, Y1 = -27.0, 42.0, -4.0, 27.0
SIT = (3.9, 1.35, .48); WORD = (1.55, 5.75, 10.75, 13.75)                                                     # where I sit; where I kneel and write
def places(n, r, wide):
    """where the tide has left them: thick along the last high water and round the edge of the pool, between them in thin bows, one for every wave that ran out there; thrown up to the door; floating. wide: how far to both sides (m)"""
    near = lambda m, k: np.where(r.random(m) < .82, r.normal(4.2, wide * k, m), r.uniform(X0 + 1, X1 - 1, m)); kind = r.choice(9, n, p=[.215, .045, .125, .225, .215, .070, .045, .020, .040]); ang = r.uniform(0, 2 * np.pi, n); x = np.zeros(n); y = np.zeros(n); Q = np.random.RandomState(17); bows = [(Q.uniform(12.0, 15.9), Q.uniform(-14, 22), Q.uniform(3.2, 7.5), Q.uniform(.5, 1.5)) for _ in range(26)]
    for k in range(9):
        i = np.flatnonzero(kind == k); m = len(i)
        if k == 0: x[i] = near(m, 1.0); y[i] = 11.10 + .55 * G.noise(x[i] / 2.3, 0 * x[i] + 3.3, 55) + .30 * G.noise(x[i] / 6.1, 0 * x[i], 57) + r.normal(0, .27, m) * (.35 + G.ss(-.3, .5, G.noise(x[i] / 1.3, 0 * x[i], 58)))
        if k == 1: x[i] = near(m, 1.0); y[i] = 9.0 + .8 * G.noise(x[i] / 3.1, 0 * x[i] + 1.3, 65) + r.normal(0, .22, m)
        if k == 2: x[i] = near(m, 1.0); y[i] = 16.55 + .45 * G.noise(x[i] / 2.7, 0 * x[i] + 8.1, 66) + r.normal(0, .18, m)
        if k == 3: q = .75 + 9.6 * r.random(m) ** 1.05; a = np.radians(r.uniform(-18, 118, m)); x[i] = 3.15 + q * np.cos(a); y[i] = -.30 + q * np.sin(a)                      # from the door outward
        if k == 4:                                                                             # the bows
            w = r.integers(0, len(bows), m); B = np.array(bows)[w]; s = r.uniform(-1, 1, m); x[i] = B[:, 1] + s * B[:, 2] * .5; y[i] = B[:, 0] + B[:, 3] * s * s + .10 * G.noise(x[i] / .8, 0 * x[i] + w, 67) + r.normal(0, .085, m) * (1 + 2 * (r.random(m) < .25))
        if k == 5: x[i] = near(m, 1.3); y[i] = r.uniform(16.8, 23.0, m)
        if k == 6: w = r.integers(0, 2, m); x[i] = np.where(w == 0, 2.90 + np.abs(r.normal(0, .22, m)), r.uniform(-3, 3.4, m)); y[i] = np.where(w == 0, r.uniform(-2.3, 2.6, m), 2.32 + np.abs(r.normal(0, .25, m)))        # blown against the house
        if k == 7: x[i] = near(m, 1.5); y[i] = r.uniform(23.2, 26.5, m)
        if k == 8: x[i] = near(m, 1.2); y[i] = r.uniform(4.5, 16.4, m)
    return x, y, ang, kind
def allowed(x, y, kind, r):
    ok = (x > X0 + .5) & (x < X1 - .5) & (y > Y0 + .5) & (y < Y1 - .5) & (G.dhouse(x, y) > .155) & (G.round_at(x, y) > .34) & ~((np.abs(x - 3.02) < .42) & (np.abs(y + .30) < .74)); ok &= np.hypot(x - SIT[0], y - SIT[1]) > SIT[2]; ok &= ~((np.abs(x - 3.9) < .30) & (y > 1.2) & (y < 2.1)); d = np.maximum.reduce([WORD[0] - x, x - WORD[1], WORD[2] - y, y - WORD[3]]); ok &= (d > .10) & (r.random(len(x)) < G.ss(.05, .9, d) + .12)
    clump = G.ss(-.42, .22, G.fbm(x / 1.15, y / .85, 701, 3)); return ok & (r.random(len(x)) < np.where(kind == 3, .16 + .84 * clump, np.where(kind == 8, clump, .40 + .60 * clump)))
@nb.njit(fastmath=True)
def bil(H, x, y):
    fx = (x - X0) / RES; fy = (y - Y0) / RES; i = int(fx); j = int(fy); ny, nx = H.shape; i = min(max(i, 0), nx - 2); j = min(max(j, 0), ny - 2); a = fx - i; b = fy - j; return (H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b
@nb.njit(fastmath=True)
def settle(H, cx, cy, ca, sa, w, h, U, V, give, curl, thick):
    """a sheet comes to lie: the plane through what is under it, lifted until it hardly cuts, then it gives way; H grows by it. returns the heights of its points"""
    m = U.shape[0]; z = np.empty(m, np.float32); A = np.zeros((3, 3)); b = np.zeros(3)
    for k in range(m):
        x = cx + U[k] * w * ca - V[k] * h * sa; y = cy + U[k] * w * sa + V[k] * h * ca; z[k] = bil(H, x, y); f = (U[k] * w, V[k] * h, 1.0)
        for p in range(3):
            b[p] += f[p] * z[k]
            for q in range(3): A[p, q] += f[p] * f[q]
    s = np.linalg.solve(A, b); up = 0.0
    for k in range(m): up = max(up, z[k] - (s[0] * U[k] * w + s[1] * V[k] * h + s[2]))
    out = np.empty(m, np.float32)
    for k in range(m): p = s[0] * U[k] * w + s[1] * V[k] * h + s[2] + up * give; out[k] = max(p, z[k] + .0032) + curl[k]
    r = .5 * math.hypot(w, h); i0 = max(int((cx - r - X0) / RES), 0); i1 = min(int((cx + r - X0) / RES) + 2, H.shape[1]); j0 = max(int((cy - r - Y0) / RES), 0); j1 = min(int((cy + r - Y0) / RES) + 2, H.shape[0])
    for j in range(j0, j1):
        for i in range(i0, i1):
            x = X0 + i * RES - cx; y = Y0 + j * RES - cy; u = (x * ca + y * sa) / w; v = (-x * sa + y * ca) / h
            if abs(u) <= .5 and abs(v) <= .5: H[j, i] = max(H[j, i], max(s[0] * u * w + s[1] * v * h + s[2] + up * give, H[j, i]) + thick)
    return out
def sheet_grid(a, b): u, v = np.meshgrid(np.linspace(-.5, .5, a), np.linspace(-.5, .5, b)); return u.ravel(), v.ravel()
def ground_map(gx, gy):
    """what is there before the first letter: the land exactly as it is drawn (on its own grid, straight between the lines), sand and still water beyond"""
    f = os.path.join(HERE, 'data', 'mail_ground.npz'); key = str(os.path.getmtime(os.path.join(HERE, 'build', 'ground.py'))) + str((len(gx), len(gy)))
    if os.path.exists(f) and str(np.load(f)['key']) == key: return np.load(f)['H']
    x, y = G.land_grid(); x = x[(x > X0 - 2) & (x < X1 + 2)]; y = np.concatenate([y[y > Y0 - 1], np.arange(13.9, Y1 + .3, .1)]); X, Y = np.meshgrid(x, y); z, _ = G.snowed(X.ravel(), Y.ravel()); z = z.reshape(X.shape).astype(np.float32); at = lambda v, w: (lambda i: (i + (v - w[i]) / (w[i + 1] - w[i])).astype(np.float32))(np.clip(np.searchsorted(w, v, 'right') - 1, 0, len(w) - 2)); i, j = np.meshgrid(at(gx, x), at(gy, y)); H = cv2.remap(z, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); X, Y = np.meshgrid(gx, gy); H = np.where((Y - G.coast(X) < G.CREST) & (H < G.STILL), G.STILL + .0015, H).astype(np.float32); np.savez(f, H=H, key=key); return H
def run():
    t0 = time.time(); box = atlas(); r = np.random.default_rng(7); gx, gy = np.arange(X0, X1, RES), np.arange(Y0, Y1, RES); H = ground_map(gx, gy)
    ground0 = H.copy(); print('NOTE ground', H.shape, round(time.time() - t0, 1), 's', flush=True); x, y, a, k = [], [], [], []
    while len(x) < ALL: q = places(1500, r, 4.6 if len(x) < 5200 else 9.0); m = allowed(q[0], q[1], q[3], r); x, y, a, k = (np.concatenate([v, w[m]]) for v, w in zip((x, y, a, k), q))
    x, y, a, k = x[:ALL], y[:ALL], a[:ALL], k[:ALL].astype(int); p = np.array(HOW, float); what = r.choice(len(IDS), ALL, p=p / p.sum()); face = r.random(ALL) < .58; V_, F_, UV, AT, nv = [], [], [], [], 0
    for n in range(ALL):
        i = IDS[what[n]]; w, h = size(i); env = i.startswith('envelope'); near = math.hypot(x[n] - 4.0, y[n] - 1.2) < 5.6 or math.hypot(x[n] - 3.6, y[n] - 12.2) < 4.6; A, B = (11, 13) if near else (6, 7); fold = i.startswith('page') or (i.startswith('letter') and r.random() < .5); U, V = sheet_grid(A, B); ca, sa = math.cos(a[n]), math.sin(a[n]); water = k[n] == 5; damp = 1.0 if water else .5 if y[n] > 15.5 else 1.0
        c = r.uniform(0, 2 * np.pi); d = U * w * math.cos(c) + V * h * math.sin(c); m = r.uniform(.5, 1.0) if r.random() < .30 else r.uniform(0, .45); stiff = .35 if env or i.startswith(('card', 'daughter')) else 1.0; bend = (0 if water else m * stiff * 2.4) * (d - r.uniform(-.4, .4) * w) ** 2; ph = r.uniform(0, 6.28, 4); wave = stiff * r.uniform(.0006, .0022) * (np.sin(U * w * r.uniform(45, 85) + ph[0]) * np.cos(V * h * r.uniform(20, 50) + ph[1])) * (.5 + 2 * np.maximum(np.abs(U), np.abs(V)))
        cor = r.random() < .35 and not water; co = np.zeros_like(U)
        if cor: su, sv = r.choice([-1, 1]), r.choice([-1, 1]); e = np.clip((su * U + .5) * w + (sv * V + .5) * h - (w + h) * .72, 0, None); co = e ** 2 * r.uniform(3, 10) * stiff                       # a corner lifted
        cr = np.zeros_like(U)
        if fold: cr = (np.abs(np.abs(V) - 1 / 6) < .02) * -.0015 + np.clip(np.abs(V) - 1 / 6, 0, 1) * h * r.uniform(.0, .30) * (V > 0 if r.random() < .5 else V < 0)                                 # was folded in three, has not forgotten it
        curl = (bend + wave + co + cr).astype(np.float32); curl = np.minimum(curl, .075); th = .0030 if env else .0004; give = r.uniform(.35, .8) if not water else 1.0; sink = 0.0
        z = settle(H, x[n], y[n], ca, sa, w, h, U, V, give, curl, th + .0008 + .25 * float(curl.mean()))
        if not water and r.random() < .30 and abs(float(np.median(z)) - float(np.interp(0, [0], [0]))) < 9: s_ = r.uniform(0, 2 * np.pi); sink = r.uniform(.004, .022); z = z - sink * np.clip((U * math.cos(s_) + V * math.sin(s_)) * 1.8 + .4, 0, 1)                              # one side has gone under the sand
        px = x[n] + U * w * ca - V * h * sa; py = y[n] + U * w * sa + V * h * ca; edge = np.minimum(np.minimum(U + .5, .5 - U) * w, np.minimum(V + .5, .5 - V) * h); wet = 1.0 if water else float(G.ss(8.6, 11.6, y[n])) * .55 + float(G.ss(15.2, 16.5, y[n])) * .45; deep = np.array([z_ - g_ for z_, g_ in zip(z, [bil(ground0, a_, b_) for a_, b_ in zip(px, py)])]); f = np.array([(j * A + q, j * A + q + 1, (j + 1) * A + q + 1, (j + 1) * A + q) for j in range(B - 1) for q in range(A - 1)]); bx = box[what[n]]; tone = r.uniform(-1, 1)
        def layer(z, side, flip, dark=0.0):
            nonlocal nv
            uu = (U + .5) if side else (.5 - U); V_.append(np.stack([px, py, z], 1)); UV.append(np.stack([bx[0] + uu * bx[2], bx[1] + (V + .5) * bx[3]], 1)); AT.append(np.stack([np.full(len(z), n), np.full(len(z), float(side)), edge, np.full(len(z), wet), np.full(len(z), tone), deep, np.full(len(z), float(dark))], 1)); F_.append((f[:, ::-1] if flip else f) + nv); nv += len(z)
        layer(z, face[n], False)
        if near:                                                                                      # near the camera it has an underside and an edge
            body = th * (1 - np.clip(1 - edge / .012, 0, 1) ** 2 * .75) if env else np.full(len(z), th); layer(z - body, not face[n], True); rim = np.concatenate([np.arange(A), np.arange(1, B) * A + A - 1, (B - 1) * A + np.arange(A - 2, -1, -1), np.arange(B - 2, 0, -1) * A]); m = len(rim); V_.append(np.concatenate([np.stack([px, py, z], 1)[rim], np.stack([px, py, z - body - .0003], 1)[rim]])); UV.append(np.tile([[bx[0] + bx[2] * .5, bx[1] + bx[3] * .04]], (2 * m, 1))); AT.append(np.tile([[n, 1, .004, wet, tone, .02, 1.0]], (2 * m, 1))); j = np.arange(m); F_.append(np.stack([j, j + m, (j + 1) % m + m, (j + 1) % m], 1) + nv); nv += 2 * m
        if n % 1000 == 999: print('NOTE', n + 1, 'letters', nv, 'points', round(time.time() - t0, 1), 's', flush=True)
    V_, F_, UV, AT = (np.concatenate(q) for q in (V_, F_, UV, AT)); np.savez(os.path.join(HERE, 'data', 'mail.npz'), V=V_.astype(np.float32), F=F_.astype(np.int32), UV=UV.astype(np.float32), AT=AT.astype(np.float32), n=ALL); print('BUILT data/mail.npz', len(V_), 'points', len(F_), 'faces; highest pile', round(float((H - ground0).max()), 3), 'm; covered', round(float(((H - ground0) > 1e-4).sum() * RES * RES), 1), 'm2'); print('DONE', round(time.time() - t0, 1), 's')
if __name__ == '__main__': run()
