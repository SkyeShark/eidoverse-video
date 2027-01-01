const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const ARM_LIMITS = {
  version: 1,
  soft_deg: 8,
  shoulder: {
    flexion: { act: [[25, 165.5, 167.4], [35, 164.7, 164.9], [45, 160.5, 163.6], [55, 157.5, 161.4], [65, 149.1, 153.9], [75, 142.7, 144.2], [85, 130.0, 133.7]],
      pas: 6, sd: 13, src: 'active: Gill 2020 table 1 (standing, both shoulders\' mean, ten-year means of its five-year groups); passive: the CDC study reads 172 | 169 at 20-44, 6 over Gill' },
    abduction: { act: [[25, 156.3, 156.2], [35, 156.8, 155.5], [45, 151.8, 153.4], [55, 149.2, 152.0], [65, 140.1, 141.1], [75, 131.5, 135.7], [85, 118.6, 123.6]],
      pas: 15, sd: 15, src: 'active: Gill 2020 table 2; passive: AAOS / 38 CFR 180, NASA 5th-95th 173-193 (set 15 over the active)' },
    extension: { act: { F: 58, M: 58 }, pas: 8, sd: 8, src: 'NASA 5th-95th 34-88 | 40-83 (middle 61); AAOS 60, DSHS 50; passive: Moromizato 2016 67.6 | 65.7' },
    across: { act: { F: 137, M: 131 }, pas: 0, sd: 9, src: 'Moromizato 2016 horizontal flexion 137.1 | 130.7 (the arm level, from out to the side); AAOS 135' },
    behind: { act: { F: 58, M: 54 }, pas: 0, sd: 8.5, src: 'Moromizato 2016 horizontal extension 58.3 | 54.3; AAOS 45' },
    adduction_low: { act: { F: 30, M: 30 }, pas: 10, sd: 6, src: 'DSHS chart 30 (the arm low, across the front)' },
    turn_out_side: { act: [[25, 71.7, 62.1], [35, 62.5, 57.4], [45, 56.5, 53.9], [55, 56.2, 54.2], [65, 54.9, 50.9], [75, 49.8, 49.5], [85, 50.3, 50.5]],
      pas: 18, sd: 16, src: 'active: Gill 2020 table 3 (the arm at the side); passive: AAOS 90 is at 90 abduction; set 18 over' },
    turn_out_90: { act: { F: 94.5, M: 91.5 }, pas: 0, sd: 9, src: 'Moromizato 2016; AAOS, 38 CFR 90' },
    turn_in_90: { act: { F: 67.4, M: 58.4 }, pas: 10, sd: 11, src: 'Moromizato 2016; AAOS 70; 38 CFR 90' },
    turn_in_side: { act: { F: 72, M: 68 }, pas: 8, sd: 10, src: 'set: the forearm meets the trunk (no source on disk)' },
    turn_in_behind: { act: { F: 100, M: 95 }, pas: 8, sd: 10, src: 'set: the hand on the small of the back (no source on disk)' },
    turn_overhead: { act: { F: 62, M: 58 }, pas: 8, sd: 10, src: 'set: the turn left at 170 of raise, out and in (no source on disk)' },

    collar_up: { act: { F: 40, M: 40 }, pas: 5, sd: 6, src: 'Kapandji (memory): the collarbone up 45, down 10 from a standing shoulder' },
    collar_down: { act: { F: 30, M: 30 }, pas: 0, sd: 3, src: 'Kapandji\'s 10 under a standing shoulder, which the kit\'s clips key 12-22 under the T rest (set: 30 under the T rest)' },
    collar_fore: { act: { F: 35, M: 35 }, pas: 20, sd: 5, src: 'Kapandji (memory): 15-30 each way (set 35: the kit\'s seated clips key 34; a climb 55)' },
  },
  elbow: {
    flexion: { act: { F: 144.5, M: 141.0 }, pas: [[5, 152.9, 151.4], [14, 149.7, 148.3], [32, 150.0, 144.6], [57, 148.3, 143.5]], sd: 5.5,
      src: 'active: Moromizato 2016 (young adults); passive: the CDC study by age group (SD 6.3; 120-166); the active follows the passive\'s age curve' },
    past_straight: { act: { F: 4, M: 1 }, pas: [[5, 6.8, 2.2], [14, 6.4, 5.3], [32, 4.7, 0.8], [57, 3.6, 0.0]], sd: 4.7,
      src: 'passive: the CDC study (hyperextension mean 3.9, SD 4.7, 0-22); active: Moromizato 2016 5.6 | 3.2, held under the passive' },
    off_hinge: { act: { F: 6, M: 6 }, pas: 0, sd: 0, src: 'set: a tolerance, not a range: the elbow is a hinge' },

    arm_mass: { gain: 0.5, ref: { F: 121.76, M: 118.45 }, src: 'the CDC study: flexion ends "when the muscle bulk of the anterior forearm contacts the muscle bulk of the anterior upper arm"; gain fitted to Moromizato 2016 (-0.26 a percent of body fat)' },
  },
  forearm: {
    pronation: { act: 0.95, pas: [[5, 84.6, 79.6], [14, 81.2, 79.8], [32, 82.0, 76.9], [57, 80.8, 77.7]], sd: 6.9, src: 'passive: the CDC study; no active source on disk: set at 0.95 of the passive' },
    supination: { act: 0.95, pas: [[5, 93.7, 86.4], [14, 90.0, 87.8], [32, 90.6, 85.0], [57, 87.2, 82.4]], sd: 8.2, src: 'as pronation' },
  },
  wrist: {
    to_palm: { act: { F: 83, M: 78 }, pas: { F: 89.6, M: 87.0 }, sd: 9.5, src: 'active: NASA 5th-95th 68-98 | 62-95 (their middle); passive: Moromizato 2016; AAOS 80' },
    to_back: { act: { F: 58.5, M: 59 }, pas: { F: 83.7, M: 79.0 }, sd: 10.5, src: 'active: NASA 5th-95th 42-75 | 40-78; passive: Moromizato 2016 (a hand pressed on a table); AAOS 70' },
    to_thumb: { act: { F: 26, M: 27 }, pas: 5, sd: 6, src: 'NASA 5th-95th 16-36 | 17-37; AAOS 20' },
    to_little: { act: { F: 32, M: 33 }, pas: 5, sd: 7.5, src: 'NASA 5th-95th 22-43 | 19-48; AAOS 30; 38 CFR 45' },
  },
  fingers: {

    knuckle: { act: [85, 90, 92, 95], pas: 10, sd: 13, src: '38 CFR 4.71a: 90; pooled flexion (Saf Health Work 2015) 80 / 85 / 87 / 86; Moromizato 2016 little finger pushed 105' },
    knuckle_back: { act: [20, 20, 20, 22], pas: 25, sd: 8, src: 'Korean guideline: up to 20 normal; AAOS 45 pushed (memory); Moromizato 2016 little finger pushed back 72' },
    middle_joint: { act: [105, 107, 107, 104], pas: 5, sd: 5, src: '38 CFR 4.71a: 100; pooled 104-107' },
    middle_back: { act: [3, 3, 3, 3], pas: 5, sd: 3, src: '38 CFR 4.71a: 0 = straight; a few degrees past in a pushed finger (set)' },
    end_joint: { act: [72, 74, 72, 72], pas: 8, sd: 10, src: '38 CFR 4.71a: 70 or 80; pooled 66-70' },
    end_back: { act: [12, 12, 12, 12], pas: 8, sd: 5, src: 'AAOS 10 (memory); a pushed fingertip bends back 20' },
    spread_out: { act: [30, 12, 18, 35], pas: 5, sd: 6, src: 'Kapandji (memory): about 30 at the index; nothing on disk: set so the kit\'s own spread hand is inside' },
    spread_in: { act: [9, 12, 9, 9], pas: 3, sd: 3, src: 'set: a finger crosses its neighbour a little (and bent fingers converge)' },
    spread_bent: { at: [30, 85], keep: 0.3, src: 'the knuckle\'s side ligaments are slack straight and taut bent (Wikipedia, Metacarpophalangeal joint): the spread closes between 30 and 85 of flexion to 0.3 of itself (set; the kit\'s clips key 8-17 on a bent little finger)' },

    seat: { lines: [3, 0, -2, -2], src: 'set from the kit\'s own clips and our skin\'s touching lines; a hand at ease in photographs: neighbours a few degrees apart and even' },
    off_hinge: { act: [30, 30, 30, 30], src: 'set: a tolerance, not a range: the two finger joints are hinges, and the kit\'s retargeted clips carry 5-16 beside the hinge (not seen on a finger)' },
  },
  thumb: {

    open_radial: { act: { F: 62.9, M: 62.9 }, pas: 0, sd: 4.3, src: 'Barakat, Field, Taylor 2013 (Hand 8: 100 people aged 18-37, 62 women; the hand surgeons\' federation\'s method): radial abduction 62.9 (SD 4.3; 53-71). Holzbauer et al. 2021 (J Plast Surg Hand Surg 55: 29 healthy hands, ACTIVE): 71 by the thumb\'s line against the index, about 50 by goniometry between the two metacarpals. The Korean guideline: 0-50 between the two metacarpals. No source for a pushed thumb: the passive range is the active one' },
    open_palmar: { act: { F: 61.2, M: 61.2 }, pas: 0, sd: 4.4, src: 'Barakat 2013: palmar abduction (their "anteposition") 61.2 (SD 4.4; 50-71); AAOS 70 (memory)' },
    behind: { act: { F: 19, M: 19 }, pas: 0, sd: 2.5, src: 'Barakat 2013: retroposition 31 (SD 4; 25-38), which its abstract gives in MILLIMETRES and its text in degrees: read as the thumb\'s tip lifted 31 mm off the table a flat hand lies on, by a thumb 95 mm long: 19 degrees behind the palm\'s plane (as degrees it would be 31)' },
    across: { act: { F: 45, M: 45 }, pas: 0, sd: 0, src: 'set from the geometry of opposition (no angle is measured for it: the clinics grade it by where the thumb\'s tip reaches: Kapandji\'s grades, 9-10 in all of Barakat\'s 100): with the tip on the palm\'s far crease under the little finger the metacarpal\'s line, seen square to the palm, lies about 35 across the index\'s metacarpal (the kit\'s own opposition 34): held at 45. Proven beside photographs of opposition' },

    over_palm: { act: { F: 12, M: 12 }, pas: 0, sd: 0, src: 'the base bodies\' own skin (arms/scripts/h31_thumb_root.py, 12-09): 8 degrees to its own side of the index\'s metacarpal the thumb\'s line clears the palm\'s edge at 12 in front of the palm\'s plane (the man\'s at 9)' },
    over_palm_index: { act: { F: 28, M: 30 }, pas: 0, sd: 0, src: 'the same measure: along the index\'s metacarpal (0 across) the thumb\'s phalanges stand 12 mm inside the palm\'s skin at 12 in front and clear it at 28-30 (the man\'s 30)' },
    over_palm_across: { act: { F: 34, M: 38 }, pas: 0, sd: 0, src: 'the same measure: 20 to 45 across, clear at 32-34 (the man\'s 36-38): his thumb is the thicker. A hand\'s own measure of the same thing: none on disk (the clinics grade opposition by where the tip reaches: Kapandji\'s grades)' },
    turn: { act: { F: 45, M: 45 }, pas: 5, sd: 4, src: 'Cooney 1981 (Wikipedia, Carpometacarpal joint): 17 of rotation in the joint itself; the rig\'s one joint also carries what the retargeted clips turn there (up to 40): set 45 each way' },
    knuckle: { act: { F: 60, M: 60 }, pas: 8, sd: 5.5, src: 'Barakat 2013: 60 (SD 5.5; 43-70); the pooled six studies 61 (14); DSHS 60; AAOS 50' },
    knuckle_back: { act: { F: 8, M: 8 }, pas: 20, sd: 4.4, src: 'Barakat 2013: 8.1 (SD 4.4; 0-15) by the thumb\'s own muscles; the Korean guideline\'s 40 is a pushed thumb' },
    end_joint: { act: { F: 80, M: 80 }, pas: 8, sd: 6, src: 'DSHS, AAOS 80; the pooled six studies 81; BARAKAT 2013 SAYS MORE: 88 (SD 2.3; 80-90): the passive range reaches it' },
    end_back: { act: { F: 12, M: 12 }, pas: 13, sd: 9.2, src: 'Barakat 2013: 12 (SD 9.2; 0-45: the most variable joint of the hand; a "hitchhiker\'s thumb" is its top end); AAOS 20 (memory) and the Burn Model System table\'s 30 are pushed. (Step A held it at 28 | 25 from those tables: too far for a thumb moving itself)' },
    off_hinge: { act: { F: 0, M: 0 }, src: 'NOT A NUMBER OF THE TABLE: the thumb\'s two joints bend about one axis in the kit\'s hand shapes and about another in its retargeted clips (up to 80 degrees about it): what is beside the kit\'s hinge is held to the SAME range as the bend, whichever way it is written' },
  },
  couple: {
    raise_with_elbow: { take: 0.25, hold: { act: 0.5, pas: 0 }, steps: [[0, 0], [0.333, 0.52], [0.667, 0.77], [1, 1]],
      src: 'NASA Exhibit 14.3.3.2.2: shoulder flexion 191 falls 25 / 36 / 47 with the elbow bent a third / two thirds / fully. MEASURED LYING ON A TABLE: held at half for the active range, not for the passive (the triceps\' long head is the real stop; a pushed arm reaches both)' },
    elbow_with_raise: { hold: { act: 0, pas: 0 }, src: 'NASA: elbow flexion falls 69 with the shoulder fully flexed. NOT HELD: measured lying, the table stops the forearm; standing, a hand reaches the upper back' },
    wrist_with_fist: { take: 25, hold: { act: 1, pas: 0.5 }, src: 'set (memory, no source on disk): a clenched fist takes 20-30 from the wrist\'s bend to the palm (the fingers\' long extensors are spent)' },

    fingers: { pairs: [['ring', 'middle', 110], ['ring', 'little', 95], ['little', 'ring', 150], ['middle', 'ring', 140]], share: 0.75,
      src: 'set: no public table found. The ring finger has no extensor of its own and shares its deep flexor with the little and the middle; the index is free. Set so that one finger curled alone takes its neighbours a third to a half of the way and the common signs (a point, the middle finger alone, the horns) stay possible' },
  },
};

