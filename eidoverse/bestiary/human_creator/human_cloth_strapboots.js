import { regions, THREADS } from './human_cloth_regions.js';
export const TILE = THREADS, DYE = 0x201d1b;

const OWN = {
    leather: { scale: 0.60, weave: 0.70, shade: 0.30, depth: 0.42, rough: [0.55, 0.34], f0: 0.040, f90: 0.62, polish: -0.07, flat: 0.55, soft: 1, worn: [1.8, 0.030, 0.023, 0.017] },
    canvas: { colour: 0x4b463c },
    edge: { colour: 0x2b231d, scale: 0.34, rough: [0.84, 0.70] },
    rubber: { colour: 0x1e1f20, rough: [0.80, 0.68], f90: 0.26, polish: -0.05, worn: [1.5, 0.036, 0.035, 0.033] },
};
export function strapboots(o) { return regions({ dye: DYE, name: 'strapboots', ...o, main: 'leather', thread: 0x675d51, stout: 1.7, places: true, matters: OWN }); }
