"""THE MACHINE'S CLOCKWORK: where every rigid part of the tower / the hostile bench is, pose by pose (on threes). Plain numpy, millimetres in, metres out.

The tower is two half shells hinged at the foot. Closed, they stand 125 tall with their concrete faces shut against each other. Open, they fall left and right and are
the bench: the concrete is the seat, the outer walls are its underside, the legs swing out of them, three red wedges come up through the seat.
Local frame of the tower: x right, y away, z up, origin at the hinge on the bench top."""
import numpy as np
from moves import XC, TILT, ZS, LEN, DEEP, WX, WB, WH, LEAN, table
W2, D2, TALL = 24.0, 30.0, 125.0                                                          # half width, half depth, height
ZB = (0.0, 32.0, 63.0, 94.0, 125.0); LIFT = 7.0                                                       # the four storeys
R = np.radians; ZH = ZS - LIFT / np.cos(R(TILT))                                               # the hinge lies under the concrete's top
def T(x=0, y=0, z=0): M = np.eye(4); M[:3, 3] = x, y, z; return M
def RY(a): c, s = np.cos(R(a)), np.sin(R(a)); M = np.eye(4); M[0, 0] = c; M[0, 2] = s; M[2, 0] = -s; M[2, 2] = c; return M
def RZ(a): c, s = np.cos(R(a)), np.sin(R(a)); M = np.eye(4); M[0, 0] = c; M[0, 1] = -s; M[1, 0] = s; M[1, 1] = c; return M
def RX(a): c, s = np.cos(R(a)), np.sin(R(a)); M = np.eye(4); M[1, 1] = c; M[1, 2] = -s; M[2, 1] = s; M[2, 2] = c; return M
def S(x=1, y=1, z=1): return np.diag([x, y, z, 1.0])
def step(t, table):
    """the value set at the last pose at or before t"""
    v = table[0][1]
    for a, b in table:
        if t >= a - 1e-6: v = b
    return np.array(v, float)
