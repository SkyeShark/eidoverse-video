// swarm.js: MANY OF ONE SMALL ANIMAL IN ONE DRAW: bees round a hive, ants on their road, moths at a lamp.
//
// WHY. A created animal is a skeleton of its own (the bee: 97 joints), three or four meshes and their shadows. Fifty of them drew few triangles (100,000) and still cost a hundred
// milliseconds a frame, all of it on the processor: 833 draws, five thousand joints. One wolf costs two. So the far ones are no creatures at all: ONE creature walks once round its gait, every joint's
// place is written down (24 frames, a small picture of numbers), and the graphics card bends the lighter level's points by that picture, each animal at its own moment of the step.
// Fifty bees are then two or three draws and no joints.
//
//   const many = await makeSwarm({ path: 'work/bestiary/bee/honey_bee_rig.glb', coat: 'work/bestiary/bee/coat_honey_bee_pile.glb', n: 60, level: 2 });      // (= Bestiary.swarm({ ... }))
//   scene.add(many.group);
//   many.update(t, (i, t, o) => { o.p.set(x, y, z); o.q.setFromAxisAngle(up, yaw); o.air = 0 or 1; o.walk = metres walked so far; });     // every frame, before the picture
//
// o.p is where the feet stand (or the middle of the shadow under a flyer: o.p.y its height), o.q its turn, o.scale its size (1), o.walk the way walked in metres (it moves the legs: no foot slides), or
// o.phase 0..1 by hand; o.air 1: wings beating as a blur, legs hanging, as insect_flight.js poses them. What is not wanted: o.off = true.
//
// The nearest few are created as before (create(), with their coats); a swarm is for what is under some 150 pixels long: level 2 with the coat's first cards down to 50 pixels, level 3 without a
// coat below (its body is drawn as thick as its fur). Its colours come from the animal's own pages.
//
// MORE THAN ONE WAY OF GOING, all of it only for who asks:
//   levels: [1, 2, 3]     several lighter levels side by side, one draw each; o.level says which one an animal wears (insect_trail.js chooses by its size in the picture)
//   clips: [{ make, rounds: 8, stride, stand: 4 }, ...]     ways of going written down one under another. make: options for create() (or a function that gives a creature); rounds: so many strides before it begins again (the
//                         last one runs over into the one before the first): feelers that touch now here, now there, no two steps alike; stride: metres a stride if the file knows it; cycle: (creature, t) => the gait's own count of strides then; stand: so many seconds of standing, 12 frames each
//                         o.clip: which one; o.phase in strides (it runs on, 0..rounds and round again); o.stand 0..1: how much it stands (the walk's steps grow shorter and pass into the standing pose, so a foot never slides while
//                         it slows down); o.clock: seconds of its standing life; o.still: which clip's standing it takes (the same one if not said)
//   legs: { duty, center, all: [{ off, root, tip, joints: [names] }, ...] }     the feet stay where they were set down also when the animal turns, drifts aside or goes faster than its steps: o.drift [radians, metres to its left,
//                         metres ahead] a stride, over what the table knows (it walks straight on). Each leg is turned back by as much as the body has turned since the foot came down, all of it at the claw, none at the hip
//   tone                  o.tone [r, g, b]: times the pigment, each animal's own (files whose material is 'insect_shell')
//   load: { node, things: [{ levels: [mesh, mesh, mesh], hold }] }     what it carries, one draw a thing and level: a thing hangs in the node of the file that says so. o.load: which (-1: none), o.loadSize, o.loadTurn (about its own z), o.loadTone
// A file whose materials are 'insect_shell' / 'bristles' keeps its own shell and hairs (insect_shell.js), only placed by the table.
import { parseShared, fileBytes } from './gltf_cache.js';
import { insectUniforms, shellMaterial, bristleMaterial } from './insect_shell.js';
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;

/** the frames of one clip: how every joint stands, relative to a frame that goes along the ground with the animal */
function writeDown(c, joints, inverse, times, frameAt) {
    const n = joints.length, out = new Float32Array(times.length * n * 12), m = new M4(), b = new M4();
    times.forEach((t, f) => {
        c.update(t);
        c.group.updateMatrixWorld(true);
        const F = frameAt(t);
        joints.forEach((j, i) => {
            const e = m.multiplyMatrices(b.multiplyMatrices(F, j.matrixWorld), inverse[i]).elements, k = (f * n + i) * 12;
            for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) out[k + r * 4 + q] = e[q * 4 + r];
        });
    });
    return out;
}

