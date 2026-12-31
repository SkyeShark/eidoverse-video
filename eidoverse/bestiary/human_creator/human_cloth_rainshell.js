import { regions, THREADS } from './human_cloth_regions.js';
export const TILE = THREADS, DYE = 0x15181b;
export function rainshell(o) { return regions({ dye: DYE, name: 'rainshell', ...o, main: 'ripstop', thread: 0x4b5054, top: true }); }
