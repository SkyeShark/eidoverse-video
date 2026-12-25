import { due, through } from './human_slices.js';
const THREE = globalThis.THREE;

export const KNEE_PADS = {
  start: 0.027, full: 0.12, hold: 0.20, end: 0.50, around: 0.35,
  stFrom: 0.10, stTo: 0.55, shareAt: 0.275,
  band: 0.04, lat: 0.093, least: 0.04,
  fromFold: 110,

  easeFrom: 90, easeTo: 104,
  crease: 0.053, creaseFrom: 0.08, creaseTo: 0.19,
  keep: 0.002, closedFrom: 0.010, floor: 0.6,
  spread: { calf: 0.5, thigh: 0.4 }, girth: { calf: 0.5, thigh: 0.4 }, spreadCap: { calf: 0.20, thigh: 0.18 },
  front: { rise: 0.035, cap: 0.047, from: 20, band: 0.03, lat: 0.08 },

  book: { from: 75, to: 90, out0: 105, out1: 120, eps: 0.3, cross: 20, psimax: 45, psineg: 0, step: 0.25,

    fit: { bend: 90, psi: 35, back0: 0.25, back1: 0.55, nearH: 30, nearX: 0.07, least: 1e-4,

      noraise: 0.999, noraiseIn: 20,

      rim: { h: 40, from: 0.85, to: 0.92, lift0: 4, lift1: 8 } } },
};

const DEG = Math.PI / 180;
const N = 41;
const smooth01 = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

export function installKneePads(vrm, opts = {}) { return through(kneePadSteps(vrm, opts)); }

