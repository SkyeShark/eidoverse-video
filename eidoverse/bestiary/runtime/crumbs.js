// crumbs.js: EARTH THAT STICKS TO AN ANIMAL AS REAL CRUMBS. Small clods sit on the skin, in clusters, sunk a little into it; each is carried by the joints of the triangle it sits on, so it goes with every stretch and bend, breaks the
// outline and throws its shade. For a worm out of wet soil, a pig out of its wallow, a dog's paws. One draw for all animals that share a set, whatever their number.
//     const soil = crumbs({ shapes, material, unit });                                 shapes: [BufferGeometry, ...] about radius 1, resting on their underside or not; unit: metres of the file a millimetre
//     soil.on(creature, { n: 50, clusters: 7, size: [0.18, 0.75], where: (p, n) => 0..1, seed, tones: [[r, g, b], ...] })      where: how willingly a place takes it (p: the point at rest, n: its normal at rest)
//     scene.add(soil.group);      every picture, after the animals have moved: soil.update();
const THREE = globalThis.THREE;

function draws(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** points on a skinned mesh, spread by area: where they lie at rest, and which joints carry them */
function seats(mesh, count, r, where) {
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, n = I.count / 3, area = new Float64Array(n), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3();
    let sum = 0;
    for (let i = 0; i < n; i++) {
        const [x, y, z] = [I.getX(3 * i), I.getX(3 * i + 1), I.getX(3 * i + 2)]; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z);
        q.copy(a).add(b).add(c).divideScalar(3); m.fromBufferAttribute(N, x).add(new THREE.Vector3().fromBufferAttribute(N, y)).add(new THREE.Vector3().fromBufferAttribute(N, z)).normalize();
        b.sub(a); c.sub(a); sum += 0.5 * b.cross(c).length() * Math.max(0, where ? where(q, m) : 1); area[i] = sum;
    }
    const pick = () => { const u = r() * sum; let lo = 0, hi = n - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (area[k] < u) lo = k + 1; else hi = k; } return lo; };
    const at = (f, u, v) => {                                                    // a place on face f -> { p, n, joints: [[index, weight], ...] }
        const e = [I.getX(3 * f), I.getX(3 * f + 1), I.getX(3 * f + 2)], w = [1 - u - v, u, v], p = new THREE.Vector3(), nn = new THREE.Vector3(), row = new Map();
        e.forEach((k, i) => { p.addScaledVector(a.fromBufferAttribute(P, k), w[i]); nn.addScaledVector(a.fromBufferAttribute(N, k), w[i]); for (let j = 0; j < 4; j++) { const s = W.getComponent(k, j) * w[i]; if (s > 1e-4) { const id = J.getComponent(k, j); row.set(id, (row.get(id) ?? 0) + s); } } });
        return { p, n: nn.normalize(), joints: [...row] };
    };
    return { pick, at, count };
}

