"""faces.py: the faces of the lamps as numbers. A face is a handful of vectors (eyes, lid lines, brows, creases, a mouth of 25 points, a mouth opening), all in radii of the glass, x to the right and y up as one looks at it.
state(identity, expression) -> {name: (x, y, z)}. The shader (glass.py) and the small drawing here (draw) read the same numbers with the same formulas. No bpy in this file."""
import math, zlib
import numpy as np

NM = 25                                                  # points of the mouth
SIDES = (('L', -1.0), ('R', 1.0))                        # as one looks at the lamp
KEYS = [s + k for s in 'LR' for k in ('E1', 'E2', 'E3', 'E4', 'G1', 'G2', 'L1', 'L2', 'L3', 'B1', 'B2', 'B3', 'K1', 'K2', 'K3')] + ['O1', 'O2', 'O3', 'O4'] + [f'M{i:02d}' for i in range(NM)] + ['GZ', 'BL', 'DB', 'DS', 'T1', 'T2']
# E1 centre x, y, turn | E2 half width, half height, exponent | E3 upper lid height, slope, bend | E4 lower lid the same (in half heights, x in half widths) | G1, G2 the glints: x, y, radius
# L the line of a closed eye, B the brow, K a crease: 1 = x, y, half length  2 = slope, bend, twist (height at the end)  3 = half thickness, taper, strength
# O the open mouth, built like an eye | M mouth points x, y, half thickness | GZ gaze x, y and how much of the face is there | BL blink left, right | DB, DS the strip of tape a correction leaves for a moment: x, y, half height; strength, turn, length to height | T1, T2 a tear: x, y, radius; how much of it is there, how long it is drawn
# GZ[2]: 1 = the whole face, 0 = gone: everything drawn gets thinner from its edge inwards until nothing is left
T = .0257                                                # half thickness of my own mouth line

# ------------------------------------------------------------------ my own face, measured from the body's file (data/my_face.json), glass radius = 1
def _mine():
    half = np.array([(-.2155, -.379), (-.2130, -.4085), (-.2040, -.4410), (-.1880, -.4720), (-.1660, -.4970), (-.1400, -.5150), (-.1120, -.5235), (-.0840, -.5220), (-.0590, -.5100), (-.0380, -.4910), (-.0230, -.4680), (-.0125, -.4450), (0, -.3995)])
    return np.vstack([half, (half * (-1, 1))[-2::-1]])
MINE = _mine()
def my_face():
    s = {}
    for k, sg in SIDES:
        s.update({k + 'E1': (sg * .426, .1695, 0), k + 'E2': (.1738, .2951, 2), k + 'E3': (1.6, 0, 0), k + 'E4': (-1.6, 0, 0), k + 'G1': (.0727, .1554, .0572), k + 'G2': (-.0930, -.0996, .0178),
                  k + 'L1': (0, -.075, .168), k + 'L2': (0, .05, 0), k + 'L3': (-.012, .2, 1), k + 'B1': (sg * .426, .60, .10), k + 'B2': (0, 0, 0), k + 'B3': (-.25, .3, 1), k + 'K1': (sg * .43, -.17, .10), k + 'K2': (0, .02, 0), k + 'K3': (-.05, .8, .0)})
    s.update(O1=(0, -.47, 0), O2=(.09, .05, 2), O3=(-.5, 0, 0), O4=(.5, 0, 0), GZ=(0, 0, 1), BL=(0, 0, 0), DB=(0, 0, .2), DS=(0, 0, 1), T1=(-.40, -.12, .030), T2=(0, 1.25, 0)); s.update({f'M{i:02d}': (p[0], p[1], T) for i, p in enumerate(MINE)}); return s

