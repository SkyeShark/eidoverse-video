// mech_person_leg.js: WHAT FOLLOWS IN THE CYBORG LOWER LEG FOR PEOPLE.
//
//     const follow = mechPersonLeg(mesh, record);      mesh: the leg's SkinnedMesh, already on its bones; record: the glb's extras.bestiary.follow
//     follow.update();                                 after whatever has turned the person's own joints (true when something moved)
//
// A person's animation turns three joints: calf, foot, ball of the foot. The machine has more parts than that, and each takes its share of those turns alone:
//   the cross (talus)   between the tibia's cheeks and the foot's yoke: it takes the foot's tilt (toes up, toes down) and leaves the roll to the yoke, as a cross joint does
//   the toes            turn as far as the person's ball of the foot, but about the machine's own pins, one for the big toe, one 11 mm behind it for the four small ones: a body's joint may lie lower than a drum can
//   the cords           hang on the foot's hooks and look at the mouths they come out of. They never change their length: what is drawn in slides up through the mouth into the muscle
//   the bellies         swell by up to a fourteenth when their cord is drawn in, across themselves only
// No simulation, no memory: the same turns give the same leg in any order of frames. Nothing runs while no joint moves. All places are the record's, in metres of the bind.
const THREE = globalThis.THREE;
const EPS = 2e-5;                                     // radians: a smaller turn moves nothing one can see
const CLAMP = 0.075, HOLD = 2.2;                      // metres above the skin's end over which it changes from the calf's alone to its own shares, and how firmly: nothing pierces the lip in a step or on a chair, on either person
const SOFT = 0.040, PRESS = 0.0012;                   // the flesh next to the lip gives way a little

function tilt(m) {
    // the part of a rotation matrix that turns about the x axis (swing and twist), radians
    const e = m.elements;
    return 2 * Math.atan2((e[6] - e[9]) / 4, (1 + e[0] + e[5] + e[10]) / 4);
}

export function personLegsOf(gltf, group) {
    // a file that carries such a leg itself (the leg alone, or a person it was written into)
    const x = gltf.userData?.bestiary || {}, rows = x.follows || (x.follow ? [{ follow: x.follow }] : []), out = [];
    for (const r of rows) {
        if (r.follow?.kind !== 'person_leg') continue;
        let mesh = null;
        group.traverse((o) => { if (!mesh && o.isSkinnedMesh && (!r.mesh || o.name === r.mesh) && o.skeleton.bones.some((b) => b.name === 'talus_' + r.follow.side)) mesh = o; });
        if (mesh) out.push(mechPersonLeg(mesh, r.follow));
    }
    return out;
}

