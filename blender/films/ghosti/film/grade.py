"""grade.py <shot> "frame:stops frame:stops ..." : lifts the light of finished pictures a little, evenly over time into out/graded/<shot>/, which cut.py takes instead of the untouched ones in out/shots. In the display's own curve: mid tones rise, white stays white"""
import cv2, numpy as np, os, sys, shutil
# the mid tones of the night a little up, evenly over each shot, so that woods and bench can still be read on a phone in daylight. Without arguments all of these are done
NIGHT = dict(wake='1:.25 223:.25 224:0 288:0', door='3265:.12 3384:.30', gate='3385:.36 3504:.36', ridge='3505:.24 3672:.24', setdown='3673:.28 3840:.28', alone='3841:.22 4032:.22', snowface='4033:.28 4200:.28', stories='4201:.24 4416:.24', wheel='4417:.24 4560:.30 4608:.30', blue='4609:.45 4628:.60 4645:.55 4664:.45 4690:.35 4752:.27', sing='4753:.24 4944:.10', pulls='4945:.10 5136:0', tea='5473:.55 5560:.5 5605:.2 5632:0 5664:-.20', hold='5665:.32 5760:.25 5856:.06')
if len(sys.argv) < 3: import subprocess; [subprocess.run([sys.executable, os.path.abspath(__file__), k, v], check=True) for k, v in NIGHT.items() if os.path.isdir(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'shots', k))]; sys.exit()
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); s = sys.argv[1]; K = sorted((int(a), float(b)) for a, b in (q.split(':') for q in sys.argv[2].split())); d = os.path.join(G, 'out', 'shots', s); new = os.path.join(G, 'out', 'graded', s); os.makedirs(new, exist_ok=True); [os.remove(os.path.join(new, q)) for q in os.listdir(new)]; n = 0; rng = np.random.default_rng(3)
calm = os.path.join(G, 'out', 'steady', s)
if s == 'tea': import subprocess; subprocess.run([sys.executable, os.path.join(G, 'film', 'deflash.py'), s, 'to', calm], check=True)              # here the things close to the lens flash up now and then: that is taken off first
for p in sorted(os.listdir(d)):
    if not (p.startswith('f_') and p.endswith('.jpg')): continue
    f = int(p[2:7]); st = float(np.interp(f, [k for k, _ in K], [v for _, v in K])); src = os.path.join(calm if s == 'tea' and os.path.exists(os.path.join(calm, p)) else d, p)
    if abs(st) < .01: continue
    x = cv2.imread(src).astype(np.float32) / 255; g = 2 ** (-st * .62); L = x.max(2, keepdims=True); k = np.where(L > 1e-4, np.maximum(L, 1e-4) ** g / np.maximum(L, 1e-4), 1.0); y = x * k; y = y * 255 + rng.random(y.shape[:2] + (1,), np.float32) - .5; cv2.imwrite(os.path.join(new, p), np.clip(y, 0, 255).astype(np.uint8), [1, 97]); n += 1
print('graded', s, n, 'pictures')
