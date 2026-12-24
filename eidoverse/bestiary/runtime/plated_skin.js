// plated_skin.js: THE ALLIGATOR LIZARD'S COAT OF PLATES ON ANYBODY. The wearer keeps his own colours and his own skin's folds; what changes is what the skin is made of: rows of keeled horn plates that lie over one another from neck to tail and
// down every limb, smooth broad ones below, a soft fold of small grains between the two along the flank (hers too), the same grains wherever a limb joins the body and on the head.
//
//   import { wearPlates } from './plated_skin.js';
//   const p = wearPlates(creature, { plate: 0.012, amount: 1, bands: 0.5, keel: 1, gloss: 1, rim: 1 });        (create({ species, plates: { ... } }) does it at birth)
//   p.amount.value = 0.4;  p.bands.value = 0;  p.remove();
//
//   plate    a plate's length along the body, metres of the wearer's file (default: a sixtieth of his trunk)
//   amount   0 his own skin .. 1 plates        bands   0 .. 1 her cross bands, dark and pale, in his own colours
//   skip     (mesh) => true: this mesh keeps its skin (default: eyes, cards, everything that is no skinned surface of some size)
//
// HOW IT LIES: no texture page of the wearer is asked. Every point gets, once, from his own joints as he was built: how far along his body (or limb) it lies, how far round from the ridge of the back (or the limb's outer side), and how much it belongs to that
// part alone. One small tile of eight by eight plates, made here (no file), repeats over it. One more look-up of two small textures and one grain in the shader; no triangle, no draw call.
const THREE = globalThis.THREE;
const S = 512, NP = 8, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const roll = (i, j, k) => { let h = (Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1103515245)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** eight rows of eight plates, 1.9 by 1.55 mm of life each, as on her: across, along (toward the tail): slopes, height, the dark gap; rim, tone, shadow, and a smooth kind without keel for the belly */
function tile(belly) {
    const L = 1.9, W = 1.55, H = new Float32Array(S * S), A = new Uint16Array(S * S * 4), B = new Uint8Array(S * S * 4), hf = THREE.DataUtils.toHalfFloat, q = (v) => ((v % NP) + NP) % NP, g = [], salt = belly ? 50 : 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const r = (y + 0.5) / S * NP, c = (x + 0.5) / S * NP, j = Math.floor(c), v = 2 * (c - j) - 1, av = Math.abs(v), cut = belly ? 0.24 : 0.23, bow = cut * (av < 0.8 ? 0.75 * av ** 2.2 : 0.75 * 0.8 ** 2.2 + (av - 0.8) * 2.7);
        const near = Math.floor(r + 0.5), k = Math.floor(r + bow + 0.10 * (roll(q(near), j, 3 + salt) - 0.5)), e1 = roll(q(k), j, 11 + salt), e2 = roll(q(k), j, 12 + salt), t = Math.min(1, Math.max(0, r + bow - k)), tm = t * L, end = (1 - t) * L, side = (1 - av) * W / 2, H0 = (belly ? 0.058 : 0.085) * (0.8 + 0.4 * e1);
        const crease = Math.exp(-((side / 0.05) ** 2)); let h = H0 * (0.15 + 0.85 * t) - H0 * 0.8 * Math.exp(-end / 0.05) - (belly ? 0.012 : 0.040) * av ** 2.2 - (belly ? 0 : 0.018 * (2 * t - 1) ** 2) + H0 * 0.4 * (e2 - 0.5) * v - 0.030 * crease;
        if (!belly) h += 0.088 * Math.exp(-(Math.abs((v + 0.10 * (e2 - 0.5)) * W / 2 / 0.20) ** 1.6)) * (0.4 + 0.6 * t) * ss(0, 0.2, t) * (1 - 0.45 * ss(0.88, 1, t));
        const i = y * S + x; H[i] = h; g[i] = Math.max(Math.exp(-((tm / 0.055) ** 2)) * (belly ? 0.5 : 0.9), (belly ? 0.16 : 0.34) * crease);
        B[4 * i] = 255 * Math.max(Math.exp(-((Math.max(end - 0.05, 0) / 0.085) ** 2)), v > 0 ? 0.74 * Math.exp(-((Math.max(side - 0.05, 0) / 0.06) ** 2)) : 0) * (1 - 0.4 * crease); B[4 * i + 1] = 255 * e1; B[4 * i + 2] = 255 * Math.exp(-tm / 0.42); B[4 * i + 3] = 255 * e2;
    }
    const w = (v) => ((v % S) + S) % S, dx = W * NP / S, dy = L * NP / S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; A[4 * i] = hf((H[y * S + w(x + 1)] - H[y * S + w(x - 1)]) / (2 * dx)); A[4 * i + 1] = hf((H[w(y + 1) * S + x] - H[w(y - 1) * S + x]) / (2 * dy)); A[4 * i + 2] = hf(H[i]); A[4 * i + 3] = hf(g[i]); }
    const make = (d, type) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    return [make(A, THREE.HalfFloatType), make(B, THREE.UnsignedByteType)];
}
let tiles = null;

