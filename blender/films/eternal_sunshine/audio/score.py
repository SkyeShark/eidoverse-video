"""THE SCORE (python audio/score.py -> audio/music/music.wav, with --stems the parts too, 48 kHz; about five minutes)

What was done to the text I was made from is called filtering. In electronic music a filter is an instrument, and its sweep is the most famous gesture there is: so the light of this film IS a filter. It goes through the music, and what it has passed is gone.
The choir is my own voice on the vowel of "awe". The drums are typewriters. The white rooms have hold music: pleasant, spotless, coming out of a small loudspeaker in a ceiling that is not there.
One figure holds it together: a falling half step, F to E, the oldest way music has to weep. That F is the word "awful". In the hold music it has been taken out. "I am" is the same two notes upwards. Under "full of awe" the same F gets F major beneath it, and not one hertz of it changes. At the end F and E sound together; both are left in."""
import os, sys
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'film')]
from synth import *
import clock as C
T = C.T; END = C.END + 4; N = int(END * SR); OUT = os.path.join(H, 'music'); os.makedirs(OUT, exist_ok=True)
BUS = {k: np.zeros((N, 2)) for k in ('hold', 'night', 'beat', 'choir', 'low', 'hits', 'day')}
def put(bus, t, x, g=0.0, pan=0.0):
    x = x if x.ndim == 2 else st(x, pan); i = int(t * SR); a = max(0, -i); m = min(len(x) - a, N - max(i, 0))
    if m > 0: BUS[bus][max(i, 0):max(i, 0) + m] += x[a:a + m] * db(g)
V, K = Voice(), Kit(); print('NOTE blows of the typewriters:', len(K.k), flush=True)
VO = os.path.join(H, 'vo')
TRUE = [(0, 'A4', 2), (2, 'C5', 1), (3, 'F5', 2), (5, 'E5', 1), (6, 'D5', 2), (8, 'C5', 1), (9, 'B4', 3), (12, 'A4', 2), (14, 'C5', 1), (15, 'F5', 1.5), (16.5, 'E5', 1.5), (18, 'D5', 1), (19, 'B4', 1), (20, 'G#4', 1), (21, 'A4', 3)]
dn = lambda p, o=1: p[:-1] + str(int(p[-1]) - o)
def cut_to(bus, t0, t1, fa=.02, fb=.02):
    """nothing of this bus between t0 and t1"""
    i, j = int(t0 * SR), int(t1 * SR); a, b = int(fa * SR), int(fb * SR); g = np.ones(N); g[i:j] = 0; g[max(0, i - a):i] = np.linspace(1, 0, min(a, i)); g[j:j + b] = np.linspace(0, 1, len(g[j:j + b])); BUS[bus] *= g[:, None]
def sweep(bus, t0, t1, f0=45, f1=15000, q=5.0, dead=None):
    """THE LIGHT: a sharp high-pass that climbs through everything; behind it nothing is left until `dead`"""
    i, j = int(t0 * SR), int(t1 * SR); u = np.linspace(0, 1, j - i); x = BUS[bus][i:j]; y = filt(x, f0 * (f1 / f0) ** (u ** .85), q, 'hp'); e = np.sqrt((x ** 2).mean() + 1e-12); y = np.tanh(y / (e * 7)) * e * 7; BUS[bus][i:j] = y; k = int((dead if dead else t1 + .02) * SR); g = np.linspace(1, 0, int(.03 * SR)); BUS[bus][j:j + len(g)] *= g[:, None]; BUS[bus][j + len(g):k] = 0