export function mechPersonLeg(mesh, rec) {
    const V = THREE.Vector3, M = THREE.Matrix4;
    const sk = mesh.skeleton, sfx = '_' + rec.side;
    const at = new Map(sk.bones.map((b, i) => [b.name, i]));
    const need = (n) => {
        const i = at.get(n + sfx);
        if (i === undefined) throw new Error(`[mech_person_leg] the leg's skin has no joint ${n + sfx}`);
        return { bone: sk.bones[i], inv: sk.boneInverses[i], bind: sk.boneInverses[i].clone().invert() };
    };
    const v3 = (a) => new V(a[0], a[1], a[2]);
    const calf = need('calf'), foot = need('foot'), ball = need('ball');
    const own = { calf, foot, ball };
    const helper = (n, par) => {
        const h = need(n);
        h.par = own[par];
        h.bone.matrixAutoUpdate = false;
        return h;
    };
    // rel: how the part has moved in its parent's own bind space
    const set = (h, rel) => {
        h.bone.matrix.multiplyMatrices(h.par.inv, rel).multiply(h.bind);
        h.bone.matrixWorld.multiplyMatrices(h.par.bone.matrixWorld, h.bone.matrix);
        h.bone.matrixWorldNeedsUpdate = true;
    };
    const talus = helper('talus', 'calf'), toes = ['toes', 'bigtoe'].map((n) => ({ h: helper(n, 'foot'), pin: v3(rec.pins[n]) })), pT = v3(rec.pins.talus);
    const cords = rec.cords.map((r) => ({ h: helper(r.joint, 'calf'), hook: v3(r.hook), mouth: v3(r.mouth), d0: v3(r.mouth).sub(v3(r.hook)).normalize(), L0: v3(r.mouth).distanceTo(v3(r.hook)), L: 0, belly: null }));
    const bellies = (rec.bellies || []).map((r) => ({ h: helper(r.joint, 'calf'), c: v3(r.centre), cord: rec.cords.findIndex((q) => q.joint === r.cord), full: r.full, swell: r.swell }));

    const Ci = new M(), F = new M(), B = new M(), K = new M(), R = new M(), T = new M(), X = new V(1, 0, 0), a = new V(), b = new V(), q = new THREE.Quaternion();
    const about = (out, p, ang) => {                  // the turn about a line along x through p
        out.makeRotationAxis(X, ang);
        a.copy(p).applyMatrix4(out);
        return out.setPosition(p.x - a.x, p.y - a.y, p.z - a.z);
    };
    const state = { tilt: 0, toe: 0 };
    let last = null;
    function update(force = false) {
        Ci.multiplyMatrices(calf.bone.matrixWorld, calf.inv).invert();
        F.multiplyMatrices(foot.bone.matrixWorld, foot.inv).premultiply(Ci);                      // the foot as the calf sees it
        B.multiplyMatrices(ball.bone.matrixWorld, ball.inv).premultiply(Ci).premultiply(R.copy(F).invert());      // the toes as the foot sees them
        const e = F.elements, sum = [tilt(F), tilt(B), e[1], e[4], e[8], e[12] * 20, e[13] * 20, e[14] * 20];
        if (!force && last && sum.every((v, i) => Math.abs(v - last[i]) < EPS)) return false;
        last = sum;
        state.tilt = sum[0];
        state.toe = sum[1];
        set(talus, about(K, pT, state.tilt));
        for (const t of toes) set(t.h, about(K, t.pin, state.toe));
        for (const c of cords) {
            a.copy(c.hook).applyMatrix4(F);           // where its hook is now, seen from the calf
            b.copy(c.mouth).sub(a);
            c.L = b.length();
            q.setFromUnitVectors(c.d0, b.divideScalar(c.L));
            K.makeRotationFromQuaternion(q);
            b.copy(c.hook).applyMatrix4(K);
            K.setPosition(a.x - b.x, a.y - b.y, a.z - b.z);
            set(c.h, K);
        }
        for (const m of bellies) {
            const c = cords[m.cord], s = Math.min(1, Math.max(-0.5, (c.L0 - c.L) / m.full)), f = 1 + m.swell * s;
            K.makeScale(f, 1, f);
            K.setPosition(m.c.x * (1 - f), 0, m.c.z * (1 - f));
            set(m.h, K);
        }
        return true;
    }
    return { update, state, record: rec, mesh, slid: () => cords.map((c) => c.L0 - c.L) };
}

