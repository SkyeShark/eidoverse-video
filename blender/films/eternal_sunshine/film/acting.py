"""acting.py: directing my robot body by intention, in Blender.

    a = Actor(me, rig)                         # me = load_vrm('claude_robot'), rig = RobotRig(me)
    a.place(x, y, yaw_deg)                     # where I stand (yaw 0 faces -Y, + turns to my left)
    a.hips.to(40, dict(z=-.05, x=.03), 14)     # a move LANDS on its frame after `dur` frames, minimum-jerk by default
    a.spine.to(40, dict(pitch=18), 14)
    a.look(52, (x, y, z)); a.look(80, 'camera')
    a.hand('right', 60, at((x, y, z), palm=(0, 0, -1), fingers=(0, -1, 0)), 16, arc=(0, 0, .05))
    a.hand('right', 90, on(obj_matrix_fn, local_pos, palm, fingers), 12)      # rides a moving thing
    a.fingers('right', 58, 'grip', 8)
    a.step('left', 30, (x, y), yaw, dur=11)    # a foot lifts, swings and lands on frame 30
    a.petals.to(20, crown('listening'), 10); a.face.to(24, dict(happy=.6), 6); a.blink(33)
    rep = a.bake(1, 240)                       # solves every frame through the body's real joints and keys it

Everything is a Track: values that land on frames. Hands and feet are always solved to places in the world, so contact is
kept whatever the torso does. The eyes jump first, the head follows like a mass on a spring, the petals trail the head.
bake() reports the largest miss of each hand and foot (mm), so a pose my hardware can't take is known, not guessed.
"""
import math
import os
import random

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

from eidoblend.characters import robot_dof as dof
from eidoblend.characters._math import D2R, R2D, q_from_three, quat_from_euler
from eidoblend.characters.performance import key_face_track
from eidoblend.characters.robot import hands as HA
from eidoblend.characters.robot.rig import face_track, key_robot

SIDES = ('left', 'right')
UP = Vector((0, 0, 1))


# ------------------------------------------------------------------------------------------------------------- easing
def _mj(u): return u * u * u * (10 - 15 * u + 6 * u * u)
EASE = {'mj': _mj, 'lin': lambda u: u, 'io': lambda u: u * u * (3 - 2 * u), 'in': lambda u: u * u, 'drop': lambda u: u ** 2.6,
        'out': lambda u: 1 - (1 - u) ** 2, 'snap': lambda u: 1 - (1 - u) ** 3,
        'over': lambda u: 1 + 2.3 * (u - 1) ** 3 + 1.3 * (u - 1) ** 2,                       # a little past, and back
        'ant': lambda u: _mj(u) - .10 * math.sin(math.pi * min(1, u * 2.4)) * (u < 1 / 2.4)}  # a little away first


def mix(a, b, u):
    if isinstance(a, dict) or isinstance(b, dict):
        a, b = a or {}, b or {}
        return {k: mix(a.get(k, 0.0), b.get(k, 0.0), u) for k in set(a) | set(b)}
    if isinstance(a, Quaternion):
        return a.slerp(b, u)
    if isinstance(a, Vector):
        return a.lerp(b, u)
    if isinstance(a, (list, tuple)):
        return [mix(x, y, u) for x, y in zip(a, b)]
    return a + (b - a) * u


class Track:
    """values that LAND on frames; a dict value changes only the keys it names"""

    def __init__(self, v0, blend=mix):
        self.v0, self.keys, self.blend = v0, [], blend

    def to(self, f, v, dur=8, ease='mj', arc=None):
        self.keys.append((float(f) - max(float(dur), 1e-3), float(f), v, EASE[ease], arc))
        self.keys.sort(key=lambda k: k[0])
        return self

    def at(self, f, upto=None):
        """the value at frame f: the last move that has begun, blended out of whatever the earlier moves are doing"""
        ks = self.keys if upto is None else self.keys[:upto]
        for i in range(len(ks) - 1, -1, -1):
            s, e, v, ez, arc = ks[i]
            if f <= s:
                continue
            part = isinstance(v, dict)
            if f >= e and not part:
                return v
            before = self.at(f, i)
            if part:
                before = before or {}
                if f >= e:
                    return {**before, **v}
                u = ez((f - s) / (e - s))
                return {**before, **{k: self.blend(before.get(k, 0.0), x, u) for k, x in v.items()}}
            u = ez((f - s) / (e - s))
            out = self.blend(before, v, u)
            if arc is not None:
                bump = Vector(arc) * math.sin(math.pi * u)
                out = out + bump if isinstance(out, Vector) else out.bulged(bump)
            return out
        return self.v0


# ------------------------------------------------------------------------------------------------------- places for a hand
class Place:
    """where a palm is: its centre, the way the palm faces, the way the fingers point (all world, at a frame)"""

    def __init__(self, pos, palm, fingers, frame=None, wrist=False):
        self.pos, self.palm, self.fingers, self.frame, self.wrist = Vector(pos), Vector(palm).normalized(), Vector(fingers).normalized(), frame, wrist

    def world(self, f, actor, rec):
        if self.frame is None:
            return self.pos.copy(), self.palm.copy(), self.fingers.copy()
        M = actor._frame_matrix(self.frame, f, rec)
        R = M.to_quaternion()
        return M @ self.pos, R @ self.palm, R @ self.fingers


def at(pos, palm=(0, 0, -1), fingers=(0, -1, 0)):
    return Place(pos, palm, fingers)


def like(P, frame):
    """the same hold riding something else"""
    q = Place(P.pos, P.palm, P.fingers, frame, P.wrist); q.tip = getattr(P, 'tip', None); return q


def tip_of(P):
    """the point of my hand (in the hand's own frame) that has to be exactly where it was asked, whatever way my wrist can turn there -> (point, weight) or None"""
    if isinstance(P, _Blend):
        A, B = tip_of(P.a), tip_of(P.b)
        if A and B and (A[0] - B[0]).length < .004: return B[0], A[1] * (1 - P.u) + B[1] * P.u
        return (B[0], B[1] * P.u ** 3) if B and (P.u > .5 or not A) else (A[0], A[1] * (1 - P.u) ** 3) if A else None
    t = getattr(P, 'tip', None); return (t, 1.0) if t is not None else None


def on(frame, pos, palm=(0, 0, -1), fingers=(0, -1, 0)):
    """rides `frame`: 'chest', 'hips', 'head', 'root', or a function f -> world Matrix (a moving prop)"""
    return Place(pos, palm, fingers, frame)


class _Blend:
    """two places blended in the world (each may ride something of its own)"""

    def __init__(self, a, b, u, off=None):
        self.a, self.b, self.u, self.off = a, b, u, off

    def bulged(self, v):
        return _Blend(self.a, self.b, self.u, v)


def _place_mix(a, b, u):
    return _Blend(a, b, u)


# rest places: hands hanging by the thighs, in the chest's frame (Blender axes, my left +X, forward -Y, up +Z)
def hang(side):
    m = 1 if side == 'left' else -1
    return on('root', (m * .245, -.045, .80), palm=(-m * .92, .28, 0), fingers=(m * .05, -.16, -1))


# -------------------------------------------------------------------------------------------------------------- fingers
def _c(m, p, d): return (m * D2R, p * D2R, d * D2R)
def curl(i, m=None, r=None, l=None, thumb=(10, 12, 10, 10)):
    m = m or i; r = r or m; l = l or r
    return {'Index': _c(*i), 'Middle': _c(*m), 'Ring': _c(*r), 'Little': _c(*l), 'Thumb': tuple(x * D2R for x in thumb)}


