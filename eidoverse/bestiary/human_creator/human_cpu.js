const THREE = globalThis.THREE;

import { sameTexts } from './human_kind.js';
import { hallOf } from './human_ladder.js';
import { honest } from './human_three.js';
export const CPU = {
    kinds: true,
    walk: true,
    gather: true,
    cull: true,
    shade: true,
    bones: true,
    shapes: true,
    skin: true,
    pace: true,
    motion: true,
};

export function walker(root, meet = () => {}) {
    const plain = THREE.Object3D.prototype.updateMatrixWorld, local = THREE.Object3D.prototype.updateMatrix, skinned = THREE.SkinnedMesh.prototype.updateMatrixWorld;
    let n = 0, first = 0, stale = true, node = [], up = null, kind = null, loc = [], wor = [], pos = [], rot = [], scl = [], was = null, at = null, hit = null, lead = null, touch = () => {};
    const heard = new Set(), again = () => { stale = true; };
    const J = new Float64Array(12).fill(NaN);
    const st = { walks: 0, mended: 0, spared: 0, quiet: 0, idle: false, things: 0, inside: 0, asked: 0 };
    let quiet = 0;

    const apart = new Set();

    const deaf = (o) => { heard.delete(o); o.removeEventListener('childadded', again); o.removeEventListener('childremoved', again); };

    function list() {
        node = []; apart.clear(); const ups = [], kinds = [];
        const add = (o, a) => {
            if (!heard.has(o)) { heard.add(o); o.addEventListener('childadded', again); o.addEventListener('childremoved', again); meet(o); }

            const f = o.updateMatrixWorld, k = f === skinned ? 1 : f !== plain ? 2 : o.updateMatrix !== local ? 3 : 0, i = node.push(o) - 1;
            ups.push(a); kinds.push(k);
            if (k !== 2) for (const c of o.children) add(c, i);
            else if (o.children.length) apart.add(o);
        };
        if (!heard.has(root)) { heard.add(root); root.addEventListener('childadded', again); root.addEventListener('childremoved', again); }
        for (const c of root.children) add(c, -1);
        if (heard.size > node.length + 1) { const now = new Set(node); for (const o of heard) if (o !== root && !now.has(o)) deaf(o); }
        n = st.things = node.length;

        const at0 = new Map(node.map((o, i) => [o, i])), need = new Uint8Array(n), want = (o) => { for (let i = at0.get(o); i !== undefined && i >= 0 && !need[i]; i = ups[i]) need[i] = 1; };
        node.forEach((o, i) => { if (kinds[i] === 2 || draws(o)) { want(o); if (o.isSkinnedMesh) for (const b of o.skeleton.bones) want(b); } });
        const order = [...node.keys()].sort((x, y) => need[y] - need[x] || x - y), to = new Int32Array(n);
        order.forEach((i, j) => { to[i] = j; });
        first = need.reduce((s, x) => s + x, 0);
        up = Int32Array.from(order, (i) => (ups[i] < 0 ? -1 : to[ups[i]])); kind = Uint8Array.from(order, (i) => kinds[i]); node = order.map((i) => node[i]);
        loc = node.map((o) => o.matrix.elements); wor = node.map((o) => o.matrixWorld.elements);
        pos = node.map((o) => o.position); rot = node.map((o) => o.quaternion); scl = node.map((o) => o.scale);
        was = new Float64Array(10 * n).fill(NaN); at = new Float64Array(4 * n).fill(NaN); hit = new Uint8Array(n);
        stale = false;
    }

    function put(i, R) {
        const o = node[i], k = kind[i], w = wor[i], m = loc[i], b = 10 * i;
        {
            if (o.matrixAutoUpdate) {
                if (k === 3) o.updateMatrix();
                const p = pos[i], q = rot[i], s = scl[i], x = q._x, y = q._y, z = q._z, c = q._w, sx = s.x, sy = s.y, sz = s.z;
                const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = c * x2, wy = c * y2, wz = c * z2;
                m[0] = (1 - (yy + zz)) * sx; m[1] = (xy + wz) * sx; m[2] = (xz - wy) * sx; m[3] = 0;
                m[4] = (xy - wz) * sy; m[5] = (1 - (xx + zz)) * sy; m[6] = (yz + wx) * sy; m[7] = 0;
                m[8] = (xz + wy) * sz; m[9] = (yz - wx) * sz; m[10] = (1 - (xx + yy)) * sz; m[11] = 0;
                m[12] = p.x; m[13] = p.y; m[14] = p.z; m[15] = 1;
                was[b] = m[12]; was[b + 1] = m[13]; was[b + 2] = m[14]; was[b + 3] = x; was[b + 4] = y; was[b + 5] = z; was[b + 6] = c; was[b + 7] = sx; was[b + 8] = sy; was[b + 9] = sz;
                const v = o.pivot;
                if (v) {
                    m[12] += v.x - m[0] * v.x - m[4] * v.y - m[8] * v.z;
                    m[13] += v.y - m[1] * v.x - m[5] * v.y - m[9] * v.z;
                    m[14] += v.z - m[2] * v.x - m[6] * v.y - m[10] * v.z;
                }
            } else o.matrixWorldNeedsUpdate = false;
            if (o.matrixWorldAutoUpdate) {
                const u = up[i], a = u < 0 ? R : wor[u];
                const a0 = a[0], a1 = a[1], a2 = a[2], a4 = a[4], a5 = a[5], a6 = a[6], a8 = a[8], a9 = a[9], a10 = a[10];
                const m0 = m[0], m1 = m[1], m2 = m[2], m4 = m[4], m5 = m[5], m6 = m[6], m8 = m[8], m9 = m[9], m10 = m[10], m12 = m[12], m13 = m[13], m14 = m[14];
                w[0] = a0 * m0 + a4 * m1 + a8 * m2; w[1] = a1 * m0 + a5 * m1 + a9 * m2; w[2] = a2 * m0 + a6 * m1 + a10 * m2; w[3] = 0;
                w[4] = a0 * m4 + a4 * m5 + a8 * m6; w[5] = a1 * m4 + a5 * m5 + a9 * m6; w[6] = a2 * m4 + a6 * m5 + a10 * m6; w[7] = 0;
                w[8] = a0 * m8 + a4 * m9 + a8 * m10; w[9] = a1 * m8 + a5 * m9 + a9 * m10; w[10] = a2 * m8 + a6 * m9 + a10 * m10; w[11] = 0;
                w[12] = a0 * m12 + a4 * m13 + a8 * m14 + a[12]; w[13] = a1 * m12 + a5 * m13 + a9 * m14 + a[13]; w[14] = a2 * m12 + a6 * m13 + a10 * m14 + a[14]; w[15] = 1;
            }
            if (k === 1) { if (o.bindMode === THREE.AttachedBindMode) o.bindMatrixInverse.copy(o.matrixWorld).invert(); else o.bindMatrixInverse.copy(o.bindMatrix).invert(); }
            const e = 4 * i;
            at[e] = w[12]; at[e + 1] = w[13]; at[e + 2] = w[14]; at[e + 3] = w[0] + w[4] + w[8] + w[1] + w[5] + w[9];
        }
    }

    function run() {
        if (stale) list();
        st.walks++;
        const R = root.matrixWorld.elements;
        for (let i = 0; i < 12; i++) J[i] = R[i + (i / 3 | 0)];
        for (let i = 0; i < n; i++) if (kind[i] === 2) node[i].updateMatrixWorld(true); else put(i, R);
    }

    function here() {
        const R = root.matrixWorld.elements;
        for (let i = 0; i < 12; i++) if (!(Math.abs(R[i + (i / 3 | 0)] - J[i]) < 1e-9)) return false;
        return true;
    }

    function moved(i) {
        const o = node[i], b = 10 * i;
        if (!o.matrixAutoUpdate) return o.matrixWorldNeedsUpdate;
        if (kind[i] === 3) o.updateMatrix();
        const p = pos[i], q = rot[i], s = scl[i];
        return p.x !== was[b] || p.y !== was[b + 1] || p.z !== was[b + 2] || q._x !== was[b + 3] || q._y !== was[b + 4] || q._z !== was[b + 5] || q._w !== was[b + 6]
            || s.x !== was[b + 7] || s.y !== was[b + 8] || s.z !== was[b + 9];
    }

    function mend() {
        if (stale) { run(); return n; }
        const R = root.matrixWorld.elements;
        let c = 0;
        for (let i = 0; i < n; i++) {
            if (i === first && !c) break;
            if (kind[i] === 2) { node[i].updateMatrixWorld(true); hit[i] = 0; continue; }
            const u = up[i], w = wor[i], e = 4 * i;

            const x = (u >= 0 && hit[u] === 1) || !(Math.abs(w[12] - at[e]) + Math.abs(w[13] - at[e + 1]) + Math.abs(w[14] - at[e + 2]) + Math.abs(w[0] + w[4] + w[8] + w[1] + w[5] + w[9] - at[e + 3]) < 1e-9) || moved(i);
            if (x) { put(i, R); c++; }
            hit[i] = x ? 1 : 0;
        }
        return c;
    }

    function own() {
        if (root.matrixAutoUpdate) root.updateMatrix();
        if (root.matrixWorldAutoUpdate) { if (root.parent) root.matrixWorld.multiplyMatrices(root.parent.matrixWorld, root.matrix); else root.matrixWorld.copy(root.matrix); }
        root.matrixWorldNeedsUpdate = false;
    }
    root.updateMatrixWorld = function () {
        own();
        if (quiet) { st.quiet++; return; }
        if (st.idle && !stale && st.inside > 0) { st.spared++; return; }
        st.asked++;
        if (st.idle && !stale) {
            if (lead && lead()) return;
            if (here()) { const c = mend(); st.mended += c; if (c) touch(); return; }
        }
        run();
    };

    const hushed = new WeakSet();
    const hush = (o, k) => {
        const f = o?.[k];
        if (typeof f !== 'function' || hushed.has(f)) return;
        const g = function (...a) { quiet++; try { return f.apply(this, a); } finally { quiet--; } };
        hushed.add(g);
        o[k] = g;
    };
    let turn = 0;
    return {
        state: st, hush, mend, apart,
        gone() { for (const o of [...heard]) deaf(o); },
        hold() { quiet = 1; st.idle = false; st.inside = 0; st.asked++; },
        go() { quiet = 0; },
        settle() { quiet = 0; if (!here()) run(); st.idle = true; },
        get list() { if (stale) list(); return node; },

        follow(l, t) { lead = l; touch = t; },

        along(things) { if (stale) list(); const at0 = new Map(node.map((o, i) => [o, i])), w = new Set(); for (const o of things) for (let i = at0.get(o) ?? -1; i >= 0; i = up[i]) w.add(i); return [...w].sort((x, y) => x - y); },
        way(w) { const R = root.matrixWorld.elements; for (const i of w) put(i, R); },

        sample() { if (stale) return false; turn = (turn + 1) & 7; for (let i = turn; i < first; i += 8) if (kind[i] !== 2 && moved(i)) return false; return true; },
    };
}

