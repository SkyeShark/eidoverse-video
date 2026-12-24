import { parseShared, fileBytes } from './gltf_cache.js';
import { due, through, fixed } from './human_slices.js';
import { cleanLegTubes } from './human_drivers.js';

const HC = 'work/bestiary/human_creator', A = `${HC}/clothes/assets`, cut = (kind, lane = kind, sexes = 'FM') => Object.fromEntries([...sexes].map((s) => [s, `${HC}/cl_${lane}/assets/${kind}_${s}.glb`]));
export const CLOTHES = { tee: cut('tee', 'longsleeve'), jeans: cut('jeans'), shirt: cut('shirt'), hoodie: cut('hoodie'), jumper: cut('jumper'), dress: cut('dress', 'dress', 'F'), sneakers: cut('sneakers'), socks: cut('socks', 'sneakers'), boots: cut('boots'),
    longsleeve: cut('longsleeve'), sweatshirt: cut('sweatshirt'), chinos: cut('chinos'), skirt: cut('skirt', 'skirt', 'F'), denimjacket: cut('denimjacket'),
    rainshell: cut('rainshell'), ribtop: cut('ribtop'), courier: cut('courier'), strapboots: cut('strapboots') };
const HERE = ["tee_F", "tee_M", "sneakers_F", "sneakers_M", "socks_F", "socks_M", "jeans_F", "jeans_M"];
for (const [k, by] of Object.entries(CLOTHES)) for (const s of Object.keys(by)) if (!HERE.includes(`${k}_${s}`)) delete by[s];

export const DYES = { tee: 0x3a6ea8, jeans: 0x34486b, shirt: 0xc9d6e6, hoodie: 0x8b8f96, jumper: 0xd8ccb6, dress: 0x7c2f3a, sneakers: 0xe6e2d8, socks: 0xefeeea, boots: 0x5b3a26, longsleeve: 0x2b3a55, sweatshirt: 0x6f7f6a, chinos: 0xb8a583, skirt: 0x3a3f4a, denimjacket: 0x4a628a,
    rainshell: 0x15181b, ribtop: 0x21393f, courier: 0x2e3133, strapboots: 0x201d1b };

export const GLOW = 0x9dffd8;
const lamps = (l) => l.map((g) => g.mesh.material.userData.garment.uniforms.light?.value).filter(Boolean);
export const CLOTH = { knit: `${A}/knit_jersey.png`, tile_m: 0.060 };

export const clothesFor = (sex, kind) => CLOTHES[kind]?.[sex] ?? null;

export function wardrobe(sex, o) {
    const list = Array.isArray(o) ? o : typeof o === 'string' ? [o] : o?.wear ?? (o?.top ? [o.top] : []), cutFor = list.filter((k) => clothesFor(sex, k)); if (!cutFor.length) return null;
    const none = list.filter((k) => !clothesFor(sex, k)); if (none.length) throw new Error(`[Bestiary] human: no '${none[0]}' is cut for ${sex === 'F' ? 'her' : 'him'} (have: ${Object.keys(CLOTHES).filter((k) => CLOTHES[k][sex]).join(', ')})`);
    const dyes = (!Array.isArray(o) && o?.dye) || {}; return [...new Set(list)].map((kind) => ({ kind, path: clothesFor(sex, kind), dye: hex(dyes[kind] ?? (o?.top === kind ? o.shirt : undefined), DYES[kind]) }));
}
const hex = (c, d) => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c ?? d);

export const nothing = (o) => o == null || o === false || o === 'none' || (Array.isArray(o) ? !o.length : typeof o === 'object' && Array.isArray(o.wear) && !o.wear.length);

function listFor(sex, o) {
    if (nothing(o)) return [];
    const list = wardrobe(sex, o); if (!list) throw new Error(`[Bestiary] human: nothing of ${JSON.stringify(o?.wear ?? o?.top ?? o)} is cut for ${sex === 'F' ? 'her' : 'him'} (have: ${Object.keys(CLOTHES).filter((k) => CLOTHES[k][sex]).join(', ')})`);
    return list;
}

const tiles = new Map(), tileOf = (path) => { if (!tiles.has(path)) tiles.set(path, (async () => {
    const T = globalThis.THREE, t = await globalThis.loadImageTexture(fileBytes(path), { flipY: false, wrap: T.RepeatWrapping });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
})().catch((e) => { tiles.delete(path); throw e; })); return tiles.get(path); };

async function fabricOf(name) {
    if (name === 'jersey') return { make: ({ tile, ...o }) => jersey({ loops: tile, ...o }), tile: await tileOf(CLOTH.knit) };
    const m = await import(`./human_cloth_${name}.js`), t = m.TILE; if (typeof m[name] !== 'function') throw new Error(`[Bestiary] human: human_cloth_${name}.js exports no ${name}()`);
    return { make: m[name], tile: !t ? null : t.path ? await tileOf(t.path) : Object.fromEntries(await Promise.all(Object.entries(t).map(async ([k, x]) => [k, await tileOf(x.path)]))) };
}

export async function tilesOf(name = 'jersey') { if (name === 'jersey') return [CLOTH.knit]; const t = (await import(`./human_cloth_${name}.js`)).TILE; return !t ? [] : t.path ? [t.path] : Object.values(t).map((x) => x.path); }

const pages = new Map();
const pageOf = (path, gltf, index) => { if (!pages.has(path)) pages.set(path, (async () => {
    const T = globalThis.THREE, j = gltf.parser.json, bytes = await gltf.parser.getDependency('bufferView', j.images[j.textures[index].source].bufferView), t = await globalThis.loadImageTexture(new Uint8Array(bytes), { flipY: false, wrap: T.ClampToEdgeWrapping });
    t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
})().catch((e) => { pages.delete(path); throw e; })); return pages.get(path); };

export function matte(m, f0 = 0.022, f90 = 0.10) {
    const G = globalThis.THREE, T = G.TSL || G, { vec3, float, mix, positionViewDirection } = G;
    m.setupSpecular = function () { T.ior.assign(float(1.5)); T.specularColor.assign(vec3(f0)); T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness)); T.specularF90.assign(float(f90)); };
    const setup = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => { const rl = args.reflectedLight, was = rl.directSpecular.toVar(); direct(args, b); const s5 = float(1).sub(positionViewDirection.dot(positionViewDirection.add(args.lightDirection).normalize()).clamp(0, 1)).pow(5); rl.directSpecular.assign(was.add(rl.directSpecular.sub(was).mul(s5.mul(f90 - f0).add(f0).div(s5.mul(1 - f0).add(f0))))); };
        return model;
    };
    return m;
}

