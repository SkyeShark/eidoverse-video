"""fl.py x.npz out.jpg --pick 1333,1345 --w 960 --cols 2 : chosen frames of a flat export, large (the film's flat.py does the drawing)"""
import sys, os, numpy as np
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'film')))
import flat
a = sys.argv[1:]; g = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
D = np.load(a[0]); fr = list(D['frames']); pick = [int(q) for q in g('--pick', '').split(',')] if '--pick' in a else fr; ix = [fr.index(q) for q in pick]; E = {'frames': np.array(pick), 'res': np.array([int(q) for q in g('--res', '1280x720').split('x')]), 'cams': D['cams'][ix].copy()}; k = E['res'][0] / D['res'][0]; E['cams'][:, 16:] *= k
for j, i in enumerate(ix): E[f'v{j}'], E[f't{j}'], E[f'c{j}'] = D[f'v{i}'], D[f't{i}'], D[f'c{i}']
np.savez(a[1] + '.npz', **E); flat.draw(a[1] + '.npz', a[1], g('--cols', 2), g('--w', 960)); os.remove(a[1] + '.npz')