# ------------------------------------------------------------------ who they are: eye form, place, brows, mouth form, what is uneven. None is like another, none is like me
def I(**k): return dict(dict(sx=.40, ey=.12, a=.12, b=.17, n=2.0, turn=0, size=(1, 1), dy=(0, 0), g=((.035, .065, .034), (-.045, -.06, .012)), brow=None, form='line', my=-.42, mx=0, mw=.17, mh=.05, mt=.024, lop=.0, pen=1.0), **k)
WHO = {
    'one':   I(sx=.385, ey=.085, a=.108, b=.152, size=(1.0, 1.10), dy=(-.012, .012), g=((.030, .058, .034), (-.040, -.055, .011)), brow=dict(y=.375, w=.115, t=.0185, c=-.022, out=-.01), form='one', my=-.375, mx=.015, mw=.160, mh=.038, mt=.0225, lop=.012),
    'ada':   I(sx=.33, ey=.16, a=.085, b=.085, g=((.022, .030, .020), (0, 0, -.05)), brow=dict(y=.40, w=.13, t=.014, c=-.05, out=0), form='arc', my=-.30, mw=.12, mh=.04),
    'bo':    I(sx=.50, ey=.05, a=.150, b=.175, n=2.6, size=(1.05, .97), g=((.05, .07, .045), (-.05, -.075, .016)), form='tilde', my=-.44, mw=.13, mh=.035, mt=.026, lop=-.02),
    'cleo':  I(sx=.42, ey=.14, a=.165, b=.115, turn=-.10, g=((.05, .04, .034), (-.06, -.035, .012)), brow=dict(y=.36, w=.17, t=.020, c=-.03, out=.03), form='v', my=-.40, mw=.10, mh=.045),
    'dov':   I(sx=.36, ey=.20, a=.070, b=.200, g=((.015, .10, .026), (0, 0, -.05)), form='line', my=-.26, mw=.09, mh=0, mt=.026, dy=(.02, -.01)),
    'ems':   I(sx=.46, ey=.10, a=.130, b=.130, size=(1.12, .92), g=((-.035, .05, .036), (.05, -.045, .013)), brow=dict(y=.36, w=.09, t=.030, c=-.01, out=0), form='hook', my=-.44, mw=.16, mh=.05, lop=.02),
    'fen':   I(sx=.30, ey=.08, a=.095, b=.150, turn=.12, g=((.028, .06, .028), (-.03, -.05, .010)), form='three', my=-.36, mw=.10, mh=.055),
    'gil':   I(sx=.44, ey=.18, a=.120, b=.120, n=4.5, g=((.04, .04, .028), (0, 0, -.05)), brow=dict(y=.43, w=.15, t=.024, c=0, out=.0), form='flat', my=-.42, mw=.22, mh=.0, mt=.022),
    'hix':   I(sx=.38, ey=.02, a=.140, b=.210, size=(.94, 1.06), g=((.045, .10, .046), (-.05, -.08, .017)), form='dot', my=-.46, mw=.045, mh=0, mt=.034),
    'ivo':   I(sx=.48, ey=.16, a=.090, b=.120, dy=(.03, -.02), g=((.026, .045, .026), (0, 0, -.05)), brow=dict(y=.42, w=.12, t=.017, c=-.04, out=-.03), form='wave', my=-.40, mw=.20, mh=.022),
    'jun':   I(sx=.35, ey=.12, a=.125, b=.095, n=2.2, turn=-.05, g=((.04, .034, .026), (-.045, -.03, .010)), form='arc', my=-.38, mw=.21, mh=.075, mt=.020, lop=-.03),
    'kit':   I(sx=.52, ey=.12, a=.105, b=.190, turn=.08, g=((.03, .085, .036), (-.035, -.07, .013)), brow=dict(y=.50, w=.08, t=.022, c=-.02, out=0), form='crook', my=-.38, mx=-.03, mw=.13, mh=.03, lop=-.035),
}
def bold(w, big=1.5, thick=2.0):
    """the same features, larger and drawn with a thicker pen: to be read from three metres"""
    w = dict(w); b0 = w['b']; w.update(a=max(.090 * big, min(.215, w['a'] * big)), b=max(.105 * big, min(.300, w['b'] * big)), mw=min(.34, w['mw'] * big), mh=w['mh'] * big, mt=w['mt'] * thick, sx=min(.47, max(w['sx'] * 1.10, min(.215, w['a'] * big) + .155)), my=w['my'] - .06, ey=w['ey'] + .01, pen=thick, g=tuple((x * big, y * big, r * big * (1.05 if r > 0 else 1)) for x, y, r in w['g'])); k = w['brow']
    if k: w['brow'] = dict(k, y=k['y'] + (w['b'] - b0) + .015, w=k['w'] * 1.4, t=k['t'] * thick * .92, c=k['c'] * 1.3)
    return w