// ------------------------------------------------------------------------------------------------ worn by a person
// const leg = await wearPersonLeg(person, { path: '.../person_leg_F_L.glb' });      leg.level(1); leg.follow.state; leg.remove();
//     leg.cloth: what became of each garment that reaches into the collar, by its name: 'pleated' (a trouser leg), 'taken off' (a shoe), 'cut' (what only touches it), 'cut plain: ...' (a trouser leg with too few points to
//     gather, and why)
//
// person: anything with { bones: Map name -> Bone, group } whose bones carry the human's own names (calf_L, foot_L, ball_L or their right twins). The leg is one skinned mesh, one material, one draw call; its helper joints
// are made under the person's own; what follows is reckoned once a frame, just before the renderer asks for the skin, so any driver (a clip, a solver, a hand on a slider) may move the person.
// opts.cut (true): the person's own meshes end inside the collar (seatSkin below); false for a figure that was made without that leg.
export async function wearPersonLeg(api, opts = {}) {
    if (api.young || [api.age, api.record?.age, api.identity?.age, api.identity?.body?.age].some((v) => v != null && Number(v) < 18)) throw new Error('[mech_person_leg] for grown people only: nothing of this family is mounted on anyone under 18');
    const { cyborgMaterial } = await import('./bestiary.js');
    const { bodyLevels } = await import('./body_lod.js');
    const bytes = opts.bytes || Deno.readFileSync(opts.path);
    const gltf = await new globalThis.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    let rec = gltf.userData?.bestiary;
    gltf.scene.traverse((o) => { if (!rec?.follow && o.userData?.bestiary?.follow) rec = o.userData.bestiary; });
    if (!rec?.follow) throw new Error('[mech_person_leg] this file carries no follow record');
    const bones = api.bones instanceof Map ? api.bones : new Map(Object.entries(api.bones || {}));
    const group = opts.group || api.group || api.vrm?.scene;
    let mesh = null;
    gltf.scene.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
    const own = ['calf', 'foot', 'ball'].map((n) => `${n}_${rec.follow.side}`), made = [];
    const nb = mesh.skeleton.bones.map((b) => {
        const o = bones.get(b.name);
        if (o) return o;
        if (own.includes(b.name)) throw new Error(`[mech_person_leg] the wearer has no ${b.name}`);
        const h = new THREE.Bone();
        h.name = b.name;
        h.position.copy(b.position);
        h.quaternion.copy(b.quaternion);
        (bones.get(b.parent?.name) || bones.get(own[0])).add(h);
        made.push(h);
        return h;
    });
    mesh.removeFromParent();
    const sk = new THREE.Skeleton(nb, mesh.skeleton.boneInverses.map((b) => b.clone()));
    mesh.bind(sk, new THREE.Matrix4());
    const U = { t: THREE.uniform(0.0), cybTint: THREE.uniform(new THREE.Color(1, 1, 1)), cybAccent: THREE.uniform(new THREE.Color(1, 1, 1)), cybGlow: THREE.uniform(new THREE.Color(0, 0.5, 1)),
        cybGlowI: THREE.uniform(0.0), cybRate: THREE.uniform(1.0), cybPulse: THREE.uniform(0.0) };
    mesh.material = cyborgMaterial(await pageOf(mesh.material), U);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.cyborgPart = 'mech_leg';
    const follow = mechPersonLeg(mesh, rec.follow), base = sk.update;
    sk.update = function () { follow.update(); base.call(this); };
    const cut = [], cloth = {}, under = new Set();                                       // all that hangs from the calf: twists and pads of the living leg included
    bones.get(own[0]).traverse((o) => { if (o.isBone) under.add(o.name); });
    if (opts.cut !== false && rec.seat) {
        const lip = lipOf(mesh, own), done = new Map(), all = [];
        group.traverse((o) => { if (o.isSkinnedMesh && o !== mesh && !o.userData.cyborgPart) all.push(o); });
        for (const o of all) {
            const was = o.geometry;
            if (!done.has(was)) {                                            // (a mesh that is drawn twice keeps one body)
                let why = null;                                              // (what tuckCloth says of it: 'taken off', or why it could not be gathered)
                const worn = /^garment/.test(o.name), tucked = worn ? tuckCloth(o, own[0], lip, (x) => { why = x; }) : 0, n = tucked || seatSkin(o, rec.seat, under);
                done.set(was, n ? { n, geometry: o.geometry, way: !worn ? null : tucked ? why ?? 'pleated' : why ? `cut plain: ${why}` : 'cut' } : null);
            }
            const r = done.get(was);
            if (r) { o.geometry = r.geometry; cut.push([o.name, r.n, o, was, r.geometry]); if (r.way) cloth[o.name] = r.way; }
        }
    }
    group.add(mesh);
    const levels = await bodyLevels(gltf, { traverse: (f) => f(mesh) }, opts.lod || {});
    // opts.style, leg.style(...): another look for it (cyborg_styles.js), read only when one is asked for
    const style = async (s) => (await import('./cyborg_styles.js')).styleCyborg(mesh, s);
    if (opts.style != null) await style(opts.style);
    return { mesh, follow, levels, cut: cut.map(([n, k]) => [n, k]), cloth, record: rec, uniforms: U, style, level(l) { levels?.force(l); },
        remove() { mesh.removeFromParent(); for (const h of made) h.removeFromParent(); for (const [, , o, was, now] of cut) if (o.geometry === now) o.geometry = was; } };      // (her own leg is whole again; the leg put on last comes off first)
}

