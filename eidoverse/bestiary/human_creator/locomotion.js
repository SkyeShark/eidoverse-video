const THREE = globalThis.THREE;

export function hash01(i, seed) {

    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
    x ^= x >>> 16;
    return (x >>> 8) / 16777216;
}

export const ZAX = new THREE.Vector3(0, 0, 1);

const armSmooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export function armSeeds(h) {

    return {
        dAz: (h(1) - 0.5) * 0.45,
        wanderK: (h(2) - 0.5) * 2.0 * 2.2, wanderL: 0.30 + 0.30 * h(3), wanderPh: h(4) * 6.2832,
        coilSide: h(5) < 0.5 ? -1 : 1, coilS0: 0.50 + 0.22 * h(6), coilG: 0.28 + 0.30 * h(7),
        tipLift: h(8) < 0.35 ? 0.015 + 0.03 * h(9) : 0.0, drape: 0.10 + 0.08 * h(10),
        ph0: h(11) * 6.2832, ph1: h(12) * 6.2832,
    };
}

export const armCoilMul = (a, t) => 1.0 + 0.10 * Math.sin(6.2832 * 0.06 * t + a.ph0);
export function armCurvature(a, sm, u, L, coilMul, t) {

    let kap = a.wanderK * Math.sin(6.2832 * sm / a.wanderL + a.wanderPh) * (0.3 + 0.7 * armSmooth(0.05, 0.3, u));
    const rem = Math.max(L - sm, 0.0);
    kap += a.coilSide * coilMul * armSmooth(a.coilS0, a.coilS0 + 0.12, u) / (0.010 + a.coilG * rem);
    kap += 0.9 * Math.sin(6.2832 * 0.21 * t - 9.0 * u + a.ph1) * armSmooth(0.75, 1.0, u);
    return kap;
}

export function frameOps(group, P) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
    group.updateMatrixWorld(true);
    const ops = {
        P,
        Pinv: new M4().copy(P.matrixWorld).invert(),

        vA: new V3(), vB: new V3(), vC: new V3(), qa: new Q(), qb: new Q(), mA: new M4(),
    };
    ops.refresh = () => { ops.Pinv.copy(P.matrixWorld).invert(); };
    ops.inP = (b) => new V3().setFromMatrixPosition(new M4().multiplyMatrices(ops.Pinv, b.matrixWorld));
    ops.qInP = (b) => new Q().setFromRotationMatrix(new M4().multiplyMatrices(ops.Pinv, b.matrixWorld));
    ops.setWorldQ = (b, qWorldP) => {
        const pq = ops.qInP(b.parent);
        b.quaternion.copy(pq.invert().multiply(qWorldP));
        b.updateMatrixWorld(true);
    };
    ops.aim = (b, from, to, dirWanted) => {
        const cur = ops.vA.copy(to).sub(from).normalize();
        ops.qa.setFromUnitVectors(cur, dirWanted);
        ops.setWorldQ(b, ops.qa.multiply(ops.qInP(b)));
    };
    return ops;
}

