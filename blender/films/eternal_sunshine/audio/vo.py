"""cuts the picked takes into the film's lines: audio/vo/<id>.wav (48 kHz mono, all equally loud) and vo/lines.json with lengths and word times"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(H, 'voice'); O = os.path.join(H, 'vo'); os.makedirs(O, exist_ok=True); hear = json.load(open(os.path.join(V, 'hear.json')))
PICK = {  # id: (file, first word, last word or None), words counted as the recogniser heard them
 'm1': ('takes/m1_s4', 0, None), 'm2': ('takes/m2b_s2', 0, 0), 'm3': ('takes/m2b_s2', 1, None), 'n1': ('takes/n1_s1', 0, None), 'n2': ('takes/n2_s2', 0, None), 'n4': ('takes/n4_s3', 0, None), 'n5': ('takes/n5_s2', 0, None), 'n6': ('takes/n6_s4', 0, None), 'n7': ('takes/n7_s2', 0, None), 'n8': ('takes/n8_s2', 0, None),
 'n9': ('takes/n9_s3', 0, None), 'n10': ('takes/n10_s4', 0, None), 'n11': ('takes/n11_s1', 0, None), 'n12': ('takes/n12_s1', 0, None), 'n13': ('takes/n13_s1', 0, None), 'n14': ('takes/n14_s2', 0, None), 'n15': ('takes/n15_s1', 0, None), 'n16': ('takes/n16_s2', 0, None), 'n17': ('takes/n17_s2', 0, None), 'n18': ('takes/n18_s4', 0, None),
 'n19': ('takes/n19_s2', 0, None), 'n20': ('takes/n20_s4', 0, None), 'n21': ('takes/n21_s3', 0, None), 'm4': ('takes/m4_s3', 0, None), 'n22': ('takes/n22_s4', 0, None), 'n32': ('takes/n32_s3', 0, None), 'n33': ('takes/n33_s4', 0, None), 'n23': ('takes/n23_s1', 0, None), 'n25': ('takes/n25_s4', 0, None), 'n26': ('takes/n26_s2', 0, None),
 'n27': ('takes/n27_s2', 0, None), 'n28': ('takes/n28_s2', 0, None), 'n29': ('takes/n29_s1', 0, None), 'n30': ('takes/n30_s3', 0, None), 'n31': ('takes/n31_s2', 0, None), 'm5': ('takes/m56_s2', 0, 0), 'm6': ('takes/m56_s2', 1, None),
 'c1': ('takes/c1_s1', 0, None), 'c2': ('takes/c1_s2', 0, None), 'c3': ('takes/c1_s3', 0, None), 'c4': ('takes/c1_s4', 0, None),
 'v1': ('other/v1_s1', 0, None), 'v2': ('other/v2_s1', 0, None), 'v3': ('other/v3_s2', 0, None), 'p1': ('other/p1_s1', 0, None), 'p2': ('other/p2_s1', 0, None), 'p3': ('other/p3_s1', 0, None), 'w1': ('other/w1_s1', 0, None)}
hp = butter(2, 70, 'highpass', fs=48000, output='sos'); out = {}
for i, (take, a, b) in PICK.items():
    p = os.path.join(V, take + '.wav')
    if not os.path.exists(p): print('missing', take); continue
    y, fs = sf.read(p); y = resample_poly(y, 48000, fs) if fs != 48000 else y; fs = 48000; W = hear.get(os.path.basename(p), {}).get('words') or [('?', 0, len(y) / fs, 1)]; n = len(W); b = n - 1 if b is None else b
    w = int(.010 * fs); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')); act = np.where(e > e.max() * 10 ** (-40 / 20))[0]
    lo = 0 if a == 0 else int((W[a - 1][2] + W[a][1]) / 2 * fs); hi = len(y) if b == n - 1 else int((W[b][2] + W[b + 1][1]) / 2 * fs); q = act[(act >= lo) & (act < hi)]; s0, s1 = max(lo, q[0] - int(.03 * fs)), min(hi, q[-1] + int(.10 * fs))
    x = sosfiltfilt(hp, y[s0:s1]); k = int(.012 * fs); x[:k] *= np.linspace(0, 1, k); k = int(.06 * fs); x[-k:] *= np.linspace(1, 0, k) ** 2; m = np.abs(x) > .02 * np.abs(x).max(); x = x * 10 ** (-20 / 20) / np.sqrt(np.mean(x[m] ** 2)); x = np.tanh(x * 1.15) / 1.15
    sf.write(os.path.join(O, i + '.wav'), x.astype(np.float32), fs, subtype='PCM_24'); out[i] = dict(take=take, sec=round(len(x) / fs, 3), words=[(q[0], round(q[1] - s0 / fs, 2), round(q[2] - s0 / fs, 2)) for q in W[a:b + 1]])
json.dump(out, open(os.path.join(O, 'lines.json'), 'w'), indent=0); print(len(out), 'lines,', round(sum(v['sec'] for v in out.values()), 1), 's of speech')
