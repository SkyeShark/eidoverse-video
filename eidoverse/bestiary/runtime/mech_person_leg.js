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
//
// person: anything with { bones: Map name -> Bone, group } whose bones carry the human's own names (calf_L, foot_L, ball_L or their right twins). The leg is one skinned mesh, one material, one draw call; its helper joints
// are made under the person's own; what follows is reckoned once a frame, just before the renderer asks for the skin, so any driver (a clip, a solver, a hand on a slider) may move the person.
// opts.cut (true): the person's own meshes end inside the collar (seatSkin below); false for a figure that was made without that leg.
export async function wearPersonLeg(api, opts = {}) {
    if (api.young || Number(api.age ?? api.record?.age ?? 99) < 18) throw new Error('[mech_person_leg] for grown people only: nothing of this family is mounted on anyone under 18');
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
    const cut = [], under = new Set();                                       // all that hangs from the calf: twists and pads of the living leg included
    bones.get(own[0]).traverse((o) => { if (o.isBone) under.add(o.name); });
    if (opts.cut !== false && rec.seat) group.traverse((o) => { if (o.isSkinnedMesh && o !== mesh && !o.userData.cyborgPart) { const n = seatSkin(o, rec.seat, under); if (n) cut.push([o.name, n]); } });
    group.add(mesh);
    const levels = await bodyLevels(gltf, { traverse: (f) => f(mesh) }, opts.lod || {});
    return { mesh, follow, levels, cut, record: rec, uniforms: U, level(l) { levels?.force(l); }, remove() { mesh.removeFromParent(); for (const h of made) h.removeFromParent(); } };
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
