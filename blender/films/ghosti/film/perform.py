"""my performances, one function each: they direct an Actor and return what the props need"""
import json, math, os
import numpy as np
from mathutils import Matrix, Vector
from acting import at, on, hang, crown, HANDS, curl, _mj

class Along:
    """a value that depends on where the thing I work with is, not on the clock: at(f) -> fn(f)"""
    def __init__(s, fn): s.fn = fn
    def at(s, f, upto=None): return s.fn(f)
def _soft(a, b, x): t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
_U = np.linspace(0, 1, 401); _V = np.array([_soft(0, .30, u) * _soft(0, .24, 1 - u) for u in _U]); _W = np.concatenate([[0], np.cumsum((_V[1:] + _V[:-1]) / 2)]); _W /= _W[-1]
def planing(a, f0, strokes=5, V=None, bench_top=.86, board_t=.045, x0=-.74, x1=-.02, y=.50, cyc=48, first_push=6, push=26, stay=3):
    """planing along +X from the north side of the bench, face to the camera at -Y. A stroke a bar: 26 frames of push that gathers, runs even and
    runs out; a breath; then the plane is drawn back on its heel, the iron off the wood. Both hands are closed on the plane and ride it the whole
    time; hips, waist, feet and elbows are functions of where the plane is (three keys each, found by a search in which no joint of mine comes
    near a stop: plane_v.json), my body a little ahead of the tool. -> plane_M(f) -> Matrix, [(push start, push end)]"""
    z = bench_top + board_t; S = [(f0 + first_push + k * cyc, f0 + first_push + k * cyc + push) for k in range(strokes)]
    def xt(f):
        """(x along the board, how far the nose is lifted 0..1, how hard I push 0..1)"""
        if f <= S[0][0]: return x0, 0.0, 0.0
        for k, (s, e) in enumerate(S):
            n = S[k + 1][0] if k + 1 < len(S) else None
            if f <= e: u = (f - s) / (e - s); return x0 + (x1 - x0) * float(np.interp(u, _U, _W)), 0.0, float(np.interp(u, _U, _V))
            if n is None: return x1, 0.0, 0.0
            if f < n:
                u = max(0.0, (f - e - stay) / (n - e - stay)); l = (f - e - 1) / (n - e - 1); return x1 + (x0 - x1) * _mj(u), _soft(0, .22, l) * _soft(0, .20, 1 - l), 0.0
        return x1, 0.0, 0.0
    def M(f):
        x, lift, p = xt(f)
        return Matrix.Translation((x, y, z + .016 * lift)) @ Matrix.Rotation(math.radians(5.0), 4, 'Z') @ Matrix.Rotation(math.radians(-3.2 * lift), 4, 'Y')
    def three(k, u): A, B, C = (np.array(q, float) for q in k); return A * (1 - u) * (1 - 2 * u) + B * 4 * u * (1 - u) + C * u * (2 * u - 1)      # a parabola through the three keys
    where = lambda f: (xt(f + (2.0 if xt(f)[1] == 0 else 1.2))[0] - x0) / (x1 - x0)                                                                               # the hips lead the hands by two frames
    a.place(*V['root']); a.sure = ('left', 'right')
    def body(f, st):
        p = xt(f + 2.0)[2]; k = three(V['keys'], where(f)); st['hips'].update(x=k[0], y=k[1], z=k[2] - .006 * p, yaw=k[3], pitch=k[4], roll=0.0); st['spine'].update(pitch=k[5] + 1.0 * p, yaw=k[6], lean=k[7])
    a.extra[:] = [body]; a.keepout = [(-1.3, .7, .01, .69, bench_top), (-1.075, .475, y - .11, y + .11, z)]
    def back(f):                                                              # the back heel comes up as the weight goes forward: the foot turns over its ball
        (x, y_, yaw), h = V['back_foot'], V['heel'] * where(f); c, s = math.cos(math.radians(h)), math.sin(math.radians(h)); d = .11 * (1 - c) + .094 * s; q = math.radians(yaw)
        return dict(x=x + math.sin(q) * d, y=y_ - math.cos(q) * d, z=.094 * c + .11 * s - .094 - .06 * s, yaw=yaw, pitch=h)
    fx, fy, fyaw = V['front_foot']; a.feet['right'], a.feet['left'] = Along(back), Along(lambda f: dict(x=fx, y=fy, z=0.0, yaw=fyaw, pitch=0.0))
    for sd, m in (('left', 1), ('right', -1)):                                # right: three fingers through the handle, the first along its side, the thumb over the other; left: the palm on the knob, fingers round it
        g = V[sd]; a.handp[sd].v0 = on(M, g['pos'], palm=g['palm'], fingers=g['fingers']); a.curls[sd].v0 = {k: tuple(v) for k, v in g['curls'].items()}; a.swivel[sd] = Along(lambda f, k=V['elbows'][sd], m=m: m * float(three([[q] for q in k], where(f))[0]))
    a.look(f0 - 40, lambda f: M(f) @ Vector((.10, 0, .02)))
    a.petals.v0 = crown('thinking'); a.face.v0 = dict(relaxed=.12)
    return M, S
