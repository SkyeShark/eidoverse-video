import { parseShared, fileBytes } from './gltf_cache.js';
import { due, through, fixed } from './human_slices.js';
import { clothOf, cutIn, inCloth, bare, put, rack, recolour, saidOf, wornCloth } from './human_cloth_woven.js';
import { cleanLegTubes } from './human_drivers.js';
import { shapesKeepHistory } from './arm_drivers.js';
import { planFor, layering, hemsKnow, asFiled, jointsOf, fleshOf, waistIn, overWaist, openNow, sunkNow, overShoes, afterJoints, offThighs, pushedByLap, layDown, pushedByRings, hemsOver, tailOf } from './human_layers.js';
import { swingOf, sharesOf } from './human_swing.js';

const HC = 'work/bestiary/human_creator', A = `${HC}/clothes/assets`, cut = (kind, lane = kind, sexes = 'FM') => Object.fromEntries([...sexes].map((s) => [s, `${HC}/cl_${lane}/assets/${kind}_${s}.glb`]));
export const CLOTHES = { tee: cut('tee', 'longsleeve'), jeans: cut('jeans'), shirt: cut('shirt'), hoodie: cut('hoodie'), jumper: cut('jumper'), knit: cut('knit')                 , dress: cut('dress', 'dress', 'F'), sneakers: cut('sneakers'), socks: cut('socks', 'sneakers'), boots: cut('boots'),
    longsleeve: cut('longsleeve'), sweatshirt: cut('sweatshirt'), chinos: cut('chinos'), skirt: cut('skirt', 'skirt', 'F'), denimjacket: cut('denimjacket'),
    rainshell: cut('rainshell', 'nightcourier'), ribtop: cut('ribtop', 'nightcourier'), courier: cut('courier', 'nightcourier'), strapboots: cut('strapboots'),
    ribtop_open: Object.fromEntries([...'FM'].map((s) => [s, `${HC}/cyber797/ports/top/assets/ribtop_open_${s}.glb`])) };
const HERE = ["tee_F", "tee_M", "sneakers_F", "sneakers_M", "socks_F", "socks_M", "jeans_F", "jeans_M", "longsleeve_F", "longsleeve_M", "hoodie_F", "hoodie_M", "strapboots_F", "strapboots_M", "jumper_F", "jumper_M", "ribtop_F", "ribtop_M", "ribtop_open_F", "ribtop_open_M", "courier_F", "courier_M", "rainshell_F", "rainshell_M", "dress_F"];
for (const [k, by] of Object.entries(CLOTHES)) for (const s of Object.keys(by)) if (!HERE.includes(`${k}_${s}`)) delete by[s];

export const DYES = { tee: 0x3a6ea8, jeans: 0x34486b, shirt: 0xc9d6e6, hoodie: 0x8b8f96, jumper: 0xd8ccb6, knit: 0xc9921a, dress: 0x7c2f3a, sneakers: 0xe6e2d8, socks: 0xefeeea, boots: 0x5b3a26, longsleeve: 0x2b3a55, sweatshirt: 0x6f7f6a, chinos: 0xb8a583, skirt: 0x3a3f4a, denimjacket: 0x4a628a,
    rainshell: 0x15181b, ribtop: 0x21393f, ribtop_open: 0x21393f, courier: 0x2e3133, strapboots: 0x201d1b };

export const GLOW = 0x9dffd8;

export const PRINTS = { meadow: { ground: 0x27405c, blossom: 0xddd0bd, leaf: 0x6f7c58, heart: 0xb9772e }, meadow_white: { ground: 0xf3ecdf, blossom: 0x23448c, leaf: 0x5d7549, heart: 0xc48a2c }, meadow_green: { ground: 0x22382f, blossom: 0xead9c6, leaf: 0x8ba06f, heart: 0xc98238 } };
const PRINTED = ['dress'], ground = (kind, o) => (PRINTED.includes(kind) ? PRINTS[ofCloth(o?.print)]?.ground : undefined);

const ofCloth = (w) => (w && typeof w === 'object' ? PRINTED.map((k) => w[k]).find((x) => PRINTS[x]) ?? null : w), whole = (w) => (typeof w === 'string' ? Object.fromEntries(PRINTED.map((k) => [k, w])) : w ?? {});
const inkOf = (o, kind) => { printOf(o?.print); if (typeof o?.patch === 'string') throw new Error(`[Bestiary] human: a patch goes on one garment: patch: { jeans: '${o.patch}' }`); const p = o?.print?.[kind], print = PRINTS[p] ? undefined : p, patch = o?.patch?.[kind]; return print || patch ? { print, patch } : null; };
const printed = (l) => l.map((g) => g.mesh.material.userData.garment.uniforms).filter((u) => u.print && u.blossom);
const printOf = (w) => { w = ofCloth(w); if (w == null || w === false || w === 'none' || w === 'plain') return null; if (!PRINTS[w]) throw new Error(`[Bestiary] human: no print '${w}' (have: ${Object.keys(PRINTS).join(', ')}; a picture goes on one garment: print: { tee: 'soup_riot' })`); return w; };
const lamps = (l) => l.map((g) => g.mesh.material.userData.garment.uniforms.light?.value).filter(Boolean);
export const CLOTH = { knit: `${A}/knit_jersey.png`, tile_m: 0.060 };

const PARTS = { dress: { dress_skirt: 'skirt' } }, WHOLE = Object.fromEntries(Object.entries(PARTS).flatMap(([k, o]) => Object.keys(o).map((p) => [p, k]))), wholeOf = (kind) => WHOLE[kind] ?? kind;

export const clothesFor = (sex, kind) => CLOTHES[kind]?.[sex] ?? null;

const lies = (sex, kind) => { try { return !!Deno.statSync(CLOTHES[kind][sex]).isFile; } catch { return false; } };

export const clothesThere = (sex) => { const all = Object.keys(CLOTHES).filter((k) => CLOTHES[k][sex]), l = all.filter((k) => lies(sex, k)); return l.length ? l : all; };
const wishOf = (o) => (Array.isArray(o) ? o : typeof o === 'string' ? [o] : o?.wear ?? (o?.top ? [o.top] : []));

export const named = (o) => wishOf(o).some((k) => CLOTHES[k]);

const notYet = (sex, o) => { const l = wishOf(o).filter((k) => CLOTHES[k] && !lies(sex, k)); if (!l.length) return l; const have = clothesThere(sex); return l.filter((k) => !have.includes(k)); };
const sayNotYet = (sex, none, then) => console.warn(`[Bestiary] human: ${none.map((k) => `'${k}'`).join(', ')} ${none.length > 1 ? 'are' : 'is'} not made yet for ${sex === 'F' ? 'her' : 'him'}: ${then}. There is: ${clothesThere(sex).join(', ')}`);

const INSTEAD = { shirt: ['longsleeve'], sweatshirt: ['hoodie'], denimjacket: ['hoodie'], chinos: ['jeans'], skirt: ['jeans'], dress: ['tee', 'jeans'], boots: ['strapboots'] }, PLACES = [['tee', 'longsleeve', 'ribtop', 'ribtop_open', 'hoodie', 'jumper', 'knit', 'shirt', 'sweatshirt', 'dress'], ['jeans', 'courier', 'chinos', 'skirt', 'dress'], ['sneakers', 'strapboots', 'boots']];

const GOES = { dress: { over: ['denimjacket', 'rainshell'], under: ['socks', 'sneakers', 'boots', 'strapboots'] } };
export function clash(o) {
    const l = wishOf(o); for (const [k, { over, under }] of Object.entries(GOES)) { const x = l.includes(k) ? l.filter((y) => y !== k && CLOTHES[y] && !over.includes(y) && !under.includes(y)) : []; if (x.length) return { takes: x, says: `a ${k} is top and skirt in one, ${x.map((y) => `'${y}'`).join(' and ')} ${x.length > 1 ? 'do' : 'does'} not go with it (over it: ${over.join(', ')}; under it: ${under.join(', ')})` }; } return null;
}

export function wearable(sex, o) {
    const no = clash(o); if (no) { console.warn(`[Bestiary] human: ${no.says}: ${sex === 'F' ? 'she' : 'he'} is made without`); const wear = wishOf(o).filter((k) => !no.takes.includes(k)); return wearable(sex, Array.isArray(o) ? wear : { ...o, wear, top: undefined, dye: o.dye ?? (o.shirt != null ? { [o.top]: o.shirt } : undefined) }); }
    const none = notYet(sex, o); if (!none.length) return o; const have = clothesThere(sex), wear = wishOf(o).filter((k) => !none.includes(k)), dye = { ...(o?.dye ?? (o?.top && o.shirt != null ? { [o.top]: o.shirt } : {})) }, came = [];
    for (const k of none) { for (const x of INSTEAD[k] ?? []) if (have.includes(x) && !PLACES.find((p) => p.includes(x))?.some((y) => wear.includes(y))) { wear.push(x); came.push(x); if (dye[k] != null) dye[x] ??= dye[k]; } delete dye[k]; }
    sayNotYet(sex, none, `${sex === 'F' ? 'she' : 'he'} is made ${came.length ? `with ${came.map((k) => `'${k}'`).join(' and ')} instead` : 'without'}`); return { wear, dye, ...(o?.cloth ? { cloth: o.cloth, colours: o.colours, worn: o.worn } : {})                  , ...(o?.glow !== undefined ? { glow: o.glow } : {}), ...(o?.print !== undefined ? { print: o.print } : {}), ...(o?.patch !== undefined ? { patch: o.patch } : {}) };
}

export function wardrobe(sex, o) {
    const list = wishOf(o), cutFor = list.filter((k) => clothesFor(sex, k)); if (!cutFor.length) return null;
    const none = list.filter((k) => !clothesFor(sex, k)); if (none.length) throw new Error(`[Bestiary] human: no '${none[0]}' is cut for ${sex === 'F' ? 'her' : 'him'} (have: ${clothesThere(sex).join(', ')})`);
    const dyes = (!Array.isArray(o) && o?.dye) || {}; return [...new Set(list)].flatMap((kind) => { const w = { kind, path: clothesFor(sex, kind), dye: hex(dyes[kind] ?? (o?.top === kind ? o.shirt : undefined), ground(kind, o) ?? DYES[kind]), ink: inkOf(o, kind) }; return [w, ...Object.entries(PARTS[kind] ?? {}).map(([part, name]) => ({ ...w, ink: null, kind: part, path: `${w.path}#${name}` }))]; });
}
const hex = (c, d) => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c ?? d);

export const nothing = (o) => o == null || o === false || o === 'none' || (Array.isArray(o) ? !o.length : typeof o === 'object' && Array.isArray(o.wear) && !o.wear.length);

const NOT_IN = { socks: ['strapboots'] };

function listFor(sex, o) {
    if (nothing(o)) return [];
    const all = wardrobe(sex, o), list = all && all.filter((w) => !(NOT_IN[w.kind] && all.some((x) => NOT_IN[w.kind].includes(x.kind)))); if (!list) throw new Error(`[Bestiary] human: nothing of ${JSON.stringify(o?.wear ?? o?.top ?? o)} is cut for ${sex === 'F' ? 'her' : 'him'} (have: ${clothesThere(sex).join(', ')})`);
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

export function matte(m, f0 = 0.022, f90 = 0.10, folds = 0) {
    const G = globalThis.THREE, T = G.TSL || G, { vec3, float, mix, positionViewDirection } = G;
    m.setupSpecular = function () { T.ior.assign(float(1.5)); T.specularColor.assign(vec3(f0)); T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness)); T.specularF90.assign(float(f90)); };
    const setup = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            const rl = args.reflectedLight, was = rl.directSpecular.toVar(), lit = folds && rl.directDiffuse.toVar(); direct(args, b); const s5 = float(1).sub(positionViewDirection.dot(positionViewDirection.add(args.lightDirection).normalize()).clamp(0, 1)).pow(5); let own = s5.mul(f90 - f0).add(f0).div(s5.mul(1 - f0).add(f0));
            if (folds) {
                const N = G.normalViewGeometry.mul(G.select(G.frontFacing, float(1), float(-1))), up = N.dot(args.lightDirection).toVar(), c = N.dot(G.normalView).clamp(0.3, 1), a2 = float(1).div(c.mul(c)).sub(1).mul(folds).clamp(0, 1), s = up.max(0.02), t2 = float(1).div(s.mul(s)).sub(1);
                const share = float(2).div(a2.mul(t2).add(1).sqrt().add(1)).mul(G.smoothstep(-0.05, 0.10, up)).toVar(); own = own.mul(share); rl.directDiffuse.assign(lit.add(rl.directDiffuse.sub(lit).mul(share)));
            }
            rl.directSpecular.assign(was.add(rl.directSpecular.sub(was).mul(own)));
        };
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
    mat.colorNode = vec4(c.mul(select(frontFacing, float(1), float(0.8))), 1); mat.roughnessNode = float(0.93); mat.metalnessNode = float(0); mat.aoNode = mix(float(1), p.b, lying); mat.vertexNode = nearer(T, U.nearer); mat.positionNode = overThighs(T, U.thighs); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(marks.w.toVarying().lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U }; return matte(mat, 0.022, 0.10, 0.3);
}

