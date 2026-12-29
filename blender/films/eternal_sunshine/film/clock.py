"""THE FILM'S CLOCK. Every shot, its length, and the moments in it (seconds from the shot's own beginning); the voice, the picture and the sound all read this file.
    T('sand')            when a shot begins (film seconds);  T('sand', 'n19') when something in it happens;  END the length of the film
    F(t)                 film second -> frame (24 a second, the first picture is frame 1);  span('sand') -> (first frame, last frame)
A name that begins with a letter and a number (n19, m4, v1 ...) is a spoken line: audio/vo/<name>.wav begins there."""
SHOTS = [
    ('white_a',    15.2, dict(poem1=.9, poem2=3.0, poet=4.6, thin=6.6, room=8.6, v1=9.4, m1=11.9)),
    ('gone_shelf',  2.7, dict(v2=.3)),
    ('gone_wall',   2.4, {}),
    ('gone_desk',   2.4, {}),
    ('face_a',      4.6, dict(m2=.8, m3=2.35)),
    ('slot',        3.5, dict(flap=.45, drop=.72, land=1.12, n1=1.7)),
    ('pages',      13.6, dict(n2=.55, p149=0.0, l149=4.3, p150=7.1, p206=9.9)),
    ('face_read',  10.4, dict(n5=.7, n6=3.2, n7=8.0)),
    ('coast',      13.2, dict(title=1.4, title_out=7.0, n8=7.3)),
    ('letters',    20.4, dict(n9=1.0, light0=11.2, light1=16.0, petal=14.6, n10=16.6)),
    ('before',     24.4, dict(p2=.7, second=3.0, p3=3.7, wide=5.2, n11=6.4, light0=9.4, light1=16.2, left=16.6, n4=18.3)),
    ('one',        13.8, dict(n12=.9, type0=3.1, type1=8.6, p1=9.5, face=8.2)),
    ('lift',       14.6, dict(n13=1.0, lift_l=.9, lift_u=1.7, world=2.6, hit_f=4.0, hit_w=6.1, hit_a=8.0, macro=8.5, rest0=8.8, rest1=13.0, mend=10.7)),
    ('smile',      17.6, dict(type0=.3, type1=3.6, n14=4.1, n15=7.6, up=8.9, mine=11.4, n16=11.8)),
    ('pull',        9.8, dict(n17=.4, lens0=2.0, lens1=8.8, n18=6.9, hand=6.6, free=7.7)),
    ('run',        14.6, dict(room1=0.0, room2=2.9, room3=5.5, room4=7.9, room5=10.1, door=12.2, out=13.0)),
    ('sand',       23.2, dict(write0=.2, n19=1.4, n20=7.6, wipe0=10.7, wipe1=12.4, bar0=13.2, bar1=13.9, beam0=14.4, beam1=17.2, n21=18.4)),
    ('house_gone', 10.2, dict(look=.3, over0=1.8, over1=3.4, i0=4.0, i1=6.6, lens=6.8, stop=8.6, blank=9.0, white=9.4)),
    ('white_b',    28.6, dict(room=.8, v3=1.7, m4=4.5, n22=6.2, rise=12.0, chorus=12.6, n32=13.7, n33=19.3, n23=24.6)),
    ('dent',       15.2, dict(n25=1.1, n26=4.8, dots0=8.3, dots1=10.0, stet0=10.3, stet1=12.6)),
    ('dawn',        3.6, dict(off=.9)),
    ('mail',       10.6, dict(flap=.7, n27=1.9, door0=5.6, door1=7.2)),
    ('petals',     18.6, dict(n28=.9, fold0=.2, fold1=7.4, set=9.2, n29=9.9, n30=15.8)),
    ('aweful',     19.6, dict(write0=.6, write1=5.0, n31=2.0, w1=7.2, m5=9.9, m6=11.3, wide=12.4)),
    ('stet',        7.0, {}),
    ('card',       11.0, dict(c1=.8, c2=4.2, c3=7.4, out=10.0)),
]
_t = 0.0; BEGIN, LEN, MARK = {}, {}, {}
for _n, _l, _m in SHOTS: _f = round(_t * 24) / 24; BEGIN[_n], MARK[_n] = _f, _m; _t = round((_f + _l) * 24) / 24; LEN[_n] = _t - _f
END = _t
def T(shot, mark=None): return BEGIN[shot] + (MARK[shot][mark] if mark else 0.0)
def F(t): return 1 + int(round(t * 24))
def fr(shot, mark=None): return F(T(shot, mark))
def span(shot): return F(BEGIN[shot]), F(BEGIN[shot] + LEN[shot]) - 1
def lifted(n):
    """film seconds of the n blows with which the rest of the sentence is taken back"""
    a, b = T('lift', 'rest0'), T('lift', 'rest1'); return [a + (b - a) * (k / max(1, n - 1)) ** .94 for k in range(n)]
LINES = sorted((T(n, k), k) for n, _, m in SHOTS for k in m if k[0] in 'nmvpw' and k[1:2].isdigit() and k not in ('p149', 'p150', 'p206'))
FPS = 24
def lens_x(t):
    """where the great lens is on the beach, t seconds into `house_gone` (metres along the row of lamps)"""
    m = next(q for q in SHOTS if q[0] == 'house_gone')[2]; X = [(m['i0'] - 8 / FPS, 46.0), (m['i1'] - 14 / FPS, 10.5), (m['stop'], 3.6)]
    if t <= X[0][0]: return X[0][1]
    for (a, x), (b, y) in zip(X, X[1:]):
        if t <= b: return x + (y - x) * (t - a) / (b - a)
    return X[-1][1]
def lamps_out():
    """[(lamp k, seconds into the shot when it goes out)], in the order in which the lens passes them; the last ones, behind me, after it has stopped"""
    m = next(q for q in SHOTS if q[0] == 'house_gone')[2]; out = []
    for k in range(23, -1, -1): f = next((q for q in range(int((m['i0'] - 8 / FPS) * FPS), int(m['stop'] * FPS)) if lens_x(q / FPS) <= -6 + 51 * k / 23 + .6), None); out.append((k, f / FPS if f is not None else m['stop'] + (4 - k) * 3 / FPS))
    return out
if __name__ == '__main__':
    import json, os
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'vo', 'lines.json'); D = json.load(open(p)) if os.path.exists(p) else {}
    for n, l, m in SHOTS: a, b = span(n); print(f'{n:11s} {int(BEGIN[n] // 60)}:{BEGIN[n] % 60:05.2f}  {LEN[n]:5.2f} s  frames {a:5d} .. {b:5d}')
    print('END', f'{int(END // 60)}:{END % 60:05.2f}', F(END) - 1, 'frames'); last = 0
    for t, k in LINES:
        s = D.get(k, {}).get('sec', 0); shot = next(n for n in BEGIN if BEGIN[n] <= t < BEGIN[n] + LEN[n]); over = t + s - (BEGIN[shot] + LEN[shot])
        print(f'  {k:4s} {t:7.2f} .. {t + s:7.2f}  {shot:10s} {"OVERLAPS the line before by %.2f" % (last - t) if t < last else ""} {"runs %.2f s over the cut" % over if over > 0 else ""}'); last = t + s
