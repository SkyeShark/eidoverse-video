// crawl.js: HOW ANY LONG SOFT RINGED BODY CRAWLS BY VOLUME, from numbers in its own glb (extras.bestiary.motion, case 'crawl', the block `crawl`).
// No clip. Four things, each worked out from the one before it:
//   STRETCH   every place of the body is long and thin or short and thick, and keeps its volume: stretched by k it is thinner by 1 / sqrt(k). A wave of stretch runs from the head to the tail; behind it the next one starts
//   GRIP      a short thick place stands on the ground with its bristles out, a long thin one glides. How far the whole body moves on is not given: it follows from the grip (what grips never slides back). So nothing skates
//   WAY       the head draws a line on the ground and every ring comes through where the head was; the line may start in a hole that goes straight down
//   GROUND    the body lies on the ground as a soft tube: over every stone it is lifted by its own thickness there, hollows it bridges, himself and his neighbours he climbs over. The front may lift off and feel about
// Everything is a pure function of time: a list of acts is worked out once in small steps, then any moment can be asked for in any order; an act added now leaves the past as it was.
//
//     const w = await create({ species: 'earthworm', auto: false });
//     w.life.land((x, z) => y);                                                          the ground under him (default: the plane 0)
//     w.life.programme([{ hole: [0, 0], heading: 30, out: 60 }, { feel: 2.5 }, { crawl: { to: [80, 40] } }, { rest: 1 }, { touch: 1 }, { home: true }]);
//     every picture: w.update(t);      w.life.do({ crawl: { ahead: 60 } }, t)  adds an act now;      w.life.where(t) -> { x, y, z, heading, way }  the tip of his head
//     beginnings: { at: [x, z], heading } head there, body straight behind; { lies: [[x, z], ...], stretch } laid along a line, head first; { hole: [x, z], heading, out } so much of him out of his hole
//     acts:       { crawl: { to | way | ahead, speed, stop: mm before its end } }, { back: mm }, { rest: s }, { feel: s, up, side, long }, { touch: 1 } he shortens in a flash, { home: true, deep } and is gone, { come: mm } out of the hole again,
//                 { mouth: 0..1, for: s }, { until: t }
//     another of his kind lies in the way: w.life.over = [other.life, ...]: he goes over them
//
// LENGTHS in millimetres of life in the group's own frame, angles in degrees, seconds. THE NUMBERS (record.crawl):
//     mm         metres of the file a millimetre            line      [[joint, millimetres from the front], ...] in order            half   [[half width, half height, height of the middle over the ground], ...] at every joint, at rest
//     rings      how many (for whoever draws them)          tone      stretch at rest, along him [[share, stretch], ...]
//     wave       late: beats from head to tail; period: seconds a beat at the usual speed; glide: share of a beat a place glides, along him; rise, fall: shares of that; lo, hi: the least and the most stretch, along him
//     speed      cruise, most                               grip      back: how much more it holds against sliding back than on; tail: how the last quarter holds him in his hole
//     ground     flat: how much wider and lower he stands where he grips; bridge: millimetres of hollow he bridges; bend: the tightest he bends over a stone (mm)
//     front      long: millimetres he lifts, up, side: degrees; lobe, lip: joints of the mouth, open: degrees               flee      short: the least stretch, in: seconds
const THREE = globalThis.THREE;
const TAU = Math.PI * 2, RAD = Math.PI / 180, DT = 1 / 60, STEP = 1.0;                 // (STEP: the way is kept in points a millimetre apart)
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, s5 = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, f) => a + (b - a) * f;
const ROW = { D: 0, ph: 1, a: 2, sh: 3, lift: 4, up: 5, side: 6, reach: 7, mouth: 8, long: 9, way: 10, dir: 11, nod: 12, a1: 13, a2: 14 }, NR = 15;       // (a, a1, a2: how strong the newest wave is, the one before it and the one before that)

/** a smooth line through marks [[x, y], ...], held at both ends */
export function along(marks) {
    const n = marks.length, x = marks.map((m) => m[0]), y = marks.map((m) => m[1]);
    if (n === 1) return () => y[0];
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * (x[i + 1] - x[i]) + x[i] - x[i - 1], b = x[i + 1] - x[i] + 2 * (x[i] - x[i - 1]); m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
    return (v) => {
        if (v <= x[0]) return y[0];
        if (v >= x[n - 1]) return y[n - 1];
        let i = 0; while (v > x[i + 1]) i++;
        const h = x[i + 1] - x[i], t = (v - x[i]) / h, u = 1 - t;
        return (1 + 2 * t) * u * u * y[i] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * y[i + 1] - t * t * u * h * m[i + 1];
    };
}
/** a small steady wander, different for every seed, about -1 .. 1 */
const wander = (seed, k) => { const a = seed * 12.9898 + k * 78.233; return (t, hz) => 0.55 * Math.sin(TAU * hz * t + a) + 0.30 * Math.sin(TAU * hz * 2.31 * t + a * 1.7) + 0.15 * Math.sin(TAU * hz * 4.73 * t + a * 2.9); };

const DEFAULT = {
    mm: 0.01, rings: 150, tone: [[0, 1.05], [1, 1.05]],
    wave: { late: 0.92, period: 5.8, glide: [[0, 0.50], [0.5, 0.475], [1, 0.40]], rise: 0.34, fall: 0.44, lo: [[0, 0.96], [1, 0.99]], hi: [[0, 1.98], [0.5, 1.92], [1, 1.80]] },
    speed: { cruise: 9.5, most: 26 }, grip: { back: 60, tail: 40 }, ground: { flat: 0.06, bridge: 11, bend: 9 },
    front: { long: 34, up: 32, side: 38, lobe: 'prostomium', lip: 'lip', open: 38 }, flee: { short: 0.52, in: 0.15 },
};