export function jersey({ page, loops, garment, dye = 0x3a6ea8, name = 'jersey' }) {
    const T = globalThis.THREE, { texture, uv, vec3, vec4, float, mix, step, uniform, normalMap, normalView, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep } = T;
    const signed = Array.isArray(garment.sway);
    const U = { dye: uniform(new T.Color(dye)), knit: uniform(0.6), heather: uniform(1.1), fuzz: uniform(0.08), folds: uniform(1.0), nearer: uniform(0.009), open: uniform(signed ? new T.Vector4(0, 0, 0, 0) : new T.Vector2(0, 0)), thighs: [0, 1, 2, 3].map(() => uniform(new T.Vector4(0, 1, 0, 0))) }, st = uv(), band = step(garment.band_from, st.y);
    const at = st.mul(garment.page_m / CLOTH.tile_m).div(mix(float(1), float(2), band)), k = texture(loops, at), p = texture(page, st), marks = T.attribute('_pit', 'vec4'), lifted = signed ? calm(U, marks) : ((c) => c.x.max(c.y))(marks.xy.mul(U.open).toVarying()), lying = float(1).sub(lifted.mul(0.85)), slip = p.xy.mul(2).sub(1).mul(lying), n = vec3(slip, float(1).sub(slip.dot(slip)).max(0.01).sqrt()), thread = smoothstep(0.55, 0.95, p.a), wear = p.a.mul(2).min(1).mul(float(1).sub(thread)), px = fwidth(at).x.max(fwidth(at).y).mul(1024), near = float(1).sub(smoothstep(1.2, 7.0, px));
    const mat = new T.MeshPhysicalNodeMaterial(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1), slope = k.xy.mul(2).sub(1).mul(U.knit).mul(mix(float(1), float(0.5), band));
    mat.normalNode = normalMap(normalize(vec3(n.xy.mul(U.folds).add(slope.mul(n.z)), n.z)).mul(0.5).add(0.5));
    let c = U.dye.mul(k.a.sub(0.5).mul(U.heather).add(1)).mul(mix(float(1), k.b.mul(0.4).add(0.8), near));
    c = c.mul(wear.mul(0.16).add(1)).add(wear.mul(0.018)); c = mix(c, U.dye.mul(1.25).add(0.02), thread.mul(0.5)); c = c.add(float(1).sub(ndv).pow(3).mul(U.fuzz).mul(U.dye.mul(0.6).add(0.12)));
    mat.colorNode = vec4(c.mul(select(frontFacing, float(1), float(0.8))), 1); mat.roughnessNode = float(0.93); mat.metalnessNode = float(0); mat.aoNode = mix(float(1), p.b, lying); mat.vertexNode = nearer(T, U.nearer); mat.positionNode = overThighs(T, U.thighs); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(marks.w.toVarying().lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U }; return matte(mat);
}

export const calm = (U, marks) => { const a = marks.x, b = marks.y, o = U.open; return a.max(0).mul(o.x).max(a.negate().max(0).mul(o.y)).max(b.max(0).mul(o.z)).max(b.negate().max(0).mul(o.w)).clamp(0, 1).toVarying(); };

function sway(mesh, S) {
    const T = globalThis.THREE, sk = mesh.skeleton, at = (n) => { const i = sk.bones.findIndex((b) => b.name === n); if (i < 0) throw new Error(`[Bestiary] human: a garment is moved by '${n}', which this skeleton has not`); return i; }, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), E = new T.Matrix4(), inf = mesh.morphTargetInfluences;
    const list = Array.isArray(S) ? S : [{ kind: 'way', frame: S.chest, limb: S.arm, ways: S.ways, wide: S.wide, opens: S.opens, first: 0 }], where = (v, bone) => { bone.updateWorldMatrix(true, false); return v.setFromMatrixPosition(bone.matrixWorld); }, U = () => mesh.material.userData.garment.uniforms.open.value;
    const opened = (k, x) => { const o = U(); if (k === 0) o.x = x; else if (k === 1) o.y = x; else if (k === 2 && o.z !== undefined) o.z = x; else if (k === 3 && o.w !== undefined) o.w = x; };
    const steps = list.flatMap((D, d) => ['L', 'R'].map((s, i) => {
        if (D.kind === 'bend') {
            const [A, B, C] = D.joints.map((n) => sk.bones[at(n + s)]), an = D.angles[i], n = an.length - 1, first = D.first + i * n; let was = -1;
            return () => { where(a, A); where(b, B); where(c, C); a.subVectors(b, a); c.sub(b); const x = a.angleTo(c) * 57.29577951; if (Math.abs(x - was) < 0.05) return; was = x; let up = 0;
                for (let k = 1; k <= n; k++) { const lo = an[k - 1], me = an[k], hi = an[k + 1], w = x <= lo ? 0 : x <= me ? (x - lo) / (me - lo) : hi === undefined ? 1 : x >= hi ? 0 : (hi - x) / (hi - me); inf[first + k - 1] = w; up += w * (D.opens?.[k - 1] ?? 0); } opened(2 * d + i, Math.min(1, up)); };
        }
        const W = D.ways[i], n = W.length, near = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / D.wide ** 2), G = inverse(W.map((p) => W.map((q) => near(p, q)))), frame = at(D.frame), up = sk.bones[at(D.limb[0] + s)], low = sk.bones[at(D.limb[1] + s)], first = D.first + i * (n - 1); let was = [9, 9, 9];
        return () => {
            const f = sk.bones[frame]; f.updateWorldMatrix(true, false); const e = E.multiplyMatrices(f.matrixWorld, sk.boneInverses[frame]).elements; where(a, up); where(b, low).sub(a);
            const d3 = [e[0] * b.x + e[1] * b.y + e[2] * b.z, e[4] * b.x + e[5] * b.y + e[6] * b.z, e[8] * b.x + e[9] * b.y + e[10] * b.z], l = Math.hypot(...d3) || 1; for (let q = 0; q < 3; q++) d3[q] /= l;
            if (Math.abs(d3[0] - was[0]) + Math.abs(d3[1] - was[1]) + Math.abs(d3[2] - was[2]) < 1e-4) return; was = d3;
            const v = W.map((q) => near(d3, q)), w = []; let t = 0; for (let k = 0; k < n; k++) { let x = 0; for (let j = 0; j < n; j++) x += v[j] * G[j][k]; w[k] = Math.min(1, Math.max(0, x)); t += w[k]; }
            let o = 0; for (let k = 1; k < n; k++) { inf[first + k - 1] = t > 1 ? w[k] / t : w[k]; o += inf[first + k - 1] * (D.opens?.[k - 1] ?? 0); } opened(2 * d + i, Math.min(1, o));
        };
    }));
    return () => { for (const f of steps) f(); };
}
function inverse(M) {
    const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
    for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i; [A[k], A[p]] = [A[p], A[k]]; const d = A[k][k]; for (let j = 0; j < 2 * n; j++) A[k][j] /= d; for (let i = 0; i < n; i++) if (i !== k) { const f = A[i][k]; if (f) for (let j = 0; j < 2 * n; j++) A[i][j] -= f * A[k][j]; } }
    return A.map((r) => r.slice(n));
}

export function overThighs(T, C) {
    const { Fn, positionLocal, attribute, mix } = T;
    return Fn(() => {
        const p = positionLocal.toVar(), low = attribute('_pit', 'vec4').z;
        for (const [a, b] of [[C[0], C[1]], [C[2], C[3]]]) { const ba = b.xyz.sub(a.xyz), t = p.sub(a.xyz).dot(ba).div(ba.dot(ba).max(1e-6)).clamp(0, 1), v = p.sub(a.xyz.add(ba.mul(t))), d = v.length().max(1e-5); p.addAssign(v.div(d).mul(mix(a.w, b.w, t).sub(d).max(0).mul(low))); }
        return p;
    })();
}

