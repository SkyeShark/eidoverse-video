"""detail.py (system Python): what the coat's cloth is like close up, made flat and baked to maps.
  melton: a piece of the cloth itself, 68 mm, fibre by fibre (half a million brushed wool fibres over a faint twill) -> textures/melton_h.png (height), melton_t.png (their dye)
  sleeve: the sewn sleeve's relief laid out on its own pattern: seams, the padded band beside them, puckers between the stitches, the hem's ledge, the dent of the strap and its button, pills, crease lines worn in -> textures/sleeve_h.png, sleeve_n.png, sleeve_m.png
  lining: cotton twill, 20 mm -> textures/twill_h.png, twill_t.png"""
import os, sys; os.environ.setdefault('NUMBA_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import numpy as np, numba as nb, pattern as PT, hands as H
from scipy import ndimage as nd
from PIL import Image
TX = G + '/textures/'
def save16(p, a): Image.fromarray((np.clip(a, 0, 1) * 65535 + .5).astype(np.uint16)).save(p)
def save8(p, a): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p)
# ------------------------------------------------------------------------------------------------ the cloth, fibre by fibre
@nb.njit(fastmath=True, cache=True)
def lay(Hm, To, P, Z, R, tone, n):
    """fibres as thin tubes laid over one another: the highest shows"""
    N, K = P.shape[0], P.shape[1]
    for f in range(N):
        r = R[f]
        for k in range(K - 1):
            x0, y0, x1, y1 = P[f, k, 0], P[f, k, 1], P[f, k + 1, 0], P[f, k + 1, 1]; z0, z1 = Z[f, k], Z[f, k + 1]; dx, dy = x1 - x0, y1 - y0; L = np.sqrt(dx * dx + dy * dy) + 1e-9; a, b, c, d = int(np.floor(min(x0, x1) - r - 1)), int(np.floor(max(x0, x1) + r + 2)), int(np.floor(min(y0, y1) - r - 1)), int(np.floor(max(y0, y1) + r + 2))
            for y in range(c, d):
                for x in range(a, b):
                    t = ((x + .5 - x0) * dx + (y + .5 - y0) * dy) / (L * L); t = min(1., max(0., t)); e = np.sqrt((x + .5 - x0 - t * dx) ** 2 + (y + .5 - y0 - t * dy) ** 2) / r
                    if e < 1:
                        h = z0 + (z1 - z0) * t + r * np.sqrt(1 - e * e); i, j = y % n, x % n
                        if h > Hm[i, j]:
                            Hm[i, j] = h
                            for q in range(3): To[i, j, q] = tone[f, q]