const halls = new WeakMap();
function enter(scene, guest) {
    let all = halls.get(scene);
    if (!all) {
        halls.set(scene, (all = new Set()));
        hallOf(scene);
        const b = scene.onBeforeRender, a = scene.onAfterRender, F = new THREE.Frustum(), M = new THREE.Matrix4();
        let asked = false;

        const mend = () => { asked = false; for (const g of all) g.mend(); };
        scene.onBeforeRender = function (renderer, s, camera, target) {
            honest(renderer);
            b.call(this, renderer, s, camera, target);

            const flat = !camera.isArrayCamera && camera.projectionMatrix;
            if (flat) F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
            for (const g of all) if (!g.before(renderer, s, flat ? F : null)) all.delete(g);
            if (!asked) { asked = true; queueMicrotask(mend); }
        };
        scene.onAfterRender = function (...x) { for (const g of all) g.after(); a.apply(this, x); };
    }
    all.add(guest);
}
const draws = (o) => o.isMesh || o.isLine || o.isPoints || o.isSprite || o.isLight || o.isLOD || o.isBundleGroup || o.isClippingGroup;

function gatherer(root, W, h, on, st, P, bones) {
    let made = null, lean = false, nodes = [], skins = [], scene = null;
    const none = [], B = on.cull ? ball(root, W, h) : null;
    function make() {
        const L = W.list, kept = new Set();
        made = L;
        for (const o of L) if (draws(o) || W.apart.has(o)) for (let p = o; p && p !== root; p = p.parent) { if (kept.has(p)) break; kept.add(p); }
        skins = L.filter((o) => o.isSkinnedMesh && !Array.isArray(o.material)).map((o) => ({ o, m: null }));
        nodes = [root, ...kept].filter((o) => o.children.length && !W.apart.has(o)).map((o) => ({
            o, real: o.children, short: [], n: 0,

            kids: o.children.filter((x) => kept.has(x)).map((x) => {
                const m = []; let keep = false; x.traverse((y) => { if (y.isMesh) m.push(y); else if (draws(y)) keep = true; if (W.apart.has(y)) keep = true; });

                const first = x.userData?.coatPrepass === true ? L.find((y) => y.userData?.coatPrepass === x) : null, face = !!first && Object.values(h.faceHair || {}).some((c) => c?.meshes?.includes(first));
                return { x, m, keep, alone: x.isMesh && m.length === 1, twin: x.name.endsWith('_ao_share'), first, face };
            }),
        }));
        B?.measure();
    }

    function back() {
        if (!lean) return;
        lean = false;
        for (const q of nodes) {
            const { o, real } = q, now = o.children;
            if (now !== real && now.length !== (now === none ? 0 : q.n)) { for (let i = real.length - 1; i >= 0; i--) if (real[i].parent !== o) real.splice(i, 1); for (const x of now) if (!real.includes(x)) real.push(x); none.length = 0; }
            o.children = real;
        }
    }
    return {
        back,
        home(s) { if (s !== scene) { scene = s; if (s?.isScene) enter(s, this); } },
        before(renderer, s, frustum) {
            let r = root, shown = root.visible; while (r.parent) { r = r.parent; shown &&= r.visible; }
            back();
            if (r !== s) { scene = null; return false; }
            W.state.inside++;
            if (!shown) { st.seen = Math.min(st.seen ?? 3, 3); if (!st.seenWas) st.seenWas = 3; return true; }
            if (made !== W.list) make();
            const shade = !!s.overrideMaterial?.isShadowPassMaterial, every = shade && renderer.shadowMap?.type === THREE.VSMShadowMap, ao = !!globalThis._n8ao;

            if (bones) for (const s of skins) if (s.m !== s.o.material) { s.m = s.o.material; if (on.shapes) light.add(s.o.skeleton); for (const m of [s.m, s.m?.coatAOMaterial]) if (m) { listsOf(s.o.skeleton); share(m, s.o.skeleton); } }
            if (bones && !shade) shapesHome();
            const early = st.pictures <= 6, out = B && frustum && !early && !frustum.intersectsSphere(B.now()), level = early ? 0 : h.detail ?? 0;

            if (!shade) {
                const l = out ? 3 : level;
                if (P?.lag > 0 && (l === 0 || (l === 1 && st.seenWas === 3))) P.cut();
                st.seen = Math.min(st.seen ?? 9, l); st.seenWas = l;
            }
            W.state.inside = Math.max(1, W.state.inside);
            lean = true;
            if (out) { st.unseen++; root.children = none; return true; }
            st.pictures++;
            for (const q of nodes) {
                const S = q.short; S.length = 0;
                for (const k of q.kids) {
                    if (!k.keep) {

                        if (k.alone && (k.x.layers.mask === 0 || k.x.layers.off) && !Object.hasOwn(k.x.layers, 'test')) continue;
                        if (k.twin && !ao) continue;
                        if (k.first && k.face && level >= 2) continue;
                        if (shade && !every) { let c = false; for (const m of k.m) if (m.castShadow && !(level >= 2 && m.userData.globe_mm)) { c = true; break; } if (!c) continue; }
                    }
                    S.push(k.x);
                }
                q.n = S.length;
                q.o.children = S;
            }
            return true;
        },
        after() { back(); if (W.state.inside) W.state.inside--; },
        mend() { back(); W.state.inside = 0; },
    };
}