export function overLegs(T, C) {
    const { Fn, positionLocal, attribute, mix } = T;
    return Fn(() => {
        const p = positionLocal.toVar(), low = attribute('_pit', 'vec4').z;
        for (const o of [0, 4]) for (let q = 0; q < 3; q++) { const a = C[o + q], b = C[o + q + 1], ba = b.xyz.sub(a.xyz), t = p.sub(a.xyz).dot(ba).div(ba.dot(ba).max(1e-6)).clamp(0, 1), v = p.sub(a.xyz.add(ba.mul(t))), d = v.length().max(1e-5); p.addAssign(v.div(d).mul(mix(a.w, b.w, t).sub(d).max(0).mul(low))); }
        return p;
    })();
}

export function pushedByThighs(mesh, P) {
    const U = mesh.material.userData.garment.uniforms, C = (U.legs ?? U.thighs ?? []).map((u) => u.value), low = mesh.geometry.attributes._pit, S = U.legs ? [0, 1, 2, 4, 5, 6].map((k) => [C[k], C[k + 1]]) : C.length ? [[C[0], C[1]], [C[2], C[3]]] : [];
    for (let i = 0; i < low.count; i++) { const w = low.getZ(i); if (w > 0) for (const [a, b] of S) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, q = 3 * i, t = Math.min(1, Math.max(0, ((P[q] - a.x) * bx + (P[q + 1] - a.y) * by + (P[q + 2] - a.z) * bz) / Math.max(1e-6, bx * bx + by * by + bz * bz))), x = P[q] - a.x - bx * t, y = P[q + 1] - a.y - by * t, z = P[q + 2] - a.z - bz * t, d = Math.max(1e-5, Math.hypot(x, y, z)), s = Math.max(0, a.w + (b.w - a.w) * t - d) * w / d; P[q] += x * s; P[q + 1] += y * s; P[q + 2] += z * s; } }
    return P;
}

const HEM = [['thigh_', 'calf_', 0.20], ['thigh_', 'calf_', 0.52]], SKIRT = [['thigh_', 'calf_', 0.16], ['thigh_', 'calf_', 0.60], ['calf_', 'foot_', 0.03], ['calf_', 'foot_', 0.45]];
function legsUnder(mesh, body, room = 0.006) {
    const T = globalThis.THREE, G = mesh.material.userData.garment.uniforms, U = G.legs ?? G.thighs; if (!U) return null;
    const ends = G.legs ? SKIRT : HEM, sk = body.skeleton, at = (n) => sk.bones.findIndex((b) => b.name === n), si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, M = new T.Matrix4(), I = new T.Matrix4(), v = new T.Vector3();
    const pts = {}; for (const s of ['L', 'R']) for (const part of new Set(ends.map((e) => e[0]))) { const own = new Set(sk.bones.flatMap((b, i) => (b.name.startsWith(part.slice(0, -1)) && b.name.endsWith('_' + s) ? [i] : []))), l = pts[part + s] = []; for (let i = 0; i < si.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (own.has(si.getComponent(i, c))) w += sw.getComponent(i, c); if (w > 0.55) l.push(i); } }
    const places = ['L', 'R'].flatMap((s, k) => ends.map(([a, b, f], e) => ({ bone: at(a + s), next: at(b + s), f, pts: pts[a + s], u: U[ends.length * k + e], end: new T.Vector4() }))), rest = (i) => M.copy(sk.boneInverses[i]).invert().elements.slice(12, 15);
    const fit = () => { const P = body.geometry.attributes.position; for (const L of places) { const H = rest(L.bone), K = rest(L.next), f = L.f;
        const y = H[1] + (K[1] - H[1]) * f, cx = H[0] + (K[0] - H[0]) * f, cz = H[2] + (K[2] - H[2]) * f, out = Math.sign(H[0]), S = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let n = 0;

        for (const i of L.pts) { if (Math.abs(P.getY(i) - y) > 0.02) continue; const x = P.getX(i) - cx, z = P.getZ(i) - cz; if (x * out < -0.03) continue; const q = x * x + z * z; S[0] += x * x; S[1] += x * z; S[2] += x; S[3] += z * z; S[4] += z; S[5] += q * x; S[6] += q * z; S[7] += q; n++; }
        if (n < 12) { L.end.set(cx, y, cz, 0); continue; }
        const m = [[S[0], S[1], S[2], S[5]], [S[1], S[3], S[4], S[6]], [S[2], S[4], n, S[7]]]; for (let c = 0; c < 3; c++) { const d = m[c][c] || 1e-12; for (let j = c; j < 4; j++) m[c][j] /= d; for (let r = 0; r < 3; r++) if (r !== c) { const g = m[r][c]; for (let j = c; j < 4; j++) m[r][j] -= g * m[c][j]; } }
        const a = m[0][3] / 2, b = m[1][3] / 2, r = Math.sqrt(Math.max(1e-6, m[2][3] + a * a + b * b)); L.end.set(cx + a, y, cz + b, Math.min(0.16, r) + room); } };
    const move = () => { I.copy(mesh.matrixWorld).invert(); for (const L of places) { const b = sk.bones[L.bone]; b.updateWorldMatrix(true, false); M.multiplyMatrices(b.matrixWorld, sk.boneInverses[L.bone]).premultiply(I); v.set(L.end.x, L.end.y, L.end.z).applyMatrix4(M); L.u.value.set(v.x, v.y, v.z, L.end.w); } };
    fit(); return { fit, move, places };
}

export function nearer(T, by) {
    const { cameraProjectionMatrix: P, positionView: v, vec4, float } = T; return P.mul(vec4(v.mul(float(1).sub(by.div(v.length().max(0.2)).mul(float(1).sub(P.element(3).element(3))))), 1));
}

function settle(g, body, room = 0.006) {
    const P = g.r.pos.array, P0 = g.r.pos0, B = body.pos.array, B0 = body.pos0, N = body.nrm.array, N0 = body.nrm0, { K, idx, wid, nw } = g, need = new Float32Array(nw), way = new Float32Array(3 * nw), loose = g.cut.bound.skirt?.loose;
    for (let i = 0; i < g.r.n; i++) for (let k = 0; k < K; k++) {
        const v = 3 * idx[K * i + k]; if (v < 0) break;
        const a = P0[3 * i] - B0[v], b = P0[3 * i + 1] - B0[v + 1], c = P0[3 * i + 2] - B0[v + 2], s0 = a * N0[v] + b * N0[v + 1] + c * N0[v + 2]; if (a * a + b * b + c * c - s0 * s0 > 4e-4) continue;
        const s = (P[3 * i] - B[v]) * N[v] + (P[3 * i + 1] - B[v + 1]) * N[v + 1] + (P[3 * i + 2] - B[v + 2]) * N[v + 2], q = wid[i], d = (Math.min(s0, room) - s) * (loose ? 1 - loose[q] : 1);
        if (d > need[q]) { need[q] = Math.min(d, 0.06); way[3 * q] = N[v]; way[3 * q + 1] = N[v + 1]; way[3 * q + 2] = N[v + 2]; }
    }
    spread(g, need, way);
}

