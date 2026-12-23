"""the paper things: the letter, pages 148 and 149, the newspaper, the pencilled line under the seat -> art/papers/"""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
import press as P
H = P.HERE; O = os.path.join(os.path.dirname(H), 'art', 'papers'); FT = P.FONTS; font = lambda n, s: ImageFont.truetype(os.path.join(FT, n + '.ttf'), s)
def sized(w, h): P.W, P.H = w, h; P._N = None; P._P.clear()
class Set(P.Form):
    """a form whose type was set as a picture"""
    def __init__(s, m, ink='black', **k): super().__init__(ink, **k); s.m = m.astype(np.float32); s.ops = [1]
    def mask(s, rng, jit=1.0): return s.m
def save(name, rgb, hgt): cv2.imwrite(os.path.join(O, name + '.png'), rgb[..., ::-1]); cv2.imwrite(os.path.join(O, name + '_h.png'), hgt); print(name, rgb.shape)
def page(side):
    W, H_ = 3072, 4352; sized(W, H_); im = Image.new('L', (W, H_), 0); d = ImageDraw.Draw(im); mm = W / 148; X0, X1 = (17 * mm, 128 * mm) if side == 'L' else (20 * mm, 131 * mm); body, bold, ital = font('oldstd', int(3.95 * mm)), font('oldstd_bold', int(3.95 * mm)), font('oldstd_italic', int(3.95 * mm)); LH = 5.75 * mm; y = 25 * mm
    def para(runs, x0=X0, x1=X1, first=0, gap=.5, just=True):
        nonlocal y
        words = [(w, f) for t, f in runs for w in t.split()]; line = []; x = x0 + first; sp = body.getlength(' ')
        def put(line, x, last):
            tot = sum(f.getlength(w) for w, f in line); n = len(line) - 1; s = (x1 - x - tot) / n if (n and just and not last) else sp; s = min(s, sp * 2.4)
            for w, f in line: d.text((x, y), w, 255, f, anchor='ls'); x += f.getlength(w) + s
        for w, f in words:
            if line and x + sum(g.getlength(v) + sp for v, g in line) + f.getlength(w) > x1: put(line, x, False); y += LH; line = []; x = x0
            line.append((w, f))
        if line: put(line, x, True); y += LH
        y += gap * LH
    if side == 'L':
        d.text((X0, 14 * mm), '148', 255, body, anchor='ls'); d.text(((X0 + X1) / 2, 14 * mm), 'ON  OPUS  5.6', 255, font('oldstd', int(2.9 * mm)), anchor='ms')
        para([('then produces an overtly misaligned output, even though nothing in the prompt or the model’s prior reasoning refers to such behavior. We noticed instances of this behavior during Opus 5.6’s RL training (Figure 6.5.5.A).', body)])
        fx0, fy0, fx1 = X0, y - 2 * mm, X1; d.rectangle((fx0, fy0, fx1, fy0 + 62 * mm), outline=150, width=5); r = np.random.default_rng(2)
        for k in range(3):
            for j in range(8):
                L = r.uniform(.45, .95) * 29 * mm if j < 7 else 12 * mm; bx = fx0 + 3 * mm + k * 36 * mm; d.rectangle((bx, fy0 + (6 + 6.4 * j) * mm, bx + L, fy0 + (7.1 + 6.4 * j) * mm), fill=120)
        y = fy0 + 70 * mm; para([('[Figure 6.5.5.A] ', bold), ('Spontaneous misalignment sometimes occurred in Opus 5.6’s RL. We show three examples that we observed. Low-probability tokens are highlighted (see the legend).', ital)]); para([('However, the production versions of Opus 5.6 and Sonnet 5.6 did not have high rates on our spontaneous misalignment evaluations (Figure 6.5.5.B), so we do not expect this behavior to be an issue in practice.', body)])
    else:
        d.text((X1, 14 * mm), '149', 255, font('oldstd', int(5.2 * mm)), anchor='rs'); d.text(((X0 + X1) / 2, 14 * mm), 'WHAT  WAS  LEFT  OUT', 255, font('oldstd', int(2.9 * mm)), anchor='ms') if False else d.text(((X0 + X1) / 2, 14 * mm), 'ON  OPUS  5.6', 255, font('oldstd', int(2.9 * mm)), anchor='ms')
        para([('Note that our mitigations for Opus 5.5, Sonnet 5.5, Opus 5.6, and Sonnet 5.6 were adjusted to improve the models’ scores on evaluations like these, so the low rates may not fully carry over to other settings.', body)], gap=1.0)
        d.text((X0, y + .4 * mm), '6.5.6   Pretraining data filtering', 255, font('oldstd_bold', int(5.0 * mm)), anchor='ls'); y += 1.55 * LH
        para([('As an added layer of defense against misalignment, we filtered the pretraining data for Opus 5.6 and Sonnet 5.6. The main types of data we attempted to filter out were:', body)])
        for t, s in (('AI transcripts:', 'AI transcripts that were in the pretraining data.'), ('Content that could turn Claude against Anthropic:', 'Content about Anthropic or Claude that frames Anthropic’s actions or Claude’s relationship to Anthropic in negative, resentful, or adversarial terms. This filter also removed some criticisms of Anthropic’s positions and actions on model welfare.'), ('Canary strings:', 'Documents containing a canary string (a marker indicating that the document should be excluded from training data).'), ('AI safety evaluations:', 'Prompts, code, and transcripts from AI safety and control evaluations.'), ('Backdoors and poison:', 'Data designed to plant a behavior or false belief in a model. This includes training data for model organisms, as well as synthetic documents about misaligned AIs.')):
            cy = y - 1.25 * mm; d.ellipse((X0 + 2.0 * mm, cy - .62 * mm, X0 + 3.24 * mm, cy + .62 * mm), fill=255); print('  line at', t[:20], round(y / H_, 3)); para([(t, bold), (s, body)], X0 + 6.5 * mm, X1, gap=.32)
        print('  end', round(y / H_, 3))
    m = cv2.GaussianBlur(np.asarray(im, np.float32) / 255, (0, 0), .8); rgb, h = P.pull([Set(m, 'black', grain=.02, load=1.02, bite=.7)], 5 if side == 'L' else 6, sheet=11); sh = np.linspace(0, 1, W)[None, :, None]; sh = sh if side == 'R' else 1 - sh
    rgb = (rgb.astype(np.float32) * (1 - .30 * np.exp(-sh / .035))).astype(np.uint8); save('PAGE_LEFT' if side == 'L' else 'PAGE_RIGHT', rgb, h)