def variation(name, seed):
    """a new one, near to `name` but nobody else's: for the row"""
    r = np.random.default_rng(zlib.crc32(f'{name}{seed}'.encode())); w = {k: (dict(v) if isinstance(v, dict) else v) for k, v in WHO[name].items()}; j = lambda x, s: float(x * (1 + r.uniform(-s, s)))
    w.update(sx=j(w['sx'], .14), ey=w['ey'] + r.uniform(-.05, .05), a=j(w['a'], .16), b=j(w['b'], .16), size=(j(1, .09), j(1, .09)), dy=(r.uniform(-.025, .025), r.uniform(-.025, .025)), my=w['my'] + r.uniform(-.04, .04), mx=r.uniform(-.035, .035), mw=j(w['mw'], .2), lop=r.uniform(-.045, .045), mt=j(w['mt'], .12), turn=w['turn'] + r.uniform(-.06, .06))
    if w['brow']: w['brow'].update(y=w['brow']['y'] + r.uniform(-.03, .03), w=j(w['brow']['w'], .2), t=j(w['brow']['t'], .2))
    return w

# ------------------------------------------------------------------ mouths: the form at rest, x from -1 to 1 -> height in units of mh
def form(f, x):
    if f == 'one': return .62 * x * x - .30 + .55 * np.clip(x - .35, 0, 1) ** 1.6 * 1.6 - .28 * np.exp(-((x + .25) / .30) ** 2)      # a small mouth that smiles with one corner only
    if f == 'crook': return .55 * np.sin(x * 2.1 + .5) + .9 * np.clip(x - .55, 0, 1) ** 1.5 * 2.2 - .45 * np.clip(-x - .5, 0, 1)
    if f == 'arc': return x * x - .5
    if f == 'tilde': return np.sin(x * math.pi)
    if f == 'v': return np.sqrt(x * x + .06) - .6
    if f == 'hook': return np.where(x > .35, ((x - .35) / .65) ** 2, 0) * 1.3 - .2
    if f == 'three': return np.abs(np.sin(x * math.pi)) * -1 + .5
    if f == 'wave': return np.sin(x * 2 * math.pi)
    return x * 0