export function* kneePadSteps(vrm, opts = {}) {
  const hum = vrm?.humanoid;
  if (!hum || !THREE || vrm.scene.userData.kneePads) return vrm?.scene?.userData?.kneePads || null;
  const R = { ...KNEE_PADS, ...(opts.rule || {}) };
  const node = (n) => vrm.scene.getObjectByName(n);
  let mesh = null;
  const probe = node('calf_L');
  vrm.scene.traverse((o) => { if (!mesh && o.isSkinnedMesh && o.skeleton && /^skin_BODY/.test(o.name) && o.skeleton.bones.includes(probe)) mesh = o; });
  if (!probe || !mesh) return null;

  const k0 = Math.ceil(R.stFrom * (N - 1) - 1e-9), k1 = Math.floor(R.stTo * (N - 1) + 1e-9), kShare = Math.round(R.shareAt * (N - 1));
  const lobe = new Float64Array(N), crease = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const s = k / (N - 1);
    lobe[k] = smooth01((s - R.start) / (R.full - R.start)) * (1 - smooth01((s - R.hold) / (R.end - R.hold)));
    crease[k] = R.crease * (1 - smooth01((s - R.creaseFrom) / (R.creaseTo - R.creaseFrom)));
  }
  const legs = [];
  for (const [sd, side] of [['L', 'left'], ['R', 'right']]) {
    const g = { sd, shin: hum.getNormalizedBoneNode(side + 'LowerLeg'),
      thigh: node('thigh_' + sd), calf: node('calf_' + sd), foot: node('foot_' + sd), ok: false, why: 'not read yet' };
    if (!g.shin || !g.thigh || !g.calf || !g.foot) continue;

    const sk0 = mesh.skeleton;
    g.lobes = [];
    for (const [seg, pars] of [['calf', ['calf_', 'calf_twist_01_']], ['thigh', ['thigh_', 'thigh_twist_02_']]]) {
      for (let k = 0; k < 2; k++) {
        const n = node(`helper_lobe_${seg}${k}_${sd}`), p = node(pars[k] + sd);
        const kn = n ? sk0.bones.indexOf(n) : -1, kp = p ? sk0.bones.indexOf(p) : -1;
        if (kn >= 0 && kp >= 0 && n.parent === p) g.lobes.push({ node: n, k: kn, kp, calf: seg === 'calf' });
      }
    }
    const hk = node('helper_knee_' + sd);
    g.helper = hk ? { node: hk, p0: hk.position.clone(), outP: hk.position.clone(), out: 0 } : null;

    g.book = null;
    {
      const bt = node('helper_crease_t_' + sd), bc = node('helper_crease_c_' + sd);
      const kt = bt ? sk0.bones.indexOf(bt) : -1, kc = bc ? sk0.bones.indexOf(bc) : -1, kk = hk ? sk0.bones.indexOf(hk) : -1;
      if (hk && bt && bc && bt.parent === hk && bc.parent === hk && kt >= 0 && kc >= 0 && kk >= 0) {
        g.book = { t: bt, c: bc, kt, kc, kk, ok: false, psiT: 0, psiC: 0, plane: 0, e: 0, sides: null };
      }
    }
    g.rFront = 0;
    g.Tc = new Float64Array(N); g.Tt = new Float64Array(N); g.Lc = 0; g.Lt = 0;
    g.bend = 0; g.fold = 180; g.kzC = 1; g.kxC = 1; g.kzT = 1; g.kxT = 1;
    legs.push(g);
  }
  if (!legs.length) return null;
  const pads = { enabled: opts.enabled !== false, squash: opts.squash !== false, rule: R, legs, reads: 0, version: -1,
    refits: { skin: null, cloth: {} }, deal0: null };

  const cloth = [];
  if (legs.some((g) => g.book)) {
    vrm.scene.traverse((o) => {
      if (o !== mesh && o.isSkinnedMesh && o.skeleton && /^garment_trousers/.test(o.name) && legs.some((g) => g.book && o.skeleton.bones.includes(g.book.t))) cloth.push({ m: o, version: -1 });
    });
  }

  const v = new THREE.Vector3();

  const four = (a) => { const l = !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 4 ? a.array : null; return l ? (i, c) => l[4 * i + c] : (i, c) => a.getComponent(i, c); };
  const read = () => through(readSteps());
  function* readSteps() {
    const sk = mesh.skeleton, geo = mesh.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, sj = four(si), sv = four(sw);
    pads.version = pos.version; pads.reads++;

    if (!pads.deal0) pads.deal0 = dealOf(si, sw);
    const SI0 = pads.deal0.si, SW0 = pads.deal0.sw;
    const restOf = (b) => { const k = sk.bones.indexOf(b); if (k < 0) return null; const e = sk.boneInverses[k].elements; return [-e[12], -e[13], -e[14]]; };
    const n = pos.count, P = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
    for (const g of legs) {
      const K = restOf(g.calf), H = restOf(g.thigh), A = restOf(g.foot);
      g.ok = false;
      if (!K || !H || !A) { g.why = 'a leg joint is not in the skin'; continue; }
      const kPad0 = g.lobes.length === 4 ? g.lobes[0].k : -1, kPad1 = g.lobes.length === 4 ? g.lobes[1].k : -1;
      let padded = null;
      for (const seg of ['calf', 'thigh']) {
        if (due(1)) yield;
        const far = seg === 'thigh' ? H : A;
        const ax = far[0] - K[0], ay = far[1] - K[1], az = far[2] - K[2], L = Math.hypot(ax, ay, az);
        const a = [ax / L, ay / L, az / L];
        let bx = -(-a[2]) * a[0], by = -(-a[2]) * a[1], bz = -1 - (-a[2]) * a[2];
        const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
        const sx = a[1] * bz - a[2] * by, sy = a[2] * bx - a[0] * bz, sz = a[0] * by - a[1] * bx;

        const own = new Uint8Array(sk.bones.length);
        sk.bones.forEach((b, k) => { if (b.name.endsWith('_' + g.sd) && (b.name.startsWith(seg) || b.name.startsWith('helper_knee') || b.name.startsWith('helper_lobe_' + seg))) own[k] = 1; });
        const T = new Float64Array(N).fill(NaN);
        let wb = 0, nb = 0, wf = 0, nf = 0, front = 0;
        for (let i = 0; i < n; i++) {
          let w = 0, wp = 0;
          for (let c = 0; c < 4; c++) { const j = SI0[4 * i + c], x = SW0[4 * i + c]; if (own[j]) w += x; if (j === kPad0 || j === kPad1) wp += x; }
          if (!(w > 0.5)) continue;
          const dx = P[3 * i] - K[0], dy = P[3 * i + 1] - K[1], dz = P[3 * i + 2] - K[2];
          const s = (dx * a[0] + dy * a[1] + dz * a[2]) / L;
          if (s < -R.band || s > 1 + R.band) continue;
          const rx = dx - s * L * a[0], ry = dy - s * L * a[1], rz = dz - s * L * a[2];
          const beh = rx * bx + ry * by + rz * bz, lat = rx * sx + ry * sy + rz * sz;
          if (Math.abs(lat) >= R.lat * L) continue;

          if (seg === 'calf' && R.front && Math.abs(s) < R.front.band && Math.abs(lat) < R.front.lat * L && -beh > front) front = -beh;
          if (seg === 'calf' && s > R.full + 0.02 && s < R.hold) {
            if (beh > R.least * L) { wb += wp; nb++; } else if (beh < -0.5 * R.least * L && Math.abs(lat) < 0.5 * R.lat * L) { wf += wp; nf++; }
          }
          if (!(beh > R.least * L)) continue;
          const i0 = Math.max(0, Math.ceil((s - R.band) * (N - 1))), i1 = Math.min(N - 1, Math.floor((s + R.band) * (N - 1)));
          for (let k = i0; k <= i1; k++) if (Math.abs(s - k / (N - 1)) < R.band && !(T[k] >= beh)) T[k] = beh;
        }
        if (seg === 'calf') { padded = { back: nb ? wb / nb : 0, front: nf ? wf / nf : 0 }; g.rFront = front; }

        let first = -1, last = -1;
        for (let k = 0; k < N; k++) if (!Number.isNaN(T[k])) { if (first < 0) first = k; last = k; }
        if (first < 0) { g.why = `no skin behind the ${seg}'s line`; padded = null; break; }
        for (let k = 0; k < N; k++) {
          if (!Number.isNaN(T[k])) continue;
          if (k < first) T[k] = T[first];
          else if (k > last) T[k] = T[last];
          else { let p = k, q = k; while (Number.isNaN(T[p])) p--; while (Number.isNaN(T[q])) q++; T[k] = T[p] + (T[q] - T[p]) * (k - p) / (q - p); }
        }
        const M = seg === 'calf' ? g.Tc : g.Tt;
        for (let k = 0; k < N; k++) {
          const lo = Math.max(0, k - 1), hi = Math.min(N - 1, k + 1);
          if (hi - lo === 1) M[k] = 0.5 * (T[lo] + T[hi]);
          else { const x = T[lo], y = T[k], z = T[hi]; M[k] = Math.max(Math.min(x, y), Math.min(Math.max(x, y), z)); }
        }
        if (seg === 'calf') g.Lc = L; else g.Lt = L;
      }
      if (!padded) continue;
      g.padded = padded;
      g.ok = g.lobes.length === 4 && padded.back > 0.5 && padded.front < 0.02;
      g.why = g.ok ? '' : g.lobes.length !== 4 ? 'this body has no lobe joints'
        : `the skin's weights are not the lobes' (the calf's lobe joints hold ${padded.back.toFixed(2)} of the calf's back, ${padded.front.toFixed(2)} of the shin's front)`;
    }

    pads.refits.skin = yield* refit(mesh, P, pads.deal0);
    if (due(1)) yield;

    for (const g of legs) {
      const bk = g.book;
      if (!bk) continue;
      bk.ok = false;
      const K = restOf(g.calf);
      if (!K) continue;
      const kind = new Int8Array(sk.bones.length).fill(-1);
      sk.bones.forEach((b, k) => {
        const nm = b.name;
        if (!nm.endsWith('_' + g.sd)) return;
        kind[k] = k === bk.kt || k === bk.kc ? 3 : nm.startsWith('helper_lobe_thigh') ? 1 : nm.startsWith('helper_lobe_calf') ? 5
          : nm.startsWith('helper_knee') ? 2 : (nm.startsWith('calf') || nm.startsWith('foot') || nm.startsWith('ball')) ? 4 : 0;
      });
      bk.sides = [];
      for (const kb of [bk.kt, bk.kc]) {
        const rows = [];
        for (let i = 0; i < n; i++) {
          for (let c = 0; c < 4; c++) if (sj(i, c) === kb && sv(i, c) > 0) { rows.push(i); break; }
        }
        const m = rows.length, S = { n: m, y: new Float64Array(m), z: new Float64Array(m), sh: Array.from({ length: 6 }, () => new Float64Array(m)),
          A: new Float64Array(m), Py: new Float64Array(m), Pz: new Float64Array(m) };
        rows.forEach((i, r) => {
          S.y[r] = 1000 * (P[3 * i + 1] - K[1]); S.z[r] = 1000 * (P[3 * i + 2] - K[2]);
          let tot = 0;
          for (let c = 0; c < 4; c++) { const w = sv(i, c); tot += w; }
          for (let c = 0; c < 4; c++) {
            const j = sj(i, c), w = sv(i, c);
            if (w > 0 && kind[j] >= 0) S.sh[kind[j]][r] += w / (tot || 1);
          }
        });
        bk.sides.push(S);
      }
      bk.ok = bk.sides[0].n > 0 && bk.sides[1].n > 0;
    }

    if (opts.verbose && !pads.said && legs.some((g) => !g.ok)) { pads.said = true; console.info('[knee_pads] the lobes stand still (the kneecap\'s ring is held): ' + legs.filter((g) => !g.ok).map((g) => `${g.sd}: ${g.why}`).join('; ')); }
  }

  function dealOf(si, sw) {

    if ([si, sw].every((a) => !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 4)) return { si: Int32Array.from(si.array), sw: Float32Array.from(sw.array) };
    const n = si.count, J = new Int32Array(4 * n), W = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { J[4 * i + c] = si.getComponent(i, c); W[4 * i + c] = sw.getComponent(i, c); }
    return { si: J, sw: W };
  }

  const LEG_JOINTS = new Set(['thigh', 'thigh_twist_01', 'thigh_twist_02', 'calf', 'calf_twist_01', 'calf_twist_02', 'helper_knee',
    'helper_lobe_calf0', 'helper_lobe_calf1', 'helper_lobe_thigh0', 'helper_lobe_thigh1', 'foot', 'ball', 'helper_crease_t', 'helper_crease_c']);
  function* refit(m, P = null, deal0 = null) {
    const F = R.book && R.book.fit, eps = R.book ? R.book.eps : 0, out = [];
    const sk = m.skeleton, geo = m.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    if (!F || !sk || !pos || !si || !sw) return out;
    const sj = four(si), sv = four(sw);
    const n = pos.count;
    if (!P) {
      P = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
    }
    const restOf = (b) => { const k = sk.bones.indexOf(b); if (k < 0) return null; const e = sk.boneInverses[k].elements; return [-e[12], -e[13], -e[14]]; };
    const H = new Float64Array(n), BK = new Float64Array(n), LG = new Uint8Array(n), q = new Float64Array(n);
    let wrote = false;
    for (const g of legs) {
      if (due(2)) yield;
      const bk = g.book;
      if (!bk || !g.helper) continue;
      const kk = sk.bones.indexOf(g.helper.node), kt = sk.bones.indexOf(bk.t), kc = sk.bones.indexOf(bk.c);
      const K = restOf(g.calf), A = restOf(g.foot);
      if (kk < 0 || kt < 0 || kc < 0 || !K || !A) continue;

      let wx = A[0] - K[0], wy = A[1] - K[1], wz = A[2] - K[2];
      const wl = Math.hypot(wx, wy, wz); wx /= wl; wy /= wl; wz /= wl;
      let bx = wz * wx, by = wz * wy, bz = -1 + wz * wz;
      const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
      const ax = wy * bz - wz * by, ay = wz * bx - wx * bz, az = wx * by - wy * bx;

      const kind = new Int8Array(sk.bones.length).fill(-1), leg = new Uint8Array(sk.bones.length);
      sk.bones.forEach((b, k) => {
        const nm = b.name;
        if (!nm.endsWith('_' + g.sd)) return;
        kind[k] = k === kt || k === kc ? 3 : nm.startsWith('helper_lobe_thigh') ? 1 : nm.startsWith('helper_lobe_calf') ? 5
          : nm.startsWith('helper_knee') ? 2 : (nm.startsWith('calf') || nm.startsWith('foot') || nm.startsWith('ball')) ? 4 : 0;
        if (LEG_JOINTS.has(nm.slice(0, -2))) leg[k] = 1;
      });

      const RM = deal0 ? F.rim : null, sgo = g.sd === 'L' ? 1 : -1;
      let rback = -Infinity, rim = -Infinity;
      for (let i = 0; i < n; i++) {
        const dx = P[3 * i] - K[0], dy = P[3 * i + 1] - K[1], dz = P[3 * i + 2] - K[2];
        H[i] = -1000 * (dx * wx + dy * wy + dz * wz); BK[i] = dx * bx + dy * by + dz * bz; LG[i] = 0; q[i] = 0;
        let tot = 0, lw = 0;
        for (let c = 0; c < 4; c++) { const w = sv(i, c); tot += w; if (leg[sj(i, c)]) lw += w; }
        if (!(tot > 0) || lw / tot < 0.5) continue;
        LG[i] = 1;
        const across = dx * ax + dy * ay + dz * az;
        if (Math.abs(H[i]) < F.nearH && Math.abs(across) < F.nearX && BK[i] > rback) rback = BK[i];
        if (RM && Math.abs(H[i]) < RM.h && BK[i] > 0 && sgo * across > rim) rim = sgo * across;
      }
      if (!(rback > 0)) continue;

      const b = F.bend, be = 0.5 * b * DEG, bb = b * DEG, cbe = Math.cos(be), sbe = Math.sin(be), cb = Math.cos(bb), sb = Math.sin(bb);
      const cand = [], SH = [];
      let at = 0, wt = 0, ac = 0, wc = 0;
      for (let i = 0; i < n; i++) {
        if (!(BK[i] > 0)) continue;
        let tot = 0, has = false;
        for (let c = 0; c < 4; c++) { const j = sj(i, c); tot += sv(i, c); if (j === kk || j === kt || j === kc) has = true; }
        if (!has) continue;
        const s = [0, 0, 0, 0, 0, 0];
        for (let c = 0; c < 4; c++) { const j = sj(i, c), w = sv(i, c), kd = kind[j]; if (w > 0 && kd >= 0) s[kd === 3 ? 2 : kd] += w / (tot || 1); }
        if (s[2] < 1e-3) continue;
        const y = 1000 * (P[3 * i + 1] - K[1]), z = 1000 * (P[3 * i + 2] - K[2]), T = s[0] + s[1], C = s[4] + s[5];
        const py = T * y + s[2] * (y * cbe - z * sbe) + C * (y * cb - z * sb);
        const pz = T * z + s[2] * (y * sbe + z * cbe) + C * (y * sb + z * cb);
        const a = Math.atan2(py, -pz) / DEG;
        if (H[i] > 0) { at += s[2] * a; wt += s[2]; } else { ac += s[2] * a; wc += s[2]; }
        cand.push(i); SH.push(s);
      }
      const tp = 0.5 * (at / Math.max(1e-9, wt) + ac / Math.max(1e-9, wc)) * DEG, m1 = Math.cos(tp), m2 = Math.sin(tp);
      const tT = 0.5 * b * DEG - F.psi * DEG, tC = 0.5 * b * DEG + F.psi * DEG;
      for (let r = 0; r < cand.length; r++) {
        const i = cand[r], s = SH[r], y = 1000 * (P[3 * i + 1] - K[1]), z = 1000 * (P[3 * i + 2] - K[2]);
        const up = H[i] > 0, sg = up ? 1 : -1, th = up ? tT : tC, T = s[0] + s[1], C = s[4] + s[5];
        const A0 = T * (y * m1 + z * m2) + C * ((y * cb - z * sb) * m1 + (y * sb + z * cb) * m2);
        const dR = (y * cbe - z * sbe) * m1 + (y * sbe + z * cbe) * m2;
        const dB = (y * Math.cos(th) - z * Math.sin(th)) * m1 + (y * Math.sin(th) + z * Math.cos(th)) * m2;
        const den = s[2] * (dB - dR);
        if (Math.abs(den) < 1e-6) continue;
        const qb = smooth01((BK[i] / rback - F.back0) / (F.back1 - F.back0));
        q[i] = Math.min(1, Math.max(0, (sg * eps - A0 - s[2] * dR) / den)) * qb;

        if (F.noraise && deal0 && qb < F.noraise) {
          const inner = (g.sd === 'L' ? -1000 : 1000) * ((P[3 * i] - K[0]) * ax + (P[3 * i + 1] - K[1]) * ay + (P[3 * i + 2] - K[2]) * az);
          if (inner > F.noraiseIn) {
            let r0 = 0, b0 = 0;
            for (let c = 0; c < 4; c++) {
              const j = deal0.si[4 * i + c], w = deal0.sw[4 * i + c];
              if (j === kk || j === kt || j === kc) r0 += w;
              if (j === kt || j === kc) b0 += w;
            }
            q[i] = Math.min(q[i], r0 > 0 ? b0 / r0 : 0);
          }
        }
      }

      let rimLift = 0, rimW = 0;
      if (RM && rim > 0) {
        const psr = F.psi * DEG;
        for (let pass = 0; pass < 2; pass++) {
          if (pass === 1) { rimW = smooth01((rimLift - RM.lift0) / (RM.lift1 - RM.lift0)); if (!(rimW > 0)) break; }
          for (let r = 0; r < cand.length; r++) {
            const i = cand[r];
            const dx = P[3 * i] - K[0], dy = P[3 * i + 1] - K[1], dz = P[3 * i + 2] - K[2];
            const fade = smooth01((sgo * (dx * ax + dy * ay + dz * az) / rim - RM.from) / (RM.to - RM.from));
            if (!(fade > 0)) continue;
            let r0 = 0, b0 = 0;
            for (let c = 0; c < 4; c++) {
              const j = deal0.si[4 * i + c], w = deal0.sw[4 * i + c];
              if (j === kk || j === kt || j === kc) r0 += w;
              if (j === kt || j === kc) b0 += w;
            }
            const up = q[i] - (r0 > 0 ? b0 / r0 : 0);
            if (!(up > 0)) continue;
            if (pass === 1) { q[i] -= up * fade * rimW; continue; }

            let sr = -1, sbk = -1, free = false;
            for (let c = 0; c < 4; c++) {
              const j = sj(i, c);
              if (j === kk && sr < 0) sr = c;
              if ((j === kt || j === kc) && sbk < 0) sbk = c;
            }
            for (let c = 0; c < 4; c++) if (c !== sr && !(sv(i, c) > 0)) free = true;
            if (!LG[i] || sr < 0 || !(sbk >= 0 || (free && q[i] > F.least))) continue;
            const lift = fade * up * SH[r][2] * psr * Math.hypot(1000 * dy, 1000 * dz);
            if (lift > rimLift) rimLift = lift;
          }
        }
      }

      let nw = 0, room = 0;
      for (let i = 0; i < n; i++) {
        if (!LG[i]) continue;
        let sr = -1, sbk = -1, wk = 0;
        for (let c = 0; c < 4; c++) {
          const j = sj(i, c);
          if (j === kk && sr < 0) sr = c;
          if ((j === kt || j === kc) && sbk < 0) sbk = c;
          if (j === kk || j === kt || j === kc) wk += sv(i, c);
        }
        if (sr < 0 || !(wk > 0)) continue;
        let f = sbk;
        if (f < 0) {
          if (!(q[i] > F.least)) continue;
          for (let c = 0; c < 4; c++) if (c !== sr && !(sv(i, c) > 0)) { f = c; break; }
          if (f < 0) { room++; continue; }
        }
        const tgt = H[i] > 0 ? kt : kc, wb = q[i] * wk;
        if (sj(i, f) === tgt && Math.abs(sv(i, f) - wb) <= 1e-6) continue;
        si.setComponent(i, f, tgt); sw.setComponent(i, f, wb); sw.setComponent(i, sr, wk - wb);
        nw++; wrote = true;
      }
      out.push({ side: g.sd, written: nw, no_room: room, rback_mm: +(1000 * rback).toFixed(1),
        rim_mm: rim > 0 ? +(1000 * rim).toFixed(1) : null, rim_lift_mm: +rimLift.toFixed(2), rim_w: +rimW.toFixed(3) });
    }
    if (wrote) { sw.clearUpdateRanges?.(); si.needsUpdate = true; sw.needsUpdate = true; }
    return out;
  }

  const mv = [1, 1];
  function moves(T, L, f, spread, girth, cap) {
    const k = Math.tan(f * DEG);
    let closed = R.floor, want = 1, D = 0;
    for (let i = k0; i <= k1; i++) {
      const t = Math.max(1e-4, T[i]), room = (i / (N - 1)) * L * k + crease[i] * L;
      D += Math.max(0, 1 - room / t);
      const B = lobe[i];
      if (B < 1e-6) continue;
      const stay = Math.min(t, room + R.keep);
      want = Math.min(want, 1 - (1 - stay / t) / B);
      const a = B * (1 - R.floor) * t * (1 - smooth01((t - room) / R.closedFrom));
      closed = Math.max(closed, 1 - (1 - (stay - a) / t) / B);
    }
    mv[0] = Math.min(1, Math.max(closed, want));
    mv[1] = 1 + Math.min(cap, Math.max(spread * D / (k1 - k0 + 1), girth * (1 - mv[0])));
    return mv;
  }

  const Bk = R.book;
  function bookOf(g) {
    const bk = g.book;
    if (!bk) return;
    const b = g.bend;
    let e = 0;
    if (pads.enabled && bk.ok && Bk) e = smooth01((b - Bk.from) / (Bk.to - Bk.from)) * (1 - smooth01((b - Bk.out0) / (Bk.out1 - Bk.out0)));
    bk.e = e;
    let pT = 0, pC = 0;
    if (e > 0) {
      const be = 0.5 * b * DEG, bb = b * DEG, cbe = Math.cos(be), sbe = Math.sin(be), cb = Math.cos(bb), sb = Math.sin(bb);
      const kzT = g.kzT, kzC = g.kzC;

      let a0 = 0, a1 = 0;
      for (let s = 0; s < 2; s++) {
        const S = bk.sides[s], sh = S.sh;
        let wsum = 0, asum = 0;
        for (let r = 0; r < S.n; r++) {
          const y = S.y[r], z = S.z[r];
          const py = (sh[0][r] + sh[1][r]) * y + sh[2][r] * (y * cbe - z * sbe) + sh[4][r] * (y * cb - z * sb) + sh[5][r] * (y * cb - kzC * z * sb);
          const pz = sh[0][r] * z + sh[1][r] * kzT * z + sh[2][r] * (y * sbe + z * cbe) + sh[4][r] * (y * sb + z * cb) + sh[5][r] * (y * sb + kzC * z * cb);
          S.Py[r] = py; S.Pz[r] = pz;
          const w = sh[3][r];
          asum += w * Math.atan2(py + w * (y * cbe - z * sbe), -(pz + w * (y * sbe + z * cbe)));
          wsum += w;
        }
        const mean = wsum > 0 ? asum / wsum : be;
        if (s === 0) a0 = mean; else a1 = mean;
      }
      const tp = 0.5 * (a0 + a1), ctp = Math.cos(tp), stp = Math.sin(tp);
      bk.plane = tp / DEG;
      for (let s = 0; s < 2; s++) {
        const S = bk.sides[s], sg = s === 0 ? 1 : -1, w3 = S.sh[3];
        for (let r = 0; r < S.n; r++) S.A[r] = S.Py[r] * ctp + S.Pz[r] * stp;
        let best = Infinity, bp = 0;
        for (let k = 0, p = -Bk.psineg; p <= Bk.psimax + 1e-9; k++, p = -Bk.psineg + k * Bk.step) {
          const th = (s === 0 ? 0.5 * b - p : 0.5 * b + p) * DEG - tp;
          const c = Math.cos(th), sn = Math.sin(th);
          let cost = 0;
          for (let r = 0; r < S.n; r++) {
            const w = w3[r];
            const d = sg * (S.A[r] + w * (S.y[r] * c - S.z[r] * sn)) - Bk.eps;
            cost += w * (d < 0 ? Bk.cross : 1) * d * d;
          }
          if (cost < best) { best = cost; bp = p; }
        }
        if (s === 0) pT = bp; else pC = bp;
      }
    }
    bk.psiT = e * pT; bk.psiC = e * pC;

    const inv = mesh.skeleton.boneInverses, eb = inv[bk.kk].elements;
    for (let s = 0; s < 2; s++) {
      const nd = s === 0 ? bk.t : bk.c, eo = inv[s === 0 ? bk.kt : bk.kc].elements;
      const ang = (s === 0 ? -bk.psiT : bk.psiC) * DEG, c = Math.cos(ang), sn = Math.sin(ang);
      const ox = eb[12] - eo[12], oy = eb[13] - eo[13], oz = eb[14] - eo[14];
      nd.quaternion.set(Math.sin(0.5 * ang), 0, 0, Math.cos(0.5 * ang));
      nd.position.set(ox, oy * c - oz * sn, oy * sn + oz * c);
    }
  }

  pads.steps = function* () { if (mesh.geometry.attributes.position.version !== pads.version) yield* readSteps(); };
  pads.update = () => {
    if (mesh.geometry.attributes.position.version !== pads.version) read();
    for (const c of cloth) {
      const ver = c.m.geometry.attributes.position.version;
      if (ver !== c.version) {
        c.version = ver;
        if (!c.deal0) c.deal0 = dealOf(c.m.geometry.attributes.skinIndex, c.m.geometry.attributes.skinWeight);
        pads.refits.cloth[c.m.name] = through(refit(c.m, null, c.deal0));
      }
    }
    for (const g of legs) {
      const q = g.shin.quaternion;

      g.bend = Math.atan2(2 * (q.y * q.z + q.w * q.x), 1 - 2 * (q.x * q.x + q.z * q.z)) / DEG;
      g.fold = 180 - g.bend;
      g.kzC = 1; g.kxC = 1; g.kzT = 1; g.kxT = 1;
      if (pads.enabled && pads.squash && g.ok && g.fold < R.fromFold) {
        const fc = g.fold * g.Tc[kShare] / (g.Tc[kShare] + g.Tt[kShare]);
        let m = moves(g.Tc, g.Lc, fc, R.spread.calf, R.girth.calf, R.spreadCap.calf);
        g.kzC = m[0]; g.kxC = m[1];
        m = moves(g.Tt, g.Lt, g.fold - fc, R.spread.thigh, R.girth.thigh, R.spreadCap.thigh);
        g.kzT = m[0]; g.kxT = m[1];
        const e = smooth01((g.bend - R.easeFrom) / (R.easeTo - R.easeFrom));
        g.kzC = 1 - (1 - g.kzC) * e; g.kxC = 1 + (g.kxC - 1) * e;
        g.kzT = 1 - (1 - g.kzT) * e; g.kxT = 1 + (g.kxT - 1) * e;
      }

      if (g.lobes.length === 4) {
        const inv = mesh.skeleton.boneInverses;
        for (let i = 0; i < 4; i++) {
          const L = g.lobes[i], kx = L.calf ? g.kxC : g.kxT, kz = L.calf ? g.kzC : g.kzT;
          const eo = inv[L.k].elements, eb = inv[L.kp].elements;
          L.node.scale.x = kx; L.node.scale.z = kz;
          L.node.position.set(kx * (eb[12] - eo[12]), eb[13] - eo[13], kz * (eb[14] - eo[14]));
        }
      }

      const h = g.helper;
      if (h) {
        const hp = h.node.position, hq = h.node.quaternion;
        if (hp.x !== h.outP.x || hp.y !== h.outP.y || hp.z !== h.outP.z) h.p0.copy(hp);

        h.out = (pads.enabled && R.front && g.rFront > 0) ? g.rFront * Math.min(R.front.cap, R.front.rise * Math.max(0, g.bend - R.front.from) / 90) : 0;
        if (h.out === 0) hp.copy(h.p0);
        else hp.set(h.p0.x + h.out * 2 * (hq.x * hq.z + hq.w * hq.y), h.p0.y + h.out * 2 * (hq.y * hq.z - hq.w * hq.x), h.p0.z + h.out * (1 - 2 * (hq.x * hq.x + hq.y * hq.y)));
        h.outP.copy(hp);
      }

      bookOf(g);
    }
  };

  pads.info = () => legs.map((g) => ({ side: g.sd, ok: g.ok, why: g.why, padded: g.padded || null, bend: +g.bend.toFixed(2),
    calf_kz: +g.kzC.toFixed(3), calf_kx: +g.kxC.toFixed(3), thigh_kz: +g.kzT.toFixed(3), thigh_kx: +g.kxT.toFixed(3),
    front_mm: +(1000 * g.rFront).toFixed(1), front_out_mm: g.helper ? +(1000 * g.helper.out).toFixed(2) : null,
    L_mm: [+(1000 * g.Lc).toFixed(1), +(1000 * g.Lt).toFixed(1)],
    calf_back_mm: Array.from(g.Tc.subarray(k0, k1 + 1), (x) => +(1000 * x).toFixed(1)),
    thigh_back_mm: Array.from(g.Tt.subarray(k0, k1 + 1), (x) => +(1000 * x).toFixed(1)),
    book: g.book ? { ok: g.book.ok, e: +g.book.e.toFixed(3), psiT: +g.book.psiT.toFixed(2), psiC: +g.book.psiC.toFixed(2), plane: +g.book.plane.toFixed(2),
      n: g.book.sides ? g.book.sides.map((S) => S.n) : null,
      refit: (pads.refits.skin || []).find((r) => r.side === g.sd) || null } : null }));
  yield* readSteps();
  const upd = hum.update.bind(hum);
  hum.update = (...a) => { pads.update(); return upd(...a); };
  vrm.scene.userData.kneePads = pads;
  return pads;
}