function byAge(list, age, col) {
  if (age == null || !(age === age)) age = 32;
  if (age <= list[0][0]) return list[0][col];
  for (let i = 1; i < list.length; i++) {
    if (age <= list[i][0]) {
      const t = (age - list[i - 1][0]) / (list[i][0] - list[i - 1][0]);
      return list[i - 1][col] + t * (list[i][col] - list[i - 1][col]);
    }
  }
  return list[list.length - 1][col];
}

function zOf(p) {
  p = clamp(p, 0.05, 0.95);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q
    / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function rowOf(row, sex, age, z, k, over) {
  const col = sex === 'M' ? 2 : 1;
  const one = (v) => (Array.isArray(v) ? (Array.isArray(v[0]) ? byAge(v, age, col) : v[k || 0]) : (typeof v === 'object' ? v[sex === 'M' ? 'M' : 'F'] : v));
  let pas, act;
  if (typeof row.act === 'number' && row.act <= 1 && Array.isArray(row.pas)) { pas = one(row.pas); act = pas * row.act; }
  else {
    act = one(row.act);
    pas = row.pas == null ? act : (typeof row.pas === 'number' ? act + row.pas : one(row.pas));
    if (Array.isArray(row.pas) && Array.isArray(row.pas[0]) && !Array.isArray(row.act)) {

      act = act * pas / byAge(row.pas, 32, col);
    }
  }
  const d = z * (row.sd || 0);
  act += d; pas += d;
  if (over != null && over === over) { pas += over - act; act = over; }
  return [act, Math.max(act, pas)];
}

export function resolveArmLimits(person = {}, table = ARM_LIMITS) {
  const sex = /^m/i.test(person.sex || '') ? 'M' : 'F';
  const age = person.age == null ? null : +person.age;
  const fx = person.flexibility;
  const pct = fx == null ? 50 : (typeof fx === 'number' ? fx : (fx.percentile ?? 50));
  const z = zOf(clamp(pct, 5, 95) / 100);
  const ov = (fx && typeof fx === 'object') ? fx : {};
  const out = { act: {}, pas: {} };
  const zUp = Number.isFinite(ov.raise) ? zOf(clamp(ov.raise, 5, 95) / 100) : z;
  const put = (name, row, k) => {
    const [a, p] = rowOf(row, sex, age, name === 'shoulder_flexion' || name === 'shoulder_abduction' ? zUp : z, k, ov[name]);
    out.act[name] = a; out.pas[name] = p;
  };
  for (const [k, row] of Object.entries(table.shoulder)) put('shoulder_' + k, row);

  const top = fx == null ? 176 : 172;
  for (const T of [out.act, out.pas]) { T.shoulder_flexion = Math.min(T.shoulder_flexion, top); T.shoulder_abduction = Math.min(T.shoulder_abduction, top); }
  put('elbow_flexion', table.elbow.flexion); put('elbow_past_straight', table.elbow.past_straight); put('elbow_off_hinge', table.elbow.off_hinge);
  put('forearm_pronation', table.forearm.pronation); put('forearm_supination', table.forearm.supination);
  for (const [k, row] of Object.entries(table.wrist)) put('wrist_' + k, row);
  const F4 = ['index', 'middle', 'ring', 'little'];
  for (const [k, row] of Object.entries(table.fingers)) {
    if (!row.act) continue;
    for (let i = 0; i < 4; i++) put(`${F4[i]}_${k}`, row, i);
  }
  for (const [k, row] of Object.entries(table.thumb)) put('thumb_' + k, row);

  const am = table.elbow.arm_mass, ref = am.ref[sex];
  let dMass = 0;
  if (person.armMass != null && ref != null && ov.elbow_flexion == null) {
    dMass = am.gain * (person.armMass - ref);
    out.act.elbow_flexion += dMass; out.pas.elbow_flexion += dMass;
  }
  out.person = { sex, age, percentile: pct, z: +z.toFixed(3), arm_mass_deg: person.armMass ?? null, elbow_from_arm_deg: +dMass.toFixed(2) };
  out.soft = table.soft_deg;
  out.couple = table.couple;
  out.spread_bent = table.fingers.spread_bent;
  out.seat = table.fingers.seat || null;
  return out;
}

function put(t, x, y, z, w) { if (t.set) t.set(x, y, z, w); else { t.x = x; t.y = y; t.z = z; t.w = w; } }

function soft(x, lo, hi, s, sLo = s) {
  if (hi - lo < s + sLo) { const k = Math.max(1e-6, hi - lo) / (s + sLo); s *= k; sLo *= k; }
  if (x > hi - s) return hi - s + s * Math.tanh((x - hi + s) / s);
  if (x < lo + sLo) return lo + sLo - sLo * Math.tanh((lo + sLo - x) / sLo);
  return x;
}

const zone = (s, lim) => (lim <= 0 ? Math.min(s, 2) : Math.min(s, lim));
function lerpKnots(k, x) {
  const n = k.length;
  if (x <= k[0]) return k[1];
  for (let i = 2; i < n; i += 2) if (x <= k[i]) return k[i - 1] + (x - k[i - 2]) / (k[i] - k[i - 2]) * (k[i + 1] - k[i - 1]);
  return k[n - 1];
}
const smooth01 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const Q = () => ({ x: 0, y: 0, z: 0, w: 1 });
function qmul(o, a, b) {
  const x = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
  const z = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
  o.x = x; o.y = y; o.z = z; o.w = w; return o;
}
function qaxis(o, ax, ay, az, rad) { const s = Math.sin(0.5 * rad); o.x = ax * s; o.y = ay * s; o.z = az * s; o.w = Math.cos(0.5 * rad); return o; }

function qarc(o, ax, ay, az, bx, by, bz) {
  const d = ax * bx + ay * by + az * bz;
  if (d < -0.999999) {
    let cx = 0, cy = -az, cz = ay;
    if (cy * cy + cz * cz < 1e-12) { cx = -ay; cy = ax; cz = 0; }
    const n = Math.hypot(cx, cy, cz); o.x = cx / n; o.y = cy / n; o.z = cz / n; o.w = 0; return o;
  }
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, w = 1 + d;
  const n = Math.hypot(cx, cy, cz, w);
  o.x = cx / n; o.y = cy / n; o.z = cz / n; o.w = w / n; return o;
}

function qrot(out, q, vx, vy, vz) {
  const cx = q.y * vz - q.z * vy + q.w * vx, cy = q.z * vx - q.x * vz + q.w * vy, cz = q.x * vy - q.y * vx + q.w * vz;
  out[0] = vx + 2 * (q.y * cz - q.z * cy); out[1] = vy + 2 * (q.z * cx - q.x * cz); out[2] = vz + 2 * (q.x * cy - q.y * cx);
  return out;
}
const wrapPi = (t) => (t > Math.PI ? t - 2 * Math.PI : (t <= -Math.PI ? t + 2 * Math.PI : t));
const vunit = (v) => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function eulerIn(out, q, B) {
  const v = eulerIn.v;
  qrot(v, q, B[6], B[7], B[8]);
  const w1 = v[0] * B[0] + v[1] * B[1] + v[2] * B[2], w2 = v[0] * B[3] + v[1] * B[4] + v[2] * B[5], w3 = v[0] * B[6] + v[1] * B[7] + v[2] * B[8];
  const a = Math.atan2(w1, w3), c = -Math.asin(clamp(w2, -1, 1));
  qrot(v, q, B[0], B[1], B[2]);
  const u1 = v[0] * B[0] + v[1] * B[1] + v[2] * B[2], u2 = v[0] * B[3] + v[1] * B[4] + v[2] * B[5], u3 = v[0] * B[6] + v[1] * B[7] + v[2] * B[8];
  const ca = Math.cos(a), sa = Math.sin(a), x = u1 * ca - u3 * sa, z = u1 * sa + u3 * ca;
  out[0] = a; out[2] = c;
  out[1] = Math.atan2(u2 * Math.cos(c) + z * Math.sin(c), x);
  return out;
}
eulerIn.v = [0, 0, 0];

function eulerOut(o, B, a, b, c) {
  const A = eulerOut.A, Bq = eulerOut.B, C = eulerOut.C;
  qaxis(A, B[3], B[4], B[5], a); qaxis(C, B[0], B[1], B[2], c); qaxis(Bq, B[6], B[7], B[8], b);
  qmul(o, A, C); return qmul(o, o, Bq);
}
eulerOut.A = Q(); eulerOut.B = Q(); eulerOut.C = Q();

function basis(d, n) {
  const e1 = vunit(d), k = vdot(n, e1), e2 = vunit([n[0] - k * e1[0], n[1] - k * e1[1], n[2] - k * e1[2]]), e3 = vcross(e1, e2);
  return Float64Array.of(e1[0], e1[1], e1[2], e2[0], e2[1], e2[2], e3[0], e3[1], e3[2]);
}

const FING = ['Index', 'Middle', 'Ring', 'Little'], FKEY = ['index', 'middle', 'ring', 'little'];
const JOINT_NAMES = ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal',
  ...FING.flatMap((f) => [f + 'Proximal', f + 'Intermediate', f + 'Distal'])];
