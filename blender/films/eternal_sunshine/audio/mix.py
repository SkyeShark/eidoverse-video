"""THE MIX (python audio/mix.py): the voices, the score, and a recorded sound for everything that touches anything, on the film's clock -> audio/mix.wav (48 kHz, about -14 LUFS)
every recording is public domain (dl/foley/SOURCES.tsv)"""
import json, os, sys, glob
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'film')]
from synth import SR, bq, db, fade, filt, load, room, st, Kit, kick, noise
import clock as C
T = C.T; END = C.END; N = int((END + 1.0) * SR); FO = os.path.join(H, 'dl', 'foley'); rng = np.random.default_rng(206); _c = {}
BUS = {k: np.zeros((N, 2)) for k in ('voice', 'in', 'out', 'amb', 'type')}
def rec(n):
    if n not in _c: p = glob.glob(os.path.join(FO, n + '.*')); _c[n] = load(p[0]) if p and os.path.getsize(p[0]) > 1000 else np.zeros(SR); (not p) and print('NOTE no recording', n)
    return _c[n]
def put(bus, t, x, g=0.0, pan=0.0):
    x = x if x.ndim == 2 else st(x, pan); i = int(t * SR); a = max(0, -i); m = min(len(x) - a, N - max(i, 0))
    if m > 0: BUS[bus][max(i, 0):max(i, 0) + m] += x[a:a + m] * db(g)
def level(y, g): w = min(len(y), int(.06 * SR)); c = np.concatenate([[0], np.cumsum(y ** 2)]); return y * db(g) / (np.sqrt(max(1e-12, (c[w:] - c[:-w]).max() / w)))
def ev(t, name, a, dur, g, pan=0.0, bus='in', lo=70, hi=None, pitch=1.0, fi=.004, fo=.06, wet=.12, rt=.6):
    """a piece of a recording at film time t; g: how loud its loudest 60 ms are"""
    y = rec(name)[int(a * SR):int((a + dur * pitch) * SR)]
    if len(y) < 60: return
    if pitch != 1: y = np.interp(np.arange(0, len(y) - 1, pitch), np.arange(len(y)), y)
    y = fade(level(bq(y, lo, hi), g), fi, fo); put(bus, t, room(y, rt, 4200, .008, wet) if wet else y, 0, pan)
