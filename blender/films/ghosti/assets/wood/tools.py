"""tools.py: the tools I build it with. Builds tools.blend (collection TOOLS): plane, mallet, chisel, pencil, brush, cloth, clamp.

  bash run_blender.sh blender/films/ghosti/assets/wood/tools.py
Every shape is written in millimetres as one solid and meshed; origins at the working point (see NOTES.md); `grip` on each object
is where the palm's middle goes (metres, object space).
"""
import math, os, sys, time
import bpy
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', 'eidoverse', 'assets', 'cache', 'textures'))
sys.path.insert(0, HERE)
import woodlib as W
from woodlib import rmax, rbox, smin, smax, poly2, spline, n1, n3, sstep

t00 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
TOOLS = bpy.data.collections.new('TOOLS'); sc.collection.children.link(TOOLS)
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
XYZ = lambda p: (p[..., 0], p[..., 1], p[..., 2])
interp = lambda x, a, b: np.interp(x, a, b)


def smooth_curve(xs, ys, n=400):
    """a table read smoothly (monotone cubic by dense resampling)"""
    x = np.linspace(xs[0], xs[-1], n); m = np.gradient(np.asarray(ys, float), xs); i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    xs, ys = np.asarray(xs, float), np.asarray(ys, float); h = xs[i + 1] - xs[i]; s = (x - xs[i]) / h
    y = (1 + 2 * s) * (1 - s) ** 2 * ys[i] + s * (1 - s) ** 2 * h * m[i] + s * s * (3 - 2 * s) * ys[i + 1] + s * s * (s - 1) * h * m[i + 1]
    return lambda q: np.interp(q, x, y)


# ------------------------------------------------------------------------------------------------ materials
def handled(dark=0.55, polish=0.18, sole=False, stain=0.5, tint=(0.52, 0.42, 0.33)):
    """years of hands: a brown skin where they hold, soot in the corners, pale rubbed arrises, dents, an oily polish"""
    def f(nb, w, c):
        ox, oy, oz = c['ob']; mm = nb.v('SCALE', nb.comb(ox, oy, oz), scale=1000.0)
        blot = nb.noise(nb.v('SCALE', mm, scale=1 / 24.0), 4.0, 0.62); fine = nb.noise(nb.v('SCALE', mm, scale=1 / 3.1), 4.0, 0.66)
        age = nb.mul(nb.sat(nb.add(nb.mul(c['hand'], 0.85), nb.sm(blot, 0.36, 0.74, 0.10, 0.52))), dark)
        c['col'] = nb.mixc(age, c['col'], nb.v('MULTIPLY', c['col'], tint))
        c['col'] = nb.mixc(nb.mul(nb.sm(blot, 0.60, 0.78), stain * 0.55), c['col'], nb.scalec(c['col'], 0.40))
        grime = nb.mul(c['joint'], nb.sm(fine, 0.25, 0.65, 0.55, 1.0))
        c['col'] = nb.mixc(nb.mul(grime, 0.86), c['col'], W.lin('#22170f'))
        rub = nb.mul(nb.sm(c['edge'], 0.30, 0.85), nb.sm(fine, 0.36, 0.62))
        c['col'] = nb.mixc(nb.mul(rub, 0.46), c['col'], W.lin('#c8a07a'))
        cell = nb.v('ADD', nb.v('MULTIPLY', mm, (1 / 27.0, 1 / 19.0, 1 / 19.0)), nb.v('SCALE', nb.noise(nb.v('SCALE', mm, scale=1 / 9.0), 2.0, 0.6, color=True), scale=0.42))
        rr = nb.sep(nb.voro(cell, 'Color')); size = nb.mul(nb.mul(rr[0], rr[0]), nb.mul(nb.m('GREATER_THAN', rr[1], 0.60), 0.155))      # few, and no two alike
        dst = nb.voro(cell, 'Distance'); nick = nb.inv(nb.sm(dst, nb.mul(size, 0.45), nb.add(size, 0.0001)))
        c['col'] = nb.mixc(nb.mul(nick, 0.55), c['col'], nb.scalec(c['col'], 0.45))
        c['height'] = nb.sub(c['height'], nb.mul(nick, 0.00022))
        c['height'] = nb.add(c['height'], nb.mul(nb.sub(fine, 0.5), 0.00005))
        c['rough'] = nb.sub(c['rough'], nb.mul(c['hand'], polish))
        c['rough'] = nb.add(c['rough'], nb.mul(grime, 0.22))
        if sole:
            s = nb.m('LESS_THAN', oz, 0.0006)
            scr = nb.noise(nb.comb(nb.mul(ox, 14.0), nb.mul(oy, 2600.0), 0.3), 3.0, 0.7)
            c['col'] = nb.mixc(nb.mul(s, 0.55), c['col'], nb.scalec(W.lin('#c99a62'), nb.mad(nb.sub(scr, 0.5), 0.5, 1.0)))
            c['rough'] = nb.mix(s, c['rough'], nb.mad(scr, 0.16, 0.20))
    return f


def metal(name, base, rough=0.38, kind='steel', paint=None, bright=None):
    """bare or painted metal: brushed grain, a brown bloom in the hollows, bright where it rubs. bright(nb, obj xyz) -> 0..1"""
    m, nb, out = W.new_mat(name)
    mk = nb.new('ShaderNodeSeparateColor'); nb.L.new(nb.attr('mask').outputs['Color'], mk.inputs[0]); edge, cav = mk.outputs[0], mk.outputs[1]
    ob = nb.new('ShaderNodeTexCoord').outputs['Object']; mm = nb.v('SCALE', ob, scale=1000.0); o3 = nb.sep(ob)
    blot = nb.noise(nb.v('SCALE', mm, scale=1 / 13.0), 5.0, 0.62); fine = nb.noise(nb.v('SCALE', mm, scale=1 / 1.3), 3.0, 0.6)
    brush = nb.noise(nb.v('MULTIPLY', mm, (1 / 9.0, 3.2, 1 / 9.0) if kind != 'turned' else (1 / 9.0, 1 / 9.0, 4.0)), 3.0, 0.7)
    col = nb.scalec(base, nb.mad(nb.sub(blot, 0.5), 0.55, 1.0)); metalness = 1.0; rg = nb.mad(nb.sub(blot, 0.5), 0.42, nb.mad(nb.sub(brush, 0.5), 0.20, rough))
    h = nb.mul(nb.sub(brush, 0.5), 0.000004)
    if paint:
        chip = nb.sm(nb.add(nb.mul(edge, 0.55), nb.mul(nb.sub(nb.noise(nb.v('SCALE', mm, scale=1 / 5.0), 5.0, 0.7), 0.5), 1.5)), 0.44, 0.50)
        pc = nb.scalec(paint, nb.mad(nb.sub(blot, 0.5), 0.40, 1.0))
        col = nb.mixc(chip, pc, col); metalness = chip; rg = nb.mix(chip, nb.mad(blot, 0.25, 0.32), rg); h = nb.sub(nb.mul(nb.sub(fine, 0.5), 0.00003), nb.mul(chip, 0.00009))
    rust = nb.mul(nb.sm(nb.add(nb.mul(cav, 0.55), blot), 0.62, 0.86), 0.62)
    col = nb.mixc(rust, col, W.lin('#3a2214')); metalness = nb.mul(metalness, nb.mad(rust, -0.75, 1.0)); rg = nb.mix(rust, rg, 0.72)
    if bright:
        b = bright(nb, o3); col = nb.mixc(b, col, (0.72, 0.71, 0.69)); metalness = nb.mx(metalness, b); rg = nb.mix(b, rg, nb.mad(brush, 0.18, 0.12))
    bp = nb.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 1.0; nb.put(bp.inputs['Height'], h)
    p = nb.new('ShaderNodeBsdfPrincipled')
    for k, v in (('Base Color', col), ('Metallic', metalness), ('Roughness', nb.sat(rg)), ('Normal', bp.outputs[0])):
        nb.put(p.inputs[k], v)
    nb.L.new(p.outputs[0], out.inputs['Surface'])
    return m