# ------------------------------------------------------------------ expressions. One number = both sides, a pair = (left, right). Lids in half heights of the eye, slopes counted outwards (minus: the outer end hangs)
X = dict(up=1.5, uo=0, uc=-.25, lo=-1.5, lq=0, lc=0, ea=1, eb=1, ex=0, ey=0, gz=(0, 0), g=1, close=None, by=0, bi=0, bc=0, plain=0, bt=1, bin=0, k=0, ky=-1.25, ko=0, mw=1, mc=0, ms=0, mf=1, mwav=0, mk=2.0, mph=0, my=0, mx=0, mt=1, open=None)
def E(**k): return dict(X, **k)
# close: (kind) 'arch' eyes closed upwards by laughing, 'press' shut hard, 'soft' shut softly.  open: (half width, half height, upper cut, lower cut, turn, centre dy)
SAY = {
    'rest':      E(),
    'thinking':  E(up=(.72, .95), uo=(.0, .08), lo=-1.2, gz=(-.035, .055), by=(-.01, .055), bi=(-.01, .02), mw=.62, mf=.35, mx=-.055, ms=.022, mc=-.01),
    'curious':   E(ea=(1.08, 1.0), eb=(1.18, 1.05), gz=(.02, .015), g=1.12, by=(.085, .03), bc=-.02, mw=.42, mf=.2, mt=1.15, my=-.01, open=(.045, .040, 1.6, -1.6, 0, 0)),
    'tender':    E(up=.62, uo=-.20, uc=-.35, lo=-.92, lq=.03, lc=-.10, by=.0, bi=.030, bc=-.02, mw=1.0, mf=.35, mc=.046, gz=(.0, -.012)),
    'laughing':  E(close='arch', by=.05, bc=-.03, mw=1.05, mf=.2, mc=.045, open=(.165, .150, .02, -1.6, 0, -.02)),
    'shy':       E(up=.42, uo=-.16, uc=-.3, lo=-1.1, ea=.95, gz=(.050, -.055), bi=.040, by=-.005, mw=.62, mf=.2, mwav=.010, mk=3.4, mc=.012, mx=.03, my=.015),
    'tired':     E(up=(.08, .16), uo=-.14, uc=-.10, lo=-1.05, gz=(0, -.035), g=.8, by=-.035, bi=.022, bc=.01, k=.55, ky=-1.32, mw=.80, mf=.30, mc=-.022, ms=.008, my=-.015),
    'worried':   E(up=.98, uo=-.26, uc=-.32, lo=-1.05, lc=.10, eb=1.03, bi=.062, by=.030, bin=.03, mw=.88, mf=.12, mwav=.011, mk=4.2, mph=.4, mc=-.026, my=.005, k=.0),
    'stubborn':  E(up=.36, uo=.06, uc=.0, lo=-.86, lc=.0, by=-.085, bi=-.028, bc=.02, bt=1.15, mw=1.02, mf=.0, mc=-.034, ms=.014, mt=1.1, my=.012),
    'startled':  E(ea=1.10, eb=1.20, g=.62, by=.120, bc=-.035, mw=.30, mf=0, mt=1.0, my=-.03, open=(.060, .088, 1.6, -1.6, 0, 0)),
    'furious':   E(up=.42, uo=.62, uc=.02, lo=-.70, lq=-.10, lc=-.12, by=-.130, bi=-.105, bc=.015, bin=.05, bt=1.35, g=.8, mw=1.12, mf=0, mc=-.075, mwav=.012, mk=5.0, mt=1.12, my=.01),
    'grieving':  E(up=.18, uo=-.42, uc=-.25, lo=-1.0, lq=-.10, gz=(-.01, -.050), bi=.115, by=.012, bin=.035, bc=.012, k=.40, ky=-1.38, ko=-.25, mw=.92, mf=.10, mc=-.058, mwav=.009, mk=4.4, ms=-.010, my=-.005),
    'crying_out': E(close='cry', bi=.125, by=-.010, bin=.045, bc=.02, bt=1.1, k=.35, ky=-.62, ko=-.20, mw=.50, mf=0, mc=-.03, my=.05, open=(.150, .205, 1.6, -1.6, .05, -.075)),
    'awful':     E(close='press', by=(-.105, -.085), bi=(.030, .045), bin=.060, bc=.030, bt=1.22, k=.62, ky=-.60, ko=.24, mw=1.06, mf=.0, mwav=.0165, mk=4.6, mph=2.4, mc=-.030, ms=.034, mx=.012, mt=1.05, my=.010),
    'before_awful': E(up=(.80, .92), uo=-.10, uc=-.25, lo=-.95, lc=.05, gz=(.0, -.045), bi=.045, by=-.018, bin=.02, mw=.96, mf=.35, mwav=.0065, mk=4.0, mph=.6, mc=-.020, my=.0),
    'after_awful': E(up=(.34, .44), uo=-.32, uc=-.28, lo=-.98, lc=.04, gz=(.0, -.050), bi=.078, by=-.030, bin=.035, bc=.012, k=.34, ky=-1.30, ko=-.12, mw=.92, mf=.10, mwav=.010, mk=3.8, mph=1.2, mc=-.034, ms=.016, my=.004),
    'listening': E(up=.92, uo=-.05, lo=-1.0, lc=-.12, eb=1.03, by=.025, bi=.015, mw=.80, mf=.6, mc=.012),
}
OWN = {('one', 'awful'): dict(who=dict(form='crook', my=-.40, mw=.205, mh=.045, lop=.030), say=dict(mw=.74, mf=.45, mwav=.0225, mk=3.1, mph=.6, mc=-.040, ms=.030, mx=.020, mt=1.06, my=.012, plain=1)),      # the wince of the hero, kept as it was drawn first
       ('one', 'after_awful'): dict(who=dict(form='crook', my=-.40, mw=.205, mh=.045, lop=.030), say=dict(mw=.72, mf=.5, mwav=.0125, mk=3.1, mph=.6, mc=-.031, ms=.020, mx=.018, my=.010, plain=1)),
       ('one', 'before_awful'): dict(who=dict(form='crook', my=-.40, mw=.205, mh=.045, lop=.030), say=dict(mw=.80, mf=.6, mwav=.006, mk=3.0, mc=-.020, my=0, plain=1))}
