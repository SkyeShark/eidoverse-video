// squamate.js: HOW A LONG LOW LIZARD LIVES. For a glb whose record says motion: { case: 'squamate', squamate: { her numbers } }, its joints level at rest (every rest turn the unit one).
//
//   const c = await Bestiary.create({ species: 'alligator_lizard' });
//   c.speed(0.04);  c.turn(0.4);  c.walkTo(x, z);       she goes step by step, belly just off the ground, every foot stays where it came down
//   c.flee(x, z);   c.flee({ from: [x, y, z] });        legs laid back along her, she is gone like a snake; also whenever c.speed() is more than her legs can do
//   c.bask(true);   c.threaten({ from: [x, y, z] });    flat and wide on a warm stone; mouth open, broadside
//   c.look(x, y, z);  c.look(null);  c.tongue();  c.blink();        one eye turned to it, her head cocked; the tongue; the lids, from below
//   c.perch({ path, radius, at });                      in twigs, her tail wound round one (runtime/twig_hold.js)
//   c.dropTail({ at: 0.18 });  c.grab([x, y, z]);       the tail comes off at one of its rings and goes on by itself (runtime/tail_off.js)
// Speeds in metres a second at the size she is shown, turns in radians a second. Everything is a function of time and of the orders given: a moment can be asked for again (an order changes only what comes after it).
//
// THE GLIDE. The heading of every place of the body is a function of (way she has made - how far that place lies behind her snout): so each place runs through where the one before it was, as a snake's does. Growing swing toward the tail makes the
// rear slide a little outward. Where all of her goes then is not drawn but found: sixty times a second the body is laid down in its new shape at the place and turn where it rubs least over the ground, sliding along itself nine times more easily than
// sideways. The same small sum moves the shed tail.
import { tailCraft } from './tail_off.js';
import { twigHold } from './twig_hold.js';
const THREE = globalThis.THREE;
const DT = 1 / 60, TAU = Math.PI * 2, RAD = Math.PI / 180, KEEP = 3600;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => a - TAU * Math.round(a / TAU), mix = (a, b, k) => a + (b - a) * k, frac = (x) => x - Math.floor(x);
export const soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
export function chance(i, seed) {
    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16;
    return (x >>> 8) / 16777216;
}

/** a smooth line through marks that never swings past them */
export function curve(xs, ys) {
    const n = xs.length, h = [], d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { h.push(xs[i + 1] - xs[i]); d.push((ys[i + 1] - ys[i]) / h[i]); }
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
    const end = (h0, h1, d0, d1) => { let v = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); if (v * d0 <= 0) v = 0; else if (d0 * d1 < 0 && Math.abs(v) > 3 * Math.abs(d0)) v = 3 * d0; return v; };
    if (n > 2) { m[0] = end(h[0], h[1], d[0], d[1]); m[n - 1] = end(h[n - 2], h[n - 3], d[n - 2], d[n - 3]); } else m[0] = m[1] = d[0];
    return (x) => {
        x = clamp(x, xs[0], xs[n - 1]);
        let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
        const t = (x - xs[i]) / h[i], u = 1 - t;
        return ys[i] * u * u * (1 + 2 * t) + ys[i + 1] * t * t * (3 - 2 * t) + h[i] * (m[i] * u * u * t - m[i + 1] * t * t * u);
    };
}

/** a body of joined pieces that lies on the ground and has taken a new shape: where does it come to lie? was, now: [x, z, ...] of the pieces' middles (now: about its own middle), dir: their headings, w: how heavily each lies. It rubs `grip` times harder
 *  sideways than along itself. -> [x, z, turn] */
export function settle(was, now, dir, w, grip) {
    let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, p = 0, q = 0, r = 0;                 // the sum's symmetrical matrix [a b c; b d e; c e f] and right side
    for (let i = 0; i < dir.length; i++) {
        const s = Math.sin(dir[i]), k = Math.cos(dir[i]), x = now[2 * i], z = now[2 * i + 1], ex = x - was[2 * i], ez = z - was[2 * i + 1];
        const xx = w[i] * (s * s + grip * k * k), xz = w[i] * (1 - grip) * s * k, zz = w[i] * (k * k + grip * s * s);
        const jx = z, jz = -x, mx = xx * jx + xz * jz, mz = xz * jx + zz * jz, vx = xx * ex + xz * ez, vz = xz * ex + zz * ez;
        a += xx; b += xz; d += zz; c += mx; e += mz; f += jx * mx + jz * mz; p -= vx; q -= vz; r -= jx * vx + jz * vz;
    }
    const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C || 1e-12;
    return [(A * p + B * q + C * r) / D, (B * p + (a * f - c * c) * q + (b * c - a * e) * r) / D, (C * p + (b * c - a * e) * q + (a * d - b * b) * r) / D];
}

/** an order that is on or off (or a number), reached softly in `dur` seconds from wherever it was */
function going(list, t, dur) {
    let from = 0, to = 0, t0 = -1e9;
    const val = (x) => from + (to - from) * soft(0, 1, (x - t0) / dur);
    for (const k of list) { if (k.t > t) break; const v = val(k.t); from = v; to = k.v; t0 = k.t; }
    return val(t);
}

