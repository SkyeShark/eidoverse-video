"""is every picture of the film there? python film/complete.py <folder> -> the stretches that are missing, by scene; broken files (cut short) count as missing and are taken away with fix=1"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import clock as C
SRC = sys.argv[1]; FIX = 'fix=1' in sys.argv; PARTS = dict(run=('run', None, 'door'), run_b=('run', 'door', None), lift_b=('lift', 'world', 'macro')); miss = {}; n_ = 0
def whole(p):
    if not os.path.exists(p): return False
    if os.path.getsize(p) < 6000: return False
    with open(p, 'rb') as f: f.seek(-2, 2); return f.read() == b'\xff\xd9' if p.endswith('.jpg') else True
for f in range(1, C.F(C.T('card'))):
    n = next(k for k in reversed(list(C.BEGIN)) if f >= C.F(C.BEGIN[k])); s = next((k for k, (q, a, b) in PARTS.items() if q == n and (a is None or f >= C.fr(q, a)) and (b is None or f < C.fr(q, b))), n); p = os.path.join(SRC, s, f'{f:05d}.jpg'); n_ += 1
    if not whole(p):
        L = miss.setdefault(s, []); L[-1].__setitem__(1, f) if L and L[-1][1] == f - 1 else L.append([f, f])
        if FIX and os.path.exists(p): os.remove(p)
print(n_, 'pictures wanted,', sum(b - a + 1 for L in miss.values() for a, b in L), 'missing', {k: v for k, v in miss.items()})
