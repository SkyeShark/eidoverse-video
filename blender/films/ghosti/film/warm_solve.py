"""chooses and writes down how I hold the cup in `tea` and `hold`: film/warm_hold.json (places in the cup's own frame, finger angles; for every station of its way the turn of the cup, my trunk, the swing of my elbows).
  warm_solve.py try     designs from DES compared (costs of the thumbs, room) -> looks/flat/hold_<n>_face.npz     |     warm_solve.py save   the first design of DES is written"""
import os, sys, json, time, io, contextlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
mode_ = sys.argv[-1]; import cup_hold as W
from cup_hold import *
HOME = dict(taken=(5, 0, 6), face=(2, 0, 8), speak=(4, 0, 8), out=(8, 0, 8), chest=(3, 0, 5)); FINE = [(y, l, p) for y in (-10, -6, -2, 2, 6, 10) for l in (-4, 0, 4) for p in (2, 5, 8, 11, 14)]
if __name__ == '__main__':
    for D in json.loads(os.environ['DES']):
        for s in 'LR': D[s].setdefault('fine', 1)
        h, rep = warm.hold(a, V, D['L'], D['R'], D.get('first', 'left')); W.TRK = FINE; out = {}; rz0 = D.get('rz0', -20)
        for st in ('taken', 'face', 'speak', 'out', 'chest'): b = fit(h, ST[st], HOME[st], rz0); rz0 = b[3]; out[st] = dict(at=ST[st], room=b[1], trunk=list(b[2]), rz=b[3], elbow=b[4]); print('STILL', D['n'], st, 'room', b[1], 'trunk', b[2], 'turn', b[3], 'elbows', b[4], flush=True)
        c = ST['face']; b = out['face']; M = TR(X + c[0], c[1], c[2], rz=b['rz']); K = lambda f, M=M: M; P = warm.places(K, h)
        for s in P: a.handp[s].v0, a.curls[s].v0 = P[s]; a.handp[s].keys = []; a.swivel[s].v0 = b['elbow'][s] * (1 if s == 'left' else -1)
        a.spine.v0 = dict(yaw=b['trunk'][0], lean=b['trunk'][1], pitch=b['trunk'][2]); a.look(1, lambda q, M=M: M.to_translation() + Vector((0, 0, .07))); r = a.bake(20, 21, name='h', pre=30, verbose=False); key_matrix(bpy.data.objects['cup_root'], K, 19, 22); print('STILL', D['n'], 'face: miss mm', r['hand_miss_mm'], 'deg', r['hand_turn_miss_deg'], round(time.time() - t0, 1), 's'); flat_export(S.sc, [21], os.path.join(G, 'looks', 'flat', f'hold_{D["n"]}_face.npz'))
        if mode_ in ('save', 'hands'): was = json.load(open(os.path.join(FILM, 'warm_hold.json')))['st'] if mode_ == 'hands' else None; json.dump(dict(design=D, hold={s: dict(pos=list(p), palm=list(n), fingers=list(d), curls={k: list(v) for k, v in cu.items()}) for s, ((p, n, d), cu) in h.items()}, st=was or out), open(os.path.join(FILM, 'warm_hold.json'), 'w'), indent=1); print('STILL written'); break
