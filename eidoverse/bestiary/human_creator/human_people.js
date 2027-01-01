import { randomTeeth } from './human_teeth.js';
import { BUILDS, buildNamed, mixOf } from './human_mix.js';

function rng(seed) {
    let s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x85ebca6b) | 0;
    return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function draw(r, table, have = null) {
    const rows = Object.entries(table).filter(([k, w]) => w > 0 && (!have || have.has(k)));
    const sum = rows.reduce((a, [, w]) => a + w, 0);
    let x = r() * sum;
    for (const [k, w] of rows) { x -= w; if (x < 0) return k; }
    return rows.length ? rows[rows.length - 1][0] : null;
}
const normal = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(6.283185307 * r());
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export { BUILDS };
export const TONES = ['very_fair', 'fair', 'light', 'light_medium', 'medium', 'tan', 'brown', 'deep_brown', 'deep', 'very_deep'];
const TONE_SHARE = { very_fair: 6, fair: 11, light: 15, light_medium: 15, medium: 13, tan: 11, brown: 10, deep_brown: 8, deep: 7, very_deep: 4 };
const AGES = [[18, 30, 30], [30, 45, 28], [45, 60, 22], [60, 75, 13], [75, 88, 7]];

const KIND = (t) => (t >= 7 ? { coily: 80, curly: 15, straight: 5 } : t === 6 ? { coily: 40, curly: 25, straight: 35 }
    : t >= 4 ? { coily: 8, curly: 17, straight: 75 } : { curly: 12, straight: 88 });

const STYLES = {
    F: {
        straight: (a) => (a < 40 ? { long: 18, wavy: 15, shoulder: 12, wavy_shoulder: 9, bob: 10, wavy_bob: 7, pixie: 7, ponytail: 12, bun: 5, braid: 5, crop: 2, buzz: 1 }
            : a < 62 ? { long: 9, wavy: 8, shoulder: 15, wavy_shoulder: 12, bob: 14, wavy_bob: 11, pixie: 15, ponytail: 7, bun: 7, braid: 2, crop: 3 } : { long: 4, shoulder: 12, wavy_shoulder: 11, bob: 17, wavy_bob: 15, pixie: 25, bun: 8, crop: 7 }),
        curly: (a) => (a < 60 ? { ringlets: 74, box_braids: 16, wavy_shoulder: 10 } : { ringlets: 88, wavy_shoulder: 12 }),
        coily: (a) => (a < 60 ? { afro: 38, box_braids: 22, locs: 11, cornrows: 9, ringlets: 15, buzz: 5 } : { afro: 64, locs: 12, box_braids: 8, cornrows: 3, ringlets: 7, buzz: 6 }),
    },
    M: {
        straight: (a) => (a < 35 ? { crop: 24, fade: 22, swept: 20, buzz: 18, bun: 4, shoulder: 2, wavy_shoulder: 3, long: 1, wavy: 1, ponytail: 1, none: 4 } : a < 55 ? { crop: 31, fade: 10, swept: 17, buzz: 18, receded: 14, shoulder: 2, ponytail: 1, none: 12 }
            : { crop: 28, swept: 16, buzz: 10, receded: 32, none: 20 }),
        curly: (a) => (a < 50 ? { crop: 48, buzz: 32, ringlets: 12, none: 8 } : { crop: 40, buzz: 25, receded: 20, none: 20 }),
        coily: (a) => (a < 50 ? { afro: 24, buzz: 36, cornrows: 14, locs: 12, box_braids: 5, none: 9 } : { afro: 19, buzz: 43, locs: 9, cornrows: 2, none: 27 }),
    },
};

const HAIR = (t) => (t <= 2 ? { blonde: 13, darkblonde: 22, lightbrown: 21, brown: 22, darkbrown: 13, red: 4, auburn: 5 }
    : t === 3 ? { darkblonde: 5, lightbrown: 10, brown: 30, darkbrown: 38, black: 13, auburn: 4 }
        : t <= 5 ? { brown: 6, darkbrown: 44, black: 50 } : { darkbrown: 8, black: 92 });
const EYES = (t) => (t <= 2 ? { blue: 26, blue_grey: 14, grey: 6, green: 12, hazel: 16, amber: 2, brown: 20, dark_brown: 4 }
    : t === 3 ? { blue: 5, green: 7, hazel: 20, amber: 3, brown: 46, dark_brown: 19 } : t <= 5 ? { hazel: 7, amber: 2, brown: 52, dark_brown: 39 } : { brown: 20, dark_brown: 80 });
