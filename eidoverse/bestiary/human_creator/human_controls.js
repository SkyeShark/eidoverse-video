const side = (n, s) => n.replace(/_L$/, `_${s}`);

const right = (keys) => keys.map((k) => { const n = /_L$/.test(k[0]) ? side(k[0], 'R') : /_R$/.test(k[0]) ? k[0].replace(/_R$/, '_L') : k[0]; return k[1] === 'trans' ? [n, 'trans', [-k[2][0], k[2][1], k[2][2]]] : [n, 'rot', [...k[2]], k[2][0] ? k[3] : -k[3]]; });

const both = (keys) => keys.flatMap((k) => (/_L$/.test(k[0]) ? [k, ...right([k])] : [k]));
const T = (n, x, y, z) => [n, 'trans', [x, y, z]], X = (n, a) => [n, 'rot', [1, 0, 0], a], Y = (n, a) => [n, 'rot', [0, 1, 0], a];
const LEFT = {

    jawLeft: [Y('jaw', 3.4), T('jaw', 1.2, -0.6, 0), T('lip_corner_L', 2.0, -0.5, 0), T('lip_corner_R', 2.6, -0.3, 0), T('lip_upper_C', 0.6, 0, 0)],

    mouthLeft: [T('lip_upper_C', 4.6, 0.3, -0.5), T('lip_lower_C', 4.6, 0.3, -0.5), T('lip_upper_L', 4.2, 0.4, -1.2), T('lip_upper_R', 4.6, 0, 0.6), T('lip_lower_L', 4.2, 0.4, -1.2), T('lip_lower_R', 4.6, 0, 0.6), T('lip_corner_L', 3.6, 0.8, -2.2), T('lip_corner_R', 4.2, 0, 1.2), T('cheek_L', 0.6, 0.8, 0.8)],
    mouthDimpleLeft: [T('lip_corner_L', 2.2, 0.6, -3.2), T('lip_upper_L', 0.8, 0, -0.8), T('lip_lower_L', 0.8, 0.3, -0.8), T('cheek_L', 0.4, 0.4, 0.4)],
    mouthPressLeft: [T('lip_upper_L', 0.3, -1.5, -1.5), T('lip_lower_L', 0.3, 1.8, -1.5), T('lip_upper_C', 0, -0.7, -0.8), T('lip_lower_C', 0, 0.8, -0.8), X('lip_upper_L', 18), X('lip_lower_L', -18), T('lip_corner_L', 1.2, 0.3, -1.6)],

    mouthLowerDownLeft: [T('lip_lower_L', 0.6, -4.8, 0.2), T('lip_lower_C', 0.2, -2.0, 0.15), T('lip_corner_L', 0.3, -0.8, -0.2)],
    mouthUpperUpLeft: [T('lip_upper_L', 0.3, 5.0, 0.3), T('lip_upper_C', 0.1, 2.0, 0.2), T('nostril_L', 0.3, 1.6, 0)],
};
const MIDDLE = {
    jawForward: both([T('jaw', 0, -0.8, 4.5), T('lip_corner_L', 0, -0.3, 2.8), T('lip_lower_C', 0, 1.5, -0.8), T('lip_lower_L', 0, 1.4, -0.8), T('lip_upper_C', 0, -0.3, 0.6), T('lip_upper_L', 0, -0.3, 0.6)]),

    mouthRollLower: both([T('lip_lower_C', 0, 1.9, -3.4), T('lip_lower_L', 0, 1.6, -2.9), X('lip_lower_C', -34), X('lip_lower_L', -30)]),
    mouthRollUpper: both([T('lip_upper_C', 0, -1.9, -3.0), T('lip_upper_L', 0, -1.6, -2.6), X('lip_upper_C', 34), X('lip_upper_L', 30)]),

    mouthShrugLower: both([T('lip_lower_C', 0, 3.0, 1.6), T('lip_lower_L', 0, 2.6, 1.3), X('lip_lower_C', 8), T('lip_corner_L', 0, -0.8, 0)]),
    mouthShrugUpper: both([T('lip_upper_C', 0, 2.4, 1.6), T('lip_upper_L', 0, 2.0, 1.2), X('lip_upper_C', -8), T('lip_corner_L', 0, -0.6, 0)]),

    cheekPuff: both([T('lip_corner_L', -1.6, 0, 0.8), T('lip_upper_C', 0, -0.3, 1.2), T('lip_lower_C', 0, 0.3, 1.2), T('lip_upper_L', -0.6, -0.3, 1.2), T('lip_lower_L', -0.6, 0.3, 1.2)]),

    tongueOut: both([T('lip_lower_C', 0, -0.6, 0.8), T('lip_lower_L', 0, -0.4, 0.5)]),
};

const BETTER = { mouthFrownLeft: [T('lip_corner_L', 0.5, -3.2, -0.5), T('lip_lower_L', 0, -1.9, 0.2), T('lip_upper_L', 0, -2.3, 0.1), T('lip_upper_C', 0, -0.2, 0), T('lip_lower_C', 0, 0.2, 0)],
    noseSneerLeft: [T('nostril_L', 0.8, 5.0, 0.2), T('lip_upper_L', 0.2, 2.6, 0.2), T('lip_upper_C', 0, 0.5, 0)] };
const BETTER_BOTH = { mouthUpperUp: both([T('lip_upper_C', 0, 4.0, 0.4), T('lip_upper_L', 0.2, 4.8, 0.3), T('nostril_L', 0.3, 1.6, 0)]), mouthLowerDown: both([T('lip_lower_C', 0, -4.0, 0.3), T('lip_lower_L', 0.3, -4.6, 0.2), T('lip_corner_L', 0.3, -0.8, -0.2)]) };

const SAME = { mouthSmile: 0.6, mouthStretch: 0.6, mouthPucker: 0.62, mouthUpperUp: 0.5, mouthLowerDown: 0.5 }, SPOKEN = ['aa', 'ih', 'ou', 'ee', 'oh'];
export const MORE_CONTROLS = { ...MIDDLE };
for (const [n, keys] of Object.entries(LEFT)) { MORE_CONTROLS[n] = keys; MORE_CONTROLS[n.replace(/Left$/, 'Right')] = right(keys); }
for (const [n, keys] of Object.entries({ ...BETTER })) BETTER[n.replace(/Left$/, 'Right')] = right(keys);
export function addControls(vrm, face) {
    const em = vrm?.expressionManager, some = em?.expressions?.[0]; if (!some || !face?.controls) return [];
    const made = [], copy = (keys) => keys.map((k) => k.map((v) => (Array.isArray(v) ? [...v] : v)));
    for (const [n, keys] of Object.entries({ ...BETTER, ...BETTER_BOTH })) if (face.controls[n]) face.controls[n] = copy(keys);
    if (face.combos && !face.combosSpoken) { face.combosSpoken = true; for (const n of SPOKEN) if (face.combos[n]) face.combos[n] = Object.fromEntries(Object.entries(face.combos[n]).map(([k, x]) => [k, x * (SAME[k.replace(/(Left|Right)$/, '')] ?? 1)])); if (face.combos.relaxed) face.combos.relaxed = { ...face.combos.relaxed, mouthSmileLeft: 0.2, mouthSmileRight: 0.2 }; }
    for (const [n, keys] of Object.entries(MORE_CONTROLS)) {
        if (!face.controls[n]) face.controls[n] = copy(keys);
        if (!em.getExpression(n)) { em.registerExpression(new some.constructor(n)); made.push(n); }
    }
    return made;
}
