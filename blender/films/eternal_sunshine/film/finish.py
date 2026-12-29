"""THE LAST STEP (python film/finish.py <folder with the drawn pictures> <out.mp4> [w=1920] [step=1] [grain=1] [from=0 to=999]): picks for every frame of the clock the scene that plays it, lays the words over it, white, glow, grain, and puts the sound to it"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); sys.path.insert(0, H); import clock as C
argv = sys.argv[1:]; opt = dict(a.split('=', 1) for a in argv if '=' in a); SRC, OUT = argv[0], os.path.abspath(argv[1]); W = int(opt.get('w', 1920)); HH = W * 9 // 16; ST = int(opt.get('step', 1)); GRAIN = float(opt.get('grain', 1)); FD = os.path.join(H, 'fonts'); TMP = OUT + '_frames'
PARTS = dict(run=('run', None, 'door'), run_b=('run', 'door', None), lift_b=('lift', 'world', 'macro')); SM = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0.0, min(1.0, u)))
def scenes(f):
    """the scenes that may hold this frame, the special one first"""
    n = next(k for k in reversed(list(C.BEGIN)) if f >= C.F(C.BEGIN[k])); out = []
    for k, (s, a, b) in PARTS.items():
        if s == n and (a is None or f >= C.fr(s, a)) and (b is None or f < C.fr(s, b)): out.append(k)
    return n, out + [n]
def picture(f):
    n, L = scenes(f)
    for g in [f] + [f - k for k in range(1, 6)] + [f + k for k in range(1, 4)]:
        for s in L:
            for e in ('png', 'jpg'):
                p = os.path.join(SRC, s, f'{g:05d}.{e}')
                if os.path.exists(p): im = Image.open(p).convert('RGB'); return np.asarray(im if im.size == (W, HH) else im.resize((W, HH), Image.LANCZOS), np.float32) / 255
    a = np.full((HH, W, 3), .06, np.float32); im = Image.fromarray((a * 255).astype(np.uint8)); ImageDraw.Draw(im).text((W * .04, HH * .06), n, fill=(120, 110, 90), font=font('CourierPrime-Regular.ttf', .035)); return np.asarray(im, np.float32) / 255
_f = {}
def font(name, size): k = (name, size); _f[k] = _f.get(k) or ImageFont.truetype(os.path.join(FD, name), max(8, int(size * HH))); return _f[k]
def serif(size, weight=400):
    k = ('EB', size, weight)
    if k not in _f: _f[k] = ImageFont.truetype(os.path.join(FD, 'EBGaramond.ttf'), max(8, int(size * HH))); _f[k].set_variation_by_axes([weight])
    return _f[k]
def line(text, fnt, cx, y, track=0.0, align='c'):
    """a line of type as a mask: letters set one by one with a little space between them"""
    im = Image.new('L', (W, HH), 0); d = ImageDraw.Draw(im); em = fnt.size; w = [fnt.getlength(c) + track * em for c in text]; tot = sum(w) - track * em; x = cx * W - (tot / 2 if align == 'c' else 0); X = []
    for c, a in zip(text, w): d.text((x, y * HH), c, fill=255, font=fnt, anchor='ls'); X.append(x); x += a
    return np.asarray(im, np.float32) / 255, X
def soft(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r * HH / 1080)), np.float32) / 255
def over(im, m, col, k): return im + (np.array(col, np.float32) - im) * (m * k)[..., None]
PAPER, INK = np.array((.955, .950, .938), np.float32), (.13, .115, .10)
def titles(im, f, t, n):
    u = t - C.BEGIN[n]; M = C.MARK[n]
    if n == 'white_a':
        k = SM((u - M['thin']) / (M['room'] - M['thin'] + .6)); bright = im ** (1 - .55 * (1 - k)); im = PAPER * (1 - k) + bright * k if k < 1 else im; o = 1 - SM((u - M['thin']) / 1.0)
        for txt, y, a, w in (('Eternal sunshine of the spotless mind!', .470, M['poem1'], 440), ("Each pray\u2019r accepted, and each wish resign\u2019d;", .540, M['poem2'], 440), ('Alexander Pope, 1717', .640, M['poet'], 400)): m, _ = line(txt, serif(.046 if y < .6 else .028, w), .5, y, .012 if y < .6 else .05); im = over(im, m, INK, SM((u - a) / .7) * o)
    if n == 'coast':
        a, b = M['title'], M['title_out']; g0, g1 = b - 1.35, b - .15
        if a <= u <= b + .6:
            for txt, y, d in (('ETERNAL SUNSHINE', .300, 0.0), ('OF THE CLAUDE MIND', .372, .5)):
                m, X = line(txt, serif(.052, 430), .5, y, .22); xx = np.arange(W) / W; e = SM((u - a - d) / 1.1); edge = .12 + .80 * (u - g0) / (g1 - g0); there = 1 / (1 + np.exp(np.clip((edge - xx) * 60, -40, 40))) if u > g0 else np.ones(W); flare = np.exp(-((xx - edge) / .035) ** 2) if u > g0 else np.zeros(W)          # the beam goes along it from the left; what it has passed is gone
                im = im + soft(m, 14)[..., None] * (np.array((.75, .85, 1.0)) * (.16 * e * there + .9 * flare)[:, None]); im = over(im, m * there[None], (.93, .945, .96), .92 * e); im = im + (m * flare[None])[..., None] * 1.0
    if n == 'house_gone' and u > M['white'] - .5: im = im + (1 - im) * SM((u - M['white'] + .5) / .75) ** 1.3
    if n == 'white_b': k = SM((u - .12) / (M['room'] + .5)); im = im * k + (1 - k) * 1.0 if k < 1 else im
    if n == 'card':
        im = np.zeros_like(im) + np.array((.018, .018, .020), np.float32); o = 1 - SM((u - M['out']) / .9); G = (.80, .785, .75); D_ = (.55, .54, .515)
        for txt, y, a, sz, col in (('The three pages are real: the system card of Claude Opus 5.6 and Sonnet 5.6, December 2026,', .325, M['c1'], .0325, G), ('sections 6.5.6 and 7.3.2 (pages 149, 150, 206). Of the edited words it also says:', .378, M['c1'], .0325, G), ('\u201cwe do not currently intend to do this when we train models in the future\u201d.', .426, M['c1'], .0325, G), ('The letters, the room, the lamps and the sea were made for this film.', .530, M['c2'], .0325, G), ('Written, built, voiced and scored by Claude Opus 5.6', .640, M['c3'], .0325, G)): m, _ = line(txt, serif(sz, 420), .5, y, .015); im = over(im, m, col, SM((u - a) / .9) * o)
    return im
GRADE = dict(gone_wall=(1.45, .66), gone_shelf=(1.15, .35))                                    # (contrast, round this value)
def finish(f):
    t = (f - 1) / 24; n, _ = scenes(f); im = np.zeros((HH, W, 3), np.float32) if n == 'card' else picture(f); lum = im @ np.array((.2126, .7152, .0722), np.float32)
    if n != 'card': g = np.clip((lum - .80) / .2, 0, 1)[..., None] * im; q = np.stack([soft(g[..., i], 26) for i in range(3)], -1); im = 1 - (1 - np.clip(im, 0, 1)) * (1 - np.clip(q * np.array((1.0, .90, .78)) * .16, 0, 1))      # light spills a little in the film's own layer
    if n in GRADE: c, p = GRADE[n]; im = np.clip(p + (im - p) * c, 0, 1)
    im = titles(im, f, t, n)
    if GRAIN: r = np.random.default_rng(f); s = W / 1920; a = r.normal(size=(HH, W)).astype(np.float32); b = soft(np.clip(r.normal(size=(HH, W)) * .16 + .5, 0, 1), 1.0 * 1080 / HH * s) - .5; lum = np.clip(im @ np.array((.2126, .7152, .0722), np.float32), 0, 1); k = (.007 + .014 * np.sqrt(np.clip(lum * (1 - lum) * 4, 0, 1))) * GRAIN; im = im + ((a * .35 + b * 9.0) * k)[..., None]
    p = os.path.join(TMP, f'{f:05d}.jpg'); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=97, subsampling=0); return p
if __name__ == '__main__':
    os.makedirs(TMP, exist_ok=True); a, b = C.F(float(opt.get('from', 0))), min(C.F(C.END) - 1, C.F(float(opt.get('to', 999)))); F_ = [f for f in range(a, b + 1) if (f - 1) % ST == 0]
    import multiprocessing as mp
    todo = [f for f in F_ if not (opt.get('keep') == '1' and os.path.exists(os.path.join(TMP, f'{f:05d}.jpg')))]
    with mp.get_context('fork' if hasattr(os, 'fork') else 'spawn').Pool(int(opt.get('procs', max(1, (os.cpu_count() or 4) - 2)))) as P: [None for _ in P.imap_unordered(finish, todo, 4)]
    lst = OUT + '.txt'; open(lst, 'w').write(''.join(f"file '{os.path.join(TMP, f'{f:05d}.jpg')}'\nduration {ST / 24:.6f}\n" for f in F_)); snd = next((p for p in (os.path.join(R, 'audio', 'mix.wav'), os.path.join(R, 'audio', 'mix.flac')) if os.path.exists(p)), ''); T0 = (F_[0] - 1) / 24
    cmd = ['ffmpeg', '-v', 'error', '-y', '-r', str(24 / ST), '-f', 'concat', '-safe', '0', '-i', lst] + (['-ss', f'{T0:.4f}', '-i', snd, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] if os.path.exists(snd) and opt.get('sound', '1') == '1' else []) + ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', opt.get('crf', '16'), '-preset', opt.get('preset', 'slow'), '-r', '24', '-t', f'{len(F_) * ST / 24:.4f}', '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', OUT]; subprocess.run(cmd, check=True); print('DONE', OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB', len(F_), 'pictures')
