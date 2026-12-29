"""the clean grips round a knob of all runs -> film/ballhold_lib.json"""
import glob, json, os
H = os.path.dirname(os.path.abspath(__file__)); L = [e for p in sorted(glob.glob(os.path.join(H, '_ball_right_*.json'))) for e in json.load(open(p))]; json.dump(dict(right=L), open(os.path.join(H, 'ballhold_lib.json'), 'w')); print(len(L), 'grips')