const UNDER = (t) => (t <= 1 ? { cool: 40, neutral: 40, warm: 20 } : t <= 5 ? { cool: 12, neutral: 38, warm: 30, olive: 20 } : { cool: 15, neutral: 45, warm: 40 });
const BEARD = (a) => (a < 24 ? { none: 35, shaved: 40, stubble: 15, short: 6, moustache: 2, goatee: 2 } : a < 50 ? { shaved: 40, stubble: 23, short: 24, goatee: 7, moustache: 6 }
    : { shaved: 52, stubble: 12, short: 22, goatee: 5, moustache: 9 });

const WAYS = { all: 40, soft: 36, one: 24 };
function drawMix(sex, r) {
    const two = (x) => Math.round(100 * clamp(x, 0, 1)) / 100, n = (m, sd) => two(m + sd * clamp(normal(r), -2, 2)), way = draw(r, WAYS), her = sex === 'F', m = {};
    if (way === 'all') {
        const a = 0.46 + 0.13 * clamp(normal(r), -1.6, 1.6), b = a + 0.12 * clamp(normal(r), -1.6, 1.6);
        Object.assign(m, { face: two(a), jaw: n(a, 0.2), brow: n(a, 0.2), eyes: n(a, 0.18), nose: n(a, 0.2), lips: n(a, 0.2), cheeks: n(a, 0.18), body: two(b), shoulders: n(b, 0.2), hips: n(b, 0.2), waist: n(b, 0.15), neck: n(b, 0.18), hands: n(b, 0.2) });
    } else if (way === 'soft') {
        Object.assign(m, her ? { face: n(0.16, 0.07), jaw: n(0.32, 0.14), cheeks: n(0.42, 0.14), brow: n(0.16, 0.1), nose: n(0.14, 0.1), body: n(0.2, 0.08), shoulders: n(0.32, 0.14), hips: n(0.42, 0.16), waist: n(0.36, 0.15), limbs: n(0.42, 0.14), neck: n(0.5, 0.16), hands: n(0.12, 0.08) }
            : { face: n(0.14, 0.07), jaw: n(0.2, 0.12), cheeks: n(0.5, 0.14), brow: n(0.14, 0.1), lips: n(0.25, 0.14), body: n(0.16, 0.08), shoulders: n(0.18, 0.1), hips: n(0.46, 0.16), waist: n(0.24, 0.12), limbs: n(0.36, 0.14), neck: n(0.22, 0.12), hands: n(0.08, 0.06) });
    } else {
        const f = r() < 0.5;
        Object.assign(m, { face: n(f ? 0.62 : 0.14, 0.14), body: n(f ? 0.14 : 0.62, 0.14) }); m[['jaw', 'brow', 'nose', 'lips', 'shoulders', 'hips'][Math.floor(6 * r())]] = n(0.78, 0.12);
    }

    m.chest = her ? (r() < 0.56 ? n(0.94, 0.05) : n(0.3, 0.2)) : (r() < 0.62 ? n(0.5, 0.18) : n(0.08, 0.06));
    return m;
}