const MARKS = ['head', 'neck_01', 'spine_04', 'spine_02', 'pelvis', 'upperarm_L', 'upperarm_R', 'lowerarm_L', 'lowerarm_R', 'hand_L', 'hand_R', 'thigh_L', 'thigh_R', 'calf_L', 'calf_R', 'foot_L', 'foot_R'];
const SLACK = 0.06;
function ball(root, W, h) {
    let at = [], far = [], guests = [], open = false;
    const S = new THREE.Sphere(), p = new THREE.Vector3(), q = new THREE.Vector3(), X = new Float64Array(6);

    const round = (o) => { const g = o.boundingSphere !== undefined ? o : o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); return g.boundingSphere; };
    const made = new Set(W.list);

    function measure() {
        const mark = new Map(), way = new Map(), reach = new Map();
        for (const n of MARKS) { const o = root.getObjectByName(n); if (o) { mark.set(o, true); reach.set(o, 0); } }
        guests = []; open = !mark.size;
        const lead = (o) => {
            let w = way.get(o);
            if (!w) { let l = 0, a = o; while (a && !mark.has(a)) { l += a.position.length(); a = a.parent; if (a === root) a = null; } way.set(o, (w = [a, l])); }
            return w;
        };
        const seen = new Set();
        for (const o of W.list) {
            if (W.apart.has(o)) open = true;
            if (!o.isMesh) { if (draws(o)) open = true; continue; }
            const g = o.geometry, P = g?.attributes?.position;
            if (!P) continue;
            if (!o.isSkinnedMesh && o.frustumCulled === false && !made.has(o)) open = true;
            if (o.isSkinnedMesh) {
                const key = g.uuid + o.skeleton.uuid; if (seen.has(key)) continue; seen.add(key);
                const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = o.skeleton.bones, n = bones.length, best = new Float64Array(n), c = new Float64Array(3 * n), m = new THREE.Matrix4();
                for (let i = 0; i < n; i++) { p.setFromMatrixPosition(m.copy(o.skeleton.boneInverses[i]).invert()); c.set([p.x, p.y, p.z], 3 * i); best[i] = -1; }
                for (let v = 0; v < P.count; v++) {
                    p.fromBufferAttribute(P, v).applyMatrix4(o.bindMatrix);
                    for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > 0) { const b = si.getComponent(v, k), d = (p.x - c[3 * b]) ** 2 + (p.y - c[3 * b + 1]) ** 2 + (p.z - c[3 * b + 2]) ** 2; if (d > best[b]) best[b] = d; }
                }
                for (let i = 0; i < n; i++) if (best[i] >= 0) { const [a, l] = lead(bones[i]); if (a) reach.set(a, Math.max(reach.get(a), l + Math.sqrt(best[i]))); else open = true; }
            } else {
                round(o);
                guests.push(o);
            }
        }
        const own = [...reach].filter(([, r]) => r > 0);
        at = own.map(([o]) => o.matrixWorld.elements); far = own.map(([, r]) => r + SLACK);
    }

    function now() {
        if (open) { S.center.set(0, 0, 0); S.radius = Infinity; return S; }
        const e = root.matrixWorld.elements, k = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
        X[0] = X[1] = X[2] = Infinity; X[3] = X[4] = X[5] = -Infinity;
        const add = (x, y, z, r) => { X[0] = Math.min(X[0], x - r); X[1] = Math.min(X[1], y - r); X[2] = Math.min(X[2], z - r); X[3] = Math.max(X[3], x + r); X[4] = Math.max(X[4], y + r); X[5] = Math.max(X[5], z + r); };
        for (let i = 0; i < at.length; i++) add(at[i][12], at[i][13], at[i][14], k * far[i]);
        for (const o of guests) { const b = round(o); q.copy(b.center).applyMatrix4(o.matrixWorld); add(q.x, q.y, q.z, b.radius * o.matrixWorld.getMaxScaleOnAxis()); }
        const c = S.center.set((X[0] + X[3]) / 2, (X[1] + X[4]) / 2, (X[2] + X[5]) / 2);
        let R = 0;
        for (let i = 0; i < at.length; i++) R = Math.max(R, Math.hypot(at[i][12] - c.x, at[i][13] - c.y, at[i][14] - c.z) + k * far[i]);
        for (const o of guests) { const b = round(o); q.copy(b.center).applyMatrix4(o.matrixWorld); R = Math.max(R, q.distanceTo(c) + b.radius * o.matrixWorld.getMaxScaleOnAxis()); }
        S.radius = R;
        return S;
    }
    h._shaped?.push(() => { if (at.length) measure(); });
    return { measure, now };
}