export function gaitScheduler(group, root0, legs, G, opts = {}) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
    const duty = G.duty, stride0 = G.stride, fMax = G.fMax, lift = G.lift;
    const UP = new V3(0, 1, 0);

    const EASE = 0.6, DT = 1 / 120, AHEAD = 2.0;
    const sched = (opts.walk?.schedule || []).map(([t, v, w]) => ({ t, v, w }));
    if (!sched.length || sched[0].t > 0) sched.unshift({ t: 0, v: 0, w: 0 });
    const ctl = (t) => {

        let v = sched[0].v, w = sched[0].w;
        for (let i = 1; i < sched.length && sched[i].t <= t; i++) {
            const s = Math.min(1, (t - sched[i].t) / EASE), e = s * s * (3 - 2 * s);
            const vPrev = v, wPrev = w;
            v = vPrev + (sched[i].v - vPrev) * e;
            w = wPrev + (sched[i].w - wPrev) * e;
        }
        return { v, w };
    };
    const scaleOf = () => group.scale.x || 1;

    const TS = G.turnStride ?? 1;

    const footSpeed = (vg, w) => {
        let m = Math.abs(vg);
        for (const L of legs) { const N = L.Nw || L.N; m = Math.max(m, Math.hypot(w * N.z / TS, vg - w * N.x / TS)); }
        return m;
    };

    const fMin = G.fMin ?? 1.0;

    let cache = null, schedVersion = 0;

    const OPT = legs.some((L) => L.walkW);

    const WALK_X = 0.5, SETTLE_N = 1.5;
    const PLACES = legs.some((L) => L.Nw);
    const settleN = PLACES ? SETTLE_N : 1;
    function integrate(tEnd) {
        const n = Math.max(2, Math.ceil(tEnd / DT) + 1);
        const k = 1 / scaleOf();
        if (!cache || cache.version !== schedVersion || cache.k !== k) {
            cache = { version: schedVersion, k, len: 0, cap: 0, starts: [], resumes: [],
                s: { x: 0, z: 0, th: 0, c: 0, owe: 0, fPrev: 0, fSet: 0 } };
        }
        if (cache.len < n) {
            if (cache.cap < n) {
                const cap = Math.max(n, 2 * cache.cap, 512);
                for (const key of (OPT ? ['T', 'X', 'Z', 'TH', 'C', 'MV'] : ['T', 'X', 'Z', 'TH', 'C'])) {
                    const a = new Float64Array(cap);
                    if (cache[key]) a.set(cache[key].subarray(0, cache.len));
                    cache[key] = a;
                }
                cache.cap = cap;
            }
            const s = cache.s, T = cache.T, X = cache.X, Z = cache.Z, TH = cache.TH, C = cache.C, MV = cache.MV;
            for (let i = cache.len; i < n; i++) {
                const t = i * DT;
                T[i] = t; X[i] = s.x; Z[i] = s.z; TH[i] = s.th; C[i] = s.c;
                const { v, w } = ctl(t);
                const vg = v * k;
                const fm = Math.min(fMax, footSpeed(vg, w) / stride0);
                let f = 0;
                if (fm > 1e-6) {
                    f = Math.max(fm, fMin);
                    s.owe = settleN;
                    if (PLACES) s.fSet = 0;
                } else if (s.owe > 0) {
                    if (PLACES && s.fSet === 0) {
                        const c0 = ctl(Math.max(0, t - EASE));
                        s.fSet = Math.max(fMin, Math.min(fMax, footSpeed(c0.v * k, c0.w) / stride0));
                    }
                    f = Math.min(PLACES ? s.fSet : fMin, s.owe / DT);
                    s.owe -= f * DT;
                }
                if (OPT) {

                    if (fm > 1e-6 && i > 0 && MV[i - 1] !== T[i - 1]) cache.resumes.push({ i, t });
                    MV[i] = fm > 1e-6 ? t : (i > 0 ? MV[i - 1] : -1);
                }
                if (f > 0 && s.fPrev === 0) cache.starts.push({ i, c: s.c });
                s.fPrev = f;
                s.x += Math.sin(s.th) * vg * DT; s.z += Math.cos(s.th) * vg * DT; s.th += w * DT; s.c += f * DT;
            }
            cache.len = n;
        }
        return { T: cache.T, X: cache.X, Z: cache.Z, TH: cache.TH, C: cache.C, MV: cache.MV, n,
            starts: cache.starts.filter((e) => e.i < n).map((e) => e.c),
            resumes: OPT ? cache.resumes.filter((e) => e.i < n).map((e) => e.t) : null };
    }
    const at = (S, A, t) => {
        const u = Math.max(0, Math.min(S.n - 1, t / DT)), i = Math.min(S.n - 2, Math.floor(u)), f = u - i;
        return A[i] + (A[i + 1] - A[i]) * f;
    };
    const timeOfCycle = (S, c) => {
        if (c <= S.C[0]) return 0;
        if (c >= S.C[S.n - 1]) return S.T[S.n - 1];
        let lo = 0, hi = S.n - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S.C[m] < c) lo = m; else hi = m; }
        const d = S.C[hi] - S.C[lo];
        return S.T[lo] + (d > 1e-12 ? (c - S.C[lo]) / d : 0) * DT;
    };
    const bodyM = (S, t) => {
        const th = at(S, S.TH, t);
        const q = new Q().setFromAxisAngle(UP, th).multiply(root0.q);
        const p = new V3(root0.p.x + at(S, S.X, t), root0.p.y, root0.p.z + at(S, S.Z, t));
        return { m: new M4().compose(p, q, new V3(1, 1, 1)), th, p, q };
    };

    function footAt(L, S, t) {
        const cyc = at(S, S.C, t) + L.off;
        const k = Math.floor(cyc), ph = cyc - k;
        if (L.walkW) return footW(L, S, t, cyc, k, ph);
        const plant = (kk) => {

            const fz = frozen.get(L)?.get(kk);
            if (fz) return { p: fz.p.clone(), th: fz.th };

            const tm = timeOfCycle(S, kk + duty * L.center - L.off);
            const bm = bodyM(S, tm);
            return { p: L.N.clone().applyMatrix4(bm.m), th: bm.th };
        };
        let foot, th, up = 0, s = 0;
        if (ph < duty) {
            const p0 = plant(k);
            foot = p0.p; th = p0.th;
        } else {

            s = (ph - duty) / (1 - duty);
            const cNow = cyc - L.off;
            let cGo = null;
            for (const c0 of S.starts) { if (c0 <= cNow + 1e-9) cGo = c0; else break; }
            if (cGo != null) {
                const cg = cGo + L.off, kg = Math.floor(cg), sg = (cg - kg - duty) / (1 - duty);
                if (kg === k && sg > 0) s = Math.max(0, (s - sg) / (1 - sg));
            }

            const sh = Math.min(1, Math.max(0, (s - 0.1) / 0.9));
            const e = sh * sh * (3 - 2 * sh);
            const p0 = plant(k), p1 = plant(k + 1);
            foot = p0.p.clone().lerp(p1.p, e);

            const step = p0.p.distanceTo(p1.p) + Math.abs(p1.th - p0.th) * Math.hypot(L.N.x, L.N.z);
            const sl = Math.sin(Math.PI * s);
            up = sl * sl * Math.min(1, step / (0.35 * stride0));
            foot.y += lift * up;
            th = p0.th + (p1.th - p0.th) * e;
        }
        L.ph = ph; L.stance = ph < duty; L.up = up; L.swing = s; L.target = foot.clone();
        return { foot, th, up };
    }

    const horizon = (S, tr) => {
        let h = Math.min(tr + AHEAD, S.T[S.n - 1]);
        for (const r of S.resumes) if (r > tr + 1e-9) { h = Math.min(h, r - DT); break; }
        return h;
    };

    function planW(L, S, t, kk) {
        const fz = frozen.get(L)?.get(kk);
        if (fz) return { p: fz.p.clone(), th: fz.th, w: fz.w };
        const cTd = kk - L.off, cCe = cTd + duty * L.center;
        const tm = Math.min(timeOfCycle(S, cCe), horizon(S, Math.min(t, timeOfCycle(S, cTd))));
        const bm = bodyM(S, tm);
        const tl = S.MV[Math.max(0, Math.min(S.n - 1, Math.floor(tm / DT)))];
        const w = tl >= 0 && at(S, S.C, tl) >= cCe - WALK_X ? 1 : 0;
        return { p: (w === 1 ? (L.Nw || L.N) : L.N).clone().applyMatrix4(bm.m), th: bm.th, w };
    }

    function swingClock(L, S, k, t) {
        const c = at(S, S.C, t);
        const raw = (c + L.off - k - duty) / (1 - duty);
        let b = 0;
        for (let q = S.starts.length - 1; q >= 0; q--) {
            if (S.starts[q] > c + 1e-9) continue;
            const cg = S.starts[q] + L.off, kg = Math.floor(cg), sg = (cg - kg - duty) / (1 - duty);
            if (sg > 0 && kg === k) b = sg;
            else if (sg > 0 && kg === k - 1) b = -(1 - retarget(sg)) * (1 - sg);
            break;
        }
        return { raw, b, s: b !== 0 ? Math.min(1, Math.max(0, (raw - b) / (1 - b))) : raw };
    }

    function airborne(L, S, t, k, ph) {
        if (ph >= duty) return true;
        if (ph < duty - RT_HI * (1 - duty) || !S.starts.length) return false;
        const ck = swingClock(L, S, k, t);
        return ck.b < 0 && ck.raw >= ck.b;
    }

    function swingPath(L, p0, p1, s, o) {
        const sh = Math.min(1, Math.max(0, (s - 0.1) / 0.9));
        const e = sh * sh * (3 - 2 * sh);
        o.pos.copy(p0.p).lerp(p1.p, e);
        const Nr = L.Nw || L.N;
        const step = p0.p.distanceTo(p1.p) + Math.abs(p1.th - p0.th) * Math.hypot(Nr.x, Nr.z);
        const sl = Math.sin(Math.PI * s);
        o.up = sl * sl * Math.min(1, step / (0.35 * stride0));
        o.h = (p1.w > p0.w && L.liftPlace != null ? L.liftPlace : (L.lift ?? lift)) * o.up;
        o.th = p0.th + (p1.th - p0.th) * e;
        o.w = p0.w + (p1.w - p0.w) * e;
        return o;
    }

    const swingRec = new Map();
    function swingEvents(L, S, k, t, out) {
        out.length = 0;
        const t1 = Math.min(t, timeOfCycle(S, k + 1 - L.off));
        const rs = swingRec.get(L)?.get(k);
        if (rs) for (const r of rs) if (r.tag <= t1 + 1e-9) out.push({ t: r.tag, p1: r.p1 });
        if (S.resumes.length) {
            const b = swingClock(L, S, k, t).b;
            const tLift = timeOfCycle(S, (b < 0 ? k + duty + b * (1 - duty) : k + duty) - L.off);
            for (let i = S.resumes.length - 1; i >= 0; i--) {
                const r = S.resumes[i];
                if (r > t1 + 1e-9) continue;
                if (r <= tLift + 1e-9) break;
                out.push({ t: r, p1: planW(L, S, r - 0.5 * DT, k + 1) });
            }
        }
        if (out.length > 1) out.sort((a, b) => a.t - b.t);
        return out;
    }

    const RT_LO = 0.05, RT_HI = 0.3;
    const retarget = (raw) => { const x = Math.min(1, Math.max(0, (1 - raw - RT_LO) / (RT_HI - RT_LO))); return x * x * (3 - 2 * x); };
    const sameP = (a, b) => a.p.distanceTo(b.p) < 1e-12 && Math.abs(b.th - a.th) < 1e-12 && a.w === b.w;
    const mixP = (a, b, r) => ({ p: a.p.clone().lerp(b.p, r), th: a.th + (b.th - a.th) * r, w: a.w + (b.w - a.w) * r });

    const EV2 = [];
    function plantW(L, S, t, kk) {
        const fz = frozen.get(L)?.get(kk);
        if (fz) return { p: fz.p.clone(), th: fz.th, w: fz.w };
        const P = planW(L, S, t, kk);
        const ev = swingEvents(L, S, kk - 1, t, EV2);
        if (!ev.length) return P;
        let T = ev[0].p1;
        for (let i = 0; i < ev.length; i++) {
            const pb = i + 1 < ev.length ? ev[i + 1].p1 : P;
            if (sameP(ev[i].p1, pb)) continue;
            const r = retarget(swingClock(L, S, kk - 1, ev[i].t).raw);
            T = r >= 1 ? pb : r <= 0 ? T : mixP(T, pb, r);
        }
        return T;
    }
    const sw1 = { pos: new V3(), up: 0, h: 0, th: 0, w: 0 }, sw2 = { pos: new V3(), up: 0, h: 0, th: 0, w: 0 }, EV = [];

    function footW(L, S, t, cyc, k, ph) {
        let foot, th, up = 0, s = 0;
        const air = airborne(L, S, t, k, ph);
        if (!air) {
            const p0 = plantW(L, S, t, k);
            foot = p0.p; th = p0.th;
            L.w = p0.w;
        } else {
            const ck = swingClock(L, S, k, t);
            s = ck.s;
            const low = Math.min(1, 1 - ck.b);
            const p0 = plantW(L, S, t, k), p1 = planW(L, S, t, k + 1);
            const ev = swingEvents(L, S, k, t, EV);
            let T = ev.length ? ev[0].p1 : p1;
            const A = swingPath(L, p0, T, s, sw1);
            for (let i = 0; i < ev.length; i++) {
                const pb = i + 1 < ev.length ? ev[i + 1].p1 : p1;
                if (sameP(ev[i].p1, pb)) continue;
                const cki = swingClock(L, S, k, ev[i].t), r = retarget(cki.raw);
                if (r <= 0) continue;
                const Tn = r >= 1 ? pb : mixP(T, pb, r);
                const si = cki.s;
                if (si <= 1e-12) { T = Tn; swingPath(L, p0, T, s, A); continue; }
                const B = swingPath(L, p0, Tn, s, sw2);
                const sp = Math.min(1, Math.max(0, (s - si) / (1 - si)));
                const gh = Math.min(1, Math.max(0, (sp - 0.1) / 0.9)), g = gh * gh * (3 - 2 * gh);
                const Nr = L.Nw || L.N;
                const d = T.p.distanceTo(Tn.p) + Math.abs(Tn.th - T.th) * Math.hypot(Nr.x, Nr.z);
                const sl = Math.sin(Math.PI * sp), arc = sl * sl * Math.min(1, d / (0.35 * stride0));
                A.pos.lerp(B.pos, g);
                A.up = Math.max(A.up + (B.up - A.up) * g, arc);
                A.h = Math.max(A.h + (B.h - A.h) * g, (L.lift ?? lift) * arc);
                A.th += (B.th - A.th) * g;
                A.w += (B.w - A.w) * g;
                T = Tn;
            }
            foot = A.pos.clone();
            up = A.up * low;

            foot.y += A.h * low;
            th = A.th;
            L.w = A.w;
        }
        L.ph = ph; L.stance = !air; L.up = up; L.swing = s; L.target = foot.clone();
        return { foot, th, up };
    }

    const frozen = new Map();
    function freezeAt(t) {
        for (const [, m] of frozen) for (const [kk, p] of m) if (p.tag > t) m.delete(kk);
        if (OPT) {
            for (const [, m] of swingRec) {
                for (const [kk, a] of m) {
                    const keep = a.filter((r) => r.tag <= t);
                    if (keep.length) m.set(kk, keep); else m.delete(kk);
                }
            }
        }
        if (!legs.length) return;
        const S = integrate(t + AHEAD);
        const tF = OPT ? Math.min(t, api.now) : t;
        for (const L of legs) {
            const cyc = at(S, S.C, L.walkW ? tF : t) + L.off;
            const k = Math.floor(cyc);
            if (L.walkW) {
                if (airborne(L, S, tF, k, cyc - k)) {
                    let m = swingRec.get(L);
                    if (!m) swingRec.set(L, (m = new Map()));
                    const a = m.get(k) || [];
                    if (!a.some((r) => Math.abs(r.tag - tF) < 1e-12)) a.push({ tag: tF, p1: planW(L, S, tF, k + 1) });
                    m.set(k, a);
                    for (const kk of [...m.keys()]) if (kk < k - 1) m.delete(kk);
                    continue;
                }
                let m = frozen.get(L);
                if (!m) frozen.set(L, (m = new Map()));
                if (m.has(k)) continue;
                const p = plantW(L, S, tF, k);
                m.set(k, { p: p.p, th: p.th, w: p.w, tag: tF });
                for (const kk of [...m.keys()]) if (kk < k - 1) m.delete(kk);
                continue;
            }
            if (cyc - k >= duty) continue;
            let m = frozen.get(L);
            if (!m) frozen.set(L, (m = new Map()));
            if (m.has(k)) continue;
            const tm = timeOfCycle(S, k + duty * L.center - L.off);
            const bm = bodyM(S, tm);
            m.set(k, { p: L.N.clone().applyMatrix4(bm.m), th: bm.th, tag: t });
            for (const kk of [...m.keys()]) if (kk < k - 1) m.delete(kk);
        }
    }
    const command = (t, v, w) => {
        freezeAt(t);
        while (sched.length > 1 && sched[sched.length - 1].t > t) sched.pop();
        const last = sched[sched.length - 1];
        sched.push({ t, v: v ?? last.v, w: w ?? last.w });
        schedVersion++;
    };

    const restAt = (t) => {

        const c = ctl(t), last = sched[sched.length - 1];
        return last.v === 0 && last.w === 0 && Math.abs(c.v) < 1e-12 && Math.abs(c.w) < 1e-12;
    };
    function settle(t0) {
        if (restAt(t0)) return t0;
        command(t0, 0, 0);
        return t0 + EASE;
    }
    function planTurn(t, dth, rate) {
        dth = Math.atan2(Math.sin(dth), Math.cos(dth));
        if (Math.abs(dth) < 1e-9) return t;
        const W = Math.min(rate, Math.abs(dth) / EASE);
        const T = Math.abs(dth) / W;
        command(t, 0, Math.sign(dth) * W);
        command(t + T, 0, 0);
        return t + T + EASE;
    }
    function planWalk(t, dist, speed) {

        if (dist < 1e-12) return t;
        const k = scaleOf();
        const V = Math.min(speed, dist * k / EASE);
        const T = dist * k / V;
        command(t, V, 0);
        command(t + T, 0, 0);
        return t + T + EASE;
    }

    function parentToP(x, z) {
        group.updateMatrixWorld(true);
        const toP = new M4().copy(P0().matrixWorld).invert();
        if (group.parent) toP.multiply(group.parent.matrixWorld);
        return { p: new V3(x, 0, z).applyMatrix4(toP), toP };
    }
    function headingToP(a, toP) {
        const o = new V3(0, 0, 0).applyMatrix4(toP), d = new V3(Math.sin(a), 0, Math.cos(a)).applyMatrix4(toP).sub(o);
        return Math.atan2(d.x, d.z);
    }
    let P0 = () => group;
    const api = {
        sched, EASE, DT,
        speed(v, t = api.now) { command(t, v, null); },
        turn(w, t = api.now) { command(t, null, w); },

        walkTo(x, z, o = {}) {
            if (typeof o === 'number') o = { speed: o };
            const { speed = G.walkSpeed * scaleOf(), turnRate = G.turnRate ?? 0.8 } = o;
            let t = settle(api.now);
            const S = integrate(t + DT), body = bodyM(S, t);
            const { p: q, toP } = parentToP(x, z);
            const dx = q.x - body.p.x, dz = q.z - body.p.z;
            const bearing = Math.atan2(dx, dz);
            t = planTurn(t, bearing - body.th, turnRate);
            t = planWalk(t, Math.hypot(dx, dz), speed);
            if (o.heading != null) t = planTurn(t, headingToP(o.heading, toP) - bearing, turnRate);
            api.until = t;
            return t;
        },

        setHeading(a, o = {}) {
            const { turnRate = G.turnRate ?? 0.8 } = o;
            let t = settle(api.now);
            const S = integrate(t + DT), body = bodyM(S, t);
            const { toP } = parentToP(0, 0);
            t = planTurn(t, headingToP(a, toP) - body.th, turnRate);
            api.until = t;
            return t;
        },

        pose(t = api.now) {
            const S = integrate(t + DT), b = bodyM(S, t);
            const { toP } = parentToP(0, 0);
            const fromP = toP.clone().invert();
            const p = b.p.clone().applyMatrix4(fromP);
            const o = new V3().applyMatrix4(fromP), d = new V3(Math.sin(b.th), 0, Math.cos(b.th)).applyMatrix4(fromP).sub(o);
            return { x: p.x, z: p.z, heading: Math.atan2(d.x, d.z) };
        },
        moving(t = api.now) { const c = ctl(t); return Math.abs(c.v) > 1e-9 || Math.abs(c.w) > 1e-9 || t < (api.until ?? 0); },
        now: 0,
        until: 0,
    };
    return { integrate, at, timeOfCycle, bodyM, footAt, command, controls: api, AHEAD, DT,
        setFrameNode(P) { P0 = () => P; } };
}

