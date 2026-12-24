// horns.js: THE RAM'S HORNS ON ANY HEAD. A part of its own (one glb, one page of 1024 x 512, four levels), worn on the joint `head` of any creature that create() makes; nothing of the wearer is cut or changed.
//
//     const h = await wearHorns(creature, { as: 'brown_bear' });          // seated by the record's own fit for that animal (extras.bestiary.fits)
//     (nobody wears them without a proved seat: a guess by the ears' distance would set the horns ON a bear's ears)
// HE KEEPS ALL HE HAS: as on the ram the pair meets in the middle of the forehead and arches over the ears; his ears make room: the fit's `ear` { out, back, turn } (degrees) is a rest of their own joint that all their play is added to;
// not one point of ear, eye, lid, lip or neck lies in a horn in any play. h.remove() gives the ears back.
//     h.group; h.levels.level; h.tint.value.set(0x...); h.remove();
//
// The left horn's place is in metres of the wearer's rest stance (x his left, y up, z ahead); the right one is its mirror. It costs one draw a horn, 3,562 triangles for both near by, 1,136 / 360 / 136 farther off.
// THEY GROW OUT OF HIM and do not sit on him like a cap: fringe() finds the line where the horn leaves his skin, on any head and in any seat, and sets a ring of short hairs there in his own colour (his own page at that very
// place, as cuff_hair.js does for a machine's cuff), rooted in his skin, lying up along the horn's real surface over its foot. One draw and some 500 triangles a horn, near by only; o.fringe: false leaves it away. h.fringes
import { parseShared, fileBytes } from './gltf_cache.js';
import { bodyLevels } from './body_lod.js';
const THREE = globalThis.THREE;
const PATH = 'work/bestiary/animals_in_progress/models/ram_horns_WIP.glb';

export async function wearHorns(creature, o = {}) {
    const path = o.path ?? PATH, gltf = await parseShared(fileBytes(path), path), rec = gltf.parser.json.extras.bestiary, body = creature.group;
    // his head's joint, and where it stands at rest: the inverse of what binds the skin to it
    let bone = null, rest = null, skin = null;
    body.traverse((q) => {
        if (!q.isSkinnedMesh || bone) return;
        const i = q.skeleton.bones.findIndex((b) => b.name === 'head'); if (i < 0) return;
        bone = q.skeleton.bones[i]; rest = q.skeleton.boneInverses[i].clone().invert(); skin = q.skeleton;
    });
    if (!bone) throw new Error('wearHorns: he has no joint called head');
    const f = rec.fits?.[o.as];
    if (!f) throw new Error(`wearHorns: no proved seat for ${o.as ?? 'him'} (there is one for ${Object.keys(rec.fits || {}).join(', ')})`);
    const size = f.size * (o.more ?? 1), tint = THREE.uniform(new THREE.Color(o.tint ?? f.tint ?? 0xffffff)), group = new THREE.Group(), R = (v) => THREE.MathUtils.degToRad(v), back = rest.clone().invert();
    group.name = 'ram_horns'; group.matrixAutoUpdate = false; group.userData.wornPart = rec.part;
    const seat = (left) => {
        const s = left ? 1 : -1, p = new THREE.Vector3(s * (f.at[0] + (o.apart ?? 0)), f.at[1] + (o.up ?? 0), f.at[2] + (o.ahead ?? 0));
        // (turn about y, then tip about x, then roll about z; the right one's turn and roll the other way round)
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R(f.tip + (o.tip ?? 0)), R(s * f.turn), R(s * f.roll), 'YXZ'));
        return back.clone().multiply(new THREE.Matrix4().compose(p, q, new THREE.Vector3(size, size, size)));
    };
    // his ears make room: a turn between head and ear, so that whatever plays the ear goes on as before, on top of it
    const ears = [];
    if (f.ear && o.ears !== false) for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const k = skin.bones.findIndex((b) => b.name === `ear_0_${sd}`), ear = skin.bones[k], dad = ear?.parent; if (!dad) continue;
        const e = { out: 0, back: 0, turn: 0, ...f.ear }, q = (x, y, z, d) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), R(d)), w = q(0, 0, 1, -s * e.out).multiply(q(1, 0, 0, -e.back)).multiply(q(0, 1, 0, s * e.turn));
        const di = skin.bones.indexOf(dad), h = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(di < 0 ? rest : skin.boneInverses[di].clone().invert())), own = h.clone().invert().multiply(w).multiply(h);
        const hold = new THREE.Group(); hold.name = `ear_rest_${sd}`; hold.quaternion.copy(own); hold.position.copy(ear.position).sub(ear.position.clone().applyQuaternion(own)); dad.add(hold); hold.add(ear); ears.push([dad, ear, hold]);
    }
    const meshes = []; gltf.scene.traverse((q) => { if (q.isMesh) meshes.push(q); });
    for (const src of meshes) {
        const m = src.material, k = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), st = THREE.uv();
        m.map.colorSpace = THREE.SRGBColorSpace; for (const t of [m.normalMap, m.roughnessMap]) t.colorSpace = THREE.NoColorSpace; for (const t of [m.map, m.normalMap, m.roughnessMap]) { t.anisotropy = 16; t.needsUpdate = true; }
        const pack = THREE.texture(m.roughnessMap, st);
        k.colorNode = THREE.texture(m.map, st).rgb.mul(tint); k.normalNode = THREE.normalMap(THREE.texture(m.normalMap, st)); k.roughnessNode = pack.g.clamp(0.28, 1.0); k.aoNode = pack.r; k.name = 'ram_horn';
        const g = src.geometry.clone(); g.userData = { ...src.geometry.userData };
        const mesh = new THREE.Mesh(g, k); mesh.name = src.name; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.matrix.copy(seat(src.name.endsWith('_L'))); group.add(mesh);
    }
    const fringes = o.fringe === false ? [] : await fringe(creature, group, rest, new THREE.Vector3(...rec.out).normalize(), size, f);
    for (const q of fringes) group.add(q);
    bone.add(group); group.matrixWorldNeedsUpdate = true;
    // (a horn is a third as large as the animal whose levels these are: `bias` brings its size on the screen back to that measure)
    const levels = await bodyLevels(gltf, group, { bias: rec.bias ?? 3.3, ...(o.levels || {}) });
    // (from afar nobody sees the hairs at its foot)
    if (levels && fringes.length) { const m = group.children[0], was = m.onBeforeRender; m.onBeforeRender = function (...a) { was?.apply(this, a); for (const q of fringes) q.visible = levels.level < 2; }; }
    return { group, tint, levels, record: rec, fit: f, fringes, remove() { for (const [dad, ear, hold] of ears) { dad.add(ear); dad.remove(hold); } bone.remove(group); group.traverse((q) => { q.geometry?.dispose?.(); q.material?.dispose?.(); }); } };
}

