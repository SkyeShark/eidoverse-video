"""ground, sea and the writing place -> parts/ground.blend: one surface from the dunes to the horizon (`shore`), the point (`point_land`), the fine sand of the writing place (`sand_word`)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ground as G
CC = lambda n, k: img('cc0/%s_%s.jpg' % (n, k), 'sRGB' if k == 'diff' else 'Non-Color')
# ---------------------------------------------------------------- shared shader groups
def sky_group():
    """SHORE Sky: two photographed skies, a clouded one turned to night and a low sun behind thin cloud; the haze of the look lies over the lowest degrees. The world shows it, the haze in front of far things takes its colour from it"""
    N, I, out = group('SHORE Sky', [('Dir', 'v')], [('Color', 'c')]); x, y, z = N.sep(I['Dir'])
    def env(fn, turn):
        c, s = math.cos(turn), math.sin(turn); n = N.node('ShaderNodeTexEnvironment'); n.image = bpy.data.images.load(os.path.join(TEX, 'cc0', fn + '.hdr'), check_existing=True); N.put(n.inputs[0], N.xyz(x * c - y * s, x * s + y * c, N.mx(z, .006))); return E(N, n.outputs[0], True)
    a = env('overcast_soil_puresky', -1.272); l = N.lum(a) / 1.35; nt = N.mix((.0052, .0083, .0142), (.030, .040, .055), N.sat(l * .62)) * (N.m('POWER', N.mx(l, .001), 1.5) * .72 + .16); nt = nt + N.xyz(.0085, .0125, .0185) * N.exp(N.mx(z, 0.0) * -11.0)
    b = env('belfast_sunset_puresky', -1.422); L = N.lum(b); b = N.mix(N.xyz(L, L, L), b, N.prm('sh_dsat')); b = b / (1.0 + N.lum(b) * .10); f = N.exp(N.mx(z, 0.0) * -7.0) * N.prm('sh_mistsky'); out('Color', N.mix(nt * N.prm('sh_night') + b * N.prmv('sh_dtint') * N.prm('sh_day'), N.prmv('sh_hz'), N.sat(f)))
def air_group():
    """SHORE Air: the haze in front of a thing, by its distance, as bright as the sky low down behind it; and the breath that lies on the cold water, a man's height deep (sh_low)"""
    sky_group(); N, I, out = group('SHORE Air', [('Shader', 's'), ('Amount', 'f', 1.0)], [('Shader', 's')]); D = E(N, N.node('ShaderNodeCameraData').outputs['View Distance']); vx, vy, vz = N.sep(E(N, N.node('ShaderNodeNewGeometry').outputs['Incoming'], True) * -1.0); sky = E(N, N.grp('SHORE Sky', Dir=N.norm(N.xyz(vx, vy, N.mn(N.mx(vz, 0.0), .010) + .012))).outputs[0], True)
    pz = N.sep(E(N, N.node('ShaderNodeNewGeometry').outputs['Position'], True))[2]; h1 = N.mx(pz - G.STILL, 0.0); h2 = N.mx(pz - vz * D - G.STILL, 0.0); ex = lambda h: N.exp(h * (-1.0 / 1.15)); low = (ex(h1) + ex((h1 + h2) * .5) * 4.0 + ex(h2)) / 6.0 * N.mx(D - 9.0, 0.0) * N.prm('sh_low') * N.ss(3.0, 14.0, N.sep(E(N, N.node('ShaderNodeNewGeometry').outputs['Position'], True))[1], .25, 1.0)
    f = 1.0 - N.exp((D / N.prm('sh_hzl') + low) * I['Amount'] * -1.0); em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], sky); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.sat(f)); N.put(mx.inputs[1], I['Shader']); N.t.links.new(em.outputs[0], mx.inputs[2])
    go = [n for n in N.t.nodes if n.type == 'GROUP_OUTPUT'][0]; N.t.links.new(mx.outputs[0], go.inputs[0])
def finish(N, o, sh, air=1.0):
    q = N.grp('SHORE Air', Amount=air); N.t.links.new(sh, q.inputs[0]); N.t.links.new(q.outputs[0], o.inputs['Surface'])
def flat(N, name, P2, size, rot=0.0, off=(0, 0), rough=True):
    """a photographed ground laid flat over x y, `size` metres wide, turned by rot: colour, tilt of its surface (x y), roughness"""
    c, s = math.cos(rot), math.sin(rot); x, y, _ = N.sep(P2); u = (x * c + y * s) / size + off[0]; v = (y * c - x * s) / size + off[1]; uv = N.xyz(u, v, 0.0)
    d = N.tex(CC(name, 'diff'), uv, ext='REPEAT'); nx, ny, _ = N.sep(N.tex(CC(name, 'nor'), uv, ext='REPEAT')); nx = nx * 2.0 - 1.0; ny = ny * 2.0 - 1.0; t = N.xyz(nx * c - ny * s, nx * s + ny * c, 0.0)
    return d, t, (N.sep(N.tex(CC(name, 'rough'), uv, ext='REPEAT'))[0] if rough else None)