// ONE PAGE FOR ALL FOUR LEGS (woman, man, left, right): a file whose material says maps_of wears that file's maps; they are read once
const PAGES = new Map();
async function pageOf(material) {
    const of = material?.userData?.maps_of;
    if (!of) return material;
    if (!PAGES.has(of)) {
        PAGES.set(of, (async () => {
            const b = Deno.readFileSync(of), g = await new globalThis.GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
            let m = null;
            g.scene.traverse((o) => { if (!m && o.isMesh && o.material?.map) m = o.material; });
            if (!m) throw new Error(`[mech_person_leg] ${of} carries no page`);
            return m;
        })());
    }
    return await PAGES.get(of);
}

// A TROUSER LEG GOES INTO THE COLLAR, as into a boot. Cut like the skin, along whole triangles above the collar, its wide hem would stand off all round with a stepped edge. So the cloth is cut on a clean line one centimetre under the
// collar's rim (new points on its own edges, in the places of points that are gone), and over the last hand's breadth above it the cloth is gathered in to the lip, every side by its own width, and goes with the calf. A garment that does not close round the calf there
// (a skirt, shorts that end above it) is none of this function's: seatSkin has it, as before.
// AND IT LIES IN PLEATS: what is too wide for the lip has to go somewhere. How deep a pleat is follows from how much width is gathered in at that place (an arc of a wave that much longer than its chord); two run together into one further
// up. The last six centimetres above the collar get a finer mesh for it, out of the points and triangles the leg below has given up: the trousers have no more of either than before.
const TUCK = 0.125, UNDER = 0.010, ROUND = 0.036, WALL = 0.0058;      // metres: how far up it gathers; where it ends under the rim; how soon it is wide again; how far inside the lip's face it lies (past its crest, which stands 3 to 4.8 mm inside: at 3.5 the two met almost flat, in a toothed line)
const FINE = 0.062, EDGE = 0.0080, PLEAT = 0.034, DEEP = 0.0095;      // how far up the finer mesh reaches; its longest edge; from pleat to pleat at the lip; no pleat stands or sinks more than this
const ss_ = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function lipOf(part, own, N = 48) {
    // the collar's rim as it stands round the calf, N directions: how far below the knee it begins (along the line from knee to ankle) and how far from that line its outer face is. Read off the part's own points (its bind space is the wearer's)
    const sk = part.skeleton, at = (n) => { const i = sk.bones.findIndex((b) => b.name === n); return new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
    const o = at(own[0]), u = at(own[1]).sub(o).normalize(), a = new THREE.Vector3(1, 0, 0).addScaledVector(u, -u.x).normalize(), b = new THREE.Vector3().crossVectors(u, a), g = part.geometry, P = g.attributes.position, I = g.index.array;
    const last = Math.min(I.length, (g.userData?.bestiary?.triangles ?? 1e9) * 3), v = [0, 1, 2].map(() => new THREE.Vector3()), p = new THREE.Vector3(), S = Array.from({ length: N }, () => []);
    const polar = (x, y, z) => { const X = x - o.x, Y = y - o.y, Z = z - o.z, t = X * u.x + Y * u.y + Z * u.z, c = X * a.x + Y * a.y + Z * a.z, s = X * b.x + Y * b.y + Z * b.z; return [t, Math.hypot(c, s), Math.atan2(s, c)]; };
    let first = 1e9;
    for (let t = 0; t < last; t += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I[t + k]);
        for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3 - i; j++) { p.set(0, 0, 0).addScaledVector(v[0], i / 3).addScaledVector(v[1], j / 3).addScaledVector(v[2], (3 - i - j) / 3); const [h, r, f] = polar(p.x, p.y, p.z); if (h < 0.16 && r > 0.030) { S[Math.floor((f / (2 * Math.PI) + 0.5) * N) % N].push([h, r]); first = Math.min(first, h); } }
    }
    const top = S.map((q) => q.reduce((m, [h]) => Math.min(m, h), 1e9)), out = S.map((q, k) => q.reduce((m, [h, r]) => (h < top[k] + 0.008 ? Math.max(m, r) : m), 0));
    for (let k = 0; k < N; k++) if (top[k] > 1e8) { let j = 1; while (top[(k + j) % N] > 1e8 && j < N) j++; top[k] = top[(k + j) % N]; out[k] = out[(k + j) % N]; }
    const even = (A) => A.map((_, k) => 0.25 * A[(k + N - 1) % N] + 0.5 * A[k] + 0.25 * A[(k + 1) % N]), T = even(top), R = even(out);
    const read = (A, f) => { const x = (f / (2 * Math.PI) + 0.5) * N - 0.5, i = Math.floor(x), w = x - i; return A[((i % N) + N) % N] * (1 - w) + A[(((i + 1) % N) + N) % N] * w; };
    return { polar, along: (f) => read(T, f), radius: (f) => read(R, f), place: (h, r, f) => new THREE.Vector3().copy(o).addScaledVector(u, h).addScaledVector(a, r * Math.cos(f)).addScaledVector(b, r * Math.sin(f)) };
}
export function tuckCloth(mesh, calfName, lip, tell = () => {}) {
    const g = mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, calf = mesh.skeleton.bones.findIndex((b) => b.name === calfName);
    if (!si || !sw || !g.index || calf < 0) return 0;
    const s = calfName.slice(-2), n = P.count, side = mesh.skeleton.bones.map((b) => (b.name.endsWith(s) ? 1 : /_[LR]$/.test(b.name) ? -1 : 0)), far = new Float32Array(n).fill(-1), V = new THREE.Vector3(), back = mesh.bindMatrix.clone().invert();
    let past = 0;
    for (let i = 0; i < n; i++) {                                                 // far: metres past the collar's rim, down the calf (above it: less than nothing). By place, not by share: before the knee the cloth rides the thigh alone; only the other leg stays out
        let w = 0;
        for (let q = 0; q < 4; q++) w += side[si.getComponent(i, q)] * sw.getComponent(i, q);
        if (w <= 0.02) continue;
        V.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix);
        const [h, r, f] = lip.polar(V.x, V.y, V.z);
        if (r > 0.25) continue;
        far[i] = h - lip.along(f);
        if (far[i] > UNDER) past++;
    }
    if (!past) return 0;
    const I = g.index.array, r0 = g.drawRange, a = Math.max(0, r0.start), b = Math.min(I.length, r0.start + (Number.isFinite(r0.count) ? r0.count : I.length)), keep = [], used = new Uint8Array(n), made = new Map(), list = [], round = new Set();
    const cut = (i, j) => { const k = i < j ? i * n + j : j * n + i; if (!made.has(k)) { made.set(k, n + list.length); list.push([i, j, (UNDER - far[i]) / (far[j] - far[i])]); } return made.get(k); };
    for (let t = a; t < b; t += 3) {
        const T = [I[t], I[t + 1], I[t + 2]], m = T.filter((i) => far[i] > UNDER).length;
        if (m === 3) continue;
        if (!m) { keep.push(...T); continue; }
        const poly = [];
        T.forEach((p, k) => { const q = T[(k + 1) % 3]; if (far[p] <= UNDER) poly.push(p); if ((far[p] > UNDER) !== (far[q] > UNDER)) poly.push(cut(p, q)); });
        for (let k = 2; k < poly.length; k++) keep.push(poly[0], poly[k - 1], poly[k]);
    }
    for (const [i, j, f] of list) { V.fromBufferAttribute(P, i).lerp(new THREE.Vector3().fromBufferAttribute(P, j), f).applyMatrix4(mesh.bindMatrix); round.add(Math.floor((lip.polar(V.x, V.y, V.z)[2] / (2 * Math.PI) + 0.5) * 24)); }
    if (!list.length) tell('taken off');                                          // (all of it lies past the rim: a shoe)
    if (list.length && round.size < 22) return 0;                                 // (it does not close round the calf: no trouser leg)
    for (const q of keep) if (q < n) used[q] = 1;
    const spare = [];
    for (let i = 0; i < n; i++) if (!used[i] && far[i] > UNDER) spare.push(i);
    if (spare.length < list.length) {                                             // THE NUMBER OF POINTS STAYS (others count on it: a body's second mesh, its lighter levels, its shapes). No trouser of the kit has too few; one that ends just past the rim is cut as the skin is, along its own triangles
        const why = `it ends ${(1000 * far.reduce((m, x) => Math.max(m, x), 0)).toFixed(0)} mm past the collar's rim and has ${spare.length} points to spare where a clean hem needs ${list.length}`;
        tell(why);
        console.warn(`[mech_person_leg] ${mesh.name}: ${why}: it is cut along its own triangles`);
        return 0;
    }
    const out = g.clone();
    const Q = out.attributes.position, SI = out.attributes.skinIndex, SW = out.attributes.skinWeight, NO = out.attributes.normal, TA = out.attributes.tangent, place = spare.splice(0, list.length), deep = new Float32Array(Q.count).fill(-1), was = new Map();
    for (let i = 0; i < n; i++) if (used[i]) deep[i] = far[i];
    // a new point between two others: everything a point carries, its share of the joints from both
    const between = (o, from, i, j, f) => {
        for (const [name, A] of Object.entries(out.attributes)) {
            const B = from[name];
            if (A === SI || A === SW) continue;
            const w = Array.from({ length: A.itemSize }, (_, c) => B.getComponent(i, c) * (1 - f) + B.getComponent(j, c) * f);
            if (A === NO || A === TA) { const l = Math.hypot(w[0], w[1], w[2]) || 1; w[0] /= l; w[1] /= l; w[2] /= l; if (w.length > 3) w[3] = B.getComponent(i, 3); }
            w.forEach((x, c) => A.setComponent(o, c, x));
        }
        const m = new Map();
        for (const [k, s_] of [[i, 1 - f], [j, f]]) for (let q = 0; q < 4; q++) { const x = from.skinWeight.getComponent(k, q) * s_, J = from.skinIndex.getComponent(k, q); if (x > 0) m.set(J, (m.get(J) ?? 0) + x); }
        const M = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = M.reduce((x, y) => x + y[1], 0);
        for (let q = 0; q < 4; q++) { SI.setComponent(o, q, M[q]?.[0] ?? 0); SW.setComponent(o, q, M[q] ? M[q][1] / sum : 0); }
    };
    list.forEach(([i, j, f], k) => { between(place[k], g.attributes, i, j, f); deep[place[k]] = UNDER; });
    // the finer mesh: every edge of the last six centimetres that is longer than EDGE is halved, the longest first, as long as there are points (both sides of a seam alike: they are equally long)
    let index = keep.map((q) => (q < n ? q : place[q - n]));
    const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), most = b - a, long = (i, j) => A3.fromBufferAttribute(Q, i).distanceTo(B3.fromBufferAttribute(Q, j));
    for (let pass = 0; pass < 2; pass++) {
        const want = new Map(), key = (i, j) => (i < j ? i * n + j : j * n + i);
        for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { const i = index[t + k], j = index[t + (k + 1) % 3]; if (deep[i] > -FINE && deep[j] > -FINE && !want.has(key(i, j))) { const l = long(i, j); if (l > EDGE) want.set(key(i, j), [i, j, l]); } }
        let L = [...want.values()].sort((x, y) => y[2] - x[2]);
        const room = Math.min(spare.length, Math.floor((most - index.length) / 6));      // (halving an edge adds two triangles at most: no more in all than the trousers had)
        if (L.length > room) { const least = L[room][2]; L = L.filter((x) => x[2] > least + 1e-6); }
        if (!L.length) break;
        const mid = new Map(L.map(([i, j]) => { const o = spare.pop(); between(o, out.attributes, i, j, 0.5); V.fromBufferAttribute(Q, o).applyMatrix4(mesh.bindMatrix); const [h, , f] = lip.polar(V.x, V.y, V.z); deep[o] = h - lip.along(f); return [key(i, j), o]; })), next = [];
        for (let t = 0; t < index.length; t += 3) {
            const [i, j, k] = [index[t], index[t + 1], index[t + 2]], x = mid.get(key(i, j)), y = mid.get(key(j, k)), z = mid.get(key(k, i)), c = (x !== undefined) + (y !== undefined) + (z !== undefined);
            if (!c) next.push(i, j, k);
            else if (c === 3) next.push(i, x, z, x, j, y, z, y, k, x, y, z);
            else {
                const [p, q, r, u, v] = c === 1 ? (x !== undefined ? [i, j, k, x] : y !== undefined ? [j, k, i, y] : [k, i, j, z]) : x === undefined ? [j, k, i, y, z] : y === undefined ? [k, i, j, z, x] : [i, j, k, x, y];      // (p q, or p q and q r, are the halved edges)
                if (c === 1) next.push(p, u, r, u, q, r);
                else { next.push(u, q, v); if (long(p, v) < long(u, r)) next.push(p, u, v, p, v, r); else next.push(p, u, r, u, v, r); }
            }
        }
        index = next;
    }
    const at_ = (i) => `${Math.round(Q.getX(i) * 2e4)},${Math.round(Q.getY(i) * 2e4)},${Math.round(Q.getZ(i) * 2e4)}`;
    for (const i of index) if (deep[i] > -TUCK - 0.03 && !was.has(i)) was.set(i, at_(i));      // (which points stand in one place: a seam of the cloth's page has two; they get one normal)
    let girth = 0;
    for (let k = 0; k < 24; k++) girth += lip.radius(-Math.PI + (k + 0.5) * Math.PI / 12) / 24;
    const N2 = Math.max(3, Math.round(Math.PI * girth / PLEAT));                   // (pairs of pleats round the calf at the lip)
    for (const i of was.keys()) {
        const d = deep[i];
        if (d <= -TUCK) continue;
        V.fromBufferAttribute(Q, i).applyMatrix4(mesh.bindMatrix);
        const [h, r, f] = lip.polar(V.x, V.y, V.z), rl = lip.radius(f) - WALL, g_ = (1 - Math.exp(Math.min(0, d) / ROUND)) / (1 - Math.exp(-TUCK / ROUND)), up = Math.max(0, -d);
        const to = r > rl ? rl + (r - rl) * g_ : r;
        // the pleats: uneven in width and height, a little aslant; two run together from three to eight centimetres up
        const c = f + 1.1 * up * Math.sin(2 * f + 0.6), pair = N2 * c + 0.55 * Math.sin(2 * c + 1.3) + 0.45 * Math.sin(3 * c + 4.0), one = ss_(0.030, 0.080, up);
        const wave = (1 - one) * Math.cos(2 * pair) + one * Math.cos(pair + 0.7), wide = 2 * Math.PI * to / (N2 * (2 - one));
        const tall = Math.min(DEEP, wide / Math.PI * Math.sqrt(Math.max(0, r / to - 1))) * (0.72 + 0.28 * Math.sin(5 * c + 2.0)) * ss_(0, 0.011, up) * (1 - ss_(0.070, TUCK, up));
        V.copy(lip.place(h, Math.max(rl, to + tall * wave), f)).applyMatrix4(back);
        Q.setXYZ(i, V.x, V.y, V.z);
        const w = ss_(-TUCK, -0.010, d);                                          // near the collar it goes with the calf alone
        let at = -1, least = 0;
        for (let q = 0; q < 4; q++) { if (SI.getComponent(i, q) === calf && SW.getComponent(i, q) > 0) at = q; if (SW.getComponent(i, q) < SW.getComponent(i, least)) least = q; }
        if (at < 0) { at = least; SI.setComponent(i, at, calf); SW.setComponent(i, at, 0); }
        let sum = 0;
        for (let q = 0; q < 4; q++) { SW.setComponent(i, q, SW.getComponent(i, q) * (1 - w) + (q === at ? w : 0)); sum += SW.getComponent(i, q); }
        for (let q = 0; q < 4; q++) SW.setComponent(i, q, SW.getComponent(i, q) / sum);
    }
    if (NO) {                                                                     // the gathered cloth's own normals
        const sums = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
        for (let t = 0; t < index.length; t += 3) {
            const K = [0, 1, 2].map((q) => was.get(index[t + q]));
            if (!K.some(Boolean)) continue;
            A.fromBufferAttribute(Q, index[t]); B.fromBufferAttribute(Q, index[t + 1]).sub(A); C.fromBufferAttribute(Q, index[t + 2]).sub(A); B.cross(C);
            for (const q of K) if (q) { if (!sums.has(q)) sums.set(q, new THREE.Vector3()); sums.get(q).add(B); }
        }
        for (const [i, q] of was) { const s = sums.get(q); if (!s || s.lengthSq() < 1e-20 || deep[i] <= -TUCK) continue; A.copy(s).normalize(); if (A.dot(B.fromBufferAttribute(NO, i)) < -0.2) A.negate(); NO.setXYZ(i, A.x, A.y, A.z); if (TA) { B.fromBufferAttribute(TA, i); B.addScaledVector(A, -B.dot(A)).normalize(); TA.setXYZ(i, B.x, B.y, B.z); } }
    }
    const gone = new Uint8Array(Q.count), before = g.userData.gone;
    for (let i = 0; i < n; i++) if (far[i] > UNDER || before?.[i]) gone[i] = 1;
    out.setIndex(index);
    out.setDrawRange(0, Infinity);
    out.userData = { ...g.userData, gone };
    mesh.geometry = out;
    return (b - a - index.length) / 3;
}

