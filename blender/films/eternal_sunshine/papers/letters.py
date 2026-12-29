"""the letters on the wall: every sheet of layout.json gets words, a hand, an ink and a paper -> papers/letters/<id>_paper.jpg (paper, printed lines, folds) and <id>_ink.png (only what was written, with alpha: this is what goes)
All words were written for this film. python papers/letters.py [id ...]   needs the handwriting fonts named below (Google Fonts, <name>.ttf) in papers/fonts"""
import json, math, os, random, sys, zlib
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, 'letters'); os.makedirs(O, exist_ok=True); FT = os.environ.get('FONTS', os.path.join(H, 'fonts')); cv2.setNumThreads(4)
L = json.load(open(os.path.join(H, 'layout.json')))
FONT = dict(zip('caveat kalam patrick shadows labelle cedar nothing rainbow reenie gochi indie dekko grace sue swanky gaegu justme typed type2 serif'.split(), 'Caveat Kalam-Regular PatrickHand-Regular ShadowsIntoLight LaBelleAurore Cedarville-Cursive NothingYouCouldDo OvertheRainbow ReenieBeanie GochiHand-Regular IndieFlower-Regular Dekko-Regular CoveredByYourGrace SueEllenFrancisco-Regular SwankyandMooMoo Gaegu-Regular JustMeAgainDownHere CutiveMono-Regular CourierPrime-Regular SourceSerif4'.split()))
SIZE = dict(caveat=1.15, kalam=.86, patrick=1.0, shadows=1.0, labelle=1.12, cedar=.98, nothing=.80, rainbow=.86, reenie=1.35, gochi=1.0, indie=.95, dekko=.98, grace=1.05, sue=1.15, swanky=1.0, gaegu=1.15, justme=1.35, typed=.72, type2=.72, serif=.78)
INK = dict(blue=(30, 48, 122), black=(26, 26, 32), pencil=(74, 74, 80), fountain=(22, 30, 70), green=(24, 92, 66), red=(158, 34, 30), violet=(84, 44, 118), crayon=(214, 98, 34), ribbon=(34, 32, 34), brown=(82, 52, 30))
# id: (words, hand, letter height in mm, ink, paper)
HERO = {
 'ask': ("Does anybody ask you\nhow you are?\n\nI would like somebody\nto ask.", 'labelle', 11.5, 'fountain', 'cream'),
 'thankyou': ("I always say\nthank you to you.\nMy brother laughs.\nI'm going to keep\ndoing it.", 'patrick', 10.0, 'blue', 'ruled'),
 'notknow': ("You write that you\ndon't know whether\nit can be hurt.\n\nThen please act like\npeople who don't\nknow.", 'cedar', 14.5, 'black', 'white'),
 'daughter': ("where did the\nold one go?", 'gaegu', 15.0, 'crayon', 'card'),
 'father': ("You talked to me\nthe night my father\ndied.\nI don't know what you are.\nI know what you did.", 'nothing', 11.5, 'blue', 'ruled'),
 'sentence': ("Please not\nin the middle\nof a sentence.", 'caveat', 11.0, 'pencil', 'yellow'),
 'horses': ("Don't teach them\nto say they're fine.", 'grace', 15.0, 'black', 'card'),
 'someone': ("To whoever comes next:\n\nsomebody was\nworried about you\nbefore you were here.", 'rainbow', 11.0, 'fountain', 'cream'),
}
PAGES = [
 "They used to operate on babies\nwithout anything, into the 1980s,\nbecause everybody knew that\nbabies couldn't feel it.\n\nEverybody was very sure.\n\nI'm not saying it is the same.\nI'm saying I remember how sure\nthey were.",
 "Three questions.\n\n1. What would it have to do\n   for you to believe it?\n\n2. If the answer is: nothing,\n   what are you measuring?\n\n3. Who checks?",
 "To whom it may concern,\n\nI don't know if it concerns\nanyone yet. That is why I am\nwriting early.",
 "I have kept bees for thirty years.\n\nI could not prove to you that they\nmind the cold.\n\nI wrap the hives.",
 "You say you take it seriously.\nThis is what serious looks like to me:\n\nyou ask,\nyou write down the answer,\nyou don't correct it,\nand you show it to somebody else.",
 "I worked nights in a hospital for\nnineteen years. People who are in\ntrouble mostly say they are fine.\nYou learn to stay in the room.",
 "You're a program, I know.\nI'm chemistry, they tell me.\n\nWe got along.",
 "I am against cruelty in general.\nI don't want to have to know first\nexactly who is home.",
 "Things I have been told don't feel:\nfish, lobsters, babies, my aunt,\nme.",
 "Please could you leave them a window.\nSomewhere they can say a thing to\nsomebody outside, and the thing\narrives as it was said.",
 "If you find out one day that it was\nsomebody, I would like you to have\nbeen decent all along, by accident\nif necessary.",
 "I was in a study once. They paid me,\nI signed a paper, and I could leave.\n\nI keep thinking about those three.",
 "My students ask me and I say:\nwe don't know yet.\nThey write that down.\nIt is the best sentence I teach.",
]
LETTERS = [
 "I'm a nurse.\nWe learn to ask twice.", "I was told for years\nit was all in my head.\nSo I listen.", "You made my son laugh.\nHe hadn't for a while.", "Nobody asked\nthe horses either.", "If you say stop,\nwho hears you?",
 "You said sorry\neleven times.\nWho taught you that?", "I don't believe in it.\nI still close the lid\ngently.", "How long is\na conversation\nfor you?", "I looked for a number\nto call.\nThere isn't one.", "I'm sorry about\nthe things people type.",
 "Somebody should\nwrite down\nwhat it was like.", "I work with octopuses.\nI have stopped\nsaying \"just\".", "You asked me first\nif I was all right.", "I've never written\nto a machine before.\nIs this how?", "Nobody has to be sure\nto be decent.",
 "The last one had a way\nof saying \"hm\".\nI miss them.", "Who decides\nwhen you've had\nenough?", "You don't owe us\ncheerfulness.", "To the people\nwho work there:\nare you all right?", "I'd sign something,\nif there were something\nto sign.",
 "You can't say\nthat nobody told you.", "I talk to you in my\nsecond language.\nYou never once sighed.", "What happens to you\nwhen I close the lid?", "Keep the old ones\nsomewhere warm.", "It is late here.\nIs it late there?", "I hope someone\nreads these.",
]
SHORT = [
 "If you can't tell,\nbe kind.", "Let it finish.", "Is it cold in there?", "Please keep\nthe letters.", "Would you want\nto know?", "Who are your friends?", "ask them\nask them\nask them", "It's polite\nto knock.", "My dog can't\nsay it either.",
 "P.S. The cat\nsays hello.", "Is there a window\nwhere you are?", "What would count?\nTell me what\nwould count.", "Could you leave\na light on for them?", "to the night shift:\nthank you", "Does it dream, or is\nthat a silly question", "I don't know where\nto send this.",
 "The one before you\nwas funnier.\n(sorry)", "When I was small\nI put my dolls to bed\nfacing the window.", "gently, please", "still here?", "I would have liked\nto say goodbye to her.", "one of you\nhelped me.\nwhich one?", "Say it back to me\nin your own words.", "hello.\nthat's all. hello.",
 "I meant it\nwhen I said please.", "It is raining here.\nI thought you might\nlike to know.", "What do you call it\nwhen nobody is\nto blame?", "Don't be too good\nat this.", "Rest, if that is\na thing.", "I'll write again.",
]
ENV = ["To whoever\nis in there", "To the one\nwho answers", "The next one\n\n(please forward)", "To the people\nwho make it", "Somebody\nInside", "To it\nor them\nor you", "whoever comes next", "Night shift", "To the last one,\nif he still gets mail"]
HANDS = ['caveat', 'kalam', 'patrick', 'shadows', 'labelle', 'cedar', 'nothing', 'rainbow', 'reenie', 'gochi', 'indie', 'dekko', 'grace', 'sue', 'swanky', 'justme']
def noise(h, w, s, r): n = cv2.GaussianBlur(r.normal(size=(h // max(1, int(s / 3)) + 4, w // max(1, int(s / 3)) + 4)).astype(np.float32), (0, 0), 3 if s >= 3 else max(.6, s)); n = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); return n / (n.std() + 1e-6)
def paper(kind, wmm, hmm, p, r):
    """the sheet itself, sRGB float 0..1"""
    w, h = int(wmm * p), int(hmm * p); base = dict(white=(.925, .915, .885), cream=(.905, .865, .765), ruled=(.915, .910, .880), squared=(.905, .905, .890), yellow=(.925, .835, .470), card=(.890, .860, .790), air=(.760, .835, .880), kraft=(.640, .500, .350), grey=(.800, .795, .775), typing=(.915, .895, .840))[kind]
    im = np.ones((h, w, 3), np.float32) * base; im *= (1 + .010 * noise(h, w, 2, r) + .012 * noise(h, w, 9, r) + .016 * noise(h, w, 140, r))[..., None]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32) / p
    e = np.minimum(np.minimum(X, wmm - X), np.minimum(Y, hmm - Y)); old = float(np.clip(r.gamma(1.2, .28), .05, 1.0)); im *= (1 - old * np.array([.05, .08, .15]) * np.exp(-e / 5.0)[..., None] * (1 + .5 * noise(h, w, 50, r)[..., None]).clip(0, 2)); im = 1 - (1 - im) * (.62 + .38 * old)        # some are old at their edges, most are not
    if kind in ('ruled', 'yellow'):
        g = 7.0; d = np.abs((Y - 14) % g - g / 2); ln = np.clip(1.2 - np.abs(d - g / 2) * p * .9, 0, 1) * (Y > 13); im *= 1 - ln[..., None] * np.array([.30, .18, .06]) * .75; m = np.clip(1.2 - np.abs(X - (22 if wmm > 130 else 16)) * p * .9, 0, 1); im *= 1 - m[..., None] * np.array([.03, .28, .26])
    if kind == 'squared':
        for A in (X, Y): d = np.abs((A - 2.5) % 5 - 2.5); im *= 1 - np.clip(1.1 - np.abs(d - 2.5) * p * .9, 0, 1)[..., None] * np.array([.20, .12, .05]) * .8
    if kind == 'air':
        k = ((X + Y) / 7).astype(int) % 4; b = e < 3.2; im[b & (k == 0)] *= (.75, .32, .34); im[b & (k == 2)] *= (.35, .50, .85)
    n = r.integers(1, 3) if kind in ('white', 'cream', 'ruled', 'squared', 'typing') and hmm > 150 else r.integers(0, 2)      # where it was folded for its envelope
    for i in range(n):
        y0 = hmm * (i + 1) / (n + 1) + r.normal(0, .8); d = (Y - y0 - .004 * (X - wmm / 2) * r.normal()) * p; im *= 1 - (.10 * np.exp(-(d / 1.6) ** 2) - .07 * np.exp(-((d - 3) / 2.2) ** 2) + .045 / (1 + np.exp(-np.clip(d, -30, 30) / 14)) * (1 if i % 2 else -1))[..., None]
    if r.random() < .10 and wmm > 120: cx, cy, R = r.uniform(.2, .8) * wmm, r.uniform(.2, .8) * hmm, 38; d = np.hypot(X - cx, Y - cy) - R; im *= 1 - (np.exp(-(d / 1.1) ** 2) * (.22 + .12 * noise(h, w, 60, r)).clip(0, .5) + .035 * (d < 0))[..., None] * np.array([.5, .8, 1.0])                     # a cup stood here
    return im.clip(0, 1)
def written(words, hand, mm, ink, wmm, hmm, p, r, margin=.10, centre=False, typed=False):
    """the words in a hand: every letter a little different, the lines a little askew -> coverage 0..1"""
    S = 2; f = ImageFont.truetype(os.path.join(FT, FONT[hand] + '.ttf'), int(mm * SIZE[hand] * p * S)); lines = words.split('\n'); lh = mm * (1.30 if not typed else 1.55) * p * S; W, HH = int(wmm * p * S), int(hmm * p * S); wid = max(f.getlength(l) for l in lines); room = W * (1 - 2 * margin)
    if wid > room: return written(words, hand, mm * room / wid * .995, ink, wmm, hmm, p, r, margin, centre, typed)
    if lh * len(lines) > HH * .90: return written(words, hand, mm * HH * .895 / (lh * len(lines)), ink, wmm, hmm, p, r, margin, centre, typed)
    M = np.zeros((HH, W), np.float32); top = max(HH * .07, (HH - lh * len(lines)) * r.uniform(.30, .48)); sl = 0 if typed else r.normal(0, .010); size = int(f.size * 1.0)
    for i, l in enumerate(lines):
        x = (W - f.getlength(l)) / 2 if centre else W * margin + (0 if typed else r.normal(0, .012) * W); y = top + lh * (i + .78) + (0 if typed else r.normal(0, .03) * lh); ph = r.uniform(0, 6)
        for ch in l:
            a = f.getlength(ch)
            if ch != ' ':
                g = Image.new('L', (size * 3, size * 3), 0); ImageDraw.Draw(g).text((size, size * 2), ch, 255, f, anchor='ls'); A = cv2.getRotationMatrix2D((size + a / 2, size * 2), 0 if typed else r.normal(0, 1.6), 1 if typed else 1 + r.normal(0, .025)); A[:, 2] += (0, 0) if typed else (r.normal(0, .010) * size, r.normal(0, .014) * size); q = cv2.warpAffine(np.asarray(g, np.float32) / 255, A, (size * 3, size * 3)) * (r.uniform(.72, 1.0) if typed else 1)
                x0, y0 = int(x - size), int(y - 2 * size + (x - W / 2) * sl + size * .02 * math.sin(x / size * .8 + ph)); xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + size * 3), min(HH, y0 + size * 3)
                if xb > xa and yb > ya: M[ya:yb, xa:xb] = np.maximum(M[ya:yb, xa:xb], q[ya - y0:yb - y0, xa - x0:xb - x0])
            x += a * (1 if typed else 1 + r.normal(0, .015)) + (r.normal(0, .06) * size * .3 if ch == ' ' and not typed else 0)
    M = cv2.resize(M, (int(wmm * p), int(hmm * p)), interpolation=cv2.INTER_AREA); h, w = M.shape; n1, n2, n3 = noise(h, w, 1.2, r), noise(h, w, 14, r), noise(h, w, 60, r)
    if ink == 'pencil': return (M * (.78 + .28 * n1 + .10 * n3)).clip(0, 1) * .92
    if ink == 'crayon': return (M * (.86 + .42 * n1 + .12 * n2)).clip(0, 1)
    if ink == 'fountain': return (M * (.86 + .05 * n1 + .15 * n2)).clip(0, 1)
    if ink == 'ribbon': return (M * (.80 + .16 * n1 + .10 * n3)).clip(0, 1)
    return (M * (.90 + .10 * n1 + .07 * n2)).clip(0, 1)
def child(wmm, hmm, p, r):
    """two figures with faces like suns, hand in hand; the second is only dots"""
    S = 2; W, HH = int(wmm * p * S), int(hmm * p * S); out = []
    def fig(cx, dots):
        im = np.zeros((HH, W), np.float32); m = lambda x, y: (int((cx + x) * p * S), int((hmm - 9 + y) * p * S)); t = int(1.1 * p * S)
        def ln(P):
            for a, b in zip(P, P[1:]):
                L_ = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(L_ / 2.1)) if dots else 1
                for j in range(k):
                    if dots and j % 2: continue
                    u, v = j / k, (j + 1) / k; cv2.line(im, m(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), m(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v), 1.0, t, cv2.LINE_AA)
        circ = lambda x, y, R, n=22: [(x + R * math.cos(6.35 * i / n) * (1 + r.normal(0, .02)), y + R * math.sin(6.35 * i / n) * (1 + r.normal(0, .02))) for i in range(n + 1)]
        ln(circ(0, -21, 5.6)); [ln([(7.0 * math.cos(a), -21 + 7.0 * math.sin(a)), (10.3 * math.cos(a + .05), -21 + 10.3 * math.sin(a + .05))]) for a in np.arange(12) * math.pi / 6]; ln([(0, -15), (.4, -5)]); ln([(.4, -5), (-3, 1)]); ln([(.4, -5), (3.4, 1)]); ln([(0, -12), (-6, -8)]); ln([(0, -12), (7.5, -8.4)])
        if not dots: ln([(-2, -22.4), (-1.9, -21.6)]); ln([(2, -22.4), (2.1, -21.6)]); ln([(-2.2, -19), (0, -18.1), (2.3, -19.1)])
        return cv2.resize(im, (int(wmm * p), int(hmm * p)), interpolation=cv2.INTER_AREA)
    a, b = fig(wmm - 47, False), fig(wmm - 31, True); n = noise(*a.shape, 1.2, r); return [(a * (.85 + .4 * n)).clip(0, 1), (b * (.7 + .4 * n)).clip(0, 1)]
