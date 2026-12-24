"""hall_drum.py: the carved stone under a column, unrolled: 1050 mm (half way round, repeats twice) by 420 mm of its outline from the foot (v = 0) over the belly to the top. Grey limestone, dressed with a toothed chisel, a low cloud band and lotus petals cut into the belly, edges rubbed round, moss and mop dirt in the hollows."""
from hallkit import *
from brush import *
p = Page(1050, 420, 4096, 1638, 91); K = p.kx; q = Picture(1050, 420, K, '000000'); h = lambda c: int(255 * c); S = lambda v: f'{h(v):02x}' * 3
# v from the foot: 0-60 foot rings, 70-300 belly, 310-420 neck and top. On the page y = 420 - v
for i in range(-1, 8):      # lotus petals stand round the lower belly
    x = 75 + 150 * i
    for w, a, c in ((74, 100, .55), (60, 86, .85), (44, 69, .62)): P = skia.Path(); P.moveTo(x - w, 314); P.cubicTo(x - w * 1.02, 314 - a * .55, x - w * .42, 314 - a * .80, x, 314 - a); P.cubicTo(x + w * .42, 314 - a * .80, x + w * 1.02, 314 - a * .55, x + w, 314); P.close(); q.fill(P, S(c))
    q.fill(brush([(x + 75, 314), (x + 75, 276), (x + 75, 244)], [2, 24, 1]), S(.5)); [q.line(poly(flow([(x + s * 8, 310), (x + s * 13, 282), (x + s * 5, 260)], 20), False), S(.35), 2.2) for s in (-1, 0, 1)]
for i in range(-1, 5):      # a cloud band round the upper belly
    x = 131 + 262.5 * i
    for s in (-1, 1): a = np.linspace(0, 1, 50); r = 24 * (1 - .86 * a); t = (0 if s > 0 else math.pi) - s * 1.5 * math.tau * a; q.line(poly(np.c_[x + s * 30 + r * np.cos(t), 187 + r * np.sin(t)], False), S(.9), 6.5)
    q.fill(brush([(x + 53, 180), (x + 95, 170), (x + 131, 188), (x + 168, 204), (x + 209, 194)], [7, 13, 15, 13, 7]), S(.85)); q.fill(circle(x, 176, 8), S(.95)); q.fill(brush([(x, 190), (x, 200), (x, 210)], [10, 8, 1]), S(.8))
[q.wash(circle(58.333 * i, v, 12.5), [(0, S(1.), 1), (.55, S(.93), 1), (1, S(.30), 1)], (58.333 * i, v), 12.5, True) for i in range(-1, 20) for v in (145, 330)]
m = q.S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[:p.H, :p.W, 0].astype(F4) / 255.; m = p.blur(m, .9); z = 3.4 * m; y = p.Y; [z.__iadd__(2.4 * np.exp(-((y - a) / 3.2) ** 2)) for a in (118, 336)]
tool = p.f(3.2, 46) * .5 + p.f(1.2, 20) * .35; pit = np.clip(-p.f(1.5) - 1.9, 0, 1.2); st = take('worn_rock_natural_01', 'diff', p.X, p.Y, False, (300, 200), .45); st = st / st.mean((0, 1)); nick = np.clip(p.f(14) + .6 * p.f(5) - 2.3, 0, 1) * sm(.3, 1.2, np.abs(z - p.blur(z, 4))); z = z + .22 * tool + .5 * p.f(60) + .25 * p.f(18) - .55 * pit - 1.6 * nick; z = np.maximum(z, p.blur(z, 1.4) - .25)
vein = np.clip(1 - np.abs(p.f(120, 90)) / .05, 0, 1) * sm(0, 1, p.f(200)); c = lin('aaa498') * (st.mean(-1, keepdims=True) ** .8) * (1 + .07 * p.f(9) + .05 * p.f(70) + .05 * p.f(1.0))[..., None]; c = mix(c, lin('c5beb0'), vein * .5); rub = sm(.4, 1.6, (z - p.blur(z, 5)) / .8); c = mix(c, c * 1.25 + .01, rub * .5); c = mix(c, c * .6, np.clip(pit * .6, 0, .6))
o = p.occ(z * 1.2); low = sm(120, 420, y) ** 2; wet = np.clip(.4 * low + .25 * p.f(110) * low, 0, 1); dirt = np.clip(1.5 * o + .35 * low + .12 * np.clip(p.f(50), 0, 2), 0, .9); c = mix(c, lin('2b251c'), dirt * .62); c = mix(c, lin('46512c') * (1 + .2 * p.f(4))[..., None], np.clip(1.6 * o * sm(.1, 1.3, p.f(90) + .8 * low) + .35 * low * sm(.6, 1.6, p.f(40)), 0, .75)); p.save('hdrum', c, np.clip(.62 + .05 * p.f(9) - .16 * rub + .22 * dirt, .3, .95), np.zeros_like(z), z)