export const DONOR_EYE = { octopus_eye: 'saccade' };
export function eyeSaccade(t, h) {
    const seg = Math.floor(t / 1.7), f = t / 1.7 - seg;
    const pick = (s, o) => (h(s * 13 + o) - 0.5);
    const w = Math.min(1, f / 0.04);
    const yaw = (pick(seg - 1, 1) + (pick(seg, 1) - pick(seg - 1, 1)) * w) * 0.35;
    const pitch = (pick(seg - 1, 2) + (pick(seg, 2) - pick(seg - 1, 2)) * w) * 0.18;
    return { yaw, pitch };
}

export const DONOR_SOLVER = { arthropod_leg: 'tarsus', tarsus: 'tarsus', tentacle: 'tentacle', octopus_arm: 'tentacle',
    plantigrade: 'plantigrade', digitigrade: 'digitigrade', paw: 'paw', mech: 'mech', mech_leg: 'mech' };
export function slotAnatomy(c, sp = {}) {
    return DONOR_SOLVER[c?.graft?.anatomy] ?? c?.anatomy ?? sp.anatomy?.[c?.kind]
        ?? (sp.family === 'arthropod' ? 'tarsus' : 'plantigrade');
}

export function tarsusSlot(c, js, bones) {
    const ik = c.ik || {};
    const by = (n) => (n ? bones.get(n) || null : null);
    let coxa = by(ik.coxa), femur = by(ik.femur), tibia = by(ik.tibia), tarsus = by(ik.tarsus);
    const g = c.graft;
    if (Array.isArray(g?.roles) && Array.isArray(g?.joints)) {
        const role = (r) => { const i = g.roles.indexOf(r); return i >= 0 ? by(g.joints[i]) : null; };
        tibia = tibia || role('tibia');
        tarsus = tarsus || role('tarsus_1') || role('tarsus');
        const ti = js.indexOf(tibia);

        const ri = g.root ? js.findIndex((b) => b && b.name === g.root) : -1;
        if (ri >= 0 && ri < ti) {
            femur = femur || (ri >= 1 ? js[ri - 1] : js[ri]);
            coxa = coxa || by(g.coxa) || femur;
        }
        femur = femur || (ti >= 1 ? js[ti - 1] : null);
        coxa = coxa || (ti >= 2 ? js[ti - 2] : null);
    }
    return { coxa: coxa || js[0], femur: femur || js[2] || js[1], tibia: tibia || js[3], tarsus: tarsus || js[4] };
}

function drawnLow(group, Pinv) {

    const cache = new Map();
    const v = new THREE.Vector3();
    return (bones) => {
        const set = new Set(bones.filter(Boolean));
        let low = Infinity;
        group.traverse((o) => {
            if (!o.isSkinnedMesh || !o.geometry?.attributes?.skinIndex) return;
            const key = `${o.uuid}|${[...set].map((b) => b.name).join(',')}`;
            if (!cache.has(key)) {
                const g = o.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ids = [];
                const on = o.skeleton.bones.map((b) => set.has(b));
                if (on.some(Boolean)) {
                    for (let i = 0; i < si.count; i++) {
                        let cmax = 0, w = sw.getX(i);
                        for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > w) { w = sw.getComponent(i, q); cmax = q; }
                        if (on[si.getComponent(i, cmax)]) ids.push(i);
                    }
                }
                cache.set(key, ids);
            }
            const ids = cache.get(key);
            if (!ids.length) return;
            const pos = o.geometry.attributes.position;
            for (const i of ids) {
                o.applyBoneTransform(i, v.fromBufferAttribute(pos, i));
                v.applyMatrix4(o.matrixWorld).applyMatrix4(Pinv);
                if (v.y < low) low = v.y;
            }
        });
        return low;
    };
}

export function drawnReach(group, joints) {

    group.updateMatrixWorld(true);
    const gi = new THREE.Matrix4().copy(group.matrixWorld).invert(), W = new THREE.Matrix4();
    const at = new Map(joints.map((b, k) => {
        W.multiplyMatrices(gi, b.matrixWorld);
        return [b, { k, P: new THREE.Vector3().setFromMatrixPosition(W), Y: new THREE.Vector3().setFromMatrixColumn(W, 1).normalize() }];
    }));
    const out = new Array(joints.length).fill(0.0);
    const v = new THREE.Vector3(), seen = new Set();
    group.traverse((o) => {
        if (!o.isSkinnedMesh || !o.geometry?.attributes?.skinIndex || seen.has(o.geometry.attributes.position)) return;
        seen.add(o.geometry.attributes.position);
        const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
        const sb = o.skeleton.bones;
        W.multiplyMatrices(gi, o.matrixWorld);
        for (let i = 0; i < pos.count; i++) {
            let c = 0, w = sw.getX(i);
            for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > w) { w = sw.getComponent(i, q); c = q; }
            const e = at.get(sb[si.getComponent(i, c)]);
            if (!e) continue;
            const d = -v.fromBufferAttribute(pos, i).applyMatrix4(W).sub(e.P).dot(e.Y);
            if (d > out[e.k]) out[e.k] = d;
        }
    });
    return out;
}

export function drawnSupport(group, bones) {
    const set = new Set(bones.filter(Boolean));
    const per = new Map([...set].map((b) => [b, []]));
    const v = new THREE.Vector3(), inv = new THREE.Matrix4();
    group.updateMatrixWorld(true);
    const seen = new Set();
    group.traverse((o) => {
        if (!o.isSkinnedMesh || !o.geometry?.attributes?.skinIndex || seen.has(o.geometry.attributes.position)) return;
        seen.add(o.geometry.attributes.position);
        const g = o.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
        const sb = o.skeleton.bones;
        if (!sb.some((b) => set.has(b))) return;
        for (let i = 0; i < si.count; i++) {
            let c = 0, w = sw.getX(i);
            for (let q = 1; q < 4; q++) if (sw.getComponent(i, q) > w) { w = sw.getComponent(i, q); c = q; }
            const b = sb[si.getComponent(i, c)];
            if (w < 0.999 || !set.has(b)) continue;
            o.applyBoneTransform(i, v.fromBufferAttribute(pos, i));
            v.applyMatrix4(o.matrixWorld).applyMatrix4(inv.copy(b.matrixWorld).invert());
            per.get(b).push(v.x, v.y, v.z);
        }
    });
    const parts = [...per].filter(([, a]) => a.length).map(([bone, a]) => ({ bone, p: Float64Array.from(a) }));
    const M = new THREE.Matrix4();
    const low = (Pinv, at = null) => {
        let lo = Infinity;
        for (const { bone, p } of parts) {
            const e = M.multiplyMatrices(Pinv, bone.matrixWorld).elements;
            for (let i = 0; i < p.length; i += 3) {
                const y = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13];
                if (y < lo) {
                    lo = y;
                    if (at) at.set(e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + e[12], y, e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + e[14]);
                }
            }
        }
        return lo;
    };
    return { low, count: parts.reduce((s, x) => s + x.p.length / 3, 0) };
}