LAND = (68.375, 68.875, 69.125, 69.375, 69.625)                                           # four blocks and the roof, on the pizzicato
FLY = ((10, 0, 46, 22, 7), (-14, 0, 40, -24, -8), (16, -4, 38, 20, 9), (-10, 0, 36, -18, -7), (8, 0, 34, 14, 10))   # where each hangs one pose earlier: x y z, turn, tilt
SPIKES = 6; ZSP = (40.0, 55.0, 71.0, 86.0, 102.0, 117.0)
def spike_out(t, k):
    """how far spike k stands out of the wall, mm"""
    a = 70.0 + .125 * ((SPIKES - 1 - k) // 2)                                             # from the top down, two at a time
    if t < a - 1e-6: return 0.0
    if t < 70.70: return 9.0 if t < a + .124 else 7.0
    return float(step(t, ((70.70, 50 + 3 * ((k * 7) % 4)), (70.875, 46), (71.0, 48), (71.125, 47), (71.5, 30), (71.75, 12), (71.875, 7), (72.0, 0))))
def hinge(t): return step(t, ((68, (0, 0, 0)), (72.0, (0, 0, .8)), (72.125, (-15, 17, 3)), (72.25, (-47, 55, 17)), (72.375, (-86, 94, 34)), (72.5, (-79.5, 100.5, ZH + 6)), (72.625, (-80.9, 95.9, ZH)), (72.75, (-83.1, 98.1, ZH)), (72.875, (-82.5, 97.5, ZH)))) if t >= 71.9 else np.zeros(3)
def leg(t): return step(t, ((68, 0), (72.25, 20), (72.375, 5), (72.5, 98), (72.625, 88), (72.75, 90)))                                   # flat on the table they are pressed shut, then they kick it up
def lift(t): return float(step(t, ((68, 0), (72.125, 2.5), (72.25, 3.5), (72.375, 5.0), (72.5, 8.6), (72.625, 6.6), (72.75, 7.0))))           # the concrete comes up out of its tray
def wedge(t, k): return float(step(t, (((68, 0), (72.5, .55), (72.625, 1.14), (72.75, .97), (72.875, 1.0)), ((68, 0), (72.5, .30), (72.625, 1.08), (72.75, 1.06), (72.875, 1.0)), ((68, 0), (72.625, .62), (72.75, 1.12), (72.875, .97), (73.0, 1.0)))[k]))
def lamp(t):
    """the red lamp's level; it is pleased with every fall"""
    return float(step(t, ((68, 0), (70.0, 1.7), (70.125, .7), (70.25, 1.0), (70.5, 1.1), (70.625, 1.4), (70.75, 2.6), (70.875, 1.8), (71.0, 2.4), (71.125, 1.5), (71.375, 1.0), (72.0, 2.2), (72.125, 1.2), (72.625, .9), (73.5, 1.9), (73.625, 1.3), (73.75, .9), (75.5, 2.0), (75.625, 1.4), (75.75, .9))))
def windows(t):
    """they come on one by one, from the left; they flicker while it folds"""
    return [float(step(t, ((68, 0), (69.625 + .125 * k, 1.35), (69.75 + .125 * k, .9), (69.875 + .125 * k, 1.0), (70.75, 1.5), (71.0, 1.0), (72.0, .7), (72.25, .0 if k % 3 else .5), (72.5, .8)))) for k in range(4)]
def chimney(t): return float(step(t, ((68, 0), (71.75, -2), (71.875, -15), (72.0, -31))))   # it slides down into the roof
def knock(t):
    """the whole thing jumps when something hits it: x, z, tilt"""
    return step(t, ((68, (0, 0, 0)), (68.875, (0, 0, .5)), (69.0, (0, 0, 0)), (69.375, (0, 0, -.5)), (69.5, (0, 0, 0)), (70.75, (2.5, 0, 2.0)), (70.875, (.6, 0, -.7)), (71.0, (0, 0, .2)), (71.125, (0, 0, 0)), (71.75, (.4, 0, .3)), (71.875, (-.5, 0, -.5)), (72.0, (.8, 0, 1.2)), (72.125, (0, 0, 0)), (72.75, (0, -.5, -.35)), (72.875, (0, .2, .1)), (73.0, (0, 0, 0)), (73.125, (.3, -.3, .2)), (73.25, (.4, -.4, .25)), (73.375, (.5, -.3, .5)), (73.5, (0, 0, 0)), (74.625, (0, -.4, .2)), (74.75, (0, 0, 0)), (75.125, (-.3, .2, -.2)), (75.25, (0, 0, 0))))
_LOW = {}
def low_points():
    """the points a part could stand on (mm, its own space): the outermost ones of every part that ever touches the table"""
    if not _LOW:
        import machine_mesh as MM
        for n in ('block1_L', 'block1_R', 'block4_L', 'block4_R', 'roof_L', 'roof_R', 'leg_L', 'leg_R'):
            h, k = n[-1], n[:-2]; V = (MM.leg(h) if k == 'leg' else MM.roof(h) if k == 'roof' else MM.block(int(k[5]) - 1, h)).get()[0]; q = np.random.default_rng(1).normal(size=(500, 3)); _LOW[n] = V[np.unique((V @ q.T).argmax(0))]
    return _LOW
def over_table(P, names):
    """how high the lowest point of these parts is over the real table (mm; negative: in it)"""
    return min(float((W[:, 2] - table(W[:, 0], W[:, 1])).min()) for n in names if P[n][1] for W in [low_points()[n] @ P[n][0][:3, :3].T + P[n][0][:3, 3]])
def pose(t):
    """t -> {part: (matrix in metres, shown)}; the whole thing stands on the table: its lowest foot touches, nothing is ever in the wood"""
    out = parts_at(t); lift_ = 0.
    if t >= LAND[0]:
        d = over_table(out, ('block1_L', 'block1_R') if t < 72.1 else list(low_points())); lift_ = -d if d < 0 or t < 72.1 or t >= 72.62 else 0.
    return {k: (np.block([[M[:3, :3], (M[:3, 3:] + [[0], [0], [lift_]]) * .001], [np.zeros((1, 3)), np.ones((1, 1))]]), v) for k, (M, v) in out.items()}
def parts_at(t):
    """the same in millimetres, as the tables above say"""
    out = {}; kx, kz, kr = knock(t); kr = kr + (LEAN if t >= 72.62 else 0.); base = T(XC + kx, 0, kz) @ RY(kr); aL, aR, zh = hinge(t); H = base @ T(0, 0, zh); L, Rr = H @ RY(aL), H @ RY(aR); opened = t >= 72.1
    for b in range(4):
        fly = T(); shown = t >= LAND[b] - (.126 if b else .26)                                  # (the first one hangs there from the first picture of the shot on)
        if t < LAND[b] - 1e-6: x, y, z, a, r = FLY[b]; fly = T(x, y, z) @ T(0, 0, ZB[b] + 15) @ RY(r) @ RZ(a) @ T(0, 0, -ZB[b] - 15)
        elif t < LAND[b] + .124: fly = RZ((2.2, -2.6, 2.0, -2.2)[b])
        for s, M in (('L', L), ('R', Rr)): out[f'block{b + 1}_{s}'] = (M @ fly, shown)
    shown = t >= LAND[4] - .126; fly = T()
    if t < LAND[4] - 1e-6: x, y, z, a, r = FLY[4]; fly = T(x, y, z) @ T(0, 0, TALL) @ RY(r) @ RZ(a) @ T(0, 0, -TALL)
    for s, M in (('L', L), ('R', Rr)): out[f'roof_{s}'] = (M @ fly, shown)
    out['chimney'] = (Rr @ fly @ T(0, 0, chimney(t)), shown and t < 72.4)
    out['hinge'] = (H, opened); up = lift(t)
    for s, M, g in (('L', L, 1), ('R', Rr, -1)): out[f'slab_{s}'] = (M @ T(g * up, 0, 0), t >= 72.1)
    for b in range(4):
        for s in 'LR': m, shown = out[f'block{b + 1}_{s}']; out[f'lid{b + 1}_{s}'] = (m, shown and t < 72.0)
    for k in range(SPIKES): e = spike_out(t, k); out[f'spike{k + 1}'] = (L @ T(-W2 + 52 - e, 0, ZSP[k]), e > .5); out[f'rod{k + 1}'] = (out[f'spike{k + 1}'][0], e > 44)                       # its own point is at x = -52
    lg = leg(t); up4 = out['block4_L'][0], out['block4_R'][0]; out['leg_L'] = (up4[0] @ T(-W2 - 1.2, 0, 101) @ RY(lg * (90 - TILT) / 90), out['block4_L'][1]); out['leg_R'] = (up4[1] @ T(W2 + 1.2, 0, 101) @ RY(-lg * (90 + TILT) / 90), out['block4_R'][1])                                   # they hang on the top storey and come with it
    st = H @ RY(TILT) if opened else H; tl, tr = aL + 90, aR - 90                              # how much each half slopes at this moment
    for k in range(3):                                                                         # once a divider is through the seat it stands on its own half (the middle one on both), plate and bolts on top of the concrete
        u = wedge(t, k); on_ = st @ T(WX[k], 0, LIFT) if t < 72.6 else H @ RY((tl, (tl + tr) / 2, tr)[k]) @ T(WX[k], 0, up + (18.6 * np.tan(R(max(0, tl - tr) / 2)) if k == 1 else 0)); out[f'wedge{k + 1}'] = (on_ @ S(1, 1, max(u, .01)), u > .02)
    return out