function spread(g, need, way) {
    const { nw, wid, start, nbr } = g, P = g.r.pos.array;

    const { from, list } = g.cut.bound.mates; let D = new Float32Array(3 * nw), E = new Float32Array(3 * nw); for (let q = 0; q < nw; q++) { let m = q; for (let k = from[q]; k < from[q + 1]; k++) if (need[list[k]] > need[m]) m = list[k]; for (let c = 0; c < 3; c++) D[3 * q + c] = way[3 * m + c] * need[m]; }
    for (let it = 0; it < 4; it++) { for (let q = 0; q < nw; q++) { const a = start[q], b = start[q + 1]; let x = 0, y = 0, z = 0; for (let k = a; k < b; k++) { const o = 3 * nbr[k]; x += D[o]; y += D[o + 1]; z += D[o + 2]; } const n = Math.max(1, b - a), own = D[3 * q] ** 2 + D[3 * q + 1] ** 2 + D[3 * q + 2] ** 2, m = (x * x + y * y + z * z) / (n * n), take = m > own; E[3 * q] = take ? x / n : D[3 * q]; E[3 * q + 1] = take ? y / n : D[3 * q + 1]; E[3 * q + 2] = take ? z / n : D[3 * q + 2]; } [D, E] = [E, D]; }
    if (list.length) { const long = (q) => D[3 * q] ** 2 + D[3 * q + 1] ** 2 + D[3 * q + 2] ** 2; for (let q = 0; q < nw; q++) { let m = q, l = long(q); for (let k = from[q]; k < from[q + 1]; k++) { const s = long(list[k]); if (s > l) { l = s; m = list[k]; } } E[3 * q] = D[3 * m]; E[3 * q + 1] = D[3 * m + 1]; E[3 * q + 2] = D[3 * m + 2]; } [D, E] = [E, D]; }
    for (let i = 0; i < g.r.n; i++) { const q = 3 * wid[i]; P[3 * i] += D[q]; P[3 * i + 1] += D[q + 1]; P[3 * i + 2] += D[q + 2]; }
}

const layerOf = (g) => g.cut.own.layer ?? 3, cell = (a, b, c) => ((a + 512) * 1024 + b + 512) * 1024 + c + 512;

function cells(P, C, not = null) { const m = new Map(); for (let i = 0; i < P.length / 3; i++) { if (not?.(i)) continue; const k = cell(Math.floor(P[3 * i] / C), Math.floor(P[3 * i + 1] / C), Math.floor(P[3 * i + 2] / C)), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } return m; }

const GAP = 0.0028;

const airOver = (h) => (layerOf(h) >= 2 ? 0.008 : 0.0045);

const folder = (g) => g.path.slice(0, g.path.lastIndexOf('/')), pair = (sock, shoe) => layerOf(sock) === 0 && layerOf(shoe) === 1 && folder(sock) === folder(shoe);
function over(worn) {
    for (let o = 1; o < worn.length; o++) {
        const g = worn[o], P = g.r.pos.array, need = new Float32Array(g.nw), way = new Float32Array(3 * g.nw); let hit = false;
        for (const h of worn.slice(0, o)) {
            if (layerOf(h) >= layerOf(g) || pair(h, g)) continue; const Q = h.r.pos.array, N = h.r.nrm.array, near = through(nearestOf(g.cut, h.cut)), air = airOver(h);
            for (let i = 0; i < g.r.n; i++) { const v = 3 * near[i]; if (v < 0) continue; const a = P[3 * i] - Q[v], b = P[3 * i + 1] - Q[v + 1], c = P[3 * i + 2] - Q[v + 2], d = a * N[v] + b * N[v + 1] + c * N[v + 2], side = a * a + b * b + c * c - d * d; if (d >= air || d < -0.035 || side > 2.6e-4) continue;
                const q = g.wid[i], k = air - d; if (k > need[q]) { need[q] = k; way[3 * q] = N[v]; way[3 * q + 1] = N[v + 1]; way[3 * q + 2] = N[v + 2]; hit = true; } }
        }
        if (hit) { spread(g, need, way); g.r.pos.needsUpdate = true; g.r.moved = true; g.carrier.apply(true); }
    }
}

function* nearestOf(a, b) {
    a.near ??= new Map(); if (a.near.has(b)) return a.near.get(b);
    const C = 0.035, P = a.pos0, Q = b.pos0, inner = b.bound?.inner, grid = cells(Q, C, inner ? (i) => inner[i] : (i) => b.pit.getW(i) > 0.5), out = new Int32Array(a.n).fill(-1);
    for (let i = 0; i < a.n; i++) { if (!(i & 255) && due()) yield; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], u = Math.floor(x / C), v = Math.floor(y / C), w = Math.floor(z / C); let best = C * C;
        for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let k = -1; k < 2; k++) for (const s of grid.get(cell(u + e, v + f, w + k)) ?? []) { const d = (Q[3 * s] - x) ** 2 + (Q[3 * s + 1] - y) ** 2 + (Q[3 * s + 2] - z) ** 2; if (d < best) { best = d; out[i] = s; } } }
    a.near.set(b, out); return out;
}

const deep = new Map();
function* under(inner, outers) {
    const id = `${inner.path} < ${outers.map((o) => o.path).join()}`; if (!outers.length) return inner.lists; if (deep.has(id)) return deep.get(id);
    const P = inner.pos0, N = inner.nrm0, n = inner.n, C = 0.03, room = (inner.own.layer ?? 3) === 2 ? 0.15 : 0.05, bare = new Uint8Array(n).fill(1);
    for (const { pos0: Q, pit } of outers) { const grid = cells(Q, C, (i) => pit.getW(i) > 0.5);
        for (let i = 0; i < n; i++) { if (!(i & 127) && due()) yield; if (!bare[i]) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], a = Math.floor(x / C), b = Math.floor(y / C), c = Math.floor(z / C);
            for (let e = -2; e < 3 && bare[i]; e++) for (let f = -2; f < 3 && bare[i]; f++) for (let k = -2; k < 3 && bare[i]; k++) for (const q of grid.get(cell(a + e, b + f, c + k)) ?? []) { const u = Q[3 * q] - x, v = Q[3 * q + 1] - y, w = Q[3 * q + 2] - z, d = u * N[3 * i] + v * N[3 * i + 1] + w * N[3 * i + 2]; if (d > -0.035 && d < 0.05 && u * u + v * v + w * w - d * d < (d < -0.006 ? 3.2e-4 : 1.8e-4)) { bare[i] = 0; break; } } } }
    const open = new Map(); for (let i = 0; i < n; i++) if (bare[i]) { const k = cell(Math.floor(P[3 * i] / room), Math.floor(P[3 * i + 1] / room), Math.floor(P[3 * i + 2] / room)), l = open.get(k); if (l) l.push(i); else open.set(k, [i]); }
    const hid = new Uint8Array(n); for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; if (bare[i]) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], a = Math.floor(x / room), b = Math.floor(y / room), c = Math.floor(z / room); let free = false;
        for (let e = -1; e < 2 && !free; e++) for (let f = -1; f < 2 && !free; f++) for (let k = -1; k < 2 && !free; k++) for (const v of open.get(cell(a + e, b + f, c + k)) ?? []) if ((P[3 * v] - x) ** 2 + (P[3 * v + 1] - y) ** 2 + (P[3 * v + 2] - z) ** 2 < room * room) { free = true; break; } hid[i] = free ? 0 : 1; }
    const lists = inner.lists.map((ix) => without(ix, n, (v) => hid[v]));
    deep.set(id, lists); return lists;
}