const PACE = { busy: 1 / 30, mid: 1 / 20, far: 1 / 15, ease: 0.08, calm: 8, touched: 120 };
let born = 0;
function pacer(h, root, W, st, S) {
    const turn = born++ % 6;
    let last = null, dt = 0, lag = 0, to = 0, calm = 0, watch = false, tA = 0, tB = 0, have = 0, on = false, away = false, seenWas = 0;
    let L = null, M = [], skins = [], way = [], A = null, B = null, a = null, b = null, f = 1;
    const set = { p: new THREE.Vector3(), q: new THREE.Quaternion(), up: new Float64Array(16) };

    const places = ['mouthC', 'mouthN', 'mouthU'].map((k) => h.uniforms?.[k]).filter((u) => u?.value?.isVector3);
    const trs = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), v: places.map(() => new THREE.Vector3()) });
    const busy = () => { const c = h.controller; return !!c && (c.state !== 'idle' || !!c.charCtrl?.isManeuvering || h.talking); };

    function asLeft() {
        const g = root.parent; if (!g) return false;
        const p = g.position, q = g.quaternion, u = g.parent ? g.parent.matrixWorld.elements : null;
        if (p.x !== set.p.x || p.y !== set.p.y || p.z !== set.p.z || q._x !== set.q._x || q._y !== set.q._y || q._z !== set.q._z || q._w !== set.q._w) return false;
        if (u) for (let i = 0; i < 16; i++) if (u[i] !== set.up[i]) return false;
        return true;
    }
    const put = (p, q) => { const g = root.parent; g.position.copy(p); g.quaternion.copy(q); set.p.copy(g.position); set.q.copy(g.quaternion); if (g.parent) for (let i = 0; i < 16; i++) set.up[i] = g.parent.matrixWorld.elements[i]; };

    const home = () => { if (away && b) { if (asLeft()) put(b.p, b.q); for (let i = 0; i < places.length; i++) places[i].value.copy(b.v[i]); } away = false; };
    const whole = () => { lag = to = 0; have = 0; on = false; S.lead(-1); for (const c of coats()) c.shownEvery?.(1); };
    const coats = () => (h.coatCtl ? [h.coatCtl] : []);

    const sp = new THREE.Vector3(), sq = new THREE.Quaternion();
    function between(t) {
        f = Math.min(1, Math.max(0, (t - lag - tA) / (tB - tA)));
        put(sp.lerpVectors(a.p, b.p, f), sq.slerpQuaternions(a.q, b.q, f));
        for (let i = 0; i < places.length; i++) places[i].value.lerpVectors(a.v[i], b.v[i], f);
        away = watch = true;
    }
    function lead() {
        if (!on) return false;
        if (L !== W.list || !asLeft() || !W.sample()) { touch(); return false; }
        if (f >= 1) for (let j = 0; j < M.length; j++) { const w = M[j], o = 12 * j; for (let i = 0; i < 12; i++) w[i + (i / 3 | 0)] = B[o + i]; }
        else for (let j = 0; j < M.length; j++) {
            const w = M[j], o = 12 * j;
            w[0] = A[o] + (B[o] - A[o]) * f; w[1] = A[o + 1] + (B[o + 1] - A[o + 1]) * f; w[2] = A[o + 2] + (B[o + 2] - A[o + 2]) * f;
            w[4] = A[o + 3] + (B[o + 3] - A[o + 3]) * f; w[5] = A[o + 4] + (B[o + 4] - A[o + 4]) * f; w[6] = A[o + 5] + (B[o + 5] - A[o + 5]) * f;
            w[8] = A[o + 6] + (B[o + 6] - A[o + 6]) * f; w[9] = A[o + 7] + (B[o + 7] - A[o + 7]) * f; w[10] = A[o + 8] + (B[o + 8] - A[o + 8]) * f;
            w[12] = A[o + 9] + (B[o + 9] - A[o + 9]) * f; w[13] = A[o + 10] + (B[o + 10] - A[o + 10]) * f; w[14] = A[o + 11] + (B[o + 11] - A[o + 11]) * f;
        }
        W.way(way);
        for (const o of skins) o.bindMatrixInverse.copy(o.matrixWorld).invert();
        S.lead(f);
        st.led++;
        return true;
    }

    function collect() {
        const need = new Set(), free = (o) => { for (let p = o.parent; p && p !== root; p = p.parent) if (p.isBone) return false; return true; }, plain = [];
        L = W.list; have = 0; skins = [];
        for (const o of L) if (draws(o)) { if (o.isSkinnedMesh && o.bindMode === THREE.AttachedBindMode) { if (free(o)) { plain.push(o); continue; } skins.push(o); } need.add(o); }
        way = W.along(plain);
        for (const n of [...MARKS, 'lid_upper_L', 'lid_upper_R', 'lid_lower_L', 'lid_lower_R', 'eye_L', 'eye_R']) { const o = root.getObjectByName(n); if (o) need.add(o); }
        M = [...need].map((o) => o.matrixWorld.elements);
        A = new Float64Array(12 * M.length); B = new Float64Array(12 * M.length); a = trs(); b = trs();
    }
    function keep(t) {
        if (L !== W.list) collect();
        [A, B] = [B, A]; [a, b] = [b, a]; tA = tB; tB = t; have = S.keep() ? Math.min(2, have + 1) : 1;
        for (let j = 0; j < M.length; j++) { const w = M[j], o = 12 * j; for (let i = 0; i < 12; i++) B[o + i] = w[i + (i / 3 | 0)]; }
        const g = root.parent; b.p.copy(g.position); b.q.copy(g.quaternion);
        for (let i = 0; i < places.length; i++) b.v[i].copy(places[i].value);
    }
    function touch() { if (!watch) return; home(); whole(); calm = -PACE.touched; st.touched++; }
    W.follow(lead, touch);
    return {

        skip(t) {
            const d = last === null ? 0 : t - last, seen = st.seen;
            last = t; st.seen = null; watch = false;
            const hers = !away || asLeft();
            if (!(d > 0) || d > 0.1 || seen === null || !hers || !root.parent || W.apart.size) { if (!hers) calm = -PACE.touched; home(); whole(); return false; }
            dt = dt ? dt + 0.1 * (d - dt) : d;
            calm = seen >= 2 ? calm + 1 : Math.min(calm, 0);
            to = calm > PACE.calm + turn ? Math.max(0, (busy() ? PACE.busy : seen === 2 ? PACE.mid : PACE.far) - dt) : 0;
            if (to < 0.25 * dt) to = 0;
            lag += Math.min(PACE.ease * d, Math.max(-PACE.ease * d, to - lag));
            if (lag <= 0 && to === 0) { home(); whole(); return false; }
            if (have === 2 && t - lag <= tB + 1e-6) { between(t); st.between++; return true; }
            home();
            return false;
        },

        done(t) {
            if (st.seenWas >= 2 || lag > 0 || to > 0) { W.mend(); watch = true; }
            if (!(lag > 0)) return;
            keep(t);
            on = have === 2 && tB > tA;
            if (on) { between(t); for (const c of coats()) c.shownEvery?.(Math.max(1, (tB - tA) / dt)); }
        },

        cut() {
            const owed = last > tB;
            watch = false; home(); whole();
            W.state.inside = 0;
            if (owed) h.update(last); else root.parent.updateMatrixWorld(true);
            st.cuts++;
        },
        anew() { home(); whole(); calm = 0; },
        get lag() { return on ? lag : 0; },
    };
}

