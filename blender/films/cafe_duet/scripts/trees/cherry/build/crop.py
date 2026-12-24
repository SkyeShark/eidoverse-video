"""crop.py in.jpg out.jpg x,y,w,h ...   pieces of a picture at 100 %, side by side"""
import site, sys; sys.path.append(site.getusersitepackages())
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); P = [im.crop((x, y, x + w, y + h)) for x, y, w, h in (map(int, a.split(',')) for a in sys.argv[3:])]; S = Image.new('RGB', (sum(p.width for p in P) + 6 * (len(P) - 1), max(p.height for p in P)), 'white'); x = 0
for p in P: S.paste(p, (x, 0)); x += p.width + 6
S.save(sys.argv[2], quality=95)