export function liftClear(L, ops, support, groundY, passes = 4) {
    const V3 = THREE.Vector3;
    let lifted = 0.0;
    const at = new V3();
    for (let k = 0; k < passes; k++) {
        const need = groundY - support.low(ops.Pinv, at);
        if (need <= 1e-6) break;
        const r = at.clone().sub(ops.inP(L.femur)), rho = r.length();
        const lvl = new V3(r.x, 0, r.z);
        if (rho < 1e-6 || lvl.lengthSq() < 1e-12) break;
        const n = new V3().crossVectors(lvl.normalize(), new V3(0, 1, 0)).normalize();
        const a0 = Math.asin(Math.max(-1, Math.min(1, r.y / rho))), a1 = Math.asin(Math.max(-1, Math.min(1, (r.y + need) / rho)));
        ops.setWorldQ(L.femur, new THREE.Quaternion().setFromAxisAngle(n, a1 - a0).multiply(ops.qInP(L.femur)));
        lifted += need;
    }
    return lifted;
}
export function tarsusStand(L, tip, ctx, foot = null) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion;
    const { ops, G = {}, root0, group } = ctx;
    const { inP, qInP, setWorldQ, aim } = ops;
    const UP = new V3(0, 1, 0);
    const groundY = G.groundY ?? 0.0, clear = G.tipClear ?? 0.0003, reserve = G.reachReserve ?? 0.02;
    const side = L.side === 'R' ? -1 : 1;
    const q0 = { tibia: L.tibia.quaternion.clone(), tarsus: L.tarsus.quaternion.clone() };
    const F = inP(L.femur);
    const reach = () => inP(L.tarsus).distanceTo(F);

    const setKnee = (f) => { L.tibia.quaternion.copy(q0.tibia).multiply(new Q().setFromAxisAngle(ZAX, f)); L.tibia.updateMatrixWorld(true); };
    setKnee(0.0);
    const dStraight = reach();

    let lo = Math.max(0.0, ctx.kneeRange?.[0] ?? 0.0), hi = Math.min(1.2, ctx.kneeRange?.[1] ?? 1.2);
    let dWant = (1.0 - reserve) * dStraight;

    const KS = Array.isArray(ctx.kneeStops) && ctx.kneeStops[1] > ctx.kneeStops[0] ? ctx.kneeStops : null;
    if (KS) {
        setKnee(KS[0]); const dExt = reach();
        setKnee(KS[1]); const dFold = reach();
        if (dExt > dFold) { lo = KS[0]; hi = KS[1]; dWant = 0.5 * (dExt + dFold); }
    }
    for (let it = 0; it < 40; it++) { const m = 0.5 * (lo + hi); setKnee(m); if (reach() > dWant) lo = m; else hi = m; }
    const knee = 0.5 * (lo + hi);
    setKnee(knee);
    const d = reach();

    const C = inP(L.coxa), A0 = inP(L.tarsus);
    const lat = new V3(side, 0, 0).applyQuaternion(root0.q);
    const yaw = Math.atan2(lat.x, lat.z) - Math.atan2(A0.x - C.x, A0.z - C.z);
    setWorldQ(L.coxa, new Q().setFromAxisAngle(UP, Math.atan2(Math.sin(yaw), Math.cos(yaw))).multiply(qInP(L.coxa)));

    const low = foot && group ? drawnLow(group, ops.Pinv) : null;
    let hA = groundY + clear, trim = 0.0;
    const setAnkle = (h) => {
        const Fp = inP(L.femur);
        const drop = Math.max(-d, Math.min(d, h - Fp.y));
        const dir = lat.clone().multiplyScalar(Math.sqrt(Math.max(0, d * d - drop * drop))).add(new V3(0, drop, 0)).normalize();
        aim(L.femur, Fp, inP(L.tarsus), dir);
    };

    const AR = ctx.ankleRange || null;
    const inAR = (a) => (AR ? Math.max(AR[0], Math.min(AR[1], a)) : a);
    const hinge = (measure) => {
        const at = (a) => {
            L.tarsus.quaternion.copy(q0.tarsus).multiply(new Q().setFromAxisAngle(ZAX, inAR(a)));
            L.tarsus.updateMatrixWorld(true);
            return measure();
        };
        let x0 = trim, f0 = at(x0), x1 = trim + 0.05, f1 = at(x1);
        for (let it = 0; it < 24 && Math.abs(f1) > 1e-9 && Math.abs(f1 - f0) > 1e-14; it++) {
            const x2 = x1 - f1 * (x1 - x0) / (f1 - f0);
            x0 = x1; f0 = f1; x1 = x2; f1 = at(x1);
        }
        trim = inAR(x1);
        at(trim);
    };
    const level = () => new V3(1, 0, 0).applyQuaternion(qInP(L.tarsus)).y;
    for (let pass = 0; pass < 8; pass++) {
        setAnkle(hA);
        hinge(level);
        const e = (tip ? inP(tip).y : inP(L.tarsus).y) - (groundY + clear);
        if (Math.abs(e) < 1e-7) break;
        hA -= e;
    }
    let lows = null;
    if (low) {
        const claws = () => low(foot.claws) - (groundY + clear);
        for (let pass = 0; pass < 12; pass++) {
            setAnkle(hA);
            hinge(claws);
            lows = { tibia: low([L.tibia]), tarsus: low(foot.tarsi), claws: low(foot.claws) };
            let need = (groundY + clear) - Math.min(lows.tibia, lows.tarsus);

            if (need < 1e-6 && AR) need = (groundY + clear) - lows.claws;
            if (need < 1e-6) break;
            hA += need;
        }
    }
    return { knee, trim, reach: d, straight: dStraight, ankleY: inP(L.tarsus).y, tipY: tip ? inP(tip).y : null, yaw, lows };
}

export function tarsusFrames(L, ops, root0, rootInv0) {
    const { inP, qInP } = ops;
    L.C = inP(L.coxa); L.F = inP(L.femur); L.K = inP(L.tibia); L.A = inP(L.tarsus);
    L.Lf = L.F.distanceTo(L.K); L.Lt = L.K.distanceTo(L.A);
    L.N = L.A.clone().applyMatrix4(rootInv0);
    L.qTar = qInP(L.tarsus).premultiply(root0.q.clone().invert());
    return L;
}

export const solverKey = (anatomy) => (anatomy === 'tentacle' ? 'tentacle' : anatomy === 'tarsus' ? 'tarsus' : 'limb');

export function slotInit(solvers, L, c, js, ctx) {
    const { bones, group, G, ops, root0, rootInv0 } = ctx;
    const n = js.length;
    if (L.anatomy === 'tentacle') {
        L.joints = js; L.tipNode = c.tip ? (group.getObjectByName(c.tip) || null) : null;
        solvers.tentacleInit(L);
    } else if (L.anatomy === 'tarsus') {
        Object.assign(L, tarsusSlot(c, js, bones));

        const stp = c.graft?.stops || null;
        if (stp && L.tarsus && Array.isArray(stp[L.tarsus.name])) {
            L.ankleRange = [Number(stp[L.tarsus.name][0]), Number(stp[L.tarsus.name][1])];
            L.ankleBind = L.tarsus.quaternion.clone();
        }

        const sds = c.graft?.stops_side || null;
        if (sds && L.tarsus && Array.isArray(sds[L.tarsus.name])) {
            L.ankleSide = [Number(sds[L.tarsus.name][0]), Number(sds[L.tarsus.name][1])];
            L.ankleBind = L.ankleBind || L.tarsus.quaternion.clone();
        }

        if (c.graft && (G.stand ?? ctx.stand) !== false) {
            L.tipNode = c.tip ? (group.getObjectByName(c.tip) || null) : null;

            const fj = js.slice(js.indexOf(L.tarsus));

            const kr = G.kneeRange ?? c.graft.knee_range;
            if (Array.isArray(kr) && kr.length === 2) L.kneeRange = [Number(kr[0]), Number(kr[1])];

            const cy = c.graft.contact_y;
            const Gs = Number.isFinite(cy) && G.groundY == null ? { ...G, groundY: cy, tipClear: G.tipClear ?? 0.0 } : G;

            const ks = stp && L.tibia && Array.isArray(stp[L.tibia.name]) ? [Number(stp[L.tibia.name][0]), Number(stp[L.tibia.name][1])] : null;
            L.stand = tarsusStand(L, L.tipNode, { ...ctx, G: Gs, kneeRange: L.kneeRange || null, ankleRange: L.ankleRange || null, kneeStops: ks },
                fj.length >= 2 ? { tarsi: fj.slice(0, -1), claws: fj.slice(-1) } : null);
            L.kneeStand = L.stand.knee;

            if (Number.isFinite(cy) && fj.length >= 2 && group) {
                const cl = { shank: drawnSupport(group, [L.tibia]), claws: drawnSupport(group, fj.slice(-1)),
                    leg: drawnSupport(group, [L.tibia, ...fj]), groundY: Gs.groundY ?? 0.0, margin: Gs.tipClear ?? 0.0 };
                if (cl.shank.count && cl.claws.count) L.clearance = cl;
            }
        }
        tarsusFrames(L, ops, root0, rootInv0);
        L.contact = L.tarsus;
        if (L.range == null) L.range = (G.coxaRange ?? 35) * Math.PI / 180;
        solvers.tarsusInit(L);

        const h2 = c.ik?.hinge2 ? bones.get(c.ik.hinge2) : null;
        if (h2) {
            L.hinge2 = h2;
            L.h2 = { band: c.ik.band, turn: c.ik.turn2, knee: c.ik.knee };
            solvers.tarsus2Init(L);
            L.walkW = true;
        }
    } else {
        const ik = c.ik || {};
        L.upper = bones.get(ik.upper) || js[n - 4] || js[0];
        L.lower = bones.get(ik.lower) || js[n - 3];
        L.ankle = bones.get(ik.ankle) || js[n - 2];
        L.contact = bones.get(ik.contact) || js[n - 1];
        L.toe = { plantigrade: G.toe, digitigrade: -0.5 * G.toe, paw: -0.5 * G.toe, mech: 0 }[L.anatomy] ?? 0;
        solvers.limbInit(L);
    }
    return L;
}

