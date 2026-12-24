"""anim_clock.py: the flower clock in the moon gate moves.
    pose(t, open=None, hour=None, away=None, write=None, opens=OPENS, dur=2.7, breeze=1.)      sets the clock for the second t of the film and returns [(thing, data path), ...]; made for anim.bake([anim_clock.pose], f0, f1, t_of)
      open   None: every flower by its own second (opens); a number 0..1: all alike; {'hua': .4, ...}: single ones.      write  how far its letter is written, 0..1 (None: follows the opening)
      hour   where the hand points, 24 at the top, clockwise, taken as it is given. None: by HOURS, in steps of five minutes.            away   0 the wreath is whole .. 1 it has parted and lies round the rim. None: by the film (AWAY)
How it is built: each flower sits on an arched wire that hangs in a pearl on the ring and ends at the hub. The arch has the ring's own radius, so turned by 60 degrees about its pearl it lies along the ring: the wreath opens like the iris of an eye. Everything it needs to know stands on the objects."""
import bpy, math
from mathutils import Matrix, Vector
from dims import *
RR = 488 * .0024                                                     # radius of the hour ring: the painting's 488 pixels at 2.4 mm
CEN = Vector((0, YW, MZ))
ORDER = ['hua', 'wo', 'ai', 'ni', 'yu', 'ni2', 'huan', 'lai', 'ma']      # flower, I love you; jade, are you still coming?
OPENS = dict(hua=27.05, wo=27.55, ai=28.30, ni=29.10, yu=29.90, ni2=30.25, huan=30.70, lai=31.20, ma=31.85, yue=28.0, han=30.5, nuan=31.0, yu3=31.5, hua3=28.6, mini=29.5)      # on the notes of the song
HOURS = [(0., 19.5), (27.1, 19.75), (33.4, 21.0), (52.4, 21.5), (55.2, 22.0), (99., 22.0)]; AWAY = (55.6, 59.6)
e2 = lambda deg: Vector((math.cos(math.radians(deg)), 0, math.sin(math.radians(deg))))


