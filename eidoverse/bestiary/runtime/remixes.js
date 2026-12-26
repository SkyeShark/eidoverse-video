// remixes.js: THE DOOR OF ALL REMIXES. One short recipe a creature, by its name: which animal he is, what he wears of others, with which numbers. It loads what the recipe names and nothing else.
//
//     const d = await Bestiary.create({ remix: 'dragon' });                       every other word of the call goes to the animal himself: { remix: 'dragon', seed: 3, auto: false }
//     const d = await Bestiary.create({ remix: { name: 'dragon', parts: { horns: false } } });     other words for one part, or a part left away
//     const j = await Bestiary.create({ remix: 'jackalope', variant: 'velvet' });   one of the recipe's variants
//     d.worn.wings        each part under its name, as its module gave it (.group, its own words)
//     d.remix             { name, variant, recipe, cost() }: cost() counts what is drawn of him now { triangles, draws, parts }
//     everything the animal could do before he still can: d.speed(0.3), d.animal.pose('bask'), d.walkTo(1, 2) ...
//
//     A REMIX OF YOUR OWN needs no line in this file:
//     const l = await Bestiary.create({ remix: { recipe: { animal: { species: 'llama' }, parts: { horns: { from: './horns.js', wear: 'wearHorns', as: 'llama' } } } } });
//
// ---- A RECIPE: one block in RECIPES below, in the order of the alphabet, or an object of your own as above.
//     says       one line: what one sees
//     animal     the words create() gets: { species: 'coyote', wings: {..}, hide: 'komodo', fur: .., cyborg: {..} }: whatever bestiary.js puts on an animal by itself stands here (wings: worn_wings.js, another hide: scaled_skin.js,
//                a machine's leg: cyborg_sides.js). The call's own words go over them; the species stays the recipe's
//     table      (q) => { q.neck.. = ..; }: changes a copy of his walking table (his glb's motion.quad or motion.sprawl) before he is made: another weight on him, another way to stand
//     parts      { horns: { from: './horns.js', wear: 'wearHorns', ...words for it } }: put on one after the other, in this order. `from`: a file of runtime/, `wear`: the function in it
//                    export async function wearHorns(creature, words, { seed, recipe, worn }) { ..; return { group, before(t) {}, update(t) {}, remove() {} }; }        (all four may be missing)
//                (horns.js: a ram's horns need a seat for that animal; brown bear and llama have one)
//                A STIFF PART WITHOUT A MODULE, for a first look or for good:  { file: '<a glb of your own>', on: 'head', at: [x, y, z], turn: [tip, turn, roll], size: 1, mirror: true }
//                    at: metres in the stance of his file (x his left, y up, z ahead); turn: degrees; mirror: the same thing on his right side too
//     life       (creature, worn) => ({ before(t) {}, after(t) {} }): what he does because of the parts (rubs his horns, folds his tail); it may hang words of its own on the creature
//     make       './<a file of runtime/>.js': a body that no animal has (two animals grown together, more limbs): its `make(opts, create, recipe)` returns the finished creature, the parts go on after it
//     variants   { bare: { parts: { horns: false } } }: a second set of the same words, laid over the first
//
// EVERY PICTURE goes: every `before(t)` -> the animal's own motion, coat, joints -> every part's `update(t)` -> life's `after(t)`. A part that hangs on a joint needs neither: it is carried.
// HELP FOR A PART'S MODULE (exported here): jointOf(creature, 'head') -> { bone, rest, skeleton }: the joint, and where it stands in the stance of his file (what his skin is bound by);
//     seatOn(creature, 'head', thing, { at, turn, size }): hangs any object there, placed in the metres of that stance.      ears, tail, legs: any joint's name (creature.bones has them all)
// A REMIX IS RIGHT when the part cuts and swallows nothing of the wearer and its root lies in him by a third of its thickness: look at it as a film, not only as a still.
import { parseShared, fileBytes } from './gltf_cache.js';
import { trueMotionOf } from './true_motion.js';
import { SPECIES } from './species.js';
const THREE = globalThis.THREE;

