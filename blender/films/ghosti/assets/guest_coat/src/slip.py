"""slip.py clip [mm]: measures how far up the wrist the sleeve's mouth lies all through a clip and writes how far the shoulder must give way for it to stay about `mm` (32) -> data/slip_<clip>_<side>.npy; then run hands.py again"""
import sys, os; A = sys.argv[1:]; sys.argv = ['x']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hands as H, numpy as np; from scipy.ndimage import gaussian_filter1d
sl = H.sleeve(); mm = float(A[1]) if len(A) > 1 else 32.
for clip in A[0].split(','):
    for s in 'LR':
        q = np.load(f'{H.G}/data/sim_{clip}_{s}.npz'); f = H.u_(q['W'] - q['E']); m = np.einsum('fvk,fk->fv', q['X'][:, sl['hem']] - q['W'][:, None], -f).mean(1); p = f'{H.G}/data/slip_{clip}_{s}.npy'; old = np.load(p) if os.path.exists(p) else np.zeros(len(m)); new = old + gaussian_filter1d(np.clip(m - mm / 1000, -.05, .05), 7, mode='nearest') * .9; np.save(p, np.clip(new, -.05, .075)) if mm < 900 else None; print(clip, s, 'hem mm', (m[:: max(1, len(m) // 10)] * 1000).round(), 'slip mm', (new[:: max(1, len(m) // 10)] * 1000).round())
