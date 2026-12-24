"""levels.py out.jpg label:file ...   the same view of several levels under each other, cropped to the tree, with their names"""
import site, sys; sys.path.append(site.getusersitepackages())
from PIL import Image, ImageDraw, ImageFont
F = [a.split('=', 1) for a in sys.argv[2:]]; P = [(l, Image.open(f).convert('RGB').crop((60, 40, 1660, 1060))) for l, f in F]; w, h = P[0][1].size; S = Image.new('RGB', (w * len(P) // 2 + 8 * (len(P) - 1), h // 2 + 44), (16, 16, 18)); d = ImageDraw.Draw(S)
try: ft = ImageFont.truetype('arial.ttf', 22)
except Exception: ft = ImageFont.load_default()
for i, (l, p) in enumerate(P): S.paste(p.resize((w // 2, h // 2), Image.LANCZOS), (i * (w // 2 + 8), 44)); d.text((i * (w // 2 + 8) + 12, 10), l, fill='white', font=ft)
S.save(sys.argv[1], quality=93)
