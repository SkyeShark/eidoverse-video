import { regions, THREADS } from './human_cloth_regions.js';
export const TILE = THREADS, DYE = 0x2e3133;
export function courier(o) { return regions({ dye: DYE, name: 'courier', ...o, main: 'twill', thread: 0x565b5d }); }