def ground_material(word=False):
    m, N, o = material('shore_sand_word' if word else 'shore_ground'); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); Ng = E(N, g.outputs['Normal'], True); V = E(N, g.outputs['Incoming'], True); D = E(N, N.node('ShaderNodeCameraData').outputs['View Distance'])
    x, y, z = N.sep(P); P2 = N.xyz(x, y, 0.0); u = N.attr('u'); near = N.ss(60.0, 14.0, D); n1 = N.noise(P2, .55, 3.0, .55); n2 = N.noise(P2, .13, 3.0, .55); blot = N.ss(.42, .58, n1)
    # sand: one photograph twice, turned and shifted, mixed in blots; a big one over it so that no place looks like the next
    a, ta, ra = flat(N, 'damp_beach_sand', P2, 2.0); b, tb, rb = flat(N, 'damp_beach_sand', P2, 2.37, 2.2, (.37, .61)); big, tbig, _ = flat(N, 'aerial_beach_02', P2, 23.0, .5, (.2, .1), False)
    sand = N.mix(a, b, blot); tilt = N.mix(ta, tb, blot); rs = N.mix(ra, rb, blot); L = N.lum(sand); sand = N.mix(N.xyz(L, L, L), sand, .30); sand = sand * (N.lum(big) / .22 * .55 + .45) * (1.31, 1.36, 1.42)
    if True: c3, t3, _ = flat(N, 'coast_sand_01', P2, 5.0, 1.1, (.1, .8), False); inh = N.ss(.02, -.02, N.mx(N.m('ABSOLUTE', x) - G.HOUSE[0], N.m('ABSOLUTE', y) - G.HOUSE[1])); deb = N.ss(.54, .66, N.noise(P2, .8, 3.0, .6)) * N.ss(12.4, 11.0, u) * (1.0 - inh); sand = N.mix(sand, c3 * 1.1, deb * .6); tilt = N.mix(tilt, t3, deb * .8)
    grain = N.noise(P, 900.0, 1.0, .5) * N.ss(3.2, .5, D)
    if not word:                                                                             # where the house stood: dust between the joists, the lines of the floor boards, four dark squares under the corner posts, two under its middle
        by = y / .148 + (n1 - .5) * .22 + (N.noise(P2, .35, 2.0, .5) - .5) * .5; ln = N.ss(.38, .49, N.m('ABSOLUTE', N.m('FRACT', by) - .5)) * N.ss(.40, .60, N.noise(P2 * (.5, 1.6, 1.0), 1.4, 4.0, .65)); bt = N.white(N.xyz(N.m('FLOOR', by), N.m('FLOOR', x / 2.4 + N.m('FLOOR', by) * .37), 3.0))[0]; jo = N.ss(.36, .44, N.m('ABSOLUTE', N.m('FRACT', x / .92 + .5) - .5)) * 1.0; sq = 0.0
        for px in (-2.52, 0.0, 2.52): ax = N.m('ABSOLUTE', x - px); ay = N.m('ABSOLUTE', N.m('ABSOLUTE', y) - 1.92); sq = N.mx(sq, N.ss(.135, .115, N.mx(ax, ay) + (N.noise(P2, 24.0, 3.0, .6) - .5) * .030))
        dust = N.lum(sand); old = N.xyz(1.0, .97, .92) * (dust * .85 + .045) * (bt * .22 + .86); old = old * N.mix(1.0, .74, ln) * N.mix(1.0, .88, jo * N.ss(.40, .60, N.noise(P2, .9, 4.0, .65))) * (N.noise(P2, .7, 5.0, .68) * 1.1 + .45); old = N.mix(old, (.050, .044, .038), sq * .88); sand = N.mix(sand, old, inh)
    wetA = N.attr('wet'); damp = N.ss(11.1, 12.5, u + (n1 - .5) * 1.4); wet = N.mx(wetA, (damp * .60 + N.ss(12.85, 13.75, u + (n1 - .5) * .7 + (N.noise(P2, 3.1, 4.0, .6) - .5) * .35) * .36) * (1.0 - N.prm('sh_dry') * N.ss(15.2, 13.5, u + (n1 - .5) * 1.1 + (N.noise(P2, 2.3, 4.0, .6) - .5) * .6)))
    if word: gz = N.attr('gz'); gw = N.attr('gw'); dug = N.ss(-.0015, -.0095, gz); heap = N.ss(.0007, .0040, gz); wet = N.sat(wet + dug * .42 - heap * .42 + gw * .30)
    dry = N.mix(sand * 2.5, sand * 1.95, N.ss(.35, .65, n2)); wetc = sand * N.mix(N.mix((1.45, 1.42, 1.38), (1.02, .99, .96), N.ss(.2, .7, wet)), (.74, .74, .75), N.ss(.7, 1.0, wet)); col = N.mix(dry, wetc, N.ss(.0, .35, wet)); rsand = N.mix(N.mix(.82, .60, rs), .075, N.ss(.40, .92, wet)); ts = tilt * N.mix(1.0, .22, N.ss(.55, 1.0, wet)) + (N.noise(P2, 11.0, 4.0, .62, color=True) - (.5, .5, .5)) * (1.0, 1.0, 0.0) * N.mix(.16, .05, N.ss(.6, 1.0, wet)) * N.ss(24.0, 4.0, D)
    if word: col = col * N.mix(N.mix(1.0, .42, dug), 1.06, heap); rsand = N.mix(rsand, .16, dug * .45 + gw * .45); rsand = N.mix(rsand, .10, N.attr('gp') * .55); ts = ts * (1.0 + heap * .9 - gw * .5) + (N.noise(P, 320.0, 2.0, .6, color=True) - (.5, .5, .5)) * (heap * .9 + dug * .35)
    ts = ts + (N.noise(P, 700.0, 1.0, .6, color=True) - (.5, .5, .5)) * (N.ss(2.6, .5, D) * .30)
    ts = ts + ((N.noise(P2 * (.55, 1.5, 1.0), 6.0, 2.0, .45, color=True) - (.5, .5, .5)) * .20 + (N.noise(P2, 2.1, 2.0, .5, color=True) - (.5, .5, .5)) * .10) * (1.0, 1.0, 0.0) * N.ss(1.0, .75, wet) * N.ss(10.6, 11.6, u) * N.ss(30.0, 6.0, D)
    if not word: ts = ts + N.xyz(0.0, (N.m('FRACT', by) - .5) * ln * .40, 0.0) * inh
    # snow
    s1, tn1, rn1 = flat(N, 'snow_02', P2, 2.0, .4); s2, tn2, _ = flat(N, 'snow_02', P2, 3.1, 1.9, (.3, .5), False); sa, tsa, _ = flat(N, 'snow_field_aerial', P2, 46.0, .9, (0, 0), False)
    snow = N.attr('snow'); edge = (N.noise(P2, 6.0, 4.0, .62) - .5) * .034 + (N.noise(P2, 1.1, 3.0, .6) - .5) * .020; cov = N.ss(-.0045, .0095, snow + edge * N.ss(.10, .03, snow)); cov = cov * N.ss(-.25, .35, N.sep(Ng)[2])
    sc_ = N.mix(N.lum(s1), N.lum(s2), blot); snc = N.xyz(.80, .845, .90) * (sc_ / .72 * .30 + .74); snc = N.mix(snc, col * (.9, .95, 1.0) + (.22, .24, .27), N.ss(.022, .004, snow) * .55); tn = (N.mix(tn1, tn2, blot) * .75 + (N.noise(P2, 3.1, 4.0, .6, color=True) - (.5, .5, .5)) * .5 * N.ss(70.0, 8.0, D))
    col = N.mix(col, snc, cov); rough = N.mix(rsand, .62, cov); tl = N.mix(ts * .85, tn, cov)
    if not word:
        rk = N.ss(.25, .9, N.attr('rock') + (n1 - .5) * .8); rc = N.tex(CC('dark_rock_02', 'diff'), P * .16, ext='REPEAT', proj='BOX'); rc2 = N.tex(CC('rock_boulder_dry', 'diff'), P * .23, ext='REPEAT', proj='BOX'); rl = N.lum(rc2); rc = N.mix(rc * 1.5, N.xyz(rl, rl, rl) * (.52, .50, .47), N.ss(.4, .6, N.noise(P, .16, 4.0, .6))); rc = N.mix(rc * (.45, .46, .45), rc, N.ss(-.6, 1.2, z + (n1 - .5) * 2.0)); rcov = N.ss(.35, .75, N.sep(Ng)[2] + (N.noise(P, .9, 4.0, .65) - .5) * .9) * N.ss(.4, 2.4, z); col = N.mix(col, N.mix(rc, (.74, .79, .86), rcov), rk); rough = N.mix(rough, N.mix(N.mix(.35, .85, N.ss(-.6, 1.2, z)), .62, rcov), rk); tl = N.mix(tl, (N.noise(P, 1.1, 6.0, .68, color=True) - (.5, .5, .5)) * 2.0, rk)
    # water: the same surface, seen as sand under a skin of it, then as sea
    if not word:
        still = N.attr('still'); dep = N.attr('depth') + still * (n1 - .5 + (N.noise(P2, 7.0, 3.0, .6) - .5) * .6) * .010; foam = N.attr('foam'); front = N.attr('front'); wA = N.attr('wa'); t = N.attr('sea_t'); far = N.ss(60.0, 220.0, D)
        w = N.ss(.0004, .005, dep); k = N.exp(dep * N.mix(-1.6, -11.0, still)); body = N.prmv('sh_sea'); wc = N.mix(body, wetc * (.60, .70, .70), k * N.ss(2.0, .0, dep)); col = N.mix(col, wc, w)
        q = P2 * (1.0, 1.0, 0.0); wind = N.xyz(x * .55 + t * .22, y * 1.0 - t * .30, t * .35); wind2 = N.xyz(x * .9 - t * .35 + 7.0, y * 1.5 - t * .42, t * .5)
        r1 = N.noise(wind, 1.15, 4.0, .60, color=True) - (.5, .5, .5); r2 = N.noise(wind2, 5.5, 3.0, .60, color=True) - (.5, .5, .5); r3 = N.noise(N.xyz(x * .03 + t * .02, y * .10 - t * .05, t * .06), 1.0, 4.0, .6, color=True) - (.5, .5, .5)
        lg = N.m('LOGARITHM', N.mx(D, 1.0), math.e); fw = N.noise(N.xyz(x / N.mx(D, 1.0) * 34.0 + t * .05, lg * 17.0 + t * .10, t * .22), 1.0, 5.0, .66, color=True) - (.5, .5, .5); r3 = r3 * .4 + fw * 1.25; rip = r1 * (N.ss(.0, .7, dep) * .62 + .02) + r2 * (N.ss(.0, .25, dep) * .30 + .03) * N.ss(120.0, 25.0, D) + r3 * far * .5; rip = rip * (1.0, 1.0, 0.0)
        # the pool behind the bar: a mirror that breathes a little; here and there a breath of wind on it
        cat = N.ss(.60, .82, N.noise(N.xyz(x * .06 + t * .012, y * .15, t * .02), 1.0, 2.0, .5)); calm_ = (N.noise(N.xyz(x * .30 + t * .05, y * .75 - t * .04, t * .05), 1.0, 2.0, .5, color=True) - (.5, .5, .5)) * .011 + (N.noise(N.xyz(x * 2.2 + t * .25, y * 5.0 - t * .20, t * .35), 1.0, 3.0, .55, color=True) - (.5, .5, .5)) * (cat * .045 + .005) * N.ss(70.0, 10.0, D)
        rip = N.mix(rip, calm_ * (1.0, 1.0, 0.0), still); tl = N.mix(tl, rip, w); rough = N.mix(rough, N.mix(N.mix(.045, .33, far), .012, still), w)
        # foam: a net that thins out as the foam dies, carried by the water
        def lace(off):
            c = P2 - off; c = c + (N.noise(c, 2.2, 3.0, .6, color=True) - (.5, .5, .5)) * .34; c = c * (1.0, .62, 1.0); big_ = N.ss(.40, .62, N.noise(c, .55, 2.0, .5)); v0 = N.vor(c, 1.9, '2D', 'DISTANCE_TO_EDGE'); v1 = N.vor(c, 5.2, '2D', 'DISTANCE_TO_EDGE'); v2 = N.vor(c, 14.0, '2D', 'DISTANCE_TO_EDGE'); e0 = N.ss(.16, .0, E(N, v0.outputs['Distance'])); e1 = N.ss(.24, .0, E(N, v1.outputs['Distance'])); e2 = N.ss(.30, .0, E(N, v2.outputs['Distance'])); return N.mix(e1 * .62 + e2 * .38, e0 * .70 + e1 * .20 + e2 * .14, big_) * (N.noise(c, 1.3, 2.0, .5) * .7 + .62)
        oA = N.attr('offa', vec=True); oB = N.attr('offb', vec=True); la = N.mix(lace(oB), lace(oA), wA); tear = N.mix(N.noise((P2 - oB) * (.55, 1.0, 1.0), .75, 5.0, .62), N.noise((P2 - oA) * (.55, 1.0, 1.0), .75, 5.0, .62), wA); foam = N.sat(foam * N.ss(.40, .64, tear, .0, 1.9)); f = N.sat(foam); rim = N.ss(.0003, .003, dep) * N.ss(.030, .008, dep) * N.ss(24.0, 25.0, u) * N.ss(.40, .62, N.noise(P2 - oA, 5.0, 4.0, .7)); f = N.mx(f, rim * .62); foam = N.mx(foam, rim * .5); thr = 1.02 - f * 1.12; fm = N.ss(thr - .10, thr + .14, la + (N.noise(P2, 1.9, 4.0, .65) - .5) * .30) * N.ss(.02, .12, foam); boil = N.noise(N.xyz(x * 2.6, y * 4.4 - t * .9, t * 1.8), 1.0, 5.0, .66); fm = N.mx(fm * N.mix(1.0, N.ss(.34, .52, boil), N.ss(.25, .7, front)), N.sat(front * 1.25) * N.ss(.34, .50, boil) * N.ss(.18, .55, N.noise(P2 - N.attr('offa', vec=True), 7.0, 4.0, .7) + front * .35)); farf = N.ss(70.0, 160.0, D); fm = N.mix(fm, N.sat(foam * .7 + front * .6), farf)
        col = N.mix(col, N.xyz(.80, .83, .85) * (N.noise(P2, 30.0, 3.0, .7) * .5 + .68), fm); rough = N.mix(rough, .66, fm); tl = tl + (N.noise(P2 - N.attr('offa', vec=True), 26.0, 3.0, .65, color=True) - (.5, .5, .5)) * (1.0, 1.0, 0.0) * fm * .9 * N.ss(40.0, 5.0, D) + (N.noise(N.xyz(x * 5.0, y * 7.0 - t * 1.2, t * 2.2), 1.0, 4.0, .65, color=True) - (.5, .5, .5)) * (1.0, 1.0, 0.0) * (N.ss(.12, .6, front) * 1.5 * N.ss(110.0, 25.0, D))
    nn = N.norm(Ng + tl * N.ss(260.0, 40.0, D, .45, 1.0)); bs = N.node('ShaderNodeBsdfPrincipled'); N.put(bs.inputs['Base Color'], col); N.put(bs.inputs['Roughness'], rough); N.put(bs.inputs['Normal'], nn); N.put(bs.inputs['IOR'], 1.35 if word else N.mix(1.35, 1.92, still * w)); N.put(bs.inputs['Specular IOR Level'], N.mix(N.mix(.45, .85, N.ss(.55, .95, wet)), .30, cov) if word else N.mix(N.mix(N.mix(.45, .85, N.ss(.55, .95, wet)), .30, cov), .5, w))
    finish(N, o, bs.outputs[0]); m.displacement_method = 'BUMP'; return m
