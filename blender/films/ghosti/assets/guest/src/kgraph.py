"""kgraph.py: knitting as a graph. A Knitter holds the live stitches on the needles; row() knits the next round. Every stitch becomes one cell of a
mesh (its four corners are shared with its neighbours), so the mesh IS the fabric: decreases, gores and thumbs come out as they do on needles."""
import numpy as np
import charts as K

class Knitter:
    def __init__(s): s.P = []; s.S = []; s.F = []; s.live = []; s.E = {}; s.B = []
    def v(s, p): s.P.append(np.asarray(p, float)); return len(s.P) - 1
    def e(s, a, b, l, kind):
        if a != b: k = (min(a, b), max(a, b)); s.E.setdefault(k, []).append((l, kind))
    def cast_on(s, pts):
        """a closed ring of new edges; returns pseudo stitches to knit into"""
        ids = [s.v(p) for p in pts]; n = len(ids)
        s.live = [dict(tl=ids[k], tr=ids[(k + 1) % n], sid=-1) for k in range(n)]
    def row(s, plan, pts, w, h):
        """plan: per new stitch (how many live stitches it takes, which of them lies on top, info dict); pts: the ring of new corners"""
        n = len(plan); nv = [s.v(p) for p in pts]; new = []; q = 0
        assert sum(p[0] for p in plan) == len(s.live), (sum(p[0] for p in plan), len(s.live))
        for k, (take, top, info) in enumerate(plan):
            eat = s.live[q:q + take]; q += take
            tl, tr = nv[k], nv[(k + 1) % n]
            if take: bl, br = eat[0]['tl'], eat[-1]['tr']; bots = [x['tl'] for x in eat] + [br]; main = eat[min(top, take - 1)]
            else: bl = br = s.live[q % len(s.live)]['tl']; bots = [bl]; main = None
            sid = len(s.S); below = main['sid'] if main else -1
            if below >= 0: s.S[below]['above'] = sid
            for j, x in enumerate(eat):
                if x['sid'] >= 0 and s.S[x['sid']]['above'] < 0: s.S[x['sid']]['above'] = -2 - sid                 # goes under another
            s.S.append(dict(info, bl=main['tl'] if main else bl, br=main['tr'] if main else br, tl=tl, tr=tr, below=below, above=-1, w=w, h=h, take=take))
            s.F.append(bots + [tr, tl])
            for a, b in zip(bots[:-1], bots[1:]): s.e(a, b, w, 0)
            s.e(tl, tr, w, 0); hh = h if take == 1 else np.hypot(h, w * .5)
            s.e(bl, tl, hh, 1); s.e(br, tr, hh, 1)
            if take: s.e(bl, tr, np.hypot(w * take, h), 2); s.e(br, tl, np.hypot(w * take, h), 2)
            new.append(dict(tl=tl, tr=tr, sid=sid))
        for k in range(n): s.B.append((nv[k], nv[(k + 2) % n], 2 * w))                                                # stiffness along the round
        for k, (take, top, info) in enumerate(plan):
            b = s.S[new[k]['sid']]['below']
            if b >= 0 and take == 1: s.B.append((s.S[b]['bl'], new[k]['tl'], 2 * h))
        s.live = new; return new
    def close(s, p):
        c = s.v(p); n = len(s.live)
        for x in s.live: s.F.append([x['tl'], x['tr'], c]); s.e(x['tl'], c, 1.2, 1)
    def arrays(s):
        ek = np.array(list(s.E), np.int32); el = np.array([np.mean([q[0] for q in v]) for v in s.E.values()]); kd = np.array([v[0][1] for v in s.E.values()], np.int32)
        return dict(P=np.array(s.P), E=ek, L=el, K=kd, B=np.array([b[:2] for b in s.B], np.int32), BL=np.array([b[2] for b in s.B]))

def oval(n, w, half_t, s0, flat=1.0):
    """n+1 corners round a flat oval of perimeter n w; s0: the arc length (mm) of corner 0 from the middle of the top; runs top -> +x side -> under"""
    L = n * w; r = half_t; st = max((L - 2 * np.pi * r) / 2, 0); s = (s0 + np.arange(n) * w) % L; out = np.zeros((n, 3))
    for k, q in enumerate(s):
        if q < st / 2: p = (q, r)
        elif q < st / 2 + np.pi * r: a = (q - st / 2) / r; p = (st / 2 + r * np.sin(a), r * np.cos(a))
        elif q < st * 1.5 + np.pi * r: p = (st / 2 - (q - st / 2 - np.pi * r), -r)
        elif q < st * 1.5 + 2 * np.pi * r: a = (q - st * 1.5 - np.pi * r) / r; p = (-st / 2 - r * np.sin(a), -r * np.cos(a))
        else: p = (q - L, r)
        out[k] = (p[0], 0, p[1])
    return out