STEEL = (0.36, 0.35, 0.34); DARKSTEEL = (0.105, 0.098, 0.092); BRASS = (0.62, 0.42, 0.16)
M_BEECH = W.wood_material('tool_beech', 'beech', relief=0.30, tone=(0.80, 0.735, 0.67), extra=handled(0.80, 0.16, sole=True), rough=(0.6, 0.46), coat=0.16)
M_GRIP = W.wood_material('tool_beech_grip', 'beech', relief=0.30, tone=(0.82, 0.74, 0.66), extra=handled(0.95, 0.20, tint=(0.46, 0.35, 0.26)), rough=(0.6, 0.42), coat=0.25)
M_ASHT = W.wood_material('tool_ash', 'ash', relief=0.30, extra=handled(0.62, 0.16), rough=(0.6, 0.44), coat=0.18)


def log_of(origin, along, side, off):
    """a tree frame: x along `along`, `off` millimetres from the pith"""
    a = np.asarray(along, float); a /= np.linalg.norm(a); s = np.asarray(side, float); s -= s @ a * a; s /= np.linalg.norm(s); t = np.cross(a, s)
    return lambda P: np.stack([(P - origin) @ a + off[0], (P - origin) @ s + off[1], (P - origin) @ t + off[2]], 1)


def join(name, parts, col=TOOLS):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name
    for c in o.users_collection:
        c.objects.unlink(o)
    col.objects.link(o)
    return o


def turned_sdf(z, rho, prof, z0, z1, r_end=1.5):
    d = (rho - prof(z)) * 0.94
    return rmax(rmax(d, z - z1, r_end), z0 - z, r_end)