// ---- the hairs round the foot. group: the horns as they sit under his head's joint; rest: that joint as it stands at rest; out: the way the foot looks (the left horn's, before its seat turns it)
async function fringe(creature, group, rest, out, size, f) {
    const V3 = THREE.Vector3, gltf = creature.gltf, skins = [], v = new V3();
    group.updateMatrixWorld(true);
    const horns = group.children.filter((q) => q.isMesh), seats = horns.map((q) => new THREE.Matrix4().multiplyMatrices(rest, q.matrix));
    const mid = seats.map((M) => new V3().setFromMatrixPosition(M)), reach = 0.13 * size;
    // his skin round both feet, as he stands in his file: triangles, the page's place at every corner, and whose page
    creature.group.traverse((q) => { if (q.isSkinnedMesh && q.geometry.index && q.geometry.attributes.uv && !q.geometry.attributes._furdata) skins.push(q); });
    const tri = [], pages = new Map();
    for (const q of skins) {
        const A = q.geometry.attributes, ix = q.geometry.index.array, r = q.geometry.drawRange, n = Math.min(ix.length, r.count === Infinity ? ix.length : r.start + r.count), p = [new V3(), new V3(), new V3()];
        for (let t = r.start || 0; t + 2 < n; t += 3) {
            for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(A.position, ix[t + k]).applyMatrix4(q.bindMatrix);
            if (!mid.some((m) => p[0].distanceTo(m) < reach + 0.05 && Math.min(p[0].distanceTo(m), p[1].distanceTo(m), p[2].distanceTo(m)) < reach)) continue;
            const T = new THREE.Triangle(p[0].clone(), p[1].clone(), p[2].clone()), N = T.getNormal(new V3()); if (!(N.lengthSq() > 0.5)) continue;
            tri.push({ T, N, uv: [0, 1, 2].map((k) => [A.uv.getX(ix[t + k]), A.uv.getY(ix[t + k])]), q });
        }
    }
    if (tri.length < 20) return [];
    const c = new V3(), best = (p) => { let d = Infinity, b = null, at = null; for (const x of tri) { x.T.closestPointToPoint(p, c); const e = c.distanceToSquared(p); if (e < d - 1e-12) { d = e; b = x; at = at ? at.copy(c) : c.clone(); } } return { d: Math.sqrt(d), x: b, at }; };
    const above = (p) => { const b = best(p); return v.copy(p).sub(b.at).dot(b.x.N) >= 0 ? b.d : -b.d; };        // metres over his skin
    const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, made = [];
    for (let h = 0; h < horns.length; h++) {
        const horn = horns[h], M = seats[h], g = horn.geometry, ix = g.index.array, n0 = g.drawRange.count === Infinity ? ix.length : g.drawRange.start + g.drawRange.count, left = horn.name.endsWith('_L');
        const P = [], over = []; for (let i = 0; i < g.attributes.position.count; i++) { const p = new V3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(M); P.push(p); over.push(p.distanceTo(mid[h]) < reach ? above(p) : null); }
        const n = out.clone(); if (!left) n.x = -n.x; n.transformDirection(M);
        // where it leaves the skin: every edge of the horn that crosses it
        const line = []; for (let t = g.drawRange.start || 0; t + 2 < n0; t += 3) for (let k = 0; k < 3; k++) { const a = ix[t + k], b = ix[t + (k + 1) % 3]; if (a > b || over[a] == null || over[b] == null || (over[a] < 0) === (over[b] < 0)) continue; line.push(P[a].clone().lerp(P[b], over[a] / (over[a] - over[b]))); }
        if (line.length < 8) continue;
        const mid_ = line.reduce((s, p) => s.add(p), new V3()).divideScalar(line.length), e1 = line[0].clone().sub(mid_); e1.addScaledVector(n, -e1.dot(n)).normalize(); const e2 = new V3().crossVectors(n, e1);
        const S = line.map((p) => { const q = p.clone().sub(mid_); return { a: Math.atan2(q.dot(e2), q.dot(e1)), r: Math.hypot(q.dot(e1), q.dot(e2)), y: q.dot(n) }; }).sort((a, b) => a.a - b.a);
        const ring = (a) => { a = Math.atan2(Math.sin(a), Math.cos(a)); let r = 0, y = 0, w = 0; for (const q of S) { const d = Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a)), k = Math.exp(-0.5 * (d / 0.16) ** 2) + 1e-9; r += k * q.r; y += k * q.y; w += k; } return { r: r / w, y: y / w }; };
        // the horn's own face over that line: a ray from outside
        const near = []; for (let t = g.drawRange.start || 0; t + 2 < n0; t += 3) if ([0, 1, 2].some((k) => over[ix[t + k]] != null)) near.push([P[ix[t]], P[ix[t + 1]], P[ix[t + 2]]]);
        const ray = new THREE.Ray(), hit = new V3(), face = (dir, y, was) => { ray.origin.copy(mid_).addScaledVector(n, y).addScaledVector(dir, 0.25 * size); ray.direction.copy(dir).negate(); let r = -Infinity; for (const T of near) if (ray.intersectTriangle(T[0], T[1], T[2], false, hit)) r = Math.max(r, hit.sub(mid_).dot(dir)); return r > 0 ? r : was; };
        const round = S.reduce((s, q) => s + q.r, 0) / S.length * 2 * Math.PI, K = Math.max(24, Math.round(round / (0.0088 * size))), wide = round / K * 1.9, strand = 0.00085 * size, rows = [[-0.0010, 0.0032], [0.0050, 0.0012], [0.0110, 0.0016], [0.0180, 0.0030], [0.0250, 0.0050]];
        const pos = [], nor = [], uv = [], hair = [], idx = [], page = new Map(), dir = new V3(), side = new V3(), at = new V3();
        for (let i = 0; i < 2 * K; i++) {
            // two rings: the inner one short and close, the outer one longer, rooted a little farther out
            const outer = i >= K, a0 = (i % K + (outer ? 0.5 : 0) + 0.5 * (rnd(i, 1) - 0.5)) / K * 2 * Math.PI, lean = (rnd(i, 2) - 0.5) * 0.5, long = (outer ? 1.05 : 0.78) * (0.78 + 0.44 * rnd(i, 3)), first = pos.length / 3; let was = 0;
            rows.forEach(([up, off], r) => {
                const a = a0 + lean * Math.max(0, up) * long * size / Math.max(ring(a0).r, 1e-3), q = ring(a), y = q.y + up * long * size; dir.copy(e1).multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)); side.crossVectors(n, dir);
                const R = r ? face(dir, y, was || q.r) : q.r; was = R; const lift = (off + (outer ? 0.0016 : 0)) * size;
                for (const k of [-1, 1]) { at.copy(mid_).addScaledVector(n, y).addScaledVector(dir, R + lift).addScaledVector(side, k * wide / 2); pos.push(at.x, at.y, at.z); nor.push(...dir.clone().addScaledVector(n, 0.35).normalize().toArray()); hair.push((k > 0 ? 1 : 0) * wide / strand, r / (rows.length - 1), i + 100 * h); }
                if (r) { const o = first + 2 * r; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); }
            });
            // its colour: his page where it is rooted, a finger's breadth outside the horn
            const q = ring(a0); dir.copy(e1).multiplyScalar(Math.cos(a0)).addScaledVector(e2, Math.sin(a0)); const b = best(at.copy(mid_).addScaledVector(n, q.y).addScaledVector(dir, q.r + (0.006 + 0.010 * rnd(i, 4)) * size)), w = b.x.T.getBarycoord(b.at, new V3()) || new V3(1, 0, 0), U = b.x.uv;
            page.set(b.x.q, (page.get(b.x.q) || 0) + 1); for (let r = 0; r < 2 * rows.length; r++) uv.push(U[0][0] * w.x + U[1][0] * w.y + U[2][0] * w.z, U[0][1] * w.x + U[1][1] * w.y + U[2][1] * w.z);
        }
        const host = [...page].sort((a, b) => b[1] - a[1])[0][0], as = gltf?.parser?.associations?.get(host), mi = as?.meshes !== undefined ? gltf.parser.json.meshes[as.meshes].primitives[as.primitives ?? 0].material : undefined, src = mi !== undefined ? await gltf.parser.getDependency('material', mi) : host.material;
        if (!src?.map) continue;
        const G = new THREE.BufferGeometry(), inv = rest.clone().invert(); for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(inv).toArray(pos, i); v.fromArray(nor, i).transformDirection(inv).toArray(nor, i); }
        G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('hair', new THREE.Float32BufferAttribute(hair, 3)); G.setIndex(idx);
        const q = new THREE.Mesh(G, hairs(src.map)); q.name = left ? 'horn_fringe_L' : 'horn_fringe_R'; q.matrixAutoUpdate = false; q.castShadow = false; q.receiveShadow = true; q.frustumCulled = false; q.userData.fringe = { cards: 2 * K, triangles: idx.length / 3, round, crossings: line.length }; made.push(q);
    }
    return made;
}

