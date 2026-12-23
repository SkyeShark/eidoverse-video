"""MY EYES NEVER TURN INSIDE OUT. A smile closes them from below, a blink from above, calm a little of both; keyed at once these add up to more than the eye is high, and the shape flips over into a black wedge.
right(objects) goes through the keyed weights of the eyes and their glints (not of the mouth) and mixes them the way lids work: an expression may close the eye as far as a clean line and no further,
and a blink leads from there to closed instead of coming on top"""
import numpy as np
SHUT = dict(happy=.85, relaxed=.42, sad=.24, angry=.28, surprised=-.39)      # how much of the eye's height each one takes (measured: eyes_fit.py); a clean line is .15 of it
def mix(w):
    """{key: values over the frames} -> the same, corrected"""
    n = len(next(iter(w.values()))); g = lambda k: np.asarray(w.get(k, np.zeros(n)), float); h = np.clip(g('happy'), 0, 1); rest = {k: np.clip(g(k), 0, 1) for k in SHUT if k != 'happy'}; close = sum(SHUT[k] * rest[k] for k in rest if SHUT[k] > 0); room = np.maximum(.85 - SHUT['happy'] * h + .39 * rest['surprised'], 0); s = np.where(close > room, room / np.maximum(close, 1e-6), 1.0)
    b = np.clip(g('blink'), 0, 1) * (1 - .5 * h ** 2); out = {k: np.asarray(v, float).copy() for k, v in w.items()}
    if 'happy' in out: out['happy'] = h * (1 - b)
    for k in rest:
        if k in out: out[k] = rest[k] * (s if SHUT[k] > 0 else 1.0) * (1 - b)
    if 'blink' in out: out['blink'] = b
    return out
def curves(o):
    from bpy_extras import anim_utils
    sk = o.data.shape_keys; ad = sk.animation_data if sk else None
    if ad is None or ad.action is None: return {}
    cb = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot) if hasattr(anim_utils, 'action_get_channelbag_for_slot') else None; fc = list(cb.fcurves) if cb else list(getattr(ad.action, 'fcurves', []))
    return {c.data_path.split('"')[1]: c for c in fc if c.data_path.startswith('key_blocks[') and c.data_path.endswith('.value')}
def right(objects, f0, f1, write=True):
    """-> {object: (frames, how far the outline moves in mm)}"""
    rep = {}; F = np.arange(int(f0) - 2, int(f1) + 3)
    for o in objects:
        if o.type != 'MESH' or not o.name.startswith(('face_eye', 'face_glint')): continue
        C = curves(o); C = {k: c for k, c in C.items() if k in SHUT or k == 'blink'}
        if not C: continue
        old = {k: np.array([c.evaluate(float(f)) for f in F]) for k, c in C.items()}; new = mix(old); kb = o.data.shape_keys.key_blocks; B = np.array([v.co[:] for v in kb[0].data]); d = np.zeros((len(F), len(B), 3))
        for k in C: d += (new[k] - old[k])[:, None, None] * (np.array([v.co[:] for v in kb[k].data]) - B)[None]
        rep[o.name] = (F, np.linalg.norm(d, axis=2).max(1) * 1000)
        if write:
            for k, c in C.items(): c.keyframe_points.clear(); c.keyframe_points.add(len(F)); c.keyframe_points.foreach_set('co', np.stack([F, new[k]], 1).astype(np.float32).ravel()); [setattr(p, 'interpolation', 'LINEAR') for p in c.keyframe_points]; c.update()
    return rep
