import site, sys; sys.path.append(site.getusersitepackages())
from PIL import Image
x, y, w, h, k = map(int, sys.argv[3].split(',')); Image.open(sys.argv[1]).convert('RGB').crop((x, y, x + w, y + h)).resize((w * k, h * k), Image.NEAREST).save(sys.argv[2])
