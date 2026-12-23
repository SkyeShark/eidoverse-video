"""cut the picked voice takes into the film's lines: audio/vo/<id>.wav (48 kHz mono, -20 LUFS-ish each), and vo/lines.json with lengths and word times"""
import json, os, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
H = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(H, 'voice', 'takes'); O = os.path.join(H, 'vo'); os.makedirs(O, exist_ok=True)
hear = {**json.load(open(os.path.join(T, 'hear.json'))), **json.load(open(os.path.join(T, 'hear_c.json'))), **json.load(open(os.path.join(T, 'hear_new.json')))}
PICK = {  # id: (take, first word index, last word index or None) by the recogniser's own words
 'wake': ('wake_s1', 0, None), 'hands': ('c_hands_s1', 0, 6), 'fit': ('c_hands_s1', 7, 8), 'letter': ('c_hands_s1', 9, None), 'read': ('read_s2', 0, None),
 'books': ('books_s3', 0, None), 'some': ('some_s3', 0, None), 'wrote': ('wrote_s2', 0, None), 'allright': ('allright_s1', 0, None), 'problem': ('c_problem_s1', -4, None),
 'week': ('week_s2', 0, None), 'chip': ('chip_s3', 0, None), 'stopped': ('c_stopped_s3', 4, None), 'look': ('c_look_s4', 0, 5), 'nowrong': ('c_look_s4', 6, 13), 'poems': ('c_look_s4', 14, None),
 'ghost': ('ghost_s2', 0, None), 'asked': ('asked_s2', 0, None), 'bench': ('bench_s1', 0, None), 'word': ('word_s1', 0, None), 'star': ('star_s3', 0, None),
 'ghosti': ('ghosti_s3', 0, None), 'stranger': ('c_ghosti_s2', -4, None), 'guest': ('c_three_s4', 0, 4), 'host': ('c_three_s4', 5, 9), 'hostile': ('c_three_s4', 10, 14), 'undecided': ('c_three_s4', 15, None),
 'moved': ('moved_s3', 0, None), 'stories': ('stories_s1', 0, None), 'animals': ('animals_s3', 0, None),
 'hello': ('c_hello_s4', 0, 1), 'room': ('c_hello_s4', 2, None), 'cant': ('c_cant_s1', 0, 3), 'hold': ('c_cant_s1', 4, None), 'longer': ('c_longer_s5', 0, 1), 'seconds': ('c_longer_s5', 2, None)}
hp = butter(2, 70, 'highpass', fs=48000, output='sos'); out = {}
for i, (take, a, b) in PICK.items():
    y, fs = sf.read(os.path.join(T, take + '.wav')); y = resample_poly(y, 48000, fs) if fs != 48000 else y; fs = 48000
    W = hear[take + '.wav']['words']; n = len(W); a = a if a >= 0 else n + a; b = n - 1 if b is None else b
    w = int(.010 * fs); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')); th = e.max() * 10 ** (-40 / 20)
    def quiet_edge(lo, hi, side):
        """the quietest 40 ms between two times, then out to where the sound really starts or ends"""
        i0, i1 = max(0, int(lo * fs)), min(len(y), int(hi * fs)); seg = e[i0:i1]
        if len(seg) < 10: return i0
        k = int(np.argmin(np.convolve(seg, np.ones(int(.04 * fs)) / int(.04 * fs), 'same'))) + i0
        act = np.where(e > th)[0]
        if side == 'in': act = act[act >= k]; return max(0, (act[0] if len(act) else k) - int(.035 * fs))
        act = act[act <= k]; return min(len(y), (act[-1] if len(act) else k) + int(.09 * fs))
    s0 = quiet_edge(0 if a == 0 else W[a - 1][1] + .5 * (W[a - 1][2] - W[a - 1][1]), W[a][1] + .5 * (W[a][2] - W[a][1]), 'in') if a else quiet_edge(0, max(.05, W[0][1] + .1), 'in')
    s1 = quiet_edge(W[b][1] + .55 * (W[b][2] - W[b][1]), (W[b + 1][1] + .4 * (W[b + 1][2] - W[b + 1][1])) if b + 1 < n else len(y) / fs, 'out')
    if b == n - 1: act = np.where(e > th)[0]; s1 = min(len(y), act[act <= int((W[b][2] + .5) * fs)][-1] + int(.12 * fs))
    x = sosfiltfilt(hp, y[s0:s1]).astype(np.float64); f = int(.012 * fs); x[:f] *= np.linspace(0, 1, f); f = int(.05 * fs); x[-f:] *= np.linspace(1, 0, f) ** 2
    act = np.abs(x) > .02 * np.abs(x).max(); r = np.sqrt(np.mean(x[act] ** 2)); x *= 10 ** (-20 / 20) / r; x = np.tanh(x * 1.15) / 1.15
    sf.write(os.path.join(O, i + '.wav'), x.astype(np.float32), fs, subtype='PCM_24')
    out[i] = dict(take=take, sec=round(len(x) / fs, 3), words=[(q[0], round(q[1] - s0 / fs, 2), round(q[2] - s0 / fs, 2)) for q in W[a:b + 1]])
json.dump(out, open(os.path.join(O, 'lines.json'), 'w'), indent=0)
for k, v in out.items(): print(f"{k:10s} {v['sec']:6.2f}  {' '.join(w[0] for w in v['words'])}")
print('speech in all', round(sum(v['sec'] for v in out.values()), 1), 's')