def melton(n=2048, mm=68.27, seed=3):
    px = n / mm; rng = np.random.default_rng(seed); Hm = np.zeros((n, n), np.float32); To = np.full((n, n, 3), .30, np.float32); y, x = np.mgrid[0:n, 0:n] / n; cl = nd.gaussian_filter(rng.normal(size=(n // 4, n // 4)), 7, mode='wrap'); cl = nd.zoom(cl / cl.std(), 4, order=1, mode='grid-wrap', grid_mode=True); big = nd.gaussian_filter(rng.normal(size=(n // 8, n // 8)), 9, mode='wrap'); big = nd.zoom(big / big.std(), 8, order=1, mode='grid-wrap', grid_mode=True); tw = np.sin(2 * np.pi * (x * 62 + y * 62)) * .5 + .5; base = (.85 * tw + 2.3 * cl + 1.3 * big).astype(np.float32)              # in pixels of height (1 px = .033 mm): a 2/2 twill under the nap, 1.1 mm from ridge to ridge, and the clumps of the fulling
    Hm[:] = base; K = 9; tot = 0
    for layer in range(9):
        N = 52000; L = rng.gamma(5, 3.3 / 5, N).clip(1.0, 8) * px; an = np.where(rng.random(N) < .78, rng.normal(np.pi / 2, .52, N), rng.random(N) * 2 * np.pi); cu = rng.normal(0, .55, N) / (K - 1); w2 = rng.normal(0, .16, (N, K)); a = an[:, None] + np.cumsum(np.repeat(cu[:, None], K, 1) + w2, 1); st = (L / (K - 1))[:, None]; p0 = rng.random((N, 2)) * n; P = np.empty((N, K, 2), np.float32); P[:, 0] = p0; P[:, 1:] = p0[:, None] + np.stack([np.cumsum(np.cos(a[:, :-1]) * st, 1), np.cumsum(np.sin(a[:, :-1]) * st, 1)], -1); t = np.linspace(0, 1, K); b = base[(P[..., 1].astype(int)) % n, (P[..., 0].astype(int)) % n]; Z = b * .92 + layer * .55 + np.sin(np.pi * t)[None] * rng.gamma(2., .55, N)[:, None] - .6 + rng.normal(0, .5, (N, 1)); R = rng.normal(.50, .10, N).clip(.30, .85) * (1 if layer < 8 else .8)
        v = np.exp(rng.normal(0, .20, N)); to = np.stack([v, v, v], 1) * .5; q = rng.random(N); to = np.where((q < .045)[:, None], np.array([.92, .90, .86]) * v[:, None], to); to = np.where(((q > .045) & (q < .10))[:, None], np.array([.20, .21, .24]) * v[:, None], to); to = np.where(((q > .10) & (q < .125))[:, None], np.array([.62, .50, .42]) * v[:, None], to); to = np.where(((q > .125) & (q < .20))[:, None], np.array([.46, .54, .60]) * v[:, None], to); lay(Hm, To, P, Z.astype(np.float32), R.astype(np.float32), to.astype(np.float32), n); tot += N
    lo = nd.gaussian_filter(Hm, 22, mode='wrap'); cav = np.clip((Hm - nd.gaussian_filter(Hm, 5, mode='wrap')) / 5 + .5, 0, 1); h = Hm - lo * .55; h = (h - np.percentile(h, .2)) / (np.percentile(h, 99.9) - np.percentile(h, .2)); sp = np.percentile(Hm - lo * .55, 99.9) - np.percentile(Hm - lo * .55, .2); T = To * (.62 + .76 * cav[..., None]); T = T / T.mean() * .5; save16(TX + 'melton_h.png', h); save8(TX + 'melton_t.png', T); print('melton', tot, 'fibres; relief', round(float(sp) / px, 3), 'mm', flush=True)
def twill(n=1024, threads=48, seed=5):
    rng = np.random.default_rng(seed); y, x = np.mgrid[0:n, 0:n] / n * threads; jx = nd.gaussian_filter1d(rng.normal(size=(threads, n)), 30, axis=1, mode='wrap'); jx /= jx.std(); i, j = x.astype(int), y.astype(int); fx, fy = x - i - .5, y - j - .5; over = ((i + j) % 3) != 0; wa = np.sqrt(np.clip(1 - (fx * 1.85) ** 2, 0, 1)); we = np.sqrt(np.clip(1 - (fy * 1.85) ** 2, 0, 1)); q = ((i + j) % 3 - 1.5 + fy) / 1.0; Hh = np.where(over, wa * (.75 + .25 * np.cos(q * np.pi * .55)), we * .55 * (.8 + .2 * np.cos(fx * np.pi))); tw = np.sin((fx * 5 + y * 3.2) * 2 * np.pi) * .05; Hh = nd.gaussian_filter(Hh + tw * over, 1.0, mode='wrap'); Hh = (Hh - Hh.min()) / np.ptp(Hh); tone = np.exp(rng.normal(0, .07, threads))[i % threads] * np.exp(rng.normal(0, .05, threads))[j % threads]; T = (.55 + .45 * Hh) * tone; save16(TX + 'twill_h.png', Hh); save8(TX + 'twill_t.png', np.repeat((T / T.mean() * .5)[..., None], 3, 2)); print('twill', flush=True)
# ------------------------------------------------------------------------------------------------ the sleeve's relief on its own pattern
A_CM, A_PX = 60.0, 4096; OX = dict(top=3.6, under=51.6, strap=(53.0, 3.0)); OY = 2.0                      # atlas: where the pieces lie (cm). top: x + 3.6; under (already mirrored, x < 0): x + 51.6
STITCH = .34                                                                                   # cm from needle hole to needle hole
def au(piece, x, y):
    """pattern cm -> atlas pixels"""
    k = A_PX / A_CM; o = OX[piece]
    if piece == 'strap': return (np.asarray(x) + o[0]) * k, (np.asarray(y) + o[1]) * k
    return (np.asarray(x) + o) * k, (np.asarray(y) + OY) * k
def rows():
    """every line of topstitching on the sleeve: (piece, curve in cm, name)"""
    t, u = PT.sleeve(); t, u = dict(t), dict(u); out = []
    def off(c, d):
        g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); return c + np.stack([-g[:, 1], g[:, 0]], 1) * d
    for e in ('hind', 'fore'):
        c = t[e] if e == 'hind' else t[e][::-1]; s = 1 if e == 'hind' else -1
        for d in (.20, .80): out.append(('top', off(c, s * d), e))
    for d in (3.0, 3.6):
        y = PT.HEM - d
        for pn, p in (('top', t), ('under', u)): h_, f_ = p['hind'], p['fore'][::-1]; a, b = np.interp(y, f_[:, 1], f_[:, 0]), np.interp(y, h_[:, 1], h_[:, 0]); out.append((pn, PT.ln((a, y), (b, y), 60), 'hem'))
    return out
def dist_to(c, X, Y, mx):
    """distance and arc length to a polyline, only near it"""
    from scipy.spatial import cKDTree
    q = PT.resample(c, int(PT.length(c) / .03)); d, i = cKDTree(q).query(np.stack([X, Y], 1), distance_upper_bound=mx); s = np.where(np.isfinite(d), i, 0) * .03; k = np.clip(i, 0, len(q) - 2); g = q[k + 1] - q[k]; sg = np.sign(g[:, 0] * (Y - q[k][:, 1]) - g[:, 1] * (X - q[k][:, 0])); return np.where(np.isfinite(d), d, 9.), s, sg
def sleeve(seed=11):
    n = A_PX; k = n / A_CM; rng = np.random.default_rng(seed); py, px = np.mgrid[0:n, 0:n]; X, Y = (px + .5) / k, (py + .5) / k; t, u = PT.sleeve(); t, u = dict(t), dict(u); Hh = np.zeros((n, n), np.float32); edge = np.zeros((n, n), np.float32); G_ = lambda d, s: np.exp(-(d / s) ** 2); ss = lambda x: (lambda v: v * v * (3 - 2 * v))(np.clip(x, 0, 1)); mask = np.zeros((n, n), bool)
    noise1 = lambda s, wl, sd: np.interp(s, np.arange(400) * wl, nd.gaussian_filter1d(np.random.default_rng(sd).normal(size=400), .6) * 1.7)
    for pn, p, x0, x1 in (('top', t, 0, 29.0), ('under', u, 29.0, 52.6)):
        c0, c1 = int(x0 * k), int(x1 * k); xx, yy = (X[:, c0:c1] - OX[pn]).ravel(), (Y[:, c0:c1] - OY).ravel(); hh = np.zeros(len(xx)); ed = np.zeros(len(xx))
        for e in ('hind', 'fore'):
            c = p[e] if e == 'hind' else p[e][::-1]; c = np.concatenate([[[c[0, 0], -2.5]], c]); d, s, _ = dist_to(c, xx, yy, 5.0); m = d < 5; hh -= .85 * G_(d, .085)                                                       # the seam itself: a groove
            pk = noise1(s, .55, 5 + (e == 'hind') * 7 + (pn == 'top') * 3); pk2 = noise1(s + d * .25, 1.15, 40 + (e == 'hind') * 7 + (pn == 'top') * 3)
            if pn == 'top': hh += .62 * ss((d - .03) / .12) * ss((.98 - d) / .16); hh += .30 * pk * np.exp(-((d - .5) / .38) ** 2) + .34 * pk2 * np.exp(-np.maximum(d - .8, 0) / .75) * ss(d / .5); ed = np.maximum(ed, .8 * np.exp(-((d - .12) / .10) ** 2))
            else: hh += .30 * pk2 * np.exp(-d / .8) * ss(d / .3) + .20 * pk * np.exp(-d / .35)
        for r in [r for r in rows() if r[0] == pn]:
            d, s, _ = dist_to(r[1], xx, yy, .7); w = .5 + .5 * np.cos(2 * np.pi * s / STITCH); hh -= (.34 + .16 * w) * G_(d, .085) + .10 * G_(d, .22); hh -= .30 * G_(d, .035) * w ** 6; hh += .10 * (1 - w) * G_(d - .19, .09)
        hm = PT.HEM - yy; hh += .22 * ss((4.05 - hm) / .22); hh += .22 * noise1(xx + 30, .8, 77 + (pn == 'top')) * np.exp(-((hm - 3.3) / .9) ** 2); ed = np.maximum(ed, 1.0 * np.exp(-(hm / .28) ** 2))
        if pn == 'top':                                                                        # the strap has lain here for years, and its button
            xs = H.strap_at(); a0, a1 = xs - H.SL - 2.35, xs; r_ = H.SW; dx = np.maximum(a0 + r_ - xx, 0); q = np.hypot(dx, yy - H.SY) - r_; ins = ss((.12 - q) / .30); hh -= .75 * ins * (xx < a1); hh += .32 * np.exp(-((q - .42) / .24) ** 2) * (xx < a1 - .2); db = np.hypot(xx - (xs - H.SL), yy - H.SY); hh -= .35 * np.exp(-(db / 1.0) ** 2)
            fan = np.exp(-np.maximum(q, 0) / 1.6) * ss(q / .25) * (xx < a1 + .5); an = np.arctan2(yy - H.SY, xx - (xs - H.SL)); hh += .30 * fan * np.sin(an * 9 + 1.3 * np.sin(an * 2 + 1)) * np.exp(-np.maximum(db - 2, 0) / 3.0)
        Hh[:, c0:c1] = hh.reshape(n, -1); edge[:, c0:c1] = ed.reshape(n, -1)
    # the strap: two layers, padded, sewn round twice; a buttonhole worked across its end
    s0, s1 = OX['strap']; c0 = int(52.7 * k); xx, yy = X[:, c0:] - s0, Y[:, c0:] - s1; w, l = H.SW * 2, H.SL + 2.35                                            # laid along y here: x across (0 .. w), y from the seam to the tip
    r_ = H.SW; dy = np.maximum(yy - (l - r_), 0); q = r_ - np.hypot(xx - r_, dy); hs = .35 * ss(q / .30); hs -= .30 * G_(q, .06); s = np.where(yy > l - r_, l - r_ + np.arctan2(xx - r_, np.maximum(dy, 1e-6)) * r_, yy)
    for d_ in (.20, .80): wv = .5 + .5 * np.cos(2 * np.pi * (s + 50) / STITCH); d = q - d_; hs -= (.30 + .16 * wv) * G_(d, .08) * (q > .05) + .28 * G_(d, .035) * wv ** 6; 
    hs += .16 * noise1(np.abs(s) + 9, .5, 21) * np.exp(-((q - .5) / .4) ** 2); by = H.SL; hole = np.hypot(np.maximum(np.abs(yy - by + .92) - 1.20, 0), xx - r_); hs -= 1.1 * G_(hole, .045); hs += .28 * np.exp(-((hole - .14) / .07) ** 2) * (.8 + .2 * np.cos(2 * np.pi * yy / .07)); hs -= .45 * np.exp(-(np.hypot(xx - r_, yy - by) / 1.15) ** 2); Hh[:, c0:] = np.where(q > -.3, hs, Hh[:, c0:]); edge[:, c0:] = np.where(q > -.3, np.maximum(np.exp(-((q - .02) / .16) ** 2), 0), edge[:, c0:])
    # creases that years of bending have set into it: across the arm, thickest in the crook of the elbow, thinning toward the cuff and the shoulder
    def creases(ox, x0, x1, m, sd):
        r_ = np.random.default_rng(sd)
        for q in range(m):
            el = r_.random() < .62; cy = r_.normal(33.5, 6.0) if el else r_.uniform(20, 53); cx = r_.triangular(x0, x0 + (x1 - x0) * .25, x1); ph = r_.normal(0, .19) + (.35 if cx > (x0 + x1) / 2 else -.12) * np.sign(cy - 33.5) * r_.random(); L_ = r_.uniform(2.2, 7.5) * (1 if el else .7); w_ = r_.uniform(.32, .70); A = r_.uniform(.30, 1.00) * np.exp(-((cy - 33.5) / 15.) ** 2) * (1 if el else .75); bow = r_.normal(0, .018); R_ = L_ + 2
            a0, a1, b0, b1 = max(0, int((cx + ox - R_) * k)), min(n, int((cx + ox + R_) * k)), max(0, int((cy + OY - R_) * k)), min(n, int((cy + OY + R_) * k))
            if a1 <= a0 or b1 <= b0: continue
            xx, yy = X[b0:b1, a0:a1] - ox - cx, Y[b0:b1, a0:a1] - OY - cy; u_, v_ = xx * np.cos(ph) + yy * np.sin(ph), -xx * np.sin(ph) + yy * np.cos(ph); v_ = v_ - bow * u_ ** 2; tp = np.clip(1 - (u_ / L_) ** 2, 0, 1) ** 1.5; ww = w_ * (.75 + .5 * tp); g = -np.exp(-(v_ / ww) ** 2) + .52 * np.exp(-((np.abs(v_) - 1.75 * ww) / (1.15 * ww)) ** 2); lim = (X[b0:b1, a0:a1] > ox + x0 - 2.2) & (X[b0:b1, a0:a1] < ox + x1 + 2.2); Hh[b0:b1, a0:a1] += (A * tp * g * lim).astype(np.float32)
    creases(OX['top'], -1.5, 22., 58, 71); creases(OX['under'], -20., -3., 34, 72)
    # unevenness of the cloth, and pills where the forearm rubs
    f = np.zeros((n, n), np.float32)
    for s_, a_ in ((60, .13), (26, .11), (11, .06)): d_ = 8 if s_ > 20 else 2; g = nd.zoom(nd.gaussian_filter(rng.normal(size=(n // d_, n // d_)).astype(np.float32), s_ / d_), d_, order=1); f += a_ * g / g.std()
    Hh += f; P = []
    def pills(cx, cy, sx, sy, m): P.extend(np.stack([rng.normal(cx, sx, m), rng.normal(cy, sy, m)], 1))
    pills(OX['under'] - 12, OY + 44, 5.5, 7.5, 260); pills(OX['top'] + .5, OY + 45, 2.0, 7, 90); pills(OX['top'] + 9, OY + 47, 6, 6, 60); pills(OX['under'] - 12, OY + 33, 5, 5, 70); pill = np.zeros((n, n), np.float32)
    for (cx, cy) in P:
        r = rng.lognormal(np.log(.040), .38); r = min(r, .095); a, b = int((cx - r * 2) * k), int((cy - r * 2) * k); z = int(4 * r * k) + 2
        if a < 0 or b < 0 or a + z >= n or b + z >= n: continue
        gy, gx = np.mgrid[b:b + z, a:a + z]; e = np.hypot((gx + .5) / k - cx, ((gy + .5) / k - cy) * rng.uniform(.8, 1.3)) / r; e = e * (1 + .25 * np.sin(np.arctan2(gy / k - cy, gx / k - cx) * 3 + rng.random() * 6)); pill[b:b + z, a:a + z] = np.maximum(pill[b:b + z, a:a + z], np.sqrt(np.clip(1 - e ** 2, 0, 1)) * r * 6.5)
    Hh += pill; cav = np.clip((nd.zoom(nd.gaussian_filter(Hh[::4, ::4], 3.5), 4, order=1) - Hh) * 1.0, 0, 1); hi, lo = 2.4, -3.2; save16(TX + 'sleeve_h.png', (Hh - lo) / (hi - lo)); mm = 10. / k; gx, gy = np.gradient(nd.gaussian_filter(Hh, .7), axis=1) / mm, np.gradient(nd.gaussian_filter(Hh, .7), axis=0) / mm; N = np.stack([-gx, gy, np.ones_like(gx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); Image.fromarray((N * 127.5 + 127.5).round().astype(np.uint8)).save(TX + 'sleeve_n.png'); save8(TX + 'sleeve_m.png', np.stack([cav, edge, np.clip(pill / .5, 0, 1)], -1)); Image.fromarray(((Hh - Hh.min()) / np.ptp(Hh) * 255).astype(np.uint8)).resize((1024, 1024), 3).save(G + '/tmp/sleeve_h.jpg'); print('sleeve relief', Hh.min().round(2), Hh.max().round(2), 'mm', flush=True)
if __name__ == '__main__':
    w = sys.argv[1:] or ['melton', 'twill', 'sleeve']; [dict(melton=melton, twill=twill, sleeve=sleeve)[q]() for q in w]
