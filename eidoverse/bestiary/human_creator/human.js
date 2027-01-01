const THREE = globalThis.THREE;

import { makeFaceEval } from './human_face_eval.js';
import { addControls } from './human_controls.js';
import { lifeOf } from './human_life.js';
import { underCloth } from './human_suit.js';
import { addSpeechControls, speechOf } from './human_speech.js';
import { letGo } from './gltf_cache.js';
import { due, whole, sliced, Pace, Tables, tooLate } from './human_slices.js';
import { updateBrowFold } from './brow_motion.js';
import { humanDriversSteps } from './human_drivers.js';
import { skinShapes } from './arm_drivers.js';
import { smoothVisemes } from './human_visemes.js';
import { initGraftDOF, applyGraftDOF, applyGraftContact, keepArmPose, restoreArmPose, graftTwists } from './robot_hand_dof.js';
import { attachCoat, loadCoat, scalpLayer, scalpBed, hairTypeLook, hairColourLook, hairColourIsNatural, hairSecondColours, hairGleam, hairGreyLook, greyZoneMap, springGrid, COAT_LOOK } from './coat.js';
import { accessory, wear } from './accessories.js';
import { vrmLocomotion } from './locomotion.js';
import { vrmSpine } from './spine.js';
import * as HS from './human_skin.js';
import { setOldSkin, hasOldSkin, stanceAt, gaitOf } from './human_age.js';
import { garmentMaterial } from './garment_material.js';
import { hairOver, clothForHair } from './human_over.js';
import { fringeOf, FRINGE_RANGE } from './human_fringe.js';
import { closet, nothing, wardrobe, wearable, named } from './human_clothes.js';
import { SPECIES, manifestOf } from './species.js';
import { installLadder } from './human_ladder.js';
import { fineEnds, fingerEnds } from './human_fingertips.js';
import { ARM_WORDS, GESTURES } from './human_hands.js';
import { installNails } from './human_nails.js';
export { SHAPES as NAIL_SHAPES, POLISH as NAIL_POLISH } from './human_nails.js';
import { parseShared, fileBytes, fileSteps } from './gltf_cache.js';
import { lookIdentity, lookDerived, applyLook, hexToSkin, makeupOf, skinLightness } from './human_look.js';
import * as FB from './human_brows.js';
import * as BEARD from './human_beard.js';
import { mixOf, buildNamed } from './human_mix.js';
import { installCpu } from './human_cpu.js';

const W = 'work/bestiary';

export const HUMAN_DEFAULT_FACE = { F: 'white', M: 'white' };

export const HUMAN_DEFAULT_BODY = { F: { girdle: 1 }, M: { trapezius: 1.5, column: 1, girdle: 1 } };

const HAIR_GREY_AGE = [[30, 0], [35, 0.03], [40, 0.08], [45, 0.15], [55, 0.27], [65, 0.40], [75, 0.60], [85, 0.80], [95, 0.92], [110, 1]];
export function hairGreyAtAge(age, sex = 'F', toneHair = null) {
    if (age == null || !Number.isFinite(+age)) return 0;
    const a = +age - (toneHair === 'black' ? 10 : toneHair === 'darkbrown' ? 4 : 0), T = HAIR_GREY_AGE;
    let g = a <= T[0][0] ? 0 : 1;
    for (let i = 1; i < T.length; i++) {
        if (a > T[i - 1][0] && a <= T[i][0]) g = T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
    }
    return Math.min(1, Math.max(0, g * (sex === 'M' ? 1.07 : 0.93)));
}

export function hairThinAtAge(age, sex = 'F', seed = null) {
    if (age == null || !Number.isFinite(+age)) return 0;
    const T = sex === 'M' ? [[34, 0], [50, 0.20], [65, 0.42], [80, 0.58], [95, 0.68]] : [[48, 0], [65, 0.24], [80, 0.46], [95, 0.60]], a = +age;
    let g = a <= T[0][0] ? 0 : T[T.length - 1][1];
    for (let i = 1; i < T.length; i++) if (a > T[i - 1][0] && a <= T[i][0]) g = T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
    let own = 0.8;
    if (seed != null) { let h = Math.imul((seed | 0) + 77, 0x9E3779B1) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x85EBCA6B) >>> 0; own = 0.25 + 1.25 * ((h ^ (h >>> 13)) >>> 0) / 4294967296; }

    return Math.min(sex === 'M' ? 0.85 : 0.40, g * own);
}

export const SKIN_PACKS = {
    raw: (sex) => `${W}/human_creator/skin5/fold535/skin_maps_${sex}.skm`,
    full: (sex) => `${W}/human_creator/tex1/skin/skin_maps_${sex}_full.skm`,
    game: (sex) => `${W}/human_creator/tex1/skin/skin_maps_${sex}_game.skm`,
};
export const skinPackPath = (want, sex) => (SKIN_PACKS[want] ? SKIN_PACKS[want](sex) : want);

export const LIVING_HAIR = true;
export { FRINGE_RANGE } from './human_fringe.js';
export const HUMAN_SLOTS = {

    base: (sex) => (sex === 'M' ? SPECIES.human?.variants?.M?.path : SPECIES.human?.path) || `${W}/human/hb1/build/glb/human_${sex}.glb`,
    outfits: ['tee', 'shirt_ss', 'shirt_ls', 'shirt_ls_tie'],
    sewn: (sex, o) => named(o),
    outfit: (sex, top) => `${W}/human/clothing_b2/glb/human_${sex}_${top}_base.glb`,
    hand: (sex) => `${W}/cyborg_robot/c3/glb/human_${sex}_c3.glb`,

    hairs: { F: ['bob', 'bun', 'crop', 'curly', 'long', 'mohawk', 'ponytail', 'spiky'],
        M: ['bun', 'crop', 'curly', 'long', 'mohawk', 'ponytail', 'spiky'] },

    hair: (style, sex) => ((!/_b6$/.test(style) && HUMAN_SLOTS.realistic[sex]?.[style])
        || `${W}/human_creator/brows/assets/hair_b6/coat_human_${style.replace(/_b6$/, '')}_b6_${sex}.glb`),

    realistic: { F: { shoulder: `${W}/human_creator/hair2/assets/coat_human_shoulder_side_part_F.glb`,

            pixie: `${W}/human_creator/hair7/assets/coat_human_pixie_swept_fringe_F.glb`,
            bob: `${W}/human_creator/hair3/assets/coat_human_bob_swept_fringe_F.glb`,
            long: `${W}/human_creator/hair6/assets/coat_human_long_side_part_F.glb`,
            longNape: `${W}/human_creator/hair6/nape62/coat_human_long_side_part_F.glb`,
            longCurve: `${W}/human_creator/hair6/curve78/coat_human_long_side_part_F.glb`,
            longFlow: `${W}/human_creator/hair6/flow80/coat_human_long_side_part_F.glb`,
            longGuard: `${W}/human_creator/hair6/bend638/coat_human_long_side_part_F.glb`,

            afro: `${W}/human_creator/hair4/assets/coat_human_afro_short_F.glb`,

            ringlets: `${W}/human_creator/hair5/assets/coat_human_curly_medium_F.glb` },
        M: { crop: `${W}/human_creator/hair7/assets/coat_human_crop_side_part_M.glb`,
            swept: `${W}/human_creator/hair7/assets/coat_human_medium_swept_back_M.glb`,
            afro: `${W}/human_creator/hair4/assets/coat_human_afro_short_M.glb` } },

    brows: (sex) => `${W}/human_creator/brows/assets/brows_${sex}.glb`,
    lashes: (sex) => `${W}/human_creator/brows/assets/lashes_${sex}.glb`,

    oldSkin: `${W}/human_creator/wrinkle/assets/old_skin_and_hand.bin`,
    lut: { albedo: `${W}/human_creator/look/assets/lut/skin_lut_albedo.f16`, trans: `${W}/human_creator/look/assets/lut/skin_lut_trans.f16`,
        preint: `${W}/human/h3/material/lut/skin_lut_preint.f16`, lip: `${W}/human_creator/look/assets/lut/skin_lut_lip.f16` },

    capConform: (sex) => `${W}/human/hb1/build/seats/cap_conform_${sex}.bin`,

    skin: (sex) => `${W}/human_creator/skin2/assets/skin_maps_${sex}.skm`,
    makeup: (sex) => `${W}/human_creator/makeup791/assets/eyes_${sex}.bin`,
};

Object.assign(HUMAN_SLOTS.realistic.F, {
    longGuard: `${W}/human_creator/hair12/v4/coats/coat_human_long_side_part_F.glb`,
    long: `${W}/human_creator/hair12/v4/coats/coat_human_long_side_part_F.glb`,
    longDense: `${W}/human_creator/hair8/assets/coat_human_long_side_part_F.glb`,
    long790: `${W}/human_creator/hair6/bend638/coat_human_long_side_part_F.glb`,
    shoulder: `${W}/human_creator/hair12/v4/coats/coat_human_shoulder_side_part_F.glb`,
    bob: `${W}/human_creator/hair12/v4/coats/coat_human_bob_swept_fringe_F.glb`,
    pixie: `${W}/human_creator/hair11/assets/coat_human_pixie_swept_fringe_F.glb`,
});

Object.assign(HUMAN_SLOTS.realistic.M, {
    crop: `${W}/human_creator/hair11/assets/coat_human_crop_side_part_M.glb`,
    swept: `${W}/human_creator/hair11/assets/coat_human_medium_swept_back_M.glb`,

    buzz: `${W}/human_creator/hair9/assets/coat_human_buzz_M.glb`,
    receded: `${W}/human_creator/hair11/assets/coat_human_crop_receded_M.glb`,
    fade: `${W}/human_creator/hair11/assets/coat_human_fade_M.glb`,
});

Object.assign(HUMAN_SLOTS.realistic.F, {
    ponytail: `${W}/human_creator/hair9/assets/coat_human_ponytail_F.glb`,
    bun: `${W}/human_creator/hair9/assets/coat_human_bun_F.glb`,
    braid: `${W}/human_creator/hair9/assets/coat_human_braid_F.glb`,
});
Object.assign(HUMAN_SLOTS.realistic.M, { bun: `${W}/human_creator/hair9/assets/coat_human_bun_M.glb` });

Object.assign(HUMAN_SLOTS.realistic.F, {
    crop: `${W}/human_creator/hair11/assets/coat_human_crop_side_part_F.glb`,
    fade: `${W}/human_creator/hair11/assets/coat_human_fade_F.glb`,
    swept: `${W}/human_creator/hair11/assets/coat_human_medium_swept_back_F.glb`,
    buzz: `${W}/human_creator/hair9/assets/coat_human_buzz_F.glb`,
});
Object.assign(HUMAN_SLOTS.realistic.M, {
    long: `${W}/human_creator/hair12/v4/coats/coat_human_long_side_part_M.glb`,
    shoulder: `${W}/human_creator/hair12/v4/coats/coat_human_shoulder_side_part_M.glb`,
    bob: `${W}/human_creator/hair12/v4/coats/coat_human_bob_swept_fringe_M.glb`,
    pixie: `${W}/human_creator/hair11/assets/coat_human_pixie_swept_fringe_M.glb`,
    ponytail: `${W}/human_creator/hair9/assets/coat_human_ponytail_M.glb`,
    braid: `${W}/human_creator/hair9/assets/coat_human_braid_M.glb`,
    ringlets: `${W}/human_creator/hair9/assets/coat_human_curly_medium_M.glb`,
});

for (const x of ['F', 'M']) Object.assign(HUMAN_SLOTS.realistic[x], Object.fromEntries([['wavy', 'long'], ['wavy_shoulder', 'shoulder'], ['wavy_bob', 'bob']]
    .map(([name, cut]) => [name, `${W}/human_creator/hair12/v4/coats/coat_human_wavy_${cut}_${x}.glb`])));

for (const x of ['F', 'M']) for (const cut of ['bob', 'long']) HUMAN_SLOTS.realistic[x][`${cut}_bangs`] = `${W}/human_creator/hair12/v4/coats/coat_human_${cut}_full_fringe_${x}.glb`;

for (const x of ['F', 'M']) for (const [name, lane] of Object.entries({ box_braids: 'braids796', locs: 'braids796', cornrows: 'braids796' })) HUMAN_SLOTS.realistic[x][name] = `${W}/human_creator/${lane}/assets/coat_human_${name}_${x}.glb`;

Object.assign(HUMAN_SLOTS.realistic.F, {
    ringlets: `${W}/human_creator/hair10/assets/coat_human_curly_medium_F.glb`,
    ringletsDense: `${W}/human_creator/hair5/assets/coat_human_curly_medium_F.glb`,
    afro: `${W}/human_creator/hair10/assets/coat_human_afro_short_F.glb`,

    afroNext: `${W}/human_creator/hair10/out/F/coat_human_afro_short_a15.glb`,
    afroDense: `${W}/human_creator/hair4/assets/coat_human_afro_short_F.glb`,
});
Object.assign(HUMAN_SLOTS.realistic.M, {
    afro: `${W}/human_creator/hair10/assets/coat_human_afro_short_M.glb`,
    afroDense: `${W}/human_creator/hair4/assets/coat_human_afro_short_M.glb`,
});

HUMAN_SLOTS.realistic.F.receded = `${W}/human_creator/hair11/assets/coat_human_crop_receded_F.glb`;

for (const [x, cuts] of Object.entries({ M: { crop: 'crop_side_part', swept: 'medium_swept_back', receded: 'crop_receded', fade: 'fade', pixie: 'pixie_swept_fringe', buzz: 'buzz' }, F: { crop: 'crop_side_part', swept: 'medium_swept_back', receded: 'crop_receded', fade: 'fade', pixie: 'pixie_swept_fringe', buzz: 'buzz' } })) for (const [name, file] of Object.entries(cuts)) HUMAN_SLOTS.realistic[x][name] = `${W}/human_creator/short795/assets/coat_human_${file}_${x}.glb`;

const REF_ID = { F: { freckles: 0.0, moles: 15, mottle: 1.0, seed: 3, iris: 0x565042, irisInner: [1.16, 0.96, 0.73],
    browHair: [0.50, 0.49, 0.52] },
    M: { freckles: 0.0, moles: 15, mottle: 1.0, seed: 5, iris: 0x553f34, irisInner: [0.76, 0.76, 0.37],
        browHair: [0.44, 0.43, 0.46] } };

function hash01(i, seed) {
    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
    x ^= x >>> 16;
    return (x >>> 8) / 16777216;
}
const bytesOf = (o, key, path) => o?.[key] || globalThis.ASSETS?.[key] || Deno.readFileSync(path);
const toBuf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

const parseVRM = (bytes, key = null, o = {}) => parseShared(bytes, key, { vrm: true, ...o });

const lin = (hex) => new THREE.Color(hex);
function lab(c) {

    const X = 0.4124 * c.r + 0.3576 * c.g + 0.1805 * c.b, Y = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const Z = 0.0193 * c.r + 0.1192 * c.g + 0.9505 * c.b;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(X / 0.9505), fy = f(Y), fz = f(Z / 1.089);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function half2float(h) {
    const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    if (e === 0) return s * Math.pow(2, -14) * (f / 1024);
    if (e === 31) return f ? NaN : s * Infinity;
    return s * Math.pow(2, e - 15) * (1 + f / 1024);
}

export function skinFromHex(hex, lutBytes) {
    return hexToSkin(hex, lutBytes, HS.K);
}

const HAIR_PRESETS = {
    red: { eumelanin: 0.15, pheomelanin: 1.15 },
    auburn: { eumelanin: 0.6, pheomelanin: 0.9 },
    grey: { eumelanin: 0.35, pheomelanin: 0.08, grey: 0.75 },
    white: { eumelanin: 0.05, pheomelanin: 0.02, grey: 1.0 },
};

export const HAIR_NEUTRAL = { pigment: 1.0, eumelanin: 0.3, pheomelanin: 0.12, pigmentPath: 4.0, dye: [0.5, 0.5, 0.5],
    dyeAmount: 0.0, tint: [1.0, 1.0, 1.0], grey: 0.0 };
const numeric = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => typeof v === 'number' || Array.isArray(v)));
export function hairLook(colour, presets = {}) {
    if (colour == null) return {};
    if (typeof colour === 'object') return colour;
    if (typeof colour === 'string') return { ...numeric(presets[colour] || HAIR_PRESETS[colour] || {}) };
    const s = new THREE.Color(colour);
    const sr = { r: 0, g: 0, b: 0 };
    s.getRGB(sr, THREE.SRGBColorSpace);
    const L = 0.2126 * sr.r + 0.7152 * sr.g + 0.0722 * sr.b;
    const mx = Math.max(sr.r, sr.g, sr.b), mn = Math.min(sr.r, sr.g, sr.b), ch = mx - mn;
    let h = 0;
    if (ch > 1e-6) {
        if (mx === sr.r) h = ((sr.g - sr.b) / ch) % 6; else if (mx === sr.g) h = (sr.b - sr.r) / ch + 2; else h = (sr.r - sr.g) / ch + 4;
        h *= 60; if (h < 0) h += 360;
    }
    const sat = mx > 0 ? ch / mx : 0;
    if (sat < 0.18 && L > 0.42) return { ...HAIR_PRESETS[L > 0.8 ? 'white' : 'grey'] };
    const natural = (h <= 48 || h >= 345) && sat < 0.85;
    if (natural || sat < 0.25) {
        if (L < 0.10) return numeric(presets.black);
        if ((h <= 22 || h >= 345) && sat > 0.5 && L < 0.6) return { ...HAIR_PRESETS[L < 0.3 ? 'auburn' : 'red'] };
        if (L < 0.32) {

            const b = numeric(presets.brown);
            const tl = new THREE.Color(colour);
            const yl = 0.2126 * tl.r + 0.7152 * tl.g + 0.0722 * tl.b;
            const k = Math.max(0.15, Math.min(1.6, yl / 0.0727));
            b.tint = (b.tint || [0.5, 0.5, 0.5]).map((x) => x * k);
            return b;
        }
        return presets.blonde ? numeric(presets.blonde) : { eumelanin: 0.3, pheomelanin: 0.12 };
    }

    const base = [0.553, 0.358, 0.117];
    const t = new THREE.Color(colour);
    const D = [t.r / base[0], t.g / base[1], t.b / base[2]];
    const m = Math.max(...D);
    return { eumelanin: 0.3, pheomelanin: 0.12, pigmentPath: 4.0, dye: D.map((x) => x / (2 * m)), dyeAmount: 1.0,
        tint: [m, m, m].map((x) => Math.min(x, 3.0)) };
}