export const calm = (U, marks) => { const a = marks.x, b = marks.y, o = U.open; return a.max(0).mul(o.x).max(a.negate().max(0).mul(o.y)).max(b.max(0).mul(o.z)).max(b.negate().max(0).mul(o.w)).clamp(0, 1).toVarying(); };

const TURNED = ['upperarm_twist_01_', 'upperarm_twist_02_'], KEEPS = { rainshell: [1, 1], tee: [0.53, 0.5], others: [0.85, 0.8] }, BEHIND = [-0.35, -0.05], HILL = 0.8, SLEEVES = new WeakMap(); let hills = null;
const PLAIN = [[0.295, -0.954, 0.051, -1.1, -1.7], [0.67, -0.741, 0.04, -1.2, -1.8], [1, 0, 0, -1.4, -1.9], [0.515, 0.856, -0.035, -2.5, -3.5], [0.259, -0.68, 0.686, -16.9, -26], [0.242, 0.085, 0.967, -37.3, -56.5], [0.264, -0.823, -0.502, 10.9, 17.3], [-0.308, -0.447, 0.84, -20.1, -34.1]];
const hill = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / HILL ** 2);
function sleevesOf(h, body, { kind, own: { keeps = KEEPS[kind] ?? KEEPS.others } }) {
    const B = body.skeleton, all = SLEEVES.get(B) ?? SLEEVES.set(B, new Map()).get(B), key = keeps.join(); if (all.has(key)) return all.get(key);
    const T = globalThis.THREE, bones = B.bones.slice(), at = (n) => B.bones.findIndex((b) => b.name === n), chest = B.bones[at('spine_05')]; hills ??= ((G) => [3, 4].map((c) => PLAIN.map((_, i) => PLAIN.reduce((s, q, j) => s + G[i][j] * q[c], 0) / 57.29577951)))(inverse(PLAIN.map((p) => PLAIN.map((q) => hill(p, q)))));
    const arms = ['L', 'R'].map((s, i) => ({ k: i ? -1 : 1, up: B.bones[at('upperarm_' + s)], rest: ['upperarm_', 'lowerarm_'].map((n) => B.boneInverses[at(n + s)].elements), own: TURNED.map((n) => { const j = at(n + s), b = new T.Bone(); b.name = (n + s).replace('_twist_', `_sleeve${all.size || ''}_`); B.bones[j].add(b); bones[j] = b; return b; }) }));
    const skeleton = new T.Skeleton(bones, B.boneInverses.slice()), known = h._identity?.skeletons?.(); if (known?.has(B)) known.set(skeleton, known.get(B));
    const C = new T.Matrix4(), M = new T.Matrix4(), q = new T.Quaternion(), a = new T.Vector3(), d = new T.Vector3(); let last = -1;
    const step = (beat) => {
        if (beat === last) return; last = beat; chest.updateWorldMatrix(true, false); C.copy(chest.matrixWorld).invert();
        for (const { k, up, rest: [u, l], own } of arms) {
            up.updateWorldMatrix(true, false); a.set(u[12] - l[12], u[13] - l[13], u[14] - l[14]).normalize(); d.copy(a).applyQuaternion(q.setFromRotationMatrix(M.multiplyMatrices(C, up.matrixWorld))); d.x *= k; const to = [d.x, d.y, d.z], f = Math.min(1, Math.max(0, (d.z - BEHIND[0]) / (BEHIND[1] - BEHIND[0]))), front = f * f * (3 - 2 * f);
            for (let j = 0; j < 2; j++) {
                const b = own[j]; b.parent.updateWorldMatrix(false, false); q.setFromRotationMatrix(M.multiplyMatrices(C, b.parent.matrixWorld)); let far = k * 2 * Math.atan2(q.x * a.x + q.y * a.y + q.z * a.z, q.w); for (let i = 0; i < PLAIN.length; i++) far -= hills[j][i] * hill(to, PLAIN[i]);
                far -= 2 * Math.PI * Math.round(far / (2 * Math.PI)); b.quaternion.setFromAxisAngle(a, -k * front * keeps[j] * Math.max(0, far));
            }
        }
    }; const S = { skeleton, step }; all.set(key, S); return S;
}