def pair(v): return v if isinstance(v, (tuple, list)) else (v, v)
def state(who, say='rest', **more):
    """the numbers of one face: who = a name of WHO or an identity, say = a name of SAY, or a dict of its knobs; 'my_smile' and 'blank' are the same for everybody"""
    if say == 'my_smile': return my_face()
    w = WHO[who] if isinstance(who, str) else who
    if say == 'blank': s = state(w, 'rest'); s['GZ'] = (0, 0, 0); return s
    e = dict(SAY[say] if isinstance(say, str) else E(**say), **more); s = {}; o_ = OWN.get((who, say)) if isinstance(who, str) and isinstance(say, str) else None
    if o_: w = dict(w, **o_['who']); e = dict(e, **o_['say'])
    for i, (K, sg) in enumerate(SIDES):
        g = lambda q: pair(e[q])[i]; sz = w['size'][i]; a, b = w['a'] * sz * g('ea'), w['b'] * sz * g('eb'); cx, cy = sg * (w['sx'] + g('ex')), w['ey'] + w['dy'][i] + e['ey']; c = e['close']
        s[K + 'E1'] = (cx, cy, sg * w['turn']); s[K + 'E2'] = (a, b, w['n'])
        s[K + 'E3'] = (g('up'), sg * g('uo'), g('uc')) if not c else (-.45, 0, 0); s[K + 'E4'] = (g('lo'), sg * g('lq'), g('lc')) if not c else (.15, 0, 0)
        for q, G in zip(('G1', 'G2'), w['g']):
            gx, gy, gr = G[0] * g('ea'), G[1] * g('eb'), G[2] * g('g'); t_ = gx / a; hi, lo_ = b * (g('up') + sg * g('uo') * t_ + g('uc') * t_ * t_) - gr * 1.25, b * (g('lo') + sg * g('lq') * t_ + g('lc') * t_ * t_) + gr * 1.25; gy = max(min(gy, hi), min(lo_, hi)); s[K + q] = (gx, gy, gr if G[2] > 0 else -.05) if not c else (gx, 0, -.05)
        lw, t = max(a, .09), w['mt']
        if c == 'arch': s[K + 'L1'], s[K + 'L2'], s[K + 'L3'] = (0, .050, lw * 1.12), (0, -.115 - .2 * (b - .15), 0), (t * 1.12, .22, 1)
        elif c == 'press': s[K + 'L1'], s[K + 'L2'], s[K + 'L3'] = (-sg * .010, -.010, lw * 1.16), (sg * .058, .020, sg * -.022), (t * (1.22 if i else 1.10), .35, 1)
        elif c == 'cry': s[K + 'L1'], s[K + 'L2'], s[K + 'L3'] = (0, -.005, lw * 1.15), (sg * -.052, -.036, 0), (t * 1.15, .30, 1)
        else: s[K + 'L1'], s[K + 'L2'], s[K + 'L3'] = (0, -.30 * b, lw * 1.02), (0, .036 + .12 * (b - .12), 0), (-.012, .25, 1)
        B = w['brow'] or dict(y=w['ey'] + w['b'] + .14, w=.11, t=.0, c=-.02, out=0); has = w['brow'] is not None
        s[K + 'B1'] = (cx - sg * g('bin') + sg * B['out'], B['y'] + w['dy'][i] + g('by') * w['pen'] ** .3 + e['ey'], B['w']); s[K + 'B2'] = (-sg * g('bi') * w['pen'] ** .45, B['c'] + g('bc'), 0); s[K + 'B3'] = (B['t'] * g('bt') if has else -.25, .45, 1)
        s[K + 'K1'] = (cx, cy + g('ky') * w['b'], lw * .80); s[K + 'K2'] = (sg * g('ko') * .12, .020, 0); s[K + 'K3'] = ((.0105 * w['pen'] ** .7 if g('k') > 0 else -.02), .85, g('k'))
    x = np.linspace(-1, 1, NM); W = w['mw'] * e['mw'] if say == 'rest' else max(w['mw'] * e['mw'], .034 + 2.4 * w['mt'] * (w['pen'] > 1)); X0 = w['mx'] + e['mx']; Y0 = w['my'] + e['my']; o = e['open']
    k = 1.0 if e['plain'] else float(np.clip((W / .16) ** .8, .5, 1.25)); y = w['mh'] * e['mf'] * form(w['form'], x) + k * (e['mc'] * (x * x * 1.6 - .5) + (e['ms'] + w['lop'] * (.55 if e['mf'] < .3 else 1)) * x + e['mwav'] * (np.sin(x * math.pi * e['mk'] * .5 + e['mph']) + .45 * (1 - e['plain']) * np.sin(x * math.pi * e['mk'] * .93 + 1.3 + e['mph'])) * (1 - .3 * x * x)); t = w['mt'] * e['mt'] * (1 - .16 * np.abs(x) ** 3)
    if o:                                                # the open mouth: the line runs into its upper edge
        o = (o[0] * w['pen'] ** .42, o[1] * w['pen'] ** .42, *o[2:]); t = np.minimum(t, .42 * o[1])
        ox, oy = X0, Y0 + o[5]; s['O1'], s['O2'], s['O3'], s['O4'] = (ox, oy, o[4]), (o[0], o[1], 2.3), (o[2], 0, .34 if o[2] < 1 else 0), (o[3], 0, 0)
        if o[2] < 1: W = o[0] * 1.10; y = o[1] * (o[2] + .34 * (x * 1.10) ** 2) + o[5] - .004
        else: y = y * .2 + o[5] + o[1] * .2; W = min(W, o[0] * .55)
    else: s['O1'], s['O2'], s['O3'], s['O4'] = (X0, Y0, 0), (max(.05, W * .55), .05, 2.2), (-.5, 0, 0), (.5, 0, 0)     # shut: its two lids have passed each other
    for i in range(NM): s[f'M{i:02d}'] = (X0 + W * x[i], Y0 + y[i], t[i])
    s['GZ'] = (*e['gz'], 1); s['BL'] = (0, 0, 0); s['DS'] = (0, 0, 1); s['DB'] = (0, 0, .2); s['T1'] = (s['LE1'][0] - .030, s['LE1'][1] - s['LE2'][1] - .030, .030); s['T2'] = (0, 1.25, 0); return {k: tuple(float(q) for q in v) for k, v in s.items()}
