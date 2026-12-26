// antlers.js: A SMALL CROWN OF ANTLERS ON A SMALL HEAD: a roebuck's six points at a hare's scale, 74 mm over the burr, in hard bone (a burr of knobs, pearled below, furrowed, worn to ivory at the ends) or weeks earlier in velvet. No two sides alike.
//
//     const a = await wearAntlers(creature, { as: 'desert_cottontail', velvet: 0 });        create({ remix: 'jackalope' }) does it (remixes.js)
//     a.group; a.levels; a.tint.value.set(0x..); a.remove();        a.tips(): where the ends of beams and tines are now, in the world (for a film's camera, for whoever wants to test what they touch)
//
// HOW THEY GROW OUT OF HIM: 1 the seat is looked for on his skin AS IT IS TODAY, along the root's own line; nothing here knows him by a number of points or by a name of a mesh, and what is not found is said aloud. 2 two stalks rise from his own skin (the
// pedicles, a part of the brow's bone on a deer): its triangles round the place, cut finer and drawn up along the root, with his page and every word his skin carries, so his painted coat runs up to the burr without a border. 3 the cards of his coat that stood
// there go up with the skin under them, each as a stiff little thing; those that would stand inside the antler are folded into their feet. 4 locks of his own coat run up the stalk to the burr's lower edge, in the colour of the very place they grow from. 5 the
// bone itself goes on inside the stalk and into the skull: also from afar, where the stalks are not drawn, nothing stands in the air.
// HE KEEPS ALL HE HAS: the ears' own rest gets room if the seat asks for it (`ear`: { out, back, turn } degrees, as horns.js does it); every play of the ears goes on on top of it. Tested in all his stances and gaits, skin and hair.
import { parseShared, fileBytes } from './gltf_cache.js';
import { bodyLevels } from './body_lod.js';
import { trueMotionOf } from './true_motion.js';
const THREE = globalThis.THREE;
const PATH = 'work/bestiary/animals_in_progress/models/jackalope_antlers_WIP.glb';
// SEATS, in the stance of his file (metres: x his left, y up, z ahead), for his left one; the right one is laid over the middle. A new wearer needs a row here (or the same words in the call).
//   at      where the middle line of the root goes through his skin, to a few millimetres (it is looked for from there)          out, back   how the root leans, degrees          turn   round its own line: which way the front tine looks, + outward
//   size    1: 74 mm over the burr          stalk   { high: how far the burr's crest stands over his skin, wide: the stalk's half width under it, foot: how far out on his skin it begins }, metres          bias   his levels' measure against the picture (body_lod.js)
export const SEATS = {
    desert_cottontail: { at: [0.0092, 0.1865, 0.1960], out: 5, back: 2, turn: -8, size: 1, stalk: { high: 0.0078, wide: 0.0042, foot: 0.0100 }, ear: null, bias: 4.2 },
};
const V3 = THREE.Vector3, M4 = THREE.Matrix4, R = Math.PI / 180, TAU = 2 * Math.PI;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const say = (words) => console.warn(`[antlers] ${words}`);

