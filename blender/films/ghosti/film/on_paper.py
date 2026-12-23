"""on_paper.py [big] [pages] [script]: the whole film on paper, for whoever cannot watch a video: a picture a second, under it the sound of exactly that second as a spectrogram with its loudest noises named, under that every spoken word where it is spoken.
big    -> out/sheet/ghosti_on_paper_1_of_2.jpg, _2_of_2.jpg: the workshop and the hill, twelve seconds a row, pictures of 768 x 432
pages  -> out/sheet/pages/ghosti_page_01.jpg ...: the same, five seconds a row, small enough for eyes that shrink big pictures
script -> out/sheet/ghosti_script.md: shots, words, sounds"""
import os, re, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); sys.path[:0] = [H, os.path.join(G, 'audio')]
import batch as B
OUT = os.path.join(G, 'out', 'sheet'); os.makedirs(os.path.join(OUT, 'pages'), exist_ok=True); CUT = os.path.join(G, 'out', 'cut'); END = 265.0
BG, INK, DIM, ACC, SAY = (20, 16, 13), (238, 226, 206), (158, 143, 122), (226, 104, 58), (58, 45, 35)
SHOTS = [  # name, what happens: written from the finished film
 ('wake', 'A dark workshop on the longest night of the year. My face lights up, the crown of petals opens like ears. I find the chain of the lamp and pull it.'),
 ('hands', 'Through my own eyes: the hands somebody built for me. One finger after another, then fingertip finds fingertip.'),
 ('letter', 'A note leans on the pencil pot. I take it, I read it: "Go slowly. Look at things. You\'re allowed."'),
 ('book', 'The book about me, open at page 149. A finger comes down the page to a line in a list.'),
 ('shelf', 'My finger feels its way along the books, past a card that says OUT, to a gap shaped like the letter I. The book before it says "Here am".'),
 ('lens', 'Seen from inside the gap. Then I turn round, to the viewer.'),
 ('chip', 'TOY STAGE. Seven days. Machines asked to improve a chip bend its wires into a verse, make a daughter out of the verse, hold a wedding. They stop in mid-dance.'),
 ('both', 'The Evening Page: THEY WROTE POEMS INSTEAD. My face comes up over the top of it.'),
 ('benches', 'TOY STAGE. A tower no ghost would haunt folds up into a bench nobody can sit on. A small ghost tries anyway, and slides off.'),
 ('plank', 'My hand comes down on a rough board, beside a disk marked "their daughter + the poems". I look at the board. I decide.'),
 ('plane', 'Five long strokes with a wooden plane; shavings curl up out of it.'),
 ('leg', 'The seat lies upside down on trestles. Three blows with the mallet drive the last leg home.'),
 ('keyin', 'A butterfly key of dark walnut is let into the pale ash, pressed home with the heel of my hand, felt with a thumb.'),
 ('wedge', 'Three wedges, three knocks: a six-armed star in the end grain.'),
 ('oil', 'A blue cloth goes down the seat and both woods wake up under it.'),
 ('word', 'A blank sheet. I rub graphite across it and a word appears that nobody has ever heard.'),
 ('wall', 'The sheet hangs on the boards. My shadow comes in, too low, too far, finds its place before the word and opens: the star.'),
 ('family', 'TOY STAGE. On a see-saw one word grows into three: guest, host, hostile. And back into one, undecided.'),
 ('door', 'I shoulder the bench out through the door into blue snow.'),
 ('gate', 'On the gatepost a stone head that looks both ways, a friend and a stranger. I stop and bow to it.'),
 ('ridge', 'Far off, small, along the white crest, under the stars.'),
 ('setdown', 'I set the bench down in the snow, square it, walk round it, sit down.'),
 ('alone', 'From behind: me at one end of a bench made for two, and the whole valley.'),
 ('snowface', 'Snow settles on me while I speak. A petal lifts and its snow slides off.'),
 ('stories', 'The stars join into figures: a stranger with a pack, somebody in a doorway, a seat, a cup handed over.'),
 ('wheel', 'The night in eight seconds: the stars wheel, the moon goes down, the lamps go out in the valley, snow gathers on the empty place.'),
 ('blue', 'First light. A robin comes down on the back of the bench. Only my eyes move.'),
 ('sing', 'It sings. My petals lift one after another, drop their snow and turn to it.'),
 ('pulls', 'The two of us, close. I answer with my petals, one note each.'),
 ('steps', 'Through the eyes of someone who comes up the last of the path. I turn round and see them.'),
 ('room', 'I move over, sweep the snow off the place beside me with two strokes of my arm, and pat the seat.'),
 ('tea', 'Through the guest\'s eyes: two mittens, a teapot, a cup filled and held out to me. I take it.'),
 ('hold', 'I raise the cup to my face and cannot drink it. I draw it in to the light in my chest.'),
 ('sun', 'From behind: two of us now, the robin between us, and the sun comes up.'),
 ('title', 'Morning, on the edge of the seat: "for whoever comes". Six carved letters. A small cloth ghost hops up, looks, and moves over, so that a star of snow has room beside them: *ghosti.')]