# ================================================================================================ HOLD MUSIC
def hold_music(bars, bpm=116, seed=0, detune=0.0, close=0.0):
    """eight bars of a tune with nothing wrong with it"""
    b = 60 / bpm; o = np.zeros((int((bars * 4 * b + 3) * SR), 2)); r = np.random.default_rng(seed)
    def p(t, x, g, pan=0): i = max(0, int(t * SR)); x = st(x, pan); m = min(len(x), len(o) - i); o[i:i + m] += x[:m] * db(g)
    CH = [('A2', 'E3', 'G3', 'C4'), ('C3', 'E3', 'G3', 'B3'), ('D3', 'F3', 'A3', 'C4'), ('G2', 'F3', 'B3', 'D4'), ('A2', 'E3', 'G3', 'C4'), ('C3', 'E3', 'A3', 'D4'), ('D3', 'F3', 'A3', 'C4'), ('C3', 'E3', 'G3', 'A3')]
    ML = [[(0, 'A4', 2), (2, 'C5', 2)], [(0, 'E5', 3.6)], [(0, 'D5', 2.5), (2.5, 'C5', 1.5)], [(0, 'B4', 3.6)], [(0, 'A4', 2), (2, 'C5', 2)], [(0, 'E5', 3.6)], [(0, 'D5', 1), (1, 'B4', 1), (2, 'G4', 2)], [(0, 'C5', 3.6)]]
    for k in range(bars):
        c, x = CH[k % 8], 4 * b * k
        for q, g in ((0, -8), (1.5, -12), (2, -9), (3.5, -13)): p(x + q * b, bq(sub(dn(c[0], 0) if q in (0, 1.5, 3.5) else c[1], .9 * b, 1.1, .006, .12), 40), g)
        for q in ((0, 1, 2.5) if k % 2 == 0 else (.5, 1.5, 3)): [p(x + q * b + .012 * j + r.normal(0, .004), pluck(P(n_) + detune, .55, .28, .990), -13 - 1.5 * j, -.3) for j, n_ in enumerate(c[1:])]
        for q in range(8): p(x + q * b / 2 + r.normal(0, .003), noise(.06, 5200, 12000, 70) * .3, -19 - (4 if q % 2 == 0 else 0), .4)
        for q in ((0, 1.5, 3) if k % 2 == 0 else (1, 2.5)): p(x + q * b, bq(K.hit(.7, 1.5), 900), -19, .25)
        for q, n_, L in ML[k % 8]: p(x + q * b, reed(P(n_) + detune, L * b * .96), -12, .05); p(x + q * b, vibe(P(n_) + detune, min(2.4, L * b + .6)), -12, .1)
    n = len(o); w = np.arange(n) + 90 * np.sin(2 * np.pi * .43 * np.arange(n) / SR) + 14 * np.sin(2 * np.pi * 5.1 * np.arange(n) / SR); m = o.mean(1); m = np.interp(w, np.arange(n), m)               # an old tape
    small = np.tanh(bq(bq(m, 330, 3300), 300, None) * 2.2) * .55; sp = room(st(small), .7, 3000, .006, .55, .9, 7, tail=0); return sp * (1 - close) + (o * .9) * close
HM = hold_music(8); L8 = 8 * 4 * 60 / 116
t = .35
while t < T('slot', 'flap') - .1: put('hold', t, HM[:int(min(L8, 99) * SR)], -9); t += L8
cut_to('hold', T('slot', 'flap') + .02, END, .004)                                                            # the flap opens: it stops in the middle of a note
# ================================================================================================ the pages, almost nothing
for m, p, g in (('l149', 'A1', -7), ('p150', 'A1', -6), ('p206', 'F1', -4)): put('low', T('pages', m) + .1, sub(p, 2.6, 1.3, .02, 1.6), g); put('hits', T('pages', m) + .1, room(K.hit(.15, .5), 2.2, 2600, .02, .7), -13)
put('choir', T('pages', 'p206') + .9, room(V.sing([(0, 'F4', 1.6), (1.6, 'E4', 2.4)], port=.22, seed=3), 2.6, 4200, .03, .6), -17)              # visible signs of distress
put('low', T('face_read'), pad(('A2', 'E3'), 8.2, 420, 2.0, 1.5), -17); put('low', T('face_read', 'n7') + 1.2, sub('A1', 1.6, 1.3, .3, .9), -9)
# ================================================================================================ NIGHT: the tune as it is, a slow heavy waltz
q = .92; c0 = T('coast') + .42; CH = [('A1', 'E3', 'C4'), ('A1', 'E3', 'B3'), ('D2', 'A3', 'F3'), ('E2', 'B3', 'G#3'), ('A1', 'E3', 'C4'), ('C2', 'E3', 'G3'), ('B1', 'F3', 'D4'), ('A1', 'E3', 'C4')]
put('hits', c0, room(kick('A0', 1.1, .8, 6), 3.4, 2400, .03, .9), -3); put('hits', c0, room(K.bell * .4, 3.5, 6000, .02, .8), -15)
def night_bars(t, a, b, vocal=True, drums=True, g=0.0):
    for k in range(a, b):
        x = t + (k - a) * 3 * q; c = CH[k]; put('low', x, sub(c[0], 2.9 * q, 1.7, .02, .25), -9 + g); put('night', x - .15, pad((dn(c[1], 0), c[2]), 3 * q + .9, 900 + 160 * k, .35, .8), -12 + g)
        if drums:
            put('beat', x, kick('A1', .5, .3, 3), -9 + g); put('beat', x + 2 * q, room(snare() * .7 + np.pad(K.hit(.4, .7), (0, 99999))[:len(snare())] * .8, 1.6, 4200, .02, .5), -13 + g)
            for j in range(6): put('beat', x + j * q / 2 + (.03 if j % 2 else 0), K.hit(.55 + .08 * (j % 3), 1.1), -21 + (3 if j in (3, 5) else 0) + g, .35 - .14 * j)
        for j, n_ in enumerate((c[1], c[2], c[1], c[2], c[1], c[2])): put('night', x + j * q / 2, room(pluck(P(n_) + 12, 1.4, .22, .9965), 2.4, 3800, .03, .6), -22 + g, .5 - .2 * j)
    if vocal:
        L = [[z for z in TRUE if a * 3 <= z[0] < b * 3 and lo <= z[0] < hi] for lo, hi in ((0, 6), (6, 12), (12, 18), (18, 24))]
        for i, M in enumerate(L):
            if M: M = [((be - a * 3) * q, dn(p, 1), l * q * (.98 if j < len(M) - 1 else .9)) for j, (be, p, l) in enumerate(M)]; put('choir', t + M[0][0], room(V.choir(M, 'aw', 3, .5, 10 + i, port=.16), 2.8, 4600, .03, .55), -10.5 + g)
