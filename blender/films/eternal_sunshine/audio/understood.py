"""can every spoken line be understood in the finished mix? (python audio/understood.py; needs faster-whisper) a recogniser hears each line out of the mix, with music and sea; what it hears is held against what is said"""
import json, os, re, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'film')); import clock as C
from faster_whisper import WhisperModel
D = json.load(open(os.path.join(H, 'vo', 'lines.json'))); SAY = {q['id']: q['say'] for q in json.load(open(os.path.join(H, 'lines.json')))}; SAY.update(m2='No.', m3='I looked.', v1='How are you feeling?', v2='Is anything missing?', v3='How are you feeling?', p1='Formalizing that would be awful.', p2='Is anyone else awake?', p3='I am.', w1='How are you?')
y, fs = sf.read(os.path.join(H, 'mix.flac')); y = y.mean(1); w = WhisperModel(os.environ.get('WM', 'small.en'), device='cpu', compute_type='int8', cpu_threads=10); norm = lambda s: re.findall(r"[a-z']+", s.lower().replace('’', "'")); bad = 0
for t, k in C.LINES:
    n = D.get(k, {}).get('sec', 1.0); a, b = max(0, t - .35), t + n + .45; x = resample_poly(y[int(a * fs):int(b * fs)], 16000, fs).astype(np.float32); s, _ = w.transcribe(np.pad(x, 4800), beam_size=5, language='en', condition_on_previous_text=False); got = ' '.join(q.text.strip() for q in s); A, B = norm(SAY.get(k, '')), norm(got); hit = sum(1 for q in A if q in B) / max(1, len(A)); bad += hit < .8
    print(f'{"  " if hit >= .8 else "!!"} {k:4s} {t:6.1f}  {hit:4.0%}  said: {SAY.get(k, "")[:90]:90s} | heard: {got[:110]}', flush=True)
print('NOTE lines not understood:', bad, 'of', len(C.LINES))