export async function wearAntlers(creature, o = {}) {
    const path = o.path ?? PATH, gltf = await parseShared(fileBytes(path), path), rec = gltf.parser.json.extras.bestiary, who = o.as ?? creature.manifest?.species, f = { ...(SEATS[who] ?? {}), ...o };
    if (!f.at) throw new Error(`wearAntlers: no seat for '${who}' (there is one for ${Object.keys(SEATS).join(', ')}): give { at, out, back, size, stalk }`);
    let bone = null, rest = null, skel = null; const skins = [];
    creature.group.traverse((q) => { if (!q.isSkinnedMesh) return; skins.push(q); if (bone) return; const i = q.skeleton.bones.findIndex((b) => b.name === (f.on ?? 'head')); if (i >= 0) { bone = q.skeleton.bones[i]; skel = q.skeleton; rest = skel.boneInverses[i].clone().invert(); } });
    if (!bone) throw new Error(`wearAntlers: he has no joint called ${f.on ?? 'head'}`);
    const kind = f.velvet ? 'velvet' : 'hard', size = f.size ?? 1, tint = THREE.uniform(new THREE.Color(f.tint ?? 0xffffff)), group = new THREE.Group(), unrest = rest.clone().invert();
    group.name = 'antlers'; group.matrixAutoUpdate = false; group.userData.wornPart = rec.part;
    // ---- where each stands: its root's line leaned out and back and turned about itself; along that line his skin is looked for (what he is dressed in, not his hair, not his eyes); the burr stands `high` over it
    const st = Object.fromEntries(Object.entries({ high: 0.0078, wide: 0.0042, foot: 0.010, ...(f.stalk || {}) }).map(([k, v]) => [k, v * size])), bare = skins.filter((q) => q.geometry.index && q.geometry.attributes.uv && !furOf(q.geometry) && !/eye/i.test(q.material?.name ?? ''));
    const seats = [1, -1].map((s) => {
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(f.back ?? 0) * R, 0, -s * (f.out ?? 0) * R, 'XYZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), s * (f.turn ?? 0) * R)), foot = new V3(s * f.at[0], f.at[1], f.at[2]), up = new V3(0, 1, 0).applyQuaternion(q), skin = skinAlong(bare, foot, up, 0.008 * size);
        if (skin) foot.copy(skin.at); else say(`no skin of his within 8 mm of the seat of the ${s > 0 ? 'left' : 'right'} antler: it stands where the numbers say, without a stalk. Measure the seat anew (SEATS, at the head of this file)`);
        return { s, foot, up, q, skin, M: new M4().compose(foot.clone().addScaledVector(up, st.high), q, new V3(size, size, size)) };
    });
    const ears = room(f.ear, skel, rest), meshes = []; gltf.scene.traverse((q) => { if (q.isMesh && q.name.startsWith(`antler_${kind}_`)) meshes.push(q); });
    for (const src of meshes) {
        const left = src.name.endsWith('_L'), g = src.geometry.clone(); g.userData = { ...src.geometry.userData };
        const mesh = new THREE.Mesh(g, dress(src.material, kind, tint)); mesh.name = src.name; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.matrix.copy(unrest).multiply(seats[left ? 0 : 1].M); group.add(mesh);
    }
    bone.add(group); group.matrixWorldNeedsUpdate = true;
    // ---- his skin, his hair
    const good = seats.filter((S) => S.skin), body = good[0]?.skin.mesh, own = f.stalks === false || !body ? null : stalks(body, good, st), coats = f.hair === false || !own ? [] : creature.coatCtl?.meshes ?? [];
    let cards = 0; for (const q of coats) cards += lift(q, own.move, good, st, rec.kinds[kind]);
    const ring = coats.length ? locks(coats, own, good, st, group.children, f.locks ?? 44) : null;
    const levels = await bodyLevels(gltf, group, { bias: f.bias ?? 4, ...(f.levels || {}) });
    // (the stalks go with the antlers' levels: finer, coarser, coarser still, and from afar the bone alone; the locks are for near by)
    if (levels && own) { const m = group.children[0], was = m.onBeforeRender; m.onBeforeRender = function (...a) { was?.apply(this, a); const l = levels.level; own.mesh.visible = l < 3; own.mesh.geometry.setDrawRange(...own.ranges[Math.min(l, 2)]); if (ring) ring.visible = l < 2; }; }
    trueMotionOf(creature.group);
    const ends = rec.kinds[kind].tips.map(([x, y, z]) => new V3(y * 1e-3, z * 1e-3, x * 1e-3));
    return { group, levels, tint, kind, record: rec, seats, stalk: own?.mesh ?? null, ring, cards, ears,
        tips() { const out = []; group.updateWorldMatrix(true, true); for (const q of group.children) for (const p of ends) { const v = p.clone(); if (q.name.endsWith('_R')) v.x = -v.x; out.push(v.applyMatrix4(q.matrixWorld)); } return out; },
        remove() { for (const [dad, ear, hold] of ears) { dad.add(ear); dad.remove(hold); } bone.remove(group); for (const q of [group, own?.mesh, ring]) if (q) { q.removeFromParent(); q.traverse((x) => { x.geometry?.dispose?.(); }); } } };
}

