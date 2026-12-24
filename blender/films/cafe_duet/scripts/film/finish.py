"""finish.py <folder of frames under film/> <out.mp4> [crf=15] [fps=24] [draft=1]: the finished film: every frame with its strings and words, a breath of film grain (a night sky in 8 bits shows steps without it), opening and closing, their song and the lake, H.264 + AAC.
Frames: film/<folder>/<shot>/f_#####.png|jpg. A missing frame stops it (draft=1: the nearest one of the same shot is held)"""
import glob, os, subprocess, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
from multiprocessing import Pool
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import score as S
from words import Words, smooth
A = [a for a in sys.argv[1:] if '=' not in a]; kv = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); SRC, OUT = A[:2]; FPS = int(kv.get('fps', 24)); STEP = 24 // FPS; W = None
def frames():
    have = {s: {int(os.path.basename(p)[2:7]): p for p in glob.glob(f'{HERE}/{SRC}/{s}/f_*')} for s, _, _ in S.SHOTS}; out, miss = [], []
    for f in range(1, S.fr(S.END), STEP):
        s = next(k for k, a, b in S.SHOTS if S.fr(a) <= f < S.fr(b)); h = have[s]
        if f not in h: miss.append((s, f))
        out.append((f, h.get(f) or (h[min(h, key=lambda q: abs(q - f))] if h and 'draft' in kv else None)))
    if miss: print('MISSING', len(miss), miss[:12], flush=True)
    if any(p is None for _, p in out): sys.exit('frames are missing: nothing written')
    return out
def one(q):
    global W
    f, p = q; t = (f - 1) / 24; P = np.asarray(Image.open(p).convert('RGB'), np.float32) / 255; W = W or Words(P.shape[1], P.shape[0], tracks=os.path.join(HERE, 'tracks'), test='test' in SRC); P = W.over(P, t) * (1 - smooth(78.95, 79.9, t))
    r = np.random.default_rng(f); g = r.normal(0, 1, P.shape[:2]).astype(np.float32)[..., None] + .35 * r.normal(0, 1, P.shape).astype(np.float32); P += g * (.0030 + .0035 * np.sqrt(np.clip(P.mean(2, keepdims=True), 0, 1))); return (np.clip(P, 0, 1) * 255 + .5).astype(np.uint8).tobytes()
if __name__ == '__main__':
    F = frames(); w, h = Image.open(F[0][1]).size; w2, h2 = w // 2 * 2, h // 2 * 2; os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True); snd = '/tmp/cafe_sound.wav'; subprocess.run(['bash', os.path.join(HERE, 'sound.sh'), snd, str(S.END)], check=True)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-i', snd, '-vf', f'crop={w2}:{h2}:0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-crf', kv.get('crf', '15'), '-preset', 'medium' if 'draft' in kv else 'slow', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-t', str(S.END), '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
    with Pool(int(kv.get('cores', 24))) as pool:
        for i, b in enumerate(pool.imap(one, F, chunksize=2)):
            ff.stdin.write(b)
            if i % 240 == 0: print('laid', i, 'of', len(F), flush=True)
    ff.stdin.close(); ff.wait(); print('FILM', OUT, os.path.getsize(OUT) // 1024, 'KB', flush=True)
