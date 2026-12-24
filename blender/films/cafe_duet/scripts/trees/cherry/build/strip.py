import sys, glob, cv2, numpy as np
F = sorted(glob.glob(sys.argv[1] + '/*.jpg')); x, y, w, h, f0, n, k = map(int, sys.argv[3].split(',')); cv2.imwrite(sys.argv[2], np.hstack([cv2.resize(cv2.imread(F[f0 + i])[y:y + h, x:x + w], (w * k, h * k), interpolation=cv2.INTER_NEAREST) for i in range(n)]))
