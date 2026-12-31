const D = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), soft = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (6 * u - 15) + 10));
export const WAYS = { LEAST: 0.32, MOST: 0.95, PER: 0.62, FIRST: 0.55, LEGS: 0.46, OFF: 0.34, LAG: 0.60, GO_ON: 0.10, CALM: 0.09, LIFTED: 0.016, LET_GO: 0.28, STEP: 0.035, LOW: 0.15, FAR: 0.45, AHEAD: -0.05, STEPS: 0.09, TWIST: 0.65, LANDS: 0.15, LEFT: 0.20, OVER: 0.7, STEER: 3.0, BEND: 0.2, PAST: 0.02 };

export function installWays(vrm, ctrl) {
    const T = globalThis.THREE, hum = vrm?.humanoid; if (!T || !hum || !ctrl) return null; const N = (n) => hum.getNormalizedBoneNode(n), hips = N('hips'); if (!hips) return null;
    const V = () => new T.Vector3(), Q = () => new T.Quaternion(), node = vrm.scene, J = Object.keys(hum.humanBones || {}).filter((n) => !/Eye$|^jaw$/.test(n)).map((n) => ({ b: N(n), leg: /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(n), arm: /Arm$|Shoulder$/.test(n), hand: /Thumb|Index|Middle|Ring|Little/.test(n), late: /Arm$|Shoulder$|Hand$|Thumb|Index|Middle|Ring|Little/.test(n), head: n === 'head', last: Q(), older: Q(), from: Q(), x: Q(), g: Q(), v: V() })).filter((j) => j.b);
    const feet = ['left', 'right'].map((s) => ({ thigh: N(s + 'UpperLeg'), shin: N(s + 'LowerLeg'), foot: N(s + 'Foot'), toe: N(s + 'Toes'), held: false, place: V(), yaw: 0, going: 0, now: V(), then: V(), fly: V(), flew: false, comes: false, joins: 1, lands: 1, share: 1, wait: 0, free: false, off0: V(), way: 0, off: V(), turn: 0, A: V(), H: V(), B: V(), clip: V(), pace: 0, known: false, fq: Q(), tq: Q() })), whole = feet.every((f) => f.thigh && f.shin && f.foot);
    const ways = { enabled: true, going: false, seconds: 0, hips: 0, count: 0, arms: false, over }, q = Q(), z = Q(), P = Q(), v = V(), m = V(), o = V(), lastP = V(), fromP = V(), baseQ = Q(), baseP = V(), wroteQ = Q(), wroteP = V(), was1 = V(), was2 = V(), coast = V(), aimP = V(), goalP = V(); let wrote = false, key = null, u = 1, ul = 1, takes = 0.5, legs = 0.4, age = 0, first = true, dt0 = 1 / 30, bump = 0, lag = 0, along = 1, wants = 1, walks = false, strides = false, sitting = false, fresh = false, waits = false, swings = -1, rest, step = 1 / 30;

    const says = () => { const cc = ctrl.charCtrl, st = ctrl.getState?.() ?? ctrl.state; return [ctrl.isManeuvering ? cc?._maneuver?.slot || 'over something' : '', cc?._activeEmote || '', cc?._seated ? 'seated' : '', st === 'walking' || st === 'running' ? st : 'stands']; }, onSpot = (k) => !k[0] && k[3] === 'stands';

    const share = () => { const mx = ctrl.charCtrl?._mixer; if (!mx?._actions) return 1; let w = 0; for (let i = 0, n = mx._nActiveActions ?? mx._actions.length; i < n; i++) { const a = mx._actions[i]; w += a.enabled === false ? 0 : a._effectiveWeight ?? 0; } return clamp(w, 0.2, 1); };

    const restOf = () => { for (const b of ctrl.charCtrl?._mixer?._bindings || []) if (b.binding?.node === hips && b.binding.parsedPath?.propertyName === 'position' && b.buffer) return V().fromArray(b.buffer, (b._origIndex ?? 3) * b.valueSize); const p = hum.normalizedRestPose?.hips?.position; return p ? V().fromArray(p) : null; };

    const floorOf = (f) => { if (rest === undefined) rest = restOf(); return Math.max(0.005, rest ? rest.y + f.thigh.position.y + f.shin.position.y + f.foot.position.y + (f.toe ? f.toe.position.y : -0.06) : 0.02); };

    const times = (to, k) => { if (to.w < 0) to.set(-to.x, -to.y, -to.z, -to.w); const s = Math.hypot(to.x, to.y, to.z); if (s < 1e-6) return to; const a = Math.min(3, Math.atan2(s, to.w) * k), f = Math.sin(a) / s; return to.set(to.x * f, to.y * f, to.z * f, Math.cos(a)); };

    const find = (f) => { f.H.copy(f.thigh.position).applyQuaternion(hips.quaternion).add(hips.position); f.tq.copy(hips.quaternion).multiply(f.thigh.quaternion); f.A.copy(f.H).add(v.copy(f.shin.position).applyQuaternion(f.tq)); z.copy(f.tq).multiply(f.shin.quaternion); f.A.add(v.copy(f.foot.position).applyQuaternion(z)); f.fq.copy(z).multiply(f.foot.quaternion); (f.toe ? f.B.copy(f.toe.position) : f.B.set(0, -0.06, 0.12)).applyQuaternion(f.fq); };

    const onFloor = (f) => f.A.y + f.B.y < floorOf(f) + 0.02 && f.now.distanceTo(f.then) < 0.6 * dt0;

    const known = new Map(), passing = (a) => {
        if (known.has(a)) return known.get(a); const I = new Map(), dur = a.getClip().duration, w = [null, null], K = 72; known.set(a, w);
        for (const t of a.getClip().tracks) if (t.name.endsWith('.quaternion')) I.set(t.name.slice(0, -11), t.createInterpolant(new Float32Array(4)));
        const turn = (b, t, to) => { const i = I.get(b.name); return i ? to.fromArray(i.evaluate(t)) : to.identity(); }, z0 = (f, t) => { turn(hips, t, q); v.copy(f.thigh.position).applyQuaternion(q); let r = v.z; q.multiply(turn(f.thigh, t, z)); r += v.copy(f.shin.position).applyQuaternion(q).z; q.multiply(turn(f.shin, t, z)); return r + v.copy(f.foot.position).applyQuaternion(q).z; };
        for (let k = 0, d0 = z0(feet[0], 0) - z0(feet[1], 0); k < K; k++) { const t = dur * (k + 1) / K, d1 = z0(feet[0], t) - z0(feet[1], t); if (d0 * d1 <= 0 && d0 !== d1) w[d1 > d0 ? 0 : 1] = t - dur / K * d1 / (d1 - d0); d0 = d1; } return w;
    };

    let gx = NaN, gz = NaN; const steer = () => {
        const cc = ctrl.charCtrl, i = ctrl.waypointIndex ?? 0, g = ctrl.waypoints?.[i], run = key[3] === 'running', a = cc?._actions?.[run ? 'run' : 'walk'], by = run ? cc?._nativeRunSpeed : cc?._nativeWalkSpeed; if (!g || i !== ctrl.waypoints.length - 1 || !a || !(by > 0)) return; const same = g.x === gx && g.z === gz; gx = g.x; gz = g.z; if (!same) return;
        const d = Math.hypot(g.x - node.position.x, g.z - node.position.z), s = Math.hypot(node.position.x - was1.x, node.position.z - was1.z); if (d > WAYS.STEER || d < 0.02 || s < 1e-4) return; const dur = a.getClip().duration, end = a.time + d / by; let best = null;
        for (const w of passing(a)) if (w !== null) { const e = ((w + WAYS.PAST - end) % dur + 1.5 * dur) % dur - dur / 2; if (best === null || Math.abs(e) < Math.abs(best)) best = e; } if (best === null) return; const most = WAYS.BEND * s / by; a.time = (a.time + clamp(best * Math.min(1, s / d), -most, most) + dur) % dur;
    };

    const firstFoot = () => { const g = ctrl.waypoints?.[ctrl.waypointIndex ?? 0]; if (g && Number.isFinite(g.x) && Number.isFinite(g.z)) { const a = round(Math.atan2(g.x - node.position.x, g.z - node.position.z) - yawOf(node.quaternion)); if (Math.abs(a) > 35 * D) return a > 0 ? 0 : 1; } return (node.userData.standLife?.right ?? 0.6) > 0.5 ? 0 : 1; };
    const yawOf = (a) => { v.set(0, 0, 1).applyQuaternion(a); return Math.atan2(v.x, v.z); }, round = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    const prev = ctrl.onPreVrmUpdate;
    ctrl.onPreVrmUpdate = (dt) => {
        if (prev) prev(dt); dt = clamp(dt || 1 / 30, 1e-4, 0.1); node.userData.standLife?.giveBack(); if (wrote) { if (hips.quaternion.equals(wroteQ)) hips.quaternion.copy(baseQ); if (hips.position.equals(wroteP)) hips.position.copy(baseP); wrote = false; }
        if (!ways.enabled) { first = true; ways.going = false; return; }
        const was = key; key = says(); const turned = !first && was && !key[0] && !was[0] && key.some((k, i) => k !== was[i]), W = share();
        age += dt; baseQ.copy(hips.quaternion); baseP.copy(hips.position); aimP.copy(baseP); if (W < 0.999) { if (rest === undefined) rest = restOf(); if (rest) aimP.sub(rest).multiplyScalar(1 / W).add(rest); }
        const by = ctrl.charCtrl?.isEmoting; for (const j of J) { j.x.copy(j.b.quaternion); if (W < 0.999 && !j.hand && !(j.head && !by)) times(j.x, 1 / W); }
        if (turned) {

            for (const j of J) { j.from.copy(j.last); q.copy(j.older).invert().premultiply(j.last); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), a = Math.min(6, 2 * Math.atan2(s, q.w) / dt0); j.v.set(q.x, q.y, q.z).multiplyScalar(s > 1e-7 ? a / s : 0); } fromP.copy(lastP);
            const spot = whole && onSpot(key) && onSpot(was), off = whole && !key[2] && !was[2] && key[3] !== 'stands' && onSpot(was), stop = whole && !key[2] && !was[0] && onSpot(key) && !onSpot(was), sits = spot && key[2] && !was[2], front = feet[0].A.z > feet[1].A.z ? 0 : 1; u = ul = age = 0; takes = WAYS.FIRST; legs = off ? WAYS.OFF : spot ? 0 : WAYS.LEGS; walks = off || stop; strides = off; sitting = sits; fresh = true; ways.count++;

            { const a = was[1] && was[1] !== key[1] ? ctrl.charCtrl?._emoteActions?.[was[1]] : null; if (a && a.enabled !== false && a.isRunning?.() !== false) a.fadeOut(1e-3); }

            wants = off || sits ? 0 : stop ? WAYS.OVER : 1; if (!feet[0].held && !feet[1].held) along = wants;
            const lands = stop && feet[front].A.z > 0 && feet[front].A.y - feet[front].shin.position.length() * WAYS.LOW < feet[1 - front].A.y, flies = lands && !onFloor(feet[front]);
            feet.forEach((f, i) => {
                const lead = i === front, on = spot || off || (stop && (lead ? lands : onFloor(f))); f.share = stop && lands && !lead ? 0 : 1; f.joins = 1; f.wait = f.share ? 0 : flies ? WAYS.LANDS : 1e-6; f.lands = 1; f.flew = lead && flies; f.comes = stop && !on; if (!on) { if (f.held && !f.going) f.going = 1e-6; return; } if (f.held) return;
                f.held = true; f.place.copy(f.now); f.yaw = f.way; f.going = 0; f.free = false; if (stop) f.place.y = Math.min(f.now.y, node.position.y + floorOf(f)); if (lead && flies) { f.fly.copy(f.now).sub(f.then).setY(0).multiplyScalar(1 / dt0); f.lands = 0; }
            });
            swings = -1; if (off) { const A = ctrl.charCtrl?._actions || {}, i = firstFoot(); for (const a of [A.walk, A.run]) { const w = a && passing(a)[i]; if (w === null || w === undefined || !a) continue; const dur = a.getClip().duration; a.time = (((w - WAYS.AHEAD) % dur) + dur) % dur; swings = i; } }

            v.copy(node.position).sub(was1).setY(0); const moved = v.length() > 0.004; coast.copy(was1).sub(was2).setY(0).multiplyScalar(1 / dt0); lag = off ? WAYS.LAG : stop ? 0.26 + 0.25 * Math.min(1.5, coast.length()) : 0; bump = stop && moved ? -dt : 0; waits = off && !moved; if (off && moved) coast.addScaledVector(v, -1 / dt); if (coast.length() > 1.5) coast.setLength(1.5);
        } else if (waits && lag) { v.copy(node.position).sub(was1).setY(0); if (v.length() > 0.004) { coast.addScaledVector(v, -1 / dt); if (coast.length() > 1.5) coast.setLength(1.5); waits = false; } bump = 0; }
        if (!turned && whole && key[3] !== 'stands' && !key[2]) steer();
        const going = ways.going = u < 1 || ul < 1;
        if (going) {

            let far = 0; for (const j of J) if (j.arm) far = Math.max(far, j.from.angleTo(j.x) / D); takes += (clamp(WAYS.LEAST + WAYS.PER * far / 90, WAYS.LEAST, WAYS.MOST) - takes) * Math.min(1, dt / 0.08); ways.seconds = takes; ways.hips = legs || takes; u = Math.min(1, u + dt / takes); ul = Math.min(1, ul + dt / (legs || takes));
            goes(false, dt); const e = soft(ul); if (fresh) goalP.copy(aimP); else goalP.lerp(aimP, 1 - Math.exp(-dt / (WAYS.CALM * (1 - e) + 1e-4))); hips.position.lerpVectors(fromP, goalP, e);
        } else if (W < 0.999) hips.position.copy(aimP);
        if (W < 0.999) for (const j of J) if (!j.hand && (j.late ? ways.arms : !going)) j.b.quaternion.copy(j.x);
        if (whole) stands(dt, going);
        keep(false); if (!ways.arms) keep(true); lastP.copy(hips.position); was2.copy(first ? node.position : was1); was1.copy(node.position); dt0 = dt; first = false; step = dt; if (ways.arms !== true) fresh = false; if (!hips.quaternion.equals(baseQ) || !hips.position.equals(baseP)) { wrote = true; wroteQ.copy(hips.quaternion); wroteP.copy(hips.position); }
    };

    function goes(late, dt) {
        const s = soft(u), sl = soft(ul), run = WAYS.GO_ON * (1 - Math.exp(-age / WAYS.GO_ON));
        for (const j of J) { if (j.late !== late && (j.late === false || ways.arms)) continue; const e = j.leg ? sl : s, l = j.v.length(); if (!late) j.b.quaternion.copy(j.x); else j.x.copy(j.b.quaternion); if (e >= 1) continue; if (fresh) j.g.copy(j.x); else j.g.slerp(j.x, 1 - Math.exp(-dt / ((j.leg && walks ? 0.03 : WAYS.CALM) * (1 - e) + 1e-4))); q.copy(j.from); if (l > 1e-4) { const k = Math.sin(l * run / 2) / l; z.set(j.v.x * k, j.v.y * k, j.v.z * k, Math.cos(l * run / 2)); q.premultiply(z); } j.b.quaternion.copy(q.slerp(j.g, e)); }
    }
    function keep(late) { for (const j of J) if (j.late === late) { j.older.copy(j.known ? j.last : j.b.quaternion); j.last.copy(j.b.quaternion); j.known = true; } }

    function over() { if (!ways.enabled) return; if (ways.going) goes(true, step); keep(true); fresh = false; }

    function heel(f, low, much) {
        v.copy(f.H); v.y -= low; const back = strides || walks ? Math.max(0, Math.hypot(v.x - f.A.x, v.z - f.A.z) / f.reach - 0.18) : 0, most = Math.max(Math.min(f.own, f.reach), 0.988 * f.reach) - back * back * f.reach, from = most - 0.035 * f.reach, d = v.distanceTo(f.A); if (d <= from) return; const w = d + much * (from + (most - from) * (1 - Math.exp(-(d - from) / (most - from))) - d), l = Math.hypot(f.B.x, f.B.z); if (l < 0.02) return; const top = Math.min(0.95, 1.4 - Math.atan2(-f.B.y, l)); if (top <= 0) return;
        const nx = f.B.z / l, nz = -f.B.x / l, at = (a, to) => to.copy(f.B).negate().applyQuaternion(z.set(nx * Math.sin(a / 2), 0, nz * Math.sin(a / 2), Math.cos(a / 2))).add(f.A).add(f.B); let a0 = 0, a1 = top;
        for (let i = 0; i < 7; i++) { const a = (a0 + a1) / 2; if (at(a, m).distanceTo(v) > w) a0 = a; else a1 = a; }
        at(a1, m); const lift = z.clone(); if (f.toe) { q.copy(f.fq).multiply(f.toe.quaternion); f.toe.quaternion.copy(z.multiply(f.fq).invert().multiply(q)); } f.fq.premultiply(lift); f.B.applyQuaternion(lift); f.A.copy(m);
    }

    function stands(dt, going) {
        for (const f of feet) find(f); let n = 0, low = 0; o.set(0, 0, 0); const face = yawOf(node.quaternion); P.copy(node.quaternion).invert(); along += (wants - along) * (1 - Math.exp(-dt / 0.15)); let S = 0; const floor = Math.min(feet[0].A.y + feet[0].B.y, feet[1].A.y + feet[1].B.y);
        for (const f of feet) {
            f.off.set(0, 0, 0); f.turn = 0; f.hold = f.up = 0; if (f.comes && !f.held && f.now.y < node.position.y + floorOf(f) + 0.012) { f.comes = false; f.held = true; f.share = f.joins = f.going = f.wait = f.lands = 0; f.free = false; f.fly.copy(f.now).sub(f.then).setY(0).multiplyScalar(1 / dt0); f.place.copy(f.now).setY(node.position.y + floorOf(f)); f.yaw = f.way; wants = 1; }
            if (f.joins < 1) f.share = soft(f.joins = Math.min(1, f.joins + dt / WAYS.LET_GO)); if (!f.held) { f.known = false; continue; } if (f.lands < 1) { const r0 = f.lands, r1 = f.lands = Math.min(1, r0 + dt / WAYS.LANDS), far = (r) => r - r * r + r * r * r / 3; f.place.addScaledVector(f.fly, WAYS.LANDS * (far(r1) - far(r0))); } if (f.wait > 0 && (f.wait -= dt) <= 0 && !f.going) f.going = 1e-6; m.copy(f.place).sub(node.position).applyQuaternion(P); f.turn = WAYS.TWIST * Math.tanh(round(f.yaw - face - yawOf(f.fq)) / WAYS.TWIST); v.copy(f.B).applyQuaternion(q.set(0, Math.sin(f.turn / 2), 0, Math.cos(f.turn / 2))).add(f.A); const lift = v.y - (strides ? floor : m.y); if (f.free) f.off.copy(f.off0).applyQuaternion(P); else f.off.set(m.x - v.x, 0, m.z - v.z);

            const l = f.off.length(); if (l > WAYS.FAR && !f.going) { m.copy(f.off).multiplyScalar(WAYS.FAR / l - 1); f.off.add(m); f.place.add(m.applyQuaternion(node.quaternion)); }

            m.copy(f.A).add(f.B).applyQuaternion(node.quaternion).add(node.position); const pace = f.clip.distanceTo(m) / dt, steps = strides && (l > WAYS.LEFT || (swings < 0 ? l > 0.08 && pace > 1 && pace > f.pace && f.known : swings === feet.indexOf(f) && age > WAYS.STEPS)); f.clip.copy(m); f.pace = pace; f.known = true;

            if (((u >= 1 || strides || sitting) && lift > WAYS.LIFTED || steps || (strides && swings >= 0 && swings !== feet.indexOf(f) && !feet[swings].held)) && !f.going) { f.going = 1e-6; f.free = !(steps && swings === feet.indexOf(f)); f.off0.copy(f.off).applyQuaternion(node.quaternion); } if (f.going) { f.going = Math.min(1, f.going + dt / WAYS.LET_GO); if (f.going >= 1) f.held = false; f.up = WAYS.STEP * Math.sin(Math.PI * f.going) ** 2 * Math.min(1, l / 0.07) * clamp(1 - lift / 0.06, 0, 1); } else if (!going && l < 0.0015 && Math.abs(f.turn) < 0.01) f.held = false;
            f.hold = f.held ? 1 - soft(f.going) : 0; if (f.hold > 0) { const w = f.hold * f.share * (f.flew ? soft(ul) : 1); o.addScaledVector(f.off, w); S += w; n++; }
        }
        o.multiplyScalar(along / Math.max(1, S));
        if (waits) bump = -dt; if (bump < lag) { bump += dt; const r = bump / lag; if (r < 1) o.add(v.copy(coast).applyQuaternion(P).multiplyScalar(bump * (1 - r) * (1 - r))); }
        const ride = along > 0.5 && n ? (2 * along - 1) / along : 1; for (const f of feet) { f.off.lerp(m.copy(o).multiplyScalar(ride), 1 - f.hold); f.off.y = f.up; f.turn *= f.hold; }
        if (!n && o.lengthSq() > 0) hips.position.add(o);
        if (n) {

            for (const f of feet) { f.own = f.H.distanceTo(f.A); f.A.add(f.off); f.H.add(o); f.k = along * (f.held ? f.share : 1); f.reach = 0.9985 * (f.shin.position.length() + f.foot.position.length()); low = Math.max(low, (f.H.distanceTo(f.A) - f.reach) * f.k); f.fq.premultiply(q.set(0, Math.sin(f.turn / 2), 0, Math.cos(f.turn / 2))); f.B.applyQuaternion(q); } hips.position.add(o); hips.position.y -= low;
            for (const f of feet) if (f.k < 1 && f.hold > 0) heel(f, low, (1 - f.k) * f.hold);
            for (const f of feet) {

                f.H.y -= low; z.copy(f.shin.quaternion).invert(); m.copy(f.shin.position).applyQuaternion(z); const p = f.foot.position, a = f.shin.position.length(), b = p.length(), d2 = Math.min(f.H.distanceToSquared(f.A), (0.9995 * (a + b)) ** 2), c = m.y * p.y + m.z * p.z, s = m.z * p.y - m.y * p.z, r = Math.hypot(c, s), bend = Math.atan2(s, c) + Math.acos(clamp((d2 - a * a - b * b - 2 * m.x * p.x) / (2 * r), -1, 1));
                q.set(Math.sin(bend / 2), 0, 0, Math.cos(bend / 2)); f.shin.quaternion.multiply(q); v.copy(p).applyQuaternion(f.shin.quaternion).add(f.shin.position).applyQuaternion(f.tq).normalize(); m.copy(f.A).sub(f.H).normalize(); f.tq.premultiply(q.setFromUnitVectors(v, m)); f.thigh.quaternion.copy(P.copy(hips.quaternion).invert()).multiply(f.tq);
                f.foot.quaternion.copy(q.copy(f.tq).multiply(f.shin.quaternion).invert().multiply(f.fq));
            }
        }
        for (const f of feet) { f.way = yawOf(f.fq) + face; f.then.copy(f.now); f.now.copy(f.A).add(f.B).applyQuaternion(node.quaternion).add(node.position); }
    }
    node.userData.ways = ways; return ways;
}