GORE0, GORE_EVERY, GORE_N, GC = 5, 3, 15, 4                                                             # the gore: its first row, a pair of increases every n rows, its width, the palm column it grows from
THUMB_BACK, THUMB_ROWS, THUMB_TIP = 13, 26, 6

def mitten(w=2.6, h=2.35, thumb_axis=((24, 16, -8), (50, 54, -17), (62, 82, -20), (69, 112, -21))):
    """the LEFT mitten, palm down, fingers +Y, thumb +X, the back of the hand +Z, millimetres. Rounds start at the little-finger edge of the back."""
    k = Knitter(); W, B = K.W, K.BAND; nc = K.CUFF_N; yc = lambda r: r * h
    ring = lambda n, t, y, ww=w, s0=None: oval(n, ww, t, -(W / 2) * ww if s0 is None else s0) + np.array([0, y, 0])
    cw = w * .93
    k.cast_on(ring(nc, 17, yc(-K.CUFF_R), cw))
    for r in range(K.CUFF_R):
        k.row([(1, 0, dict(part=0, c=c, r=r, col=int(not K.cuff(c, r)), row=r - K.CUFF_R)) for c in range(nc)], ring(nc, 17, yc(r + 1 - K.CUFF_R), cw), cw, h)
    def side(q): return dict(col=(0, 1, 0)[q])
    g = 0; wedge = 0; A = [np.array(a, float) for a in thumb_axis]; held = None; gore_end = GORE0 + GORE_EVERY * ((GORE_N - 1) // 2) + 2
    for r in range(K.ROWS):
        plan = []; d = max(0, r - (K.ROWS - K.TIP) + 1); tip = d > 0
        def panel(kind):
            cols = list(range(d, W - d))
            for c in cols:
                col = int(not (K.back(c, r) if kind == 1 else K.palm(c, r)))
                if kind == 3 and c == GC and (g or wedge):
                    if wedge:                                                                             # above the thumb's hole: a wedge closing by two each round
                        nw = max(wedge - 2, 1); take = [1] * nw
                        if wedge > 1: take[0] += 1 if nw > 1 else 0; take[-1] += 1 if nw > 1 else 2
                        for j in range(nw): plan.append((take[j], 1 if j == 0 and nw > 1 else 0, dict(part=3, c=c, r=r, row=r, col=int(not K.palm(c + j - nw // 2, r)))))
                    else:
                        gn = g + 2 if grow else g
                        for j in range(gn): plan.append((0 if grow and j in (0, gn - 1) else 1, 0, dict(part=4, c=j, r=r, row=r, n=gn, col=int(not K.thumb(j, gn, r)))))
                    continue
                plan.append((1, 0, dict(part=kind, c=c, r=r, row=r, col=col)))
        grow = GORE0 <= r < gore_end - 1 and (r - GORE0) % GORE_EVERY == 0 and g < GORE_N
        if r == GORE0: g = 1; grow = False
        panel(1); nb = len(plan)
        t2 = 2 if tip else 1
        plan += [(t2, 1, dict(part=2, c=0, r=r, row=r, col=0)), (1, 0, dict(part=2, c=1, r=r, row=r, col=1)), (t2, 0, dict(part=2, c=2, r=r, row=r, col=0))]; a = len(plan); panel(3)
        plan += [(t2, 1, dict(part=5, c=0, r=r, row=r, col=0)), (1, 0, dict(part=5, c=1, r=r, row=r, col=1)), (t2, 0, dict(part=5, c=2, r=r, row=r, col=0))]
        # the last cream stitch of the far band takes the first of the back from the other end of the round: roll the round so its takes stay in order
        if tip: k.live = k.live[1:] + k.live[:1]
        n = len(plan); yy = yc(r + 1); half = 14.5 - 6.0 * max(0, (r - 62) / 24.0)
        Pn = ring(n, max(half, 3.5), yy, w, -(W / 2 - d) * w)
        if grow: g += 2
        if g:
            gi = [i for i, p in enumerate(plan) if p[2]['part'] == 4]; eta = np.clip((r + 1 - GORE0) / (gore_end - GORE0), 0, 1); ga = gi[0]; gb = gi[-1] + 1; Ay = np.array(A); T = np.array([np.interp(yy, Ay[:, 1], Ay[:, q]) for q in range(3)])
            for i in range(ga, gb + 1):
                f = (i - ga) / (gb - ga); th = np.pi * f; R = 14.0; ph = np.pi * (-.22 + 1.44 * f); q = np.array([T[0] + R * np.cos(ph), yy, T[2] - R * np.sin(ph)]); Pn[i % n] = Pn[i % n] * (1 - eta) + q * eta if 0 < f < 1 else Pn[i % n]
        k.row(plan, Pn, w, h)
        if wedge: wedge = max(wedge - 2, 1); wedge = 0 if wedge == 1 else wedge
        if g == GORE_N and r == gore_end:                                                              # the gore's stitches wait on a thread; new ones are cast on behind the thumb
            gi = [i for i, p in enumerate(plan) if p[2]['part'] == 4]; held = k.live[gi[0]:gi[-1] + 1]; va, vb = held[0]['tl'], held[-1]['tr']; pa, pb = k.P[va], k.P[vb]
            mids = [k.v(pa + (pb - pa) * j / THUMB_BACK + np.array([0, 0, 5.0 * np.sin(np.pi * j / THUMB_BACK)])) for j in range(1, THUMB_BACK)]; c = [va] + mids + [vb]
            new = [dict(tl=c[j], tr=c[j + 1], sid=-1) for j in range(THUMB_BACK)]
            for j in range(THUMB_BACK): k.e(c[j], c[j + 1], w, 0)
            hole = c; k.live = k.live[:gi[0]] + new + k.live[gi[-1] + 1:]; g = 0; wedge = THUMB_BACK
    k.close((0, yc(K.ROWS) + 1.5, 0))
    # the thumb
    k.live = held + [dict(tl=hole[j + 1], tr=hole[j], sid=-1) for j in range(THUMB_BACK - 1, -1, -1)]; n = len(k.live); n0 = n
    ring0 = np.array([k.P[x['tl']] for x in k.live]); y0 = ring0[:, 1].mean(); Ay = np.array(A); at = lambda y: np.array([np.interp(y, Ay[:, 1], Ay[:, q]) for q in range(3)]) + (0, max(0, y - Ay[-1, 1]), 0)
    # walk up the thumb's own axis, one row at a time
    cens = [at(y0)]; axs = []
    for r in range(THUMB_ROWS + 1):
        y = cens[-1][1]; d_ = at(y + 1) - at(y); d_ /= np.linalg.norm(d_); axs.append(d_); cens.append(cens[-1] + d_ * h)
    for r in range(THUMB_ROWS):
        tip = r >= THUMB_ROWS - THUMB_TIP; plan = []
        nf = sum(1 for x in range(GORE_N)) if not tip else None
        if not tip:
            for j in range(n): plan.append((1, 0, dict(part=6, c=j, r=r, row=100 + r, n=n0, col=int(not K.thumb(j if j < GORE_N else j - GORE_N + 1, GORE_N, r + gore_end + 1)))))
        else:                                                                                              # four fewer each round, at the two sides, a cream line running over them
            a = n // 2 + n % 2; b = n - a
            def half_(m, off):
                q = m - 2; t = [1] * q; t[0] += 1; t[-1] += 1
                return [(t[i], 0 if i == 0 else (1 if i == q - 1 else 0), dict(part=6, c=off + i, r=r, row=100 + r, n=n0, col=0 if i in (0, q - 1) else int(not K.thumb(i + 1, m, r + gore_end + 1)))) for i in range(q)]
            plan = half_(a, 0) + half_(b, a)
        n = len(plan); rr = n * w / (2 * np.pi); ax = axs[r]; cen = cens[r + 1]; out = np.array([0, 0, -1.0]) + ax * ax[2]; out /= np.linalg.norm(out)
        th = 2 * np.pi * (np.arange(n) / n) - np.pi * .5 * (GORE_N / n0) * 2 * .5 - np.pi * .0; th = 2 * np.pi * np.arange(n) / n - np.pi * GORE_N / n0
        # corner 0 is the left end of the gore seen from outside (its outward side faces -Z): outward normal at angle 0 is `out`, angles grow toward the viewer's right = -X side seen from below
        rt = np.cross(ax, out); pts = [cen + rr * (np.cos(t) * out - np.sin(t) * rt * -1.0 * 1.0) for t in th]
        k.row(plan, pts, w, h)
    k.close(cens[-1] + axs[-1] * 1.5)
    return k
