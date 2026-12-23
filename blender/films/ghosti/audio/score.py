"""THE SCORE, composed on the film's clock (film/clock.py) and played on recorded public-domain instruments.

    python score.py            -> audio/music/stems/<inst>.wav, audio/music/music.wav, audio/music/score.json (every note)

THE IDEA. The film's word is one that "hadn't decided yet" between guest and hostile. In music the note that decides a chord,
warm or dark, is its third. So the tune is made of D E G A B: it climbs D, E and then steps over the F, which is missing like a
book from a shelf. It asks short questions and leaves the answers empty. Until the guest comes everything is struck or plucked,
separate notes. When the guest is told "there's room", the first breathed line of the film, a clarinet, enters on the missing
note, F sharp, with the answers that belonged in those gaps.
One bar is two seconds, in six; a beat is a second is twenty-four frames, so tools and music share their hands."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'film')]
import mido, pedalboard as pb  # noqa: E402
from scipy.signal import butter, sosfiltfilt, fftconvolve  # noqa: E402
import clock as C  # noqa: E402
SFZ = os.environ.get('SFIZZ', 'sfizz_render')                                          # sfizz's command line player
V = os.environ.get('VSCO2', os.path.join(HERE, 'instruments', 'vsco2')); M0 = os.environ.get('SFZ_MORE', os.path.join(HERE, 'instruments'))      # VSCO 2 Community Edition; the upright piano, kalimba and vibraphone: all CC0, from sfzinstruments.github.io
OUT = os.path.join(HERE, 'music'); ST = os.path.join(OUT, 'stems'); os.makedirs(ST, exist_ok=True); SR = 48000; END = C.END + 4
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def P(s): return 12 * (int(s[-1]) + 1) + N[s[0]] + (1 if '#' in s else -1 if 'b' in s[1:] else 0)
# instrument: (sfz, loudest moment in LUFS-ish, pan -1..1, room send, low cut Hz)
INST = dict(
 piano=(os.path.join(M0, 'upright_piano_kw_1.0.0', 'UprightPianoKW-20220221.sfz'), -21, -.08, .22, 40), kalimba=(os.path.join(M0, 'vcsl_kalimba_tanzania_1.2.2', 'Kalimba, Tanzania.sfz'), -27, .22, .30, 140),
 vibes=(os.path.join(M0, 'vcsl_vibraphone_soft_1.2.2', 'Vibraphone - Soft Mallets.sfz'), -27, .15, .34, 120), harp=(V + '/Harp.sfz', -24, -.30, .32, 60), marimba=(V + '/Marimba.sfz', -27, .30, .20, 70),
 xylo=(V + '/Xylophone.sfz', -30, .34, .22, 200), glock=(V + '/Glockenspiel.sfz', -32, .10, .42, 400), bell=(V + '/TubularBells.sfz', -25, 0, .45, 90),
 bpizz=(V + '/ContrabassPizz.sfz', -23, .06, .16, 34), cpizz=(V + '/CelloEnsPizz.sfz', -25, .16, .22, 60), vapizz=(V + '/ViolaEnsPizz.sfz', -27, -.10, .24, 110), vpizz=(V + '/ViolinEnsPizz.sfz', -26, -.24, .26, 180),
 csus=(V + '/CelloEnsSusVib-Quiet.sfz', -27, .20, .34, 45), vasus=(V + '/ViolaEnsSusVib-Quiet.sfz', -29, -.12, .36, 100), vsus=(V + '/ViolinEnsSusVib-Quiet.sfz', -29, -.28, .38, 170), bsus=(V + '/ContrabassSusVB-Quiet.sfz', -28, .08, .28, 32),
 vwarm=(V + '/ViolinEnsSusVib.sfz', -25, -.26, .36, 170), cwarm=(V + '/CelloEnsSusVib.sfz', -24, .20, .32, 45), clar=(V + '/ClarinetSus.sfz', -21.5, .05, .32, 110), horn=(V + '/FHornSus.sfz', -28, .28, .42, 70), flute=(V + '/FluteSusVib.sfz', -28, -.06, .38, 200), timp=(V + '/Timpani.sfz', -27, .05, .30, 30))
EV = []; HIT = []
rng = np.random.default_rng(1221)
def n(inst, t, p, d=1.0, v=70, hum=1.0):
    for q in ([p] if isinstance(p, str) else p): EV.append((inst, max(0, t + hum * rng.normal(0, .006)), P(q), d, int(np.clip(v * (1 + hum * rng.normal(0, .05)), 6, 126))))
def seq(insts, t, notes, v=70, legato=1.0, oct=0):
    """notes: 'D4:2 E4:1 G4:3 .:3' in eighths of a third of a second"""
    for tok in notes.split():
        p, L = tok.split(':'); L = float(L) / 3
        if p != '.':
            q = p if not oct else p[:-1] + str(int(p[-1]) + oct)
            for k, i in enumerate(insts if isinstance(insts, (list, tuple)) else [insts]): n(i, t, q, L * legato, v * (1 - .12 * k))
        t += L
    return t
def hit(name, t, g=0.0, pan=0.0, rate=1.0): HIT.append((name, t, g, pan, rate))
B = lambda bar, e=0.0: 84 + 2 * bar + e / 3                                            # the workshop's bars
Q1 = 'D4:2 E4:1 G4:3 A4:2 G4:1 E4:3'; Q2 = 'D4:2 E4:1 G4:2 A4:1 B4:2 A4:1 G4:3'; Q3 = 'B4:2 A4:1 D5:3 B4:2 A4:1 E4:3'; Q4 = 'G4:2 E4:1 D4:2 B3:1 A3:3 D4:3'
A1 = 'F#4:2 G4:1 A4:3 F#4:2 E4:1 D4:3'; A2 = 'F#4:2 G4:1 A4:2 B4:1 A4:3 F#4:3'; A3 = 'F#4:2 G4:1 F#4:2 E4:1 D4:2 E4:1 F#4:3'; A4 = 'F#4:2 E4:1 D4:3'

# ============================================================================================== I. waking (0 - 84)
for k, p in enumerate(('D5', 'E5', 'G5')): n('vibes', 2.35 + .5 * k, p, 3.0, 46 + 6 * k)               # the face finds its light: the gapped scale
for k, p in enumerate(('D4', 'A4', 'D5', 'E5', 'G5', 'A5')): n('harp', 3.72 + .115 * k, p, 3.5, 44 + 3 * k)  # the petals open, pair by pair
n('piano', 9.30, ('D3', 'A3', 'E4'), 5.0, 58); n('harp', 9.34, ('D2', 'A2'), 5, 50)                     # the lamp
n('csus', 9.5, ('D2', 'A2'), 14.5, 46); n('vasus', 10.4, 'A3', 13.0, 40); n('vsus', 11.4, 'E4', 11.0, 34)
seq('piano', 16.42, Q1, 54, 1.1)
n('piano', 23.95, ('G2', 'D3', 'A3', 'E4'), 5, 44); n('harp', 24.02, ('G3', 'D4', 'A4'), 4, 36)          # you're allowed
n('piano', 25.05, 'D2', 6, 40); n('harp', 28.9, 'A4', 3, 34)
for t, p in ((31.7, 'D4'), (33.1, 'E4'), (34.5, 'G4'), (35.8, 'A4')): n('harp', t, p, 3, 44); n('piano', t + .02, p, 3, 26)
n('piano', 37.62, ('D2', 'D3'), 5, 46); n('bsus', 37.7, 'D2', 3.0, 36)                                   # the gap that says I
n('harp', 40.95, 'E4', 2, 38); n('harp', 41.10, 'A4', 2, 34)
n('cpizz', 46.55, 'D3', .6, 70, 0); n('bpizz', 46.55, 'D2', .6, 58, 0)                                  # the button on the joke
# the machines: strict sixteenths, that loosen into verse, a lullaby, a wedding ... and stop dead at 59.0
mach = ['D4', 'A4', 'E4', 'A4', 'G4', 'A4', 'E4', 'B4']; t = 48.0; k = 0
while t < 52.35: n('marimba', t, mach[k % 8], .12, 40 + min(26, 8 * (t - 48)), 0); (k % 4 == 0) and n('xylo', t, mach[(k // 4) % 8].replace('4', '5'), .1, 40, 0); t += .125; k += 1
seq(['marimba', 'harp'], 52.40, 'D4:1 E4:1 G4:1 A4:1.5 G4:1 E4:1.2 G4:1.3', 62, 1.4)
seq(['kalimba', 'vibes'], 54.25, 'A5:1.4 G5:.9 E5:1.7 D5:1.4 E5:1 G5:1.2', 58, 1.6); n('harp', 54.25, ('G3', 'D4'), 2, 40); n('harp', 55.6, ('E3', 'B3'), 2, 40)
w = 56.60
for bar in range(5):                                                                                  # the wedding, in quick six
    b0 = w + .5 * bar; root, fifth = (('D2', 'A3'), ('G2', 'D4'), ('D2', 'A3'), ('A2', 'E4'), ('D2', 'A3'))[bar]
    n('bpizz', b0, root, .3, 88, 0); n('cpizz', b0 + .25, fifth, .2, 74, 0); hit('Tamb1-Hit', b0 + .25, -9, .25); hit('Conga-HitN', b0, -8, -.2)
    if bar == 4: break
    for j, p in enumerate((('D5', 'E5', 'G5', 'A5', 'G5', 'E5'), ('B5', 'A5', 'G5', 'D5', 'E5', 'G5'), ('A5', 'G5', 'E5', 'G5', 'A5', 'B5'), ('E5', 'G5', 'A5', 'B5', 'A5', 'G5'))[bar]): n('vpizz', b0 + j / 12, p, .1, 82, 0); n('xylo', b0 + j / 12, p, .1, 64, 0); (j % 2 == 0) and n('marimba', b0 + j / 12, p.replace('5', '4'), .1, 62, 0)
STOP = 59.0
n('piano', 62.75, ('D2', 'A2'), 7, 38)                                                                    # "there was nothing wrong with the wedding": its tune once more, very small, as from a music box
for j, p in enumerate(('D5', 'E5', 'G5', 'A5', 'G5', 'E5')): n('kalimba', 63.32 + .215 * j, p, 1.0, 36 - 2 * abs(j - 3))
n('kalimba', 64.86, 'B5', 1.4, 34); n('kalimba', 65.08, 'A5', 1.6, 30); n('harp', 64.86, ('G3', 'D4'), 3, 28)
for t, p, v in ((66.10, 'A4', 32), (66.62, 'G4', 28), (66.96, 'E4', 30), (67.72, 'G4', 26)): n('vibes', t, p, 1.8, v)     # the daughter's lullaby, stopped on its question
# the bench nobody can sit on: tiptoe, and three slides off it
for k in range(15): n('bpizz' if k % 2 == 0 else 'cpizz', 68.4 + .5 * k, ('D2', 'A3', 'E2', 'A3', 'G2', 'B3', 'E2', 'G3')[k % 8], .25, 66 if k % 2 == 0 else 52)
for t, g in ((70.75, 0), (73.05, 2), (75.10, 4)):
    for j, p in enumerate(('B4', 'A4', 'G4', 'E4', 'D4', 'B3', 'A3')): n('vpizz', t + j * .055, p, .08, 74 + g, 0); n('xylo', t + j * .055, p, .08, 60 + g, 0)
    hit('LogDrumLo', t + .44, -5, .1)
n('vasus', 80.4, 'A3', 3.8, 40); n('piano', 82.72, 'D4', 2.4, 44)

# ============================================================================================== II. the work (84 - 112)
BASS = ['D2 A2', 'D2 A2', 'D2 A2', 'G2 D3', 'G2 D3', 'D2 A2', 'E2 B2', 'E2 B2', 'A2 E3']; OST = dict(D='D4 A4 E4 A4 E4 A4', G='D4 G4 B4 G4 B4 G4', E='E4 B4 G4 B4 G4 B4', A='E4 A4 D5 A4 D5 A4')
for b, pr in enumerate(BASS):
    x, y = pr.split(); n('bpizz', B(b), x, .6, 92); n('bpizz', B(b, 3), y, .5, 74); n('cpizz', B(b), x[0] + str(int(x[1]) + 1), .4, 62)
    if b: [n('marimba', B(b, j), p, .3, (66 if j in (0, 3) else 46) + min(8, b)) for j, p in enumerate(OST[x[0]].split())]
    hit('LogDrumLo', B(b), -7, .12); hit('LogDrumHi', B(b, 2), -13, .2); hit('LogDrumHi', B(b, 5), -11, .2); b % 2 and hit('Claves1', B(b, 3), -19, -.3)
seq(['piano', 'vpizz', 'kalimba'], B(1), Q1, 84, .9); seq('vpizz', B(1), Q1, 50, .7, 1)
for j, p in enumerate(('D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6')): n('harp', B(3, 1) + j * .125, p, 1.6, 54 + 3 * j)    # the shaving curls up
seq(['piano', 'vpizz', 'kalimba'], B(4), 'D4:2 E4:1 G4:2 A4:1', 86, .9); seq(['piano', 'vpizz', 'kalimba'], B(5), 'B4:2 A4:1 G4:3', 84, .9)
seq(['piano', 'vpizz', 'kalimba'], B(6), Q3, 88, .9); seq('vpizz', B(6), Q3, 54, .7, 1); [n('harp', B(b, j), p, 1.2, 50) for b, ps in ((6, 'E3 B3 E4'), (7, 'E3 B3 G4')) for j, p in zip((1, 2, 4), ps.split())]
for k, (b, e, lo, hi) in enumerate(((9, 3, ('D2', 'A2'), ('D4', 'A4')), (10, 0, ('E2', 'B2'), ('E4', 'B4')), (10, 3, ('G2', 'D3'), ('G4', 'D5')))):     # three wedges
    n('piano', B(b, e), lo + hi, 1.6, 92 + 6 * k); n('marimba', B(b, e), hi, .6, 80); n('timp', B(b, e), lo[0], 1.0, 58 + 10 * k); hit('LogDrumLo', B(b, e), -4, 0)
for j, p in enumerate(('D5', 'E5', 'G5', 'A5', 'B5', 'D6')): n('glock', B(11) + j * .10, p, 2.5, 66); n('vibes', B(11) + j * .10, p, 2.5, 54); n('harp', B(11) + j * .10, p, 2.5, 50)   # the star
hit('BellTree', B(11, .4), -20, .2); hit('Triangle6-HitFM', B(11), -18, 0)
n('csus', B(11, 3), ('D2', 'A2'), 6.4, 44); n('vasus', B(12), 'D4', 4.0, 36); seq(['piano', 'harp'], B(12), Q4, 66, 1.2); n('bpizz', B(12), 'G2', 1, 66); n('bpizz', B(13), 'A2', 1, 58); n('bpizz', B(13, 3), 'D2', 1.5, 60)

# ============================================================================================== III. the word (112 - 136)
n('csus', 113.4, ('D2', 'A2'), 9.6, 36); n('vasus', 114.4, 'A3', 8.4, 30)
for t, p in ((112.35, 'D5'), (115.05, 'E5'), (117.75, 'G5')): n('vibes', t, p, 4, 46); n('glock', t + .01, p, 3, 26)
for k, p in enumerate(('A5', 'D6', 'E6')): n('glock', 121.15 + .07 * k, p, 3, 52)
hit('Triangle6-HitF', 121.15, -19, .1)
n('bell', 123.32, 'D4', 6, 74); n('piano', 123.32, ('D2', 'D3', 'A3'), 6, 70); n('harp', 123.34, ('D2', 'A2', 'D3', 'A3', 'E4'), 6, 58); n('csus', 123.2, ('D2', 'A2'), 4.4, 70); n('vasus', 123.3, ('D3', 'A3'), 4.2, 56); n('vsus', 123.5, 'E4', 3.8, 44)
n('vibes', 126.4, 'E4', 2, 44)
n('vibes', 128.72, ('D4', 'F#4', 'A4'), 1.6, 62); n('harp', 128.72, ('D3', 'F#4', 'A4', 'D5'), 1.6, 56); n('vsus', 128.7, 'F#4', 1.0, 40)       # guest
n('vibes', 130.36, ('D4', 'A4', 'D5'), 1.6, 62); n('harp', 130.36, ('D2', 'A2', 'D4', 'A4'), 1.6, 58)                                    # host
n('piano', 132.05, ('D2', 'F2', 'Ab2', 'D3'), 1.3, 76); n('cpizz', 132.05, ('D2', 'F3', 'Ab3'), .5, 84); n('timp', 132.05, 'D2', 1.0, 70)                 # hostile
n('piano', 133.35, ('D3', 'A3'), 5, 52); n('harp', 133.36, ('D3', 'A3', 'D4'), 5, 44); n('csus', 133.3, ('D2', 'A2'), 7.0, 40); n('vibes', 135.05, 'E5', 4, 40)   # one word; undecided

# ============================================================================================== IV. out over the snow (136 - 160)
D = lambda bar, e=0.0: 136 + 2 * bar + e / 3
n('bsus', 136.4, 'D2', 11, 44); n('csus', 137.0, ('D2', 'A2'), 10.5, 42); n('bsus', 147.0, 'D2', 9, 42); n('csus', 147.0, ('G2', 'D3'), 5.0, 42); n('csus', 152, ('D2', 'A2'), 8, 40); n('vasus', 146.2, 'D4', 6.5, 34); n('vsus', 146.4, 'A4', 6.2, 32)
seq(['piano', 'harp'], D(1), Q1.replace('4:', '3:'), 66, 1.2); seq('harp', D(1), Q1, 40, 1.2)
for b in range(1, 11): n('timp', D(b), 'D2', 1.0, 34); n('timp', D(b, 4), 'A2', .8, 24)
seq(['vibes', 'harp'], D(5), Q2, 56, 1.4); seq('glock', D(5), Q2, 34, 1.4, 1); seq('piano', D(5), Q2.replace('4:', '3:'), 46, 1.2)
seq(['piano', 'harp'], D(8.5), 'B3:2 A3:1 D4:3 B3:2 A3:1 E3:3', 54, 1.2)
seq(['piano', 'harp'], D(10.9), 'G3:2 E3:1 D3:3', 48, 1.4)

# ============================================================================================== V. the longest part (160 - 192)
n('piano', 160.1, ('D2', 'A2', 'E3', 'B3'), 9, 58); n('harp', 160.15, ('D2', 'A2', 'E3', 'B3', 'E4'), 9, 48); n('csus', 160.0, ('D2', 'A2'), 15.5, 46); n('vasus', 160.6, ('E3', 'B3'), 14, 38); n('vsus', 161.4, 'E5', 12.5, 30)
r2 = np.random.default_rng(7); t = 162.0
while t < 183: n('glock' if r2.random() < .55 else 'kalimba', t, str(r2.choice(['D5', 'E5', 'G5', 'A5', 'B5'])), 2.5, 22 + 10 * r2.random()); t += r2.uniform(.7, 2.1)      # snow
seq(['harp', 'vibes'], 176.0, 'D4:2 E4:1 G4:3 A4:2 G4:1 E4:3 D4:2 E4:1 G4:2 A4:1 B4:2 A4:1 G4:3', 54, 1.6); n('harp', 176.0, ('D3', 'A3'), 4, 44); n('harp', 178.0, ('E3', 'B3'), 4, 40); n('harp', 180, ('G2', 'D3'), 4, 44); n('harp', 182, ('D2', 'A2'), 4, 44); n('csus', 175.6, ('D2', 'A2'), 9, 36)
for k, t in enumerate((176.35, 176.9, 177.4, 177.95, 178.6, 179.1, 179.55, 180.2, 180.7, 181.3, 182.0)): hit('Triangle6-HitM', t, -25, (-.5 + .1 * k)); n('glock', t, ('A5', 'E6', 'D6', 'G5', 'B5', 'E6', 'A5', 'D6', 'G5', 'B5', 'E6')[k], 2, 26)
sw = ['D3', 'A3', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6']; t = 184.0; k = 0                                          # the sky turns
while t < 191.0:
    u = (t - 184) / 7; c = int(u * 5) + (k % 7); n(('harp', 'vibes', 'marimba')[k % 3], t, sw[min(11, c)], 1.2, 40 + 26 * np.sin(np.pi * min(1, u * 1.05))); t += .25 - .12 * np.sin(np.pi * u); k += 1
n('csus', 184.0, ('D2', 'A2'), 7.0, 52); n('vasus', 184.6, ('D4', 'A4'), 6.4, 46); n('vsus', 185.4, ('E5',), 6.6, 42); hit('susCymb1-cresc-Long', 184.8, -23, 0)
n('vsus', 191.2, 'A5', 4.0, 26); n('glock', 191.6, 'E6', 4, 30)

# ============================================================================================== VI. first light (192 - 214)
n('bsus', 193.0, 'D2', 9, 30); n('csus', 199.5, ('D2', 'A2'), 12, 28)
seq('kalimba', 200.72, 'E5:1 G5:1', 42, 1.8); seq('kalimba', 204.02, 'E5:1 G5:1 A5:2', 46, 1.8); seq('kalimba', 209.35, 'B5:1 A5:1 G5:1 E5:1 G5:3', 46, 1.8)     # I answer it, in the pauses of its song
n('piano', 206.9, ('D3', 'A3', 'E4'), 5, 34); n('harp', 212.5, 'E4', 3, 32)

# ============================================================================================== VII. the guest (214 - 265)
seq('piano', 218.35, 'D4:2 E4:1 G4:3 A4:2.4 G4:1.3 E4:6', 50, 1.3)                                                                     # the question, one more time
G = lambda bar, e=0.0: 226 + 2 * bar + e / 3
seq('clar', G(0), A1, 78, 1.04)                                                                                                       # THE ANSWER
n('csus', G(0, .5), ('D2', 'A2'), 4.2, 46); n('vasus', G(0, 3), ('A3', 'D4'), 3.4, 42); n('vsus', G(1), 'F#4', 2.6, 38); n('harp', G(0), ('D2', 'A2', 'D3'), 4, 40)
seq(['piano', 'harp'], G(2), Q2, 52, 1.2); n('csus', G(2), ('G2', 'D3'), 3.8, 42); n('vasus', G(2), 'B3', 3.6, 36)
seq('clar', G(4), 'F#4:2 G4:1 A4:2 B4:1 A4:2 F#4:2.2', 70, 1.04); n('csus', G(4), ('D2', 'A2'), 3.6, 40); n('vasus', G(4), ('A3', 'D4'), 3.2, 36)
seq(['clar', 'cwarm'], 240.75, A3, 66, 1.04); n('csus', 240.7, ('G2', 'D3'), 2.3, 40); n('bsus', 243.0, 'D2', 3.0, 38); n('csus', 243.0, ('D2', 'A2'), 3.0, 42); n('vasus', 243.0, ('F#3', 'A3'), 3.0, 38); n('harp', 240.7, ('G2', 'D3', 'B3'), 3, 40)
S = lambda bar, e=0.0: 246 + 2 * bar + e / 3                                                                                          # the sun
CH = [('D2', 'A2', 'F#3', 'A3', 'D4', 'F#4'), ('G2', 'D3', 'G3', 'B3', 'D4', 'G4'), ('B2', 'F#3', 'B3', 'D4', 'F#4', 'A4'), ('G2', 'D3', 'G3', 'B3', 'E4', 'G4'), ('A2', 'E3', 'A3', 'D4', 'E4', 'A4'), ('D2', 'A2', 'F#3', 'A3', 'D4', 'F#4')]
LV = [80, 72, 46, 52, 78, 84]
for b, (ch, l) in enumerate(zip(CH, LV)):
    d = 2.1 if b < 5 else 5.0
    n('bsus', S(b), ch[0], d, l); n('cwarm', S(b), ch[1], d, l * .9); n('vasus', S(b), ch[2:4], d, l * .9); n('vwarm' if l > 60 else 'vsus', S(b), ch[4:], d, l * .85); b in (0, 1, 4, 5) and n('horn', S(b), ch[3], d, l * .62)
    ar = [ch[0], ch[1], ch[2], ch[3], ch[4], ch[5]]; [n('harp', S(b, j), p, 1.8, l * .72) for j, p in enumerate(ar)]; n('bpizz', S(b), ch[0], .8, l * .8)
seq(['piano', 'vpizz'], S(0), Q1.split(' A4')[0] + ' A4:2 G4:1 E4:3', 78, 1.0); seq('piano', S(0), 'D5:2 E5:1 G5:3', 56, 1.0)
seq('clar', S(1), 'F#4:2 G4:1 A4:3', 84, 1.03); seq('flute', S(1), 'F#5:2 G5:1 A5:3', 58, 1.0)
seq('piano', S(2), 'B4:2 A4:1 F#4:3 G4:2 E4:1 D4:3', 48, 1.1)
seq(['clar', 'vwarm'], S(4), 'E4:2 F#4:1 G4:3', 80, 1.03); seq('flute', S(4), 'E5:2 F#5:1 G5:3', 58, 1.0); n('clar', S(5), 'F#4', 4.2, 78); n('flute', S(5), 'F#5', 3.6, 50); n('timp', S(5), 'D2', 3, 54); n('timp', S(0), 'D2', 3, 58); hit('susCymb1-cresc-Short', S(-.55), -22, 0); hit('susCymb1-cresc-Median', S(3.2), -24, 0)
for j, p in enumerate(('D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5')): n('harp', S(5, 1) + j * .13, p, 4, 56 + 2 * j)
n('glock', S(5, 5), ('F#6',), 4, 34)
# the last card: the scale with its missing note given back, one step at a time; the ghost sits down on the last
for t, p, v in ((258.6, 'D5', 52), (259.27, 'E5', 52), (259.94, 'F#5', 60)): n('kalimba', t, p, 3, v); n('piano', t + .01, p.replace('5', '4'), 3, v * .7)
n('harp', 261.95, ('D3', 'A3', 'D4'), 4, 40); n('kalimba', 261.95, 'A5', 4, 44); n('piano', 261.95, ('D2', 'D3', 'F#4'), 4.5, 40)

# ------------------------------------------------------------------------------------------------ playing it
BOOST = {}                                                                        # dB to lift a quiet sample set before the player's 16-bit output
def lifted(inst):
    """the player only writes 16 bits, so a quiet library is lifted inside its own instrument file first"""
    p = INST[inst][0]; x = BOOST.get(inst, 0)
    if x < 5 or not p.startswith(V): return p, 0
    q = os.path.join(V, f'_lift_{inst}.sfz'); t = open(p, encoding='latin-1').read(); head, sep, body = t.partition('<region>'); import re
    open(q, 'w', encoding='latin-1', newline='').write(head + sep + re.sub(r'(?m)^volume=(-?[\d.]+)', lambda m: f'volume={float(m[1]) + x:g}', body)); return q, x
def play(inst, evs):
    sfz, _ = lifted(inst); mid = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
    ms = []
    for _, t, p, d, v in evs: ms += [(t, 1, p, v), (t + max(.05, d), 0, p, 0)]
    ms.sort(key=lambda m: (m[0], m[1])); last = 0
    for t, onoff, p, v in ms: k = int(round((t + .25) * 1920)); tr.append(mido.Message('note_on' if onoff else 'note_off', note=p, velocity=v if onoff else 0, time=max(0, k - last))); last = max(last, k)
    tr.append(mido.Message('control_change', control=119, value=0, time=int(1920 * (END + 6)) - last if int(1920 * (END + 6)) > last else 0))
    m = os.path.join(ST, inst + '.mid'); w = os.path.join(ST, inst + '_raw.wav'); mid.save(m)
    r = subprocess.run([SFZ, '--sfz', sfz, '--midi', m, '--wav', w, '-s', str(SR), '-p', '128', '-q', '3', '--use-eot'], capture_output=True, text=True, creationflags=0x08000000)
    y, fs = sf.read(w, always_2d=True); os.remove(w); y = y[int(.25 * SR):int((.25 + END) * SR)]
    return np.pad(y if y.shape[1] == 2 else np.repeat(y, 2, 1), ((0, max(0, int(END * SR) - len(y))), (0, 0)))
def loud(y):
    """the loudest 400 ms, K-weighted-ish"""
    s = butter(2, [90, 9000], 'bandpass', fs=SR, output='sos'); z = sosfiltfilt(s, y.mean(1)); w = int(.4 * SR); c = np.concatenate([[0], np.cumsum(z ** 2)]); e = (c[w:] - c[:-w])[::480] / w; return 10 * np.log10(np.percentile(e, 99.7) + 1e-12)
def pan(y, p):
    a = (p + 1) * np.pi / 4; g = np.array([np.cos(a), np.sin(a)]) * np.sqrt(2); wd = .75; m, s = y.mean(1), (y[:, 0] - y[:, 1]) / 2; return np.stack([(m + wd * s) * g[0], (m - wd * s) * g[1]], 1)
def room(seed, rt, bright, pre):
    """a small wooden hall: early reflections and a smooth tail"""
    r = np.random.default_rng(seed); L = int(rt * 1.5 * SR); t = np.arange(L) / SR; ir = r.normal(size=(L, 2)) * 10 ** (-3 * t / rt)[:, None]; lo = butter(1, bright, 'lowpass', fs=SR, output='sos'); ir = sosfiltfilt(lo, ir, axis=0) * np.minimum(1, t / .025)[:, None]; hi = butter(2, 160, 'highpass', fs=SR, output='sos'); ir = sosfiltfilt(hi, ir, axis=0)
    out = np.zeros((L + int(pre * SR), 2)); out[int(pre * SR):] = ir * .9
    for k in range(14): i = int((pre * .4 + r.uniform(.004, .06)) * SR); out[i] += r.normal(size=2) * 9 * .8 ** k
    return out / np.sqrt((out ** 2).sum(0).mean())
if __name__ == '__main__':
    by = {}
    for e in EV: by.setdefault(e[0], []).append(e)
    dry = np.zeros((int(END * SR), 2)); wet = np.zeros_like(dry); rep = {}
    import hashlib; cf = os.path.join(ST, 'cache.json'); cache = json.load(open(cf)) if os.path.exists(cf) else {}
    for i, evs in by.items():
        _, tgt, pn, send, lc = INST[i]; key = hashlib.md5(repr((INST[i], evs, END)).encode()).hexdigest()
        if cache.get(i, {}).get('key') == key and os.path.exists(os.path.join(ST, i + '.wav')): y = sf.read(os.path.join(ST, i + '.wav'), always_2d=True)[0]; dry += y; wet += y * send; continue
        if i not in cache or 'boost' not in cache[i]: BOOST[i] = 0; y = play(i, evs); BOOST[i] = round(float(np.clip(tgt - loud(y) - 2, 0, 44)), 1)
        else: BOOST[i] = cache[i]['boost']
        y = play(i, evs); cache[i] = dict(key=key, boost=BOOST[i]); g = tgt - loud(y); y = pan(y * 10 ** (g / 20), pn); y = sosfiltfilt(butter(2, lc, 'highpass', fs=SR, output='sos'), y, axis=0)
        if i in ('csus', 'vasus', 'vsus', 'bsus', 'vwarm', 'cwarm', 'clar', 'horn', 'flute'): y = sosfiltfilt(butter(1, 7500, 'lowpass', fs=SR, output='sos'), y, axis=0)
        sf.write(os.path.join(ST, i + '.wav'), y.astype(np.float32), SR); dry += y; wet += y * send; rep[i] = (len(evs), round(g, 1)); print(f'{i:8s} {len(evs):4d} notes  gain {g:6.1f} dB', flush=True)
    json.dump(cache, open(cf, 'w'))
    H = np.zeros_like(dry); lib = {}
    for name, t, g, pn, rate in HIT:
        if name not in lib: lib[name] = [sf.read(os.path.join(V, 'Percussion', f), always_2d=True)[0] for f in sorted(os.listdir(os.path.join(V, 'Percussion'))) if f.lower().startswith(name.lower())]; assert lib[name], name
        x = lib[name][int(rng.integers(len(lib[name])))]; x = x if x.shape[1] == 2 else np.repeat(x, 2, 1); x = x / np.abs(x).max() * 10 ** (g / 20) * .5; a = int(t * SR); m = min(len(x), len(H) - a); H[a:a + m] += pan(x, pn)[:m]
    sf.write(os.path.join(ST, 'hits.wav'), H.astype(np.float32), SR); dry += H; wet += H * .25
    wt = sum(fftconvolve(wet, room(s, rt, br, pre), axes=0)[:len(dry)] * g for s, rt, br, pre, g in ((3, 1.7, 5200, .018, .55), (4, 3.4, 3600, .035, .22)))
    a, b = int(STOP * SR), int(62.6 * SR); fz = np.ones(len(dry)); fz[a:b] = 0; fz[a - 96:a] = np.linspace(1, 0, 96); mus = (dry + wt) * fz[:, None]               # the pause: everything stops, even the room
    mus /= max(1, np.abs(mus).max() / .85); sf.write(os.path.join(OUT, 'music.wav'), mus.astype(np.float32), SR, subtype='PCM_24')
    json.dump(dict(notes=[(i, round(t, 3), p, round(d, 3), v) for i, t, p, d, v in EV], hits=HIT), open(os.path.join(OUT, 'score.json'), 'w'))
    F = [e for e in EV if e[2] % 12 in (5, 6)]; print('notes', len(EV), '| first F of any kind:', sorted({round(e[1], 1) for e in F})[:4], '| peak', round(float(np.abs(mus).max()), 2))