// a coat's cards carry these words of their own, a skin does not
const furOf = (g) => g.attributes._furdata ?? g.attributes.furData ?? null;
// the triangles of his nearest level
const rangeOf = (g) => { const n = g.index.count, r = g.drawRange; return [r.start || 0, Math.min(n, r.count === Infinity ? n : (r.start || 0) + r.count)]; };
// where a line through p goes through his skin, nearest to p; and whose skin that is
function skinAlong(skins, p, up, most) {
    const ray = new THREE.Ray(p.clone().addScaledVector(up, 4 * most), up.clone().negate()), v = [new V3(), new V3(), new V3()], hit = new V3(); let best = null;
    for (const mesh of skins) {
        const g = mesh.geometry, P = g.attributes.position, ix = g.index.array, [from, to] = rangeOf(g);
        for (let t = from; t + 2 < to; t += 3) { v[0].fromBufferAttribute(P, ix[t]); if (v[0].distanceToSquared(p) > 9e-4) continue; v[1].fromBufferAttribute(P, ix[t + 1]); v[2].fromBufferAttribute(P, ix[t + 2]); if (ray.intersectTriangle(v[0], v[1], v[2], false, hit)) { const d = hit.distanceTo(p); if (d < (best?.d ?? most)) best = { d, at: hit.clone(), mesh }; } }
    }
    return best;
}

// the ears' own rest, turned a little to make room: a joint between head and ear (horns.js)
function room(ear, skel, rest) {
    const ears = []; if (!ear) return ears;
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const b = skel.bones.find((q) => q.name === `ear_0_${sd}`), dad = b?.parent; if (!dad) { say(`he has no joint ear_0_${sd} to make room with`); continue; }
        const e = { out: 0, back: 0, turn: 0, ...ear }, q = (x, y, z, d) => new THREE.Quaternion().setFromAxisAngle(new V3(x, y, z), R * d), w = q(0, 0, 1, -s * e.out).multiply(q(1, 0, 0, -e.back)).multiply(q(0, 1, 0, s * e.turn)), di = skel.bones.indexOf(dad), h = new THREE.Quaternion().setFromRotationMatrix(new M4().extractRotation(di < 0 ? rest : skel.boneInverses[di].clone().invert())), own = h.clone().invert().multiply(w).multiply(h), hold = new THREE.Group();
        hold.name = `ear_rest_${sd}`; hold.quaternion.copy(own); hold.position.copy(b.position).sub(b.position.clone().applyQuaternion(own)); dad.add(hold); hold.add(b); ears.push([dad, b, hold]);
    }
    return ears;
}

// bone: his page as it is; velvet: the same with a short soft glow at its rim, where the light goes through its hairs
function dress(m, kind, tint) {
    const mat = kind === 'velvet' ? new THREE.MeshPhysicalNodeMaterial({ metalness: 0, specularIntensity: 0.3 }) : new THREE.MeshStandardNodeMaterial({ metalness: 0 }), uv = THREE.uv();
    m.map.colorSpace = THREE.SRGBColorSpace; for (const t of [m.normalMap, m.roughnessMap]) t.colorSpace = THREE.NoColorSpace; for (const t of [m.map, m.normalMap, m.roughnessMap]) { t.anisotropy = 16; t.needsUpdate = true; }
    const pack = THREE.texture(m.roughnessMap, uv), col = THREE.texture(m.map, uv).rgb.mul(tint);
    mat.normalNode = THREE.normalMap(THREE.texture(m.normalMap, uv)); mat.roughnessNode = pack.g.clamp(0.22, 1.0); mat.aoNode = pack.r; mat.name = `antler_${kind}`; mat.colorNode = col;
    if (kind === 'velvet') { const rim = THREE.float(1).sub(THREE.normalView.dot(THREE.positionViewDirection).abs()).clamp(0, 1); mat.colorNode = THREE.mix(col, col.mul(1.7).add(THREE.vec3(0.05, 0.042, 0.034)), rim.pow(2.2).mul(0.75)); mat.sheenNode = THREE.vec3(0.16, 0.13, 0.105); mat.sheenRoughnessNode = THREE.float(0.55); }
    return mat;
}