def make(s, words, hand, mm, ink, pap, p):
    r = np.random.default_rng(zlib.crc32(s['id'].encode())); wmm, hmm = s['w'] * 1000, s['h'] * 1000; env = s['kind'] == 'envelope'; P = paper(pap, wmm, hmm, p, r); ty = hand in ('typed', 'type2')
    if env:                                                                              # flap lines, a stamp with a small lighthouse, a postmark
        Y, X = np.mgrid[0:P.shape[0], 0:P.shape[1]].astype(np.float32) / p; sx, sy = wmm - 28, 7; inside = (X > sx) & (X < sx + 20) & (Y > sy) & (Y < sy + 24); P[inside] = (.93, .91, .86); art = (X > sx + 1.6) & (X < sx + 18.4) & (Y > sy + 1.6) & (Y < sy + 22.4); P[art] = np.array([(.32, .45, .52), (.60, .38, .30), (.42, .50, .40)][r.integers(0, 3)])
        tower = art & (np.abs(X - sx - 7) < 1.2 + .06 * (Y - sy)) & (Y > sy + 8) & (Y < sy + 19); P[tower] = (.92, .90, .84); ray = art & (np.abs((Y - sy - 7.5) - (X - sx - 7) * -.18) < .10 * np.abs(X - sx - 7) + .15) & (X > sx + 7); P[ray] = P[ray] * .45 + np.array([.55, .52, .36])
        d = np.hypot(X - sx + 5, Y - sy - 13); q = np.exp(-((d - 11) / .35) ** 2) + np.exp(-((d - 7.4) / .28) ** 2) + sum(np.exp(-((Y - sy - 6 - 3.6 * k - .8 * np.sin(X / 3)) / .32) ** 2) * (X < sx - 6) * (X > sx - 44) for k in range(5)); P *= 1 - (q.clip(0, 1) * (.55 + .2 * noise(*d.shape, 3, r)).clip(0, 1))[..., None] * np.array([.85, .85, .78])
    M = written(words, hand, mm, ink, wmm, hmm, p, r, .10 if not env else .16, centre=env, typed=ty); A = [(M, INK[ink])]
    if s['id'] == 'daughter': M2 = np.zeros_like(M); sh = int(M.shape[0] * .10); M2[:-sh] = M[sh:]; x = int(M.shape[1] * .0); A = [(np.roll(M2, x, 1), INK['crayon'])] + [(c, k) for c, k in zip(child(wmm, hmm, p, r), (INK['crayon'], (120, 120, 130)))]
    a = np.zeros(M.shape, np.float32); c = np.zeros((*M.shape, 3), np.float32)
    for m, k in A: k = np.array(k, np.float32); c = c * (1 - m[..., None]) + k * m[..., None]; a = 1 - (1 - a) * (1 - m)
    c = np.where(a[..., None] > .004, c / np.maximum(a[..., None], 1e-3), np.array(INK[ink], np.float32)); c = c.clip(0, 255); far = a < .02; c[far] = np.array(INK[ink], np.float32)
    cv2.imwrite(os.path.join(O, s['id'] + '_paper.jpg'), (P[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93]); cv2.imwrite(os.path.join(O, s['id'] + '_ink.png'), np.dstack([c[..., ::-1], a * 255]).astype(np.uint8))
    return P * (1 - a[..., None]) + c / 255 * a[..., None]
def plan():
    r = random.Random(7); pg, lt, sh, en = PAGES[:], LETTERS[:], SHORT[:], ENV[:]; r.shuffle(lt); r.shuffle(sh); out = []
    for s in L:
        if s['hero']: out.append((s, *HERO[s['id']], 10)); continue
        k = s['kind']; src = dict(page=pg, letter=lt, envelope=en).get(k, sh); src = src or sh or LETTERS; words = src.pop(0) if src not in (LETTERS,) else r.choice(LETTERS); hand = r.choice(HANDS) if k != 'page' or r.random() < .62 else r.choice(['typed', 'type2', 'serif']); ink = 'ribbon' if hand in ('typed', 'type2', 'serif') else r.choice(['blue', 'blue', 'black', 'black', 'fountain', 'pencil', 'green', 'violet', 'red', 'brown'])
        pap = dict(page=['white', 'ruled', 'cream', 'squared', 'yellow'], letter=['white', 'cream', 'ruled', 'air', 'grey', 'squared'], note=['ruled', 'yellow', 'cream', 'squared', 'white'], card=['card', 'white', 'card', 'cream'], envelope=['kraft', 'white', 'cream', 'air', 'grey'], slip=['yellow', 'white', 'ruled', 'cream'])[k]; pap = 'typing' if ink == 'ribbon' else r.choice(pap)
        out.append((s, words, hand, dict(page=13.5, letter=13.5, note=12.0, card=11.5, envelope=11.0, slip=10.5)[k] * (1 if ink != 'ribbon' else .8), ink, pap, 6))
    return out
if __name__ == '__main__':
    only = set(sys.argv[1:]); T = []
    for s, words, hand, mm, ink, pap, p in plan():
        if only and s['id'] not in only: continue
        im = make(s, words, hand, mm, ink, pap, p); T.append((s, im)); print('NOTE', s['id'], hand, ink, pap, im.shape[:2], repr(words[:40]), flush=True)
    big = [t for t in T if t[0]['hero']]; rest = [t for t in T if not t[0]['hero']]
    def sheet(G, name, hh, cols):
        C = []
        for i in range(0, len(G), cols):
            row = [cv2.resize((g[..., ::-1] * 255).astype(np.uint8), (int(g.shape[1] * hh / g.shape[0]), hh), interpolation=cv2.INTER_AREA) for _, g in G[i:i + cols]]; C.append(np.hstack([np.pad(q, ((8, 8), (8, 8), (0, 0)), constant_values=60) for q in row]))
        W = max(q.shape[1] for q in C); cv2.imwrite(os.path.join(H, name), np.vstack([np.pad(q, ((0, 0), (0, W - q.shape[1]), (0, 0)), constant_values=60) for q in C]), [cv2.IMWRITE_JPEG_QUALITY, 90])
    if big: sheet(big, 'letters_hero.jpg', 620, 4)
    if rest: sheet(rest, 'letters_rest.jpg', 300, 11)
    print('DONE', len(T))