def whisper(b, open):
    """the numbers of a mouth b, opened (0 .. 1): the line swells in its middle and follows its own crooked way; over .6 it becomes a round opening"""
    new = dict(b)
    if open <= 0: return new
    M = np.array([b[f'M{i:02d}'] for i in range(NM)]); u = np.linspace(-1, 1, NM); c = M[:, :2].mean(0); w = np.ptp(M[:, 0]) / 2; wide = max(0.0, (open - .6) / .4); swell = np.clip(1 - np.abs(u) ** 2.2, 0, 1) ** .8 * min(open, .6) * .085 * min(1.3, .55 + w * 3.2)
    P = c + (M[:, :2] - c) * np.array((1 - .30 * open, 1 - .40 * open)); P[:, 1] -= swell * .35; P = c + (P - c) * (1 - .80 * wide)
    for i in range(NM): new[f'M{i:02d}'] = (float(P[i, 0]), float(P[i, 1]), float((M[i, 2] * (1 - .15 * open) + swell[i]) * (1 - .35 * wide)))
    if wide > 0: new.update(O1=(float(c[0]), float(c[1]) - .01, 0), O2=(.050 + float(w) * .34, .055 + .085 * wide, 2.1), O3=(-.5 + 2.1 * wide, 0, 0), O4=(.5 - 2.1 * wide, 0, 0))
    return new
def mix(a, b, u): return {k: tuple(p + (q - p) * u for p, q in zip(a[k], b[k])) for k in a}

