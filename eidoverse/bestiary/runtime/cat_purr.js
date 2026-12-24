// cat_purr.js: A CAT PURRS. A tremble laid over whatever motion runs, in throat, chest and whisker cushions, that swells and fades with her breath, and one number a frame for the sound.
//
//   const p = catPurr(bones);   p.undo();  motion(t);  p.apply(t);        (bestiary.js does this in api.update for a cat)
//   cat.purr(1)                 she begins (0 .. 1 how strongly);  cat.purr(0, { out: 1.5 })  it dies away within so many seconds
//   cat.purr.level              0 .. 1 now: the loudness for a purring sound;  cat.purr.beat  its beats a second now
//
// FROM LIFE: a house cat purrs at 25 to 30 beats a second while breathing in AND out, a little faster and stronger on the way out, with a short gap where the breath turns; a breath takes about two seconds. One sees it only close by: the
// throat, the breast and the whiskers shiver by fractions of a millimetre. A film of 24 or 30 pictures a second cannot show 27 beats (it would see a slow false wobble): there the tremble is cut to a quarter by itself.
const THREE = globalThis.THREE;
//              joint       degrees  how late it follows (beats)
const TREMBLE = [['neck_0', 0.34, 0], ['neck_1', 0.24, 0.10], ['spine_5', 0.16, 0.06], ['jaw', 0.14, 0.18], ['lip_up_L', 1.0, 0.22], ['lip_up_R', 1.0, 0.22]];
const IN = 0.95, OUT = 1.15, GAP = 0.10;                                   // seconds of a breath in, a breath out, and of the gap at each turn
const soft = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

export function catPurr(bones) {
    const J = TREMBLE.filter(([n]) => bones.has(n)).map(([n, a, late]) => ({ b: bones.get(n), a: a * Math.PI / 180, late, q: new THREE.Quaternion(), on: false }));
    const Z = new THREE.Vector3(0, 0, 1), dq = new THREE.Quaternion();
    let want = 0, now = 0, ease = 0.6, last = null;
    const purr = (x = 1, o = {}) => { want = Math.min(1, Math.max(0, x)); ease = Math.max(0.05, x > now ? (o.in ?? 0.8) : (o.out ?? 0.8)); return purr; };
    purr.level = 0;
    purr.beat = 0;
    return {
        purr,
        // what was laid on in the last frame is taken off again (a motion that leaves a joint alone must not see it add up)
        undo() { for (const j of J) if (j.on) { j.b.quaternion.multiply(dq.copy(j.q).invert()); j.on = false; } },
        apply(t) {
            const dt = last === null ? 1 / 60 : Math.abs(t - last);
            last = t;
            now += Math.sign(want - now) * Math.min(Math.abs(want - now), dt / ease);
            if (now <= 0) { purr.level = 0; purr.beat = 0; return; }
            const T = IN + OUT, s = ((t % T) + T) % T, out = s >= IN, x = out ? s - IN : s, len = out ? OUT : IN;
            const env = soft(x / GAP) * soft((len - x) / GAP) * (out ? 1 : 0.72);
            purr.level = now * env;
            purr.beat = out ? 27.5 : 26;
            const phase = 26.75 * t + 0.12 * Math.sin(2 * Math.PI * t / T), few = dt > 1 / 54 ? 0.25 : 1;
            for (const j of J) {
                j.q.setFromAxisAngle(Z, j.a * purr.level * few * Math.sin(2 * Math.PI * (phase - j.late)));
                j.b.quaternion.multiply(j.q);
                j.on = true;
            }
        },
    };
}
