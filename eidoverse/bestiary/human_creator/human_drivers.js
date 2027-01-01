import { installStand } from './human_stand.js';
import { installWays } from './human_ways.js';
import { armDriversSteps } from './arm_drivers.js';
import { due, through } from './human_slices.js';
import { STANCE } from './human_age.js';
import { installBodyLimits } from './body_limits.js';
import { kneePadSteps } from './knee_pads.js';

const THREE = globalThis.THREE;

const VRM_OF = { hand_L: 'leftHand', hand_R: 'rightHand', foot_L: 'leftFoot', foot_R: 'rightFoot',
                 upperarm_L: 'leftUpperArm', upperarm_R: 'rightUpperArm', thigh_L: 'leftUpperLeg', thigh_R: 'rightUpperLeg' };
export function driveTwists(vrm, tw) {
  for (const [name, r] of Object.entries(tw)) {
    const node = vrm.scene.getObjectByName(name);
    const src = vrm.humanoid.getNormalizedBoneNode(VRM_OF[r.source]);
    if (!node || !src) continue;
    const q = src.quaternion, a = r.axis_local;
    let tau = 2 * Math.atan2(q.x * a[0] + q.y * a[1] + q.z * a[2], q.w);
    tau = Math.atan2(Math.sin(tau), Math.cos(tau));
    node.quaternion.setFromAxisAngle(new THREE.Vector3(a[0], a[1], a[2]), r.gain * tau);
  }
}

export function openArms(vrm, deg) {
  if (!deg) return;
  for (const [side, sg] of [['left', 1], ['right', -1]]) {
    const n = vrm.humanoid.getNormalizedBoneNode(side + 'UpperArm');
    if (!n) continue;
    const dir = new THREE.Vector3(sg, 0, 0).applyQuaternion(n.quaternion);
    const hang = Math.asin(Math.max(-1, Math.min(1, -dir.y))) * 180 / Math.PI;
    const w = Math.max(0, Math.min(1, (hang - 30) / 30));
    if (w <= 0) continue;
    n.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sg * deg * w * Math.PI / 180));
  }
}

export function applyHandRest(vrm, rest) {
  let n = 0;
  for (const [bone, q] of Object.entries(rest?.joints || {})) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone);
    if (!node) continue;
    node.quaternion.set(q[0], q[1], q[2], q[3]);
    n += 1;
  }
  return n;
}

export function installSpineSplit(vrm, split) {
  const hum = vrm?.humanoid;
  if (!hum || !split || hum.__hb1SpineSplit) return 0;
  const pairs = [];
  for (const [name, r] of Object.entries(split)) {
    const node = vrm.scene.getObjectByName(name), src = vrm.scene.getObjectByName(r.source);
    if (!node || !src || !(r.share > 0 && r.share < 1)) continue;
    pairs.push({ node, src, s: r.share });
  }
  if (!pairs.length) return 0;

  const I = new THREE.Quaternion(), d = new THREE.Quaternion();
  const orig = hum.update.bind(hum);
  hum.update = (...args) => {
    orig(...args);
    for (const p of pairs) {
      d.copy(p.src.quaternion);
      p.node.quaternion.copy(I).slerp(d, p.s);
      p.src.quaternion.copy(I).slerp(d, 1 - p.s);
    }
  };
  hum.__hb1SpineSplit = true; vrm.scene.userData.spineSplit = Object.fromEntries(pairs.map((p) => [p.node.name, p.s]));
  return pairs.length;
}

export function installStance(vrm, amount) {
  const hum = vrm?.humanoid, at = (n) => vrm.scene.getObjectByName(n);
  if (!hum || hum.__stance || typeof amount !== 'function') return false;
  const back = Object.entries(STANCE.BACK).map(([n, d]) => ({ node: at(n), d })), neck = at('neck_01'), head = at('head'), side = [['L', -1], ['R', 1]].map(([s, k]) => ({ k, clav: at('clavicle_' + s), arm: at('upperarm_' + s) }));
  if (back.some((b) => !b.node) || !neck || !head || side.some((s) => !s.clav || !s.arm)) return false;
  const q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const turn = (node, axis, deg) => node.quaternion.premultiply(q.setFromAxisAngle(axis, deg * Math.PI / 180));
  const orig = hum.update.bind(hum);
  hum.update = (...args) => {
    orig(...args);
    const s = amount();
    if (!(s > 0)) return;
    let sum = 0;
    for (const b of back) { turn(b.node, X, b.d * s); sum += b.d * s; }
    turn(neck, X, STANCE.NECK * s);
    turn(head, X, -(sum + STANCE.NECK * s));
    for (const p of side) { turn(p.clav, Y, p.k * STANCE.SHOULDER * s); turn(p.arm, Y, -p.k * STANCE.SHOULDER * s); turn(p.arm, X, -sum); }
  };
  hum.__stance = true; vrm.scene.userData.stance = amount;
  return true;
}

const _q1 = () => new (globalThis.THREE.Quaternion)();

function turnWorld(b, R) {
  const qw = b.getWorldQuaternion(_q1());
  const qp = b.parent ? b.parent.getWorldQuaternion(_q1()) : _q1();
  const nq = R.clone().multiply(qw);
  b.quaternion.copy(qp.invert().multiply(nq));
  b.updateMatrixWorld(true);
}
function solveLeg(g, target) {
  const T = globalThis.THREE;
  const H = g.thigh.getWorldPosition(new T.Vector3());
  const K = g.shin.getWorldPosition(new T.Vector3());
  const A = g.foot.getWorldPosition(new T.Vector3());
  const footQ = g.foot.getWorldQuaternion(new T.Quaternion());
  const l1 = K.distanceTo(H), l2 = A.distanceTo(K);
  const d = Math.min(target.distanceTo(H), l1 + l2 - 1e-5);
  const u = K.clone().sub(H), w = A.clone().sub(K);
  let axis = new T.Vector3().crossVectors(u, w);
  if (axis.lengthSq() < 1e-12) axis = new T.Vector3(1, 0, 0).applyQuaternion(g.thigh.getWorldQuaternion(new T.Quaternion()));
  axis.normalize();
  const cosNow = Math.max(-1, Math.min(1, u.clone().negate().normalize().dot(w.clone().normalize())));
  const cosNew = Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)));
  const dKnee = Math.acos(cosNow) - Math.acos(cosNew);
  if (Math.abs(dKnee) > 1e-7) turnWorld(g.shin, new T.Quaternion().setFromAxisAngle(axis, dKnee));
  const A2 = g.foot.getWorldPosition(new T.Vector3());
  const from = A2.sub(H).normalize(), to = target.clone().sub(H).normalize();
  turnWorld(g.thigh, new T.Quaternion().setFromUnitVectors(from, to));
  const sq = g.shin.getWorldQuaternion(new T.Quaternion());
  g.foot.quaternion.copy(sq.invert().multiply(footQ));
  g.foot.updateMatrixWorld(true);
}

