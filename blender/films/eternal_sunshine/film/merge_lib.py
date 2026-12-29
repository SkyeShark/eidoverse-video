"""the clean holds of all runs -> film/edgehold_lib.json: 110 a side, as different from each other as they can be, natural curls first"""
import glob, json, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); out = {}
for sd in ('left', 'right'):
    L = [e for p in sorted(glob.glob(os.path.join(H, f'_lib_{sd}_*.json'))) for e in json.load(open(p))]; L = [e for e in L if 20 < np.degrees(e['curls']['Index'][0]) < 72 and 12 < np.degrees(e['curls']['Middle'][0]) < 66]; X = np.array([np.r_[e['palm'], e['fingers']] for e in L]); i = int(np.argmin(np.abs(np.degrees([e['curls']['Middle'][0] for e in L]) - 32))); pick = [i]; d = np.linalg.norm(X - X[i], axis=1)
    while len(pick) < min(110, len(L)): j = int(np.argmax(d)); pick.append(j); d = np.minimum(d, np.linalg.norm(X - X[j], axis=1))
    out[sd] = [L[j] for j in pick]; print(sd, len(L), '->', len(pick), 'last step', round(float(d.max()), 3))
json.dump(out, open(os.path.join(H, 'edgehold_lib.json'), 'w'))
