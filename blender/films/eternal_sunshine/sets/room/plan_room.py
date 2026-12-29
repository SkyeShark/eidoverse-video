"""the measures of the room, shared by the maps, the builder and room.py (metres, z up, sea = north = +y). No Blender in here."""
import json, math, os, random
HERE = os.path.dirname(os.path.abspath(__file__))
X, Y, Z, WALL = 2.6, 2.0, 2.55, .16                                                         # inside: -X..X, -Y..Y, 0..Z
WIN_X, WIN_W, SILL, HEAD = (-1.3, 1.3), 1.30, .86, 2.12                                     # clear opening of the two windows
DOOR_Y, DOOR_W, DOOR_H = -.30, .86, 2.03
STEP = 2 * X + WALL                                                                         # one room to the next in the chain: 5.36
BOARD, FLOOR_BOARDS = 5.2 / 50, 23                                                          # wall boards 104 mm (25 to a module of 2.6 m), 23 floor boards across 4 m
DESK = dict(x=-1.3, y=1.62, w=1.30, d=.66, z=.74); TYPER = dict(x=-1.3, y=1.55, w=.34, d=.36); LAMP_FOOT = (-.80, 1.76, .085)
SHELF = dict(x0=1.0, x1=2.5, d=.28, h=2.10, t=.022, boards=(.090, .440, .800, 1.140, 1.480, 1.800))        # upper faces of the boards
BED = dict(x0=-2.5, x1=-.5, y0=-1.95, y1=-1.05); RUG = dict(x=.30, y=.05, w=1.75, d=1.10, rot=-3.0); RADIATOR = dict(x=1.3, y=1.86, w=.98, h=.62)
WALL_CLOCK = (.60, 1.62, .150)                                                              # by the front door: y, z, radius
COAT = [(-1.17, .532), (-1.214, .532), (-1.222, .624), (-1.232, .638), (-1.418, .624), (-1.45, .63), (-1.458, .62), (-1.518, .612), (-1.534, .692), (-1.536, .912), (-1.524, 1.026), (-1.492, 1.166), (-1.486, 1.222), (-1.462, 1.264), (-1.454, 1.36), (-1.424, 1.428), (-1.392, 1.536), (-1.366, 1.592), (-1.326, 1.638), (-1.322, 1.676), (-1.304, 1.734), (-1.288, 1.754), (-1.192, 1.752), (-1.186, 1.708), (-1.168, 1.666), (-1.11, 1.256), (-1.082, 1.008), (-1.084, .942), (-1.074, .916), (-1.044, .646), (-1.048, .574)]        # its outline on the east wall (y, z)
CHAIR = (-1.3, .95); MUG = (-1.80, 1.46, .040); JAR = (-1.80, 1.80, .042)
def sheets():
    for p in (os.path.join(HERE, '..', '..', 'papers', 'layout.json'), os.path.join(HERE, 'layout.json')):
        if os.path.exists(p): return json.load(open(p))
def pins():
    """where the pins go through the sheets: one in the middle of the top edge, or two in the upper corners. (x, z, id, i)"""
    out = []
    for s in sheets():
        a, b = math.cos(math.radians(s['rot'])), math.sin(math.radians(s['rot'])); up = s['h'] / 2 - .010
        for i, along in enumerate([0.0] if s['pins'] == 1 else [-s['w'] / 2 + .013, s['w'] / 2 - .013]): out.append((s['x'] + along * a - up * b, s['z'] + along * b + up * a, s['id'], i))
    return out
def books(seed=5):
    """every book on the shelf: board, x, thickness, height, depth, lean (degrees), kind. The dust has their places too"""
    r = random.Random(seed); L = []; S = SHELF; ins0, ins1 = S['x0'] + S['t'] + .004, S['x1'] - S['t'] - .004
    rows = {1: [(.02, 14), (.86, 7)], 2: [(.06, 15), (1.12, 5)], 3: [(.0, 9), (.62, 9)], 4: [(.10, 8), (.80, 11)], 5: [(.30, 6)]}                    # board: (start, how many)
    for b, groups in rows.items():
        top = (S['boards'][b + 1] if b + 1 < len(S['boards']) else S['h'] + .02) - S['t'] - S['boards'][b]
        for start, n in groups:
            x = ins0 + start; tall = r.uniform(.70, .86) * top
            for i in range(n):
                t = r.choice([.016, .019, .022, .026, .031, .037, .044]); h = min(top - .03, max(.155, r.gauss(tall, .022))); d = min(.205, h * r.uniform(.66, .76))
                last = i == n - 1 and x + t + .11 < ins1; lean = r.uniform(9, 15) if last and r.random() < .75 else 0.0                                       # the last of a row leans on the others
                if x + t > ins1 - .004: break
                L.append(dict(board=b, x=round(x + t / 2, 4), t=t, h=round(h, 4), d=round(d, 4), back=round(r.uniform(.0, .022), 4), lean=round(lean, 2), kind=r.choice('cccccpph'), seed=r.randrange(9999))); x += t + r.uniform(.0004, .0016)
    for b, x, n in ((2, .80, 3), (4, .50, 2)):                                                       # some lie
        z = 0
        for i in range(n): t = r.choice([.022, .028, .034]); L.append(dict(board=b, x=round(ins0 + x + r.uniform(-.006, .006), 4), t=t, h=round(.215 - .012 * i, 4), d=round(.155 - .008 * i, 4), back=.03, lean=0, lie=round(z, 4), turn=round(r.uniform(-5, 5), 2), kind='c', seed=r.randrange(9999))); z += t
    return L