# ------------------------------------------------------------------------------------------------ the jack plane
def build_plane():
    C47, S47 = math.cos(math.radians(47)), math.sin(math.radians(47))
    sd = lambda x, z: (-C47 * x + S47 * z, S47 * x + C47 * z)                       # along the bed, in front of the iron's face
    ftop = lambda s: 9.0 + 0.165 * s                                                # the wedge's front, square to the bed
    TOP, STEP = 62.0, 34.0

    def stock(p):
        x, y, z = XYZ(p)
        ay = np.abs(y) - 31.0 + 0.0035 * np.maximum(-150 - x, 0)
        upper = rmax(rmax(z - TOP, x - 69.0, 2.0), np.sqrt(0.5) * (-(x + 255) + z - TOP) + 5.0, 2.0)      # the heel's top corner, taken off
        side_ = rmax(smin(upper, rmax(z - STEP, x - 125.0, 3.4), 2.2), -255.0 - x, 3.2)               # its outline from the side, the step at the toe
        d = rmax(rmax(ay, side_, 6.0 - 3.4 * sstep(x, 54, 67)), -z, 0.9) + 0.25 * n3(p / 45.0, 3, 2)
        s, dd = sd(x, z)
        front = 2.6 + 0.16 * np.minimum(z, 12.0) + 0.80 * np.maximum(z - 12.0, 0) + 0.004 * np.maximum(z - 12.0, 0) ** 2
        ahead = dd - ftop(s)
        half = np.where(ahead <= 0, 26.2, 20.6 + 5.8 * sstep(ahead, 1.0, 14.0) + 1.5 * sstep(z, 45, 62) * sstep(ahead, 6, 17))
        cut = np.maximum(np.maximum(-(dd + 4.25), (x - front) * 0.78), np.abs(y) - half)
        return smax(d, -cut, 0.7)

    def stock_mask(P, N, mk):
        x, y, z = P.T
        hand = 0.75 * np.exp(-(np.maximum(np.abs(x + 158) - 52, 0) / 30) ** 2) * sstep(z, 26, 58) + 0.65 * sstep(x, 20, 80) * sstep(z, 6, 24)
        s, dd = sd(x, z); inside = (np.abs(y) < 26.6) & (dd > -4.6) & (x < 60) & (z > 1) & (z < 60)
        mk[:, 1] = np.maximum(mk[:, 1], np.where(inside, 0.40 + 0.45 * np.exp(-z / 16), 0)); mk[:, 3] = np.clip(hand, 0, 1)
        end = np.abs(N[:, 0]) > 0.8
        mk[:, 1] = np.maximum(mk[:, 1], 0.25 * end)
        return mk

    parts = [W.sdf_object('stock', stock, (-259, -35, -3), (129, 35, 66), 0.9, mats=[M_BEECH], log=log_of((0, 0, 0), (1, 0.012, 0.006), (0, 1, 0), (900, 14, 118)), masks=stock_mask)]

    # the closed tote, after the 1900 handbook and the Ohio plane
    outer = spline([(0, -3), (3, 12), (8, 30), (16, 49), (27, 66), (42, 81), (60, 92), (80, 99.5), (99, 104), (110, 105), (114, 101), (108, 94), (101, 85), (97, 73), (98, 60),
                    (102, 46), (107, 32), (111, 18), (116, 6), (121, -3), (60, -3.6)], 170)
    hole = spline([(25, 13), (28, 26), (34, 41), (43, 55), (54, 66), (63, 71), (69, 67), (70, 56), (72, 42), (76, 28), (78, 17), (73, 10.5), (54, 8.6), (34, 8.6)], 120)
    X0 = -104.0

    def tote(p):
        x, y, z = XYZ(p); u, v = X0 - x, z - TOP
        d2 = np.maximum(poly2(u, v, outer), -poly2(u, v, hole))
        t = 12.6 + 0.9 * np.exp(-((u - 88) / 22) ** 2 - ((v - 45) / 28) ** 2) - 2.0 * sstep(v, 78, 104)
        return rmax(rmax(d2, np.abs(y) - t, 9.0), -2.0 - v, 0.4) + 0.18 * n3(p / 22.0, 4, 2)

    def tote_mask(P, N, mk):
        v = P[:, 2] - TOP; mk[:, 3] = 0.95 * sstep(v, 8, 26); mk[:, 1] = np.maximum(mk[:, 1] * 0.6, 0.9 * np.exp(-np.maximum(v, 0) / 1.8)); mk[:, 0] *= 0.35
        return mk
    parts.append(W.sdf_object('tote', tote, (-232, -16, 58), (-100, 16, 170), 0.85, mats=[M_GRIP], log=log_of((X0, 0, TOP), (-0.94, 0, 0.34), (0, 1, 0), (300, 9, 74)), grain=(-0.94, 0, 0.34), masks=tote_mask))

    # the horn, standing on the step
    zt = [30, 50, 66, 82, 100, 120, 142]
    cx, rx, ry = smooth_curve(zt, [90, 90.5, 90.5, 93, 95.5, 97, 98]), smooth_curve(zt, [17, 18.5, 19.4, 17.6, 16.4, 16.2, 15.8]), smooth_curve(zt, [15.4, 16.2, 17.0, 16.8, 16.4, 16.2, 15.8])

    def horn(p):
        x, y, z = XYZ(p); dx = x - cx(z); a = rx(z) + np.where(dx < 0, 6.5 * np.exp(-((z - 66) / 8.5) ** 2), 0); b = ry(z)
        k = np.sqrt((dx / a) ** 2 + (y / b) ** 2 + 1e-9); d = (k - 1) * np.minimum(a, b) * 0.97
        d = rmax(rmax(d, z - 141.0, 5.2), STEP - 0.5 - z, 0.5)
        shoulder = np.minimum(69.4 - x, TOP + 0.2 - z)                                # it is cut round the stock's shoulder
        return smax(d, shoulder, 0.4) + 0.16 * n3(p / 18.0, 6, 2)

    def horn_mask(P, N, mk):
        z = P[:, 2]; mk[:, 3] = 0.92 * sstep(z, 58, 84); mk[:, 1] = np.maximum(mk[:, 1] * 0.7, 0.9 * np.exp(-np.maximum(z - STEP, 0) / 1.8)); mk[:, 0] *= 0.5
        return mk
    parts.append(W.sdf_object('horn', horn, (60, -21, 30), (120, 21, 145), 0.8, mats=[M_GRIP], log=log_of((95, 0, 0), (0.06, 0, 1), (0, 1, 0), (700, 22, 66)), grain=(0.06, 0, 1), masks=horn_mask))

    # wedge, forked to clear the shavings
    BED = [(-C47, 0, S47), (S47, 0, C47), (0, 1, 0)]                                 # along the bed, out of it, across

    def wedge(p):
        s, d, y = XYZ(p)
        top = 121.0 - 0.010 * y ** 2
        b = rmax(rmax(np.abs(y) - 25.7, d - ftop(s) + 0.12, 1.4), 3.3 - d, 0.6)
        b = rmax(b, s - top, 4.0); b = rmax(b, (d - ftop(s) + 0.12 + s - top) * 0.7071 + 5.5, 1.2)                      # its chamfered head
        b = rmax(b, 24.0 - s, 0.8)
        fork = np.where(s < 40, np.abs(y) - (16.0 + 0.13 * (40 - s)), np.sqrt(y ** 2 + ((s - 40) * 0.62) ** 2) - 16.0)
        return smax(b, -fork, 1.6) + 0.12 * n3(p / 20.0, 9, 2)

    def wedge_mask(P, N, mk):
        s, d = sd(P[:, 0], P[:, 2]); mk[:, 3] = 0.55 * sstep(s, 78, 100); mk[:, 1] = np.maximum(mk[:, 1], 0.55 * (1 - sstep(P[:, 2], 40, 66)))
        mk[:, 0] = np.maximum(mk[:, 0], 0.8 * sstep(s, 113, 120))
        return mk
    g = (-C47, 0, S47)
    parts.append(W.sdf_object('wedge', wedge, (22, 2, -28), (124, 33, 28), 0.7, mats=[M_BEECH], frame=BED, log=log_of((0, 0, 0), g, (0, 1, 0), (120, -6, 80)), grain=g, masks=wedge_mask))

    # the iron, bevel down, and its cap iron
    def iron(p):
        s, d, y = XYZ(p); th = 4.15 - 0.008 * s + 0.5 * np.exp(-(158.0 - s) / 2.2)       # the head a little mushroomed
        b = rmax(np.abs(y) - 25.0 - 0.4 * np.exp(-(158.0 - s) / 2.5), np.maximum(d + 0.02, -(d + th)), 0.4); b = rmax(b, s - (158.0 - 0.55 * np.maximum(np.abs(y) - 15.0, 0)), 0.7)
        b = np.maximum(b, -(s * math.sin(math.radians(28)) + d * math.cos(math.radians(28))) - 0.0)
        return np.maximum(b, 0.10 - s - 0.30)

    def cap(p):
        s, d, y = XYZ(p); hump = 1.1 + 2.6 * np.exp(-((s - 17) / 9.0) ** 2) + 1.4 * sstep(s, 14, 40)
        lo = 0.05 + 0.9 * np.exp(-((s - 17) / 8.0) ** 2)
        b = rmax(np.abs(y) - 24.8, np.maximum(d - hump, lo - d), 0.4); b = rmax(b, s - (141.0 - 0.02 * y ** 2), 0.8)
        return np.maximum(b, 1.7 - s)
    edge_on = lambda nb, o: nb.inv(nb.sm(nb.add(nb.mul(o[0], -C47), nb.mul(o[2], S47)), 0.006, 0.030))
    M_IRON = metal('tool_iron', DARKSTEEL, 0.42, bright=edge_on); M_CAP = metal('tool_capiron', (0.15, 0.142, 0.135), 0.36, bright=lambda nb, o: nb.mul(edge_on(nb, o), 0.6))
    zero = lambda P: P * 0
    parts.append(W.sdf_object('iron', iron, (-1, -6, -27), (161, 2, 27), 0.42, mats=[M_IRON], frame=BED, log=zero, probe=1.2))
    parts.append(W.sdf_object('capiron', cap, (0, -1.5, -27), (143, 7, 27), 0.42, mats=[M_CAP], frame=BED, log=zero, probe=1.2))
    o = join('plane', parts)
    o['grip'] = [-0.190, 0.0, 0.107]; o['grip_left'] = [0.096, 0.0, 0.105]; o['mouth'] = [0.0, 0.0, 0.0]
    return o