# ---------------------------------------------------------------- meshes
def quads(nx, ny): i = np.arange(nx - 1)[None, :] + np.arange(ny - 1)[:, None] * nx; return np.stack([i, i + 1, i + nx + 1, i + nx], -1).reshape(-1, 4)
def round_places(col, mat):
    """seven round places, 4 m across: snow gone, sand pressed flat with faint rings in it, a low rim of what was pushed out"""
    r = np.concatenate([[.0004], np.arange(0.03, 1.80, .045), np.arange(1.80, 2.36, .0125), np.arange(2.37, 3.02, .05)]); k = 420; a = np.arange(k) / k * 2 * np.pi; R_, A = np.meshgrid(r, a, indexing='ij')
    for i, (cx, cy) in enumerate(G.ROUND):
        X = cx + R_ * np.cos(A); Y = cy + R_ * np.sin(A); top, s = G.snowed(X, Y); top, s = top.reshape(X.shape), s.reshape(X.shape); bare = G.land(X, Y); mid = float(G.land(cx, cy)); lx, ly = np.cos(A), np.sin(A); wob = .022 * G.noise(lx * 5 + i * 9, ly * 5, 901, ) + .010 * G.noise(lx * 19 + i * 5, ly * 19, 902); e = R_ - G.RR - wob; crum = .5 + .5 * G.fbm(X / .055, Y / .055, 905, 3); lump = G.fbm(X / .21, Y / .21, 907, 3)
        floor = bare * .55 + (mid + (X - cx) * float(G.land(cx + 1, cy) - G.land(cx - 1, cy)) / 2 + (Y - cy) * float(G.land(cx, cy + 1) - G.land(cx, cy - 1)) / 2) * .45 - .030 + .0028 * np.sin((R_ + .016 * G.fbm(X / .5, Y / .5, 903, 2)) * 2 * np.pi / .145) * G.ss(.10, .3, R_) * G.ss(-.35, .25, G.fbm(X / .8, Y / .8, 911, 2)) + .0025 * G.fbm(X / .12, Y / .12, 909, 3); have = np.maximum(s, 0); rim = (.022 + .17 * np.minimum(have, .22)) * (np.exp(-((e - .085 - .03 * lump) / .080) ** 2) * np.clip(.75 + 2.1 * lump, .08, 2.2) + .45 * np.exp(-((e - .20) / .16) ** 2) * (.7 + 1.2 * lump)) + .016 * np.clip(crum - .45, 0, 1) * np.exp(-((e - .06) / .11) ** 2)
        up = G.ss(-.055, .035, e); Z = floor + (top + rim - floor) * up - .022 * G.ss(2.62, 3.0, R_); sn = np.where(e < -.012, -.03, np.maximum(s, np.where(have > .012, rim * .8, -.03))); f = np.arange(len(r) - 1)[:, None] * k; j = np.arange(k)[None]; F = np.stack([f + j, f + (j + 1) % k, f + k + (j + 1) % k, f + k + j], -1).reshape(-1, 4)
        ob = mesh_np('round_place_%d' % i, np.stack([X, Y, Z], -1).reshape(-1, 3), F[:, ::-1], dict(snow=sn.ravel(), u=(Y - G.coast(X)).ravel()), mat=mat, col=col); n_ = np.empty(len(ob.data.polygons) * 3); ob.data.polygons.foreach_get('normal', n_); ob.data.flip_normals() if n_.reshape(-1, 3)[:, 2].mean() < 0 else None
    print('BUILT round places', len(G.ROUND), 'x', X.size)