// ---- which seat a place belongs to: the nearer one; how far it lies from the root's line (r), and how high over the seat (h)
function near(seats, p, st, out) {
    let best = null;
    for (const S of seats) { const x = p.x - S.foot.x, y = p.y - S.foot.y, z = p.z - S.foot.z, h = x * S.up.x + y * S.up.y + z * S.up.z, ex = x - h * S.up.x, ey = y - h * S.up.y, ez = z - h * S.up.z, r = Math.sqrt(ex * ex + ey * ey + ez * ez); if (r < st.foot && h < 0.03 && h > -0.02 && (!best || r < best.r)) { best = out; best.S = S; best.r = r; best.h = h; best.e.set(ex, ey, ez); } }
    return best;
}
// how wide the stalk is and how high it stands at u (0 at its foot on his skin .. 1 in its middle): a soft slope, then the wall, then it closes inside the burr
const PLATEAU = 0.72;
const rises = (u, st) => { const a = Math.min(1, u / PLATEAU); return st.high * 1.02 * Math.pow(ss(0, 1, a), 0.92) * (a < 1 ? 1 : 1 + 0.10 * ss(PLATEAU, 1, u)); };
const width = (u, st) => (u < PLATEAU ? st.wide + (st.foot - st.wide) * Math.pow(1 - u / PLATEAU, 2.3) : st.wide * (1 - 0.55 * ss(PLATEAU, 1, u) * ((u - PLATEAU) / (1 - PLATEAU))));
// ---- HIS SKIN DRAWN UP: move(p): a place on (or a little over) his skin -> where it goes. Outside `foot` nothing moves
function mover(seats, st) {
    const q = { e: new V3() };
    return (p, out = new V3()) => {
        const n = near(seats, p, st, q); if (!n) return out.copy(p); const u = 1 - n.r / st.foot, S = n.S;
        // (h: how far his skull bends away from the seat's plane, or how far over the skin the place lies: it fades into the stalk)
        return out.copy(S.foot).addScaledVector(n.e, n.r > 1e-7 ? width(u, st) / n.r : 0).addScaledVector(S.up, rises(u, st) + n.h * mix(1, 0.25, Math.min(1, u / PLATEAU)));
    };
}