function styleOf(person, m, r, { tone, kind, age, have }) {
    const her = person.sex === 'F', o = her ? 'M' : 'F', t = mixOf(m) || { face: 0, body: 0, neck: 0, jaw: 0, brow: 0 }, mid = (t.face + t.brow) / 2, look = her ? 1 - mid : mid;
    if (r() < 0.5) { const T = STYLES[o][kind](age), s = draw(r, T, have) || 'none', c = person.naturalHair || person.hair?.colour; if (s === 'none') { person.hair = 'none'; person.naturalHair = c; } else { person.hair = { style: s, colour: c }; delete person.naturalHair; } }
    const n2 = (a, b, sd, lo, hi) => Math.round(100 * clamp(a + (b - a) * look + sd * clamp(normal(r), -2, 2), lo, hi)) / 100;
    person.brows = { shape: draw(r, { soft_arch: 30, straight: 24, rounded: 14, upswept: 10, low_heavy: 14 * (1 - look), high_arch: 12 * look, fine_high: 8 * look }), thickness: n2(0.82, 0.72, 0.11, 0.55, 1.15), density: n2(0.94, 0.88, 0.14, 0.55, 1.3),
        height: n2(-0.4, 1.1, 0.6, -1.8, 2.6), arch: n2(0.9, 1.08, 0.16, 0.55, 1.5) };
    delete person.lips; delete person.makeup; delete person.lashes;
    const lips = draw(r, { natural: her ? 78 : 80, nude: 7, rose: 7, berry: 3, red: 3, coral: 2 }), makeup = draw(r, age < 65 ? { none: lips === 'natural' ? 80 : 40, natural: 11, everyday: 9, evening: 5, gold: 2 } : { none: 90, natural: 8 });
    if (lips !== 'natural') person.lips = lips;
    if (makeup !== 'none') { person.makeup = makeup; if (makeup !== 'natural') person.lashes = { colour: 'mascara' }; }

    const grown = her ? (t.neck > 0.36 && r() < 0.62) : r() < 0.5;
    if (her) { if (grown) person.beard = { style: draw(r, { stubble: 32, short: 26, moustache: 13, goatee: 15, shaved: 14 }), density: Math.round(100 * (0.5 + 0.55 * r())) / 100, patches: Math.round(100 * (0.15 + 0.55 * r())) / 100 }; else delete person.beard; }
    else person.beard = grown ? draw(r, { shaved: 44, stubble: 24, short: 16, moustache: 9, goatee: 7 }) : 'none';
    if (/^(short|moustache|goatee)$/.test(person.beard?.style ?? person.beard ?? '') && person.lips && person.lips !== 'nude' && r() < 0.85) delete person.lips;
    person.brows.arch = Math.min(1.25, person.brows.arch);
    person.skin.oil = Math.round(100 * clamp((her ? 0.5 + 0.22 * (grown ? 1 : 0.3) : 0.5 - 0.2 * t.cheeks) + 0.06 * normal(r), 0.15, 0.85)) / 100;
    person.skin.pores = Math.round(100 * clamp((her ? 0.95 + 0.2 * (grown ? 1 : 0.2) : 1.05 - 0.4 * t.cheeks) + 0.08 * normal(r), 0.6, 1.4)) / 100;
    void tone;
}