function sway(mesh, S, sk = mesh.skeleton) {
    const T = globalThis.THREE, at = (n) => { const i = sk.bones.findIndex((b) => b.name === n); if (i < 0) throw new Error(`[Bestiary] human: a garment is moved by '${n}', which this skeleton has not`); return i; }, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), E = new T.Matrix4(), inf = mesh.morphTargetInfluences;
    const list = Array.isArray(S) ? S : [{ kind: 'way', frame: S.chest, limb: S.arm, ways: S.ways, wide: S.wide, opens: S.opens, first: 0 }], where = (v, bone) => { bone.updateWorldMatrix(true, false); return v.setFromMatrixPosition(bone.matrixWorld); }, U = () => mesh.material.userData.garment.uniforms.open.value;
    const opened = (k, x) => { const o = U(); if (k === 0) o.x = x; else if (k === 1) o.y = x; else if (k === 2 && o.z !== undefined) o.z = x; else if (k === 3 && o.w !== undefined) o.w = x; };
    const steps = list.flatMap((D, d) => ['L', 'R'].map((s, i) => {
        if (D.kind === 'bend') {
            const [A, B, C] = D.joints.map((n) => sk.bones[at(n + s)]), an = D.angles[i], n = an.length - 1, first = D.first + i * n; let was = -1;
            return () => { where(a, A); where(b, B); where(c, C); a.subVectors(b, a); c.sub(b); const x = a.angleTo(c) * 57.29577951; if (Math.abs(x - was) < 0.05) return; was = x; let up = 0;
                for (let k = 1; k <= n; k++) { const lo = an[k - 1], me = an[k], hi = an[k + 1], w = x <= lo ? 0 : x <= me ? (x - lo) / (me - lo) : hi === undefined ? 1 : x >= hi ? 0 : (hi - x) / (hi - me); inf[first + k - 1] = w; up += w * (D.opens?.[k - 1] ?? 0); } opened(2 * d + i, Math.min(1, up)); };
        }
        const W = D.ways[i], n = W.length, near = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / D.wide ** 2), G = inverse(W.map((p) => W.map((q) => near(p, q)))), frame = at(D.frame), up = sk.bones[at(D.limb[0] + s)], low = sk.bones[at(D.limb[1] + s)], first = D.first + i * (n - 1); let was = [9, 9, 9];

        const top = D.limb[0] === 'upperarm_' ? W.reduce((p, q) => (q[1] > p[1] ? q : p)) : null, e0 = top ? Math.asin(top[1]) : 9, held = (d) => { const e = Math.asin(Math.min(1, d[1])); if (e <= e0) return d; const r = Math.hypot(d[0], d[2]) || 1, c = Math.cos(e0), u = Math.min(1, (e - e0) / (0.95 * (Math.PI / 2 - e0))), m = u * u * (3 - 2 * u), x = (1 - m) * d[0] * c / r + m * top[0], y = top[1], z = (1 - m) * d[2] * c / r + m * top[2], l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
        return () => {
            const f = sk.bones[frame]; f.updateWorldMatrix(true, false); const e = E.multiplyMatrices(f.matrixWorld, sk.boneInverses[frame]).elements; where(a, up); where(b, low).sub(a);
            const d3 = [e[0] * b.x + e[1] * b.y + e[2] * b.z, e[4] * b.x + e[5] * b.y + e[6] * b.z, e[8] * b.x + e[9] * b.y + e[10] * b.z], l = Math.hypot(...d3) || 1; for (let q = 0; q < 3; q++) d3[q] /= l;
            if (Math.abs(d3[0] - was[0]) + Math.abs(d3[1] - was[1]) + Math.abs(d3[2] - was[2]) < 1e-4) return; was = d3;
            const to = top ? held(d3) : d3, v = W.map((q) => near(to, q)), w = []; let t = 0; for (let k = 0; k < n; k++) { let x = 0; for (let j = 0; j < n; j++) x += v[j] * G[j][k]; w[k] = Math.min(1, Math.max(0, x)); t += w[k]; }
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
    const { Fn, positionLocal, positionPrevious, attribute } = T; waistIn(T, C);
    return afterJoints(T, Fn((_, builder) => {
        const p = positionLocal.toVar(), low = attribute('_pit', 'vec4').z; offThighs(T, C, p, low);

        overWaist(T, C, p); if (builder.needsPreviousData?.()) positionPrevious.assign(positionPrevious.add(p.sub(positionLocal)));
        return p;
    })());
}

export function overLegs(T, C) {
    const { Fn, positionLocal, positionPrevious, attribute, mix } = T;
    return afterJoints(T, Fn((_, builder) => {
        const p = positionLocal.toVar(), low = attribute('_pit', 'vec4').z;
        for (const o of [0, 4]) for (let q = 0; q < 3; q++) { const a = C[o + q], b = C[o + q + 1], ba = b.xyz.sub(a.xyz), t = p.sub(a.xyz).dot(ba).div(ba.dot(ba).max(1e-6)).clamp(0, 1), v = p.sub(a.xyz.add(ba.mul(t))), d = v.length().max(1e-5); p.addAssign(v.div(d).mul(mix(a.w, b.w, t).sub(d).max(0).mul(low))); }
        if (builder.needsPreviousData?.()) positionPrevious.assign(positionPrevious.add(p.sub(positionLocal)));
        return p;
    })());
}

export function pushedByThighs(mesh, P) {
    const U = mesh.material.userData.garment.uniforms, C = (U.legs ?? U.thighs ?? []).map((u) => u.value), low = mesh.geometry.attributes._pit, S = U.legs ? [0, 1, 2, 4, 5, 6].map((k) => [C[k], C[k + 1]]) : C.length ? [[C[0], C[1]], [C[2], C[3]]] : [];
    if (!U.legs && U.thighs?.lap) return pushedByRings(mesh, pushedByLap(mesh, P));
    for (let i = 0; i < low.count; i++) { const w = low.getZ(i); if (w > 0) for (const [a, b] of S) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, q = 3 * i, t = Math.min(1, Math.max(0, ((P[q] - a.x) * bx + (P[q + 1] - a.y) * by + (P[q + 2] - a.z) * bz) / Math.max(1e-6, bx * bx + by * by + bz * bz))), x = P[q] - a.x - bx * t, y = P[q + 1] - a.y - by * t, z = P[q + 2] - a.z - bz * t, d = Math.max(1e-5, Math.hypot(x, y, z)), s = Math.max(0, a.w + (b.w - a.w) * t - d) * w / d; P[q] += x * s; P[q + 1] += y * s; P[q + 2] += z * s; } }
    return pushedByRings(mesh, P);
}

const HEM = [['thigh_', 'calf_', 0.20], ['thigh_', 'calf_', 0.52]], SKIRT = [['thigh_', 'calf_', 0.16], ['thigh_', 'calf_', 0.60], ['calf_', 'foot_', 0.03], ['calf_', 'foot_', 0.45]];
const legsOf = new WeakMap();

const LAPS = new Map(), lapOf = (far) => (far ? LAPS.get(far) ?? LAPS.set(far, [HEM[0], ['thigh_', 'calf_', far]]).get(far) : HEM);

function beside([ax, ay, az, ar], [bx, by, bz, br], P, list, air) {
    if (!(ar && br)) return null; const out = Math.sign(ax), dx = bx - ax, dy = by - ay, dz = bz - az, ll = dx * dx + dy * dy + dz * dz, far = []; let sx = 0, sz = 0;
    for (const i of list) { const x = P.getX(i) - ax, y = P.getY(i) - ay, z = P.getZ(i) - az, t = (x * dx + y * dy + z * dz) / ll; if (t < -0.15 || t > 1.05) continue; const u = x - dx * t, w = z - dz * t, d = Math.hypot(u, w) || 1e-6, e = d + air - ar - (br - ar) * t; if (e < 0.004 || u * out < -0.03) continue; far.push([u / d, w / d, e]); sx += (u / d) * e; sz += (w / d) * e; }
    const l = Math.hypot(sx, sz); if (far.length < 12 || !l) return null; const X = sx / l, Z = sz / l; let most = 0; for (const [u, w, e] of far) { const c = u * X + w * Z; if (c > 0.2) most = Math.max(most, (2 * e) / (1 + c)); } most = Math.min(0.055, most); return { x: (X * most) / 2, z: (Z * most) / 2, r: most / 2 };
}

function raised(thigh, calf, hip, inverse) { const e = thigh.matrixWorld.elements, p = calf.position, x = e[0] * p.x + e[4] * p.y + e[8] * p.z, y = e[1] * p.x + e[5] * p.y + e[9] * p.z, z = e[2] * p.x + e[6] * p.y + e[10] * p.z, u = UP.multiplyMatrices(hip.matrixWorld, inverse).elements, c = (x * u[4] + y * u[5] + z * u[6]) / ((Math.hypot(x, y, z) || 1) * (Math.hypot(u[4], u[5], u[6]) || 1)), s = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); }; return s((c + 0.82) / 0.48) * (1 - s((c - 0.09) / 0.26)); }
const UP = { elements: new Float64Array(16), multiplyMatrices(a, b) { const A = a.elements, B = b.elements, o = this.elements; for (let r = 0; r < 3; r++) o[4 + r] = A[r] * B[4] + A[4 + r] * B[5] + A[8 + r] * B[6]; return this; } };
function legsUnder(mesh, body, room = 0.006, far = 0, balls = null) {
    const T = globalThis.THREE, G = mesh.material.userData.garment.uniforms, U = balls?.legs ?? G.legs ?? G.thighs; if (!U) return null;
    const ends = balls?.ends ?? (G.legs ? SKIRT : lapOf(far)), sk = body.skeleton, at = (n) => sk.bones.findIndex((b) => b.name === n), si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, M = new T.Matrix4(), I = new T.Matrix4(), v = new T.Vector3();
    const know = legsOf.get(fixed(si.array ?? si.data.array)) ?? legsOf.set(fixed(si.array ?? si.data.array), new Map()).get(fixed(si.array ?? si.data.array)), pts = know.get(ends) ?? know.set(ends, {}).get(ends); if (!Object.keys(pts).length) for (const s of ['L', 'R']) for (const part of new Set(ends.map((e) => e[0]))) { const own = new Set(sk.bones.flatMap((b, i) => ((balls ? /^(thigh|calf|helper_(knee|lobe|crease))/.test(b.name) : b.name.startsWith(part.slice(0, -1))) && b.name.endsWith('_' + s) ? [i] : []))), l = pts[part + s] = []; for (let i = 0; i < si.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (own.has(si.getComponent(i, c))) w += sw.getComponent(i, c); if (w > 0.55) l.push(i); } }
    const places = ['L', 'R'].flatMap((s, k) => ends.map(([a, b, f], e) => ({ bone: at(a + s), next: at(b + s), f, part: a + s, pts: pts[a + s], u: U[ends.length * k + e], end: new T.Vector4() }))), rest = (i) => M.copy(sk.boneInverses[i]).invert().elements.slice(12, 15);

    const legOf = (cut, part) => ((cut.legs ??= {})[part] ??= (() => { const own = new Set(sk.bones.flatMap((b, i) => (b.name.startsWith(part.slice(0, -2)) && b.name.endsWith(part.slice(-2)) ? [i] : []))), l = []; for (let i = 0; i < cut.n; i++) { if (cut.bound.inner[i]) continue; let w = 0; for (let c = 0; c < 4; c++) if (own.has(cut.skinIndex.getComponent(i, c))) w += cut.skinWeight.getComponent(i, c); if (w > 0.55) l.push(i); } return l; })());
    let lies = false; const hip = at('pelvis'), find = (below = null, under = 0) => { const told = { lies: !!below, ends: [] }, P = below ? below.r.pos : body.geometry.attributes.position, air = below ? 0.003 + 0.004 * under : room; for (const L of places) { const H = rest(L.bone), K = rest(L.next), f = L.f;
        const y = H[1] + (K[1] - H[1]) * f, cx = H[0] + (K[0] - H[0]) * f, cz = H[2] + (K[2] - H[2]) * f, out = Math.sign(H[0]), S = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let n = 0;

        for (const i of below ? legOf(below.cut, L.part) : L.pts) { if (Math.abs(P.getY(i) - y) > 0.02) continue; const x = P.getX(i) - cx, z = P.getZ(i) - cz; if (x * out < -0.03) continue; const q = x * x + z * z; S[0] += x * x; S[1] += x * z; S[2] += x; S[3] += z * z; S[4] += z; S[5] += q * x; S[6] += q * z; S[7] += q; n++; }
        if (n < 12) { told.ends.push([cx, y, cz, 0]); continue; }
        const m = [[S[0], S[1], S[2], S[5]], [S[1], S[3], S[4], S[6]], [S[2], S[4], n, S[7]]]; for (let c = 0; c < 3; c++) { const d = m[c][c] || 1e-12; for (let j = c; j < 4; j++) m[c][j] /= d; for (let r = 0; r < 3; r++) if (r !== c) { const g = m[r][c]; for (let j = c; j < 4; j++) m[r][j] -= g * m[c][j]; } }
        const a = m[0][3] / 2, b = m[1][3] / 2, r = Math.sqrt(Math.max(1e-6, m[2][3] + a * a + b * b)); told.ends.push([cx + a, y, cz + b, Math.min(0.16, r) + air]); } if (far && below) told.more = [0, 1].map((s) => beside(told.ends[2 * s], told.ends[2 * s + 1], P, legOf(below.cut, places[2 * s].part), air)); return told; };
    const take = (r) => { lies = r.lies; places.forEach((L, k) => { L.end.set(...r.ends[k]); L.more = r.more?.[k >> 1] ?? null; }); }, fit = (below, under) => take(find(below, under));
    const move = () => { mesh.updateWorldMatrix(true, false); I.copy(mesh.matrixWorld).invert();
        for (const L of places) { const b = sk.bones[L.bone]; b.updateWorldMatrix(true, false); M.multiplyMatrices(b.matrixWorld, sk.boneInverses[L.bone]).premultiply(I); const m = L.more, s = m ? raised(b, sk.bones[L.next], sk.bones[hip], sk.boneInverses[hip]) : 0; v.set(L.end.x + (m ? m.x * s : 0), L.end.y, L.end.z + (m ? m.z * s : 0)).applyMatrix4(M); L.u.value.set(v.x, v.y, v.z, L.end.w + (m ? m.r * s : 0)); }
        if (U.lap) layDown(U, lies ? M.multiplyMatrices(sk.bones[hip].matrixWorld, sk.boneInverses[hip]).premultiply(I).elements : null); };
    fit(); return { fit, find, take, move, places };
}

export function nearer(T, by) {
    const { cameraProjectionMatrix: P, positionView: v, vec4, float } = T; return P.mul(vec4(v.mul(float(1).sub(by.sub(sunk(T, by)).div(v.length().max(0.2)).mul(float(1).sub(P.element(3).element(3))))), 1));
}

const sunk = (T, by = null) => T.Fn((_, builder) => { if (!builder.hasGeometryAttribute('_sink')) return T.float(0); const s = T.attribute('_sink', 'vec2').x; return by?.waist ? openNow(T, by.waist, s) : s; })();

const shaded = (T) => afterJoints(T, T.Fn((_, builder) => { const p = T.positionLocal; return builder.hasGeometryAttribute('_sink') ? p.add(T.modelWorldMatrixInverse.mul(T.vec4(T.cameraWorldMatrix.mul(T.vec4(0, 0, -1, 0)).xyz, 0)).xyz.mul(T.attribute('_sink', 'vec2').x)) : p; })());

const HANGS_OVER = 0.08, freed = new WeakSet();
function hangsFree(plan, cuts) {
    if (freed.has(plan)) return plan; freed.add(plan); const T = globalThis.THREE, layer = (c) => c.own.layer ?? 3;
    cuts.forEach((c, k) => {
        if (!c.own.hangs) return; const e = plan.each[k], { n, pos0: P } = c; let y = Infinity; for (const o of cuts) if (layer(o) > layer(c)) for (let i = 1; i < 3 * o.n; i += 3) if (o.pos0[i] < y) y = o.pos0[i]; if (y === Infinity) return; y += HANGS_OVER;
        e.lists = e.lists.map((had, l) => { const full = c.lists[l].array, key = (a, t) => (a[t] * n + a[t + 1]) * n + a[t + 2], in_ = new Set(), out = []; for (let t = 0; t < had.array.length; t += 3) in_.add(key(had.array, t)); for (let t = 0; t < full.length; t += 3) if (in_.has(key(full, t)) || P[3 * full[t] + 1] < y || P[3 * full[t + 1] + 1] < y || P[3 * full[t + 2] + 1] < y) out.push(full[t], full[t + 1], full[t + 2]); const b = new T.BufferAttribute(full.constructor.from(out), 1); b.name = had.name; return b; });
        if (e.sink) for (let i = 0; i < n; i++) e.sink[i] *= Math.min(1, Math.max(0, (P[3 * i + 1] - y) / 0.05));
    }); return plan;
}

