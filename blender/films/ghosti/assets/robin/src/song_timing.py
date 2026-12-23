"""CUT FOUR PHRASES of the film's CC0 robin recording (audio/dl/foley/robin/853039.ogg) into the soundtrack of the action
"sing" and write what the bird does to them: note onsets, the bill's opening and the throat, per frame at 24 fps.
    python song_timing.py      -> sing_robin.wav, sing_timing.json"""
import json, os, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import song_scan as S
SRC = os.path.join(ROOT, '..', '..', 'audio', 'dl', 'foley', 'robin', '853039.ogg'); FPS, N, SR = 24, 256, 48000
# source start, end (the last note's), and the frame where the phrase begins in the action (frame 1 = time 0)
PHR = [(108.70, 110.72, 5), (163.20, 165.72, 72), (280.83, 282.84, 149), (176.58, 178.34, 209)]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
X = np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float64) / 32768; out = np.zeros((int(N / FPS * SR), 2)); bed = X[int(103.9 * SR):int(108.5 * SR)]
bed = np.concatenate([bed, bed[::-1], bed, bed[::-1]])[:len(out)]; out += bed * .8
for a, b, f in PHR:
    tail = .62; y = X[int((a - .03) * SR):int((b + tail) * SR)].copy(); n = len(y); e = np.ones(n); k = int(.02 * SR); e[:k] = np.linspace(0, 1, k); q = int(tail * SR); e[-q:] = np.cos(np.linspace(0, np.pi / 2, q)) ** 2
    i = int(((f - 1) / FPS - .03) * SR); m = min(n, len(out) - i); out[i:i + m] += (y * e[:, None])[:m]
out *= .50 / np.abs(out).max(); k = int(.05 * SR); out[-k:] *= np.linspace(1, 0, k)[:, None]
w = wave.open(os.path.join(ROOT, 'sing_robin.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
# ---- listen to it
x = out.mean(1); t, e, f, c = S.track(x, SR, hop=.003, win=.009, lo=2000, hi=9500); t = t + .0045; L = 20 * np.log10(e + 1e-7); pk = np.percentile(L, 99.5)
inph = np.zeros(len(t), bool)
for a, b, fr in PHR: s0 = (fr - 1) / FPS; inph |= (t > s0 - .02) & (t < s0 + (b - a) + .03)
E = np.clip((L - (pk - 30)) / 26, 0, 1) * inph                                  # loudness of the voice, 0..1
# the recording's echo fills the gaps: a note is a rise, or a jump in pitch, against what is dying away
env = E.copy(); de = np.maximum(np.convolve(np.gradient(L), np.ones(5) / 5, 'same'), 0) * inph; jump = np.abs(np.convolve(np.gradient(np.log2(np.maximum(f, 1))), np.ones(3), 'same')) * (E > .25)
nov = de / 1.2 + jump * 5.0; on = []; last = -1
for i in range(2, len(nov) - 2):
    if nov[i] > .42 and nov[i] == nov[max(0, i - 9):i + 10].max() and E[min(i + 4, len(E) - 1)] > .22 and t[i] - last > .038: on.append(i); last = t[i]
notes = []
for k_, i in enumerate(on):
    j = on[k_ + 1] if k_ + 1 < len(on) else len(t) - 1; seg = np.arange(i, j); lv = E[seg]; q = seg[lv > .55 * lv.max()] if len(seg) else seg; end = min(q[-1] if len(q) else i, i + int(.42 / .003)); notes.append(dict(t=float(t[i]), end=float(t[end]), hz=float(np.median(f[i:end + 1])), level=float(E[i:end + 1].max())))
# the bill opens on each note, wider the higher it is, and all but shuts between; the throat swells on the low ones
fine = np.arange(0, N / FPS, 1 / 480.0); bill, thr = np.zeros(len(fine)), np.zeros(len(fine))
for n in notes:
    d = max(n['end'] - n['t'], .03); hi = np.clip((n['hz'] - 2400) / 4200, 0, 1); amp = (.42 + .58 * hi) * (.45 + .55 * n['level']); up, dn = .030, .045
    r = np.clip((fine - (n['t'] - .020)) / up, 0, 1); g = np.clip((n['end'] + .030 - fine) / dn, 0, 1); sh = np.minimum(r, g); sh = sh * sh * (3 - 2 * sh); bill = np.maximum(bill, amp * sh); thr = np.maximum(thr, (.95 - .55 * hi) * (.5 + .5 * n['level']) * sh)
hold = np.zeros(len(fine))                                                     # inside a phrase the bill never quite shuts
for a, b, fr in PHR: s0 = (fr - 1) / FPS; hold = np.maximum(hold, .10 * np.clip((fine - s0 + .05) / .06, 0, 1) * np.clip((s0 + b - a + .06 - fine) / .08, 0, 1))
bill = np.maximum(bill, hold); energy = np.interp(fine, t, np.convolve(E, np.ones(21) / 21, 'same'))
F_ = np.arange(1, N + 1); at = lambda y: [round(float(np.interp((q - 1) / FPS, fine, y)), 3) for q in F_]
json.dump(dict(fps=FPS, frames=N, note='frame 1 is time 0 of sing_robin.wav; bill and throat are 0..1 (1 = the widest gape, 44 degrees)', sound='sing_robin.wav', source='freesound 853039 "European robin\'s song", CC0 1.0 (audio/dl/foley/robin/853039.ogg)',
               phrases=[dict(start_frame=fr, end_frame=round(fr + (b - a) * FPS, 1), start_s=round((fr - 1) / FPS, 3), end_s=round((fr - 1) / FPS + b - a, 3), source_start_s=a, source_end_s=b) for a, b, fr in PHR],
               notes=[dict(onset_s=round(n['t'], 3), onset_frame=round(n['t'] * FPS + 1, 2), end_s=round(n['end'], 3), hz=round(n['hz']), level=round(n['level'], 2)) for n in notes],
               bill=at(bill), throat=at(thr), energy=at(energy), fine=dict(step_s=round(1 / 480, 6), bill=np.round(bill, 3).tolist(), throat=np.round(thr, 3).tolist(), energy=np.round(energy, 3).tolist())), open(os.path.join(ROOT, 'sing_timing.json'), 'w'), separators=(',', ':'))
print(len(notes), 'notes'); [print('phrase', fr, sum(1 for n in notes if (fr - 1) / FPS - .05 <= n['t'] <= (fr - 1) / FPS + b - a + .05), 'notes, ends frame', round(fr + (b - a) * FPS, 1)) for a, b, fr in PHR]
print(''.join(' .:-=+*#%@'[min(9, int(v * 9.99))] for v in at(bill)))