function without(ix, points, hid) { const S = ix.array, k = []; for (let t = 0; t < S.length; t += 3) if (!(hid(S[t]) && hid(S[t + 1]) && hid(S[t + 2]))) k.push(S[t], S[t + 1], S[t + 2]); if (!k.length) k.push(S[0], S[0], S[0]); return new globalThis.THREE.BufferAttribute(points > 65535 ? Uint32Array.from(k) : Uint16Array.from(k), 1); }

const thinned = new Map(), THIN = new WeakSet();
function covers(body) {
    const all = body.geometry.index.count, points = body.geometry.attributes.position.count, draws = []; let who = '', bits = null, afar = null;
    const thin = (a) => {
        if (!bits || THIN.has(a)) return a;
        const key = `${who} ${a.count}`; if (!thinned.has(key)) { const from = a.count < 0.3 * all ? afar : bits, l = without(a, points, (v) => (from[v >> 3] >> (v & 7)) & 1); THIN.add(l); thinned.set(key, l); }
        return thinned.get(key);
    };

    const hook = (o) => { const before = o.onBeforeRender, after = o.onAfterRender, kept = []; draws.push([o, kept]);
        o.onBeforeRender = function (r, s, c, geometry, m, g) { kept.push(geometry.index); geometry.index = thin(geometry.index); before.call(this, r, s, c, geometry, m, g); };
        o.onAfterRender = function (r, s, c, geometry, m, g) { after.call(this, r, s, c, geometry, m, g); if (kept.length) geometry.index = kept.pop(); }; };
    hook(body);
    return { hook, set(cuts) { const join = (k) => { if (!cuts.length) return null; const u = new Uint8Array(cuts[0][k].length); for (const f of cuts) for (let i = 0; i < u.length; i++) u[i] |= f[k][i]; return u; }; who = cuts.map((c) => c.path).sort().join(); bits = join('bits'); afar = join('far'); return thin(body.geometry.index).count; },

        whole() { for (const [, kept] of draws) if (kept.length) { body.geometry.index = kept[0]; kept.length = 0; } }, forget(o) { const i = draws.findIndex((d) => d[0] === o); if (i > 0) draws.splice(i, 1); } };
}

export function shade(T, by) { const { positionWorld, normalWorldGeometry, frontFacing, select, float } = T; return positionWorld.add(normalWorldGeometry.mul(select(frontFacing, float(by), float(-by)))); }

export const SHADE = [0.002, 0.0015, 0.004, 0.004, 0.005, 0.006];

export const NEARER = [0.0015, 0.003, 0.005, 0.009, 0.013, 0.017];

const cuts = new Map(); let ID = null;
const cutOf = (kind, path, body) => { const key = `${path} ${body.skeleton.bones.length}`; if (!cuts.has(key)) { const c = cutFrom(kind, path, body); cuts.set(key, c); c.catch(() => cuts.delete(key)); } return cuts.get(key); };
async function cutFrom(kind, path, body) {
    ID ??= await import('./human_identity.js');
    const T = globalThis.THREE, gltf = await parseShared(Deno.readFileSync(path)), own = gltf.parser.json.extras?.bestiary?.garment; let src = null;
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh && o.name.startsWith('garment_')) src = o; }); if (!own || !src) throw new Error(`[Bestiary] human: ${path} holds no garment`);
    const by = new Map(body.skeleton.bones.map((b, i) => [b.name, i])), ids = src.skeleton.bones.map((b) => by.get(b.name)), lost = src.skeleton.bones.filter((_, i) => ids[i] === undefined).map((b) => b.name); if (lost.length) throw new Error(`[Bestiary] human: '${kind}' hangs on joints this skeleton has not: ${lost.join(', ')}`);
    if (own.hides.points !== body.geometry.attributes.position.count) throw new Error(`[Bestiary] human: '${kind}' was made for a body of ${own.hides.points} points, not ${body.geometry.attributes.position.count}`);
    const g = src.geometry, A = g.attributes, n = A.position.count, si = A.skinIndex, at = new Uint16Array(4 * n), list = (a) => Float32Array.from({ length: 3 * n }, (_, i) => a.getComponent((i / 3) | 0, i % 3)), get = (i) => gltf.parser.getDependency('accessor', i);
    for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) at[4 * i + q] = ids[si.getComponent(i, q)];
    const [bits, far, ...levels] = await Promise.all([own.hides.bits, own.hides.far, ...own.levels].map(get)), skinIndex = new T.Uint16BufferAttribute(at, 4);
    const c = { kind, path, own, n, pos0: list(A.position), nrm0: list(A.normal), uv: A.uv, pit: A._pit, skinIndex, skinWeight: A.skinWeight, lists: [g.index, ...levels.slice(1)], morph: { ...g.morphAttributes }, bits: bits.array, far: far.array, page: await pageOf(path, gltf, own.page), fabric: await fabricOf(own.fabric ?? 'jersey'), near: null, bound: null, skirt: false };

    { const m = c.fabric.make({ page: c.page, tile: c.fabric.tile, garment: own, dye: 0, name: 'a look', kit: { matte, nearer, overThighs, overLegs, calm } }); c.skirt = !!(own.skirt || m.userData.garment?.uniforms?.legs); m.dispose(); }

    { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(c.pos0, 3)); geo.setAttribute('skinIndex', skinIndex); geo.setAttribute('skinWeight', c.skinWeight); geo.setIndex(g.index); const m = new T.SkinnedMesh(geo); m.name = `garment_${kind}`; m.bind(body.skeleton, body.bindMatrix); cleanLegTubes({ scene: m }); }
    return c;
}