function pressedUnder(g, out) {
    const A = 36, H = 0.03, [mx, , mz] = g.cut.own.hangs.middle, P = g.r.pos.array, n = g.r.n, rows = 40, at = (x, y, z) => { const a = ((Math.atan2(x - mx, z - mz) / (2 * Math.PI) + 1) % 1) * A - 0.5, b = y / H - 0.5; return [a, b, Math.hypot(x - mx, z - mz)]; }, grid = (v) => new Float64Array(A * rows).fill(v), R = grid(Infinity), lo = grid(Infinity), hi = grid(0), hem = new Float64Array(A).fill(Infinity), cell = (a, b) => (((Math.round(a) % A) + A) % A) + A * Math.min(rows - 1, Math.max(0, Math.round(b)));
    for (const o of out) { const Q = o.r.pos.array; for (let i = 0; i < 3 * o.r.n; i += 3) { const [a, b, r] = at(Q[i], Q[i + 1], Q[i + 2]); if (r > 0.29) continue; const k = cell(a, b); if (r < R[k]) R[k] = r; if (Q[i + 1] < hem[k % A]) hem[k % A] = Q[i + 1]; } }
    for (let i = 0; i < 3 * n; i += 3) { const [a, b, r] = at(P[i], P[i + 1], P[i + 2]), k = cell(a, b); if (r < lo[k]) lo[k] = r; if (r > hi[k]) hi[k] = r; }

    for (let a = 0; a < A; a++) for (let b = rows - 2; b >= 0; b--) { const k = b * A + a; if (!(R[k] < Infinity)) R[k] = R[k + A]; if (!(lo[k] < Infinity)) { lo[k] = lo[k + A]; hi[k] = hi[k + A]; } } for (const [G, best] of [[R, Math.min], [lo, Math.min], [hi, Math.max]]) { const was = G.slice(); for (let k = 0; k < A * rows; k++) { const b = ((k / A) | 0) * A, l = was[b + ((k + A - 1) % A)], r = was[b + ((k + 1) % A)]; G[k] = best(was[k], (was[k] + l) / 2 || was[k], (was[k] + r) / 2 || was[k]); } }
    const read = (G, a, b) => { const a0 = Math.floor(a), b0 = Math.min(rows - 2, Math.max(0, Math.floor(b))), f = a - a0, h = Math.min(1, Math.max(0, b - b0)), q = (x, y) => G[(((x % A) + A) % A) + A * y]; return (q(a0, b0) * (1 - f) + q(a0 + 1, b0) * f) * (1 - h) + (q(a0, b0 + 1) * (1 - f) + q(a0 + 1, b0 + 1) * f) * h; }, low = (a) => { const a0 = Math.floor(a), f = a - a0; return hem[((a0 % A) + A) % A] * (1 - f) + hem[(((a0 + 1) % A) + A) % A] * f; };
    for (let i = 0; i < 3 * n; i += 3) {
        const [a, b, r] = at(P[i], P[i + 1], P[i + 2]), y = low(a), t = Math.min(1, Math.max(0, (y - P[i + 1]) / 0.12)), w = 1 - t * t * (3 - 2 * t); if (!(w > 0)) continue; const room = read(R, a, b) - 0.012, l = read(lo, a, b), h = read(hi, a, b); if (!(h > room) || !(room < Infinity)) continue;
        const from = Math.min(l, room - 0.004), to = from + ((r - l) * (room - from)) / Math.max(1e-4, h - l), k = 1 + ((Math.min(r, to) - r) * w) / (r || 1); P[i] = mx + (P[i] - mx) * k; P[i + 2] = mz + (P[i + 2] - mz) * k;
    } g.r.pos.needsUpdate = true;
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

export { sunkNow };
const layerOf = (g) => g.cut.own.layer ?? 3, cell = (a, b, c) => ((a + 512) * 1024 + b + 512) * 1024 + c + 512;

function cells(P, C, not = null) { const m = new Map(); for (let i = 0; i < P.length / 3; i++) { if (not?.(i)) continue; const k = cell(Math.floor(P[3 * i] / C), Math.floor(P[3 * i + 1] / C), Math.floor(P[3 * i + 2] / C)), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } return m; }

function cellsOf(P, C) {
    const n = P.length / 3, at = new Int32Array(3 * n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < 3 * n; k++) { const v = (at[k] = Math.floor(P[k] / C)), c = k % 3; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const dim = lo.map((v, c) => (n ? hi[c] - v + 1 : 0)), [, b, d] = dim, m = dim[0] * b * d, from = new Int32Array(m + 2), no = new Int32Array(n), cell = new Int32Array(n);
    for (let i = 0; i < n; i++) { const q = (cell[i] = ((at[3 * i] - lo[0]) * b + at[3 * i + 1] - lo[1]) * d + at[3 * i + 2] - lo[2]); from[q + 2]++; } for (let q = 2; q < m + 2; q++) from[q] += from[q - 1]; for (let i = 0; i < n; i++) no[from[cell[i] + 1]++] = i; return { from, no, lo, dim };
}

function without(ix, points, hid) { const S = ix.array, k = []; for (let t = 0; t < S.length; t += 3) if (!(hid(S[t]) && hid(S[t + 1]) && hid(S[t + 2]))) k.push(S[t], S[t + 1], S[t + 2]); if (!k.length) k.push(S[0], S[0], S[0]); return new globalThis.THREE.BufferAttribute(points > 65535 ? Uint32Array.from(k) : Uint16Array.from(k), 1); }

const thinned = new Map(), THIN = new WeakSet();
function covers(body) {
    const all = body.geometry.index.count, points = body.geometry.attributes.position.count, draws = []; let who = '', bits = null, afar = null, flesh = null, low = null, seen = -1;

    const pressed = (P) => {
        if (!flesh || P === low || P.isInterleavedBufferAttribute) return P; if (low?.array.length !== P.array.length) { low = new globalThis.THREE.BufferAttribute(new Float32Array(P.array.length), 3); seen = -1; }
        if (seen !== P.version) { seen = P.version; const L = low.array, N = body.geometry.attributes.normal, { ids, by } = flesh; L.set(P.array); for (let k = 0; k < ids.length; k++) { const v = ids[k], s = by[k]; L[3 * v] -= s * N.getX(v); L[3 * v + 1] -= s * N.getY(v); L[3 * v + 2] -= s * N.getZ(v); } low.needsUpdate = true; }
        if (low.version !== rim.at || thinned.size !== rim.lists) { if (low.version !== rim.at) rim.done.clear(); const L = low.array, N = body.geometry.attributes.normal; for (const [v, s] of rimOf()) { const d = s - (rim.done.get(v) ?? 0); if (d > 0) { L[3 * v] -= d * N.getX(v); L[3 * v + 1] -= d * N.getY(v); L[3 * v + 2] -= d * N.getZ(v); rim.done.set(v, s); } } low.needsUpdate = true; rim.at = low.version; rim.lists = thinned.size; }
        return low;
    };

    const rim = { at: -1, lists: 0, done: new Map() }, rimOf = () => {
        const deep = new Float32Array(points), more = new Map(); if (!bits) return more; for (let k = 0; k < flesh.ids.length; k++) deep[flesh.ids[k]] = flesh.by[k]; for (const [key, { array: S }] of thinned) if (key.startsWith(`${who} `)) for (let t = 0; t < S.length; t += 3) { const m = Math.max(deep[S[t]] || 0, deep[S[t + 1]] || 0, deep[S[t + 2]] || 0); if (m > 0) for (let e = t; e < t + 3; e++) { const v = S[e]; if (v < points && !deep[v] && ((bits[v >> 3] | afar[v >> 3]) >> (v & 7)) & 1 && m > (more.get(v) ?? 0)) more.set(v, m); } }
        return more;
    };
    const thin = (a) => {
        if (!bits || THIN.has(a)) return a;
        const key = `${who} ${a.count}`; if (!thinned.has(key)) { const from = a.count < 0.3 * all ? afar : bits, l = without(a, points, (v) => (from[v >> 3] >> (v & 7)) & 1); THIN.add(l); thinned.set(key, l); }
        return thinned.get(key);
    };

    const hook = (o) => { const before = o.onBeforeRender, after = o.onAfterRender, kept = []; draws.push([o, kept]);
        o.onBeforeRender = function (r, s, c, geometry, m, g) { kept.push([geometry.index, geometry.attributes.position]); geometry.index = thin(geometry.index); geometry.attributes.position = pressed(geometry.attributes.position); before.call(this, r, s, c, geometry, m, g); };
        o.onAfterRender = function (r, s, c, geometry, m, g) { after.call(this, r, s, c, geometry, m, g); if (kept.length) [geometry.index, geometry.attributes.position] = kept.pop(); }; };
    hook(body);
    return { hook, set(cuts) { const join = (k) => { if (!cuts.length) return null; const u = new Uint8Array(cuts[0][k].length); for (const f of cuts) for (let i = 0; i < u.length; i++) u[i] |= f[k][i]; return u; }; who = cuts.map((c) => c.path).sort().join(); bits = join('bits'); afar = join('far'); return thin(body.geometry.index).count; },

        whole() { for (const [, kept] of draws) if (kept.length) { [body.geometry.index, body.geometry.attributes.position] = kept[0]; kept.length = 0; } }, press(f) { flesh = f; seen = -1; }, get hidden() { return bits; }, forget(o) { const i = draws.findIndex((d) => d[0] === o); if (i > 0) draws.splice(i, 1); } };
}

export function shade(T, by) { const { positionWorld, normalWorldGeometry, frontFacing, select, float } = T; return positionWorld.add(normalWorldGeometry.mul(select(frontFacing, float(by), float(-by)))); }

export const SHADE = [0.002, 0.0015, 0.004, 0.004, 0.005, 0.006];

export const NEARER = [0.0015, 0.003, 0.005, 0.009, 0.013, 0.017];

const cuts = new Map(); let ID = null;
const cutOf = (kind, path, body, base) => { if (inCloth(path)) return cutIn(path, cutOf(kind, bare(path), body, base));                   const key = `${path} ${body.skeleton.bones.length}`; if (!cuts.has(key)) { const c = cutFrom(kind, path, body, base);
        cuts.set(key, c); c.catch(() => cuts.delete(key)); } return cuts.get(key); };

const turn = () => new Promise((r) => setTimeout(r));

const halves = new Map(), readFor = (kind, file) => { const more = Object.keys(PARTS[wholeOf(kind)] ?? {}).length; if (!more) return parseShared(Deno.readFileSync(file)); const h = halves.get(file) ?? halves.set(file, { left: more + 1, gltf: parseShared(Deno.readFileSync(file)) }).get(file); if (!--h.left) halves.delete(file); return h.gltf; };
async function cutFrom(kind, path, body, base = jointsOf(body)) {
    ID ??= await import('./human_identity.js');
    const [file, part] = path.split('#'), others = part ? [] : Object.values(PARTS[kind] ?? {}).map((n) => `_${n}`), T = globalThis.THREE, gltf = await readFor(kind, file), own = gltf.parser.json.extras?.bestiary?.[part ? `garment_${part}` : 'garment']; let src = null; await turn();
    gltf.scene.traverse((o) => { if (o.isSkinnedMesh && o.name.startsWith('garment_') && (part ? o.name.endsWith(`_${part}`) : !others.some((n) => o.name.endsWith(n)))) src = o; }); if (!own || !src) throw new Error(`[Bestiary] human: ${path} holds no garment`);
    const by = new Map(body.skeleton.bones.map((b, i) => [b.name, i])), ids = src.skeleton.bones.map((b) => by.get(b.name)), lost = src.skeleton.bones.filter((_, i) => ids[i] === undefined).map((b) => b.name); if (lost.length) throw new Error(`[Bestiary] human: '${kind}' hangs on joints this skeleton has not: ${lost.join(', ')}`);
    if (own.hides.points !== body.geometry.attributes.position.count) throw new Error(`[Bestiary] human: '${kind}' was made for a body of ${own.hides.points} points, not ${body.geometry.attributes.position.count}`);
    const g = src.geometry, A = g.attributes, n = A.position.count, si = A.skinIndex, at = new Uint16Array(4 * n), list = (a) => Float32Array.from({ length: 3 * n }, (_, i) => a.getComponent((i / 3) | 0, i % 3)), get = (i) => gltf.parser.getDependency('accessor', i);
    for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) at[4 * i + q] = ids[si.getComponent(i, q)];
    const lies = own.lies ? await Promise.all([own.lies.on, own.lies.by].map(get)) : null;
    const down = own.hangs ? (await get(own.hangs.down)).array : null;
    const [bits, far, ...levels] = await Promise.all([own.hides.bits, own.hides.far, ...own.levels].map(get)), skinIndex = new T.Uint32BufferAttribute(at, 4);
    const c = { kind, path, own, n, pos0: list(A.position), nrm0: list(A.normal), uv: A.uv, pit: A._pit, low: A._sunk && own.sunk ? Float32Array.from({ length: n }, (_, i) => A._sunk.getX(i) * own.sunk) : null, skinIndex, skinWeight: A.skinWeight, lists: [g.index, ...levels.slice(1)], morph: { ...g.morphAttributes }, bits: bits.array, far: far.array, page: await pageOf(file, gltf, own.page), fabric: await fabricOf(own.fabric ?? 'jersey'), bound: null, skirt: false, sleeves: !(own.keeps && !own.keeps[0] && !own.keeps[1]) && TURNED.some((t) => { const j = by.get(t + 'L'); for (let i = 0; i < 4 * n; i++) if (at[i] === j && A.skinWeight.getComponent(i >> 2, i & 3) > 0) return true; return false; }), lies: lies && { on: lies[0].array, by: lies[1].array }, down };
    await turn();

    { const m = c.fabric.make({ page: c.page, tile: c.fabric.tile, garment: own, dye: 0, name: 'a look', kit: { matte, nearer, overThighs, overLegs, calm } }); c.skirt = !!(own.skirt || m.userData.garment?.uniforms?.legs); m.dispose(); } await turn();

    { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(c.pos0, 3)); geo.setAttribute('skinIndex', skinIndex); geo.setAttribute('skinWeight', c.skinWeight); geo.setIndex(g.index); const m = new T.SkinnedMesh(geo); m.name = `garment_${kind}`; m.bind(new T.Skeleton(body.skeleton.bones, body.skeleton.boneInverses.map((x, i) => { const q = x.clone(); for (let e = 0; e < 3; e++) if (3 * i < base.rest.length) q.elements[12 + e] = -base.rest[3 * i + e]; return q; })), body.bindMatrix); cleanLegTubes({ scene: m }); }
    asFiled(c); return c;
}