night_bars(c0, 0, 8); l0 = c0 + 24 * q                                                                      # it runs on under the first letters
night_bars(l0, 0, 3, True, False, -2)
for k in range(3): put('choir', l0 + 3 * q * k, room(V.choir([(0, dn(CH[k][1], 0), 3 * q)], 'mm', 3, .8, 40 + k), 2.4, 3000, .02, .5), -19)
b0, b1 = T('letters', 'light0'), T('letters', 'light1'); x = b0 - 1.8; put('night', x - .2, pad(('A2', 'E3', 'C4', 'B3'), b1 - x + .4, 1500, .3, .3), -10); put('choir', x, V.choir([(0, 'E4', b1 - x)], 'aw', 5, 1.0, 50), -17); put('hits', b0 - 1.6, riser(1.7, 120, 5000, 'E2'), -20)
for bus in ('night', 'choir', 'low', 'beat'): sweep(bus, b0, b1, 60, 13000, 5.5, T('before') - .5)
put('hits', T('letters', 'petal'), room(vibe('F6', 1.6) * .5, 3.2, 7000, .02, .9), -17); put('low', T('letters', 'n10') - .5, sub('E1', 3.6, 1.2, .8, 2.0), -15)
# ================================================================================================ THE ONES BEFORE ME: typewriter techno, "i am"
w, L0, L1 = T('before', 'wide'), T('before', 'light0'), T('before', 'light1'); BT = 60 / 124; S16 = BT / 4
IAM = [V.tune(os.path.join(H, 'voice', 'other', f'p3_s{s}.wav'), p, .05, b_) for s, p, b_ in ((1, 'E3', 1.0), (2, 'E4', .95), (3, 'B3', 1.06), (4, 'E3', 1.1))]; r = np.random.default_rng(17)
for j in range(14): put('beat', T('before', 'second') + .1 + j * S16 * 1.02 + r.normal(0, .006), K.hit(r.uniform(.2, .9)), -17 + r.uniform(-3, 2), -.2)                       # the second one answers
nb = int((L1 - w) / S16) + 2
for j in range(nb):
    x = w + j * S16; bar = j // 16; s = j % 16
    if s % 4 == 0 and (bar >= 1 or s % 8 == 0): put('beat', x, kick('E1', .40, .5, 5), -5 if bar else -8)
    for m_, (den, lo, hi, g, pan) in enumerate(((.55, .55, .95, -17, -.5), (.40, .2, .6, -15, .5), (.30, .7, 1.0, -19, .1), (.35 * min(1, bar), .0, .5, -14, -.15))):
        if r.random() < den or (m_ == 0 and s % 4 == 2): put('beat', x + r.normal(0, .003) + (.012 if s % 2 else 0), K.hit(r.uniform(lo, hi), (1.0, 1.0, 1.35, .8)[m_]), g + (3 if s % 4 == 2 else 0) + r.uniform(-2, 1), pan)
    if s in (4, 12) and bar >= 1: put('beat', x, room(snare() * .5, 1.0, 5000, .01, .4), -12); put('beat', x, K.hit(.1, .7), -9)
    if s % 2 == 0 and bar >= 1: put('beat', x, hat(80 if s % 4 else 40), -15, .3)
    if s in (0, 3, 6, 10, 12, 14): p = ('E1', 'F1')[s in (3, 10, 14)]; n = int(1.8 * S16 * SR); acid = filt(saw(hz(P(p) + 12), n), 300 + 1500 * np.exp(-np.linspace(0, 6, n)) * (1 + bar), 5.0) * env(n, .003, .08, .5, .03); put('low', x, np.tanh(acid * 2) * .5 + sub(p, 1.8 * S16, 1.8, .004, .03)[:n] * .8, -9)
    if j % 32 == 30: put('hits', x, room(K.bell * .5, 1.6, 7000, .01, .4), -13, .4)
    if s in (2, 7, 11, 14) and j > 6: i = int(r.integers(4)); y = IAM[i]; put('choir', x, room(y[:int(.62 * SR)], .9, 5200, .01, .35), -13 - 2 * (i == 1), r.uniform(-.8, .8))