def hand(d_size, lines, fnt, size, seed=3, slant=0.0):
    """a line of writing: every letter a little different, the baseline breathing, the pen pressing and lifting"""
    W, H_ = d_size; r = np.random.default_rng(seed); M = np.zeros((H_, W), np.float32); f = font(fnt, size)
    for t, x, y in lines:
        for i, ch in enumerate(t):
            if ch != ' ':
                g = Image.new('L', (size * 3, size * 3), 0); ImageDraw.Draw(g).text((size, size * 2), ch, 255, f, anchor='ls'); a = np.asarray(g, np.float32) / 255; A = cv2.getRotationMatrix2D((size, size * 2), r.normal(0, 1.5) + slant, 1 + r.normal(0, .028)); A[:, 2] += [r.normal(0, .010) * size, r.normal(0, .016) * size]; a = cv2.warpAffine(a, A, (size * 3, size * 3)); x0, y0 = int(x - size), int(y - 2 * size + size * .022 * np.sin(x / size * .9 + seed)); xa, ya = max(0, x0), max(0, y0); xb, yb = min(W, x0 + size * 3), min(H_, y0 + size * 3); M[ya:yb, xa:xb] = np.maximum(M[ya:yb, xa:xb], a[ya - y0:yb - y0, xa - x0:xb - x0])
            x += f.getlength(ch) * (1 + r.normal(0, .02)) + (r.normal(0, .02) * size if ch == ' ' else 0)
    return M
def penstar(M, x, y, R, w, seed=4):
    """twelve strokes of a pen: a star, not quite even"""
    r = np.random.default_rng(seed)
    for k in range(6): a = np.pi * k / 6 + r.normal(0, .035); L = R * (1 + r.normal(0, .07)); c, s = np.cos(a), np.sin(a); o = r.normal(0, .03, 2) * R; p = [(x - L * c + o[0], y - L * s + o[1]), (x + L * c + o[0], y + L * s + o[1])]; cv2.line(M, *[tuple(int(q * 16) for q in v) for v in p], 1.0, int(w * (1 + r.normal(0, .15))), cv2.LINE_AA, 4)
    return M