function palettes(W, motion) {
    let L = null, n = 0, wor = [], inv = null, U = null, A = null, B = null, f = -1, made = -1, turn = 0, fresh = false, wrong = false;
    const hers = new Map(), hooked = new WeakSet();
    const same = (e, c) => { for (let i = 0; i < 16; i++) if (e[i] !== inv[c][i]) return false; return true; };
    function list() {
        L = W.list; hers.clear(); inv = []; wor = [];
        const at = new Map(), affine = (e) => e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1;
        for (const o of L) {
            const sk = o.isSkinnedMesh ? o.skeleton : null;
            if (!sk || hers.has(sk) || !sk.bones.every((b) => b) || !sk.boneInverses.every((m) => affine(m.elements))) continue;
            const idx = sk.bones.map((b, i) => {
                const e = sk.boneInverses[i].elements, l = at.get(b) || at.set(b, []).get(b);
                let c = l.find((x) => same(e, x));
                if (c === undefined) { c = inv.push(Float64Array.from(e)) - 1; wor.push(b.matrixWorld.elements); l.push(c); }
                return c;
            });
            hers.set(sk, { idx, runs: [] });
            if (!hooked.has(sk)) hook(sk);
        }
        if (motion) for (const o of L) if (o.isSkinnedMesh) trueMotion(o.skeleton, o);
        n = inv.length; U = new Float32Array(16 * n); A = new Float32Array(16 * n); B = new Float32Array(16 * n);
        for (const q of hers.values()) for (let i = 0; i < q.idx.length;) { let k = 1; while (i + k < q.idx.length && q.idx[i + k] === q.idx[i] + k) k++; q.runs.push([U.subarray(16 * q.idx[i], 16 * (q.idx[i] + k)), 16 * i]); i += k; }
        made = -1; fresh = true; f = -1;
    }
    function work(P) {
        for (let c = 0; c < n; c++) {
            const a = wor[c], b = inv[c], o = 16 * c;
            const a0 = a[0], a1 = a[1], a2 = a[2], a4 = a[4], a5 = a[5], a6 = a[6], a8 = a[8], a9 = a[9], a10 = a[10], b12 = b[12], b13 = b[13], b14 = b[14];
            P[o] = a0 * b[0] + a4 * b[1] + a8 * b[2]; P[o + 1] = a1 * b[0] + a5 * b[1] + a9 * b[2]; P[o + 2] = a2 * b[0] + a6 * b[1] + a10 * b[2]; P[o + 3] = 0;
            P[o + 4] = a0 * b[4] + a4 * b[5] + a8 * b[6]; P[o + 5] = a1 * b[4] + a5 * b[5] + a9 * b[6]; P[o + 6] = a2 * b[4] + a6 * b[5] + a10 * b[6]; P[o + 7] = 0;
            P[o + 8] = a0 * b[8] + a4 * b[9] + a8 * b[10]; P[o + 9] = a1 * b[8] + a5 * b[9] + a9 * b[10]; P[o + 10] = a2 * b[8] + a6 * b[9] + a10 * b[10]; P[o + 11] = 0;
            P[o + 12] = a0 * b12 + a4 * b13 + a8 * b14 + a[12]; P[o + 13] = a1 * b12 + a5 * b13 + a9 * b14 + a[13]; P[o + 14] = a2 * b12 + a6 * b13 + a10 * b14 + a[14]; P[o + 15] = 1;
        }
    }
    function hook(sk) {
        const plain = sk.update;
        hooked.add(sk);
        sk.update = function () {

            let q = hers.get(this);
            if (q) for (let i = turn % 27; i < q.idx.length; i += 27) if (!same(this.boneInverses[i].elements, q.idx[i])) { wrong = true; break; }
            if (L !== W.list || wrong) { wrong = false; list(); q = hers.get(this); }
            if (!q) return plain.call(this);
            const in_ = W.state.inside > 0;
            if (!in_ || made !== W.state.asked) {
                turn++;
                if (in_ && f >= 1) U.set(B); else if (in_ && f >= 0) for (let i = 0, l = U.length; i < l; i++) U[i] = A[i] + (B[i] - A[i]) * f; else work(U);
                made = in_ ? W.state.asked : -1;
            }
            const M = this.boneMatrices;
            for (const r of q.runs) M.set(r[0], r[1]);
            if (this.boneTexture !== null) this.boneTexture.needsUpdate = true;
        };
    }
    return {

        keep() { if (L !== W.list) list(); [A, B] = [B, A]; work(B); const r = !fresh; fresh = false; return r; },
        lead(x) { f = fresh ? -1 : x; made = -1; },
        look() { if (L !== W.list) list(); },
        anew() { wrong = true; },
        get size() { return n; },
    };
}

