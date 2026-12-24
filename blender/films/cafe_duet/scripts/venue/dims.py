"""dims.py: every measure that two parts must agree on. Metres; x to the right, y away from the open water and into the gorge, z up; the lake lies at z = 0. +y is compass 278 (where the moon went down that night)."""
import math
T = 1.5                                       # top of the round stone terrace
R, YT = 15.0, -1.55                           # its radius, the y of its middle
F = T + .32                                   # top of the stage boards
X, XI, GX = 7.2, 4.75, 2.05                   # column lines: outer, inner, beside the moon gate
YB, YW, YA, YF = 6.7, 4.25, -1.1, -10.1       # back of the veranda, wall with the gate, front of the two arms, front edge of the stage
YM = (YW + YA) / 2
L1 = F + 3.45                                 # gallery floor
L2 = L1 + 2.85                                # top of the upper columns
H1, H2 = L1 - F, L2 - L1
RC, EV = .17, 1.35                            # column radius below, overhang of the eaves
K = .072                                      # the carpenter's module, the width of a bracket arm ("mouth"); everything timber is counted in it
DG = 7.2 * K                                  # height of a bracket set
TE = .025                                     # how deep a tenon goes
GE = .27                                      # how far the gallery boards run past the columns
GO = GE - .07                                 # the line of the gallery railing outside the columns
SX, SW = (X + XI) / 2, .82                    # stairs: middle line, half width
MZ, MR = F + 1.50, 1.30                       # moon gate: height of its middle, radius of the opening
tx, ty, ZT = -.45, -8.15, F                   # the table for two: where they were married
ZTOP = ZT + .757                              # its top
INNER = [(s * XI, y) for s in (-1, 1) for y in (YW, YM, YA)] + [(s * GX, YW) for s in (-1, 1)]
OUTER = [(s * X, y) for s in (-1, 1) for y in (YB, YW, YM, YA)] + [(s * 2.4, YB) for s in (-1, 1)]
COLS = INNER + OUTER
PILLARS = [((R - 1.35) * math.cos(math.radians(a)), YT + (R - 1.35) * math.sin(math.radians(a))) for a in (-140, -108, -72, -40, 2, 58, 122, 178)]      # the lantern pillars on the terrace
HANGING = [(-3.05, YA), (0., YA), (3.05, YA)]      # the lanterns under the long front beam
BOAT_AT, BOAT_TURN = (-21., -11., 0.), .25
# which columns carry a beam between them; the first three are the back
BAYS = [((-X, YB), (-2.4, YB)), ((-2.4, YB), (2.4, YB)), ((2.4, YB), (X, YB)), ((-X, YW), (-XI, YW)), ((-XI, YW), (-GX, YW)), ((-GX, YW), (GX, YW)), ((GX, YW), (XI, YW)), ((XI, YW), (X, YW))]
for s in (-1, 1): BAYS += [((s * X, a), (s * X, b)) for a, b in ((YA, YM), (YM, YW), (YW, YB))] + [((s * XI, a), (s * XI, b)) for a, b in ((YA, YM), (YM, YW))] + [(tuple(sorted((s * XI, s * X)))[0:1] + (YA,), tuple(sorted((s * XI, s * X)))[1:2] + (YA,))]
del s