# ------------------------------------------------------------------------------------------------ mallet
def build_mallet():
    H0 = 205.0                                                                        # the grip's middle to the head's middle

    def head(p):
        x, y, z = XYZ(p); zz = z - H0; hx = 71.0 + 0.125 * zz + 0.9 * n3(p / 26.0, 21, 3) * sstep(np.abs(x), 55, 72)
        d = np.maximum(np.abs(x) - hx + 0.0016 * (y ** 2 + zz ** 2 * 0.5), -99)
        cr = zz - 49.0 + 0.0011 * x ** 2
        b = rmax(rmax(d, np.abs(y) - 32.0, 5.0), cr, 5.0); b = rmax(b, -47.0 - zz, 4.5)
        eye = np.maximum(np.abs(x) - (17.0 + 0.055 * zz), np.abs(y) - 11.2)
        return smax(b, -eye, 0.8) + 0.2 * n3(p / 30.0, 2, 2)

    def head_mask(P, N, mk):
        face = sstep(np.abs(N[:, 0]), 0.6, 0.95); mk[:, 1] = np.maximum(mk[:, 1], 0.30 * face); mk[:, 3] = 0.25
        return mk
    hw = smooth_curve([-85, -60, -20, 30, 90, 150, 262], [15.5, 15.2, 13.6, 13.4, 14.2, 15.4, 19.6]); ht = smooth_curve([-85, -60, -20, 30, 90, 150, 262], [12.4, 12.6, 11.8, 11.6, 11.0, 10.9, 10.9])

    def handle(p):
        x, y, z = XYZ(p); a, b = hw(z), ht(z); up = sstep(z, 140, 156)
        e = (np.sqrt((x / a) ** 2 + (y / b) ** 2 + 1e-9) - 1) * np.minimum(a, b) * 0.95
        q = rmax(np.abs(x) - a, np.abs(y) - b, 4.6)
        d = e * (1 - up) * 0.55 + q * (0.45 + 0.55 * up)
        return rmax(rmax(d, z - 261.0, 2.2), -86.0 - z, 5.0) + 0.16 * n3(p / 17.0, 8, 2)

    def handle_mask(P, N, mk):
        z = P[:, 2]; mk[:, 3] = 0.9 * (1 - sstep(z, 40, 130)); mk[:, 0] *= 0.6; mk[:, 1] = np.maximum(mk[:, 1] * 0.5, 0.8 * np.exp(-np.abs(z - (H0 - 48)) / 3.0) + 0.8 * np.exp(-np.abs(z - (H0 + 49)) / 1.6))
        return mk
    a = W.sdf_object('head', head, (-86, -36, H0 - 52), (86, 36, H0 + 54), 1.1, mats=[M_BEECH_M], log=log_of((0, 0, H0), (1, 0.02, 0), (0, 1, 0), (200, -20, 92)), masks=head_mask)
    b = W.sdf_object('handle', handle, (-24, -17, -90), (24, 17, 265), 0.9, mats=[M_ASHT], log=log_of((0, 0, 0), (0.01, 0, 1), (0, 1, 0), (500, 12, 70)), grain=(0, 0, 1), masks=handle_mask)
    o = join('mallet', [a, b]); o['grip'] = [0.0, 0.0, 0.0]; o['face'] = [0.071, 0.0, H0 / 1000]
    return o


# ------------------------------------------------------------------------------------------------ chisel
def build_chisel():
    def blade(p):
        x, y, z = XYZ(p); nk = sstep(z, 101, 119); th = 3.7 + 0.012 * np.clip(z, 0, 100); w = 10.0 - 0.004 * np.clip(z, 0, 100)
        hx = w * (1 - nk) + 4.4 * nk; cy = -(th * 0.5 * (1 - nk) + 1.6 * nk); hy = th * 0.5 * (1 - nk) + 4.2 * nk
        b = rmax(np.abs(x) - hx, np.abs(y - cy) - hy, 0.35 + 1.2 * nk)
        b = smax(b, 0.607 * (np.abs(x) - w) + 0.794 * (-y - 1.1) - 5.0 * sstep(z, 94, 106), 0.25)       # its bevelled sides, run out before the neck
        b = np.maximum(b, -y * math.cos(math.radians(27)) - z * math.sin(math.radians(27)))              # ground at 27 degrees: the edge at z = 0, y = 0
        return np.maximum(np.maximum(b, -z), z - 133.0)

    def bolster(p):
        x, y, z = XYZ(p); r = np.sqrt(x ** 2 + (y + 1.6) ** 2)
        return turned_sdf(z, r, smooth_curve([120, 127, 131, 136, 141], [5.0, 6.4, 10.4, 10.6, 10.2]), 120.5, 140.0, 1.0)

    def ferrule(p):
        x, y, z = XYZ(p); r = np.sqrt(x ** 2 + (y + 1.6) ** 2)
        return turned_sdf(z, r, smooth_curve([139, 141, 150, 158, 160], [10.6, 11.0, 11.4, 11.8, 11.7]), 139.5, 159.0, 0.8)

    def hoop(p):
        x, y, z = XYZ(p); r = np.sqrt(x ** 2 + (y + 1.6) ** 2)
        return turned_sdf(z, r, smooth_curve([253, 255, 262, 264], [13.6, 14.2, 14.2, 13.8]), 254, 263.5, 0.8)

    def grip(p):
        x, y, z = XYZ(p); r = np.sqrt(x ** 2 + (y + 1.6) ** 2)
        f = smooth_curve([157, 165, 185, 210, 235, 252, 270], [11.2, 12.4, 14.9, 16.1, 15.0, 13.6, 13.4])
        d = (r - f(z)) * 0.95; dome = z - 270.0 + 0.010 * r ** 2 + 0.5 * n3(p / 6.0, 5, 2)
        return rmax(rmax(d, dome, 2.4), 157.5 - z, 0.6) + 0.12 * n3(p / 14.0, 8, 2)

    def gm(P, N, mk):
        z = P[:, 2]; mk[:, 3] = 0.85 * sstep(z, 160, 185) * (1 - sstep(z, 240, 262)); mk[:, 1] = np.maximum(mk[:, 1], 0.8 * np.exp(-np.abs(z - 159) / 1.6) + 0.7 * np.exp(-np.abs(z - 254) / 1.5) + 0.35 * sstep(z, 262, 270)); return mk
    zero = lambda P: P * 0
    near = lambda nb, o: nb.mad(nb.inv(nb.sm(o[2], 0.008, 0.030)), 0.75, 0.15)
    M_B, M_F = metal('tool_blade', STEEL, 0.30, bright=near), metal('tool_brass', BRASS, 0.34, kind='turned')
    ps = [W.sdf_object('blade', blade, (-12, -8, -1), (12, 4, 135), 0.35, mats=[M_B], log=zero, probe=0.9), W.sdf_object('bolster', bolster, (-13, -14, 119), (13, 12, 142), 0.5, mats=[M_B], log=zero, probe=1.0),
          W.sdf_object('ferrule', ferrule, (-14, -16, 138), (14, 13, 161), 0.5, mats=[M_F], log=zero, probe=1.0), W.sdf_object('hoop', hoop, (-16, -18, 252), (16, 15, 266), 0.5, mats=[M_B], log=zero, probe=1.0),
          W.sdf_object('grip', grip, (-19, -21, 156), (19, 18, 274), 0.6, mats=[M_ASHT], log=log_of((0, 0, 0), (0, 0.01, 1), (0, 1, 0), (900, 16, 58)), grain=(0, 0, 1), masks=gm)]
    o = join('chisel', ps); o['grip'] = [0.0, -0.0016, 0.212]
    return o