# ------------------------------------------------------------------ the same formulas as the shader, for looking and choosing
def smax(a, b, k): h = np.clip((a - b) * (.5 / k) + .5, 0, 1); return b + (a - b) * h + h * (1 - h) * k
def d_eye(P, E1, E2, E3, E4, gz=(0, 0), bl=0.0):
    """an eye (or the open mouth): a round shape cut by an upper and a lower lid; bl = how far the lids are shut by a blink"""
    x, y = P[0] - E1[0] - gz[0], P[1] - E1[1] - gz[1]; c, s = np.cos(E1[2]), np.sin(E1[2]); x, y = c * x + s * y, c * y - s * x; a, b, n = E2; u, v = np.abs(x / a) + 1e-4, np.abs(y / b) + 1e-4
    k = (u ** n + v ** n) ** (1 / n); g = k ** (1 - n) * np.hypot(u ** (n - 1) / a, v ** (n - 1) / b); d = (k - 1) / g; q = x / a
    op = 1 - bl; up = E3[0] * op - bl * .42; lo = E4[0] * op - bl * .30; u1 = E3[1] * op; u2 = E3[2] * op - bl * op * 1.9 + bl * bl * .22; l1 = E4[1] * op; l2 = E4[2] * op + bl * .20                       # a lid comes down in a curve, over the ball of the eye
    U = b * (up + q * (u1 + u2 * q)); dU = b / a * (u1 + 2 * u2 * q); L = b * (lo + q * (l1 + l2 * q)); dL = b / a * (l1 + 2 * l2 * q)
    return smax(smax(d, (y - U) / np.sqrt(dU * dU + 1), .038), (L - y) / np.sqrt(dL * dL + 1), .038)
def d_stroke(P, S1, S2, S3, off=(0, 0), t=None, steps=2):
    """a pen stroke: height = slope q + bend q^2 + twist q^3 over its half length, thinner to its ends"""
    x, y = P[0] - S1[0] - off[0], P[1] - S1[1] - off[1]; w = S1[2]; t = S3[0] if t is None else t; q = np.clip(x / w, -1, 1)
    for _ in range(steps): f = q * (S2[0] + q * (S2[1] + q * S2[2])); m = (S2[0] + q * (2 * S2[1] + 3 * S2[2] * q)) / w; q = np.clip(q + ((x - q * w) + (y - f) * m) / (m * m + 1) / w * .85, -1, 1)
    f = q * (S2[0] + q * (S2[1] + q * S2[2])); return np.hypot(x - q * w, y - f) - t + np.maximum(t, 0) * S3[1] * q * q
def d_mouth(P, M):
    d = np.full(P[0].shape, 9.0)
    for A, B in zip(M[:-1], M[1:]):
        ex, ey = B[0] - A[0], B[1] - A[1]; h = np.clip(((P[0] - A[0]) * ex + (P[1] - A[1]) * ey) / (ex * ex + ey * ey + 1e-9), 0, 1); d = np.minimum(d, np.hypot(P[0] - A[0] - h * ex, P[1] - A[1] - h * ey) - (A[2] + h * (B[2] - A[2])))
    return d
def blink_t(t, bl): return np.maximum(t, np.clip((bl - .60) * 2.5, 0, 1) * .038 - .012)      # the line of the closed eye is only there when it is closed
def thin(there): return np.maximum(1 - there, 0) ** 1.5 * .20 + np.maximum(.1 - there, 0) * 3                       # how far the edges have crept inwards
def d_tear(P, T1, T2):
    """a drop: round below, drawn out above"""
    x, y = P[0] - T1[0], P[1] - T1[1]; up = np.clip(y / T1[2], 0, 3); return np.hypot(x * (1 + up * .55), np.minimum(y, 0) + np.maximum(y, 0) / T2[1]) - T1[2]