export function squamateMotion(gltf, bones, group, sp, opts = {}) {
    const J = gltf.parser?.json || {}, B = J.extras?.bestiary || gltf.userData?.bestiary || {}, R = B.motion?.squamate, V3 = THREE.Vector3, Qt = THREE.Quaternion;
    if (!R) throw new Error('[squamate] the glb brings no numbers (extras.bestiary.motion.squamate)');
    const U = R.mm, seed = opts.seed ?? 1, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), carry = bones.get('root'), lively = opts.lively !== false;
    const M = () => U * (group.scale.x || 1);                                          // metres of the scene a millimetre of hers
    const rest = new Map([...bones].map(([n, b]) => [n, b.position.clone()])), place = new Map();
    const placed = (n) => { if (place.has(n)) return place.get(n); const b = bones.get(n), p = rest.get(n).clone().divideScalar(U); if (b.parent?.isBone) p.add(placed(b.parent.name)); place.set(n, p); return p; };      // where a joint lies at rest, mm
    for (const n of bones.keys()) placed(n);

    // ------------------------------------------------------------------------------------------- the long axis: hips, trunk, neck, head; then the tail
    const front = R.front, rear = R.rear, NF = front.length, names = [...front, ...rear], N = names.length, HB = R.at;
    const P0 = names.map((n) => placed(n).clone()), S = new Float64Array(N), SM = new Float64Array(N), LEN = new Float64Array(N);       // places behind the snout: the joint; the middle of the piece it holds; that piece's length
    const over = (j) => (j === 0 ? -1 : j === NF ? 0 : j - 1), tip = { s: R.length }, W = R.walk, G = R.glide;
    const wA = new Float64Array(N), wB = new Float64Array(N), stood = new Float64Array(N), swing = new Float64Array(N), ahead = new Float64Array(N), behind = new Float64Array(N), girth = new Float64Array(N), down = new Float64Array(N);
    const raise = {}, bent = {}; for (const k of ['stand', 'walk', 'glide', 'bask', 'threat']) if (R[k]?.raise_) raise[k] = new Float64Array(N); for (const k of ['bask', 'threat']) if (R[k]) bent[k] = new Float64Array(N);
    const thick = Float64Array.from(R.thick);
    /** everything that is asked along the axis, from where the joints lie at rest. gone: from this joint on she has no tail */
    function measure(gone = N) {
        for (let j = 0; j < N; j++) S[j] = R.snout - P0[j].z;
        for (let j = 0; j < N; j++) { const e = j < NF ? (j + 1 < NF ? S[j + 1] : 0) : (j + 1 < N ? S[j + 1] : tip.s); LEN[j] = Math.abs(e - S[j]); SM[j] = (S[j] + e) / 2; }
        const line = (ys, to, f = 1) => { const g = curve(HB, ys); for (let j = 0; j < N; j++) to[j] = g(clamp(SM[j], HB[0], HB[HB.length - 1])) * f; }, g = curve(G.swing.map((q) => q[0]), G.swing.map((q) => q[1]));
        line(W.wave.map((a, i) => a * Math.cos(TAU * W.lag[i])), wA, RAD); line(W.wave.map((a, i) => a * Math.sin(TAU * W.lag[i])), wB, RAD); line(R.stand.bend, stood, RAD);
        for (const k in raise) line(R[k].raise_, raise[k], RAD); for (const k in bent) line(R[k].bend, bent[k], RAD);
        for (let j = 0; j < N; j++) {
            swing[j] = g(SM[j]) * RAD; girth[j] = j < gone ? thick[j] ** 2 * LEN[j] : 0; down[j] = 1 - soft(116, 176, S[j]);                       // (the hips may stand higher than the tail lies: it comes down over this stretch)
            ahead[j] = j < NF ? clamp((S[1] - S[j]) / (S[1] - S[NF - 1]), 0, 1) : 0; behind[j] = j >= NF ? soft(S[0], S[0] + 110, SM[j]) : 0;                     // how much of a turn's lean each place takes, before and behind the hips
        }
    }
    measure();
    const ref = names.indexOf('spine_5') >= 0 ? names.indexOf('spine_5') : Math.floor(NF / 2), back = R.middle - S[ref], z70 = R.snout - R.middle;

    /** headings -> the middles of all pieces on the ground, about the middle of the body */
    function lay(th, out) {
        let x = 0, z = 0;
        const rx = [0, 0], put = (j, x0, z0, k) => { out[2 * j] = x0 + k * Math.sin(th[j]) * LEN[j] / 2; out[2 * j + 1] = z0 + k * Math.cos(th[j]) * LEN[j] / 2; };
        for (let j = 0; j < NF; j++) { put(j, x, z, 1); if (j === ref) { rx[0] = x - back * Math.sin(th[j]); rx[1] = z - back * Math.cos(th[j]); } x += Math.sin(th[j]) * LEN[j]; z += Math.cos(th[j]) * LEN[j]; }
        const g = S[NF] - S[0];
        x = -g * Math.sin(th[0]); z = -g * Math.cos(th[0]);
        for (let j = NF; j < N; j++) { put(j, x, z, -1); x -= Math.sin(th[j]) * LEN[j]; z -= Math.cos(th[j]) * LEN[j]; }
        for (let j = 0; j < N; j++) { out[2 * j] -= rx[0]; out[2 * j + 1] -= rx[1]; }
        return out;
    }

    // ------------------------------------------------------------------------------------------- legs
    const legs = R.legs.map((c) => {
        const a = c.name.split('_')[0], k = c.side === 'R' ? -1 : 1, [p0, p1, p2] = c.joints.slice(0, 3).map(placed), on = names.indexOf(bones.get(c.joints[0]).parent.name), h = R.stand.feet[c.name], bk = R.bask?.feet?.[c.name];
        const d1 = p1.clone().sub(p0).normalize(), d2 = p2.clone().sub(p1).normalize(), hinge = new V3().crossVectors(d1, d2).normalize();
        const frame = (u, v) => new THREE.Matrix4().makeBasis(u, v, new V3().crossVectors(u, v)), inv = (m) => m.invert();
        const flip = new V3(k, 1, 1), from = (r) => new V3(...r).multiply(flip);
        return { name: c.name, a, k, on, roll: placed(c.toes[2][0]).clone().sub(p2), toe: new V3(R.toes[a][2][0] * k, 0, R.toes[a][2][2]).normalize(), j: c.joints.slice(0, 3).map((n) => bones.get(n)), p0, l1: p0.distanceTo(p1), l2: p1.distanceTo(p2), y: p2.y, r1: inv(frame(d1, hinge)), r2: inv(frame(d2, hinge)), root: p0.z - z70,
            phase: W.phase[c.name], duty: W.duty[a], home: { x: h[0], z: h[1] - z70, h: h[2] * RAD * k }, bask: bk && { x: bk[0], z: bk[1] - z70, h: bk[2] * RAD * k }, mid: { x: k * W.reach[a][0], z: p0.z - z70 + W.reach[a][1] }, lift: W.lift[a], out: W.out[a], pole: from(W.pole[a]),
            // laid back: hand or foot goes on in the line of forearm or shank (open: how much of the way there, then how far it rolls about that line), the limb's root sinks a little into her side
            fold: { beside: R.fold[a].beside, pole: from(R.fold[a].pole).normalize(), sink: from(R.fold[a].sink ?? [0, 0, 0]), open: new Qt().setFromAxisAngle(d2, k * R.fold[a].open[1] * RAD).multiply(new Qt().slerp(new Qt().setFromUnitVectors(new V3(R.toes[a][2][0] * k, 0, R.toes[a][2][2]).normalize(), d2), R.fold[a].open[0])) }, frame,
            toes: (c.toes || []).map((t, i) => { const d = R.toes[a][i]; return { ahead: d[2] / Math.hypot(d[0], d[2]), j: t.map((n) => bones.get(n)), ax: new V3(d[2], 0, -d[0] * k), side: (i - 2) / 2 }; }) };
    });
    const girdles = [...new Set(legs.map((l) => l.on))];

    // ------------------------------------------------------------------------------------------- orders and the state they lead to, sixty steps a second
    const cmds = [{ t: -1e9, v: 0, w: 0, to: null }], told = { bask: [], threat: [], looks: [], tongue: [], blink: [] };
    let lastT = 0, C = null, first = 0;
    const local = (p) => { group.updateMatrix(); return new V3(p.x ?? p[0], p.y ?? (p.length > 2 ? p[1] : 0), p.z ?? p[p.length - 1]).applyMatrix4(group.matrix.clone().invert()).divideScalar(U); };          // a place of the scene in her own millimetres
    const at = (t) => { let i = cmds.length - 1; while (i > 0 && cmds[i].t > t) i--; return cmds[i]; };
    function forget(t) { if (C) C.length = Math.min(C.length, Math.max(1, Math.floor(t / DT) + 1 - first)); }
    function push(list, v) { while (list.length && list[list.length - 1].t > lastT) list.pop(); list.push({ t: lastT, v }); forget(lastT); }
    function order(o) {
        const t = lastT, c = { ...at(t), t };
        while (cmds.length > 1 && cmds[cmds.length - 1].t >= t) cmds.pop();
        if (o.speed != null) { c.v = o.speed / M(); if (c.to && state(t).a.d === at(t).t) c.to = null; }                         // (she had come there: a new speed is a new errand)
        if (o.turn != null) { c.w = o.turn; c.to = null; }
        if (o.to) { const p = local(o.to); c.to = { x: p.x, z: p.z, near: (o.near ?? 0.04 * M() * 1000) / M() }; if (o.speed == null && !c.v) c.v = W.speed; }
        if (o.away) { const p = local(o.away), s = state(t), a = Math.atan2(s.x - p.x, s.z - p.z) + (o.swerve ?? 0), far = o.far ? o.far / M() : 900; c.to = { x: s.x + Math.sin(a) * far, z: s.z + Math.cos(a) * far, near: 40 }; }
        if (c.v > 0 && told.bask.length && told.bask[told.bask.length - 1].v) push(told.bask, 0);
        if (c.v > 0 && told.threat.length && told.threat[told.threat.length - 1].v) push(told.threat, 0);
        cmds.push(c); forget(t);
    }
    const out = (s, x, z) => { const c = Math.cos(s.H), n = Math.sin(s.H); return { x: s.x + x * c + z * n, z: s.z - x * n + z * c }; };
    const tmp = new Float64Array(2 * N), tmp2 = new Float64Array(2 * N), abs1 = new Float64Array(N), abs2 = new Float64Array(N), at0 = (th, j) => { const p = lay(th, tmp); return [p[2 * j] - (j < NF ? 1 : -1) * Math.sin(th[j]) * LEN[j] / 2, p[2 * j + 1] - (j < NF ? 1 : -1) * Math.cos(th[j]) * LEN[j] / 2]; };
    const sway = (c) => girdles.reduce((n, j) => n - at0(c, j)[0] / girdles.length, 0);                                          // sideways, so that shoulders and hips keep to their own track
    const walked = (F, out_) => { const a = Math.cos(TAU * F), b = Math.sin(TAU * F); for (let j = 0; j < N; j++) out_[j] = -(wA[j] * a + wB[j] * b); return out_; };
    const lean = (v, w) => clamp(w * 0.16 * R.length / Math.max(v, 0.3 * W.speed), -1, 1);
    const start = () => {
        const o = opts.start || {}, s = { x: (o.x ?? 0) / M(), z: (o.z ?? 0) / M(), H: o.heading ?? 0, v: 0, w: 0, F: 0, d: 0, wk: 0, held: stood, c: Float64Array.from(stood), g: 0, gl: null, V: 0, b: 0, b2: 0 };
        s.x += Math.sin(s.H) * z70; s.z += Math.cos(s.H) * z70;
        s.f = legs.map((l) => ({ ...out(s, l.home.x, l.home.z), h: s.H + l.home.h, up: 0, fold: 0, u: clamp(0.5 * l.duty - (l.home.z - l.mid.z) / W.stride, 0.02, l.duty - 0.02) }));
        return s;
    };

    /** the way she is asked to go: speed wanted, how far and in which direction the goal lies */
    function wish(s, c, H) {
        let v = c.v, e = null, far = 1e9, done = s.d;
        if (c.to) { const dx = c.to.x - s.x, dz = c.to.z - s.z; far = Math.hypot(dx, dz); e = wrap(Math.atan2(dx, dz) - H); if (far < c.to.near || done === c.t) { v = 0; done = c.t; } }
        return { v, e, far, done };
    }
    const overlay = (t, k, out_) => {                                                    // poses that bend her where she stands
        const a = bent.bask ? going(told.bask, t, 2.2) * k : 0, h = told.threat, b = bent.threat ? going(h.map((q) => ({ t: q.t, v: q.v ? 1 : 0 })), t, 0.42) * k : 0, side = Math.sign(h.filter((q) => q.v && q.t <= t).at(-1)?.v ?? 1);
        for (let j = 0; j < N; j++) out_[j] = a * (bent.bask[j] - stood[j]) + b * (side * bent.threat[j] - 0.75 * stood[j]);
        return out_;
    };

    // ---------------------------------------------------------------- the glide
    const cosm = 0.90;
    function track(n, q) {                                                               // the mean way's heading where she had made q mm of it
        const T = n.gl.trk, u = T.u; let a = 0, b = n.tn - 1;
        if (q <= u[0]) return T.h[0]; if (q >= u[b]) return T.h[b];
        while (b - a > 1) { const m = (a + b) >> 1; if (u[m] > q) b = m; else a = m; }
        return mix(T.h[a], T.h[b], (q - u[a]) / Math.max(1e-9, u[b] - u[a]));
    }
    function law(n, out_) {
        const g = n.gl, fade = soft(0, 0.42, n.age), was = (s) => { if (s <= SM[NF - 1]) return g.c0[NF - 1]; for (let j = NF - 1; j > 0; j--) if (s < SM[j - 1]) return mix(g.c0[j], g.c0[j - 1], (s - SM[j]) / (SM[j - 1] - SM[j])); let p = 0; for (let j = NF; j < N; j++) { if (s < SM[j]) return mix(g.c0[p], g.c0[j], (s - SM[p]) / (SM[j] - SM[p])); p = j; } return g.c0[N - 1]; };
        for (let j = 0; j < N; j++) { const q = n.u - SM[j]; out_[j] = track(n, q) + (1 - fade) * (q < 0 ? was(-q) : g.c0[NF - 1] * soft(50, 0, q)) + n.E * swing[j] * Math.sin(TAU * q / G.wave + g.ph); }
        return out_;
    }
    function glide(s, t, c, way) {
        const n = { ...s, d: way.done, wk: 0 };
        let g = s.gl;
        if (!g) {                                                                       // she starts: the curve she lies in is the first piece of her track
            const o = overlay(t, 1, abs2), k = s.wk, sh = sway(s.c) * k;
            n.x += sh * Math.cos(s.H); n.z -= sh * Math.sin(s.H);
            const c0 = Float64Array.from(s.c, (v, j) => v + o[j]);
            let a = 0, b = 0;
            for (let j = 0; j < N; j++) { const w = c0[j] * swing[j] * LEN[j]; a += w * Math.cos(TAU * SM[j] / G.wave); b += w * Math.sin(TAU * SM[j] / G.wave); }
            g = n.gl = { c0, ph: Math.atan2(a, -b), trk: { u: [0], h: [s.H] }, t0: t };
            Object.assign(n, { u: 0, Hm: s.H, psi: 0, ka: 0, E: 0, age: 0, tn: 1, V: Math.max(s.v, 0), c: c0 });
        }
        const was = lay(Float64Array.from(n.c, (v) => v + n.H), tmp2), want = Math.min(way.v, G.most) / cosm, brake = c.to ? Math.sqrt(2 * 5200 * Math.max(0, way.far - c.to.near)) : 1e9;
        const v = Math.min(want, brake), V = n.V + (v - n.V) * (1 - Math.exp(-DT / (v > n.V ? 0.085 : 0.11))), du = V * DT;
        const bend = way.e != null ? clamp(way.e / 95, -1 / G.tight, 1 / G.tight) : clamp(c.w / Math.max(V, 50), -1 / G.tight, 1 / G.tight), most = DT / 0.09 / G.tight;
        n.ka = n.ka + clamp(bend - n.ka, -most, most); n.Hm += n.ka * du; n.u += du; n.V = V; n.age += DT; n.E = soft(0, 0.30, n.age);
        const T = g.trk; T.u.length = T.h.length = n.tn; if (du > 1e-6) { T.u.push(n.u); T.h.push(n.Hm); n.tn++; }
        law(n, abs1); for (let j = 0; j < N; j++) abs1[j] += n.psi;
        const now = lay(abs1, tmp), r = settle(was, now, abs1, girth, G.grip);
        n.x += r[0]; n.z += r[1]; n.psi += r[2];
        n.H = track(n, n.u - R.middle) + n.psi;
        n.c = Float64Array.from(abs1, (a) => a + r[2] - n.H);
        n.v = V * cosm; n.w = 0; n.g = Math.min(1, s.g + DT / 0.12); n.b = n.b2 = 0;
        n.f = s.f.map((f, i) => ({ ...f, fold: Math.min(1, f.fold + (n.age > (legs[i].a === 'leg' ? 0.045 : 0) ? DT / R.fold.away : 0)) }));
        if (v < 1 && V < 14) {                                                          // she has come to rest: she lies as she lies, the legs come out again
            n.held = n.c; n.gl = null; n.V = 0; n.v = 0; n.F = s.F; n.rest = t;
            n.f = n.f.map((f, i) => { const l = legs[i], p = under(n, l, l.home, 1); return { ...p, h: n.H + 0.8 * n.c[l.on] + l.home.h, up: 0, u: 0.4 * l.duty, fold: f.fold }; });
        }
        return n;
    }

    // ---------------------------------------------------------------- the walk
    const turned = (l, bl) => { const p = [1, -1].map((k) => { for (let j = 0; j < N; j++) abs2[j] = k * W.lean * RAD * ahead[j]; const q = at0(abs2, l.on); return [q[0] + Math.cos(abs2[l.on]) * l.mid.x + Math.sin(abs2[l.on]) * (l.mid.z - l.root), q[1] - Math.sin(abs2[l.on]) * l.mid.x + Math.cos(abs2[l.on]) * (l.mid.z - l.root)]; }); return { x: 0.5 * (p[0][0] - p[1][0]) * bl, z: 0.5 * (p[0][1] - p[1][1]) * bl }; };
    for (const l of legs) { const q = turned(l, 1); l.lean = q; l.leanH = W.lean * RAD * ahead[l.on]; }
    /** where a foot belongs under her: p (a place about her middle, as if she lay straight), carried along by the curve she lies in as far as that is not her walk's own wave */
    function under(s, l, p, k = 1 - s.wk) {
        let x = p.x, z = p.z;
        if (k > 0) { const j = l.on, c = s.bent ?? s.c, q = at0(c, j), a = c[j] * 0.8, dx = p.x, dz = p.z - l.root, gx = q[0] + dx * Math.cos(a) + dz * Math.sin(a), gz = q[1] - dx * Math.sin(a) + dz * Math.cos(a); x = mix(x, gx, k); z = mix(z, gz, k); }
        return out(s, x, z);
    }
    function step(s, t) {
        const c = at(t), way = wish(s, c, s.gl ? s.Hm + s.psi : s.H), lies = going(told.bask, t, 2.2);
        if (s.gl || way.v > G.over) return glide(s, t, c, way);
        const most = Math.max(s.v, 0.15 * W.speed) / (0.16 * R.length);
        let v_ = Math.min(way.v, W.most), w = clamp(c.w, -most, most);
        if (way.e != null) { if (!v_) w = 0; else { w = clamp(way.e / 0.45, -most, most); v_ *= Math.max(0.35, Math.cos(clamp(way.e, -1.4, 1.4))); } }
        if (s.f.some((f) => f.fold > 0.02)) v_ = 0;                                       // first the legs, then on
        if (s.v < 0.1 * W.speed) w *= s.v / (0.1 * W.speed);
        const v1 = s.v + (v_ - s.v) * DT / 0.22, w1 = s.w + (w - s.w) * DT / 0.55, H = s.H + w1 * DT, bl = lean(v1, w1), often = 1 + 0.6 * Math.abs(bl), dF = v1 * DT / W.stride * often;
        const n = { x: s.x + Math.sin(H) * v1 * DT, z: s.z + Math.cos(H) * v1 * DT, H, v: v1, w: w1, F: s.F + dF, d: way.done, g: Math.max(0, s.g - DT / 0.30), gl: null, V: 0, rest: s.rest, held: s.held, wk: Math.min(1, s.wk + v1 * DT / (1.1 * W.stride)), b: s.b + (bl - s.b) * DT / 0.10, b2: s.b2 + (s.b - s.b2) * DT / 0.35 };
        walked(n.F, abs1);
        const k = soft(0, 1, n.wk);
        n.c = Float64Array.from(abs1, (a, j) => mix(n.held[j], a, k) + W.lean * RAD * (n.b * ahead[j] - 0.8 * n.b2 * behind[j]) * soft(0, 0.2, v1 / W.speed));
        if (v1 < 0.02 * W.speed && s.v >= 0.02 * W.speed) { const sh = sway(n.c) * soft(0, 1, n.wk); n.x += sh * Math.cos(H); n.z -= sh * Math.sin(H); n.held = n.c; n.wk = 0; }                                   // she stands: she stays in the curve she stands in
        const go = soft(0.04, 0.55, v1 / W.speed), goes = v1 > 0.06 * W.speed, tense = going(told.threat.map((q) => ({ t: q.t, v: q.v ? 1 : 0 })), t + 0.15, 0.42), posed = lies > 0 || tense > 0;
        if (posed) { overlay(t + 0.15, 1, abs2); n.bent = Float64Array.from(n.c, (v, j) => v + abs2[j]); } else n.bent = null;
        let busy = s.f.filter((f) => f.up).length - (tense > 0 ? 1 : 0);                                     // (in a hurry two at once)
        const where = (p, l, g) => { const a = l.home, m = l.mid, b = l.bask ?? a, hx = mix(a.x, b.x, lies), hz = mix(a.z, b.z, lies); return under(p, l, { x: mix(hx, m.x, g) + l.lean.x * bl, z: mix(hz, m.z, g) + l.lean.z * bl }, (1 - k) * 1.0); };
        n.f = legs.map((l, i) => {
            const o = s.f[i];
            if (o.fold > 0) return { ...o, fold: Math.max(0, o.fold - (t - (s.rest ?? -9) > (l.a === 'leg' ? 0.10 : 0) ? DT / R.fold.back : 0)) };
            const off = frac(n.F - l.phase) - o.u;                                       // (a foot that had to step out of its turn finds back to it over a few strides)
            let u = o.u + dF * (1 + clamp(2 * (off - Math.round(off)), -0.35, 0.35));
            if (!o.up) {
                const m = where(n, l, go), dx = o.x - m.x, dz = o.z - m.z;
                if (goes) { const q = at0(n.c, l.on), y = n.c[l.on], ox = l.p0.x, oz = l.p0.z - P0[l.on].z, e = out(n, q[0] + ox * Math.cos(y) + oz * Math.sin(y) + sway(n.c) * k, q[1] - ox * Math.sin(y) + oz * Math.cos(y)), up_ = l.p0.y + W.height - l.y, most_ = Math.sqrt((0.97 * (l.l1 + l.l2)) ** 2 - up_ * up_); if (Math.hypot(o.x - e.x, o.z - e.z) > most_ + 1.5 - 2.4 * Math.abs(bl)) u = Math.max(u, l.duty); }
                if (Math.hypot((dx * Math.sin(H) + dz * Math.cos(H)) / (0.60 * W.stride * l.duty), (dx * Math.cos(H) - dz * Math.sin(H)) / (0.22 * W.stride)) > 1) u = Math.max(u, l.duty);
                if (!goes && busy <= 0 && Math.hypot(dx, dz) > 2.4) { u = l.duty; busy++; }                                    // standing, one foot after another finds its better place
                else if (u < l.duty || !goes) return { ...o, u: Math.min(u, l.duty) };
            } else if (v1 < 0.6 * W.speed) u = Math.max(u, o.u + (1 - l.duty) * DT / (tense > 0 ? 0.15 : 0.28));
            if (u >= 1) return { x: o.to.x, z: o.to.z, h: o.to.h, up: 0, u: u - 1, fold: 0 };
            const wait = Math.min(1.2 * W.stride / W.speed, (1 - u + 0.5 * l.duty) * W.stride / (Math.max(v1, 0.05 * W.speed) * often)), a = H + 0.5 * w1 * wait;
            const A = where({ ...n, x: n.x + Math.sin(a) * v1 * wait, z: n.z + Math.cos(a) * v1 * wait, H: H + w1 * wait }, l, 1), D = where(n, l, 0), hh = mix(mix(l.home.h, (l.bask ?? l.home).h, lies), 0, go);
            const to = { x: mix(D.x, A.x, go), z: mix(D.z, A.z, go), h: H + w1 * wait * go + l.leanH * bl + hh + (1 - k) * 0.8 * (n.bent ?? n.c)[l.on] * (1 - go) }, up = Math.max(1e-6, (u - l.duty) / (1 - l.duty)), q = o.up ? clamp(1.6 - 1.8 * up, 0, 1) : 1;
            return { x: o.x, z: o.z, h: o.h, u, up, fold: 0, to: o.up ? { x: mix(o.to.x, to.x, q), z: mix(o.to.z, to.z, q), h: mix(o.to.h, to.h, q) } : to };
        });
        return n;
    }
    function state(t) {
        const n = Math.max(0, t) / DT, i = Math.floor(n), k = n - i;
        if (!C || i < first) { C = [start()]; first = 0; }
        while (C.length + first < i + 2) { C.push(step(C[C.length - 1], (C.length - 1 + first) * DT)); if (C.length > 1.3 * KEEP) { const cut = C.length - KEEP; C.splice(0, cut); first += cut; } }
        const a = C[i - first], b = C[i + 1 - first], o = { a, b, k };
        for (const q of ['x', 'z', 'v', 'w', 'F', 'g', 'wk']) o[q] = mix(a[q], b[q], k);
        o.H = a.H + wrap(b.H - a.H) * k;
        return o;
    }

    // ------------------------------------------------------------------------------------------- small motions that come by themselves, each by its own dice
    const every = (t, T, salt) => { const k = Math.floor(t / T), a = (k + 0.1 + 0.75 * chance(k, salt + seed)) * T; return a <= t ? t - a : t - (k - 1 + 0.1 + 0.75 * chance(k - 1, salt + seed)) * T; };      // seconds since the last of them
    const held = (t, T, salt, of) => { const k = Math.floor(t / T), a = (k + 0.1 + 0.75 * chance(k, salt + seed)) * T, g = (i) => of(i); return a <= t ? mix(g(k - 1), g(k), ease((t - a) / 0.14)) : g(k - 1); };       // a glance: held, then in a seventh of a second to the next
    const lick = (d) => (d < 0 || d > 1.15 ? null : { out: ease(d / 0.26) * (1 - ease((d - 0.72) / 0.30)), jaw: soft(0, 0.16, d) * soft(1.15, 0.92, d), dip: soft(0.16, 0.36, d) * soft(0.62, 0.50, d) - 0.9 * soft(0.50, 0.66, d) * soft(0.95, 0.78, d) });
    const wink = (d) => (d < 0 || d > 0.34 ? 0 : soft(0, 0.085, d) * soft(0.34, 0.17, d));
    const Q = names.map(() => new Qt()), O = names.map(() => new V3()), th = new Float64Array(N), li = new Float64Array(N), ro = new Float64Array(N), ex = new Float64Array(N);
    const q1 = new Qt(), q2 = new Qt(), q3 = new Qt(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), m1 = new THREE.Matrix4(), probe = { feet: legs.map((l) => ({ name: l.name })) }, turn = (o, ax, a) => o.setFromAxisAngle(ax, a);
    const extra = [], first_ = [], tails = [];                                             // whoever else wants a word after the axis is laid (perch, tail); what is done once, before the first picture; tails that lie about

    function motion(t) {
        lastT = t;
        while (first_.length) first_.shift()();
        const s = state(t), A = s.a, Bs = s.b, k = s.k, g = soft(0, 1, s.g), go = soft(0.04, 0.55, s.v / W.speed) * (1 - g), glides = Bs.gl ? 1 : 0;
        const lies = going(told.bask, t, 2.2), angry = going(told.threat.map((q) => ({ t: q.t, v: q.v ? 1 : 0 })), t, 0.42), still = (1 - g) * (1 - go);
        overlay(t, 1 - glides, ex);
        for (let j = 0; j < N; j++) th[j] = mix(A.c[j], Bs.c[j], k) + ex[j];
        // ---- how high she carries herself
        const breathing = R.breath.every * (1 + 0.5 * lies), air = 0.5 - 0.5 * Math.cos(TAU * t / breathing), breath = air ** 1.6, bob = W.bob * Math.cos(2 * TAU * s.F) * go;
        let high = mix(mix(R.stand.height, W.height, soft(0, 0.7, go)), G.height, g) + bob + 0.10 * breath * still;
        if (R.bask) high = mix(high, R.bask.height, lies * (1 - g)); if (R.threat) high = mix(high, R.threat.height, angry * (1 - g));
        for (let j = 0; j < N; j++) {
            let a = mix(mix(raise.stand[j], raise.walk[j], soft(0, 0.7, go)), raise.glide[j], g);
            if (R.bask) a = mix(a, raise.bask[j], lies * (1 - g)); if (R.threat) a = mix(a, raise.threat[j], angry * (1 - g));
            li[j] = a;
            ro[j] = (W.roll * RAD * go * Math.cos(TAU * (s.F - (j < NF ? 0.5 - 0.5 * soft(60, 110, SM[j]) : 0.1)))) * (j < NF ? 1 : 1 - soft(120, 160, SM[j]));
        }
        for (let j = NF; j < N; j++) li[j] += Math.atan2(high * (down[j] - (j + 1 < N ? down[j + 1] : 0)), LEN[j]);                      // the tail comes down to the ground behind the hips, whatever their height
        // ---- where she looks: glances of her own, or what she was told to look at (with the eye of that side: a lizard's eyes look sideways)
        const calm = lively ? (1 - g) * (1 - 0.75 * lies) * (1 - angry) : 0, G1 = (salt, a, b) => (i) => a + (b - a) * chance(i, salt + seed);
        let yaw = calm * RAD * held(t, 1.7, 11, G1(12, -20, 20)), pitch = calm * RAD * held(t, 1.7, 11, G1(13, -5, 9)), roll = calm * RAD * held(t, 1.7, 11, (i) => (chance(i, 14 + seed) < 0.28 ? 17 * Math.sign(chance(i, 15 + seed) - 0.5) : 5 * (chance(i, 15 + seed) - 0.5)));
        const seen = told.looks.filter((q) => q.t <= t).at(-1), prev = told.looks.filter((q) => q.t <= t).at(-2);
        const toward = (q) => {                                                          // the head's turn, nod and tilt that bring one eye onto a place
            if (!q?.v) return null;
            const e = out(s, 0, 57), dx = q.v.x - e.x, dz = q.v.z - e.z, a = wrap(Math.atan2(dx, dz) - s.H), far = Math.hypot(dx, dz), el = Math.atan2(q.v.y - 9, far), side = Math.sign(Math.sin(a)) || 1, off = q.v.both ? 0 : 58 * RAD;
            return { y: clamp(wrap(a - side * off), -58 * RAD, 58 * RAD), p: clamp(el * 0.24, -0.25, 0.22), r: side * clamp(el * 0.55, -0.20, 0.38) };
        };
        const T1 = toward(seen), T0 = toward(prev), kk = seen ? ease((t - seen.t) / 0.19) : 0;
        if (seen) { const a = T0 ?? { y: yaw, p: pitch, r: roll }, b = T1 ?? { y: yaw, p: pitch, r: roll }; yaw = mix(a.y, b.y, kk); pitch = mix(a.p, b.p, kk); roll = mix(a.r, b.r, kk); }
        const still_ = 1 - g; yaw *= still_; pitch *= still_; roll *= still_;
        for (const [i, w] of [[3, 0.18], [2, 0.45], [1, 1]]) { const j = NF - i; th[j] += yaw * w; li[j] += pitch * w; ro[j] += roll * w; }
        // ---- the axis
        for (let j = 0; j < N; j++) {
            Q[j].copy(turn(q1, Y, th[j])).multiply(turn(q2, X, -li[j])).multiply(turn(q3, Z, ro[j]));
            const p = over(j); if (p < 0) O[j].copy(P0[j]); else O[j].copy(P0[j]).sub(P0[p]).applyQuaternion(Q[p]).add(O[p]);
        }
        v1.set(0, 0, z70 - P0[ref].z).applyQuaternion(Q[ref]).add(O[ref]);
        const sw = girdles.reduce((n, j) => n - (O[j].x - v1.x) / girdles.length, 0) * soft(0, 1, s.wk) * (1 - glides), dx = -v1.x + sw, dz = z70 - v1.z;
        for (const o of O) { o.x += dx; o.y += high; o.z += dz; }
        // ---- where each foot is: standing where it came down, or on its way through the air; a limb that would have to be longer than it is draws her over that foot, a few millimetres
        const cH = Math.cos(s.H), sH = Math.sin(s.H), inHer = (x, z, y, o) => { const dx_ = x - s.x, dz_ = z - s.z; return o.set(dx_ * cH - dz_ * sH, y, dx_ * sH + dz_ * cH + z70); };
        const F = legs.map((l, i) => {
            const a = A.f[i], b = Bs.f[i], p = new V3();
            // the heel comes up first: hand and foot roll over the knuckles, the toes stay flat where they lie (roll: how far wrist or ankle has gone from where it stood)
            const rolled = (deg, yaw) => { const y = yaw - s.H, r = l.roll.clone().applyAxisAngle(X, deg * RAD); return l.roll.clone().sub(r).applyAxisAngle(Y, y); }, HEEL = 27;
            if (!b.up) { const u = (a.up ? b.u : mix(a.u, b.u, k)) / l.duty, he = go * Math.max(0, (u - 0.70) / 0.30), tilt = HEEL * he * he * (3 - 2 * he); inHer(b.x, b.z, l.y, p).add(rolled(tilt, b.h)); return { p, h: b.h, tilt, flat: tilt, curl: 0, fold: ease(mix(a.fold, b.fold, k)), up: 0 }; }
            const w = mix(a.up <= b.up ? a.up : 0, b.up, k), e = ease(w), hh = l.lift * (0.35 + 0.65 * go), side = l.k * l.out * Math.sin(Math.PI * w) * (0.3 + 0.7 * go), h = b.h + wrap(b.to.h - b.h) * e - l.k * 14 * RAD * Math.sin(Math.PI * w) * go, tilt = (HEEL * (1 - ease(w / 0.55)) - 9 * Math.sin(Math.PI * w) * w) * go;
            inHer(mix(b.x, b.to.x, e) + cH * side, mix(b.z, b.to.z, e) - sH * side, l.y + hh * Math.sin(Math.PI * Math.min(1, 1.04 * w)) ** 1.3 * (1 - 0.25 * w), p).addScaledVector(rolled(HEEL * go, b.h), 1 - ease(w / 0.75));
            return { p, h, tilt, flat: HEEL * go * (1 - ease(w / 0.22)), curl: 26 * Math.sin(Math.PI * Math.min(1, 1.15 * w)) ** 2 * (1 - w), fold: ease(mix(a.fold, b.fold, k)), up: 1, w };
        });
        const hips = legs.map((l) => new V3().copy(l.p0).sub(P0[l.on]).applyQuaternion(Q[l.on]).add(O[l.on]));
        legs.forEach((l, i) => { const f = F[i]; if (!f.up) return; const near_ = 0.60 * (l.l1 + l.l2) * Math.sqrt(Math.max(0, Math.sin(Math.PI * f.w))) - l.k * (f.p.x - hips[i].x); if (near_ > 0) f.p.x += l.k * near_; });      // (in the air it goes round the shoulder in a bow, never close under it: there the limb would fold up and snap round)
        let sx = 0, sz = 0;
        for (let r = 0; r < 12; r++) {
            let ax = 0, az = 0;
            legs.forEach((l, i) => { const f = F[i], free = 1 - f.fold; if (free <= 0) return; const x = f.p.x - hips[i].x - sx, y = f.p.y - hips[i].y, z = f.p.z - hips[i].z - sz, flat = Math.hypot(x, z), most = Math.sqrt(Math.max(1e-6, (0.97 * (l.l1 + l.l2)) ** 2 - y * y)); if (flat > most) { const q = (flat - most) / flat * free * (f.up ? 0.4 : 1); ax += x * q; az += z * q; } });
            sx += 0.5 * ax; sz += 0.5 * az;
            if (Math.abs(ax) + Math.abs(az) < 1e-5) break;
        }
        const near = 1 - g, far_ = Math.hypot(sx, sz), hold = Math.min(1, 7 / Math.max(far_, 1e-6)) * near; sx *= hold; sz *= hold;
        for (const o of O) { o.x += sx; o.z += sz; }
        const c = { t, s, O, Q, S, SM, N, NF, names, th, li, ro, high, glide: g, go, lies, angry, F, legs, look: [yaw, pitch, roll], free: false };
        for (const f of extra) f(c);
        // ---- hips and all that hangs on the axis, turned against the joint before
        const bulge = (j) => { if (j >= NF) return [1, 1]; const sj = S[j], pr = R.bask ? curveOver(sj) : 0, sw_ = R.threat ? angry * (R.threat.swell - 1) * soft(112, 96, sj) * soft(48, 60, sj) : 0, br = (R.breath.wide - 1) * breath * (1 + 0.8 * angry) * soft(100, 88, sj) * soft(50, 60, sj); const L = lies * (1 - g) * pr; return [(1 + (R.bask ? R.bask.wide - 1 : 0) * L) * (1 + br + sw_), (1 - (R.bask ? 1 - R.bask.flat : 0) * L) * (1 + 0.5 * br + sw_)]; };
        for (let j = 0; j < N; j++) {
            const b = bones.get(names[j]), p = over(j);
            if (p < 0) { b.quaternion.copy(Q[j]); b.position.copy(O[j]).multiplyScalar(U); } else {
                b.quaternion.copy(q1.copy(Q[p]).invert().multiply(Q[j]));
                b.position.copy(P0[j]).sub(P0[p]).multiplyScalar(U);
            }
            const [w, h] = bulge(j), [w0, h0] = p < 0 ? [1, 1] : bulge(p);
            b.scale.set(w / w0, h / h0, 1);
        }
        facing(lies * (1 - g));
        if (c.free) { carry.position.set(0, 0, 0); carry.quaternion.identity(); }                                       // (somebody has laid her where she is, in the group's own frame)
        else { carry.position.set((s.x - z70 * Math.sin(s.H)) * U, 0, (s.z - z70 * Math.cos(s.H)) * U); carry.quaternion.setFromAxisAngle(Y, s.H); }
        // ---- legs: to the foot's place on the ground, or folded back along her side
        const here = (sj) => { let j = sj < S[0] ? NF - 1 : N - 1; if (sj < S[0]) while (j > 0 && S[j] < sj) j--; else while (j > NF && S[j] > sj) j--; return j; };          // which piece of the axis holds that place
        const along = (sj, side, y) => { const j = here(sj), p = new V3(side, 0, S[j] - sj).applyQuaternion(Q[j]).add(O[j]); p.y = y; return p; };                      // a place beside the body: mm behind the snout, how far out, how high over the ground
        legs.forEach((l, i) => {
            const { p: v2_, h, tilt, curl, fold, up, flat = 0 } = F[i], P = O[l.on], Qg = Q[l.on], hip = v1.copy(l.p0).addScaledVector(l.fold.sink, fold).sub(P0[l.on]).applyQuaternion(Qg).add(P);
            const goal = v3.copy(v2_), pole = v4.copy(l.pole);
            if (fold > 0) { const at_ = along(l.fold.beside[0], l.k * l.fold.beside[1], l.fold.beside[2]); goal.lerp(at_, fold); goal.y += 2.2 * Math.sin(Math.PI * fold); pole.lerp(l.fold.pole, fold); }
            pole.applyQuaternion(Qg).normalize();
            const e = goal.clone().sub(hip), full = (l.l1 + l.l2) * 0.998; let d = e.length(); if (d > full) { goal.copy(hip).addScaledVector(e, full / d); d = full; } e.normalize();
            const x = (l.l1 * l.l1 - l.l2 * l.l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(l.l1 * l.l1 - x * x, 1e-9)), knee = hip.clone().addScaledVector(e, x).addScaledVector(pole.sub(e.clone().multiplyScalar(pole.dot(e))).normalize(), hgt);
            const d1 = knee.clone().sub(hip).normalize(), d2 = goal.clone().sub(knee).normalize(), hg = new V3().crossVectors(d1, d2).normalize();
            const Qu = new Qt().setFromRotationMatrix(l.frame(d1, hg).multiply(l.r1)), Ql = new Qt().setFromRotationMatrix(l.frame(d2, hg).multiply(l.r2)), Qh = F[i].Q ? F[i].Q.clone() : turn(new Qt(), Y, h - s.H).multiply(turn(q1, X, tilt * RAD));
            if (fold > 0) {                                                             // the foot trails along the body as that lies there: nothing of it goes through her side or her tail
                const q = Ql.clone().multiply(l.fold.open), way = v2.copy(l.toe).applyQuaternion(q), j = here(l.fold.beside[0] + 7); let dy = th[j] + Math.PI - Math.atan2(way.x, way.z); dy -= TAU * Math.round(dy / TAU);
                Qh.slerp(q.premultiply(turn(q1, Y, clamp(dy + l.k * 0.10, -0.9, 0.9))), fold);
            }
            l.j[0].position.copy(l.p0).sub(P0[l.on]).addScaledVector(l.fold.sink, fold).multiplyScalar(U); l.j[0].quaternion.copy(q1.copy(Qg).invert().multiply(Qu)); l.j[1].quaternion.copy(q1.copy(Qu).invert().multiply(Ql)); l.j[2].quaternion.copy(q1.copy(Ql).invert().multiply(Qh));
            const bend = mix(-curl * 0.6, 7, fold) * RAD;
            for (const T of l.toes) T.j.forEach((b_, q) => { b_.quaternion.setFromAxisAngle(T.ax, bend - (q ? 0 : flat * T.ahead * RAD)); if (!q) b_.quaternion.premultiply(turn(q1, Y, -fold * 23 * RAD * T.side * l.k)); });
            probe.feet[i].up = up || fold > 0; probe.feet[i].short = fold > 0 ? 0 : v2_.distanceTo(goal); probe.feet[i].at = [goal.x, goal.y, goal.z];
        });
        // ---- the head: jaw, tongue, throat, lids, eyes
        head(t, { g, go, lies, angry, still, breath, yaw });
        for (const T of tails) T.update(t);
        Object.assign(probe, { lean: Math.hypot(sx, sz), x: s.x * M(), z: s.z * M(), heading: s.H, speed: s.v * M(), stride: s.F, walking: go, gliding: g, basking: lies });
    }
    // the trunk made wide and flat by its joints: the engine turns a point's normal like the point itself, which leans it the wrong way (a back pressed flat would be lit like a steep one). The points' own normals are set right for it on the
    // processor while she sinks or rises, never else (every creature has its own points: gltf_cache.js shares pictures only)
    const flatSkin = (() => {
        if (!R.bask) return null;
        let m = null; group.traverse((o) => { if (o.isSkinnedMesh && !m) m = o; });
        const N_ = m?.geometry?.attributes?.normal, P_ = m?.geometry?.attributes?.position; if (!N_ || !P_) return null;
        const f = curve(R.bask.over.map((q) => q[0]), R.bask.over.map((q) => q[1])), ix = [], w = [], n0 = [], s0 = R.bask.over[0][0], s1 = R.bask.over.at(-1)[0], x1 = 16;
        for (let i = 0; i < P_.count; i++) { const sv = R.snout - P_.getZ(i) / U; if (sv <= s0 || sv >= s1 || Math.abs(P_.getX(i)) / U > x1) continue; ix.push(i); w.push(f(sv)); n0.push(N_.getX(i), N_.getY(i), N_.getZ(i)); }
        return { N_, ix, w, n0, now: 0 };
    })();
    function facing(L) {
        const F = flatSkin; if (!F || Math.abs(L - F.now) < 0.012 && !(L !== F.now && (L < 1e-4 || L > 0.9999))) return;
        F.now = L;
        F.ix.forEach((i, k) => { const a = 1 + (R.bask.wide - 1) * L * F.w[k], b = 1 - (1 - R.bask.flat) * L * F.w[k], x = F.n0[3 * k] / (a * a), y = F.n0[3 * k + 1] / (b * b), z = F.n0[3 * k + 2], q = 1 / Math.hypot(x, y, z); F.N_.setXYZ(i, x * q, y * q, z * q); });
        F.N_.needsUpdate = true;
    }
    const curveOver = R.bask ? curve(R.bask.over.map((q) => q[0]), R.bask.over.map((q) => q[1])) : () => 0;
    const Mo = R.mouth || {}, hd = placed('head'), jp = bones.has('jaw') ? placed('jaw') : null, lax = new V3(...R.lids.axis).normalize(), laxR = new V3(-R.lids.axis[0], R.lids.axis[1], R.lids.axis[2]).normalize();
    const set = (n, q, p) => { const b = bones.get(n); if (!b) return; if (q) b.quaternion.copy(q); if (p) b.position.copy(p).multiplyScalar(U); };
    function head(t, m) {
        const Tn = Mo.tongue, T0 = told.tongue.filter((q) => q.t <= t).at(-1)?.t ?? -1e9;
        const L = lick(t - T0) ?? (lively && Tn && m.g < 0.05 && m.angry < 0.05 && m.lies < 0.9 ? lick(every(t, Tn.every * (m.go > 0.5 ? 0.55 : 1), 21)) : null);
        const jaw = Math.max(L ? Tn.jaw * L.jaw : 0, m.angry * (R.threat?.jaw ?? 0) * (1 + 0.035 * Math.sin(TAU * 2.1 * t)));
        if (jp) {
            const half = turn(q2, X, 0.5 * jaw * RAD), o = Math.min(1, jaw / 26);
            set('jaw', turn(q1, X, jaw * RAD));
            for (const [sd, k] of [['L', 1], ['R', -1]]) if (bones.has(`cheek_${sd}`)) set(`cheek_${sd}`, half, v1.copy(placed(`cheek_${sd}`)).sub(jp).applyQuaternion(half).add(jp).add(v2.set(k * Mo.cheek_out * o, -0.10 * o, 0)).sub(hd));
            if (bones.has('throat')) {
                const on = (1 - m.g) * (1 - 0.5 * m.angry) * soft(0.10, 0.22, frac(t / 5.3)) * soft(0.98, 0.80, frac(t / 5.3)), f = frac(t * R.throat.rate), beat = f < 0.36 ? soft(0, 0.36, f) : soft(1, 0.36, f), low = R.throat.deep * (on * beat * (0.7 + 0.3 * chance(Math.floor(t * R.throat.rate), 31 + seed)) + 0.55 * m.angry);
                set('throat', half, v1.copy(placed('throat')).sub(jp).add(v2.set(0, -low, 0)).applyQuaternion(half).add(jp).sub(hd));
            }
            if (Tn && bones.has('tongue_0')) {
                const e = L ? L.out : 0, dip = L ? L.dip : 0, r0 = rest.get('tongue_0');
                set('tongue_0', turn(q1, X, (-0.18 * m.angry * jaw - 5 * e) * RAD)); bones.get('tongue_0').position.copy(r0).add(v1.set(0, Tn.up * e, Tn.out * 0.46 * e).multiplyScalar(U));
                set('tongue_1', turn(q1, X, (-0.10 * m.angry * jaw + e * (4 + 10 * dip)) * RAD)); bones.get('tongue_1').position.copy(rest.get('tongue_1')).add(v1.set(0, 0, Tn.out * 0.30 * e).multiplyScalar(U));
                set('tongue_2', turn(q1, X, (-0.05 * m.angry * jaw + e * (8 + 26 * dip)) * RAD)); bones.get('tongue_2').position.copy(rest.get('tongue_2')).add(v1.set(0, 0, Tn.out * 0.24 * e).multiplyScalar(U));
                bones.get('tongue_1').scale.set(1 + 0.30 * e, 1 - 0.10 * e, 1); bones.get('tongue_2').scale.set(1 + 0.28 * e, 1 - 0.05 * e, 1);
            }
        }
        const b0 = told.blink.filter((q) => q.t <= t).at(-1)?.t ?? -1e9, auto = lively ? wink(every(t, R.lids.every, 41)) : 0, dart = lively ? (1 - m.g) * RAD * held(t, 0.93, 51, (i) => 8 * (chance(i, 52 + seed) - 0.5)) : 0, nod = lively ? (1 - m.g) * RAD * held(t, 0.93, 51, (i) => 6 * (chance(i, 53 + seed) - 0.5)) : 0;
        // she dozes in the sun, one eye more shut than the other; what calls her (an order to look, to taste the air) opens both for a few seconds
        const called = t - Math.max(-1e9, ...[...told.looks.filter((q) => q.v), ...told.tongue].filter((q) => q.t <= t).map((q) => q.t)), awake = soft(0, 0.3, called) * soft(4.2, 2.6, called);
        for (const [sd, k] of [['L', 1], ['R', -1]]) {
            if (!bones.has(`eye_${sd}`)) continue;
            const sleepy = m.lies * soft(0.75, 1, m.lies) * (1 - awake) * clamp(0.46 + 0.55 * Math.sin(TAU * t / 7.3 + (k > 0 ? 0.4 : 2.3)) + (k > 0 ? 0.05 : 0.30), 0.10, 1), shut = clamp(Math.max(wink(t - b0), auto, sleepy), 0, 1), ax = k > 0 ? lax : laxR;
            set(`lid_up_${sd}`, turn(q1, ax, -R.lids.up * shut * k * RAD)); set(`lid_low_${sd}`, turn(q1, ax, R.lids.low * shut * k * RAD));
            const e = bones.get(`eye_${sd}`); e.quaternion.copy(turn(q1, Y, dart)).multiply(turn(q2, X, nod)); e.position.copy(rest.get(`eye_${sd}`)).add(v1.set(R.lids.eye_in[0] * k, R.lids.eye_in[1], R.lids.eye_in[2]).multiplyScalar(shut * U));
        }
    }
    const spot = (p) => (typeof p === 'object' ? p : null);
    const controls = {
        speed: (x) => order({ speed: x }), turn: (w) => order({ turn: w }),
        walkTo: (x, z, o = {}) => order({ to: spot(x) ?? { x, z }, ...(spot(x) ? z : o), speed: (spot(x) ? z?.speed : o.speed) ?? W.speed * M() }),
        flee: (x, z, o = {}) => { const q = spot(x), p = q && (q.from || Array.isArray(q)) ? q : null; const v = ((p ? q.speed : o.speed) ?? G.speed * M()); if (q?.from) order({ away: q.from, far: q.far, swerve: q.swerve, speed: v }); else order({ to: q ?? { x, z }, speed: v, near: o.near }); },
        stop: () => order({ speed: 0 }),
        bask: (on = true) => { if (on) order({ speed: 0 }); push(told.bask, on ? 1 : 0); },
        threaten: (o = {}) => { if (o === false) return push(told.threat, 0); const s = state(lastT), p = o.from && local(o.from), side = o.side === 'R' ? -1 : o.side === 'L' ? 1 : p ? Math.sign(Math.sin(wrap(Math.atan2(p.x - s.x, p.z - s.z) - s.H))) || 1 : 1; order({ speed: 0 }); push(told.threat, side); },
        look: (x, y, z, o = {}) => push(told.looks, x == null ? null : Object.assign(local(spot(x) ?? [x, y, z]), { both: (spot(x) ? y : o)?.both })),
        tongue: () => push(told.tongue, 1), blink: () => push(told.blink, 1),
        gape: () => { controls.threaten({ side: chance(told.threat.length, 61 + seed) < 0.5 ? 'L' : 'R' }); const t = lastT; told.threat.push({ t: t + 2.6, v: 0 }); },
    };
    const inner = { first: first_, tails, update: motion, R, B, U, M, names, S, SM, LEN, P0, N, NF, bones, extra, state, probe, placed, thick, tip, measure, group, carry, seed, forget, at: () => lastT, local, controls, gltf };
    if (R.tail) tailCraft(inner, opts);
    if (R.hold) twigHold(inner);
    return { case: 'squamate', motion, controls, pace: W.speed * M(), probe: () => ({ ...probe }), inner,
        extend(api) { for (const n of ['flee', 'stop', 'bask', 'threaten', 'look', 'tongue', 'blink', 'gape', 'dropTail', 'grab', 'regrowTail', 'wholeTail', 'perch']) if (controls[n]) api[n] = controls[n]; api.pace = W.speed * M(); api.tails = inner.tails; } };
}
