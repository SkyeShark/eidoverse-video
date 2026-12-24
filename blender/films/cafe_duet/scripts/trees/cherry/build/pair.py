"""pair.py out.jpg height ours[:x,y,w,h] photo[:x,y,w,h]   ours left, the photograph right, same height"""
import site, sys; sys.path.append(site.getusersitepackages())
from PIL import Image, ImageDraw, ImageFont
def get(a):
    f, _, c = a.partition(':'); im = Image.open(f).convert('RGB'); c = tuple(map(int, c.split(','))) if c else None; return im.crop((c[0], c[1], c[0] + c[2], c[1] + c[3])) if c else im
H = int(sys.argv[2]); P = [get(a) for a in sys.argv[3:]]; P = [p.resize((round(p.width * H / p.height), H), Image.LANCZOS) for p in P]; S = Image.new('RGB', (sum(p.width for p in P) + 8 * (len(P) - 1), H + 34), (16, 16, 18)); d = ImageDraw.Draw(S); x = 0
try: ft = ImageFont.truetype('arial.ttf', 20)
except Exception: ft = ImageFont.load_default()
for i, p in enumerate(P): S.paste(p, (x, 34)); d.text((x + 8, 6), 'ours' if i == 0 else 'photograph', fill='white', font=ft); x += p.width + 8
S.save(sys.argv[1], quality=92); print(S.size)
