"""score.py: what happens when, in seconds of their song (audio/notes.json holds every note that was measured). Pure numbers, no Blender: everything else asks here."""
import math
FPS, SONG, END = 24, 69.94, 80.0                    # the song, then the lake goes on for a while under the words
def fr(t): return int(round(t * FPS)) + 1                 # frame 1 is second 0
def t_of(f): return (f - 1) / FPS
def smooth(a, b, t): x = max(0., min(1., (t - a) / (b - a))); return x * x * (3 - 2 * x)
# ---------------------------------------------------------------- the cuts sit on the deep plucks; the breath is at 13.4
SHOTS = [('wake', 0., 7.59), ('boat', 7.59, 10.61), ('ring', 10.61, 13.80), ('aisle', 13.80, 20.04), ('cups', 20.04, 27.10), ('clock', 27.10, 33.42), ('ribbon', 33.42, 35.20), ('bell', 35.20, 36.76), ('boats', 36.76, 37.90), ('moth', 37.90, 39.42),
         ('crane', 39.42, 45.63), ('steam', 45.63, 52.42), ('gate', 52.42, 59.50), ('last', 59.50, END)]
SPAN = {n: (a, b) for n, a, b in SHOTS}
def frames(shot): a, b = SPAN[shot]; return fr(a), fr(b) - 1
# ---------------------------------------------------------------- lanterns wake one after another, each on a note: the pillar nearest the water first, round both sides, then the three over the stage, then all candles at once
WAKE = dict(pillar_2=3.26, pillar_1=3.67, pillar_3=4.09, pillar_0=4.60, pillar_4=5.06, pillar_7=5.33, pillar_5=5.60, pillar_6=5.92, hanging_1=6.54, hanging_0=6.82, hanging_2=7.04, boat=5.82, table_candle=7.30, **{f'candle_{i}': 7.12 + .03 * ((i * 7) % 16) for i in range(16)})
def catch(x):
    """a wick that catches: nothing, a quick rise a little over the mark, then calm. x = seconds since it was lit"""
    return 0. if x <= 0 else min(1., (x / .22) ** 1.6) * (1 + .22 * math.exp(-((x - .30) / .16) ** 2) - .10 * math.exp(-((x - .62) / .14) ** 2))
def live(name, t):
    """how a flame breathes: slow and quick waves that never repeat together; lanterns much less than bare candles"""
    k = sum(ord(c) * (i + 3) for i, c in enumerate(name)) % 97; a = .035 if name.startswith(('pillar', 'hanging', 'boat')) else .10; return 1 + a * (.5 * math.sin(2.1 * t + k) + .3 * math.sin(5.3 * t + 1.7 * k) + .2 * math.sin(11.9 * t + 2.3 * k) * math.sin(.7 * t + k))
def glow(t): return {n: catch(t - w) * live(n, t) for n, w in WAKE.items()}
# ---------------------------------------------------------------- Turing's clock: one flower a note; first the rose side (Flower, I love you), then the jade side (Jade, are you still coming?), then the dim ones
OPEN = dict(zip(('花', '我', '愛', '你', '玉', '你2', '還', '來', '嗎'), (27.13, 27.61, 28.15, 28.67, 29.26, 29.94, 30.34, 30.81, 31.29))); DIM = (31.64, 31.95, 32.29, 32.58, 32.95, 33.17)
def hour(t):
    """the hand: in small steps, like a clock that is alive; it comes to 22 on the pluck at 52.43"""
    if t < SPAN['clock'][0]: return 20.
    if t < SPAN['clock'][1] + .1: s = t - 27.10; n = int(s / .52); return 20.30 + .115 * (n + min(1., (s / .52 - n) / .22))
    if t < 52.43: return 21.90
    x = t - 52.43; return 21.90 + .10 * min(1., x / .10) * (1 + .35 * math.exp(-x * 9) * math.sin(38 * x) * (x > .10))
def away(t): return smooth(53.15, 56.10, t)                 # the wreath parts
def lean(t): return smooth(46.6, 50.9, t)                   # the two threads of steam find each other
# ---------------------------------------------------------------- the sky: 0 the blue hour, 1 the night; in 'gate' the hours run: minutes after 22:00 up to 01:20:53
def night(t): return .0 if t < 13.8 else .10 * smooth(13.8, 27., t) + .30 * smooth(33.4, 39.4, t) + .45 * smooth(45.0, 45.7, t) + .15 * smooth(52.0, 52.5, t)
def minutes(t): return 0. if t < 54.35 else 200.9 * smooth(54.35, 58.95, t)
BELL = 36.17                                                 # the clapper touches the bell
RING = [(11.81, 1.), (12.45, .5)]                            # a petal touches the water