const ROW = 0.025, DIRS = 24, rings = new WeakMap(), dirOf = (x, z) => (Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * DIRS;
function* ringsOf(b, SB) {
    const base = fixed(b.pos0); if (rings.has(base)) return rings.get(base);
    const P = base, rows = Math.ceil(1.3 / ROW), mid = new Float64Array(rows), by = Array.from({ length: rows }, () => []), from = new Int32Array(rows * DIRS + 1), idx = [], w = [], wide = new Float64Array(rows);
    for (let v = 0; v < b.n; v++) if (SB[5 * v] + SB[5 * v + 1] + SB[5 * v + 2] > 0.5) { const r = Math.round(P[3 * v + 1] / ROW); if (r >= 0 && r < rows) by[r].push(v); }
    for (let r = 0; r < rows; r++) { let s = 0; for (const v of by[r]) s += P[3 * v + 2]; mid[r] = by[r].length ? s / by[r].length : r ? mid[r - 1] : 0; }
    for (let r = 0; r < rows; r++) { if (due(2)) yield;
        const near = []; for (let q = Math.max(0, r - 3); q <= Math.min(rows - 1, r + 3); q++) for (const v of by[q]) near.push([v, dirOf(P[3 * v], P[3 * v + 2] - mid[r]), Math.hypot(P[3 * v], P[3 * v + 2] - mid[r]), Math.exp(-(((P[3 * v + 1] - r * ROW) / 0.03) ** 2))]);
        for (let a = 0; a < DIRS; a++) { const turn = (d) => { const x = Math.abs(d - a); return Math.min(x, DIRS - x) * 360 / DIRS; }; let far = 1e-6; for (const [, d, l] of near) if (turn(d) < 12) far = Math.max(far, l);
            for (const [v, d, l, h] of near) { const k = h * Math.exp(-((turn(d) / 25) ** 2)) * Math.min(1, l / far) ** 6; if (k > 0.02) { idx.push(v); w.push(k); } }
            const c = r * DIRS + a; from[c + 1] = idx.length; let s = 0; for (let k = from[c]; k < idx.length; k++) s += w[k]; for (let k = from[c]; k < idx.length; k++) w[k] /= s; wide[r] += far / DIRS; }
    }

    let low = 9; for (let v = 0; v < b.n; v++) if (SB[5 * v] > 0.5 && P[3 * v + 1] < low) low = P[3 * v + 1]; let hip = Math.round(low / ROW); for (let r = hip; r <= Math.round((low + 0.16) / ROW); r++) if (wide[r] > wide[hip]) hip = r;
    const out = { rows, mid, from, idx: Int32Array.from(idx), w: Float32Array.from(w), hip }; rings.set(base, out); return out;
}

function movesOf(R, b) {
    const B = b.pos.array, B0 = b.pos0, X = new Float64Array(R.rows * DIRS), Z = new Float64Array(R.rows * DIRS), Y = new Float64Array(R.rows); let any = false;
    for (let r = 0; r < R.rows; r++) { let n = 0; for (let a = 0; a < DIRS; a++) { const c = r * DIRS + a; let x = 0, y = 0, z = 0; for (let k = R.from[c]; k < R.from[c + 1]; k++) { const v = 3 * R.idx[k], w = R.w[k]; x += w * (B[v] - B0[v]); y += w * (B[v + 1] - B0[v + 1]); z += w * (B[v + 2] - B0[v + 2]); } X[c] = x; Z[c] = z; if (R.from[c + 1] > R.from[c]) { Y[r] += y; n++; } } if (n) { Y[r] /= n; any = true; } else if (r) Y[r] = Y[r - 1]; }
    return any ? { X, Y, Z } : null;
}

function hang(g, b, D) {
    const { at, loose, R } = g.cut.bound.skirt, M = movesOf(R, b); if (!M) return;
    const row = (L, r, a) => { const i = Math.floor(a) % DIRS, f = a - Math.floor(a), c = r * DIRS; return L[c + i] * (1 - f) + L[c + (i + 1) % DIRS] * f; };
    for (let q = 0; q < g.nw; q++) { const s = loose[q]; if (!(s > 0)) continue;
        const y = at[2 * q] / ROW, a = at[2 * q + 1], r = Math.min(R.rows - 2, Math.max(0, Math.floor(y))), f = Math.min(1, Math.max(0, y - r)), down = Math.min(1, Math.max(0, (R.hip * ROW - at[2 * q]) / 0.15)), m = 0.65 * down * down * (3 - 2 * down);
        const x = (row(M.X, r, a) * (1 - f) + row(M.X, r + 1, a) * f) * (1 - m) + row(M.X, R.hip, a) * m, z = (row(M.Z, r, a) * (1 - f) + row(M.Z, r + 1, a) * f) * (1 - m) + row(M.Z, R.hip, a) * m, h = M.Y[r] * (1 - f) + M.Y[r + 1] * f, o = 3 * q;
        D[o] += (x - D[o]) * s; D[o + 1] += (h - D[o + 1]) * s; D[o + 2] += (z - D[o + 2]) * s; }
}

function* boundTo(cut, b) {
    const base = fixed(b.pos0); if (cut.bound?.base === base) return cut.bound;
    const bones = b.mesh.skeleton.bones, no = new Map(bones.map((x, i) => [x, i])), limb = new Int8Array(bones.length), P = b.pos0, nb = b.n, G = cut.pos0, n = cut.n;

    for (const [root, id] of [['thigh_L', 1], ['thigh_R', 2], ['clavicle_L', 3], ['clavicle_R', 4]]) bones.find((x) => x.name === root)?.traverse((o) => { if (no.has(o)) limb[no.get(o)] = id; });
    const shares = (si, sw, m) => { const S = new Float32Array(5 * m); for (let i = 0; i < m; i++) { let tot = 0; for (let c = 0; c < 4; c++) tot += sw.getComponent(i, c); for (let c = 0; c < 4; c++) S[5 * i + limb[si.getComponent(i, c)]] += sw.getComponent(i, c) / (tot || 1); } return S; };
    const SB = shares(b.mesh.geometry.attributes.skinIndex, b.mesh.geometry.attributes.skinWeight, nb), SG = shares(cut.skinIndex, cut.skinWeight, n); if (due(2)) yield;
    const C = 0.03, grid = cells(P, C), K = 8, idx = new Int32Array(K * n).fill(-1), wt = new Float32Array(K * n); let far = 0;
    for (let i = 0; i < n; i++) {
        if (!(i & 63) && due()) yield;
        const x = G[3 * i], y = G[3 * i + 1], z = G[3 * i + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C), cand = []; let got = false;
        for (let ring = 0; ring <= 6 && !(got && ring > 2); ring++) for (let a = -ring; a <= ring; a++) for (let e = -ring; e <= ring; e++) for (let c = -ring; c <= ring; c++) {
            if (Math.max(Math.abs(a), Math.abs(e), Math.abs(c)) !== ring) continue;
            for (const v of grid.get(cell(cx + a, cy + e, cz + c)) ?? []) { let aff = 0; for (let q = 0; q < 5; q++) aff += Math.min(SG[5 * i + q], SB[5 * v + q]); if (aff < 0.05) continue; cand.push([aff * aff / ((P[3 * v] - x) ** 2 + (P[3 * v + 1] - y) ** 2 + (P[3 * v + 2] - z) ** 2 + 2.5e-5), v]); got = true; }
        }
        if (!cand.length) { far++; continue; }
        cand.sort((p, q) => q[0] - p[0]); let tot = 0; for (let k = 0; k < K && k < cand.length; k++) tot += cand[k][0]; for (let k = 0; k < K && k < cand.length; k++) { idx[K * i + k] = cand[k][1]; wt[K * i + k] = cand[k][0] / tot; }
    }

    if (due(4)) yield; const w = ID.weldIds(G, n, 1e6), F = cut.lists[0].array, seen = new Set(), deg = new Int32Array(w.nw + 1), E = [];
    for (let t = 0; t < F.length; t += 3) for (let e = 0; e < 3; e++) { let a = w.wid[F[t + e]], c = w.wid[F[t + (e + 1) % 3]]; if (a === c) continue; if (a > c) [a, c] = [c, a]; const k = a * w.nw + c; if (!seen.has(k)) { seen.add(k); E.push(a, c); deg[a + 1]++; deg[c + 1]++; } }
    for (let i = 0; i < w.nw; i++) deg[i + 1] += deg[i];
    const nbr = new Int32Array(E.length), fill = Int32Array.from(deg.subarray(0, w.nw)), cnt = new Float64Array(w.nw); for (let k = 0; k < E.length; k += 2) { nbr[fill[E[k]]++] = E[k + 1]; nbr[fill[E[k + 1]]++] = E[k]; } for (let i = 0; i < n; i++) cnt[w.wid[i]] += 1;

    let skirt = null; if (cut.skirt) { if (due(3)) yield; const R = yield* ringsOf(b, SB), loose = new Float32Array(w.nw), at = new Float32Array(2 * w.nw); for (let i = 0; i < n; i++) { const q = w.wid[i], y = G[3 * i + 1], s = cut.pit.getZ(i); loose[q] = Math.max(loose[q], idx[K * i] < 0 ? 1 : s * s * (3 - 2 * s)); at[2 * q] = y; at[2 * q + 1] = dirOf(G[3 * i], G[3 * i + 2] - R.mid[Math.min(R.rows - 1, Math.max(0, Math.round(y / ROW)))]); } skirt = { R, loose, at }; }

    if (due(3)) yield; const THICK = 0.007, at = new Float32Array(3 * w.nw), look = new Float32Array(3 * w.nw), piece = Int32Array.from({ length: w.nw }, (_, i) => i), root = (i) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; }, N = cut.nrm0, S = b.nrm0, inner = new Uint8Array(n), mate = [], from = new Int32Array(w.nw + 1);
    for (let i = 0; i < n; i++) { const q = w.wid[i], v = 3 * idx[K * i]; for (let c = 0; c < 3; c++) { at[3 * q + c] = G[3 * i + c]; look[3 * q + c] += N[3 * i + c]; } if (cut.pit.getW(i) > 0.5 || (v >= 0 && S && N[3 * i] * S[v] + N[3 * i + 1] * S[v + 1] + N[3 * i + 2] * S[v + 2] < -0.3)) inner[i] = 1; }
    for (let k = 0; k < E.length; k += 2) { const a = root(E[k]), c = root(E[k + 1]); if (a !== c) piece[a] = c; }
    const near = cells(at, THICK); for (let q = 0; q < w.nw; q++) { if (!(q & 127) && due()) yield; const x = at[3 * q], y = at[3 * q + 1], z = at[3 * q + 2], u = Math.floor(x / THICK), v = Math.floor(y / THICK), s = Math.floor(z / THICK), own = root(q);
        for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let k = -1; k < 2; k++) for (const m of near.get(cell(u + e, v + f, s + k)) ?? []) if (m !== q && (at[3 * m] - x) ** 2 + (at[3 * m + 1] - y) ** 2 + (at[3 * m + 2] - z) ** 2 < THICK * THICK && (root(m) !== own || look[3 * m] * look[3 * q] + look[3 * m + 1] * look[3 * q + 1] + look[3 * m + 2] * look[3 * q + 2] < 0)) mate.push(m);
        from[q + 1] = mate.length; }
    return (cut.bound = { base, K, idx, wt, far, wid: w.wid, nw: w.nw, start: deg, nbr, cnt, skirt, inner, mates: { from, list: Int32Array.from(mate) } });
}