/** for every point of a skinned mesh: [along, round from the ridge, round from the underside, how much it is plated there] and [1 below the fold] */
export function lie(mesh, record, fold) {
    const sk = mesh.skeleton, n = sk.bones.length, at = sk.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), ix = new Map(sk.bones.map((b, i) => [b.name, i])), up = sk.bones.map((b) => ix.get(b.parent?.name) ?? -1);
    // the lines he is built along: his trunk (every joint that is in no other line, from the tail's root to the head), each limb and arm, the tail
    const lines = [], own = new Int16Array(n).fill(-1), trunk = /^(hips|pelvis|body|spine|chest|thorax|torso|neck|crown|mantle)/i, headed = /^(head|jaw|eye|lid|tongue|lip|cheek|throat|ear|nose|snout|gill|horn|mandible|brow)/i;
    const put = (js, kind) => { const l = { kind, j: js }; js.forEach((i) => { own[i] = lines.length; }); lines.push(l); return l; };
    for (const c of record.chains ?? []) { const js = c.joints.map((q) => ix.get(q)).filter((q) => q != null); if (js.length > 1 && !/^(eye|tongue)/.test(c.kind)) put(js, c.kind); }
    const mid = sk.bones.map((b, i) => i).filter((i) => own[i] < 0 && trunk.test(sk.bones[i].name)).sort((a, b) => at[b].z - at[a].z);
    if (mid.length > 1) { const k = lines.findIndex((l) => l.kind === 'tail'), tl = k >= 0 ? lines[k].j : [], l = { kind: 'trunk', j: [...mid, ...tl], trunk: mid.length }; if (k >= 0) lines[k] = l; else lines.push(l); const at_ = lines.indexOf(l); l.j.forEach((i) => { own[i] = at_; }); }                 // (trunk and tail are one line)
    for (let i = 0; i < n; i++) if (own[i] < 0) { let p = up[i]; while (p >= 0 && own[p] < 0) p = up[p]; own[i] = p >= 0 ? own[p] : -1; }                       // (fingers, twists, helpers go with the line they hang on)
    const head = new Uint8Array(n); for (let i = 0; i < n; i++) { let p = i; while (p >= 0) { if (headed.test(sk.bones[p].name)) { head[i] = 1; break; } p = up[p]; } }
    const V = new THREE.Vector3(), U = new THREE.Vector3();
    for (const l of lines) { l.p = l.j.map((i) => at[i]); const e = l.p.at(-1).clone().sub(l.p.at(-2)); l.p = [...l.p, l.p.at(-1).clone().addScaledVector(e, 0.8)]; if (l.kind === 'trunk') l.p.unshift(l.p[0].clone().add(V.copy(l.p[0]).sub(l.p[1]).multiplyScalar(0.8))); l.s = [0]; for (let k = 1; k < l.p.length; k++) l.s.push(l.s[k - 1] + l.p[k].distanceTo(l.p[k - 1])); }
    const P = mesh.geometry.attributes.position, J = mesh.geometry.attributes.skinIndex, Wt = mesh.geometry.attributes.skinWeight, N = P.count, a = new Float32Array(N * 4), b = new Float32Array(N), ang = new Float32Array(N), rad = new Float32Array(N), who = new Int16Array(N), T = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3(), M = mesh.bindMatrix;
    for (let i = 0; i < N; i++) {
        const sum = new Map(); let hd = 0; for (let c = 0; c < 4; c++) { const w = Wt.getComponent(i, c), j = J.getComponent(i, c); if (!w) continue; sum.set(own[j], (sum.get(own[j]) ?? 0) + w); if (head[j]) hd += w; }
        let best = -1, share = 0; for (const [k, w] of sum) if (w > share && k >= 0) { best = k; share = w; }
        who[i] = best; if (best < 0) continue;
        const l = lines[best]; V.fromBufferAttribute(P, i).applyMatrix4(M); let far = 1e9, s = 0;
        for (let k = 0; k < l.p.length - 1; k++) { U.copy(l.p[k + 1]).sub(l.p[k]); const len = U.length() || 1e-9; U.divideScalar(len); D.copy(V).sub(l.p[k]); let q = D.dot(U); if (k > 0) q = Math.max(0, q); if (k < l.p.length - 2) q = Math.min(len, q); D.addScaledVector(U, -q); const d = D.lengthSq(); if (d < far) { far = d; s = l.s[k] + q; T.copy(U); R.copy(D); } }
        // round: from the ridge of the back; on a limb from its outer, upper side
        if (l.kind === 'trunk' || l.kind === 'tail') U.set(0, 1, 0); else U.set(Math.sign(l.p[1].x || V.x) || 1, 0.9, 0); U.addScaledVector(T, -U.dot(T)).normalize(); D.crossVectors(T, U); ang[i] = Math.atan2(R.dot(D), R.dot(U)); rad[i] = Math.sqrt(far); a[4 * i] = s; a[4 * i + 3] = ss(0.60, 0.97, share) * (1 - ss(0.25, 0.75, hd));
    }
    // how thick he is along each line: a soft mean, so that columns of plates run on evenly
    lines.forEach((l, k) => { const B = 40, z = new Float32Array(B), c = new Float32Array(B), s0 = l.s[0], s1 = l.s.at(-1); for (let i = 0; i < N; i++) if (who[i] === k) { const q = Math.min(B - 1, Math.max(0, Math.floor((a[4 * i] - s0) / (s1 - s0) * B))); z[q] += rad[i]; c[q]++; } let last = 0; for (let q = 0; q < B; q++) { z[q] = c[q] ? z[q] / c[q] : last; last = z[q]; } for (let q = B - 2; q >= 0; q--) if (!z[q]) z[q] = z[q + 1]; for (let r = 0; r < 6; r++) for (let q = 1; q < B - 1; q++) z[q] = (z[q - 1] + 2 * z[q] + z[q + 1]) / 4; l.r = (s) => { const x = Math.min(B - 1.001, Math.max(0, (s - s0) / (s1 - s0) * B - 0.5)), q = Math.floor(x); return z[q] + (z[q + 1] - z[q]) * (x - q); }; });
    for (let i = 0; i < N; i++) { if (who[i] < 0) continue; const l = lines[who[i]], r = l.r(a[4 * i]), f = l.kind === 'trunk' || l.kind === 'tail' || l.kind.startsWith('leg') ? fold : 9, w = Math.abs(ang[i]); a[4 * i + 1] = ang[i] * r; a[4 * i + 2] = (ang[i] > 0 ? ang[i] - Math.PI : ang[i] + Math.PI) * r; b[i] = w > f ? 1 : 0; const tail = l.trunk ? ss(l.s[l.trunk] ?? 1e9, (l.s[l.trunk + 2] ?? 1e9), a[4 * i]) : 0; a[4 * i + 3] *= f > 8 ? 1 - ss(2.35, 2.7, w) : Math.max(tail, ss(0.05, 0.20, Math.abs(w - f))); }
    mesh.geometry.setAttribute('plateLie', new THREE.BufferAttribute(a, 4)); mesh.geometry.setAttribute('plateUnder', new THREE.BufferAttribute(b, 1));
    const t = lines.find((l) => l.kind === 'trunk') ?? lines[0]; return t ? (t.s[t.trunk ?? t.s.length - 1] ?? t.s.at(-1)) - t.s[0] : 1;
}