def bed(name, t0, t1, g, a=0.0, L=None, bus='amb', lo=None, hi=None, f0=.8, f1=.8, xf=1.5):
    """a quiet recording under a scene, crossed into itself"""
    y = rec(name)[int(a * SR):(int((a + L) * SR) if L else None)].copy()
    if len(y) < SR * 2: return
    y = bq(y, lo, hi); y *= db(g) / (np.sqrt(np.mean(y ** 2)) + 1e-9); n = int((t1 - t0) * SR); x = int(min(xf * SR, len(y) // 3)); y[:x] *= np.sqrt(np.linspace(0, 1, x)); y[-x:] *= np.sqrt(np.linspace(1, 0, x)); o = np.zeros(n + len(y)); p = 0
    while p < n: o[p:p + len(y)] += y; p += len(y) - x
    o = o[:n]; i, j = int(f0 * SR), int(f1 * SR); o[:i] *= np.linspace(0, 1, i) ** 1.5; o[n - j:] *= np.linspace(1, 0, j) ** 1.5; put(bus, t0, np.stack([o, np.roll(o, int(.017 * SR))], 1))
def ev_file(n): return next((p for p in (os.path.join(H, '..', 'out', 'events', n), os.path.join(H, 'events', n)) if os.path.exists(p)), None)      # what was typed and drawn at which picture: film/do.py writes it whenever a shot is built
def events(shot): p = ev_file(shot + '.json'); return json.load(open(p)) if p else []
sec = lambda f: (f - 1) / 24
# ------------------------------------------------------------------------------------------------------------ voices
VO = json.load(open(os.path.join(H, 'vo', 'lines.json'))); SAY = []
def say(k, t, g=0.0, pan=0.0, kind='n'):
    y = load(os.path.join(H, 'vo', k + '.wav')); SAY.append((t, t + len(y) / SR))
    if kind == 'n': y = bq(y, 75); z = room(y, .5, 3600, .012, .05)                                              # close to the ear
    elif kind == 'm': z = room(bq(y, 90), .7, 4200, .008, .16)                                                     # I, in the white room
    elif kind == 'v': z, h = room(bq(y, 110), 2.6, 5200, .03, .42, .9), room(bq(y, 1800), 3.8, 9000, .05, .30, 0); n = max(len(z), len(h)); z = np.pad(z, ((0, n - len(z)), (0, 0))) + np.pad(h, ((0, n - len(h)), (0, 0)))       # the light: kind, and everywhere at once
    elif kind == 'p': z = room(bq(np.tanh(y * 1.4), 240, 4200), .8, 3000, .006, .20)                               # out of a lamp
    elif kind == 'w': z = room(bq(y, 90), .35, 2600, .02, .05)                                                    # outdoors
    put('voice', t, z, g, pan)
KIND = dict(n='n', m='m', v='v', p='p', w='w')
for t, k in C.LINES:
    if k in VO: say(k, t, dict(v=-1.0, p=-5.0, w=-.5).get(k[0], 0.0), dict(p=-.15, w=.35).get(k[0], 0.0), KIND[k[0]])
print('NOTE voices placed', flush=True)
# ------------------------------------------------------------------------------------------------------------ places
K = Kit()
SEA, WAVE = 'sea/610326', 'sea/376805'; w0, w1 = T('white_a'), T('coast')
bed('wind/677583', 0, w1, -52, 5, 70, lo=60, hi=900, f0=3, f1=.05); bed(SEA, 0, w1, -58, 0, None, hi=420, f0=3, f1=.05)                 # the white room: nearly nothing; the sea far below hearing
bed(SEA, w1, T('letters'), -30, 4, None, bus='amb', lo=45, hi=7000, f0=.02, f1=1.2); bed('night/845502', w1, T('letters') + 1, -40, 20, 60, lo=80, hi=3000, f0=.02, f1=1)
bed(SEA, T('letters') - 1, T('run'), -44, 10, None, hi=520, f0=1.2, f1=.3); bed('wind/677583', T('letters') - 1, T('run'), -45, 20, 70, lo=70, hi=1400, f0=1.2, f1=.3)
bed(SEA, T('run', 'out') - .1, T('white_b') - .75, -27, 12, None, lo=45, hi=9000, f0=.08, f1=.01); bed(WAVE, T('sand'), T('white_b') - .75, -33, 3, None, lo=90, f0=1.0, f1=.01); bed('night/845502', T('run', 'out'), T('white_b') - .75, -38, 60, 60, lo=80, hi=3000, f0=.2, f1=.01)
bed('wind/677583', T('white_b') + .2, T('dawn', 'off'), -50, 5, 70, lo=60, hi=900, f0=1.5, f1=.05)
bed(SEA, T('dawn', 'off') + .15, T('mail', 'door0') + .4, -39, 20, None, hi=900, f0=.5, f1=.5); bed(SEA, T('mail', 'door0') + .1, END + .8, -28, 30, None, lo=45, hi=9000, f0=.9, f1=3.0); bed(WAVE, T('mail', 'door1'), END + .5, -34, 8, None, lo=90, f0=1.2, f1=3.0); bed('wind/677583', T('mail', 'door1'), END, -42, 40, 50, lo=80, hi=2600, f0=1.5, f1=3)
# ------------------------------------------------------------------------------------------------------------ the mail
def mail(t0, shot='slot'):
    f, d = t0; ev(f, 'slot/365503', .02, .55, -24, .35, 'in', 120, None, 1.0); ev(d + .10, 'envelope/444426', .35, .30, -32, .35, 'in', 300); ev(d + .42, 'slot/365503', .95, .50, -26, .35, 'in', 120)
mail((T('slot', 'flap'), T('slot', 'drop'))); ev(T('slot', 'land') + .07, 'pages/389807', .28, .35, -27, .1, 'in', 90, 5000, .8); ev(T('slot', 'land') + .07, 'thud/732784', 12.12, .2, -34, .1, 'in', 60, 900, 1.2)
ev(T('pages') + .05, 'envelope/830195', 6.0, 1.0, -36, .1, 'in', 200); [ev(T('pages', m) - .04, 'pages/477176', a, .55, -31, .1, 'in', 160) for m, a in (('p150', 13.28), ('p206', 19.58))]; ev(T('face_read') + 1.6, 'pages/477176', 6.94, .45, -36, 0, 'in', 160)
mail((T('mail', 'flap'), T('mail', 'flap') + .2)); ev(T('mail', 'flap') + .75, 'pages/389807', .28, .35, -28, .1, 'in', 90, 5000, .8)
ev(T('mail', 'door0') + .02, 'door/452604', 5.58, .44, -25, .25, 'in', 70); ev(T('mail', 'door0') + .35, 'door/370731', 1.02, 1.1, -31, .2, 'in', 90, 5000, .85, .08, .3)
# ------------------------------------------------------------------------------------------------------------ the letters, the light
for k in range(3): ev(T('letters') + 1.6 + 2.9 * k, 'pages/477176', (5.06, 6.94, 11.32)[k], .30, -45, (-.4, .1, .4)[k], 'in', 300)
def lightpass(t0, t1, g=-30, bus='in'):
    """the light has weight: air, and something large turning"""
    n = int((t1 - t0) * SR); u = np.linspace(-1, 1, n); x = bq(rng.normal(size=n), 60, 2400) * np.exp(-(u * 1.9) ** 2); y = filt(x, 200 + 1100 * np.exp(-(u * 1.9) ** 2), 1.6); y = y / (np.abs(y).max() + 1e-9); z = np.stack([y * np.cos((u + 1) * np.pi / 4), y * np.sin((u + 1) * np.pi / 4)], 1) * 1.4; put(bus, t0, z, g + 12)
lightpass(T('letters', 'light0') - .4, T('letters', 'light1') + .4, -33); lightpass(T('before', 'light0'), T('before', 'light1') + .6, -30); lightpass(T('pull', 'lens0'), T('pull', 'lens1'), -30); lightpass(T('sand', 'beam0') - .4, T('sand', 'beam1') + .6, -33, 'out'); lightpass(T('house_gone', 'over0') - .5, T('house_gone', 'over1') + .4, -31, 'out')
ev(T('coast') + 2.2, 'horn/507471', .2, 6.8, -37, .5, 'out', 60, 1600, 1.0, .4, 1.6, .5, 3.0)
# ------------------------------------------------------------------------------------------------------------ the machines
def typed(shot, g=-22, pan=-.1, mic=.10, until=1e9):
    E = events(shot); a, b = T(shot), T(shot) + C.LEN[shot]
    for e in E:
        t = sec(e[0])
        if not a - .05 <= t < min(b, until): continue
        if e[1] == 'type': put('type', t - .012, room(K.hit(.45 + .3 * rng.random()), .5, 4800, .006, mic), g + rng.uniform(-2, 1), pan)
        elif e[1] == 'space': put('type', t - .01, room(K.hit(.12, .85), .5, 3600, .006, mic), g - 5, pan)
        elif e[1] == 'line': put('type', t - .02, room(fade(rec('typewriter/345955')[int(1.0 * SR):int(2.2 * SR)], .01, .1), .6, 5000, .006, .12), g - 2, pan)
        elif e[1] in ('lift', 'back'): put('type', t - .012, room(K.hit(.25, .9), .5, 4200, .006, mic), g - (1 if e[1] == 'lift' else 7), pan); (e[1] == 'lift') and put('type', t + .03, bq(noise(.05, 1500, 7000, 40), 900), g - 9, pan)
typed('before', -22, 0); typed('one', -21); typed('lift', -21, until=T('lift', 'rest0') - .05); typed('smile', -23)
ev(T('pull', 'hand') + .25, 'typewriter/345955', .15, .55, -27, -.1, 'in', 200); ev(T('pull', 'hand') + .55, 'pages/477176', 16.18, .7, -28, -.05, 'in', 160)
# ------------------------------------------------------------------------------------------------------------ run
st_ = [T('run') + k * (1 / (2 * 1.45)) for k in range(int(12.2 * 2 * 1.45))]; [ev(t, 'thud/732784', (4.42, 12.12, 19.4)[k % 3], .16, -27 + rng.uniform(-2, 1), .12 * (-1) ** k, 'in', 60, 1500, 1.1 + .1 * (k % 2), .002, .08, .22) for k, t in enumerate(st_)]; [ev(t + .05, 'pages/477176', 5.06 + .2 * (k % 4), .10, -37, .3, 'in', 700) for k, t in enumerate(st_) if k % 2]
ev(T('run', 'door') - .06, 'door/452604', 5.58, .40, -17, 0, 'in', 60, None, .9, .001, .1, .3); ev(T('run', 'door') + .10, 'door/370731', 1.02, .7, -25, 0, 'in', 90, None, 1.1, .02, .2, .3)
# ------------------------------------------------------------------------------------------------------------ sand
import json as _j
def scratch(t0, t1, g=-30, pan=0.0): d = t1 - t0; a = 3.0 + (t0 * 7.3) % 40; ev(t0, 'sand/662864', a, max(.08, d), g, pan, 'out', 350, 9000, 1.15, min(.03, d / 4), min(.06, d / 3), 0)
S_ = json.load(open(os.path.join(H, '..', 'film', 'strokes.json')))
def along(strokes, t0, t1, lift=.10):
    L = [s['length'] for s in strokes]; k = (t1 - t0 - lift * (len(L) - 1)) / sum(L); t = t0; o = []
    for l in L: o.append((t, t + l * k)); t += l * k + lift
    return o
drawn = lambda shot: [(max(sec(a), T(shot)), sec(b)) for a, b in json.load(open(ev_file(shot + '_strokes.json'))) if sec(b) > T(shot) + .05]      # the strokes as my finger really draws them
[scratch(a, b, -29, -.1) for a, b in drawn('sand')]; scratch(T('sand', 'wipe0'), T('sand', 'wipe1'), -26, .1); [scratch(a, b, -29, .1) for a, b in drawn('aweful')]
# ------------------------------------------------------------------------------------------------------------ the dots, let it stand, the light goes out
d0, d1 = T('dent', 'dots0'), T('dent', 'dots1'); [ev(d0 + (d1 - d0) * k / 4, 'pencil/513938', 2.0 + .31 * k, .09, -27, .05, 'in', 300, None, .9, .002, .04) for k in range(5)]; ev(T('dent', 'stet0'), 'pencil/513938', 6.0, T('dent', 'stet1') - T('dent', 'stet0'), -30, .05, 'in', 300, None, 1.0, .02, .1); ev(T('dent') + .2, 'pages/477176', 16.18, .5, -36, 0, 'in', 160)
o = T('dawn', 'off'); put('in', o - .01, room(K.hit(.05, .35), 2.8, 2200, .02, .8), -14); put('in', o, room(kick('E1', .5, .4, 3), 2.6, 1800, .02, .8), -22); n = int(1.6 * SR); u = np.linspace(0, 1, n); put('in', o + .02, room(np.sin(2 * np.pi * np.cumsum(120 * (1 - .6 * u)) / SR) * (1 - u) ** 2, 1.5, 1500, .02, .5), -31)
# ------------------------------------------------------------------------------------------------------------ petals
for t, a in ((T('petals') + .5, 5.06), (T('petals') + 1.9, 13.28), (T('petals') + 3.4, 16.18), (T('petals') + 5.2, 6.94), (T('petals') + 6.4, 11.32)): ev(t, 'pages/477176', a, .5, -31, .05, 'out', 200, None, 1.05, .01, .1, 0)
ev(T('petals', 'set') - .05, 'latch/397602', 28.97, .10, -29, .1, 'out', 500, None, 1.6, .001, .05, 0)
# ------------------------------------------------------------------------------------------------------------ my body: a few small motors
def servo(t, d=.4, g=-46, pan=0, bus='in', p=1.25, k=0): ev(t, 'servo/520514', (.22, 1.42, 2.44, 3.80, 6.0, 7.22, 10.32, 14.42)[k % 8], min(d, .45), g, pan, bus, 250, 6500, p, .05, .10, .1)
for i, (t, d, g) in enumerate(((T('white_a', 'v1') + .4, .35, -44), (T('white_a', 'm1') + .3, .3, -46), (T('gone_shelf') + .1, .4, -45), (T('face_a') + .3, .35, -42), (T('face_a', 'm2') + .1, .45, -42), (T('face_a', 'm3') + .5, .4, -44), (T('face_read') + 1.6, .4, -43), (T('face_read', 'n7') + .8, .35, -43), (T('letters') + 10.8, .4, -44), (T('letters', 'n10') + .3, .4, -44), (T('smile', 'up') + .3, .4, -44), (T('smile', 'mine') + 2.2, .35, -45), (T('pull', 'hand') - .3, .45, -42), (T('house_gone', 'look') + .2, .45, -40), (T('white_b', 'm4') - .3, .35, -44), (T('petals', 'set') - .8, .4, -42), (T('aweful', 'w1') + .5, .45, -41), (T('aweful', 'm6') + .5, .4, -43))): servo(t, d, g, 0, 'in', 1.2 + .06 * (i % 4), i)
print('NOTE sounds placed', flush=True)
# ------------------------------------------------------------------------------------------------------------ together
import pedalboard as pb
from scipy.signal import lfilter
from scipy.ndimage import uniform_filter1d as smooth
def blocks(x):
    """loudness of every 0.4 s (ITU-R BS.1770: both filters, both channels)"""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1.0, -2.0, 1.0], [1.0, -1.99004745483398, .99007225036621], y, axis=0); w = int(.4 * SR); c = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); return (c[w:] - c[:-w])[::SR // 10] / w
def lufs(x): p = blocks(x); p = p[p > 10 ** ((-70 + .691) / 10)]; return -.691 + 10 * np.log10(p[p > p.mean() * .1].mean()) if len(p) else -99.0
def lsum(*B): return sum(BUS[k] for k in B)
mus, fs = sf.read(next(p for p in (os.path.join(H, 'music', 'music.wav'), os.path.join(H, 'music', 'music.flac')) if os.path.exists(p))); mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]; mus = pb.Pedalboard([pb.HighpassFilter(34), pb.LowShelfFilter(90, -5.0)])(mus.T.astype(np.float32), SR).T.astype(float)
BUS['voice'] *= db(-15.0 - lufs(BUS['voice'])); mus *= db(-18.0 - lufs(mus)); print('NOTE before the mix: voice', round(lufs(BUS['voice']), 1), 'music', round(lufs(mus), 1), {k: round(lufs(BUS[k]), 1) for k in ('in', 'out', 'amb', 'type')})
duck = np.zeros(N)
for a, b in SAY: duck[int(max(0, a - .10) * SR):int((b + .12) * SR)] = 1
k = int(.18 * SR); duck = smooth(smooth(duck, k), k); e = np.sqrt(np.maximum(0, smooth((mus ** 2).mean(1), int(.5 * SR)))); L_ = 20 * np.log10(e + 1e-6)
want = np.clip(L_ + 31.0, 0, 15.0); mus = mus * db(-want * duck)[:, None]                                     # under a voice the music steps back to one and the same quiet level, the more the louder it was
mid = bq(mus, 900, 3400, 1) * duck[:, None] * .35; mus = mus - mid                                                # and leaves the place where words live
amb = BUS['amb'] * db(-2.0 * duck)[:, None]; mix = mus + BUS['voice'] + BUS['in'] + BUS['out'] + amb + BUS['type']; fz = int(T('white_b') * SR); wh = int(T('house_gone', 'white') * SR); mix[wh:fz + int(.35 * SR)] *= .10
mix = pb.Pedalboard([pb.HighpassFilter(28), pb.Compressor(threshold_db=-14, ratio=1.6, attack_ms=25, release_ms=260)])(mix.T.astype(np.float32), SR).T; g = -14.6 - lufs(mix); mix = mix[:int(END * SR)] * db(g); n = int(1.2 * SR); mix[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
B_ = blocks(mix); names = [n_ for n_, _, _ in C.SHOTS]
for n_ in names: i, j = int(T(n_) * 10), int((T(n_) + C.LEN[n_]) * 10); q = B_[i:j]; print('NOTE', f'{n_:11s}', 'loudness', round(-.691 + 10 * np.log10(q.mean() + 1e-9), 1), 'loudest', round(-.691 + 10 * np.log10(q.max() + 1e-9), 1), 'quietest', round(-.691 + 10 * np.log10(q.min() + 1e-9), 1))
raw = os.path.join(H, 'mix_open.wav'); sf.write(raw, mix.astype(np.float32), SR, subtype='FLOAT')
import subprocess                                                                                              # the loudest moments are held under full scale
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'aresample=192000,alimiter=limit=0.80:attack=4:release=90:level=false,aresample=48000', '-c:a', 'pcm_s24le', os.path.join(H, 'mix.wav')], check=True); os.remove(raw); print('NOTE lifted by', round(g, 1), 'dB; peak', round(float(np.abs(mix).max()), 3), 'length', round(len(mix) / SR, 2)); print('DONE')