function made(cut, dye, body) {
    const T = globalThis.THREE, { kind, own } = cut, geo = new T.BufferGeometry(), pos = new T.BufferAttribute(cut.pos0.slice(), 3), nrm = new T.BufferAttribute(cut.nrm0.slice(), 3), layer = own.layer ?? 3;
    for (const [k, a] of [['position', pos], ['normal', nrm], ['uv', cut.uv], ['_pit', cut.pit], ['skinIndex', cut.skinIndex], ['skinWeight', cut.skinWeight]]) geo.setAttribute(k, a); geo.setIndex(cut.lists[0]); geo.morphAttributes = { ...cut.morph }; geo.morphTargetsRelative = true;
    const mat = cut.fabric.make({ page: cut.page, tile: cut.fabric.tile, garment: own, dye, name: `cloth_${kind}`, kit: { matte, nearer, overThighs, overLegs, calm } }), mesh = new T.SkinnedMesh(geo, mat), U = mat.userData.garment.uniforms;
    mesh.name = `garment_${kind}`; mesh.userData.sewn = true; mesh.userData.layer = layer; mesh.userData.levels = cut.lists; mesh.bind(body.skeleton, body.bindMatrix); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; if (U.nearer) U.nearer.value = NEARER[layer] ?? 0.009;
    mat.receivedShadowPositionNode ??= shade(T, SHADE[layer] ?? 0.004);
    if (own.sway) { mesh.morphTargetInfluences = new Array(geo.morphAttributes.position.length).fill(0); mesh.userData.sway = sway(mesh, own.sway); }
    const legs = legsUnder(mesh, body); if (legs) mesh.userData.thighs = legs;
    const { K, idx, wt, far, wid, nw, start, nbr, cnt } = cut.bound, r = { mesh, geo, n: cut.n, pos, pos0: cut.pos0, nrm, nrm0: cut.nrm0, tan: null, tan0: null, moved: false };

    return { kind, path: cut.path, cut, mesh, r, K, idx, wt, far, wid, nw, start, nbr, cnt, carrier: through(ID.carrierOf([{ r: { ...r, geo: { index: cut.lists[0] } }, wid }], nw)) };
}

const SMOOTH = 8, LAMBDA = 0.6; let D = new Float64Array(0), E = D;

function place(g, b) {
    const { r, K, idx, wt, wid, nw, start, nbr, cnt } = g, P = r.pos.array, P0 = r.pos0, B = b.pos.array, B0 = b.pos0;
    P.set(P0);
    if (b.moved) {
        const { from, list } = g.cut.bound.mates;
        if (D.length < 3 * nw) { D = new Float64Array(3 * nw); E = new Float64Array(3 * nw); } D.fill(0, 0, 3 * nw);
        for (let i = 0; i < r.n; i++) { let x = 0, y = 0, z = 0; for (let k = K * i; k < K * i + K; k++) { const v = idx[k]; if (v < 0) break; const w = wt[k], o = 3 * v; x += w * (B[o] - B0[o]); y += w * (B[o + 1] - B0[o + 1]); z += w * (B[o + 2] - B0[o + 2]); } const q = 3 * wid[i]; D[q] += x; D[q + 1] += y; D[q + 2] += z; }
        for (let q = 0; q < nw; q++) { const c = cnt[q] || 1; D[3 * q] /= c; D[3 * q + 1] /= c; D[3 * q + 2] /= c; }
        if (g.cut.bound.skirt) hang(g, b, D);
        for (let it = 0; it < SMOOTH; it++) {
            for (let q = 0; q < nw; q++) { const a = start[q], e = start[q + 1], o = 3 * q; if (e === a) { E[o] = D[o]; E[o + 1] = D[o + 1]; E[o + 2] = D[o + 2]; continue; } let x = 0, y = 0, z = 0; for (let k = a; k < e; k++) { const s = 3 * nbr[k]; x += D[s]; y += D[s + 1]; z += D[s + 2]; } const m = LAMBDA / (e - a), keep = 1 - LAMBDA; E[o] = keep * D[o] + m * x; E[o + 1] = keep * D[o + 1] + m * y; E[o + 2] = keep * D[o + 2] + m * z; }
            [D, E] = [E, D];

            if (list.length) { for (let q = 0; q < nw; q++) { const a = from[q], e = from[q + 1], o = 3 * q, m = e > a ? 0.5 / (e - a) : 0; let x = 0, y = 0, z = 0; for (let k = a; k < e; k++) { const s = 3 * list[k]; x += D[s]; y += D[s + 1]; z += D[s + 2]; } const keep = m ? 0.5 : 1; E[o] = keep * D[o] + m * x; E[o + 1] = keep * D[o + 1] + m * y; E[o + 2] = keep * D[o + 2] + m * z; } [D, E] = [E, D]; }
        }
        for (let i = 0; i < r.n; i++) { const q = 3 * wid[i]; P[3 * i] = P0[3 * i] + D[q]; P[3 * i + 1] = P0[3 * i + 1] + D[q + 1]; P[3 * i + 2] = P0[3 * i + 2] + D[q + 2]; }
        settle(g, b);
    }
    r.pos.needsUpdate = true; r.moved = b.moved; g.carrier.apply(b.moved); r.geo.boundingBox = r.geo.boundingSphere = null;
}