export const workshop = { cut: (kind, sex, body) => cutOf(kind, clothesFor(sex, kind), body), bound: (cut, b) => boundTo(cut, b) };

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
    const shares = ({ I, W }, m) => { const S = new Float32Array(5 * m); for (let i = 0; i < m; i++) { let tot = 0; for (let c = 0; c < 4; c++) tot += W[4 * i + c]; for (let c = 0; c < 4; c++) S[5 * i + limb[I[4 * i + c]]] += W[4 * i + c] / (tot || 1); } return S; };
    const SB = shares(asFiled(b.mesh.geometry.attributes), nb), SG = shares(asFiled(cut), n); if (due(2)) yield;

    const C = 0.03, grid = cellsOf(P, C), K = 8, idx = new Int32Array(K * n).fill(-1), wt = new Float32Array(K * n), much = new Float64Array(K), whom = new Int32Array(K), { from: first, no: list, lo: low0, dim: [na, nd, nc] } = grid; let far = 0;
    for (let i = 0; i < n; i++) {
        if (!(i & 63) && due()) yield;
        const x = G[3 * i], y = G[3 * i + 1], z = G[3 * i + 2], cx = Math.floor(x / C) - low0[0], cy = Math.floor(y / C) - low0[1], cz = Math.floor(z / C) - low0[2], g0 = SG[5 * i], g1 = SG[5 * i + 1], g2 = SG[5 * i + 2], g3 = SG[5 * i + 3], g4 = SG[5 * i + 4]; let got = false, many = 0;
        const fx = x / C - low0[0], fy = y / C - low0[1], fz = z / C - low0[2], off = (q, f) => (q > f ? q - f : q + 1 < f ? f - q - 1 : 0) * C;
        for (let ring = 0; ring <= 6 && !(got && ring > 2); ring++) for (let a = -ring; a <= ring; a++) { const u = cx + a; if (u < 0 || u >= na) continue; const du = off(u, fx) ** 2; for (let e = -ring; e <= ring; e++) { const v = cy + e; if (v < 0 || v >= nd) continue; const dv = du + off(v, fy) ** 2; if (many === K && 1.001 < much[K - 1] * (dv + 2.4e-5)) continue; const rim = Math.abs(a) === ring || Math.abs(e) === ring;
            for (let c = -ring; c <= ring; c += rim ? 1 : 2 * ring) {
                const w = cz + c; if (w < 0 || w >= nc || (many === K && 1.001 < much[K - 1] * (dv + off(w, fz) ** 2 + 2.4e-5))) continue; const q = (u * nd + v) * nc + w; for (let k = first[q], end = first[q + 1]; k < end; k++) {
                    const m = list[k], d = (P[3 * m] - x) ** 2 + (P[3 * m + 1] - y) ** 2 + (P[3 * m + 2] - z) ** 2 + 2.5e-5; if (got && many === K && 1.001 < much[K - 1] * d) continue;
                    const s = 5 * m; let aff = 0; aff += Math.min(g0, SB[s]); aff += Math.min(g1, SB[s + 1]); aff += Math.min(g2, SB[s + 2]); aff += Math.min(g3, SB[s + 3]); aff += Math.min(g4, SB[s + 4]); if (aff < 0.05) continue; got = true;
                    const t = aff * aff / d; if (many === K && !(t > much[K - 1])) continue; let p = many < K ? many++ : K - 1; while (p > 0 && much[p - 1] < t) { much[p] = much[p - 1]; whom[p] = whom[p - 1]; p--; } much[p] = t; whom[p] = m;
                } } } }
        if (!many) { far++; continue; }
        let tot = 0; for (let k = 0; k < many; k++) tot += much[k]; for (let k = 0; k < many; k++) { idx[K * i + k] = whom[k]; wt[K * i + k] = much[k] / tot; }
    }

    if (due(4)) yield; const w = ID.weldIds(G, n, 1e6), F = cut.lists[0].array, deg = new Int32Array(w.nw + 1), E = []; let room = 6; while (1 << room < 2 * F.length) room++; const met = new Int32Array(1 << room).fill(-1), last = met.length - 1;
    for (let t = 0; t < F.length; t += 3) for (let e = 0; e < 3; e++) { let a = w.wid[F[t + e]], c = w.wid[F[t + (e + 1) % 3]]; if (a === c) continue; if (a > c) [a, c] = [c, a]; const k = a * w.nw + c; let h = Math.imul(k, 0x9E3779B1) >>> (32 - room); while (met[h] >= 0 && met[h] !== k) h = (h + 1) & last; if (met[h] < 0) { met[h] = k; E.push(a, c); deg[a + 1]++; deg[c + 1]++; } }
    for (let i = 0; i < w.nw; i++) deg[i + 1] += deg[i];
    const nbr = new Int32Array(E.length), fill = Int32Array.from(deg.subarray(0, w.nw)), cnt = new Float64Array(w.nw); for (let k = 0; k < E.length; k += 2) { nbr[fill[E[k]]++] = E[k + 1]; nbr[fill[E[k + 1]]++] = E[k]; } for (let i = 0; i < n; i++) cnt[w.wid[i]] += 1;

    let skirt = null; if (cut.skirt) { if (due(3)) yield; const R = yield* ringsOf(b, SB), loose = new Float32Array(w.nw), at = new Float32Array(2 * w.nw); for (let i = 0; i < n; i++) { const q = w.wid[i], y = G[3 * i + 1], s = cut.pit.getZ(i); loose[q] = Math.max(loose[q], idx[K * i] < 0 ? 1 : s * s * (3 - 2 * s)); at[2 * q] = y; at[2 * q + 1] = dirOf(G[3 * i], G[3 * i + 2] - R.mid[Math.min(R.rows - 1, Math.max(0, Math.round(y / ROW)))]); } skirt = { R, loose, at }; }

    if (due(3)) yield; const THICK = (cut.own.layer ?? 3) > 2 ? 0.014 : 0.007, at = new Float32Array(3 * w.nw), look = new Float32Array(3 * w.nw), piece = Int32Array.from({ length: w.nw }, (_, i) => i), root = (i) => { while (piece[i] !== i) i = piece[i] = piece[piece[i]]; return i; }, N = cut.nrm0, S = b.nrm0, inner = new Uint8Array(n), mate = [], from = new Int32Array(w.nw + 1);
    for (let i = 0; i < n; i++) { const q = w.wid[i], v = 3 * idx[K * i]; for (let c = 0; c < 3; c++) { at[3 * q + c] = G[3 * i + c]; look[3 * q + c] += N[3 * i + c]; } if (cut.pit.getW(i) > 0.5 || (v >= 0 && S && N[3 * i] * S[v] + N[3 * i + 1] * S[v + 1] + N[3 * i + 2] * S[v + 2] < -0.3)) inner[i] = 1; }
    for (let k = 0; k < E.length; k += 2) { const a = root(E[k]), c = root(E[k + 1]); if (a !== c) piece[a] = c; }
    const near = cellsOf(at, THICK), [na1, nb1, nc1] = near.dim; for (let q = 0; q < w.nw; q++) { if (!(q & 127) && due()) yield; const x = at[3 * q], y = at[3 * q + 1], z = at[3 * q + 2], u = Math.floor(x / THICK) - near.lo[0], v = Math.floor(y / THICK) - near.lo[1], s = Math.floor(z / THICK) - near.lo[2], own = root(q);
        for (let e = Math.max(0, u - 1); e <= Math.min(na1 - 1, u + 1); e++) for (let f = Math.max(0, v - 1); f <= Math.min(nb1 - 1, v + 1); f++) { const o = (e * nb1 + f) * nc1; for (let k = near.from[o + Math.max(0, s - 1)], end = near.from[o + Math.min(nc1 - 1, s + 1) + 1]; k < end; k++) { const m = near.no[k]; if (m !== q && (at[3 * m] - x) ** 2 + (at[3 * m + 1] - y) ** 2 + (at[3 * m + 2] - z) ** 2 < THICK * THICK && (root(m) !== own || look[3 * m] * look[3 * q] + look[3 * m + 1] * look[3 * q + 1] + look[3 * m + 2] * look[3 * q + 2] < 0)) mate.push(m); } }
        from[q + 1] = mate.length; }
    return (cut.bound = { base, K, idx, wt, far, wid: w.wid, nw: w.nw, start: deg, nbr, cnt, skirt, inner, mates: { from, list: Int32Array.from(mate) }, sewn: cut.own.sewn === undefined ? null : yield* sewnOn(cut, { at, wid: w.wid, nw: w.nw, idx, K, root, SG, S }), lain: cut.lies && lainOn(cut, b) });
}

function lainOn({ n, pos0: G, lies }, b) { const ids = [], off = [], o = new Float64Array(12); for (let i = 0; i < n; i++) if (lies.by[3 * i + 2] > 0) { skinAt(b.pos0, b.nrm0, lies, i, o); ids.push(i); for (let k = 3; k < 12; k += 3) off.push((G[3 * i] - o[0]) * o[k] + (G[3 * i + 1] - o[1]) * o[k + 1] + (G[3 * i + 2] - o[2]) * o[k + 2]); } return { ids: Int32Array.from(ids), off: Float64Array.from(off) }; }

function skinAt(P, N, { on, by }, i, o) {
    const a = 3 * on[3 * i], b = 3 * on[3 * i + 1], c = 3 * on[3 * i + 2], v = by[3 * i], w = by[3 * i + 1], u = 1 - v - w; for (let k = 0; k < 3; k++) { o[k] = u * P[a + k] + v * P[b + k] + w * P[c + k]; o[9 + k] = u * N[a + k] + v * N[b + k] + w * N[c + k]; o[3 + k] = P[b + k] - P[a + k]; }
    let l = Math.hypot(o[9], o[10], o[11]) || 1; for (let k = 9; k < 12; k++) o[k] /= l; const d = o[3] * o[9] + o[4] * o[10] + o[5] * o[11]; for (let k = 0; k < 3; k++) o[3 + k] -= d * o[9 + k]; l = Math.hypot(o[3], o[4], o[5]) || 1; for (let k = 3; k < 6; k++) o[k] /= l;
    o[6] = o[10] * o[5] - o[11] * o[4]; o[7] = o[11] * o[3] - o[9] * o[5]; o[8] = o[9] * o[4] - o[10] * o[3];
}

const GIVES = 0.35;
function lieDown(g, b) {
    const { ids, off } = g.cut.bound.lain, { lies, pos0: G } = g.cut, P = g.r.pos.array, n = ids.length, F = new Float64Array(12 * n), o = new Float64Array(12), p = [0, 0, 0]; for (let e = 0; e < n; e++) { skinAt(b.pos.array, b.nrm.array, lies, ids[e], o); F.set(o, 12 * e); }
    for (let e = 0; e < n; e++) {
        const i = ids[e], f = 12 * e, m = lies.by[3 * i + 2]; for (let k = 0; k < 3; k++) p[k] = F[f + k] + off[3 * e] * F[f + 3 + k] + off[3 * e + 1] * F[f + 6 + k] + off[3 * e + 2] * F[f + 9 + k];
        const d = (1 - GIVES) * (G[3 * i] - p[0]), up = d * F[f + 9]; p[0] += d; for (let k = 0; k < 3; k++) p[k] -= up * F[f + 9 + k]; let s = f, l = Infinity;
        for (let q = 0; q < 12 * n; q += 12) { const x = p[0] - F[q], y = p[1] - F[q + 1], z = p[2] - F[q + 2], r = x * x + y * y + z * z; if (r < l) { l = r; s = q; } }
        const h = off[3 * e + 2] - (p[0] - F[s]) * F[s + 9] - (p[1] - F[s + 1]) * F[s + 10] - (p[2] - F[s + 2]) * F[s + 11]; for (let k = 0; k < 3; k++) P[3 * i + k] += m * (p[k] + h * F[s + 9 + k] - P[3 * i + k]);
    }
}

