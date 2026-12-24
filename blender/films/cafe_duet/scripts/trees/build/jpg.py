"""System Python: png -> jpg beside it; several names = one below the other into the first.      jpg.py a.png [b.png ...] [--into out.jpg]"""
import sys; from PIL import Image
A = sys.argv[1:]; out = A[A.index('--into') + 1] if '--into' in A else None; F = [a for a in A if a.endswith('.png')]; I = [Image.open(f).convert('RGB') for f in F]
if out: S = Image.new('RGB', (max(i.width for i in I), sum(i.height for i in I))); y = 0; [(S.paste(i, (0, sum(q.height for q in I[:k])))) for k, i in enumerate(I)]; S.save(out, quality=93)
else: [i.save(f[:-4] + '.jpg', quality=93) for f, i in zip(F, I)]
