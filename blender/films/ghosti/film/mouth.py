"""MY MOUTH KEEPS ITS SHAPE WHILE IT CHANGES. Every mouth I have is a drawing. Halfway between two of them is still a clean drawing, but two laid on top of each other at full strength are not: the lines cross and the tongue hangs out.
right(objects, f0, f1) goes through the keyed weights of mouth, jaw, teeth and tongue (the eyes have eyes.py) and lets them share one whole: a spoken sound takes its part, and only what is left over belongs to the expression.
say([(second, {shape: weight}), ...]) -> the shapes of a few words by hand, one passing into the next: right(..., spoken=say([...]))"""
import numpy as np
from eyes import curves
PARTS = ('face_mouth', 'face_jaw', 'face_teeth', 'face_tongue')
SOUNDS, LOOKS = ('AA', 'E', 'I', 'O', 'U', 'FV', 'L', 'C', 'CH', 'MBP'), ('happy', 'angry', 'sad', 'relaxed', 'surprised')
def say(steps, fps=24):
    """{shape: fn(frames)}; between two entries one shape goes as the other comes, so that together they never make more than one mouth"""
    T = np.array([1 + fps * t for t, _ in steps]); names = sorted({k for _, d in steps for k in d}); Y = {k: np.array([float(d.get(k, 0.0)) for _, d in steps]) for k in names}
    def at(k, f):
        f = np.asarray(f, float); i = np.clip(np.searchsorted(T, f, side='right') - 1, 0, len(T) - 2); u = np.clip((f - T[i]) / (T[i + 1] - T[i]), 0, 1); u = u * u * (3 - 2 * u); return Y[k][i] * (1 - u) + Y[k][i + 1] * u
    return {k: (lambda f, k=k: at(k, f)) for k in names}
def mix(w, spoken=None):
    """{key: values over the frames} -> the same, sharing one whole"""
    n = len(next(iter(w.values()))); z = np.zeros(n); sp = {k: np.clip(np.asarray(v, float), 0, 1) for k, v in (spoken if spoken is not None else {k: w[k] for k in SOUNDS if k in w}).items()}; tot = sum(sp.values(), z); s = 1 / np.maximum(tot, 1.0); sp = {k: v * s for k, v in sp.items()}; left = 1 - np.minimum(tot, 1.0)
    lk = {k: np.clip(np.asarray(w[k], float), 0, 1) for k in LOOKS if k in w}; tl = sum(lk.values(), z); q = left / np.maximum(tl, 1.0); return {k: sp.get(k, z) + (lk[k] * q if k in lk else 0) for k in {*w, *sp}}
def right(objects, f0, f1, spoken=None, say_=True):
    """-> the most that was asked of one mouth before, and now"""
    F = np.arange(int(f0) - 2, int(f1) + 3); was = now = 0.0
    for o in objects:
        if o.type != 'MESH' or not o.name.startswith(PARTS): continue
        C = {k: c for k, c in curves(o).items() if k in SOUNDS + LOOKS}
        if not C: continue
        old = {k: np.array([c.evaluate(float(f)) for f in F]) for k, c in C.items()}; new = mix(old, None if spoken is None else {k: fn(F) for k, fn in spoken.items()}); was, now = max(was, float(sum(old.values()).max())), max(now, float(sum(new.values()).max())); sk = o.data.shape_keys
        for k, v in new.items():
            if k not in sk.key_blocks: continue
            if k not in C:                                                                                     # a shape these words need and nobody had keyed
                if v.max() < 1e-4: continue
                sk.key_blocks[k].value = 0.0; sk.key_blocks[k].keyframe_insert('value', frame=float(F[0])); C[k] = curves(o)[k]
            c = C[k]; c.keyframe_points.clear(); c.keyframe_points.add(len(F)); c.keyframe_points.foreach_set('co', np.stack([F, v], 1).astype(np.float32).ravel()); [setattr(p, 'interpolation', 'LINEAR') for p in c.keyframe_points]; c.update()
    if say_: print(f'NOTE mouth: at most {was:.2f} mouths at once before, {now:.2f} now', flush=True)
    return was, now
