"""deflash.py <shot> [write | to <folder>]: takes flashes of light off the things close to the lens. In `tea` the engine now and then loses the shading of the sky on near things (the lap; the left mitten with its sleeve and
the pot) for one or more steps of the shutter: they stand 3 to 15 percent too bright in that picture, while the rest of it is right. Each picture is laid over the one before by its flow, so that only changes of light are left
between them: they show where a flash falls (the same few shapes every time) and how strong it is. Shape times strength is divided out of each picture, up to the edges of the things; nothing else is touched. `write` changes the
pictures themselves, `to` puts the changed ones into a folder (film/grade.py does that), without either it only tells what it finds. Only for stretches (STRETCH) in which these things move slowly."""
import os, sys
for k in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'): os.environ[k] = '2'            # many small sums: more hands only get in each other's way
import cv2, numpy as np
cv2.setNumThreads(4)
STRETCH = dict(tea=[(5473, 5527, 5473, 5530, 2, (0, 0, 1, 1)), (5528, 5545, 5522, 5548, 1, (.2, .64, 1, 1))])       # put right from .. to, measured from .. to, how many shapes, in which part of the picture (left, top, right, bottom)
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); shot = sys.argv[1]; to = sys.argv[sys.argv.index('to') + 1] if 'to' in sys.argv else None; write = 'write' in sys.argv; d = os.path.join(G, 'out', 'shots', shot); P = lambda f: os.path.join(d, f'f_{f:05d}.jpg'); W, H = 240, 135
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4).astype(np.float32); cod = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); gx, gy = np.meshgrid(np.arange(960, dtype=np.float32), np.arange(540, dtype=np.float32))
def fitted(p, full):
    """the soft map p drawn up to the edges in the picture: within a small window it may only change where the colour of the picture does"""
    k = 13; I = cv2.resize(full, (480, 270), interpolation=cv2.INTER_AREA); box = lambda x: cv2.blur(x, (2 * k + 1, 2 * k + 1), borderType=cv2.BORDER_REFLECT); p = cv2.resize(p, (480, 270), interpolation=cv2.INTER_LINEAR); C_ = I[..., :, None] * I[..., None, :]; mI = box(I); V = np.stack([box(C_[..., i, :]) for i in range(3)], -2) - mI[..., :, None] * mI[..., None, :] + np.eye(3, dtype=np.float32) * 4e-4
    for _ in range(3): mp = box(p); a_ = np.linalg.solve(V, (box(I * p[..., None]) - mI * mp[..., None])[..., None])[..., 0]; b_ = mp - (a_ * mI).sum(-1); A, B = box(a_), box(b_); p = (A * I).sum(-1) + B
    h, w = full.shape[:2]; return (cv2.resize(A, (w, h)) * full).sum(-1) + cv2.resize(B, (w, h))
def measured(F, RANK, part):
    """of the flashes in the pictures F: (shapes, strength of each in every picture, what is left over in every picture)"""
    D, was = [], None
    for f in F:
        im = cv2.resize(cv2.imread(P(f)), (960, 540), interpolation=cv2.INTER_AREA); g = cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)); l = np.log(cv2.GaussianBlur(lin(im.astype(np.float32) / 255).sum(2), (0, 0), 1.5) + 2e-3)
        if was: v = flow.calc(was[0], g, None); r = cv2.remap(l, gx + v[..., 0], gy + v[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - was[1]; r = cv2.medianBlur(np.clip(r, -.25, .25), 5); D.append(cv2.GaussianBlur(cv2.resize(r, (W, H), interpolation=cv2.INTER_AREA), (0, 0), 2.0).ravel())
        was = g, l
    lev = np.concatenate([np.zeros((1, W * H)), np.cumsum(np.array(D), 0)]); n = len(F); at = lambda k, r: slice(max(0, k - r), k + r + 1)
    lo = np.array([lev[at(k, 3)].min(0) for k in range(n)]); lo = np.minimum(np.array([lo[at(k, 3)].max(0) for k in range(n)]), lev); w = np.exp(-.5 * ((np.arange(n)[:, None] - np.arange(n)) / 2.5) ** 2); lo = (w / w.sum(1, keepdims=True)) @ lo; Y = lev - lo      # the light without flashes runs along the darkest pictures round about, evenly; what stands over it is flash
    Y = Y * (np.percentile(Y, 90, axis=0) > .02) * part.ravel(); rng = np.random.default_rng(1); Z = np.maximum(Y, 0); E = rng.random((RANK, W * H)) + .1; s = rng.random((n, RANK)) + .1                             # few shapes, each with its strength in every picture: none of them darkens
    for _ in range(400): s *= (Z @ E.T) / (s @ (E @ E.T) + 1e-9); E *= (s.T @ Z) / ((s.T @ s) @ E + 1e-9)
    for _ in range(20): s = np.linalg.solve(E @ E.T + 1e-6 * np.eye(RANK), E @ Y.T).T; E = np.maximum(np.linalg.solve(s.T @ s + 1e-6 * np.eye(RANK), s.T @ Y), 0)
    k_ = np.percentile(E, 97, axis=1); E = (E / k_[:, None]).reshape(RANK, H, W).astype(np.float32); s = s * k_
    print(f'{shot} {a}-{b}: strength of the flashes in percent, one row for each shape:'); [print('  ', ' '.join(f'{x * 100:.0f}' for x in s[:, i])) for i in range(RANK)]
    on = np.clip(E.max(0) / .3 - .5, 0, 1); left = (Y - s @ E.reshape(RANK, -1)).reshape(n, H, W).astype(np.float32); left = np.stack([np.clip(cv2.GaussianBlur(q * on, (0, 0), 5) / (cv2.GaussianBlur(on, (0, 0), 5) + .05), -.06, .06) * on for q in left])      # what the few shapes leave over, broadly
    return E, s, left
if to:
    os.makedirs(to, exist_ok=True); [os.remove(os.path.join(to, q)) for q in os.listdir(to) if q.startswith('f_')]
m = 0
for a, b, a_, b_, RANK, (x0, y0, x1, y1) in STRETCH[shot]:
    F = [f for f in range(a_, b_ + 1) if os.path.exists(P(f))]; part = np.zeros((H, W), np.float32); part[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = 1; E, s, left = measured(F, RANK, part); rng = np.random.default_rng(5)
    for j, f in enumerate(F):
        if not (write or to) or not a <= f <= b or np.abs(s[j]).max() < .004: continue
        x = cv2.imread(P(f)).astype(np.float32) / 255; g = fitted(np.einsum('i,ihw->hw', s[j].astype(np.float32), E) + left[j], cv2.GaussianBlur(x, (0, 0), 1.2)); y = cod(lin(x) * np.exp(-g)[..., None]) * 255 + rng.random(x.shape[:2] + (1,), np.float32) - .5; cv2.imwrite(os.path.join(to, f'f_{f:05d}.jpg') if to else P(f), np.clip(y, 0, 255).astype(np.uint8), [1, 97]); m += 1
if write or to: print('put right', m, 'pictures')