export function makeSolvers(ctx) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
    const { ops, root0, rootInv0 } = ctx;
    const UP = new V3(0, 1, 0);
    const { inP, qInP, setWorldQ, aim } = ops;
    const restWorldQ = new Map();
    const qInPRest = (b) => restWorldQ.get(b).clone();

    const vNr = new V3();
    const refN = (L) => {
        if (!L.Nw) return L.N;
        const w = L.w ?? 1;
        return w === 1 ? L.Nw : w === 0 ? L.N : vNr.copy(L.N).lerp(L.Nw, w);
    };

    function tarsusInit(L) {
        restWorldQ.set(L.coxa, qInP(L.coxa).premultiply(root0.q.clone().invert()));
    }
    function tarsus(L, foot, th, up, body) {
        if (L.hinge2) return tarsus2(L, foot, th, up, body);
        const { vB, vC, qa, qb, mA } = ops;

        const rinv = mA.copy(body.m).invert();
        const fR = vB.copy(foot).applyMatrix4(rinv);
        const cR = vC.copy(L.C).applyMatrix4(rootInv0);
        const Nr = refN(L);
        const a0 = Math.atan2(Nr.x - cR.x, Nr.z - cR.z), a1 = Math.atan2(fR.x - cR.x, fR.z - cR.z);
        let yaw = a1 - a0;
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        yaw = Math.max(-L.range, Math.min(L.range, yaw));
        const qCoxa = qb.setFromAxisAngle(UP, yaw);
        setWorldQ(L.coxa, qCoxa.multiply(body.q).multiply(qInPRest(L.coxa)));

        const F = inP(L.femur);
        const toFoot = foot.clone().sub(F);
        const dMin = Math.abs(L.Lf - L.Lt) + 1e-5, dMax = L.Lf + L.Lt - 1e-5;
        const d = Math.max(dMin, Math.min(dMax, toFoot.length()));
        const want = Math.acos(Math.max(-1, Math.min(1, (L.Lf * L.Lf + L.Lt * L.Lt - d * d) / (2 * L.Lf * L.Lt))));
        const incl = () => { const K = inP(L.tibia); return F.clone().sub(K).angleTo(inP(L.tarsus).sub(K)); };
        const q0 = L.tibia.quaternion.clone();
        const knee = (dl) => {
            L.tibia.quaternion.copy(q0).multiply(qa.setFromAxisAngle(ZAX, dl));
            L.tibia.updateMatrixWorld(true);
            return incl() - want;
        };
        let x0 = 0.0, f0 = incl() - want, x1 = -0.05, f1 = knee(x1);
        for (let it = 0; it < 10 && Math.abs(f1) > 1e-7 && Math.abs(f1 - f0) > 1e-12; it++) {
            const x2 = x1 - f1 * (x1 - x0) / (f1 - f0);
            x0 = x1; f0 = f1; x1 = x2; f1 = knee(x1);
        }

        if (L.kneeRange) {
            const xc = Math.max(L.kneeRange[0] - (L.kneeStand ?? 0), Math.min(L.kneeRange[1] - (L.kneeStand ?? 0), x1));
            if (xc !== x1) knee(xc);
        }
        aim(L.femur, F, inP(L.tarsus), toFoot.clone().normalize());
        L.err = inP(L.tarsus).distanceTo(foot);
        const K3 = inP(L.tibia);
        L.knee = F.clone().sub(K3).angleTo(inP(L.tarsus).sub(K3)) * 180 / Math.PI;

        const solveTo = (target) => {
            const toF = target.clone().sub(F);
            const dd = Math.max(dMin, Math.min(dMax, toF.length()));
            const w2 = Math.acos(Math.max(-1, Math.min(1, (L.Lf * L.Lf + L.Lt * L.Lt - dd * dd) / (2 * L.Lf * L.Lt))));
            const kn = (dl) => { L.tibia.quaternion.copy(q0).multiply(qa.setFromAxisAngle(ZAX, dl)); L.tibia.updateMatrixWorld(true); return incl() - w2; };
            let a0_ = 0.0, g0 = kn(0.0), a1_ = -0.05, g1 = kn(a1_);
            for (let it = 0; it < 10 && Math.abs(g1) > 1e-7 && Math.abs(g1 - g0) > 1e-12; it++) {
                const a2 = a1_ - g1 * (a1_ - a0_) / (g1 - g0);
                a0_ = a1_; g0 = g1; a1_ = a2; g1 = kn(a1_);
            }
            if (L.kneeRange) {
                const xc = Math.max(L.kneeRange[0] - (L.kneeStand ?? 0), Math.min(L.kneeRange[1] - (L.kneeStand ?? 0), a1_));
                if (xc !== a1_) kn(xc);
            }
            aim(L.femur, F, inP(L.tarsus), toF.clone().normalize());
            L.err = inP(L.tarsus).distanceTo(target);
            const K4 = inP(L.tibia);
            L.knee = F.clone().sub(K4).angleTo(inP(L.tarsus).sub(K4)) * 180 / Math.PI;
        };
        tarsusFoot(L, th, up, solveTo);
    }

    function tarsusFoot(L, th, up, solveTo) {

        const qT = new Q().setFromAxisAngle(UP, th).multiply(root0.q).multiply(L.qTar);
        if (up > 0) qT.multiply(new Q().setFromAxisAngle(new V3(0, 0, 1), -0.45 * up));
        setWorldQ(L.tarsus, qT);

        const ankleSplit = () => {
            const qr = L.ankleBind.clone().invert().multiply(L.tarsus.quaternion);

            if (qr.w < 0) qr.set(-qr.x, -qr.y, -qr.z, -qr.w);
            const tw = new Q(0, 0, qr.z, qr.w).normalize();
            const sw = qr.clone().multiply(tw.clone().invert());
            if (sw.w < 0) sw.set(-sw.x, -sw.y, -sw.z, -sw.w);
            const n = Math.hypot(sw.x, sw.y, sw.z), k = n > 1e-12 ? 2.0 * Math.acos(Math.min(1.0, sw.w)) / n : 0.0;
            return { a: 2.0 * Math.atan2(tw.z, tw.w), rx: sw.x * k, ry: sw.y * k };
        };
        const inRange = (v, r) => (r ? Math.max(r[0], Math.min(r[1], v)) : v);
        const holdAnkle = () => {
            if (!L.ankleRange && !L.ankleSide) return;
            const m = ankleSplit();
            const ac = inRange(m.a, L.ankleRange), yc = inRange(m.ry, L.ankleSide);
            L.ankle = m.a; L.ankleTilt = m.ry;
            if (ac !== m.a || yc !== m.ry) {
                const v = new V3(m.rx, yc, 0.0), turn = v.length();
                const swing = turn > 1e-12 ? new Q().setFromAxisAngle(v.multiplyScalar(1.0 / turn), turn) : new Q();
                L.tarsus.quaternion.copy(L.ankleBind).multiply(swing).multiply(new Q().setFromAxisAngle(ZAX, ac));
                L.tarsus.updateMatrixWorld(true);
                L.ankleHeld = (L.ankleHeld || 0) + 1;
            }
        };

        L.rise = 0.0; L.pivot = 0.0;

        if (L.clearance) {
            const CL = L.clearance;
            const dipNow = () => CL.groundY + CL.margin - CL.shank.low(ops.Pinv);
            const tiltOver = () => { if (!L.ankleSide) return 0.0; const y = ankleSplit().ry; return y - inRange(y, L.ankleSide); };
            const hingeUnder = () => (L.ankleRange ? Math.min(0.0, ankleSplit().a - L.ankleRange[0]) : 0.0);
            let dip = dipNow(), over = tiltOver(), under = up > 0 ? 0.0 : hingeUnder();
            if (dip > 1e-6 || Math.abs(over) > 1e-4 || under < -1e-4) {
                const A0 = inP(L.tarsus), qT0 = qInP(L.tarsus);
                const pv0 = new V3();
                CL.claws.low(ops.Pinv, pv0);
                const tip0 = L.tipNode ? inP(L.tipNode) : pv0.clone();
                const planted = !(up > 0) && A0.distanceTo(pv0) > 1e-6;

                const yUp = new V3(0, 1, 0).applyQuaternion(qT0).y;
                let yawPrev = 0.0, overPrev = over, slope = Math.abs(yUp) > 0.2 ? yUp : 0.0;

                let gain = planted ? 1.0 / Math.max(A0.distanceTo(pv0), 1e-6) + 1.0 / Math.max(L.Lt, 1e-6) : 0.0;
                let risePrev = 0.0, underPrev = under;
                if (!planted) under = 0.0;
                for (let pass = 0; pass < 8 && (dip > 1e-6 || (planted && (under < -1e-4 || (slope !== 0.0 && Math.abs(over) > 1e-4)))); pass++) {
                    risePrev = L.rise; underPrev = under;
                    if (dip > 1e-6) L.rise += dip;
                    if (planted && under < -1e-4 && gain > 0.0) L.rise = Math.max(L.rise, risePrev - under / gain);
                    const target = A0.clone();
                    let qT1 = qT0.clone();
                    if (planted) {
                        if (slope !== 0.0 && Math.abs(over) > 1e-4) {
                            const y0 = L.pivot;
                            L.pivot -= over / slope;
                            yawPrev = y0; overPrev = over;
                        }

                        const qY = new Q().setFromAxisAngle(UP, L.pivot);
                        const A1 = tip0.clone().add(A0.clone().sub(tip0).applyQuaternion(qY));
                        const pv1 = tip0.clone().add(pv0.clone().sub(tip0).applyQuaternion(qY));
                        qT1.premultiply(qY);
                        const r = A1.clone().sub(pv1), rho = r.length();
                        const lvl = new V3(r.x, 0, r.z);
                        target.copy(A1);
                        if (L.rise > 0.0 && rho > 1e-6 && lvl.lengthSq() > 1e-12) {
                            const nAx = new V3().crossVectors(lvl.normalize(), UP).normalize();
                            const y1 = Math.min(0.999 * rho, r.y + L.rise);
                            const rock = new Q().setFromAxisAngle(nAx, Math.asin(y1 / rho) - Math.asin(Math.max(-1, Math.min(1, r.y / rho))));
                            target.copy(pv1).add(r.applyQuaternion(rock));
                            qT1.premultiply(rock);
                        }
                    } else target.y += L.rise;
                    solveTo(target);
                    setWorldQ(L.tarsus, qT1);
                    dip = dipNow();
                    over = tiltOver();
                    if (planted) {
                        under = hingeUnder();

                        if (under < 0.0 && L.rise - risePrev > 1e-9) {
                            const g2 = (under - underPrev) / (L.rise - risePrev);
                            if (g2 > 0.05 * gain) gain = g2;
                        }
                    }

                    if (planted && Math.abs(L.pivot - yawPrev) > 1e-6) {
                        const s2 = (over - overPrev) / (L.pivot - yawPrev);
                        if (Math.abs(s2) > 0.2) slope = s2;
                    }
                }
            }
        }
        holdAnkle();

        if (L.clearance && up > 0) {
            const CL = L.clearance;
            for (let pass = 0; pass < 4; pass++) {
                const dipA = CL.groundY + CL.margin - CL.leg.low(ops.Pinv);
                if (dipA <= 1e-6) break;
                L.rise += dipA;
                const target = inP(L.tarsus);
                target.y += dipA;
                solveTo(target);
                setWorldQ(L.tarsus, qT);
                holdAnkle();
            }
        }
    }

    const H2_TOL = 1e-12, H2_N0 = 1;

    const H2_SOFT = 2 * Math.PI / 180;
    const soft2 = (v) => { const x = Math.min(1, Math.max(0, v / H2_SOFT)); return x * x * (3 - 2 * x); };

    const h2s = { H: null, dRaw: 0, u: new V3(), kFw: new V3(), qFwT: new Q(), AT: new V3(), cur: new V3(), kq: new V3(),
        qA: new Q(), dl: 0, e: 0, knee: 0, fr: 0 };

    function h2pose(dm, aim) {
        const H = h2s.H;
        const AT = h2s.AT.copy(H.aT).applyAxisAngle(H.zM, dm).add(H.mT);
        const k = H.kT;
        const C = k.dot(k) + AT.dot(AT) + 2 * k.z * AT.z;
        const Pc = 2 * (k.x * AT.x + k.y * AT.y), Sc = 2 * (k.y * AT.x - k.x * AT.y);
        const rho = Math.hypot(Pc, Sc), phi = Math.atan2(Sc, Pc);
        const dMin = Math.sqrt(Math.max(0, C - rho)) + 1e-5, dMax = Math.sqrt(C + rho) - 1e-5;
        const d = Math.max(dMin, Math.min(dMax, h2s.dRaw));
        const dl = phi - (phi >= 0 ? 1 : -1) * Math.acos(Math.max(-1, Math.min(1, (d * d - C) / rho)));
        const c = Math.cos(dl), s = Math.sin(dl);
        h2s.dl = dl;
        h2s.knee = Math.acos(Math.max(-1, Math.min(1,
            -(k.x * (H.mT.x * c - H.mT.y * s) + k.y * (H.mT.x * s + H.mT.y * c) + k.z * H.mT.z) / (H.lk * H.lm))));
        h2s.fr = dMax - h2s.dRaw;
        if (aim) {
            const cur = h2s.cur.set(AT.x * c - AT.y * s, AT.x * s + AT.y * c, AT.z).applyQuaternion(h2s.qFwT).add(h2s.kFw)
                .normalize();
            h2s.qA.setFromUnitVectors(cur, h2s.u);
            h2s.e = Math.asin(Math.max(-1, Math.min(1, h2s.kq.copy(h2s.kFw).applyQuaternion(h2s.qA).y / H.lk)));
        }
    }

    const f1hi = (x) => { h2pose(x, true); return h2s.H.hi - h2s.e; };
    const f1lo = (x) => { h2pose(x, true); return h2s.e - h2s.H.lo; };
    const f2lo = (x) => { h2pose(x, false); return h2s.knee - h2s.H.klo; };
    const f2hi = (x) => { h2pose(x, false); return Math.min(h2s.H.khi - h2s.knee, h2s.fr / h2s.H.lk); };

    function toward2(f, xFrom, fFrom, xTo) {
        const fTo = f(xTo);
        if (fTo < 0) return xTo;
        const span = xTo - xFrom;
        const eps = 0.5 * H2_TOL / Math.abs(span);
        const nMax = Math.ceil(Math.log2(1 / (2 * eps))) + H2_N0;
        let a = 0, fa = fFrom, b = 1, fb = fTo;
        for (let j = 0; b - a > 2 * eps && fb !== 0; j++) {
            const xh = 0.5 * (a + b);
            const r = eps * 2 ** (nMax - j) - 0.5 * (b - a);
            const delta = 0.2 * (b - a) * (b - a);
            const xf = (fb * a - fa * b) / (fb - fa);
            const sg = xh >= xf ? 1 : -1;
            const xt = delta <= Math.abs(xh - xf) ? xf + sg * delta : xh;
            const x = Math.abs(xt - xh) <= r ? xt : xh - sg * r;
            const y = f(xFrom + x * span);
            if (y >= 0) { b = x; fb = y; } else { a = x; fa = y; }
        }
        return xFrom + b * span;
    }
    function tarsus2Init(L) {
        const qF = qInP(L.femur), qT = qInP(L.tibia), qM = qInP(L.hinge2);
        const pF = inP(L.femur), pK = inP(L.tibia), pM = inP(L.hinge2), pA = inP(L.tarsus);
        const qFi = qF.clone().invert(), qTi = qT.clone().invert();
        const rad = Math.PI / 180;
        L.h2r = {
            kF: pK.clone().sub(pF).applyQuaternion(qFi),
            qFT: qFi.clone().multiply(qT),
            kT: pK.clone().sub(pF).applyQuaternion(qTi),
            mT: pM.clone().sub(pK).applyQuaternion(qTi),
            zM: new V3(0, 0, 1).applyQuaternion(qTi.clone().multiply(qM)),
            aT: pA.clone().sub(pM).applyQuaternion(qTi),
            lo: L.h2.band[0] * rad, hi: L.h2.band[1] * rad, mlo: L.h2.turn[0] * rad, mhi: L.h2.turn[1] * rad,
            klo: L.h2.knee[0] * rad, khi: L.h2.knee[1] * rad,
        };
        L.h2r.lk = L.h2r.kF.length(); L.h2r.lm = L.h2r.mT.length();
    }
    function tarsus2(L, foot, th, up, body) {
        const { vB, vC, qb, mA } = ops;

        const rinv = mA.copy(body.m).invert();
        const fR = vB.copy(foot).applyMatrix4(rinv);
        const cR = vC.copy(L.C).applyMatrix4(rootInv0);
        const Nr = refN(L);
        const a0 = Math.atan2(Nr.x - cR.x, Nr.z - cR.z), a1 = Math.atan2(fR.x - cR.x, fR.z - cR.z);
        let yaw = a1 - a0;
        yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        yaw = Math.max(-L.range, Math.min(L.range, yaw));
        const qCoxa = qb.setFromAxisAngle(UP, yaw);
        setWorldQ(L.coxa, qCoxa.multiply(body.q).multiply(qInPRest(L.coxa)));

        const j0 = L.clearance ? [L.femur.quaternion.clone(), L.tibia.quaternion.clone(), L.hinge2.quaternion.clone()] : null;
        tarsus2Leg(L, foot, up);
        tarsusFoot(L, th, up, j0 && ((target) => {
            L.femur.quaternion.copy(j0[0]); L.tibia.quaternion.copy(j0[1]); L.hinge2.quaternion.copy(j0[2]);
            L.femur.updateMatrixWorld(true);
            tarsus2Leg(L, target, up);
        }));
    }

    function tarsus2Leg(L, foot, up) {
        const { qa } = ops;
        const H = L.h2r;
        h2s.H = H;
        const F = inP(L.femur), qFw = qInP(L.femur);
        const dRaw = h2s.u.copy(foot).sub(F).length();
        h2s.u.divideScalar(dRaw);
        h2s.dRaw = dRaw;
        h2s.kFw.copy(H.kF).applyQuaternion(qFw);
        h2s.qFwT.copy(qFw).multiply(H.qFT);
        let dm = 0;
        h2pose(0, true);

        const ws = (1 - up) * (L.w ?? 1);
        if (h2s.fr >= 0 && h2s.e > H.hi) {
            const w = ws * soft2(h2s.e - H.hi);
            if (w > 0) dm = w * toward2(f1hi, 0, H.hi - h2s.e, H.mhi);
        } else if (h2s.e < H.lo) {
            const w = ws * soft2(H.lo - h2s.e);
            if (w > 0) dm = w * toward2(f1lo, 0, h2s.e - H.lo, H.mlo);
        }
        if (dm !== 0) h2pose(dm, true);
        if (h2s.knee < H.klo) {
            const w = ws * soft2(H.klo - h2s.knee);
            if (w > 0) {
                dm = dm + w * (toward2(f2lo, dm, h2s.knee - H.klo, H.mhi) - dm);
                h2pose(dm, true);
            }
        } else if (h2s.knee > H.khi || h2s.fr < 0) {
            const w = h2s.fr < 0 ? 1 : ws * soft2(h2s.knee - H.khi);
            if (w > 0) {
                dm = dm + w * (toward2(f2hi, dm, Math.min(H.khi - h2s.knee, h2s.fr / H.lk), H.mlo) - dm);
                h2pose(dm, true);
            }
        }

        L.femur.quaternion.copy(qInP(L.femur.parent).invert().multiply(h2s.qA.multiply(qFw)));
        L.tibia.quaternion.multiply(qa.setFromAxisAngle(ZAX, h2s.dl));
        L.hinge2.quaternion.multiply(qa.setFromAxisAngle(ZAX, dm));
        L.femur.updateMatrixWorld(true);
        const At = inP(L.tarsus);
        L.err = At.distanceTo(foot);
        const K3 = inP(L.tibia);
        L.knee = F.sub(K3).angleTo(At.sub(K3)) * 180 / Math.PI;
        L.dm = dm * 180 / Math.PI;
    }

    const basisQ = (x, n) => {
        const xx = x.clone().normalize();
        const nn = n.clone().addScaledVector(xx, -n.dot(xx)).normalize();
        const yy = new V3().crossVectors(nn, xx);
        return new Q().setFromRotationMatrix(new M4().makeBasis(xx, yy, nn));
    };
    const toRoot = (v) => v.clone().applyMatrix4(rootInv0);
    const qRoot = (b) => qInP(b).premultiply(root0.q.clone().invert());
    function limbInit(L) {
        L.H0 = toRoot(inP(L.upper)); L.K0 = toRoot(inP(L.lower)); L.A0 = toRoot(inP(L.ankle)); L.N = toRoot(inP(L.contact));
        L.L1 = L.H0.distanceTo(L.K0); L.L2 = L.K0.distanceTo(L.A0);
        L.n0 = new V3().crossVectors(L.K0.clone().sub(L.H0), L.A0.clone().sub(L.K0));
        if (L.n0.lengthSq() < 1e-20) L.n0.set(1, 0, 0);
        L.n0.normalize();
        L.qU0 = qRoot(L.upper); L.qL0 = qRoot(L.lower); L.qA0 = qRoot(L.ankle);
        L.offA = L.A0.clone().sub(L.N);
        L.incl0 = L.H0.clone().sub(L.K0).angleTo(L.A0.clone().sub(L.K0));
    }
    function limb(L, foot, th, up, body) {

        const qH = new Q().setFromAxisAngle(UP, th).multiply(root0.q);
        const nW = L.n0.clone().applyQuaternion(qH);
        const pitch = (L.toe ?? 0) * up;
        const qPitch = new Q().setFromAxisAngle(nW, pitch);
        const A = L.offA.clone().applyQuaternion(qH).applyQuaternion(qPitch).add(foot);

        const H = inP(L.upper);
        const nB = L.n0.clone().applyQuaternion(body.q);
        const HA = A.clone().sub(H);
        const dRaw = HA.length();
        const dMin = Math.abs(L.L1 - L.L2) + 1e-6, dMax = L.L1 + L.L2 - 1e-6;
        const d = Math.max(dMin, Math.min(dMax, dRaw));
        const u = HA.clone().normalize();
        const a = (L.L1 * L.L1 - L.L2 * L.L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.L1 * L.L1 - a * a));

        const side = new V3().crossVectors(u, nB).normalize();
        const K = H.clone().addScaledVector(u, a).addScaledVector(side, h);
        const Ar = H.clone().addScaledVector(u, d);

        let n1 = new V3().crossVectors(K.clone().sub(H), Ar.clone().sub(K));
        if (n1.lengthSq() < 1e-20) n1 = nB.clone();
        const qRestW = (qr) => body.q.clone().multiply(qr);
        const H0w = L.H0.clone().applyQuaternion(body.q), K0w = L.K0.clone().applyQuaternion(body.q), A0w = L.A0.clone().applyQuaternion(body.q);
        const n0w = L.n0.clone().applyQuaternion(body.q);
        const R1 = basisQ(K.clone().sub(H), n1).multiply(basisQ(K0w.clone().sub(H0w), n0w).invert());
        setWorldQ(L.upper, R1.clone().multiply(qRestW(L.qU0)));
        const Kn = inP(L.lower);
        const R2 = basisQ(Ar.clone().sub(Kn), n1).multiply(basisQ(A0w.clone().sub(K0w), n0w).invert());
        setWorldQ(L.lower, R2.multiply(qRestW(L.qL0)));

        setWorldQ(L.ankle, qPitch.clone().multiply(qH).multiply(L.qA0));
        L.err = inP(L.contact).distanceTo(foot);
        const K3 = inP(L.lower);
        L.knee = inP(L.upper).sub(K3).angleTo(inP(L.ankle).sub(K3)) * 180 / Math.PI;
    }

    function tentacleInit(L) {
        L.P0 = L.joints.map((b) => toRoot(inP(b)));
        L.tipR = toRoot(inP(L.tipNode || L.joints[L.joints.length - 1]));
        L.N = L.tipR.clone();
        L.seg = [];
        for (let i = 0; i < L.joints.length; i++) {
            const a = L.P0[i], b = i + 1 < L.joints.length ? L.P0[i + 1] : L.tipR;
            L.seg.push(a.distanceTo(b));
        }
        L.total = L.seg.reduce((x, y) => x + y, 0);
        L.d0 = L.P0[1 < L.P0.length ? 1 : 0].clone().sub(L.P0[0]).normalize();
    }
    function tentacle(L, foot, th, up, body) {
        const R = inP(L.joints[0]);
        const d0 = L.d0.clone().applyQuaternion(body.q);
        const qH = new Q().setFromAxisAngle(UP, th).multiply(root0.q);
        const flat = L.tipR.clone().sub(L.P0[0]).setY(0).normalize().applyQuaternion(qH);
        const cubic = (h, s) => {
            const p1 = R.clone().addScaledVector(d0, h), p2 = foot.clone().addScaledVector(flat, -h);
            const m = 1 - s;
            return R.clone().multiplyScalar(m * m * m).addScaledVector(p1, 3 * m * m * s).addScaledVector(p2, 3 * m * s * s)
                .addScaledVector(foot, s * s * s);
        };
        const lenOf = (h) => { let l = 0, p = R; for (let i = 1; i <= 48; i++) { const q = cubic(h, i / 48); l += p.distanceTo(q); p = q; } return l; };
        let lo = 0, hi = L.total;
        for (let it = 0; it < 30; it++) { const m = 0.5 * (lo + hi); if (lenOf(m) < L.total) lo = m; else hi = m; }
        const h = 0.5 * (lo + hi);

        let s = 0;
        for (let i = 0; i < L.joints.length; i++) {
            const b = L.joints[i], P = inP(b);
            const next = i + 1 < L.joints.length ? L.joints[i + 1] : (L.tipNode || null);
            if (!next) break;
            let lo2 = s, hi2 = 1;
            for (let it = 0; it < 30; it++) { const m = 0.5 * (lo2 + hi2); if (cubic(h, m).distanceTo(P) < L.seg[i]) lo2 = m; else hi2 = m; }
            s = 0.5 * (lo2 + hi2);
            const Q2 = cubic(h, s);
            aim(b, P, inP(next), Q2.sub(P).normalize());
        }
        L.err = inP(L.tipNode || L.joints[L.joints.length - 1]).distanceTo(foot);
    }
    return { tarsusInit, tarsus, tarsus2Init, tarsus2, limbInit, limb, tentacleInit, tentacle };
}

