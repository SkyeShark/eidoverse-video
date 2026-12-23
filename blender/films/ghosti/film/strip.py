"""strip.py <shot> [every n-th frame] [columns] [f0 f1]: the finished frames of a shot as one sheet -> looks/flat/strip_<shot>.jpg"""
import cv2, glob, os, sys, numpy as np
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); shot = sys.argv[1]; st = int(sys.argv[2]) if len(sys.argv) > 2 else 12; co = int(sys.argv[3]) if len(sys.argv) > 3 else 4; F = sorted(glob.glob(os.path.join(G, 'out', 'shots', shot, 'f_?????.jpg'))); num = lambda p: int(os.path.basename(p)[2:7])
if len(sys.argv) > 5: F = [p for p in F if int(sys.argv[4]) <= num(p) <= int(sys.argv[5])]
F = F[::st]; w = 1920 // co; h = w * 9 // 16; T = []
for p in F: im = cv2.resize(cv2.imread(p), (w, h), interpolation=cv2.INTER_AREA); cv2.putText(im, str(num(p)), (6, 16), 0, .45, (255, 255, 255), 1, cv2.LINE_AA); T.append(im)
while len(T) % co: T.append(np.zeros((h, w, 3), np.uint8))
cv2.imwrite(os.path.join(G, 'looks', 'flat', f'strip_{shot}.jpg'), np.vstack([np.hstack(T[i:i + co]) for i in range(0, len(T), co)]), [1, 93]); print(shot, len(F), 'pictures')
