"""the keyboard: which key sits where, which type bar it throws, what is printed on it -> keys.json. Millimetres; the machine's middle is x = 0"""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
ROWS = ['1234567890-=', 'qwertyuiop½', "asdfghjkl;'", 'zxcvbnm,./']; SHIFT = dict(zip("1234567890-=½;',./", '!@#$%¢&*()_+¼:",.?')); BARS = "1qa2zws3xed4crf5vtg6byh7nuj8mik9,ol0.p;-/½'="      # from left to right exactly as the keys stand, a quarter of a pitch apart: so every lever runs straight back
assert sorted(BARS) == sorted(''.join(ROWS)) and len(BARS) == 44
Y, Z, X0, P = (-80.5, -99.5, -118.5, -137.5), (83, 71.5, 60, 48.5), (-104.5, -95.0, -90.25, -80.75), 19.0                  # row: depth, height of the top, middle of its first key; pitch
keys = [dict(c=c, C=SHIFT.get(c, c.upper()), bar=BARS.index(c), row=r, x=round(X0[r] + i * P, 2), y=Y[r], z=Z[r], w=14.6, legend=n) for n, (r, i, c) in enumerate((r, i, c) for r, s in enumerate(ROWS) for i, c in enumerate(s))]
legends = [k['C'] if k['c'].isalpha() else (k['c'] if k['c'] == k['C'] else k['c'] + k['C']) for k in keys]
extra = [('tab', 'TAB', 1, -116.5, 17), ('back', '<-', 1, 118.0, 20), ('lock', 'SHIFT\nLOCK', 2, -114.5, 22), ('margin', 'MAR\nREL', 0, 124.5, 14.6), ('shiftL', 'SHIFT', 3, -107.5, 30), ('shiftR', 'SHIFT', 3, 116.0, 27)]
for n, t, r, x, w in extra: keys.append(dict(c=n, C='', bar=-1, row=r, x=x, y=Y[r], z=Z[r], w=w, legend=len(legends))); legends.append(t)
json.dump(dict(bars=BARS, keys=keys, legends=legends, space=dict(y=-157.5, z=38, w=172)), open(os.path.join(H, 'keys.json'), 'w'), indent=0); print('SAVED keys.json', len(keys))