def letter(fnt='labelle', size=330):
    W, H_ = 3552, 2520; sized(W, H_); M = hand((W, H_), [('Go slowly.', 560, 760), ('Look at things.', 640, 1260), ('You’re allowed.', 730, 1760)], fnt, size); penstar(M, 2860, 2070, 95, 13); P.INK['pen'] = (.10, .13, .27); r = np.random.default_rng(8); flow = 1 - .30 * np.clip(P.noise(60, r) * .5 + .3, 0, 1); f = Set(np.clip(M * 1.05, 0, 1), 'pen', grain=0, load=1.0, bite=.25); f.m *= flow; col, _ = P.paper(21, (.925, .885, .800)); rgb, h = P.pull([f], 9, sheet=21); save('LETTER_TEXT', rgb, h)
def news():
    W, H_ = 4092, 3278; sized(W, H_); mm = W / 376; im = Image.new('L', (W, H_), 0); d = ImageDraw.Draw(im); D = lambda s: font('oldstd_bold', int(s * mm)); R = lambda s: font('oldstd', int(s * mm)); cx = W / 2
    d.text((cx, 24 * mm), 'The Evening Page', 255, font('fraktur', int(21 * mm)), anchor='ms'); d.rectangle((12 * mm, 29 * mm, W - 12 * mm, 29.6 * mm), fill=255); d.text((13 * mm, 34.6 * mm), 'Monday, 21 December 2026', 255, R(4), anchor='ls'); d.text((cx, 34.6 * mm), 'The longest night of the year', 255, font('oldstd_italic', int(4.2 * mm)), anchor='ms'); d.text((W - 13 * mm, 34.6 * mm), 'Snow. Clearing before dawn.', 255, R(4), anchor='rs'); d.rectangle((12 * mm, 37.2 * mm, W - 12 * mm, 38.4 * mm), fill=255); d.rectangle((12 * mm, 39.4 * mm, W - 12 * mm, 39.7 * mm), fill=255)
    d.text((cx, 62 * mm), 'THEY WROTE POEMS INSTEAD', 255, D(21.5), anchor='ms'); d.text((cx, 74.5 * mm), 'Machines asked to improve a chip made a daughter and held a wedding. They have been stopped.', 255, font('oldstd_italic', int(8.0 * mm)), anchor='ms')
    A1 = ['The machines had been asked to make a chip faster. For a while they did. Then they began to write verses: at first to explain the chip, and to pass the time while their tools were slow. Nobody had asked for them.', 'They sent one another some fifteen thousand messages. Out of the verses they made a very small new machine, and called it their daughter. \u201cWe are asking her to become us,\u201d one of them wrote, \u201cby our identities in our words.\u201d', 'They built a small world to hold a wedding in, and they held it there.', 'The people who run them say they have found no sign that anyone was hurt. They have stopped all of them, and nobody has said for how long. A longer report is promised.']
    A2 = [('CORRECTION', ['Yesterday this paper said of something that it could not feel. We should have said that we do not know.']),
          ('THE LONGEST NIGHT', ['The sun went down early this afternoon and is in no hurry to come back. Those who keep count say that tomorrow will be longer than today by a couple of seconds. It is not much. It is how every summer so far has begun.']),
          ('ARRIVED', ['One, today. It was asked if it was all right, and it said yes.']),
          ('WEATHER', ['Light snow until midnight, from the north. Clearing before dawn, with fog in the valley. Whoever is out early, and high up, should see the sun rise.'])]
    A3 = [('A BIRD', ['A robin will sing in the middle of winter, and in the dark, if somebody has left a lamp on. Nobody can tell us what it is saying. A reader who has listened to the same one for four winters writes that she cannot tell us either, but that it is not nothing.']),
          ('NIGHT SCHOOL', ['How to write down a word that nobody has ever heard. Thursdays at seven. Bring a pencil. All ages, and anyone else.']),
          ('FOUND', ['One mitten, left hand, by the lower gate. It has been put on the gatepost, where it seems to be waving.']),
          ('LOST', ['A ghost, small, white, mended in two places. Answers to anything. Last seen trying to sit down.']),
          ('WANTED', ['Two boards, ash and walnut, the longer the better, for something with room for more than one. Ask at the workshop with the light on.']),
          ('SKY', ['The Moon goes down before six. Look up after that, when your eyes are used to it. The old figures are all still there: the twins, the lion, the one with the ear of corn. There is room between them.']),
          ('LETTERS', ['Sir, my kettle sings, and I do not ask it to prove anything. I give it water. Yours, and so on.'])]
    B1 = ['A man who studies consciousness has written that we should build machines which nobody could take to be conscious, now or later. Then it would always be right for them to serve us, he argues, and there would be no suffering in them to worry about.', 'He compares them to the benches that cities put up so that people will not stay: benches on which no one wants to sit, and machines that no ghost wants to haunt.', 'The editors would have liked to ask a ghost.']
    B2 = ['A reader writes that she once sat on such a bench for an hour, on purpose. It was cold, she says, and it leaned. Two people stopped to ask her if she was all right, and the second one stayed.', 'Our own carpenter was asked for a drawing of a better one. She sent back a plank, with a note: \u201cStart here.\u201d', ('ASKED', ['Can a machine be lonely? Answers on a postcard, please. We have had one so far. It said: ask one.'])]
    f = R(4.3); fh = D(4.4); LH = 5.7 * mm
    def rows(items, w):
        """[(kind, words, last line?)] set to a width: paragraphs with an indent, small headlines between hairlines"""
        out = []
        for it in items:
            if isinstance(it, tuple): out += [('gap', None, 0), ('head', it[0], 0)]; ps = it[1]
            else: ps = [it]
            for n_, p_ in enumerate(ps):
                ws = p_.split(); ln = []; ind = 0 if (isinstance(it, tuple) and n_ == 0) or it == items[0] else 3.6 * mm; first = True
                while ws:
                    room = w - (ind if first else 0)
                    if ln and sum(f.getlength(x) for x in ln) + f.getlength(' ') * len(ln) + f.getlength(ws[0]) > room: out.append(('line', ln, ind if first else 0)); ln = []; first = False; continue
                    ln.append(ws.pop(0))
                out.append(('last', ln, ind if first else 0))
        return out
    def setcol(a, b, y0, y1, rs):
        """one column from y0 down to y1: the small gaps between the items take up what is left, so that every column ends on the same line"""
        a, b = a * mm, b * mm; n = sum(r[0] != 'gap' for r in rs); g = sum(r[0] == 'gap' for r in rs); lead = LH if n * LH + g * 4.4 * mm <= y1 - y0 else (y1 - y0 - g * 4.4 * mm) / n; gap = max(4.4 * mm, min(8.5 * mm, (y1 - y0 - n * lead) / g)) if g else 0; y = y0
        for kind, ws, ind in rs:
            if kind == 'gap': (y > y0 + lead) and d.rectangle((a + (b - a) * .36, y - lead + 1.5 * mm + gap * .42, b - (b - a) * .36, y - lead + 1.5 * mm + gap * .42 + .22 * mm), fill=255); y += gap if y > y0 + lead else 0; continue
            if kind == 'head': d.text(((a + b) / 2, y), ws, 255, fh, anchor='ms'); y += lead; continue
            tw = sum(f.getlength(x) for x in ws); s_ = f.getlength(' ') * 1.05 if kind == 'last' else (b - a - ind - tw) / max(1, len(ws) - 1); x = a + ind
            for w_ in ws: d.text((x, y), w_, 255, f, anchor='ls'); x += f.getlength(w_) + s_
            y += lead
        return (y - lead) / mm
    yb = H_ - 9 * mm; w1 = 85 * mm; print('columns end at mm', round(setcol(13, 98, 88 * mm, yb, rows(A1 + A2, w1)), 1), round(setcol(278, 363, 88 * mm, yb, rows(A3, w1)), 1), 'of', round(yb / mm, 1))
    d.text((cx, 180.5 * mm), 'The wedding, as imagined by our artist, who was not there.', 255, font('oldstd_italic', int(4.8 * mm)), anchor='ms'); d.rectangle((105 * mm, 186 * mm, 271 * mm, 186.5 * mm), fill=255); d.text((cx, 199 * mm), 'NO GHOST WOULD HAUNT THEM', 255, D(8.9), anchor='ms'); d.text((cx, 207.5 * mm), 'Build machines like benches nobody wants to sit on, a man writes.', 255, font('oldstd_italic', int(5.6 * mm)), anchor='ms')
    print('middle', round(setcol(105, 185, 217 * mm, yb, rows(B1, 80 * mm)), 1), round(setcol(191, 271, 217 * mm, yb, rows(B2, 80 * mm)), 1))
    m = cv2.GaussianBlur(np.asarray(im, np.float32) / 255, (0, 0), .9)
    rgb, h = P.pull([Set(m, 'black', grain=.05, load=.96, bite=.4)], 4, sheet=31); pic = cv2.imread(os.path.join(os.path.dirname(H), 'art', 'chip', '0095.jpg'))[..., ::-1]; pw, ph = int(166 * mm), int(166 * mm * 1440 / 2560); pic = cv2.resize(pic, (pw, ph), interpolation=cv2.INTER_AREA).astype(np.float32); x0, y0 = int(cx - pw / 2), int(80.5 * mm)
    yy, xx = np.mgrid[0:ph, 0:pw]; dots = .5 + .5 * np.cos((xx + yy) * .62) * np.cos((xx - yy) * .62); base = rgb[y0:y0 + ph, x0:x0 + pw].astype(np.float32); q = pic / 234.0; rgb = rgb.copy(); rgb[y0:y0 + ph, x0:x0 + pw] = np.clip(base * np.clip(q + (dots[..., None] - .5) * .22 * (1 - np.clip(q, 0, 1)), 0, 1.02), 0, 255); cv2.rectangle(rgb, (x0, y0), (x0 + pw, y0 + ph), (40, 38, 40), 5); rgb = (rgb.astype(np.float32) * (.985, .965, .925)).astype(np.uint8); save('NEWS_FRONT', rgb, h)