export const BROW_NATURAL = { F: 'dirtyblonde', M: 'darkbrown' };
const _M3 = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]];
const _M3i = [[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]];
const _WHITE = [0.95047, 1.0, 1.08883];
function linToLab(c) {
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const [fx, fy, fz] = _M3.map((r, i) => f((r[0] * c[0] + r[1] * c[1] + r[2] * c[2]) / _WHITE[i]));
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function labToLin([L, a, b]) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const g = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27));
    const xyz = [g(fx) * _WHITE[0], g(fy) * _WHITE[1], g(fz) * _WHITE[2]];
    return _M3i.map((r) => r[0] * xyz[0] + r[1] * xyz[1] + r[2] * xyz[2]);
}

function hairShownLab(L) {
    const eu = L.eumelanin || 0, ph = L.pheomelanin || 0, path = L.pigmentPath ?? 4, t = L.tint || [1, 1, 1];
    const d = L.dye || [0.5, 0.5, 0.5], da = L.dyeAmount || 0;
    const sg = [0.419 * eu + 0.187 * ph, 0.697 * eu + 0.4 * ph, 1.37 * eu + 1.05 * ph];
    return linToLab(sg.map((s, i) => {
        const p = Math.exp(-s * path);
        return Math.sqrt(Math.max(0, (p + (Math.min(1, p * d[i] * 2) - p) * da) * t[i]));
    }));
}
function labRuleAlbedo(L, col) {
    const [l, a, b] = hairShownLab(L);
    const C = Math.hypot(a, b), h = Math.atan2(b, a);
    const l2 = l * (col.L_scale - (col.L_drop ?? 0) * Math.max(0, l - (col.L_knee ?? 50)) / 100);
    const C2 = Math.min(C * col.C_scale, col.C_max * Math.pow(l2 / 50, col.C_pow ?? 1));
    const h2 = h + (col.hue_deg * Math.PI / 180 - h) * col.hue_w;
    return labToLin([l2, C2 * Math.cos(h2), C2 * Math.sin(h2)]).map((x) => Math.min(1, Math.max(1e-4, x)) ** 2);
}

export function naturalHairLook(sex, worn = null) {
    const own = hairTypeLook('straight', BROW_NATURAL[sex] || BROW_NATURAL.F);
    if (!worn) return own;
    const [, a, b] = hairShownLab(worn);
    const C = Math.hypot(a, b), h = Math.atan2(b, a) * 180 / Math.PI;
    return C < 14 || (h > 15 && h < 105) ? worn : own;
}
export function browLashLook(man, natural, sex) {
    const L = hairTypeLook('straight', BROW_NATURAL[sex] || BROW_NATURAL.F);
    for (const [k, v] of Object.entries(man.look || {})) if (k in COAT_LOOK) L[k] = v;
    const col = man.colour || {};
    if (col.model === 'lab') {
        L.tint = labRuleAlbedo(natural, col);
        L.eumelanin = 0; L.pheomelanin = 0; L.dyeAmount = 0; L.pigment = 1.0;
    }
    L.specular = (L.specular ?? 0.3) * (col.specular_scale ?? 1);
    return L;
}

function underlayFarHair(ul, albedo) {
    const k = albedo.map((x, i) => Math.min(1, ul.hair_gain * Math.sqrt(Math.max(0, x)) / ul.skin_ref[i]));
    return k.map((x) => 1 - ul.cover * (1 - x));
}

async function coatImage(cg, index) {
    const parser = cg.parser;
    const img = parser.json.images?.[parser.json.textures?.[index]?.source];
    let t;
    if (typeof globalThis.loadImageTexture === 'function' && img && img.bufferView !== undefined) {
        const bv = await parser.getDependency('bufferView', img.bufferView);
        t = await globalThis.loadImageTexture(new Uint8Array(bv), { flipY: false, wrap: THREE.ClampToEdgeWrapping });
    } else {
        t = await parser.getDependency('texture', index);
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
    t.colorSpace = THREE.NoColorSpace;
    return t;
}

function rideMissingJoints(cg, have) {
    cg.scene.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        for (const b of o.skeleton.bones) {
            if (!have.has(b.name)) b.name = /_L$/.test(b.name) ? 'hand_L' : /_R$/.test(b.name) ? 'hand_R' : 'head';
        }
    });
}

function cullLike(c3Body, outfitBody, outfitFullIndex) {
    const key = (x, y, z) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    const P3 = c3Body.geometry.attributes.position, PO = outfitBody.geometry.attributes.position;
    const at = new Map();
    for (let i = 0; i < P3.count; i++) at.set(key(P3.getX(i), P3.getY(i), P3.getZ(i)), i);
    const map = new Int32Array(PO.count).fill(-1);
    for (let i = 0; i < PO.count; i++) map[i] = at.get(key(PO.getX(i), PO.getY(i), PO.getZ(i))) ?? -1;
    const tri = (a, b, c) => [a, b, c].sort((p, q) => p - q).join(',');
    const kept = new Set();
    const ki = outfitBody.geometry.index.array;
    for (let k = 0; k < ki.length; k += 3) kept.add(tri(ki[k], ki[k + 1], ki[k + 2]));
    const hidden = new Set();
    const fi = outfitFullIndex.array;
    for (let k = 0; k < fi.length; k += 3) {
        if (kept.has(tri(fi[k], fi[k + 1], fi[k + 2]))) continue;
        const a = map[fi[k]], b = map[fi[k + 1]], c = map[fi[k + 2]];
        if (a >= 0 && b >= 0 && c >= 0) hidden.add(tri(a, b, c));
    }
    const ci = c3Body.geometry.index.array, out = [];
    let dropped = 0;
    for (let k = 0; k < ci.length; k += 3) {
        if (hidden.has(tri(ci[k], ci[k + 1], ci[k + 2]))) { dropped++; continue; }
        out.push(ci[k], ci[k + 1], ci[k + 2]);
    }
    const g = c3Body.geometry.clone();
    g.setIndex(out);
    c3Body.geometry = g;
    return { hidden: hidden.size, dropped, kept: out.length / 3 };
}

function rebindGarment(mesh, skC3) {
    const byName = new Map(skC3.bones.map((b, i) => [b.name, i]));
    const src = mesh.skeleton.bones.map((b) => b.name);
    const g = mesh.geometry.clone();
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    let moved = 0;
    for (let v = 0; v < si.count; v++) {
        for (let c = 0; c < 4; c++) {
            const nm = src[si.getComponent(v, c)];
            let k = byName.get(nm);
            if (k === undefined) {
                if (sw.getComponent(v, c) > 0) moved++;
                k = byName.get(/_L$/.test(nm) ? 'hand_L' : /_R$/.test(nm) ? 'hand_R' : 'root') ?? 0;
            }
            si.setComponent(v, c, k);
        }
    }
    si.needsUpdate = true;
    const m = new THREE.SkinnedMesh(g, mesh.material);
    m.name = mesh.name;
    m.userData = { ...mesh.userData };
    m.bind(skC3, mesh.bindMatrix);
    return { mesh: m, moved };
}

const ZONES = new Tables(4);
function greyZones(g) {
    if (!g?.attributes?.position || !g.attributes.uv) return greyZoneMap(g);
    const raw = (a) => a?.data?.array ?? a?.array ?? null, key = [raw(g.attributes.position), raw(g.attributes.uv), raw(g.index)];
    let z = ZONES.get(key); if (!z) { key[0] = key[0].slice(); z = ZONES.set(key, greyZoneMap(g)); }
    const { data, width, height } = z.image, t = new THREE.DataTexture(data.slice(), width, height, z.format, z.type);
    Object.assign(t, { colorSpace: z.colorSpace, minFilter: z.minFilter, magFilter: z.magFilter, generateMipmaps: z.generateMipmaps, needsUpdate: true });
    return t;
}

export async function createHuman(opts = {}) {
    const pace = opts.slices ? new Pace(opts.slices) : null, it = making(opts, pace);
    return pace ? sliced(it, pace) : whole(it);
}
function* making(opts, pace) {
    const so = {};
    let there = false;
    try { const h = yield* (pace ? unseen(building(opts, pace, so), so) : building(opts, pace, so)); there = true; return h; } finally { if (!there) so.leave?.(); }
}

