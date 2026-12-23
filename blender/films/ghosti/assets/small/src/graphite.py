"""graphite.py: a stick of graphite, 62 x 15 x 13 mm, half of a longer one: snapped at +X, stamped on top, its underside rubbed to a dull mirror.
Origin at its middle, long axis X, the worn face down at z = -6.5 mm."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from shop import *
sys.path.append(os.path.join(ASSETS, 'wood')); import woodlib as WL  # noqa: E402
def field(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = WL.rmax; n = WL.n3
    lowx = np.stack([x * .045, y * .11, z * .11], -1); soft = .10 * n(lowx, 3, 2); side = np.abs(y) - 7.42 + soft; top = z - 6.42 + soft * .6; d = r(side, top, 1.05)
    d = r(d, -6.5 - z, .22)                                                                     # the rubbed face is a true flat with a crisp arris
    old = -30.95 - x + .07 * n(p * .35, 5, 2); d = r(d, old, .9)
    q = np.stack([x * .16, y * .16, z * .16], -1); snap = x - 30.1 + .085 * (y + 3) + .10 * (z - 1.5) - .040 * (y - 1) * (z + 1) * .3 - .60 * n(q * 1.0, 7, 2) - .24 * n(q * 4.2, 8, 3); d = r(d, snap, .10)          # where it broke
    for (cx, cy, cz), nn, dep, s in (((31, 7.5, 6.5), (.62, .66, .55), 4.3, 11), ((31, -7.5, -6.5), (.50, -.74, -.42), 2.6, 12), ((-31, 7.5, -6.5), (-.70, .62, -.40), 2.0, 13), ((-31, -7.5, 6.5), (-.48, -.66, .60), 3.4, 14), ((-31, 7.5, 6.5), (-.62, .50, .66), 1.5, 18), ((5, -7.5, 6.5), (.10, -.70, .70), 1.0, 15), ((-13.5, 7.5, 6.5), (-.25, .72, .66), 1.25, 16), ((19.5, 7.5, -6.5), (.2, .8, -.5), .8, 17)):      # corners it has lost
        nn = np.array(nn) / np.linalg.norm(nn); v = p - np.array([cx, cy, cz], float); loc = np.exp(-((x - cx) / (3.2 + 2.6 * dep)) ** 2) if abs(cx) < 30 else 1.0; pl = v @ nn + dep * loc - (1 - loc) * 3 - .30 * n(p * .42, s, 2) - .10 * n(p * 1.6, s + 1, 2) + .020 * np.minimum((v * v).sum(-1), 45.) * (abs(cx) > 30); d = WL.rmax(d, pl, .12)          # shell-shaped breaks, their lips already a little worn
    return d
def tx(M, f, vec, ext='EXTEND', interp='Linear'): n = M.tex(os.path.join(TEX, f), vec, color=False, interp=interp); n.extension = ext; return M.sep(n.outputs[0])
def material(name='graphite'):
    """clay-bound graphite: grey-black, a slate gloss where it is touched, a mirror gone blind where it was rubbed, grey powder in every hollow"""
    M = PH.Mat(name); x, y, z = M.sep(M.obj()); nx, ny, nz = objn(M); up, dn, sd = M.sm(nz, .55, .85), M.inv(M.sm(nz, -.96, -.90)), M.sm(M.m('ABSOLUTE', ny), .55, .85); P = M.obj(); K = 1 / .064; Kz = 1 / .016
    t = tx(M, 'graphite_top.png', M.comb(M.add(M.mul(x, K), .5), M.add(M.mul(y, Kz), .5))); fl = tx(M, 'graphite_flat.png', M.comb(M.add(M.mul(x, K), .5), M.add(M.mul(y, Kz), .5))); s = tx(M, 'graphite_top.png', M.comb(M.add(M.mul(x, M.mixf(M.sm(y, -.001, .001), -K, K)), .5), M.add(M.mul(z, -Kz), .5)))
    edge, cav = M.attr('edge').outputs['Fac'], M.attr('cav').outputs['Fac']; big, mid, fine = M.noise(P, 160., 4., rough=.6), M.noise(P, 900., 5., rough=.62), M.noise(P, 5200., 3., rough=.6); ends = M.sm(M.m('ABSOLUTE', nx), .45, .75); raw = M.mul(M.sm(nx, .35, .60), M.sm(x, .022, .025))
    dust = M.mx(M.mul(up, t[1]), M.mul(cav, M.sm(mid, .30, .60))); dust = M.mx(dust, M.mul(M.sm(M.add(M.mul(mid, .7), M.mul(big, .5)), .62, .86), .55)); dust = M.mx(dust, M.mul(raw, M.sm(fine, .42, .66))); dust = M.mul(dust, M.inv(M.mul(dn, .94))); dust = M.mx(dust, M.mul(M.mul(M.inv(M.sm(z, -.0064, -.0048)), M.inv(dn)), M.sm(mid, .32, .62)))                  # powder creeps up from the rubbed edge
    pr = M.mx(M.mul(up, t[2]), M.mul(sd, M.mul(s[2], .9))); pol = M.mul(edge, M.sm(mid, .28, .60))
    c = M.mixc(M.sm(big, .3, .75), (.034, .034, .038, 1.), (.023, .023, .026, 1.)); c = M.mixc(M.mul(pol, .5), c, (.060, .060, .066, 1.)); c = M.mixc(M.mul(raw, .8), c, (.021, .021, .023, 1.)); c = M.mixc(dn, c, (.115, .115, .125, 1.)); c = M.mixc(M.mul(dust, .50), c, (.090, .089, .092, 1.))
    r = M.add(.50, M.mul(M.sub(mid, .5), .20)); r = M.mixf(M.mul(pol, .6), r, .33); r = M.mixf(M.mul(pr, .75), r, .30); r = M.mixf(dust, r, .82); r = M.mixf(dn, r, M.add(.190, M.mul(M.sub(fl[1], .5), .22))); mt = M.mixf(dn, M.mul(M.mul(pol, M.inv(dust)), .35), .80)
    h = M.mixf(up, M.add(.5, M.mul(M.sub(M.noise(P, 1100., 3., stretch=(.05, 1., 1.)), .5), .10)), t[0]); h = M.mixf(dn, h, M.add(.5, M.mul(M.sub(fl[0], .5), .035))); h = M.add(h, M.mul(M.sub(fine, .5), M.mixf(raw, M.mixf(dn, .030, .0), .34))); M.bump(h, .0011, 1.)
    return finish(M, c, r, mt, (.10, .10, .11), **{'Specular IOR Level': .55})
def build(coll='GRAPHITE'):
    p = sdf_part(field, (-32.2, -8.6, -7.4), (32.2, 8.6, 7.4), .26, probe=.9); p['V'][:, 2] = np.where(p['V'][:, 2] < -.00647, -.0065, p['V'][:, 2]); return one('graphite', [p], [material()], coll)
if __name__ == '__main__': fresh(); build(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tmp', 'graphite.blend'))
