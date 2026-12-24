from PIL import Image
S = Image.new('RGB', (2400, 1500)); S.paste(Image.open('/tmp/look.jpg').convert('RGB').resize((2400, 1200)), (0, 0)); S.paste(Image.open('/tmp/look.jpg').convert('RGB').resize((2400, 1200)).crop((0, 0, 2400, 300)), (0, 1200)); S.save('/tmp/look.jpg', quality=90)
