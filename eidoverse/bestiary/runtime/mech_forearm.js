// mech_forearm.js: THE CYBORG FOREARM WITH HAND FOR PEOPLE (its files: work/bestiary/cyborg_parts/human_arm/game/build).
//
//     const arm = await wearForearm(person, { path: '.../braided_hand_F_L.glb', shell: 'graphite', wear: 1.4 });
//     arm.look({ shell: 'ceramic', wear: 1 });  arm.level(1);  arm.state;  arm.remove();      (two arms come off in the reverse order they were put on: each gives back the skin it found)
//
// WHOEVER POSES THE PERSON POSES THE ARM: a clip, a solver, a hand on a slider turns the person's own joints (lowerarm, hand, three joints a finger); this module reads only how far each of them is TURNED and lays those turns on
// the machine's own pins. So a finger stays on its hinge even where a clip bends it a little askew, every joint ends at the machine's stop, and nothing is ever written into the person's skeleton.
//   the wrist      the hand's turn is taken apart into a turn about the forearm's line (the gold ring's bearing: cuff, rods and the ten muscles wind with it, a third, two thirds, whole), a bend to the palm and a swing to the thumb
//   a knuckle      a ball: spread, a little turn about its own line, bend;     the two joints after it: hinges
//   the thumb      a ball at its root (toward the index, forward over the palm, about itself), then two hinges about one axis
//   a palm that cups (the person's fourth and fifth bones come forward) is left out: this one is one piece of metal
//   the muscles    each digit hangs on two of the ten: when it shuts, the palm's one draws its cord in (its end fitting slides up the forearm) and swells, the back's one pays out and gets slimmer; a hand that holds hard (arm.tense) swells all ten
// No simulation, no memory: the same pose gives the same arm in any order of frames.
//
// THE PERSON ENDS INSIDE THE COLLAR (seatSkin): skin and sleeve are cut along the soft lip's own line, pressed in under it, ride as it rides at every bend of the elbow, and no longer turn with the hand.
const THREE = globalThis.THREE;
const DEG = Math.PI / 180;
const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// the shells' colours by name: what the clean ceramic is multiplied by (linear), the same names on every part of the family (cyborg_parts/plating/options.json)
export const SHELLS = {
    ceramic: [1.0, 1.0, 1.0], bone: [1.0, 0.90, 0.74], sand: [0.78, 0.60, 0.40], ochre: [0.86, 0.48, 0.13], 'oxide red': [0.46, 0.085, 0.055], forest: [0.13, 0.22, 0.13], sea: [0.10, 0.27, 0.33],
    slate: [0.22, 0.28, 0.36], graphite: [0.075, 0.080, 0.090], rose: [0.92, 0.56, 0.54],
};