/** the length of one round of the gait: the shortest lag after which every joint stands as it stood */
function roundOf(c, joints, inverse, t0, frameAt, max) {
    const dt = 1 / 240, N = Math.ceil(max / dt), at = [];
    for (let i = 0; i <= N; i++) at.push(writeDown(c, joints, inverse, [t0 + i * dt], frameAt));
    const err = (i) => { let s = 0; const a = at[0], b = at[i]; for (let k = 0; k < a.length; k++) { const d = a[k] - b[k]; s += d * d; } return s; };
    let far = 0, best = 0, e = Infinity;
    for (let i = 1; i <= N; i++) far = Math.max(far, err(i));
    for (let i = 4; i < N; i++) { const v = err(i); if (v < 0.04 * far && v <= err(i - 1) && v <= err(i + 1)) { best = i; e = v; break; } }
    if (!best) return { T: 0, e: far };
    const a = err(best - 1), b = err(best + 1), off = (a - b) / (2 * (a - 2 * e + b) || 1);
    return { T: (best + off) * dt, e: Math.sqrt(e / (at[0].length / 12)) };
}

/** a strip that ends where it began: `over` frames more were written down before the first; the last ones pass over into them. Joints are blended as turns, not as numbers */
function closed(all, frames, over, joints) {
    const W = joints * 12, out = all.slice(over * W), A = new M4(), B = new M4(), pa = new V3(), pb = new V3(), qa = new Q(), qb = new Q(), one = new V3();
    const get = (src, at, m, p, q) => { const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) e[c * 4 + r] = src[at + r * 4 + c]; e[3] = e[7] = e[11] = 0; e[15] = 1; m.decompose(p, q, one); };
    for (let i = 0; i < over; i++) {
        const f = frames - over + i, u = (i + 0.5) / over, k = u * u * (3 - 2 * u);
        for (let j = 0; j < joints; j++) {
            get(out, f * W + j * 12, A, pa, qa); get(all, i * W + j * 12, B, pb, qb);
            const e = A.compose(pa.lerp(pb, k), qa.slerp(qb, k), one.set(1, 1, 1)).elements;
            for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[f * W + j * 12 + r * 4 + c] = e[c * 4 + r];
        }
    }
    return out;
}