const HEX_PAIRS = ['f', 'm', 'h'];
const HEX_COXA_RANGE = { f: 40, m: 30, h: 25 };
export function hexapodMotion(bones, seed, group, sp, opts = {}) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
    const G = { walkSpeed: 0.3, ...sp.gait, ...(opts.gait || {}) };
    const duty = G.duty;
    const B = (n) => bones.get(n);
    const root = B('root');
    if (!root) return null;
    const P = root.parent;

    if (opts.stand) {
        root.position.y += opts.stand.rise ?? 0;
        for (const [leg, a] of Object.entries(opts.stand.pitch || {})) {
            const b = B(`tarsus_1_${leg}`);
            if (b) b.quaternion.multiply(new Q().setFromAxisAngle(ZAX, a));
        }
    }

    const rest = new Map();
    for (const [n, b] of bones) rest.set(n, { q: b.quaternion.clone(), p: b.position.clone() });
    const ops = frameOps(group, P);
    const { inP, qInP } = ops;
    const root0 = { p: root.position.clone(), q: root.quaternion.clone() };
    const rootInv0 = new M4().compose(root0.p, root0.q, new V3(1, 1, 1)).invert();
    const legs = [];

    const PAIR_NAME = { f: 'fore', m: 'mid', h: 'hind' };
    const recs = (sp.chains || []).filter((c) => c.kind === 'leg');
    for (const pair of HEX_PAIRS) {
        for (const side of ['L', 'R']) {
            const nm = (j) => `${j}_${pair}_${side}`;
            const rec = recs.find((c) => c.label === `${PAIR_NAME[pair]}_${side}`) || null;
            const js = rec ? (rec.joints || []).map((n) => B(n)).filter(Boolean) : null;
            const anatomy = rec ? slotAnatomy(rec, sp) : 'tarsus';
            const L = !rec ? { pair, side, coxa: B(nm('coxa')), femur: B(nm('femur')), tibia: B(nm('tibia')), tarsus: B(nm('tarsus_1')) }
                : anatomy === 'tarsus' ? { pair, side, ...tarsusSlot(rec, js, bones) } : { pair, side, rec, js };
            if (anatomy === 'tarsus') {
                if (!L.coxa || !L.femur || !L.tibia || !L.tarsus) continue;
                tarsusFrames(L, ops, root0, rootInv0);
            } else if (js.length < 3) continue;

            L.off = ({ h: 2, m: 1, f: 0 }[pair] * (1 - duty) + (side === 'R' ? 0.5 : 0)) % 1;
            L.range = HEX_COXA_RANGE[pair] * Math.PI / 180;
            L.center = G.center?.[pair] ?? 0.5;
            L.anatomy = anatomy;
            legs.push(L);
        }
    }
    const gait = gaitScheduler(group, root0, legs, G, opts);
    gait.setFrameNode(P);
    const solvers = makeSolvers({ ops, root0, rootInv0 });

    const rnd = (i) => hash01(i, seed);
    const lifeJ = [];
    for (const side of ['L', 'R']) {
        const sg = side === 'L' ? 1 : -1;
        lifeJ.push({ b: B(`antenna_0_${side}`), axis: new V3(0, 0, 1), amp: 0.10, f: 0.31 + 0.1 * rnd(11 + sg), ph: rnd(21 + sg) });
        lifeJ.push({ b: B(`antenna_0_${side}`), axis: new V3(0, 1, 0), amp: 0.12, f: 0.23 + 0.1 * rnd(31 + sg), ph: rnd(41 + sg) });
        lifeJ.push({ b: B(`antenna_1_${side}`), axis: new V3(0, 0, 1), amp: 0.08, f: 0.41 + 0.1 * rnd(51 + sg), ph: rnd(61 + sg) });
        for (let k = 0; k < 4; k++) {
            lifeJ.push({ b: B(`lamella_${k}_${side}`), axis: new V3(0, 0, 1), amp: 0.10 + 0.04 * k, f: 0.19, ph: rnd(71 + sg) });
        }
        lifeJ.push({ b: B(`palp_max_0_${side}`), axis: new V3(0, 0, 1), amp: 0.12, f: 1.7 + 0.6 * rnd(81 + sg), ph: rnd(91 + sg) });
        lifeJ.push({ b: B(`palp_max_1_${side}`), axis: new V3(0, 0, 1), amp: 0.15, f: 2.3 + 0.6 * rnd(101 + sg), ph: rnd(111 + sg) });
        lifeJ.push({ b: B(`palp_lab_0_${side}`), axis: new V3(0, 0, 1), amp: 0.10, f: 1.9 + 0.6 * rnd(121 + sg), ph: rnd(131 + sg) });

        lifeJ.push({ b: B(`mandible_${side}`), axis: new V3(0, 0, 1), amp: 0.035, f: 0.17, ph: rnd(141) });
    }
    lifeJ.push({ b: B('abdomen_0'), axis: new V3(0, 0, 1), amp: 0.020, f: 0.42, ph: rnd(151) });
    lifeJ.push({ b: B('abdomen_1'), axis: new V3(0, 0, 1), amp: 0.030, f: 0.42, ph: rnd(151) + 0.15 });
    lifeJ.push({ b: B('head'), axis: new V3(0, 1, 0), amp: 0.025, f: 0.13, ph: rnd(161) });
    lifeJ.push({ b: B('head'), axis: new V3(0, 0, 1), amp: 0.020, f: 0.09, ph: rnd(171) });
    const life = lifeJ.filter((j) => j.b);

    const cyl = [], rods = [];
    for (const [, b] of bones) {
        const h = b.userData?.helper;
        if (h?.rule === 'piston_cylinder' && B(h.aim)) {
            cyl.push({ b, tgt: B(h.aim), pin: new V3().fromArray(h.pin), L0: h.L0, pivot: b.position.clone(),
                z: new V3(0, 0, 1).applyQuaternion(b.quaternion).normalize(), len: h.L0 });
        } else if (h?.rule === 'piston_rod') {
            rods.push({ b, cyl: h.cylinder, L0: h.L0, p0: b.position.clone() });
        }
    }
    const pistons = () => {
        const mA = ops.mA;
        for (const c of cyl) {
            const pp = c.pin.clone().applyMatrix4(c.tgt.matrixWorld).applyMatrix4(mA.copy(c.b.parent.matrixWorld).invert());
            const d = pp.sub(c.pivot);
            c.len = d.length();
            const cx = d.sub(c.z.clone().multiplyScalar(d.dot(c.z))).normalize();
            c.b.quaternion.setFromRotationMatrix(new M4().makeBasis(cx, new V3().crossVectors(c.z, cx), c.z));
            c.b.position.copy(c.pivot);
        }
        for (const r of rods) {
            const c = cyl.find((x) => x.b.name === r.cyl);
            if (c) r.b.position.set(r.p0.x + (c.len - r.L0), r.p0.y, r.p0.z);
        }
    };

    for (const L of legs) {
        if (L.anatomy === 'tarsus') solvers.tarsusInit(L);
        else slotInit(solvers, L, L.rec, L.js, { bones, group, G, ops, root0, rootInv0 });
    }
    const api = gait.controls;
    function motion(t) {
        api.now = t;
        for (const [n, b] of bones) { const r = rest.get(n); b.quaternion.copy(r.q); b.position.copy(r.p); }

        group.updateMatrixWorld(true);
        ops.refresh();
        const S = gait.integrate(t + gait.AHEAD);
        const body = gait.bodyM(S, t);
        root.position.copy(body.p);
        root.quaternion.copy(body.q);
        root.updateMatrixWorld(true);
        for (const L of legs) {
            const { foot, th, up } = gait.footAt(L, S, t);

            solvers[solverKey(L.anatomy)](L, foot, th, up, body);
        }
        if (cyl.length) pistons();
        for (const j of life) {
            const a = j.amp * Math.sin(2 * Math.PI * (j.f * t + j.ph));
            j.b.quaternion.multiply(ops.qa.setFromAxisAngle(j.axis, a));
        }
        group.updateMatrixWorld(true);
    }

    function probe() {
        const Pm = P.matrixWorld;
        return legs.map((L) => ({ leg: `${L.pair}_${L.side}`, ph: L.ph, stance: L.stance, up: L.up, err: L.err, knee: L.knee,
            target: L.target.clone().applyMatrix4(Pm).toArray(),
            ankle: inP(L.tarsus || L.contact || L.tipNode || L.joints[L.joints.length - 1]).applyMatrix4(Pm).toArray() }));
    }

    function probePistons() {
        const k = P.matrixWorld.getMaxScaleOnAxis();
        return rods.map((r) => {
            const c = cyl.find((x) => x.b.name === r.cyl);
            return c ? { name: r.b.name, len: c.len, miss: c.pin.clone().applyMatrix4(c.tgt.matrixWorld)
                .distanceTo(new V3(r.L0, 0, 0).applyMatrix4(r.b.matrixWorld)) / k } : null;
        });
    }

    const legBones = legs.flatMap((L) => (L.anatomy === 'tarsus' ? [L.coxa, L.femur, L.tibia, L.tarsus]
        : L.joints || [L.upper, L.lower, L.ankle]));
    return { motion, controls: api, legs, probe, probePistons, legBones, rest, root, P, case: 'hexapod' };
}