# ------------------------------------------------------------------------------------------------ carpenter's pencil
def build_pencil():
    rg = np.random.default_rng(4); L = 158.0
    bar = lambda x, y: rmax(rmax(np.abs(x) - 7.2, np.abs(y) - 3.7, 2.2), (np.abs(x) + np.abs(y) * 1.5 - 10.6) * 0.55, 0.8)
    cuts = []
    for k, a in enumerate(np.linspace(0, 2 * np.pi, 9, endpoint=False) + rg.uniform(-0.12, 0.12, 9)):
        c, s = math.cos(a), math.sin(a); r = 1 / math.sqrt((c / 7.4) ** 2 + (s / 3.9) ** 2); Lc = rg.uniform(21, 27); r0 = 1 / math.sqrt((c / 1.5) ** 2 + (s / 0.55) ** 2)
        ang = math.atan2(r - r0, Lc); cuts.append((c * math.cos(ang), s * math.cos(ang), -math.sin(ang), r0 * math.cos(ang)))

    def f(p):
        x, y, z = XYZ(p); d = bar(x, y)
        for a, b, c, o in cuts:
            d = np.maximum(d, a * x + b * y + c * z - o + 0.10 * np.sin(z * 0.9 + 9 * o))
        d = rmax(d, z - L, 0.5)
        return np.maximum(d, 0.25 - z + 0.02 * x)

    def mk_(P, N, mk):
        x, y, z = P.T; paint = (bar(x, y) > -0.06) & (z < L - 0.4); lead = rmax(np.abs(x) - 2.1, np.abs(y) - 1.0, 0.4) < 0.05
        mk[:, 2] = paint.astype(float); mk[:, 3] = lead.astype(float)
        return mk

    def painted(nb, w, c):
        mm = nb.v('SCALE', nb.comb(*c['ob']), scale=1000.0); fine = nb.noise(nb.v('SCALE', mm, scale=1 / 1.8), 4.0, 0.7); blot = nb.noise(nb.v('SCALE', mm, scale=1 / 9.0), 3.0, 0.6)
        paint = nb.mul(nb.m('GREATER_THAN', c['wane'], 0.5), nb.inv(nb.sm(nb.add(nb.mul(c['edge'], 0.35), nb.mul(fine, 1.0)), 0.80, 0.86)))
        lead = nb.m('GREATER_THAN', c['hand'], 0.5)
        c['col'] = nb.mixc(paint, c['col'], nb.scalec(W.lin('#27466b'), nb.mad(nb.sub(blot, 0.5), 0.5, 1.0)))
        c['col'] = nb.mixc(lead, c['col'], (0.035, 0.035, 0.038)); c['rough'] = nb.mix(paint, c['rough'], nb.mad(blot, 0.2, 0.30)); c['rough'] = nb.mix(lead, c['rough'], 0.34)
        c['height'] = nb.add(nb.mul(c['height'], nb.inv(paint)), nb.mul(paint, 0.00006))
    S = dict(W.BEECH, bare=dict(late=W.lin('#d8a77c'), early=W.lin('#c08a5e'), pore=W.lin('#8a5a38'), tint=W.lin('#b57c52')), ring=1.6, pore_late=0.05, pore_early=0.08)
    mat = W.wood_material('tool_pencil', S, oil=0.0, coat=0.0, extra=painted, rough=(0.72, 0.7))
    o = W.sdf_object('pencil', f, (-8.5, -5, -0.5), (8.5, 5, L + 1), 0.30, mats=[mat], log=log_of((0, 0, 0), (0, 0.01, 1), (0, 1, 0), (50, 8, 40)), grain=(0, 0, 1), masks=mk_, probe=0.8, col=TOOLS)
    o['grip'] = [0.0, 0.0, 0.045]
    return o