export function randomPerson(seed = 1, given = {}) {
    const r = rng(seed), have = given.have ? new Set([...given.have, 'none']) : null;
    const sex = given.sex || (r() < 0.5 ? 'F' : 'M');
    let age = given.age;
    if (age == null) {
        const [a, b] = AGES[Number(draw(r, Object.fromEntries(AGES.map((x, i) => [i, x[2]]))))];
        age = Math.round(a + (b - a) * r());
    }

    const skin = String((given.skin && typeof given.skin === 'object' ? given.skin.tone : given.skin) ?? '').trim().split(/\s+/)[0], tone = given.tone || (TONES.includes(skin) ? skin : draw(r, TONE_SHARE)), t = TONES.indexOf(tone);
    if (t < 0) throw new Error(`[Bestiary] randomPerson: tone '${tone}' (have: ${TONES.join(', ')})`);
    const kind = draw(r, KIND(t));
    const style = draw(r, STYLES[sex][kind](age), have) || 'none';
    const colour = draw(r, HAIR(t));
    const eyes = draw(r, EYES(t)), undertone = draw(r, UNDER(t));

    const height_cm = Math.round((sex === 'F' ? 163.5 : 176.5) - 0.06 * Math.max(0, age - 40) + clamp(normal(r), -2.4, 2.4) * (sex === 'F' ? 6.3 : 6.9));
    const bmi = Math.round(10 * clamp((age < 30 ? 22.8 : age < 60 ? 25.4 : 25.0) * Math.exp(0.145 * clamp(normal(r), -2, 2.6)), 17.8, 40)) / 10;
    const muscle = Math.round(100 * clamp(0.5 + 0.17 * normal(r) - 0.004 * Math.max(0, age - 45), 0.1, 0.95)) / 100;
    const person = { sex, age, seed: seed | 0, face: { seed: 1 + Math.floor(r() * 9998) }, skin: { tone, undertone }, eyes,
        hair: style === 'none' ? 'none' : { style, colour }, body: { height_cm, bmi, muscle } };
    if (style === 'none') person.naturalHair = colour;

    person.body.seed = 1 + (Math.imul((seed | 0) + 7, 0x9E3779B1) >>> 0) % 99991;

    person.face.uneven = { seed: person.face.seed };

    if (age <= 70) person.flexibility = { raise: 5 + ((Math.imul((seed | 0) + 41, 0x9E3779B1) >>> 9) % 91) };

    const cut = person.hair?.style; if (sex === 'F' && (cut === 'bob' || cut === 'long') && (!have || have.has(`${cut}_bangs`)) && (Math.imul((seed | 0) + 23, 0x85EBCA77) >>> 8) % 1000 < (cut === 'bob' ? 280 : 180) * (age < 45 ? 1 : 0.5)) person.hair.style = `${cut}_bangs`;

    const f = rng((seed | 0) * 17 + 40503), dark = /^(black|darkbrown)$/.test(colour) && /brown$/.test(eyes), part = (lo, hi) => Math.round(100 * (lo + (hi - lo) * f())) / 100;
    person.face.ancestry = kind === 'coily' || t >= 8 ? { black: part(0.7, 1), white: part(0, 0.25), east_asian: part(0, 0.08) }
        : t >= 6 ? (kind === 'curly' ? { black: part(0.35, 0.75), white: part(0.2, 0.6), east_asian: part(0, 0.15) } : { white: part(0.35, 0.65), black: part(0.1, 0.4), east_asian: part(0.15, 0.45) })
            : dark && kind === 'straight' && t >= 1 && f() < 0.4 ? { east_asian: part(0.75, 1), white: part(0, 0.2), black: 0 }
                : t >= 3 && dark ? { white: part(0.6, 1), black: part(0, kind === 'curly' ? 0.4 : 0.25), east_asian: part(0, 0.3) }
                    : { white: 1, black: part(0, 0.06), east_asian: part(0, 0.08) };

    person.face.sliders = { corner_drop: Math.round(100 * clamp((sex === 'F' ? 0.3 : 0.8) + 0.015 * Math.max(0, age - 30) + 0.9 * normal(f), -1.4, 3)) / 100 };

    if (colour === 'red' && t <= 2 && r() < 0.7) person.skin.freckles = 0.2;
    const beard = draw(r, BEARD(age));
    if (sex === 'M') person.beard = beard;

    const q = rng((seed | 0) ^ 0x3C6EF372), n2 = (m, sd, lo, hi) => Math.round(100 * clamp(m + sd * normal(q), lo, hi)) / 100;
    person.brows = sex === 'F'
        ? { shape: draw(q, { soft_arch: 30, high_arch: 20, rounded: 16, fine_high: 16, straight: 10, upswept: 8 }), thickness: n2(0.74, 0.10, 0.56, 1.0), density: n2(0.88, 0.13, 0.55, 1.2), height: n2(1.1, 0.7, -0.4, 2.6), arch: n2(1.08, 0.16, 0.7, 1.5) }
        : { shape: draw(q, { soft_arch: 36, straight: 30, low_heavy: 20, rounded: 8, upswept: 6 }), thickness: n2(0.80, 0.12, 0.58, 1.15), density: n2(0.92, 0.16, 0.55, 1.35), height: n2(-0.4, 0.6, -1.8, 0.8), arch: n2(0.9, 0.15, 0.55, 1.25) };
    if (sex === 'F') {
        const lips = draw(q, age < 65 ? { natural: 60, nude: 14, rose: 15, coral: 4, red: 3, berry: 4 } : { natural: 74, nude: 8, rose: 13, coral: 3, red: 2 });
        if (lips !== 'natural') person.lips = lips;

        const e = rng(seed * 31 + 977), bare = lips === 'natural' ? 80 : 45;
        const makeup = draw(e, age < 65 ? { none: bare, natural: 16, everyday: 16, evening: 5, gold: 3 } : { none: bare + 25, natural: 14, everyday: 5 });
        if (makeup !== 'none') { person.makeup = makeup; if (makeup !== 'natural') person.lashes = { colour: 'mascara' }; }
    }

    person.face.teeth = randomTeeth(seed, age);

    const x = rng((seed | 0) * 101 + 7919), some = x() < (given.mixed ?? 0.08), named = given.build != null ? buildNamed(given.build, sex) : null;
    if (named || given.mix != null || some) {
        const m = named ? named.mix : given.mix != null ? given.mix : drawMix(sex, x);
        if (mixOf(m)) {
            person.mix = m;
            person.body.height_cm = Math.round(person.body.height_cm + (sex === 'F' ? 1 : -1) * 13 * (named ? 0.25 : 0.55 * x()));
            if (named) Object.assign(person.body, named.body);
            styleOf(person, m, x, { tone, kind, age, have });
        }
    }
    if (given.body?.weight_kg != null && given.body.bmi == null) delete person.body.bmi;
    for (const k of Object.keys(given)) {
        if (['sex', 'age', 'tone', 'have', 'mixed', 'build', 'mix'].includes(k)) continue;
        if (given[k] !== undefined) person[k] = given[k] && typeof given[k] === 'object' && typeof person[k] === 'object' ? { ...person[k], ...given[k] } : given[k];
    }
    return person;
}
