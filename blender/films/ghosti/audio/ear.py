"""where things happen in each recording: length, loudness, and the clearest onsets with their peak and how long they ring"""
import sys, os, glob, subprocess, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'foley')
def load(p, sr=48000):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, creationflags=0x08000000); return np.frombuffer(r.stdout, np.float32), sr
def ons(y, sr, n=14, gap=.12):
    w = int(.005 * sr); e = np.sqrt(np.add.reduceat(y[:len(y) // w * w] ** 2, np.arange(0, len(y) // w * w, w)) / w) + 1e-7; db = 20 * np.log10(e); base = np.convolve(db, np.ones(40) / 40, 'same'); up = db[2:] - db[:-2]; c = np.argsort(-(up + .25 * (db[2:] - np.median(db)))); out = []
    for i in c:
        if all(abs(i - j) * .005 > gap for j, *_ in out) and db[min(len(db) - 1, i + 3)] > np.percentile(db, 70):
            pk = db[i:i + 12].max(); k = i
            while k < len(db) - 1 and db[k] > pk - 24 and k - i < 400: k += 1
            out.append((i, pk, (k - i) * .005))
        if len(out) >= n: break
    return sorted((round(i * .005, 2), round(float(p), 0), round(r, 2)) for i, p, r in out)
if __name__ == '__main__':
    for n in sys.argv[1:]:
        for p in sorted(glob.glob(os.path.join(D, n, '*.ogg'))):
            y, sr = load(p); print(f'{n}/{os.path.basename(p)[:-4]} {len(y) / sr:.1f}s peak {20 * np.log10(np.abs(y).max() + 1e-9):.0f} rms {20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-9):.0f}', ' '.join(f'{a}({int(b)},{c})' for a, b, c in ons(y, sr)))