// ================================================================================================ the joints
export function mechForearm(mesh, rec, wearer) {
    // mesh: the arm's SkinnedMesh; rec: its file's extras.bestiary.follow; wearer: Map name -> Bone of whoever moves it (a person; or the file's own joints, where it stands alone)
    const V = THREE.Vector3, M = THREE.Matrix4, Q = THREE.Quaternion;
    const sfx = '_' + rec.side, F = rec.fingers, T = rec.thumb, stops = rec.stops_deg;
    const low = wearer.get('lowerarm' + sfx), hand = wearer.get('hand' + sfx);
    if (!low || !hand) throw new Error(`[mech_forearm] the wearer has no lowerarm${sfx} or no hand${sfx}`);
    const chain = (b, top) => { const out = []; for (let p = b; p && p !== top; p = p.parent) out.push(p); return out.reverse(); };      // (joints between hand and forearm on somebody else's skeleton)
    const toHand = chain(hand, low);

    // ---- the machine's own joints: children of the forearm, each set from the forearm's place alone
    const sk = mesh.skeleton, lowI = sk.bones.findIndex((b) => b.name === low.name), lowInv = sk.boneInverses[lowI];
    const own = new Map();
    sk.bones.forEach((b, i) => {
        const n = b.name.slice(0, -2);
        if (n === 'hand' || n in rec.rolls || /_0[123]$|^muscle_/.test(n)) {
            const o = new THREE.Bone();
            o.name = 'mech_' + b.name;
            o.matrixAutoUpdate = false;
            low.add(o);
            own.set(n, { bone: o, bind: sk.boneInverses[i].clone().invert(), i });
        }
    });
    const bones = sk.bones.map((b) => own.get(b.name.slice(0, -2))?.bone ?? wearer.get(b.name) ?? null);
    bones.forEach((b, i) => { if (!b) throw new Error(`[mech_forearm] the wearer has no ${sk.bones[i].name}`); });

    const S = new M(), qa = new Q(), qb = new Q(), qc = new Q(), q = new Q(), v = new V(), w = new V();
    const eT = pick(rec.turn), eP = pick(rec.palm), eD = pick(rec.thumbward), wrist = pick(rec.wrist);
    const digits = FINGERS.map((f) => ({ f, r: F[f], p: F[f].p.map(pick), h: F[f].bend.map(pick), s: pick(F[f].spread), l: new V(), j: [1, 2, 3].map((k) => wearer.get(`${f}_0${k}${sfx}`)), o: [1, 2, 3].map((k) => own.get(`${f}_0${k}`)) }));
    for (const d of digits) d.l.crossVectors(d.s, d.h[0]);
    const th = { p: T.p.map(pick), t: pick(T.turn), c: pick(T.close), f: pick(T.fore), h: T.bend.map(pick), j: [1, 2, 3].map((k) => wearer.get(`thumb_0${k}${sfx}`)), o: [1, 2, 3].map((k) => own.get(`thumb_0${k}`)) };
    const state = { turn: 0, palm: 0, thumbward: 0, fingers: {}, thumb: {}, shut: {}, held: [] };
    const line = pick(rec.wrist).sub(pick(rec.elbow)).normalize(), work = { on: 1, tense: 0 };             // on: 0 = cords and bellies stay as they are at rest; tense: 0..1, how hard the hand holds
    const cords = (rec.cords || []).map((r) => ({ d: r.digit, k: rec.work[r.way], c: pick(r.centre), cord: own.get(r.cord), belly: own.get(r.belly) }));
    const K = new M(), xq = new Q().setFromUnitVectors(new V(1, 0, 0), line), xm = new M().makeRotationFromQuaternion(xq), xi = xm.clone().invert();

    const about = (qt, ax) => 2 * Math.atan2(qt.x * ax.x + qt.y * ax.y + qt.z * ax.z, qt.w);              // how far a turn goes about an axis (swing and twist), radians
    const wrap = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
    const stop = (name, a, lim) => {                  // the machine ends here
        const b = clamp(a, lim[0] * DEG, lim[1] * DEG);
        if (Math.abs(b - a) > 0.5 * DEG) state.held.push(name);
        return b;
    };
    const local = (b, out) => out.copy(b.quaternion);                     // a joint's turn from the T rest (all rest frames of the kit's people lie along the world's axes)
    const at = new M(), R = new M(), H = new M();
    // the skin matrix, seen from the forearm, of a joint turned by `turn` about `p` under a joint whose own is `parent`
    const lay = (out, parent, p, turn) => {
        R.makeRotationFromQuaternion(turn);
        v.copy(p).applyMatrix4(R);
        R.setPosition(p.x - v.x, p.y - v.y, p.z - v.z);
        return parent ? out.multiplyMatrices(parent, R) : out.copy(R);
    };
    const put = (o, m) => {
        o.bone.matrix.multiplyMatrices(lowInv, m).multiply(o.bind);
        o.bone.matrixWorld.multiplyMatrices(low.matrixWorld, o.bone.matrix);
    };

    function update() {
        state.held.length = 0;
        // ---- the hand against the forearm: turn, then the bend to the palm, then the swing to the thumb
        qa.identity();
        for (const b of toHand) qa.multiply(local(b, qb));
        w.copy(eD).applyQuaternion(qa);                                                                    // (the third axis' image holds the first two turns)
        const s2 = clamp(w.dot(eT), -1, 1), cs = w.dot(eD), sn = -w.dot(eP), c2 = Math.hypot(cs, sn);
        w.copy(eT).applyQuaternion(qa);
        let palm = Math.asin(s2), turn = Math.atan2(sn, cs);
        // near a right angle turn and swing are one: there the plain twist about the forearm's line takes over (they agree wherever the hand is not also swung aside)
        const k = ss(0.05, 0.24, c2);
        if (k < 1) turn = turn * k + wrap(about(qa, eT)) * (1 - k);
        turn = stop('turn', turn, stops.turn);
        palm = stop('wrist to the palm', palm, stops.palm);
        q.setFromAxisAngle(eT, turn);
        qb.setFromAxisAngle(eP, palm);
        qc.copy(q).multiply(qb).invert().multiply(qa);
        let side = stop('wrist to the side', wrap(about(qc, eD)), stops.thumbward);
        state.turn = turn / DEG; state.palm = palm / DEG; state.thumbward = side / DEG;
        for (const [n, g] of Object.entries(rec.rolls)) {
            qc.setFromAxisAngle(eT, g * turn);
            put(own.get(n), lay(at, null, wrist, qc));
        }
        q.multiply(qb).multiply(qc.setFromAxisAngle(eD, side));
        lay(H, null, wrist, q);
        put(own.get('hand'), H);
        // ---- the fingers
        for (const d of digits) {
            const [k1, k2, k3] = d.j, st = d.r.stops, A = state.fingers[d.f] ?? (state.fingers[d.f] = [0, 0, 0, 0]);
            if (k1) local(k1, q); else q.identity();
            // spread, a little turn about the finger's own line, then the bend: read off where the hinge went, so a knuckle bent to a right angle has no blind spot
            w.copy(d.h[0]).applyQuaternion(q);
            let sp = Math.atan2(w.dot(d.l), w.dot(d.h[0]));
            const tl = clamp(-Math.asin(clamp(w.dot(d.s), -1, 1)), -14 * DEG, 14 * DEG);
            qb.setFromAxisAngle(d.s, sp).multiply(qc.setFromAxisAngle(d.l, tl));
            qa.copy(qb).invert().multiply(q);
            const m = stop(d.f + ' knuckle', wrap(about(qa, d.h[0])), st[0]);
            sp = stop(d.f + ' spread', sp, d.r.spread_stops);
            q.setFromAxisAngle(d.s, sp).multiply(qc.setFromAxisAngle(d.l, tl)).multiply(qa.setFromAxisAngle(d.h[0], m));
            lay(at, H, d.p[0], q);
            put(d.o[0], at);
            const m2 = k2 ? stop(d.f + ' middle joint', wrap(about(local(k2, q), d.h[1])), st[1]) : 0;
            S.copy(at);
            put(d.o[1], lay(at, S, d.p[1], q.setFromAxisAngle(d.h[1], m2)));
            const m3 = k3 ? stop(d.f + ' end joint', wrap(about(local(k3, q), d.h[2])), st[2]) : 0;
            S.copy(at);
            put(d.o[2], lay(at, S, d.p[2], q.setFromAxisAngle(d.h[2], m3)));
            A[0] = sp / DEG - d.r.seat; A[1] = m / DEG; A[2] = m2 / DEG; A[3] = m3 / DEG;
        }
        // ---- the thumb
        if (th.j[0]) local(th.j[0], q); else q.identity();
        w.copy(th.t).applyQuaternion(q);
        const st = T.stops;
        const fo = -Math.asin(clamp(w.dot(th.c), -1, 1)), cl = Math.atan2(w.dot(th.f), w.dot(th.t));
        qb.setFromAxisAngle(th.c, cl).multiply(qc.setFromAxisAngle(th.f, fo));
        qa.copy(qb).invert().multiply(q);
        const c1 = stop('thumb toward the index', cl, st.close), f1 = stop('thumb forward', fo, st.fore), t1 = stop('thumb about itself', wrap(about(qa, th.t)), st.turn);
        q.setFromAxisAngle(th.c, c1).multiply(qc.setFromAxisAngle(th.f, f1)).multiply(qa.setFromAxisAngle(th.t, t1));
        lay(at, H, th.p[0], q);
        put(th.o[0], at);
        const k2 = th.j[1] ? stop('thumb knuckle', wrap(about(local(th.j[1], q), th.h[0])), st.knuckle) : 0;
        S.copy(at);
        put(th.o[1], lay(at, S, th.p[1], q.setFromAxisAngle(th.h[0], k2)));
        const k3 = th.j[2] ? stop('thumb end joint', wrap(about(local(th.j[2], q), th.h[1])), st.end) : 0;
        S.copy(at);
        put(th.o[2], lay(at, S, th.p[2], q.setFromAxisAngle(th.h[1], k3)));
        Object.assign(state.thumb, { close: c1 / DEG, fore: f1 / DEG, turn: t1 / DEG, knuckle: k2 / DEG, end: k3 / DEG });
        // ---- the cords and the bellies of their muscles
        for (const d of digits) { const A = state.fingers[d.f]; state.shut[d.f] = (A[1] + A[2] + A[3]) / 262; }
        state.shut.thumb = (state.thumb.fore + state.thumb.knuckle + state.thumb.end) / 190;
        for (const r of cords) {
            const x = work.on * clamp(state.shut[r.d], -0.15, 1), s = r.k.slide * x, f = 1 + r.k.swell * x + rec.work.hold * work.on * work.tense;
            qc.setFromAxisAngle(eT, turn);
            lay(at, null, wrist, qc);
            v.copy(line).multiplyScalar(s);
            put(r.cord, at.multiply(K.makeTranslation(v.x, v.y, v.z)));
            // the belly lies in the upper half, which does not wind: fuller across its own line
            K.makeScale(1, f, f).premultiply(xm).multiply(xi);
            v.copy(r.c).applyMatrix4(K);
            put(r.belly, at.copy(K).setPosition(r.c.x - v.x, r.c.y - v.y, r.c.z - v.z));
        }
        return state;
    }
    return { update, state, work, bones, own, record: rec, mesh, hand: own.get('hand').bone, remove() { for (const o of own.values()) o.bone.removeFromParent(); } };
}