def build():
    sc = reset(); air_group(); mg = ground_material(); mw = ground_material(True); col = collection('ground'); cw = collection('word'); h = G.HOUSE; p = G.PATCH
    x, y = G.land_grid(); X, Y = np.meshgrid(x, y); U = Y - G.coast(X); Z = G.land(X, Y); s = G.drift(X, Y); s = G.tread(X, Y, s); lie = np.logaddexp(0, s / .006) * .006 * (s > -.04); Z = Z + lie
    far = G.ss(58, 66, X) * G.ss(17.5, 13, U) * G.ss(299, 290, X); Z = Z - 3.0 * far; Zt = Z.copy()                                        # there the point's own mesh lies
    ins = (X > p[0] + .03) & (X < p[0] + p[2] - .03) & (Y > p[1] + .03) & (Y < p[1] + p[3] - .03); in2 = (X > p[0] + .08) & (X < p[0] + p[2] - .08) & (Y > p[1] + .08) & (Y < p[1] + p[3] - .08); Z = np.where(in2, Z - .035, np.where(ins, Z - .0016, Z)); s = np.where((G.dhouse(X, Y) < 1e-6) & (np.minimum(h[0] - np.abs(X), h[1] - np.abs(Y)) < .006), .03, s)      # under the writing place
    V = np.stack([X, Y, Z], -1); j = int(np.argmin(np.abs(y - 13.60))); n = len(x)                                  # two pieces that meet at y = 13.6: the land lies still, the shore and the sea move
    Vt = np.stack([X, Y, Zt], -1); assert abs(y[j] - 13.60) < 1e-6; d1 = np.gradient(Vt, axis=1); d2 = np.gradient(Vt, axis=0); nn = np.cross(d1, d2); nn /= np.linalg.norm(nn, axis=-1)[..., None]
    e = j + 3; Vl = V[:e + 1].copy(); Vl[j + 1:, :, 2] -= .005                                              # it goes on a hand's breadth under the moving piece
    F = quads(n, e + 1); inn = (G.round_at(X[:e + 1], Y[:e + 1]) < .74).ravel()[F].all(1); cr = collection('round_things')
    for name, f, c_ in (('land', F[~inn], col), ('land_plugs', F[inn], cr)):                                 # the plugs lie where the tower will have stood; shore.footprints takes them out
        un, inv = np.unique(f, return_inverse=True); ob = mesh_np(name, Vl.reshape(-1, 3)[un], inv.reshape(-1, 4), dict(snow=s[:e + 1].ravel()[un], u=U[:e + 1].ravel()[un]), mat=mg, col=c_); ob.data.normals_split_custom_set_from_vertices(nn[:e + 1].reshape(-1, 3)[un].astype(np.float32)); print('BUILT', name, len(un), 'vertices')
    round_places(collection('round_places'), mg)
    # the shore: fine where the pool ends and where the waves break, coarse in the still water between
    x = G.lines(-34, 36, .14, 1.055, -13000, 1.055, 13000); y = np.concatenate([np.arange(13.6, 17.6, .09), np.arange(17.8, 23.0, .45), np.arange(23.2, 25.95, .12), G.lines(26.0, 41.0, .09, 1.0, 26.0, 1.05, 14000)]); X, Y = np.meshgrid(x, y); U = Y - G.coast(X); Z = G.land(X, Y); s = G.drift(X, Y); Z = Z + np.logaddexp(0, s / .006) * .006 * (s > -.04) - 3.0 * G.ss(58, 66, X) * G.ss(17.5, 13, U) * G.ss(299, 290, X)
    # how long the swell still has to go to the edge of the simulated water, and how high it is out there
    ug = np.concatenate([np.linspace(G.SIM[1], 400, 400), np.linspace(410, 15000, 300)]); dep = np.maximum(G.SEA - G.profile(ug), 1.0); c = np.minimum(np.sqrt(9.81 * dep), 12.5); tt = np.concatenate([[0], np.cumsum(np.diff(ug) / (.5 * (c[1:] + c[:-1])))]); T = np.interp(U, ug, tt); A = np.interp(U, ug, np.maximum((dep[0] / dep) ** .25, .72)) * G.ss(330, 150, np.maximum(U, np.abs(X) * .9))
    ob = mesh_np('shore', np.stack([X, Y, Z], -1).reshape(-1, 3), quads(len(x), len(y)), dict(snow=s.ravel(), u=U.ravel(), travel=T.ravel(), high=A.ravel()), mat=mg, col=col); print('BUILT shore', len(ob.data.vertices), 'vertices', len(x), 'x', len(y)); ob.hide_probe_plane = True; water_nodes(ob)
    # the point and the coast that leads to it
    x = np.concatenate([np.arange(56, 176, 1.0), np.arange(176, 284, .36), np.arange(284, 300, 1.0)]); y = np.concatenate([np.arange(-60, 136, 1.0), np.arange(136, 244, .36)]); X, Y = np.meshgrid(x, y); U = Y - G.coast(X); Z = G.land(X, Y); pt = G.point(X, Y); s = G.drift(X, Y); s = np.where(U < 4, s + .02, s) - .5 * np.clip(pt - 1.5, 0, .4) + .10 * G.fbm(X / 12, Y / 8, 401, 3) * (pt > 1); Z = Z + pt + np.maximum(s, 0); Z = np.where((X < 61) | (Y < -52), Z - .4, Z)
    k = (Z.ravel() > G.SEA - 1.6); f = quads(len(x), len(y)); f = f[k[f].any(1)]; un, inv = np.unique(f, return_inverse=True); V = np.stack([X, Y, Z], -1).reshape(-1, 3)[un]
    ob = mesh_np('point_land', V, inv.reshape(-1, 4), dict(snow=np.where(pt.ravel()[un] > .8, -.03, s.ravel()[un]), u=np.where(pt.ravel()[un] > .3, 5.0, U.ravel()[un]), rock=np.clip(pt.ravel()[un], 0, 3)), mat=mg, col=col); print('BUILT point_land', len(V))
    # the writing place, 3 mm
    st = .003; x = np.linspace(p[0], p[0] + p[2], int(p[2] / st) + 1); y = np.linspace(p[1], p[1] + p[3], int(p[3] / st) + 1); X, Y = np.meshgrid(x, y); Z = G.land(X, Y); e = np.minimum.reduce([X - p[0], p[0] + p[2] - X, Y - p[1], p[1] + p[3] - Y]); mic = (.0005 * G.fbm(X / .035, Y / .03, 61, 3) + .0008 * G.fbm(X / .16, Y / .12, 67, 3)) * G.ss(.0, .10, e)
    s = G.drift(X, Y); lie = np.logaddexp(0, s / .006) * .006 * (s > -.04); ob = mesh_np('sand_word', np.stack([X, Y, Z + mic + lie], -1).reshape(-1, 3), quads(len(x), len(y)), dict(snow=s.ravel(), u=(Y - G.coast(X)).ravel()), mat=mw, col=cw); ob['nx'] = len(x); ob['ny'] = len(y); print('BUILT sand_word', len(x), 'x', len(y)); word_nodes(ob)
    save('ground.blend'); print('SAVED parts/ground.blend')
