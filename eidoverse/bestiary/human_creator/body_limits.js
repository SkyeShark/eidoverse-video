import { BEARING } from './arm_limits.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const CDC = 'the CDC normal joint range study (Soucie 2011; passive; 674 people aged 2-69)';
const MORO = 'Moromizato 2016 (passive, young adults)';
const NASA = 'NASA-STD-3000 in FAA HF-STD-001 Exhibit 14.3.3.2.1 (5th-95th percentile, voluntary)';
export const BODY_LIMITS = {
  version: 1,
  soft_deg: 8,

  ground: { near: 0.012, high: 0.150, src: 'set: 12 mm: a planted sole reads 0-4 mm; 150 mm: a walk\'s swinging foot rises 60-130 mm and is inside every range; a run\'s foot comes down through its last 100 mm in three frames with the ankle keyed for the floor' },
  hip: {
    flexion: { act: { F: 123, M: 120 }, pas: [[5, 140.8, 131.1], [14, 134.9, 135.2], [32, 133.8, 130.4], [57, 130.8, 127.2]], sd: 8,
      src: `the knee bent. passive: ${CDC}; ${MORO} 130.4 | 126.7; ${NASA} M 116.5-148.0, F 118.5-145.0; active: 38 CFR Plate II 125, AAOS 120 (memory): set 10 under the passive` },
    flexion_knee_straight: { act: { F: 80, M: 72 }, pas: { F: 88, M: 80 }, sd: 10,
      src: 'the knee straight (the hamstrings): Youdas 2005 (abstract on disk: women 8 over men; the means 76 | 68 from memory); the DSHS chart 100; AAOS 90 (memory): set between' },
    extension: { act: { F: 15, M: 14.5 }, pas: [[5, 26.2, 28.3], [14, 20.5, 18.2], [32, 18.1, 17.4], [57, 16.7, 13.5]], sd: 5,
      src: `passive: ${CDC}; ${MORO} 16.1 | 17.9; AAOS 30, the DSHS chart 30 (with the pelvis tilting); active: set 3 under the passive` },
    abduction: { act: { F: 40, M: 38 }, pas: { F: 45, M: 43 }, sd: 8, src: `${NASA} M 26.8-53.5, F 27.2-55.9; 38 CFR 45; DSHS 40; ${MORO} 34.1 | 32.1 (the sources disagree: 33 against 40-45)` },
    adduction: { act: { F: 20, M: 20 }, pas: { F: 27, M: 27 }, sd: 5, src: `DSHS 20; AAOS 30 (memory); ${MORO} 13.9 | 13.7` },
    turn_out: { act: { F: 36, M: 42 }, pas: { F: 40.6, M: 46.7 }, sd: 8, src: `passive: ${MORO}; AAOS 45 (memory); active: set 4.5 under` },
    turn_in: { act: { F: 43, M: 33 }, pas: { F: 47.9, M: 37.1 }, sd: 8, src: `passive: ${MORO}; AAOS 45 (memory); active: set 4.5 under` },

    with_knee: { at: [0, 70], src: 'set: the hamstrings are slack from about 70 of knee flexion' },

    across_by: { deg: 60, src: 'set: no source on disk gives the reach between the clinical directions; with 90 a leg crossing in front of the other was let 30 inward (the bend test\'s adduction row, ML2: 29.6 against 20)' },
  },
  knee: {
    flexion: { act: { F: 135.2, M: 132.0 }, pas: [[5, 152.6, 147.8], [14, 142.3, 142.2], [32, 141.9, 137.7], [57, 137.8, 132.9]], sd: 7,
      src: `active: ${NASA} prone; passive: ${CDC}; ${MORO} 148.9 | 147.1; DSHS 150; 38 CFR 140; a full kneel 150-165 (Hefzy 1998, abstract on disk)` },
    past_straight: { act: { F: 1.6, M: 1.0 }, pas: [[5, 5.4, 1.6], [14, 2.4, 1.8], [32, 1.6, 1.0], [57, 1.2, 0.5]], sd: 3, src: `${CDC}; ${MORO} 5.3 | 2.0` },

    backward: { from: 3, by: 9, src: 'set: the passive range past straight is 1-5 (the CDC study; Moromizato 2016 5.3, SD 5.4); a knee that goes 10 back is hypermobile (Beighton); the kit\'s clips ask 2.8 at most (stairsDown); a leg solve on a nearly straight leg has been seen to ask 60-88' },

    under_weight: { to: { F: 155, M: 155 }, src: 'abstracts on disk: Zelle 2007: squatting 151.8, kneeling 156.4 (ten people; the calf meets the thigh from 130); Hemmerich 2006: squatting with the heels up 157 (SD 6; thirty people); Hefzy 1998: a full kneel 150 to 165 (five men, radiographs): set at 155. A heavy leg ends sooner, on its own calf (Escalante 1999, abstract on disk: flexion falls with rising body mass; not read from the skin yet)' },
    turn_out: { act: { F: 35, M: 35 }, pas: 8, sd: 6, src: 'the shin\'s own turn, the knee bent 90: Kapandji (memory); Almquist 2013 (abstract on disk: the same at 30 / 60 / 90, inward 40-44 % of the whole)' },
    turn_in: { act: { F: 25, M: 25 }, pas: 6, sd: 6, src: 'as turn_out' },
    turn_opens: { at: [5, 60], straight: 14, src: 'none with the knee straight (it locks: Wikipedia Knee, on disk); opens between 5 and 60 of flexion (set). STRAIGHT, A TOLERANCE: the kit\'s retargeted clips carry 7-11.7 of the leg\'s turn on a straight knee (the walk 11.7, the talk 9.9: a real shin has an outward twist of its own that a rig\'s straight rest has not): untouched to 12, eased onto 14, so that every standing clip of the kit is inside' },
    side: { act: { F: 11, M: 11 }, pas: 0, sd: 0, src: 'set: A TOLERANCE, NOT A RANGE: a knee does not bend to the side (3 degrees of give under load); the kit\'s retargeted clips carry 7-9 beside the hinge (the walk 7.7, the run 7.2, the dance 8.6): untouched to 9, eased onto 11; a jump\'s 15 is over' },
  },
  ankle: {
    up: { act: { F: 13.8, M: 12.7 }, pas: { F: 38, M: 36 }, sd: 6,
      src: `by its own muscles: ${CDC} 13.8 | 12.7; ${NASA} M 8.1-19.9, F 6.9-17.4; DSHS 20; ${MORO} 23.9 | 22.3 (pushed). Under the body's weight (a lunge): 35-45 (Bennell 1998, Konor 2012: abstracts on disk; the means from memory)` },
    down: { act: { F: 56, M: 50 }, pas: [[5, 67.1, 55.8], [14, 57.3, 52.8], [32, 62.1, 54.6], [57, 56.5, 49.4]], sd: 8, src: `passive: ${CDC}; ${MORO} 54.1 | 50.1; ${NASA} M 36.1-79.6, F 44.2-91.1; active: set 0.9 of the passive` },
    up_knee_straight: { take: 8, at: [0, 20], src: 'the calf\'s two-joint muscle: 5-10 less with the knee straight (memory): set 8, in full under 20 of knee flexion' },
  },
  foot: {
    turn_in: { act: { F: 30, M: 30 }, pas: 5, sd: 6, src: 'the sole turned inward: DSHS 30; AAOS 35 (memory)' },
    turn_out: { act: { F: 18, M: 18 }, pas: 4, sd: 5, src: 'the sole turned outward: DSHS 20; AAOS 15 (memory)' },

    yaw_in: { act: { F: 22, M: 22 }, pas: 5, sd: 0, src: 'set: no source on disk; the kit\'s clips key up to 26 inward lying on the ground' },
    yaw_out: { act: { F: 32, M: 32 }, pas: 5, sd: 0, src: 'set: no source on disk; the kit\'s standing clips key 12-30 outward (the toe-out of a stance, which a body makes at the hip and in the shin\'s own twist)' },
  },
  toes: {
    up: { act: { F: 65, M: 65 }, pas: { F: 88, M: 85 }, sd: 10, src: 'AAOS 70 (memory); about 65 is needed to walk (Hopson 1995, abstract on disk); kneeling on tucked toes about 90' },
    down: { act: { F: 35, M: 35 }, pas: { F: 45, M: 45 }, sd: 8, src: 'AAOS: the great toe 45, the others 40 (memory)' },
    side: { act: { F: 9, M: 9 }, pas: 0, sd: 0, src: 'set: A TOLERANCE: one hinge; the kit\'s clips carry up to 5.9 beside it standing and walking: untouched to 7, eased onto 9' },
  },
  trunk: {
    forward: { act: { F: 78, M: 80 }, pas: { F: 90, M: 90 }, sd: 10, src: '38 CFR 90, DSHS 90 (the trunk\'s line); AAOS 80 (memory); by level: lumbar 50-60, thoracic 20-30' },
    back: { act: { F: 28, M: 28 }, pas: { F: 35, M: 35 }, sd: 8, src: `${MORO} 28.3 | 28.2; 38 CFR 30; DSHS 25` },
    side: { act: { F: 30, M: 30 }, pas: { F: 36, M: 36 }, sd: 5, src: `38 CFR 30; DSHS 25; AAOS 35 (memory); ${MORO} 21.3 | 24.8` },
    twist: { act: { F: 40, M: 45 }, pas: { F: 48, M: 53 }, sd: 10, src: `${MORO} 43.9 | 52.2; AAOS 45 (memory); 38 CFR 30` },

    twist_bent: { keep: 0.8, src: 'Edmondston 2007 (abstract on disk): the thorax turns significantly less from end-range flexion than from a neutral or an extended sitting posture (52 people aged 18-43; the abstract gives no number): set 0.8 at the forward limit, eased in from upright; not taken from a back bent backward or to the side' },

    levels: { spine: [14, 8, 4, 2], chest: [28, 10, 14, 5], upperChest: [52, 24, 32, 44],
      src: 'L5-S1 17 forward + back, 3 to a side, 1 of twist; L3-L5 15-16 each, 6-8, 2; L1-T1: 12 a level at the lumbar-thoracic joint, 4-6 above; twist 8-9 a level above T10' },
  },
  neck: {
    forward: { act: { F: 58, M: 52 }, pas: 8, sd: 11, src: `${NASA} M 34.5-71.0, F 46.0-84.4; DSHS 50; 38 CFR 45; Youdas 1992 (abstract on disk; its means from memory): the sources disagree (45 against 65)` },
    back: { act: { F: 75, M: 72 }, pas: 10, sd: 11.5, src: `${NASA} M 65.4-103.0, F 64.9-103.0; Youdas 1992 78 | 68 at 30-39 (memory); DSHS 60; 38 CFR 45: the sources disagree` },
    side: { act: { F: 45, M: 43 }, pas: 6, sd: 8.5, src: `${NASA} M 34.9-63.5, F 37.0-63.2; Youdas 1992 43 | 41 (memory); 38 CFR 45; DSHS 45` },
    turn: { act: { F: 80, M: 76 }, pas: 8, sd: 9, src: `${NASA} M 73.3-99.6, F 74.9-108.8; 38 CFR 80; DSHS 80; Youdas 1992 72 | 67 (memory)` },
    age: { per_decade: { forward: 2, back: 5, side: 3, turn: 3 }, from_age: 30, src: 'Youdas 1992 (abstract on disk: every range falls with age; the rates from memory: 5 of extension, 3 of side bend and turn a decade)' },
    turn_bowed: { keep: 0.55, src: 'a head bowed fully turns 44 of its 80 (the two joints under the skull alone: the clinic\'s flexion-rotation test, memory; Dvorak 1992, abstract on disk, measures "rotation out of maximum flexion" as the first two vertebrae\'s own turn): the turn\'s range falls to 0.55 as the nod reaches its limit (set)' },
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
function rowOf(row, sex, age, z, over) {
  const col = sex === 'M' ? 2 : 1;
  const one = (v) => (Array.isArray(v) ? byAge(v, age, col) : (typeof v === 'object' ? v[sex === 'M' ? 'M' : 'F'] : v));
  let act = one(row.act);
  let pas = row.pas == null ? act : (typeof row.pas === 'number' ? act + row.pas : one(row.pas));
  if (Array.isArray(row.pas) && !Array.isArray(row.act)) act = act * pas / byAge(row.pas, 32, col);
  const d = z * (row.sd || 0);
  act += d; pas += d;
  if (over != null && over === over) { pas += over - act; act = over; }
  return [act, Math.max(act, pas)];
}

export function resolveBodyLimits(person = {}, table = BODY_LIMITS) {
  const sex = /^m/i.test(person.sex || '') ? 'M' : 'F';
  const age = person.age == null ? null : +person.age;
  const fx = person.flexibility;
  const pct = fx == null ? 50 : (typeof fx === 'number' ? fx : (fx.percentile ?? 50));
  const z = zOf(clamp(pct, 5, 95) / 100);
  const ov = (fx && typeof fx === 'object') ? fx : {};
  const out = { act: {}, pas: {} };
  for (const joint of ['hip', 'knee', 'ankle', 'foot', 'toes', 'trunk', 'neck']) {
    for (const [k, row] of Object.entries(table[joint])) {
      if (row.act == null) continue;
      const name = `${joint}_${k}`;
      let [a, p] = rowOf(row, sex, age, z, ov[name]);
      if (joint === 'neck' && age != null && age > table.neck.age.from_age && ov[name] == null) {
        const d = (table.neck.age.per_decade[k] || 0) * (age - table.neck.age.from_age) / 10;
        a -= d; p -= d;
      }
      out.act[name] = Math.max(0, a); out.pas[name] = Math.max(0, p);
    }
  }
  out.person = { sex, age, percentile: pct, z: +z.toFixed(3) };
  out.soft = table.soft_deg;
  out.levels = table.trunk.levels;
  out.hip_with_knee = table.hip.with_knee.at;
  out.hip_across_by = table.hip.across_by.deg;
  out.knee_under_weight = table.knee.under_weight.to[sex];
  out.knee_back = [table.knee.backward.from, table.knee.backward.by];
  out.knee_turn_opens = table.knee.turn_opens.at;
  out.knee_turn_straight = table.knee.turn_opens.straight;
  out.ankle_up_knee = table.ankle.up_knee_straight;
  out.turn_bowed = table.neck.turn_bowed.keep;
  out.twist_bent = table.trunk.twist_bent.keep;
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
const smooth01 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrapPi = (t) => (t > Math.PI ? t - 2 * Math.PI : (t <= -Math.PI ? t + 2 * Math.PI : t));
const Q = () => ({ x: 0, y: 0, z: 0, w: 1 });
function qmul(o, a, b) {
  const x = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
  const z = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
  o.x = x; o.y = y; o.z = z; o.w = w; return o;
}
function qinv(o, a) { o.x = -a.x; o.y = -a.y; o.z = -a.z; o.w = a.w; return o; }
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

const twistOf = (q, ax, ay, az) => wrapPi(2 * Math.atan2(q.x * ax + q.y * ay + q.z * az, q.w));

function toVec(out, q) {
  let x = q.x, y = q.y, z = q.z, w = q.w;
  if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = Math.hypot(x, y, z), k = s < 1e-12 ? 2 : 2 * Math.atan2(s, w) / s;
  out[0] = x * k; out[1] = y * k; out[2] = z * k; return out;
}
function fromVec(o, x, y, z) {
  const a = Math.hypot(x, y, z);
  if (a < 1e-12) { o.x = 0; o.y = 0; o.z = 0; o.w = 1; return o; }
  const s = Math.sin(0.5 * a) / a; o.x = x * s; o.y = y * s; o.z = z * s; o.w = Math.cos(0.5 * a); return o;
}

const LEG = ['UpperLeg', 'LowerLeg', 'Foot', 'Toes'];
export const BODY_JOINTS = ['spine', 'chest', 'upperChest', 'neck', 'head', ...['left', 'right'].flatMap((s) => LEG.map((n) => s + n))];

export function compileBodyLimits() {
  function bind(io) {
    const S = [];
    for (const [sd, side] of [['L', 'left'], ['R', 'right']]) {
      const j = {};
      for (const n of LEG) j[n] = io[side + n] || null;

      if (j.UpperLeg && j.LowerLeg) S.push({ sd, side, m: sd === 'R', j, knee: 0, wm: null, len: +(io.lengths?.[side]) || 1 });
    }
    const T3 = [io.spine || null, io.chest || null, io.upperChest || null];
    const N2 = [io.neck || null, io.head || null];
    const JQ = [];
    for (const n of BODY_JOINTS) if (io[n]) JQ.push(io[n]);
    const askV = new Float64Array(4 * JQ.length), endV = new Float64Array(4 * JQ.length);

    let haveEnd = false, lim = null, quiet = false, probe = null, changedAny = 0, dry = false, hw = 1, mirrored = 0;
    const share = (x, y) => (hw >= 1 ? y : x + (y - x) * hw);

    const worst = new Map(), touched = new Map();
    let what = 'pose', seen = null, wmAxial = null;
    function playing(name) {
      name = name || 'pose';
      if (name === what && seen) return;
      what = name;
      let per = worst.get(what);
      if (!per) { per = [new Map(), ...S.map(() => new Map())]; worst.set(what, per); }
      wmAxial = per[0];
      for (let i = 0; i < S.length; i++) S[i].wm = per[i + 1];
      seen = touched.get(what);
      if (!seen) { seen = [0, 0]; touched.set(what, seen); }
    }
    function over(wm, side, joint, asked, held, limit) {
      if (probe) return;
      const ex = Math.abs(asked - limit);
      let w = wm.get(joint);
      if (!w) { w = { what, side, joint, asked: 0, held: 0, limit: 0, excess: -1, frames: 0, told: false }; wm.set(joint, w); }
      w.frames++;
      if (ex > w.excess) { w.asked = asked; w.held = held; w.limit = limit; w.excess = ex; }
      if (!quiet && !w.told && ex >= 1) {
        w.told = true;
        console.warn(held === asked
          ? `[body_limits] ${what}: ${side ? side + ' ' : ''}${joint} asked ${asked.toFixed(1)}, past the limit ${limit.toFixed(1)}: NOT HELD (${side ? 'the foot is planted or the body\'s weight is on it' : 'clips are let through'})`
          : `[body_limits] ${what}: ${side ? side + ' ' : ''}${joint} asked ${asked.toFixed(1)}, held at ${held.toFixed(1)} (limit ${limit.toFixed(1)})`);
      }
    }
    const note = (k, v) => { if (probe) probe[k] = Math.round(v * 100) / 100; };

    function hold(wm, side, joint, x, lo, hi) {
      if (dry) { if (!probe && (x > hi || x < lo)) over(wm, side, joint, x, x, x > hi ? hi : lo); return x; }
      const y = share(x, soft(x, lo, hi, zone(lim.soft, hi), zone(lim.soft, -lo)));
      if (probe) return x;
      if (y !== x && (x > hi || x < lo)) over(wm, side, joint, x, y, x > hi ? hi : lo);
      return y;
    }

    const qa = Q(), qb = Q(), qc = Q(), qd = Q(), T1 = Q(), T2 = Q(), T3q = Q(), v = [0, 0, 0], w3 = [0, 0, 0];
    const rd = (o, q, m) => { o.x = q.x; o.y = m ? -q.y : q.y; o.z = m ? -q.z : q.z; o.w = q.w; return o; };

    const wr = (q, o, m) => {
      if (probe) return;
      const y = m ? -o.y : o.y, z = m ? -o.z : o.z, sg = (q.x * o.x + q.y * y + q.z * z + q.w * o.w) < 0 ? -1 : 1;
      put(q, sg * o.x, sg * y, sg * z, sg * o.w); changedAny++;
    };

    const kn = [0, 0, 0];
    function readKnee(s) {
      rd(qa, s.j.LowerLeg, s.m);
      qrot(v, qa, 0, -1, 0);
      let flex = Math.atan2(-v[2], -v[1]) / DEG;
      if (flex < -90) flex += 360;
      kn[0] = flex; kn[1] = Math.asin(clamp(v[0], -1, 1)) / DEG;
      qarc(T1, 0, -1, 0, v[0], v[1], v[2]);
      qinv(T2, T1); qmul(T2, T2, qa);
      kn[2] = twistOf(T2, 0, 1, 0) / DEG;
    }

    function mirrorKnee(s) {
      const J = s.j, flex = kn[0];
      const fb = -flex, r = s.len, m = smooth01((fb - lim.knee_back[0]) / (lim.knee_back[1] - lim.knee_back[0]));
      const k1 = fb * (2 * m - 1) * DEG, f0 = fb * DEG;
      const beta = (k) => Math.atan2(r * Math.sin(k), 1 + r * Math.cos(k));
      rd(qb, J.UpperLeg, s.m);
      qmul(T3q, qb, qa);
      if (J.Foot) { rd(qc, J.Foot, s.m); qmul(qd, T3q, qc); }
      qaxis(T1, 1, 0, 0, -(beta(k1) + beta(f0))); qmul(qb, qb, T1);
      const sb0 = kn[1] * DEG, cs0 = Math.cos(sb0);
      qarc(T1, 0, -1, 0, Math.sin(sb0), -cs0 * Math.cos(k1), -cs0 * Math.sin(k1));
      qaxis(T2, 0, 1, 0, kn[2] * DEG); qmul(qa, T1, T2);
      const ch0 = changedAny;
      wr(J.UpperLeg, qb, s.m); wr(J.LowerLeg, qa, s.m);
      if (J.Foot) { qmul(T1, qb, qa); qinv(T1, T1); qmul(qc, T1, qd); wr(J.Foot, qc, s.m); }
      mirrored += changedAny - ch0;
      if (s.wm) over(s.wm, s.side, 'knee BACKWARD (turned to the front, the foot kept)', flex, k1 / DEG, -lim.act.knee_past_straight);
      return k1 / DEG;
    }

    function leg(s, T, weight) {
      const J = s.j, side = s.side;

      readKnee(s);
      let flex = kn[0];
      const sideB = kn[1], turn = kn[2];
      note(`${side} knee`, flex); note(`${side} knee to the side`, sideB); note(`${side} knee turn out`, turn);
      if (!probe && flex < -lim.knee_back[0]) flex = mirrorKnee(s);

      const flex2 = hold(s.wm, side, flex < 0 ? 'knee past straight' : 'knee', flex, -T.knee_past_straight,
        T.knee_flexion + weight * Math.max(0, lim.knee_under_weight - T.knee_flexion));

      const side2 = dry || probe ? sideB : share(sideB, soft(sideB, -T.knee_side, T.knee_side, 2));
      if (Math.abs(sideB) > T.knee_side && !probe) over(s.wm, side, 'knee to the side', Math.abs(sideB), Math.abs(side2), T.knee_side);

      const opens = smooth01((flex2 - lim.knee_turn_opens[0]) / (lim.knee_turn_opens[1] - lim.knee_turn_opens[0]));
      const tol = lim.knee_turn_straight;
      const tOut = Math.max(tol, T.knee_turn_out * opens), tIn = Math.max(tol, T.knee_turn_in * opens);
      let turn2 = turn;
      if (dry) { if (!probe && (turn > tOut || turn < -tIn)) over(s.wm, side, turn >= 0 ? 'knee turn out' : 'knee turn in', turn, turn, turn > tOut ? tOut : -tIn); }
      else if (!probe) {
        turn2 = share(turn, soft(turn, -tIn, tOut, Math.min(lim.soft, tOut - tol + 2), Math.min(lim.soft, tIn - tol + 2)));
        if (turn2 !== turn && (turn > tOut || turn < -tIn)) over(s.wm, side, turn >= 0 ? 'knee turn out' : 'knee turn in', turn, turn2, turn > tOut ? tOut : -tIn);
      }
      if (flex2 !== flex || side2 !== sideB || turn2 !== turn) {
        const f = flex2 * DEG, sb = side2 * DEG, cs = Math.cos(sb);
        qarc(T1, 0, -1, 0, Math.sin(sb), -cs * Math.cos(f), -cs * Math.sin(f));
        qaxis(T2, 0, 1, 0, turn2 * DEG); qmul(qa, T1, T2);
        wr(J.LowerLeg, qa, s.m);
      }
      s.knee = flex2;

      rd(qb, J.UpperLeg, s.m);
      qrot(v, qb, 0, -1, 0);
      const elev = Math.acos(clamp(-v[1], -1, 1)) / DEG;
      const plane = elev > 0.5 ? Math.atan2(v[2], v[0]) / DEG : 90;
      const kb = smooth01((flex2 - lim.hip_with_knee[0]) / (lim.hip_with_knee[1] - lim.hip_with_knee[0]));
      const fwd = T.hip_flexion_knee_straight + (T.hip_flexion - T.hip_flexion_knee_straight) * kb;

      const top = reachAt(plane, T.hip_extension, T.hip_abduction, fwd, T.hip_adduction);
      note(`${side} hip raise`, elev); note(`${side} hip plane`, plane); note(`${side} hip raise limit`, top);

      if (probe) { note(`${side} hip forward`, Math.atan2(v[2], -v[1]) / DEG); note(`${side} hip out`, Math.asin(clamp(v[0], -1, 1)) / DEG); }
      const name = (plane > 45 && plane < 135) ? 'hip forward' : (plane < -45 && plane > -135 ? 'hip back' : (Math.abs(plane) <= 45 ? 'hip to the side' : 'hip across'));
      const elev2 = hold(s.wm, side, name, elev, -1e6, top);
      qarc(T1, 0, -1, 0, v[0], v[1], v[2]);
      qinv(T2, T1); qmul(T2, T2, qb);
      const rot = twistOf(T2, 0, 1, 0) / DEG;
      note(`${side} hip turn out`, rot);
      const rot2 = hold(s.wm, side, rot >= 0 ? 'hip turn out' : 'hip turn in', rot, -T.hip_turn_in, T.hip_turn_out);
      if (elev2 !== elev || rot2 !== rot) {
        const e = elev2 * DEG, p = plane * DEG, sn = Math.sin(e);
        qarc(T1, 0, -1, 0, sn * Math.cos(p), -Math.cos(e), sn * Math.sin(p));
        qaxis(T2, 0, 1, 0, rot2 * DEG); qmul(qb, T1, T2);
        wr(J.UpperLeg, qb, s.m);
      }

      if (J.Foot) {
        rd(qc, J.Foot, s.m);
        qrot(v, qc, 0, 0, 1);
        const up = Math.atan2(v[1], v[2]) / DEG, yaw = Math.asin(clamp(v[0], -1, 1)) / DEG;
        qarc(T1, 0, 0, 1, v[0], v[1], v[2]);
        qinv(T2, T1); qmul(T2, T2, qc);
        const inv = -twistOf(T2, 0, 0, 1) / DEG;
        note(`${side} ankle up`, up); note(`${side} foot yaw out`, yaw); note(`${side} sole turned in`, inv);

        const upTop = T.ankle_up + weight * Math.max(0, lim.pas.ankle_up - T.ankle_up);
        const take = lim.ankle_up_knee.take * (1 - smooth01((flex2 - lim.ankle_up_knee.at[0]) / (lim.ankle_up_knee.at[1] - lim.ankle_up_knee.at[0])));
        const lu = up >= 0 ? Math.max(4, upTop - take) : T.ankle_down, li = inv >= 0 ? T.foot_turn_in : T.foot_turn_out;

        const r = Math.hypot(up / lu, inv / li), sr = Math.min(lim.soft / Math.max(lu, li), 0.33);
        let up2 = up, inv2 = inv;
        if (r > 1 - sr) {
          const k = dry || probe ? 1 : share(1, soft(r, -9, 1, sr) / r);
          up2 = up * k; inv2 = inv * k;
          if (r > 1) {
            if (Math.abs(up / lu) >= Math.abs(inv / li)) over(s.wm, side, up >= 0 ? 'ankle up' : 'ankle down', Math.abs(up), Math.abs(up2), lu * Math.abs(up / lu) / r);
            else over(s.wm, side, inv >= 0 ? 'sole turned in' : 'sole turned out', Math.abs(inv), Math.abs(inv2), li * Math.abs(inv / li) / r);
          }
        }
        const yaw2 = hold(s.wm, side, yaw >= 0 ? 'foot yaw out' : 'foot yaw in', yaw, -T.foot_yaw_in, T.foot_yaw_out);
        if (up2 !== up || inv2 !== inv || yaw2 !== yaw) {
          const u = up2 * DEG, yw = yaw2 * DEG, cy = Math.cos(yw);
          qarc(T1, 0, 0, 1, Math.sin(yw), cy * Math.sin(u), cy * Math.cos(u));
          qaxis(T2, 0, 0, 1, -inv2 * DEG); qmul(qc, T1, T2);
          wr(J.Foot, qc, s.m);
        }
      }

      if (J.Toes) {
        rd(qd, J.Toes, s.m);
        const t = -twistOf(qd, 1, 0, 0) / DEG;
        qaxis(T1, 1, 0, 0, t * DEG); qmul(T2, T1, qd);
        toVec(w3, T2);
        const off = Math.hypot(w3[0], w3[1], w3[2]) / DEG;
        note(`${side} toes up`, t); note(`${side} toes off their hinge`, off);
        const t2 = hold(s.wm, side, t >= 0 ? 'toes up' : 'toes down', t, -T.toes_down, T.toes_up + weight * Math.max(0, lim.pas.toes_up - T.toes_up));
        const off2 = dry || probe ? off : share(off, soft(off, -1e6, T.toes_side, 2));
        if (t2 !== t || off2 !== off) {
          const k = off > 1e-6 ? off2 / off : 1;
          fromVec(T2, w3[0] * k, w3[1] * k, w3[2] * k);
          qaxis(T1, 1, 0, 0, -t2 * DEG); qmul(qd, T1, T2);
          wr(J.Toes, qd, s.m);
        }
      }
    }

    function reachAt(p, back, out, fwd, across) {
      const by = lim.hip_across_by;
      let a, b, t;
      if (p >= 0 && p <= 90) { a = out; b = fwd; t = p / 90; }
      else if (p > 90) { a = fwd; b = across; t = (p - 90) / by; }
      else if (p >= -90) { a = back; b = out; t = (p + 90) / 90; }
      else { a = across; b = back; t = (p + 90 + by) / by; }
      return a + (b - a) * smooth01(t);
    }

    const cq = [Q(), Q(), Q()], cs = [Q(), Q(), Q()], ct = [0, 0, 0], csv = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], WQ = Q(), WS = Q();
    const whole = [0, 0, 0];
    function readChain(n) {
      WQ.x = 0; WQ.y = 0; WQ.z = 0; WQ.w = 1;
      for (let i = 0; i < n; i++) qmul(WQ, WQ, cq[i]);
      qrot(v, WQ, 0, 1, 0);
      qarc(WS, 0, 1, 0, v[0], v[1], v[2]);
      toVec(w3, WS);
      whole[0] = w3[0] / DEG; whole[1] = -w3[2] / DEG;
      qinv(T1, WS); qmul(T1, T1, WQ);
      whole[2] = twistOf(T1, 0, 1, 0) / DEG;
    }

    function splitChain(n) {
      for (let i = 0; i < n; i++) {
        qrot(v, cq[i], 0, 1, 0);
        qarc(cs[i], 0, 1, 0, v[0], v[1], v[2]);
        toVec(csv[i], cs[i]);
        qinv(T1, cs[i]); qmul(T1, T1, cq[i]);
        ct[i] = twistOf(T1, 0, 1, 0);
      }
    }

    function scaleChain(n, ks, kt) {
      for (let i = 0; i < n; i++) {
        fromVec(T1, csv[i][0] * ks, 0, csv[i][2] * ks);
        qaxis(T2, 0, 1, 0, ct[i] * kt);
        qmul(cq[i], T1, T2);
      }
    }
    const bendRatio = (F, B, Sd) => Math.hypot(whole[0] / (whole[0] >= 0 ? F : B), whole[1] / Sd);

    function holdChain(n, wm, names, F, B, Sd, twOf) {
      readChain(n);
      const r = bendRatio(F, B, Sd), sr = lim.soft / Math.max(F, B, Sd);
      let ks = 1, kt = 1, changed = false;
      const f0 = whole[0], s0 = whole[1], t0 = whole[2];
      if (r > 1 - sr) {
        const r2 = dry || probe ? r : soft(r, -9, 1, sr);
        if (r > 1) {
          const k = r2 / r;
          if (Math.abs(f0 / (f0 >= 0 ? F : B)) >= Math.abs(s0 / Sd)) over(wm, '', f0 >= 0 ? names[0] : names[1], Math.abs(f0), Math.abs(f0 * k), (f0 >= 0 ? F : B) * Math.abs(f0 / (f0 >= 0 ? F : B)) / r);
          else over(wm, '', names[2], Math.abs(s0), Math.abs(s0 * k), Sd * Math.abs(s0 / Sd) / r);
        }
        if (r2 !== r) {
          splitChain(n);
          let lo = 0, hi = 1;
          for (let it = 0; it < 24; it++) {
            ks = 0.5 * (lo + hi);
            scaleChain(n, ks, 1); readChain(n);
            if (bendRatio(F, B, Sd) > r2) hi = ks; else lo = ks;
          }
          ks = lo; scaleChain(n, ks, 1); readChain(n);
          changed = true;
        }
      }
      const Tw = twOf(bendRatio(F, B, Sd));
      const tw = whole[2], tw2 = hold(wm, '', names[3], tw, -Tw, Tw);
      if (tw2 !== tw) {
        if (!changed) splitChain(n);
        let lo = 0, hi = 1;
        for (let it = 0; it < 24; it++) {
          kt = 0.5 * (lo + hi);
          scaleChain(n, ks, kt); readChain(n);
          if (Math.abs(whole[2]) > Math.abs(tw2)) hi = kt; else lo = kt;
        }
        kt = lo; scaleChain(n, ks, kt); readChain(n);
        changed = true;
      }
      return changed;
    }

    const part = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], cap = [0, 0, 0], BN = ['spine', 'chest', 'upperChest'];
    function dealTrunk(wm) {
      splitChain(3);
      let changed = false;
      for (let c = 0; c < 3; c++) {
        let any = false;
        for (let i = 0; i < 3; i++) {
          const L = lim.levels[BN[i]];
          part[i][c] = (c === 0 ? csv[i][0] : (c === 1 ? -csv[i][2] : ct[i])) / DEG;
          cap[i] = c === 0 ? (part[i][c] >= 0 ? L[0] : L[1]) : (c === 1 ? L[2] : L[3]);
          if (Math.abs(part[i][c]) > cap[i] - 3) any = true;
        }
        if (!any) continue;
        let carry = 0;
        for (let i = 0; i < 3; i++) {
          const x = part[i][c] + carry, y = soft(x, -(c === 0 ? lim.levels[BN[i]][1] : cap[i]), c === 0 ? lim.levels[BN[i]][0] : cap[i], 3);
          if (y !== part[i][c] && Math.abs(part[i][c]) > cap[i] && carry === 0) over(wm, '', `${BN[i]} alone ${c === 0 ? (part[i][c] >= 0 ? 'forward' : 'back') : (c === 1 ? 'to the side' : 'twist')}`, Math.abs(part[i][c]), Math.abs(y), cap[i]);
          carry = x - y; part[i][c] = y;
        }
        for (let i = 2; i >= 0 && Math.abs(carry) > 1e-9; i--) {
          const x = part[i][c] + carry, y = soft(x, -(c === 0 ? lim.levels[BN[i]][1] : cap[i]), c === 0 ? lim.levels[BN[i]][0] : cap[i], 3);
          carry = x - y; part[i][c] = y;
        }
        for (let i = 0; i < 3; i++) {
          if (c === 0) csv[i][0] = part[i][c] * DEG; else if (c === 1) csv[i][2] = -part[i][c] * DEG; else ct[i] = part[i][c] * DEG;
        }
        changed = true;
      }
      if (changed) scaleChain(3, 1, 1);
      return changed;
    }
    function trunk(T) {
      if (!T3[0] || !T3[1] || !T3[2]) return;
      for (let i = 0; i < 3; i++) { const q = T3[i]; cq[i].x = q.x; cq[i].y = q.y; cq[i].z = q.z; cq[i].w = q.w; }
      if (probe) {
        readChain(3); note('trunk forward', whole[0]); note('trunk to the left', whole[1]); note('trunk twist to the left', whole[2]);
        splitChain(3);
        for (let i = 0; i < 3; i++) { note(`${BN[i]} forward`, csv[i][0] / DEG); note(`${BN[i]} to the left`, -csv[i][2] / DEG); note(`${BN[i]} twist`, ct[i] / DEG); }
        return;
      }

      let ch = holdChain(3, wmAxial, ['trunk forward', 'trunk back', 'trunk to the side', 'trunk twist'], T.trunk_forward, T.trunk_back, T.trunk_side,
        () => T.trunk_twist * (1 - (1 - lim.twist_bent) * smooth01(Math.max(0, whole[0]) / T.trunk_forward)));
      if (!dry && lim.deal) ch = dealTrunk(wmAxial) || ch;
      if (ch) for (let i = 0; i < 3; i++) wr(T3[i], cq[i], false);
    }
    function neck(T) {
      if (!N2[0] || !N2[1]) return;
      for (let i = 0; i < 2; i++) { const q = N2[i]; cq[i].x = q.x; cq[i].y = q.y; cq[i].z = q.z; cq[i].w = q.w; }
      if (probe) { readChain(2); note('head nod down', whole[0]); note('head tilt to the left', whole[1]); note('head turn to the left', whole[2]); return; }
      const keep = lim.turn_bowed;
      const ch = holdChain(2, wmAxial, ['head nod down', 'head raised', 'head tilt', 'head turn'], T.neck_forward, T.neck_back, T.neck_side,
        (r) => T.neck_turn * (1 - (1 - keep) * smooth01(r)));
      if (ch) for (let i = 0; i < 2; i++) wr(N2[i], cq[i], false);
    }

    const api = {
      legs: S,
      setLimits(res) { lim = res; if (lim.deal === undefined) lim.deal = false; },
      get limits() { return lim; },
      get mirrored() { return mirrored; },

      guard() {
        if (!lim || probe) return 0;
        const c0 = changedAny;
        for (let i = 0; i < S.length; i++) {
          readKnee(S[i]);
          if (kn[0] < -lim.knee_back[0]) mirrorKnee(S[i]);
        }
        return changedAny - c0;
      },

      run(st = {}) {
        if (!lim) return 0;
        changedAny = 0; mirrored = 0;
        const T = st.passive ? lim.pas : lim.act;

        dry = !st.held && (!!st.free || !!st.passive);
        trunk(T);
        dry = !!st.free && !st.held;
        neck(T);
        for (let i = 0; i < S.length; i++) {

          const s = S[i], g = clamp(+(s.sd === 'L' ? (st.groundL ?? (st.plantedL ? 1 : 0)) : (st.groundR ?? (st.plantedR ? 1 : 0))) || 0, 0, 1);
          dry = !st.held && (!!st.free || !!st.passive || g >= 1);
          hw = st.held || dry ? 1 : 1 - g;
          leg(s, T, st.passive ? 1 : g);
        }
        dry = false; hw = 1;
        if (seen) { seen[0]++; if (changedAny) seen[1]++; }
        return changedAny;
      },

      read() {
        if (!lim) return {};
        probe = {};
        trunk(lim.act); neck(lim.act);
        for (let i = 0; i < S.length; i++) { const k = S[i].knee; leg(S[i], lim.act, false); S[i].knee = k; }
        const out = probe;
        probe = null;
        return out;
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
      touched() { return Object.fromEntries([...touched].map(([k, v]) => [k, { frames: v[0], touched: v[1] }])); },
      clearReport() { worst.clear(); touched.clear(); seen = null; playing(what); },
    };
    playing('pose');
    return api;
  }
  return { bind };
}

export function bodyIoOf(vrm) {
  const io = {}, N = (n) => vrm.humanoid.getNormalizedBoneNode(n);
  for (const n of ['hips', ...BODY_JOINTS]) { const o = N(n); if (o) io[n] = o.quaternion; }

  io.lengths = {};
  for (const side of ['left', 'right']) {
    const k = N(side + 'LowerLeg'), f = N(side + 'Foot');
    if (k && f && k.position.length() > 1e-6) io.lengths[side] = f.position.length() / k.position.length();
  }
  return io;
}

export function installFreshLegs(vrm, ctrl) {
  const hum = vrm?.humanoid;
  if (!hum || !ctrl) return null;
  const FQ = ['left', 'right'].flatMap((s) => ['UpperLeg', 'LowerLeg', 'Foot'].map((n) => hum.getNormalizedBoneNode(s + n)?.quaternion)).filter(Boolean);
  const clip = new Float64Array(4 * FQ.length), end = new Float64Array(4 * FQ.length);
  const fresh = { enabled: true, restored: 0, frames: 0 };
  const take = (to) => { for (let i = 0, k = 0; i < FQ.length; i++, k += 4) { const q = FQ[i]; to[k] = q.x; to[k + 1] = q.y; to[k + 2] = q.z; to[k + 3] = q.w; } };
  const is = (q, a, k) => q.x === a[k] && q.y === a[k + 1] && q.z === a[k + 2] && q.w === a[k + 3];
  let haveEnd = false, mixer = null;

  const upd = hum.update.bind(hum);
  hum.update = (...a) => { take(end); haveEnd = true; return upd(...a); };
  fresh.wrap = () => {
    const mx = ctrl.charCtrl?._mixer || ctrl._mixer || null;
    if (!mx || mx === mixer || typeof mx.update !== 'function') return;
    mixer = mx;
    const mu = mx.update;
    take(clip);
    mx.update = function (dt) {
      let given = 0;
      if (fresh.enabled && haveEnd) {
        for (let i = 0, k = 0; i < FQ.length; i++, k += 4) {
          const q = FQ[i];
          if (is(q, end, k) && !is(q, clip, k)) { put(q, clip[k], clip[k + 1], clip[k + 2], clip[k + 3]); given |= 1 << i; }
        }
      }
      const r = mu.call(this, dt);

      if (given) for (let i = 0, k = 0; i < FQ.length; i++, k += 4) if ((given >> i) & 1 && is(FQ[i], clip, k)) fresh.restored++;
      take(clip);
      fresh.frames++;
      return r;
    };
  };
  fresh.wrap();
  return fresh;
}
export function installBodyLimits(vrm, ctrl, opts = {}) {
  if (opts === false || !vrm?.humanoid || !ctrl) return null;
  const lim = compileBodyLimits().bind(bodyIoOf(vrm));

  lim.fresh = opts.fresh === false ? null : installFreshLegs(vrm, ctrl);
  lim.kneeGuard = opts.knee_guard !== false;
  const person = { sex: opts.sex || 'F', age: null, flexibility: null };
  const val = (x) => (typeof x === 'function' ? x() : x);
  let ageSrc = opts.age ?? null, flexSrc = opts.flexibility ?? null, ageNow, flexNow, made = false;

  const remake = () => { const r = resolveBodyLimits(person); r.deal = opts.deal === true; lim.setLimits(r); made = true; };
  const sync = () => {
    const a = val(ageSrc) ?? null, f = val(flexSrc) ?? null;
    if (made && a === ageNow && f === flexNow) return;
    ageNow = a; flexNow = f; person.age = a; person.flexibility = f; remake();
  };
  lim.setPerson = (p = {}) => {
    if (p.sex) person.sex = p.sex;
    if ('age' in p) ageSrc = p.age;
    if ('flexibility' in p) flexSrc = p.flexibility;
    made = false; sync();
  };
  Object.defineProperty(lim, 'person', { get: () => lim.limits?.person });
  lim.table = BODY_LIMITS;
  lim.range = opts.range || null;
  lim.clips = opts.clips === 'free' ? 'free' : 'hold';
  lim.enabled = opts.enabled !== false;
  lim.posed = false;
  if (opts.quiet) lim.quiet(true);
  lim.sync = sync;
  sync();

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
  const st = { passive: false, plantedL: false, plantedR: false, groundL: 0, groundR: 0, held: false, free: false };
  const prev = ctrl.onPreVrmUpdate;
  const NEAR = BODY_LIMITS.ground.near, HIGH = BODY_LIMITS.ground.high;
  let plantT = NaN;
  ctrl.onPreVrmUpdate = (dt) => {
    if (lim.enabled) lim.keep();
    if (prev) prev(dt);
    lim.fresh?.wrap();
    if (!lim.enabled) return;
    sync();
    lim.playing(lim.name());

    const pl = vrm.scene.userData.stancePlant, sp = pl?.last, gnd = !!pl && pl.t !== plantT && !!sp;
    plantT = pl ? pl.t : NaN;
    st.passive = lim.range === 'passive' || (lim.range !== 'active' && lim.bearing);
    st.groundL = gnd ? (sp.plantedL ? 1 : 1 - smooth01((sp.cL - sp.d - NEAR) / (HIGH - NEAR))) : 0;
    st.groundR = gnd ? (sp.plantedR ? 1 : 1 - smooth01((sp.cR - sp.d - NEAR) / (HIGH - NEAR))) : 0;
    st.plantedL = st.groundL >= 1; st.plantedR = st.groundR >= 1;
    st.held = !!lim.posed;
    st.free = lim.clips === 'free';
    lim.run(st);
  };

  const hum = vrm.humanoid, upd = hum.update.bind(hum);
  hum.update = (...a) => { if (lim.enabled) { if (lim.kneeGuard) lim.guard(); lim.close(); } return upd(...a); };
  vrm.scene.userData.bodyLimits = lim;
  return lim;
}