// single hairs without a picture of hairs (cuff_hair.js's way): two numbers a point, clumps of their own length, thinner to the tip, cut out, never blended
function hairs(map) {
    const { attribute, texture, float, Fn, uv, mix } = THREE, m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, specularIntensity: 0.28 }), k = attribute('hair', 'vec3'), hash = (x) => x.sin().mul(43758.5453).fract();
    const from = hash(k.x.floor().mul(5.17).add(k.z.mul(23.71))).mul(0.10), root = k.y.sub(from).div(0.10).clamp(0.0, 1.0);
    const one = (freq, seed, short) => { const x = k.x.mul(freq).add(k.y.mul(k.y).mul(hash(k.z.mul(7.31).add(seed)).sub(0.5)).mul(2.6)), i = x.floor(), f = x.fract().sub(0.5).abs(), len = float(short).add(hash(i.mul(12.9898).add(k.z.mul(78.233)).add(seed)).mul(1.0 - short)), w = k.y.div(len).clamp(0.0, 1.0); return f.lessThan(w.mul(w).oneMinus().mul(0.58).mul(root)).and(k.y.lessThan(len)); };
    const body = one(0.42, 1.7, 0.45), fine = one(1.0, 5.3, 0.55);
    m.name = 'horn_fringe'; m.opacityNode = Fn(() => body.or(fine).and(k.y.greaterThan(from)).select(float(1.0), float(0.0)))(); m.alphaTest = 0.5;
    m.colorNode = texture(map, uv()).rgb.mul(hash(k.x.floor().mul(3.7).add(k.z.mul(11.3))).mul(0.40).add(0.74)).mul(mix(float(0.72), float(1.06), k.y));      // (dark where they come out of the skin, their tips paler)
    m.roughnessNode = float(0.78); m.metalnessNode = float(0.0);
    return m;
}