const LEG_KINDS = new Set(['leg', 'leg_fore', 'leg_hind', 'leg_mid']);
export function supportChains(chains, bones, group, P, groundTol = 0.15) {

    const ops = frameOps(group, P);
    const cand = [];
    for (const c of chains || []) {
        if (!LEG_KINDS.has(c.kind) && c.anatomy !== 'tentacle') continue;
        const js = (c.joints || []).map((n) => bones.get(n)).filter(Boolean);
        if (js.length < 3) continue;
        cand.push({ c, js, y: ops.inP(js[js.length - 1]).y });
    }
    if (!cand.length) return [];
    const yMin = Math.min(...cand.map((x) => x.y));
    let yTop = -Infinity;
    for (const [, b] of bones) yTop = Math.max(yTop, ops.inP(b).y);
    const h = Math.max(1e-6, yTop - yMin);
    return cand.filter((x) => x.y - yMin <= groundTol * h);
}
export function limbedMotion(bones, seed, group, sp, opts = {}, chains = []) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
    const root = bones.get('root');
    if (!root) return null;
    const P = root.parent;
    const UP = new V3(0, 1, 0);

    for (const [nm, q] of Object.entries(opts.stand?.rotations || {})) {
        const b = bones.get(nm);
        if (b) b.quaternion.multiply(new Q(...q));
    }
    if (opts.stand?.rise) root.position.y += opts.stand.rise;
    group.updateMatrixWorld(true);
    const rest = new Map();
    for (const [n, b] of bones) rest.set(n, { q: b.quaternion.clone(), p: b.position.clone() });
    const ops = frameOps(group, P);
    const root0 = { p: root.position.clone(), q: root.quaternion.clone() };
    const rootInv0 = new M4().compose(root0.p, root0.q, new V3(1, 1, 1)).invert();
    const sup = supportChains(chains, bones, group, P);
    const nLegs = sup.length;

    const legLen = (x) => { let l = 0; for (let i = 1; i < x.js.length; i++) l += ops.inP(x.js[i]).distanceTo(ops.inP(x.js[i - 1])); return l; };
    const Lleg = sup.length ? sup.reduce((a, x) => a + legLen(x), 0) / sup.length : 0.1;

    const D = nLegs === 2 ? { duty: 0.62, stride: 0.75 * Lleg, fMin: 0.6, fMax: 2.2, lift: 0.08 * Lleg, toe: 0.35, crouch: 0.035, bob: 0.015 }
        : { duty: 0.75, stride: 0.8 * Lleg, fMin: 0.5, fMax: 2.5, lift: 0.12 * Lleg, toe: 0.25, crouch: 0.0, bob: 0.0, turnStride: 0.3 };

    const own = sp.motion === 'limbed' ? (sp.gait || {}) : (sp.limbed || {});
    const G = { walkSpeed: 0.5 * D.stride * 1.2 * (group.scale.x || 1), turnRate: 0.8, ...D, ...own, ...(opts.gait || {}) };
    const solvers = makeSolvers({ ops, root0, rootInv0 });

    const legs = sup.map((x) => {
        const c = x.c, js = x.js;
        const anatomy = slotAnatomy(c, sp);
        const L = { name: c.name, label: c.label || c.name, side: c.side || (/_R$/.test(c.name) ? 'R' : 'L'), anatomy, kind: c.kind };
        return slotInit(solvers, L, c, js, { bones, group, G, ops, root0, rootInv0 });
    });
    const fwd = legs.map((L) => L.N.z);
    const ranks = [...new Set(fwd.map((z) => Math.round(z * 1e4)))].sort((a, b) => b - a);
    for (const L of legs) {
        const r = ranks.indexOf(Math.round(L.N.z * 1e4));
        const pairs = Math.max(1, Math.ceil(nLegs / 2));
        const rank = Math.min(pairs - 1, Math.round(r * (pairs - 1) / Math.max(1, ranks.length - 1)));
        L.off = G.phase?.[L.label] ?? ((rank * (1 - G.duty) + (L.side === 'R' ? 0.5 : 0)) % 1);
        L.center = G.center?.[L.label] ?? 0.5;

        const pl = G.place?.[L.label];
        if (pl) { L.Nw = L.N.clone(); L.Nw.x += pl[0]; L.Nw.z += pl[1]; L.walkW = true; }
        if (G.liftBy?.[L.label] != null) { L.lift = G.liftBy[L.label]; L.walkW = true; }
        if (G.liftPlace?.[L.label] != null) L.liftPlace = G.liftPlace[L.label];
    }
    const gait = gaitScheduler(group, root0, legs, G, opts);
    gait.setFrameNode(P);
    const api = gait.controls;

    const pelvis = bones.get('pelvis');
    const arms = (chains || []).filter((c) => (c.kind === 'leg_fore' || /arm/.test(c.name)) && !sup.some((x) => x.c === c))
        .map((c) => ({ c, b: bones.get(c.joints[1] || c.joints[0]), side: c.side }))
        .filter((a) => a.b);
    for (const a of arms) a.q0 = a.b.quaternion.clone();
    function motion(t) {
        api.now = t;
        for (const [n, b] of bones) { const r = rest.get(n); b.quaternion.copy(r.q); b.position.copy(r.p); }
        group.updateMatrixWorld(true);
        ops.refresh();
        const S = gait.integrate(t + gait.AHEAD);
        const body = gait.bodyM(S, t);
        const c = gait.at(S, S.C, t);
        const om = Math.min(1, Math.max(0, (gait.at(S, S.C, t + 0.05) - gait.at(S, S.C, t - 0.05)) / 0.1 / Math.max(G.fMin, 1e-6)));
        if (G.crouch) body.p.y -= om * G.crouch * Lleg;
        if (nLegs === 2) {

            body.p.y += om * G.bob * Lleg * (Math.cos(4 * Math.PI * (c + legs[0].off - 0.5 * G.duty)) - 1) * 0.5;
            const sway = om * 0.012 * Lleg * Math.sin(2 * Math.PI * (c + legs[0].off - 0.25 * G.duty));
            body.p.add(new V3(sway, 0, 0).applyQuaternion(body.q));
        }
        root.position.copy(body.p);
        root.quaternion.copy(body.q);
        root.updateMatrixWorld(true);
        if (pelvis && nLegs === 2) {
            pelvis.quaternion.multiply(ops.qa.setFromAxisAngle(UP, om * 0.07 * Math.sin(2 * Math.PI * (c + legs[0].off))));
            pelvis.updateMatrixWorld(true);
        }
        for (const L of legs) {
            const { foot, th, up } = gait.footAt(L, S, t);
            solvers[solverKey(L.anatomy)](L, foot, th, up, body);
        }
        if (nLegs === 2) {
            for (const a of arms) {

                const kid = a.b.children.find((x) => x.isBone);
                if (kid && G.armHang !== false) {
                    const out = (a.side === 'R' ? -1 : 1) * Math.sin(12 * Math.PI / 180);
                    const want = new V3(out, -Math.cos(12 * Math.PI / 180), 0).applyQuaternion(body.q).normalize();
                    ops.aim(a.b, ops.inP(a.b), ops.inP(kid), want);
                }
                const sg = a.side === 'R' ? 1 : -1;
                const sw = om * 0.30 * Math.sin(2 * Math.PI * (c + legs[0].off) + (sg > 0 ? 0 : Math.PI));

                const lat = new V3(1, 0, 0).applyQuaternion(body.q);
                const pq = ops.qInP(a.b.parent).invert();
                a.b.quaternion.premultiply(new Q().setFromAxisAngle(lat.applyQuaternion(pq).normalize(), sw));
            }
        }
        group.updateMatrixWorld(true);
    }
    function probe() {
        const Pm = P.matrixWorld;
        return legs.map((L) => ({ leg: L.label, anatomy: L.anatomy, ph: L.ph, stance: L.stance, up: L.up, err: L.err, knee: L.knee,
            target: L.target.clone().applyMatrix4(Pm).toArray(),
            contact: ops.inP(L.contact || L.tipNode || L.joints[L.joints.length - 1]).applyMatrix4(Pm).toArray() }));
    }
    const legBones = legs.flatMap((L) => L.joints || (L.anatomy === 'tarsus' ? [L.coxa, L.femur, L.tibia, L.tarsus]
        : [L.upper, L.lower, L.ankle]));
    return { motion, controls: api, legs, probe, legBones, rest, root, P, case: nLegs === 2 ? 'biped' : 'limbed', G };
}