const PRESSED = 0.008, TOGETHER = 0.022, HOLDS = [0.005, 0.024];
function* sewnOn(cut, { at, wid, nw, idx, K, root, SG, S }) {
    const n = cut.n, F = cut.lists[0].array, R = TOGETHER, area = new Float32Array(nw).fill(1e-7), limb = new Float32Array(5 * nw), P = at; for (let i = 0; i < n; i++) for (let c = 0; c < 5; c++) limb[5 * wid[i] + c] = SG[5 * i + c];
    for (let t = 0; t < F.length; t += 3) { const a = 3 * wid[F[t]], b = 3 * wid[F[t + 1]], c = 3 * wid[F[t + 2]], u = P[b] - P[a], v = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2], x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2], s = Math.hypot(v * z - w * y, w * x - u * z, u * y - v * x) / 6; area[a / 3] += s; area[b / 3] += s; area[c / 3] += s; } if (due(2)) yield;
    const near = cellsOf(at, R), [na, nb, nc] = near.dim, from = new Int32Array(nw + 1), list = [], share = [];
    for (let q = 0; q < nw; q++) {
        if (!(q & 31) && due()) yield; const x = at[3 * q], y = at[3 * q + 1], z = at[3 * q + 2], u = Math.floor(x / R) - near.lo[0], v = Math.floor(y / R) - near.lo[1], s = Math.floor(z / R) - near.lo[2], first = list.length; let t = 0;
        for (let e = Math.max(0, u - 1); e <= Math.min(na - 1, u + 1); e++) for (let f = Math.max(0, v - 1); f <= Math.min(nb - 1, v + 1); f++) { const o = (e * nb + f) * nc; for (let k = near.from[o + Math.max(0, s - 1)], end = near.from[o + Math.min(nc - 1, s + 1) + 1]; k < end; k++) {
            const m = near.no[k], d = (at[3 * m] - x) ** 2 + (at[3 * m + 1] - y) ** 2 + (at[3 * m + 2] - z) ** 2; if (d >= R * R) continue; let a = 0; for (let c = 0; c < 5; c++) a += Math.min(limb[5 * q + c], limb[5 * m + c]); if (a < 0.05) continue; const g = (1 - d / (R * R)) ** 2 * a * area[m]; list.push(m); share.push(g); t += g; } }
        for (let k = first; k < list.length; k++) share[k] /= t; from[q + 1] = list.length;
    }

    const most = cut.own.sewn, stiff = []; if (most > 0) {
        const { I, W } = asFiled(cut), by = new Map(); for (let i = 0; i < n; i++) { const q = wid[i], r = root(q), g = by.get(r) ?? by.set(r, { hard: true, on: i, q: new Set(), lo: [9, 9, 9], hi: [-9, -9, -9] }).get(r), w = cut.pit.getW(i); g.q.add(q); if (w < 0.5 || w > 1.5) g.hard = false; for (let c = 0; c < 4 && g.hard; c++) if (I[4 * i + c] !== I[4 * g.on + c] || W[4 * i + c] !== W[4 * g.on + c]) g.hard = false; for (let c = 0; c < 3; c++) { g.lo[c] = Math.min(g.lo[c], at[3 * q + c]); g.hi[c] = Math.max(g.hi[c], at[3 * q + c]); } }
        if (due(2)) yield; for (const g of [...by.values()].filter((g) => g.hard && g.q.size > 3 && Math.max(...g.hi.map((x, c) => x - g.lo[c])) <= most).sort((a, b) => b.q.size - a.q.size)) { const o = stiff.find((s) => [0, 1, 2].every((c) => g.lo[c] < s.hi[c] + 0.001 && g.hi[c] > s.lo[c] - 0.001) && [0, 1, 2, 3].every((c) => I[4 * g.on + c] === I[4 * s.on + c] && W[4 * g.on + c] === W[4 * s.on + c])); if (!o) { stiff.push(g); continue; } for (const q of g.q) o.q.add(q); for (let c = 0; c < 3; c++) { o.lo[c] = Math.min(o.lo[c], g.lo[c]); o.hi[c] = Math.max(o.hi[c], g.hi[c]); } }

        const own = new Map(); stiff.forEach((g, k) => { for (const q of g.q) own.set(q, k); g.tri = []; }); for (let t = 0; t < F.length; t += 3) { const a = wid[F[t]], b = wid[F[t + 1]], c = wid[F[t + 2]], k = own.get(a); if (k !== undefined && own.get(b) === k && own.get(c) === k) stiff[k].tri.push(a, b, c); }
        const pt = (q, a, b, c) => { const v = (i, j) => [at[3 * j] - at[3 * i], at[3 * j + 1] - at[3 * i + 1], at[3 * j + 2] - at[3 * i + 2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], ab = v(a, b), ac = v(a, c), ap = v(a, q), far = (s, r) => Math.hypot(ap[0] - s * ab[0] - r * ac[0], ap[1] - s * ab[1] - r * ac[1], ap[2] - s * ab[2] - r * ac[2]), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return far(0, 0); const bp = v(b, q), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return far(1, 0); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return far(d1 / (d1 - d3), 0);
            const cp = v(c, q), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return far(0, 1); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return far(0, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return far(1 - w, w); } const k = 1 / (va + vb + vc); return far(vb * k, vc * k); };
        for (const g of stiff) { g.q = Int32Array.from(g.q); g.by = []; const [lo, hi] = [g.lo, g.hi], first = g.q[0]; for (let q = 0; q < nw; q++) { if (own.has(q)) continue; if (!(q & 255) && due()) yield; let out = 0; for (let c = 0; c < 3; c++) out = Math.max(out, lo[c] - at[3 * q + c], at[3 * q + c] - hi[c]); if (out > HOLDS[1]) continue; let a = 0; for (let c = 0; c < 5; c++) a += Math.min(limb[5 * q + c], limb[5 * first + c]); if (a < 0.3) continue; let d = 9; for (let k = 0; k < g.tri.length; k += 3) { const x = pt(q, g.tri[k], g.tri[k + 1], g.tri[k + 2]); if (x < d) d = x; } if (d >= HOLDS[1]) continue; const s = Math.min(1, Math.max(0, (d - HOLDS[0]) / (HOLDS[1] - HOLDS[0]))); g.by.push(q, 1 - s * s * (3 - 2 * s)); } g.by = Float64Array.from(g.by); delete g.lo; delete g.hi; delete g.tri; }
    }

    let legs = null; if ((cut.own.layer ?? 3) === 2) { legs = new Float32Array(nw); for (let q = 0; q < nw; q++) legs[q] = Math.max(-1, Math.min(1, 4 * (limb[5 * q + 1] - limb[5 * q + 2]))); }
    return { legs, at: Float32Array.from(at), from, list: nw < 65536 ? Uint16Array.from(list) : Uint32Array.from(list), share: Float32Array.from(share), stiff };
}

function together(g) {
    const { legs, at, from, list, share, stiff } = g.cut.bound.sewn, { wid, nw } = g, n = g.r.n, P = g.r.pos.array, P0 = g.r.pos0; let M = new Float64Array(3 * nw), N = new Float64Array(3 * nw); for (let i = 0; i < n; i++) { const q = 3 * wid[i]; M[q] = P[3 * i] - P0[3 * i]; M[q + 1] = P[3 * i + 1] - P0[3 * i + 1]; M[q + 2] = P[3 * i + 2] - P0[3 * i + 2]; }
    for (let it = 0; it < 2; it++) { for (let q = 0; q < nw; q++) { let x = 0, y = 0, z = 0; for (let k = from[q], e = from[q + 1]; k < e; k++) { const m = 3 * list[k], s = share[k]; x += s * M[m]; y += s * M[m + 1]; z += s * M[m + 2]; } N[3 * q] = x; N[3 * q + 1] = y; N[3 * q + 2] = z; } [M, N] = [N, M]; }
    const ways = []; for (const { q: Q, by } of stiff) {
        const c0 = [0, 0, 0], c1 = [0, 0, 0], A = new Float64Array(9); for (const q of Q) for (let c = 0; c < 3; c++) { c0[c] += at[3 * q + c] / Q.length; c1[c] += (at[3 * q + c] + M[3 * q + c]) / Q.length; } for (const q of Q) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[3 * a + b] += (at[3 * q + a] + M[3 * q + a] - c1[a]) * (at[3 * q + b] - c0[b]);

        let [x, y, z, w] = [0, 0, 0, 1], O = null; const turn = () => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
        for (let it = 0; it < 24; it++) { O = turn(); let a = 0, b = 0, c = 0, d = 1e-12; for (let k = 0; k < 3; k++) { const r0 = O[k], r1 = O[3 + k], r2 = O[6 + k], a0 = A[k], a1 = A[3 + k], a2 = A[6 + k]; a += r1 * a2 - r2 * a1; b += r2 * a0 - r0 * a2; c += r0 * a1 - r1 * a0; d += r0 * a0 + r1 * a1 + r2 * a2; } a /= Math.abs(d); b /= Math.abs(d); c /= Math.abs(d); const l = Math.hypot(a, b, c); if (l < 1e-9) break; const s = Math.sin(l / 2) / l, p = Math.cos(l / 2), [i, j, k] = [a * s, b * s, c * s]; [x, y, z, w] = [p * x + i * w + j * z - k * y, p * y - i * z + j * w + k * x, p * z + i * y - j * x + k * w, p * w - i * x - j * y - k * z]; const e = Math.hypot(x, y, z, w); x /= e; y /= e; z /= e; w /= e; } O = turn();
        ways.push([Q, by, (q, k) => c1[k] + O[3 * k] * (at[3 * q] - c0[0]) + O[3 * k + 1] * (at[3 * q + 1] - c0[1]) + O[3 * k + 2] * (at[3 * q + 2] - c0[2]) - at[3 * q + k]]);
    }
    if (ways.length) { const all = new Float32Array(nw); for (const [, by] of ways) for (let k = 0; k < by.length; k += 2) all[by[k]] += by[k + 1]; N.set(M); for (let q = 0; q < nw; q++) if (all[q]) for (let k = 0; k < 3; k++) N[3 * q + k] *= 1 - Math.min(1, all[q]); for (const [Q, by, to] of ways) { for (const q of Q) for (let k = 0; k < 3; k++) N[3 * q + k] = to(q, k); for (let e = 0; e < by.length; e += 2) { const q = by[e], s = by[e + 1] / Math.max(1, all[q]); for (let k = 0; k < 3; k++) N[3 * q + k] += s * to(q, k); } } [M, N] = [N, M]; }
    if (legs) for (let q = 0; q < nw; q++) { const w = legs[q], s = Math.sign(w), a = s * at[3 * q], u = a + s * M[3 * q], d = a > 0.0005 ? Math.min(PRESSED, a) : 0.0005, top = a > 0.0005 ? d : a; if (!w || u >= top) continue; M[3 * q] += s * (top - d + d * Math.exp((u - top) / d) - u) * Math.abs(w); }
    for (let i = 0; i < n; i++) { const q = 3 * wid[i]; P[3 * i] = P0[3 * i] + M[q]; P[3 * i + 1] = P0[3 * i + 1] + M[q + 1]; P[3 * i + 2] = P0[3 * i + 2] + M[q + 2]; }
}