def store(N, geo, name, val, kind='FLOAT'):
    n = N.node('GeometryNodeStoreNamedAttribute', data_type=kind, domain='POINT'); N.t.links.new(geo, n.inputs['Geometry']); n.inputs['Name'].default_value = name; N.put([i for i in n.inputs if i.name == 'Value' and i.enabled][0], val); return n.outputs[0]
def nattr(N, name, kind='FLOAT'): n = N.node('GeometryNodeInputNamedAttribute', data_type=kind); n.inputs['Name'].default_value = name; return E(N, [o for o in n.outputs if o.name == 'Attribute' and o.enabled][0], kind != 'FLOAT')
def seq(fn):
    im = bpy.data.images.load(os.path.join(TEX, 'swash', fn), check_existing=True); im.source = 'SEQUENCE'; im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; return im
def water_nodes(ob):
    M = np.load(os.path.join(SHORE, 'data', 'swash_meta.npz')); LOOP, FPS, FR = float(M['loop']), float(M['fps']), int(M['n'])
    N, I, out = group('SHORE Water', [('Geometry', 'g'), ('Start', 'f', 0.0), ('Level', 'f', 1.0)], [('Geometry', 'g')], 'GeometryNodeTree'); fr = E(N, N.node('GeometryNodeInputSceneTime').outputs['Frame']) - I['Start']; t = fr / 24.0
    P = N.node('GeometryNodeInputPosition'); P = E(N, P.outputs[0], True); x, y, z = N.sep(P); u = nattr(N, 'u'); uv = N.xyz((x - G.X0) / G.LX, N.mx(N.mn((u - float(M['u0'])) / float(M['u1'] - M['u0']), .9985), .0015), 0.0); f = N.m('FLOORED_MODULO', N.m('FLOOR', t * FPS + .001), float(FR)) + 1.0
    def tex(im, interp='Linear'):
        n = N.node('GeometryNodeImageTexture', interpolation=interp, extension='REPEAT'); n.inputs['Image'].default_value = im; N.put(n.inputs['Vector'], uv); N.put(n.inputs['Frame'], f); return E(N, n.outputs[0], True), E(N, n.outputs[1])
    ca, aa = tex(seq('a_0001.png'), 'Cubic'); cb, ab = tex(seq('b_0001.png')); d, foam, wet = N.sep(ca); d = N.mx(d, 0.0); d = d * d * 4.0; bx, by, bz = N.sep(cb); reach = N.ss(float(M['u0']) + .2, float(M['u0']) + 1.0, u); pool = N.mx(G.STILL - z, 0.0) * N.m('LESS_THAN', u, G.CREST)
    import swash_waves as W
    tt = nattr(N, 'travel'); e = None
    for n, a, m, p in W.WAVES: q = N.m('COSINE', (t + tt) * (2 * math.pi * n / LOOP) + (x - G.X0) * (2 * math.pi * m / G.LX) + p) * a; e = q if e is None else e + q
    e = (e + e * e * (.10 / .15)) * nattr(N, 'high'); sea = N.ss(float(M['u1']) - 11.0, float(M['u1']) - 2.0, u); roll = aa * reach * (1.0 - N.ss(float(M['u1']) - 12.0, float(M['u1']) - 1.0, u)) * N.ss(.02, .16, d); lump = N.noise(N.xyz(x * 1.1, u * 2.3 + t * 1.1, t * 1.5), 1.0, 4.0, .62) - .40; zin = z + d * reach * I['Level'] * N.m('LESS_THAN', pool, 1e-6) + pool + roll * lump * .34; zout = e + G.SEA; znew = N.mix(zin, zout, sea); depth = N.mix(N.mx(d * reach, pool), 3.0, sea); lies = N.ss(.0, .001, pool)
    sp = N.node('GeometryNodeSetPosition'); N.t.links.new(I['Geometry'].s, sp.inputs['Geometry']); N.put(sp.inputs['Position'], N.xyz(x, y, znew)); g = sp.outputs[0]; ph = N.m('FRACT', N.m('FLOORED_MODULO', t, LOOP) / (LOOP / 3)); wa = 1.0 - N.m('ABSOLUTE', ph * 2.0 - 1.0)
    out_ = 1.0 - sea; calm = N.mx(N.ss(float(M['u1']) - 12.0, float(M['u1']) - 1.0, u), lies)
    for n, v in (('depth', depth), ('foam', foam * 1.2 * reach * (1.0 - calm)), ('front', aa * reach * (1.0 - calm)), ('wet', N.mx(wet * reach, N.ss(.0, .004, depth))), ('wa', wa), ('sea_t', t), ('still', lies)): g = store(N, g, n, v)
    g = store(N, g, 'offa', N.xyz((bx - .5) * 24.0, (by - .5) * 24.0, 0.0), 'FLOAT_VECTOR'); g = store(N, g, 'offb', N.xyz((bz - .5) * 24.0, (ab - .5) * 24.0, 0.0), 'FLOAT_VECTOR'); go = [n for n in N.t.nodes if n.type == 'GROUP_OUTPUT'][0]; N.t.links.new(g, go.inputs[0])
    md = ob.modifiers.new('Water', 'NODES'); md.node_group = N.t