// ================================================================================================ worn
// person: { bones: Map name -> Bone (or a plain object), group } whose bones carry the human's own names. opts: path | bytes | asset; shell, wear (look below); cut: false = leave the person's skin as it is
export async function wearForearm(person, opts = {}) {
    if (person.young || [person.age, person.record?.age, person.identity?.age, person.identity?.body?.age].some((v) => v != null && Number(v) < 18)) throw new Error('[mech_forearm] for grown people only: nothing of this family is mounted on anyone under 18');
    const { cyborgMaterial } = await import('./bestiary.js');
    const { bodyLevels } = await import('./body_lod.js');
    const { trueMotion } = await import('./true_motion.js');
    const gltf = await read(opts.path, opts);
    let rec = null, mesh = null;
    gltf.scene.traverse((o) => { if (o.userData?.bestiary?.follow?.kind === 'forearm') rec = o.userData.bestiary; if (!mesh && o.isSkinnedMesh) mesh = o; });
    if (!rec || !mesh) throw new Error(`[mech_forearm] ${opts.path ?? opts.asset ?? 'these bytes'}: no cyborg forearm in it`);
    const bones = person.bones instanceof Map ? person.bones : new Map(Object.entries(person.bones || {}));
    const group = opts.group || person.group || person.vrm?.scene;
    const side = rec.follow.side;
    const follow = mechForearm(mesh, rec.follow, bones);
    // the soft lip rides the person's own joints: their inverse binds are the person's
    const inv = mesh.skeleton.boneInverses.map((b) => b.clone());
    mesh.removeFromParent();
    const sk = new THREE.Skeleton(follow.bones, inv);
    mesh.bind(sk, new THREE.Matrix4());
    const base = sk.update;
    sk.update = function () { follow.update(); base.call(this); };
    const U = { t: THREE.uniform(0.0), cybTint: THREE.uniform(new THREE.Color(1, 1, 1)), cybAccent: THREE.uniform(new THREE.Color(1, 1, 1)), cybGlow: THREE.uniform(new THREE.Color(0, 0.5, 1)),
        cybGlowI: THREE.uniform(0.0), cybRate: THREE.uniform(1.0), cybPulse: THREE.uniform(0.0), shell: THREE.uniform(new THREE.Vector3(1, 1, 1)), wear: THREE.uniform(1.0), steady: THREE.uniform(1.0) };
    const page = await pageOf(mesh.material, opts);
    mesh.material = livery(cyborgMaterial(page, U), U, page.userData?.shell_clean ?? mesh.material.userData?.shell_clean);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.cyborgPart = 'mech_arm';
    const cut = [];
    if (opts.cut !== false) {
        const done = new Map(), all = [], ride = lipRide(mesh, rec.seat, side);
        group.traverse((o) => { if (o.isSkinnedMesh && o !== mesh && !o.userData.cyborgPart) all.push(o); });
        for (const o of all) {
            if (!done.has(o.geometry)) done.set(o.geometry, seatSkin(o, rec.seat, side, ride));                  // (a mesh that is drawn twice keeps one body)
            const r = done.get(o.geometry);
            if (r) { cut.push([o.name, r.triangles, o, o.geometry]); o.geometry = r.geometry; }
        }
    }
    group.add(mesh);
    trueMotion(sk, mesh);
    const levels = await bodyLevels(gltf, { traverse: (f) => f(mesh) }, opts.lod || {});
    const arm = {
        side, mesh, follow, levels, record: rec, uniforms: U, state: follow.state, hand: follow.hand, cut: cut.map(([n, t]) => [n, t]),
        level(l) { levels?.force(l); return arm; },
        style: async (s) => (await import('./cyborg_styles.js')).styleCyborg(mesh, s),      // another look for the whole arm (cyborg_styles.js); look({ shell, wear }) stays for the family's own shells
        get tense() { return follow.work.tense; }, set tense(x) { follow.work.tense = clamp(+x || 0, 0, 1); },
        // shell: a name of SHELLS, three factors on the clean ceramic (linear), or '#rrggbb' = the colour the shell shall have; wear: 0 new, 1 as it was painted, 2 twice the marks
        look(l = {}) {
            if (l.shell != null) U.shell.value.set(...shellOf(l.shell, page.userData?.shell_clean));
            if (l.wear != null) U.wear.value = clamp(+l.wear, 0, 3);
            if (l.steady != null) U.steady.value = clamp(+l.steady, 0, 1);                                 // (0 only to compare: steady() below)
            return arm;
        },
        update: () => follow.update(),
        remove() { mesh.removeFromParent(); follow.remove(); for (const [, , o, g] of cut) o.geometry = g; },
    };
    arm.look(opts); if (opts.style != null) await arm.style(opts.style); return arm;
}