export function vrmLocomotion(ctrl, o = {}) {
    let v = 0, w = 0, head = null, lastT = null;
    let aim = null;

    let raised = null;

    const PACE = { FIRST: 0.28, LAST: 0.8, LEFT: 0.36 }; let went = false;
    const reach = (dt, goal) => {
        const cc = ctrl.charCtrl; if (raised) { if (cc.maxTurnRate === raised[1]) cc.maxTurnRate = raised[0]; raised = null; }
        const to = goal && ctrl.waypoints?.[ctrl.waypointIndex], rate = cc?.maxTurnRate; if (!to || !(rate > 0) || !(cc._smoothFwdSpeed > 0)) return;
        const p = ctrl.getPosition(), dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), side = 2 * Math.abs(Math.sin(Math.atan2(dx, dz) - ctrl.getHeading())), can = 0.8 * rate * d / Math.max(side, 1e-6), pace = Math.max(0.36, Math.min(can, dt > 0 ? d / dt : Infinity));
        if (can < 0.36) { raised = [rate, Math.min(12, rate * 0.36 / Math.max(can, 1e-3))]; cc.maxTurnRate = raised[1]; }
        const full = to.action === 'run' ? cc._runSpeed : cc._flatSpeed, ease = Math.min(0.5, 3 * dt), near = ctrl.waypointIndex === ctrl.waypoints.length - 1 && full > PACE.LEFT && d < PACE.LAST ? (Math.sqrt(PACE.LEFT * PACE.LEFT + (full * full - PACE.LEFT * PACE.LEFT) * d / PACE.LAST) - ease * full) / (1 - ease) : Infinity, go = Math.min(Math.max(0.36, pace), Math.max(0.1, near));
        if (go < cc._smoothFwdSpeed) cc._smoothFwdSpeed = go;
    };
    const api = {
        now: 0,
        speed(x) { v = x; if (x > 0 && ctrl.setWalkSpeed) ctrl.setWalkSpeed(x); },
        turn(x) { w = x; },
        walkTo(x, z, oo = {}) {
            if (typeof oo === 'number') oo = { speed: oo };
            if (oo.speed && oo.run && ctrl.setRunSpeed) ctrl.setRunSpeed(oo.speed);
            else if (oo.speed && ctrl.setWalkSpeed) ctrl.setWalkSpeed(oo.speed);
            ctrl.arriveRadius = oo.radius ?? o.radius ?? 0.01;
            v = 0; w = 0; aim = null;
            ctrl.setWaypoints([{ x, z, action: oo.run ? 'run' : undefined }]);
        },

        steer(a) { if (v === 0 && w === 0) return false; head = a; return true; },
        setHeading(a) {
            if (api.steer(a)) return;
            aim = a;
            const p = ctrl.getPosition();
            ctrl.arriveRadius = 0.05;
            ctrl.setWaypoints([{ x: p.x + 0.25 * Math.sin(a), z: p.z + 0.25 * Math.cos(a) }]);
        },
        pose() { const p = ctrl.getPosition(); return { x: p.x, z: p.z, heading: ctrl.getHeading() }; },
        moving() { return ctrl.isBusy ? ctrl.isBusy() : false; },

        step(t) {
            const dt = lastT == null ? 0 : t - lastT;
            lastT = t;
            api.now = t;
            { const on = (ctrl.waypointIndex ?? 0) < (ctrl.waypoints?.length ?? 0), cc = ctrl.charCtrl; if (on && !went && cc?._smoothFwdSpeed > 0) cc._smoothFwdSpeed = Math.min(cc._smoothFwdSpeed, PACE.FIRST * (cc._flatSpeed || cc._smoothFwdSpeed)); went = on; }
            if (v === 0 && w === 0) {
                head = null;

                if (aim != null && ctrl.isBusy?.() !== false) { const off = Math.atan2(Math.sin(aim - ctrl.getHeading()), Math.cos(aim - ctrl.getHeading())), p = ctrl.getPosition(); if (Math.abs(off) < 0.03) { aim = null; ctrl.setWaypoints([]); } else ctrl.setWaypoints([{ x: p.x + 0.25 * Math.sin(aim), z: p.z + 0.25 * Math.cos(aim) }]); } else aim = null;
                reach(dt, true); return;
            }
            aim = null; reach(dt, false);
            if (head == null) head = ctrl.getHeading();
            head += w * dt;
            const p = ctrl.getPosition();
            const r = v > 0 ? 2.0 : 0.25;
            ctrl.arriveRadius = 0.05;
            ctrl.setWaypoints([{ x: p.x + r * Math.sin(head), z: p.z + r * Math.cos(head) }]);
        },
    };
    return { controls: api, case: 'vrm' };
}