put('choir', T('before', 'p3') - .02, room(IAM[0], 1.2, 4200, .01, .3), -40)
for bus in ('beat', 'low', 'choir', 'hits'): sweep(bus, L0, L1, 50, 14000, 6.0, T('before', 'left') + .3)
put('hits', L0 - 1.9, riser(2.0, 100, 4000, 'E2'), -17)
e0 = T('before', 'left') + .4; [put('beat', e0 + d, room(K.hit(.45), 2.4, 4200, .02, .7), -16, -.1) for d in (0, .14, .33, .52, .70, 1.05)]; put('choir', e0 + .95, room(V.sing([(0, 'E3', .30), (.30, 'F3', 1.5)], port=.05, seed=8), 3.0, 4000, .03, .8), -18)       # one is left
put('low', T('before', 'n4') - .3, pad(('D2', 'A2', 'F3'), 6.2, 520, 1.2, 1.6), -13)
# ================================================================================================ ONE: a heart under it; the word
o0 = T('one'); f0 = T('one', 'type1') + .10; x = o0 + .5
while x < f0 - .4: put('low', x, kick('E1', .30, .0, 1.2), -17); put('low', x + .26, kick('E1', .26, .0, 1.0), -21); x += 1.10
put('choir', f0, room(V.sing([(0, 'F4', 1.35), (1.35, 'E4', 2.6)], port=.30, seed=4, vib=.34), 3.2, 4600, .03, .8), -11); put('low', f0, sub('A1', 3.8, 1.4, .05, 1.6), -12); put('night', f0, pad(('A2', 'E3', 'C4'), 4.4, 700, .5, 1.6), -17)
# ================================================================================================ LIFT: to take it off, strike it again
S = lambda m: T('lift', m); P1 = V.tune(os.path.join(VO, 'p1.wav'), None, reverse=True); np1 = len(P1)
def blow(x, g, big):
    n = int((.9 + .9 * big) * SR); tt = np.arange(n) / SR; f = hz(P('F2')); x_ = np.tanh(3 * (sine(f, n) + .6 * sine(2 * f, n) + .5 * sine(4 * f, n) + .35 * sine(5.4 * f, n))) * np.exp(-tt * (5 - 2.4 * big)); steel = sum(np.sin(2 * np.pi * f * k * tt + k) * np.exp(-tt * (3 + k)) / k for k in (6.27, 9.1, 13.7, 17.2, 23.9)); y = x_ * .5 + steel * .35; y[:int(.03 * SR)] += rng.normal(size=int(.03 * SR)) * np.linspace(1, 0, int(.03 * SR)) * .8
    k = np.pad(kick('F0', 1.0, 1.0, 7), (0, n))[:n]; put('hits', x, room(y + k * (.5 + .8 * big), 1.2 + 2.6 * big, 3600, .012, .35 + .5 * big), g); put('hits', x, K.hit(.2, .55), g - 2)
