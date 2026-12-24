// place.js: the measures of the venue (the same as venue/dims.py), its named views, and where one may walk. Metres; x right, y up, z towards the open water.
const T = 1.5, F = T + .32, YW = 4.25, YA = -1.1, L1 = F + 3.45, L2 = L1 + 2.85, MZ = F + 1.5, MR = 1.3, tx = -.45, ty = -8.15, ZTOP = F + .757;
export const DIM = { T, F, YW, YA, L1, L2, MZ, MR, tx, ty, ZTOP, R: 15, YT: -1.55, X: 7.2, XI: 4.75, YB: 6.7, YF: -10.1, BOAT: [-21, -11], TABLE: [tx, F, -ty] };
export const up = ([x, y, z]) => [x, z, -y];                    // from the workshop's axes (z up) to ours
const cam = (a, b, lens) => ({ from: up(a), to: up(b), lens });
export const VIEWS = {
  couple: cam([-1.75, -10.1, F + 1.30], [.15, -4.5, F + .95], 35), aisle: cam([-2.6, -13.6, F + 1.35], [.35, 2, F + 2.3], 26), wide: cam([15.5, -31, 1.9], [-1.5, 0, 5.2], 28), gate: cam([-.2, .2, F + 1.55], [.95, YW, F + 1.75], 32), table: cam([tx - .55, ty - 1.55, F + .95], [tx + .35, ty + .9, F + .52], 42), eave: cam([-10.6, -5.6, L1 + .6], [-6.6, -.9, L2 + .55], 40),
  stage: cam([3.4, -10.4, F + 1.9], [-1.2, 4, F + 2.3], 26), side: cam([-13.5, -9.5, F + 1.7], [-3.5, 1, F + 3.4], 26), front: cam([0, -36, 2], [0, 0, 5.4], 30), corner: cam([-1.9, -4.9, F + 1.35], [-5.1, 1.2, F + 1.25], 35), through: cam([0, .6, F + 1.5], [0, 40, 6.5], 28), terrace: cam([-6.8, -17.4, T + 1.6], [.6, -2, F + 1.6], 24), boat: cam([-16.4, -18.4, 1.5], [-21, -11, 2.2], 32),
  tea: cam([tx - .3, ty - .95, F + .98], [tx + .02, ty, ZTOP + .03], 55), floor: cam([-1.9, -10, F + .62], [-.6, -4.5, F + .05], 40), pillar: cam([-6.5, -16, T + 2.6], [-4.22, -14.53, T + 3.2], 60), lattice: cam([3.2, 2.2, F + 1.5], [3.4, YW, F + 1.6], 45), roof: cam([-13, -9, L2 + 4.2], [-2, 2, L2 + 1.6], 38), gallery: cam([-5.9, -.4, L1 + 1.6], [.5, 3.6, L1 + .6], 28), out: cam([0, -13.5, T + 1.62], [0, -90, 9], 24), outleft: cam([-7, -11.5, T + 1.62], [-90, -60, 12], 24), outright: cam([7, -11.5, T + 1.62], [90, -60, 12], 24), balcony: cam([0, 3.2, L1 + 1.62], [0, -90, L1 + 3], 22), lake: cam([7, -40, 1.2], [0, 10, 4], 40)
};
// the fixed walk of eight places on which everything is measured
export const WALK = ['table', 'couple', 'aisle', 'gate', 'gallery', 'terrace', 'eave', 'wide'];
export const START = { at: [tx + .15, F, 10.95], look: [.12, F + 1.05, -2.2] };