export const ARM_JOINTS = JOINT_NAMES;

export function compileArmLimits(rest) {

  const hands = {};
  for (const sd of ['L', 'R']) {
    const P = rest?.[sd];
    if (!P || !P.indexProximal || !P.middleProximal || !P.littleProximal || !P.thumbMetacarpal || !P.thumbProximal) { hands[sd] = null; continue; }
    const along = vunit(vsub(P.middleProximal, P.hand)), across = vunit(vsub(P.littleProximal, P.indexProximal));
    let facing = vunit(vcross(along, across));
    if (facing[1] > 0) facing = facing.map((x) => -x);
    const radial = across.map((x) => -x);
    const dMid = vunit(vsub(P.middleIntermediate, P.middleProximal));
    const H = { fing: [], thumb: null };
    for (let i = 0; i < 4; i++) {
      const f = FKEY[i], p1 = P[f + 'Proximal'], p2 = P[f + 'Intermediate'], p3 = P[f + 'Distal'];
      const d1 = vunit(vsub(p2, p1)), d2 = vunit(vsub(p3, p2));
      const B1 = basis(d1, facing), B2 = basis(d2, facing), B3 = B2;

      const srad = -(B1[6] * radial[0] + B1[7] * radial[1] + B1[8] * radial[2]) >= 0 ? 1 : -1;

      const th = Math.atan2(vdot(vcross(dMid, d1), facing), vdot(dMid, d1));
      const fan = th * (vdot(vcross(facing, dMid), radial) >= 0 ? 1 : -1);
      H.fing.push({ B: [B1, B2, B3], srad, fan });
    }

    const dt = vunit(vsub(P.thumbProximal, P.thumbMetacarpal)), di = vunit(vsub(P.indexProximal, P.hand));
    const e2 = vunit(vcross(dt, di)), e3 = vcross(dt, e2);
    const fsign = vdot(e2, facing) >= 0 ? 1 : -1;
    const open0 = Math.acos(clamp(vdot(dt, di), -1, 1));
    const d2t = vunit(vsub(P.thumbDistal, P.thumbProximal));

    const cf = vunit(vcross(dt, facing)), ai = vunit(vcross(dt, vunit(vsub(P.indexIntermediate, P.indexProximal))));
    const fl = vunit([cf[0] + ai[0], cf[1] + ai[1], cf[2] + ai[2]]);

    const hb = (d) => { const k = vdot(d, fl), e1 = vunit([d[0] - k * fl[0], d[1] - k * fl[1], d[2] - k * fl[2]]), a2 = vcross(fl, e1); return Float64Array.of(e1[0], e1[1], e1[2], a2[0], a2[1], a2[2], fl[0], fl[1], fl[2]); };

    const m2 = vunit([0.43 * along[0] + 0.57 * di[0], 0.43 * along[1] + 0.57 * di[1], 0.43 * along[2] + 0.57 * di[2]]);
    const kr = vdot(radial, m2), cr = vunit([radial[0] - kr * m2[0], radial[1] - kr * m2[1], radial[2] - kr * m2[2]]);
    let cn = vcross(m2, cr);
    if (vdot(cn, facing) < 0) cn = cn.map((x) => -x);
    H.thumb = { B: Float64Array.of(dt[0], dt[1], dt[2], e2[0], e2[1], e2[2], e3[0], e3[1], e3[2]), fsign, open0, B1: hb(d2t), B2: hb(d2t),
      C: Float64Array.of(m2[0], m2[1], m2[2], cr[0], cr[1], cr[2], cn[0], cn[1], cn[2]), openRest: Math.acos(clamp(vdot(dt, m2), -1, 1)) / DEG };
    hands[sd] = H;
  }

  function bind(io) {
    const S = [];
    for (const [sd, side] of [['L', 'left'], ['R', 'right']]) {
      const j = {};
      for (const n of JOINT_NAMES) j[n] = io[side + n] || null;
      if (!j.UpperArm || !j.LowerArm) continue;

      const P = rest?.[sd], mx = sd === 'R' ? -1 : 1;
      const off = (a, b) => (P && P[a] && P[b] ? [mx * (P[a][0] - P[b][0]), P[a][1] - P[b][1], P[a][2] - P[b][2]] : null);
      const arm = (j.Shoulder && j.Hand && P) ? { oU: off('upperArm', 'shoulder'), oL: off('lowerArm', 'upperArm'), oH: off('hand', 'lowerArm') } : null;

      const straight = (o) => o && o[0] > 0 && Math.hypot(o[1], o[2]) < 0.01 * o[0];
      S.push({ sd, side, m: sd === 'R', j, hand: (j.Hand && j.IndexProximal && j.ThumbMetacarpal) ? hands[sd] : null,
        f: FING.map((f) => [j[f + 'Proximal'], j[f + 'Intermediate'], j[f + 'Distal']]), curl: [0, 0, 0, 0], fistAmt: 0,
        arm: (arm && arm.oU && straight(arm.oL) && straight(arm.oH)) ? { oU: arm.oU, L1: arm.oL[0], L2: arm.oH[0] } : null });
    }

    const JQ = [];
    for (let i = 0; i < S.length; i++) for (const n of JOINT_NAMES) if (S[i].j[n]) JQ.push(S[i].j[n]);
    const askV = new Float64Array(4 * JQ.length), endV = new Float64Array(4 * JQ.length);
    let haveEnd = false;
    let lim = null;
    const reachA = new Float64Array(24), reachP = new Float64Array(24);
    const rk = { act: { out: new Float64Array(8), inn: new Float64Array(8) }, pas: { out: new Float64Array(8), inn: new Float64Array(8) } };

    const FA = [{}, {}, {}, {}], FP = [{}, {}, {}, {}];
    const NM = FKEY.map((f) => ({ k: f + ' knuckle', sp: f + ' spread', spn: f + ' spread to the thumb\'s side', mid: f + ' middle joint', end: f + ' end joint' }));
    let PAIRS = [];
    function setLimits(res) {
      lim = res;
      for (const [FT, T] of [[FA, res.act], [FP, res.pas]]) {
        for (let i = 0; i < 4; i++) {
          const f = FKEY[i];
          Object.assign(FT[i], { k: T[f + '_knuckle'], kb: T[f + '_knuckle_back'], mj: T[f + '_middle_joint'], mb: T[f + '_middle_back'], ej: T[f + '_end_joint'], eb: T[f + '_end_back'],
            so: T[f + '_spread_out'], si: T[f + '_spread_in'], oh: T[f + '_off_hinge'] });
        }
      }
      PAIRS = res.couple.fingers.pairs.map(([fo, le, most]) => ({ a: FKEY.indexOf(fo), b: FKEY.indexOf(le), most, name: fo + ' finger follows the ' + le })).filter((p) => p.a >= 0 && p.b >= 0);
      for (const [arr, T] of [[reachA, res.act], [reachP, res.pas]]) {
        const fx = T.shoulder_flexion, ab = T.shoulder_abduction, ex = T.shoulder_extension, ac = T.shoulder_across, bh = T.shoulder_behind, lo = T.shoulder_adduction_low;

        arr.set([-180, lo + 5, -135, 0.5 * (lo + 5 + ex), -90, ex, -bh, 90, -0.45 * bh, 0.88 * ab, 0, ab, 90, fx,
          0.5 * (90 + ac), 0.5 * (fx + 90) + 12, ac, 90, 0.5 * (ac + 180), 0.5 * (90 + lo + 10), 180, lo + 10, 181, lo + 10]);
      }
      for (const [K, T] of [[rk.act, res.act], [rk.pas, res.pas]]) {

        K.out.set([0, T.shoulder_turn_out_side, 90, T.shoulder_turn_out_90, 130, T.shoulder_turn_out_90, 170, T.shoulder_turn_overhead]);
        K.inn.set([0, T.shoulder_turn_in_side, 90, T.shoulder_turn_in_90, 130, T.shoulder_turn_in_90, 170, 0.5 * T.shoulder_turn_overhead]);
      }
    }

    const worst = new Map(), touched = new Map();
    let what = 'pose', quiet = false, changedAny = 0, seen = null;
    function playing(name) {
      name = name || 'pose';
      if (name === what && seen) return;
      what = name;
      let per = worst.get(what);
      if (!per) { per = S.map(() => new Map()); worst.set(what, per); }
      for (let i = 0; i < S.length; i++) S[i].wm = per[i];
      seen = touched.get(what);
      if (!seen) { seen = [0, 0]; touched.set(what, seen); }
    }
    function over(s, joint, asked, held, limit) {
      if (probe) return;
      const ex = Math.abs(asked - limit);
      let w = s.wm.get(joint);
      if (!w) { w = { what, side: s.side, joint, asked: 0, held: 0, limit: 0, excess: -1, frames: 0, told: false }; s.wm.set(joint, w); }
      w.frames++;
      if (ex > w.excess) { w.asked = asked; w.held = held; w.limit = limit; w.excess = ex; }
      if (!quiet && !w.told && ex >= 1) {
        w.told = true;
        console.warn(held === asked
          ? `[arm_limits] ${what}: ${s.side} ${joint} asked ${asked.toFixed(1)}, past the limit ${limit.toFixed(1)}: NOT HELD (the hand is planted: the clip's to cure)`
          : `[arm_limits] ${what}: ${s.side} ${joint} asked ${asked.toFixed(1)}, held at ${held.toFixed(1)} (limit ${limit.toFixed(1)})`);
      }
    }

    let probe = null, tally = null;
    const nameOfQ = new Map();
    for (let i = 0; i < S.length; i++) for (const n of JOINT_NAMES) if (S[i].j[n]) nameOfQ.set(S[i].j[n], S[i].side + n);
    const putw = (t, x, y, z, w) => {
      if (probe) return;
      if (tally) { const k = `${what}|${nameOfQ.get(t)}`; tally.set(k, (tally.get(k) || 0) + 1); }
      put(t, x, y, z, w);
    };
    const note = (s, k, v) => { if (probe) probe[`${s.side} ${k}`] = Math.round(v * 100) / 100; };

    let dry = false;
    function hold(s, joint, x, lo, hi) {
      if (dry) { if (!probe && (x > hi || x < lo)) over(s, joint, x, x, x > hi ? hi : lo); return x; }

      const y = soft(x, lo, hi, zone(lim.soft, hi), zone(lim.soft, -lo));
      if (probe) return x;
      if (y !== x && (x > hi || x < lo)) over(s, joint, x, y, x > hi ? hi : lo);
      return y;
    }

    const qc = Q(), qu = Q(), ql = Q(), qh = Q(), D = Q(), T1 = Q(), T2 = Q(), T3 = Q(), v = [0, 0, 0], e = [0, 0, 0];
    const rd = (o, q, m) => { o.x = q.x; o.y = m ? -q.y : q.y; o.z = m ? -q.z : q.z; o.w = q.w; return o; };
    const wr = (q, o, m) => putw(q,o.x, m ? -o.y : o.y, m ? -o.z : o.z, o.w);
    const ang = { shoulder_elev: 0, shoulder_plane: 0, shoulder_turn: 0, elbow: 0, pron: 0, wflex: 0, wdev: 0 };

    let rTab = null, rTake = 0, nx = 0, ny = 0, nz = 0, ax0 = 0, ay0 = -1, az0 = 0;
    const C0X = 0.6275, C0Y = -0.5736, C0Z = 0.5265;
    const topAt = (p) => lerpKnots(rTab, p) * (1 - rTake * smooth01((p - 20) / 40) * smooth01((160 - p) / 40));

    const inside = (t) => {
      const c = Math.cos(t), sn = Math.sin(t), x = ax0 * c + nx * sn, y = ay0 * c + ny * sn, z = az0 * c + nz * sn;
      const el = Math.acos(clamp(-y, -1, 1)) / DEG;
      return topAt(el > 0.5 ? Math.atan2(z, x) / DEG : 0) - el;
    };

    const QM0 = Q(), GREF = new Float64Array(38);
    function turnMid(Dq, x, y, z) {
      qarc(T1, C0X, C0Y, C0Z, x, y, z); qmul(T1, T1, QM0);
      T1.x = -T1.x; T1.y = -T1.y; T1.z = -T1.z;
      qmul(T2, T1, Dq);
      return -wrapPi(2 * Math.atan2(T2.x, T2.w)) / DEG;
    }
    {
      const q0 = (o, p, e) => { qaxis(T1, 0, 1, 0, -p * DEG); qaxis(T2, 0, 0, 1, (e - 90) * DEG); qmul(o, T1, T2); qaxis(T2, 1, 0, 0, -p * DEG); return qmul(o, o, T2); };
      q0(QM0, 40, 55);
      let prev = 0;
      for (let i = 0; i < 19; i++) {
        const el = i * 10, p = el <= 90 ? 0 : (el >= 150 ? 40 : 40 * (el - 90) / 60);
        q0(D, p, el); qrot(v, D, 1, 0, 0);
        let g = turnMid(D, v[0], v[1], v[2]);
        while (g - prev > 180) g -= 360;
        while (g - prev < -180) g += 360;
        GREF[2 * i] = el; GREF[2 * i + 1] = g; prev = g;
      }
    }

    function shoulder(s, T, K, reach) {
      const J = s.j;
      rd(qu, J.UpperArm, s.m);
      let collar = false;
      if (J.Shoulder) {
        rd(qc, J.Shoulder, s.m);

        qrot(v, qc, 1, 0, 0);
        const ce = Math.atan2(v[1], v[0]) / DEG, cp = Math.atan2(v[2], v[0]) / DEG;
        note(s, 'collarbone up', ce); note(s, 'collarbone forward', cp);
        const ce2 = hold(s, 'collarbone up', ce, -T.shoulder_collar_down, T.shoulder_collar_up);
        const cp2 = hold(s, 'collarbone forward', cp, -T.shoulder_collar_fore, T.shoulder_collar_fore);
        qmul(D, qc, qu);
        if (ce2 !== ce || cp2 !== cp) {
          const uy = Math.tan(ce2 * DEG), uz = Math.tan(cp2 * DEG), n = Math.hypot(1, uy, uz);
          qarc(T1, v[0], v[1], v[2], 1 / n, uy / n, uz / n);
          qmul(qc, T1, qc);
          collar = true;
        }
      } else { qc.x = qc.y = qc.z = 0; qc.w = 1; D.x = qu.x; D.y = qu.y; D.z = qu.z; D.w = qu.w; }

      qrot(v, D, 1, 0, 0);
      const elev = Math.acos(clamp(-v[1], -1, 1)) / DEG;
      let plane = elev > 0.5 ? Math.atan2(v[2], v[0]) / DEG : 0;

      const cw = lim.couple.raise_with_elbow, hw = (T === lim.act ? cw.hold.act : cw.hold.pas);
      let take = 0;
      if (hw > 0) {
        const fr = clamp(s.elbowNow / T.elbow_flexion, 0, 1), st = cw.steps;
        let g = 1;
        for (let i = 1; i < st.length; i++) if (fr <= st[i][0]) { g = st[i - 1][1] + (fr - st[i - 1][0]) / (st[i][0] - st[i - 1][0]) * (st[i][1] - st[i - 1][1]); break; }
        take = cw.take * hw * g;
      }

      rTab = reach; rTake = take;
      const top = topAt(plane);
      let changed = collar, elev2 = elev;
      note(s, 'shoulder raise', elev); note(s, 'shoulder plane', plane); note(s, 'shoulder raise limit', top);

      if (!probe && !(top - elev > 30)) {
        const low = smooth01((-plane - 30) / 45) * smooth01((150 - elev) / 30);
        let c0x = C0X * (1 - low), c0y = C0Y * (1 - low) - low, c0z = C0Z * (1 - low);
        const cn = Math.hypot(c0x, c0y, c0z);
        c0x /= cn; c0y /= cn; c0z /= cn;
        ax0 = c0x; ay0 = c0y; az0 = c0z;
        const dc = clamp(v[0] * c0x + v[1] * c0y + v[2] * c0z, -1, 1), Tt = Math.acos(dc);
        nx = v[0] - dc * c0x; ny = v[1] - dc * c0y; nz = v[2] - dc * c0z;
        const nn = Math.hypot(nx, ny, nz);
        if (nn > 1e-6) {
          nx /= nn; ny /= nn; nz /= nn;
          let t0 = 0, t1 = 0;
          const far = Math.min(Math.PI, Tt + (lim.soft + 2) * DEG);
          while (t1 < far) { t1 = Math.min(far, t1 + 5 * DEG); if (inside(t1) < 0) break; t0 = t1; }
          if (inside(t1) < 0) {
            for (let i = 0; i < 12; i++) { const m = 0.5 * (t0 + t1); if (inside(m) < 0) t1 = m; else t0 = m; }
            const tb = t0 / DEG, tq = Tt / DEG, t2 = soft(tq, -1e6, tb, lim.soft);
            if (t2 !== tq) {
              const c = Math.cos(t2 * DEG), sn = Math.sin(t2 * DEG), x = c0x * c + nx * sn, y = c0y * c + ny * sn, z = c0z * c + nz * sn;
              qarc(T1, v[0], v[1], v[2], x, y, z);
              qmul(D, T1, D);
              const pa = plane;
              elev2 = Math.acos(clamp(-y, -1, 1)) / DEG;
              plane = elev2 > 0.5 ? Math.atan2(z, x) / DEG : 0;
              changed = true;

              if (tq > tb) {
                if ((pa > 120 || pa < -120) && elev < 120) over(s, 'shoulder across the chest', Math.abs(pa), Math.abs(plane), Math.abs(plane));
                else over(s, plane < -40 ? 'shoulder raise backward' : (plane < 45 ? 'shoulder raise to the side' : 'shoulder raise forward'), tq - tb + elev2, elev2, elev2);
              }
            }
          }
        }
      }

      {
        qrot(v, D, 1, 0, 0);
        let rot = turnMid(D, v[0], v[1], v[2]) - lerpKnots(GREF, elev2);
        if (rot > 180) rot -= 360; else if (rot <= -180) rot += 360;

        const behind = smooth01((-plane - 20) / 40) * smooth01((70 - elev2) / 30) * smooth01((elev2 - 4) / 10);
        const out = lerpKnots(K.out, elev2), inn = lerpKnots(K.inn, elev2) + behind * (T.shoulder_turn_in_behind - T.shoulder_turn_in_side);
        note(s, 'shoulder turn out', rot); note(s, 'shoulder turn limits', -inn); note(s, 'shoulder turn limit out', out);
        const rot2 = hold(s, 'shoulder turn', rot, -inn, out);
        ang.shoulder_turn = rot2;
        if (rot2 !== rot) { qaxis(T1, 1, 0, 0, (rot - rot2) * DEG); qmul(D, D, T1); changed = true; }
      }
      ang.shoulder_elev = elev2; ang.shoulder_plane = plane;
      if (changed) {
        T1.x = -qc.x; T1.y = -qc.y; T1.z = -qc.z; T1.w = qc.w;
        qmul(qu, T1, D);
        if (collar) wr(J.Shoulder, qc, s.m);
        wr(J.UpperArm, qu, s.m);
        changedAny++;
      }
    }

    function elbowWrist(s, T, planted = false) {
      const J = s.j;
      rd(ql, J.LowerArm, s.m);
      qrot(v, ql, 1, 0, 0);
      let off = Math.asin(clamp(v[1], -1, 1)) / DEG;
      note(s, 'elbow off its hinge', off);

      const tolO = T.elbow_off_hinge, off0 = off;
      const off2 = soft(off, -tolO, tolO, Math.min(lim.soft, 3));
      if (off2 !== off && !probe) {
        const rho = Math.hypot(v[1], v[2]), wB = smooth01((Math.acos(clamp(v[0], -1, 1)) / DEG - 8) / 12);
        if (rho > 1e-6 && wB > 0) {
          const a = Math.atan2(v[1], v[2]), as = Math.asin(clamp(Math.sin(off2 * DEG) / rho, -1, 1));
          const phi = wB * wrapPi((v[2] >= 0 ? as : Math.PI - as) - a);
          rd(qu, J.UpperArm, s.m);
          qaxis(T1, 1, 0, 0, phi); qmul(qu, qu, T1);
          T1.x = -T1.x; qmul(ql, T1, ql);
          wr(J.UpperArm, qu, s.m); wr(J.LowerArm, ql, s.m);
          qrot(v, ql, 1, 0, 0);
          off = Math.asin(clamp(v[1], -1, 1)) / DEG;
          changedAny++;
        }
      }
      const off3 = (probe || planted) ? off : soft(off, -tolO, tolO, Math.min(lim.soft, 3));
      if (off3 !== off0 && Math.abs(off0) > tolO) over(s, 'elbow off its hinge (given to the upper arm\'s turn)', off0, off3, off0 > 0 ? tolO : -tolO);
      const tw = wrapPi(2 * Math.atan2(ql.x, ql.w));
      let flex = Math.atan2(v[2], v[0]) / DEG;
      if (flex < -90) flex += 360;
      note(s, 'elbow', flex);
      dry = planted;
      const flex2 = hold(s, flex < 0 ? 'elbow past straight' : 'elbow', flex, -T.elbow_past_straight, T.elbow_flexion);
      dry = false;
      if (flex2 !== flex || off3 !== off) {
        off = off3;
        const f = flex2 * DEG, o = off * DEG, co = Math.cos(o);
        qarc(T1, 1, 0, 0, co * Math.cos(f), Math.sin(o), co * Math.sin(f));
        qaxis(T2, 1, 0, 0, tw); qmul(ql, T1, T2);
        wr(J.LowerArm, ql, s.m);
        changedAny++;
      }
      s.elbowNow = flex2; ang.elbow = flex2;
      if (!s.hand || !J.Hand) return;

      rd(qh, J.Hand, s.m);
      const x = qh.x, y = qh.y, z = qh.z, w = qh.w;
      const r02 = 2 * (x * z + w * y), r12 = 2 * (y * z - w * x), r22 = 1 - 2 * (x * x + y * y), r01 = 2 * (x * y - w * z), r00 = 1 - 2 * (y * y + z * z);
      const dev = Math.asin(clamp(r02, -1, 1)) / DEG, pr = Math.atan2(-r12, r22) / DEG, fl = -Math.atan2(-r01, r00) / DEG;
      const P = tw / DEG + pr;
      note(s, 'forearm palm down', P); note(s, 'wrist to the palm', fl); note(s, 'wrist to the little finger', dev);
      dry = planted;
      const P2 = hold(s, P > 0 ? 'forearm palm down' : 'forearm palm up', P, -T.forearm_supination, T.forearm_pronation);
      dry = false;

      let palm = T.wrist_to_palm;
      const cf = lim.couple.wrist_with_fist, hf = (T === lim.act ? cf.hold.act : cf.hold.pas);
      if (hf > 0) palm -= cf.take * hf * s.fistAmt;
      const lf = fl >= 0 ? palm : T.wrist_to_back, ld = dev >= 0 ? T.wrist_to_little : T.wrist_to_thumb;
      const r = Math.hypot(fl / lf, dev / ld);
      let fl2 = fl, dev2 = dev;
      const sr = lim.soft / Math.max(lf, ld);
      if (r > 1 - sr) {
        const r2 = soft(r, -9, 1, sr), k = planted ? 1 : r2 / r;
        fl2 = fl * k; dev2 = dev * k;
        if (r > 1) {
          if (Math.abs(fl / lf) >= Math.abs(dev / ld)) over(s, fl >= 0 ? 'wrist to the palm' : 'wrist to the back', Math.abs(fl), Math.abs(fl2), lf * Math.abs(fl / lf) / r);
          else over(s, dev >= 0 ? 'wrist to the little finger' : 'wrist to the thumb', Math.abs(dev), Math.abs(dev2), ld * Math.abs(dev / ld) / r);
        }
      }
      ang.pron = P2; ang.wflex = fl2; ang.wdev = dev2;
      if (P2 !== P || fl2 !== fl || dev2 !== dev) {
        qaxis(T1, 1, 0, 0, (pr + P2 - P) * DEG); qaxis(T2, 0, 1, 0, dev2 * DEG); qaxis(T3, 0, 0, 1, -fl2 * DEG);
        qmul(qh, T1, T2); qmul(qh, qh, T3);
        wr(J.Hand, qh, s.m);
        changedAny++;
      }
    }

    const w0 = [0, 0, 0], w1 = [0, 0, 0], tv = [0, 0, 0], H0 = Q(), Hq = Q(), Wq = Q();

    function wristOf(s, out, handOut) {
      const J = s.j, A = s.arm;
      rd(qc, J.Shoulder, s.m); rd(qu, J.UpperArm, s.m); rd(ql, J.LowerArm, s.m); rd(qh, J.Hand, s.m);
      qrot(out, qc, A.oU[0], A.oU[1], A.oU[2]);
      qmul(Wq, qc, qu); qrot(tv, Wq, A.L1, 0, 0); out[0] += tv[0]; out[1] += tv[1]; out[2] += tv[2];
      qmul(Wq, Wq, ql); qrot(tv, Wq, A.L2, 0, 0); out[0] += tv[0]; out[1] += tv[1]; out[2] += tv[2];
      qmul(handOut, Wq, qh);
    }
    function replant(s, T) {
      const J = s.j, A = s.arm;
      wristOf(s, w1, Hq);

      if (Math.hypot(w1[0] - w0[0], w1[1] - w0[1], w1[2] - w0[2]) < 1e-7) return;

      qrot(tv, qc, A.oU[0], A.oU[1], A.oU[2]);
      const tx = w0[0] - tv[0], ty = w0[1] - tv[1], tz = w0[2] - tv[2], n0 = Math.hypot(tx, ty, tz);
      if (n0 < 1e-6) return;
      const dist = clamp(n0, Math.abs(A.L1 - A.L2) + 1e-6, A.L1 + A.L2);
      const phi = Math.acos(clamp((dist * dist - A.L1 * A.L1 - A.L2 * A.L2) / (2 * A.L1 * A.L2), -1, 1));
      const tw = wrapPi(2 * Math.atan2(ql.x, ql.w));
      qrot(v, ql, 1, 0, 0);
      let ay = -v[2], az = v[1];
      const an = Math.hypot(ay, az);
      if (an < 1e-6) { ay = -1; az = 0; } else { ay /= an; az /= an; }
      qaxis(T1, 0, ay, az, phi); qaxis(T2, 1, 0, 0, tw); qmul(ql, T1, T2);

      qmul(Wq, qc, qu);
      qrot(v, ql, A.L2, 0, 0);
      qrot(v, Wq, v[0] + A.L1, v[1], v[2]);
      const n1 = Math.hypot(v[0], v[1], v[2]);
      qarc(T1, v[0] / n1, v[1] / n1, v[2] / n1, tx / n0, ty / n0, tz / n0);
      qmul(Wq, T1, Wq);
      T2.x = -qc.x; T2.y = -qc.y; T2.z = -qc.z; T2.w = qc.w; qmul(qu, T2, Wq);
      qmul(Wq, Wq, ql);
      T2.x = -Wq.x; T2.y = -Wq.y; T2.z = -Wq.z; T2.w = Wq.w; qmul(qh, T2, H0);
      wr(J.UpperArm, qu, s.m); wr(J.LowerArm, ql, s.m); wr(J.Hand, qh, s.m);
      changedAny++;
      elbowWrist(s, T, true);
    }

    function hinge(s, name, q, B, lo, hi, tol) {
      if (!q) return 0;
      eulerIn(e, q, B);
      const a = e[0] / DEG, b = e[1] / DEG, c = e[2] / DEG;
      note(s, name, b);
      const b2 = hold(s, name, b, lo, hi);
      const a2 = soft(a, -tol, tol, 3), c2 = soft(c, -tol, tol, 3);
      if (b2 !== b || a2 !== a || c2 !== c) { eulerOut(T1, B, a2 * DEG, b2 * DEG, c2 * DEG); putw(q,T1.x, T1.y, T1.z, T1.w); changedAny++; }
      return b2;
    }
    function fingers(s, T) {
      const H = s.hand;
      if (!H) return;
      const sb = lim.spread_bent, FT = T === lim.pas ? FP : FA;
      for (let i = 0; i < 4; i++) {
        const N = NM[i], F = FT[i], G = H.fing[i], q = s.f[i][0];
        let mcp = 0;
        if (q) {
          eulerIn(e, q, G.B[0]);
          const a = e[0] / DEG, b = e[1] / DEG, c = e[2] / DEG;
          const b2 = hold(s, N.k, b, -F.kb, F.k);

          const keep = 1 - (1 - sb.keep) * smooth01((b2 - sb.at[0]) / (sb.at[1] - sb.at[0]));

          const A0 = G.srad * a + G.fan / DEG;
          const sq = s.seatQ || (s.seatQ = new Float64Array(16).fill(NaN)), k4 = 4 * i;
          const own = q.x === sq[k4] && q.y === sq[k4 + 1] && q.z === sq[k4 + 2] && q.w === sq[k4 + 3];
          const A = (lim.seat && !own) ? G.srad * a + lim.seat.lines[i] : A0;
          note(s, N.k, b); note(s, N.spn, A);

          const outR = i <= 1 ? F.so * keep : F.si;
          const outU = i === 0 ? F.si : F.so * keep;
          const A2 = soft(A, -outU, outR, Math.min(lim.soft, 3));
          if (A2 !== A && (A > outR || A < -outU)) over(s, N.sp, A, A2, A > outR ? outR : -outU);
          const a2 = a + G.srad * (A2 - A0);
          const c2 = soft(c, -F.oh, F.oh, 3);
          if (b2 !== b || a2 !== a || c2 !== c) {
            eulerOut(T1, G.B[0], a2 * DEG, b2 * DEG, c2 * DEG); putw(q,T1.x, T1.y, T1.z, T1.w); changedAny++;
            if (!probe && lim.seat) { sq[k4] = q.x; sq[k4 + 1] = q.y; sq[k4 + 2] = q.z; sq[k4 + 3] = q.w; }
          }
          mcp = b2;
        }
        const pip = hinge(s, N.mid, s.f[i][1], G.B[1], -F.mb, F.mj, F.oh);
        hinge(s, N.end, s.f[i][2], G.B[2], -F.eb, F.ej, F.oh);
        s.curl[i] = mcp + pip;
      }

      const share = lim.couple.fingers.share;
      for (let k = 0; k < PAIRS.length; k++) {
        const P = PAIRS[k], a = P.a, b = P.b;
        const lack = s.curl[b] - P.most - s.curl[a];
        if (lack <= 0 || !s.f[a][0]) continue;
        const add = share * lack * 0.5;
        const G = H.fing[a];
        for (let jn = 0; jn < 2; jn++) {
          const q = s.f[a][jn];
          if (!q) continue;
          eulerIn(e, q, G.B[jn]);
          const hi = jn === 0 ? FT[a].k : FT[a].mj;
          const b2 = Math.min(hi, e[1] / DEG + add);
          eulerOut(T1, G.B[jn], e[0], b2 * DEG, e[2]); putw(q,T1.x, T1.y, T1.z, T1.w);
        }
        over(s, P.name, s.curl[b] - s.curl[a], P.most + (1 - share) * lack, P.most);
        s.curl[a] += 2 * add; changedAny++;
      }

      s.fistAmt = clamp(((s.curl[0] + s.curl[1] + s.curl[2] + s.curl[3]) / 4 - 90) / 80, 0, 1);

      const Tm = H.thumb, q = s.j.ThumbMetacarpal;
      if (q) {
        const B = Tm.B, C = Tm.C, sz = Math.min(lim.soft, 5);
        const tw = wrapPi(2 * Math.atan2(q.x * B[0] + q.y * B[1] + q.z * B[2], q.w)) / DEG;
        qrot(v, q, B[0], B[1], B[2]);
        let ci = v[0] * C[0] + v[1] * C[1] + v[2] * C[2], cr = v[0] * C[3] + v[1] * C[4] + v[2] * C[5], cn = v[0] * C[6] + v[1] * C[7] + v[2] * C[8];
        const open = Math.acos(clamp(ci, -1, 1)) / DEG, out = Math.asin(clamp(cn, -1, 1)) / DEG;
        note(s, 'thumb opened from the index', open); note(s, 'thumb out of the palm', out); note(s, 'thumb turn', tw); note(s, 'thumb open at rest', Tm.openRest);
        let moved = false;

        let sideDeg = Math.atan2(cr, ci) / DEG;
        const side2 = soft(sideDeg, -T.thumb_across, 999, 3);
        if (side2 !== sideDeg) {
          if (sideDeg < -T.thumb_across) over(s, 'thumb across the palm', -sideDeg, -side2, T.thumb_across);
          const h = Math.hypot(ci, cr);
          ci = h * Math.cos(side2 * DEG); cr = h * Math.sin(side2 * DEG); sideDeg = side2; moved = true;
        }

        if (out < 0 && sideDeg < 15) {
          const side3 = sideDeg + (15 - sideDeg) * smooth01(-out / 12);
          const h = Math.hypot(ci, cr);
          ci = h * Math.cos(side3 * DEG); cr = h * Math.sin(side3 * DEG); sideDeg = side3; moved = true;
        }

        let lo;
        if (sideDeg >= 15) lo = -T.thumb_behind * smooth01((sideDeg - 15) / 25);
        else if (sideDeg >= 8) lo = T.thumb_over_palm * (15 - sideDeg) / 7;
        else if (sideDeg >= 0) lo = T.thumb_over_palm + (T.thumb_over_palm_index - T.thumb_over_palm) * (8 - sideDeg) / 8;
        else lo = T.thumb_over_palm_index + (T.thumb_over_palm_across - T.thumb_over_palm_index) * Math.min(1, -sideDeg / 20);
        const out2 = soft(out, lo, 999, 2);
        if (out2 !== out) {
          if (out < lo) over(s, lo > 0 ? 'thumb into the palm' : 'thumb behind the palm', out, out2, lo);
          const h = Math.hypot(ci, cr), c2 = Math.cos(out2 * DEG);
          if (h > 1e-9) { ci *= c2 / h; cr *= c2 / h; } else { ci = c2; cr = 0; }
          cn = Math.sin(out2 * DEG); moved = true;
        }

        const open1 = Math.acos(clamp(ci, -1, 1)) / DEG, sn = Math.hypot(cr, cn);
        const az = sn > 1e-9 ? Math.atan2(cn, cr) / DEG : 45;
        const most = T.thumb_open_radial + (T.thumb_open_palmar - T.thumb_open_radial) * clamp(az / 90, 0, 1);
        const open2 = soft(open1, -999, most, clamp(most - Tm.openRest - 0.05, 0.25, sz));
        if (open2 !== open1) {
          if (open1 > most) over(s, 'thumb opened', open, open2, most);
          const k = sn > 1e-9 ? Math.sin(open2 * DEG) / sn : 0;
          ci = Math.cos(open2 * DEG); cr *= k; cn *= k; moved = true;
        }
        const tw2 = soft(tw, -T.thumb_turn, T.thumb_turn, sz);
        if (moved || tw2 !== tw) {

          T2.x = q.x; T2.y = q.y; T2.z = q.z; T2.w = q.w;
          if (moved) {
            qarc(T1, v[0], v[1], v[2], ci * C[0] + cr * C[3] + cn * C[6], ci * C[1] + cr * C[4] + cn * C[7], ci * C[2] + cr * C[5] + cn * C[8]);
            qmul(T2, T1, T2);
          }
          if (tw2 !== tw) { qaxis(T1, B[0], B[1], B[2], (tw2 - tw) * DEG); qmul(T2, T2, T1); }
          putw(q, T2.x, T2.y, T2.z, T2.w); changedAny++;
        }
      }

      hinge(s, 'thumb knuckle', s.j.ThumbProximal, Tm.B1, -T.thumb_knuckle_back, T.thumb_knuckle, T.thumb_knuckle + 8);
      hinge(s, 'thumb end joint', s.j.ThumbDistal, Tm.B2, -T.thumb_end_back, T.thumb_end_joint, T.thumb_end_joint + 8);
    }

    const api = {
      sides: S,
      setLimits,

      notFlesh(sd) { for (let i = 0; i < S.length; i++) if (S[i].sd === sd) S[i].hand = null; },
      get limits() { return lim; },

      run(pasL = false, pasR = false, plantL = false, plantR = false) {
        if (!lim) return 0;
        changedAny = 0;
        for (let i = 0; i < S.length; i++) {
          const s = S[i], pas = s.sd === 'L' ? pasL : pasR, T = pas ? lim.pas : lim.act;
          const plant = (s.sd === 'L' ? plantL : plantR) && !!s.arm;
          if (s.elbowNow === undefined) s.elbowNow = 0;
          if (plant) wristOf(s, w0, H0);
          fingers(s, T);
          elbowWrist(s, T, plant);
          shoulder(s, T, pas ? rk.pas : rk.act, pas ? reachP : reachA);
          if (plant) replant(s, T);
        }
        seen[0]++; if (changedAny) seen[1]++;
        return changedAny;
      },

      read(pasL = false, pasR = false) {
        if (!lim) return {};
        probe = {};
        for (let i = 0; i < S.length; i++) {
          const s = S[i], pas = s.sd === 'L' ? pasL : pasR, T = pas ? lim.pas : lim.act;
          const keep = [s.elbowNow, s.fistAmt, s.curl[0], s.curl[1], s.curl[2], s.curl[3]];
          fingers(s, T); elbowWrist(s, T); shoulder(s, T, pas ? rk.pas : rk.act, pas ? reachP : reachA);
          [s.elbowNow, s.fistAmt, s.curl[0], s.curl[1], s.curl[2], s.curl[3]] = keep;
        }
        const out = probe;
        probe = null;
        return out;
      },

      tallyWrites(on) { tally = on ? new Map() : null; },
      tallied() { return tally ? Object.fromEntries(tally) : {}; },

      touched() { return Object.fromEntries([...touched].map(([k, v]) => [k, { frames: v[0], touched: v[1] }])); },

      runSide(sd) {
        if (!lim) return;
        for (let i = 0; i < S.length; i++) if (S[i].sd === sd) elbowWrist(S[i], lim.pas, true);
      },

      keep() {
        for (let i = 0, k = 0; i < JQ.length; i++, k += 4) {
          const q = JQ[i];
          if (haveEnd && q.x === endV[k] && q.y === endV[k + 1] && q.z === endV[k + 2] && q.w === endV[k + 3]) {
            if (q.x !== askV[k] || q.y !== askV[k + 1] || q.z !== askV[k + 2] || q.w !== askV[k + 3]) put(q, askV[k], askV[k + 1], askV[k + 2], askV[k + 3]);
          } else { askV[k] = q.x; askV[k + 1] = q.y; askV[k + 2] = q.z; askV[k + 3] = q.w; }
        }
      },
      close() {
        for (let i = 0, k = 0; i < JQ.length; i++, k += 4) { const q = JQ[i]; endV[k] = q.x; endV[k + 1] = q.y; endV[k + 2] = q.z; endV[k + 3] = q.w; }
        haveEnd = true;
      },

      playing,
      quiet(v) { quiet = !!v; },

      report() {
        const out = [], r1 = (x) => Math.round(x * 10) / 10;
        for (const per of worst.values()) for (const m of per) for (const w of m.values()) {
          out.push({ what: w.what, side: w.side, joint: w.joint, asked: r1(w.asked), held: r1(w.held), limit: r1(w.limit), excess: r1(w.excess), frames: w.frames });
        }
        return out.sort((a, b) => b.excess - a.excess);
      },
      clearReport() { worst.clear(); touched.clear(); seen = null; playing(what); },

      angles: ang,
    };
    playing('pose');
    return api;
  }
  return { bind, hands };
}

