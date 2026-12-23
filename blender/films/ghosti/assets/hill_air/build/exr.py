"""System Python: OpenEXR without a library: writes half-float RGBA (ZIP), reads scan-line files (none / ZIPS / ZIP), single part, any channels."""
import struct, zlib, numpy as np
from concurrent.futures import ThreadPoolExecutor
def _attr(n, t, d): return n.encode() + b'\0' + t.encode() + b'\0' + struct.pack('<i', len(d)) + d
def _pack(raw):
    a = np.frombuffer(raw, np.uint8); b = np.concatenate([a[0::2], a[1::2]]).astype(np.int16); d = b.copy(); d[1:] = b[1:] - b[:-1] + 128 + 256; z = zlib.compress((d & 255).astype(np.uint8).tobytes(), 4); return z if len(z) < len(raw) else raw
def write(p, im):
    """im [row 0 = top, column, RGBA]"""
    h, w, _ = im.shape; x = np.ascontiguousarray(im[..., [3, 2, 1, 0]].astype('<f2')); ch = b''.join(n + b'\0' + struct.pack('<iB3xii', 1, 0, 1, 1) for n in (b'A', b'B', b'G', b'R')) + b'\0'; bx = struct.pack('<4i', 0, 0, w - 1, h - 1)
    hd = struct.pack('<ii', 20000630, 2) + _attr('channels', 'chlist', ch) + _attr('compression', 'compression', b'\x03') + _attr('dataWindow', 'box2i', bx) + _attr('displayWindow', 'box2i', bx) + _attr('lineOrder', 'lineOrder', b'\0') + _attr('pixelAspectRatio', 'float', struct.pack('<f', 1)) + _attr('screenWindowCenter', 'v2f', struct.pack('<ff', 0, 0)) + _attr('screenWindowWidth', 'float', struct.pack('<f', 1)) + b'\0'
    ys = list(range(0, h, 16))
    with ThreadPoolExecutor(4) as ex: bl = list(ex.map(lambda y: _pack(np.ascontiguousarray(x[y:y + 16].transpose(0, 2, 1)).tobytes()), ys))
    o = len(hd) + 8 * len(ys); off = []
    for b in bl: off.append(o); o += 8 + len(b)
    import os
    with open(p + '.part', 'wb') as f: f.write(hd); f.write(struct.pack('<%dQ' % len(off), *off)); [f.write(struct.pack('<ii', y, len(b)) + b) for y, b in zip(ys, bl)]
    os.replace(p + '.part', p)                                                                                # (a render never reads half a file)
def read(p):
    """-> {channel: [rows, columns]}"""
    D = open(p, 'rb').read(); o = 8; A = {}; assert struct.unpack('<i', D[:4])[0] == 20000630
    def s(o): e = D.index(b'\0', o); return D[o:e].decode(), e + 1
    while D[o]: n, o = s(o); t, o = s(o); l = struct.unpack('<i', D[o:o + 4])[0]; A[n] = (t, D[o + 4:o + 4 + l]); o += 4 + l
    o += 1; x0, y0, x1, y1 = struct.unpack('<4i', A['dataWindow'][1]); w, h = x1 - x0 + 1, y1 - y0 + 1; c = A['channels'][1]; q = 0; C = []
    while c[q]: e = c.index(b'\0', q); C.append((c[q:e].decode(), struct.unpack('<i', c[e + 1:e + 5])[0])); q = e + 17
    cp = A['compression'][1][0]; bh = {0: 1, 2: 1, 3: 16}[cp]; nb = (h + bh - 1) // bh; off = struct.unpack('<%dQ' % nb, D[o:o + 8 * nb]); sz = [2 if t == 1 else 4 for _, t in C]; out = {n: np.empty((h, w), '<f2' if t == 1 else '<f4' if t == 2 else '<u4') for n, t in C}; row = sum(sz) * w
    def one(a):
        y, l = struct.unpack('<ii', D[a:a + 8]); y -= y0; n = min(bh, h - y); r = D[a + 8:a + 8 + l]
        if cp and l != row * n: d = np.frombuffer(zlib.decompress(r), np.uint8).astype(np.int64); d[1:] -= 128; b = (np.cumsum(d) & 255).astype(np.uint8); k = (len(b) + 1) // 2; e = np.empty(len(b), np.uint8); e[0::2] = b[:k]; e[1::2] = b[k:]; r = e.tobytes()
        for j in range(n):
            q = j * row
            for (nm, t), z in zip(C, sz): out[nm][y + j] = np.frombuffer(r, out[nm].dtype, w, q); q += z * w
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, off))
    return out
if __name__ == '__main__':
    import os, time; T = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tmp', 't.exr'); a = np.random.RandomState(0).rand(1000, 2000, 4).astype(np.float32); a[..., 3] *= .1; t = time.time(); write(T, a); print('write %.2fs' % (time.time() - t), os.path.getsize(T) / 1e6, 'MB'); b = read(T); print({k: v.shape for k, v in b.items()}, max(np.abs(b[c] - a[..., i]).max() for i, c in enumerate('RGBA'))); print('last row, first pixels', a[-1, 0], a[-1, 1])