let BONES = null, skeletons = 0;
const bonesOf = new WeakMap(), told = new WeakMap(), light = new WeakSet();
function listsOf(sk) {
    let r = bonesOf.get(sk);
    if (!r) {
        BONES ??= THREE.sharedUniformGroup('skeleton', 2, 'frame');
        let before = sk.previousBoneMatrices ?? new Float32Array(sk.boneMatrices);

        Object.defineProperty(sk, 'previousBoneMatrices', { configurable: true, enumerable: true, get: () => before, set(v) { if (v && v.length === before.length) before.set(v); else if (v) before = v; } });
        const weak = new WeakRef(sk), none = new Float32Array(16 * sk.bones.length), n = sk.bones.length;
        const list = (k) => { const b = THREE.buffer(sk[k], 'mat4', n); b.setGroup(BONES); Object.defineProperty(b, 'value', { configurable: true, enumerable: true, get: () => weak.deref()?.[k] ?? none, set() {} }); return b; };
        bonesOf.set(sk, (r = { id: ++skeletons, now: list('boneMatrices'), before: list('previousBoneMatrices'), kept: [{}, {}] }));
    }
    return r;
}
function adopt(builder) {
    const sk = builder.object?.skeleton, r = sk && bonesOf.get(sk), ask = builder.getUniformFromNode, kept = builder.getSharedDataFromNode;
    if (!r || [ask, kept, builder.getDataFromNode, builder.addNode].some((f) => typeof f !== 'function')) return;

    builder.getSharedDataFromNode = function (node) { return node === r.now ? r.kept[0] : node === r.before ? r.kept[1] : kept.call(this, node); };
    builder.getUniformFromNode = function (node, type, stage, name) {
        const v = type === 'buffer' ? node.value : null, b = v && (v === sk.boneMatrices ? r.now : v === sk.previousBoneMatrices ? r.before : null);
        if (!b) return ask.call(this, node, type, stage, name);
        const u = ask.call(this, b, type, stage, name);
        this.getDataFromNode(b, stage, this.globalCache).uniformGPU?.setVisibility?.(3);
        this.addNode(BONES);
        return u;
    };
}