export function armMassOf(vrm) {
  let mesh = null;
  vrm.scene.traverse((o) => { if (!mesh && o.isSkinnedMesh && o.name === 'skin_BODY') mesh = o; });
  if (!mesh) return null;
  const sk = mesh.skeleton, pos = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
  const at = (name) => {
    const i = sk.bones.findIndex((b) => b.name === name);
    if (i < 0) return null;
    const e = sk.boneInverses[i].elements;
    return { i, p: [-e[12], -e[13], -e[14]] };
  };
  let sum = 0, n = 0;
  for (const sd of ['L', 'R']) {
    const U = at('upperarm_' + sd), E = at('lowerarm_' + sd), W = at('hand_' + sd);
    if (!U || !E || !W) continue;
    const arm = new Set(sk.bones.map((b, i) => (/^(upperarm|lowerarm|helper_elbow)/.test(b.name) && b.name.endsWith('_' + sd) ? i : -1)).filter((i) => i >= 0));
    const du = vunit(vsub(U.p, E.p)), df = vunit(vsub(W.p, E.p));
    const Lu = Math.hypot(...vsub(U.p, E.p)), Lf = Math.hypot(...vsub(W.p, E.p));
    const xa = 0.30 * Lu, xb = 0.25 * Lf;
    let a = 0, b = 0;
    for (let k = 0; k < pos.count; k++) {
      let w = 0;
      for (let c = 0; c < 4; c++) if (arm.has(si.getComponent(k, c))) w += sw.getComponent(k, c);
      if (w < 0.5) continue;
      const x = pos.getX(k) - E.p[0], y = pos.getY(k) - E.p[1], z = pos.getZ(k) - E.p[2];
      const tu = x * du[0] + y * du[1] + z * du[2], tf = x * df[0] + y * df[1] + z * df[2];

      if (Math.abs(tu - xa) < 0.012 && z > a) a = z;
      if (Math.abs(tf - xb) < 0.012 && z > b) b = z;
    }
    if (a > 0 && b > 0) { sum += 180 - (Math.atan(a / xa) + Math.atan(b / xb)) / DEG; n++; }
  }
  return n ? sum / n : null;
}

