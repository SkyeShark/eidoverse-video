// cyborg_sides.js: A CYBORG PART BY LIMB AND SIDE, IN ONE LINE, for animals and people alike.
//
//     create({ species: 'grey_wolf', cyborg: { foreleg: 'both', style: 'black_gold' } })                      side: 'L' | 'R' | 'both' (the wearer's own left and right)
//     create({ species: 'red_deer', cyborg: { foreleg: 'R', hindleg: 'both' } })                               a glb of one's own needs no row in species.js: create({ path, cyborg }) asks the file who he is
//     create({ species: 'human', sex: 'M', cyborg: { arm: 'R', style: { shell: '#5a1512' } } })                grown people only, on either side
//     create({ species: 'axolotl', cyborg: { parts: [{ limb: 'foreleg', side: 'L', style: 'brushed' }, { limb: 'foreleg', side: 'R', part: 'sprung_paw' }] } })       each side its own part and look
//     await creature.cyborg({ style: 'red' });   await creature.cyborg({ style: 'ivory_gold', part: 1 })                                            another look while it runs; part: its number in creature.cyborgParts, or its chain's name there (foreleg_R; the axolotl's: leg_fore_R)
//
// WHAT IT IS: a table (WEARS: whose limb takes which part, one file a side, % = L or R) and a function that writes the rows the mounting asks for ({ kind, chain, path }, see mountCyborgParts in bestiary.js, wearForearm, wearPersonLeg). A row that names its
// own file (`path`, `asset`, `bytes`) goes through untouched, so everything that worked before works as it did. The first part named for a limb is the one worn when nobody says which.
// THE RIGHT PART is the left one in the mirror: the same page, the same points in the same order, its own joints and records. One set of maps for both sides and all sizes of a part.
const P = 'work/bestiary/cyborg_parts/', HOOF = P + 'hoofed_leg/build/', ARM = P + 'human_arm/game/build/', HERE = P + 'both_sides/build/', OLD = 'work/bestiary/';

export const WEARS = {
    grey_wolf: { foreleg: { sprung_paw: HERE + 'wolf_sprung_paw_%.glb' } },                          // (drawn on the wolf in his fur; the first one, quadruped_leg/game/build, was measured on bare skin and lends the page)
    coyote: { foreleg: { sprung_paw: HERE + 'coyote_sprung_paw_%.glb' } },
    house_cat: { foreleg: { sprung_paw: HERE + 'cat_sprung_paw_%.glb' } },
    desert_cottontail: { foreleg: { sprung_paw: HERE + 'rabbit_sprung_paw_%.glb' } },
    brown_bear: { foreleg: { sprung_paw: HERE + 'bear_sprung_paw_%.glb' } },
    horse: { foreleg: { sprung_hoof: HOOF + 'horse_hoofed_fore_%.glb', sprung_paw: HERE + 'horse_sprung_paw_%.glb' }, hindleg: { sprung_hock: HOOF + 'horse_hoofed_hind_%.glb' } },      // (fore and hind leg wear one page)
    red_deer: { foreleg: { split_hoof: HOOF + 'stag_hoofed_fore_%.glb' }, hindleg: { split_hock: HOOF + 'stag_hoofed_hind_%.glb' } },      // (a split foot has two pasterns of its own; one page for deer, ram and llama, fore and hind)
    red_deer_hind: { foreleg: { split_hoof: HOOF + 'doe_hoofed_fore_%.glb' }, hindleg: { split_hock: HOOF + 'doe_hoofed_hind_%.glb' } },
    desert_bighorn: { foreleg: { climbing_hoof: HOOF + 'bighorn_hoofed_fore_%.glb' }, hindleg: { split_hock: HOOF + 'bighorn_hoofed_hind_%.glb' } },
    llama: { foreleg: { two_toed_pad: HOOF + 'llama_hoofed_fore_%.glb', sprung_paw: HERE + 'llama_sprung_paw_%.glb' }, hindleg: { split_hock: HOOF + 'llama_hoofed_hind_%.glb' } },      // (two soft pads with a nail each, as his own; the paw for the fun of it)
    axolotl: { foreleg: { sprung_paw: HERE + 'axolotl_sprung_paw_%.glb' } },
    stag_beetle: { foreleg: { digging: HERE + 'beetle_digging_leg_%.glb' }, eye: { compound: HERE + 'beetle_eye_dome_%.glb' } },
    octopus: { eye: { lens: OLD + 'cyborg_c4/eye_implant_lens.glb' }, arm: { knuckled: P + 'octopus_arm/live/mech_tentacle_soft.glb' } },      // (his foremost arm on that side, its outer half)
    greenland_shark: { eye: { deep: { pair: P + 'eye/build/greenland_deep_eye.glb' } } },      // both in one file: domes made for 2,000 metres in place of the two that have gone blind (runtime/deep_eye.js); the parasite is gone on the side that wears one
    human: { arm: { braided_hand: { F: ARM + 'braided_hand_F_%.glb', M: ARM + 'braided_hand_M_%.glb' } } },
};
const LIMBS = ['foreleg', 'hindleg', 'arm', 'leg', 'eye'];
const CHAIN = { axolotl: { foreleg: 'leg_fore_', hindleg: 'leg_hind_' }, stag_beetle: { foreleg: 'leg_f_' } };      // (whose chains are not simply called after the limb)
// (older: the tentacle drawn for his older bodies, variants.before and .cinematic: bestiary.js takes it where the animal is not moved by soft_arms.js; the new one is the same design, knuckle for knuckle, laid along his new arm)
const ROW = { octopus: { arm: { kind: 'mech_tentacle', cut: 8, older: OLD + 'cyborg_c5/mech_tentacle.glb', on: { L: 'arm7', R: 'arm0' } } } };      // (a part that is mounted in another way than legs and arms are)
const LOOK = { stag_beetle: { foreleg: 'black_gold' } };      // (the look a part has when nobody names one, `family` = white as it was drawn: bare white on a dark beetle shouts)
const ALSO = { cat: 'house_cat', wolf: 'grey_wolf' };                                // (names people know them by, where the file says another)
const SIDES = { L: ['L'], R: ['R'], left: ['L'], right: ['R'], both: ['L', 'R'], LR: ['L', 'R'] };

