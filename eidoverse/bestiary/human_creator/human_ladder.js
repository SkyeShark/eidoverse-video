import { fileBytes } from './gltf_cache.js';
import { FINE } from './human_fingertips.js';

const THREE = globalThis.THREE;

export const LADDER = {
    slot: (sex) => `work/bestiary/human_creator/ladder791/assets/levels_${sex}.lvl`,
    at: [1.0, 0.34, 0.14],
    play: 0.13,
    warm: 3,
    seal_m: [-0.00035, -0.00025],
    part_m: [0.00022, 0.0003],
    wide_m: 0.0045,
    gumsTo: 1, teethTo: 2,
    liningTo: 2,
    eyesTo: 1,
    joints: ['head', 'pelvis', 'spine_04', 'hand_L', 'hand_R', 'foot_L', 'foot_R'],
};
const WET = /^(eyeshell|eyering|caruncle)_[LR]$/;

export function printOf(a) {
    let h = 0x811c9dc5;
    for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 0x01000193) >>> 0;
    return h >>> 0;
}

const books = new Map();
function book(sex) {
    if (books.has(sex)) return books.get(sex);
    const path = LADDER.slot(sex), b = fileBytes(path), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'HLV1') throw Error(`${path} is no level file`);
    const n = v.getUint32(4, true), man = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), at = 8 + n;
    const list = {};
    for (const [mesh, ls] of Object.entries(man.lists)) {
        list[mesh] = ls.map((q) => {
            if (!q) return null;
            const a = new THREE.BufferAttribute(new Uint16Array(b.slice(at + 2 * q[0], at + 2 * (q[0] + q[1])).buffer), 1);
            a.name = `${mesh} level`;
            return a;
        });
        for (let k = 1; k <= LADDER.at.length; k++) list[mesh][k] ??= list[mesh][k - 1];
    }
    const r = { man, list };
    books.set(sex, r);
    return r;
}

function lipsMeter(mesh, rows, U) {
    const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = mesh.skeleton, R = Int32Array.from(rows.flat()), n = R.length;

    const bones = [], J = new Int32Array(4 * n), W = new Float64Array(4 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) {
        const b = si.getComponent(R[i], c), w = sw.getComponent(R[i], c);
        if (!(w > 0)) continue;
        let k = bones.indexOf(b);
        if (k < 0) k = bones.push(b) - 1;
        J[4 * i + c] = k; W[4 * i + c] = w;
    }
    const m = new THREE.Matrix4(), E = new Float64Array(16 * bones.length), h = new Float64Array(n), head = sk.bones.find((b) => b.name === 'head');
    const up = new THREE.Vector3(), y = new THREE.Vector3(), on = [];
    return () => {
        const P = g.attributes.position, T = g.morphAttributes.position, I = mesh.morphTargetInfluences;
        on.length = 0;
        if (T && I) for (let k = 0; k < T.length; k++) if (I[k] !== 0) on.push(k);
        for (let k = 0; k < bones.length; k++) E.set(m.multiplyMatrices(sk.bones[bones[k]].matrixWorld, sk.boneInverses[bones[k]]).multiply(mesh.bindMatrix).elements, 16 * k);
        up.crossVectors(U.mouthN.value, U.mouthU.value).normalize();
        if (head && up.dot(y.setFromMatrixColumn(head.matrixWorld, 1)) < 0) up.negate();
        const a = up.x, b = up.y, c = up.z;
        for (let i = 0; i < n; i++) {
            const r = R[i];
            let x = P.getX(r), q = P.getY(r), z = P.getZ(r), s = 0;
            for (let k = 0; k < on.length; k++) { const f = I[on[k]], t = T[on[k]]; x += f * t.getX(r); q += f * t.getY(r); z += f * t.getZ(r); }
            for (let k = 4 * i; k < 4 * i + 4; k++) {
                const w = W[k], e = 16 * J[k];
                if (w !== 0) s += w * (a * (E[e] * x + E[e + 4] * q + E[e + 8] * z + E[e + 12]) + b * (E[e + 1] * x + E[e + 5] * q + E[e + 9] * z + E[e + 13]) + c * (E[e + 2] * x + E[e + 6] * q + E[e + 10] * z + E[e + 14]));
            }
            h[i] = s;
        }
        let most = -1;
        for (let k = 0; k < n; k += 4) most = Math.max(most, Math.min(h[k] - h[k + 1], h[k + 2] - h[k + 3]));
        return most;
    };
}

const halls = new WeakMap();