const slimmed = new WeakMap(), waiting = new Set();
const F16 = globalThis.Float16Array;
function halves(D, H) {
    if (F16) new F16(H.buffer, H.byteOffset, H.length).set(D);
    else { const f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < D.length; i++) { const x = D[i]; H[i] = x === 0 ? 0 : f(x * 1.000244140625); } }
}
function packed(g, im) {
    const D = new Float32Array(im.width * im.height * 4 * im.depth), P = g.morphAttributes.position, N = g.morphAttributes.normal, s = N ? 8 : 4, layer = im.width * im.height * 4;
    for (let k = 0; k < im.depth; k++) for (const [a, c] of [[P[k], 0], [N?.[k], 4]]) if (a) for (let v = 0, o = k * layer + c; v < a.count; v++, o += s) { D[o] = a.getX(v); D[o + 1] = a.getY(v); D[o + 2] = a.getZ(v); }
    return D;
}
const listener = (g) => (g._listeners?.dispose || []).find((f) => f.name === 'disposeTexture');
function slim(builder, had) {
    const g = builder.geometry, P = g?.morphAttributes?.position, own = listener(g), n = P?.length;

    if (slimmed.has(g) && !own) return slimmed.get(g).handle();
    if (!n || had || !own || g.morphAttributes.color || !THREE.HalfFloatType) return;
    let t = null;
    for (const s of Object.values(builder.bindings)) for (const l of Object.values(s)) for (const b of l) if (b.isSampledTexture && b.texture?.isDataArrayTexture && b.texture.type === THREE.FloatType && b.texture.image?.depth === n) t = b.texture;
    const im = t?.image, layer = im ? im.width * im.height * 4 : 0;
    if (!im || !(im.data instanceof Float32Array) || im.data.length !== layer * n || layer < P[0].count * (g.morphAttributes.normal ? 8 : 4)) return;
    const H = new Uint16Array(im.data.length), size = { width: im.width, height: im.height, depth: im.depth };
    halves(im.data, H);
    t.type = THREE.HalfFloatType; t.image = { data: H, ...size };

    const twin = Object.create(THREE.DataArrayTexture.prototype);
    let D = null, late = false;
    const carry = () => { if (late && D) { halves(D, H); t.needsUpdate = true; } D = null; late = false; };
    Object.defineProperties(twin, {
        isDataArrayTexture: { value: true }, isTexture: { value: true }, name: { value: 'her shapes, as floats' },
        image: { value: { ...size, get data() { waiting.add(carry); return (D ??= packed(g, size)); } } },
        needsUpdate: { set(v) { if (v) { late = true; waiting.add(carry); } }, get: () => false },
    });

    twin.addEventListener('dispose', () => { if (slimmed.delete(g)) own.call(g, { type: 'dispose', target: g }); });
    g.removeEventListener('dispose', own);
    function disposeTexture() { g.removeEventListener('dispose', disposeTexture); twin.dispose(); }
    const handle = () => g.addEventListener('dispose', disposeTexture);
    handle();
    slimmed.set(g, { twin, handle });
}

function shapesHome() { if (!waiting.size) return; for (const f of waiting) f(); waiting.clear(); }