function* unseen(it, so) {
    let how = 'next', x, done = false;
    try {
        for (;;) {
            so.in?.();
            let r; try { r = it[how](x); } finally { so.out?.(); }
            if (r.done) { done = true; so.in?.(); return r.value; }
            how = 'next'; x = undefined;
            try { x = yield r.value; } catch (e) { how = 'throw'; x = e; }
        }
    } finally { if (!done) it.return?.(); }
}
function* building(opts, pace, so) {

    const { adultsOnly, agesIn } = yield import('./human_identity.js'); adultsOnly(...agesIn(opts));
    const sex = /^m/i.test(opts.sex || '') ? 'M' : 'F';
    opts = { ...opts };

    if (opts.build != null) {
        const b = buildNamed(opts.build, sex); opts.mix ??= b.mix;
        if (opts.body?.weight_kg != null && opts.body.bmi == null) delete b.body.bmi;
        if (opts.body !== null && Object.keys(b.body).length) opts.body = { ...b.body, ...(opts.body || {}) };
    }

    const some = (o) => o === true || (o != null && typeof o === 'object' && !o.bytes);
    const defaultLashes=opts.lashes===undefined || some(opts.lashes);
    if (defaultLashes) opts.lashes = { ...opts.lashes,
        upper:{ curl:sex==='F'?18:14, length:sex==='F'?1.20:1.08, density:1.43, ...opts.lashes?.upper },
        lower:{ density:1.28, length:1.12, ...opts.lashes?.lower }
    };
    const defaultBrow=opts.brows===undefined || (some(opts.brows) && opts.brows.shape == null);
    if (defaultBrow) opts.brows = {density:sex==='F'?1.18:1.07, ...opts.brows,
        underlay:{near:sex==='F'?1.19:1.13, gain:sex==='F'?1.72:1.52, ...opts.brows?.underlay}};
    opts.outfit = wearable(sex, opts.outfit);
    if (nothing(opts.outfit)) opts.outfit = null;
    const sewn = wardrobe(sex, opts.outfit);
    const outfitOpt = sewn ? { top: sewn[0].kind } : typeof opts.outfit === 'string' ? { top: opts.outfit } : (opts.outfit || null);
    const top = outfitOpt ? (outfitOpt.top || (outfitOpt.tie != null ? 'shirt_ls_tie' : 'tee')) : null;
    if (top && !sewn && !HUMAN_SLOTS.outfits.includes(top)) {
        throw new Error(`[Bestiary] human outfit '${top}' (have: ${HUMAN_SLOTS.outfits.join(', ')})`);
    }
    const handOpt = opts.hand === 'robot' || opts.hand === true ? { L: 'robot', R: 'robot' }
        : (opts.hand && typeof opts.hand === 'object' ? opts.hand : null);
    const robotHand = !!(handOpt && (handOpt.L === 'robot' || handOpt.R === 'robot'));
    const report = [];

    const bodyPath = opts.path || (robotHand ? HUMAN_SLOTS.hand(sex) : top && !sewn ? HUMAN_SLOTS.outfit(sex, top) : HUMAN_SLOTS.base(sex));
    const own = opts.bytes || globalThis.ASSETS?.[opts.asset];

    let skinPack = null;
    if (opts.skinMaps !== false && !own) {
        const sp0 = typeof opts.skinMaps === 'string' ? skinPackPath(opts.skinMaps, sex) : HUMAN_SLOTS.skin(sex);
        if (/\.skm$/i.test(sp0)) { try { skinPack = HS.skinMapPack(yield* fileSteps(sp0), sp0); } catch (_) { skinPack = null; } }
    }
    const gltf = yield parseVRM(own || (yield* fileSteps(bodyPath)), own ? null : bodyPath + (skinPack ? '#skinpack' : ''),
        skinPack ? { skip: (json) => HS.skinPackReplaces(json, skinPack), pace } : { pace });
    const vrm = gltf.userData.vrm;
    if (!vrm) throw new Error(`[Bestiary] human: ${bodyPath} did not load as a VRM (is VRMLoaderPlugin injected?)`);
    const bx = gltf.userData?.bestiary || gltf.parser?.json?.extras?.bestiary || {};
    const human = bx.human || {};
    let outfitGltf = top && !sewn && !robotHand ? gltf : null;
    if (top && !sewn && robotHand) {
        outfitGltf = yield parseVRM(fileBytes(HUMAN_SLOTS.outfit(sex, top)), HUMAN_SLOTS.outfit(sex, top), { pace });
        report.push(`outfit '${top}' composed on the robot-handed body (no forge build of the pair)`);
    }
    if (handOpt && (handOpt.L !== handOpt.R)) report.push(`hand ${JSON.stringify(handOpt)}: the c3 glb is grafted on both wrists (a one-sided build waits on the forge)`);
    const vscene = vrm.scene;
    if (due(1)) yield;

    const lutBytes = {
        albedo: bytesOf(opts.lut, 'lut_albedo', HUMAN_SLOTS.lut.albedo),
        trans: bytesOf(opts.lut, 'lut_trans', HUMAN_SLOTS.lut.trans),
        preint: bytesOf(opts.lut, 'lut_preint', HUMAN_SLOTS.lut.preint),

        lip: opts.lut?.lut_albedo || globalThis.ASSETS?.lut_albedo ? (opts.lut?.lut_lip || globalThis.ASSETS?.lut_lip || null)
            : bytesOf(null, 'lut_lip', HUMAN_SLOTS.lut.lip),
    };
    const lut = HS.skinLUT(lutBytes);
    if (!hasOldSkin()) setOldSkin(new Uint8Array(bytesOf(null, 'old_skin', HUMAN_SLOTS.oldSkin)));
    const seeded = opts.seed != null && opts.identity !== 'reference';
    const ref = REF_ID[sex];
    const id = seeded ? {

        freckles: hash01(31, opts.seed) < (sex === 'F' ? 0.08 : 0.05) ? 0.08 + 0.17 * hash01(32, opts.seed) : 0.0,
        moles: Math.round(5 + 25 * hash01(33, opts.seed)), mottle: 1.0, seed: opts.seed | 0,
        iris: ref.iris, irisInner: ref.irisInner, browHair: ref.browHair,
    } : { ...ref };

    if (!seeded && opts.identity !== 'reference' && opts.face?.seed != null) id.seed = opts.face.seed;
    const skinO = opts.skin && typeof opts.skin === 'object' ? opts.skin : {};

    Object.assign(id, lookIdentity(opts, { K: HS.K, lut: lutBytes.albedo, report, created: true }));

    for (const k of ['freckles', 'moles', 'mottle', 'flush', 'wet', 'lip']) if (skinO[k] != null) id[k] = skinO[k];

    const lipOf = (m) => { const t = mixOf(m)?.lips ?? 0; return sex === 'M' ? 0.6 + 0.4 * t : 1 - 0.4 * t; };
    let skinYears = null;
    const lipNamed = [skinO.lip, opts.lips?.level, skinO.lips?.level].some((x) => x != null);
    if (opts.mix != null && !lipNamed) id.lip = lipOf(opts.face?.mix ?? opts.mix);

    const ageOpt = opts.age != null && Number.isFinite(+opts.age) ? +opts.age : null;
    Object.assign(id, HS.skinOptions(skinO, ageOpt != null ? { ...opts, body: { ...(opts.body || {}), age: ageOpt } } : opts));

    if (seeded && skinO.freckles == null && (id.melanin ?? 0.1045) >= 0.15) id.freckles = 0.0;

    Object.assign(id, lookDerived(id, { K: HS.K, lut: lutBytes.albedo }));

    if (opts.naturalHair !== undefined) id.naturalHair = opts.naturalHair || null;
    const U = HS.humanUniforms(id);

    if (opts.skinMaps !== false) {
        const sp = typeof opts.skinMaps === 'string' ? skinPackPath(opts.skinMaps, sex) : HUMAN_SLOTS.skin(sex);

        try { U.skinMaps = /\.skm$/i.test(sp) ? HS.skinMapPack(fileBytes(sp), sp) : yield HS.skinMapSet(yield parseShared(fileBytes(sp), sp), sp); } catch (e) {
            report.push(`skin maps: none (${sp}: ${e.message})`);
        }
    }

    if (U.skinMaps?.packed===2 && U.skinMaps.sets.HEAD) {
        const file = 'work/bestiary/human_creator/skin3/lid_fold_'+sex+'.skm';
        const lid = HS.skinMapPack(fileBytes(file),file);
        if (JSON.stringify(lid.uv)!==JSON.stringify(U.skinMaps.uv)) throw Error('Eye chart mismatch');
        U.lidChart = { map:lid.sets.HEAD.LID, origins:lid.meta.origins };
    }

    const wearMakeup = (m) => HS.setMakeup(U, makeupOf(m), () => new Uint8Array(fileBytes(HUMAN_SLOTS.makeup(sex))));
    if (opts.makeup != null) wearMakeup(opts.makeup);

    const PART_KEYS = ['human_eye_shell', 'human_eye_ring'];
    const glbParts = [];
    U.globeNodes = {};
    let aoRef = null;
    vscene.traverse((o) => {
        aoRef = aoRef ?? o.userData?.shell_ao_ref ?? null;
        if (o.isMesh && PART_KEYS.includes(o.material?.userData?.bestiary)) glbParts.push(o);

        if (o.isMesh && o.userData?.globe_mm) {
            if (o.userData.eye_side) U.globeNodes[o.userData.eye_side] = o;
            o.userData.cannotReceiveAO = true;
            for (let p = o.parent; p; p = p.parent) if (!p.isMesh) p.userData.cannotReceiveAO = true;
        }
    });
    HS.K.EYE_PARTS = glbParts.length > 0;
    U.lidFrame={};
    for (const side of ['L','R']) {
        const shell=glbParts.find(o=>o.name==='eyeshell_'+side);
        const top=vscene.getObjectByName('lid_upper_'+side), low=vscene.getObjectByName('lid_lower_'+side);
        const eye=U.globeNodes[side];
        if (!shell || !eye || !top || !low || shell.geometry.attributes.position.count!==81) continue;
        const ex=eye.userData;
        const rim=THREE.uniform(new THREE.Vector4(ex.lid_up_mm,ex.lid_dn_mm,11.,11.));
        U.lidFrame[side]={top,low,eye,rim};
        shell.userData.heights170=rim;
        shell.visible=false;
    }

    let garments = [];
    let bodySkin = null;
    vscene.traverse((o) => { if (o.isSkinnedMesh && o.name === 'skin_BODY') bodySkin = o; });
    if (outfitGltf && outfitGltf !== gltf) {
        let oBody = null;
        const src = [];
        outfitGltf.scene.traverse((o) => {
            if (o.isSkinnedMesh && o.name === 'skin_BODY') oBody = o;
            if (o.isSkinnedMesh && o.name.startsWith('garment_')) src.push(o);
        });
        const obx = outfitGltf.userData?.bestiary || outfitGltf.parser?.json?.extras?.bestiary || {};
        const full = obx.body_index_full != null ? yield outfitGltf.parser.getDependency('accessor', obx.body_index_full) : null;
        if (oBody && full && bodySkin) {
            const c = cullLike(bodySkin, oBody, full);
            report.push(`body culled like the outfit's: ${c.dropped} of the robot-handed body's triangles hidden (${c.kept} kept)`);
        }
        for (const o of src) {
            const r = rebindGarment(o, bodySkin.skeleton);
            bodySkin.parent.add(r.mesh);
            garments.push(r.mesh);
            if (r.moved) report.push(`${o.name}: ${r.moved} weights on joints the robot hand dropped, moved to the hand`);
        }
    }

    let clothes = null, over = null;

    const faceHair = {};
    for (const part of ['brows', 'lashes']) {
        if (opts[part] === false) continue;

        const slot2 = opts[part]?.bytes ? null : FB.coatPath(part, sex, opts[part]);
        try {
            if (due(3)) yield;
            const cg = yield loadCoat(opts[part]?.bytes || (yield* fileSteps(slot2 || HUMAN_SLOTS[part](sex))));
            faceHair[part] = { cg, man: cg.userData?.bestiary?.coat || cg.parser?.json?.extras?.bestiary?.coat || {} };
        } catch (e) {
            report.push(`${part}: no coat (${HUMAN_SLOTS[part](sex)}: ${e.message})`);
        }
    }
    let browUnder = null;
    {
        const ul = faceHair.brows?.man?.underlay;

        if (due(1)) yield;
        browUnder = faceHair.brows ? yield* FB.underlaySteps(vscene, sex, faceHair.brows.man) : null;
        if (browUnder?.fields && faceHair.lashes?.man?.lash2 && faceHair.lashes.man.anchors)
            yield* FB.lashRootSteps(vscene, browUnder, faceHair.lashes);
        if (!browUnder && ul && ul.texture != null && Array.isArray(ul.rect)) {
            try { browUnder = { map: yield coatImage(faceHair.brows.cg, ul.texture), rect: ul.rect }; } catch (e) {
                report.push(`brows: the underlay's texture not read (${e.message}): the head's own painted brow stays`);
            }
        }
    }

    let faceOpt = opts.face !== undefined ? opts.face
        : (!opts.path && HUMAN_DEFAULT_FACE[sex] ? { preset: HUMAN_DEFAULT_FACE[sex] } : null);

    const bodyCall = opts.body || undefined;
    const bodyFree = !opts.path && !robotHand && opts.body !== null;
    let bodyOpt = bodyFree && HUMAN_DEFAULT_BODY[sex] ? { ...HUMAN_DEFAULT_BODY[sex], ...(bodyCall || {}) } : bodyCall;
    if (ageOpt != null) {
        if (bodyFree && bodyOpt?.age == null) bodyOpt = { ...(bodyOpt || {}), age: ageOpt };
        if (!opts.path && (faceOpt == null || (typeof faceOpt === 'object' && faceOpt.age == null && !faceOpt.coeffs))) {
            faceOpt = { ...(faceOpt || { preset: 'base' }), age: ageOpt };
        }
    }

    const eyeLids = opts.eyes && typeof opts.eyes === 'object'
        ? Object.fromEntries(['upper_lid_mm', 'lower_lid_mm', 'opening_mm'].filter((k) => opts.eyes[k] != null).map((k) => [k, +opts.eyes[k]])) : {};
    const hasLids = Object.keys(eyeLids).length > 0;
    const faceCall = hasLids && opts.face && typeof opts.face === 'object' && opts.face.eye === undefined ? { ...opts.face, eye: eyeLids } : opts.face;
    if (hasLids && faceOpt && typeof faceOpt === 'object' && faceOpt.eye === undefined) faceOpt = faceOpt === opts.face ? faceCall : { ...faceOpt, eye: eyeLids };
    const ID = bodyOpt || faceOpt || opts.mix != null ? yield import('./human_identity.js') : null;
    if (ID) ID.pinSkin(vscene);
    fineEnds(bodySkin, sex);
    const partOrder = { eyeshell: 1, eyering: 2, caruncle: 3 };

    const MOUTH_KEYS = ['human_teeth', 'human_gums', 'human_tongue'];
    const mouthParts = [], bare = [];
    vscene.traverse((o) => {
        if (!o.isMesh) return;
        const isPart = glbParts.includes(o);
        o.castShadow = !isPart;
        o.receiveShadow = true;
        o.frustumCulled = false;
        if (isPart) o.renderOrder = partOrder[o.name.split('_')[0]] ?? 1;
        if (o.userData?.globe_mm) o.userData.ao_ref = aoRef?.[o.userData.eye_side] ?? 0.88;
        if (o.name.startsWith('garment_')) { if (!garments.includes(o)) garments.push(o); return; }
        const gm = o.material?.userData || {};
        if (MOUTH_KEYS.includes(gm.bestiary) || gm.part === 'mouth_lining') { o.userData.cannotReceiveAO = true; mouthParts.push(o); }
        if(o.name==='skin_HEAD')fitTemple(o);
        bare.push(o);
    });

    for (const o of bare) o.material = yield* HS.materialSteps(o, U, lut, { eyeParts: glbParts.length > 0, ...(browUnder && o.name === 'skin_HEAD' ? { browUnderlay: browUnder } : {}) });

    const skinAOTwins = [];
    vscene.traverse((o) => {
        const w = o.isSkinnedMesh && !o.name.endsWith('_ao_share') ? o.material?.userData?.screenAO : undefined;
        if (typeof w === 'number' && w >= 0 && w < 1 && o.userData?.cannotReceiveAO !== true) skinAOTwins.push([o, w]);
    });
    for (let k = 0; k < skinAOTwins.length; k++) {
        const [o, w] = skinAOTwins[k];
        const m = new THREE.MeshBasicNodeMaterial({ color: 0x000000 });
        m.transparent = true; m.opacity = 1.0 - w;
        m.depthWrite = false; m.depthTest = true; m.fog = false;
        m.blending = THREE.CustomBlending;
        m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.OneFactor;
        m.blendEquationAlpha = THREE.MaxEquation; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor;
        m.name = `human_skin_ao_share_${w}`;
        const t = new THREE.SkinnedMesh(o.geometry, m);
        t.name = `${o.name}_ao_share`;
        t.bind(o.skeleton, o.bindMatrix);

        if (o.morphTargetInfluences) {
            t.morphTargetDictionary=o.morphTargetDictionary;
            t.morphTargetInfluences=o.morphTargetInfluences;
        }
        t.castShadow = false; t.receiveShadow = false; t.frustumCulled = false;
        t.renderOrder = 1e6;
        o.parent.add(t);
        skinAOTwins[k] = t;
    }
    let skinAOAsked = false;
    let mouthAOAsked = false;

    const MOUTH_AO_OPEN_M = 0.0002;
    let mouthAOOut = true;

    const obx = (outfitGltf && (outfitGltf.userData?.bestiary || outfitGltf.parser?.json?.extras?.bestiary)) || {};
    const oc = { ...(obx.outfit || {}), ...(outfitOpt || {}) };
    const hex = (s, d) => (typeof s === 'string' ? parseInt(s.replace('#', ''), 16) : (s ?? d));
    const garmentU = {};
    for (const o of garments) {
        const g = o.name.replace('garment_', '');
        if (o.userData.sewn) { garmentU[g] = o.material; continue; }
        const dye = g === 'trousers' ? hex(oc.pants, 0x35322e) : g === 'shoes' ? hex(oc.shoes, 0x221d18)
            : g === 'tie' ? hex(oc.tie, 0x8a1f2c) : hex(oc.shirt, 0x3a6ea8);
        const trim = g === 'shoes' ? 0x15120f : g === 'tee' ? dye : 0xeceae4;
        if (due(3)) yield;
        o.material = yield garmentMaterial(o, outfitGltf || gltf, { dye, trim, third: 0x1a1816 });
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        garmentU[g] = o.material;
    }
    if (due(1)) yield;
    vscene.updateMatrixWorld(true);
    const mcal = HS.apertureCalibration ? HS.apertureCalibration(vscene) : null;

    const group = opts.group || new THREE.Group();
    if (!opts.group) group.name = `bestiary_human_${sex}`;

    const place = () => ({ p: group.position.clone(), e: group.rotation.clone(), q: group.quaternion.clone(), s: group.scale.clone() }), stood = place();

    const put = (t) => { group.position.copy(t.p); group.rotation.copy(t.e); Object.assign(group.quaternion, { _x: t.q.x, _y: t.q.y, _z: t.q.z, _w: t.q.w }); group.scale.copy(t.s); };
    if (pace && opts.group) {
        let theirs = stood, mine = null, world = null, at = 0;
        so.out = () => { at = group.children.indexOf(vscene); group.children.splice(at, 1); vscene.parent = null; mine = place(); world = group.matrixWorld.clone(); put(theirs); };
        so.in = () => {
            const now = place(), same = mine.p.equals(theirs.p) && mine.q.equals(theirs.q) && mine.s.equals(theirs.s);
            theirs = now;
            if (same) group.updateWorldMatrix(true, false); else { put(mine); group.matrixWorld.copy(world); }
            group.children.splice(at, 0, vscene); vscene.parent = group;
        };
    }
    so.leave = () => {
        stop();
        globalThis._controllerVrms?.delete(vscene);
        if (vscene.parent) { vscene.removeFromParent(); put(stood); }
        vscene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose?.(); if (o.isSkinnedMesh) o.skeleton?.dispose(); });
    };
    let stop = () => {};
    group.add(vscene);
    const sockets = {}, bones = new Map();
    vscene.traverse((o) => {
        if (o.name?.startsWith('socket_')) sockets[o.name] = o;
        if (o.isBone) bones.set(o.name, o);
    });

    if (human.face) addControls(vrm, human.face);
    if (human.face) addSpeechControls(vrm, human.face);
    const faceEval = human.face ? makeFaceEval(vrm, human.face) : null;
    const c3 = bx.c3 || null;
    let handStats = null;
    if (c3) {
        initGraftDOF(vrm, c3);
        handStats = {};
    }

    let coat = null, hairStyle = null;
    let wornHairLook = null;
    let realHair = null;
    let hairSprings = null, hairSpringsFar = 0;
    const hairO = typeof opts.hair === 'string' ? { style: opts.hair } : (opts.hair || null);

    let headSkin = null; vscene.traverse((o) => { if (o.isMesh && o.name === 'skin_HEAD') headSkin = o; });
    const solids = new Map(), chestAt = new Map(); if (bones.get('head') && bones.get('spine_05')) { vscene.updateMatrixWorld(true); chestAt.set('spine_05', new THREE.Matrix4().copy(bones.get('spine_05').matrixWorld).invert().multiply(bones.get('head').matrixWorld)); }
    const cutOf = function* (hairO, home) {
    let coat = null, hairStyle = null, wornHairLook = null, realHair = null, hairSprings = null, hairSpringsFar = 0, paint = () => { if (headSkin?.material.userData.scalpBed) scalpBed(headSkin.material).bare(); };
    if (hairO && hairO.style && hairO.style !== 'none') {
        hairStyle = hairO.style;

        if (!HUMAN_SLOTS.hairs[sex].includes(hairStyle.replace(/_b6$/, '')) && !HUMAN_SLOTS.realistic[sex]?.[hairStyle] && !hairO.bytes) {
            const alt = sex === 'M' && hairStyle === 'bob' ? 'crop' : null;
            if (!alt) throw new Error(`[Bestiary] human hair '${hairStyle}' (have for ${sex}: ${HUMAN_SLOTS.hairs[sex].join(', ')})`);
            report.push(`hair '${hairStyle}' has no ${sex} build: '${alt}'`);
            hairStyle = alt;
        }
        if (due(5)) yield;
        const cg = yield loadCoat(hairO.bytes || (yield* fileSteps(HUMAN_SLOTS.hair(hairStyle, sex))));

        const have = new Set(bodySkin.skeleton.bones.map((b) => b.name));

        for (const n of (cg.userData?.bestiary?.coat || cg.parser?.json?.extras?.bestiary?.coat || {}).springs?.joints || []) have.add(n);
        cg.scene.traverse((o) => {
            if (!o.isSkinnedMesh) return;
            const sw = o.geometry.attributes.skinWeight, si = o.geometry.attributes.skinIndex;
            o.skeleton.bones.forEach((b, i) => {
                if (have.has(b.name)) return;
                let w = 0;
                for (let v = 0; v < si.count && w === 0; v++) for (let c = 0; c < 4; c++) if (si.getComponent(v, c) === i) w = Math.max(w, sw.getComponent(v, c));
                if (w > 0) report.push(`hair joint ${b.name} (weight ${w.toFixed(3)}) is not on this body: ridden by the hand`);
                b.name = /_L$/.test(b.name) ? 'hand_L' : /_R$/.test(b.name) ? 'hand_R' : 'head';
            });
        });
        const man = cg.userData?.bestiary?.coat || cg.parser?.json?.extras?.bestiary?.coat || {};
        const pre = man.pigment_presets || {};
        if (due(2)) yield;

        const real = (man.atlas?.version || 0) >= 5;

        const colour = hairO.colour ?? hairO.color ?? (real ? (id.naturalHair || BROW_NATURAL[sex]) : 'brown');

        realHair = real ? { base: { ...hairTypeLook(man.hair?.hair_type || 'straight'), ...(man.look?.keys || {}),
            ...(man.scalp_pack?.opts?.rootPaintBA ? {
                glint: 2.2, glintLo: .74, glintHi: .97, specVar: .56, roughJitter: .34,
                tiltNoise: .025, ...(man.style === 'human_crop_side_part'
                    ? { lockTilt: 0, lockSpec: 0, tiltNoise: 0, depthTilt: .06, roughJitter: .22, tilt: .14,
                        shadowCov: .7, shadowNear: .006, layerOcc: .18, depthShadow: .27,
                        greyStreak: .33, greyStreakLow: .65, greyHair: 1.12 }
                    : { roughness: .27, tilt: .14, depthTilt: .16 })
            } : {}) }, over: hairO.look || {},
            col: { ...(hairColourLook(colour) || hairColourLook(BROW_NATURAL[sex])), ...hairSecondColours(hairO) }, second: { tips: hairO.tips, highlights: hairO.highlights },
            scaled: (L) => {
                if (hairO.gleam !== false) Object.assign(L, hairGleam(man, L));
                for (const [k, f] of Object.entries(man.look?.scale || {})) if (typeof L[k] === 'number') L[k] *= f;
                for (const [k, f] of Object.entries(man.look?.ease || {})) if (typeof L[k] === 'number') L[k] = 1 + (L[k] - 1) * f;
                Object.assign(L, man.look?.over || {});

                if (man.style === 'human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA) {
                    L.rootSpec = .66 + .34 * (L.rootSpec ?? 1);
                    L.rootSpecEnd = .46;
                }
                return L;
            } } : null;

        if (realHair) Object.assign(realHair, { colour, grey: hairO.grey ?? null, thin: hairO.thin ?? null,
            thinned: () => (realHair.thin != null ? Math.min(1, Math.max(0, +realHair.thin || 0))
                : hairThinAtAge((realHair.api?.identity ? realHair.api.identity.body?.age : opts.body?.age) ?? ageOpt, sex, (realHair.api?.identity?.face ?? opts.face)?.seed ?? null)),
            share: () => (realHair.grey != null ? Math.min(1, Math.max(0, +realHair.grey || 0))
                : !hairColourIsNatural(realHair.colour) ? 0

                    : hairGreyAtAge((realHair.api?.identity ? realHair.api.identity.body?.age : opts.body?.age) ?? ageOpt, sex, id.naturalHair)),
            worn: () => ({ ...realHair.scaled({ ...realHair.base, ...realHair.col }),
                ...(realHair.grey != null ? { grey: realHair.share() } : {}), ...realHair.over }),
            zones: (solids.zones ??= greyZones(vscene.getObjectByName('skin_HEAD')?.geometry)),
            coatLook: (L) => hairGreyLook(L, realHair.scaled({ ...realHair.base, ...hairColourLook('white') }),
                'grey' in realHair.over ? realHair.over.grey : realHair.share(),
                { zones: realHair.zones, thin: realHair.thinned(), lock: man.style === 'human_crop_side_part' ? .069 : .2, keep: Object.keys(realHair.over), coily: man.atlas?.hair_type === 'coily' }) });
        const look = real
            ? realHair.worn()
            : { ...HAIR_NEUTRAL, ...hairLook(colour, pre), ...(hairO.look || {}) };
        wornHairLook = look;
        if (due(6)) yield;
        const longForehead = hairStyle === 'longGuard' && man.style === 'human_long_side_part'
            && !!man.scalp_pack?.partTaper;
        coat = yield attachCoat(home, cg,
            { look: real ? realHair.coatLook(look) : look, skinLayer: false, longForehead, temporalAA: globalThis._taa === true,
                auto: false,

                overCloth: real && man.springs ? clothForHair() : null,
                ...(real ? { receiveAO: false, ...(hairO.whip === false ? {} : { whip: typeof hairO.whip === 'object' ? hairO.whip : {} }),
                    ...(hairO.attach || {}) } : {}),
                ...(hairO.springs && typeof hairO.springs === 'object' ? { springs: hairO.springs } : {}) });
        coat.file = hairO.bytes ? null : HUMAN_SLOTS.hair(hairStyle, sex);
        coat.fringe = real && coat.meshes.length === 1 ? fringeOf(coat.meshes[0], man, sex) : null; if (coat.fringe && coat.springs) coat.springs.fringe = coat.fringe;

        if (due(2)) yield;
        if (coat.springs && hairO.springs !== false) {
            const sc = man.springs.colliders || {};

            const grid = (p) => {
                const raw = fileBytes(p.replace(/\.json$/, '.f32'));
                const phi = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
                const meta = JSON.parse(new TextDecoder().decode(fileBytes(p)));
                return { grid: springGrid(phi, meta), phi, meta };
            };
            if (due(3)) yield;
            const headJ = coat.springs.parent, chestJ = bones.get(sc.bust_joint || 'spine_05');
            vscene.updateMatrixWorld(true);
            const solid = (p, of) => solids.get(p) ?? solids.set(p, { ...of(), ...grid(p) }).get(p);
            if (sc.head) coat.springs.colliders.push(solid(sc.head, () => ({ name: 'head', object: headJ, rides: 'head' })));
            if (due(2)) yield;
            if (sc.bust && chestJ) coat.springs.colliders.push(solid(sc.bust, () => {
                const ref = new THREE.Object3D(), rides = sc.bust_joint || 'spine_05';
                ref.name = 'hair_bust_collider';
                chestJ.add(ref);
                (chestAt.get(rides) ?? new THREE.Matrix4().copy(chestJ.matrixWorld).invert().multiply(headJ.matrixWorld))
                    .decompose(ref.position, ref.quaternion, ref.scale);
                return { name: 'bust', object: ref, rides };
            }));
            coat.springs.wind = hairO.springs && hairO.springs.wind !== undefined ? hairO.springs.wind : { velocity: [0, 0, 0] };
            hairSprings = coat.springs;
            if (man.springs.cardSupport) {
                const {installCardSupport} = yield import('./card_support.js');
                installCardSupport(man, hairSprings, hairO.arc === true);
                report.push('long side part | shoulder supports active' + (hairO.arc === true ? ' | arc' : ''));
            }
            hairSpringsFar = hairO.springs?.far ?? 0.03;
            report.push(`hair springs: ${man.springs.groups.length} cages, ${man.springs.joints.length} joints, colliders `
                + `${coat.springs.colliders.map((c) => c.name).join(' + ') || 'NONE'}; stepped in update()`);
        } else if (coat.springs) coat.springs.enabled = false;
        if (due(2)) yield;
        if (headSkin && coat.packs?.human_skin_HEAD && hairO.scalp !== false) {
            const rows = /^(box_braids|locs|cornrows)$/.test(hairStyle); paint = () => scalpLayer(headSkin.material, coat.packs.human_skin_HEAD, coat.uniforms,
                real ? { cropCoverage: man.style === 'human_crop_side_part', longForehead, rows, ...(man.scalp_pack?.opts || {}), ...(hairO.scalpOpts || {}) } : undefined);
        }
        for (const m of coat.meshes) { m.castShadow = true; m.receiveShadow = true; }
        report.push(`hair ${hairStyle} (${sex}): ${coat.meshes.length} coat meshes, look ${JSON.stringify(look).slice(0, 160)}`);
    }
    return { coat, hairStyle, wornHairLook, realHair, hairSprings, hairSpringsFar, paint, home, over: null, body: null, twigs: null };
    };
    const putOn = (c) => { ({ coat, hairStyle, wornHairLook, realHair, hairSprings, hairSpringsFar } = c); };
    let wearing = yield* cutOf(hairO, { group: vscene, gltf, uniforms: null }); putOn(wearing); if (headSkin) scalpBed(headSkin.material); wearing.paint();

    const lashO = opts.lashes && typeof opts.lashes === 'object' ? opts.lashes : {};
    const faceCoats = {};
    let browUl = null;
    let fb = null, faceNatural = null, apiNow = null;
    let beard = null;
    const lookFaceHair = (worn) => {
        const natural = naturalHairLook(sex, worn);

        faceNatural = wornHairLook && natural === worn ? worn : (hairColourLook(id.naturalHair || BROW_NATURAL[sex]) || natural);

        if (U.skinBeardHair && Array.isArray(faceNatural?.tint)) U.skinBeardHair.value.setRGB(...faceNatural.tint);
        beard?.colour();
        for (const part of ['brows', 'lashes']) {
            if (fb) { fb.colour(); break; }
            if (!faceCoats[part]) continue;
            const L = browLashLook(faceHair[part].man, natural, sex);
            faceCoats[part].look(L);
            if (part === 'brows' && browUl) {

                browUl.farHair = underlayFarHair(browUl, L.tint);
                browUl.nearHair = browUl.idHair.map((a, i) => Math.max(a, browUl.farHair[i]));
            }
        }
        return natural === worn ? 'the worn hair\'s colour' : `${BROW_NATURAL[sex]} (the natural colour)`;
    };

    const toneHair = () => (!wornHairLook && id.naturalHair ? hairTypeLook('straight', id.naturalHair) : wornHairLook);
    {
        const have = new Set(bodySkin.skeleton.bones.map((b) => b.name));
        for (const part of ['brows', 'lashes']) {
            const fh = faceHair[part];
            if (!fh) continue;
            rideMissingJoints(fh.cg, have);
            if (due(2)) yield;

            let blinkLash = null;
            if (part==='lashes' && fh.man.lash2 && fh.man.anchors) {
                const ranges = yield fh.cg.parser.getDependency('accessor',fh.man.anchors.card_vertices);
                const tab = fh.man.lash2.cards, n=ranges.count;
                const nv=ranges.getX(n-1)+ranges.getY(n-1);

                const alone=!!fh.man.lash2.lines, WIDE=alone?20:17;
                const table=new Float32Array(nv*8), packed=new Float32Array(nv*WIDE);
                const lever=new THREE.InterleavedBuffer(packed,WIDE);
                const attr=new THREE.InterleavedBufferAttribute(lever,4,0);
                const relief=new THREE.InterleavedBufferAttribute(lever,4,4);
                blinkLash={way:alone?new THREE.InterleavedBufferAttribute(lever,3,17):null,attr,now:THREE.uniform(new THREE.Vector4(0,0,0,0)),prev:THREE.uniform(new THREE.Vector4(0,0,0,0))};
                Object.assign(blinkLash,{hold:[.25,.85],lift:THREE.uniform(new THREE.Vector4(0,0,0,0)),liftPrev:THREE.uniform(new THREE.Vector4(0,0,0,0)),press:[8,11,14].map(o=>new THREE.InterleavedBufferAttribute(lever,3,o))});
                blinkLash.stockFan=defaultLashes && !!fh.man.lash2.upperShadow &&
                    ((sex==='F' && n===518) || (sex==='M' && n===465));
                if(blinkLash.stockFan){
                    blinkLash.medial=THREE.uniform(new THREE.Vector2());
                    blinkLash.medialPrev=THREE.uniform(new THREE.Vector2());
                    blinkLash.medialMale=sex==='M';

                    blinkLash.follow=Array.from({length:160},()=>new THREE.Vector4(0,0,0,0));
                    blinkLash.followPrev=blinkLash.follow.map(v=>v.clone());
                    blinkLash.track=THREE.uniformArray(blinkLash.follow,'vec4');
                    blinkLash.trackPrev=THREE.uniformArray(blinkLash.followPrev,'vec4');
                }
                blinkLash.fan=THREE.uniform(new THREE.Vector2());
                blinkLash.fanPrev=THREE.uniform(new THREE.Vector2());
                vscene.userData.lashAction=blinkLash;
                blinkLash.relief=relief;
                blinkLash.rebuild=(geo)=>{
                    const p=geo.attributes.position;
                    table.fill(0);
                    if (p.count!==nv || tab.u.length!==n)throw Error('Mismatched lash roots');
                    for(let k=0;k<n;k++) {
                        const lid=tab.lid[k],u=tab.u[k];
                        const away=geo.userData.lashRelief?.[k]||0;
                        const room=geo.userData.lashRoom?.[lid>=2?1:0]??1;
                        const lower=lid%2;
                        const tOuter=Math.max(0,Math.min(1,(u-.829)/.138));
                        const outer=lower?0:tOuter*tOuter*(3-2*tOuter)*(.32+.68*room);
                        const tLower=Math.max(0,Math.min(1,(u-.59)/.16));

                        const rise=Math.max(0,Math.min(1,(u-.205)/.085));
                        const fall=Math.max(0,Math.min(1,(u-.475)/.118));
                        const centre=.70*rise*rise*(3-2*rise)*(1-fall*fall*(3-2*fall));
                        const tuck=lower?Math.max(centre,tLower*tLower*(3-2*tLower)):0;

                        const fd=geo.attributes._furdata||geo.attributes.furData;
                        const sCurve=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
                        const flow=fd && !lower && sex==='F' && fh.man.lash2.upperShadow
                            ? sCurve((u-.40)/.05)*(1-sCurve((u-.80)/.029)) : 0;

                        const nasalLower=(lower && blinkLash.medial && geo.userData.lowerMedial)
                            ? Math.PI/180*(sex==='M'
                                ? 24.8*sCurve((u-.115)/.051)*(1-sCurve((u-.205)/.026))
                                : 27.2*sCurve((u-.105)/.039)*(1-sCurve((u-.151)/.032)))
                            : 0;

                        const down=.72+.02*sCurve((u-.170)/.008)
                            -.124*sCurve((u-.179)/.011)*(1-sCurve((u-.201)/.005));
                        if(lower?!(tuck||nasalLower):(u>=.40&&!away&&!outer&&!flow))continue;
                        const r=ranges.getX(k),last=r+ranges.getY(k);
                        const slot=geo.userData.lashSlots?.[k];
                        if(slot)for(let v=r;v<last;v++)table[v*8+5]=-slot;
                        const ry=(p.getY(r)+p.getY(r+1))*.5,rz=(p.getZ(r)+p.getZ(r+1))*.5;
                        const t=Math.max(0,Math.min(1,(u-.23)/.17));

                        const innerT=Math.max(0,Math.min(1,(u-.081)/.08));
                        const inner=innerT*innerT*(3-2*innerT);

                        const medial=(!lower && u<.219 && blinkLash.medial && geo.userData.lashHeading)
                            ? Math.PI/180*(sex==='M'
                                ? 22*(1-sCurve((u-.087)/.117))
                                : (1.4+6.1*sCurve((u-.073)/.049))*(1-sCurve((u-.165)/.054)))
                            : 0;
                        const maxDeg=sex==='F'?18-5*inner:24-8*inner;
                        const bend=lower?.35*tuck:outer?(sex==='F'?.751:.643)*outer:-maxDeg*Math.PI/180*(1-t*t*(3-2*t));

                        const swing=Math.min(1,Math.max(0,(u-.829)/.071));
                        const fanEase=swing*swing*(3-2*swing);
                        if(outer)for(let v=r;v<last;v++){
                            table[v*8+3]=lid===2?1:-1;

                            const ramp=Math.min(1,(u-.829)/.089);
                            table[v*8+5]=1+.43*ramp*ramp*(3-2*ramp)+(sex==='F'?.09:.18)*fanEase;
                        }

                        const closedPath=geo.userData.lashClosedPath?.get(k);
                        let spread=0;
                        if(flow){

                            const x=.5*(p.getX(last-2)+p.getX(last-1)-p.getX(r)-p.getX(r+1))
                                -(geo.userData.lashHeading?.[k]||0)*1e-6;
                            const y=closedPath?closedPath.at(-2):.5*(p.getY(last-2)+p.getY(last-1))-ry;
                            const z=closedPath?closedPath.at(-1):.5*(p.getZ(last-2)+p.getZ(last-1))-rz;
                            const length=1000*Math.hypot(x,y,z);
                            const outward=Math.atan2(lid===2?-x:x,z)*180/Math.PI;
                            const dl=length-(10+5*(u-.625));
                            const da=outward-(19+66*(u-.625));
                            spread=Math.max(-8,Math.min(8,4*dl+.65*da));
                        }
                        let prevY=0,prevZ=0,endY=0,endZ=0;
                        for(let i=r+2;i<last;i+=2) {
                            const y=(p.getY(i)+p.getY(i+1))*.5-ry;
                            const z=(p.getZ(i)+p.getZ(i+1))*.5-rz;
                            if (!(Math.hypot(y,z)<.025 && Math.abs(bend)<(outer?.76:.5)))
                                throw Error('Invalid lash offset in card '+k+' y '+y+' z '+z+' angle '+bend);
                            let armY=y,armZ=z,reliefAngle=away;
                            if(flow){

                                const h=.5*(fd.getY(i)+fd.getY(i-2));
                                const theta=flow*(54*Math.pow(h,1.65)-3.5+spread*h)*Math.PI/180-away;
                                const cy=Math.cos(theta),sy=Math.sin(theta);

                                const ey=closedPath?closedPath[i-r]:y;
                                const ez=closedPath?closedPath[i-r+1]:z;
                                endY+=cy*(ey-prevY)-sy*(ez-prevZ);
                                endZ+=sy*(ey-prevY)+cy*(ez-prevZ);
                                prevY=ey;prevZ=ez;

                                const a=(theta<0?-1:1)*Math.max(.098,Math.abs(theta));
                                const c=Math.cos(a)-1,s=Math.sin(a),den=c*c+s*s;
                                const dy=endY-y,dz=endZ-z;
                                armY=(c*dy+s*dz)/den;armZ=(c*dz-s*dy)/den;
                                reliefAngle=-a;
                            }
                            for (let v=i;v<=i+1;v++){
                                table[v*8+4]=reliefAngle;

                                if(medial)table[v*8+6]=medial;

                                if(outer){
                                    const end=Math.max(0,Math.min(1,(u-.934)/.032));
                                    const ang=end*end*(3-2*end)*(.32+.68*room);
                                    table[v*8+6]=(p.getX(i)+p.getX(i+1)-p.getX(r)-p.getX(r+1))*.5;
                                    table[v*8+7]=(lid===2?1:-1)*(ang*(sex==='F'?.49:.20)+(sex==='F'?.14:.33)*fanEase);
                                }
                                table[v*8]=armY;table[v*8+1]=armZ;table[v*8+2]=bend;
                                const t=Math.max(0,Math.min(1,((i-r)/(last-2-r)-.28)/.72));
                                table[v*8+3]=(lid>=2?1:-1)*(1+t*t*(3-2*t)*(sex==='F' ? .73 : .67));
                                if(nasalLower){

                                    table[v*8+3]=(lid>=2?1:-1)*(1+down);
                                    table[v*8+6]=-nasalLower;
                                }
                            }
                        }
                    }
                    const press=geo.userData.lashPress; for(let v=0;v<nv;v++){ for(let c=0;c<8;c++)packed[WIDE*v+c]=table[8*v+c]; for(let c=0;c<9;c++)packed[WIDE*v+8+c]=press?press[9*v+c]:0; }
                    if(alone){
                        const way=geo.userData.lashTangent??=(()=>{const c=geo.attributes.tangent.clone();geo.setAttribute('tangent',c);return c;})();
                        const mid=(v,d,k)=>.5*(p.getComponent(v,d)+p.getComponent(v+1,d)+(k&&press?press[9*v+d]+press[9*v+9+d]:0));
                        for(let k=0;k<n;k++){
                            const r=ranges.getX(k),m=ranges.getY(k)/2;
                            for(let i=0;i<m;i++){
                                const a=r+2*Math.max(0,i-1),b=r+2*Math.min(m-1,i+1),run=[0,1].map(q=>{const x=[0,1,2].map(d=>mid(b,d,q)-mid(a,d,q)),l=Math.hypot(...x)||1;return x.map(y=>y/l);});
                                for(const v of [r+2*i,r+2*i+1]){way.setXYZ(v,...run[0]);for(let d=0;d<3;d++)packed[WIDE*v+17+d]=run[1][d]-run[0][d];}
                            }
                        }
                        way.needsUpdate=true;
                    }
                    attr.needsUpdate=true;
                };
            }
            if (due(3)) yield;
            const ctl = yield attachCoat({ group: vscene, gltf, uniforms: null }, fh.cg,
                { blinkLash, look: browLashLook(fh.man, naturalHairLook(sex, wornHairLook), sex), skinLayer: false, auto: false,
                    temporalAA: globalThis._taa === true, receiveAO: false });
            for (const m of ctl.meshes) { m.castShadow = part === 'lashes' && lashO.cast === true; m.receiveShadow = true; }

            if (due(1)) yield;
            if(blinkLash) {
                const g=ctl.meshes[0].geometry;
                {
                    const REACH=.0026, APART=.00027, tab=fh.man.lash2.cards, rows=yield fh.cg.parser.getDependency('accessor',fh.man.anchors.card_vertices), pos=g.attributes.position, gone=new Map();
                    for(const lid of [1,3]){
                        const L=[]; for(let k=0;k<rows.count;k++) if(tab.lid[k]===lid){ const i=rows.getX(k); L.push({k,i,n:rows.getY(k),at:[0,1,2].map(d=>.5*(pos.getComponent(i,d)+pos.getComponent(i+1,d)))}); }
                        L.sort((a,b)=>Math.abs(a.at[0])-Math.abs(b.at[0])); const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), end=L.at(-1); if(!end)continue; let last=null;
                        for(const c of L){ if(far(c.at,end.at)<REACH&&last&&Math.hypot(c.at[0]-last.at[0],c.at[1]-last.at[1])<APART){ for(let v=c.i;v<c.i+c.n;v++)gone.set(v,c.i); } else last=c; }
                    }
                    const ix=g.index; if(gone.size&&ix){ for(let t=0;t<ix.count;t+=3){ const a=gone.get(ix.getX(t)); if(a!==undefined)for(let c=0;c<3;c++)ix.setX(t+c,a); } ix.needsUpdate=true; }
                }
                blinkLash.rebuild(g);
                g.userData.lashLever=()=>blinkLash.rebuild(g);
                g.setAttribute('_lashlever',blinkLash.attr);
                g.setAttribute('_lashrelief',blinkLash.relief);
                ['_lashrest','_lashup','_lashwide'].forEach((n,k)=>g.setAttribute(n,blinkLash.press[k]));
                if(blinkLash.way)g.setAttribute('_lashway',blinkLash.way);
                const slots=new Set(Object.values(g.attributes).map(a=>a.data||a)).size;
                if(slots>8)throw Error('Too many lash vertex buffers');
            }
            faceCoats[part] = ctl;
        }

        const ul = faceCoats.brows ? faceHair.brows.man.underlay : null;
        if (ul && Array.isArray(ul.cut) && U.browMax) {
            const s0 = U.brow.value;
            browUl = { ...ul, near: s0 * ul.near, far: s0 * ul.far, idHair: U.browHair.value.toArray(), nearHair: null, farHair: null };
            U.browMax.value = 1.0;
            U.brow.value = browUl.near;
        }
        if (faceCoats.lashes && U.shellLash && lashO.band != null) U.shellLash.value *= Math.max(0, Number(lashO.band) || 0);
        if (due(1)) yield;
        let from = lookFaceHair(toneHair());
        if (!wornHairLook && id.naturalHair) from = `${id.naturalHair} (the skin tone's natural hair colour: opts.naturalHair, human_look.js SKIN_TONES)`;
        if (faceCoats.brows || faceCoats.lashes) {
            report.push(`brows ${faceCoats.brows ? faceCoats.brows.manifest?.primitives?.[0]?.cards + ' cards' : 'none'}, lashes `
                + `${faceCoats.lashes ? `${faceCoats.lashes.manifest?.primitives?.[0]?.cards} cards (cast ${lashO.cast === true}, the shell's band ${U.shellLash ? U.shellLash.value.toFixed(2) : 'as built'})` : 'none'}; colour from ${from}; `
                + `underlay ${browUl ? `by the brows' ladder (near ${browUl.near.toFixed(3)}, far ${browUl.far.toFixed(3)}; ${browUnder ? 'the coat\'s own texture' : 'the head\'s painted brow'})` : 'as the head has it'}`);
        }

        if (faceCoats.brows || faceCoats.lashes) {
            if (due(1)) yield;
            fb = yield* FB.faceHairSteps({ sex, defaultBrow, seed: opts.seed ?? opts.face?.seed, vscene, gltf, faceHair, faceCoats, U, report,
                underlay: browUnder?.fields ? browUnder : null, browUl: () => browUl, natural: () => faceNatural,
                sexNatural: BROW_NATURAL[sex], api: () => apiNow, skinL: () => skinLightness(lutBytes.albedo, HS.K, U),

                age: () => (apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt,

                asSheIs: (id) => change(identity(id, { same: true })),
                attach: async (part, cg, man = faceHair[part].man) => {
                    rideMissingJoints(cg, have);
                    const ctl = await attachCoat({ group: vscene, gltf, uniforms: null }, cg,
                        { look: browLashLook(man, faceNatural, sex), skinLayer: false, temporalAA: globalThis._taa === true,
                            receiveAO: false, auto: false });
                    for (const m of ctl.meshes) { m.castShadow = part === 'lashes' && lashO.cast === true; m.receiveShadow = true; }
                    return ctl;
                } });
            if (faceCoats.brows) yield* fb.setBrowsSteps(typeof opts.brows === 'string' ? {} : opts.brows);
            if (due(1)) yield;
            if (faceCoats.lashes) yield* fb.setLashesSteps(opts.lashes);
            for (const s of fb.state.said) report.push(s);
        }
    }
    browUnder?.lashSettle?.();

    if (opts.beard !== false) {
        const have = new Set(bodySkin.skeleton.bones.map((b) => b.name));
        const wants = opts.beard ?? (skinO.beardShade != null ? { style: 'shaved', shade: skinO.beardShade / 0.6 } : null);
        if (due(1)) yield;
        beard = yield* BEARD.beardSteps({ sex, seed: opts.seed ?? opts.face?.seed ?? 0, vscene, gltf, U, report, have, rideMissing: rideMissingJoints,
            natural: () => faceNatural, naturalName: () => id.naturalHair || BROW_NATURAL[sex], skinL: () => skinLightness(lutBytes.albedo, HS.K, U),
            age: () => (apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt, greyAtAge: (a) => hairGreyAtAge(a, sex, id.naturalHair),
            rescan: () => faceEval?.rescan?.() }, wants);
        if (!beard && opts.beard != null && opts.beard !== 'none') report.push(`beard: no ${sex} build`);
    }
    if (due(2)) yield;

    const wearer = { sockets, gltf, group: vscene };
    const worn = {};

    const lent = new Set(), lend = (acc) => { acc?.scene?.traverse?.((q) => { for (const x of [q.geometry, q.skeleton, ...[].concat(q.material || [])]) if (x) lent.add(x); }); return acc; };
    async function wearProp(name, o = {}) {
        const acc = lend(await accessory(name, o.bytes ? { bytes: o.bytes } : {}));
        const h = wear(wearer, acc, o);
        if (name === 'peaked_cap') {
            let raw = null;
            try { raw = o.conform || globalThis.ASSETS?.cap_conform || fileBytes(HUMAN_SLOTS.capConform(sex)); } catch (_) { raw = null; }
            if (raw) {
                const D = new Float32Array(toBuf(raw));
                h.object.traverse((m) => {
                    const pos = m.geometry?.attributes?.position;
                    if (!m.isMesh || !pos || pos.count * 3 !== D.length) return;
                    const g2 = m.geometry.clone(), p2 = g2.attributes.position;
                    for (let i = 0; i < p2.count; i++) p2.setXYZ(i, p2.getX(i) + D[3 * i], p2.getY(i) + D[3 * i + 1], p2.getZ(i) + D[3 * i + 2]);
                    p2.needsUpdate = true;
                    g2.computeBoundingSphere();
                    m.geometry = g2;
                });
            }
        }
        h.object?.traverse?.((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        return h;
    }
    if (opts.glasses) worn.glasses = yield wearProp('round_glasses', typeof opts.glasses === 'object' ? opts.glasses : {});
    if (opts.hat) {
        const ho = typeof opts.hat === 'string' ? { name: opts.hat } : opts.hat;
        worn.hat = yield wearProp(ho.name || 'peaked_cap', ho);
    }

    let ctrl = null, loco = null, spine = null, slab = null, gait = null;
    const idleWant = opts.idles && typeof opts.idles === 'object' ? { blink: true, ...opts.idles } : opts.idles ?? { blink: true };
    let lastT = null, first = false, facing = null, armsUntil = null, rising = null; const gestures = new Set(), CHAIR = /^(sit_to_stand|stand_to_sit)$/;

    let ends = null; const comesBack = (clip) => clip.tracks.every((q) => { const v = q.values, n = v.length; if (!/quaternion$/.test(q.name) || n < 12) return true; const turn = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(v[a] * v[b] + v[a + 1] * v[b + 1] + v[a + 2] * v[b + 2] + v[a + 3] * v[b + 3]))); let step = 0; for (let k = 4; k < n; k += 4) step = Math.max(step, turn(k - 4, k)); return turn(0, n - 4) < 0.21 + 2 * step; });
    const madeOnce = (cc, name) => { const a = cc._emoteActions?.[name], clip = a?.getClip?.(); if (!clip?.tracks || clip.duration < 0.6 || comesBack(clip)) return null; a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; const hold = `${name}_hold`; if (!cc._emoteActions[hold] && globalThis.VRMA_DEFAULTS_B64?.[hold]) cc.loadEmote(hold).catch(() => {}); return { name, hold, a }; };
    const last = { p: new THREE.Vector3(), q: new THREE.Quaternion(), set: false };

    const vpose = { p: new THREE.Vector3(), r: new THREE.Euler() };
    const tmpM = new THREE.Matrix4(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();

    const life = lifeOf(vrm, opts.seed ?? opts.face?.seed ?? 1); life.set(opts.idles === undefined || opts.idles === true ? true : opts.idles?.glance);
    const standLife = () => vrm.scene.userData.standLife, standAsked = (o) => (o === undefined || o === true ? 1 : o === false || o === null ? 0 : typeof o === 'object' ? (o.stand === undefined || o.stand === true ? 1 : +o.stand || 0) : +o || 0);
    const worldPose = () => {
        group.updateWorldMatrix(true, false);
        group.matrixWorld.decompose(tmpP, tmpQ, tmpS);
        const e = new THREE.Euler().setFromQuaternion(tmpQ, 'YXZ'), z = group.matrixWorld.elements;
        return { p: tmpP.clone(), heading: uneven() ? Math.atan2(z[8], z[10]) : e.y };
    };

    const tmpL = new THREE.Matrix4();

    const uneven = () => { const s = group.parent?.getWorldScale(tmpS); if (!s) return false; const a = Math.abs(s.x), b = Math.abs(s.y), c = Math.abs(s.z); return Math.max(a, b, c) > (1 + 1e-6) * Math.min(a, b, c); };
    const solid = (o) => { o.updateWorldMatrix(true, false); return Math.abs(o.matrixWorld.determinant()) > 0; };
    const setGroupWorld = (M, own = null) => {
        if (group.parent) {
            group.parent.updateWorldMatrix(true, false);
            tmpL.copy(group.parent.matrixWorld).invert().multiply(M);
        } else tmpL.copy(M);
        tmpL.decompose(group.position, group.quaternion, group.scale);
        if (uneven()) { const l = tmpL.elements, z = new THREE.Vector3(l[8], l[9], l[10]).normalize(), x = new THREE.Vector3(l[4], l[5], l[6]).cross(z).normalize(); group.quaternion.setFromRotationMatrix(tmpL.makeBasis(x, z.clone().cross(x), z)); }
        if (own && !(group.scale.distanceTo(own) <= 1e-9 * own.length())) group.scale.copy(own);
        group.updateMatrixWorld(true);
    };

    const sizeNow = () => { const s = group.scale.clone(), p = group.parent?.getWorldScale(tmpS); return p && Math.max(Math.abs(p.x - 1), Math.abs(p.y - 1), Math.abs(p.z - 1)) > 1e-9 ? s.multiply(p) : s; };
    let visTrack = null, onHead = null;
    const headAnchor = () => {
        const raw = vrm.humanoid.getRawBoneNode('head'), sk = vscene.getObjectByName('skin_HEAD')?.skeleton, i = sk ? sk.bones.indexOf(raw) : -1;
        if (!raw || i < 0) return vrm.humanoid.getNormalizedBoneNode('head');
        if (!onHead) { onHead = new THREE.Object3D(); onHead.name = 'anchor_head'; raw.add(onHead); }
        sk.boneInverses[i].decompose(new THREE.Vector3(), onHead.quaternion, new THREE.Vector3());
        return onHead;
    };
    let ladder = null;
    let cpu = null;
    let voice = null;
    const api = {

        group, vrm, gltf, bones, sockets, uniforms: U,
        manifest: { ...manifestOf(gltf, SPECIES.human || {}, 'human'), path: own ? null : bodyPath, motion: 'vrm', sex, top, robotHand,
            hair: hairStyle, brows: !!faceCoats.brows, lashes: !!faceCoats.lashes },

        coatCtl: coat, faceHair: faceCoats, worn, garments: garmentU, report, size: 1.0,

        get faceEval() { return faceEval; }, get faceTable() { return human.face ?? null; },
        get controller() { return ctrl; },

        start(o) { return whole(api._start(o)); },

        * _start(o = {}) {
            if (ctrl) return api;

            const own0 = group.scale.clone(), nowhere = group.parent && !solid(group.parent) ? group.parent : null, there = nowhere && [group.position.clone(), group.quaternion.clone()]; if (nowhere) nowhere.remove(group);
            if (!solid(group)) group.scale.setScalar(1);
            const wp = worldPose();
            const pos = o.position || opts.position || [wp.p.x, wp.p.y, wp.p.z];
            const heading = o.heading ?? opts.heading ?? wp.heading;
            const gy = o.groundY ?? opts.groundY ?? pos[1] ?? 0;
            let coll = o.collisionMeshes || opts.collisionMeshes || null;
            if (!coll) {

                slab = new THREE.Mesh(new THREE.BoxGeometry(2000, 0.1, 2000), new THREE.MeshBasicNodeMaterial());
                slab.position.set(pos[0], gy - 0.05, pos[2]);
                slab.visible = false;
                slab.updateMatrixWorld(true);
                coll = [slab];
            }

            const sc0 = sizeNow();
            setGroupWorld(new THREE.Matrix4());
            stop = () => { if (nowhere && !group.parent) nowhere.add(group); try { ctrl?.world?.free?.(); } catch (_) {                          } slab?.geometry.dispose(); slab?.material.dispose(); };
            if (due(9)) yield;
            const shod = clothes?.barefoot();
            ctrl = yield globalThis.EidoverseRobotController.create(vrm, null, {}, {
                collisionMeshes: coll, startPosition: [pos[0], gy, pos[2]], startHeading: heading, skipVrmOptimize: true,
                footLock: true,
                ...(o.walkSpeed != null || opts.walkSpeed != null ? { walkSpeed: o.walkSpeed ?? opts.walkSpeed } : {}),
            }).then((c) => (ctrl = c));
            shod?.();

            if (c3) ctrl.onPreVrmUpdate = (hdt) => { keepArmPose(vrm); applyGraftDOF(vrm, handStats, hdt); };

            if (due(4)) yield;
            yield* humanDriversSteps(vrm, ctrl, c3 ? { ...human, twists: graftTwists(human.twists, vrm, c3) } : human,
                { face: faceEval, stance: () => (Number.isFinite(opts.stance) ? Math.min(1, Math.max(0, opts.stance))
                    : stanceAt((apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt, sex, (apiNow?.identity?.face ?? opts.face)?.seed ?? null)),
                stand: { seed: opts.seed ?? opts.face?.seed ?? (sex === 'M' ? 2 : 1), amount: standAsked(opts.idles), fingers: !c3, age: () => (apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt }, ways: opts.ways !== false,
                limits: opts.limits === false ? false : {
                    age: () => (apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt,
                    flexibility: () => opts.flexibility ?? null, ...(opts.limits || {}) } });
            if (due(4)) yield;

            loco = vrmLocomotion(ctrl, { radius: opts.arriveRadius ?? 0.05 });
            spine = vrmSpine(vrm, ctrl, loco, { seed: opts.seed ?? opts.face?.seed ?? 1 });

            gait = gaitOf(ctrl, vrm, sex, () => (apiNow?.identity ? apiNow.identity.body?.age : opts.body?.age) ?? ageOpt, o.walkSpeed ?? opts.walkSpeed ?? null, () => apiNow?.identity?.leg_ratio, opts.gait === false);
            if (idleWant) spine.idles(idleWant);

            vscene.updateMatrixWorld(true);
            vpose.p.copy(vscene.position); vpose.r.copy(vscene.rotation);
            tmpM.compose(vscene.position, vscene.quaternion, sc0);
            vscene.position.set(0, 0, 0); vscene.quaternion.identity();
            setGroupWorld(tmpM, own0); if (nowhere) { group.position.copy(there[0]); group.quaternion.copy(there[1]); nowhere.add(group); }
            const wp2 = worldPose();
            last.p.copy(wp2.p); last.q.copy(group.getWorldQuaternion(new THREE.Quaternion())).normalize(); last.set = true; if (nowhere) last.p.setScalar(Infinity);
            return api;
        },

        speed(v) { return loco?.controls.speed(v); },
        turn(w) { return loco?.controls.turn(w); },
        walkTo(x, z, o = {}) { return loco?.controls.walkTo(x, z, o); },

        setHeading(a, o = {}) {
            if (!ctrl) return null;
            if (o.step) return loco.controls.setHeading(a);
            loco.controls.steer?.(a);
            ctrl.heading = a;
            return null;
        },
        pose() {
            const p = loco?.controls.pose();
            if (p) p.heading = Math.atan2(Math.sin(p.heading), Math.cos(p.heading));
            return p ?? null;
        },
        moving() { return !!loco?.controls.moving(); },

        anchor(n, which) { if (n === 'head' && which !== 'normalized') return headAnchor(); return spine?.anchor(n) ?? ({ head: vrm.humanoid.getNormalizedBoneNode('head'), hips: vrm.humanoid.getNormalizedBoneNode('hips') }[n] || null); },
        parts(n) { const out = []; vscene.traverse((o) => { if (o.name === n || o.material?.userData?.bestiary === n) out.push(o); }); return out; },
        say(o) {
            if (o && typeof o === 'object' && o.visemes) {

                visTrack = { S: smoothVisemes(o.visemes, { gain: o.gain ?? 0.68 }), t0: o.t0 ?? (lastT ?? 0) };
                return api;
            }
            spine?.say(o);
            return api;
        },
        get talking() { return !!visTrack || !!spine?.talking; },
        set talking(v) { if (spine) spine.talking = v; if (!v) visTrack = null; },
        setTalkEnvelope(fn) { spine?.setTalkEnvelope(fn); return api; },
        get hasJaw() { return true; },

        idles(o) { if (o != null) life.set(typeof o === 'object' ? o.glance ?? life.amount : o); const L = standLife(); if (o != null && L && (typeof o !== 'object' || o.stand !== undefined)) L.amount = Math.min(1.5, Math.max(0, standAsked(o))); const r = spine ? spine.idles(o) : { blink: true, flick: false, tailWhip: false }; return o == null ? { ...r, glance: life.amount, stand: L ? L.amount : 0 } : r; },

        lookTo(where, o) { standLife()?.lookTo(where, o); return api; },
        fly() { console.warn('[Bestiary] human fly(): the human walks (the controller has no flight)'); },
        land() {},
        get flying() { return false; },

        holdArms(word = null, seconds = Infinity) { vscene.userData.handsState = word; armsUntil = word && Number.isFinite(seconds) ? (lastT ?? 0) + seconds : null; return word; },

        get gestures() { return { arms: Object.keys(ARM_WORDS), clips: [...GESTURES] }; },

        emote(name, dur = 2) { if (ARM_WORDS[name]) return Promise.resolve(!!api.holdArms(ARM_WORDS[name], dur));
            const cc = ctrl?.charCtrl; if (cc && (cc._emoteFacingY == null || cc._emoteFacingY === facing)) cc._emoteFacingY = facing = cc._heading; if (ctrl) gestures.add(name); ends = null; const r = ctrl?.forceAction(name, dur); r?.then?.((ok) => { if (ok && cc?._activeEmote === name) ends = madeOnce(cc, name); }); return r; },
        express(what, o) { life.express(what, o, o?.t0 ?? lastT ?? 0); return api; },
        wear(acc, o = {}) { return wear(wearer, lend(acc), o); },
        palette(p = {}) {
            adultsOnly(...agesIn(p));
            if (p.makeup !== undefined) wearMakeup(p.makeup);

            if (p.skin != null || p.lips != null || p.eyes != null) {
                const so = p.skin && typeof p.skin === 'object' ? p.skin : {};
                const lk = lookIdentity(p, { K: HS.K, lut: lutBytes.albedo });
                for (const k of ['freckles', 'moles', 'mottle', 'flush', 'wet', 'lip']) if (so[k] != null) lk[k] = so[k];
                if (lk.melanin != null && lk.tint == null) lk.tint = 0xffffff;
                applyLook(U, lk);
                if (lk.melanin != null || lk.blood != null) {
                    const d = lookDerived({ melanin: U.melanin.value, blood: U.blood.value }, { K: HS.K, lut: lutBytes.albedo }); if (opts.naturalHair !== undefined) d.naturalHair = id.naturalHair;
                    applyLook(U, d);
                    id.naturalHair = d.naturalHair;
                    lookFaceHair(toneHair());
                }
                HS.applySkinOptions(U, so);
            }
            if (p.tint != null) U.tint.value.set(p.tint);
            if ('teeth' in p) HS.setTeeth(U, p.teeth);
            if ('pupil' in p) HS.setPupil(U, p.pupil);

            if (p.brows != null && fb) fb.setBrows(p.brows);
            if (p.lashes != null && fb) fb.setLashes(p.lashes);
            if (p.nails !== undefined) api.setNails(p.nails);
            if (p.beard != null && beard) beard.set(p.beard);
            if (p.hair != null && coat) {

                const pg = realHair && typeof p.hair === 'object' && !p.hair.isColor && ('grey' in p.hair || 'thin' in p.hair || 'colour' in p.hair || 'color' in p.hair || 'tips' in p.hair || 'highlights' in p.hair);
                const pcol = pg ? (p.hair.colour ?? p.hair.color ?? null) : p.hair;
                if (pg && 'grey' in p.hair) realHair.grey = p.hair.grey;
                if (pg && 'thin' in p.hair) realHair.thin = p.hair.thin;

                if (realHair && pg) for (const k of ['tips', 'highlights']) if (k in p.hair) realHair.second[k] = p.hair[k];
                if (realHair && pcol != null && hairColourLook(pcol)) Object.assign(realHair, { col: hairColourLook(pcol), colour: pcol });
                if (realHair) realHair.col = { ...realHair.col, ...hairSecondColours(realHair.second) };
                wornHairLook = realHair ? realHair.worn()
                    : { ...HAIR_NEUTRAL, ...hairLook(p.hair, coat.manifest?.pigment_presets || {}) };
                coat.look(realHair ? realHair.coatLook(wornHairLook) : wornHairLook);
                lookFaceHair(wornHairLook);
            }
            if (p.dye != null) clothes?.dye(p.dye);
            const z = { shirt: ['tee', 'shirt_ss', 'shirt_ls', 'shirt', 'longsleeve'], pants: ['trousers', 'jeans', 'chinos', 'skirt'], shoes: ['shoes', 'sneakers', 'boots'], tie: ['tie'] };
            for (const [k, gs] of Object.entries(z)) {
                if (p[k] == null) continue;
                for (const g of gs) garmentU[g]?.userData?.garment?.uniforms?.dye?.value?.set?.(p[k]);
            }
        },
        fitShadow(light, margin = 1.3) {
            group.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(vscene, true);
            const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() * 0.5 * margin;
            const dir = light.position.clone().sub(light.target.position).normalize();
            light.target.position.copy(c);
            light.position.copy(c).addScaledVector(dir, 4 * r);
            light.target.updateMatrixWorld();
            const sc = light.shadow.camera;
            sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.5 * r; sc.far = 8 * r;
            sc.updateProjectionMatrix();
            return { centre: c, radius: r };
        },
        update(t) {

            if (first) { first = false; const by = t - (lastT ?? 0); if (by > 0) { life.late(by); voice?.late?.(by); } }
            if (cpu?.skip(t)) return;
            const dt = lastT == null ? 1 / 30 : Math.min(0.1, Math.max(1e-4, t - lastT));
            lastT = t;
            U.t.value = t;
            life.step(t);
            standLife()?.step(t);
            voice?.step(t);
            if (ctrl) {
                if (!solid(group)) return;

                const wp = worldPose();
                const q = group.getWorldQuaternion(new THREE.Quaternion()).normalize();

                const dxz = Math.hypot(wp.p.x - last.p.x, wp.p.z - last.p.z), dy = Math.abs(wp.p.y - last.p.y);
                if (last.set && (dxz > 1e-4 || dy > 0.05 || q.angleTo(last.q) > 1e-4)) {
                    const cc = ctrl.charCtrl, cur = cc.body.translation(), f = cc.feetWorldPosition;
                    cc.body.setTranslation({ x: wp.p.x, y: cur.y + (wp.p.y - f.y), z: wp.p.z }, true);
                    if (cc._bodyYTarget != null) cc._bodyYTarget += wp.p.y - f.y;
                    cc._lastX = wp.p.x; cc._lastZ = wp.p.z;
                    f.set(wp.p.x, wp.p.y, wp.p.z);

                    if (dy > 0.05) for (const g of Object.values(ctrl._footLock?.S?.legs || {})) { g.ground = null; g.planted = false; g.corr?.set(0, 0); }
                    ctrl.heading = wp.heading;
                }
                const own = group.scale.clone(), sc = sizeNow();
                cpu?.hold(ctrl);
                setGroupWorld(new THREE.Matrix4());
                cpu?.go();

                vscene.position.copy(vpose.p);
                vscene.rotation.copy(vpose.r);
                spine.update(t);

                if (spine.talking && !visTrack && vrm.expressionManager) {
                    const em = vrm.expressionManager;
                    for (const k of ['aa', 'oh']) em.setValue(k, (em.getValue(k) || 0) * (opts.talkGain ?? 0.68));
                }
                if (visTrack && vrm.expressionManager) {
                    for (const [k, v] of Object.entries(visTrack.S.at(t - visTrack.t0))) vrm.expressionManager.setValue(k, v);
                    if (t - visTrack.t0 > visTrack.S.duration) visTrack = null;
                }
                if (armsUntil !== null && t >= armsUntil) { armsUntil = null; vscene.userData.handsState = null; }
                { const s = vscene.userData.touch; if (s) { s.far = (cpu?.state.seenWas ?? 0) > 1; s.begin(); } }
                if (c3) restoreArmPose(vrm);
                gait?.step(dt);

                {
                    const cc = ctrl.charCtrl, chair = CHAIR.test(cc?._activeEmote ?? '');
                    if (chair && (cc._emoteFacingY == null || cc._emoteFacingY === rising)) { if (cc._seated || rising === null) rising = vscene.rotation.y; cc._emoteFacingY = rising; }
                    else if (!chair && rising !== null) { if (cc._emoteFacingY === rising) cc._emoteFacingY = null; rising = null; }
                }
                if (ends) { const cc = ctrl.charCtrl; if (cc?._activeEmote !== ends.name) ends = null; else if (ends.a.paused && cc._emoteActions[ends.hold]) { gestures.add(ends.hold); cc.playEmote(ends.hold, { fadeIn: 0.35, fadeOut: 0.35 }); ends = null; } }
                ctrl.update(t, dt);

                if (gestures.size && ctrl.state !== 'performing') {
                    const cc = ctrl.charCtrl; if (ctrl.state !== 'seated' && gestures.has(cc?._activeEmote)) cc.stopEmote?.();
                    if (cc && cc._emoteFacingY === facing) cc._emoteFacingY = null; facing = null; gestures.clear();
                }

                { const cc = ctrl.charCtrl, up = cc?._activeEmote; if (up && !cc._seated && ctrl.state === 'idle' && CHAIR.test(up) && cc._emoteActions?.[up]?.isRunning?.() === false) cc.stopEmote?.({ fadeOut: 0.5 }); }
                vscene.updateMatrixWorld(true);

                if (opts.afterPose) { opts.afterPose(api, t); vscene.updateMatrixWorld(true); }

                if (c3) { applyGraftContact(vrm, handStats); vscene.updateMatrixWorld(true); }
                vpose.p.copy(vscene.position); vpose.r.copy(vscene.rotation);
                tmpM.compose(vscene.position, vscene.quaternion, sc);
                vscene.position.set(0, 0, 0); vscene.quaternion.identity();
                cpu?.hold();
                setGroupWorld(tmpM, own);
                cpu?.settle();
                if (clothes?.lift) { vscene.position.y = clothes.lift; vscene.updateMatrixWorld(true); }
                const wp2 = worldPose();
                last.p.copy(wp2.p); last.q.copy(group.getWorldQuaternion(new THREE.Quaternion())).normalize(); last.set = true;
            } else {

                if (c3) applyGraftDOF(vrm, handStats, dt);
                faceEval?.update(dt);
                vrm.update(dt);
                if (c3) { vrm.scene.updateMatrixWorld(true); applyGraftContact(vrm, handStats); }
            }
            if (faceEval && opts.browMotion === true) updateBrowFold(U.skinWrA, faceEval.lastControls());
            if (mcal && HS.setAperture) HS.setAperture(U, vscene, mcal);
            clothes?.update(t);
            ladder?.update();

            const n8 = globalThis._n8ao;
            if (!mouthAOAsked && mouthParts.length && n8?.configuration) {
                mouthAOAsked = true;
                for (const o of mouthParts) for (let p = o.parent; p; p = p.parent) if (!p.isMesh) p.userData.cannotReceiveAO = true;
                if (!n8.configuration.transparencyAware) n8.configuration.transparencyAware = true;
            }

            if (mouthParts.length && mcal) {
                const out = U.mouthAB.value.y > MOUTH_AO_OPEN_M;
                if (out !== mouthAOOut) { mouthAOOut = out; for (const o of mouthParts) o.userData.cannotReceiveAO = out; }
            }

            if (!skinAOAsked && skinAOTwins.length) {
                const n8ao = globalThis._n8ao;
                if (n8ao?.configuration) {
                    skinAOAsked = true;
                    if (!n8ao.configuration.transparencyAware) n8ao.configuration.transparencyAware = true;
                }
            }

            { const far = coat?.lod?.screen > 0 && coat.lod.screen < (hairSpringsFar ?? 0); over?.update(far); if (hairSprings && !far) hairSprings.step(t); coat?.fringe?.step(far ? null : faceEval?.lastControls()); }
            if (coat) coat.update();

            for (const c of Object.values(faceCoats)) c.update();
            beard?.update();
            if (browUl && browUl.farHair) {
                const x = Math.min(1, Math.max(0, (faceCoats.brows.lod.cut - browUl.cut[0]) / (browUl.cut[1] - browUl.cut[0])));
                const w = Math.pow(1 - x, browUl.pow ?? 1);
                U.brow.value = browUl.near + (browUl.far - browUl.near) * w;
                U.browHair.value.setRGB(...browUl.nearHair.map((a, i) => a + (browUl.farHair[i] - a) * w));
                browUl.w = w;
            }
            cpu?.done(t);
        },
    };

    const nb = (n) => vrm.humanoid.getNormalizedBoneNode(n);
    api.headBone = vrm.humanoid.getRawBoneNode('head');
    api.skeleton = bodySkin?.skeleton || null;
    const limb = (isArm, side, s) => isArm
        ? { isArm, side, hip: nb(`${s}UpperArm`), knee: nb(`${s}LowerArm`), ankle: nb(`${s}Hand`), foot: nb(`${s}Hand`) }
        : { isArm, side, hip: nb(`${s}UpperLeg`), knee: nb(`${s}LowerLeg`), ankle: nb(`${s}Foot`), foot: nb(`${s}Toes`) || nb(`${s}Foot`) };
    api.limbs = [limb(true, -1, 'right'), limb(true, 1, 'left'), limb(false, -1, 'right'), limb(false, 1, 'left')];

    let person = ID;

    let identity = function* (id, o) {
        const under = cloth?.on; if (under) cloth.set(false);
        try { return yield* person.identitySteps(api,
            { gltf, vrm, sex, human, faceEval, mcal, top, robotHand, faceHair, opts, springGrid }, id, o); } finally { if (under) cloth.set(under); }
    };

    const change = (it, how) => (how?.slices ? sliced(asItWas(it, true), Object.assign(new Pace(how.slices), { change: true })) : whole(asItWas(it)));

    const asItWas = function* (it, inSlices = false) {
        const mesh = vscene.getObjectByName('skin_BODY'), a = mesh?.geometry?.attributes.position, list = a?.array instanceof Float32Array ? a.array.slice() : null, version = a?.version;

        const lists = inSlices ? new Map() : null, every = (f) => vscene.traverse((o) => { const g = o.geometry; if (g) for (const q of [...Object.values(g.attributes), g.index]) if (q) f(q.data ?? q); });
        if (lists) every((q) => lists.set(q, q.version));
        const r = yield* it; tooLate()();
        if (lists) { every((q) => { if (lists.get(q) !== q.version) { q.clearUpdateRanges?.(); q.needsUpdate = true; } }); yield* settled(); return r; }
        let same = !!list && a.array.length === list.length;
        for (let i = 0; same && i < list.length; i++) same = a.array[i] === list[i];
        if (same) a.version = version;
        return r;
    };

    const settled = function* () {
        if (due(2)) yield;
        if (api._identity?.blinkDue) yield* (yield import('./human_identity.js')).settleSteps(api._identity);
        const mesh = vscene.getObjectByName('skin_BODY');
        if (!ctrl || !mesh) return;
        yield* skinShapes(mesh).steps();
        if (due(2)) yield;
        yield* vscene.userData.kneePads?.steps?.() ?? [];
    };
    api.settle = (how) => change(settled(), how);
    api.setIdentity = Object.assign((id, o) => change(identity(id, o), o), { steps: (id, o) => identity(id, o) });
    api._shaped = [];

    apiNow = api;

    let cloth = null;
    api.underCloth = (on = true, how = null) => {
        const b = vrm.scene.getObjectByName('skin_BODY'), P = b?.geometry?.attributes.position, was = P?.version; if (!cloth && on && b?.geometry?.index) cloth = underCloth(b, sex); cloth?.set(on); if (how?.slices && ctrl && P && P.version !== was) smoothed(b, was, how.slices); return api;
    };
    let smoothing = 0; const smoothed = (mesh, was, slices) => {
        const mine = ++smoothing, P = mesh.geometry.attributes.position, now = P.version, pads = vscene.userData.kneePads, it = skinShapes(mesh).steps(), first = it.next(); if (pads?.version === was) pads.version = now; if (first.done) return;

        let done = false; const rest = function* () { try { for (let r = first; !r.done;) { const x = yield r.value; if (mine !== smoothing || P.version !== now || gone) return; r = it.next(x); } done = true; } finally { if (!done) { it.return?.(); if (mine === smoothing && P.version === now) skinShapes(mesh).dirty = true; } } };
        sliced(rest(), new Pace(slices)).catch(() => {});
    };
    const followed = (r) => { if (r) faceEval?.rescan?.(); cloth?.again(); }, hairsFollow = () => followed(api.carryHairs?.());
    hairsFollow();

    let fringeMm = Math.min(FRINGE_RANGE[1], Math.max(FRINGE_RANGE[0], Number(hairO?.fringe) || 0));
    const trim = (c = coat, anew = true, mm = fringeMm) => { const f = c?.fringe; if (!f || !headSkin) return; if (anew) f.stale(); f.cut({ skin: headSkin, brows: faceCoats.brows?.meshes?.[0] ?? null, lashes: faceCoats.lashes?.meshes?.[0] ?? null, table: human.face?.controls, mm }); };
    const follow = function* () { followed(api._identity?.carryHairs ? yield* api._identity.carryHairs() : null); if (due(4)) yield; trim(); };

    api._shapesFitted = function* () { faceEval?.rescan?.(); yield* follow(); if (due(1)) yield; if (beard) yield* beard.reseatSteps(true); };
    api.setBrows = (o, how) => change((function* () { const r = fb ? yield* fb.setBrowsSteps(o) : null; yield* follow(); return r; })(), how);
    api.setLashes = (o, how) => change((function* () { const r = fb ? yield* fb.setLashesSteps(o) : null; trim(); return r; })(), how);
    Object.defineProperty(api, 'brows', { get: () => (fb ? fb.brows : null), enumerable: true });
    Object.defineProperty(api, 'lashes', { get: () => (fb ? fb.lashes : null), enumerable: true });

    api.setBeard = (o, how) => change((function* () { return beard ? yield* beard.setSteps(o) : null; })(), how);
    Object.defineProperty(api, 'beard', { get: () => beard?.worn ?? null, enumerable: true });
    Object.defineProperty(api, 'beardCoat', { get: () => (beard?.state?.opt?.cards ? beard.state.coat : null), enumerable: true });
    {

        const setId0 = identity;
        identity = function* (idn, o) {
            const r = yield* setId0(idn, o);
            if (due(1)) yield;
            const seated = fb ? yield* fb.reseatSteps() : null;
            if (due(1)) yield;
            yield* follow();
            if (seated && r && typeof r === 'object') r.browsSeated = seated;
            if (due(1)) yield;
            if (fb && idn && 'body' in idn && (idn.body == null || 'age' in idn.body)) fb.colour();

            if (beard) { const b = yield* beard.reseatSteps(); if (b && r && typeof r === 'object') r.beardSeated = b; beard.colour(); }
            if (due(1)) yield;

            const years = idn?.body?.age ?? (lastT != null && api.identity?.body?.age == null ? idn?.face?.age : null);
            if (years != null && Number.isFinite(+years) && skinO.age == null && +years !== skinYears && !o?.same) {
                HS.applySkinOptions(U, { age: skinYears = +years });
            }
            if (idn && idn.mix !== undefined && !lipNamed && U.lip) { U.lip.value = lipOf(idn.face?.mix ?? idn.mix); U.lip.byCaller = true; }

            if (idn && 'face' in idn) HS.applySkinOptions(U, { face: idn.face || null });
            return r;
        };
    }
    {
        const setId1 = identity;
        if (realHair) realHair.api = api;
        identity = function* (idn, o) {
            const thin = realHair?.thinned(), r = yield* setId1(idn, o);
            if (realHair && coat && idn && (realHair.thinned() !== thin || ('body' in idn && (idn.body == null || 'age' in idn.body))) && !('grey' in realHair.over)) coat.look(realHair.coatLook(realHair.worn()));
            return r;
        };
    }
    {

        const setId2 = identity;
        identity = function* (idn, o) {

            adultsOnly(...agesIn(idn));
            if (!person) yield import('./human_identity.js').then((m) => { person = m; });
            yield* person.readFirst(faceHair);
            while (!o?.same && fb?.still) yield fb.still;
            if (idn && idn.age != null) {
                const { age, ...rest } = idn, y = Number(age), face = rest.face !== undefined ? rest.face : api.identity?.face;
                if (!Number.isFinite(y)) throw new Error(`[Bestiary] human age '${age}'`);
                skinYears = null;
                idn = { ...rest, body: { ...(rest.body || {}), age: y }, ...(face && typeof face === 'object' && !face.coeffs ? { face: { ...face, age: y } } : {}) };
            }

            else if (!o?.same && idn?.face && typeof idn.face === 'object' && idn.face.age == null && !idn.face.coeffs) {
                const y = idn.body === null ? null : idn.body?.age ?? api.identity?.body?.age;
                if (y != null) idn = { ...idn, face: { ...idn.face, age: +y } };
            }
            const r = yield* setId2(idn, o);
            for (const f of api._shaped) { if (due(2)) yield; f(); }
            return r;
        };
        api.setAge = (years, o) => api.setIdentity({ age: years }, o);
    }

    const overFor = (ctl, rest = null) => hairOver({ h: { coatCtl: ctl, get manifest() { return api.manifest; }, get identity() { return api.identity; }, get group() { return api.group; } }, body: bodySkin, rest });
    if (bodySkin?.geometry?.index && !(top && !sewn)) over = api.over = overFor(coat);
    if (bodySkin?.geometry?.index && !(top && !sewn)) clothes = api.clothes = closet({ h: api, sex, body: bodySkin, names: garmentU, ladder: () => ladder, hair: over, asBuilt: (f) => {
        if (!cloth?.on) return f();
        const { position: P, normal: N } = bodySkin.geometry.attributes, p = P.version, n = N.version;
        const was = cloth.on; cloth.set(false); try { return f(); } finally { cloth.set(was); P.version = p; N.version = n; }
    } });
    const dressing = (o, how) => { if (!clothes) throw new Error('[Bestiary] human: this person was made in an older outfit, which is a body of its own: h.dress() is for people made without one'); return clothes.steps(o, how); };
    api.dress = (o, how = {}) => (how?.slices ? sliced(dressing(o, how), new Pace(how.slices)) : whole(dressing(o, how)));
    api.dye = (o) => clothes?.dye(o) ?? null;
    api.wears = () => clothes?.wears() ?? null;

    let hairAsked = 0, wornColours = null; const CUTS = 4, atRest = over?.rest ?? null, atHand = new Map(), theirBones = new Set(bodySkin?.skeleton.bones), { style: _0, bytes: _1, colour: _2, color: _3, grey: _4, thin: _5, tips: _6, highlights: _7, look: _8, ...stays } = hairO || {};
    const coatMeshes = (c) => [...(c.coat?.meshes ?? []), ...(c.coat?.cap ? [c.coat.cap] : [])], allOf = (c) => coatMeshes(c).flatMap((m) => [m.userData.coatPrepass, m]).filter(Boolean);

    const hangUp = (c) => { for (const m of allOf(c)) m.removeFromParent(); c.twigs ??= [...new Set(coatMeshes(c).flatMap((m) => m.skeleton.bones))].filter((b) => !theirBones.has(b)).map((b) => [b, b.parent]); for (const [b] of c.twigs) b.removeFromParent(); };
    const throwAway = (c) => {
        hangUp(c); c.body?.forget?.(); c.over?.dispose(); const pictures = [...Object.values(c.coat.packs || {}), ...Object.values(c.coat.tips || {})]; for (const m of allOf(c)) { const s = m.userData.coatSources; pictures.push(s?.pack, s?.attributes, s?.tip, s?.src?.map, s?.src?.emissiveMap, s?.src?.normalMap, s?.src?.userData?.coatCoverageR8); m.material?.coatAOMaterial?.dispose(); m.material?.dispose(); m.geometry.dispose(); let shared = false; vscene.traverse((o) => { if (o.skeleton === m.skeleton) shared = true; }); if (!shared) m.skeleton.dispose(); }
        c.coat.dispose(); for (const t of new Set(pictures)) if (t?.isTexture) t.dispose();
    };

    const colours = () => (realHair ? { colour: realHair.colour, grey: realHair.grey, thin: realHair.thin, ...realHair.second, look: realHair.over } : wornColours ?? { colour: hairO?.colour ?? hairO?.color, grey: hairO?.grey, thin: hairO?.thin, tips: hairO?.tips, highlights: hairO?.highlights });
    const tint = (c, w) => { const r = c.realHair; if (!r) return; for (const k of ['grey', 'thin']) if (k in w) r[k] = w[k] ?? null; for (const k of ['tips', 'highlights']) if (k in w) r.second[k] = w[k]; const col = w.colour ?? w.color; if (col != null && hairColourLook(col)) Object.assign(r, { col: hairColourLook(col), colour: col }); r.col = { ...r.col, ...hairSecondColours(r.second) }; c.wornHairLook = r.worn(); c.coat.look(r.coatLook(c.wornHairLook)); };
    function* hairSteps(o, { ready = null, seen = null } = {}) {
        const { style: named = 'none', fringe = null, ...said } = typeof o === 'string' ? { style: o } : o && !('style' in o) ? { style: hairStyle, ...o } : o || {}, style = named === 'none' ? null : named ?? null, mm = fringe == null ? fringeMm : Math.min(FRINGE_RANGE[1], Math.max(FRINGE_RANGE[0], Number(fringe) || 0));
        if (style === hairStyle) { if (fringe != null) api.setFringe(mm); if (Object.keys(said).length) api.palette({ hair: said }); return { style }; }
        const me = ++hairAsked, late = () => gone || me !== hairAsked, look = { ...colours(), ...said }; if (look.colour == null) delete look.colour; let next = null, there = false; const had = style ? atHand.get(style) : null;
        try {

            if (had) { next = had; atHand.delete(style); for (const [b, p] of next.twigs) p.add(b); tint(next, look); }
            else if (style) {
                const hall = new THREE.Group(); hall.traverse = (f) => vscene.traverse(f);
                next = yield* cutOf({ ...stays, ...look, style }, { group: hall, gltf, uniforms: null }); if (next.realHair) next.realHair.api = api;
                next.over = clothes ? overFor(next.coat, atRest) : null;
            } else next = yield* cutOf(null, null);
            if (late()) return false; if (due(3)) yield;
            if (next.coat && api._identity) next.body = yield* (yield import('./human_identity.js')).otherHair(api, next.coat, next.body); if (late()) return false; if (due(4)) yield; trim(next.coat, true, mm);
            const lies = clothes ? yield* clothes.combed(next.over ?? null) : null; if (late()) return false;

            if (next.coat) { next.home.group = vscene; for (const m of allOf(next)) vscene.add(m); if (ready && !had && ((yield Promise.resolve(ready(allOf(next), api, next.coat))) === false || late())) return false; }

            there = true; const was = wearing, st = api._identity, old = allOf(was); Object.assign(was, { wornHairLook, realHair, over }); if (was.coat) wornColours = colours();
            if (was.coat && st?.coats) was.body = { ...was.body, recs: st.coats.filter((r) => r.part === 'hair'), cageBind: st.cageBind, cagePosed: st.cagePosed, tick: st.moveTick || 0 };
            let anew = false; if (next.body?.put) anew = next.body.put(); else if (st?.coats) { st.coats = st.coats.filter((r) => r.part !== 'hair'); st.cageBind = null; st.cagePosed = false; }
            fringeMm = mm; if (anew) trim(next.coat, true, mm);
            putOn(next); wearing = next; over = api.over = next.over ?? null; api.coatCtl = coat; api.manifest.hair = hairStyle; if (lies) lies(anew); next.paint(); lookFaceHair(toneHair());
            if (coat && globalThis._n8ao && allOf(next).some((m) => m.userData.cannotReceiveAO)) for (let p = vscene; p; p = p.parent) if (!p.isMesh) p.userData.cannotReceiveAO = true;
            const keep = seen?.(had ? [] : allOf(next), old);
            if (was.coat) { if (Array.isArray(keep) && keep.some((m) => old.includes(m))) { hangUp(was); atHand.set(was.hairStyle, was); for (const [k, c] of atHand) if (atHand.size > CUTS) { atHand.delete(k); throwAway(c); } } else throwAway(was); }
            return { style };
        } finally { if (!there && next?.coat) { if (had) { hangUp(next); atHand.set(style, next); } else throwAway(next); } }
    }
    api.setHair = (o, how = {}) => (how?.slices ? sliced(hairSteps(o, how), new Pace(how.slices)) : whole(hairSteps(o, how)));

    api.setFringe = (mm) => { fringeMm = Math.min(FRINGE_RANGE[1], Math.max(FRINGE_RANGE[0], Number(mm) || 0)); trim(coat, false); return api.fringe; };
    Object.defineProperty(api, 'fringe', { get: () => (coat?.fringe ? fringeMm : null), enumerable: true });

    if (faceEval && opts.speech !== false) voice = speechOf(api, { vrm, face: human.face, joints: faceEval.joints, seed: opts.seed ?? opts.face?.seed ?? 1, now: () => lastT ?? 0 });

    const nails = api._nails = opts.nails === false ? null : installNails(api, { body: bodySkin, sex, U, lut, HS, wish: opts.nails === true ? null : opts.nails, ends: (P, P0) => fingerEnds(sex, P, P0) });
    api.setNails = (o) => nails?.set(o) ?? null;
    Object.defineProperty(api, 'nails', { get: () => (nails ? { ...nails.wish } : null), enumerable: true });
    api.nailsSeen = (whole) => nails?.seen(whole) ?? null;

    api.toFile = async (o = {}) => (await import('./human_file.js')).toFile(api, o);
    if (due(1)) yield;
    if (ID) {

        const tries = [[bodyOpt, faceOpt, '']];
        if (bodyOpt !== bodyCall) tries.push([bodyCall, faceOpt, "the kit's body options (the default body, the person's age)"]);
        if (faceOpt != faceCall) tries.push([bodyCall, faceCall, "the kit's face options (the default face, the person's age)"]);
        for (let i = 0; i < tries.length; i++) {
            try {
                if (tries[i][0] || tries[i][1] || opts.mix != null) yield* identity({ body: tries[i][0], face: tries[i][1], ...(opts.mix != null ? { mix: opts.mix } : {}) });
                break;
            } catch (e) {
                if (i === tries.length - 1) throw e;
                report.push(`identity: ${tries[i + 1][2]} left out for this person (${e.message})`);
            }
        }
    }
    if (!api._identity) trim();

    if (due(2)) yield;
    ladder = installLadder(api, { vscene, sex, U, opts, report });
    if (due(2)) yield;
    cpu = installCpu(api, { vscene, opts });
    if (due(1)) yield;
    if (opts.position) group.position.set(opts.position[0], opts.position[1], opts.position[2]);
    if (opts.heading != null) group.rotation.y = opts.heading;
    if (!opts.deferStart) yield* api._start();
    if (due(1)) yield;
    if (sewn) { yield* dressing(opts.outfit); report.push(clothes.say); if (due(1)) yield; }

    let thrown = false;
    const auto = (t) => {
        try { api.update(t); } catch (e) { if (!thrown) { thrown = true; console.error(`[bestiary human] update: ${e.message}\n${e.stack}`); } }
    };

    if (!own) letGo(gltf, fileBytes(bodyPath));
    let gone = false;
    api.dispose = () => {
        if (gone) return;
        gone = true;
        clothes?.dispose(); hairAsked++; for (const c of atHand.values()) throwAway(c); atHand.clear();
        const list = globalThis._autoCreatures, at = list ? list.indexOf(auto) : -1;
        if (at >= 0) list.splice(at, 1);
        const theirs = [U.ownLines?.map, U.ownNeck?.map, browUnder?.map, coat?.uniforms?.look?.greyZones, solids.zones];

        theirs.push(...Object.values(lut), U.makeup?.map, beard?.state?.zones);
        vscene.traverse((o) => { const s = o.userData.coatSources; if (s) theirs.push(s.pack, s.attributes, s.tip, s.src?.map, s.src?.emissiveMap, s.src?.normalMap, s.src?.userData?.coatCoverageR8); });
        for (const c of [coat, beard?.state?.coat, ...Object.values(faceCoats)]) theirs.push(...Object.values(c?.packs || {}), ...Object.values(c?.tips || {}));
        cpu?.gone();
        globalThis._controllerVrms?.delete(vscene);
        const hers = opts.group ? vscene : group;
        hers.removeFromParent();
        hers.traverse((o) => {
            if (!lent.has(o.geometry)) o.geometry?.dispose();
            for (const m of [].concat(o.material || [])) if (!lent.has(m)) m.dispose?.();
            if (o.isSkinnedMesh && !lent.has(o.skeleton)) o.skeleton?.dispose();
        });
        for (const x of new Set(theirs)) if (x?.isTexture) x.dispose();
        slab?.geometry.dispose(); slab?.material.dispose();
        const mixer = ctrl?.charCtrl?._mixer;
        if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot()); }
        try { ctrl?.world?.free?.(); } catch (_) {                          }
        ctrl = loco = spine = null;
        api.update = () => {};
    };
    if (due(2)) yield;
    api.update(0);
    first = !!pace;
    for (const r of report) console.log(`[bestiary human] ${r}`);

    if (pace) yield;
    if (opts.auto !== false) (globalThis._autoCreatures || (globalThis._autoCreatures = [])).push(auto);
    return api;
}

function fitTemple(mesh){
    const a=mesh.geometry.attributes, w=a.skinWeight, j=a.skinIndex;
    const rows=templeRows[w?.count], bones=mesh.skeleton?.bones;
    if(!rows||!j||bones?.[9]?.name!=='head'||bones[102]?.name!=='brow_outer_L'||bones[103]?.name!=='brow_outer_R')return;
    for(const joint of [102,103])for(const [v,o,h,f] of rows[joint]){
        const total=w.getComponent(v,o)+w.getComponent(v,h);
        j.setComponent(v,o,joint);
        j.setComponent(v,h,9);
        w.setComponent(v,o,f);
        w.setComponent(v,h,total-f);
    }
    w.needsUpdate=j.needsUpdate=true;
}
const templeRows={"11392":{"102":[[656,1,0,0.08795],[657,1,0,0.02056],[664,1,0,0.01034],[666,1,0,0.02381],[667,1,0,0.03286],[668,1,0,0.06969],[669,1,0,0.03701],[670,1,0,0.10758],[671,1,0,0.03158],[672,1,0,0.09463],[673,1,0,0.15428],[674,3,0,0.00931],[675,1,0,0.03262],[676,2,0,0.00846],[678,2,0,0.00774],[728,1,0,0.20023],[729,1,0,0.12509],[730,1,0,0.02702],[731,1,0,0.11357],[732,1,0,0.10068],[733,1,0,0.02409],[928,0,1,0.7328],[929,0,1,0.49762],[930,0,1,0.85107],[931,0,1,0.71312],[932,0,1,0.81906],[933,0,1,0.61936],[934,0,1,0.64707],[935,1,0,0.41837],[937,1,0,0.20886],[938,1,0,0.00375],[939,1,0,0.05337],[940,1,0,0.0022],[968,1,0,0.04186],[969,1,0,0.16781],[970,1,0,0.1192],[971,1,0,0.26175],[972,1,0,0.16596],[973,1,0,0.30984],[1066,1,0,0.47305],[1067,0,1,0.84407],[1068,0,1,0.93829],[1069,0,1,0.90793],[1070,0,1,0.95072],[1071,0,1,0.84145],[1072,0,1,0.84592],[1104,0,1,0.67928],[1105,0,1,0.64721],[1106,0,1,0.75569],[1107,0,1,0.83837],[1108,0,1,0.58965],[1109,0,1,0.79341],[1110,0,1,0.91621],[1111,0,1,0.92467],[1112,0,1,0.81554],[1164,1,0,0.01664],[1165,1,0,0.13342],[1166,1,0,0.32637],[4266,0,1,0.56319],[4267,0,1,0.61926],[4268,0,1,0.61783],[4269,0,1,0.60507],[4270,0,1,0.58165],[4271,0,1,0.52458],[4272,0,1,0.29635],[4273,1,0,0.17784],[4317,1,0,0.07262],[4318,1,0,0.06773],[4320,1,0,0.25069],[4321,1,0,0.27013],[4322,1,0,0.28014],[4323,1,0,0.22609],[4331,1,0,0.12999],[4332,1,0,0.04777],[4335,1,0,0.20381],[4350,1,0,0.03524],[4351,1,0,0.15154],[4352,1,0,0.3276],[4353,1,0,0.36665],[4354,1,0,0.38428],[4355,1,0,0.40178],[4356,1,0,0.4097],[4357,1,0,0.38982],[4358,1,0,0.25172],[4359,1,0,0.1651],[4408,1,0,0.0509],[4409,1,0,0.05403],[4451,1,0,0.03928],[4452,1,0,0.00959],[4463,1,0,0.13981],[4464,1,0,0.19059],[4497,1,0,0.20702],[4498,1,0,0.04956],[4504,0,1,0.46711],[4505,0,1,0.48701],[4506,1,0,0.35793],[4591,0,1,0.42416],[4594,1,0,0.2531],[4595,1,0,0.33415],[4597,1,0,0.08313]],"103":[[5940,1,0,0.08795],[5941,1,0,0.02056],[5948,1,0,0.01034],[5950,1,0,0.0238],[5951,1,0,0.03286],[5952,1,0,0.06968],[5953,1,0,0.03702],[5954,1,0,0.10758],[5955,1,0,0.03159],[5956,1,0,0.09463],[5957,1,0,0.15428],[5958,3,0,0.00931],[5959,1,0,0.03263],[5960,2,0,0.00846],[5962,2,0,0.00774],[6012,1,0,0.20023],[6013,1,0,0.12509],[6014,1,0,0.02702],[6015,1,0,0.11357],[6016,1,0,0.10068],[6017,1,0,0.02409],[6212,0,1,0.7328],[6213,0,1,0.49762],[6214,0,1,0.85107],[6215,0,1,0.71312],[6216,0,1,0.81906],[6217,0,1,0.61936],[6218,0,1,0.64707],[6219,1,0,0.41837],[6221,1,0,0.20886],[6222,1,0,0.00375],[6223,1,0,0.05337],[6224,1,0,0.0022],[6252,1,0,0.04186],[6253,1,0,0.16781],[6254,1,0,0.1192],[6255,1,0,0.26175],[6256,1,0,0.16596],[6257,1,0,0.30984],[6350,1,0,0.47305],[6351,0,1,0.84407],[6352,0,1,0.93829],[6353,0,1,0.90793],[6354,0,1,0.95072],[6355,0,1,0.84145],[6356,0,1,0.84592],[6388,0,1,0.67928],[6389,0,1,0.64721],[6390,0,1,0.75569],[6391,0,1,0.83837],[6392,0,1,0.58965],[6393,0,1,0.79341],[6394,0,1,0.91621],[6395,0,1,0.92467],[6396,0,1,0.81554],[6448,1,0,0.01664],[6449,1,0,0.13342],[6450,1,0,0.32637],[9554,0,1,0.56319],[9555,0,1,0.61926],[9556,0,1,0.61783],[9557,0,1,0.60507],[9558,0,1,0.58165],[9559,0,1,0.52458],[9560,0,1,0.29635],[9561,1,0,0.17784],[9605,1,0,0.07262],[9606,1,0,0.06773],[9608,1,0,0.25069],[9609,1,0,0.27013],[9610,1,0,0.28014],[9611,1,0,0.22609],[9619,1,0,0.13001],[9620,1,0,0.04777],[9623,1,0,0.20381],[9638,1,0,0.03524],[9639,1,0,0.15154],[9640,1,0,0.3276],[9641,1,0,0.36665],[9642,1,0,0.38428],[9643,1,0,0.40178],[9644,1,0,0.4097],[9645,1,0,0.38982],[9646,1,0,0.25172],[9647,1,0,0.1651],[9696,1,0,0.0509],[9697,1,0,0.05403],[9739,1,0,0.03928],[9740,1,0,0.00959],[9751,1,0,0.13981],[9752,1,0,0.19059],[9785,1,0,0.20702],[9786,1,0,0.04956],[9792,0,1,0.46711],[9793,0,1,0.48701],[9794,1,0,0.35793],[9879,0,1,0.42416],[9882,1,0,0.2531],[9883,1,0,0.33415],[9885,1,0,0.08313]]},"11381":{"102":[[656,1,0,0.02716],[664,1,0,0.01342],[666,1,0,0.00737],[667,1,0,0.008],[668,1,0,0.02972],[669,1,0,0.01288],[670,1,0,0.06282],[672,1,0,0.08115],[673,1,0,0.11244],[675,2,0,0.01098],[728,1,0,0.21294],[729,1,0,0.12801],[730,1,0,0.01844],[731,1,0,0.0946],[732,1,0,0.08134],[733,1,0,0.01437],[926,1,0,0.38526],[927,1,0,0.08025],[928,0,1,0.64824],[929,1,0,0.36991],[930,0,1,0.81409],[931,0,1,0.6635],[932,0,1,0.84042],[933,0,1,0.67555],[934,0,1,0.69556],[936,1,0,0.44476],[937,1,0,0.18998],[938,1,0,0.00327],[939,1,0,0.03857],[969,1,0,0.17278],[971,1,0,0.27321],[973,1,0,0.30686],[1067,0,1,0.81136],[1068,0,1,0.92129],[1069,0,1,0.86346],[1070,0,1,0.93045],[1071,0,1,0.77508],[1072,0,1,0.81652],[1104,0,1,0.72222],[1105,0,1,0.66861],[1106,0,1,0.77234],[1107,0,1,0.8726],[1108,0,1,0.63421],[1109,0,1,0.83912],[1110,0,1,0.93419],[1111,0,1,0.9337],[1112,0,1,0.81445],[4260,0,1,0.48149],[4261,0,1,0.5642],[4262,0,1,0.59496],[4263,0,1,0.59871],[4264,0,1,0.58035],[4265,0,1,0.5218],[4266,1,0,0.277],[4314,1,0,0.23219],[4315,1,0,0.24783],[4316,1,0,0.28522],[4317,1,0,0.15759],[4325,1,0,0.08807],[4329,1,0,0.17332],[4346,1,0,0.16127],[4347,1,0,0.18228],[4348,1,0,0.38117],[4349,1,0,0.39889],[4350,1,0,0.40769],[4351,1,0,0.38398],[4352,1,0,0.22715],[4353,1,0,0.11898],[4402,1,0,0.05848],[4403,1,0,0.04197],[4445,1,0,0.047],[4446,1,0,0.01279],[4457,1,0,0.13532],[4458,1,0,0.18938],[4491,1,0,0.20026],[4492,1,0,0.01758],[4498,0,1,0.49626],[4499,0,1,0.49936],[4500,1,0,0.37942],[4585,0,1,0.41246],[4588,1,0,0.24716],[4589,1,0,0.31803],[4591,1,0,0.09629]],"103":[[5953,1,0,0.02716],[5961,1,0,0.01342],[5963,1,0,0.00737],[5964,1,0,0.008],[5965,1,0,0.02972],[5966,1,0,0.01288],[5967,1,0,0.06282],[5969,1,0,0.08115],[5970,1,0,0.11244],[5972,2,0,0.01098],[6025,1,0,0.21294],[6026,1,0,0.12801],[6027,1,0,0.01844],[6028,1,0,0.0946],[6029,1,0,0.08134],[6030,1,0,0.01437],[6223,1,0,0.38526],[6224,1,0,0.08025],[6225,0,1,0.64824],[6226,1,0,0.36991],[6227,0,1,0.81409],[6228,0,1,0.6635],[6229,0,1,0.84042],[6230,0,1,0.67555],[6231,0,1,0.69556],[6233,1,0,0.44476],[6234,1,0,0.18998],[6235,1,0,0.00327],[6236,1,0,0.03857],[6266,1,0,0.17278],[6268,1,0,0.27321],[6270,1,0,0.30686],[6364,0,1,0.81136],[6365,0,1,0.92129],[6366,0,1,0.86346],[6367,0,1,0.93045],[6368,0,1,0.77508],[6369,0,1,0.81652],[6401,0,1,0.72222],[6402,0,1,0.66861],[6403,0,1,0.77234],[6404,0,1,0.8726],[6405,0,1,0.63421],[6406,0,1,0.83912],[6407,0,1,0.93419],[6408,0,1,0.9337],[6409,0,1,0.81445],[9561,0,1,0.48149],[9562,0,1,0.5642],[9563,0,1,0.59496],[9564,0,1,0.59871],[9565,0,1,0.58035],[9566,0,1,0.5218],[9567,1,0,0.277],[9615,1,0,0.23219],[9616,1,0,0.24783],[9617,1,0,0.28522],[9618,1,0,0.15759],[9626,1,0,0.08807],[9630,1,0,0.17332],[9647,1,0,0.16127],[9648,1,0,0.18228],[9649,1,0,0.38117],[9650,1,0,0.39889],[9651,1,0,0.40769],[9652,1,0,0.38398],[9653,1,0,0.22715],[9654,1,0,0.11898],[9703,1,0,0.05848],[9704,1,0,0.04197],[9746,1,0,0.047],[9747,1,0,0.01279],[9758,1,0,0.13532],[9759,1,0,0.18938],[9792,1,0,0.20026],[9793,1,0,0.01758],[9799,0,1,0.49626],[9800,0,1,0.49936],[9801,1,0,0.37942],[9886,0,1,0.41246],[9889,1,0,0.24716],[9890,1,0,0.31803],[9892,1,0,0.09629]]}};