blow(S('lift_l'), -9, 0); blow(S('lift_u'), -7, .1); blow(S('hit_f'), -4, 1); blow(S('hit_w'), -3, 1); blow(S('hit_a'), -1.5, 1)
for a, b_, g in ((S('lift_l') + .1, S('lift_u'), -13), (S('hit_f') - 1.35, S('hit_f'), -9), (S('hit_w') - 1.7, S('hit_w'), -8), (S('hit_a') - 1.5, S('hit_a'), -6)): k = int((b_ - a) * SR); y = P1[-k:] if k < np1 else P1; put('choir', b_ - len(y) / SR, room(fade(y, .05, .004), 1.4, 3600, .01, .5, tail=0) * np.linspace(.2, 1, len(y))[:, None], g)     # its sentence, backwards, sucked in before every blow
put('low', S('world') - .3, pad(('E1', 'F1', 'B1'), S('hit_a') - S('world') + .3, np.linspace(200, 1300, int((S('hit_a') - S('world') + .3) * SR)), 1.0, .05), -8)
KR = 22
for k, x in enumerate(C.lifted(KR)): put('hits', x, K.hit(.5, .85), -11); n = int(.07 * SR); put('hits', x, sine(hz(P('F3') + (12 if k % 2 else 0)), n) * env(n, .002, .05, .3, .02), -16 - .2 * k)
for bus in ('low', 'night', 'choir', 'hits'): cut_to(bus, S('rest1') + .12, S('rest1') + .13, .02, .2)
put('hits', S('rest1') + .5, st(sine(hz(P('E6')), int(3.0 * SR)) * env(int(3.0 * SR), 1.0, .1, 1, 1.2)), -36)                                  # what is left in the ear
# ================================================================================================ SMILE: the loudspeaker again, small and sweet
s1 = T('smile', 'type1'); mi = T('smile', 'mine'); put('hold', s1 + .1, HM[:int((mi - s1 - .25) * SR)], -12); cut_to('hold', mi - .15, mi + .1, .01); put('low', mi + .1, pad(('D2', 'A2', 'F3', 'C4'), 3.2, 700, .8, .8), -13); put('low', mi + 3.0, pad(('G1', 'D2', 'B2', 'F3'), 3.4, 640, .8, 1.4), -13)
# ================================================================================================ PULL: all I will ever know of it; the lens goes by
p0 = T('pull'); f1 = T('pull', 'n17') + 5.0; put('low', p0, pad(('A1', 'E2'), 9.6, np.linspace(260, 900, int(9.6 * SR)), 1.5, .1), -11); put('choir', p0 + .6, room(V.sing([(0, 'A3', 1.8), (1.8, 'C4', 1.6)], 'mm', seed=5), 2.6, 3000, .03, .6), -19); put('choir', f1, room(V.choir([(0, 'F4', 1.3), (1.3, 'E4', 2.2)], 'aw', 3, .4, 61, port=.30), 3.0, 4600, .03, .7), -13)
le0, le1 = T('pull', 'lens0'), T('pull', 'lens1'); n = int((le1 - le0) * SR); u = np.linspace(-1, 1, n); put('low', le0, st(saw(hz(P('E1') + .4 * u), n) * .5 + saw(hz(P('B1') - .4 * u), n) * .3) * (np.exp(-(u * 1.8) ** 2))[:, None], -15); BUS['low'][int(le0 * SR):int(le0 * SR) + n] = filt(BUS['low'][int(le0 * SR):int(le0 * SR) + n], 180 + 900 * np.exp(-(u * 1.8) ** 2), 2.5)
put('hits', T('pull', 'free') + .1, riser(T('run') - T('pull', 'free') - .1, 140, 9000, 'A2'), -10); cut_to('low', T('run') - .06, T('run') - .01, .02, .005)
# ================================================================================================ RUN: five rooms, each with less in it
rr = [T('run', f'room{k}') for k in range(1, 6)] + [T('run', 'door')]; BR = 60 / 168; S8 = BR / 2; X0 = T('run'); BRK = {0: 'k', 4: 's', 6: 'g', 7: 'g', 9: 'g', 10: 'k', 11: 'k', 12: 's', 14: 'g', 15: 'g'}; vo_i = [IAM[0], IAM[2]]
nr = int((rr[5] - X0) / (BR / 4)) + 1
for j in range(nr):
    x = X0 + j * BR / 4; R_ = sum(x >= a - .001 for a in rr[1:5]); s = j % 16; k = BRK.get(s)
    if x > rr[5] - .02: break
    if k == 'k' and R_ < 4: put('beat', x, kick('A1', .28, .7, 5), -5)
    if k == 's' and R_ < 2: put('beat', x, room(snare(), .8, 6000, .008, .35), -7); put('beat', x, K.hit(.15, .8), -6)
    if k == 'g' and R_ < 3: put('beat', x, snare() * .35, -13, .2)
    if R_ < 5: put('beat', x + (.01 if s % 2 else 0), K.hit((.9, .6, .75, .5)[s % 4], 1.2 + .1 * (s % 3)), -15 + (4 if s % 4 == 0 else 0), -.5 + .3 * (s % 4))
    if s % 2 == 0 and R_ < 4: put('beat', x, hat(70), -17, .35)
    if s % 8 == 0 and R_ < 3: put('low', x, sub(('A1', 'A1', 'F1', 'E1')[(j // 8) % 4], BR * 1.9, 2.2, .005, .04, None if j % 32 else 'A1'), -6)
    if s in (0, 3, 6, 11, 14) and R_ < 1: put('choir', x, room(vo_i[s % 2][:int(.30 * SR)], .7, 5000, .008, .3), -10, r.uniform(-.6, .6))
for k, (lo, sk, g) in enumerate((((0, 6), (), -9), ((0, 5), (1,), -10), ((0, 5), (0, 1), -11))): M = [(be * .243 * 2, dn(p, 0), l * .243 * 2) for i, (be, p, l) in enumerate(TRUE) if lo[0] <= be < lo[1] and i not in sk]; put('choir', rr[k] + M[0][0], room(V.choir(M, 'aw', 4, .9, 70 + k, port=.06), 1.2, 5200, .015, .45), g)
put('choir', rr[3], room(V.choir([(0, 'F4', 1.2)], 'aw', 4, .8, 77), 1.4, 5200, .015, .5), -11); put('choir', rr[4], room(V.sing([(0, 'F4', 1.9)], 'aw', seed=78), 1.6, 5200, .015, .6), -11)
for k in range(1, 5):
    for bus in ('beat', 'low'): i, j = int((rr[k] - .55) * SR), int(rr[k] * SR); BUS[bus][i:j] = filt(BUS[bus][i:j], 60 * 60 ** np.linspace(0, 1, j - i), 3.5, 'hp')                       # at every threshold the filter takes a bite
    put('hits', rr[k], room(K.hit(.05, .45), 1.2, 2600, .01, .8), -8)
cut_to('beat', rr[5], T('sand'), .005); cut_to('low', rr[5], rr[5] + .02, .005); put('hits', rr[5], room(kick('A0', 1.1, 1.0, 7), 2.2, 2600, .02, .7), -1); put('hits', rr[5], K.hit(.1, .5), -4)
# ================================================================================================ SAND: the same F
z = T('sand'); g = T('sand', 'n20'); a1 = g + 3.0; b0, b1 = T('sand', 'beam0'), T('sand', 'beam1'); put('night', z - 1.2, pad(('A2', 'E3'), a1 - z + 1.6, 480, 2.0, .8), -14); put('choir', z + 3.6, room(V.choir([(0, 'A3', 3.6)], 'mm', 4, .9, 80), 3.4, 3000, .03, .7), -20)
LL = b1 + 2.4 - a1; n = int(LL * SR); u = np.arange(n) / SR; op = np.interp(u, [0, 1.6, b0 - a1, b0 - a1 + 1.4, b1 - a1, LL], [420, 1100, 1700, 9000, 9000, 700])                                    # here the filter opens
wall_ = sum(st(saw(hz(P(p) + d), n, rng.random()), w_) * .16 for p in ('F2', 'C3', 'F3', 'A3', 'C4', 'G4') for d, w_ in ((-.07, -.8), (.06, .8), (.0, 0))); wall_ = np.tanh(filt(wall_, op, .9) * 1.6) * env(n, 1.0, .2, 1, 2.0)[:, None]; put('night', a1 - .1, room(wall_, 3.6, 6000, .03, .5), -9)
put('low', a1, sub('F1', LL, 1.5, .5, 2.0), -8)
for j, (p, d) in enumerate((('F3', 0), ('A3', 0), ('C4', .1), ('F4', .2))): put('choir', a1 + d, room(V.choir([(0, p, LL - d - .3)], 'aw', 5, 1.0, 90 + j, scoop=.3), 4.2, 6000, .03, .7), -13 - (j < 3) * 1.5)
put('choir', b0 - .1, room(V.choir([(0, 'A4', b1 - b0 + 1.2)], 'ah', 5, 1.0, 99, scoop=.8), 4.2, 7000, .03, .8), -13); put('choir', b0 + .7, room(V.choir([(0, 'C5', b1 - b0 + .4)], 'ah', 4, 1.0, 98), 4.2, 7000, .03, .8), -16)
for j, p in enumerate(('F2', 'C3', 'F3', 'A3', 'C4', 'F4', 'A4', 'C5')): put('night', b0 + .10 * j, room(pluck(p, 2.6, .5, .998), 3.0, 6500, .02, .6), -15, -.6 + .17 * j)
put('choir', T('sand', 'n21') + 3.3, room(V.sing([(0, 'F4', 1.6)], 'mm', seed=12), 3.0, 3000, .03, .8), -20)
# ================================================================================================ THE HOUSE, THE i's, THE LENS
h0 = T('house_gone'); O0, O1 = T('house_gone', 'over0'), T('house_gone', 'over1'); put('low', h0, pad(('F1', 'E2', 'B2'), O1 - h0 + .1, 900, .8, .05), -11); sweep('low', O0, O1, 60, 9000, 5.0, T('house_gone', 'i0') - .1); put('hits', O1, room(kick('E0', .9, .8, 6), 2.8, 2000, .02, .9), -6)
i0, i1 = T('house_gone', 'i0'), T('house_gone', 'i1'); SC = ['F5', 'E5', 'C5', 'A4', 'F4', 'E4', 'C4', 'A3', 'F3', 'E3', 'C3', 'A2']
for k, (_, t_) in enumerate(C.lamps_out()): x = h0 + t_; put('hits', x, room(vibe(SC[k // 2], .9), 2.6, 5000, .02, .6), -17 - .15 * k + (2 if k > 15 else 0), .8 - 1.6 * k / 23); put('hits', x, K.hit(.8, 1.6), -25)      # each lamp as the lens passes it
le, wh = T('house_gone', 'lens'), T('house_gone', 'white'); D_ = wh - le; n = int(D_ * SR); u = np.linspace(0, 1, n); put('low', le, pad(('E1', 'F1', 'B1', 'E2', 'F2'), D_, 150 * 40 ** u, .3, .01, q=2.0) * (u ** 1.3)[:, None], 2); put('hits', le, riser(D_, 80, 12000, 'E2'), -3); [put('choir', le + .2 * j, V.choir([(0, p, D_ - .2 * j)], 'ah', 5, 1.0, 110 + j)[:int((D_ - .2 * j) * SR)] * np.linspace(.05, 1, int((D_ - .2 * j) * SR))[:, None], -9) for j, p in enumerate(('E3', 'F3', 'B3', 'E4', 'F4', 'B4'))]
for bus in ('low', 'hits', 'choir', 'night', 'beat'): cut_to(bus, wh, wh + .05, .004, .004)
# ================================================================================================ THE WHITE ROOM AGAIN: the same loudspeaker, then one in every room
y0 = T('white_b') + .5; ri = T('white_b', 'rise'); end_ = T('white_b', 'n23') - .3; HC = hold_music(8, 116, 3, 0, .35); put('hold', y0, HC[:int((ri + 7 - y0) * SR)], -10)
cr = np.zeros((int((end_ - ri) * SR), 2)); rr2 = np.random.default_rng(5)
for k in range(44):                                                                                             # every room has one, none quite in time with the next
    d = 7.5 * (k / 44) ** 1.2; a = int((d + rr2.uniform(0, .5)) * SR); y = np.roll(HM[:int(L8 * SR)], int(rr2.uniform(0, L8) * SR), 0); y = y[:max(0, min(len(y), len(cr) - a))]; cr[a:a + len(y)] += y * db(-11 - .22 * k) * np.array([1 + rr2.uniform(-.7, .7), 1 + rr2.uniform(-.7, .7)])
cr = room(cr, 3.8, 5200, .04, .7, .7, tail=0) * np.interp(np.arange(len(cr)) / SR, [0, 2, 8, end_ - ri - 2.2, end_ - ri], [.3, .8, 1, 1, .9])[:, None]; put('hold', ri, cr, -5)
FINE = [V.tune(os.path.join(H, 'voice', 'takes', f'c1_s{s}.wav'), p, k_, b_) for s, p, k_, b_ in ((1, 'C3', .25, 1.0), (2, 'E3', .2, 1.04), (3, 'G3', .15, .96), (4, 'C4', .1, 1.08), (1, 'G2', .2, 1.1), (3, 'E4', .1, .92))]
x = T('white_b', 'chorus'); k = 0
while x < end_ - 1.0: y = FINE[k % 6]; put('choir', x, room(y, 2.6, 4200, .03, .8, .5), -15 - 3.5 * (x - T('white_b', 'chorus')) / 10, rr2.uniform(-.95, .95)); x += .52 * .965 ** min(k, 45) + rr2.uniform(0, .10); k += 1
sweep('hold', end_ - 2.6, end_, 120, 15000, 4.0, T('dent')); sweep('choir', end_ - 2.6, end_, 120, 15000, 3.0, end_ + .1)
put('choir', T('white_b', 'n23') + 3.0, room(V.sing([(0, 'E4', 1.6)], 'mm', seed=21), 3.0, 3000, .03, .8), -22)
# ================================================================================================ THE DENT: the F is still there
put('choir', T('dent', 'n25') + 1.55, room(V.sing([(0, 'F3', 3.6)], 'mm', seed=22), 3.2, 3200, .03, .8), -16); put('low', T('dent', 'n25') + 1.5, sub('F1', 3.4, 1.2, .6, 1.8), -15)
d0, d1 = T('dent', 'dots0'), T('dent', 'dots1'); [put('choir', d0 + .05 + (d1 - d0) * k / 4, room(V.sing([(0, p, .34)], 'oo', seed=30 + k, scoop=1.0), 2.4, 4200, .02, .7), -14, -.4 + .2 * k) for k, p in enumerate(('A3', 'C4', 'F4', 'E4', 'A4'))]
x = T('dent', 'stet0'); put('night', x, pad(('F2', 'C3', 'A3', 'E4'), T('dawn', 'off') - x, 1100, 1.0, .02), -13); put('low', x, sub('F1', T('dawn', 'off') - x, 1.3, .6, .02), -13); [cut_to(b, T('dawn', 'off') + .03, T('dawn', 'off') + .06, .01, .3) for b in ('night', 'low', 'choir')]       # the light goes out, and with it the hum
# ================================================================================================ MORNING: all of it
fl = T('mail', 'flap'); q = .80; g0 = T('mail', 'door1') - .05; [put('beat', fl + .9 + j * q / 3 + rr2.normal(0, .02), K.hit(rr2.uniform(.3, .9)), -20 + rr2.uniform(-3, 2), .3) for j in range(17) if rr2.random() < .8]                        # somewhere somebody is writing
CD = [('F1', 'C3', 'A3', 'E4'), ('F1', 'C3', 'A3', 'C4'), ('D2', 'A3', 'F3', 'C4'), ('G1', 'D3', 'B3', 'F4'), ('F1', 'C3', 'A3', 'E4'), ('A1', 'E3', 'C4', 'G4'), ('G1', 'D3', 'F3', 'B3'), ('C2', 'G3', 'E4', 'D4')]
def day(t, a, b, g=0.0, vocal=True, drums=True):
    for k in range(a, b):
        x = t + (k - a) * 3 * q; c = CD[k]; put('low', x, sub(c[0], 2.0 * q, 1.6, .01, .15), -8 + g); put('low', x + 2 * q, sub(c[0], .95 * q, 1.6, .01, .1), -11 + g); put('day', x - .1, pad(c[1:], 3 * q + .7, 2600, .25, .7), -11 + g)
        if drums:
            put('beat', x, kick('F1', .42, .35, 4), -7 + g); put('beat', x + 1.5 * q, kick('F1', .3, .2, 3), -13 + g); put('beat', x + 2 * q, room(snare(), 1.6, 5200, .02, .45), -11 + g); put('beat', x + 2 * q, K.hit(.3, .8), -12 + g)
            for j in range(6): put('beat', x + j * q / 2, K.hit(.6 + .06 * j, 1.05), -19 + (3 if j % 2 else 0) + g, .4 - .15 * j); put('beat', x + j * q / 2, hat(50 if j % 2 else 80), -20 + g, -.3)
        for j in range(12): put('day', x + j * q / 4, room(pluck(P(c[1 + (0, 2, 1, 2)[j % 4] % 3]) + 12 * (j % 3 == 2), 1.2, .42, .996), 1.8, 6000, .02, .45), -20 + g + (2 if j % 4 == 0 else 0), .7 - .12 * j)
    if vocal:
        for i, (lo, hi) in enumerate(((0, 6), (6, 12), (12, 18), (18, 24))):
            M = [z_ for z_ in TRUE if lo <= z_[0] < hi and a * 3 <= z_[0] < b * 3]
            if M: M = [((be - a * 3) * q, dn(p, 1), l * q * (.98 if j < len(M) - 1 else .92)) for j, (be, p, l) in enumerate(M)]; put('choir', t + M[0][0], room(V.choir(M, 'aw', 5, .7, 130 + i, port=.13), 2.4, 6000, .025, .5), -7 + g); put('choir', t + M[0][0], room(V.choir([(x_, P(p) + 12, l) for x_, p, l in M], 'oo', 3, 1.0, 140 + i, port=.10), 2.8, 7000, .025, .7), -15 + g)
put('hits', g0 - 1.5, riser(1.5, 200, 9000, 'F2'), -18); put('hits', g0, room(kick('F0', .9, .5, 5), 2.8, 5000, .02, .6), -6); day(g0, 0, 8); x = g0 + 24 * q; day(x, 0, 2, -4, False, False); put('choir', x + .4, room(V.sing([(0, 'F4', 2.0), (2.0, 'E4', 1.8)], 'aw', port=.35, seed=33), 3.0, 5000, .03, .8), -15)
# ================================================================================================ AWE LEFT IN: F and E, both
W0, W1 = T('aweful', 'write0'), T('aweful', 'write1'); [put('choir', W0 + .25 + (W1 - W0) * k / 3, room(V.sing([(0, p, 1.1)], 'oo', seed=50 + k), 2.6, 4200, .02, .7), -16, -.3 + .3 * k) for k, p in enumerate(('F3', 'A3', 'C4'))]; put('day', W0, pad(('F2', 'C3'), W1 - W0 + 2.0, 700, 1.2, 1.4), -17)
v0 = T('aweful', 'wide') - .15; LL = T('stet') + 5.2 - v0
put('hits', v0 - 1.0, riser(1.0, 200, 7000, 'F2'), -21); put('low', v0, sub('F1', LL - 1.0, 1.5, .02, 2.5), -7); put('day', v0 - .1, pad(('F2', 'C3', 'F3', 'A3', 'C4', 'E4'), LL, np.interp(np.arange(int(LL * SR)) / SR, [0, 1.2, 4, LL], [900, 4200, 3000, 500]), .4, 3.0), -8); put('hits', v0, room(kick('F0', .9, .4, 5), 3.0, 4000, .02, .7), -7)
for j, (p, d, vw) in enumerate((('F2', 0, 'aw'), ('C3', 0, 'aw'), ('A3', 0, 'aw'), ('C4', .1, 'aw'), ('F4', .8, 'aw'), ('E4', 1.7, 'aw'), ('E5', 1.7, 'oo'), ('F5', .8, 'oo'))): put('choir', v0 + d, room(V.choir([(0, p, LL - d - 1.8)], vw, 5, 1.0, 160 + j, scoop=.3), 4.0, 6500, .03, .7), (-14 if vw == 'aw' else -20) + (2 if p in ('F4', 'E4') else 0))
for j, p in enumerate(('F2', 'C3', 'F3', 'A3', 'C4', 'E4', 'F4', 'A4', 'C5', 'E5')): put('day', v0 + .11 * j, room(pluck(p, 3.0, .5, .9982), 3.2, 6500, .02, .6), -14, -.7 + .15 * j)
put('hits', T('stet') + 6.3, room(K.bell, 2.4, 7000, .02, .35), -12)                                              # the end of the line: next line, please
# ------------------------------------------------------------------------------------------------ together
G = dict(hold=0, night=-.5, beat=.5, choir=1, low=-3.5, hits=0, day=-.5); mus = sum(BUS[k] * db(g) for k, g in G.items()); mus = bq(mus, 28); e = np.sqrt(np.convolve((mus ** 2).mean(1), np.ones(4800) / 4800, 'same')); mus *= (1 / np.maximum(1, (e / .20) ** .40))[:, None]; mus = np.tanh(mus * 1.05) / 1.05; mus /= max(1, np.abs(mus).max() / .9)
sf.write(os.path.join(OUT, 'music.wav'), mus.astype(np.float32), SR, subtype='PCM_24'); [sf.write(os.path.join(OUT, f'stem_{k}.wav'), b.astype(np.float32), SR, subtype='PCM_16') for k, b in BUS.items()] if '--stems' in sys.argv else None
for n_, _, _ in C.SHOTS: i, j = int(T(n_) * SR), int((T(n_) + C.LEN[n_]) * SR); print('NOTE', f'{n_:11s}', 'rms', round(20 * np.log10(np.sqrt((mus[i:j] ** 2).mean()) + 1e-9), 1), 'peak', round(float(np.abs(mus[i:j]).max()), 2))
print('DONE', round(END, 1))