const plainRows = (a) => (a.isInterleavedBufferAttribute || a.normalized || a.itemSize !== 3 || !(a.array instanceof Float32Array) ? null : a.array);
export function installStancePlant(vrm, ctrl, opts = {}) { return through(stancePlantSteps(vrm, ctrl, opts)); }
function* stancePlantSteps(vrm, ctrl, opts = {}) {
  const THREE = globalThis.THREE;
  const cc = ctrl?.charCtrl;
  if (opts === false || !vrm?.humanoid || !ctrl || !cc) return null;

  const P = { BAND: 0.035, CELL: 0.004, FLAT: 0.010, V_PLANT: 0.6, V_REL: [0.75, 1.5], V_REL_K: 0.95, V_REL_FLAT: 2.0,
    TOUCH: 0.004, LIFT: 0.006, PAIR: 0.012, LAND: 0.010, POP: 0.40, RATE_UP: 0.06, V_UP: 0.30, SINK: 0.36, TAU: 0.10,
    GAP_WAIT: 0.10, HOLD_RISE: 0.036, NEAR: 0.040, FADE: 0.15, MAX_DROP: 0.060, MAX_LIFT: 0.020, MAX_RAISE: 0.080,
    MAX_ROLL: 0.52, ROLL_TAU: 0.05, STEEP: [1.0, 2.0], SWING_V: [0.6, 1.5], SWING_CLEAR: 0.006, LOCK_SPARE: 0.001,
    LOCK_MAX: 0.060, TIE: 0.003, FOOTW: 0.5, SOFT: 2.0, SOFT_TAU: 0.05, SOFT_END: 0.010, RAISE_DOWN: 0.15, EVEN_T: 1.0,
    EVEN_MAX: 0.020, EVEN_RATE: 0.25, ...opts };
  const N = (n) => vrm.humanoid.getNormalizedBoneNode(n), Rw = (n) => vrm.humanoid.getRawBoneNode(n);

  const meshes = (opts.meshes || []).filter((m) => m?.isSkinnedMesh);
  const bands = new Map();
  if (!meshes.length) {
    const chain = { L: new Set(), R: new Set() };
    for (const [s, side] of [['L', 'left'], ['R', 'right']]) Rw(side + 'Foot')?.traverse((o) => chain[s].add(o));
    const shown = (o) => { for (let p = o; p; p = p.parent) { if (p.visible === false) return false; if (p === vrm.scene) break; } return true; };
    const cand = [], all = [];
    vrm.scene.traverse((m) => { if (m.isSkinnedMesh) all.push(m); });
    for (const m of all) {
      const g = m.geometry, pos = g?.attributes?.position, si = g?.attributes?.skinIndex, sw = g?.attributes?.skinWeight;
      if (!m.skeleton || !pos || !si || !sw || !shown(m)) continue;
      if (due(1)) yield;
      const drawn = new Uint8Array(pos.count);
      if (g.index) {
        const ix = g.index.array, s0 = Math.max(0, g.drawRange.start || 0);
        const s1 = Math.min(ix.length, Number.isFinite(g.drawRange.count) ? s0 + g.drawRange.count : ix.length);
        for (let k = s0; k < s1; k++) drawn[ix[k]] = 1;
      } else drawn.fill(1);
      const on = { L: m.skeleton.bones.map((b) => chain.L.has(b)), R: m.skeleton.bones.map((b) => chain.R.has(b)) };
      const lo = { L: Infinity, R: Infinity }, Y = plainRows(pos);
      for (let i = 0; i < pos.count; i++) {
        if (!drawn[i]) continue;
        const y = Y ? Y[3 * i + 1] : pos.getY(i);
        if (y >= lo.L && y >= lo.R) continue;
        for (const s of ['L', 'R']) {
          if (y >= lo[s]) continue;
          let w = 0;
          for (let c = 0; c < 4; c++) if (on[s][si.getComponent(i, c)]) w += sw.getComponent(i, c);
          if (w >= P.FOOTW) lo[s] = y;
        }
      }
      cand.push({ m, drawn, lo });
    }
    const low = { L: Math.min(...cand.map((c) => c.lo.L)), R: Math.min(...cand.map((c) => c.lo.R)) };
    for (const c of cand) {
      const pick = (s) => (Number.isFinite(low[s]) && c.lo[s] <= low[s] + P.TIE ? low[s] : null);
      const b = { L: pick('L'), R: pick('R'), drawn: c.drawn };
      if (b.L !== null || b.R !== null) { meshes.push(c.m); bands.set(c.m, b); }
    }
  }
  if (!meshes.length) return null;
  const feet = {};
  for (const [s, side] of [['L', 'left'], ['R', 'right']]) {
    const g = { thigh: N(side + 'UpperLeg'), shin: N(side + 'LowerLeg'), foot: N(side + 'Foot'), ankle: Rw(side + 'Foot'),
      ball: Rw(side + 'Toes') || Rw(side + 'Foot'), pts: [], c: 0, ground: 0, planted: false, fresh: false, heelOff: false,
      slow: false, vb: 0, clear: 0, prevB: null, raise: 0, roll: 0, shift: 0, rest: null, low: new THREE.Vector3(),
      soft: false, hold: 0 };
    if (!g.thigh || !g.shin || !g.foot || !g.ankle) return null;
    feet[s] = g;
  }

  for (const m of meshes) {
    const pos = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    const band = bands.get(m) || null, V = plainRows(pos);
    let lo = Infinity;
    if (due(1)) yield;
    if (!band) for (let i = 0; i < pos.count; i++) lo = Math.min(lo, pos.getY(i));
    const cells = new Map();
    for (let i = 0; i < pos.count; i++) {
      const y = V ? V[3 * i + 1] : pos.getY(i);
      const x = V ? V[3 * i] : pos.getX(i), z = V ? V[3 * i + 2] : pos.getZ(i), s = x > 0 ? 'L' : 'R';
      if (band ? (!band.drawn[i] || band[s] === null || y > band[s] + P.BAND) : y > lo + P.BAND) continue;
      const key = `${s}${Math.floor(x / P.CELL)},${Math.floor(y / P.CELL)},${Math.floor(z / P.CELL)}`;
      const c = cells.get(key);
      if (!c || y < c.y) cells.set(key, { i, y, s });
    }
    for (const s of ['L', 'R']) {
      const ids = [...cells.values()].filter((c) => c.s === s).map((c) => c.i);
      if (!ids.length) continue;
      const used = new Map();
      const V = new Float32Array(3 * ids.length), J = new Uint16Array(4 * ids.length), W = new Float32Array(4 * ids.length);
      ids.forEach((i, k) => {
        V.set([pos.getX(i), pos.getY(i), pos.getZ(i)], 3 * k);
        const w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], j = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)];
        const tot = w[0] + w[1] + w[2] + w[3] || 1;
        for (let c = 0; c < 4; c++) {
          if (w[c] <= 0) continue;
          if (!used.has(j[c])) used.set(j[c], used.size);
          J[4 * k + c] = used.get(j[c]);
          W[4 * k + c] = w[c] / tot;
        }
      });
      feet[s].pts.push({ m, n: ids.length, ids, V, J, W, bones: [...used.keys()], K: new Float32Array(12 * used.size) });
    }
  }
  const _M = new THREE.Matrix4(), _pre = new THREE.Matrix4();

  const lowest = (g) => {
    let lo = Infinity, at = null, ak = -1;
    for (const p of g.pts) {
      const m = p.m, sk = m.skeleton;
      _pre.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse);
      p.bones.forEach((bi, k) => {
        _M.multiplyMatrices(_pre, sk.bones[bi].matrixWorld).multiply(sk.boneInverses[bi]).multiply(m.bindMatrix);
        const e = _M.elements, o = 12 * k;
        p.K[o] = e[1]; p.K[o + 1] = e[5]; p.K[o + 2] = e[9]; p.K[o + 3] = e[13];
        p.K[o + 4] = e[0]; p.K[o + 5] = e[4]; p.K[o + 6] = e[8]; p.K[o + 7] = e[12];
        p.K[o + 8] = e[2]; p.K[o + 9] = e[6]; p.K[o + 10] = e[10]; p.K[o + 11] = e[14];
      });
      const { V, J, W, K, n } = p;
      for (let k = 0; k < n; k++) {
        const x = V[3 * k], y = V[3 * k + 1], z = V[3 * k + 2];
        let h = 0;
        for (let c = 0; c < 4; c++) {
          const w = W[4 * k + c];
          if (w === 0) continue;
          const o = 12 * J[4 * k + c];
          h += w * (K[o] * x + K[o + 1] * y + K[o + 2] * z + K[o + 3]);
        }
        if (h < lo) { lo = h; at = p; ak = k; }
      }
    }
    if (at) {
      const { V, J, W, K } = at, x = V[3 * ak], y = V[3 * ak + 1], z = V[3 * ak + 2];
      let px = 0, pz = 0;
      for (let c = 0; c < 4; c++) {
        const w = W[4 * ak + c];
        if (w === 0) continue;
        const o = 12 * J[4 * ak + c];
        px += w * (K[o + 4] * x + K[o + 5] * y + K[o + 6] * z + K[o + 7]);
        pz += w * (K[o + 8] * x + K[o + 9] * y + K[o + 10] * z + K[o + 11]);
      }
      g.low.set(px, lo, pz);
    }
    return lo;
  };

  const sk = meshes[0].skeleton;
  const bindY = (bone) => { const k = sk?.bones.indexOf(bone) ?? -1; return k < 0 ? null : new THREE.Matrix4().copy(sk.boneInverses[k]).invert().elements[13]; };
  for (const g of Object.values(feet)) {
    const ya = bindY(g.ankle), yb = bindY(g.ball);
    g.rest = ya != null && yb != null ? ya - yb : null;
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(), ax = new THREE.Vector3();
  const _qr = new THREE.Quaternion();
  const count = (g) => g.pts.reduce((x, p) => x + p.n, 0);

  const bonesOf = (gs) => [...new Set(gs.flatMap((g) => g.pts.flatMap((p) => p.bones.map((bi) => p.m.skeleton.bones[bi]))))].filter(Boolean);
  const F = Object.values(feet);
  const soleBones = bonesOf(F);
  for (const [s, g] of Object.entries(feet)) {
    g.s = s; g.bones = bonesOf([g]); g.aw = new THREE.Vector3(); g.bw = new THREE.Vector3();
    g.thigh.updateWorldMatrix(true, true);
    const pK = g.shin.getWorldPosition(new THREE.Vector3());
    g.len = g.thigh.getWorldPosition(new THREE.Vector3()).distanceTo(pK) + pK.distanceTo(g.foot.getWorldPosition(new THREE.Vector3()));
    g.cr = 0; g.lkc = null;
  }

  const pivotFor = (g, under, upMin = 0) => {
    const fx = g.bw.x - g.aw.x, fz = g.bw.z - g.aw.z, fl = Math.hypot(fx, fz);
    if (fl < 1e-4) return null;
    const ux = fx / fl, uz = fz / fl;
    const f = (g.low.x - g.aw.x) * ux + (g.low.z - g.aw.z) * uz, y0 = g.low.y - g.aw.y;
    if (f < 0.005 || y0 > -1e-4) return null;
    const full = Math.max(0, Math.min(P.MAX_ROLL,
      Math.atan2(f, y0) - Math.acos(Math.max(-1, Math.min(1, (y0 + under) / Math.hypot(y0, f))))));
    g.thigh.getWorldPosition(a);
    g.foot.getWorldPosition(b);
    const hf = (a.x - b.x) * ux + (a.z - b.z) * uz, hy = a.y - b.y, D2 = hf * hf + hy * hy;
    const move = (th) => { const c = Math.cos(th), s = Math.sin(th); return [f - f * c + y0 * s, under + y0 - y0 * c - f * s]; };
    const far = (th) => { const m = move(th); return (hf - m[0]) ** 2 + (hy - m[1]) ** 2; };
    let th = full;
    if (far(full) > D2) {
      let lo = 0, hi = full;
      for (let i = 0; i < 12; i++) { const m = 0.5 * (lo + hi); if (far(m) > D2) hi = m; else lo = m; }
      th = lo;
    }

    const st = Math.max(0, Math.min(1, (P.STEEP[1] + y0 / f) / (P.STEEP[1] - P.STEEP[0])));
    th *= st * st * (3 - 2 * st);

    if (upMin > 0 && move(th)[1] < upMin) {
      let lo = 0, hi = th;
      for (let i = 0; i < 12; i++) { const m = 0.5 * (lo + hi); if (move(m)[1] < upMin) hi = m; else lo = m; }
      th = lo;
    }
    const m = move(th);
    return { th, sh: m[0], up: m[1] };
  };

  if (ctrl._footLock?.S && Number.isFinite(ctrl._footLock.S.MAX)) ctrl._footLock.S.MAX = Math.max(ctrl._footLock.S.MAX, P.LOCK_MAX);
  const plant = { P, feet, d: 0, off: 0, key: 'gap', ride: null, gapT: 0, hold0: null, last: null, frames: 0, ms: 0,
    t: 0, peak: { L: null, R: null }, ask: { L: null, R: null }, walkN: 0,
    info: { meshes: meshes.map((m) => m.name), points: { L: count(feet.L), R: count(feet.R) },
      bones: { L: feet.L.pts.flatMap((p) => p.bones.map((bi) => p.m.skeleton.bones[bi]?.name)), R: feet.R.pts.flatMap((p) => p.bones.map((bi) => p.m.skeleton.bones[bi]?.name)) },
      rest_pitch_mm: { L: feet.L.rest != null ? +(1000 * feet.L.rest).toFixed(2) : null, R: feet.R.rest != null ? +(1000 * feet.R.rest).toFixed(2) : null } } };
  plant.update = (dt) => {
    const t0 = globalThis.performance?.now?.() ?? 0;
    dt = Math.max(1e-4, dt || 1 / 30);
    plant.t += dt;
    const ik = cc._legIK || null;
    const on = !!cc.grounded && !cc.isManeuvering && !cc._seated && ctrl.state !== 'seated';
    vrm.humanoid.update();
    for (const bone of soleBones) bone.updateWorldMatrix(true, false);
    const gC = Number.isFinite(cc.groundY) ? cc.groundY : vrm.scene.position.y + (cc.vrmFootY ?? 0);

    const sp = vrm.scene.position;
    const vBody = plant.prevXZ ? Math.hypot(sp.x - plant.prevXZ[0], sp.z - plant.prevXZ[1]) / dt : 0;
    plant.prevXZ = [sp.x, sp.z];
    const vRel = Math.min(P.V_REL[1], Math.max(P.V_REL[0], P.V_REL_K * vBody));

    for (const g of F) {
      const lo = lowest(g);
      const leg = ik ? (g.s === 'L' ? ik.m_LeftLeg : ik.m_RightLeg) : null;
      const used = ik ? (g.s === 'L' ? ik.leftEnabled : ik.rightEnabled) : false;
      const hy = used && on ? leg?.LowestHitPoint?.y : NaN;
      g.ground = Number.isFinite(hy) && Math.abs(hy - gC) < 0.5 ? hy : gC;
      g.c = lo - g.ground;

      g.ankle.getWorldPosition(g.aw);
      g.ball.getWorldPosition(g.bw);
      g.cr = g.c;
      g.hold = 0;
      const LS = ctrl._footLock?.S, lk = LS?.legs?.[g.s];
      if (on && lk?.corr && g.len) {
        const w1 = Math.min(1, (lk.w || 0) + dt / (LS.EASE_IN || 0.05)), kR = Math.exp(-dt / (LS.RELEASE || 0.08));
        let px, pz;
        if (lk.planted && lk.lock) {
          let wx = lk.lock.x - g.bw.x, wz = lk.lock.y - g.bw.z;
          const wn = Math.hypot(wx, wz);
          if (!g.soft && wn > LS.MAX && wn <= P.SOFT * LS.MAX && g.planted && P.SOFT > 1) g.soft = true;
          if (g.soft) {
            const kS = Math.exp(-dt / P.SOFT_TAU);
            wx = lk.corr.x * kS; wz = lk.corr.y * kS;
            lk.lock.set(g.bw.x + wx, g.bw.z + wz);
            if (Math.hypot(wx, wz) <= P.SOFT_END) g.soft = false;
          } else if (wn > LS.MAX) { wx = 0; wz = 0; }
          px = wx * w1 + lk.corr.x * (1 - w1); pz = wz * w1 + lk.corr.y * (1 - w1);
        } else if (g.planted) { px = lk.corr.x; pz = lk.corr.y; g.soft = false; }
        else { px = lk.corr.x * kR; pz = lk.corr.y * kR; g.soft = false; }
        g.hold = Math.hypot(px, pz);
        if (g.hold > 1e-4) {
          g.thigh.getWorldPosition(a);
          g.foot.getWorldPosition(b);
          const h1 = Math.hypot(b.x + px - a.x, b.z + pz - a.z), L = g.len - P.LOCK_SPARE;
          if (h1 < L) g.cr += Math.max(0, a.y - b.y - Math.sqrt(L * L - h1 * h1));
        }
      } else g.soft = false;
      g.vb = g.prevB ? Math.hypot(g.bw.x - g.prevB.x, g.bw.z - g.prevB.z) / dt : 0;
      (g.prevB ||= new THREE.Vector3()).copy(g.bw);
      const u = Math.max(0, Math.min(1, (g.vb - P.SWING_V[0]) / (P.SWING_V[1] - P.SWING_V[0])));
      g.clear = P.SWING_CLEAR * u * u * (3 - 2 * u);
      g.heelOff = g.rest != null && g.aw.y - g.bw.y - g.rest > P.FLAT;
      g.slow = g.vb < P.V_PLANT;
      g.fresh = false;
      if (!on) g.planted = false;
      else if (g.planted) { if (g.vb > (g.heelOff ? vRel : P.V_REL_FLAT)) g.planted = false; }
      else if (g.slow && g.c <= plant.d + P.TOUCH) g.planted = g.fresh = true;
    }
    if (feet.L.planted && feet.R.planted) {
      const lo = feet.L.c <= feet.R.c ? feet.L : feet.R, hi = lo === feet.L ? feet.R : feet.L;
      if (hi.c - lo.c > P.PAIR && !lo.heelOff) hi.planted = false;
    }

    const struts = F.filter((g) => g.planted && !g.heelOff), held = F.filter((g) => g.planted);
    let key, dn = plant.d, want = null;

    if (ctrl.state !== 'walking') plant.walkN = 0;
    const closeHold = () => {
      let any = false;
      for (const s of ['L', 'R']) {
        if (plant.peak[s] === null) continue;
        if (plant.walkN > 0) plant.ask[s] = { v: plant.peak[s], t: plant.t };
        plant.peak[s] = null; any = true;
      }
      if (any) plant.walkN++;
    };
    if (!on) {
      key = 'off';
      closeHold();
      dn = plant.d * Math.exp(-dt / P.FADE);
      plant.off = 0; plant.ride = null; plant.hold0 = null; plant.gapT = 0;
    } else if (struts.length) {
      closeHold();
      const car = struts.length > 1 && struts[1].cr > struts[0].cr ? struts[1] : struts[0];
      key = 'strut' + struts.map((g) => g.s).join('');
      if (key !== plant.key || (plant.ride !== null && Math.abs(car.cr - plant.ride) > P.POP * dt)) {
        plant.off = plant.d - car.cr;
        if (plant.off > 0 && plant.off <= P.LAND && car.fresh) plant.off = 0;
      }
      if (plant.off > 0) plant.off -= Math.min(plant.off, P.V_UP * dt, Math.max(plant.off * (1 - Math.exp(-dt / P.TAU)), 2e-4));
      else if (plant.off < 0) plant.off += Math.min(-plant.off, P.SINK * dt);
      dn = car.cr + plant.off;
      plant.ride = car.cr; plant.gapT = 0; plant.hold0 = null;
    } else {
      if (held.length) {
        const ride = Math.max(...held.map((g) => g.cr));
        key = 'hold' + held.map((g) => g.s).join('');
        if (plant.hold0 === null) plant.hold0 = plant.d;

        for (const g of held) plant.peak[g.s] = Math.max(plant.peak[g.s] ?? -Infinity, g.cr);
        want = ride;
        const o = held.length === 1 && ctrl.state === 'walking' ? plant.ask[held[0].s === 'L' ? 'R' : 'L'] : null;
        if (o && plant.t - o.t < P.EVEN_T) want = Math.max(ride, Math.min(o.v, plant.peak[held[0].s] + P.EVEN_MAX));

        dn = Math.max(plant.d, Math.min(ride, plant.d + P.SINK * dt, plant.hold0 + P.HOLD_RISE),
          Math.min(want, plant.d + P.EVEN_RATE * dt, plant.hold0 + P.HOLD_RISE));
        plant.gapT = 0;
      } else {
        key = 'gap';
        closeHold();
        plant.gapT += dt;
        let cand = Infinity;
        for (const g of F) if (g.slow && g.c - plant.d < P.NEAR) cand = Math.min(cand, g.c);
        if (plant.gapT > P.GAP_WAIT && cand < Infinity && cand > plant.d) dn = plant.d + Math.min(P.RATE_UP * dt, cand - plant.d);
        plant.hold0 = null;
      }

      const hi = Math.max(feet.L.c, feet.R.c);
      if (hi < plant.d) dn = plant.d - Math.min(P.V_UP * dt, (plant.d - hi) * (1 - Math.exp(-dt / P.TAU)));
      plant.off = 0; plant.ride = null;
    }
    plant.d = Math.min(P.MAX_DROP, Math.max(-P.MAX_LIFT, dn));
    plant.key = key;
    for (const g of F) if (g.planted && g.heelOff && g.c - plant.d > P.LIFT) g.planted = false;
    vrm.scene.position.y -= plant.d;

    for (const g of F) {
      const clear = g.planted ? 0 : g.clear;
      let under = on ? plant.d + clear - g.c : 0;

      const reach = Math.min(Math.max(0, under), g.cr - g.c);

      const piv = on && g.planted && g.heelOff && under - reach > 1e-5 ? pivotFor(g, under - reach, g.raise - P.RAISE_DOWN * dt - reach) : null;
      if (piv && piv.th >= g.roll) { g.roll = piv.th; g.shift = piv.sh; }
      else {
        const k = Math.exp(-dt / P.ROLL_TAU);
        g.roll = Math.max(piv ? piv.th : 0, g.roll * k);
        g.shift = piv ? piv.sh : (g.shift || 0) * k;
        if (g.roll < 1e-3) { g.roll = 0; g.shift = 0; }
      }
      g.raise = 0;
      const fx = g.bw.x - g.aw.x, fz = g.bw.z - g.aw.z, fl = Math.hypot(fx, fz);
      if (g.roll > 0 && fl > 1e-4) {
        g.thigh.updateWorldMatrix(true, true);
        turnWorld(g.foot, _qr.setFromAxisAngle(ax.set(-fz / fl, 0, fx / fl), g.roll));
        g.raise = piv ? piv.up + reach : 0;
        solveLeg(g, g.foot.getWorldPosition(up).add(a.set(g.shift * fx / fl, g.raise, g.shift * fz / fl)));
        vrm.humanoid.update();
        for (const bone of g.bones) bone.updateWorldMatrix(true, false);
        under = on ? g.ground + clear - lowest(g) : 0;

        if (reach > g.raise) under = Math.max(under, reach - g.raise);
        if (!(under > 1e-5 || (piv && under < -1e-4))) continue;

        under = Math.max(piv ? -0.020 : -0.005, under);
      }
      const more = Math.min(P.MAX_RAISE - g.raise, under);
      if (!(more > 1e-5 || (more < -1e-4 && g.roll > 0))) continue;
      g.raise += more;
      g.thigh.updateWorldMatrix(true, true);
      solveLeg(g, g.foot.getWorldPosition(up).add(a.set(0, more, 0)));
    }
    plant.last = { d: plant.d, off: plant.off, key, on, cL: feet.L.c, cR: feet.R.c, plantedL: feet.L.planted, plantedR: feet.R.planted,
      heelL: feet.L.heelOff, heelR: feet.R.heelOff, vbL: feet.L.vb, vbR: feet.R.vb, vBody, raiseL: feet.L.raise, raiseR: feet.R.raise,
      rollL: feet.L.roll, rollR: feet.R.roll, shiftL: feet.L.shift, shiftR: feet.R.shift, reachL: feet.L.cr - feet.L.c, reachR: feet.R.cr - feet.R.c,
      clearL: feet.L.clear, clearR: feet.R.clear, groundL: feet.L.ground,
      groundR: feet.R.ground, ms: plant.frames ? plant.ms / plant.frames : 0,
      holdL: feet.L.hold, holdR: feet.R.hold, softL: feet.L.soft, softR: feet.R.soft, want,
      askL: plant.ask.L?.v ?? null, askR: plant.ask.R?.v ?? null };
    plant.frames++;
    plant.ms += (globalThis.performance?.now?.() ?? 0) - t0;
  };

  plant.rebind = () => {

    const sc = vrm.scene.getWorldScale(new THREE.Vector3()).y, size = Math.abs(sc - 1) < 1e-9 ? 1 : sc;
    for (const g of F) {
      for (const p of g.pts) {
        const pos = p.m.geometry.attributes.position;
        p.ids.forEach((i, k) => { p.V[3 * k] = pos.getX(i); p.V[3 * k + 1] = pos.getY(i); p.V[3 * k + 2] = pos.getZ(i); });
      }
      const ya = bindY(g.ankle), yb = bindY(g.ball);
      g.rest = ya != null && yb != null ? ya - yb : null;
      g.thigh.updateWorldMatrix(true, true);
      const pK = g.shin.getWorldPosition(new THREE.Vector3());
      g.len = (g.thigh.getWorldPosition(new THREE.Vector3()).distanceTo(pK) + pK.distanceTo(g.foot.getWorldPosition(new THREE.Vector3()))) / size;
    }
    plant.info.rest_pitch_mm = { L: feet.L.rest != null ? +(1000 * feet.L.rest).toFixed(2) : null, R: feet.R.rest != null ? +(1000 * feet.R.rest).toFixed(2) : null };
  };
  const prev = ctrl.onPreVrmUpdate;
  ctrl.onPreVrmUpdate = (...x) => { if (prev) prev(...x); plant.update(x[0]); };
  vrm.scene.userData.stancePlant = plant;
  return plant;
}