const CLEAN = [0.700, 0.682, 0.650];
function shellOf(s, clean = CLEAN) {
    if (Array.isArray(s)) return s;
    if (SHELLS[s]) return SHELLS[s];
    if (typeof s === 'string' && /^#?[0-9a-f]{6}$/i.test(s)) { const c = new THREE.Color(s[0] === '#' ? s : '#' + s); return [c.r / clean[0], c.g / clean[1], c.b / clean[2]]; }
    throw new Error(`[mech_forearm] shell '${s}' (have: ${Object.keys(SHELLS).join(', ')}, or #rrggbb)`);
}

// (A BRIGHT LINE NARROWER THAN A PIXEL BREAKS INTO DOTS: calmed in bestiary.js cyborgMaterial for every part; U.steady 0 only to compare)
function livery(m, U, clean = CLEAN) {
    // WHERE THE SHELL IS, WITHOUT ANOTHER MAP: the only pale thing on the page that is no metal. Its paint is multiplied; its marks (what differs from the clean ceramic: worn edges, scuffs, dust in seams) are drawn stronger or
    // weaker as a power of that difference, colour and shine together. With shell white and wear 1 the page is what was painted, to the last bit that matters
    const { Fn, vec3, float, mix, smoothstep } = THREE;
    const base = m.colorNode, rough = m.roughnessNode, metal = m.metalnessNode, C = vec3(...clean);
    const on = smoothstep(0.20, 0.36, base.dot(vec3(0.30, 0.59, 0.11))).mul(float(1.0).sub(smoothstep(0.2, 0.6, metal)));
    m.colorNode = Fn(() => {
        const c = base.toVar(), marks = c.div(C).clamp(0.02, 1.6);
        return mix(c, C.mul(U.shell).mul(marks.pow(vec3(U.wear))), on);
    })();
    m.roughnessNode = mix(rough, float(0.26).add(rough.sub(0.26).mul(U.wear)).clamp(0.08, 0.95), on);
    m.name = 'cyborg_forearm_bestiary';
    return m;
}

// ---------------------------------------------------------------------------------------------- files
async function read(path, opts = {}) {
    let b = opts.bytes || (opts.asset && globalThis.ASSETS?.[opts.asset]) || globalThis.ASSETS?.[path];
    if (!b) b = opts.read ? await opts.read(path) : Deno.readFileSync(path);
    const buf = b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b;
    return await new globalThis.GLTFLoader().parseAsync(buf, '');
}
// ONE PAGE FOR ALL FOUR ARMS (woman, man, left, right): a file whose material says maps_of wears that file's maps; they are read once
const PAGES = new Map();
async function pageOf(material, opts) {
    const of = material?.userData?.maps_of;
    if (!of) return material;
    const key = of + '|' + material.name;
    if (!PAGES.has(key)) {
        PAGES.set(key, read(of, { read: opts.read }).then((g) => {
            let m = null;
            g.scene.traverse((o) => { if (!m && o.isMesh && o.material?.map) m = o.material; });
            if (!m) throw new Error(`[mech_forearm] ${of} carries no page`);
            return m;
        }));
    }
    return await PAGES.get(key);
}

// ================================================================================================ where the person ends
export function seatSkin(mesh, seat, side, ride = null) {
    // seat.lip: the soft lip's line round the forearm, 64 places: how far below the elbow, how far from the forearm's line. The person's own mesh (skin, sleeve) is CUT ALONG THAT LINE, wherever its own points happen to lie:
    //   * a ring of new points stands exactly at the lip's edge, a second one 8 mm further in, hidden under the metal; what lay past that is gone, so nothing looks into the cage's windows;
    //   * both rings ride as the lip itself rides (`ride`, lipRide below: how much of it goes with the elbow's helper), so at no bend of the elbow anything comes through between two points;
    //   * they stand a little deeper than the lip's edge, which so presses into skin and cloth; a sleeve is drawn in to it over the last three centimetres;
    //   * nothing here turns with the hand any more: the shares of the two forearm twist joints go to the forearm itself (a stump in a clamped collar does not turn).
    // The number of points stays (others count on it): the new ones take the places of the fingertips' points, which are gone.                -> { geometry, triangles } (its own copy), or null where this mesh has nothing there
    const g = mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sfx = '_' + side;
    if (!P || !si || !sw || !g.index) return null;
    const sk = mesh.skeleton, low = sk.bones.findIndex((b) => b.name === 'lowerarm' + sfx), helper = sk.bones.findIndex((b) => b.name === 'helper_elbow' + sfx);
    if (low < 0) return null;
    const isTwist = sk.bones.map((b) => b.name === 'lowerarm_twist_01' + sfx || b.name === 'lowerarm_twist_02' + sfx), rides = sk.bones.map(() => false);
    sk.bones[low].traverse((o) => { const i = sk.bones.indexOf(o); if (i >= 0) rides[i] = true; });
    if (helper >= 0) rides[helper] = true;                                    // (the point of the elbow goes more with the helper than with the forearm: it lies beside the lip all the same)
    const EDGE = -0.0003, TAIL = 0.008, cloth = /^garment/.test(mesh.name), L = seat.lip, N = L.along.length;
    // the forearm's own frame at the T rest: along (elbow to wrist), up, to the front; the lip read at any angle round it
    const e = sk.boneInverses[low].elements, ox = -e[12], oy = -e[13], oz = -e[14], sx = side === 'R' ? -1 : 1;
    const lip = (ph, A) => { const x = ((ph + Math.PI) / (2 * Math.PI)) * N, i = Math.floor(x), f = x - i; return A[((i % N) + N) % N] * (1 - f) + A[(((i + 1) % N) + N) % N] * f; };
    const n = P.count, arm = new Float32Array(n), far = new Float32Array(n).fill(-1);                      // far: how far past the lip's line (metres along the forearm)
    let any = 0;
    for (let i = 0; i < n; i++) {
        for (let c = 0; c < 4; c++) if (rides[si.getComponent(i, c)]) arm[i] += sw.getComponent(i, c);
        if (arm[i] <= 0.5) continue;
        far[i] = (P.getX(i) - ox) * sx - lip(Math.atan2(P.getZ(i) - oz, P.getY(i) - oy), L.along);
        if (far[i] > EDGE) any++;
    }
    if (!any) return null;
    const idx = g.index.array, r0 = g.drawRange, keep = [], used = new Uint8Array(n), made = new Map(), list = [];
    const a = Math.max(0, r0.start), b = Math.min(idx.length, r0.start + (Number.isFinite(r0.count) ? r0.count : idx.length));
    const cut = (i, j, at) => {                                                // the point where the edge i j crosses the line `at` metres past the lip's: a number from n on, the same for both triangles of the edge
        const k = i < j ? `${i},${j},${at}` : `${j},${i},${at}`;
        if (!made.has(k)) { made.set(k, n + list.length); list.push({ i, j, f: (at - far[i]) / (far[j] - far[i]), at }); }
        return made.get(k);
    };
    const pos = (q) => (q < n ? far[q] : list[q - n].at);
    const clip = (poly, at, over) => {                                         // the part of a polygon on this side of a line (over: past it)
        const out = [];
        poly.forEach((p, k) => {
            const q = poly[(k + 1) % poly.length], dp = pos(p) - at, dq = pos(q) - at, ip = over ? dp >= 0 : dp <= 0;
            if (ip) out.push(p);
            if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) out.push(p < n && q < n ? cut(p, q, at) : between(p, q, at));
        });
        return out;
    };
    const between = (p, q, at) => { const o = (p < n ? list[q - n] : list[p - n]); return cut(o.i, o.j, at); };      // (an edge that was cut once is cut again: on the mesh's own edge)
    const fan = (poly) => { for (let k = 2; k < poly.length; k++) if (poly[0] !== poly[k - 1] && poly[k - 1] !== poly[k] && poly[0] !== poly[k]) keep.push(poly[0], poly[k - 1], poly[k]); };
    for (let t = a; t < b; t += 3) {
        const T = [idx[t], idx[t + 1], idx[t + 2]], D = T.map((i) => far[i]);
        if (Math.max(...D) <= EDGE) { keep.push(...T); continue; }
        if (Math.min(...D) >= TAIL) continue;
        if (Math.min(...D) < EDGE) fan(clip(T, EDGE, false));
        // (what lies between the two lines: cut at the first, then at the second; every new point stands on one of the mesh's own edges)
        fan(clip(Math.min(...D) < EDGE ? clip(T, EDGE, true) : T, TAIL, false));
    }
    for (const q of keep) if (q < n) used[q] = 1;
    // places for the new points: the points farthest from the cut that nobody needs any more
    let spare = [];
    for (let i = 0; i < n; i++) if (!used[i] && far[i] > TAIL) spare.push(i);
    spare.sort((x, y) => far[x] - far[y]);
    const out = g.clone();
    if (spare.length < list.length) {                                         // (a sleeve that ends just past the lip has none left: it gets more room)
        for (const [k, A] of Object.entries(out.attributes)) { const x = new A.array.constructor((n + list.length) * A.itemSize); x.set(A.array); out.setAttribute(k, new THREE.BufferAttribute(x, A.itemSize, A.normalized)); }
        spare = list.map((_, k) => n + list.length - 1 - k);
    }
    const Q = out.attributes.position, SI = out.attributes.skinIndex, SW = out.attributes.skinWeight, place = list.map(() => spare.pop()), press = (seat.pressed_in_mm ?? 0.75) / 1000;
    const cyl = (i) => { const y = Q.getY(i) - oy, z = Q.getZ(i) - oz; return [Math.hypot(y, z), Math.atan2(z, y), y, z]; };
    const lay = (i, [r, , y, z], to) => { if (to < r && r > 1e-6) { Q.setY(i, oy + y * to / r); Q.setZ(i, oz + z * to / r); } };
    const share = (ph, d) => (ride && helper >= 0 ? lip(ph, ride) * (1 - ss(0.001, 0.0075, d)) : 0);
    // (1) the new points: everything a point carries, between its edge's two ends; then in under the lip, riding as it rides
    list.forEach(({ i, j, f, at }, k) => {
        const o = place[k];
        for (const [name, A] of Object.entries(out.attributes)) {
            if (A === SI || A === SW) continue;
            const B = g.attributes[name], m = A.itemSize, w = [];
            for (let c = 0; c < m; c++) w.push(B.getComponent(i, c) * (1 - f) + B.getComponent(j, c) * f);
            if (name === 'normal' || name === 'tangent') { const l = Math.hypot(w[0], w[1], w[2]) || 1; w[0] /= l; w[1] /= l; w[2] /= l; if (m > 3) w[3] = B.getComponent(i, 3); }
            for (let c = 0; c < m; c++) A.setComponent(o, c, w[c]);
        }
        const p = cyl(o), rl = lip(p[1], L.radius), h = share(p[1], at);
        lay(o, p, Math.min(p[0], rl) - (at === TAIL ? 0.0040 : 0.0005 + press));
        SI.setXYZW(o, low, h > 0 ? helper : low, low, low);
        SW.setXYZW(o, 1 - h, h, 0, 0);
    });
    // (2) the person's own points beside the lip
    for (let i = 0; i < n; i++) {
        if (!used[i] || !(arm[i] > 0)) continue;
        let tw = 0, at = -1;
        for (let c = 0; c < 4; c++) { const j = SI.getComponent(i, c), x = SW.getComponent(i, c); if (isTwist[j] && x > 0) { tw += x; SW.setComponent(i, c, 0); if (at < 0) at = c; } }
        if (tw > 0) {
            for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === low && SW.getComponent(i, c) > 0) at = c;
            SI.setComponent(i, at, low);
            SW.setComponent(i, at, SW.getComponent(i, at) + tw);
        }
        if (!(arm[i] > 0.5)) continue;
        const d = far[i], p = cyl(i), rl = lip(p[1], L.radius);
        if (d > EDGE) { lay(i, p, Math.min(p[0], rl) - 0.0005 - press - 0.0028 * ss(0, TAIL, d)); const h = share(p[1], d); SI.setXYZW(i, low, h > 0 ? helper : low, low, low); SW.setXYZW(i, 1 - h, h, 0, 0); continue; }
        const f = ss(cloth ? -0.030 : -0.045, EDGE, d);
        lay(i, p, cloth ? p[0] + (Math.min(p[0], rl - 0.0005 - press) - p[0]) * f : p[0] - press * ss(-0.0155, EDGE, d));
        if (f > 0) mixTo(SI, SW, i, low, helper, share(p[1], 0), f);                     // (what lies in a clamped collar does not slide when the elbow bends: the nearer, the more it goes with the lip)
    }
    const gone = new Uint8Array(Q.count), before = g.userData.gone;                                   // (which points are gone, both arms' together)
    for (let i = 0; i < n; i++) if (far[i] > TAIL || before?.[i]) gone[i] = 1;
    out.setIndex(keep.map((q) => (q < n ? q : place[q - n])));
    out.setDrawRange(0, Infinity);
    out.userData = { ...g.userData, gone };
    return { geometry: out, triangles: (b - a - keep.length) / 3 };
}
// a point's shares go over to the lip's by `f`: the forearm 1 - h, the elbow's helper h
function mixTo(SI, SW, i, low, helper, h, f) {
    const m = new Map();
    for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > 0) m.set(SI.getComponent(i, c), (m.get(SI.getComponent(i, c)) ?? 0) + w * (1 - f)); }
    m.set(low, (m.get(low) ?? 0) + (1 - h) * f);
    if (h > 0) m.set(helper, (m.get(helper) ?? 0) + h * f);
    const L = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((x, y) => x + y[1], 0);
    for (let c = 0; c < 4; c++) { SI.setComponent(i, c, L[c]?.[0] ?? low); SW.setComponent(i, c, L[c] ? L[c][1] / t : 0); }
}
// HOW THE LIP RIDES: the share of the elbow's helper at the lip's edge, 64 places round the forearm, read off the arm's own points there (it dies out toward the metal ring, which rides the forearm alone)
export function lipRide(mesh, seat, side) {
    const g = mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = mesh.skeleton.bones, low = B.findIndex((b) => b.name === 'lowerarm_' + side), helper = B.findIndex((b) => b.name === 'helper_elbow_' + side);
    if (low < 0 || helper < 0) return null;
    const e = mesh.skeleton.boneInverses[low].elements, L = seat.lip, N = L.along.length, sx = side === 'R' ? -1 : 1, at = [];
    const lip = (ph, A) => { const x = ((ph + Math.PI) / (2 * Math.PI)) * N, i = Math.floor(x), f = x - i; return A[((i % N) + N) % N] * (1 - f) + A[(((i + 1) % N) + N) % N] * f; };
    for (let i = 0; i < P.count; i++) {
        const y = P.getY(i) + e[13], z = P.getZ(i) + e[14], ph = Math.atan2(z, y);
        if (Math.abs((P.getX(i) + e[12]) * sx - lip(ph, L.along)) > 0.0015 || Math.hypot(y, z) < lip(ph, L.radius) - 0.003) continue;
        let h = 0, o = 0;
        for (let c = 0; c < 4; c++) { const j = si.getComponent(i, c), w = sw.getComponent(i, c); if (j === helper) h += w; else if (j !== low) o += w; }
        if (o < 0.02) at.push([ph, h]);
    }
    if (!at.length) return null;
    return Array.from({ length: N }, (_, k) => {
        const ph = -Math.PI + (2 * Math.PI * k) / N;
        let t = 0, w = 0;
        for (const [q, h] of at) { let d = Math.abs(q - ph); d = Math.min(d, 2 * Math.PI - d); const x = Math.exp(-((d / 0.09) ** 2)); t += x * h; w += x; }
        return w > 1e-6 ? t / w : 0;
    });
}

export function forearmsOf(gltf, group) {
    // a file that carries such an arm itself (the arm alone, or somebody it was written into): moved by the joints that stand in the file
    const out = [], bones = new Map();
    group.traverse((o) => { if (o.isBone && !bones.has(o.name)) bones.set(o.name, o); });
    group.traverse((o) => {
        const r = o.userData?.bestiary?.follow;
        if (r?.kind !== 'forearm') return;
        let mesh = null;
        o.traverse((m) => { if (!mesh && m.isSkinnedMesh) mesh = m; });
        if (!mesh) return;
        const f = mechForearm(mesh, r, bones), inv = mesh.skeleton.boneInverses.map((b) => b.clone());
        const sk = new THREE.Skeleton(f.bones, inv), base = sk.update;
        mesh.bind(sk, mesh.bindMatrix);
        sk.update = function () { f.update(); base.call(this); };
        out.push(f);
    });
    return out;
}