export function grownOnly(x = {}) {
    // CYBORG PARTS ARE FOR GROWN PEOPLE, on either side: whoever is young or under 18, in any place an age can stand, is refused. x: create()'s own options (asked before anybody is built), or a finished person
    if (x.young || [x.age, x.record?.age, x.body?.age, x.face?.age, x.skin?.age, x.identity?.age, x.identity?.body?.age].some((v) => v != null && Number(v) < 18)) {
        throw new Error('[Bestiary] cyborg parts are for grown people only: nothing of this family is mounted on anyone under 18');
    }
}

export function wears(species) {
    // what this wearer can put on: { foreleg: ['sprung_paw'], ... } ({} for one who has nothing yet)
    return Object.fromEntries(Object.entries(WEARS[species] || WEARS[ALSO[species]] || {}).map(([l, p]) => [l, Object.keys(p)]));
}

export function cyborgRows(c, { species, sex = 'F' } = {}) {
    // c: create()'s opts.cyborg; -> the same with every limb and side written out as rows of `parts`. Untouched (the same object) where it names none
    if (!c || typeof c !== 'object') return c;
    const short = LIMBS.filter((l) => c[l] != null && c[l] !== false), rows = c.parts || [];
    if (!short.length && !rows.some((r) => r?.limb)) return c;
    const out = [], have = WEARS[species] || WEARS[ALSO[species]] || {}, list = Object.entries(wears(species)).map(([l, p]) => `${l} (${p.join(', ')})`).join('; ') || 'nothing yet';
    const add = (row) => {
        const { limb, side = 'both', part, size, ...rest } = row, of = have[limb], look = LOOK[species]?.[limb];
        if (look && rest.style == null && c.style == null) rest.style = look;
        if (!LIMBS.includes(limb)) throw new Error(`[cyborg] limb '${limb}' (one of ${LIMBS.join(', ')})`);
        if (!SIDES[side]) throw new Error(`[cyborg] side '${side}' (L, R or both: the wearer's own left and right)`);
        if (!of) throw new Error(`[cyborg] ${species} wears no cyborg ${limb}; for this one there is: ${list}`);
        const name = part ?? Object.keys(of)[0];
        let f = of[name];
        if (!f) throw new Error(`[cyborg] no ${limb} '${part}' for ${species}; for this one there is: ${list}`);
        if (f.F) { f = f[size ?? sex]; if (!f) throw new Error(`[cyborg] size '${size ?? sex}' (F or M)`); }
        if (f.pair) { out.push({ ...rest, kind: 'eye_implant', socket: `socket_eye_${SIDES[side][0]}`, side: SIDES[side].length > 1 ? 'both' : SIDES[side][0], path: f.pair }); return; }      // (one file for both sides: one row, one draw)
        for (const s of SIDES[side]) {
            const path = typeof f === 'string' ? f.replace('%', s) : f[s];
            if (limb === 'eye') out.push({ ...rest, kind: 'eye_implant', socket: `socket_eye_${s}`, side: s, path });
            else if (ROW[species]?.[limb]) { const { on, ...how } = ROW[species][limb]; out.push({ ...how, ...rest, chain: on[s], side: s, path }); }
            else out.push({ ...rest, kind: limb === 'arm' ? 'mech_arm' : 'mech_leg', chain: `${CHAIN[species]?.[limb] ?? limb + '_'}${s}`, side: s, path });
        }
    };
    // foreleg: 'both' | { side, part, style, ... } | a list of such
    for (const l of short) for (const v of [c[l]].flat()) add(typeof v === 'string' ? { limb: l, side: v } : v === true ? { limb: l } : { ...v, limb: l });
    for (const r of rows) if (r.limb && !(r.path || r.asset || r.bytes)) add(r); else out.push(r);
    // no limb twice on one side
    const seen = new Set();
    for (const r of out) { const k = r.chain ?? r.socket; if (k && r.kind !== 'hose' && r.kind !== 'feed') { if (seen.has(k)) throw new Error(`[cyborg] two parts on ${k}`); seen.add(k); } }
    const rest = Object.fromEntries(Object.entries(c).filter(([k]) => !LIMBS.includes(k)));
    return { ...rest, parts: out };
}

export function styleLimbs(person) {
    // a person's limbs take a look as an animal's do: person.cyborg({ style }) for all, { style, part: 'arm_R' | 'arm' | 'leg' } for some
    person.cyborg = async (c = {}) => {
        const on = Object.entries(person.cyborgLimbs || {}).filter(([k]) => c.part == null || k === c.part || k.startsWith(c.part + '_'));
        if (c.style !== undefined) for (const [, l] of on) await l.style?.(c.style);
        return on.map(([k]) => k);
    };
    return person;
}
