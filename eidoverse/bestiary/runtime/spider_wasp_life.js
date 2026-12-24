// spider_wasp_life.js: WHAT A SPIDER WASP DOES ALL THE TIME ON HER FEET. Laid over the gait for any creature whose glb carries extras.bestiary.motion.spider_wasp;
// everything else is left alone.
//   * she FLICKS HER WINGS: every second or so both wings jerk up and out, over her high hind knees, and fall back, once to three times in a row, a tenth of a second each; more often while she runs;
//   * her FEELERS never rest: they beat the ground in turn, left and right, faster while she runs, and curl a little tighter and looser;
//   * her HEAD turns in small quick looks and holds them; the ABDOMEN pumps.
//   attachSpiderWaspLife(api, { record, bones, moving })       record: { flick: [out, up, open] degrees, every: seconds, tap: [standing, running] beats a second }; moving(t): is she walking?
// Every number is a pure function of the time (the same time gives the same pose), smooth in speed; nothing is kept between two calls but how much of her running shows.
const THREE = globalThis.THREE;
const RAD = Math.PI / 180, TAU = 2 * Math.PI;
const S = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const hash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// one flick: quick out, a little slower back, no corner in its speed
const jerk = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.36 ? S(u / 0.36) : 1 - S((u - 0.36) / 0.64));

export function attachSpiderWaspLife(api, { record = {}, bones, seed = 1, moving = () => false } = {}) {
    const R = { flick: [16, 21, 8], every: 1.15, tap: [1.5, 5.2], head: 11, pump: 2.2, ...record };
    const q = new THREE.Quaternion(), ax = new THREE.Vector3();
    const turn = (name, axis, deg) => { const b = bones.get(name); if (b && deg) b.quaternion.multiply(q.setFromAxisAngle(ax.set(...axis), deg * RAD)); };
    let go = 0, was = null;
    const life = (t) => {
        const m = moving(t) ? 1 : 0;
        if (was === null || t < was || t - was > 1) go = m; else go += (m - go) * (1 - Math.exp(-(t - was) / 0.18));
        was = t;
        // the wings: slots of `every` seconds, in each a burst or none
        let f = 0;
        const k0 = Math.floor(t / R.every);
        for (const k of [k0 - 1, k0]) {
            if (hash(k, seed) > 0.42 + 0.45 * go) continue;
            const n = 1 + Math.floor(2.99 * hash(k, seed + 5)), t0 = (k + 0.55 * hash(k, seed + 9)) * R.every, d = 0.13 + 0.03 * hash(k, seed + 13);
            for (let i = 0; i < n; i++) f += (1 - 0.18 * i) * jerk((t - t0 - i * d * 1.12) / d);
        }
        for (const [s, sg] of [['L', 1], ['R', -1]]) {
            const a = f * (1 + 0.10 * sg * Math.sin(k0 * 1.7));
            // (their joints: x along the wing, y outward, z down on her left and up on her right: a turn about z opens on both sides)
            turn(`wing_0_${s}`, Z, a * R.flick[0]); turn(`wing_0_${s}`, Y, sg * a * R.flick[1]);
            turn(`wing_1_${s}`, Z, a * R.flick[0] * 0.8); turn(`wing_1_${s}`, Y, sg * a * R.flick[1] * 0.85);
            turn(`wing_0_fold_${s}`, X, sg * a * R.flick[2]); turn(`wing_1_fold_${s}`, X, sg * a * R.flick[2] * 0.8);
        }
        // the feelers
        const hz = R.tap[0], hz2 = R.tap[1];
        for (const [s, ph] of [['L', 0], ['R', 0.5]]) {
            const slow = Math.sin(TAU * (hz * t + ph)), fast = Math.sin(TAU * (hz2 * t + ph)), w = slow * (1 - go) * 0.75 + fast * go;
            const side = Math.sin(TAU * (0.37 * t + ph * 1.3 + 0.2)) * 0.6 + Math.sin(TAU * (0.83 * t + ph)) * 0.4, curl = Math.sin(TAU * (0.21 * t + ph * 0.7 + hash(3, seed)));
            turn(`antenna_0_${s}`, Z, 9 * w + 6 * go); turn(`antenna_0_${s}`, Y, 9 * side);
            turn(`antenna_1_${s}`, Z, 5 * Math.sin(TAU * ((hz2 * go + hz * (1 - go)) * 0.5 * t + ph - 0.12)));
            for (let i = 2; i < 5; i++) turn(`antenna_${i}_${s}`, Z, (4 + i) * curl + 3 * w * (i - 1) * 0.5);
        }
        // the head: a new look every 0.5 to 1.3 seconds, reached in a tenth of a second
        const slot = 0.85, j = Math.floor(t / slot), look = (i, o) => (hash(i, seed + o) - 0.5) * 2, u = S((t - j * slot - 0.12 * hash(j, seed + 3)) / 0.11);
        const yaw = look(j - 1, 21) + (look(j, 21) - look(j - 1, 21)) * u, nod = look(j - 1, 22) + (look(j, 22) - look(j - 1, 22)) * u;
        turn('head', Y, R.head * yaw * (1 - 0.5 * go)); turn('head', Z, 0.5 * R.head * nod);
        // the abdomen pumps and swings a little behind her steps
        const pump = Math.sin(TAU * 1.7 * t);
        for (let i = 0; i < 4; i++) turn(`abdomen_${i}`, Z, R.pump * pump * (i ? 0.5 : 0.9) * (1 - 0.4 * go));
        turn('abdomen_0', Y, 1.2 * go * Math.sin(TAU * 1.3 * t));
    };
    if (api && typeof api.update === 'function') {
        const base = api.update.bind(api);
        api.update = (t, ...a) => { const r = base(t, ...a); life(t); return r; };
    }
    return { update: life, record: R };
}
