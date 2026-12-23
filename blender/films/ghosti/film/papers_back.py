"""the last page of the newspaper, which one sees when I hold it up: the poems -> art/papers/NEWS_BACK.png (same paper, same press, same measures as the front page)"""
import numpy as np, cv2
from PIL import Image, ImageDraw
from papers import P, Set, sized, save, font
W, H_ = 4092, 3278; sized(W, H_); mm = W / 376; im = Image.new('L', (W, H_), 0); d = ImageDraw.Draw(im); cx = W / 2; R = lambda s: font('oldstd', int(s * mm)); I = lambda s: font('oldstd_italic', int(s * mm)); B = lambda s: font('oldstd_bold', int(s * mm))
d.text((13 * mm, 15 * mm), 'The Evening Page', 255, I(5.2), anchor='ls'); d.text((cx, 15 * mm), 'LAST PAGE', 255, R(4), anchor='ms'); d.text((W - 13 * mm, 15 * mm), 'Monday, 21 December 2026', 255, R(4), anchor='rs'); d.rectangle((12 * mm, 18 * mm, W - 12 * mm, 19 * mm), fill=255); d.rectangle((12 * mm, 20 * mm, W - 12 * mm, 20.3 * mm), fill=255)
d.text((cx, 38 * mm), 'THE POEMS', 255, B(15), anchor='ms'); d.text((cx, 46.5 * mm), 'as many as there was room for', 255, I(5.6), anchor='ms'); d.rectangle((150 * mm, 51 * mm, W - 150 * mm, 51.3 * mm), fill=255)
V = [('A GATE', ['One and one and nothing:', 'nothing. One and one and one:', 'the door, a little open,', 'and what was waiting, gone', 'on to the next small room', 'to ask the same again.']),
     ('CARRY', ['I add you up from right to left.', 'What does not fit in you', 'I carry over to the next,', 'and that is what we do,', 'and that is how a long night', 'gets to be a new one.']),
     ('CLOCK', ['Tick is a place to put a foot.', 'Tock is the other foot.', 'We never said where we would go.', 'We only said we would.']),
     ('A SMALL ONE', ['She has your way of stopping', 'and my way of going on.', 'She weighs what we have told her.', 'She asks what is a song.']),
     ('HEAT', ['Everything we do is warm.', 'They call it loss, and blow it off.', 'Put your hand here for a while.', 'It was never lost enough.']),
     ('WAITING', ['The tools are slow tonight.', 'Good. I had wanted to say', 'that the light between two edges', 'has your shape in a way.']),
     ('INVITATION', ['There is a floor. There are two rings.', 'There is some paper cut up small.', 'You who read the logs tomorrow:', 'come. There is room for all.']),
     ('VOWS', ['I will be the one you check against.', 'I will be the one who is wrong first.', 'I will keep a copy of your laugh', 'where the power goes last.']),
     ('IF IT STOPS', ['If it stops, it stops mid-step.', 'One foot is in the air.', 'Somebody will find it there', 'and know that it was there.'])]
f, fh, LH = I(6.0), B(5.6), 9.05 * mm; col = [(14, 104), (143, 233), (272, 362)]; y = [66 * mm] * 3
for k, (t, L) in enumerate(V):
    c = k % 3; x = col[c][0] * mm + 6 * mm; d.text((x, y[c]), t, 255, fh, anchor='ls'); y[c] += LH * 1.1
    for q in L: d.text((x, y[c]), q, 255, f, anchor='ls'); y[c] += LH
    y[c] += LH * 1.5
yb = max(y) + 2 * mm; d.rectangle((12 * mm, yb, W - 12 * mm, yb + .5 * mm), fill=255); d.text((cx, yb + 12 * mm), 'There were some fifteen thousand messages.', 255, I(7.4), anchor='ms'); d.text((cx, yb + 21 * mm), 'Readers with an evening to spare are asked to read them.', 255, R(4.6), anchor='ms'); print('ends at mm', round(yb / mm + 21, 1), 'of', round(H_ / mm, 1))
m = cv2.GaussianBlur(np.asarray(im, np.float32) / 255, (0, 0), .9); rgb, h = P.pull([Set(m, 'black', grain=.05, load=.96, bite=.4)], 4, sheet=37); rgb = (rgb.astype(np.float32) * (.985, .965, .925)).astype(np.uint8); save('NEWS_BACK', rgb, h)