export function hallOf(scene) {
    let all = halls.get(scene);
    if (!all) {
        halls.set(scene, (all = new Set()));
        const before = scene.onBeforeRender;
        scene.onBeforeRender = function (renderer, s, camera, target) {
            before.call(this, renderer, s, camera, target);
            for (const f of all) if (!f(renderer, s, camera)) all.delete(f);
        };
    }
    return all;
}
const enter = (scene, look) => { hallOf(scene).add(look); };

let Switched = null;
function switched(o) {
    const l = o.layers;
    Switched ??= class extends l.constructor { test(layers) { return !this.off && super.test(layers); } };
    if (!(l instanceof Switched)) { Object.setPrototypeOf(l, Switched.prototype); l.off = false; }
    return l;
}

const butOneFace = (list, face, print) => !!face && [face[1], face[2]].some((v) => { const a = list.slice(); a[face[0]] = v; return printOf(a) === print; });
export function installLadder(h, { vscene, sex, U, opts = {}, report = [] }) {
    if (opts.detail === false) return null;
    let B;
    try { B = book(sex); } catch (e) { report.push(`levels: none (${e.message}): she keeps the file's own triangles at every distance`); return null; }
    const st = { level: 0, force: null, size: Infinity, frame: -1, cam: -1, drawn: 0, ajar: true, open: true, wide: true, gap: 1, known: false, by: new WeakMap() };
    const teeth = [], gums = [], lining = [], wet = [], worn = [];
    let lips = null;
    vscene.traverse((o) => {
        if (!o.isMesh || !o.geometry?.index || o.userData?.bestiaryCoat) return;
        const name = o.name.replace(/_(ao_share|mesh)$/, '');
        if (name === 'teeth' || name === 'tongue') teeth.push(switched(o));
        if (name === 'gums') gums.push(switched(o));
        if (name === 'mouth_lining') lining.push(switched(o));
        if (WET.test(name)) wet.push(switched(o));
        const own = o.geometry.index, m = B.man.base[name];
        if (o.userData.levels) return;
        if (!m) return;

        if (o.geometry.attributes.position.count !== m[0] || own.count !== m[1] || (printOf(own.array) !== m[2] && !butOneFace(own.array, o.geometry.userData.nasalFace, m[2]))) {
            if (!o.name.endsWith('_ao_share')) report.push(`levels: ${name} is not the mesh the lists were made from: it keeps its own triangles`);
            return;
        }
        worn.push([o, own, B.list[name]]);
        if (o.name === 'skin_HEAD' && o.isSkinnedMesh && B.man.lips) lips = lipsMeter(o, B.man.lips, U);
    });
    if (!worn.length) return null;
    const joints = LADDER.joints.map((n) => vscene.getObjectByName(n)).filter(Boolean);
    const restTall = (() => { const a = vscene.getObjectByName('head'), b = vscene.getObjectByName('foot_L'), p = new THREE.Vector3(), q = new THREE.Vector3(); return a && b ? 1.14 * (a.getWorldPosition(p).y - b.getWorldPosition(q).y) : 1.7; })();
    const cam = new THREE.Vector3(), at = new THREE.Vector3();

    function sizeIn(camera, by = joints) {
        camera.getWorldPosition(cam);
        const T = (0.001 * (h.identity?.stature_mm || 0) || restTall) * vscene.getWorldScale(at).y;
        if (camera.isOrthographicCamera) return T / Math.max(1e-6, (camera.top - camera.bottom) / (camera.zoom || 1));
        let d = Infinity;
        for (const j of by) d = Math.min(d, at.setFromMatrixPosition(j.matrixWorld).distanceTo(cam));
        return 0.5 * T / (Math.max(0.05, d) * Math.abs(Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5)) / (camera.zoom || 1));
    }
    function levelAt(size, was) {
        const A = LADDER.at;
        let k = 0;
        while (k < A.length && size < A[k]) k++;

        if (was != null && k < was) while (k < was && size < A[k] * (1 + LADDER.play)) k++;
        return k;
    }
    function pick(renderer, scene, camera) {
        const frame = renderer?.info?.frame ?? 0;
        if (scene?.overrideMaterial?.isShadowPassMaterial || !(camera.isPerspectiveCamera || camera.isOrthographicCamera)) return st.level;
        if (st.frame === frame && st.cam === camera.id) return st.level;
        if (st.frame !== frame) { st.frame = frame; st.drawn++; }
        st.cam = camera.id;
        st.size = sizeIn(camera);
        st.level = st.force ?? levelAt(st.size, st.by.get(camera));
        st.by.set(camera, st.level);
        return st.level;
    }
    const hook = (w) => {
        const o = w[0], before = o.onBeforeRender, after = o.onAfterRender, stack = w[3] = [];
        o.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
            const k = pick(renderer, scene, camera), own = w[1], lists = w[2], L = (k === 0 && st.size > FINE.NEAR && geometry.userData.fineEnds?.index) || lists[k];
            stack.push(geometry.index);

            if (L && (geometry.index === own || lists.includes(geometry.index))) geometry.index = L;
            before.call(this, renderer, scene, camera, geometry, material, group);
        };
        o.onAfterRender = function (renderer, scene, camera, geometry, material, group) {
            after.call(this, renderer, scene, camera, geometry, material, group);
            if (stack.length) geometry.index = stack.pop();
        };
    };
    worn.forEach(hook);

    const wear = (o) => { const L = o.userData.levels, lists = [null, ...L.slice(1), L.at(-1)], w = worn.find((q) => q[0] === o); if (w) { w[1] = L[0]; w[2] = lists; } else { const n = [o, L[0], lists]; worn.push(n); hook(n); } };
    const leave = (o) => { const i = worn.findIndex((q) => q[0] === o); if (i >= 0) worn.splice(i, 1); };
    const on = (list, yes) => { for (const l of list) l.off = !yes; };

    function open() {
        if (!st.known) {
            const half = U.mouthOn.value > 0 ? U.mouthAB.value.y : 1;

            st.gap = half > 0.0004 || !lips ? 2 * half : lips();

            st.ajar = st.gap > LADDER.seal_m[st.ajar ? 0 : 1];
            st.open = st.gap > LADDER.part_m[st.open ? 0 : 1];
            st.wide = half > LADDER.wide_m;
            st.known = true;
        }
        return st.open;
    }
    function parts() {
        const early = st.drawn <= LADDER.warm, k = st.level, near = k <= LADDER.liningTo, behind = near && open();
        on(gums, early || (behind && k <= LADDER.gumsTo));
        on(teeth, early || (behind && (k < 2 || (k <= LADDER.teethTo && st.wide))));
        on(lining, early || (near && st.ajar));
        on(wet, early || k <= LADDER.eyesTo);
    }

    function coats(renderer, scene, camera) {
        if (scene.overrideMaterial?.isShadowPassMaterial) return;
        for (const c of [h.coatCtl, ...Object.values(h.faceHair || {})]) {
            if (!c?.lodUpdate || !c.meshes?.length) continue;
            c.lodUpdate(renderer, camera, c.meshes[0]);
            for (const m of c.meshes) for (const o of [m, m.userData.coatPrepass]) {
                if (o) switched(o).off = !(m.geometry.drawRange.count > 0);
            }
        }
    }

    const plates = h._nails ? switched(h._nails.mesh) : null;
    const root = () => { let r = vscene; while (r.parent) r = r.parent; return r; };
    let hall = null;
    function look(renderer, scene, camera) {
        if (root() !== scene) { hall = null; return false; }
        pick(renderer, scene, camera);
        parts();
        if (plates && !scene.overrideMaterial?.isShadowPassMaterial) plates.off = !h._nails.see((by) => sizeIn(camera, by), st.force, st.drawn <= LADDER.warm);
        coats(renderer, scene, camera);
        return true;
    }

    function update() {
        st.frame = -1;
        st.known = false;

        for (const w of worn) if (w[3].length) { w[3].length = 0; w[0].geometry.index = w[1]; }
        const r = root();
        if (r !== hall && r.isScene) { hall = r; enter(r, look); }
        parts();
    }
    const count = () => {
        let n = 0;
        vscene.traverse((o) => {

            if (!o.isMesh || !o.geometry?.index || o.geometry.attributes._rootdata || o.name.endsWith('_ao_share') || !o.layers.mask || o.layers.off || !o.visible) return;
            const w = worn.find((q) => q[0] === o);
            n += ((w && w[2][st.level]) || o.geometry.index).count / 3;
        });
        return n;
    };
    h.setDetail = (v = 'auto') => {
        if (v !== 'auto' && !(Number.isInteger(v) && v >= 0 && v <= LADDER.at.length)) throw new RangeError(`setDetail('auto' | 0 .. ${LADDER.at.length}): ${v}`);
        st.force = v === 'auto' ? null : v;
        st.frame = -1;
        if (st.force != null) st.level = st.force;
        return h;
    };
    Object.defineProperty(h, 'detail', { get: () => st.level, enumerable: true });
    Object.defineProperty(h, 'ladder', { get: () => ({ level: st.level, size: st.size, force: st.force, open: st.open, ajar: st.ajar, gap: st.gap, drawn: st.drawn, triangles: count() }), enumerable: true });
    if (opts.detail != null && opts.detail !== true) h.setDetail(opts.detail);
    return { update, state: st, wear, leave };
}