function made(cut, dye, body, sleeves = null, h = null) {
    const T = globalThis.THREE, { kind, own } = cut, swing = own.belt || own.hangs ? swingOf(h, body, cut.path.split('#')[0]) : null, hung = own.hangs ? sharesOf(cut) : cut, geo = new T.BufferGeometry(), pos = new T.BufferAttribute(cut.pos0.slice(), 3), nrm = new T.BufferAttribute(cut.nrm0.slice(), 3), layer = own.layer ?? 3;
    for (const [k, a] of [['position', pos], ['normal', nrm], ['uv', cut.uv], ['_pit', cut.pit], ['skinIndex', hung.skinIndex], ['skinWeight', hung.skinWeight]]) geo.setAttribute(k, a); geo.setAttribute('_sink', new T.BufferAttribute(new Float32Array(2 * cut.n), 2)); geo.setIndex(cut.lists[0]);
     geo.morphAttributes = { ...cut.morph }; geo.morphTargetsRelative = true;
    const mat = cut.fabric.make({ page: cut.page, tile: cut.fabric.tile, garment: own, dye, name: `cloth_${kind}`, kit: { matte, nearer, overThighs, overLegs, calm } }), mesh = new T.SkinnedMesh(geo, mat), U = mat.userData.garment.uniforms;
    mat.userData.lay?.(geo);
    mesh.name = `garment_${kind}`; mesh.userData.sewn = true; mesh.userData.layer = layer; if (layer === 2 && !cut.skirt && !mat.positionNode) mat.positionNode = overShoes(T, U);
    mesh.userData.levels = cut.lists; if (swing) swing.wear(mesh, cut, sleeves?.skeleton ?? body.skeleton); else mesh.bind(sleeves?.skeleton ?? body.skeleton, body.bindMatrix); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; if (U.nearer) { U.nearer.value = NEARER[layer] ?? 0.009; U.nearer.waist = U.thighs?.waist ?? U.hemsNow; }

    mat.receivedShadowPositionNode ??= shade(T, SHADE[layer] ?? 0.004); mat.castShadowPositionNode ??= shaded(T);
    if (own.sway) { mesh.morphTargetInfluences = new Array(geo.morphAttributes.position.length).fill(0); mesh.userData.sway = sway(mesh, own.sway, own.hangs ? body.skeleton : mesh.skeleton); shapesKeepHistory(mesh); mesh.userData.keepsHistory = true; }
    const legs = own.hangs?.round ? legsUnder(mesh, body, undefined, 0, swing.balls()) : legsUnder(mesh, body, undefined, own.lap); if (legs) mesh.userData.thighs = legs;
    const { K, idx, wt, far, wid, nw, start, nbr, cnt } = cut.bound, r = { mesh, geo, n: cut.n, pos, pos0: cut.pos0, nrm, nrm0: cut.nrm0, tan: null, tan0: null, moved: false };

    return { kind, path: cut.rack ?? cut.path, cut: cut.file ?? cut, mesh, sleeves, swing, r, K, idx, wt, far, wid, nw, start, nbr, cnt, carrier: steady(through(ID.carrierOf([{ r: { ...r, geo: { index: cut.lists[0] } }, wid }], nw)), cut, r) };
}

const SMOOTH = 8, LAMBDA = 0.6; let D = new Float64Array(0), E = D;

export const COLLAR = { STEEP: 0.45, SLOPE: [0.06, 0.45], RING: [0.13, 0.10, 0.05, 0.09], UNDER: 0.17, WIDE: 0.24, PASSES: 80, FRONT: 0.8, EDGE: 0.05 };
function ride(g, P0, B0) {
    const { nw, wid, start, nbr } = g, C = COLLAR, { from, list } = g.cut.bound.mates; if (!(C.PASSES > 0)) return 0;
    if (!g.about) {
        const R = new Float32Array(3 * nw); for (let i = 0; i < wid.length; i++) for (let a = 0; a < 3; a++) R[3 * wid[i] + a] = P0[3 * i + a]; let on = [], top = -9, ez = 0, m = 0; for (let k = 1; k < B0.length; k += 3) if (B0[k] > top) top = B0[k]; for (let k = 1; k < B0.length; k += 3) if (B0[k] > top - 0.015) { ez += B0[k + 1]; m++; } ez /= m || 1; const ey = top - C.EDGE;
        const slope = new Float32Array(nw), soft = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)); { for (let q = 0; q < nw; q++) { const r = Math.hypot(R[3 * q], R[3 * q + 2] - ez), h = ey - R[3 * q + 1]; if (h < C.UNDER && r < C.WIDE) { on.push(q); slope[q] = Math.max(C.SLOPE[0] + (C.SLOPE[1] - C.SLOPE[0]) * Math.min(1, soft((r - C.RING[0]) / C.RING[1]) + soft((h - C.RING[2]) / C.RING[3])), C.SLOPE[0] + (C.FRONT - C.SLOPE[0]) * soft((R[3 * q + 2] - ez) / Math.max(1e-3, r) / 0.8)); } } } g.about = { R, on: Int32Array.from(on), slope };
    }
    const { R, on, slope } = g.about, far = (a, b) => Math.hypot(R[a] - R[b], R[a + 1] - R[b + 1], R[a + 2] - R[b + 2]); let steep = false;
    for (let i = 0; i < on.length && !steep; i++) { const a = 3 * on[i]; for (let k = start[on[i]]; k < start[on[i] + 1]; k++) { const b = 3 * nbr[k], l = far(a, b); if (l > 1e-3 && D[b + 1] - D[a + 1] > C.STEEP * l) { steep = true; break; } } } if (!steep) return 0;
    let it = 0; for (; it < C.PASSES; it++) {
        let most = 0; const up = it & 1; for (let i = 0; i < on.length; i++) { const q = on[up ? on.length - 1 - i : i], a = 3 * q; let y = D[a + 1]; for (let k = start[q]; k < start[q + 1]; k++) { const b = 3 * nbr[k], v = D[b + 1] - slope[q] * far(a, b); if (v > y) y = v; } for (let k = from[q]; k < from[q + 1]; k++) { const b = 3 * list[k], v = D[b + 1] - 5e-4 - slope[q] * far(a, b); if (v > y) y = v; } if (y - D[a + 1] > most) most = y - D[a + 1]; D[a + 1] = y; }
        if (most < 1e-5) break;
    }
    return it;
}

const FRAIL = Math.cos(45 / 57.29578), SWUNG = Math.cos(35 / 57.29578), STAYED = Math.cos(20 / 57.29578);
function steady(base, cut, r) {
    const { wid, nw, start, nbr } = cut.bound, P = r.pos0, N0 = r.nrm0, F = cut.lists[0].array; if (!N0) return base; let frail = cut.bound.frail;
    if (!frail) {
        const A = new Float64Array(3 * nw); for (let t = 0; t < F.length; t += 3) { const a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2], u = P[b] - P[a], v = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2], x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2], n = [v * z - w * y, w * x - u * z, u * y - v * x]; for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) A[3 * wid[F[t + k]] + e] += n[e]; }
        const sure = new Int32Array(nw).fill(-1), ids = []; for (let i = 0; i < r.n; i++) { const q = 3 * wid[i], h = Math.hypot(N0[3 * i], N0[3 * i + 1], N0[3 * i + 2]), l = Math.hypot(A[q], A[q + 1], A[q + 2]) * h; if (h < 0.5) continue;                                                   if (l > 0 && A[q] * N0[3 * i] + A[q + 1] * N0[3 * i + 1] + A[q + 2] * N0[3 * i + 2] < FRAIL * l) ids.push(i); else if (sure[wid[i]] < 0) sure[wid[i]] = i; }
        frail = cut.bound.frail = { ids, sure };
    }
    const { ids, sure } = frail; if (!ids.length) return base; let swung = [];
    const turn = (N, i) => { const o = 3 * i; return (N[o] * N0[o] + N[o + 1] * N0[o + 1] + N[o + 2] * N0[o + 2]) / (Math.hypot(N[o], N[o + 1], N[o + 2]) * Math.hypot(N0[o], N0[o + 1], N0[o + 2]) || 1); }, round = (i) => { const l = []; for (let k = start[wid[i]]; k < start[wid[i] + 1]; k++) if (sure[nbr[k]] >= 0) l.push(sure[nbr[k]]); return l; };
    const look = () => { const N = r.nrm.array; swung = ids.filter((i) => { if (turn(N, i) > SWUNG) return false; const l = round(i); return l.length > 0 && l.reduce((a, j) => a + turn(N, j), 0) / l.length > STAYED; }); };
    const mend = () => { const N = r.nrm.array; for (const i of swung) { const o = 3 * i, l = round(i), d = [0, 0, 0]; for (const j of l) for (let c = 0; c < 3; c++) d[c] += (N[3 * j + c] - N0[3 * j + c]) / l.length; const x = N0[o] + d[0], y = N0[o + 1] + d[1], z = N0[o + 2] + d[2], h = Math.hypot(x, y, z) || 1; N[o] = x / h; N[o + 1] = y / h; N[o + 2] = z / h; } if (swung.length) r.nrm.needsUpdate = true; };
    const after = (changed) => { if (r.placed) { r.placed = false; if (changed) look(); else swung = []; } if (changed) mend(); };
    return { nw: base.nw, apply(changed, plain) { base.apply(changed, plain); after(changed); }, * steps(changed, plain) { yield* base.steps(changed, plain); after(changed); } };
}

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
        g.rode = ride(g, P0, B0);
        for (let i = 0; i < r.n; i++) { const q = 3 * wid[i]; P[3 * i] = P0[3 * i] + D[q]; P[3 * i + 1] = P0[3 * i + 1] + D[q + 1]; P[3 * i + 2] = P0[3 * i + 2] + D[q + 2]; }
        settle(g, b);
        if (g.cut.bound.sewn) together(g);
        if (g.cut.bound.lain) lieDown(g, b);
    }
    r.pos.needsUpdate = true; r.moved = b.moved; r.placed = true; g.carrier.apply(b.moved);
}

export const ARM_ROOM = { tee: 3.5, longsleeve: 3, shirt: 3, sweatshirt: 4, hoodie: 4.5, jumper: 4.5, knit: 4.5, denimjacket: 5, rainshell: 5 };
function armRoom(h, on) { const U = h.vrm?.scene?.userData; if (!U) return; U.armCloth = Math.max(0, ...on.map((g) => g.cut.own.armsRest ?? g.cut.own.arms ?? ARM_ROOM[g.kind] ?? 0)); U.armDrivers?.setClothDeg?.(U.armCloth); U.armDrivers?.setWorn?.(on.map((g) => g.mesh).filter((m) => m?.isSkinnedMesh));                   }