export const RECIPES = {
    // ---- dragon: c.worn.wings.sun('L') one wing to the sun, .fold(1, 2.6) shut again, .spread(), .shake(); a film's plan: { remix: { name: 'dragon', parts: { wings: { schedule: [[1.2, { to: 'sun', side: 'L', in: 3 }], [7, { to: 'shut', side: 'L', in: 2.8 }]] } } } }
    dragon: {
        says: 'a Komodo dragon with great wings of skin on a shoulder of their own, long ringed horns swept back, a spiked jaw, a crest down his nape, amber eyes',
        animal: { species: 'komodo_dragon' },
        // (a sixth more to carry, and most of it on his shoulders: lower, feet longer on the ground, a stiffer back, more roll from side to side)
        table: (q) => { for (const g of q.gaits) { g.hips += 0.007; g.pitch -= 1.0; g.tilt *= 1.35; g.sway *= 1.3; g.bend *= 0.86; g.bob = [g.bob[0] * 1.4, g.bob[1]]; g.stride = [g.stride[0] * 0.95, g.stride[1]]; for (const k of ['f', 'h']) g.duty[k] = Math.min(0.80, g.duty[k] + 0.012); } },
        // (lying down he does not throw his head farther up than ten degrees: the horns' tips would touch his back)
        parts: { wings: { from: './skin_wings.js', wear: 'wearSkinWings' }, horns: { from: './horns.js', wear: 'wearHorns', as: 'komodo_dragon', path: 'work/bestiary/animals_in_progress/models/dragon_horns_WIP.glb', fringe: false } },
    },
    // ---- jackalope: the horned hare of the American West. c.worn.antlers.tips(): where their ends are now
    jackalope: {
        says: 'a desert cottontail with a small crown of antlers: six points on real stalks between eye and ear, a burr of knobs, ends worn to ivory',
        animal: { species: 'desert_cottontail' },
        // (his head weighs a little more now: at rest the neck stands steeper and the crown over it; when his forepaws come down head and neck go on for a moment and come back late; in the bound he lifts his nose and the crown lies back)
        table: (q) => {
            const land = { creep: [0.52, 1.0, -3, -2], hop: [0.66, 3.0, -2, -2], bound: [0.75, 3.4, 1, -5], spot: [0, 0, -4, -2] };
            for (const g of q.gaits) { const [at, dip, neck, nod] = land[g.name] ?? [0, 0, 0, 0]; for (const k of g.keys) { const c = Math.cos(2 * Math.PI * (k[0] - at)); k[4] += neck + dip * c; k[5] += nod + 1.2 * dip * c; } }
            for (const [n, p] of Object.entries(q.poses)) if (n !== 'graze') { p.T[4] -= 4; p.T[5] -= 2; }
        },
        parts: { antlers: { from: './antlers.js', wear: 'wearAntlers' } },
        variants: { velvet: { parts: { antlers: { velvet: 1 } } } },
    },
    // ---- winged_lion: his size, his colours and how the shut wing goes under the mane stand in WEARERS (worn_wings.js, row `lion`); c.wings.fold(0, 1.0) opens them, .beat(1.4) .. .beat(false), .fold(1, 1.2) shuts them; or { remix: 'winged_lion', wings: { schedule: [[0.6, { fold: 0, in: 1 }], [1.8, { beat: 1.4 }], [3.3, { beat: 0 }], [3.8, { fold: 1, in: 1.2 }]] } }
    winged_lion: {
        says: 'a lion whose wings grow out from under his mane: tan like him at the shoulder, cream feathers, the tips as dark as the mane, which every stroke blows about',
        animal: { species: 'lion', wings: true },
    },
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const plain = (x) => x !== null && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
// b's words over a's, group by group; lists and single words are taken whole
export function over(a, b) {
    if (!plain(a) || !plain(b)) return b === undefined ? a : b;
    const o = { ...a };
    for (const k of Object.keys(b)) o[k] = k in o ? over(o[k], b[k]) : b[k];
    return o;
}
// a list of the runtime may be handed on as `false`, `true` or an object
const words = (v) => (v === true || v == null ? {} : v);

export function jointOf(creature, name) {
    let r = null;
    creature.group.traverse((q) => {
        if (r || !q.isSkinnedMesh) return;
        const i = q.skeleton.bones.findIndex((b) => b.name === name);
        if (i >= 0) r = { bone: q.skeleton.bones[i], rest: q.skeleton.boneInverses[i].clone().invert(), skeleton: q.skeleton, index: i };
    });
    if (!r) throw new Error(`[remix] he has no joint called '${name}' that his skin hangs on`);
    return r;
}

const RAD = Math.PI / 180;
export function placeOf({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 } = {}, mirrored = false) {
    const s = mirrored ? -1 : 1, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(turn[0] * RAD, s * turn[1] * RAD, s * turn[2] * RAD, 'YXZ'));
    return new THREE.Matrix4().compose(new THREE.Vector3(s * at[0], at[1], at[2]), q, new THREE.Vector3(size, size, size));
}
export function seatOn(creature, name, thing, place = {}, mirrored = false) {
    const { bone, rest } = jointOf(creature, name);
    thing.matrixAutoUpdate = false;
    thing.matrix.copy(rest).invert().multiply(placeOf(place, mirrored));
    // (its right-hand twin: the left one across the middle; both faces are drawn, a mirrored triangle runs the other way round)
    if (mirrored) thing.matrix.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    bone.add(thing); thing.matrixWorldNeedsUpdate = true;
    return thing;
}

// a stiff thing out of a file, on a joint
async function stiff(creature, o) {
    const sides = [], put = async (mirrored) => {
        const g = await parseShared(fileBytes(o.file), o.file), thing = new THREE.Group();
        for (const q of [...g.scene.children]) thing.add(q);
        thing.traverse((q) => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (mirrored) q.material.side = THREE.DoubleSide; } });
        sides.push([thing, seatOn(creature, o.on ?? 'head', thing, o, mirrored)]);
    };
    await put(false); if (o.mirror) await put(true);
    return { group: sides[0][0], groups: sides.map((x) => x[0]), remove() { for (const [q] of sides) q.removeFromParent(); } };
}