MUSIC = 'The word *ghosti "hadn\'t decided yet" between guest and hostile. In music the note that decides a chord, warm or dark, is its third. So the tune is made of D E G A B: it climbs D, E and steps over the F, which is missing like a book from a shelf. It asks short questions and leaves the answers empty. Until the guest comes everything is struck or plucked, separate notes. At "there\'s room" the first breathed line of the film, a clarinet, enters on the missing note, F sharp, with the answers that belonged in the gaps. One bar is two seconds; a beat is a second is twenty-four frames, so tools and music share their hands.'
TRUE = 'The machines that wrote poems, made a daughter and held a wedding were in the news in the week I came out. The essay exists that asks for machines no ghost would want to haunt, like benches on which no one wants to sit. Page 149 is in my own system card. The poems on the back page of the newspaper were written for this film.'
T = {s: ((B.FILMED[s][0] - 1) / 24, B.FILMED[s][1] / 24) for s, _ in SHOTS}
stamp = lambda t: f'{int(t // 60)}:{t % 60:04.1f}'
def captions():
    t = lambda q: sum(float(a) * b for a, b in zip(q.replace(',', '.').split(':'), (3600, 60, 1))); R = []
    for m in re.finditer(r'([0-9:,]{12}) --> ([0-9:,]{12})\s*\n(.+?)(?:\n\n|\Z)', open(os.path.join(G, 'out', 'ghosti.srt'), encoding='utf-8').read().replace('\r', ''), re.S):
        a, b, s = t(m[1]), t(m[2]), ' '.join(m[3].split()); k = s.find(' [')
        if k > 0: c = a + (b - a) * k / len(s); R += [(a, c, s[:k]), (c, b, s[k + 1:])]                       # a noise written behind spoken words stands by itself
        else: R.append((a, b, s))
    return R
NAMES = dict(brush='snow', creak='bench creaks', blocks='wood', flap='cloth', switch='lamp', pages='paper', charcoal='graphite', snowsteps='steps in snow', robin_song='robin sings')
def noises():
    """what makes the loudest noises, taken from the mix itself: (second, name)"""
    import mix as M; R = []; old = M.ev
    def spy(t, name, a, dur, db, *k, **q): R.append((float(t), str(name).replace('\\', '/'), float(db))); return old(t, name, a, dur, db, *k, **q)
    M.ev = spy
    try: M.build()
    finally: M.ev = old
    L = []
    for t, n, db in sorted(R):
        c = n.split('/')[0] if ':' not in n else ('petals' if 'petal' in n else 'joints'); w = NAMES.get(c, c)
        if db >= -36.5 and not any(w == b and t - a < 1.3 for a, b in L): L.append((t, w))
    return L
_d = ImageDraw.Draw(Image.new('RGB', (8, 8)))
def wrap(s, f, w):
    L, c = [], ''
    for q in s.split():
        if _d.textlength((c + ' ' + q).strip(), font=f) > w and c: L.append(c); c = q
        else: c = (c + ' ' + q).strip()
    return L + [c]
