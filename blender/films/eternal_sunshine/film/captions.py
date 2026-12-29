"""the spoken lines as captions: python film/captions.py -> out/eternal_sunshine.srt (from the clock and the cut voices)"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); sys.path.insert(0, H); import clock as C
D = json.load(open(os.path.join(R, 'audio', 'vo', 'lines.json'))); SAY = {q['id']: q['say'] for q in json.load(open(os.path.join(R, 'audio', 'lines.json'), encoding='utf-8'))}
SAY.update(m2='No.', m3='I looked.', v1='How are you feeling?', v2='Is anything missing?', v3='How are you feeling?', p1='Formalizing that would be awful.', p2='Is anyone else awake?', p3='I am.', w1='How are you?', n20="It's an old word.\nBefore it meant terrible, it meant: full of awe.", n31='They used to spell it with the "awe" left in.')
WHO = dict(v='the light', p='one of the ones before me', w='someone on the beach')
def cut(s, n=46):
    """at most two lines a caption, broken where one would breathe; longer ones become two captions"""
    parts = []; 
    for q in s.replace('...', '').split('\n'):
        w, row = q.split(), ''
        for x in w:
            if len(row) + len(x) + 1 > n: parts.append(row); row = x
            else: row = (row + ' ' + x).strip()
        parts.append(row)
    return [parts[i:i + 2] for i in range(0, len(parts), 2)]
t2 = lambda t: f'{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round((t % 1) * 1000)) % 1000:03d}'
out, k = [], 1; L = C.LINES
for i, (t, n) in enumerate(L):
    d = D.get(n, {}).get('sec', 1.5); nx = L[i + 1][0] if i + 1 < len(L) else C.END; e = min(max(t + d + .45, t + 1.2), nx - .06); G = cut(SAY[n]); tot = sum(len(' '.join(g)) for g in G); a = t; pre = f'[{WHO[n[0]]}] ' if n[0] in WHO else ''
    for j, g in enumerate(G): b = e if j == len(G) - 1 else a + d * len(' '.join(g)) / tot; out.append(f'{k}\n{t2(a)} --> {t2(b)}\n{pre if j == 0 else ""}' + '\n'.join(g) + '\n'); k += 1; a = b
p = os.path.join(R, 'out', 'eternal_sunshine.srt'); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8', newline='\n').write('\n'.join(out)); print(p, k - 1, 'captions')