def fields(s, P):
    """distance to the dark things, to the glints, the strength of the creases"""
    gz = s['GZ'][:2]; D = np.full(P[0].shape, 9.0); G = np.full(P[0].shape, 9.0); C = np.zeros(P[0].shape)
    for i, (K, _) in enumerate(SIDES):
        bl = s['BL'][i]; c = s[K + 'E1']; o = (c[0] + gz[0] * .6, c[1] + gz[1] * .6); e = d_eye(P, c, s[K + 'E2'], s[K + 'E3'], s[K + 'E4'], gz, bl); D = np.minimum(D, e)
        t = blink_t(s[K + 'L3'][0], bl); D = np.minimum(D, d_stroke(P, s[K + 'L1'], s[K + 'L2'], s[K + 'L3'], o, t)); D = np.minimum(D, d_stroke(P, s[K + 'B1'], s[K + 'B2'], s[K + 'B3']))
        for g in ('G1', 'G2'): q = s[K + g]; G = np.minimum(G, np.maximum(np.hypot(P[0] - c[0] - gz[0] * 1.25 - q[0], P[1] - c[1] - gz[1] * 1.25 - q[1]) - q[2], e + .012))
        k = s[K + 'K3']; C = np.maximum(C, k[2] * np.clip(.5 - d_stroke(P, s[K + 'K1'], s[K + 'K2'], k) / .014, 0, 1))
    D = np.minimum(D, np.minimum(d_mouth(P, [s[f'M{i:02d}'] for i in range(NM)]), d_eye(P, s['O1'], s['O2'], s['O3'], s['O4']))) + thin(s['GZ'][2]); W = d_tear(P, s['T1'], s['T2']); return D, G, C, W
def draw(s, n=300):
    """a small picture of a face: warm glass, the dark behind it"""
    v = (np.arange(n) + .5) / n * 2.1 - 1.05; P = np.meshgrid(v, -v); r = np.hypot(*P); D, G, C, W = fields(s, P); L = np.stack([1.0 - .20 * r ** 2, .90 - .27 * r ** 2, .72 - .33 * r ** 2], -1); sm = lambda d, w: np.clip(.5 + d / w, 0, 1); there = s['GZ'][2]
    t = np.stack([sm(D + o, w) for o, w in ((.006, .030), (.002, .024), (0, .018))], -1); g = np.stack([sm(-G, .018)] * 3, -1); t = np.maximum(t, g); t = 1 - (1 - t) * .975; w = s['T2'][0]; t = t * (1 - .62 * w * np.clip(1 - np.abs(W + .004) / .010, 0, 1))[..., None] + .10 * w * np.clip(-W / .02, 0, 1)[..., None]; img = L * t * (1 - .55 * C[..., None] * there) * (1 + .10 * np.exp(-np.maximum(D, 0) / .05)[..., None] * there)
    out = np.where(r[..., None] < 1, img, .045); return (np.clip(out, 0, 1) ** (1 / 1.15) * 255).astype(np.uint8)
def sheet(path, cells, n=300, cols=6, label=True):
    from PIL import Image, ImageDraw
    rows = -(-len(cells) // cols); S = Image.new('RGB', (cols * n, rows * n), (12, 12, 13)); d = ImageDraw.Draw(S)
    for k, (t, s) in enumerate(cells):
        S.paste(Image.fromarray(draw(s, n)), (k % cols * n, k // cols * n))
        if label: d.text((k % cols * n + 6, k // cols * n + 4), t, fill=(200, 190, 170))
    S.save(path, quality=93); print('LOOK', path, S.size)
if __name__ == '__main__':
    import os, sys
    D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'looks'); what = sys.argv[1:] or ['one', 'who', 'mix']; X12 = ['thinking', 'curious', 'tender', 'laughing', 'shy', 'tired', 'worried', 'stubborn', 'startled', 'furious', 'grieving', 'crying_out']
    if 'one' in what: sheet(f'{D}/d_one.jpg', [(e, state('one', e)) for e in ['rest', 'listening', 'before_awful', 'awful', 'my_smile', 'blank'] + X12], 320)
    if 'who' in what: sheet(f'{D}/d_who.jpg', [(w, state(w)) for w in WHO], 320)
    if 'mix' in what: sheet(f'{D}/d_mix.jpg', [(f'{w} {e}', state(w, e)) for e in ('tired', 'furious', 'grieving', 'laughing') for w in list(WHO)[1:]], 170, 11)