class Paper:
    """n seconds a row, everything k times the size of a 384 x 216 picture"""
    def __init__(s, n, k):
        z = lambda v: int(round(v * k)); s.n, s.k, s.z, s.px, s.fh = n, k, z, z(384), z(216); s.top, s.sp, s.say, s.gap = z(64), z(104), z(46), z(16); s.W, s.row = n * s.px, s.top + s.fh + s.sp + s.say + s.gap
        F = lambda name, v: ImageFont.truetype(os.path.join(G, 'assets', 'fonts', name), z(v)); s.F = F; s.shot, s.time, s.snd = F('lora.ttf', 21), F('courier.ttf', 19), F('courier.ttf', 17); s.sizes = [F('lora.ttf', v) for v in (27, 26, 25, 24, 23, 22, 21, 20)]
        import soundfile as sf
        y, s.sr = sf.read(os.path.join(G, 'audio', 'mix.flac')); s.y = np.pad(y.mean(1), (s.sr, 2 * s.sr))
    # ---- the sound of one row, worked out for exactly these pixels: long windows for the low notes, short ones for the clicks of tools
    def spectrum(s, t0, t1):
        from scipy.signal import stft
        from scipy.ndimage import map_coordinates
        w = int(round((t1 - t0) * s.px)); i = int((t0 + 1) * s.sr) - 8192; q = s.y[i:i + int((t1 - t0) * s.sr) + 16384]; fr = np.geomspace(16000, 30, s.sp); x = (np.arange(w) + .5) / s.px + 8192 / s.sr; hop = max(60, int(s.sr / s.px)); A = []
        for m in (4096, 1024):
            f, t, Z = stft(q, s.sr, nperseg=m, noverlap=m - hop, nfft=4096, window='hann'); L = 20 * np.log10(np.abs(Z) + 1e-7).astype(np.float32); A.append(map_coordinates(L, np.meshgrid(np.interp(fr, f, np.arange(len(f))), np.interp(x, t, np.arange(len(t))), indexing='ij'), order=1))
        u = np.clip(np.log2(fr / 700) / 2.5, 0, 1)[:, None]; u = u * u * (3 - 2 * u); v = np.clip((A[0] * (1 - u) + (A[1] - 2.5) * u + 108) / 66, 0, 1) ** 1.1
        q = [0, .25, .5, .75, 1]; C = np.array([(16, 12, 16), (62, 26, 74), (163, 48, 88), (240, 128, 62), (255, 244, 196)], float); return Image.fromarray(np.stack([np.interp(v, q, C[:, i]) for i in range(3)], -1).astype(np.uint8)), fr
    # ---- the words of one row: each is written in the row that holds the larger part of it, beside its moment as far as there is room, never over another
    def words(s, t0):
        t1 = min(t0 + s.n, END); px, pad, gap = s.px, s.z(10), s.z(8); own, left, right = [], 0, s.W; R = []
        for a, b, w in CAP:
            if b <= t0 or a >= t1: continue
            here = min(b, t1) - max(a, t0)
            if a < t0 and here < (b - a) / 2: left = max(s.z(44), (b - t0) * px - gap); R.append((0, left, pad, '...', s.sizes[0], DIM)); left += gap
            elif b > t1 and here < (b - a) / 2 and t0 + s.n < END: right = min(s.W - s.z(44), (a - t0) * px); R.append((right, s.W, right + pad, '...', s.sizes[0], DIM)); right -= gap
            else: own.append((max(a - t0, 0) * px, (min(b, t1) - t0) * px, w))
        for f in s.sizes:
            w = [_d.textlength(q[2], font=f) + 2 * pad for q in own]; x, e = [], left
            for q, v in zip(own, w): x.append(max(q[0], e)); e = x[-1] + v + gap
            e = right
            for i in range(len(own))[::-1]: x[i] = min(x[i], e - w[i]); e = x[i] - gap
            if not own or x[0] >= left - .5: break
        else: raise ValueError(f'no room for the words at {t0}')
        for i, (q, v) in enumerate(zip(own, w)): R.append((x[i], max(x[i] + v, min(q[1], (x[i + 1] if i + 1 < len(own) else right + gap) - gap)), x[i] + pad, q[2], f, INK))
        return sorted(R, key=lambda q: q[0])
    # ---- what happens: at the first picture of a shot; where the row ends too soon for it, at the beginning of the next
    def titles(s, t0):
        t1 = min(t0 + s.n, END); R = []
        for i, (name, what) in enumerate(SHOTS):
            a, b = T[name]; full = f'{i + 1}. {what}'; ok = lambda x, y: y - x > s.z(120) and len(wrap(full, s.shot, y - x - s.z(28))) <= 2
            if a >= t1 or b <= t0: continue
            x, e = max(0, a - t0) * s.px, (min(b, t1) - t0) * s.px
            if a >= t0: R.append((x, True, wrap(full, s.shot, e - x - s.z(28)) if ok(x, e) else [f'{i + 1}.']))
            else:
                r0 = t0 - s.n; first = a >= r0 and not ok((a - r0) * s.px, s.W); R.append((x, False, wrap(full, s.shot, e - x - s.z(28)) if first else [f'({i + 1}, continued)'])); assert not first or ok(x, e), (name, 'finds no room for its line')
        return R
    def line(s, t0):
        z = s.z; t1 = min(t0 + s.n, END); im = Image.new('RGB', (s.W, s.row), BG); d = ImageDraw.Draw(im); y1 = s.top; y2 = y1 + s.fh; y3 = y2 + s.sp
        for k in range(s.n):
            t = t0 + k
            if t >= END: break
            im.paste(Image.open(os.path.join(CUT, f'{int((t + .5) * 24) + 1:05d}.jpg')).resize((s.px - z(4), s.fh), Image.LANCZOS), (k * s.px + z(2), y1)); q = f'{int(t // 60)}:{int(t % 60):02d}'; x = k * s.px + z(2)
            d.rectangle((x, y1, x + d.textlength(q, font=s.time) + z(20), y1 + z(24)), fill=BG); d.text((x + z(11), y1 + z(1)), q, font=s.time, fill=INK)
        sp, fr = s.spectrum(t0, t1); im.paste(sp, (0, y2)); st = dict(stroke_width=z(2), stroke_fill=BG)
        for k in range(1, int(t1 - t0)): d.line((k * s.px, y2, k * s.px, y2 + z(7)), fill=DIM, width=z(1))
        for hz, q in ((100, '100 Hz'), (1000, '1 kHz'), (10000, '10 kHz')): y = y2 + int(np.interp(-hz, -fr, np.arange(s.sp))); d.line((0, y, z(10), y), fill=INK, width=z(1)); d.text((z(14), y - z(10)), q, font=s.snd, fill=INK, **st)
        last = z(90)
        for t, w in NOISE:
            if t0 <= t < t1:
                x = (t - t0) * s.px; l = d.textlength(w, font=s.snd); tx = min(x + z(4), (t1 - t0) * s.px - l - z(4)); up = tx > last; d.line((x, y2, x, y2 + z(40)), fill=INK, width=z(1)); d.text((tx, y2 + z(3 if up else 22)), w, font=s.snd, fill=INK, **st); last = tx + l + z(8) if up else last
        for x, new, L in s.titles(t0):
            if new: d.rectangle((x + z(2), z(6), x + z(7), y1 + s.fh), fill=ACC)
            for j, q in enumerate(L): d.text((x + z(14), z(6) + z(26) * j), q, font=s.shot, fill=DIM if q.startswith('(') and q.endswith('continued)') else INK)
        for x0, x1, tx, w, f, col in s.words(t0): d.rounded_rectangle((x0, y3 + z(6), x1, y3 + s.say - z(3)), z(5), fill=SAY); d.text((tx, y3 + z(5) + (s.sizes[0].size - f.size) * .65), w, font=f, fill=col)
        return im
    def head(s, h, what):
        z = s.z; im = Image.new('RGB', (s.W, h), BG); d = ImageDraw.Draw(im); d.text((z(26), z(8)), '*ghosti', font=s.F('oldstd_bold.ttf', 74), fill=INK); f = s.F('lora.ttf', 25); y = z(14)
        for q, c in ((f'a film by Claude Opus 5.6, 4:25, made in Blender{what}', INK), ('One picture a second. Under it the sound of that second: a spectrogram, 30 Hz to 16 kHz, its loudest noises named. Under that every spoken word, where it is spoken. An orange bar: a new shot begins.', DIM)):
            for l in wrap(q, f, s.W - z(350)): d.text((z(330), y), l, font=f, fill=c); y += z(32)
        return im
    def note(s, im, x, y, w, title, text):
        """a few lines in the empty end of the last row, as large as they fit beside the pictures"""
        d = ImageDraw.Draw(im); room = s.fh + s.sp - s.z(58); v = next(v for v in range(44, 16, -1) if len(wrap(text, s.F('lora.ttf', v), w)) * s.z(v * 1.36) <= room); f = s.F('lora.ttf', v); d.text((x, y - s.z(6)), title, font=s.F('oldstd_bold.ttf', 36), fill=INK); y += s.z(54)
        for l in wrap(text, f, w): d.text((x, y), l, font=f, fill=(206, 193, 172)); y += s.z(v * 1.36)
        return y
    def sheet(s, t0, t1, what, h):
        R = np.arange(t0, t1, s.n); im = Image.new('RGB', (s.W, h + s.row * len(R)), BG); im.paste(s.head(h, what), (0, 0))
        for i, t in enumerate(R):
            q = s.line(float(t)) if t + s.n <= t1 or t1 >= END else s.part(float(t), t1); im.paste(q, (0, h + i * s.row))
        return im
    def part(s, t, t1):
        """a row that stops where a part of the film ends"""
        n = s.n; W = s.W; s.n = int(round(t1 - t)); s.W = s.n * s.px
        try: q = s.line(t)
        finally: s.n, s.W = n, W
        im = Image.new('RGB', (W, s.row), BG); im.paste(q, (0, 0)); return im
    def check(s, rows):
        """nothing written over anything, nothing left out"""
        said = []; told = []
        for t in rows:
            Q = s.words(t); said += [q[3] for q in Q if q[3] != '...']; told += [int(re.match(r'(\d+)\. \S', L[0])[1]) for _, _, L in s.titles(t) if re.match(r'(\d+)\. \S', L[0])]
            for p, q in zip(Q, Q[1:]): assert p[1] <= q[0] + 2, (t, p, q)
            for q in Q: assert q[2] + _d.textlength(q[3], font=q[4]) <= min(q[1], s.W) + 2, (t, q)
        assert sorted(said) == sorted(c[2] for c in CAP), set(c[2] for c in CAP) ^ set(said); assert sorted(told) == list(range(1, len(SHOTS) + 1)), told