export async function makeSwarm({ path, coat = null, n = 50, level = 3, levels = null, frames = 24, speed = 0.30, shadows = true, colour = 1.0, clips = null, load = null, legs = null, shell = null, create = globalThis.Bestiary.create } = {}) {
    // one of them is made as always, never shown: it only walks and flies while it is written down
    const born = (o) => (typeof o === 'function' ? o(create) : create({ path, size: 'hero', auto: false, coat: false, walk: { schedule: [[0, speed, 0]] }, ...(o || {}) }));
    const c = await born(clips?.[0].make);
    const mine = [], raw = [];
    let fanMesh = null;
    c.group.updateMatrixWorld(true);
    c.group.traverse((o) => { if (o.isSkinnedMesh) mine.push(o); });
    // its points, lists and pages as the file has them (the runtime's own materials know no instances)
    const file = await parseShared(fileBytes(path), path);
    file.scene.traverse((o) => { if (o.isSkinnedMesh && o.geometry.userData?.bestiary_levels) raw.push(o); });
    if (!raw.length || !mine.length) throw new Error('makeSwarm: this animal has no lighter levels in its file');
    const sk = mine[0].skeleton, joints = [...sk.bones], inverse = [...sk.boneInverses];
    const root = joints[0], I = new M4();
    const hangs = load ? c.group.getObjectByName(load.node) : null, HANG = joints.length;
    if (load && !hangs) throw new Error(`makeSwarm: this file has no node ${load.node}`);
    if (hangs) { joints.push(hangs); inverse.push(new M4()); }                                  // (the node a load hangs in is one more joint)
    // ---- the walk: a frame that goes with the animal along the ground (its height, nod and roll stay in the picture)
    const p0 = new V3(), p1 = new V3(), T0 = 2.0;
    const placeOf = (cr, t) => { cr.update(t); cr.group.updateMatrixWorld(true); return new V3().setFromMatrixPosition(cr.group.getObjectByName(root.name).matrixWorld); };
    const start = new V3().setFromMatrixPosition(new M4().copy(inverse[0]).invert());           // (where the root stands in the file: the feet's middle is the file's own origin)
    let g = { T: 0, e: 0 }, still = true, F = 1, stride = 1, v = new V3(), rowsOf = null, table = null;
    if (!clips) {
        p0.copy(placeOf(c, T0)); p1.copy(placeOf(c, T0 + 2.0));
        v = p1.clone().sub(p0).multiplyScalar(0.5); v.y = 0;                                    // metres a second it truly makes
        const along = (t) => I.clone().makeTranslation(-(p0.x + v.x * (t - T0)) + start.x, 0, -(p0.z + v.z * (t - T0)) + start.z);
        g = v.lengthSq() > 1e-8 ? roundOf(c, joints, inverse, T0, along, 1.6) : { T: 0, e: 0 };
        still = !(g.T > 0);
        F = still ? 1 : frames;
        table = [writeDown(c, joints, inverse, still ? [T0] : Array.from({ length: F }, (_, i) => T0 + g.T * i / F), along)];
        stride = still ? 1 : v.length() * g.T;                                                  // metres a round of the gait
    } else {
        rowsOf = []; table = []; still = false; F = frames;
        let at = 0;
        for (const [k, q] of clips.entries()) {
            const cr = k ? await born(q.make) : c, js = k ? joints.map((j) => cr.group.getObjectByName(j.name)) : joints, R = { walk: 0, rounds: 0, stand: 0, long: 0, stride: 1 };
            if (q.rounds) {
                const a = placeOf(cr, T0), b = placeOf(cr, T0 + 4.0), w = b.clone().sub(a).multiplyScalar(0.25); w.y = 0;
                const T = q.stride ? q.stride / w.length() : roundOf(cr, js, inverse, T0, (t) => I.clone().makeTranslation(-(a.x + w.x * (t - T0)) + start.x, 0, -(a.z + w.z * (t - T0)) + start.z), 1.6).T; let t1 = T0 + T; if (q.cycle) { const c1 = q.cycle(cr, t1); t1 += (Math.ceil(c1) - c1) * T; }          // (the strip begins where the gait's own count is whole, so a whole creature and the table are in the same step)
                // (the frame goes evenly; its place against the trunk is the mean over the whole strip, not that of one moment of her sway)
                const N_ = q.rounds * F, mean = new V3(); for (let i = 0; i < N_; i += 4) mean.add(placeOf(cr, t1 + T * i / F).sub(new V3(w.x * T * i / F, 0, w.z * T * i / F))); mean.multiplyScalar(1 / Math.ceil(N_ / 4));
                const along = (t) => I.clone().makeTranslation(-(mean.x + w.x * (t - t1)) + start.x, 0, -(mean.z + w.z * (t - t1)) + start.z);
                const over = q.rounds > 1 ? F : 0, all = writeDown(cr, js, inverse, Array.from({ length: N_ + over }, (_, i) => t1 + T * (i - over) / F), along);
                Object.assign(R, { walk: at, rounds: q.rounds, stride: w.length() * T });
                table.push(over ? closed(all, N_, over, joints.length) : all); at += N_;
                if (!k) { g = { T, e: 0 }; stride = R.stride; v = w; }
            }
            if (q.stand) {
                const cs = q.standing ? await born(q.standing) : cr, jt = joints.map((j) => cs.group.getObjectByName(j.name)), n_ = Math.round(q.stand * 12), over = 8, a = placeOf(cs, T0);
                const at_ = () => I.clone().makeTranslation(-a.x + start.x, 0, -a.z + start.z), all = writeDown(cs, jt, inverse, Array.from({ length: n_ + over }, (_, i) => T0 + 1 + (i - over) / 12), at_);
                Object.assign(R, { stand: at, long: n_ });
                table.push(closed(all, n_, over, joints.length)); at += n_;
            } else Object.assign(R, { stand: R.walk, long: 1 });
            rowsOf.push(R);
        }
        F = at;
    }
    // ---- the flight: one picture of her hanging in the air; the wings are the blur insect_flight.js draws
    let fly = null, fan = null, fanAt = null;
    if (c.flight && !clips) {
        const h = 1.0;
        c.flight.path(() => ({ p: [0, h, 0], yaw: 0 }), -10);
        fly = writeDown(c, joints, inverse, [T0 + 3.37], () => new M4().makeTranslation(0, -h, 0));
        fanMesh = c.flight.fans?.mesh || null;
        if (fanMesh) { fan = fanMesh.geometry; fanAt = new M4().makeTranslation(0, -h, 0).multiply(fanMesh.matrixWorld); }
        c.flight.path(null);
    }
    const rows = F + (fly ? 1 : 0), W = joints.length * 3, data = new Float32Array(W * rows * 4);
    { let o = 0; for (const a of table) { data.set(a, o); o += a.length; } }
    if (fly) data.set(fly, F * W * 4);
    const halves = new Uint16Array(data.length);                                               // (half floats: a hundredth of a millimetre of life; the engine turns whole ones into halves anyway)
    for (let i = 0; i < data.length; i++) halves[i] = THREE.DataUtils.toHalfFloat(data[i]);
    const pose = new THREE.DataTexture(halves, W, rows, THREE.RGBAFormat, THREE.HalfFloatType);
    pose.minFilter = pose.magFilter = THREE.NearestFilter;
    pose.generateMipmaps = false;
    pose.needsUpdate = true;

    // ---- what every animal says of itself, this picture's and the last one's: place and size, turn, the two frames it stands between and how far (and with clips: how much it stands; the standing's two frames, how far; its tone)
    const more = !!clips, FL = more ? 20 : 12, PL = 4;                                          // (a load has four more: size, turn, tone, free)
    const mk = (len) => { const b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * len), len, 1); b.setUsage(THREE.DynamicDrawUsage); return b; };
    const { Fn, attribute, textureLoad, ivec2, int, float, vec3, vec4, texture, uv, varying, mix, transformNormalToView, normalLocal, tangentLocal } = THREE.TSL || THREE;
    const turn = (q, p) => p.add(q.xyz.cross(q.xyz.cross(p).add(p.mul(q.w))).mul(2.0));
    const bent = (F_, pos, wgt) => {                                                       // wgt 1: a place, 0: a direction
        const J = attribute('skinIndex', 'uvec4'), Wt = attribute('skinWeight', 'vec4'), P = vec4(pos, float(wgt));
        const one = (row) => {
            let s = null;
            for (const q of ['x', 'y', 'z', 'w']) {
                const x = int(J[q]).mul(3), r = (i) => textureLoad(pose, ivec2(x.add(i), row)).dot(P);
                const v_ = vec3(r(0), r(1), r(2)).mul(Wt[q]);
                s = s ? s.add(v_) : v_;
            }
            return s;
        };
        return one(int(F_.x)).mul(F_.z.oneMinus()).add(one(int(F_.y)).mul(F_.z));
    };
    const placed = (skinned) => {
        const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), D = attribute('iC', 'vec4'), A0 = attribute('iA0', 'vec4'), B0 = attribute('iB0', 'vec4'), D0 = attribute('iC0', 'vec4');
        const nView = varying(vec3(0, 1, 0), 'swarmNormal');
        const at = Fn((builder) => {
            const g0 = THREE.positionGeometry, n0 = THREE.normalGeometry;
            const p = skinned ? bent(D, g0, 1) : g0, nn = skinned ? bent(D, n0, 0) : n0;
            nView.assign(turn(B, nn).normalize());
            if (builder.needsPreviousData?.()) THREE.positionPrevious.assign(turn(B0, (skinned ? bent(D0, g0, 1) : g0).mul(A0.w)).add(A0.xyz));
            return turn(B, p.mul(A.w)).add(A.xyz);
        })();
        return { at, normal: transformNormalToView(nView).normalize() };
    };
    // the same with clips: one or two joints a point (`_bone`: first, second, the second's share), three rows of numbers from two frames of the walk and two of the standing, used for place, normal and tangent alike
    const frame3 = (D, E, x) => [0, 1, 2].map((i) => { const at = x.add(i), get = (row) => textureLoad(pose, ivec2(at, int(row))); return mix(mix(get(D.x), get(D.y), D.z), mix(get(E.x), get(E.y), E.z), D.w); });
    const stands = (D, E, hung, two) => {
        if (hung) return frame3(D, E, int(HANG * 3)).map((r) => r.toVar());
        const b = attribute('_bone', 'vec3'), a = frame3(D, E, int(b.x.add(0.5)).mul(3));
        return (two ? frame3(D, E, int(b.y.add(0.5)).mul(3)).map((r, i) => mix(a[i], r, b.z)) : a).map((r) => r.toVar());
    };
    const by = (R, p, w) => { const P = vec4(p, float(w)); return vec3(R[0].dot(P), R[1].dot(P), R[2].dot(P)); };
    // (a load is sized and turned about the place it is held by, `hold` metres along its own z)
    const own = (L, p, hold) => { const c_ = L.y.cos(), s_ = L.y.sin(), z = p.z.sub(hold).mul(L.x).add(hold); return vec3(p.x.mul(c_).sub(p.y.mul(s_)).mul(L.x), p.x.mul(s_).add(p.y.mul(c_)).mul(L.x), z); };
    const spun = (L, v_) => { const c_ = L.y.cos(), s_ = L.y.sin(); return vec3(v_.x.mul(c_).sub(v_.y.mul(s_)), v_.x.mul(s_).add(v_.y.mul(c_)), v_.z); };
    // a planted foot: how far through its step each leg is, from the middle of its stance (strides: + after it); in the air it comes back
    const since = (c, off) => { const f = c.add(off).fract(), d = legs.duty, m = d * legs.center, u = f.sub(d).div(1 - d).clamp(0.0, 1.0), e = u.mul(u).mul(float(3.0).sub(u.mul(2.0))); return THREE.select(f.lessThan(d), f.sub(m), mix(float(d - m), float(-m), e)); };
    const stay = (p, F_) => { const l = attribute('_leg', 'vec2'), t = since(F_.w, l.x).mul(l.y), a = F_.x.mul(t).negate(), c_ = a.cos(), s_ = a.sin(); return vec3(p.x.mul(c_).add(p.z.mul(s_)).sub(F_.y.mul(t)), p.y, p.z.mul(c_).sub(p.x.mul(s_)).sub(F_.z.mul(t))); };
    const goes = ({ hung = false, hold = 0, two = true, tangent = false } = {}) => Fn((builder) => {
        const at = (s) => ['iA', 'iB', 'iC', 'iD', 'iE'].map((k) => attribute(k + s, 'vec4')), [A, B, D, E, F_] = at(''), foot = legs && !hung ? stay : (p) => p, L = hung ? attribute('iL', 'vec4') : null;
        const R = stands(D, E, hung, two), g0 = hung ? own(L, THREE.positionGeometry, hold) : THREE.positionGeometry, n0 = hung ? spun(L, THREE.normalGeometry) : THREE.normalGeometry;
        normalLocal.assign(turn(B, by(R, n0, 0)).normalize());
        if (tangent && builder.hasGeometryAttribute('tangent')) tangentLocal.assign(turn(B, by(R, THREE.tangentGeometry.xyz, 0)).mul(A.w));       // (a bristle's tangent carries its length)
        if (builder.needsPreviousData?.()) { const [A0, B0, D0, E0, F0] = at('0'); THREE.positionPrevious.assign(turn(B0, foot(by(stands(D0, E0, hung, two), g0, 1), F0).mul(A0.w)).add(A0.xyz)); }
        return turn(B, foot(by(R, g0, 1), F_).mul(A.w)).add(A.xyz);
    })();
    const group = new THREE.Group();
    group.name = 'swarm';
    const sets = [];
    const add = (geo, index, start_, count, mat, who, skinned, cast, more_ = {}) => {
        const len = FL * 2 + (more_.thing != null ? PL : 0), G = new THREE.InstancedBufferGeometry(), b = mk(len);
        for (const k of ['position', 'normal', 'uv', 'own', ...(more ? ['tangent', '_groove', '_bone', '_leg', 'color'] : skinned ? ['skinIndex', 'skinWeight'] : ['veil'])]) if (geo.attributes[k]) G.setAttribute(k, geo.attributes[k]);
        (more ? ['iA', 'iB', 'iC', 'iD', 'iE', 'iA0', 'iB0', 'iC0', 'iD0', 'iE0', ...(more_.thing != null ? ['iL'] : [])] : ['iA', 'iB', 'iC', 'iA0', 'iB0', 'iC0']).forEach((k, i) => G.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, 4 * i)));
        G.setIndex(new THREE.BufferAttribute(index.array.slice(start_, start_ + count), 1));
        G.instanceCount = 0;
        const m = new THREE.Mesh(G, mat);
        m.frustumCulled = false;
        m.castShadow = shadows && cast && !more_.quiet;                                        // (quiet: too fine or too small for a shadow of its own)
        m.receiveShadow = cast;
        m.renderOrder = cast ? 0 : 2;
        m.name = mat.name;
        group.add(m);
        sets.push({ G, b, len, who, mesh: m, tris: count / 3, level: null, thing: null, ...more_ });
        return m;
    };
    // ---- the pages: the animal's own, its lacquer's gloss taken as plain gloss (at this size no eye tells a clear coat)
    const U = more ? insectUniforms(shell || {}) : null, wears = new Map();
    for (const lv_ of levels || [level]) for (const o of raw) {
        const L = o.geometry.userData.bestiary_levels, lv = Math.min(lv_, L.length), list = lv ? await file.parser.getDependency('accessor', L[lv - 1].indices) : o.geometry.index;
        if ((lv ? L[lv - 1].triangles : list.count / 3) < 2) continue;
        const key = o.material?.userData?.bestiary;
        if (more && (key === 'insect_shell' || key === 'bristles')) {
            const a = o.geometry.attributes;
            if (!a._bone) {                                                                    // (two joints a point are all such a file has: the first two of its four, the larger share first)
                const N = a.position.count, b = new Float32Array(3 * N);
                for (let i = 0; i < N; i++) { const s = [0, 1, 2, 3].map((q) => [a.skinIndex.getComponent(i, q), a.skinWeight.getComponent(i, q)]).sort((x, y) => y[1] - x[1]); b.set([s[0][0], s[1][1] > 0.004 ? s[1][0] : s[0][0], s[1][1] / (s[0][1] + s[1][1])], 3 * i); }
                o.geometry.setAttribute('_bone', new THREE.BufferAttribute(b, 3));
                if (legs) {                                                                // (which leg a point belongs to, and how much of the claw's way it goes along: its share of the distance from hip to claw)
                    const l = new Float32Array(2 * N), at = (n) => new V3().setFromMatrixPosition(new M4().copy(inverse[joints.findIndex((j) => j.name === n)]).invert()), of = new Map();
                    for (const L of legs.all) { const r = at(L.root), e = at(L.tip), d = Math.hypot(e.x - r.x, e.z - r.z); for (const n of L.joints) of.set(joints.findIndex((j) => j.name === n), { L, r, d }); }
                    for (let i = 0; i < N; i++) { const q = of.get(b[3 * i]); if (!q) continue; l[2 * i] = q.L.off; l[2 * i + 1] = Math.min(1, Math.hypot(a.position.getX(i) - q.r.x, a.position.getZ(i) - q.r.z) / q.d); }
                    o.geometry.setAttribute('_leg', new THREE.BufferAttribute(l, 2));
                }
            }
            let m = wears.get(key);
            if (!m) {
                const tone = varying(THREE.vec3(float(attribute('iD', 'vec4').w).mod(1024.0).div(1023.0), float(attribute('iD', 'vec4').w).div(1024.0).floor().mod(1024.0).div(1023.0), float(attribute('iD', 'vec4').w).div(1048576.0).floor().div(15.0)).mul(2.0), 'swarmTone');
                wears.set(key, (m = key === 'insect_shell' ? shellMaterial(o.material, U, !!a._groove, { position: goes({ tangent: true }), tone }) : bristleMaterial(o.material, U, { position: goes({ tangent: true }) })));
                m.name = 'swarm_' + key;
            }
            add(o.geometry, list, 0, list.count, m, 'all', true, true, { level: lv_, quiet: key === 'bristles' });
            continue;
        }
        const wing = /wing/.test(o.material?.name || ''), eye = /eye/.test(o.material?.name || ''), T = pages(o.material);
        const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: wing ? THREE.DoubleSide : THREE.FrontSide });
        const pl = placed(true);
        m.positionNode = pl.at;
        m.normalNode = pl.normal;
        if (T.map) m.colorNode = texture(T.map, uv()).rgb.mul(colour);
        if (wing) {
            m.transparent = true; m.depthWrite = false;
            const w = T.wing ? texture(T.wing, uv()) : vec4(0.35, 0, 1, 1);
            m.opacityNode = w.r.mul(0.85).add(0.06).mul(w.b).clamp(0.0, 1.0);
            m.roughnessNode = float(0.30);
        } else if (T.orm) {
            const r = texture(T.orm, uv());
            m.roughnessNode = eye ? float(0.28) : r.b.mul(0.75).add(r.g.mul(0.25)).clamp(0.12, 1.0);
            m.aoNode = r.r;
        }
        m.name = 'swarm_' + (wing ? 'wing' : eye ? 'eye' : 'body');
        add(o.geometry, list, 0, list.count, m, wing ? 'ground' : 'all', true, !wing, levels ? { level: lv_ } : {});
    }
    // ---- what they carry
    if (load) for (const [k, q] of load.things.entries()) for (const lv_ of levels || [level]) {
        const o = q.levels[Math.min(q.levels.length - 1, Math.max(0, lv_ - 1))], old = o.material, two = old.side === THREE.DoubleSide;
        const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: old.side }), tone = varying(attribute('iL', 'vec4').z, 'loadTone');
        m.positionNode = goes({ hung: true, hold: q.hold || 0 });
        m.colorNode = (old.map ? texture(old.map, uv()).rgb : o.geometry.attributes.color ? THREE.vertexColor().rgb : vec3(old.color.r, old.color.g, old.color.b)).mul(tone);
        m.roughnessNode = float(q.gloss ?? (old.roughness || 0.6));
        if (two && q.through) { m.emissiveNode = null; }
        m.name = 'swarm_load_' + (q.name || k);
        const ix = o.geometry.index || new THREE.BufferAttribute(new Uint32Array(Array.from({ length: o.geometry.attributes.position.count }, (_, i) => i)), 1);
        add(o.geometry, ix, 0, ix.count, m, 'all', false, true, { level: lv_, thing: k, quiet: lv_ > 2 });
    }
    // ---- the first cards of its coat (the ones coat.js leaves when it is far off), each card's place in the page and its root's place on the skin written into its points
    if (coat && level < 3) {
        const cg = await parseShared(fileBytes(coat), coat);
        let cm = null;
        cg.scene.traverse((o) => { if (o.isMesh) cm ??= o; });
        const man = cg.parser.json.extras.bestiary.coat, g0 = cm.geometry.attributes, tiles = man.atlas.tiles, end = man.primitives[0].rank_index_end[0], look = man.look || {};
        const far = [...man.lod].reverse().find((l) => l.cut > 0) || { width: 1 }, V = g0.position.count, F0 = g0._furdata || g0._FURDATA, R0 = g0._rootdata || g0._ROOTDATA, C0 = g0._furcenter || g0._FURCENTER;
        const pos = new Float32Array(V * 3), at = new Float32Array(V * 2), own_ = new Float32Array(V * 4);
        for (let i = 0; i < V; i++) {
            for (const [q, get] of [[0, 'getX'], [1, 'getY'], [2, 'getZ']]) { const c0 = C0[get](i); pos[3 * i + q] = c0 + (g0.position[get](i) - c0) * far.width; }
            const T = tiles[R0.getW(i) % 256], h = F0.getY(i);
            at[2 * i] = T[0] + (F0.getZ(i) * 0.5 + 0.5) * T[2]; at[2 * i + 1] = T[1] + h * T[3];
            own_.set([R0.getX(i), R0.getY(i), h, F0.getX(i)], 4 * i);
        }
        const G = new THREE.BufferGeometry();
        G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        G.setAttribute('uv', new THREE.BufferAttribute(at, 2));
        G.setAttribute('normal', g0.normal);
        G.setAttribute('skinIndex', g0.skinIndex);
        G.setAttribute('skinWeight', g0.skinWeight);
        G.setAttribute('own', new THREE.BufferAttribute(own_, 4));
        const tip = await page(cg, Object.values(man.tip_pack || {})[0]), cov = cm.material.map;
        cov.colorSpace = THREE.NoColorSpace;
        const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.72, side: THREE.DoubleSide }), pl = placed(true), w = attribute('own', 'vec4');
        m.positionNode = pl.at;
        m.normalNode = pl.normal;
        const shade = float(look.rootDark ?? 0.6).add(w.z.div(look.rootDarkEnd ?? 0.7).clamp(0.0, 1.0).mul(1 - (look.rootDark ?? 0.6))).mul(w.w.sub(0.5).mul(0.3).add(1.0));
        m.colorNode = (tip ? texture(tip, w.xy).rgb : vec3(0.55, 0.36, 0.12)).mul(shade).mul(colour);
        m.maskNode = texture(cov, uv()).r.greaterThan(0.30);                               // (a mask, not an alpha test: alpha to coverage drops such a draw in this engine, coat.js)
        m.maskShadowNode = texture(cov, uv()).r.greaterThan(0.30);
        m.name = 'swarm_fur';
        add(G, cm.geometry.index, 0, end, m, 'all', true, true);
    }
    if (fan) {
        const f = fan.clone();
        f.applyMatrix4(fanAt);
        const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.42, metalness: 0 }), pl = placed(false);
        m.positionNode = pl.at;
        m.normalNode = pl.normal;
        m.colorNode = vec3(0.115, 0.078, 0.045);
        m.opacityNode = attribute('veil', 'float').clamp(0.0, 1.0);
        m.name = 'swarm_blur';
        add(f, f.index, 0, f.index.count, m, 'air', false, false);
    }
    // ---- every picture: who is where
    const o = { p: new V3(), q: new Q(), scale: 1, walk: 0, phase: null, air: 0, off: false, clip: 0, still: null, stand: 0, clock: 0, tone: [1, 1, 1], drift: [0, 0, 0], level: null, load: -1, loadSize: 1, loadTurn: 0, loadTone: 1 }, last = new Map();
    const T10 = (x) => Math.round(Math.min(1, Math.max(0, x / 2)) * 1023);
    const api = {
        group, n, stride, period: g.T, off: g.e, frames: F, speed: still ? 0 : v.length(), draws: sets.length, clips: rowsOf, table: { width: W, rows, bytes: halves.byteLength, data }, joints: joints.map((j) => j.name),
        get triangles() { return sets.reduce((a, s) => a + s.tris * s.G.instanceCount, 0); }, get drawn() { return sets.filter((s) => s.G.instanceCount > 0).length; },
        update(t, place) {
            const at = sets.map(() => 0);
            for (let i = 0; i < n; i++) {
                o.scale = 1; o.walk = 0; o.phase = null; o.air = 0; o.off = false; o.q.set(0, 0, 0, 1);
                if (more) { o.clip = 0; o.still = null; o.stand = 0; o.clock = 0; o.tone[0] = o.tone[1] = o.tone[2] = 1; o.drift[0] = o.drift[1] = o.drift[2] = 0; o.level = null; o.load = -1; o.loadSize = 1; o.loadTurn = 0; o.loadTone = 1; }
                place(i, t, o);
                if (o.off) { last.delete(i); continue; }
                let now;
                if (more) {
                    const R = rowsOf[o.clip], S = rowsOf[o.still ?? o.clip], N_ = R.rounds * frames, st = R.rounds ? Math.min(1, Math.max(0, o.stand)) : 1;
                    let ph = o.phase ?? o.walk / R.stride; ph = R.rounds ? (ph / R.rounds - Math.floor(ph / R.rounds)) * N_ : 0;
                    let q = o.clock * 12 / S.long; q = (q - Math.floor(q)) * S.long;
                    const f0 = Math.floor(ph) % Math.max(1, N_), s0 = Math.floor(q) % S.long, tn = T10(o.tone[0]) + 1024 * T10(o.tone[1]) + 1048576 * Math.round(Math.min(1, Math.max(0, o.tone[2] / 2)) * 15);        // (three numbers in one: ten bits of red, ten of green, four of blue)
                    now = [o.p.x, o.p.y, o.p.z, o.scale, o.q.x, o.q.y, o.q.z, o.q.w, R.walk + f0, R.walk + (f0 + 1) % Math.max(1, N_), ph - Math.floor(ph), st, S.stand + s0, S.stand + (s0 + 1) % S.long, q - Math.floor(q), tn, o.drift[0], o.drift[1], o.drift[2], ph / frames];
                } else {
                    const air = o.air > 0.5 && fly;
                    let ph = o.phase ?? o.walk / stride;
                    ph = (ph - Math.floor(ph)) * F;
                    const f0 = air ? F : Math.floor(ph) % F;
                    now = [o.p.x, o.p.y, o.p.z, o.scale, o.q.x, o.q.y, o.q.z, o.q.w, f0, air ? F : (f0 + 1) % F, air ? 0 : ph - Math.floor(ph), i];
                }
                const before = last.get(i) || now;
                sets.forEach((s, k) => {
                    if (s.who === 'air' ? !(o.air > 0.5 && fly) : s.who === 'ground' ? o.air > 0.5 && fly : false) return;
                    if (s.level != null && o.level != null && s.level !== o.level) return;
                    if (s.thing != null && s.thing !== o.load) return;
                    const w = at[k] * s.len;
                    s.b.array.set(now, w);
                    s.b.array.set(before, w + FL);
                    if (s.thing != null) { s.b.array[w + 2 * FL] = o.loadSize; s.b.array[w + 2 * FL + 1] = o.loadTurn; s.b.array[w + 2 * FL + 2] = o.loadTone; }
                    at[k]++;
                });
                last.set(i, now);
            }
            sets.forEach((s, k) => { s.G.instanceCount = at[k]; s.mesh.visible = at[k] > 0; s.b.needsUpdate = true; });
            return api;
        },
        dispose() { for (const s of sets) { s.G.dispose(); s.mesh.material.dispose(); } pose.dispose(); group.removeFromParent(); },
    };
    return api;
}

/** a page that hangs on no material of its file (coat.js packTexture's way: the engine decodes it itself, elsewhere the loader does) */
async function page(file, index) {
    if (index == null) return null;
    const P = file.parser, img = P.json.images?.[P.json.textures?.[index]?.source];
    const t = typeof globalThis.loadImageTexture === 'function' && img?.bufferView !== undefined
        ? await globalThis.loadImageTexture(new Uint8Array(await P.getDependency('bufferView', img.bufferView)), { flipY: false, wrap: THREE.ClampToEdgeWrapping }) : await P.getDependency('texture', index);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
}

/** the file's own pages: colour, (occlusion, gloss, coat's gloss), and a wing's (opacity, film, cover) */
function pages(m) {
    if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [m.roughnessMap, m.thicknessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    return { map: m.map || null, orm: m.roughnessMap || m.aoMap || null, wing: m.thicknessMap || null };
}