function stalks(body, seats, st) {
    // every word his skin carries goes along (his ears' thinness, for one, is asked for by his own material: without it that shader reads nothing)
    const g = body.geometry, A = g.attributes, ix = g.index.array, [from, to] = rangeOf(g), move = mover(seats, st), N = 4, plain = Object.keys(A).filter((k) => k !== 'skinIndex' && k !== 'skinWeight'), out = Object.fromEntries([...plain, 'skinIndex', 'skinWeight'].map((k) => [k, []])), lists = [[], [], []], v = [new V3(), new V3(), new V3()], c = new V3(), T = new THREE.Triangle();
    for (let t = from; t + 2 < to; t += 3) {
        const I = [ix[t], ix[t + 1], ix[t + 2]]; I.forEach((i, k) => v[k].fromBufferAttribute(A.position, i)); if (!seats.some((S) => v[0].distanceTo(S.foot) < 0.03 + st.foot)) continue; T.set(...v);
        if (!seats.some((S) => { T.closestPointToPoint(S.foot, c); return c.distanceTo(S.foot) < st.foot * 1.05 && T.getNormal(c).dot(S.up) > 0.1; })) continue;
        const first = out.position.length / 3, id = (i, j) => first + i * (N + 1) - (i * (i - 1)) / 2 + j;
        // (the joints that move this triangle: those of its three corners together, the four strongest)
        const J = new Set(); I.forEach((i) => { for (let q = 0; q < 4; q++) if (A.skinWeight.getComponent(i, q) > 0) J.add(A.skinIndex.getComponent(i, q)); });
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) {
            const w = [(N - i - j) / N, i / N, j / N]; for (const k of plain) for (let q = 0; q < A[k].itemSize; q++) out[k].push(w[0] * A[k].getComponent(I[0], q) + w[1] * A[k].getComponent(I[1], q) + w[2] * A[k].getComponent(I[2], q));
            const s = [...J].map((b) => { let x = 0; I.forEach((e, m) => { for (let q = 0; q < 4; q++) if (A.skinIndex.getComponent(e, q) === b) x += w[m] * A.skinWeight.getComponent(e, q); }); return [b, x]; }).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = s.reduce((x, y) => x + y[1], 0) || 1;
            for (let q = 0; q < 4; q++) { out.skinIndex.push(s[q]?.[0] ?? 0); out.skinWeight.push((s[q]?.[1] ?? 0) / sum); }
        }
        [1, 2, 4].forEach((d, l) => { const idx = lists[l]; for (let i = 0; i < N; i += d) for (let j = 0; j < N - i; j += d) { idx.push(id(i, j), id(i + d, j), id(i, j + d)); if (j < N - i - d) idx.push(id(i + d, j), id(i + d, j + d), id(i, j + d)); } });
    }
    if (!lists[0].length) { say('his skin was found at the seats, but no triangle of it looks up there: no stalks'); return null; }
    const P = out.position, m = P.length / 3, p = new V3(), q = new V3(), n = new V3(), tt = new V3(), bb = new V3(), a = new V3(), e = 1e-4, at = { e: new V3() }, way = (d) => { const x = move(a.copy(p).addScaledVector(d, e), new V3()); return x.sub(move(a.copy(p).addScaledVector(d, -e), new V3())); };
    // where every point goes, and how its frame turns: his skin's two ways along itself, each followed for a tenth of a millimetre
    for (let i = 0; i < m; i++) {
        p.fromArray(P, 3 * i); n.fromArray(out.normal, 3 * i).normalize(); if (out.tangent) tt.fromArray(out.tangent, 4 * i); else tt.set(1, 0, 0); tt.addScaledVector(n, -tt.dot(n)).normalize(); bb.crossVectors(n, tt); const t2 = way(tt), b2 = way(bb), n2 = new V3().crossVectors(t2, b2);
        if (n2.lengthSq() > 1e-18) { n2.normalize(); t2.addScaledVector(n2, -t2.dot(n2)).normalize(); n2.toArray(out.normal, 3 * i); if (out.tangent) t2.toArray(out.tangent, 4 * i); }
        // (outside the foot it lies a hair's breadth over his own skin, so that the two never fight for one place)
        move(p, q).addScaledVector(n, near(seats, p, st, at) ? 1.2e-4 : 6e-5).toArray(P, 3 * i);
    }
    const G = new THREE.BufferGeometry(); for (const k of [...plain, 'skinWeight']) G.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'skinWeight' ? 4 : A[k].itemSize)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.skinIndex, 4)); G.setIndex(lists.flat()); if (g.userData.closeups) G.userData.closeups = g.userData.closeups;
    const ranges = []; lists.reduce((k, l) => { ranges.push([k, l.length]); return k + l.length; }, 0); G.setDrawRange(...ranges[0]);
    return { mesh: beside(body, G, 'antler_stalks'), move, ranges };
}
// a skinned mesh of our own beside one of his: his joints, his material, his place in the scene
function beside(host, geometry, name) {
    const mesh = new THREE.SkinnedMesh(geometry, host.material); mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = host.castShadow; mesh.receiveShadow = host.receiveShadow; mesh.renderOrder = host.renderOrder; mesh.layers.mask = host.layers.mask;
    host.parent.add(mesh); mesh.position.copy(host.position); mesh.quaternion.copy(host.quaternion); mesh.scale.copy(host.scale); mesh.bindMode = host.bindMode; mesh.bind(host.skeleton, host.bindMatrix.clone()); return mesh;
}