export function crawlLife({ bones, group }, { record = {}, seed = 7, programme = null } = {}) {
    const G = record.crawl || record, N = {};
    for (const k of new Set([...Object.keys(DEFAULT), ...Object.keys(G)])) { const d = DEFAULT[k], g = G[k]; N[k] = d && typeof d === 'object' && !Array.isArray(d) ? { ...d, ...(g || {}) } : g ?? d; }
    const get = (n) => bones.get(n), mm = N.mm, line = N.line.filter(([n]) => get(n)), n = line.length, S = Float64Array.from(line, (l) => l[1]), L0 = S[n - 1];
    const at = (marks) => { const f = along(marks); return Float64Array.from(S, (s) => f(s / L0)); };
    const LO = at(N.wave.lo), HI = at(N.wave.hi), GL = at(N.wave.glide), TONE = at(N.tone), LAG = Float64Array.from(S, (s) => s / L0 * N.wave.late), KAP = Float64Array.from(S, (s) => N.flee.short * (1 + 0.14 * s / L0));
    const HW = Float64Array.from(N.half, (h) => h[0]), HH = Float64Array.from(N.half, (h) => h[1]), HC = Float64Array.from(N.half, (h) => h[2]);
    for (let i = 0; i < n; i++) { const q = S[i] / L0, a = seed * 1.7; TONE[i] *= 1 + 0.055 * Math.sin(TAU * 2.3 * q + a) + 0.045 * Math.sin(TAU * 4.1 * q + 2.1 * a) + 0.02 * Math.sin(TAU * 7.7 * q + 3.3 * a); }        // (at rest no two places are alike)
    let tone = TONE;                                                         // (a beginning may say how he is stretched where he lies: { lies, stretch: [[share, stretch], ...] })
    const w1 = wander(seed, 1), w2 = wander(seed, 2), w3 = wander(seed, 3), w4 = wander(seed, 4), w5 = wander(seed, 5);
    let ground = null, over = [];

    // ------------------------------------------------------------------------------------------------ the stretch of every place for a row of the track
    const pulse = (ph, gl) => { const f = ph - Math.floor(ph); if (f >= gl) return 0; const u = f / gl; return s5(u / N.wave.rise) * (1 - s5((u - 1 + N.wave.fall) / N.wave.fall)); };
    // one beat carries him so far, at the usual stretch (what the ring's glide adds up to over a wave)
    const stride = (() => { let q = 0; const W = L0 / N.wave.late; for (let k = 0; k < 400; k++) { const p = k / 400, i = Math.min(n - 1, Math.floor(n * 0.3)); q += (HI[i] - LO[i]) * pulse(p, GL[i]) / 400; } return q * W; })();
    function stretch(R, o, lam, grip) {
        const ph = R[o], a = R[o + ROW.a - 1], a1 = R[o + ROW.a1 - 1], a2 = R[o + ROW.a2 - 1], top = Math.floor(ph), sh = R[o + ROW.sh - 1], lift = R[o + ROW.lift - 1], reach = R[o + ROW.reach - 1], long = R[o + ROW.long - 1], dir = R[o + ROW.dir - 1];
        for (let i = 0; i < n; i++) {
            // every wave keeps the strength it left the head with; what lies before it still stands as the wave before left it. So he begins and ends to crawl from the head backwards, and nothing slides
            const x = dir >= 0 ? ph - LAG[i] : ph - (N.wave.late - LAG[i]), m = top - Math.floor(x), g = pulse(x, GL[i]), now = m <= 0 ? a : m === 1 ? a1 : a2, was = m <= 0 ? a1 : a2;
            const A = mix(was, now, s5((x - Math.floor(x)) / GL[i] / N.wave.rise));
            let k = tone[i] + (LO[i] - tone[i]) * A + (HI[i] - LO[i]) * g * now;
            const f = long > 0 ? sm(1 - S[i] / long) : 0;                       // the front that is up in the air: thin, reaching and drawing back
            k = mix(k, 1.55 + 0.35 * reach, f * lift);
            k = mix(k, KAP[i] * (1 + 0.05 * Math.sin(i * 1.9)), sh);
            lam[i] = k;
            if (grip) grip[i] = (0.02 + 0.98 * Math.pow(clamp(1 - (k - LO[i]) / (0.55 * (HI[i] - LO[i]))), 1.5)) * (1 - f * lift) * (1 - 0.6 * f * lift);
        }
    }
    const before = (lam, I) => { I[0] = 0; for (let i = 1; i < n; i++) I[i] = I[i - 1] + 0.5 * (lam[i] + lam[i - 1]) * (S[i] - S[i - 1]); return I; };

    // ------------------------------------------------------------------------------------------------ the way: points a millimetre apart, oldest (tail) first. x, z; y and how far it is given (1: his middle goes there, 0: he lies on the ground); the way's heading
    let ways = [];
    const makeWay = () => ({ x: [], y: [], z: [], w: [], hx: [], hz: [], g: [] });       // (g: the ground's height there and to both sides, asked for once)
    const push = (W, x, y, z, w, hx, hz) => { W.x.push(x); W.y.push(y); W.z.push(z); W.w.push(w); W.hx.push(hx); W.hz.push(hz); };
    const cut = (W, k) => { const Q = makeWay(); for (const c of Object.keys(Q)) Q[c] = W[c].slice(0, k); return Q; };
    /** points on: a smooth line from the way's end through marks */
    function drawOn(W, marks, meander = 1) {
        const m = W.x.length, x0 = W.x[m - 1], z0 = W.z[m - 1], hx = W.hx[m - 1], hz = W.hz[m - 1];
        const P = [[x0 - 12 * hx, z0 - 12 * hz], [x0, z0]];
        const d0 = Math.hypot(marks[0][0] - x0, marks[0][1] - z0);
        if (d0 > 14) P.push([x0 + hx * Math.min(7, d0 * 0.25), z0 + hz * Math.min(7, d0 * 0.25)]);
        for (const q of marks) if (Math.hypot(q[0] - P[P.length - 1][0], q[1] - P[P.length - 1][1]) > 0.5) P.push(q);
        const e = P[P.length - 1], f = P[P.length - 2]; P.push([2 * e[0] - f[0], 2 * e[1] - f[1]]);
        // centripetal: no loops where marks lie close
        const raw = [];
        for (let i = 1; i < P.length - 2; i++) {
            const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], k = (p, q) => Math.max(1e-3, Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1]))), t0 = 0, t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d), m_ = Math.max(4, Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) * 4));
            for (let j = 0; j < m_; j++) {
                const t = t1 + (t2 - t1) * j / m_, l = (p, q, u, v) => [(v - t) / (v - u) * p[0] + (t - u) / (v - u) * q[0], (v - t) / (v - u) * p[1] + (t - u) / (v - u) * q[1]];
                const A1 = l(a, b, t0, t1), A2 = l(b, c, t1, t2), A3 = l(c, d, t2, t3), B1 = l(A1, A2, t0, t2), B2 = l(A2, A3, t1, t3); raw.push(l(B1, B2, t1, t2));
            }
        }
        raw.push(P[P.length - 2]);
        // a point every millimetre, a little wavering across it, then smoothed so that no bend is tighter than he can make
        const out = []; let rest = STEP, total = 0; const len = raw.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) : 0), 0);
        for (let i = 1; i < raw.length; i++) {
            const a = raw[i - 1], b = raw[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let u = rest;
            while (u <= l) { const f_ = u / l, s = total + u, off = meander * 1.5 * w5((m + s) * 0.001, 14) * sm(s / 25) * sm((len - s) / 25); out.push([mix(a[0], b[0], f_) - (b[1] - a[1]) / l * off, mix(a[1], b[1], f_) + (b[0] - a[0]) / l * off]); u += STEP; }
            rest = u - l; total += l;
        }
        for (let it = 0; it < 14; it++) for (let i = 0; i < out.length - 1; i++) { const a = i ? out[i - 1] : [x0, z0], b = out[i + 1]; out[i][0] = 0.5 * out[i][0] + 0.25 * (a[0] + b[0]); out[i][1] = 0.5 * out[i][1] + 0.25 * (a[1] + b[1]); }
        for (let i = 0; i < out.length; i++) { const a = i ? out[i - 1] : [x0, z0], b = out[Math.min(i + 1, out.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; push(W, out[i][0], 0, out[i][1], 0, (b[0] - a[0]) / l, (b[1] - a[1]) / l); }
        return W.x.length;
    }
    function begin(q) {
        const W = makeWay(), h = (q.heading ?? 0) * RAD, hx = Math.sin(h), hz = Math.cos(h), back = L0 * 2.1;
        if (q.hole) {                                                            // a shaft, a round bend over its rim, then the ground
            const [x, z] = q.hole, B = 7.5, up = q.rim ?? HC[Math.floor(n * 0.3)] * 1.0, deep = Math.ceil(back);
            for (let k = 0; k < deep; k++) push(W, x, -B + up - (deep - k) * STEP, z, 1, hx, hz);
            const arc = B * Math.PI / 2, m = Math.round(arc / STEP);
            for (let k = 0; k < m; k++) { const a = (k + 0.5) / m * Math.PI / 2; push(W, x + hx * B * (1 - Math.cos(a)), -B + up + B * Math.sin(a), z + hz * B * (1 - Math.cos(a)), 1 - 0.35 * sm((a / (Math.PI / 2) - 0.6) / 0.4), hx, hz); }
            W.hole = W.x.length - Math.round(m * 0.55);
            for (let k = 1; k <= 14; k++) push(W, x + hx * (B + k * STEP), up, z + hz * (B + k * STEP), 0.65 * (1 - sm(k / 10)), hx, hz);
            const D = W.x.length - 1, want = W.hole + (q.out ?? 40);
            if (want > D) drawOn(W, q.way ?? [[x + hx * (B + 14 + want - D + 4), z + hz * (B + 14 + want - D + 4)]], q.meander ?? 1);
            ways = [W]; return want * STEP;
        }
        const pts = q.lies ? q.lies.map((p) => [...p]) : [[...(q.at ?? [0, 0])], [(q.at ?? [0, 0])[0] - hx * back, (q.at ?? [0, 0])[1] - hz * back]];
        pts.reverse();                                                           // (the way runs from tail to head)
        const a = pts[0], b = pts[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
        const len = pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0), more = Math.max(10, back - len);      // behind the tail straight on, enough for him at his longest
        for (let k = Math.ceil(more); k >= 0; k--) push(W, a[0] - ux * k * STEP, 0, a[1] - uz * k * STEP, 0, ux, uz);
        drawOn(W, pts.slice(1), q.meander ?? (q.lies ? 0 : 1));
        ways = [W]; return (W.x.length - 1) * STEP;
    }

    // ------------------------------------------------------------------------------------------------ the acts -> a track in small steps
    let track = new Float64Array(NR * 4096), len = 0, list = [], marks = [], cur = null, ended = 0;
    const lamA = new Float64Array(n), lamB = new Float64Array(n), gr = new Float64Array(n), Ia = new Float64Array(n), Ib = new Float64Array(n), st = new Float64Array(NR), nx = new Float64Array(NR);
    const near = (x, to, tau) => x + (to - x) * (1 - Math.exp(-DT / tau));
    const goOn = (D) => { let W = ways[st[ROW.way]]; if (W.x.length - 1 > Math.ceil(D / STEP) + 2) { const k = Math.max(2, Math.ceil(D / STEP) + 1), Q = cut(W, k); Q.hole = W.hole; ways.push(Q); st[ROW.way] = ways.length - 1; W = Q; } return W; };
    function start(act, t) {
        const c = { act, t0: t, goal: null, kind: Object.keys(act)[0] };
        if (act.crawl) {
            const W = goOn(st[ROW.D]), m = W.x.length - 1, q = act.crawl;
            const to = q.way ?? (q.to ? [q.to] : [[W.x[m] + W.hx[m] * (q.ahead ?? 60) * Math.cos((q.turn ?? 0) * RAD) + W.hz[m] * (q.ahead ?? 60) * Math.sin((q.turn ?? 0) * RAD), W.z[m] + W.hz[m] * (q.ahead ?? 60) * Math.cos((q.turn ?? 0) * RAD) - W.hx[m] * (q.ahead ?? 60) * Math.sin((q.turn ?? 0) * RAD)]]);
            c.goal = (drawOn(W, to, q.meander ?? 1) - 1 - (q.stop ?? 0)) * STEP; c.speed = Math.min(q.speed ?? act.speed ?? N.speed.cruise, N.speed.most);
        } else if (act.come != null) { const W = ways[st[ROW.way]]; c.goal = (W.hole ?? 0) + act.come; if (c.goal > W.x.length - 2) { const m = W.x.length - 1, k = c.goal - m + 4; drawOn(goOn(1e9), [[W.x[m] + W.hx[m] * k, W.z[m] + W.hz[m] * k]]); } c.speed = Math.min(act.speed ?? N.speed.cruise, N.speed.most);
        } else if (act.back != null) { c.goal = st[ROW.D] - act.back; c.speed = Math.min(act.speed ?? N.speed.cruise, N.speed.most);
        } else if (act.home) { const W = ways[st[ROW.way]]; c.goal = (W.hole ?? 0) - (act.deep ?? 14); }
        cur = c; marks.push(t);
    }
    /** one small step from st to nx; -> true when the act is over */
    let lastRate = 0;
    function step(t) {
        nx.set(st);
        const c = cur, act = c?.act ?? { rest: 1e9 }, u = t - (c?.t0 ?? 0), k = c?.kind ?? 'rest';
        let done = false, fresh = 0, rate = 0, liftTo = 0, upTo = 0, sideTo = 0, reachTo = 0, mouthTo = act.mouth ?? 0, shTo = 0, shTau = 1.4, slide = 0, hold = null, dir = st[ROW.dir];
        const fr = st[ROW.ph] - Math.floor(st[ROW.ph]), under = st[ROW.a] > 0.01 || st[ROW.a1] > 0.01 || (st[ROW.a2] > 0.01 && fr < 0.10);
        if (k === 'crawl' || k === 'come' || k === 'back') {
            const way = k === 'back' ? -1 : 1, left = way * (c.goal - st[ROW.D]);
            // the last wave is as strong as the way that is left; the other way round he goes when all waves have run out
            if (dir === way || !under) { nx[ROW.dir] = dir = way; fresh = left < 0.04 * stride ? 0 : clamp(left / stride / (st[ROW.a] > 0.01 ? 1 : 0.80), 0.12, 1); rate = c.speed / stride * mix(0.6, 1, sm(left / (0.5 * stride))); if (!under) nx[ROW.ph] = 0.9999; }
            nx[ROW.nod] = near(st[ROW.nod], 1, 0.6);
            sideTo = 9 * w2(t, 0.23); upTo = 3 * w1(t, 0.31);
            if (left < 1.2 || u > 600 || (left < 0.2 * stride && under && fr > GL[0] && dir === way)) done = true;       // (near enough: no new wave for the last few millimetres)
        } else if (k === 'feel') {
            const f = N.front, T = act.feel, on = sm(u / 0.9) * sm((T - u) / 0.8);
            liftTo = on; nx[ROW.long] = act.long ?? f.long;
            upTo = (act.up ?? f.up) * (0.72 + 0.40 * w1(t, 0.21)) * on; sideTo = (act.side ?? f.side) * w2(t, 0.17) * on + (act.toward ?? 0) * on; reachTo = w3(t, 0.42) * on;
            if (u >= T) done = true;
        } else if (k === 'touch') {
            shTo = clamp(act.touch); shTau = N.flee.in * 0.4; hold = 'tail'; if (u > (act.for ?? 0.45)) done = true;
        } else if (k === 'home') {
            const p_ = (act.pace ?? 1) * (act.tug ? 0.25 + 1.6 * Math.max(0, Math.sin(TAU * u / act.tug)) : 1); shTo = act.pace < 0.5 ? 0.7 : sm(1.2 - u * 0.5) * 0.95; shTau = N.flee.in * 0.4 / p_; hold = 'tail';
            slide = -Math.min(420, Math.max(0, st[ROW.D] - c.goal) * 7.5) * sm((u - 0.03) / 0.10) * p_; if (st[ROW.D] - c.goal < 0.4) done = true;
        } else if (k === 'mouth') { if (u >= (act.for ?? 0.5)) done = true;
        } else if (k === 'until') { if (t >= act.until) done = true;
        } else if (u >= (act.rest ?? 1)) done = true;
        const W0 = ways[st[ROW.way]]; if (!hold && W0.hole != null && st[ROW.D] < W0.hole - 2 && k !== 'crawl' && k !== 'come') hold = 'head';              // (deep in his hole he lengthens downwards, not out of it)
        // the waves that are under way run out through the tail, whatever he does meanwhile
        if (!rate && under) rate = Math.max(lastRate * 0.8, 0.5 * N.speed.cruise / stride); if (rate) lastRate = rate;
        nx[ROW.ph] += rate * DT;
        if (Math.floor(nx[ROW.ph]) > Math.floor(st[ROW.ph])) { nx[ROW.a2] = st[ROW.a1]; nx[ROW.a1] = st[ROW.a]; nx[ROW.a] = fresh; }
        if (k !== 'crawl' && k !== 'come' && k !== 'back') nx[ROW.nod] = near(st[ROW.nod], 0, 0.5);
        nx[ROW.sh] = near(st[ROW.sh], shTo, shTau); nx[ROW.lift] = near(st[ROW.lift], liftTo, 0.16); nx[ROW.up] = near(st[ROW.up], upTo, 0.14); nx[ROW.side] = near(st[ROW.side], sideTo, 0.16); nx[ROW.reach] = near(st[ROW.reach], reachTo, 0.12);
        nx[ROW.mouth] = near(st[ROW.mouth], mouthTo, 0.09);
        // how far he moves on: what grips stands; sliding back is held N.grip.back times as hard as sliding on
        stretch(st, 1, lamA, null); stretch(nx, 1, lamB, gr); before(lamA, Ia); before(lamB, Ib);
        if (hold === 'tail') for (let i = 0; i < n; i++) gr[i] = 0.01 + N.grip.tail * sm((S[i] / L0 - 0.72) / 0.12); else if (hold === 'head') for (let i = 0; i < n; i++) gr[i] = i < 6 ? 1 : 0.001;
        let v = 0;
        for (let it = 0; it < 9; it++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const r = Ib[i] - Ia[i], slip = v - r, w = gr[i] * (hold ? 1 : slip * dir < 0 ? N.grip.back : 1); a += w * r; b += w; } v = a / b; }
        nx[ROW.D] = st[ROW.D] + v + slide * DT;
        st.set(nx);
        return done;
    }
    function keep() { if ((len + 1) * NR > track.length) { const b = new Float64Array(track.length * 2); b.set(track); track = b; } track.set(st, len * NR); len++; }
    function runTo(t) { while ((len - 1) * DT < t) { const now = (len - 1) * DT; if (!cur && list.length) start(list.shift(), now); const done = step(now + DT); keep(); if (done) { cur = null; if (!list.length) ended = now + DT; } } }
    function setOut(q) { tone = q.stretch ? at(q.stretch) : TONE; ways = []; len = 0; marks = []; cur = null; ended = 0; st.fill(0); st[ROW.dir] = 1; st[ROW.ph] = 0.999; const D = begin(q); st[ROW.D] = D; st[ROW.long] = N.front.long; if (q.lifted) { st[ROW.lift] = 1; st[ROW.up] = N.front.up * 0.7; } keep(); }

    // ------------------------------------------------------------------------------------------------ the pose at a moment
    const R = new Float64Array(NR), lam = new Float64Array(n), grip = new Float64Array(n), I = new Float64Array(n), rH = new Float64Array(n), rW = new Float64Array(n);
    const Px = new Float64Array(n), Py = new Float64Array(n), Pz = new Float64Array(n), Fx = new Float64Array(n), Fy = new Float64Array(n), Fz = new Float64Array(n), Ux = new Float64Array(n), Uy = new Float64Array(n), Uz = new Float64Array(n);
    let cN = 0, cY = new Float64Array(1024), need = new Float64Array(1024), tmp = new Float64Array(1024), rN = new Float64Array(1024), k0 = 0, W = null, poseT = NaN;
    function row(t) {
        const x = Math.max(0, t) / DT, i = Math.min(len - 2, Math.floor(x)), f = clamp(x - i);
        if (len < 2) { R.set(track.subarray(0, NR)); return; }
        const a = i * NR, b = a + NR;
        for (let k = 0; k < NR; k++) R[k] = mix(track[a + k], track[b + k], f);
        if (track[a + ROW.way] !== track[b + ROW.way]) R[ROW.way] = track[b + ROW.way];            // (a new way holds the old one up to where he is)
        if (Math.abs(track[b + ROW.ph] - track[a + ROW.ph]) > 0.5) R[ROW.ph] = track[b + ROW.ph];
        if (track[a + ROW.a] !== track[b + ROW.a] || track[a + ROW.a1] !== track[b + ROW.a1] || track[a + ROW.a2] !== track[b + ROW.a2]) { const o = Math.floor(R[ROW.ph]) === Math.floor(track[b + ROW.ph]) ? b : a; for (const k of [ROW.a, ROW.a1, ROW.a2]) R[k] = track[o + k]; }        // (a new wave: all three at once)
        R[ROW.dir] = track[b + ROW.dir];
    }
    const groundAt = (k, side) => {                                              // the ground's height at way point k: the middle, 1.6 mm to his left, 1.6 mm to his right
        let g = W.g[k]; if (!g) { const x = W.x[k], z = W.z[k], q = 1.6, lx = W.hz[k], lz = -W.hx[k]; g = W.g[k] = ground ? [ground(x, z), ground(x + lx * q, z + lz * q), ground(x - lx * q, z - lz * q)] : [0, 0, 0]; } return g[side];
    };
    const wayAt = (A, s) => { const m = A.length - 1, i = clamp(Math.floor(s), 0, m - 1), f = s - i; return A[i] + (A[i + 1] - A[i]) * f; };         // (beyond its end straight on)
    function pose(t) {
        runTo(t); row(t); poseT = t;
        W = ways[R[ROW.way] | 0];
        stretch(R, 1, lam, grip); before(lam, I);
        const D = R[ROW.D], br = 1 + 0.012 * Math.sin(TAU * t * 0.21 + seed);
        for (let i = 0; i < n; i++) { const k = br / Math.sqrt(lam[i]), f = N.ground.flat * grip[i]; rW[i] = k * (1 + f); rH[i] = k * (1 - f); }
        // his middle over the ground, at every point of the way under him
        const tail = D - I[n - 1];
        k0 = Math.max(0, Math.floor(tail) - 1); const k1 = Math.min(W.x.length - 1, Math.ceil(D) + 1); cN = k1 - k0 + 1;
        if (cY.length < cN + 8) { cY = new Float64Array(cN * 2); need = new Float64Array(cN * 2); tmp = new Float64Array(cN * 2); rN = new Float64Array(cN * 2); }
        for (let j = 0, i = n - 1; j < cN; j++) { const xi = k0 + j; while (i > 1 && D - I[i - 1] < xi) i--; const a = D - I[i], b = D - I[i - 1], f = clamp((xi - a) / Math.max(b - a, 1e-6)); rN[j] = Math.max(0.12, mix(HC[i] * rH[i], HC[i - 1] * rH[i - 1], f)); }
        for (let j = 0; j < cN; j++) {
            const r = rN[j], m = Math.ceil(r), side = Math.max(0, r * r - 2.56); let h = -1e9;
            for (let d = -m; d <= m; d++) {
                const k = j + d; if (k < 0 || k >= cN || W.w[k0 + k] > 0.98) continue;
                const c = r * r - d * d; if (c <= 0) continue;
                h = Math.max(h, groundAt(k0 + k, 0) + Math.sqrt(c)); if (c > 2.56) { const s = Math.sqrt(c - 2.56); h = Math.max(h, groundAt(k0 + k, 1) + s, groundAt(k0 + k, 2) + s); }
            }
            need[j] = h < -1e8 ? r : h;
        }
        cY.set(need.subarray(0, cN));
        crossing(t, D);
        // over a stone or a neighbour's back he bends no tighter than a body full of water can, and comes down from it on a slant, never as over a cliff
        const Rb = N.ground.bend ?? 9, slant = N.ground.slant ?? 0.7, d1 = slant * Rb; let low = 1e9, high = -1e9;
        for (let j = 0; j < cN; j++) { const h = need[j]; if (h < low) low = h; if (h > high) high = h; }
        const far = Math.min(cN - 1, Math.ceil(high - low < 0.5 * slant * d1 ? Math.sqrt(2 * Rb * (high - low)) : d1 + (high - low - 0.5 * slant * d1) / slant));
        for (let j = 0; j < cN; j++) { let h = cY[j]; for (let d = 1; d <= far; d++) { const q = d <= d1 ? d * d / (2 * Rb) : 0.5 * slant * d1 + (d - d1) * slant; if (j >= d && need[j - d] - q > h) h = need[j - d] - q; if (j + d < cN && need[j + d] - q > h) h = need[j + d] - q; } tmp[j] = h; }
        for (let j = 0; j < cN; j++) need[j] = cY[j] = tmp[j];
        // stiff enough to bridge a hollow: smoothed, but never below what the ground asks
        const wide = Math.max(1, Math.round(N.ground.bridge / 2));
        for (let it = 0; it < 5; it++) {
            for (let j = 0; j < cN; j++) { let s = 0, w = 0; for (let d = -wide; d <= wide; d++) { const k = clamp(j + d, 0, cN - 1), q = wide + 1 - Math.abs(d); s += cY[k] * q; w += q; } tmp[j] = s / w; }
            for (let j = 0; j < cN; j++) cY[j] = it < 4 ? Math.max(need[j], tmp[j]) : Math.max(tmp[j], need[j] - 0.12);
        }
        for (let j = 0; j < cN; j++) { const w = W.w[k0 + j]; if (w > 0) cY[j] = mix(cY[j], W.y[k0 + j], w); }
        const yAt = (s) => { const x = s - k0, i = clamp(Math.floor(x), 0, cN - 2); return cY[i] + (cY[i + 1] - cY[i]) * (x - i); };
        for (let i = 0; i < n; i++) {
            const s = D - I[i], e = 1.1; Px[i] = wayAt(W.x, s); Pz[i] = wayAt(W.z, s); Py[i] = yAt(s);
            let x = wayAt(W.x, s + e) - wayAt(W.x, s - e), y = yAt(s + e) - yAt(s - e), z = wayAt(W.z, s + e) - wayAt(W.z, s - e), l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; Fx[i] = x; Fy[i] = y; Fz[i] = z;
            // his left lies level, across the way's heading; his back is what is square to both
            const hx = wayAt(W.hx, s), hz = wayAt(W.hz, s), sx = hz, sz = -hx; let ux = y * sz, uy = z * sx - x * sz, uz = -y * sx; l = Math.hypot(ux, uy, uz) || 1; Ux[i] = ux / l; Uy[i] = uy / l; Uz[i] = uz / l;
        }
        lifted();
    }
    const near2 = [];
    /** where he lies over himself or over a neighbour the ground is that body's back */
    function crossing(t, D) {
        const put = (x, y, z, r, skip) => {
            for (let j = 0; j < cN; j++) { if (skip && j + k0 < skip) continue; const dx = W.x[k0 + j] - x, dz = W.z[k0 + j] - z, rr = (rN[j] + r) * 0.97, d2 = dx * dx + dz * dz; if (d2 < rr * rr) { const h = y + Math.sqrt(rr * rr - d2); if (h > need[j]) { need[j] = h; if (h > cY[j]) cY[j] = h; } } }
        };
        if (life.knots) for (let i = n - 1; i >= 0; i -= 1) { const s = D - I[i], x = wayAt(W.x, s), z = wayAt(W.z, s), k = clamp(Math.round(s) - k0, 0, cN - 1); put(x, cY[k], z, HC[i] * rH[i], Math.round(s) + 14); }
        for (const o of over) { const q = o.spine(t); for (const p of q) put(p[0], p[1], p[2], p[3], 0); }
    }
    /** the front off the ground: from where it lifts every piece turns a little more than the one behind it */
    function lifted() {
        const D = R[ROW.D], free = 1 - sm(wayAt(W.w, D - 4) * 1.6), e = R[ROW.lift] * free, up = R[ROW.up] * RAD * free, side = R[ROW.side] * RAD * free, nod = R[ROW.nod] * free, long = Math.max(8, R[ROW.long]);          // (in his hole he has no room for it)
        if (e < 1e-3 && nod < 1e-3) return;
        let b = 0; while (b < n - 2 && S[b] < (e > 1e-3 ? long : 16)) b++;
        const reachS = S[b], dx = new Float64Array(b + 1), dy = new Float64Array(b + 1), dz = new Float64Array(b + 1);
        for (let i = 0; i < b; i++) { dx[i] = Px[i] - Px[i + 1]; dy[i] = Py[i] - Py[i + 1]; dz[i] = Pz[i] - Pz[i + 1]; }
        for (let i = b - 1; i >= 0; i--) {
            const f = sm((reachS - S[i]) / reachS), f2 = sm((reachS - 0.5 * (S[i] + S[i + 1])) / reachS);
            const turnBy = (k) => { const yaw = side * k * (0.35 + 0.65 * k), pit = up * Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.35 + up * k * 0.65 - up * 1.05 * sm((k - 0.72) / 0.28) * (0.4 + 0.3 * R[ROW.reach]); return [yaw, pit]; };
            const spin = (yaw, pit, sx, sz, v) => { const c = Math.cos(yaw), s = Math.sin(yaw); let x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c, y = v[1]; const lx = sx * c + sz * s, lz = -sx * s + sz * c, C = Math.cos(pit), Q = -Math.sin(pit), d = (x * lx + z * lz) * (1 - C); return [x * C + (0 * z - lz * y) * Q + lx * d, y * C + (lz * x - lx * z) * Q, z * C + (lx * y - 0 * x) * Q + lz * d]; };
            const hx = Fx[i], hz = Fz[i], l = Math.hypot(hx, hz) || 1, sx = hz / l, sz = -hx / l;
            const [ya, pa] = turnBy(f2), [yb, pb] = turnBy(f), d = spin(ya, pa, sx, sz, [dx[i], dy[i], dz[i]]);
            Px[i] = Px[i + 1] + d[0]; Py[i] = Py[i + 1] + d[1]; Pz[i] = Pz[i + 1] + d[2];
            const F = spin(yb, pb, sx, sz, [Fx[i], Fy[i], Fz[i]]), U = spin(yb, pb, sx, sz, [Ux[i], Uy[i], Uz[i]]);
            Fx[i] = F[0]; Fy[i] = F[1]; Fz[i] = F[2]; Ux[i] = U[0]; Uy[i] = U[1]; Uz[i] = U[2];
            const r = HC[i] * rH[i], g = ground ? ground(Px[i], Pz[i]) : 0; if (Py[i] < g + r && wayAt(W.w, D - I[i]) < 0.3) Py[i] = g + r;
        }
    }

    // ------------------------------------------------------------------------------------------------ into the joints
    const root = get(N.root ?? 'root'), M = new THREE.Matrix4(), inv = new THREE.Matrix4(), joints = line.map(([k]) => get(k)), rest = joints.map(() => new THREE.Matrix4()), one = new THREE.Matrix4(), E = new THREE.Euler(), Q4 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1);
    const own = [root, ...joints, get(N.front.lobe), get(N.front.lip)].filter(Boolean), home = new Map(own.map((b) => { b.updateMatrix(); return [b, b.matrix.clone()]; }));
    for (const b of own) b.matrixAutoUpdate = false;
    function dress(t) {
        const half = n >> 1;
        root.matrix.makeTranslation(Px[half] * mm, (Py[half] - HC[half] * rH[half]) * mm, Pz[half] * mm); root.position.setFromMatrixPosition(root.matrix); root.matrixWorldNeedsUpdate = true;
        inv.copy(root.matrix).invert();
        for (let i = 0; i < n; i++) {
            const m = rest[i].elements, fx = Fx[i], fy = Fy[i], fz = Fz[i], ux = Ux[i], uy = Uy[i], uz = Uz[i], a = rW[i], b = rH[i], c = lam[i];
            m[0] = (uy * fz - uz * fy) * a; m[1] = (uz * fx - ux * fz) * a; m[2] = (ux * fy - uy * fx) * a; m[3] = 0; m[4] = ux * b; m[5] = uy * b; m[6] = uz * b; m[7] = 0; m[8] = fx * c; m[9] = fy * c; m[10] = fz * c; m[11] = 0; m[12] = Px[i] * mm; m[13] = Py[i] * mm; m[14] = Pz[i] * mm; m[15] = 1;
            const B = joints[i]; B.matrix.multiplyMatrices(inv, rest[i]); B.position.setFromMatrixPosition(B.matrix); B.matrixWorldNeedsUpdate = true;
            inv.copy(rest[i]).invert();
        }
        // the lobe and the lip hang in the first ring but are not squeezed with it: the lobe feels about, the lip goes down when the mouth opens
        const lobe = get(N.front.lobe), lip = get(N.front.lip), k = 1 / Math.sqrt(lam[0]), mo = R[ROW.mouth], busy = Math.max(R[ROW.lift], 0.5 * R[ROW.nod]);
        if (lobe) { const h = home.get(lobe); E.set((-16 * mo + (6 * w3(t, 0.9) + 1) * busy) * RAD, 11 * w4(t, 0.7) * busy * RAD, 0); Q4.setFromEuler(E); const long = 1 + (0.16 + 0.22 * w3(t + 0.4, 0.8)) * busy; lobe.matrix.copy(h).multiply(M.compose(V1.set(0, 0, 0), Q4, V2.set(1, 1, long / Math.max(0.5, Math.pow(lam[0], 0.8))))); lobe.matrixWorldNeedsUpdate = true; }
        if (lip) { const h = home.get(lip); E.set((N.front.open * mo - 5 * (1 - mo)) * RAD, 0, 0); Q4.setFromEuler(E); lip.matrix.copy(h).multiply(M.compose(V1.set(0, 0, 0), Q4, V2.set(1, 1, 1))); lip.matrixWorldNeedsUpdate = true; }
    }
    const life = {
        knots: false,                                                            // true: his way crosses itself, he goes over himself
        get over() { return over; }, set over(v) { over = v || []; },
        land(f) { ground = f || null; for (const w of ways) w.g = []; poseT = NaN; },
        programme(acts) { const a = acts.map((q) => ({ ...q })); setOut(a[0].at || a[0].hole || a[0].lies ? a.shift() : {}); list = a; poseT = NaN; return life; },
        do(act, t) { const k = Math.max(1, Math.ceil(t / DT) + 1); runTo((k - 1) * DT); if (k < len) { len = k; st.set(track.subarray((k - 1) * NR, k * NR)); marks = marks.filter((m) => m <= t); } cur = null; list = Array.isArray(act) ? act.map((q) => ({ ...q })) : [{ ...act }]; poseT = NaN; },
        pose, update(t) { pose(t); dress(t); },
        /** his middle line at a moment: [[x, y, z, radius], ...] from head to tail */
        spine(t) { if (t !== poseT) pose(t); return Array.from({ length: n }, (_, i) => [Px[i], Py[i], Pz[i], HC[i] * rH[i]]); },
        where(t) { if (t !== poseT) pose(t); return { x: Px[0], y: Py[0], z: Pz[0], heading: Math.atan2(Fx[0], Fz[0]) / RAD, way: R[ROW.D], act: cur?.kind ?? null }; },
        /** a place of the way he takes, s millimetres on from the way's beginning (R.way: where his head is): for a thing he drags after him */
        place(s, t) { if (t !== poseT) pose(t); const k = clamp(s, 0, W.x.length - 1); return { x: wayAt(W.x, k), y: wayAt(W.w, k) > 0.02 ? mix(groundAt(Math.round(k), 0), wayAt(W.y, k), wayAt(W.w, k)) : groundAt(Math.round(k), 0), z: wayAt(W.z, k), hx: wayAt(W.hx, k), hz: wayAt(W.hz, k) }; },
        hole() { return ways[0]?.hole ?? null; },
        state(t) { if (t !== poseT) pose(t); return { D: R[ROW.D], phase: R[ROW.ph], stretch: Array.from(lam), grip: Array.from(grip), short: R[ROW.sh], mouth: R[ROW.mouth], places: Array.from(I, (q) => R[ROW.D] - q) }; },
        get marks() { return marks.slice(); }, get ended() { return ended; }, get stride() { return stride; }, length: L0, record: N,
    };
    life.programme(programme ?? [{ at: [0, 0], heading: 0 }, { rest: 1e9 }]);
    return life;
}

