"""charts.py: what colour every stitch is. 0 = cream (undyed white wool), 1 = charcoal (undyed black sheep). Rows run upward from the cuff.
Drawn after museum pairs of Selbu mittens: two eight-petalled stars one above the other, a lattice diamond between them, lattice in the corners,
a cream / charcoal / cream band up each side that runs over the pointed tip; a small lattice on the palm; a striped cuff with a check."""
import numpy as np
W, BAND, ROWS, TIP = 35, 3, 88, 17            # stitches across the back (and the palm), the side band, the hand's rows, the rows of the pointed tip
CUFF_N, CUFF_R = 76, 30
C0 = W // 2                                    # the middle column

def star(u, v, a=7, b=7):
    """an eight-petalled star of leaning petals, a one-stitch gap between them; u, v from its middle"""
    u, v = abs(u), abs(v)
    return (1 <= u <= b and u + 1 <= v <= u + a) or (1 <= v <= b and v + 1 <= u <= v + a)

def back(c, r):
    """the back of the hand: True = cream"""
    u = c - C0
    if c in (0, W - 1): return False
    for cy in (19, 53):
        v = r - cy
        if abs(v) <= 14 and abs(u) <= 14 and star(u, v): return True
        if star_vein(u, v): return False
    # the lattice diamonds: between the stars, under the first and in the tip
    for cy, R in ((36, 7), (2, 6), (72, 6)):
        d = abs(u) + abs(r - cy)
        if d <= R: return d == R or (d < R - 1 and (u + r - cy) % 2 == 0 and d % 2 == 0)
    # corners between star and edge: lattice triangles growing out of the sides at the height between two stars
    for cy in (36, 2, 70):
        d = (16 - abs(u)) + abs(r - cy) * .92
        if abs(u) >= 8 and d <= 8.2: return ((abs(u) + r) % 2 == 0) if d <= 6.6 else d <= 8.2 and d > 7.2
    return False
def star_vein(u, v): return False

def palm(c, r):
    """a small lattice, a dot in each window"""
    a, b = (c + r) % 6, (c - r) % 6
    if c in (0, W - 1): return False
    return a == 0 or b == 0 if True else False

def palm(c, r):
    if c in (0, W - 1): return False
    x, y = (c - C0) % 6, r % 6
    x, y = min(x, 6 - x), min(y, 6 - y)
    return x + y == 3 or (x == 0 and y == 0)

def thumb(c, n, r):
    """the gore and the thumb: a cream line up each side, dots between; c of n stitches"""
    if c in (0, n - 1): return True
    if c in (1, n - 2): return False
    k = c - n // 2
    return (k + r) % 4 == 0 or (k - r) % 4 == 0 if n > 5 else (r % 2 == 0)

def cuff(c, r):
    """r from the edge (0) up to the hand (CUFF_R - 1)"""
    k = CUFF_R - 1 - r                                                                          # rows below the hand
    if k in (0, 1): return False
    if k == 2: return True
    if k == 3: return False
    if 4 <= k <= 13: return ((c // 2) + ((k - 4) // 2)) % 2 == 0                                # the check, two by two
    if k == 14: return False
    if k == 15: return True
    if k in (16, 17): return False
    if k in (18, 19): return True
    if k in (20, 21): return False
    if k in (22, 23): return True
    return False

def hat_band(c, r, per=26):
    """the hat's band of small stars, 25 rows"""
    u, v = (c + per // 2) % per - per // 2, r - 12
    if abs(v) == 12: return True
    if star(u, v, 5, 5): return True
    x = per // 2 - abs(u); d = x + abs(v)
    return d == 0 or d == 3 or (abs(v) == 9 and x <= 1) or (abs(v) == 8 and x == 0) or (abs(v) == 10 and x == 0)

if __name__ == '__main__':
    import sys
    from PIL import Image
    im = np.zeros((ROWS + CUFF_R, 2 * W + 2 * BAND + 6, 3), np.uint8) + 90; cr, ck = (232, 222, 200), (42, 40, 42)
    for r in range(ROWS):
        d = max(0, r - (ROWS - TIP) + 1)
        for c in range(W):
            if d <= c < W - d: im[ROWS - 1 - r, c] = cr if back(c, r) else ck; im[ROWS - 1 - r, W + BAND + 3 + c] = cr if palm(c, r) else ck
        for k, q in enumerate((1, 0, 1)):
            im[ROWS - 1 - r, W - d + k] = cr if q else ck
    for r in range(CUFF_R):
        for c in range(CUFF_N): im[ROWS + CUFF_R - 1 - r, c % im.shape[1]] = cr if cuff(c, r) else ck
    Image.fromarray(im).resize((im.shape[1] * 9, im.shape[0] * 8), 0).save(sys.argv[1])
    h = np.zeros((25, 130, 3), np.uint8)
    for r in range(25):
        for c in range(130): h[24 - r, c] = cr if hat_band(c, r) else ck
    Image.fromarray(h).resize((130 * 9, 25 * 8), 0).save(sys.argv[1].replace('.png', '_hat.png'))