export function armRestOf(vrm) {
  const hum = vrm.humanoid;

  const rp = hum.normalizedRestPose || {};
  const place = (n) => {
    if (!hum.getNormalizedBoneNode(n)) return null;
    const p = [0, 0, 0];

    for (let k = n; k; k = PARENT[k] ?? null) {
      const r = rp[k]?.position;
      if (r) { p[0] += r[0]; p[1] += r[1]; p[2] += r[2]; }
    }
    return p;
  };
  const rest = {};
  for (const [sd, side] of [['L', 'left'], ['R', 'right']]) {
    const R = { hand: place(side + 'Hand'), shoulder: place(side + 'Shoulder'), upperArm: place(side + 'UpperArm'), lowerArm: place(side + 'LowerArm') };
    for (const f of FKEY) for (const seg of ['Proximal', 'Intermediate', 'Distal']) R[f + seg] = place(side + f[0].toUpperCase() + f.slice(1) + seg);
    for (const seg of ['Metacarpal', 'Proximal', 'Distal']) R['thumb' + seg] = place(side + 'Thumb' + seg);
    rest[sd] = R.hand ? R : null;
  }
  return rest;
}

export function armIoOf(vrm) {
  const io = {};
  for (const side of ['left', 'right']) for (const n of JOINT_NAMES) { const o = vrm.humanoid.getNormalizedBoneNode(side + n); if (o) io[side + n] = o.quaternion; }
  return io;
}