/** for bestiary.js: the crawl as a creature's motion */
export function crawlMotion(bones, seed, group, sp, opts = {}) {
    const record = sp.crawl ? { crawl: sp.crawl } : sp.motionRecord || {}, life = crawlLife({ bones, group }, { record, seed: opts.seed ?? seed ?? 7, programme: opts.programme });
    let last = 0;
    const local = (x, z) => { group.updateMatrix(); const p = new THREE.Vector3(x, 0, z).applyMatrix4(group.matrix.clone().invert()).divideScalar(life.record.mm); return [p.x, p.z]; }, size = () => (group.scale.x || 1) * life.record.mm;
    return {
        case: 'crawl', life, probe: (t) => life.where(t), motion(t) { last = t; life.update(t); },
        controls: { speed(v) { life.do(v > 0 ? { crawl: { ahead: 4000 }, speed: v / size() } : { rest: 1e9 }, last); }, turn() {}, walkTo(x, z, o = {}) { life.do({ crawl: { to: local(x, z) }, speed: o.speed ? o.speed / size() : undefined }, last); }, moving: () => life.where(last).act === 'crawl' },
        extend(api) { api.life = life; api.touch = () => life.do([{ touch: 1 }, { home: life.hole() != null }].filter((a) => a.home !== false), last); },
    };
}
