"""floppy.py: the disk. Two moulded half-shells that meet at a parting line, a folded steel shutter in its track, the write tab, the hub, a paper label.
Origin: middle of its underside; label up (+Z), its text and the shutter toward +Y (labels are read with the shutter up). Shape key `tab_closed`: 0 the window stands open (on a real disk
that is what forbids writing), 1 the tab covers it."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from shop import *
import floppy_shape as S
F = lambda poly: [S.F(*p) for p in poly]
T = S.T

def solid(name, poly, z0, z1): return hs.prism_plan(name, F(poly), z0, z1)
def cut(o, poly, z0, z1): return hs.boolean(o, solid('c', poly, z0, z1), 'DIFFERENCE')
def _wall(p):
    """distance (mm) from a point to the disk's outline"""
    q = np.array(F(S.OUT)); a, b = q, np.roll(q, -1, 0); d = b - a; t = np.clip(((p - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-12), 0, 1); return np.linalg.norm(a + d * t[:, None] - p, axis=1).min()
def half(front):
    z0, z1 = (T / 2 + .012, T) if front else (0., T / 2 - .012); up = 1 if front else -1; face = T if front else 0.; lo = lambda z: (z, 9) if front else (-9, T - z)
    o = solid('shell_face' if front else 'shell_back', S.OUT, z0, z1); o = cut(o, S.TRACK, *lo(S.Z_TRACK)); o = cut(o, S.LABEL_F if front else S.LABEL_B, *lo(S.Z_LABEL if front else T - .235))
    o = cut(o, S.HD, -9, 9)
    if front: o = cut(o, S.WP, -9, 9); o = cut(o, S.ARROW, S.Z_ARROW, 9)
    else:
        o = cut(o, S.CELL, -9, 9); o = cut(o, S.circ(*S.HUB, S.HUB_R, 96), -9, 9); [cut(o, c, -9, 9) for c in S.MOONS + S.PINS]
    def r(m, convex, na, nb):
        p = np.array([m.x, m.y]); z = m.z; horiz = max(abs(na.z), abs(nb.z)) > .9
        if not horiz: return .10 if convex else .06
        if abs(z - (z0 if front else z1)) < .02: return .085                                                     # the parting line
        if not convex: return .07
        out = _wall(p) < .03
        if out: return .36 if abs(z - face) < .02 else .20                                                        # the rims a hand feels; the lip under the steel
        return .13 if abs(z - face) < .02 else .08
    return rounds(o, r, 4)

def tab():
    x0, y0, x1, y1 = S.TAB; o = solid('tab', S.rect(x0, y0, x1, y1, .25, 3), .30, T / 2 + .01); fr = solid('f', S.rect(x0 + .55, y0 + .5, x1 - .55, y1 - .9, .2, 2), -1, .52); isl = solid('i', S.rect(x0 + .82, y0 + .77, x1 - .82, y1 - 1.17, .15, 2), -2, 2); fr = hs.boolean(fr, isl, 'DIFFERENCE'); o = hs.boolean(o, fr, 'DIFFERENCE'); return rounds(o, lambda m, c, a, b: .09 if c else .04, 2)

def shutter():
    """0.2 mm steel folded round the leading edge: one section carried across, its window, the gap in its spine and the spring's hole cut through"""
    zo, zi, bo, bi, ro, ri = 3.215, 3.015, .085, .285, .52, .32; Y = lambda py: 47. - py; A = lambda cy, cz, r, a0, a1, n=8: [(cy + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cz + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]; c = Y(.52)
    sec = [(Y(S.SHUT_L), zo)] + A(c, zo - ro, ro, 90, 0) + A(c, bo + ro, ro, 0, -90) + [(Y(S.SHUT_L), bo), (Y(S.SHUT_L), bi)] + A(c, bi + ri, ri, -90, 0) + A(c, zi - ri, ri, 0, 90) + [(Y(S.SHUT_L), zi)]
    xa, xb = S.F(S.SHUT[0], 0)[0], S.F(S.SHUT[1], 0)[0]; o = hs.prism_section('shutter', sec, xa, xb); L = S.SHUT_L; R = 2.0
    for px, s in ((S.SHUT[0], 1), (S.SHUT[1], -1)):
        q = [(px - s, L + 1), (px - s, L - R)] + [(px + s * (R - R * math.cos(a)), L - R + R * math.sin(a)) for a in np.linspace(0, math.pi / 2, 9)] + [(px + s * R, L + 1)]; o = cut(o, q, -2, 6)
    o = cut(o, S.SLOT, -2, 6); o = cut(o, S.rect(S.GAP[0], -1, S.GAP[1], .31, .0), .62, 2.68)
    n0, n1, ny = S.BACK_NOTCH; o = cut(o, S.rect(n0, ny, n1, 5.2, (.3, .3, 0, 0), 3), -2, 1); h0, h1, y0, y1 = S.BACK_HOLE; o = cut(o, S.rect(h0, y0, h1, y1, .3, 3), -2, 1)
    return rounds(o, lambda m, c, a, b: .05 if c else 0, 2, sharp=40)

def hub():
    c = S.F(*S.HUB); o = hs.prism_plan('hub', [(c[0] + S.PLATE_R * math.cos(a), c[1] + S.PLATE_R * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)], .34, 1.12); a7 = math.radians(7); co, si = math.cos(a7), math.sin(a7)
    sq = [(c[0] + co * x - si * y, c[1] + si * x + co * y) for x, y in S.rect(-2.05, -2.05, 2.05, 2.05, .75, 4)]; o = hs.boolean(o, hs.prism_plan('c', sq, -1, 3), 'DIFFERENCE'); sl = [(c[0] + x, c[1] + y) for x, y in S.rect(4.5, -3.0, 9.6, 5.1, .8, 4)]; o = hs.boolean(o, hs.prism_plan('c', sl, -1, 3), 'DIFFERENCE'); return rounds(o, lambda m, cv, a, b: (.45 if math.hypot(m.x - c[0], m.y - c[1]) > 11 else .16) if cv and m.z < .5 else 0, 4)
def media(): c = S.F(*S.HUB); return rounds(hs.prism_plan('media', [(c[0] + 13.1 * math.cos(a), c[1] + 13.1 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)], 1.16, 1.24), lambda *a: 0, 1)

def label(turn=-1.35, at=(.2, -18.95), lift=.62, reach=10.):
    """seventy by fifty-two millimetres of paper laid in its bed by hand; one corner has let go"""
    WL, HL = S.LABEL; r = 1.8; e = r * (1 - np.cos(np.linspace(0, math.pi / 2, 9))); b = np.concatenate([e, np.linspace(r, HL - r, 76)[1:-1], HL - e[::-1]]); q = np.minimum(b, HL - b); hw = WL / 2 - np.where(q < r, r - np.sqrt(np.maximum(0, r * r - (r - q) ** 2)), 0); t = np.linspace(-1, 1, 89); a = hw[:, None] * t[None]; b = np.repeat(b[:, None], len(t), 1); k = math.radians(turn); c, s = math.cos(k), math.sin(k); x = c * a - s * (b - HL / 2) + at[0]; y = s * a + c * (b - HL / 2) + at[1]
    d = (a + WL / 2 + b) / math.sqrt(2); w = np.clip(1 - d / reach, 0, 1); up = lift * w * w                                                                # the corner at the foot, left
    for ax, by, L, W_, h, an in ((9, 38, 9, 1.1, .030, 78), (-17, 43, 6, .9, .022, 95), (24, 11, 4.0, 1.6, .020, 20)):                                         # where the thumb left a breath of air under it
        p, g = a - ax, b - by; ca, sa = math.cos(math.radians(an)), math.sin(math.radians(an)); up = up + h * np.exp(-((p * ca + g * sa) / L) ** 2 - ((-p * sa + g * ca) / W_) ** 2)
    z = S.Z_LABEL + .004 + up; th = .095; P = lambda o: np.stack([x, y, z + o], -1) * MM; uv = np.stack([a / WL + .5, b / HL], -1); top = grid_part(P(th), {'label': uv}); m, n = a.shape; under = grid_part(P(0.), {'label': np.stack([a / WL * .02 + .5, b / HL * .02 + .06], -1)}, flip=True)
    def strip(i, j, rev):
        A, B = P(th)[i, j], P(0.)[i, j]; g = np.stack([A, B]) if not rev else np.stack([B, A]); return grid_part(g, {'label': np.stack([uv[i, j]] * 2)})
    I, J = np.arange(m), np.arange(n); return [top, under, strip(np.zeros(n, int), J, True), strip(np.full(n, m - 1), J, False), strip(I, np.zeros(m, int), False), strip(I, np.full(m, n - 1), True)]

# ------------------------------------------------------------------------------------------------ what it is made of
def tx(M, f, vec, color=False, ext='EXTEND', interp='Linear'): n = M.tex(os.path.join(TEX, f), vec, color=color, interp=interp); n.extension = ext; return n
def plastic(name='floppy.plastic', ROSE=(.530, .158, .150)):
    """old rose ABS: the colour is all through it; light has faded what lay open, hands have polished the rims, dirt sits where nothing wipes"""
    M = PH.Mat(name); x, y, z = M.sep(M.obj()); nx, ny, nz = objn(M); top = M.sm(nz, -.02, .02); K = 1 / .096
    uf = M.comb(M.add(M.mul(x, K), .5), M.add(M.mul(y, K), .5)); ub = M.comb(M.sub(.5, M.mul(x, K)), M.add(M.mul(y, K), .5)); mf, mb = tx(M, 'face_m.png', uf), tx(M, 'back_m.png', ub); m = M.sep(M.mixc(top, mb.outputs[0], mf.outputs[0])); hf, hb = tx(M, 'face_h.png', uf).outputs[0], tx(M, 'back_h.png', ub).outputs[0]
    P = M.obj(); side = M.inv(M.sm(M.m('ABSOLUTE', nz), .45, .85)); big = M.noise(P, 26., 4., rough=.55); mid = M.noise(P, 150., 4., rough=.6); fine = M.noise(P, 900., 3., rough=.6)
    pol = M.mul(m[0], M.mixf(side, 1., .62)); grime, scr = m[1], M.mul(m[2], M.inv(M.mul(side, .7)))
    seam = M.mul(side, M.inv(M.sm(M.m('ABSOLUTE', M.sub(z, T / 2 * MM)), .00004, .00019))); grime = M.mx(grime, M.mul(seam, M.sm(mid, .30, .55)))
    track = M.mul(M.mul(M.sm(x, -.0362, -.0360), M.inv(M.sm(x, .0246, .0248))), M.sm(y, .0155, .0157))                                                 # under the steel it has kept its first colour
    fade = M.mul(M.sm(M.add(M.mul(big, .8), M.mul(mid, .25)), .36, .74), M.inv(M.mul(track, .85))); c = M.mixc(M.mul(fade, .62), (*ROSE, 1.), (.590, .222, .200, 1.)); c = M.mixc(M.mul(track, .5), c, (.470, .118, .112, 1.)); c = M.value(c, M.add(.965, M.mul(M.sub(fine, .5), .16)))
    c = M.mixc(M.mul(pol, .30), c, (ROSE[0] * .80, ROSE[1] * .70, ROSE[2] * .68, 1.)); c = M.mixc(M.mul(scr, .32), c, (.70, .37, .32, 1.)); c = M.mixc(M.mul(grime, .72), c, (.085, .040, .031, 1.))
    dust = M.mul(M.mul(M.sm(M.wnz()[2], .8, .98), M.sm(M.noise(P, 2600., 1., rough=.4), .735, .775)), .35); c = M.mixc(dust, c, (.52, .42, .33, 1.))
    rough = M.mixf(pol, M.add(.47, M.mul(M.sub(mid, .5), .10)), M.add(.255, M.mul(M.sub(fine, .5), .10))); rough = M.mixf(M.mul(grime, .7), rough, .78); rough = M.add(rough, M.mul(scr, .10))
    nm = M.nmap(tx(M, 'grain_n.png', M.mapping(M.uv('box_m'), (1 / .024,) * 3), ext='REPEAT', interp='Linear').outputs[0], 'box_m', 1.0); M.put(nm.node.inputs['Strength'], M.mixf(M.mx(M.mul(pol, .82), M.mul(track, .35)), 1.0, .16)); M.bump(M.mixf(top, hb, hf), .0004, M.inv(0.) if False else 1.0)
    return finish(M, c, rough, 0., (.57, .21, .19), **{'IOR': 1.53, 'Subsurface Weight': .14, 'Subsurface Scale': .0011, 'Subsurface Radius': (1.0, .32, .24), 'Specular IOR Level': .46})
def steel(name='floppy.steel', plate=True):
    """brushed: its shine is spread wide, so it stays steel in a dark room"""
    M = PH.Mat(name); x, y, z = M.sep(M.obj()); nx, ny, nz = objn(M); top = M.sm(z, .0016, .0017)
    u = M.mul(M.add(x, .0265), 1 / .052); v = M.sub(1., M.mul(M.sub(.0474, y), 1 / .034)); vec = M.comb(M.mixf(top, M.sub(1.04, u), u), v); m = M.sep(tx(M, 'steel_m.png', vec, ext='MIRROR').outputs[0]); h = tx(M, 'steel_h.png', vec, ext='MIRROR').outputs[0]
    P = M.obj(); st = M.noise(P, 90., 4., rough=.6); c = M.mixc(M.sm(st, .3, .75), (.680, .660, .620, 1.), (.610, .588, .548, 1.)); c = M.value(c, M.add(.90, M.mul(M.sub(m[0], .5), .20))); c = M.mixc(M.mul(m[1], .45), c, (.80, .775, .73, 1.)); edge = M.sm(M.m('ABSOLUTE', nz), .98, .80)
    r = M.add(M.add(.50, M.mul(M.sub(m[0], .5), .12)), M.sub(M.mul(m[2], .05), M.mul(m[1], .10))); M.bump(h, .0005, .60); return finish(M, c, r, 1., (.55, .53, .50))
def satin(name='floppy.hub'):
    M = PH.Mat(name); P = M.obj(); n, b = M.noise(P, 5200., 2., rough=.6), M.noise(P, 130., 4., rough=.6); c = M.mixc(M.sm(b, .3, .75), (.64, .62, .57, 1.), (.54, .515, .46, 1.)); M.bump(n, .000016, 1.); return finish(M, c, M.add(.34, M.mul(M.sub(b, .5), .14)), 1., (.6, .58, .54))
def black(name='floppy.media'): M = PH.Mat(name); return finish(M, M.rgb((.016, .0105, .0085)), .26, 0., (.03, .02, .02))
def paper(name='floppy.label'):
    M = PH.Mat(name); u = M.uv('label'); c = tx(M, 'label_col.png', u, True); ink = tx(M, 'label_ink.png', u).outputs[0]; M.bump(tx(M, 'label_h.png', u).outputs[0], .00016, 1.); P = M.obj(); sm = M.sm(M.noise(P, 210., 4., rough=.6), .40, .75); return finish(M, c.outputs[0], M.sub(M.sub(.80, M.mul(ink, .20)), M.mul(sm, .10)), 0., (.86, .79, .66), **{'Specular IOR Level': .36})

def build(coll='FLOPPY'):
    hs.start('bench', scene=bpy.context.scene); P = []
    for front in (True, False): P.append(half(front))
    t = tab(); P.append(t); st = shutter(); st['mat'][:] = 1; P.append(st); hb = hub(); hb['mat'][:] = 2; P.append(hb); md = media(); md['mat'][:] = 3; P.append(md); lb = label(); [q['mat'].__setitem__(slice(None), 4) for q in lb]
    n0 = sum(len(p['V']) for p in P[:2]); n1 = n0 + len(t['V']); P += lb; [box_uv(p) for p in P]; o = one('floppy', P, [plastic(), steel(), satin(), black(), paper()], coll, ('box_m', 'label'))
    o.data.uv_layers.active = o.data.uv_layers['box_m']; o.shape_key_add(name='Basis'); k = o.shape_key_add(name='tab_closed'); k.value = 0.; co = np.empty(len(o.data.vertices) * 3, np.float32); k.data.foreach_get('co', co); co = co.reshape(-1, 3); co[n0:n1, 1] -= S.TAB_SLIDE * MM; k.data.foreach_set('co', co.ravel()); [bpy.data.collections.remove(bpy.data.collections[c]) for c in ('bench', 'bench_tmp') if c in bpy.data.collections]
    [bpy.data.materials.remove(m) for m in list(bpy.data.materials) if not m.users]; return o
if __name__ == '__main__':
    fresh(); build(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tmp', 'floppy.blend'))