# ------------------------------------------------------------------------------------------------ oil brush
def build_brush():
    rg = np.random.default_rng(8)
    wd = smooth_curve([58, 74, 92, 112, 140, 170, 196], [15.4, 15.0, 11.0, 8.6, 9.8, 11.2, 8.4]); th = smooth_curve([58, 74, 92, 112, 140, 170, 196], [6.2, 6.4, 6.6, 6.4, 6.0, 5.4, 4.2])

    def handle(p):
        x, y, z = XYZ(p); a, b = wd(z), th(z); d = (np.sqrt((x / a) ** 2 + (y / b) ** 2 + 1e-9) - 1) * b * 0.95; q = rmax(np.abs(x) - a, np.abs(y) - b, 4.4)
        d = 0.35 * d + 0.65 * q; hole = np.sqrt(x ** 2 + (z - 184) ** 2) - 3.0
        return smax(rmax(rmax(d, z - 195.0 + 0.03 * x ** 2, 3.0), 60.0 - z, 0.5), -hole, 1.2) + 0.08 * n3(p / 12.0, 2, 2)

    def tin(p):
        x, y, z = XYZ(p); q = rmax(np.abs(x) - 16.2, np.abs(y) - 6.9 + 0.5 * np.exp(-((z - 50) / 1.1) ** 2) + 0.5 * np.exp(-((z - 63) / 1.1) ** 2), 4.6)
        return rmax(rmax(q, z - 72.0, 0.4), 42.0 - z, 0.4)

    def hm(P, N, mk):
        mk[:, 3] = 0.8 * sstep(P[:, 2], 80, 110); mk[:, 1] = np.maximum(mk[:, 1], 0.8 * np.exp(-np.abs(P[:, 2] - 72) / 1.5)); return mk
    a = W.sdf_object('bh', handle, (-18, -9, 58), (18, 9, 198), 0.6, mats=[M_GRIP], log=log_of((0, 0, 0), (0, 0, 1), (0, 1, 0), (90, 6, 60)), grain=(0, 0, 1), masks=hm)
    b = W.sdf_object('bf', tin, (-18, -9, 40), (18, 9, 74), 0.5, mats=[metal('tool_tin', (0.50, 0.49, 0.46), 0.33, kind='turned')], log=lambda P: P * 0, probe=0.8)
    # hog bristle: 1500 hairs, a worn, slightly parted tip
    N = 1500; x0, y0 = rg.uniform(-1, 1, N), rg.uniform(-1, 1, N); k = np.maximum(np.abs(x0), np.abs(y0)); x0, y0 = x0 * 15.0, y0 * 5.4
    clump = np.round(x0 / 4.2 + rg.normal(0, 0.22, N)) * 4.2
    tipz = 2.0 + 0.020 * x0 ** 2 + np.abs(rg.normal(0, 1.5, N)); t = np.linspace(0, 1, 7)
    x1 = 0.80 * x0 + 0.30 * (clump - x0) + rg.normal(0, 0.5, N) + 0.5; y1 = 0.42 * y0 + rg.normal(0, 0.4, N)
    zz = 45.0 + (tipz - 45.0)[:, None] * t; bw = np.sin(np.pi * t * 0.8)[None] * rg.normal(0, 0.35, (N, 1))
    X = x0[:, None] + (x1 - x0)[:, None] * t ** 1.7 + bw + 1.2 * np.sin(np.pi * t)[None] * np.sign(x0)[:, None] * 0.35; Y = y0[:, None] + (y1 - y0)[:, None] * t ** 1.5 + bw * 0.6 + 0.5 * np.sin(np.pi * t)[None] * np.sign(y0)[:, None]
    r = 0.085 * (1 - 0.72 * t ** 2); A = np.array([0, 2.094, 4.189]); ph = rg.uniform(0, 6.28, N)
    V = np.stack([X[..., None] + r[None, :, None] * np.cos(A + ph[:, None, None]), Y[..., None] + r[None, :, None] * np.sin(A + ph[:, None, None]), np.repeat(zz[..., None], 3, 2)], -1)
    F = np.concatenate([W.grid_faces(7, 3) + 21 * i for i in range(N)])
    me = W.make_mesh('hair', V.reshape(-1, 3) * 0.001, [F]); me.shade_smooth()
    m, nb, out = W.new_mat('tool_bristle'); at = nb.attr('mask'); q = nb.new('ShaderNodeSeparateColor'); nb.L.new(at.outputs['Color'], q.inputs[0]); p = nb.new('ShaderNodeBsdfPrincipled')
    nb.put(p.inputs['Base Color'], nb.mixc(q.outputs[2], nb.mixc(q.outputs[0], W.lin('#8a6238'), W.lin('#e2c795')), W.lin('#7a5023'))); nb.put(p.inputs['Roughness'], 0.42); nb.L.new(p.outputs[0], out.inputs[0])
    mk = np.zeros((N, 7, 3, 4)); mk[..., 0] = rg.uniform(0.2, 1, N)[:, None, None]; mk[..., 2] = np.clip((t - 0.45) * 1.8, 0, 1)[None, :, None] * 0.85
    W.put_attr(me, 'mask', mk.reshape(-1, 4), 'POINT'); W.put_attr(me, 'log', np.zeros((N * 21, 3)), 'POINT'); W.put_attr(me, 'grain', np.tile([0, 0, 1.0], (N * 21, 1)), 'POINT')
    h = W.obj('hair', me, None, [m])
    o = join('brush', [a, b, h]); o['grip'] = [0.0, 0.0, 0.125]
    return o