async function putOn(creature, name, o, tools) {
    if (o.file && !o.from) return await stiff(creature, o);
    if (!o.from || !o.wear) throw new Error(`[remix] part '${name}': say { from: './its_module.js', wear: 'itsFunction' } or { file: '.. .glb', on: 'head' }`);
    const wear = (await import(o.from))[o.wear];
    if (typeof wear !== 'function') throw new Error(`[remix] part '${name}': ${o.from} has no function ${o.wear}`);
    const { from: _f, wear: _w, ...numbers } = o;
    return (await wear(creature, numbers, tools)) ?? {};
}

function costOf(group) {
    let triangles = 0, draws = 0; const parts = [];
    group.traverse((m) => {
        if (!m.isMesh || !m.geometry?.attributes?.position) return;
        for (let q = m; q; q = q === group ? null : q.parent) if (q.visible === false) return;
        const g = m.geometry, all = g.index ? g.index.count : g.attributes.position.count, r = g.drawRange, n = Math.floor(Math.min(all, r.count === Infinity ? all : r.count) / 3) * (m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry && Number.isFinite(g.instanceCount) ? g.instanceCount : 1);
        if (!n) return;
        triangles += n; draws += 1; parts.push([m.name || m.material?.name || m.type, n]);
    });
    return { triangles, draws, parts };
}

// Bestiary.create({ remix }) comes here (bestiary.js, its first line); create: that same function, for the animal himself
export async function remix(opts, create) {
    const ask = typeof opts.remix === 'string' ? { name: opts.remix } : opts.remix === true ? {} : opts.remix, { name, recipe: own, variant: v0, ...asked } = ask, { remix: _r, variant: v1, species: _s, ...call } = opts;
    let recipe = own ?? RECIPES[name];
    if (!recipe) throw new Error(`[Bestiary] no remix called '${name}' (have: ${Object.keys(RECIPES).join(', ')})`);
    const variant = v0 ?? v1;
    if (variant != null) {
        if (!recipe.variants?.[variant]) throw new Error(`[Bestiary] the ${name ?? 'remix'} has no variant '${variant}' (have: ${Object.keys(recipe.variants || {}).join(', ')})`);
        recipe = over(recipe, recipe.variants[variant]);
    }
    recipe = over(recipe, asked);
    const auto = call.auto !== false, said = { ...over(recipe.animal ?? {}, call), auto: false, born: undefined };          // (his birth is laid round the finished remix, below)
    if (recipe.animal?.species) said.species = recipe.animal.species;
    // his walking table, changed for what he carries (a copy: the file's own stays as it is for everybody else)
    if (recipe.table && !said.quad && !said.sprawl) {
        const path = said.path ?? SPECIES[said.species]?.path, how = path ? manifest(fileBytes(path))?.motion : null, k = how?.quad ? 'quad' : how?.sprawl ? 'sprawl' : null, q = k ? structuredClone(how[k]) : null;
        if (!q) throw new Error(`[remix] ${name}: '${said.species ?? path}' has no walking table (motion.quad or motion.sprawl) to change`);
        said[k] = recipe.table(q) ?? q;
    }
    const c = recipe.make ? await (await import(recipe.make)).make({ ...said, ...(said.species ? {} : call) }, create, recipe) : await create(said);
    // what he wears
    const worn = c.worn ??= {}; if (c.wings && !worn.wings) worn.wings = c.wings;
    const tools = { seed: said.seed ?? 1, recipe, worn, opts: said };
    c.group.updateMatrixWorld(true);
    for (const [k, p] of Object.entries(recipe.parts ?? {})) if (p) worn[k] = await putOn(c, k, words(p), tools);
    const life = recipe.life?.(c, worn, tools) ?? null;
    const first = [...Object.values(worn).filter((w) => typeof w?.before === 'function' && w !== c.wings).map((w) => (t) => w.before(t)), ...(life?.before ? [(t) => life.before(t)] : [])];
    const last = [...Object.values(worn).filter((w) => typeof w?.update === 'function' && w !== c.wings).map((w) => (t) => w.update(t)), ...(life?.after ? [(t) => life.after(t)] : [])];
    if (first.length || last.length) {
        const inner = c.update;
        c.update = (t) => { for (const f of first) f(t); inner(t); for (const f of last) f(t); };
    }
    c.remix = { name: name ?? null, variant: variant ?? null, recipe, life, cost: () => costOf(c.group) };
    if (opts.trueMotion !== false) trueMotionOf(c.group);          // (whatever skinned part came on after the animal was finished)
    if (opts.born != null) { const inner = c.update; let t0 = opts.born === 'first' ? null : opts.born, made = false; c.age = (t) => Math.max(0, t - (t0 ??= t)); c.update = (t) => { if (made) inner(c.age(t)); else { made = true; inner(0); } }; }          // (his birth on the scene's clock, as in bestiary.js)
    if (auto) (globalThis._autoCreatures || (globalThis._autoCreatures = [])).push(c.update);
    c.update(0);
    return c;
}
export const names = () => Object.keys(RECIPES);

// a glb's own record without opening the rest of it
function manifest(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + v.getUint32(12, true)))).extras?.bestiary ?? null;
}