export function crumbs({ shapes, material, unit = 0.01, most = 4096 } = {}) {
    const group = new THREE.Group(), sets = shapes.map((g) => { const m = new THREE.InstancedMesh(g, material, most); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; }), rows = [];
    group.name = 'crumbs';
    const M = new THREE.Matrix4(), A = new THREE.Matrix4(), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), O = new THREE.Vector3(), col = new THREE.Color();
    return {
        group,
        on(creature, { n = 50, clusters = 7, size = [0.18, 0.75], where = null, seed = 5, tones = [[0.06, 0.04, 0.027], [0.095, 0.064, 0.042], [0.045, 0.030, 0.021], [0.16, 0.125, 0.09]], sink = 0.30, spread = 2.2 } = {}) {
            let mesh = null; (creature.group ?? creature).traverse((o) => { if (o.isSkinnedMesh && (!mesh || o.geometry.index.count > mesh.geometry.index.count)) mesh = o; });
            const r = draws(seed + 3), S = seats(mesh, n, r, where), hearts = Array.from({ length: clusters }, () => S.at(S.pick(), 0.33, 0.33).p), reach = spread * unit;
            let left = n, tries = 0;
            while (left > 0 && tries++ < n * 60) {
                const u = Math.sqrt(r()), v = r(), s = S.at(S.pick(), u * (1 - v), u * v), lone = r() < 0.18;
                if (!lone) { let near = 0; for (const h of hearts) near = Math.max(near, Math.exp(-((h.distanceTo(s.p) / reach) ** 2))); if (r() > near) continue; }
                const k = Math.floor(r() * sets.length), m = sets[k]; if (m.count >= most) break;
                const R = (size[0] + (size[1] - size[0]) * r() ** (lone ? 4.5 : 2.6)) * unit, t = tones[Math.floor(r() * tones.length)], w = 0.75 + 0.5 * r(), a = r() * 6.2832, tilt = [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9];
                m.setColorAt(m.count, col.setRGB(t[0] * w, t[1] * w, t[2] * w));
                rows.push({ m, i: m.count++, mesh, p: s.p, n: s.n, joints: s.joints, R: [R * (0.8 + 0.4 * r()), R * (0.62 + 0.3 * r()), R * (0.8 + 0.4 * r())], a, tilt, sink: sink * (0.6 + 0.8 * r()) }); left--;
            }
            return n - left;
        },
        update() {
            group.updateWorldMatrix(true, false); A.copy(group.matrixWorld).invert();
            for (const q of rows) {
                const { mesh } = q, B = mesh.skeleton; X.set(0, 0, 0); Y.set(0, 0, 0);
                for (const [j, w] of q.joints) { M.multiplyMatrices(B.bones[j].matrixWorld, B.boneInverses[j]).multiply(mesh.bindMatrix); X.addScaledVector(V.copy(q.p).applyMatrix4(M), w); const e = M.elements; V.set(e[0] * q.n.x + e[4] * q.n.y + e[8] * q.n.z, e[1] * q.n.x + e[5] * q.n.y + e[9] * q.n.z, e[2] * q.n.x + e[6] * q.n.y + e[10] * q.n.z); Y.addScaledVector(V, w); }
                // a body whose skin follows a cubic between its joints (runtime/ringed_skin.js middleLine): the crumb goes with it
                const L = mesh.userData.middleLine; if (L) {
                    if (q.pair === undefined) { const j = [...q.joints].sort((a, b) => b[1] - a[1]).slice(0, 2).sort((a, b) => a[0] - b[0]); q.pair = j.length > 1 && j[1][0] === j[0][0] + 1 && j[0][0] >= L.first && j[1][0] <= L.last ? { i: j[0][0], s: j[0][1] + j[1][1], h: (() => { const u = 0.5 - Math.sin(Math.asin(Math.max(-1, Math.min(1, 1 - 2 * j[1][1] / (j[0][1] + j[1][1])))) / 3); return 2 * (u * (1 - u)) ** 2 * (j[0][0] < L.split ? L.near : L.far); })() } : null; }
                    if (q.pair) for (const [i, f] of [[q.pair.i + 1, 1], [q.pair.i, -1]]) { M.multiplyMatrices(B.bones[i].matrixWorld, B.boneInverses[i]).multiply(mesh.bindMatrix); const e = M.elements, k = -f * q.pair.h * q.pair.s; X.x += k * e[8]; X.y += k * e[9]; X.z += k * e[10]; }
                }
                X.applyMatrix4(A); Y.transformDirection(A); O.set(Math.cos(q.a), q.tilt[0], Math.sin(q.a)); Y.addScaledVector(V.set(-O.z, q.tilt[1], O.x), 0.35).normalize(); Z.crossVectors(O, Y).normalize(); O.crossVectors(Y, Z).normalize();
                const e = M.elements, [a, b, c] = q.R; X.addScaledVector(Y, b * (1 - 2 * q.sink));
                e[0] = O.x * a; e[1] = O.y * a; e[2] = O.z * a; e[3] = 0; e[4] = Y.x * b; e[5] = Y.y * b; e[6] = Y.z * b; e[7] = 0; e[8] = Z.x * c; e[9] = Z.y * c; e[10] = Z.z * c; e[11] = 0; e[12] = X.x; e[13] = X.y; e[14] = X.z; e[15] = 1; q.m.setMatrixAt(q.i, M);
            }
            for (const m of sets) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        },
        get count() { return rows.length; },
    };
}
