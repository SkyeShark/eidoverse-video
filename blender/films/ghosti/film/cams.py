"""cams.py <flat.npz> <which frame of it> <out.jpg> "px,py,pz tx,ty,tz lens" ... : one posed moment seen from many places, without Blender"""
import sys, os, numpy as np, subprocess
D = np.load(sys.argv[1]); k = int(sys.argv[2]); out = sys.argv[3]; C = sys.argv[4:]; W, H = D['res']; E = {'res': D['res'], 'frames': np.arange(1, len(C) + 1)}; cams = []
for i, q in enumerate(C):
    a, b, l = q.split(); p, t = np.array([float(x) for x in a.split(',')]), np.array([float(x) for x in b.split(',')]); z = p - t; z /= np.linalg.norm(z); x = np.cross([0, 0, 1], z); x /= np.linalg.norm(x); y = np.cross(z, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z, p; cams.append(np.concatenate([np.linalg.inv(M).ravel(), [float(l) / 36 * W, W / 2, H / 2]]))
    for n in 'vtc': E[f'{n}{i}'] = D[f'{n}{k}']
E['cams'] = np.array(cams, np.float32); p = out + '.npz'; np.savez(p, **E); subprocess.run(['python', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'flat.py'), p, out, '--cols', '3', '--w', '632'], capture_output=True); os.remove(p); print(out, os.path.exists(out))