// ---- THE CARDS OF HIS COAT, one after the other: does(first point, one past the last). A card begins where the way along the hair (_furdata.y) is 0 again
function eachCard(P, D, does) { for (let i = 0; i < P.count;) { let e = i + 1; while (e < P.count && !(D.getY(e) < 1e-6 && D.getY(e - 1) > 1e-6)) e++; does(i, e); i = e; } }
const middle = (P, i, j, out) => out.set(0.5 * (P.getX(i) + P.getX(j)), 0.5 * (P.getY(i) + P.getY(j)), 0.5 * (P.getZ(i) + P.getZ(j)));
// those that grow at a seat go up with the skin under their foot, each as one stiff thing: a short one turns as the skin turns there, a long bristle hardly (it lies along his brow and goes on doing so); what would stand inside the root is folded into its foot.
// AND NO HAIR OF HIS HEAD STANDS THROUGH THE BONE: one that would leans aside as a whole, from its root on. beams: the bone's own record, for each side its middle line: [mm over the burr, ahead, outward, half its width]
const lifted = new WeakSet();
function lift(mesh, move, seats, st, bone) {
    const A = mesh.geometry.attributes, P = A.position, C = A._furcenter ?? A.furCenter, D = furOf(mesh.geometry); if (!D || lifted.has(P)) return 0; lifted.add(P);
    const both = C ? [P, C] : [P], x = new V3(), y = new V3(), a = new V3(), c = new V3(), at = { e: new V3() }, k = 2e-4, still = new THREE.Quaternion(), frame = (p, q) => { const X = p.clone().normalize(), Z = new V3().crossVectors(p, q).normalize(); return new M4().makeBasis(X, new V3().crossVectors(Z, X), Z); }; let n = 0, m = 0;
    // how deep a point stands in a beam (metres), and the way out of it
    const bones = seats.map((S) => ({ M: S.M, back: S.M.clone().invert(), line: bone.beam?.[S.s > 0 ? 'L' : 'R'], s: S.s })).filter((b) => b.line), v = new V3(), out = new V3(), p_ = new V3(), n_ = new V3(), ring = (bone.burr ?? 5) + 0.6;
    const up = ({ back }, q) => v.fromBufferAttribute(P, q).applyMatrix4(back).y * 1000, stands = (p, over) => { for (const [j, { M, back, line, s }] of bones.entries()) { v.copy(p).applyMatrix4(back).multiplyScalar(1000); if (v.y < (over[j] ? -1.5 : 1.5) || v.y > line.at(-1)[0]) continue; let i = 0; while (line[i + 1][0] < v.y) i++; const u = Math.max(0, (v.y - line[i][0]) / (line[i + 1][0] - line[i][0])), [, z, x_, r] = line[i].map((w, j) => mix(w, line[i + 1][j], u)), X = v.x - s * x_, Z = v.z - z, d = Math.hypot(X, Z), deep = (over[j] && v.y < 3.2 ? Math.max(ring, r + 0.7) : r + 0.7) - d; if (deep <= 0) continue; out.set(d > 1e-6 ? X / d : s, 0, d > 1e-6 ? Z / d : 0).multiplyScalar(deep * 0.001).transformDirection(M).multiplyScalar(deep * 0.001 * M.getMaxScaleOnAxis()); return deep; } return 0; };
    // (followed along its pieces, not only at its points; one that rises past the burr keeps clear of the burr's ring as well, and one that is rooted right under the ring and cannot is left out)
    const lean = (i, e) => { let moved = 0; const over = bones.map((b) => up(b, e - 1) > 3.2); for (let turn = 0; turn < 6; turn++) { let most = 0.02, way = 0; const push = new V3(); for (let q = i; q < e; q++) for (let k_ = 0; k_ < (q + 2 < e ? 4 : 1); k_++) { p_.fromBufferAttribute(P, q); if (k_) p_.lerp(n_.fromBufferAttribute(P, q + 2), k_ / 4); const d = stands(p_, over); if (d > most) { most = d; push.copy(out); way = D.getY(q) + (k_ ? (D.getY(q + 2) - D.getY(q)) * k_ / 4 : 0); } } if (most <= 0.02) return moved; if (way < 0.02 || turn === 5) { p_.fromBufferAttribute(P, i); for (let q = i; q < e; q++) for (const B of both) B.setXYZ(q, p_.x, p_.y, p_.z); return 1; } moved = 1; for (let q = i; q < e; q++) { const w = Math.min(1, D.getY(q) / Math.max(way, 0.05)); for (const B of both) B.setXYZ(q, B.getX(q) + push.x * w, B.getY(q) + push.y * w, B.getZ(q) + push.z * w); } } return moved; };
    eachCard(P, D, (i, e) => {
        middle(P, i, Math.min(i + 1, e - 1), x); const b = near(seats, x, st, at);
        if (!b || Math.abs(b.h) > 0.012) { if (seats.some((S) => S.foot.distanceTo(x) < 0.045)) m += lean(i, e); return; } n++;
        if (b.r < st.foot * 0.36) { for (let q = i; q < e; q++) for (const B of both) B.setXYZ(q, x.x, x.y, x.z); return; }
        // how the skin turns there: two little ways followed, straight out from the root's line and round it
        const u = b.e.clone().normalize(), w = new V3().crossVectors(b.S.up, u), o = move(x, new V3()), Q = frame(move(a.copy(x).addScaledVector(u, k), new V3()).sub(o), move(a.copy(x).addScaledVector(w, k), new V3()).sub(o)).multiply(frame(u, w).transpose()), long = middle(P, e - 2, e - 1, y).distanceTo(x), turn = still.clone().slerp(new THREE.Quaternion().setFromRotationMatrix(Q), Math.min(1, (0.012 / Math.max(long, 1e-6)) ** 2));
        for (let q = i; q < e; q++) for (const B of both) { c.fromBufferAttribute(B, q).sub(x).applyQuaternion(turn).add(o); B.setXYZ(q, c.x, c.y, c.z); }
        lean(i, e);
    });
    if (n || m) { (P.data ?? P).needsUpdate = true; if (C) (C.data ?? C).needsUpdate = true; }
    return n;
}

