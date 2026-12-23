"""feel.py: fingertips on real surfaces. A Relief is a height map of what my hand goes over, made once from the real set. When a shot is baked, the fingers that touch are bent, frame by frame and from where the
hand really is, until they rest on it: never through it, hanging free where nothing is within reach; then the pose is keyed again"""
import os
import numpy as np
import bpy
from mathutils import Matrix, Quaternion, Vector
from eidoblend.characters import robot_dof as dof
from eidoblend.characters._math import D2R, R2D, q_from_three, q_to_three
from eidoblend.characters.robot import hands as HA
from eidoblend.characters.robot.rig import key_robot

class Relief:
    """heights H[row, column] over a plane, its own frame: x along the columns, y along the rows, z out of it toward my hand; M: that frame in the world"""
    def __init__(s, H, x0, y0, step, M=None): s.H, s.x0, s.y0, s.s = np.asarray(H, np.float32), x0, y0, step; I = np.array((M or Matrix.Identity(4)).inverted()); s.R, s.t = I[:3, :3], I[:3, 3]
    def over(s, P):
        """how far each world point stands in front of what is there (minus: inside it); far out where there is nothing"""
        L = np.asarray(P) @ s.R.T + s.t; i = np.round((L[:, 0] - s.x0) / s.s).astype(int); j = np.round((L[:, 1] - s.y0) / s.s).astype(int); ok = (i >= 0) & (j >= 0) & (i < s.H.shape[1]) & (j < s.H.shape[0]); h = np.full(len(L), -9.0); h[ok] = s.H[j[ok], i[ok]]; return L[:, 2] - h
    def height(s, x, y): return float(s.H[int(round((y - s.y0) / s.s)), int(round((x - s.x0) / s.s))])
def shelf_relief():
    """the backs of the books in the row my finger goes along, with the OUT card and the upright; out of the plane = +x"""
    D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shelf_relief.npz')); X = D['X'][::-1]; return Relief(X, float(D['y0']), float(D['z1']) - (len(X) - 1) * float(D['s']), float(D['s']), Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))

def page_relief(M):
    """the open book lying at M, seen from above: its two pages with their curve, the covers' edge, the bench round it"""
    D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page_relief.npz')); return Relief(D['H'], float(D['x0']), float(D['y0']), float(D['s']), M)

def news_relief(M, back=False):
    """the newspaper held at M: its front page, or its last seen from behind"""
    D = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'news_relief.npz')); x0, y0, s = float(D['x0']), float(D['y0']), float(D['s'])
    return Relief(D['top'], x0, y0, s, M) if not back else Relief(-D['back'][:, ::-1], -(x0 + (D['back'].shape[1] - 1) * s), y0, s, M @ Matrix.Rotation(np.pi, 4, 'Y'))

class Hand:
    """one hand of a baked frame, its fingers free to be tried"""
    def __init__(s, a, side): a.fine = getattr(a, 'fine', {}); s.a, s.side = a, side; s.hm = a.fine[side] = a.fine.get(side) or HA.HandModel(a.rig, side, step=1); s.N0 = {k: Quaternion() for k in a.h.humanoid}      # (every point of its surface, not every third)
    def at(s, rec): s.p, s.W = s.a.rig.bone_world(rec, s.side + 'Hand'); return s
    def links(s, curls, only=None, real_thumb=True):
        """{link: its surface points in the world} for these finger angles"""
        N = dict(s.N0); HA.set_curls(s.hm, N, curls)
        if 'Thumb' in curls and real_thumb: N.update(HA.hand_preview(s.hm, N, curls['Thumb']))
        C = s.hm.chain_world(N, s.p, s.W); return {n: s.hm.link_points(n, *C[n]) for n in C if len(s.hm.pts.get(n, ())) and (only is None or n.startswith(tuple(s.side + f for f in only)))}
    def clear(s, curls, finger, relief): return min(float(relief.over(P).min()) for P in s.links({finger: curls}, (finger,)).values())
    def palm(s, relief): return float(relief.over(s.hm.link_points(s.side + 'Hand', s.p, s.W)).min())