export function seatSkin(mesh, seat, names) {
    // THE PERSON'S SKIN ENDS INSIDE THE COLLAR, on one of the body's own loops (the ring `shin` of both people: it slants as the collar does and lies hidden under it). seat: a plane just above that loop (centre, normal down the
    // leg, metres of the bind). Points that ride the leg by more than half and lie past it are gone, and with them every triangle that has only such points; the last loop is pressed in, so that the skin goes in under the soft
    // lip instead of touching it, and what lies within CLAMP of the collar rides the calf alone: flesh in a clamped collar does not slide when the knee bends (on its own shares it swelled over the lip). Every list of triangles the mesh keeps (its lighter levels too: body_lod.js reads geometry.userData.gone) loses the same points. -> the number of triangles taken away
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!si || !g.index) return 0;
    const on = mesh.skeleton.bones.map((b) => names.has(b.name)), [cx, cy, cz] = seat.centre, [nx, ny, nz] = seat.normal, V = new THREE.Vector3(), gone = new Uint8Array(P.count);
    const near = new Float32Array(P.count), soft = new Float32Array(P.count);
    let any = 0;
    for (let i = 0; i < P.count; i++) {
        let w = 0;
        for (let q = 0; q < 4; q++) if (on[si.getComponent(i, q)]) w += sw.getComponent(i, q);
        if (w <= 0.02) continue;                                               // (by place, not by share: the knee's own helper hangs from the thigh, and some points right above the collar ride it by more than half)
        V.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix);
        const d = (V.x - cx) * nx + (V.y - cy) * ny + (V.z - cz) * nz;
        if (d > 0 && w > 0.5) { gone[i] = 1; any++; }
        const t = Math.min(1, Math.max(0, 1 + d / CLAMP)), u = d > 0 ? 0 : Math.max(0, 1 + d / SOFT);
        near[i] = Math.min(1, HOLD * t * t * (3 - 2 * t));
        soft[i] = PRESS * u * u * (3 - 2 * u);
    }
    if (!any) return 0;
    const idx = g.index.array, keep = [], edge = new Set();
    for (let t = 0; t < idx.length; t += 3) {
        const k = gone[idx[t]] + gone[idx[t + 1]] + gone[idx[t + 2]];
        if (k === 3) continue;
        keep.push(idx[t], idx[t + 1], idx[t + 2]);
        if (k) for (let q = 0; q < 3; q++) if (gone[idx[t + q]]) edge.add(idx[t + q]);
    }
    const own = g.clone(), d = (seat.pressed_in_mm ?? 2.6) / 1000, Q = own.attributes.position;       // (its own copy: another person may wear the same body with both legs)
    if (N) for (const i of edge) soft[i] = d;
    if (N) for (let i = 0; i < P.count; i++) if (soft[i] > 0) Q.setXYZ(i, P.getX(i) - N.getX(i) * soft[i], P.getY(i) - N.getY(i) * soft[i], P.getZ(i) - N.getZ(i) * soft[i]);
    const SI = own.attributes.skinIndex, SW = own.attributes.skinWeight, calf = mesh.skeleton.bones.findIndex((b) => b.name === seat.joint);
    for (let i = 0; i < P.count; i++) {
        const f = near[i];
        if (!(f > 0) || calf < 0) continue;
        let k = -1, least = 0;
        for (let q = 0; q < 4; q++) { if (SI.getComponent(i, q) === calf && SW.getComponent(i, q) > 0) k = q; if (SW.getComponent(i, q) < SW.getComponent(i, least)) least = q; }
        if (k < 0) { k = least; SI.setComponent(i, k, calf); SW.setComponent(i, k, 0); }
        let sum = 0;
        for (let q = 0; q < 4; q++) { SW.setComponent(i, q, SW.getComponent(i, q) * (1 - f) + (q === k ? f : 0)); sum += SW.getComponent(i, q); }
        for (let q = 0; q < 4; q++) SW.setComponent(i, q, SW.getComponent(i, q) / sum);
    }
    own.setIndex(keep);
    own.userData = { ...g.userData, gone };
    mesh.geometry = own;
    return (idx.length - keep.length) / 3;
}