export function wearPlates(c, o = {}) {
    const { attribute, texture, vec2, vec3, float, mix, mx_noise_float, uniform } = THREE, group = c.group ?? c, U = { amount: uniform(o.amount ?? 1), bands: uniform(o.bands ?? 0.0), keel: uniform(o.keel ?? 1.0), gloss: uniform(o.gloss ?? 1.0), rim: uniform(o.rim ?? 1.0), plate: uniform(0.01) }, worn = [];
    const js = c.gltf?.parser?.json, record = o.record ?? c.gltf?.userData?.bestiary ?? js?.extras?.bestiary ?? js?.scenes?.[0]?.extras?.bestiary ?? {};
    const skip = o.skip ?? ((m) => /eye|cornea|card|coat|fur|hair|lash|sucker|tooth|teeth|claw|glass|growth/i.test(`${m.name} ${m.material?.name}`) || m.geometry.attributes.position.count < 600);
    tiles ??= [tile(false), tile(true)];
    const [[A0, B0], [A1, B1]] = tiles, list = []; group.traverse((m) => { if (m.isSkinnedMesh && m.visible && !m.userData.shedTail && !skip(m)) list.push(m); });
    let trunk = 0;
    for (const m of list) {
        trunk = Math.max(trunk, lie(m, record, o.fold ?? 1.92));
        const src = m.material, k = src.clone(), at = attribute('plateLie', 'vec4').toVarying(), below = attribute('plateUnder', 'float').toVarying().step(0.5).oneMinus(), L = U.plate, W = L.mul(1.55 / 1.9);
        const c0 = src.colorNode ? vec3(src.colorNode) : src.map ? texture(src.map).rgb.mul(THREE.materialColor.rgb ?? 1) : THREE.materialColor.rgb, n0 = src.normalNode ?? THREE.normalView, r0 = src.roughnessNode ?? THREE.materialRoughness;
        // the tile, laid along him: columns counted from the ridge (back) or from the middle of the belly, rows running on from neck to tail
        const y = at.x.div(L), a0 = vec2(at.y.div(W), y), a1 = vec2(at.z.div(W.mul(1.25)), y), under = below, on = at.w.smoothstep(0.35, 0.75).mul(U.amount);
        const p = mix(texture(A0, a0.div(NP)), texture(A1, a1.div(NP)), under), q = mix(texture(B0, a0.div(NP)), texture(B1, a1.div(NP)), under);
        // grains where no plates lie: round scales by a cell noise in his own body's measure
        const g = THREE.mx_worley_noise_float(THREE.positionGeometry.div(L.mul(0.62))), dome = g.mul(1.25).oneMinus().clamp(0, 1), grain = at.w.smoothstep(0.30, 0.65).oneMinus().mul(U.amount);
        // slopes into the wearer's normal: the frame of the two directions on his skin, from how the coordinates change over the picture
        const P = THREE.positionView, st = mix(vec2(at.y, at.x), vec2(at.z, at.x), under), q0 = P.dFdx(), q1 = P.dFdy(), s0 = st.dFdx(), s1 = st.dFdy(), n = n0, v0 = q1.cross(n), v1 = n.cross(q0), X = v0.mul(s0.x).add(v1.mul(s1.x)), Y = v0.mul(s0.y).add(v1.mul(s1.y)), len = X.dot(X).max(Y.dot(Y)).max(1e-20).inverseSqrt();
        const sx = p.x.mul(U.keel), tilt = X.mul(len).mul(sx.negate()).add(Y.mul(len).mul(p.y.negate())).mul(on.mul(1.15)), hx = dome.dFdx(), hy = dome.dFdy(), det = q0.dot(v0), bump = v0.mul(hx).add(v1.mul(hy)).mul(det.sign()).div(det.abs().max(1e-12)).mul(L.mul(0.075)).mul(grain);
        k.normalNode = n.add(tilt).sub(bump).normalize();
        // his colour, plate by plate a little lighter or darker; dark in the gaps, a pale free edge; her bands if they are asked for
        const row = y.floor(), tone = q.g.sub(0.5).mul(0.34).add(1.0), wave = row.mul(1.0).add(mx_noise_float(vec3(at.y.div(W).floor().mul(0.37), row.mul(0.21), 3.0)).mul(1.7)), band = wave.div(9.0).fract(), dark = band.smoothstep(0.62, 0.66).mul(band.smoothstep(0.90, 0.86)), pale = band.smoothstep(0.86, 0.90).max(band.smoothstep(0.24, 0.18)), bands = U.bands.mul(on).mul(under.mul(0.75).oneMinus());
        let col = c0.mul(tone).mul(q.b.mul(0.24).oneMinus()).mul(p.w.mul(0.66).oneMinus()).add(vec3(0.050, 0.046, 0.040).mul(q.r).mul(U.rim));
        col = mix(col, col.mul(0.16), dark.mul(bands)); col = mix(col, col.mul(1.35).add(vec3(0.16, 0.145, 0.12)), pale.mul(bands).mul(0.75));
        k.colorNode = mix(mix(c0, c0.mul(dome.mul(0.55).add(0.62)), grain.mul(0.8)), col, on);
        k.roughnessNode = mix(float(r0).add(grain.mul(0.12)), mix(float(0.52), float(0.36), U.gloss.clamp(0, 1)).add(p.w.mul(0.30)).add(q.a.sub(0.5).mul(0.10)), on).clamp(0.05, 1.0);
        k.name = `${src.name || 'skin'}_in_plates`; k.needsUpdate = true;
        Object.defineProperty(k.userData, 'page', { value: src.userData?.page ?? src, enumerable: false });
        m.material = k; worn.push([m, src]);
    }
    U.plate.value = o.plate ?? trunk / 60;
    return { ...U, meshes: worn.map(([m]) => m), remove() { for (const [m, src] of worn) { m.material.dispose(); m.material = src; m.geometry.deleteAttribute('plateLie'); m.geometry.deleteAttribute('plateUnder'); } worn.length = 0; } };
}