# ------------------------------------------------------------------------------------------------ the bar clamp
def build_clamp():
    zero = lambda P: P * 0; BAR = 560.0; ARM = 92.0; blue = W.lin('#24384a')
    M_P, M_BAR, M_SC = metal('tool_clamp_paint', (0.30, 0.29, 0.28), 0.42, paint=blue), metal('tool_clamp_bar', (0.27, 0.262, 0.25), 0.40), metal('tool_screw', (0.33, 0.32, 0.30), 0.33, kind='turned')

    def bar(p):
        x, y, z = XYZ(p); b = rbox(p, (BAR / 2 - 24, 0, ARM), (BAR / 2, 4.1, 13.0), 1.0)
        teeth = 0.45 * (0.5 + 0.5 * np.cos(2 * np.pi * x / 4.0)) * sstep(z, ARM + 11.0, ARM + 12.5)       # the serrations the slide bites on
        return b + teeth

    def arm(p, s):
        """a cast arm from the bar (z = ARM) to its pad (z = 0); s = +1 the jaw looks to +x"""
        x, y, z = XYZ(p); X = x * s; t = np.clip(z / ARM, -0.2, 1.3)
        web = rmax(rmax(np.abs(y) - (4.6 + 1.2 * t), X - (-6.0 - 1.0 * t), 1.5), -X - (22.0 + 13.0 * np.clip(t, 0, 1) ** 1.6), 1.5); web = rmax(rmax(web, -9.0 - z, 2.0), z - ARM - 16.0, 2.0)
        rib = rmax(rmax(np.abs(y) - (8.8 + 1.0 * t), np.abs(X + 27.0 + 14 * np.clip(t, 0, 1) ** 1.6) - 4.6, 2.0), np.maximum(-6 - z, z - ARM - 14), 2.0)
        rib2 = rmax(rmax(np.abs(y) - (8.2 + 1.0 * t), np.abs(X + 9.0 + 1.5 * t) - 3.6, 2.0), np.maximum(-10 - z, z - ARM - 14), 2.0)
        boss = rbox(p * (1, 1, 1), (-s * 25.0, 0, ARM), (24.0, 9.8, 19.5), 4.0)
        return smin(smin(web, smin(rib, rib2, 3.0), 3.0), boss, 6.0)

    def fixed(p):
        x, y, z = XYZ(p); d = arm(p, 1.0); pad = turned_sdf(-x, np.sqrt(y ** 2 + z ** 2), lambda q: 14.0 + 0 * q, 0.0, 9.0, 1.4)
        return smax(smin(d, pad, 3.0), -np.maximum(np.maximum(np.abs(y) - 4.3, np.abs(z - ARM) - 13.2), -99), 0.5)

    def slide(p):
        x, y, z = XYZ(p); d = arm(p + np.array([-34.0, 0, 0]), -1.0); nut = turned_sdf(x, np.sqrt(y ** 2 + z ** 2), lambda q: 13.0 + 0 * q, 32.0, 72.0, 2.0)
        d = smin(d, nut, 5.0); d = smax(d, -(np.sqrt(y ** 2 + z ** 2) - 6.6), 0.6)
        return smax(d, -np.maximum(np.abs(y) - 4.35, np.abs(z - ARM) - 13.3), 0.5)

    def screw(p):
        x, y, z = XYZ(p); r = np.sqrt(y ** 2 + z ** 2); a = np.arctan2(z, y); ph = np.mod(x / 3.0 - a / (2 * np.pi), 1.0); tri = np.abs(ph - 0.5) * 2
        rod = turned_sdf(x, r, lambda q: 0 * q + 5.35 + 0.95 * sstep(tri, 0.25, 0.75), 12.0, 176.0, 0.6) * 0.8
        foot = turned_sdf(x, r, smooth_curve([0, 3, 8, 12, 17], [13.0, 13.0, 9.2, 7.6, 7.2]), 0.4, 16.0, 1.0)
        return smin(rod, foot, 0.8)

    def grip(p):
        x, y, z = XYZ(p); r = np.sqrt(y ** 2 + z ** 2); a = np.arctan2(z, y); f = smooth_curve([150, 158, 190, 222, 246, 254], [9.4, 13.0, 15.4, 14.6, 12.6, 10.4])
        return rmax(rmax((r - f(x) - 0.55 * np.cos(8 * a)) * 0.9, x - 252.0 + 0.010 * r ** 2, 3.0), 151.0 - x, 1.2) + 0.1 * n3(p / 12.0, 3, 2)

    def gm(P, N, mk):
        mk[:, 3] = 0.85; mk[:, 1] = np.maximum(mk[:, 1], 0.7 * np.exp(-np.abs(P[:, 0] - 151) / 2)); mk[:, 0] *= 0.6; return mk
    o = join('clamp', [W.sdf_object('fx', fixed, (-62, -17, -18), (2, 17, ARM + 23), 0.9, mats=[M_P], log=zero), W.sdf_object('bar', bar, (-27, -6, ARM - 15), (BAR - 20, 6, ARM + 15), 0.8, mats=[M_BAR], log=zero, probe=1.2)])
    s = W.sdf_object('clamp_slide', slide, (-6, -17, -18), (92, 17, ARM + 23), 0.9, mats=[M_P], log=zero, col=TOOLS)
    k = join('clamp_screw', [W.sdf_object('sc', screw, (-1, -15, -15), (180, 15, 15), 0.45, mats=[M_SC], log=zero, probe=1.0),
                             W.sdf_object('gr', grip, (149, -18, -18), (256, 18, 18), 0.7, mats=[M_ASHT], log=log_of((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 14, 60)), masks=gm)])
    s.parent = o; k.parent = s; s.location = (0.420, 0, 0); k.location = (0.0, 0, 0)
    for l in (o, s, k):
        l.data.name = l.name
    return o


# ------------------------------------------------------------------------------------------------ the rag
def build_cloth():
    """a square of linen folded in half and in half again, let fall and settle"""
    n = 121; S = 300.0; u = np.linspace(-0.5, 0.5, n) * S; U, V = np.meshgrid(u, u, indexing='ij'); rg = np.random.default_rng(3)

    def fold(a, h, r, at=0.0):
        """fold at a = at: beyond it the sheet turns back over itself, r above; h is the height already there"""
        s = a - at; R = r - h; ang = np.clip(s / np.maximum(R, 0.4), 0, np.pi)
        return np.where(s <= 0, a, np.where(s < np.pi * R, at + R * np.sin(ang), at - (s - np.pi * R))), np.where(s <= 0, h, np.where(s < np.pi * R, r - R * np.cos(ang), 2 * r - h))
    X, Z = fold(U + 0.03 * V, np.zeros_like(U), 2.4, 2.0)
    Y, Z = fold(V + 0.05 * U + 2.5 * np.sin(U / 60), Z, 6.6, -4.0)
    P = np.stack([X + 75, Y + 75, Z + 1.5], -1).reshape(-1, 3)
    P[:, 2] += 0.5 * n3(P / 30.0, 5, 2) * (P[:, 2] > 3)
    me = W.make_mesh('cloth', P * 0.001, [W.grid_faces(n, n, closed_v=False)])
    uv = np.stack([U.ravel(), V.ravel()], 1)[W.loops(me)] / S + 0.5; me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    o = W.obj('cloth', me, TOOLS); store = os.path.join(HERE, 'sim', 'cloth.npy')
    if os.path.exists(store):                                                     # settled once; delete the file to let it fall again
        c = np.load(store).astype(float)
    else:
        c = settle(o); np.save(store, c.astype(np.float32))
    return dress(o, me, c)


def settle(o):
    bpy.ops.mesh.primitive_plane_add(size=1.0); fl = bpy.context.object; fl.modifiers.new('c', 'COLLISION'); fl.collision.thickness_outer = 0.0008; fl.collision.cloth_friction = 20
    md = o.modifiers.new('cloth', 'CLOTH'); st, co = md.settings, md.collision_settings
    st.quality = 8; st.mass = 0.24; st.tension_stiffness = st.compression_stiffness = 22; st.shear_stiffness = 6; st.bending_stiffness = 0.14; st.air_damping = 2.5
    st.use_internal_springs = False; co.use_self_collision = True; co.self_distance_min = 0.0009; co.distance_min = 0.0009; co.collision_quality = 5; co.self_friction = 12
    st.shrink_min = -0.035; sc.gravity = (0, 0, -9.81); sc.frame_start, sc.frame_end = 1, 55; md.point_cache.frame_end = 55
    for f in range(1, 56):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); c = W.coords(o.evaluated_get(dg).to_mesh()); o.modifiers.clear(); bpy.data.objects.remove(fl); sc.frame_set(1)
    return c