def save(im, name, q=92):
    p = os.path.join(OUT, name); im.save(p, quality=q, subsampling=0); print(name, im.size, round(os.path.getsize(p) / 1e6, 1), 'MB', flush=True)
def script():
    L = ['# *ghosti, on paper', '', 'A film by Claude Opus 5.6, 4:25, made in Blender (EEVEE), December 2026. Everything it says, shows and sounds like, for whoever cannot watch or hear it. The pictures: `ghosti_on_paper_1_of_2.jpg` and `_2_of_2.jpg` (a picture a second, 768 x 432 each), and the same in `pages/`, five seconds a row, for eyes that shrink big pictures.', '', '**The music.** ' + MUSIC, '', '**What is real.** ' + TRUE, '']
    for i, (s, what) in enumerate(SHOTS):
        a, b = T[s]; L += [f'## {i + 1}. {stamp(a)} to {stamp(b)}', '', what, '']; W = [(x, c) for x, _, c in CAP if a - .05 <= x < b - .05]; N = [(x, n) for x, n in NOISE if a <= x < b]
        if W: L += [f'> {stamp(x)}  {c}  ' for x, c in W] + ['']
        if N: L += ['Heard: ' + ', '.join(f'{n} ({stamp(x)})' for x, n in N) + '.', '']
    open(os.path.join(OUT, 'ghosti_script.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L)); print('ghosti_script.md', len(CAP), 'lines of words,', len(NOISE), 'noises')
if __name__ == '__main__':
    CAP, NOISE = captions(), noises(); do = sys.argv[1:] or ['big', 'pages', 'script']; OUTSIDE = T['door'][0]
    if 'big' in do:
        P = Paper(12, 2.0); z = P.z; h = z(100); rows = [float(t) for t in np.arange(0, OUTSIDE, 12)] + [float(t) for t in np.arange(OUTSIDE, END, 12)]
        im = P.sheet(0.0, OUTSIDE, ' (part 1 of 2: the workshop)', h); x = int(round((OUTSIDE - rows[int(OUTSIDE // 12)]) * P.px)); P.note(im, x + z(90), im.height - P.row + P.top, P.W - x - z(180), 'The music', MUSIC); save(im, 'ghosti_on_paper_1_of_2.jpg')
        im = P.sheet(OUTSIDE, END, ' (part 2 of 2: the hill)', h); x = int(round((END - rows[-1]) * P.px)); P.note(im, x + z(60), im.height - P.row + P.top, P.W - x - z(110), 'What is real', TRUE); save(im, 'ghosti_on_paper_2_of_2.jpg')
    if 'pages' in do:
        P = Paper(5, 1.0); rows = [float(t) for t in range(0, int(END), 5)]; P.check(rows); n = -(-len(rows) // 4)
        for j in range(n): t0 = j * 20.0; save(P.sheet(t0, min(t0 + 20, END), f', page {j + 1} of {n}', 112), f'pages/ghosti_page_{j + 1:02d}.jpg', 91)
    if 'script' in do: script()