export function closet({ h, sex, body, names, ladder = () => null, asBuilt = (f) => f(), hair = null }) {
    const skin = covers(body), S = { on: [], coming: [], lift: 0 }; for (const o of body.parent.children) if (o !== body && o.isMesh && o.geometry === body.geometry) skin.hook(o);
    let asked = 0, gone = false, rest = null, laid = null;

    const record = () => h._identity?.recOf('skin_BODY') ?? (rest ??= (({ position: pos, normal: nrm }) => ({ mesh: body, n: pos.count, pos, nrm, pos0: pos.array.slice(), nrm0: nrm.array.slice(), moved: false }))(body.geometry.attributes));

    const lay = () => { const b = record(); for (const g of S.on) { place(g, b); g.mesh.userData.thighs?.fit(); } over(S.on); laid = Float32Array.from(b.pos.array); hair?.wear(S.on); };

    const follow = () => { if (!S.on.length) return; const B = record().pos.array; if (laid?.length === B.length) { let i = 0; while (i < B.length && B[i] === laid[i]) i++; if (i === B.length) return; } lay(); };
    const free = (g) => { g.mesh.removeFromParent(); g.mesh.geometry.dispose(); g.mesh.material.dispose(); };
    let glow = GLOW; const shine = (o) => { if (o && typeof o === 'object' && o.glow !== undefined) glow = o.glow ? hex(o.glow) : 0; for (const c of lamps([...S.on, ...S.coming])) c.set(glow); };
    const wears = () => (S.on.length ? { wear: S.on.map((g) => g.kind), dye: Object.fromEntries(S.on.map((g) => [g.kind, g.mesh.material.userData.garment.uniforms.dye.value.getHex()])), ...(lamps(S.on).length ? { glow } : {}) } : null);
    const said = new Map();
    const dye = (o) => { for (const [k, c] of Object.entries(o || {})) if (c != null) said.set(k, [asked, hex(c)]); for (const g of [...S.on, ...S.coming]) if (o?.[g.kind] != null) g.mesh.material.userData.garment.uniforms.dye.value.set(hex(o[g.kind])); shine(o); return wears(); };

    const barefoot = () => { const l = S.on.map((g) => [g.mesh, g.mesh.parent]); for (const [m] of l) m.removeFromParent(); return () => { for (const [m, p] of l) if (!m.parent) p?.add(m); }; };

    const update = () => { skin.whole(); for (const g of S.on) { g.mesh.userData.sway?.(); g.mesh.userData.thighs?.move(); } };
    function* steps(o, { ready = null, seen = null } = {}) {
        const list = listFor(sex, o), me = ++asked, next = [], fresh = [], late = () => gone || me !== asked; let there = false;
        try {

        for (const w of list) {
            const old = S.on.find((g) => g.path === w.path); if (old) { next.push([old, w.dye]); continue; }
            const cut = yield cutOf(w.kind, w.path, body); if (due(3)) yield; yield* asBuilt(() => boundTo(cut, record())); if (due(8)) yield; if (late()) return false;
            const g = made(cut, w.dye, body); next.push([g, w.dye]); fresh.push(g);
        }
        next.sort((a, b) => layerOf(a[0]) - layerOf(b[0])); const lists = [];
        for (const [g] of next) { const outers = next.map((x) => x[0]).filter((x) => layerOf(x) > layerOf(g)).map((x) => x.cut); for (const c of outers) yield* nearestOf(c, g.cut); lists.push(yield* under(g.cut, outers)); if (due(2)) yield; }
        if (hair) yield* hair.ready(next.map((x) => x[0]));
        if (late()) return false;
        if (ready && fresh.length) {
            for (const g of fresh) body.parent.add(g.mesh); S.coming = fresh;
            if ((yield Promise.resolve(ready(fresh.map((g) => g.mesh), h))) === false || late()) return false;
        }

        const off = S.on.filter((g) => !next.some((x) => x[0] === g)), tint = ([g, colour]) => { const s = said.get(g.kind); g.mesh.material.userData.garment.uniforms.dye.value.set(s?.[0] === me ? s[1] : colour); };
        if (!off.length && !fresh.length) { there = true; next.forEach(tint); shine(o); seen?.([], []); return wears() ?? {}; }
        S.on = next.map((x) => x[0]); S.coming = []; there = true;
        for (const g of fresh) if (!g.mesh.parent) body.parent.add(g.mesh);
        shine(o);
        next.forEach(([g, colour], i) => { g.mesh.geometry.setIndex(lists[i][0]); g.mesh.userData.levels = lists[i]; tint([g, colour]); names[g.kind] = g.mesh.material; ladder()?.wear(g.mesh); });
        S.lift = Math.max(0, ...S.on.map((g) => g.cut.own.lift ?? 0)); const drawn = skin.set(S.on.map((g) => g.cut));
        asBuilt(lay); update(); hair?.again();
        for (const g of off) { ladder()?.leave(g.mesh); if (names[g.kind] === g.mesh.material) delete names[g.kind]; }
        seen?.(fresh.map((g) => g.mesh), off.map((g) => g.mesh));
        for (const g of off) free(g);
        S.say = S.on.map((g, i) => { const now = lists[i][0].count / 3, was = g.cut.lists[0].count / 3; return `'${g.kind}' on ${now} triangles${now < was ? ` (${was - now} lie under what is worn over it)` : ''} (lighter: ${lists[i].slice(1).map((a) => a.count / 3).join(', ')})`; }).concat(S.on.length ? [`${(body.geometry.index.count - drawn) / 3} of the skin's triangles lie under it and are not drawn`] : []).join('; ');
        return wears() ?? {};
        } finally { if (!there) { for (const g of fresh) free(g); S.coming = []; } }
    }
    return { steps, dye, wears, update, follow, barefoot, covers: skin.hook, uncovers: skin.forget, kit: { nearer, overThighs, overLegs, shade: (T, o) => shade(T, SHADE[o.userData.layer] ?? 0.004) }, get lift() { return S.lift; }, get say() { return S.say ?? ''; }, get meshes() { return S.on.map((g) => g.mesh); }, get coming() { return S.coming.map((g) => g.mesh); }, dispose() { gone = true; asked++; } };
}