def smooth(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def line(P, x):
    for (a, b), (c, d) in zip(P, P[1:]):
        if x <= c: return b + (d - b) * max(0., min(1., (x - a) / (c - a)))
    return P[-1][1]
def bloom(x):
    """x 0..1 the opening of one flower: it swells, gives way, unfolds, goes a little too far and trembles back"""
    if x <= 0: return 0.
    o = .09 * smooth(x / .30) + .84 * smooth((x - .14) / .72) ** .92; return o + (.050 * math.exp(-(x - .86) * 4.2) * math.sin((x - .86) * 15.) if x > .86 else 0.)
def tick(hour, step=1 / 12):
    """five minutes at a time: a quick step, a small kick back, rest"""
    n = math.ceil(hour / step - 1e-6); f = hour / step - (n - 1); return (n - 1 + smooth(f / .30) + (.16 * math.exp(-(f - .30) * 9.) * math.sin((f - .30) * 30.) if f > .30 else 0.)) * step
def look(n, roll=0.):
    """turns a flower: its axis along n, its letter upright"""
    n = Vector(n).normalized(); x = Vector((0, 0, 1)).cross(n).normalized(); return Matrix((x, n.cross(x), n)).transposed() @ Matrix.Rotation(roll, 3, 'Z')
def face(n0, n, roll=0.):
    """the flower that would look along n0 with its letter upright, tipped over the shortest way until it looks along n"""
    n0, n = Vector(n0).normalized(), Vector(n).normalized(); return n0.rotation_difference(n) @ look(n0, roll).to_quaternion()
def hubs(): return sorted((o for o in bpy.data.objects if o.name.startswith('clk_hub_')), key=lambda o: o.name)
def _kid(h, what): return next((o for o in h.children if o.name.startswith(what)), None)


def pose(t=None, open=None, hour=None, away=None, write=None, opens=None, dur=2.7, breeze=1.):
    out = []; T = 0. if t is None else t; opens = opens or OPENS; film = t is not None
    hour = tick(line(HOURS, T) if film else 21.) if hour is None else hour; away = (max(0., min(1., (T - AWAY[0]) / (AWAY[1] - AWAY[0]))) if film else 0.) if away is None else away
    pick = lambda v, k: v.get(k, 1.) if isinstance(v, dict) else v; mine = {}
    for o in bpy.data.objects:
        if o.get('key') and o.name.startswith(('clk_stem_', 'clk_pearl_', 'clk_light_')): mine.setdefault(o['key'], []).append(o)
    for h in hubs():
        k = h['key']; x = (T - opens.get(k, 28.)) / dur if film and open is None else None      # x 0..1: this flower's own opening
        o = bloom(x) if x is not None else .93 * (1. if open is None else pick(open, k)); wr = (smooth((x - .52) / .95) if x is not None else 1. if open is None else smooth((o / .93 - .55) / .45)) if write is None else pick(write, k)
        # the arched wire turns about its pearl, the flower rides on it; the outer flowers leave first and make room
        a, r, b, ph = h['a'], h['r'], h['bead'], h['phase']; q = max(0., min(1., (away - .30 * (1 - r / RR)) / .70)); w = smooth(q / .80); tr = math.exp(-(q - .80) * 16) * math.sin((q - .80) * 42) if away > 0 and q > .80 else 0.; psi = math.radians(h['swing']) * (w + .012 * tr)
        B = e2(b) * RR; S0 = e2(a) * r - B; S = Matrix.Rotation(-psi, 3, 'Y') @ S0 + B; af = math.atan2(S.z, S.x)
        for st in mine.get(k, ()):
            if st.name.startswith('clk_stem_'): st.rotation_mode = 'XYZ'; st.rotation_euler = (0, -psi, 0); out.append((st, 'rotation_euler'))
        # where it looks: a bud points outward along its stem and lifts its face while it opens; parted, it turns a little towards the middle; it lags behind the swing, a breath of air moves it
        air = breeze * (1 - .3 * w); wob = Vector((air * (.010 * math.sin(1.13 * T + ph) + .005 * math.sin(2.7 * T + 2.1 * ph)), 0, air * (.008 * math.sin(.97 * T + 1.7 * ph) + .004 * math.sin(2.2 * T + ph)))); tau = math.radians(h['turn']) * w; lag = 4 * w * (1 - w) * .22
        n = Vector(h['n0']) * (1 - w) + (Vector((-math.sin(tau) * math.cos(af), -math.cos(tau), -math.sin(tau) * math.sin(af))) + Vector(h.get('aside', (0, 0, 0)))) * w + e2(b + 90) * lag + wob + e2(b) * .05 * tr; jolt = 0. if x is None or x < .84 else .035 * math.exp(-(x - .84) * 5) * math.sin((x - .84) * 24)
        up = smooth((o / .93 - .03) / .60); bud = (e2(math.degrees(af) if r > .25 else a) * .93 + Vector((0, -.30, .10))).normalized(); n = n.normalized() * up + bud * (1 - up) + Vector((jolt * math.cos(ph), 0, jolt * math.sin(ph)))
        h.rotation_mode = 'QUATERNION'; h.location = CEN + Vector((S.x, h['ys'], S.z)); h.rotation_quaternion = face(h['n0'], n, .10 * lag / .22 + .02 * math.sin(.8 * T + ph) * air + (1 - up) * .5 * math.sin(ph)); out += [(h, 'location'), (h, 'rotation_quaternion')]
        o = max(0., min(1., o * (1 - (1 - h['rest']) * w) + .006 * air * math.sin(1.7 * T + 3 * ph) * min(1., o))); f, l = _kid(h, 'clk_bloom'), _kid(h, 'clk_letter')
        if f: out += states(f, o); f.color = (1, 1, 1, min(1., o / .80)); out.append((f, 'color'))
        if l:      # the letter grows out of the heart; its stays lengthen so that it always stands just before the unfolding petals
            g = .22 + .78 * smooth((o / .93 - .18) / .70); Z = l.get('need'); i = min(9, int(o * 10)); z = max(g, Z[i] + (Z[i + 1] - Z[i]) * (o * 10 - i)) if Z else g
            s = smooth(wr * 2.2) if l.get('grow') else 1.      # the light levels cannot write: there it grows while it would be written
            l.scale = (g * s, g * s, z * max(s, .01)); l.color = (.115 * smooth(wr), 0., 0., wr); out += [(l, 'scale'), (l, 'color')]
        for p in mine.get(k, ()):
            if p.name.startswith('clk_pearl_'): p.color = (1, 1, 1, .12 + .88 * smooth(o / .6)); out.append((p, 'color'))
            elif p.type == 'LIGHT': p.data.energy = p['full'] * (.05 + .95 * smooth(o / .6)); out.append((p.data, 'energy'))
    H = bpy.data.objects.get('clk_hand')
    if H:      # at 22 its tip lies in the red thread; then it too lets go of the middle and swings to the rim about that thread
        th = math.tau * hour / 24; psi = math.radians(62) * smooth(away / .72); d = lambda a: Vector((math.sin(a), 0, math.cos(a))); H.rotation_mode = 'XYZ'; H.rotation_euler = (0, th - psi, 0); H.location = CEN + Vector((0, H['ys'], 0)) + (d(th) - d(th - psi)) * H['tip']; out += [(H, 'rotation_euler'), (H, 'location')]
    return out


def states(f, o):
    """sets the stored states of a flower so that it stands at openness o"""
    K = f.data.shape_keys.key_blocks; N = list(f['nodes']); i = max(0, min(len(N) - 2, sum(o >= n for n in N) - 1)); w = {N[i]: 1 - (o - N[i]) / (N[i + 1] - N[i]), N[i + 1]: (o - N[i]) / (N[i + 1] - N[i])}; out = []
    for n in N:
        k = K.get(f'o{round(n * 100):03d}')
        if k: k.value = max(0., min(1., w.get(n, 0.))); out.append((k, 'value'))
    return out