HANDS = {
    'relax': curl((14, 20, 10), (18, 24, 12), (22, 28, 14), (24, 30, 16), (14, 12, 10, 12)),
    'open': curl((3, 4, 2), thumb=(4, 4, 4, 4)),
    'flat': curl((1, 2, 1), thumb=(2, 2, 2, 2)),
    'soft': curl((22, 30, 16), (26, 34, 18), (30, 36, 20), (30, 36, 20), (22, 14, 16, 16)),
    'grip': curl((58, 66, 34), (62, 70, 36), (64, 70, 36), (62, 66, 36), (44, 30, 30, 30)),
    'fist': curl((84, 90, 58), (84, 90, 58), (84, 90, 58), (44, 47, 58), (28, 18, 38, 44)),
    'point': curl((2, 3, 2), (80, 88, 56), (82, 90, 58), (44, 47, 58), (28, 18, 38, 44)),
    'cup': curl((40, 38, 20), (42, 40, 22), (44, 42, 22), (44, 42, 22), (40, 22, 14, 14)),
    'pinch': curl((46, 44, 22), (30, 34, 18), (26, 30, 16), (24, 28, 14), (46, 26, 18, 14)),
}


# ------------------------------------------------------------------------------------------------------------- the crown
def crown(state, **over):
    """twelve folds (deg: 0 flat in the face's plane, 35 rest, 97 folded back like a hat) from a named state"""
    six = dof.CROWN_STATES[state] if isinstance(state, str) else [float(state)] * 6
    p = [float(six[i] if i < 6 else six[11 - i]) for i in range(12)]
    for k, v in over.items():
        p[int(k[1:])] = v
    return dict(enumerate(p))                                 # a dict, so a move may name only some petals


# -------------------------------------------------------------------------------------------------------------- the actor
def tune(params, build, frames, rounds=3, verbose=True, pull=9.0):
    """params: {name: (start, step, lo, hi)}; build(values) -> a directed Actor. Coordinate search for the values that let my
    body do what is asked on `frames`; a small pull keeps each value near where I first put it"""
    v = {k: p[0] for k, p in params.items()}

    def cost(v):
        t, w = build(v).strain(frames)
        return t + pull * sum(((v[k] - params[k][0]) / params[k][1]) ** 2 for k in v), w
    best, w = cost(v)
    first = best
    scale = 1.0
    for _ in range(rounds):
        for k, (x0, st, lo, hi) in params.items():
            for d in (1, -1):
                while True:
                    t = dict(v)
                    t[k] = max(lo, min(hi, v[k] + d * st * scale))
                    if t[k] == v[k]:
                        break
                    c, w2 = cost(t)
                    if c < best - .5:
                        best, v, w = c, t, w2
                    else:
                        break
        scale *= .5
    if verbose:
        print('[acting] tuned', round(first), '->', round(best), {k: round(x, 3) for k, x in v.items()}, flush=True)
        print('[acting] left over', {k: x for k, x in w.items() if (x[0] > 6 or x[1] > 12 if isinstance(x, tuple) else x > 6)}, flush=True)
    return v