export function closet({ h, sex, body, names, ladder = () => null, asBuilt = (f) => f(), hair = null }) {
    const skin = covers(body), base = jointsOf(body), S = { on: [], coming: [], lift: 0, plan: null, hems: null, turns: 0, rack: new Map() };
    for (const o of body.parent.children) if (o !== body && o.isMesh && o.geometry === body.geometry) skin.hook(o);
    Object.defineProperty(skin.hook, 'hidden', { get: () => skin.hidden });
    let asked = 0, gone = false, rest = null, laid = null;

    const record = () => h._identity?.recOf('skin_BODY') ?? (rest ??= (({ position: pos, normal: nrm }) => ({ mesh: body, n: pos.count, pos, nrm, pos0: pos.array.slice(), nrm0: nrm.array.slice(), moved: false }))(body.geometry.attributes));

    function* laying(on, plan) { const b = record(), fits = []; for (const g of on) { place(g, b); fits.push(g.mesh.userData.thighs?.find(layerOf(g) > 2 ? on.find((x) => layerOf(x) === 2 && !x.cut.skirt) : null, on.filter((x) => layerOf(x) > 2 && layerOf(x) < layerOf(g)).length)); if (due(4)) yield; } for (const g of on) if (g.cut.own.hangs) { const out = on.filter((x) => layerOf(x) > layerOf(g)); if (out.length) pressedUnder(g, out); } yield* layering(on, plan, body, b); return { fits, flesh: fleshOf(plan, body) }; }
    const worn = ({ fits, flesh }) => { S.turns++; S.on.forEach((g, i) => { if (fits[i]) g.mesh.userData.thighs.take(fits[i]); }); S.hems = hemsOver(S.on, body, base, S.plan); skin.press(flesh); laid = Float32Array.from(record().pos.array); hair?.wear(S.on); ink?.fit(S.on); };
    const lay = () => worn(through(laying(S.on, S.plan)));

    const follow = () => { S.turns++; if (!S.on.length) return; const B = record().pos.array; if (laid?.length === B.length) { let i = 0; while (i < B.length && B[i] === laid[i]) i++; if (i === B.length) return; } lay(); };

    function* aside(on, plan, locks_ = hair) {
        const turns = S.turns, was = asBuilt(() => record().pos.array.slice()), A = on.flatMap((g) => [g.r.pos, g.r.nrm]), own = A.map((a) => a.array.slice()), moved = on.map((g) => g.r.moved);
        const lent = (f) => { const live = A.map((a) => [a.array, a.version]), m = on.map((g) => g.r.moved); A.forEach((a, i) => { a.array = own[i]; }); on.forEach((g, i) => { g.r.moved = moved[i]; }); try { return asBuilt(f); } finally { A.forEach((a, i) => { own[i] = a.array; [a.array, a.version] = live[i]; }); on.forEach((g, i) => { moved[i] = g.r.moved; g.r.moved = m[i]; }); } };
        const run = function* (it) { for (;;) { if (S.turns !== turns) { it.return(); return null; } const r = lent(() => it.next()); if (r.done) return r.value; yield; } };
        const found = yield* run(laying(on, plan)); if (!found) return null; yield* hemsKnow(on, body, base, plan); const locks = locks_?.aside ? yield* run(locks_.aside(on)) : null;
        return { on() { const p = record().pos.array; if (S.turns !== turns || p.length !== was.length) return false; for (let i = 0; i < p.length; i++) if (p[i] !== was[i]) return false; A.forEach((a, i) => { a.array = own[i]; a.needsUpdate = true; }); on.forEach((g, i) => { g.r.moved = moved[i]; g.r.geo.boundingBox = g.r.geo.boundingSphere = null; }); worn(found); return true; }, hair: () => locks?.() ?? false };
    }

    function* combed(over) {
        const on = S.on, turns = S.turns, fit = over && on.length ? yield* over.ready(on) : null, hood = !!fit?.hoods?.some(Boolean); let beside = null, locks = null;
        if (due(Infinity) && fit && S.turns === turns) { if (hood) beside = yield* aside(on, S.plan, over); else { over.wear(on); locks = yield* over.aside(on); } }
        return (anew = false) => {
            hair?.lift(); hair = over; if (!over || !S.on.length) return; if (anew || S.on !== on || S.turns !== turns) beside = locks = null;
            if (hood) { const r = asBuilt(() => { const r = beside?.on() ?? false; if (!r) lay(); return r; }); update(); if (!(r && beside.hair())) over.again(); } else { over.wear(S.on); if (!locks?.()) over.again(); }
        };
    }

    const MOST = 8, hangs = (g) => { g.mesh.removeFromParent(); g.swing?.leave(); S.rack.delete(g.path); S.rack.set(g.path, g); for (const [k, x] of S.rack) if (S.rack.size > MOST) { S.rack.delete(k); free(x); } };
    let ink = null; const onIt = (word) => (o, how) => { const w = wears() ?? {}, had = whole(w[word]), x = whole(o); return h.dress({ ...w, [word]: ink?.say(had, x, word) ?? { ...had, ...x } }, how); }; h.print = onIt('print'); h.patch = onIt('patch');
    const free = (g) => { ink?.free(g); g.mesh.removeFromParent(); g.swing?.leave(); g.mesh.geometry.dispose(); g.mesh.material.dispose(); };
    let glow = GLOW; const shine = (o) => { recolour([...S.on, ...S.coming], o);                   if (o && typeof o === 'object' && o.glow !== undefined) glow = o.glow ? hex(o.glow) : 0; for (const c of lamps([...S.on, ...S.coming])) c.set(glow); };
    let print = null; const stamp = (o) => { if (o && typeof o === 'object' && o.print !== undefined) print = printOf(o.print); const p = PRINTS[print]; for (const u of printed([...S.on, ...S.coming])) { u.print.value = p ? 1 : 0; if (p) for (const k of ['blossom', 'leaf', 'heart']) u[k].value.set(p[k]); } };
    const wears = () => (S.on.length ? { ...wornCloth(S.on), wear: S.on.map((g) => g.kind).filter((k) => !WHOLE[k]), dye: Object.fromEntries(S.on.filter((g) => !WHOLE[g.kind]).map((g) => [g.kind, g.mesh.material.userData.garment.uniforms.dye.value.getHex()])), ...(lamps(S.on).length ? { glow } : {}), ...(print && printed(S.on).length ? { print } : {}), ...ink?.worn(S.on, printed(S.on).length ? print : null, PRINTED) } : null);
    const said = new Map();
    const dye = (o) => { if (PRINTS[o?.print]) o = { ...Object.fromEntries(PRINTED.map((k) => [k, ground(k, o)])), ...o }; for (const [k, c] of Object.entries(o || {})) if (c != null) said.set(k, [asked, hex(c)]); for (const g of [...S.on, ...S.coming]) { const c = o?.[wholeOf(g.kind)]; if (c != null) g.mesh.material.userData.garment.uniforms.dye.value.set(hex(c)); } shine(o); stamp(o); return wears(); };

    const barefoot = () => { const l = S.on.map((g) => [g.mesh, g.mesh.parent]); for (const [m] of l) m.removeFromParent(); return () => { for (const [m, p] of l) if (!m.parent) p?.add(m); }; };

    let clock = 0, beat = 0; const update = (t) => { if (t !== undefined) clock = t; skin.whole(); beat++; for (const g of S.on) { g.sleeves?.step(beat); g.mesh.userData.sway?.(); if (g.cut.own.hangs) g.swing.step(g.mesh, clock, beat); else g.mesh.userData.thighs?.move(); const c = g.mesh.material.userData.garment.uniforms.time; if (c) c.value = clock; } S.hems?.(); };
    function* steps(o, { ready = null, seen = null } = {}) {
        const none = notYet(sex, o); if (none.length) { sayNotYet(sex, none, sex === 'F' ? 'she stays dressed as she is' : 'he stays dressed as he is'); return false; }
        const no = clash(o); if (no) { console.warn(`[Bestiary] human: ${no.says}: ${sex === 'F' ? 'she stays dressed as she is' : 'he stays dressed as he is'}`); return false; }
        const cloths = saidOf(o, sex);
        const list = listFor(sex, o), me = ++asked, next = [], fresh = [], back = [], late = () => gone || me !== asked; let there = false;
        try {

        for (const w of list) {
            if (cloths[w.kind]) { w.woven = yield clothOf(cloths[w.kind].name, cloths[w.kind].how, w.path); w.path += rack(w.woven); }
            if (w.ink && !ink) ink = (yield import('./human_cloth_print.js')).printing(); const can = (g) => (g && (!w.ink || ink.has(g, w.ink)) ? g : null);
            const old = can(S.on.find((g) => g.path === w.path)) ?? can(S.rack.get(w.path)); if (old && w.ink) yield ink.ready(old, w.ink); if (old) { next.push([old, w.dye]); if (!S.on.includes(old)) back.push(old); continue; }
            const cut = yield cutOf(w.kind, w.path, body, base); if (due(3)) yield; yield* asBuilt(() => boundTo(cut, record())); if (due(8)) yield; if (late()) return false;
            const g = made(cut, w.dye, body, cut.sleeves ? sleevesOf(h, body, cut) : null, h); next.push([g, w.dye]); fresh.push(g); if (w.ink) yield ink.ready(g, w.ink);
        }
        next.sort((a, b) => layerOf(a[0]) - layerOf(b[0]));
        for (const [g] of next) if (WHOLE[g.kind] || PARTS[g.kind]) yield* asBuilt(() => planFor([g.cut], record(), base, sex));
        const plan = hangsFree(yield* asBuilt(() => planFor(next.map((x) => x[0].cut), record(), base, sex)), next.map((x) => x[0].cut)), lists = plan.each.map((e) => e.lists);
        if (hair) yield* hair.ready(next.map((x) => x[0]));
        if (late()) return false;

        let hosts = null; if (ready && fresh.length) { for (const g of fresh) body.parent.add(g.mesh); S.coming = fresh; hosts = Promise.resolve(ready(fresh.map((g) => g.mesh), h)); hosts.catch(() => {}); }
        const same = !fresh.length && !back.length && next.length === S.on.length, beside = due(Infinity) && next.length && !same ? yield* aside(next.map((x) => x[0]), plan) : null; if (late()) return false;
        if (hosts && ((yield hosts) === false || late())) return false;

        for (const w of list) if (w.woven) { const g = next.find((x) => x[0].path === w.path)?.[0]; if (g) put(g.mesh.material.userData.garment.uniforms, w.woven); }
        const off = S.on.filter((g) => !next.some((x) => x[0] === g)), tint = ([g, colour]) => { const s = said.get(wholeOf(g.kind)); g.mesh.material.userData.garment.uniforms.dye.value.set(s?.[0] === me ? s[1] : colour); };
        ink?.set(next.map(([g]) => [g, list.find((w) => w.path === g.path).ink]));
        if (!off.length && !fresh.length && !back.length) { there = true; next.forEach(tint); shine(o); stamp({ print: o?.print ?? null }); seen?.([], []); return wears() ?? {}; }
        S.on = next.map((x) => x[0]); S.plan = plan; S.coming = []; there = true;
        for (const g of [...fresh, ...back]) { S.rack.delete(g.path); if (!g.mesh.parent) body.parent.add(g.mesh); g.swing?.come(); }
        shine(o); stamp({ print: o?.print ?? null });
        next.forEach(([g, colour], i) => { const k = g.mesh.geometry.attributes._sink, { sink: d, high: u } = plan.each[i], tail = tailOf(next.map((x) => x[0].cut), i); for (let v = 0; v < k.count; v++) {                          k.array[2 * v] = (d ? d[v] : 0) + (g.cut.low ? g.cut.low[v] : 0);
            k.array[2 * v + 1] = (u ? u[v] : 0) + tail; } k.needsUpdate = true; g.mesh.geometry.setIndex(lists[i][0]); g.mesh.userData.levels = lists[i]; tint([g, colour]); names[g.kind] = g.mesh.material; ladder()?.wear(g.mesh); });
        S.lift = Math.max(0, ...S.on.map((g) => g.cut.own.lift ?? 0)); armRoom(h, S.on);
        const drawn = skin.set(plan.skin ? [plan.skin] : S.on.map((g) => g.cut));
        const on = asBuilt(() => { const r = beside?.on() ?? false; if (!r) lay(); return r; }); update(); if (!(on && beside.hair())) hair?.again();
        for (const g of off) { ladder()?.leave(g.mesh); if (names[g.kind] === g.mesh.material) delete names[g.kind]; }
        const keep = seen?.(fresh.map((g) => g.mesh), off.map((g) => g.mesh)); for (const g of off) if (Array.isArray(keep) && keep.includes(g.mesh)) hangs(g); else free(g);
        S.say = S.on.map((g, i) => { const now = lists[i][0].count / 3, was = g.cut.lists[0].count / 3; return `'${g.kind}' on ${now} triangles${now < was ? ` (${was - now} lie under what is worn over it)` : ''} (lighter: ${lists[i].slice(1).map((a) => a.count / 3).join(', ')})`; }).concat(S.on.length ? [`${(body.geometry.index.count - drawn) / 3} of the skin's triangles lie under it and are not drawn`] : []).join('; ');
        return wears() ?? {};
        } finally { if (!there) { for (const g of fresh) free(g); S.coming = []; } }
    }
    return { steps, combed, dye, wears, update, follow, barefoot, covers: skin.hook, uncovers: skin.forget, kit: { nearer, overThighs, overLegs, shaded, shade: (T, o) => shade(T, SHADE[o.userData.layer] ?? 0.004) }, get lift() { return S.lift; }, get say() { return S.say ?? ''; }, get meshes() { return S.on.map((g) => g.mesh); }, get coming() { return S.coming.map((g) => g.mesh); }, get rack() { return [...S.rack.values()].map((g) => g.mesh); }, dispose() { gone = true; asked++; for (const g of S.rack.values()) free(g); S.rack.clear(); ink?.dispose(); } };
}
