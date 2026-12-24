"""anim_roof.py: the bells at the four corners in the evening wind. pose(t, wind=1.) sets bell_0..3 and clapper_0..3 (roof.py) for the second t of the film and returns what it touched; a pure function of t.
0 right front, 1 right back, 2 left back, 3 left front: the bell of the film's shot. Its clapper touches the rim at 35.2, 35.9 and 36.5 s, now on one side, now on the other; before and after it only stirs, the other three hardly move."""
import bpy, math
TOUCH = math.radians(5.75)      # the cross of the clapper (.052 long, .165 under the hook) meets the inside of the rim (.069) at this angle to the bell
HITS = (35.2, 35.9, 36.5)
WAY = ((.80, .60), (.6, -.8), (-.7, .7), (.85, .52))      # the way each one swings: the shot sees bell 3 from the right front, it swings across the picture
def beat(t):
    """half swings done: a whole number at every touch; evenly on before and after"""
    a, b, c = HITS
    return (t - a) / .70 if t < a else (t - a) / (b - a) if t < b else 1 + (t - b) / (c - b) if t < c else 2 + (t - c) / .66
def pose(t, wind=1.):
    out = []
    for i, (ux, uy) in enumerate(WAY):
        b, c = bpy.data.objects.get(f'bell_{i}'), bpy.data.objects.get(f'clapper_{i}')
        if not b or not c: continue
        if i == 3: env = .22 + .78 * (math.exp(-((HITS[0] - t) / 1.1) ** 2) if t < HITS[0] else 1. if t < HITS[-1] else math.exp(-((t - HITS[-1]) / 1.5) ** 2)); ph = math.pi * beat(t)
        else: env = .13 + .05 * math.sin(.41 * t + 2 * i); ph = math.tau * (.74 + .03 * i) * t + 1.7 * i
        k = min(1., env) * wind; rel = TOUCH * k * math.cos(ph); body = TOUCH * k * .42 * math.cos(ph + .55) + math.radians(.5) * wind; a = body + rel; s = TOUCH * k * .20 * math.sin(ph * .5 + i)      # s: a little across, so that it draws a slim eight
        turn = math.atan2(uy, ux); tilt = lambda q, p: (q * uy + p * ux, -q * ux + p * uy)
        b.rotation_mode = c.rotation_mode = 'ZXY'; x, y = tilt(body, s * .4); b.rotation_euler = (x, y, .05 * math.sin(.6 * t + i)); x, y = tilt(a, s); c.rotation_euler = (x, y, turn + math.radians(9) * math.sin(1.15 * t + 1.7 * i) * min(1., .4 + k)); out += [(b, 'rotation_euler'), (c, 'rotation_euler')]
    return out
