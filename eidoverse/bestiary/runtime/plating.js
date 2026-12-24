// plating.js: A SET OF MOULDED PLATES WORN BY ANY CREATURE. The plates' glb names the joints they ride; here they are bound to the wearer's own bones of the same names, so whatever moves the
// animal moves its plates. One skinned mesh, one material, one draw call; its two lighter levels are lists of triangles on the same points (body_lod.js).
// A plate is rigid and RESTS on the body (plate_rest.js): it goes along with its joints, sits down on the skin under it and on the plates below, and nothing ever comes through it. The shares written on the points
// (joints of the wearer, one share for a whole plate) are for loaders that do not know this: opts.rest = false shows them.
//
//     import { wearPlating } from './plating.js';
//     const p = await wearPlating(creature, { path: '.../plating.glb', look: { shell: 0x2c3138, accent: 0xc04010, glow: [0, .5, 1], glowI: 0 } });
//     p.look({ shell: 0xffffff });  p.level(1);  p.levels.drawn;  p.remove();
//
// The look: the shells' paint times `shell`, what a hand may move times `accent` (the masks page: R, G); the drawn wear and the metals stay as they are.
import { cyborgMaterial } from './bestiary.js';
import { bodyLevels } from './body_lod.js';
import { plateRest } from './plate_rest.js';

const THREE = globalThis.THREE;

// the plates as one skeleton of their own: a bone a plate, set by the resting sums whenever the renderer asks (once a frame, after the wearer has moved)
function restSkeleton(mesh, bones, inv, records, unit = 1) {                              // unit: how much larger than a wolf's or a person's the hardware is (an elephant's plates are drawn in their own, larger millimetres)
    const mm = 1000 / unit, R = plateRest(records), n = bones.length, A = new Float64Array(n * 12), m = new THREE.Matrix4();
    const own = Array.from({ length: R.count }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    const s = new THREE.Skeleton(own, own.map(() => new THREE.Matrix4()));
    const idx = new Uint16Array(mesh.geometry.attributes.position.count * 4), w = new Float32Array(idx.length);
    for (let k = 0; k < R.count; k++) { const [a, c] = R.span(k); for (let i = a; i < a + c; i++) { idx[i * 4] = k; w[i * 4] = 1; } }
    mesh.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    mesh.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
    const base = s.update;
    s.update = function () {
        let k = 1;
        for (let j = 0; j < n; j++) {
            const e = m.multiplyMatrices(bones[j].matrixWorld, inv[j]).elements, o = j * 12;
            if (j === 0) k = Math.cbrt(Math.abs(m.determinant())) || 1;                      // (a creature may be shown larger or smaller than its file: the sums run in the file's own millimetres)
            for (let r = 0; r < 3; r++) {
                A[o + r * 4] = e[r] / k; A[o + r * 4 + 1] = e[4 + r] / k; A[o + r * 4 + 2] = e[8 + r] / k; A[o + r * 4 + 3] = e[12 + r] / k * mm;
            }
        }
        const M = R.solve(A);
        for (let i = 0; i < R.count; i++) {
            const o = i * 12;
            own[i].matrixWorld.set(M[o] * k, M[o + 1] * k, M[o + 2] * k, M[o + 3] * k / mm, M[o + 4] * k, M[o + 5] * k, M[o + 6] * k, M[o + 7] * k / mm, M[o + 8] * k, M[o + 9] * k, M[o + 10] * k, M[o + 11] * k / mm, 0, 0, 0, 1);
        }
        base.call(this);
    };
    s.rest = R;
    return s;
}

export async function wearPlating(api, opts = {}) {
    const bytes = opts.bytes || Deno.readFileSync(opts.path);
    const gltf = await new globalThis.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    const bones = api.bones instanceof Map ? api.bones : new Map(Object.entries(api.bones || {}));
    const group = opts.group || api.group || api.vrm?.scene;
    const U = { t: THREE.uniform(0.0), cybTint: THREE.uniform(new THREE.Color(1, 1, 1)), cybAccent: THREE.uniform(new THREE.Color(1, 1, 1)), cybGlow: THREE.uniform(new THREE.Color(0, 0.5, 1)),
        cybGlowI: THREE.uniform(0.0), cybRate: THREE.uniform(1.0), cybPulse: THREE.uniform(0.0) };
    const meshes = [];
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
    const lost = [];
    for (const m of meshes) {
        const nb = m.skeleton.bones.map((b) => {
            const o = bones.get(b.name);
            if (!o) lost.push(b.name);
            return o;
        });
        if (lost.length) throw new Error(`[plating] the wearer has no ${[...new Set(lost)].join(', ')}: these plates were laid out for another body`);
        const inv = m.skeleton.boneInverses.map((b) => b.clone());
        m.removeFromParent();
        const rec = gltf.userData?.bestiary?.rest;
        m.bind(rec?.length && opts.rest !== false ? restSkeleton(m, nb, inv, rec, gltf.userData?.bestiary?.unit) : new THREE.Skeleton(nb, inv), new THREE.Matrix4());
        if (opts.path) m.material.userData.file ??= opts.path;      // (which file brought this page: cyborg_styles.js finds its mask by it)
        m.material = cyborgMaterial(m.material, U);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.userData.cyborgPart = 'plating';
        group.add(m);
    }
    const holder = { traverse: (f) => meshes.forEach((m) => f(m)) };
    const levels = await bodyLevels(gltf, holder, opts.lod || {});
    const set = (c, v) => { if (Array.isArray(v)) c.setRGB(v[0], v[1], v[2]); else c.set(v); };
    const out = {
        meshes, levels, uniforms: U, manifest: gltf.userData?.bestiary || null,
        look(l = {}) {
            if (l.shell != null) set(U.cybTint.value, l.shell);
            if (l.accent != null) set(U.cybAccent.value, l.accent);
            if (l.glow != null) set(U.cybGlow.value, l.glow);
            if (l.glowI != null) U.cybGlowI.value = l.glowI;
        },
        level(l) { levels?.force(l); },
        style: async (s) => (await import('./cyborg_styles.js')).styleCyborg({ group: holder }, s, { mask: opts.mask }),      // another look for the whole set (cyborg_styles.js)
        remove() { for (const m of meshes) m.removeFromParent(); },
    };
    out.look(opts.look);
    if (opts.style != null) await out.style(opts.style);
    return out;
}
