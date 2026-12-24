// strider_life.js: HOW A WATER STRIDER LIVES ON THE WATER'S SKIN. Everything it does is a pure function of time: a list of acts is worked out once into strokes, jumps and a way, after that any moment can be asked
// for in any order (a film may be scrubbed, a game may add an act at any time).
//
//     const s = await create({ species: 'water_strider', pond, auto: false });            // pond: runtime/water_skin.js; without one it stands on the plane y = 0
//     s.life.programme([{ at: [0, 0], heading: 20 }, { stand: 1.2 }, { row: { to: [60, 40] } }, { clean: 'fore', for: 1.5 }, { jump: { ahead: 45, up: 28 } }, { signal: 0.5 }, { turn: -80 }, { stand: 2 }]);
//     every frame:  pond.begin(t); s.update(t); pond.draw(renderer, camera, { mirror: [s.group], scene });
//     more acts: { drift: s }, { pull: { speed, turn, quick } } one stroke, { face: [x, z] } turns to a place, { until: t } waits for a moment, { current: [x, z] } and { hold: s } keeps its place in it
//     s.life.do({ row: { ahead: 40 } }, t)   adds an act now;   s.life.where(t) -> { x, z, heading, speed, y }   for cameras and neighbours
//
// LENGTHS in millimetres of life, angles in degrees, time in seconds of life. The numbers of the animal (where its feet stand, how they sweep) come from the file: extras.bestiary.motion (record), and are kept there.
// WHAT IT DOES:
//   ROW     the middle legs reach forward, press deep and sweep back in a hundredth or two of a second; body and dimples shoot ahead; the legs lift off behind it, each leaving a train of rings and a whirl, and come forward through the
//           air while it glides on the other four; the glide dies away in about half a second
//   TURN    one middle leg sweeps, the other holds or pushes the other way
//   JUMP    the four long legs press the skin down as far as it will bear and draw in under it; it leaves the water without breaking it, falls back spread out, and the skin catches it
const THREE = globalThis.THREE;
const D2R = Math.PI / 180, G = 9810;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, s5 = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, f) => a + (b - a) * f;
const bell = (x) => { x = clamp(x); return 16 * x * x * (1 - x) * (1 - x); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const LEGS = ['f_L', 'f_R', 'm_L', 'm_R', 'h_L', 'h_R'];
const LINKS = ['coxa', 'trochanter', 'femur', 'tibia', 'tarsus_1', 'claw'];

export const STANCE = {
    deep: { f: 0.72, m: 0.55, h: 0.88 },            // how far a resting foot presses the skin down (mm)
    lies: { f: 'tarsus_1', m: 'tarsus_1', h: 'tibia' },          // from which joint on the leg lies on the water
    sweep: { from: 50, to: -26, near: 0.90 },       // the rowing leg's way: degrees ahead of straight out, and how much of its reach is left at the end
    jump: { crouch: 0.040, push: 5.5, dip: 0.95, land: 4.0, spring: 110, damp: 0.60 },          // seconds; mm the body is lifted while the legs push, sinks before, stands high with stretched legs when it lands; the skin that catches it
};

/** a small steady wander, different for every seed: about -1..1 */
const wander = (seed, k) => (t, hz) => { const a = seed * 12.9898 + k * 78.233; return 0.55 * Math.sin(6.2832 * hz * t + a) + 0.30 * Math.sin(6.2832 * hz * 2.31 * t + a * 1.7) + 0.15 * Math.sin(6.2832 * hz * 4.73 * t + a * 2.9); };

/** THE SILVER HAIR of flank, throat and hips is a mirror and not white paint: every hair throws the light back as metal does, so a flank is dark where the dark bottom lies opposite and flashes where the sky does. The page says by itself
 *  where it grows: the only pale places on the animal that are not yellow */
function silver(group) {
    const { diffuseColor, smoothstep } = THREE; if (!group?.traverse || !diffuseColor) return;
    group.traverse((o) => {
        const m = o.material; if (!o.isMesh || !o.userData.bestiaryVelvet || !m?.isNodeMaterial || m.userData.silver) return;
        const c = diffuseColor.rgb, grey = smoothstep(0.76, 0.90, c.b.div(c.r.max(1e-3))).mul(smoothstep(0.05, 0.14, c.b)); m.userData.silver = true; m.metalnessNode = grey.mul(0.80);
        m.anisotropyNode = THREE.vec2(0.75, -0.65).mul(grey.mul(0.62));                                          // the hairs are combed back and down: their light runs along the flank, across them
    });
}

export function striderLife({ bones, group }, { record = {}, seed = 7, pond = null, programme = null } = {}) {
    silver(group);
    const mm = record.mm ?? 0.05, S = { ...STANCE, ...(record.stance || {}) };
    const get = (n) => (bones.get ? bones.get(n) : bones[n]);
    // ------------------------------------------------------------------------------------------------ the rest stance, read once from the bones (kept on them for a second reader)
    const rest = {}, names = [];
    const world = (b) => { const m = new THREE.Matrix4(); for (let x = b; x && x.isBone; x = x.parent) { x.userData.bound ??= new THREE.Matrix4().compose(x.position, x.quaternion, x.scale); m.premultiply(x.userData.bound); } return m; };
    if (bones.forEach) bones.forEach((b, n) => names.push(typeof n === 'string' ? n : b.name)); else names.push(...Object.keys(bones));
    for (const n of names) { const b = get(n), p = V(), q = new THREE.Quaternion(), s = V(); world(b).decompose(p, q, s); rest[n] = { b, p: p.divideScalar(mm), q, lp: V().setFromMatrixPosition(b.userData.bound), lq: new THREE.Quaternion().setFromRotationMatrix(b.userData.bound) }; }
    const bodyP = rest.body.p.clone(), AXIS = bodyP.y;
    function tipOf(k) { let t = null; get(`claw_${k}`).traverse((o) => { if (o.name?.startsWith('socket_claw')) t = o; }); const c = rest[`claw_${k}`]; return t ? t.position.clone().applyQuaternion(c.q).divideScalar(mm).add(c.p) : V(0.9, 0, 0).applyQuaternion(c.q).add(c.p); }
    const legs = LEGS.map((k) => {
        const J = LINKS.map((l) => `${l}_${k}`), P = J.map((n) => rest[n].p.clone()), tip = tipOf(k), side = k.endsWith('_L') ? 1 : -1, kind = k[0];
        const [, , Rg, Kn, An, Fo] = P;
        const e = An.clone().sub(Rg).normalize(), kb = Kn.clone().sub(Rg); kb.addScaledVector(e, -kb.dot(e)).normalize();                       // which way the knee stands off the straight line
        const u = UP.clone().addScaledVector(e, -UP.dot(e)).normalize(), s = e.clone().cross(u);
        const flat = (a, b) => { const v = b.clone().sub(a); v.y = 0; return v; }, out = flat(Rg, An);
        return { k, kind, side, J, P, tip, lt: Kn.distanceTo(Rg), ls: An.distanceTo(Kn), l1: Fo.distanceTo(An), l2: tip.distanceTo(Fo), bend: [kb.dot(u), kb.dot(s)], n0: e.clone().cross(kb).normalize(), reach: out.length(),
            az: Math.atan2(out.z, out.x * side), dir: flat(An, tip).normalize(), d1: Fo.clone().sub(An).normalize(), d2: tip.clone().sub(Fo).normalize() };
    });

    // ------------------------------------------------------------------------------------------------ the acts -> strokes, jumps, a way
    const DT = 1 / 480, TAU = 0.34, TAUW = 0.075;
    let strokes = [], jumps = [], cleans = [], signals = [], events = [], from = { x: 0, z: 0, a: 0 }, current = [0, 0], end = 0;
    const marks = [];                                // when each act began
    const L = [];                                    // the track: x, z, heading, vx, vz a step
    const st = { x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, n: 0 };
    const now = () => st.n * DT;
    function step(k) {                               // what the strokes push, what the water takes
        for (let i = 0; i < k; i++) {
            const t = now(); let ax = 0, az = 0, aw = 0;
            for (let j = strokes.length - 1; j >= 0 && j >= strokes.length - 4; j--) { const s = strokes[j]; if (t < s.t0 || t > s.t0 + s.T) continue; const f = 1.875 * bell((t - s.t0) / s.T) / s.T; ax += Math.sin(st.a) * s.dv * f; az += Math.cos(st.a) * s.dv * f; aw += s.dw * f; }
            const air = jumps.some((j) => t > j.off && t < j.land), dr = air ? 0.02 : 1, v = Math.hypot(st.vx, st.vz), loss = dr * (1 / TAU + v / 420);
            st.vx += (ax - st.vx * loss) * DT; st.vz += (az - st.vz * loss) * DT; st.w += (aw - st.w * dr / TAUW) * DT;
            st.x += (st.vx + (air ? 0 : current[0])) * DT; st.z += (st.vz + (air ? 0 : current[1])) * DT; st.a += st.w * DT; st.n++;
            L.push(st.x, st.z, st.a, st.vx, st.vz);
        }
    }
    const wait = (s) => step(Math.max(0, Math.round(s / DT)));
    /** one pull: dv mm a second ahead, a turn in degrees (to its left +), quick 0..1 */
    function pull(dv, turn = 0, quick = 0.5, before = 0.05) {
        const T = mix(0.040, 0.016, quick), t0 = now() + before, a = Math.abs(turn), idle = mix(1, a > 60 ? -0.55 : 0.15, clamp(a / 45));            // (a turn to the left: the right leg does the work, the left one holds or pushes the other way)
        strokes.push({ t0, T, dv, dw: turn * D2R / TAUW, l: turn > 0 ? idle : 1, r: turn < 0 ? idle : 1, quick, back: mix(0.17, 0.095, quick), power: clamp(Math.abs(dv) / 260 + a / 160, 0.25, 1) });
        wait(before + T);
    }
    const gap = (e) => Math.atan2(Math.sin(e), Math.cos(e)) / D2R;
    function rowTo(x, z, o = {}) {
        const most = o.speed ?? 170, calm = o.calm ?? 0.5;
        for (let i = 0; i < (o.strokes ?? 14); i++) {
            const dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz), e = gap(Math.atan2(dx, dz) - st.a);
            if (d < (o.near ?? 7) || (i && d < 28 && Math.abs(e) > 65)) break;                              // (there, or slid past it: it does not circle a place)
            if (Math.abs(e) > 28) { pull(Math.abs(e) > 75 ? 6 : 26, clamp(e, -85, 85), 0.45); wait(mix(0.16, 0.30, calm)); continue; }
            const dv = clamp(d / (TAU * 0.80), 45, most * (0.86 + 0.14 * Math.sin(seed * 3.1 + i * 2.3)));
            pull(dv, e, clamp(dv / 400)); wait(mix(0.20, 0.52, calm) * (0.9 + 0.2 * Math.sin(seed + i * 5.1)));
        }
    }
    function act(a) {
        const go = (d) => [st.x + Math.sin(st.a) * d, st.z + Math.cos(st.a) * d];
        if (a.at) { st.x = a.at[0]; st.z = a.at[1]; st.vx = st.vz = st.w = 0; st.a = (a.heading ?? st.a / D2R) * D2R; if (!L.length) from = { x: st.x, z: st.z, a: st.a }; }
        if (a.current) current = a.current;
        if (a.row) { if (a.row.strokes && !a.row.to) for (let i = 0; i < a.row.strokes; i++) { pull(a.row.speed ?? 120, 0, a.row.quick ?? 0.4); wait(a.row.every ?? 0.5); } else rowTo(...(a.row.to ?? go(a.row.ahead ?? 30)), a.row); }
        if (a.pull) { pull(a.pull.speed ?? 100, a.pull.turn ?? 0, a.pull.quick ?? 0.5); wait(a.pull.wait ?? 0.4); }
        if (a.turn != null) { let left = a.turn; for (let i = 0; i < 6 && Math.abs(left) > 4; i++) { const b = clamp(left, -75, 75); pull(8, b, 0.5); wait(0.26); left -= b; } }
        if (a.face) { for (let i = 0; i < 5; i++) { const e = gap(Math.atan2(a.face[0] - st.x, a.face[1] - st.z) - st.a); if (Math.abs(e) < 5) break; pull(5, clamp(e, -75, 75), 0.45); wait(0.28); } }        // turns to a place
        if (a.until != null) wait(a.until - now());
        if (a.hold != null) {                        // keeps its place in a current: drifts back, pulls forward again
            const t1 = now() + a.hold, x0 = st.x, z0 = st.z;
            while (now() < t1) { wait(0.05); const d = (x0 - st.x) * Math.sin(st.a) + (z0 - st.z) * Math.cos(st.a); if (d > (a.slack ?? 9)) { pull(clamp((d + 9) / (TAU * 0.8), 60, 180), clamp(gap(Math.atan2(-current[0], -current[1]) - st.a), -30, 30), 0.35); wait(0.25); } }
        }
        if (a.jump) {
            const j = a.jump, q = S.jump, up = j.up ?? 28, vy = Math.sqrt(2 * G * up), Tp = 2 * q.push / vy, t0 = now() + 0.02, off = t0 + q.crouch + Tp, y0 = q.push - q.dip, land = off + (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y0 - q.land))) / G;
            jumps.push({ t0, tp: off - Tp, off, land, vy, vl: -(vy - G * (land - off)), y0, hard: clamp(vy / 1000, 0.3, 1.2) });
            wait(off - Tp - now()); const v = (j.ahead ?? 40) / (land - off), dw = (j.turn ?? 0) * D2R / (land - off), n = Math.max(1, Math.round(Tp / DT));
            const ux = Math.sin(st.a), uz = Math.cos(st.a); for (let i = 0; i < n; i++) { st.vx += ux * v / n; st.vz += uz * v / n; st.w += dw / n; step(1); }
            wait(land - now()); for (let i = 0; i < 24; i++) { st.vx *= 0.976; st.vz *= 0.976; st.w *= 0.94; step(1); }
            wait(a.rest ?? 0.35);
        }
        if (a.clean) { const T = a.for ?? 1.6; cleans.push({ t0: now(), t1: now() + T, what: a.clean }); wait(T); }
        if (a.signal) { signals.push({ t0: now(), t1: now() + a.signal, hz: a.hz ?? 22 }); wait(a.signal); }
        if (a.stand != null) wait(a.stand);
        if (a.drift != null) wait(a.drift);
    }
    /** rings and whirls: what every leg leaves on the water, with the moment and the place it was left */
    function leave() {
        events = [];
        for (const s of strokes) for (const g of [legs[2], legs[3]]) {
            const share = g.side > 0 ? s.l : s.r; if (Math.abs(share) < 0.05) continue;
            const t1 = s.t0 + s.T, a = footAt(g, t1 - 1e-4), b = footAt(g, s.t0 + 0.5 * s.T), dx = a.x - b.x, dz = a.z - b.z, p = s.power * Math.abs(share), l = Math.hypot(dx, dz) || 1;
            events.push({ kind: 'ring', t: s.t0 + 0.55 * s.T, x: b.x, z: b.z, lift: 0, kick: 0.85 * p, dx, dz, lean: 0.55 }, { kind: 'ring', t: t1, x: a.x, z: a.z, lift: 1.05 * p, kick: 0.25 * p, dx, dz, lean: 0.25 });
            for (const q of [-1, 1]) events.push({ kind: 'whirl', t: t1 - 0.3 * s.T, x: a.x + q * dz / l * 1.9, z: a.z - q * dx / l * 1.9, vx: dx / l * 46 * p, vz: dz / l * 46 * p, r: 1.9, deep: 0.62 * p, life: 0.85 });
            const c = footAt(g, t1 + s.back); events.push({ kind: 'ring', t: t1 + s.back, x: c.x, z: c.z, lift: 0, kick: 0.16, dx, dz, lean: 0 });
        }
        for (const j of jumps) for (const g of legs) { const a = footAt(g, j.off - 0.002), b = footAt(g, j.land + 0.004), k = g.kind === 'f' ? 0.4 : 1; events.push({ kind: 'ring', t: j.off, x: a.x, z: a.z, lift: 1.9 * k * j.hard, kick: 0.3 * k, dx: 1, dz: 0, lean: 0 }, { kind: 'ring', t: j.land + 0.004, x: b.x, z: b.z, lift: 0, kick: 1.5 * k * j.hard, dx: 1, dz: 0, lean: 0 }); }
        for (const s of signals) for (let t = s.t0 + 0.5 / s.hz; t < s.t1; t += 1 / s.hz) { const e = sm((t - s.t0) / 0.12) * sm((s.t1 - t) / 0.12); for (const g of legs.slice(2)) { const a = footAt(g, t); events.push({ kind: 'ring', t, x: a.x, z: a.z, lift: 0.13 * e, kick: 0.05 * e, dx: 1, dz: 0, lean: 0 }); } }
        events.sort((a, b) => a.t - b.t);
    }

    // ------------------------------------------------------------------------------------------------ the moment
    function at(t) {                                 // the way at a moment
        const n = L.length / 5, f = t / DT - 1; if (!n || f <= 0) return { x: from.x, z: from.z, a: from.a, vx: n ? L[3] : 0, vz: n ? L[4] : 0 };
        const i = Math.min(n - 1, f | 0), j = Math.min(n - 1, i + 1), g = clamp(f - i), q = (o) => mix(L[5 * i + o], L[5 * j + o], g), late = Math.max(0, t - n * DT), k = late ? TAU * (1 - Math.exp(-late / TAU)) : 0;
        return { x: q(0) + k * q(3) + late * current[0], z: q(1) + k * q(4) + late * current[1], a: q(2), vx: q(3), vz: q(4) };                   // (after the last act it glides out and drifts on)
    }
    const W1 = wander(seed, 1), W2 = wander(seed, 2), W3 = wander(seed, 3), W4 = wander(seed, 4);
    /** the body: height over its rest, nose up, lean; all of them small unless it jumps */
    function bodyAt(t) {
        let y = 0.05 * W1(t, 0.31), pitch = 0.5 * W2(t, 0.23), roll = 0.5 * W3(t, 0.27);
        for (const s of strokes) {
            const q = t - s.t0; if (q < -0.06 || q > 0.6) continue;
            const p = s.power, rise = sm(q / s.T) * Math.exp(-Math.max(0, q - s.T) / 0.11), up = rise - 0.30 * bell((q + 0.06) / 0.09);
            y += 0.42 * p * up; pitch += 3.6 * p * rise * Math.cos(Math.max(0, q) * 16); roll += 2.6 * p * rise * Math.sign(s.dw) * clamp(Math.abs(s.dw) * TAUW / 0.8);
        }
        for (const j of jumps) {
            if (t < j.t0 || t > j.land + 0.6) continue;
            const c = S.jump;
            if (t < j.tp) { const q = sm((t - j.t0) / (j.tp - j.t0)); y -= c.dip * q; pitch += 4 * q; }
            else if (t < j.off) { const u = t - j.tp, T = j.off - j.tp; y += -c.dip + 0.5 * j.vy / T * u * u; pitch += 4 + 3 * sm(u / T); }
            else if (t < j.land) { const u = t - j.off, q = u / (j.land - j.off); y += j.y0 + j.vy * u - 0.5 * G * u * u; pitch += 7 + 7 * Math.sin(Math.PI * q) - 9 * sm(q); roll += 4 * W4(t, 1.3) * bell(q); }
            else { const u = t - j.land, w = c.spring, z = c.damp * w, wd = w * Math.sqrt(1 - c.damp ** 2); y += Math.exp(-z * u) * (c.land * Math.cos(wd * u) + (j.vl + z * c.land) / wd * Math.sin(wd * u)); pitch -= 2.0 * Math.exp(-u / 0.08); }
        }
        for (const s of signals) if (t > s.t0 && t < s.t1) y += 0.10 * sm((t - s.t0) / 0.12) * sm((s.t1 - t) / 0.12) * Math.sin(6.2832 * s.hz * (t - s.t0));
        return { y, pitch, roll };
    }
    /** a foot: where its ankle stands (world mm), which way the foot lies, how deep it presses, how high it is in the air */
    function footAt(g, t) {
        const p = at(t), c = Math.cos(p.a), s = Math.sin(p.a), Rg = g.P[2], K = g.kind;
        let az = g.az, reach = g.reach, lift = 0, deep = S.deep[K], lag = 0;
        if (K === 'm') for (const q of strokes) {
            const share = g.side > 0 ? q.l : q.r, u = t - q.t0, pre = 0.055, T = q.T, B = q.back; if (u < -pre || u > T + B + 0.05) continue;
            const k = Math.abs(share), A0 = S.sweep.from * D2R, A1 = mix(A0, S.sweep.to * D2R, k), back = share < 0, a0 = back ? mix(g.az, A1, 0.75) : A0, a1 = back ? A0 : A1;
            if (u < 0) { const f = sm((u + pre) / pre); az = mix(g.az, a0, f); if (back) { lift = 0.9 * bell(f); if (f > 0.02 && f < 0.98) deep = 0; } else deep *= mix(1, 1.25, f); }
            else if (u < T) { const f = u / T, e = mix(f * f, sm(f), 0.5); az = mix(a0, a1, e); reach *= mix(1, mix(1, S.sweep.near, e), k); deep = mix(S.deep.m * 1.25, 0.55 + 1.75 * q.power * k, sm(f / 0.45)) * (1 - 0.35 * sm((f - 0.75) / 0.25)); lag = -0.14 * (az - g.az); }
            else { const v = u - T, f = clamp(v / B); az = mix(a1, g.az, s5(f)); reach *= mix(mix(1, S.sweep.near, k), 1, sm(f)); lift = f < 1 ? 2.1 * Math.sin(Math.PI * Math.pow(f, 0.72)) * (0.55 + 0.45 * q.power) : 0; deep = f < 1 ? 0 : S.deep.m * (1 - Math.exp(-(v - B) / 0.008)); lag = (a1 - g.az) * mix(-0.14, 0.10, sm(f / 0.3)) * (1 - sm((f - 0.3) / 0.7)); }
        } else for (const q of strokes) { const u = t - q.t0; if (u < 0 || u > 0.6) continue; const f = sm(u / q.T) * Math.exp(-Math.max(0, u - q.T) / 0.12); deep *= 1 - (K === 'f' ? 0.45 : 0.18) * f * q.power; if (K === 'h') az -= 0.05 * f * q.power; }
        for (const j of jumps) {
            if (t < j.t0 || t > j.land + 0.4) continue;
            const big = K === 'f' ? 0.6 : 1, draw = K === 'f' ? 0.95 : 0.80, swing = K === 'm' ? 0.42 : K === 'h' ? 0.10 : 0, C = S.jump;
            if (t < j.off) { const e = s5((t - j.t0 - 0.35 * (j.off - j.t0)) / (0.65 * (j.off - j.t0))); deep = mix(deep, 2.55 * big * j.hard, sm((t - j.t0) / (j.off - j.t0))); reach *= mix(1, draw, e); az -= swing * e; }
            else if (t < j.land) {                    // in the air: the legs stay stretched for a moment, are gathered, and reach down again before it lands
                const q = (t - j.off) / (j.land - j.off), e = sm(q / 0.32) * sm((1 - q) / 0.38), by = bodyAt(t).y; deep = 0;
                reach *= mix(draw, 1.02, sm((q - 0.25) / 0.6)); az -= swing * (1 - sm((q - 0.2) / 0.55)) + (K === 'h' ? 0.22 * e : 0);
                lift = Math.max(0, by - mix(mix(j.y0, C.land, sm((q - 0.4) / 0.6)), K === 'f' ? 2.6 : 1.4, e));
            } else { const u = t - j.land; deep = deep * (1 - Math.exp(-u / 0.004)) + 1.75 * big * j.hard * Math.exp(-u / 0.055) * Math.sin(Math.min(u * 40, 3.14)); reach *= 1 + 0.02 * Math.exp(-u / 0.05); }
        }
        for (const q of signals) if (t > q.t0 && t < q.t1) deep *= 1 - 0.20 * sm((t - q.t0) / 0.12) * sm((q.t1 - t) / 0.12) * Math.sin(6.2832 * q.hz * (t - q.t0));
        let rub = null; for (const q of cleans) if (t > q.t0 && t < q.t1) rub = cleanFoot(g, q, t) ?? rub;
        const lx = Rg.x + g.side * reach * Math.cos(az), lz = Rg.z + reach * Math.sin(az), yaw = -g.side * (az - g.az + lag), cy = Math.cos(yaw), sy = Math.sin(yaw), dx = g.dir.x * cy + g.dir.z * sy, dz = -g.dir.x * sy + g.dir.z * cy;
        return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c, dx: dx * c + dz * s, dz: -dx * s + dz * c, deep, lift, rub };
    }
    /** it cleans itself. fore: the two feet are rubbed on each other before the face, one sliding along the other; hind: the hind feet behind the tail. (places in the rest stance's own space: the water at 0, the body's axis at 3.2) */
    function cleanFoot(g, q, t) {
        const T = q.t1 - q.t0, u = t - q.t0, on = sm(u / 0.22) * sm((T - u) / 0.24);
        if (q.what === 'fore' && g.kind === 'f') { const s = Math.sin(6.2832 * 4.6 * u) * sm((u - 0.2) / 0.2); return { on, ankle: V(g.side * 0.80, 1.10 + g.side * 0.10, 8.55 + g.side * 0.42 * s), dir: V(-g.side * 0.80, -0.06 + g.side * 0.20, 0.55).normalize(), pole: V(g.side, 0.30, -0.10) }; }
        if (q.what === 'hind' && g.kind === 'h') { const s = Math.sin(6.2832 * 3.4 * u) * sm((u - 0.2) / 0.2); return { on, ankle: V(g.side * 2.7, 1.30 + g.side * 0.14, -12.9 + g.side * 0.75 * s), dir: V(-g.side * 0.80, -0.06, -0.60).normalize(), pole: V(g.side, 0.5, 0.2) }; }
        return null;
    }

    // ------------------------------------------------------------------------------------------------ the bones
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), E = new THREE.Euler();
    const basis = (d, n, out) => { v1.copy(d).normalize(); v2.copy(n).addScaledVector(v1, -n.dot(v1)).normalize(); v3.copy(v1).cross(v2); return out.makeBasis(v1, v2, v3); };
    /** the turn that carries (direction d0, normal n0) into (d, n) */
    const carry = (d0, n0, d, n) => { basis(d, n, M); basis(d0, n0, M2); return new THREE.Quaternion().setFromRotationMatrix(M.multiply(M2.transpose())); };
    const setWorld = (n, q, parentQ) => { rest[n].b.quaternion.copy(qa.copy(parentQ).invert()).multiply(q); };
    const turnBy = (r, x, y, z) => { if (r) r.b.quaternion.copy(r.lq).multiply(qa.setFromEuler(E.set(x, y, z, 'XYZ'))); };
    const BQ = new THREE.Quaternion(), BP = V(), RQ = new THREE.Quaternion(), joints = {}, outside = [];
    const carryP = (q0) => q0.clone().sub(bodyP).applyQuaternion(BQ).add(BP);                             // a point of the rest body where it is now
    function pose(t) {
        const p = at(t), b = bodyAt(t), root = rest.root;
        RQ.setFromAxisAngle(UP, p.a);
        root.b.position.set(p.x * mm, root.lp.y, p.z * mm); root.b.quaternion.copy(RQ).multiply(root.lq);
        BQ.copy(RQ).multiply(qb.setFromEuler(E.set(-b.pitch * D2R, 0, b.roll * D2R, 'YXZ')));               // the body's turn away from its rest, in the world
        const Bw = BQ.clone().multiply(rest.body.q); let ride = 0; for (const e of outside) ride += 0.75 * e(p.x, p.z, t);
        BP.copy(bodyP).applyQuaternion(RQ).add(v1.set(p.x, b.y + ride, p.z));
        const back = root.b.quaternion.clone().invert();
        rest.body.b.quaternion.copy(back).multiply(Bw);
        rest.body.b.position.copy(BP).multiplyScalar(mm).sub(root.b.position).applyQuaternion(back);
        const F = legs.map((g) => footAt(g, t)), up = V(0, 1, 0).applyQuaternion(BQ);
        legs.forEach((g, i) => {
            const f = F[i], P = g.P;
            const A = V(f.x, (f.deep > 0 ? -f.deep : f.lift) + P[4].y, f.z);
            const lay = (d) => V(f.dx, 0, f.dz).multiplyScalar(Math.hypot(d.x, d.z)).add(v1.set(0, d.y, 0)).normalize(), D1 = lay(g.d1), D2 = lay(g.d2);
            if (f.deep <= 0 && f.lift > 0.02 && !f.rub) { const h = clamp(f.lift / 1.4) * 0.30; D1.y -= h; D2.y -= h * 1.3; D1.normalize(); D2.normalize(); }                 // (a foot in the air hangs)
            if (f.rub) { const r = f.rub, dd = r.dir.clone().applyQuaternion(BQ); A.lerp(carryP(r.ankle), r.on); D1.lerp(dd, r.on).normalize(); D2.lerp(dd, r.on).normalize(); }
            // hip and ring turn with the leg
            const home = carryP(P[4]), hip = carryP(P[2]), da = gap(Math.atan2(A.x - hip.x, A.z - hip.z) - Math.atan2(home.x - hip.x, home.z - hip.z)) * D2R, yc = clamp(0.42 * da, -0.55, 0.55), yt = clamp(0.24 * da, -0.35, 0.35);
            const Qc = new THREE.Quaternion().setFromAxisAngle(up, yc).multiply(BQ), Qt = new THREE.Quaternion().setFromAxisAngle(up, yc + yt).multiply(BQ);
            const Cx = carryP(P[0]), Tr = P[1].clone().sub(P[0]).applyQuaternion(Qc).add(Cx), Rg = P[2].clone().sub(P[1]).applyQuaternion(Qt).add(Tr);
            // thigh and shin: two links from the ring to the ankle, the knee standing off the way it stands at rest
            const e = A.clone().sub(Rg), far = (g.lt + g.ls) * 0.992, near = Math.abs(g.lt - g.ls) + 0.12 * (g.lt + g.ls); let d = e.length(); e.divideScalar(d);
            if (d > far || d < near) { d = clamp(d, near, far); A.copy(Rg).addScaledVector(e, d); }
            const u = UP.clone().addScaledVector(e, -UP.dot(e)).normalize(), s = e.clone().cross(u), bd = u.clone().multiplyScalar(g.bend[0]).addScaledVector(s, g.bend[1]);
            if (f.rub) { const o = f.rub.pole.clone().applyQuaternion(BQ); o.addScaledVector(e, -o.dot(e)).normalize(); bd.lerp(o, f.rub.on); }                       // (elbows out, or the two thighs would cross under the head)
            bd.normalize();
            const x = (g.lt * g.lt - g.ls * g.ls + d * d) / (2 * d), Kn = Rg.clone().addScaledVector(e, x).addScaledVector(bd, Math.sqrt(Math.max(0, g.lt * g.lt - x * x))), n = e.clone().cross(bd).normalize();
            const Qf = carry(P[3].clone().sub(P[2]), g.n0, Kn.clone().sub(Rg), n).multiply(rest[g.J[2]].q), Qs = carry(P[4].clone().sub(P[3]), g.n0, A.clone().sub(Kn), n).multiply(rest[g.J[3]].q);
            const Q1 = carry(g.d1, UP, D1, UP).multiply(rest[g.J[4]].q), Q2 = carry(g.d2, UP, D2, UP).multiply(rest[g.J[5]].q), wc = Qc.clone().multiply(rest[g.J[0]].q), wt = Qt.clone().multiply(rest[g.J[1]].q);
            setWorld(g.J[0], wc, Bw); setWorld(g.J[1], wt, wc); setWorld(g.J[2], Qf, wt); setWorld(g.J[3], Qs, Qf); setWorld(g.J[4], Q1, Qs); setWorld(g.J[5], Q2, Q1);
            const Fo = A.clone().addScaledVector(D1, g.l1);
            joints[g.k] = [Cx, Tr, Rg, Kn, A, Fo, Fo.clone().addScaledVector(D2, g.l2)];
        });
        // head, feelers, hind body: never quite still
        const tense = jumps.some((j) => t > j.t0 && t < j.land) ? 1 : 0, busy = Math.max(0, ...cleans.map((q) => (q.what === 'fore' ? sm((t - q.t0 + 0.05) / 0.2) * sm((q.t1 + 0.1 - t) / 0.25) : 0)));
        turnBy(rest.head, 0, 0.02 * W2(t, 0.41), 0.025 * W1(t, 0.37));
        for (const [s, k] of [['L', 0], ['R', 1]]) {
            const a = wander(seed + 3 * k, 5), c = wander(seed + 5 * k, 6), flick = Math.pow(Math.max(0, a(t, 0.43)), 6) * 0.30;
            // (first joint: z lifts, y swings out; the others: z swings out, y lifts)
            turnBy(rest[`antenna_0_${s}`], 0, (k ? -1 : 1) * (0.10 * c(t, 0.63) + 0.12 * busy), 0.085 * a(t, 0.52) + flick + 0.42 * busy - 0.12 * tense);
            turnBy(rest[`antenna_1_${s}`], 0, 0.03 * a(t, 0.9), 0.05 * c(t, 0.71)); turnBy(rest[`antenna_2_${s}`], 0, 0.02 * c(t, 1.1), 0.04 * a(t + 0.2, 0.8)); turnBy(rest[`antenna_3_${s}`], 0, 0, 0.03 * c(t + 0.1, 0.9));
        }
        for (const [n, k] of [['abdomen_0', 1], ['abdomen_1', 1.5]]) turnBy(rest[n], 0, 0, 0.012 * k * W3(t, 0.52) + 0.03 * k * tense);
        return F;
    }

    // ------------------------------------------------------------------------------------------------ what the water is told
    // the trunk as rods for its shadow: from, to (x, y over the axis, z), a radius at both ends
    const BODY = record.shade ?? [[[0, 0, 5.35], [0, 0.2, 4.2], 0.20, 0.52], [[0, 0.1, 4.3], [0, 0, 3.0], 0.62, 0.88], [[0, 0, 3.0], [0, 0, 0.2], 0.86, 1.26], [[0, 0, 0.2], [0, 0, -3.6], 1.27, 1.12], [[0, 0, -3.6], [0, 0, -6.4], 1.12, 0.80], [[0, 0, -6.4], [0, 0, -8.2], 0.80, 0.18],
        [[0.66, 0.3, 4.3], [0.62, 0.3, 4.2], 0.36, 0.36], [[-0.66, 0.3, 4.3], [-0.62, 0.3, 4.2], 0.36, 0.36]];
    const THICK = record.thick ?? { f: [.16, .22, .17, .10, .08, .05], m: [.24, .16, .13, .058, .036, .018], h: [.20, .13, .10, .045, .028, .014] };
    function tell(t, F) {
        legs.forEach((g, i) => {
            const f = F[i], J = joints[g.k], on = f.rub ? 1 - sm(f.rub.on * 3) : 1; if (!(f.deep * on > 0)) return;
            const a = S.lies[g.kind] === 'tibia' ? J[3] : J[4], b = J[6];
            pond.foot({ x: 0.5 * (a.x + b.x), z: 0.5 * (a.z + b.z), dx: b.x - a.x, dz: b.z - a.z, half: Math.max(0.3, 0.46 * Math.hypot(b.x - a.x, b.z - a.z)), deep: f.deep * on });
        });
        for (const e of events) {
            const age = t - e.t; if (age < 0) break; if (age > 1.2) continue;
            const x = e.x + current[0] * age, z = e.z + current[1] * age;
            if (e.kind === 'ring') pond.ring({ x, z, age, lift: e.lift, kick: e.kick, dx: e.dx, dz: e.dz, lean: e.lean });
            else if (age < e.life) { const k = 0.28 * (1 - Math.exp(-age / 0.28)); pond.whirl({ x: x + e.vx * k, z: z + e.vz * k, r: e.r * (1 + 0.5 * age), deep: e.deep * sm(age / 0.03) * Math.pow(1 - age / e.life, 1.5) }); }
        }
        const place = (a) => { const q = carryP(v2.set(a[0], a[1] + AXIS, a[2]).clone()); return [q.x, Math.max(q.y, 0), q.z]; }, low = (q) => [q.x, Math.max(q.y, 0), q.z];
        for (const [a, b, ra, rb] of BODY) pond.shade({ a: place(a), b: place(b), ra, rb });
        for (const g of legs) for (let i = 1, J = joints[g.k], r = THICK[g.kind]; i < 6; i++) pond.shade({ a: low(J[i]), b: low(J[i + 1]), ra: r[i - 1], rb: r[i] });
    }

    const api = {
        record: S, legs, joints, marks,
        get pond() { return pond; }, set pond(p) { pond = p; },
        get length() { return end; },
        /** a whole list of acts from time 0 */
        programme(list) { marks.length = 0; L.length = 0; strokes = []; jumps = []; cleans = []; signals = []; current = [0, 0]; from = { x: 0, z: 0, a: 0 }; Object.assign(st, { x: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, n: 0 }); for (const a of list) { marks.push(now()); act(a); } end = now(); leave(); return api; },
        /** one act more, begun at `t` (or when the last one is over) */
        do(a, t = null) { if (t != null && t > now()) wait(t - now()); marks.push(now()); act(a); end = now(); leave(); return api; },
        where(t) { const p = at(t), b = bodyAt(t); return { x: p.x, z: p.z, heading: p.a / D2R, vx: p.vx, vz: p.vz, speed: Math.hypot(p.vx, p.vz), y: AXIS + b.y }; },
        /** waves that are not its own: a function (x, z, t) -> mm the skin stands higher there */
        lifts(f) { outside.push(f); return api; },
        strokes: () => strokes, jumps: () => jumps, events: () => events, foot: (i, t) => footAt(legs[i], t),
        update(t) { const F = pose(t); if (pond) tell(t, F); },
    };
    api.programme(programme ?? [{ at: [0, 0], heading: 0 }, { stand: DT }]);
    return api;
}