def dress(o, me, c):
    """0.7 mm of linen, its hem turned and stitched, its oil stains"""
    c[:, 2] -= c[:, 2].min(); c[:, :2] -= (c[:, :2].min(0) + c[:, :2].max(0)) / 2
    print('CLOTH', (c.max(0) - c.min(0)).round(4)); me.vertices.foreach_set('co', c.astype(np.float32).ravel()); me.update()
    sb = o.modifiers.new('s', 'SUBSURF'); sb.levels = sb.render_levels = 1; so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = 0.0007; so.offset = 0
    m, nb, out = W.new_mat('tool_linen'); d = os.path.join(CACHE, 'rough_linen_2k'); uvn = nb.new('ShaderNodeTexCoord').outputs['UV']; mp = nb.new('ShaderNodeMapping'); nb.L.new(uvn, mp.inputs[0]); mp.inputs['Scale'].default_value = (1.7, 1.7, 1)

    def tx(k, cs):
        im = bpy.data.images.load(os.path.join(d, k)); im.colorspace_settings.name = cs; im.pack(); im.filepath = '//' + k; i = nb.new('ShaderNodeTexImage', image=im); nb.L.new(mp.outputs[0], i.inputs[0]); return i.outputs[0]
    col = nb.v('MULTIPLY', tx('rough_linen_diff.jpg', 'sRGB'), (1.10, 1.05, 0.96)); u3 = nb.sep(uvn)
    b1 = nb.noise(nb.v('SCALE', uvn, scale=3.1), 4.0, 0.6); b2 = nb.noise(nb.v('SCALE', uvn, scale=11.0), 4.0, 0.65)
    oil = nb.mul(nb.sm(nb.add(b1, nb.mul(nb.sub(b2, 0.5), 0.35)), 0.50, 0.60), 0.80)
    col = nb.mixc(oil, col, nb.v('MULTIPLY', col, (0.52, 0.34, 0.16))); col = nb.mixc(nb.mul(nb.sm(b2, 0.62, 0.70), 0.35), col, W.lin('#4a3320'))
    hem = nb.mn(nb.mn(u3[0], nb.inv(u3[0])), nb.mn(u3[1], nb.inv(u3[1]))); st_ = nb.mul(nb.m('LESS_THAN', nb.m('ABSOLUTE', nb.sub(hem, 0.022)), 0.0016), nb.m('GREATER_THAN', nb.m('SINE', nb.mul(nb.add(u3[0], u3[1]), 700.0)), -0.3))
    col = nb.mixc(nb.mul(st_, 0.6), col, (0.62, 0.55, 0.42))
    nm = nb.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1.0; nb.L.new(tx('rough_linen_normal.jpg', 'Non-Color'), nm.inputs[1]); p = nb.new('ShaderNodeBsdfPrincipled')
    bp = nb.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 1.0; nb.put(bp.inputs['Height'], nb.add(nb.mul(nb.m('LESS_THAN', hem, 0.026), 0.0004), nb.mul(st_, -0.0002))); nb.L.new(nm.outputs[0], bp.inputs['Normal'])
    nb.put(p.inputs['Base Color'], col); nb.put(p.inputs['Roughness'], nb.mix(oil, 0.92, 0.62)); nb.L.new(bp.outputs[0], p.inputs['Normal']); nb.put(p.inputs['Sheen Weight'], 0.15); nb.L.new(p.outputs[0], out.inputs[0])
    me.materials.append(m); me.shade_smooth(); o['grip'] = [0.0, 0.0, 0.006]
    return o


M_BEECH_M = W.wood_material('tool_beech_mallet', 'beech', relief=0.30, extra=handled(0.55, 0.12, stain=0.35), rough=(0.6, 0.50), coat=0.12)
for name, f in dict(plane=build_plane, mallet=build_mallet, chisel=build_chisel, pencil=build_pencil, brush=build_brush, clamp=build_clamp, cloth=build_cloth).items():
    if ONLY and name not in ONLY:
        continue
    t = time.time(); o = f(); d = W.coords(o.data)
    print('TOOL', name, 'faces', len(o.data.polygons), 'size mm', ((d.max(0) - d.min(0)) * 1000).round(1), round(time.time() - t, 1), 's', flush=True)
for i in list(bpy.data.images):
    if i.users == 0:
        bpy.data.images.remove(i)
# how a hand meets them: the middle of the palm, the line the fingers close round (object space), its half thickness (front-back, side) in metres
for n, k, at, ax, r in (('plane', 'grip', (-0.190, 0.0, 0.107), (0.06, 0.0, 1.0), (0.015, 0.0130)), ('plane', 'grip_left', (0.096, 0.0, 0.105), (0.06, 0.0, 1.0), (0.0164, 0.0164)), ('mallet', 'grip', (0, 0, 0), (0, 0, 1), (0.0135, 0.0117)),
                        ('chisel', 'grip', (0, -0.0016, 0.212), (0, 0, 1), (0.016, 0.016)), ('pencil', 'grip', (0, 0, 0.045), (0, 0, 1), (0.0072, 0.0037)), ('brush', 'grip', (0, 0, 0.125), (0, 0, 1), (0.0090, 0.0063)),
                        ('cloth', 'grip', (0, 0, 0.006), (1, 0, 0), (0.030, 0.008)), ('clamp_screw', 'grip', (0.200, 0, 0), (1, 0, 0), (0.0155, 0.0155))):
    if n in bpy.data.objects:
        o = bpy.data.objects[n]; v = np.array(ax, float); o[k], o[k + '_axis'], o[k + '_radius'] = list(at), [float(q) for q in v / np.linalg.norm(v)], list(r)
# laid out on a bench top for the file's own view; each origin is its working point, so move them freely
for n, l, r in (('plane', (0, 0, 0), (0, 0, 0)), ('mallet', (0.10, -0.24, 0.0325), (0, math.pi / 2, 0)), ('chisel', (-0.22, -0.16, 0.0145), (0, -math.pi / 2, 0)), ('pencil', (0.20, -0.13, 0.0038), (math.pi / 2, 0, 1.2)),
                ('brush', (-0.30, -0.30, 0.0072), (math.pi / 2, 0, -0.5)), ('cloth', (0.32, 0.10, 0), (0, 0, 0.3)), ('clamp', (-0.25, 0.24, 0.0105), (math.pi / 2, 0, 0))):
    if n in bpy.data.objects:
        o = bpy.data.objects[n]; o['rest_loc'] = list(l); o['rest_rot'] = list(r)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'tools.blend' if not ONLY else 'build/tools_part.blend'), compress=True)
print('TOOLS OK', round(time.time() - t00, 1), 's')