export const RIG1 = {
  neck: { source: 'head', share: 0.5, chord: 1, aoUp: 0.305, aoFwd: 0.025, sUp: 0.358, sBack: 0.515, aUp: 0.25, aBack: 0.338,
    h2: 0.3, h2d: 1, n0: 10, n1: 20, k1: 0, k2: 0.85, g1: 0.88, g2: 0.88, l1: 1 / 3, l2: 2 / 3, t1: 1 / 3, t2: 2 / 3,
    fill1: 0, fill2: 0.05, fill2n: 0.03, full: 1.6,
    c7: 0.5, c7n0: 10, c7n1: 20, c7Up: 0, c7Fwd: 0, c7D: 0.34, c7Pad0: 0.03, c7Pow: 1.5,
    c7PadUp: 0.88,
    tb: 1, tb0: 10, tb1: 20, tbPUp: -0.13, tbPFwd: 0.42, tbCUp: -0.20, tbCFwd: 0.43,
    tbK1: 0.08, tbK0: 0.03, tbKF: 0.02, tbFUp: 0.3, tbTwin: 1, tbTopN: 0.45,
    tbN: 0.35, tbNa: 0.8, tbNb: 0.3 },
  tubes: true,
};

export function installNeckLaw(vrm, rec) {
  const hum = vrm?.humanoid;
  if (!hum || !rec || hum.__neckLaw) return false;
  const node = (n) => vrm.scene.getObjectByName(n);
  const n1 = node('neck_01'), n2 = node('neck_02'), hd = node('head'), eL = node('eye_L'), eR = node('eye_R');
  let mesh = null;
  vrm.scene.traverse((o) => { if (!mesh && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.includes(hd) && o.skeleton.bones.includes(eL)) mesh = o; });
  if (!n1 || !n2 || !hd || !eL || !eR || !mesh || !n1.parent?.isBone) return false;
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const c = V(), r1 = V(), r2 = V(), r3 = V(), E = V(), t = V(), ao = V(), ao1 = V(), P1 = V(), P2 = V(), P3 = V();
  const back = new THREE.Vector3(0, 0, -1), A = V(), S = V(), S1 = V(), ch0 = V(), ch1 = V(), u1 = V(), X0 = V(), b = V();
  const ax = V(), wn = V(), wt = V();
  const q = Q(), d = Q(), e1 = Q(), e2 = Q(), g1 = Q(), g2 = Q(), qi = Q(), I = Q(), qtw = Q(), qsw = Q(), gt = Q();
  let skOf = null, ix = null, fits = null;

  const hn = node('helper_neck'), A1 = V(), cF = V(), rh = V(), gF = Q(), XAX = new THREE.Vector3(1, 0, 0);
  let ixh = -1, holds = false, pad = 0, bodyPos = null, padVer = -1;

  const ht = node('helper_throat'), rt = V(), tp = V(), tc = V(), Pt = V(), Ct = V(), td = V(), tdt = V(), ta = V(), qa = Q(), qb = Q();
  const MF = new THREE.Matrix4(), MS = new THREE.Matrix4(), MX = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
  const tp0 = V(), tc0 = V();
  let ixt = -1, holdsT = false, own = false;

  const hc = node('helper_chin'), jw = node('jaw'), rc = V(), rj = V(), MB = new THREE.Matrix4(), MT = new THREE.Matrix4();
  let ixc = -1, ixj = -1, holdsC = false;

  const hp = node('helper_pit'), hy = node('helper_hyoid'), rp = V(), ry = V(), tq = V();
  let ixp = -1, ixy = -1;

  const base = (sk, h0) => {
    const kh = ixh, kt = ixt, kc = ixc, v = V();
    const ax0 = A.x + c.x, ay0 = A.y + c.y, az0 = A.z + c.z;
    let n = 0, sum = 0, zmin = Infinity, nt = 0, nc = 0;

    const midB = [], midH = [], r1y = r1.y + c.y, r1z = r1.z + c.z, r3y = r3.y + c.y, r3z = r3.z + c.z;
    vrm.scene.traverse((o) => {
      if (!o.isSkinnedMesh || o.skeleton !== sk || !/^skin_/.test(o.name)) return;
      const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      if (!pos || !si || !sw) return;
      const mid = kt >= 0 ? (o.name === 'skin_BODY' ? midB : o.name === 'skin_HEAD' ? midH : null) : null;
      for (let i = 0; i < pos.count; i++) {
        if (kt >= 0) {
          let w = 0, tot = 0, wc = 0;
          for (let k = 0; k < 4; k++) {
            const x = sw.getComponent(i, k), j = si.getComponent(i, k);
            tot += x; if (j === kt) w += x; if (j === kc) wc += x;
          }
          if (tot > 0 && w / tot > 0.5) nt += 1;
          if (kc >= 0 && tot > 0 && wc / tot > 0.2) nc += 1;
        }
        v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix);
        if (mid && Math.abs(v.x - ax0) < 0.004 && v.z > r1z) mid.push(v.y, v.z);
        if (v.z > az0 + 0.25 * h0) continue;
        if (Math.abs(v.x - ax0) < 0.10 * h0 && Math.abs(v.y - ay0) < 0.06 * h0 && v.z < zmin) zmin = v.z;
        let w = 0, tot = 0;
        for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); tot += x; if (si.getComponent(i, k) === kh) w += x; }
        if (tot > 0 && w / tot > 0.5) { n += 1; sum += v.z; }
      }
    });
    pad = zmin < Infinity ? az0 - zmin : 0;

    holds = kh >= 0 && n >= 3 && sum / n < r1.z + c.z - 0.1 * h0;
    holdsT = kt >= 0 && nt >= 3;
    holdsC = holdsT && kc >= 0 && nc >= 3;
    own = false;
    if (holdsT) {
      let py = 0, pz = Infinity, my = 0, mz = 0, mb = Infinity;
      for (let i = 0; i < midB.length; i += 2) if (midB[i] >= c.y + 0.05 && midB[i] < r1y + 0.01 && midB[i + 1] < pz) { py = midB[i]; pz = midB[i + 1]; }
      for (let i = 0; i < midH.length; i += 2) {
        const s = midH[i] - 0.35 * midH[i + 1];
        if (midH[i + 1] > r3z + 0.6 * h0 && midH[i] < r3y + 0.2 * h0 && s < mb) { mb = s; my = midH[i]; mz = midH[i + 1]; }
      }
      if (pz < Infinity && mb < Infinity) {
        const dy = my - py, dz = mz - pz, dl = Math.hypot(dy, dz);
        let ny = dz / dl, nz = -dy / dl, best = -Infinity, hy = 0, hz = 0;
        if (nz > 0) { ny = -ny; nz = -nz; }
        for (const m of [midB, midH]) for (let i = 0; i < m.length; i += 2) {
          const y = m[i], z = m[i + 1];
          if (z <= r1z + 0.03 || y <= py + 0.006 || y >= my + 0.002 || z >= mz - 0.012) continue;
          const dep = (y - py) * ny + (z - pz) * nz;
          if (dep > best) { best = dep; hy = y; hz = z; }
        }
        if (best > -Infinity) { tp0.set(r1.x, py - c.y, pz - c.z); tc0.set(r3.x, hy - c.y, hz - c.z); own = true; }
      }
    }
    if (vrm.scene.userData.rig1) {
      const u = vrm.scene.userData.rig1;
      u.neckBase = holds; u.neckPad = pad; u.neckThroat = holdsT; u.neckThroatEnds = own ? [tp0.toArray(), tc0.toArray()] : null;
      u.neckTwin = holdsC;
    }
  };

  const probe = (sk) => {
    const k2 = sk.bones.indexOf(n2);
    let n = 0, sum = 0;
    const X = V().copy(A).addScaledVector(ch0.copy(S).sub(A), rec.k2).add(c), v = V(), rr = (0.14 * t.copy(E).sub(r3).length()) ** 2;
    vrm.scene.traverse((o) => {
      if (!o.isSkinnedMesh || o.skeleton !== sk) return;
      const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      if (!pos || !si || !sw) return;
      for (let i = 0; i < pos.count; i++) {
        if (v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix).distanceToSquared(X) > rr) continue;
        let w = 0, tot = 0;
        for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); tot += x; if (si.getComponent(i, k) === k2) w += x; }
        if (tot > 0) { n += 1; sum += w / tot; }
      }
    });
    return n >= 3 && sum / n > 0.4;
  };
  const orig = hum.update.bind(hum);
  hum.update = (...args) => {
    orig(...args);

    const sk = mesh.skeleton;
    if (sk !== skOf) {
      skOf = sk; fits = null; ix = [n1.parent, n1, n2, hd, eL, eR].map((k) => sk.bones.indexOf(k));

      ixh = hn && hn.parent === n1.parent ? sk.bones.indexOf(hn) : -1; padVer = -1; bodyPos = null;

      ixt = ht && ht.parent === n2 ? sk.bones.indexOf(ht) : -1; holdsT = false;
      if (ixt >= 0) ht.matrixAutoUpdate = false;

      ixj = jw && jw.parent === hd ? sk.bones.indexOf(jw) : -1;
      ixc = hc && ixj >= 0 && hc.parent === jw ? sk.bones.indexOf(hc) : -1; holdsC = false;
      if (ixc >= 0) hc.matrixAutoUpdate = false;

      ixp = hp && hp.parent === n1.parent ? sk.bones.indexOf(hp) : -1;
      if (ixp >= 0) hp.matrixAutoUpdate = false;
      ixy = hy && hy.parent === hd ? sk.bones.indexOf(hy) : -1;
      if (ixy >= 0) hy.matrixAutoUpdate = false;
      vrm.scene.traverse((o) => { if (!bodyPos && o.isSkinnedMesh && o.skeleton === sk && o.name === 'skin_BODY') bodyPos = o.geometry.attributes.position || null; });
    }
    if (ix.some((k) => k < 0)) return;
    const R = (k, out) => { const e = sk.boneInverses[ix[k]].elements; return out.set(-e[12], -e[13], -e[14]); };
    R(0, c); R(1, r1).sub(c); R(2, r2).sub(c); R(3, r3).sub(c);

    if (ixh >= 0) { const e = sk.boneInverses[ixh].elements; rh.set(-e[12], -e[13], -e[14]).sub(c); hn.position.copy(rh); hn.quaternion.copy(I); }

    if (ixt >= 0) { const e = sk.boneInverses[ixt].elements; rt.set(-e[12], -e[13], -e[14]).sub(c); ht.matrix.makeTranslation(rt.x - r2.x, rt.y - r2.y, rt.z - r2.z); ht.matrixWorldNeedsUpdate = true; }

    if (ixc >= 0) {
      const e = sk.boneInverses[ixc].elements, ej = sk.boneInverses[ixj].elements;
      rc.set(-e[12], -e[13], -e[14]).sub(c); rj.set(-ej[12], -ej[13], -ej[14]).sub(c);
      hc.matrix.makeTranslation(rc.x - rj.x, rc.y - rj.y, rc.z - rj.z); hc.matrixWorldNeedsUpdate = true;
    }

    if (ixp >= 0) { const e = sk.boneInverses[ixp].elements; rp.set(-e[12], -e[13], -e[14]).sub(c); hp.matrix.makeTranslation(rp.x, rp.y, rp.z); hp.matrixWorldNeedsUpdate = true; }
    if (ixy >= 0) { const e = sk.boneInverses[ixy].elements; ry.set(-e[12], -e[13], -e[14]).sub(c); hy.matrix.makeTranslation(ry.x - r3.x, ry.y - r3.y, ry.z - r3.z); hy.matrixWorldNeedsUpdate = true; }
    if (rec.chord > 0 && fits === null) {
      R(4, E).sub(c); R(5, t).sub(c); E.add(t).multiplyScalar(0.5); E.x = r3.x;
      const h0 = t.copy(E).sub(r3).length();
      S.set(r3.x, r3.y + rec.sUp * h0, r3.z - rec.sBack * h0);
      A.set(r1.x, r1.y + rec.aUp * h0, r1.z - rec.aBack * h0);
      fits = probe(sk);
      if (vrm.scene.userData.rig1) vrm.scene.userData.rig1.neckFits = fits;
    }
    if (!(rec.chord > 0) || !fits) {
      n1.position.copy(r1); n2.position.copy(r2).sub(r1); hd.position.copy(r3).sub(r2);
      d.copy(hd.quaternion);
      n2.quaternion.copy(I).slerp(d, rec.share);
      hd.quaternion.copy(I).slerp(d, 1 - rec.share);
      return;
    }

    R(4, E).sub(c); R(5, t).sub(c); E.add(t).multiplyScalar(0.5); E.x = r3.x;
    const h = t.copy(E).sub(r3).length();
    ao.set(r3.x, r3.y + rec.aoUp * h, r3.z + rec.aoFwd * h);
    S.set(r3.x, r3.y + rec.sUp * h, r3.z - rec.sBack * h);
    A.set(r1.x, r1.y + rec.aUp * h, r1.z - rec.aBack * h);

    q.copy(n1.quaternion).multiply(hd.quaternion);
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);

    let f2 = rec.h2, nodw = 0;
    if (rec.h2d != null) {
      const hq = hd.quaternion, sg = hq.w < 0 ? -1 : 1, sn = Math.sqrt(hq.x * hq.x + hq.y * hq.y + hq.z * hq.z);
      const th = sn < 1e-9 ? 0 : sg * hq.x * 2 * Math.atan2(sn, sg * hq.w) / sn * 180 / Math.PI;
      if (th > rec.n0) {
        const U = Math.min(1, (th - rec.n0) / (rec.n1 - rec.n0));
        nodw = U * U * (3 - 2 * U);
        f2 = (rec.h2 * th + (rec.h2d - rec.h2) * ((rec.n1 - rec.n0) * (U * U * U - U * U * U * U / 2) + Math.max(0, th - rec.n1))) / th;
      }
    }
    e2.copy(I).slerp(hd.quaternion, f2);
    ao1.copy(ao).sub(r2).applyQuaternion(e2).add(r2).sub(r1).applyQuaternion(n1.quaternion).add(r1);

    P3.copy(r3).sub(ao).applyQuaternion(q).add(ao1);

    ax.copy(ao).sub(r1).normalize();
    const dp = q.x * ax.x + q.y * ax.y + q.z * ax.z;
    qtw.set(ax.x * dp, ax.y * dp, ax.z * dp, q.w);
    if (qtw.lengthSq() < 1e-18) qtw.set(0, 0, 0, 1); else qtw.normalize();
    qsw.copy(qtw).invert().premultiply(q);
    if (qsw.w < 0) qsw.set(-qsw.x, -qsw.y, -qsw.z, -qsw.w);
    const ss = Math.sqrt(Math.max(0, 1 - qsw.w * qsw.w)), sa = ss < 1e-9 ? 0 : 2 * Math.atan2(ss, qsw.w) / ss;
    wn.set(qsw.x * sa, 0, 0); wt.set(0, qsw.y * sa, qsw.z * sa);

    S1.copy(S).sub(ao).applyQuaternion(qsw).add(ao1);

    A1.copy(A);
    const nd = wn.x * 180 / Math.PI;
    if ((ixh >= 0 && rec.c7 > 0) || (ixt >= 0 && rec.tb > 0)) {
      const ver = bodyPos ? bodyPos.version : 0;
      if (ver !== padVer) { padVer = ver; base(sk, h); }
    }
    if (ixh >= 0 && rec.c7 > 0) {
      if (holds && nd > rec.c7n0) {
        const U = Math.min(1, (nd - rec.c7n0) / (rec.c7n1 - rec.c7n0));
        let psi = rec.c7 * ((rec.c7n1 - rec.c7n0) * (U * U * U - U * U * U * U / 2) + Math.max(0, nd - rec.c7n1));
        const ex = Math.max(0, pad - (rec.c7Pad0 || 0) * h);
        if (rec.c7D > 0) psi *= Math.pow(rec.c7D * h / (rec.c7D * h + ex), rec.c7Pow || 1);
        gF.setFromAxisAngle(XAX, psi * Math.PI / 180);
        cF.set(r1.x, r1.y + rec.c7Up * h - (rec.c7PadUp || 0) * ex, r1.z + rec.c7Fwd * h);
        hn.position.copy(rh).sub(cF).applyQuaternion(gF).add(cF); hn.quaternion.copy(gF);
        A1.sub(cF).applyQuaternion(gF).add(cF);
      }
    }
    ch0.copy(S).sub(A); ch1.copy(S1).sub(A1);
    const l0 = ch0.length(), l1 = ch1.length();
    u1.copy(ch1).multiplyScalar(1 / Math.max(l1, 1e-9));

    let f = rec.full > 1 ? Math.min(1, Math.max(0, (l1 / l0 - 1) / (rec.full - 1))) : 0;
    f = f * f * (3 - 2 * f) * h;
    const section = (k, g, lt, tg, r, fill, gs, gq, out) => {
      b.copy(wn).multiplyScalar(g).addScaledVector(wt, lt);
      const a = b.length();
      if (a < 1e-12) gs.set(0, 0, 0, 1); else gs.setFromAxisAngle(b.multiplyScalar(1 / a), a);
      gt.copy(I).slerp(qtw, tg);
      gq.copy(gs).multiply(gt);
      X0.copy(A).addScaledVector(ch0, k);

      out.copy(r).sub(ao).applyQuaternion(gt).add(ao).sub(X0).applyQuaternion(gs).add(A1).addScaledVector(ch1, k);
      if (f * fill > 0) {
        b.copy(back).applyQuaternion(gs); b.addScaledVector(u1, -b.dot(u1));
        const n = b.length();
        if (n > 1e-9) out.addScaledVector(b, f * fill / n);
      }
      return out;
    };
    section(rec.k1, rec.g1, rec.l1, rec.t1, r1, rec.fill1, e1, g1, P1);
    section(rec.k2, rec.g2, rec.l2, rec.t2, r2, rec.fill2 + (rec.fill2n || 0) * nodw, e2, g2, P2);

    n1.position.copy(P1); n1.quaternion.copy(g1);
    qi.copy(g1).invert();
    n2.position.copy(P2).sub(P1).applyQuaternion(qi); n2.quaternion.copy(qi).multiply(g2);
    qi.copy(g2).invert();
    hd.position.copy(P3).sub(P2).applyQuaternion(qi); hd.quaternion.copy(qi).multiply(q);

    if (ixt >= 0 && rec.tb > 0 && holdsT && nd > rec.tb0) {
      let m = Math.min(1, (nd - rec.tb0) / (rec.tb1 - rec.tb0));
      m = m * m * (3 - 2 * m) * rec.tb;
      if (own) { tp.copy(tp0); tc.copy(tc0); } else {
        tp.set(r1.x, r1.y + rec.tbPUp * h, r1.z + rec.tbPFwd * h);
        tc.set(r3.x, r3.y + rec.tbCUp * h, r3.z + rec.tbCFwd * h);
      }
      Pt.copy(tp).sub(r2).applyQuaternion(g2).add(P2).lerp(tp, m);
      Ct.copy(tc).sub(r2).applyQuaternion(g2).add(P2);

      Ct.lerp(b.copy(tc).sub(r3).applyQuaternion(q).add(P3), m * (1 - (rec.tbTopN || 0)));
      td.copy(tc).sub(tp); tdt.copy(Ct).sub(Pt);
      const ld = td.length(), ldt = tdt.length();
      if (ld > 1e-9) {
        let kap = ldt / ld;
        td.multiplyScalar(1 / ld);
        ta.copy(td).applyQuaternion(g2);
        if (ldt > 1e-9) tdt.multiplyScalar(1 / ldt); else tdt.copy(ta);

        let w = Math.min(1, Math.max(0, (rec.tbK1 - kap) / Math.max(rec.tbK1 - rec.tbK0, 1e-9)));
        w = w * w * (3 - 2 * w);
        if (w > 0) {
          const fl = Math.hypot(rec.tbFUp, 1);
          tdt.multiplyScalar(1 - w); tdt.y += w * rec.tbFUp / fl; tdt.z += w / fl; tdt.normalize();
          kap += w * Math.max(0, rec.tbKF - kap);
        }
        qa.setFromUnitVectors(ta, tdt);
        qb.copy(qa).multiply(g2);

        const k = kap - 1, x = td.x, y = td.y, z = td.z;
        MS.set(1 + k * x * x, k * x * y, k * x * z, 0, k * y * x, 1 + k * y * y, k * y * z, 0, k * z * x, k * z * y, 1 + k * z * z, 0, 0, 0, 0, 1);

        const nn = Math.hypot(y, z), ny = nn > 1e-9 ? z / nn : 0, nz = nn > 1e-9 ? -y / nn : 0, se = MS.elements;
        const nFlat = rec.tbN < 1 ? 1 - rec.tbN : 0, nSpan = Math.max(rec.tbNa - rec.tbNb, 1e-9);
        let un = Math.min(1, Math.max(0, (rec.tbNa - kap) / nSpan));
        const kq = -nFlat * un * un * (3 - 2 * un);
        se[5] += kq * ny * ny; se[6] += kq * ny * nz; se[9] += kq * nz * ny; se[10] += kq * nz * nz;
        MF.makeRotationFromQuaternion(qb).multiply(MS);
        b.copy(rt).sub(tp).applyMatrix4(MF).add(Pt);
        MF.setPosition(b);
        MX.compose(P2, g2, ONE).invert();
        ht.matrix.multiplyMatrices(MX, MF);
        ht.matrixWorldNeedsUpdate = true;

        const twin8 = ixc >= 0 && holdsC && rec.tbTwin > 0;
        if (twin8 || ixp >= 0 || ixy >= 0) {
          tdt.copy(tc).sub(r3).applyQuaternion(q).add(P3);
          tdt.lerp(b.copy(tc).sub(r2).applyQuaternion(g2).add(P2), rec.tbTopN || 0).sub(tp);
          const l1 = tdt.length();
          let kap1 = l1 / ld;
          if (l1 > 1e-9) tdt.multiplyScalar(1 / l1); else tdt.copy(ta);
          let w1 = Math.min(1, Math.max(0, (rec.tbK1 - kap1) / Math.max(rec.tbK1 - rec.tbK0, 1e-9)));
          w1 = w1 * w1 * (3 - 2 * w1);
          if (w1 > 0) {
            const fl = Math.hypot(rec.tbFUp, 1);
            tdt.multiplyScalar(1 - w1); tdt.y += w1 * rec.tbFUp / fl; tdt.z += w1 / fl; tdt.normalize();
            kap1 += w1 * Math.max(0, rec.tbKF - kap1);
          }
          un = Math.min(1, Math.max(0, (rec.tbNa - kap1) / nSpan));
          const k1 = kap1 - 1, kq1 = -nFlat * un * un * (3 - 2 * un);
          MS.set(1 + k1 * x * x, k1 * x * y, k1 * x * z, 0, k1 * y * x, 1 + k1 * y * y, k1 * y * z, 0, k1 * z * x, k1 * z * y, 1 + k1 * z * z, 0, 0, 0, 0, 1);
          se[5] += kq1 * ny * ny; se[6] += kq1 * ny * nz; se[9] += kq1 * nz * ny; se[10] += kq1 * nz * nz;
          const ea = MT.elements, eb = MB.elements;
          if (twin8) {
            qa.setFromUnitVectors(ta, tdt);
            qb.copy(qa).multiply(g2);
            MB.makeRotationFromQuaternion(qb).multiply(MS);
            b.copy(rc).sub(tp).applyMatrix4(MB).add(tp);
            MB.setPosition(b);
            MT.makeRotationFromQuaternion(q);
            MT.setPosition(b.copy(rc).sub(r3).applyQuaternion(q).add(P3));
            for (let i = 0; i < 16; i++) ea[i] += (eb[i] - ea[i]) * m;
            MX.compose(b.copy(rj).sub(r3).applyQuaternion(q).add(P3), q, ONE).invert();
            hc.matrix.multiplyMatrices(MX, MT);
            hc.matrixWorldNeedsUpdate = true;
          }
          if (ixy >= 0) {
            qa.setFromUnitVectors(tq.copy(td).applyQuaternion(q), tdt);
            qb.copy(qa).multiply(q);
            MB.makeRotationFromQuaternion(qb).multiply(MS);
            b.copy(ry).sub(tp).applyMatrix4(MB).add(tp);
            MB.setPosition(b);
            MT.makeRotationFromQuaternion(q);
            MT.setPosition(b.copy(ry).sub(r3).applyQuaternion(q).add(P3));
            for (let i = 0; i < 16; i++) ea[i] += (eb[i] - ea[i]) * m;
            MX.compose(P3, q, ONE).invert();
            hy.matrix.multiplyMatrices(MX, MT);
            hy.matrixWorldNeedsUpdate = true;
          }
          if (ixp >= 0) {
            tq.set(0, tdt.y, tdt.z);
            const nl = tq.length();
            if (nl > 1e-9) tq.multiplyScalar(1 / nl); else tq.copy(td);
            qa.setFromUnitVectors(td, tq);
            MB.makeRotationFromQuaternion(qa).multiply(MS);
            b.copy(rp).sub(tp).applyMatrix4(MB).add(tp);
            MB.setPosition(b);
            MT.identity().setPosition(rp);
            for (let i = 0; i < 16; i++) ea[i] += (eb[i] - ea[i]) * m;
            hp.matrix.copy(MT);
            hp.matrixWorldNeedsUpdate = true;
          }
        }
      }
    }
  };
  hum.__neckLaw = true;
  return true;
}