export const BEARING = /^(sit|climb|vault|stand_to_sit)/;
export function installArmLimits(vrm, ctrl, opts = {}) {
  const rest = armRestOf(vrm), io = armIoOf(vrm);
  const lim = compileArmLimits(rest).bind(io);
  lim.rest = rest;

  let skin = null;
  vrm.scene.traverse((o) => { if (!skin && o.isSkinnedMesh && o.name === 'skin_BODY') skin = o; });
  lim.flesh = { L: true, R: true };
  if (skin) {
    const si = skin.geometry.attributes.skinIndex, sw = skin.geometry.attributes.skinWeight;
    for (const sd of ['L', 'R']) {
      const bi = skin.skeleton.bones.findIndex((b) => b.name === 'index_01_' + sd);
      let n = 0;
      if (bi >= 0) for (let k = 0; k < si.count && n < 4; k++) for (let c = 0; c < 4; c++) if (si.getComponent(k, c) === bi && sw.getComponent(k, c) > 0.3) n++;
      if (n < 4) { lim.flesh[sd] = false; lim.notFlesh(sd); }
    }
  }
  const person = { sex: opts.sex || 'F', age: null, flexibility: null, armMass: null };
  const val = (v) => (typeof v === 'function' ? v() : v);
  let ageSrc = opts.age ?? null, flexSrc = opts.flexibility ?? null, ageNow, flexNow, made = false;
  const remake = () => { lim.setLimits(resolveArmLimits(person)); made = true; };

  const sync = () => {
    const a = val(ageSrc) ?? null, f = val(flexSrc) ?? null;
    if (made && a === ageNow && f === flexNow) return;
    ageNow = a; flexNow = f; person.age = a; person.flexibility = f; remake();
  };
  lim.refit = () => { try { person.armMass = armMassOf(vrm); } catch (_) { person.armMass = null; } remake(); return person.armMass; };
  lim.setPerson = (p = {}) => {
    if (p.sex) person.sex = p.sex;
    if ('age' in p) ageSrc = p.age;
    if ('flexibility' in p) flexSrc = p.flexibility;
    made = false; sync();
  };
  Object.defineProperty(lim, 'person', { get: () => lim.limits?.person });
  lim.table = ARM_LIMITS;
  lim.range = opts.range || null;
  lim.enabled = opts.enabled !== false;
  if (opts.quiet) lim.quiet(true);
  lim.sync = sync;
  lim.refit(); sync();

  let stWas, actWas, nameWas = 'pose';
  lim.bearing = false;
  lim.name = () => {
    const man = ctrl?.isManeuvering ? (ctrl.charCtrl?._maneuver?.slot || ctrl._maneuver?.slot || true) : null;
    const st = man ? 'maneuver' : (ctrl?.getState?.() || 'pose'), a = man ? man : (ctrl?.getCurrentAction?.() || null);
    if (st !== stWas || a !== actWas) {
      stWas = st; actWas = a; nameWas = typeof a === 'string' ? `${st}:${a}` : st;
      lim.bearing = !!man || st === 'seated' || (typeof a === 'string' && BEARING.test(a));
    }
    return nameWas;
  };
  vrm.scene.userData.armLimits = lim;
  return lim;
}

const PARENT = { hips: null, spine: 'hips', chest: 'spine', upperChest: 'chest' };
for (const side of ['left', 'right']) {
  PARENT[side + 'Shoulder'] = 'upperChest'; PARENT[side + 'UpperArm'] = side + 'Shoulder'; PARENT[side + 'LowerArm'] = side + 'UpperArm';
  PARENT[side + 'Hand'] = side + 'LowerArm';
  PARENT[side + 'ThumbMetacarpal'] = side + 'Hand'; PARENT[side + 'ThumbProximal'] = side + 'ThumbMetacarpal'; PARENT[side + 'ThumbDistal'] = side + 'ThumbProximal';
  for (const f of FING) { PARENT[side + f + 'Proximal'] = side + 'Hand'; PARENT[side + f + 'Intermediate'] = side + f + 'Proximal'; PARENT[side + f + 'Distal'] = side + f + 'Intermediate'; }
}