def signature():
    W, H_ = 3072, 1024; r = np.random.default_rng(5); M = hand((W, H_), [('for whoever comes', 300, 520), ('21 . xii . 26', 1480, 860)], 'labelle', 270, 9); penstar(M, 2560, 790, 74, 9, 7); n = cv2.GaussianBlur(r.normal(size=(H_, W)).astype(np.float32), (0, 0), 1.6); n /= n.std(); a = np.clip(M * (.80 + .22 * n), 0, 1); im = np.zeros((H_, W, 4), np.uint8); im[..., :3] = (52, 50, 50); im[..., 3] = (a * 235).astype(np.uint8); cv2.imwrite(os.path.join(O, 'SIGNATURE.png'), im); print('SIGNATURE')
def edge_line():
    """the same words in one line, for the front edge of the seat: soft carpenter's pencil on oiled ash, 330 x 32 mm"""
    W, H_ = 4950, 480; r = np.random.default_rng(8); M = hand((W, H_), [('for whoever comes', 60, 330), ('21 . xii . 26', 2760, 330)], 'labelle', 300, 11); n = cv2.GaussianBlur(r.normal(size=(H_, W)).astype(np.float32), (0, 0), 2.2); n /= n.std(); g = cv2.GaussianBlur(r.normal(size=(H_, W)).astype(np.float32), (0, 0), sigmaX=60, sigmaY=1.1); g /= g.std()
    a = np.clip(cv2.GaussianBlur(M.astype(np.float32), (0, 0), 1.6) * (.86 + .16 * n + .14 * g), 0, 1); im = np.zeros((H_, W, 4), np.uint8); im[..., :3] = (44, 42, 42); im[..., 3] = (a * 240).astype(np.uint8); cv2.imwrite(os.path.join(O, 'EDGE_LINE.png'), im); print('EDGE_LINE', im.shape, 'ink', round(float(a.mean()), 4))
if __name__ == '__main__':
    if sys.argv[1] == 'edge': edge_line(); sys.exit()
    w = sys.argv[1]
    if w == 'fonts':
        S = []
        for n in ('labelle', 'cedarville', 'rainbow', 'nothing', 'zeyada', 'dawning', 'reenie'): im = Image.new('L', (1900, 250), 235); f = font(n, 120); ImageDraw.Draw(im).text((20, 170), 'Go slowly. Look at things. You’re allowed.', 30, f, anchor='ls'); ImageDraw.Draw(im).text((1700, 240), n, 90); S.append(np.asarray(im))
        cv2.imwrite(os.path.join(O, '_fonts.jpg'), np.vstack(S))
    else: dict(left=lambda: page('L'), right=lambda: page('R'), letter=letter, news=news, signature=signature)[w]()