EV = 8
def word_nodes(ob):
    """the sand remembers up to EV changes of every place: at frame t_k its height becomes h_k (attributes t0.. h0..), written by shore.py"""
    N, I, out = group('SHORE Word', [('Geometry', 'g'), ('Soft', 'f', 1.6)], [('Geometry', 'g')], 'GeometryNodeTree'); fr = E(N, N.node('GeometryNodeInputSceneTime').outputs['Frame']); z = 0.0; w = 0.0
    for k in range(EV): tk = nattr(N, 't%d' % k); s = N.ss(tk, tk + I['Soft'], fr); z = N.mix(z, nattr(N, 'h%d' % k), s); w = N.mix(w, N.ss(tk + 10.0, tk + 90.0, fr), s)
    P = E(N, N.node('GeometryNodeInputPosition').outputs[0], True); x, y, zz = N.sep(P); sp = N.node('GeometryNodeSetPosition'); N.t.links.new(I['Geometry'].s, sp.inputs['Geometry']); N.put(sp.inputs['Position'], N.xyz(x, y, zz + z)); g = store(N, sp.outputs[0], 'gz', z); g = store(N, g, 'gw', w * N.ss(-.008, -.0125, z)); g = store(N, g, 'gp', N.ss(-.0010, -.0022, z) * N.ss(-.0070, -.0048, z)); go = [n for n in N.t.nodes if n.type == 'GROUP_OUTPUT'][0]; N.t.links.new(g, go.inputs[0])
    md = ob.modifiers.new('Word', 'NODES'); md.node_group = N.t; n = len(ob.data.vertices)
    for k in range(EV):
        for a, v in (('t%d' % k, 1e7), ('h%d' % k, 0.0)): ob.data.attributes.new(a, 'FLOAT', 'POINT').data.foreach_set('value', np.full(n, v, np.float32))
if __name__ == '__main__': build()