export function cleanLegTubes(vrm) {
  const stat = { meshes: 0, moved: 0 };
  vrm.scene.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton || !/^garment_/.test(o.name)) return;
    const g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index;
    if (!pos || !si || !sw || !ix || g.userData.rig1Tubes) return;
    g.userData.rig1Tubes = true;
    const bones = o.skeleton.bones, at = new Map(bones.map((b, i) => [b.name, i]));
    const hip = at.get('thigh_L');
    if (hip == null) return;
    const side = new Int8Array(bones.length), mirror = new Int32Array(bones.length).fill(-1);
    bones.forEach((b, i) => {
      const m = /_(L|R)$/.exec(b.name);
      if (!m) return;
      side[i] = m[1] === 'L' ? 1 : -1;
      mirror[i] = at.get(b.name.slice(0, -1) + (m[1] === 'L' ? 'R' : 'L')) ?? -1;
    });
    const y0 = -o.skeleton.boneInverses[hip].elements[13];
    const n = pos.count, I = ix.array, P = new Float32Array(3 * n);
    for (let v = 0; v < n; v++) { P[3 * v] = pos.getX(v); P[3 * v + 1] = pos.getY(v); P[3 * v + 2] = pos.getZ(v); }

    const weld = new Int32Array(n), seen = new Map();
    for (let v = 0; v < n; v++) {
      const k = `${Math.round(P[3 * v] * 2e4)},${Math.round(P[3 * v + 1] * 2e4)},${Math.round(P[3 * v + 2] * 2e4)}`;
      let id = seen.get(k);
      if (id === undefined) { id = seen.size; seen.set(k, id); }
      weld[v] = id;
    }
    const nw = seen.size, par = new Int32Array(nw);
    const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    let tube = null;
    for (let cut = y0 - 0.04; cut > y0 - 0.32 && !tube; cut -= 0.02) {
      for (let k = 0; k < nw; k++) par[k] = k;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (P[3 * a + 1] >= cut || P[3 * b + 1] >= cut || P[3 * c + 1] >= cut) continue;
        const ra = find(weld[a]);
        par[find(weld[b])] = ra; par[find(weld[c])] = ra;
      }
      const cnt = new Map(), sx = new Map(), lo = new Map(), hi = new Map();
      for (let v = 0; v < n; v++) {
        if (P[3 * v + 1] >= cut) continue;
        const r = find(weld[v]);
        cnt.set(r, (cnt.get(r) || 0) + 1); sx.set(r, (sx.get(r) || 0) + P[3 * v]);
        if (!(lo.get(r) <= P[3 * v])) lo.set(r, P[3 * v]); if (!(hi.get(r) >= P[3 * v])) hi.set(r, P[3 * v]);
      }
      const big = [...cnt.entries()].filter((e) => e[1] > 200).sort((p, q) => q[1] - p[1]);
      if (big.length < 2) continue;
      const [a, b] = big.slice(0, 2).map((e) => ({ r: e[0], x: sx.get(e[0]) / e[1] }));

      const left = a.x > 0 ? a : b, right = a.x > 0 ? b : a;
      if (a.x * b.x < 0 && lo.get(left.r) > -0.035 && hi.get(right.r) < 0.035) tube = { cut, L: a.x > 0 ? a.r : b.r, R: a.x > 0 ? b.r : a.r };
    }
    if (!tube) return;
    stat.meshes++;
    for (let v = 0; v < n; v++) {
      if (P[3 * v + 1] >= tube.cut) continue;
      const r = find(weld[v]), own = r === tube.L ? 1 : r === tube.R ? -1 : 0;
      if (!own) continue;
      let moved = false;
      for (let c = 0; c < 4; c++) {
        const j = si.getComponent(v, c), w = sw.getComponent(v, c);
        if (!(w > 0) || side[j] !== -own || mirror[j] < 0) continue;
        let d = -1;
        for (let e = 0; e < 4; e++) if (e !== c && sw.getComponent(v, e) > 0 && si.getComponent(v, e) === mirror[j]) d = e;
        if (d >= 0) { sw.setComponent(v, d, sw.getComponent(v, d) + w); sw.setComponent(v, c, 0); }
        else si.setComponent(v, c, mirror[j]);
        moved = true;
      }
      if (moved) stat.moved++;
    }
    si.needsUpdate = true; sw.needsUpdate = true;
  });
  return stat;
}

