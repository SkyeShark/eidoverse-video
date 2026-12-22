export const BUILD = {
    SPREAD: 0.9, CLIP: 1.7,

    TAKE: { shoulders_cm: 1, hip_breadth_cm: 0.85, inseam_cm: 1, upper_arm_cm: 1, forearm_cm: 1, neck_cm: 0.85, hand_cm: 1, foot_cm: 1, waist_cm: 0.45, hips_cm: 0, chest_cm: 0, thigh_cm: 0, calf_cm: 0, neck_girth_cm: 0 },
    MEASURES: ["shoulders_cm", "chest_cm", "waist_cm", "hip_breadth_cm", "hips_cm", "thigh_cm", "calf_cm", "inseam_cm", "upper_arm_cm", "forearm_cm", "neck_cm", "neck_girth_cm", "hand_cm", "foot_cm"],
    F: [[1.00], [-.03, 1.00], [-.09, .37, .92], [-.13, -.09, .12, .98], [-.14, -.23, .10, .79, .54], [-.08, -.45, -.04, .36, .42, .70], [-.03, -.42, -.32, .01, -.19, .02, .82], [.01, -.17, -.01, -.24, .08, .08, -.16, .93], [.01, .00, .01, -.06, -.01, -.05, -.13, .44, .88], [.16, -.11, -.01, -.23, .17, .09, -.15, .43, .10, .81], [.06, .04, .04, .20, -.04, -.05, .14, -.34, .01, -.05, .90], [.12, .20, .03, -.26, -.07, -.18, -.19, -.09, -.02, .00, -.00, .89], [.22, -.15, -.11, -.18, .00, .02, -.13, .31, .06, .22, -.03, .03, .85], [.15, -.14, -.12, -.17, .03, -.03, -.00, .28, -.01, .21, -.02, .04, .44, .77]],
    M: [[1.00], [.14, .99], [-.24, .25, .94], [-.06, -.10, .30, .95], [-.12, -.27, .19, .70, .62], [-.11, -.39, -.08, .31, .45, .73], [.01, -.30, -.25, .05, -.09, .03, .91], [.03, -.01, -.15, -.13, .04, .10, -.08, .97], [.06, .08, .02, -.05, -.05, -.03, -.08, .38, .91], [.12, -.07, -.11, -.08, .02, .06, -.11, .48, .18, .83], [.10, -.09, -.01, .10, -.04, -.06, .08, -.26, -.03, -.08, .94], [.15, .13, -.04, -.22, -.11, -.20, -.15, -.05, -.01, -.02, -.01, .91], [.14, -.08, -.13, -.10, -.11, -.02, -.05, .24, .09, .24, -.04, .04, .90], [.14, -.12, -.21, -.02, -.09, -.02, .04, .24, .02, .20, .00, -.01, .45, .78]],
};

export function buildOf(seed, sex) {
    const L = BUILD[sex] || BUILD.F;
    let s = (Math.imul((seed | 0) + 11, 0x9E3779B1) ^ 0x7F4A7C15) >>> 0;
    const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const g = L.map(() => Math.max(-2.2, Math.min(2.2, Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u()))));
    const z = Object.fromEntries(BUILD.MEASURES.map((k, i) => [k, BUILD.TAKE[k] * Math.max(-BUILD.CLIP, Math.min(BUILD.CLIP, BUILD.SPREAD * L[i].reduce((a, x, j) => a + x * g[j], 0)))]).filter(([k]) => BUILD.TAKE[k] > 0));

    z.cup = 0.6 + 0.16 * Math.max(-1.7, Math.min(1.7, Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u())));
    return z;
}
