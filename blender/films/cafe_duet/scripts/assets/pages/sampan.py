"""sampan.py: the wood of the old lake sampan, four planks 2400 x 300 mm: tung oil worn off and greyed by sun and water, raised grain, drying cracks, nail holes stopped with lime putty and the black the iron bleeds into the wood.
Row 0 and 1: hull planks (nails along both seams), row 2: deck boards worn by feet, row 3: rails and beams, dark and smooth from hands and rope.      python3 sampan.py <out>"""
import sys, os
A = sys.argv[:]; sys.argv = [A[0], A[1], 'nothing']
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pages.py'), encoding='utf-8').read().rsplit("T0 = time.time()", 1)[0]; exec(compile(src, 'pages.py', 'exec')); T0 = time.time()
def sampan(W=4096):
    p = Page(2400, 1200, W, 23); b = (p.Y // 300).astype(int); v = p.Y % 300; d = np.minimum(v, 300 - v); hull = b < 2; deck = b == 2; beam = b == 3; l = np.ones_like(p.X); wd = np.zeros_like(p.X); hue = np.ones((p.H, p.W, 3), np.float32)
    for k in range(4):
        q = b == k; n, a0, a1, tn = (('old_planks_02', 912, 1194, True), ('old_planks_02', 325, 622, True), ('dark_wooden_planks', 545, 752, False), ('old_planks_02', 622, 912, True))[k]; o = p.r.uniform(0, 2000); U = (p.X + o)[q]; Vv = a0 + 9 + v[q] / 300 * (a1 - a0 - 18)      # one real old plank of the scan for each of ours, true to its width
        c = take(n, 'diff', Vv, U) if tn else take(n, 'diff', U, Vv); m = c.mean(-1); l[q] = (m / m.mean()) ** 1.7; hue[q] = np.clip(c / m[:, None] / (c.mean(0) / m.mean()), .7, 1.4); t = take(n, 'disp', Vv, U) if tn else take(n, 'disp', U, Vv); wd[q] = np.clip((t - t.mean()) / t.std(), -3, 3)
    g = p.f(38, .8); long = p.f(520, 5); band = p.f(900, 26); oil = sm(-1.5, 1.9, .75 * p.f(420, 60) + .45 * p.f(60, 14) - .30 * wd + np.select([b == 0, b == 1, deck, beam], [-.45, .15, -.8, .5])); grey = np.where(deck, .95, np.where(beam, .55, .85)) * sm(-2.4, 1.6, p.f(380, 40) + .5 * g + .3 * p.f(60, 10))
    warm = np.where(beam[..., None], lin('5a3a22'), lin('6f4c2d')); weath = np.where(deck[..., None], lin('948a7b'), lin('837769')); col = mix(np.broadcast_to(lin('6b543f'), hue.shape) * hue, weath, np.clip(grey, 0, 1)); col = mix(col, warm * hue, oil * .75); col = col * (l * (1 + .16 * long + .12 * g + .10 * band))[..., None]
    check = np.clip((-p.f(260, 1.3) - 2.0) * 2, 0, 1) * sm(-.3, .9, p.f(300)); col = mix(col, col * .16, check); putty = np.zeros_like(p.X); ring = np.zeros_like(p.X); bleed = np.zeros_like(p.X); sunk = np.zeros_like(p.X)
    def nail(x, y, a, c_, run):
        nonlocal putty, ring, bleed, sunk
        s0, s1 = int(max((y - 40) * p.k, 0)), int(min((y + 150) * p.k, p.H)); t0, t1 = int(max((x - 60) * p.k, 0)), int(min((x + 60) * p.k, p.W)); X, Y = p.X[s0:s1, t0:t1] - x, p.Y[s0:s1, t0:t1] - y; q = np.hypot(X / a, Y / c_) * (1 + .12 * np.sin(3 * np.arctan2(Y, X) + x)); same = (p.Y[s0:s1, t0:t1] // 300) == (y // 300); putty[s0:s1, t0:t1] = np.maximum(putty[s0:s1, t0:t1], sm(1.05, .88, q) * same); ring[s0:s1, t0:t1] = np.maximum(ring[s0:s1, t0:t1], np.exp(-((q - 1.08) / .10) ** 2) * same); bleed[s0:s1, t0:t1] = np.maximum(bleed[s0:s1, t0:t1], same * run * (np.exp(-(X / 30) ** 2 - (Y / 9) ** 2) + np.exp(-(X / (6 + .05 * np.abs(Y))) ** 2) * (Y > 0) * np.exp(-Y / 55.)))
    for k in range(4):
        if k < 2:
            for y in (24, 274):
                x = p.r.uniform(20, 120)
                while x < 2360: nail(x, 300 * k + y + p.r.normal(0, 4), p.r.uniform(6, 10.5), p.r.uniform(4.5, 7), p.r.uniform(.3, 1.)); x += p.r.uniform(95, 215)
        else:
            for x in (70, 1180, 1300, 2340) if k == 2 else (400, 1500):
                for y in ((60, 235) if k == 2 else (150,)): nail(x + p.r.normal(0, 9), 300 * k + y + p.r.normal(0, 8), p.r.uniform(6, 8), p.r.uniform(6, 8), .7)
    lost = (p.f(60) > .35) & hull; pt = putty * np.where(lost, .15, 1.) * np.where(hull, 1., .25); hole = putty * np.where(lost | ~hull, 1., 0.); col = mix(col, col * [.30, .29, .34], np.clip(bleed * .8, 0, .9)); col = mix(col, lin('a09582') * (1 + .10 * p.f(3))[..., None], pt * .62 * np.clip(.7 + .25 * p.f(4), .2, 1)); col = mix(col, np.array([.022, .015, .012]), np.clip(hole * .85 + ring * .5, 0, 1))
    walk = np.where(deck, np.clip(.5 + .5 * p.f(500, 90), 0, 1) * np.exp(-((v - 150) / 95.) ** 2), 0); hand = np.where(beam, .6 + .2 * p.f(200), 0.); caulk = np.where(hull, np.exp(-(d / 3.2) ** 4) * sm(-1.1, .1, p.f(120, 30)), 0); col = mix(col, lin('a39a88') * (1 + .12 * p.f(5))[..., None], caulk * .62); spots = np.clip(p.f(5) - 2.35, 0, 1) * hull * sm(0, 1, p.f(150)); col = mix(col, lin('8f957c'), np.clip(spots * 1.6, 0, .8))
    z = .24 * wd + .13 * g * (1 - .5 * walk) - 1.1 * check - 2.6 * np.exp(-d / 2.4) - .9 * np.exp(-d / 12) + .5 * p.f(700, 160) + .35 * pt - 1.6 * hole * (1 - pt) - .3 * ring + 1.2 * caulk; o = p.occ(z); dirt = np.clip(1.4 * o + .5 * np.exp(-d / 5) * (1 - caulk) + .12 * np.clip(p.f(90), 0, 2), 0, .9); col = mix(col, lin('1d1712'), dirt * .62); col *= (1 + .10 * walk + .04 * p.f(260))[..., None]
    p.save('sampan', col, np.clip(.70 - .20 * oil * (1 - grey * .5) - .16 * walk - .20 * hand + .06 * wd * .5 + .05 * p.f(60) + .2 * dirt, .28, .95), np.zeros_like(z), z)
sampan(int(A[2]) if len(A) > 2 else 4096)