export function installHumanDrivers(...a) { return through(humanDriversSteps(...a)); }

export function* humanDriversSteps(vrm, ctrl, human, { face = null, arms = true, twists = true, contacts = null,
  handRest = true, spineSplit = true, stancePlant = {}, limits = {}, kneePads = {}, stance = null, stand = null, ways = true } = {}) {
  if (handRest) applyHandRest(vrm, human?.gait?.hand_rest);

  const hb1 = !!human?.spine_split;
  if (hb1) vrm.scene.userData.rig1 = { neck: RIG1.neck, tubes: RIG1.tubes ? cleanLegTubes(vrm) : null };
  if (spineSplit) installSpineSplit(vrm, human?.spine_split);
  if (spineSplit && hb1 && stance) installStance(vrm, stance);
  if (spineSplit && hb1 && RIG1.neck) installNeckLaw(vrm, RIG1.neck);

  if (due(2)) yield;

  if (hb1 && ways !== false && limits !== false) installWays(vrm, ctrl);
  if (hb1 && limits !== false) installBodyLimits(vrm, ctrl, { sex: human.sex || human.arms?.sex, ...limits });

  if (due(1)) yield;
  if (hb1 && kneePads !== false) yield* kneePadSteps(vrm, kneePads);
  if (due(2)) yield;
  if (stancePlant !== false) yield* stancePlantSteps(vrm, ctrl, stancePlant);

  if (hb1 && stand && limits !== false) installStand(vrm, ctrl, stand);
  if (due(2)) yield;

  const spec = human?.arms?.drivers;
  if (spec && twists) {
    const drv = human.twists && human.twists !== spec.twists ? { ...spec, twists: human.twists } : spec;
    const deg = arms ? (human.arms.arm_open_deg ?? human?.gait?.arm_open_deg ?? 0) : 0;

    return yield* armDriversSteps(vrm, ctrl, drv, { face, armOpenDeg: deg, contacts, sex: human.sex || human.arms.sex,
      limits: limits === false ? false : { sex: human.sex || human.arms.sex, ...limits } });
  }
  const prev = ctrl.onPreVrmUpdate;
  const deg = arms ? (human?.gait?.arm_open_deg ?? 0) : 0;
  const tw = twists ? (human?.twists || {}) : {};
  ctrl.onPreVrmUpdate = (...a) => {
    if (prev) prev(...a);
    if (face) face.update(a[0]);
    openArms(vrm, deg);
    driveTwists(vrm, tw);
  };
  return ctrl.onPreVrmUpdate;
}
