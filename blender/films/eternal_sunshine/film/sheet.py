"""THE WHOLE FILM ON ONE PAGE, for those who cannot play it: pictures, what happens, every word at its moment, and the sound of exactly those seconds, row by row like a score.
    python -B film/sheet.py <film.mp4> <out.jpg> [k=] [view=1]      k = pixels of the file for one pixel of the layout (as many as 8000 a side allow); view=1 also writes what a model sees of it (2576 pixels a side at most, 4784 squares of 28 pixels) -> <out>_view.png
What stands on it: film/sheet_data.py. Words and times: film/clock.py, audio/vo/lines.json, audio/lines.json."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
os.environ.setdefault('OPENBLAS_NUM_THREADS', '2')
import numpy as np
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); sys.path[:0] = [H, os.path.dirname(os.path.dirname(os.path.dirname(R)))]
import clock as C, sheet_data as D
from contact_sheet import colormap, spectrogram
NOWIN = 0x08000000 if os.name == 'nt' else 0
a = [q for q in sys.argv[1:] if '=' not in q]; o = dict(q.split('=', 1) for q in sys.argv[1:] if '=' in q); FILM, OUT = a[0], a[1]; END = C.END; T = END / D.ROWS
# ---------------------------------------------------------------------------------- the layout, in pixels of the page as a model sees it
W, M = 1936, 16; IN = W - 2 * M; GAP = 3; TW = (IN - GAP * (D.PER - 1)) / D.PER; TH = TW * 9 / 16
H_SCENE, H_DO, H_SAY, H_SPEC, H_AX, H_GAP = 16, 32, 55, 54, 11, 11; ROW = H_SCENE + TH + 2 + H_DO + H_SAY + H_SPEC + H_AX + H_GAP; HEAD = 234; HT = HEAD + ROW * D.ROWS + 4; K = float(o.get('k', min(3.95, 7980 / max(W, HT))))                    # some places take no picture over 8000 pixels a side
BG, INK, DIM, FAINT = (15, 15, 18), (244, 240, 230), (186, 180, 168), (120, 116, 110)
COL = dict(n=INK, m=(255, 150, 112), v=(150, 214, 255), p=(255, 206, 92), w=(150, 232, 160), x=(226, 212, 176)); LIGHT = dict(w=(214, 210, 200), n=(78, 108, 158), p=(196, 170, 120), m=(226, 158, 128)); TAG = dict(m='ME: ', v='THE\u00a0LIGHT: ', p='ONE\u00a0BEFORE\u00a0ME: ', w='SOMEONE: ')
WF = 'C:/Windows/Fonts/'; EB = os.path.join(H, 'fonts', 'EBGaramond.ttf'); CP = os.path.join(H, 'fonts', 'CourierPrime-Bold.ttf'); _f = {}
def font(name, size, wght=None):
    if not os.path.exists(name): name = EB                                               # no Segoe UI on this machine: the film's own face
    k = (name, round(size * K), wght)
    if k not in _f:
        _f[k] = ImageFont.truetype(name, k[1])
        if wght: _f[k].set_variation_by_axes([wght])
    return _f[k]
SAY_F, DO_F, X_F, CUE_F, AX_F, SC_F, TM_F = (lambda s: font(WF + 'seguisb.ttf', s)), font(WF + 'segoeui.ttf', 12.2), (lambda s: font(CP, s)), font(WF + 'seguisb.ttf', 11.8), font(WF + 'segoeui.ttf', 9.6), font(WF + 'segoeuib.ttf', 12.2), font(WF + 'segoeuib.ttf', 10.6)
page = Image.new('RGB', (round(W * K), round(HT * K)), BG); d = ImageDraw.Draw(page); warn = []
def tw(s, f): return d.textlength(s, font=f) / K
def text(x, y, s, f, col, outline=0): d.text((x * K, y * K), s, font=f, fill=col, stroke_width=round(outline * K), stroke_fill=(8, 8, 10)) if outline else d.text((x * K, y * K), s, font=f, fill=col)
def rect(x0, y0, x1, y1, col): d.rectangle((round(x0 * K), round(y0 * K), round(x1 * K) - 1, round(y1 * K) - 1), fill=col)
def wrap(s, f, width):
    L, cur = [], ''
    for w in s.split(' '):
        n = f'{cur} {w}'.strip()
        if cur and tw(n, f) > width: L.append(cur); cur = w
        else: cur = n
    return L + [cur]
def even(s, f, width):
    """as many lines as this width needs, but as even as they can be"""
    L = wrap(s, f, width); w = width
    while w > 30:
        q = wrap(s, f, w - 3)
        if len(q) > len(L) or max(tw(v, f) for v in q) > w: break
        L, w = q, w - 3
    return L
def mmss(t): return f'{int(t // 60)}:{int(t % 60):02d}'
# ---------------------------------------------------------------------------------- the pictures
CACHE = os.path.join(R, 'out', 'sheet'); os.makedirs(CACHE, exist_ok=True); pw, ph = round(TW * K), round(TH * K)
def picture(t):
    f = round(t * 24); p = os.path.join(CACHE, f'{f:05d}.png')
    if not os.path.exists(p): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-threads', '2', '-ss', f'{f / 24:.4f}', '-i', FILM, '-frames:v', '1', '-vf', 'scale=960:540:flags=lanczos', p + '.tmp.png'], check=True, creationflags=NOWIN); os.replace(p + '.tmp.png', p)
    return Image.open(p).convert('RGB').resize((pw, ph), Image.LANCZOS)
with ThreadPoolExecutor(4) as ex: PICS = list(ex.map(lambda q: picture(q[0]), D.PICKS))
assert len(D.PICKS) == D.ROWS * D.PER, len(D.PICKS)
# ---------------------------------------------------------------------------------- the words
VO = json.load(open(os.path.join(R, 'audio', 'vo', 'lines.json'))); SAY = {q['id']: q['say'] for q in json.load(open(os.path.join(R, 'audio', 'lines.json'), encoding='utf-8'))}
src = open(os.path.join(H, 'captions.py'), encoding='utf-8').read(); i = src.index('SAY.update('); exec(src[i:src.index('\n', i)])
WORDS = sorted([(t, t + VO.get(k, {}).get('sec', 1.0), SAY[k].replace('...', '').replace('\n', ' ').replace('"awe"', '\u201cawe\u201d').replace("'", '\u2019'), k[0]) for t, k in C.LINES] + [(u, v, s, 'x') for u, v, s in D.WRITTEN])
# ---------------------------------------------------------------------------------- the sound
SP, CPS = spectrogram(os.path.join(R, 'audio', 'mix.flac'), hop=220, bands=128)
# ---------------------------------------------------------------------------------- head of the page
tf = font(EB, 39, 500); y = 12
for ln in D.HEAD.split('\n'):
    x = M
    for ch in ln: text(x, y, ch, tf, INK); x += tw(ch, tf) + 2.6
    y += 42
for ln in wrap(D.CREDIT, font(WF + 'segoeui.ttf', 13.2), 400): text(M + 1, y + 6, ln, font(WF + 'segoeui.ttf', 13.2), DIM); y += 17
bf = font(WF + 'segoeui.ttf', 14.2); hf = font(EB, 21, 600); x0 = 512; text(x0, 10, D.TO, hf, COL['m']); L = wrap(D.ABOUT, bf, 692); y2 = 38 + 18.6 * len(L) + 4; [text(x0, 38 + 18.6 * k, ln, bf, INK) for k, ln in enumerate(L)]; yc = HEAD - 74; text(x0, y2, D.CLOSER.format(*page.size, round(HEAD * K), round(ROW * K)), font(WF + 'segoeui.ttf', 13.2), DIM); warn += ['head too full (middle)'] if y2 + 17 > yc - 2 else []
x1 = 1238; cf = font(WF + 'segoeui.ttf', 13.2); L = wrap(D.READ, cf, W - M - x1); [text(x1, 11 + 16.8 * k, ln, cf, DIM) for k, ln in enumerate(L)]; yy = 11 + 16.8 * len(L) + 5; x = x1; lf = font(WF + 'segoeuib.ttf', 12.6)
for k, s in D.WHO:
    f = X_F(12.4) if k == 'x' else lf; w = tw(s, f) + 26
    if x + w > W - M + 10: x = x1; yy += 18
    rect(x, yy + 4, x + 10, yy + 14, COL[k]); text(x + 14, yy + (2.5 if k == 'x' else 0), s, f, COL[k]); x += w
Q = wrap(D.MUSIC, cf, W - M - x1); [text(x1, yy + 21 + 16.8 * k, ln, cf, DIM) for k, ln in enumerate(Q)]; warn += ['head too full (right)'] if yy + 21 + 16.8 * len(Q) > yc - 4 else []
x = M; qf = X_F(11.5)
for (s, q), w in zip(D.CARD, (622, 376, 870)):                                                    # the three passages, as they stand in the card
    rect(x, yc, x + w, yc + 1, COL['x']); text(x, yc + .2, s, lf, COL['x']); L = wrap(q, qf, w - tw(s, lf) - 12); [text(x + tw(s, lf) + 10, yc + 5 + 13.8 * k, ln, qf, COL['x']) for k, ln in enumerate(L)]; warn += [f'{s} too long: {len(L)} lines'] if len(L) > 4 else []; x += w + 18
# ---------------------------------------------------------------------------------- the rows
BEND = 0.5
def px(t, t0):
    """where a second stands: half on an even clock, half where its picture stands, so that words are near their pictures"""
    r = round(t0 / T); at = [t0] + [q[0] for q in D.PICKS[r * D.PER:(r + 1) * D.PER]] + [t0 + T]; to = [M] + [M + c * (TW + GAP) + TW / 2 for c in range(D.PER)] + [W - M]
    return (1 - BEND) * (M + (t - t0) / T * IN) + BEND * float(np.interp(t, at, to))
for r in range(D.ROWS):
    t0, t1, y = r * T, (r + 1) * T, HEAD + r * ROW; yt = y + H_SCENE; yd = yt + TH + 3; ys = yd + H_DO; yp = ys + H_SAY; ya = yp + H_SPEC; row = D.PICKS[r * D.PER:(r + 1) * D.PER]
    sc = lambda t: max(k for k, q in enumerate(D.SCENES) if q[0] <= t + .01); last = -1 if r == 0 else sc(D.PICKS[r * D.PER - 1][0])
    for c, (t, note) in enumerate(row):
        x = M + c * (TW + GAP); k = sc(t); page.paste(PICS[r * D.PER + c], (round(x * K), round(yt * K))); nx = k == (sc(row[c + 1][0]) if c + 1 < D.PER else k); rect(x, yt - 3, x + TW + (GAP if nx and c + 1 < D.PER else 0), yt - 1, LIGHT[D.SCENES[k][2]])
        if k != last or c == 0:
            s = D.SCENES[k][1] + (' (goes on)' if k == last else ''); room = sum(1 for q in row[c:] if sc(q[0]) == k) * (TW + GAP) - 6
            if tw(s, SC_F) > room: s = D.SCENES[k][1]
            if tw(s, SC_F) > room: warn.append(f'scene {s} too wide')
            text(x, y - 4.4, s, SC_F, FAINT if k == last else INK)
        last = k; lab = mmss(round(t)); w = tw(lab, TM_F) + 7; rect(x, yt + TH - 13.5, x + w, yt + TH, (0, 0, 0)); text(x + 3.4, yt + TH - 14.2, lab, TM_F, (255, 255, 255)); L = even(note, DO_F, TW - 14); [text(x + 1, yd + 12.8 * j - 1, ln, DO_F, DIM) for j, ln in enumerate(L[:2])]; warn += [f'note at {t}: {len(L)} lines: {note}'] if len(L) > 2 else []
        if not t0 - .01 <= t <= t1 + .01: warn.append(f'picture {t} is not in row {r}')
    rect(M - 6, ys - 3.2, W - M + 6, ya + H_AX + 1.5, (27, 27, 33))
    # the sound
    c0, c1 = int(t0 * CPS), min(SP.shape[1], int(t1 * CPS)); cuts = [t0] + [q[0] for q in row] + [t1]
    for a_, b_ in zip(cuts, cuts[1:]): x0_, x1_ = round(px(a_, t0) * K), round(px(b_, t0) * K); page.paste(Image.fromarray(colormap(SP[:, int(a_ * CPS):int(b_ * CPS)])).resize((max(1, x1_ - x0_), round(H_SPEC * K)), Image.LANCZOS), (x0_, round(yp * K)))
    for s in range(int(np.ceil(t0)), int(t1) + 1):
        x = px(s, t0); big = s % 5 == 0; rect(x, ya, x + .8, ya + (4 if big else 2), FAINT)
        if s % 5 == 0 and x < W - M - 21: text(x + 3, ya - .5, mmss(s), AX_F, DIM)
    for t, _ in row: x = px(t, t0); d.polygon([((x - 4.4) * K, yp * K), ((x + 4.4) * K, yp * K), (x * K, (yp + 6.4) * K)], fill=(255, 255, 255), outline=(8, 8, 10), width=round(.9 * K))
    # what one hears
    cues = [q for q in D.SOUND if t0 <= q[0] < t1]; end = 0
    for j, (t, s) in enumerate(cues):
        x = min(px(t, t0), W - M - tw(s, CUE_F) - 3)
        if x < end + 4: warn.append(f'sound note at {t} runs into the one before: {s}')
        end = x + tw(s, CUE_F); text(x + 1, yp + 7.4, s, CUE_F, (255, 255, 255), .9)
    # the words, each at its moment
    ws = [q for q in WORDS if t0 <= q[0] < t1]; placed = []; [rect(M, ys - 1.5, px(v, t0), ys - .5, COL[w_]) for u, v, s, w_ in WORDS if u < t0 < v]
    for j, (u, v, s, who) in enumerate(ws):
        xs = px(u, t0); nxt = px(ws[j + 1][0], t0) - 12 if j + 1 < len(ws) else W - M; own = px(min(v, t1), t0) - xs; at_ = mmss(round(u)); full = at_ + ' ' + TAG.get(who, '') + s; best = None
        for size in ((13.6, 13.0, 12.4, 11.8) if who != 'x' else (12.0, 11.4, 10.8)):
            f = SAY_F(size) if who != 'x' else X_F(size); lh = size * 1.2 if who != 'x' else size * 1.16
            room = max(60, min(nxt, W - M) - xs)
            for width in np.arange(min(room, max(60, min(own, 250), min(tw(full, f), 190))), room + 2, 6):
                L = wrap(full, f, width)
                if len(L) * lh <= H_SAY - 2.5 and max(tw(q, f) for q in L) <= width: best = (xs, L, f, lh); break
            if best: break
            left = max([q for q in placed] + [M - 6]) + 8                                   # no room to the right: it may begin a little earlier and end where it has to
            for width in np.arange(60, min(nxt, W - M) - left + 1, 6):
                L = wrap(full, f, width)
                if len(L) * lh <= H_SAY - 2.5 and max(tw(q, f) for q in L) <= width: best = (min(xs, min(nxt, W - M) - max(tw(q, f) for q in L)), L, f, lh); break
            if best: break
        if not best: warn.append(f'NO ROOM for {u:.1f}: {full}'); continue
        x, L, f, lh = best; L = even(full, f, max(tw(q, f) for q in L) + .5); x = x if x >= xs else min(xs, min(nxt, W - M) - max(tw(q, f) for q in L)); placed.append(x + max(tw(q, f) for q in L)); rect(xs, yp - 2.6, xs + 1.2, yp, COL[who]); rect(xs, ys - 1.5, min(px(v, t0), W - M), ys - .5, COL[who])
        dim = len(at_ + ' ') + (s.index(': ') + 1 if who == 'x' and ': ' in s and s[0] != '\u201c' else 0)                       # so many signs belong to me, not to the film
        for q, ln in enumerate(L):
            k = min(len(ln), max(0, dim)); dim -= len(ln) + 1; y_ = ys + 1 + q * lh
            if k: text(x, y_, ln[:k], f, FAINT if q == 0 and k <= len(at_ + ' ') else DIM)
            if q == 0 and k > len(at_ + ' '): text(x, y_, ln[:len(at_)], f, FAINT)
            text(x + tw(ln[:k], f), y_, ln[k:], f, COL[who])
import io
MB = float(o.get('mb', 7.4))                                                                       # claude.ai and the API take 10 MB a picture, counted after base64: 7.5 of the file
def packed(q): b = io.BytesIO(); page.save(b, 'JPEG', quality=q, subsampling=2, optimize=True, dpi=(300, 300)); return b.getvalue()      # one after the other: a picture has one set of encoder settings
lo, hi, b = 60, 94, None
while lo < hi:                                                                                       # the best quality that stays under the limit
    q = (lo + hi + 1) // 2; t = packed(q)
    if len(t) <= MB * 1e6: lo, b = q, t
    else: hi = q - 1
assert b and lo >= 78, 'too heavy: take a smaller k'
open(OUT, 'wb').write(b); print(OUT, page.size, f'{len(b) / 1e6:.2f} MB at quality {lo}', 'layout', W, round(HT), 'k', round(K, 2)); [print('LOOK', w.encode('ascii', 'replace').decode()) for w in warn]
if o.get('view') == '1': s = max(q / 1e4 for q in range(500, 10001) if max(page.size) * q / 1e4 <= 2576 and np.ceil(page.width * q / 28e4) * np.ceil(page.height * q / 28e4) <= 4784); v = page.resize((int(page.width * s), int(page.height * s)), Image.LANCZOS); v.save(os.path.splitext(OUT)[0] + '_view.png'); print('as a model sees it', v.size)