class Actor:
    def __init__(self, h, rig, seed=5):
        self.h, self.rig, self.H = h, rig, rig.body.H
        self.hm = {s: HA.HandModel(rig, s) for s in SIDES}
        self.rootp = Track(dict(x=0.0, y=0.0, z=0.0, yaw=0.0))
        self.hips = Track(dict(x=0.0, y=0.0, z=0.0, yaw=0.0, pitch=0.0, roll=0.0))       # m and deg, in my own frame (y + forward)
        self.spine = Track(dict(pitch=0.0, yaw=0.0, lean=0.0))                              # deg: + forward, + to my left, + leaning to my left
        self.headadd = Track(dict(yaw=0.0, pitch=0.0, roll=0.0))                             # on top of the gaze: + left, + down, + tilt to my left
        self.gaze = Track(None, blend=lambda a, b, u: b)
        self.handp = {s: Track(hang(s), blend=_place_mix) for s in SIDES}
        self.swivel = {s: Track(0.0) for s in SIDES}
        self.curls = {s: Track(HANDS['relax'], blend=lambda a, b, u: tuple(x + (y - x) * u for x, y in zip(a, b))) for s in SIDES}      # finger by finger
        self.feet = {}
        self.petals = Track(crown('neutral'))
        self.face = Track({})
        self.eyes = Track(dict(left=0.0, down=0.0))                                          # deg on top of the gaze
        self.breath = Track(1.0)
        self.crown_life = Track(1.0)
        self.blinks, self.camera, self.visemes = [], None, None
        self.extra = []                                                                       # fn(f, state dict) hooks
        self.rng = random.Random(seed)
        self._head = None
        self.mirror = False; self.calm = True; self._plan = self._notes = None; self._bridge = {s: {} for s in SIDES}
        self.keep_clear, self.may_touch = True, ()                      # my arms go round my own body; sides listed here may press into it
        self.sure = ()                                                   # sides whose elbow stands exactly where `swivel` says (found by a search beforehand): no looking round it
        self.keepout = []
        self.floors = []                                                                      # (x0, x1, y0, y1, z): table tops my hands can't pass through

    # ---- directing
    def place(self, x, y, yaw=0.0, z=0.0, width=.115, toe=7.0):
        self.rootp.v0 = dict(x=x, y=y, z=z, yaw=yaw)
        R = Matrix.Rotation(yaw * D2R, 3, 'Z')
        for s in SIDES:
            m = 1 if s == 'left' else -1
            p = R @ Vector((m * width, 0.0, 0.0))
            self.feet[s] = Track(dict(x=x + p.x, y=y + p.y, z=z, yaw=yaw + m * toe, pitch=0.0))
        return self

    def look(self, f, target):
        """from frame f on, look at a point, an object, a function f -> point, or 'camera'; None: straight ahead"""
        self.gaze.to(f, (target,), dur=1e-3)
        return self

    def hand(self, side, f, place, dur=10, ease='mj', arc=None):
        self.handp[side].to(f, place, dur, ease, arc)
        return self

    def fingers(self, side, f, shape, dur=6, ease='mj'):
        self.curls[side].to(f, HANDS[shape] if isinstance(shape, str) else shape, dur, ease)
        return self

    def step(self, side, f, xy, yaw, dur=11, lift=.055, z=None):
        z0 = self.feet[side].at(f - dur)['z']
        z1 = z0 if z is None else z
        self.feet[side].to(f, dict(x=xy[0], y=xy[1], yaw=yaw), dur, 'mj')
        top = max(z0, z1) + lift
        self.feet[side].to(f - dur * .52, dict(z=top, pitch=16.0), dur * .48, 'mj')
        self.feet[side].to(f, dict(z=z1, pitch=0.0), dur * .5, 'mj')
        return self

    def blink(self, *frames):
        self.blinks += list(frames)
        return self

    def auto_blinks(self, f0, f1, every=(52, 120)):
        f = f0 + self.rng.uniform(20, 60)
        while f < f1:
            self.blinks.append(f)
            if self.rng.random() < .16:
                self.blinks.append(f + 7)
            f += self.rng.uniform(*every)
        return self

    # ---- frames things ride
    def _frame_matrix(self, name, f, rec):
        if callable(name):
            return name(f)
        if name == 'root':
            r = self.rootp.at(f)
            hp = self.hips.at(f)
            return Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z') @ Matrix.Translation((hp['x'], -hp['y'], hp['z'] * .8))
        b = {'chest': 'upperChest', 'hips': 'hips', 'head': 'head'}[name]
        p, W = self.rig.bone_world(rec, b)
        return Matrix.Translation(p) @ W.to_matrix().to_4x4()

    def _turn(self, side, palm, fingers):
        d, k, n = HA.hand_frame(self.hm[side])
        d2 = fingers.normalized()
        n2 = (palm - d2 * palm.dot(d2)).normalized()
        k2 = n2.cross(d2) if d.cross(k).dot(n) > 0 else d2.cross(n2)
        # rebuild k so that the triad has the rest triad's handedness
        if (Matrix((d, k, n)).determinant() > 0) != (Matrix((d2, k2, n2)).determinant() > 0):
            k2 = -k2
        R = Matrix((d2, k2, n2)).transposed() @ Matrix((d, k, n)).transposed().inverted()
        return R.to_quaternion()

    def _eval_place(self, side, P, f, rec):
        """-> (palm centre, hand turn) world"""
        if isinstance(P, _Blend):
            pa, qa = self._eval_place(side, P.a, f, rec)
            pb, qb = self._eval_place(side, P.b, f, rec)
            p = pa.lerp(pb, P.u)
            return (p + P.off if P.off is not None else p), qa.slerp(qb, P.u)
        p, n, d = P.world(f, self, rec)
        q = self._turn(side, n, d)
        return p, q

    def _gaze_point(self, f):
        g = self.gaze.at(f)
        if g is None:
            return None
        t = g[0] if isinstance(g, tuple) and len(g) == 1 else g
        if t is None:
            return None
        if t == 'camera' if isinstance(t, str) else False:
            t = self.camera
        if callable(t):
            t = t(f)
        if hasattr(t, 'matrix_world'):
            t = t.matrix_world.translation
        return Vector(t)

    # ---- the arm, through the hardware, round the furniture
    def _shape(self):
        """my trunk, hips and thighs as stacks of rounded slices in their own bones' frames, measured off my real surface"""
        if getattr(self, '_sh', None) is None:
            h = self.h; H = self.rig.body.H; names = ('hips', 'spine', 'chest', 'upperChest', 'leftUpperLeg', 'rightUpperLeg'); want = {h.humanoid[n]: n for n in names if n in h.humanoid}; pts = {}; inv = h.arm.matrix_world.inverted()
            for o in h.meshes:
                idx = {g.index: g.name for g in o.vertex_groups}; Mo = inv @ o.matrix_world
                for v in o.data.vertices:
                    if not v.groups: continue
                    g = idx.get(max(v.groups, key=lambda g: g.weight).group, ''); n = want.get(g) or ('hips' if 'Hip' in g and ('Swing' in g or 'Pitch' in g) else None)
                    if n: pts.setdefault(n, []).append(tuple(Mo @ v.co))
                    if n == 'hips' and 'HipSwing' in g: pts.setdefault(('left' if g.startswith('left') else 'right') + 'UpperLeg', []).append(tuple(Mo @ v.co))
            self._sh = {}
            for n, P in pts.items():
                A = np.array(P) - np.array(H[n]); k = 14; z0, z1 = A[:, 2].min(), A[:, 2].max(); dz = (z1 - z0) / k; i = np.clip(((A[:, 2] - z0) / dz).astype(int), 0, k - 1); T = np.zeros((k, 4))
                for q in range(k):
                    B = A[(i >= q - 1) & (i <= q + 1)] if (i == q).sum() < 8 else A[i == q]
                    if len(B): x0, x1 = np.percentile(B[:, 0], (.2, 99.8)); y0, y1 = np.percentile(B[:, 1], (.2, 99.8)); T[q] = ((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2)
                self._sh[n] = (z0, dz, T)
        return self._sh

    def _trunk(self, rec):
        """those slices where they are now: [(place, turn, slices)]"""
        out = []
        for n, (z0, dz, T) in self._shape().items():
            p, W = self.rig.bone_world(rec, n); out.append((np.array(p), np.array(W.to_matrix()), z0, dz, T))
        return out

    def _into(self, trunk, P, rad):
        """how deep each point (with a thickness) sits inside my own body, and the way out"""
        P = np.asarray(P, float); rad = np.broadcast_to(np.asarray(rad, float), (len(P),)); best = np.zeros(len(P)); push = np.zeros((len(P), 3))
        for p, R, z0, dz, T in trunk:
            L = (P - p) @ R; i = np.floor((L[:, 2] - z0) / dz).astype(int); ok = (i >= 0) & (i < len(T)); i = np.clip(i, 0, len(T) - 1); x, y = L[:, 0] - T[i, 0], L[:, 1] - T[i, 1]; a, b = T[i, 2] + rad, T[i, 3] + rad
            r = (np.abs(x / a) ** 3 + np.abs(y / b) ** 3) ** (1 / 3); rho = np.hypot(x, y); d = np.where(r > 1e-4, rho * (1 / np.maximum(r, 1e-4) - 1), np.minimum(a, b)); d = np.where(ok & (r < 1), np.minimum(d, np.minimum(a, b)), 0.0); k = d > best
            if k.any(): g = np.stack([x / a ** 2, y / b ** 2, np.zeros(len(x))], 1); g /= np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]; best[k] = d[k]; push[k] = (g @ R.T)[k]
        return best, push

    def _free(self, side, rec, wrist, turn, curls, trunk):
        """my hand never inside my own body: the way the wrist has to move for that (zero when all is well)"""
        hm = self.hm[side]; N = {k: Quaternion() for k in self.h.humanoid}; HA.set_curls(hm, N, curls); C = hm.chain_world(N, wrist, turn); P = [hm.link_points(side + 'Hand', wrist, turn)] + [hm.link_points(n, *C[n])[::2] for n in C]; P = np.concatenate([q for q in P if len(q)]); d, g = self._into(trunk, P, .001); k = int(np.argmax(d))
        return Vector(g[k]) * float(d[k]) if d[k] > .001 else None

    def plane_gap(self, side, f, x0, curls, fingers=('Index', 'Middle', 'Ring', 'Little')):
        """how far each finger stays on its own side of the upright plane x = x0 (minus: how far it has gone through)"""
        rec = self.frames[f - self.frames[0]['f']]; hm = self.hm[side]; p, W = self.rig.bone_world(rec, side + 'Hand'); m = 1 if side == 'left' else -1; N = {k: Quaternion() for k in self.h.humanoid}; HA.set_curls(hm, N, curls)
        if 'Thumb' in curls: N.update(HA.hand_preview(hm, N, curls['Thumb']))
        C = hm.chain_world(N, p, W); return {fn: min(float((m * (hm.link_points(n, *C[n])[:, 0] - x0)).min()) for n in C if n.startswith(side + fn) and len(hm.pts.get(n, ()))) for fn in fingers}

    def part_hands(self, f, x0, curls, gap=.0006):
        """{side: curls} with every finger opened just as far as it takes to stay on its own side of x = x0 (after a bake)"""
        out = {}
        for s in SIDES:
            c = dict(curls[s])
            for fn in ('Index', 'Middle', 'Ring', 'Little', 'Thumb'):
                for k in range(0, 21):
                    u = 1 - .045 * k; t = tuple(x * u for x in curls[s][fn])
                    if self.plane_gap(s, f, x0, {fn: t}, (fn,))[fn] >= gap: break
                c[fn] = t
            out[s] = c
        return out

    def tip_to_plane(self, side, f, x0, curls, fn, gap=.0004, reach=45):
        """the curl nearest the one I wanted with which this finger's TIP (not a knuckle) just touches the plane"""
        rec = self.frames[f - self.frames[0]['f']]; hm = self.hm[side]; p, W = self.rig.bone_world(rec, side + 'Hand'); m = 1 if side == 'left' else -1; b = curls[fn]; best = None
        def gaps(c):
            N = {k: Quaternion() for k in self.h.humanoid}; HA.set_curls(hm, N, {fn: c})
            if fn == 'Thumb': N.update(HA.hand_preview(hm, N, c))
            C = hm.chain_world(N, p, W); return {n[len(side + fn):]: float((m * (hm.link_points(n, *C[n])[:, 0] - x0)).min()) for n in C if n.startswith(side + fn) and len(hm.pts.get(n, ()))}
        R = range(-reach, reach + 1, 5); trials = [(b[0] + u * D2R, b[1] + v * D2R, b[2] + .5 * v * D2R) for u in R for v in R] if fn != 'Thumb' else [(b[0] + t * D2R, b[1] + u * D2R, b[2] + v * D2R, b[3] + v * D2R) for t in range(-20, 41, 10) for u in range(-20, 61, 10) for v in range(-10, 61, 10)]
        for c in trials:
            if min(c) < -.30: continue
            g = gaps(c); tip = g.get('Distal', 9); rest = min([v for k, v in g.items() if k != 'Distal'] or [9]); q = min(tip, rest); cost = 5000 * abs(tip - gap) + (4000 * -q if q < 0 else 0) + (6 if rest < tip else 0) + .06 * sum(abs(x - y) for x, y in zip(c, b)) * R2D
            if best is None or cost < best[0]: best = (cost, c, tip)
        c = best[1]; st = 4.0
        for _ in range(4):                                             # and finer
            for k in range(len(c)):
                for d in (st, -st):
                    t = list(c); t[k] += d * D2R; g = gaps(tuple(t)); tip = g.get('Distal', 9); rest = min([v for q_, v in g.items() if q_ != 'Distal'] or [9]); q = min(tip, rest); cost = 5000 * abs(tip - gap) + (4000 * -q if q < 0 else 0) + (6 if rest < tip else 0) + .06 * sum(abs(x - y) for x, y in zip(t, b)) * R2D
                    if cost < best[0]: best = (cost, tuple(t), tip); c = best[1]
            st *= .5
        return best[1], best[2]

    def touch_plane(self, side, f, x0, curls, gap=.0003, fingers=('Index', 'Middle', 'Ring', 'Little', 'Thumb')):
        """curls whose every finger just touches the upright plane x = x0 (my two hands mirror each other there), from where my hand really is at frame f after a bake"""
        rec = self.frames[f - self.frames[0]['f']]; hm = self.hm[side]; p, W = self.rig.bone_world(rec, side + 'Hand'); m = 1 if side == 'left' else -1; out = dict(curls)
        def low(c, fn):
            N = {k: Quaternion() for k in self.h.humanoid}; HA.set_curls(hm, N, {fn: c})
            if fn == 'Thumb': N.update(HA.hand_preview(hm, N, c))
            C = hm.chain_world(N, p, W); return min(float((m * (hm.link_points(n, *C[n])[:, 0] - x0)).min()) for n in C if n.startswith(side + fn) and len(hm.pts.get(n, ())))
        for fn in fingers:
            b = out[fn]; bend = (lambda u: (b[0] + u, b[1] + .5 * u, b[2] + .3 * u)) if fn != 'Thumb' else (lambda u: (b[0], b[1] + u, b[2] + .6 * u, b[3] + .5 * u)); us = [k * D2R for k in range(-40, 61, 2)]; v = [low(bend(u), fn) for u in us]
            k0 = min(range(len(us)), key=lambda k: abs(us[k])); ok = [k for k in range(len(us)) if v[k] >= gap]
            if not ok: continue
            # the bend nearest to the one I wanted at which the finger is just clear, and touching if it can
            best = min(ok, key=lambda k: 900 * max(0.0, v[k] - gap) + .25 * abs(k - k0)); lo, hi = us[best], None
            for d in (1, -1):
                if 0 <= best + d < len(us) and v[best + d] < gap: hi = us[best + d]
            if hi is not None:
                for _ in range(12):
                    mid = (lo + hi) / 2
                    if low(bend(mid), fn) >= gap: lo = mid
                    else: hi = mid
            out[fn] = bend(lo)
        return out

    def _reach(self, rec, side, wrist, turn, sw, dt, last=None, span=40, step=8, turn_w=1.2):
        """hands.reach_through_hardware with two more wishes: the elbow and the forearm stay out of the boxes in self.keepout
        (x0, x1, y0, y1, top), and the elbow doesn't jump from one frame to the next"""
        rig, best = self.rig, None
        n = int(span / step); trunk = self._trunk(rec) if self.keep_clear else None
        for k in range(-n, n + 1):
            psi = sw + k * step * D2R
            probe = {'N': dict(rec['N']), 'off': rec['off'], 'M': rec['M']}
            r = HA.reach(rig, probe, side, wrist, turn, swivel=psi)
            Np = HA.arm_preview(rig, probe['N'], side, dt)
            rp = {'N': Np, 'off': rec['off'], 'M': rec['M']}
            p, W = rig.bone_world(rp, side + 'Hand')
            mm, dg = 1000 * (p - wrist).length, 2 * math.acos(min(1.0, abs(W.dot(turn)))) * R2D
            c = mm + turn_w * dg + .2 * abs(k) * step + (.9 * abs(psi - last) * R2D if last is not None else 0.0)
            if self.keepout:
                e, _w = rig.bone_world(rp, side + 'LowerArm')
                for q, rad in ((e, .062), (e.lerp(p, .33), .055), (e.lerp(p, .66), .045)):
                    for x0, x1, y0, y1, top in self.keepout:
                        if x0 - rad < q.x < x1 + rad and y0 - rad < q.y < y1 + rad and q.z < top + rad:
                            c += 3.0 * 1000 * min(top + rad - q.z, .12)
            if trunk is not None:                                      # and out of my own chest, hips and thighs
                e, _w = rig.bone_world(rp, side + 'LowerArm'); u, _w = rig.bone_world(rp, side + 'UpperArm')
                d, _g = self._into(trunk, [e, e.lerp(p, .33), e.lerp(p, .66), p, u.lerp(e, .72), u.lerp(e, .9)], (.046, .044, .038, .030, .036, .042)); c += 2600 * float(d[:4].sum()) + 1400 * float(d[4:].sum())
            if best is None or c < best[0]:
                best = (c, psi, probe['N'], mm, dg)
        rec['N'].update(best[2])
        return dict(swivel=best[1], miss_mm=best[3], miss_deg=best[4], cost=best[0])

    def true_tip(self, rec, side, wrist, turn, tp, rr, dt, span=0):
        """my wrist may not be able to turn as asked: then the fingertip still goes exactly where it should, and the hand stands as it can. -> the reach, how far the tip is off (mm)"""
        loc, w = tp; see = lambda: self.rig.bone_world({'N': HA.arm_preview(self.rig, rec['N'], side, dt), 'off': rec['off'], 'M': rec['M']}, side + 'Hand'); goal = None; wr = wrist.copy(); best = None
        for _ in range(9):
            p, W = see(); tip = p + W @ loc
            if goal is None: goal = tip.lerp(wrist + turn @ loc, w)
            e = goal - tip
            if best is None or e.length < best[0]: best = (e.length, {k: q.copy() for k, q in rec['N'].items() if k.startswith(side)}, dict(rr))
            if e.length < .0003 or _ == 8: break
            wr = wr + e * min(1.0, .06 / e.length); rr = self._reach(rec, side, wr, turn, rr['swivel'], dt, span=0)
        rec['N'].update(best[1]); return best[2], best[0] * 1000

    # ---- hands on surfaces
    def _top(self, P):
        """how far each point (n, 3) is above the floor it hangs over (inf where there is none)"""
        out = np.full(len(P), np.inf)
        for x0, x1, y0, y1, z in self.floors:
            k = (P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 1] > y0) & (P[:, 1] < y1) & (P[:, 2] > z - .09)
            out[k] = np.minimum(out[k], P[k, 2] - z)
        return out

    def _lift(self, side, wrist, turn, curls=None):
        """how far the wrist has to rise so that nothing of the hand is under a table top: every finger as it is meant to lie, or held straight, whichever clears more (a fist round a handle is a fist, not five long fingers)"""
        if not self.floors:
            return 0.0
        hm = self.hm[side]; c = float(self._top(hm.link_points(side + 'Hand', wrist, turn)).min())
        if c < .10:
            def low(cu, th):
                N = {k: Quaternion() for k in self.h.humanoid}; HA.set_curls(hm, N, cu); N.update(HA.hand_preview(hm, N, th)); C = hm.chain_world(N, wrist, turn); out = {}
                for f in HA.FINGERS + ('Thumb',):                     # (my thumb stands 24 mm proud of the palm at its flattest)
                    for k in (HA.LINKS if f != 'Thumb' else ('Metacarpal', 'Proximal', 'Distal')):
                        n = side + f + k
                        if n in C: out[f] = min(out.get(f, 9.0), float(self._top(hm.link_points(n, *C[n])).min()))
                return out
            TH = (30 * D2R, 0.0, 0.0, 0.0); A = low({**{f: (-14 * D2R, 0.0, 0.0) for f in HA.FINGERS}, 'Thumb': TH}, TH)
            if curls is not None: B = low(dict(curls), curls.get('Thumb', TH)); A = {f: max(v, B.get(f, -9.0)) for f, v in A.items()}
            c = min([c, *A.values()])
        return max(0.0, .0006 - c) if c < .0006 else 0.0

    def _lie(self, side, rec, curls, dt=1 / 24):
        """a finger that would go into a table opens, joint by joint, until it lies on it"""
        if not self.floors:
            return curls
        hm, rig = self.hm[side], self.rig
        p, W = rig.bone_world({'N': HA.arm_preview(rig, rec['N'], side, dt), 'off': rec['off'], 'M': rec['M']}, side + 'Hand')
        out = dict(curls)

        def low(f):
            N = dict(rec['N']); HA.set_curls(hm, N, {f: out[f]})
            if f == 'Thumb': N.update(HA.hand_preview(hm, N, out[f]))
            C = hm.chain_world(N, p, W)
            nm = [side + f + k for k in (HA.LINKS if f != 'Thumb' else ('Metacarpal', 'Proximal', 'Distal'))]
            return min(float(self._top(hm.link_points(n, *C[n])).min()) for n in nm if n in C)
        down = float((W @ HA.hand_frame(hm)[2]).z) < -.72; pc = p + W @ hm.palm_centre; near = down and float(self._top(np.array([pc])).min()) < .046
        for f in list(out):
            c = low(f)
            if c >= 0:
                if near and .0015 < c < .05:                        # a resting hand settles: each finger comes down until it touches
                    a0 = out[f]
                    for k in range(1, 27):
                        u = k * 1.6 * D2R; prev = out[f]
                        out[f] = (a0[0] + u, a0[1] + .75 * u, a0[2] + .35 * u) if f != 'Thumb' else (a0[0], a0[1] + u, a0[2] + .4 * u, a0[3] + .4 * u)
                        if low(f) < .0004:
                            out[f] = prev
                            break
                continue
            base = out[f]
            if f == 'Thumb':
                best = None
                for al in sorted({base[0], 0.0, 15 * D2R, 30 * D2R, 45 * D2R}):
                    for cu in (1.0, .5, 0.0):
                        out[f] = (al, base[1] * cu, base[2] * cu, base[3] * cu); q = min(0.0, low(f) + .0004); cost = -3000 * q + abs(al - base[0]) + .5 * (1 - cu)
                        if best is None or cost < best[0]: best = (cost, out[f])
                out[f] = best[1]
                continue
            lo = [hm.pins[f + k]['range'][0] for k in HA.LINKS if f + k in hm.pins]
            done = False
            for k in range(1, 25):                                  # first the middle and tip joints ease, then the knuckle lifts
                u = k / 24; a, b, d = base; v = min(1.0, u * 1.6)
                out[f] = (a * (1 - u) + max(lo[0], -20 * D2R) * u, b * (1 - v), d * (1 - v))
                if low(f) >= -.0004:
                    done = True
                    break
        return out

    # ---- the solve
    def bake(self, f0, f1, name='perf', key=True, pre=24, verbose=True):
        """the performance, twice: the first time finds every correction my arms need (which way the elbow, how far off a surface,
        how the fingers lie), then those are smoothed over time, and the second time I move with them: nothing twitches"""
        if not self.calm: self._plan = None; return self._bake_once(f0, f1, name, key, pre, verbose)
        C_ = sorted({int(c) for c in getattr(self, 'cuts', ()) if f0 < c <= f1})
        if C_ and not getattr(self, '_part', False):                          # a cut: nothing of one picture runs over into the next, no smoothing, no spring, no way from pose to pose
            self._part = True; fr, rep = [], {}
            for a_, b_ in zip([f0] + C_, [c - 1 for c in C_] + [f1]): r = self.bake(a_, b_, name, False, pre, verbose); fr += self.frames; rep[(a_, b_)] = r
            self._part = False; self.frames = fr; r = dict(parts=rep)
            if key: r['action'] = key_robot(self.h, self.frames, name); key_face_track(self.h, face_track(self.frames))
            return r
        self._plan, self._notes = None, {s: {} for s in SIDES}; self._bake_once(f0, f1, name, False, pre, False); N = self._notes; plan = {}
        g = lambda A, sig: (lambda K: np.stack([np.convolve(np.pad(A[:, i], len(K) // 2, 'edge'), K, 'valid') for i in range(A.shape[1])], 1))((lambda t: np.exp(-t ** 2 / (2 * sig ** 2)) / np.exp(-t ** 2 / (2 * sig ** 2)).sum())(np.arange(-int(3 * sig + 1), int(3 * sig + 1) + 1)))
        for s in SIDES:
            F = sorted(N[s])
            if not F: continue
            psi = np.unwrap(np.array([[N[s][f][0]] for f in F]), axis=0); soft_ = g(psi, 3.0); psi = np.array([psi[i] if self.is_sure(s, f) else soft_[i] for i, f in enumerate(F)]); D = np.array([tuple(N[s][f][1]) for f in F]); m = np.linalg.norm(D, axis=1); w = np.array([max(range(max(0, i - 2), min(len(F), i + 3)), key=lambda k: m[k]) for i in range(len(F))]); D = g(D[w], 2.0)
            names = sorted(N[s][F[0]][2]); C = g(np.array([[x for n in names for x in N[s][f][2][n]] for f in F]), 1.0); L = [len(N[s][F[0]][2][n]) for n in names]; plan[s] = {}
            for i, f in enumerate(F):
                c, k = {}, 0
                for n, l in zip(names, L): c[n] = tuple(float(x) for x in C[i, k:k + l]); k += l
                plan[s][f] = (float(psi[i, 0]), Vector(D[i]), c)
        self._plan = plan; self._bridge = {s: {} for s in SIDES}
        for turn_ in range(3):                                                # is there a frame where no arm of mine could do what was asked, and it flipped over? then my joints go straight from the last good pose to the next
            r = self._bake_once(f0, f1, name, False, pre, False); found = self._flips(f0) if turn_ < 2 else {}
            if not found: break
            for s, segs in found.items():
                for a, b in segs:
                    A, B = self.frames[a - f0]['N'], self.frames[b - f0]['N']; arm = [n for n in (s + 'Shoulder', s + 'UpperArm', s + 'LowerArm', s + 'Hand') if n in A and n in B]
                    seq = {}
                    for f in range(max(f0, a - 9), min(f1, b + 9) + 1):
                        if f <= a or f >= b: seq[f] = {n: self.frames[f - f0]['N'][n].copy() for n in arm}
                        else: u = (f - a) / (b - a); u = u * u * (3 - 2 * u); seq[f] = {n: A[n].slerp(B[n] if A[n].dot(B[n]) >= 0 else -B[n], u) for n in arm}
                    for f in range(max(f0, a - 6), min(f1, b + 6) + 1):                        # and softly in and out of it
                        o_ = {}
                        for n in arm:
                            ref = seq[f][n]; q_ = Quaternion((0, 0, 0, 0))
                            for g_ in range(f - 5, f + 6):
                                if g_ in seq: r_ = seq[g_][n]; w_ = math.exp(-((g_ - f) / 2.1) ** 2 / 2) * (1 if r_.dot(ref) >= 0 else -1); q_ = Quaternion((q_.w + r_.w * w_, q_.x + r_.x * w_, q_.y + r_.y * w_, q_.z + r_.z * w_))
                            o_[n] = q_.normalized()
                        self._bridge[s][f] = o_
            if verbose: print('[acting] straight from pose to pose:', {s: segs for s, segs in found.items()}, flush=True)
        if key: r['action'] = key_robot(self.h, self.frames, name); key_face_track(self.h, face_track(self.frames))
        if verbose: print('[acting]', name, {k: v for k, v in r.items() if k != 'action'}, flush=True)
        self._plan = None; self._bridge = {s: {} for s in SIDES}; return r

    def is_sure(self, side, f):
        """self.sure: sides, or (side, first, last)"""
        return any(q == side or (isinstance(q, (tuple, list)) and q[0] == side and q[1] <= f <= q[2]) for q in self.sure)

    def _flips(self, f0):
        """{side: [(last good frame, next good frame)]} where what my hand did leaps away from what was asked"""
        out = {}; F = {r['f']: r for r in self.frames}; fs = sorted(F)
        for s in SIDES:
            if s == 'right' and self.mirror: continue
            prev, J, far = None, [], {}
            for f in fs:
                if f not in self._ask[s] or f in self._bridge[s]: prev = None; continue
                p, W = self.rig.bone_world(F[f], s + 'Hand'); ap, aW = self._ask[s][f]; e = p - ap; q = aW.inverted() @ W
                far[f] = e.length; lw = self.rig.bone_world(F[f], s + 'LowerArm')[1]
                if prev is not None and os.environ.get('FLIPS'): w1, w2, w3 = 2 * math.degrees(math.acos(min(1.0, abs(lw.dot(prev[2]))))), (e - prev[0]).length * 1000, 2 * math.degrees(math.acos(min(1.0, abs(q.dot(prev[1]))))); (w1 > 38 or w2 > 60 or w3 > 30) and print('NOTE flip', s, f, 'forearm turns', round(w1), 'off jumps mm', round(w2), 'hand turn jumps', round(w3), 'off now mm', round(e.length * 1000), flush=True)
                if prev is not None and 2 * math.degrees(math.acos(min(1.0, abs(lw.dot(prev[2]))))) > 38: J.append(f)      # the forearm spinning round itself with an almost straight elbow
                if prev is not None and ((e - prev[0]).length > .060 or 2 * math.degrees(math.acos(min(1.0, abs(q.dot(prev[1]))))) > 30): J.append(f)
                prev = (e, q, lw)
            segs = []; J = sorted(set(J))
            for f in J:
                if segs and f - segs[-1][1] <= 9: segs[-1][1] = f
                else: segs.append([f - 1, f])
            good = []
            for a, b in segs:
                a, b = max(fs[0], a - 2), min(fs[-1], b + 2)
                for _ in range(5):                                     # both ends must be poses that really are where they should be
                    if far.get(a, 1) > .022 and a > fs[0]: a -= 1
                    if far.get(b, 1) > .022 and b < fs[-1]: b += 1
                d = max(2 * math.degrees(math.acos(min(1.0, abs(F[a]['N'][s + k].dot(F[b]['N'][s + k]))))) for k in ('UpperArm', 'LowerArm', 'Hand') if s + k in F[a]['N']); need = min(30, int(d / 9) + 3)
                while b - a < need and (a > fs[0] or b < fs[-1]): a, b = max(fs[0], a - 1), min(fs[-1], b + 1)
                if good and a <= good[-1][1]: good[-1] = (good[-1][0], b)
                else: good.append((a, b))
            if good: out[s] = good
        return out

    def _bake_once(self, f0, f1, name='perf', key=True, pre=24, verbose=True):
        rig, h = self.rig, self.h; self._ask = {s: {} for s in SIDES}
        sc = bpy.context.scene
        dt = 1.0 / (sc.render.fps / sc.render.fps_base)
        rig.reset()
        miss = {s: (0.0, 0) for s in SIDES}
        missdeg = {s: (0.0, 0) for s in SIDES}
        fmiss = {s: (0.0, 0) for s in SIDES}
        last_sw = {s: None for s in SIDES}
        hy = hp = hvy = hvp = None                     # the head on its spring
        lag = [None] * 12
        lagv = [0.0] * 12
        prev_dir = None
        frames = []
        for f in range(f0 - pre, f1 + 1):
            fe = max(f, f0) if f < f0 else f
            t = f * dt
            br = self.breath.at(fe)
            b = math.sin(2 * math.pi * t / 4.1) * br
            sway = (math.sin(2 * math.pi * t / 7.3 + 1.0) + .6 * math.sin(2 * math.pi * t / 4.7 + 2.2)) * br
            r = self.rootp.at(fe)
            M = Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z')
            hi, sp = self.hips.at(fe), self.spine.at(fe)
            st = dict(hips=dict(hi), spine=dict(sp), f=fe)
            for fn in self.extra:
                fn(fe, st)
            hi, sp = st['hips'], st['spine']
            N = {n: Quaternion() for n in h.humanoid}
            N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ'))
            N['spine'] = q_from_three(quat_from_euler((sp['pitch'] + .45 * b) * D2R, sp['yaw'] * D2R, (-sp['lean'] + .22 * sway) * D2R, 'XZY'))
            off = Vector((hi['x'] + .0022 * sway, -hi['y'], hi['z'] - .012 + .0012 * b))
            rec = {'N': N, 'off': off, 'M': M}
            # the feet stand where they stand
            ph, Wh = rig.body.hips(M, off, N)
            ank = {}
            for s in SIDES:
                fo = self.feet[s].at(fe)
                R = Quaternion(UP, fo['yaw'] * D2R) @ Quaternion((1, 0, 0), fo['pitch'] * D2R)
                T = Vector((fo['x'], fo['y'], fo['z'] + self.H[s + 'Foot'].z + abs(math.sin(fo['pitch'] * D2R)) * .06))
                rig.body.solve_leg(s, ph, Wh, N, T, R)
                ank[s] = T
            rig._clamp_legs(rec)
            for s in SIDES:
                p = rig.body.leg_fk(s, ph, Wh, N)['p_an']
                e = (p - ank[s]).length * 1000
                if f >= f0 and e > fmiss[s][0]:
                    fmiss[s] = (e, f)
            # the arms: each palm to its place
            for s in SIDES:
                if s == 'right' and self.mirror:                       # both arms do the same thing: one solution, seen in a mirror
                    for n in ('Shoulder', 'UpperArm', 'LowerArm', 'Hand'):
                        if 'left' + n in N: q_ = N['left' + n]; N['right' + n] = Quaternion((q_.w, q_.x, -q_.y, -q_.z))
                    last_sw[s] = -last_sw['left']; HA.set_curls(self.hm[s], N, self._lie(s, rec, self.curls[s].at(fe), dt), dof_state=True); continue
                BR = getattr(self, '_bridge', {}).get(s, {}).get(f)
                if BR:                                                 # no hand could follow the asked path here: my joints take the straight way
                    N.update({n: q_.copy() for n, q_ in BR.items()}); P_ = (self._plan or {}).get(s, {}).get(f); HA.set_curls(self.hm[s], N, P_[2] if P_ else self.curls[s].at(fe), dof_state=True); continue
                P = self.handp[s].at(fe)
                pc, turn = self._eval_place(s, P, fe, rec)
                wrist = pc - turn @ self.hm[s].palm_centre
                wrist = wrist + Vector((0, 0, self._lift(s, wrist, turn, self.curls[s].at(fe))))
                sw = self.swivel[s].at(fe) * D2R * (1 if s == 'left' else -1); asked = wrist.copy(); P_ = (self._plan or {}).get(s, {}).get(f)
                if P_: wrist = asked + P_[1]; rr = self._reach(rec, s, wrist, turn, P_[0], dt, span=0)
                else: rr = self._reach(rec, s, wrist, turn, sw, dt, last=last_sw[s], span=0 if self.is_sure(s, fe) else 40)
                trunk = self._trunk(rec) if self.keep_clear and s not in self.may_touch else None
                for _ in range(5 if (self.floors or trunk) and not P_ else 0):    # where my hand really came to rest, not where I asked: never through the table, never inside my own body
                    pa, Wa = rig.bone_world({'N': HA.arm_preview(rig, rec['N'], s, dt), 'off': rec['off'], 'M': rec['M']}, s + 'Hand'); up = self._lift(s, pa, Wa, self.curls[s].at(fe)); out_ = self._free(s, rec, pa, Wa, self.curls[s].at(fe), trunk) if trunk else None
                    if up < .0012 and out_ is None: break
                    if out_ is not None and up > .0012 and out_.z < 0: out_.z = 0.0
                    wrist = wrist + Vector((0, 0, up + .001 if up >= .0012 else 0)) + (out_ * 1.05 if out_ is not None else Vector((0, 0, 0))); rr = self._reach(rec, s, wrist, turn, sw, dt, last=rr['swivel'])
                last_sw[s] = rr['swivel']; self._ask[s][f] = (wrist.copy(), turn.copy()); tp = tip_of(P)
                if tp: r2, off_ = self.true_tip(rec, s, wrist, turn, tp, rr, dt); pa, Wa = rig.bone_world({'N': HA.arm_preview(rig, rec['N'], s, dt), 'off': rec['off'], 'M': rec['M']}, s + 'Hand'); self._ask[s][f] = (pa + (wrist + turn @ tp[0] - pa - Wa @ tp[0]) * tp[1], turn.copy()); rr = dict(r2, miss_mm=off_)
                if f >= f0:
                    if rr['miss_mm'] > miss[s][0]:
                        miss[s] = (rr['miss_mm'], f)
                    if rr['miss_deg'] > missdeg[s][0]:
                        missdeg[s] = (rr['miss_deg'], f)
                lie = P_[2] if P_ else self._lie(s, rec, self.curls[s].at(fe), dt)
                if getattr(self, '_notes', None) is not None and not P_: self._notes[s][f] = (rr['swivel'], wrist - asked, {k_: tuple(v_) for k_, v_ in lie.items()})
                HA.set_curls(self.hm[s], N, lie, dof_state=True)
            # the gaze: the eyes go first, the head follows on a spring
            gp = self._gaze_point(fe)
            ha = self.headadd.at(fe)
            pH, _w = rig.bone_world(rec, 'head')
            pc_, Wc = rig.bone_world(rec, 'upperChest')
            eye = pH + Wc @ Vector((0, -.09, .12))
            if gp is not None:
                d = Wc.inverted() @ (gp - eye)
                wy, wp = math.atan2(d.x, -d.y), -math.atan2(d.z, math.hypot(d.x, d.y))
            else:
                wy, wp = 0.0, 0.0
            wy_, wp_ = wy + ha['yaw'] * D2R, wp + ha['pitch'] * D2R
            ty, tp = max(-58 * D2R, min(58 * D2R, wy_ * .92)), max(-28 * D2R, min(28 * D2R, wp_ * .86))
            if hy is None:
                hy, hp, hvy, hvp = ty, tp, 0.0, 0.0
            w0 = 11.5                                   # rad/s: arrives in about a third of a second
            for _ in range(4):
                h4 = dt / 4
                hvy += (w0 * w0 * (ty - hy) - 2 * w0 * hvy) * h4
                hvp += (w0 * w0 * (tp - hp) - 2 * w0 * hvp) * h4
                lim = 170 * D2R
                hvy, hvp = max(-lim, min(lim, hvy)), max(-lim, min(lim, hvp))
                hy, hp = hy + hvy * h4, hp + hvp * h4
            ey = self.eyes.at(fe)
            ry, rp = (wy - hy) * R2D + ey['left'], (wp - hp) * R2D + ey['down']
            w = dict(self.face.at(fe))
            w['lookLeft'], w['lookRight'] = min(1, max(0, ry) / 28), min(1, max(0, -ry) / 28)
            w['lookDown'], w['lookUp'] = min(1, max(0, rp) / 25), min(1, max(0, -rp) / 25)
            bl = 0.0
            for bf in self.blinks:
                x = f - bf
                if -3 <= x <= 5:
                    bl = max(bl, (1 + x / 3) if x < 0 else 1.0 if x < 1.2 else max(0.0, 1 - (x - 1.2) / 3.6))
            if bl > 0:
                w['blink'] = max(w.get('blink', 0.0), bl)
            if self.visemes:
                w.update(self.visemes(f))
            out = rig.finish({'N': N, 'off': off, 'stages': rec.get('stages')}, dt, w, (hy, hp, -ha['roll'] * D2R), None, None)
            out['M'], out['f'] = M, f
            # the petals trail the head's turning and settle
            p_h, W_h = rig.bone_world(out, 'head')
            fwd = W_h @ Vector((0, -1, 0))
            up_, rt = W_h @ UP, W_h @ Vector((1, 0, 0))
            tgt = self.petals.at(fe)
            life = self.crown_life.at(fe)
            vel = (fwd - prev_dir) / dt if prev_dir is not None else Vector((0, 0, 0))
            prev_dir = fwd.copy()
            pet = []
            for i in range(12):
                A = dof.PETAL_A[i] * D2R                 # 0 at the top, + toward my left
                out_dir = up_ * math.cos(A) + rt * math.sin(A)
                push = -9.0 * vel.dot(out_dir) * life    # a petal on the side I turn toward folds back a little
                push += life * .9 * math.sin(2 * math.pi * (t / 3.7 + i / 12))
                g = tgt[i] + max(-14, min(14, push))
                if lag[i] is None:
                    lag[i] = g
                for _ in range(3):
                    h3 = dt / 3
                    lagv[i] += (18.0 ** 2 * (g - lag[i]) - 2 * .62 * 18.0 * lagv[i]) * h3
                    lagv[i] = max(-240.0, min(240.0, lagv[i]))
                    lag[i] += lagv[i] * h3
                lo, hi_ = dof.PETAL_FOLD[i]
                pet.append(min(hi_, max(lo, lag[i])))
            out['petals'] = pet
            if f >= f0:
                frames.append(out)
        rep = {'frames': (f0, f1), 'hand_miss_mm': {s: (round(v[0], 1), v[1]) for s, v in miss.items()},
               'hand_turn_miss_deg': {s: (round(v[0], 1), v[1]) for s, v in missdeg.items()},
               'foot_miss_mm': {s: (round(v[0], 1), v[1]) for s, v in fmiss.items()}}
        if key:
            rep['action'] = key_robot(h, frames, name)
            key_face_track(h, face_track(frames))
        self.frames = frames
        if verbose:
            print('[acting]', name, {k: v for k, v in rep.items() if k != 'action'}, flush=True)
        return rep

    # ---- finding a stance my hardware can hold
    def strain(self, frames, turn_w=.6, foot_w=1.5):
        """how far hands and feet are from where I asked, summed over a few frames (mm + weighted degrees), with fresh joints"""
        rig, h, tot, worst = self.rig, self.h, 0.0, {}
        for f in frames:
            r = self.rootp.at(f)
            M = Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z')
            st = dict(hips=dict(self.hips.at(f)), spine=dict(self.spine.at(f)), f=f)
            for fn in self.extra:
                fn(f, st)
            hi, sp = st['hips'], st['spine']
            N = {n: Quaternion() for n in h.humanoid}
            N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ'))
            N['spine'] = q_from_three(quat_from_euler(max(-25, min(25, sp['pitch'])) * D2R, max(-20, min(20, sp['yaw'])) * D2R, max(-15, min(15, -sp['lean'])) * D2R, 'XZY'))
            off = Vector((hi['x'], -hi['y'], hi['z'] - .012))
            rec = {'N': N, 'off': off, 'M': M}
            ph, Wh = rig.body.hips(M, off, N)
            A = {}
            for s in SIDES:
                fo = self.feet[s].at(f)
                R = Quaternion(UP, fo['yaw'] * D2R) @ Quaternion((1, 0, 0), fo['pitch'] * D2R)
                A[s] = Vector((fo['x'], fo['y'], fo['z'] + self.H[s + 'Foot'].z + abs(math.sin(fo['pitch'] * D2R)) * .06))
                rig.body.solve_leg(s, ph, Wh, N, A[s], R)
            rig._clamp_legs(rec)
            for s in SIDES:
                e = (rig.body.leg_fk(s, ph, Wh, N)['p_an'] - A[s]).length * 1000
                tot += foot_w * e
                worst[(f, s, 'foot')] = round(e, 1)
                pc, turn = self._eval_place(s, self.handp[s].at(f), f, rec)
                rr = self._reach(rec, s, pc - turn @ self.hm[s].palm_centre, turn, self.swivel[s].at(f) * D2R * (1 if s == 'left' else -1), None, span=60, step=15)
                tot += rr['cost'] - rr['miss_mm'] * 0 + (turn_w - 1.2) * rr['miss_deg']
                worst[(f, s, 'hand')] = (round(rr['miss_mm'], 1), round(rr['miss_deg'], 1))
        return tot, worst

    # ---- after a bake: where things are
    def palm_frame(self, f, side):
        """my palm as it really is at frame f after a bake (x the fingers, z out of the palm): what I hold rides this"""
        rec = self.frames[max(0, min(len(self.frames) - 1, f - self.frames[0]['f']))]; p, W = self.rig.bone_world(rec, side + 'Hand'); hm = self.hm[side]; d, k, n = HA.hand_frame(hm)
        return frame_of(p + W @ hm.palm_centre, W @ n, W @ d)

    def hand_world(self, f, side):
        rec = self.frames[f - self.frames[0]['f']]
        p, W = self.rig.bone_world(rec, side + 'Hand')
        return Matrix.Translation(p) @ W.to_matrix().to_4x4()


# ------------------------------------------------------------------------------------------------------- gripping real things
class _Stand:
    """my hand standing at a wrist place and turn, without the rest of me (for closing the fingers on a prop)"""
    def __init__(self, rig, p, W): self._r, self._p, self._W = rig, p, W
    def __getattr__(self, k): return getattr(self._r, k)
    def bone_world(self, rec, name): return self._p, self._W


def frame_of(pos, palm, fingers):
    """a hand's place as a matrix: x the fingers, y across, z out of the palm"""
    d = Vector(fingers).normalized(); n = Vector(palm); n = (n - d * n.dot(d)).normalized(); k = n.cross(d)
    return Matrix.Translation(Vector(pos)) @ Matrix((d, k, n)).transposed().to_4x4()


def grip(a, side, obj, pos, palm, fingers, start='open', gap=.0006, only=None, matrix=None, seat=True, thumb=None):
    """(palm place, finger angles) that hold `obj`: the palm comes down on it along its own normal until it touches, then each
    link closes until it touches. pos / palm / fingers in the prop's own frame. only: the fingers that close (the rest keep `start`)"""
    hm, rig = a.hm[side], a.rig
    pc, n, d = Vector(pos), Vector(palm).normalized(), Vector(fingers).normalized()
    n = (n - d * n.dot(d)).normalized()
    turn = a._turn(side, n, d)
    c0 = dict(HANDS[start] if isinstance(start, str) else start)
    surf = HA.Surface(obj, matrix or Matrix.Identity(4))
    if seat:                                                      # from 6 cm off, down to the first touch of the palm
        L = hm.pts[side + 'Hand']; R = np.array(turn.to_matrix()); base = (L @ R.T)[::2]; clear = lambda s: float(surf.sdf(base + np.array(pc - n * s - turn @ hm.palm_centre)).min())
        s = .06
        while s > -.03:
            c = clear(s)
            if c <= gap: break
            s -= max(c * .8, .0004)
        pc = pc - n * (s + .0004)
    wrist = pc - turn @ hm.palm_centre
    keep = hm.rig
    hm.rig = _Stand(keep, wrist, turn)
    try:
        N = {k: Quaternion() for k in a.h.humanoid}
        curls, clr = HA.close_on(hm, {'N': N}, surf, gap=gap, open_curls=c0)
    finally:
        hm.rig = keep
    if only:
        curls = {k: (v if k in only else c0[k]) for k, v in curls.items()}
    if thumb:
        curls['Thumb'] = tuple(x * D2R for x in thumb)
    grip.clear = {k: round(1000 * v, 1) for k, v in clr.items()}
    return pc, curls


def tips(a, side, curls):
    """where each fingertip's pad is, in the palm's own frame (x the fingers, y across, z out of the palm), for these curls"""
    hm = a.hm[side]; N = {k: Quaternion() for k in a.h.humanoid}; HA.set_curls(hm, N, HANDS[curls] if isinstance(curls, str) else curls)
    d, k, n = HA.hand_frame(hm); W = hm.chain_world(N, Vector((0, 0, 0)), Quaternion()); F = frame_of(hm.palm_centre, n, d).inverted(); out = {}
    for f in HA.FINGERS + ('Thumb',):
        nm = side + f + 'Distal'; p, q = W[nm]; P = hm.link_points(nm, p, q); C = P.mean(0); ax = Vector(C) - p; ax.normalize(); m = P @ np.array(ax); top = P[m > m.max() - .012]
        mate = Vector(W[side + ('ThumbDistal' if f != 'Thumb' else 'IndexDistal')][0]); cl = (n if f != 'Thumb' else (mate - Vector(C)).normalized()); cl = (cl - ax * cl.dot(ax)).normalized(); v = top @ np.array(cl); best = top[v > v.max() - .0025].mean(0); out[f] = F @ Vector(best)
    return out


def place_tip(a, side, curls, target, palm, fingers, finger='Index', frame=None):
    """a hand place whose fingertip (or 'pinch': halfway between the thumb's and the index's pads) is at `target`"""
    T = tips(a, side, curls); t = (T['Thumb'] + T['Index']) * .5 if finger == 'pinch' else T[finger]
    pos = Vector(target) - frame_of((0, 0, 0), palm, fingers).to_3x3() @ t; P = Place(pos, palm, fingers, frame); hm = a.hm[side]; d, _k, n = HA.hand_frame(hm); P.tip = frame_of(hm.palm_centre, n, d) @ t
    return P


def pinch_curls(a, side, width=.002, base='pinch'):
    """index and thumb brought together until their pads are `width` apart"""
    c = dict(HANDS[base]); best = None
    for ip in range(20, 78, 4):
        for tb in range(6, 46, 4):
            q = dict(c); q['Index'] = _c(ip, ip * .92, ip * .45); q['Thumb'] = (c['Thumb'][0], tb * D2R, c['Thumb'][2], c['Thumb'][3]); T = tips(a, side, q); e = abs((T['Thumb'] - T['Index']).length - width) + .15 * abs(ip - 44) * 1e-3
            if best is None or e < best[0]: best = (e, q)
    pinch_curls.err = best[0]
    return best[1]