def write(a, rec, side, curls):
    """these finger angles into a finished frame, the thumb with its rotor"""
    hm = a.hm[side]; N = rec['N']; HA.set_curls(hm, N, curls)
    if 'Thumb' not in curls: return
    H = a.rig.hands; st = H.side[side]; keep = (st['alpha'], st['beta'], st.get('dbg'), dict(H.rotor_out)); st['alpha'], st['beta'] = curls['Thumb'][0], curls['Thumb'][1]; p3 = {n: q_to_three(q) for n, q in N.items()}; dof.apply_hand_dof(H, p3)
    for k in HA.THUMB: N[side + k] = q_from_three(p3[side + k])
    if rec.get('rotors') and side in H.rotor_out: rec['rotors'][side] = q_from_three(H.rotor_out[side])
    st['alpha'], st['beta'], st['dbg'] = keep[:3]; H.rotor_out.clear(); H.rotor_out.update(keep[3])
def rekey(a, name):
    ad = a.h.arm.animation_data; old = ad.action if ad else None; key_robot(a.h, a.frames, name)
    if old is not None and old.users == 0: bpy.data.actions.remove(old)
def clean_cut(o, f):
    """what is somewhere else after a cut at frame f gets there while no shutter is open (the blur of the pictures before and after it is made from a quarter of a frame to either side)"""
    from bpy_extras import anim_utils; ad = o.animation_data; act = ad.action; cb = anim_utils.action_get_channelbag_for_slot(act, ad.action_slot)
    for c in cb.fcurves:
        a, b = c.evaluate(f - 1), c.evaluate(f)
        if abs(a - b) < 1e-7: continue
        for k in c.keyframe_points:
            if f - 1.5 < k.co.x < f + .5: k.interpolation = 'LINEAR'
        for x, v in ((f - .66, a), (f - .34, b)): k = c.keyframe_points.insert(x, v, options={'FAST'}); k.interpolation = 'LINEAR'
        c.update()
def bent(c, u, k=(1.0, .55, .35)): return tuple(x + u * D2R * q for x, q in zip(c, k))
def deepest(test, lo, hi, gap, step=1.5, n=9):
    """how far u may go up from lo (degrees) before test(u) falls under gap for the first time (what lies beyond that is behind something); lo if it is under it from the start"""
    if test(lo) < gap: return lo
    u = lo
    while u < hi:
        v = min(hi, u + step)
        if test(v) < gap: break
        u = v
    else: return hi
    a, b = u, v
    for _ in range(n):
        m = (a + b) / 2
        if test(m) >= gap: a = m
        else: b = m
    return a
def reach(test, lo, hi, gap, step=.75, n=12):
    """from lo upward to where test(u) first comes down to gap; if it never does, to where it comes nearest"""
    U = np.arange(lo, hi + step / 2, step); V = [test(lo)]
    if V[0] <= gap: return lo
    for i in range(1, len(U)):
        V.append(test(U[i]))
        if V[-1] <= gap: return deepest(test, U[i - 1], U[i], gap, step, n)
    i = int(np.argmin(V)); a, b = U[max(0, i - 1)], U[min(len(U) - 1, i + 1)]
    for _ in range(12):
        p, q = a + (b - a) / 3, b - (b - a) / 3
        if test(p) < test(q): b = q
        else: a = p
    return (a + b) / 2
def free(test, gap, most=48, step=1.0):
    """the smallest bend (either way) with which test(u) >= gap; 0 if all is well"""
    if test(0.0) >= gap: return 0.0
    for i in range(1, int(most / step) + 1):
        for u in (i * step, -i * step):
            if test(u) >= gap: return u
    return 0.0
def eased(top, up, down, cap):
    """the highest curve under `top` (one value a frame) that never rises faster than `up` nor falls faster than `down` a frame, and stays under cap; then rounded where it is free"""
    u = np.minimum(np.asarray(top, float), cap)
    for i in range(1, len(u)): u[i] = min(u[i], u[i - 1] + up)
    for i in range(len(u) - 2, -1, -1): u[i] = min(u[i], u[i + 1] + down)
    for _ in range(3): v = u.copy(); v[1:-1] = .25 * u[:-2] + .5 * u[1:-1] + .25 * u[2:]; u = np.minimum(v, np.minimum(top, cap))
    return u