const CARRIED = Symbol.for('bestiary.trueMotion');
export function trueMotion(skeleton, mesh) {
    if (!skeleton || !mesh?.isSkinnedMesh || skeleton[CARRIED] || !(parseInt(THREE.REVISION, 10) <= 184)) return;
    skeleton[CARRIED] = true;
    const work = skeleton.update, before = new THREE.Matrix4(), step = new THREE.Matrix4();

    const still = (n, b) => { for (let i = 0; i < 16; i++) if (!(Math.abs(n[i] - b[i]) < 1e-9)) return false; return true; };
    let known = false;
    skeleton.update = function (...a) {
        const now = mesh.bindMatrixInverse, P = this.previousBoneMatrices, B = this.boneMatrices;
        if (mesh.bindMode === THREE.AttachedBindMode && !(known && still(now.elements, before.elements))) {
            if (known && P) {
                const s = step.multiplyMatrices(mesh.matrixWorld, before).elements, a0 = s[0], a1 = s[1], a2 = s[2], a4 = s[4], a5 = s[5], a6 = s[6], a8 = s[8], a9 = s[9], a10 = s[10], x = s[12], y = s[13], z = s[14];
                for (let o = 0, l = Math.min(P.length, B.length); o < l; o += 16) {
                    let u = B[o], v = B[o + 1], w = B[o + 2];
                    P[o] = a0 * u + a4 * v + a8 * w; P[o + 1] = a1 * u + a5 * v + a9 * w; P[o + 2] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 4]; v = B[o + 5]; w = B[o + 6];
                    P[o + 4] = a0 * u + a4 * v + a8 * w; P[o + 5] = a1 * u + a5 * v + a9 * w; P[o + 6] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 8]; v = B[o + 9]; w = B[o + 10];
                    P[o + 8] = a0 * u + a4 * v + a8 * w; P[o + 9] = a1 * u + a5 * v + a9 * w; P[o + 10] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 12]; v = B[o + 13]; w = B[o + 14];
                    P[o + 12] = a0 * u + a4 * v + a8 * w + x; P[o + 13] = a1 * u + a5 * v + a9 * w + y; P[o + 14] = a2 * u + a6 * v + a10 * w + z;
                }
            }
            before.copy(now); known = true;
        }
        return work.apply(this, a);
    };
}

function share(m, who = null) {
    if (!m?.isNodeMaterial) return;
    let t = told.get(m);
    if (!t) {
        told.set(m, (t = { who: who && new WeakRef(who), now: null, off: false }));
        const place = m.setupPosition, key = m.customProgramCacheKey, own = (k, f) => Object.defineProperty(m, k, { configurable: true, writable: true, enumerable: false, value: f });
        own('setupPosition', function (builder) {
            if (CPU.kinds) sameTexts(builder.renderer);
            if (!t.off) adopt(builder);
            if (light.has(builder.object?.skeleton)) { const had = !!listener(builder.geometry), end = builder.buildUpdateNodes; builder.buildUpdateNodes = function () { end.call(this); slim(this, had); }; }
            return place.call(this, builder);
        });
        own('customProgramCacheKey', function () { const s = t.off ? null : t.now ?? t.who?.deref(); return key.call(this) + (s ? `|bones ${bonesOf.get(s)?.id}` : ''); });
    } else if (who && t.who?.deref() !== who && !t.off) { t.off = true; m.needsUpdate = true; }
}

const steady = new WeakSet();
function steadyShade(o, bones) {
    if (steady.has(o)) return; steady.add(o);
    const was = o.onBeforeShadow, after = o.onAfterShadow;
    let mine = null;
    if (bones) o.onAfterShadow = function (renderer, object, camera, light, geometry, shade, group) { const t = told.get(shade); if (t) t.now = null; after.call(this, renderer, object, camera, light, geometry, shade, group); };
    o.onBeforeShadow = function (renderer, object, camera, light, geometry, shade, group) {
        was.call(this, renderer, object, camera, light, geometry, shade, group);
        if (bones && this.isSkinnedMesh && shade?.isNodeMaterial) { listsOf(this.skeleton); share(shade); told.get(shade).now = this.skeleton; }
        const a = this.material?.alphaTest;
        if (typeof a !== 'number' || typeof shade?._alphaTest !== 'number') return;
        if (mine === a > 0) shade._alphaTest = a;
        mine = a > 0;
    };
}

export function installCpu(h, { vscene, opts = {} }) {
    if (opts.cpu === false) return null;
    const on = { ...CPU, ...(typeof opts.cpu === 'object' ? opts.cpu : {}) }, nothing = () => {};
    const st = { pictures: 0, unseen: 0, seen: null, seenWas: 0, between: 0, led: 0, cuts: 0, touched: 0 };
    const bones = on.walk && on.gather && on.bones && !!THREE.sharedUniformGroup && !!THREE.buffer;
    const W = on.walk ? walker(vscene, (o) => { if (on.shade && o.isMesh) steadyShade(o, bones); }) : null;
    const S = W && on.gather && on.skin ? palettes(W, on.motion) : null;
    if (on.motion && !S) vscene.traverse((o) => { if (o.isSkinnedMesh) trueMotion(o.skeleton, o); });

    if (S) {
        const have = [], twins = (a, b) => a.bones.length === b.bones.length && a.bones.every((x, i) => x === b.bones[i]) && a.boneInverses.every((m, i) => m.equals(b.boneInverses[i]));
        for (const o of W.list) if (o.isSkinnedMesh && o.skeleton) { const s = have.find((x) => x === o.skeleton || twins(x, o.skeleton)); if (!s) have.push(o.skeleton); else if (s !== o.skeleton) o.skeleton = s; }
    }
    const P = S && on.pace ? pacer(h, vscene, W, st, S) : null;

    if (S) h._shaped?.push(() => { S.anew(); P?.anew(); });
    const G = W && on.gather ? gatherer(vscene, W, h, on, st, P, bones) : null;
    let ctrl = null;
    const api = {
        on, state: st, walk: W?.state ?? null,
        get lag() { return P?.lag ?? 0; },

        skip: P ? P.skip : () => false,

        hold: !W ? nothing : (c) => {
            G?.back();
            if (c && c !== ctrl) { ctrl = c; W.hush(c.charCtrl?._legIK, 'FootIK'); W.hush(c, '_applyFootLock'); }
            W.hold();
        },
        go: W ? W.go : nothing,
        settle: W ? W.settle : nothing,

        done: !G ? nothing : (t) => { let r = vscene; while (r.parent) r = r.parent; G.home(r); S?.look(); P?.done(t); },
        gone: W ? W.gone : nothing,
        walker: W,
    };
    Object.defineProperty(h, 'cpu', { get: () => api, enumerable: false });
    return api;
}