// ---- LOCKS THAT RUN UP TO THE BURR: short cards of his own coat (their pictures, their shader), rooted in the stalk's wall in the colour of that very place, along the wall, ending under the burr's lower edge or lying over it by a millimetre
function locks(coats, own, seats, st, bones, count) {
    const src = coats.find((m) => m.geometry.index && m.geometry.attributes._furdata?.data && m.geometry.attributes._furcenter); if (!src) { say('his coat keeps its words in another way than I know: no locks at the burr'); return null; }
    const A = src.geometry.attributes, P = A.position, I = A._furdata.data, W = I.stride, x = new V3(), y = new V3(), pool = [];
    // the pictures: short soft cards that grow on his head near by
    eachCard(P, A._furdata, (i, e) => { if (e - i !== 6) return; middle(P, i, i + 1, x); middle(P, e - 2, e - 1, y); const l = x.distanceTo(y), d = Math.min(...seats.map((S) => S.foot.distanceTo(x))); if (l > 0.004 && l < 0.020 && d < 0.040) pool.push([d, i]); });
    if (pool.length < 4) { say(`only ${pool.length} short cards of his coat grow near the seats: no locks at the burr`); return null; } pool.sort((a, b) => a[0] - b[0]); pool.length = Math.min(pool.length, 40);
    // the colour: his page at the nearest point of the stalk
    const SP = own.mesh.geometry.attributes.position, SU = own.mesh.geometry.attributes.uv, SI = own.mesh.geometry.attributes.skinIndex, SW = own.mesh.geometry.attributes.skinWeight, under = (p) => { let k = 0, m = Infinity; for (let i = 0; i < SP.count; i++) { const d = (SP.getX(i) - p.x) ** 2 + (SP.getY(i) - p.y) ** 2 + (SP.getZ(i) - p.z) ** 2; if (d < m) { m = d; k = i; } } return k; };
    const n = seats.length * count * 6, out = { position: new Float32Array(3 * n), normal: new Float32Array(3 * n), tangent: new Float32Array(4 * n), skinIndex: new Uint16Array(4 * n), skinWeight: new Float32Array(4 * n) }, more = new Float32Array(W * n), idx = [], B0 = new M4(), B1 = new M4(), v = new V3(), basis = (M, u, w) => { const U = u.clone().normalize(), Z = new V3().crossVectors(U, w).normalize(); return M.makeBasis(U, new V3().crossVectors(Z, U), Z); }, wall = (h) => { let u = 0; while (u < PLATEAU && rises(u, st) < h) u += 0.008; return width(u, st); }; let o = 0;
    seats.forEach((S, h) => {
        // the burr as it is: every corner of the bone near its crest, as angle, height over his skin, distance from the root's line
        const bone = bones.find((q) => q.name.endsWith(S.s > 0 ? '_L' : '_R')), BP = bone.geometry.attributes.position, k = S.M.getMaxScaleOnAxis(), ring = []; for (let i = 0; i < BP.count; i++) { const Y = BP.getY(i) * k; if (Math.abs(Y) < 0.005 * k) ring.push([Math.atan2(BP.getZ(i), BP.getX(i)), Y + st.high, Math.hypot(BP.getX(i), BP.getZ(i)) * k]); }
        const ex = new V3(1, 0, 0).applyQuaternion(S.q), ez = new V3(0, 0, 1).applyQuaternion(S.q);
        for (let i = 0; i < count; i++, o += 6) {
            const q = i + 173 * h, a = (i + 0.8 * (rnd(q, 1) - 0.5)) / count * TAU, dir = ex.clone().multiplyScalar(Math.cos(a)).addScaledVector(ez, Math.sin(a)), side = new V3().crossVectors(S.up, dir), here = ring.filter((e) => Math.abs(Math.atan2(Math.sin(e[0] - a), Math.cos(e[0] - a))) < 0.30 && e[2] > st.wide * 1.10), edge = here.length ? Math.min(...here.map((e) => e[1])) : st.high, rim = here.length ? Math.max(...here.filter((e) => e[1] < edge + 0.0016 * k).map((e) => e[2])) : st.wide;
            // root, middle, end; two in five lie over the burr's edge, the others end under it
            const over = rnd(q, 6) < 0.42, long = (0.0034 + 0.0026 * rnd(q, 3)) * k, top = edge + (over ? 0.0004 + 0.0009 * rnd(q, 7) : -0.0002) * k, low = Math.max(0.0006 * k, top - long), knee = Math.min(edge - 0.0004 * k, mix(low, top, 0.62)), lean = 0.0016 * k * (rnd(q, 4) - 0.5), pts = [[low, wall(low) - 0.0002 * k, 0], [knee, wall(knee) + 0.0003 * k + 0.35 * (rim - st.wide) * ss(edge - 0.0025 * k, edge, knee), 0.6 * lean], [top, over ? rim + 0.0003 * k : mix(st.wide, rim, 0.72), lean]].map(([up_, r, s_]) => S.foot.clone().addScaledVector(S.up, up_).addScaledVector(dir, r).addScaledVector(side, s_));
            const [, c] = pool[Math.floor(rnd(q, 5) * pool.length)], half = 0.0010 * k * (0.8 + 0.5 * rnd(q, 8)), root = under(pts[0]);
            for (let r = 0; r < 3; r++) {
                const at = pts[r], way = r < 2 ? v.copy(pts[r + 1]).sub(at) : v.copy(at).sub(pts[r - 1]), j = c + 2 * r, across = new V3(P.getX(j + 1) - P.getX(j), P.getY(j + 1) - P.getY(j), P.getZ(j + 1) - P.getZ(j)), along = middle(P, c + 2 * Math.min(r + 1, 2), c + 2 * Math.min(r + 1, 2) + 1, new V3()).sub(middle(P, c + 2 * Math.max(r - 1, 0), c + 2 * Math.max(r - 1, 0) + 1, new V3())), Q = basis(B1, side, way).multiply(basis(B0, across, along).transpose());
                for (const e of [0, 1]) {
                    const t = o + 2 * r + e, s = j + e; x.copy(at).addScaledVector(side, (e ? 1 : -1) * half * (1 - 0.15 * r)).toArray(out.position, 3 * t);
                    // (lit as the skin they lie on: up along the wall and outward)
                    x.copy(dir).addScaledVector(S.up, 0.30).normalize().toArray(out.normal, 3 * t); if (A.tangent) { x.fromBufferAttribute(A.tangent, s).transformDirection(Q).toArray(out.tangent, 4 * t); out.tangent[4 * t + 3] = A.tangent.getW(s); }
                    for (let w = 0; w < 4; w++) { out.skinIndex[4 * t + w] = SI.getComponent(root, w); out.skinWeight[4 * t + w] = SW.getComponent(root, w); }
                    more.set(I.array.subarray(W * s, W * s + W), W * t); at.toArray(more, W * t + A._furcenter.offset); more[W * t + A._rootdata.offset] = SU.getX(root); more[W * t + A._rootdata.offset + 1] = SU.getY(root);
                }
            }
            idx.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 4);
        }
    });
    const G = new THREE.BufferGeometry(), J = new THREE.InterleavedBuffer(more, W); for (const [k, w] of [['position', 3], ['normal', 3], ['tangent', 4], ['skinIndex', 4], ['skinWeight', 4]]) if (A[k]) G.setAttribute(k, new THREE.BufferAttribute(out[k], w)); for (const k of ['_furdata', '_rootdata', '_furcenter']) G.setAttribute(k, new THREE.InterleavedBufferAttribute(J, A[k].itemSize, A[k].offset)); G.setIndex(idx); if (src.geometry.userData.closeups) G.userData.closeups = src.geometry.userData.closeups;
    const mesh = beside(src, G, 'antler_locks'); for (const k of ['bestiaryCoat', 'cannotReceiveAO']) if (src.userData[k] !== undefined) mesh.userData[k] = src.userData[k]; return mesh;
}
