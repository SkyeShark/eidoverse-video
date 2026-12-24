// plates.js: A COAT OF STIFF PLATES THAT CANNOT CUT ONE ANOTHER, for any animal whose glb brings its numbers (extras.bestiary.plates): a pangolin, an armadillo, a cone of bracts.
//
//     const coat = plateCoat(gltf, group);             null when the glb has none. After the materials have been dressed, before the body's lighter levels are made (body_lod.js: they are shared)
//     coat.update();                                    once a frame, after every joint has been set
//     coat.levels(ctl);                                 the level the body is drawn at: from the second on the coat is laid every other frame only
//     coat.jump();                                      the next frame has no frame before it (a cut, a still)
//
// THE RULE. In life a scale sits with its root in the skin and lies on the ones behind it; when the skin folds they are pushed over one another and rise, when it stretches they lie flat. So:
//   1  a SHEET is the skin the plates sit in: a net of places (stations along the body, columns round it), bent once a frame by the joints; where the back folds in his ball it goes over into a second form, drawn as a form of its own;
//      where a limb comes out under it the sheet is lifted over the limb;
//   2  over the sheet runs one ORDER, a number that only grows toward the tail (and a little toward the belly). A plate's height over the skin at any place is the order there less the order at its own seat. Two plates that lie over one place
//      differ there by the order between their seats, the same everywhere: the one in front is always above, by at least a plate's thickness, however the skin bends, folds or stretches. Nothing is searched, nothing is tested, nothing jumps;
//   3  each plate is laid straight along the skin from its seat and keeps its length: that gives nine places of the net (root, middle, tip; right, middle, left). The card's vertex program finds for every point of the plate its own place of the net between
//      these nine, goes there on the bent sheet and out along the sheet's own direction by the order. So every point of every plate is ordered against whatever lies over or under it, not only its corners: it cannot cut by construction.
// Cost: linear in the number of plates. The table the card reads: every place of the bent sheets (place and order, direction: two texels) and six texels a plate; last frame's stand under them for the temporal filter. Shadows use the same program.
//
// THE RECORD (all lengths in metres of the file, places in the rest pose):
//   joints  [name, ..]
//   sheets  [{ name, n stations, m columns, place [n m 3], fold [n m 3] or null (steps to the closed form, in the station's own rest frame), joint [n k], share [n k] (as many joints a station as it needs), gap [n] order from this station to the next, gapFold [n], across [n m] order sideways, sideFold [n] or none: so many times as much of it in the closed form,
//              bend { joint [..], parent [..], of [n 4], w [n 4] } or null (how far the closed form has come at a station: the bends of four joints about x, by shares that make 1 in the closed ball),
//              ease { of [k], w [k], times } or none: places (none on the net's rim) that are drawn toward the middle of their four neighbours, so many times, by this share: over a crease no plate could follow into,
//              over [{ sheet, clear, of [k], u [k], v [k] }] or null: which places of a limb's sheet it is lifted over, by how much room, and where on this one to begin looking for them; slope [2]: how much the lift may fall from place to place }]
//   skin    [{ sheet, depth, u [..], v [..] }] or none: the skin under the plates, in patches from every second of these stations and columns to the next but one; it hangs on the same sheet, so much deeper: no plate ever lets it through
//   follow  [{ joint, sheet, u, v }] or none: joints of the bare skin that go where this place of a sheet goes (the hem of the belly's skin)
//   plates  { sheet, u, v (seat: station, column), long, half, turn, turnFold (the way of the tip from tailward toward + columns), slant (columns a station: where straight tailward runs over the net), root (how deep the root sits), lift } one array each
//   the coat's mesh carries _FLAT (x across: 1 = the outer hanging points, + his left where the tip looks tailward; y along, 0 .. 1; z out, metres; the plate's number, then the under-skin's patches) and _LEAN (four bytes, 0 .. 1 for -1 .. 1: the direction of the
//   surface there in the plate's own frame, across, along, out; the way its page runs, +1 or -1). POSITION, NORMAL, TANGENT and joint shares stay those of the rest pose, so that a loader that knows nothing of this shows him standing and walking, stiffly
const THREE = globalThis.THREE;
const SOFT = 4e-7;                                                    // square metres: a step of the net under 0.6 mm counts as folded shut
export const ACROSS = 0.9;                                            // the outer hanging points lie at so much of a plate's half width
export const ROW = 24;                                                // numbers a plate in the table

// ================================================================================================================================ 1 THE SOLVER (no three.js in it: tests run the same lines)
export function plateSolver(rec) {
    const F = Float64Array, P = rec.plates, np = P.u.length, S = new F(4 * 13), B = new F(12), skin = rec.skin ?? [], hem = rec.follow ?? [], hems = new F(9 * hem.length), rows = np + skin.reduce((n, k) => n + ((k.u.length - 1) >> 1) * ((k.v.length - 1) >> 1), 0), places = rec.sheets.reduce((n, s) => n + s.n * s.m, 0), out = new Float32Array(rows * ROW), nodes = new Float32Array(places * 8);
    let from = 0;
    const sheets = rec.sheets.map((s) => {
        const c = s.n * s.m, start = from;
        from += c;
        return { name: s.name, start, n: s.n, m: s.m, place: F.from(s.place), fold: s.fold ? F.from(s.fold) : null, joint: Int32Array.from(s.joint), share: F.from(s.share), each: s.joint.length / s.n, gap: F.from(s.gap), gapFold: F.from(s.gapFold ?? s.gap), across: F.from(s.across), sideFold: F.from(s.sideFold ?? new F(s.n).fill(1)),
            ease: s.ease ? { of: Int32Array.from(s.ease.of), w: F.from(s.ease.w), times: s.ease.times ?? 4, X: new F(3 * s.ease.of.length) } : null,
            slope: s.slope ?? [0.007, 0.007], bend: s.bend ? { joint: s.bend.joint, parent: s.bend.parent, of: s.bend.of, w: s.bend.w, a: new F(s.bend.joint.length) } : null, over: s.over ? s.over.map((c) => ({ sheet: c.sheet, clear: c.clear, of: Int32Array.from(c.of), u: F.from(c.u), v: F.from(c.v) })) : null, flip: s.flip ? -1 : 1,
            X: new F(3 * c), U: new F(3 * c), V: new F(3 * c), N: new F(3 * c), O: new F(c), a: new F(s.n), size: new F(s.n), up: new F(c), was: new F(c) };
    });
    const Sh = Int32Array.from(P.sheet), pu = F.from(P.u), pv = F.from(P.v), L = F.from(P.long), Wd = F.from(P.half), turn = F.from(P.turn), turnF = F.from(P.turnFold ?? P.turn), root = F.from(P.root), lift = F.from(P.lift ?? new F(np)), slant = F.from(P.slant ?? new F(np)), small = Uint8Array.from(P.small ?? new Uint8Array(np));

    // ---- how far each piece of the back has gone toward the closed form: its joint's bend about x against the bend it has there
    function folded(A, J) {
        const b = A.bend;
        if (!b) return;
        for (let k = 0; k < b.joint.length; k++) {
            const o = 12 * b.joint[k], p = 12 * b.parent[k];
            const c = J[p + 1] * J[o + 1] + J[p + 5] * J[o + 5] + J[p + 9] * J[o + 9], s = J[p + 2] * J[o + 1] + J[p + 6] * J[o + 5] + J[p + 10] * J[o + 9];
            b.a[k] = Math.atan2(s, c);
        }
        for (let i = 0; i < A.n; i++) { const q = 4 * i; let x = b.w[q] * b.a[b.of[q]] + b.w[q + 1] * b.a[b.of[q + 1]] + b.w[q + 2] * b.a[b.of[q + 2]] + b.w[q + 3] * b.a[b.of[q + 3]]; x = x < 0 ? 0 : x > 1 ? 1 : x; A.a[i] = x * x * (3 - 2 * x); }
    }
    // ---- the bent sheet: one true turn a station (the mean of its joints'), its places, its directions, the order along it
    function bend(A, J) {
        const { n, m, place, fold, joint, share, each, X, O, a, size, gap, gapFold, across } = A, row = 3 * m, mid = 3 * (m >> 1);
        folded(A, J);
        for (let i = 0; i < n; i++) {
            B.fill(0);
            for (let k = i * each; k < (i + 1) * each; k++) { const w = share[k]; if (w === 0) continue; const o = 12 * joint[k]; for (let q = 0; q < 12; q++) B[q] += w * J[o + q]; }
            const l = Math.sqrt(B[0] * B[0] + B[4] * B[4] + B[8] * B[8]), x0 = B[0] / l, x1 = B[4] / l, x2 = B[8] / l;
            let y0 = B[1], y1 = B[5], y2 = B[9]; const d = x0 * y0 + x1 * y1 + x2 * y2; y0 -= d * x0; y1 -= d * x1; y2 -= d * x2; const ly = Math.sqrt(y0 * y0 + y1 * y1 + y2 * y2); y0 /= ly; y1 /= ly; y2 /= ly;
            const z0 = x1 * y2 - x2 * y1, z1 = x2 * y0 - x0 * y2, z2 = x0 * y1 - x1 * y0;
            const o = i * row, px = place[o + mid], py = place[o + mid + 1], pz = place[o + mid + 2];
            const tx = B[0] * px + B[1] * py + B[2] * pz + B[3] - l * (x0 * px + y0 * py + z0 * pz), ty = B[4] * px + B[5] * py + B[6] * pz + B[7] - l * (x1 * px + y1 * py + z1 * pz), tz = B[8] * px + B[9] * py + B[10] * pz + B[11] - l * (x2 * px + y2 * py + z2 * pz);
            size[i] = l;
            const f = fold ? a[i] : 0;
            for (let q = o; q < o + row; q += 3) {
                let x = place[q], y = place[q + 1], z = place[q + 2];
                if (f > 0) { x += f * fold[q]; y += f * fold[q + 1]; z += f * fold[q + 2]; }
                X[q] = l * (x0 * x + y0 * y + z0 * z) + tx; X[q + 1] = l * (x1 * x + y1 * y + z1 * z) + ty; X[q + 2] = l * (x2 * x + y2 * y + z2 * z) + tz;
            }
        }
        if (A.ease) smooth(A);
        steps(A);
        for (let k = 0; k < hem.length; k++) if (sheets[hem[k].sheet] === A) { ask(A, hem[k].u, hem[k].v, 0); const o = 9 * k; for (let q = 0; q < 6; q++) hems[o + q] = S[q]; for (let q = 0; q < 3; q++) hems[o + 6 + q] = S[9 + q]; }
        if (A.over && raise(A)) steps(A);
        for (let i = 0, h = 0; i < n; i++) {
            if (i > 0) { const f = 0.5 * (a[i] + a[i - 1]); h += (gap[i - 1] + (gapFold[i - 1] - gap[i - 1]) * f) * 0.5 * (size[i] + size[i - 1]); }
            const k = size[i] * (1 + (A.sideFold[i] - 1) * a[i]);
            for (let j = 0, q = i * m; j < m; j++, q++) O[q] = h + across[q] * k;
        }
        const N = A.N;
        for (let q = 0, o = 8 * A.start, p = 0; q < n * m; q++, o += 8, p += 3) { nodes[o] = X[p]; nodes[o + 1] = X[p + 1]; nodes[o + 2] = X[p + 2]; nodes[o + 3] = O[q]; nodes[o + 4] = N[p]; nodes[o + 5] = N[p + 1]; nodes[o + 6] = N[p + 2]; }
    }
    // ---- where skin folds sharply into itself (between neck and shoulder) plates cannot follow into the crease: there the net is drawn smooth, so that it runs over it
    function smooth(A) {
        const { m, X } = A, { of, w, times, X: Y } = A.ease, k = of.length, row = 3 * m;
        for (let t = 0; t < times; t++) {
            for (let q = 0; q < k; q++) { const o = 3 * of[q], a = w[q]; for (let e = 0; e < 3; e++) Y[3 * q + e] = X[o + e] + a * (0.25 * (X[o + e - row] + X[o + e + row] + X[o + e - 3] + X[o + e + 3]) - X[o + e]); }
            for (let q = 0; q < k; q++) { const o = 3 * of[q]; X[o] = Y[3 * q]; X[o + 1] = Y[3 * q + 1]; X[o + 2] = Y[3 * q + 2]; }
        }
    }
    function steps(A) {
        const { n, m, X, U, V, N, flip } = A, row = 3 * m;
        for (let i = 0; i < n; i++) {
            const up = i > 0 ? row : 0, dn = i < n - 1 ? row : 0, ku = up && dn ? 0.5 : 1;
            for (let j = 0; j < m; j++) {
                const q = i * row + 3 * j, l = j > 0 ? 3 : 0, r = j < m - 1 ? 3 : 0, kv = l && r ? 0.5 : 1;
                const u0 = ku * (X[q + dn] - X[q - up]), u1 = ku * (X[q + dn + 1] - X[q - up + 1]), u2 = ku * (X[q + dn + 2] - X[q - up + 2]);
                const v0 = kv * (X[q + r] - X[q - l]), v1 = kv * (X[q + r + 1] - X[q - l + 1]), v2 = kv * (X[q + r + 2] - X[q - l + 2]);
                U[q] = u0; U[q + 1] = u1; U[q + 2] = u2; V[q] = v0; V[q + 1] = v1; V[q + 2] = v2;
                const a = u1 * v2 - u2 * v1, b = u2 * v0 - u0 * v2, c = u0 * v1 - u1 * v0, k = flip / Math.sqrt(a * a + b * b + c * c + 1e-30);
                N[q] = a * k; N[q + 1] = b * k; N[q + 2] = c * k;
            }
        }
    }
    // ---- lifted over a limb: every place of the limb's own bent sheet is looked up on this one; where it stands out (with its plates and some air) the sheet goes out as far, and falls off round it no steeper than a cloth would
    function raise(A) {
        const { n, m, X, N, up, was, over, slope } = A;
        let any = false;
        up.fill(0);
        for (const c of over) {
            const Y = sheets[c.sheet].X, k = c.of.length;
            for (let q = 0; q < k; q++) {
                const p = 3 * c.of[q], x = Y[p], y = Y[p + 1], z = Y[p + 2];
                // (it always begins at the place that lies over it while he stands, never at last frame's: the same stance gives the same coat, whatever came before; one or two steps in a walk, up to six in the ball)
                let u = c.u[q], v = c.v[q], t = 0, e = 1;
                for (; t < 6 && e > 0.04; t++) {
                    ask(A, u, v, 0); way(0, x - S[0], y - S[1], z - S[2]);
                    let u1 = u + (du > 3 ? 3 : du < -3 ? -3 : du), v1 = v + (dv > 3 ? 3 : dv < -3 ? -3 : dv); u1 = u1 < 0 ? 0 : u1 > n - 1 ? n - 1 : u1; v1 = v1 < -1 ? -1 : v1 > m ? m : v1;
                    e = Math.abs(u1 - u) + Math.abs(v1 - v); u = u1; v = v1;
                }
                if (v < 0 || v > m - 1) continue;
                ask(A, u, v, 0);
                const h = (x - S[0]) * S[9] + (y - S[1]) * S[10] + (z - S[2]) * S[11] + c.clear;
                if (h <= 0) continue;
                let i = Math.floor(u), j = Math.floor(v); i = i > n - 2 ? n - 2 : i; j = j > m - 2 ? m - 2 : j;
                const a = i * m + j; any = true;
                if (h > up[a]) up[a] = h; if (h > up[a + 1]) up[a + 1] = h; if (h > up[a + m]) up[a + m] = h; if (h > up[a + m + 1]) up[a + m + 1] = h;
            }
        }
        if (!any) return false;
        const S1 = slope[0], S2 = slope[1];
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * m + j; let h = up[q]; if (i > 0 && up[q - m] - S1 > h) h = up[q - m] - S1; if (j > 0 && up[q - 1] - S2 > h) h = up[q - 1] - S2; up[q] = h; }
        for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const q = i * m + j; let h = up[q]; if (i < n - 1 && up[q + m] - S1 > h) h = up[q + m] - S1; if (j < m - 1 && up[q + 1] - S2 > h) h = up[q + 1] - S2; up[q] = h; }
        // its corners rounded: twice along, twice round
        for (let t = 0; t < 2; t++) {
            was.set(up);
            for (let i = 1; i < n - 1; i++) for (let j = 0; j < m; j++) { const q = i * m + j; up[q] = 0.25 * (was[q - m] + was[q + m]) + 0.5 * was[q]; }
            was.set(up);
            for (let i = 0; i < n; i++) for (let j = 1; j < m - 1; j++) { const q = i * m + j; up[q] = 0.25 * (was[q - 1] + was[q + 1]) + 0.5 * was[q]; }
        }
        for (let q = 0; q < n * m; q++) { const h = up[q]; if (h > 1e-6) { X[3 * q] += h * N[3 * q]; X[3 * q + 1] += h * N[3 * q + 1]; X[3 * q + 2] += h * N[3 * q + 2]; } }
        return true;
    }
    // ---- the sheet asked at a place (u, v): S[o ..] = its place, the step along, the step round it, its direction (three numbers each), the order there;  beyond its rim it runs straight on
    function ask(A, u, v, o) {
        const n = A.n, m = A.m, X = A.X, U = A.U, V = A.V, N = A.N, O = A.O;
        let i = Math.floor(u), j = Math.floor(v); i = i < 0 ? 0 : i > n - 2 ? n - 2 : i; j = j < 0 ? 0 : j > m - 2 ? m - 2 : j;
        const f = u - i, g = v - j, a = (1 - f) * (1 - g), b = f * (1 - g), c = (1 - f) * g, d = f * g, p = 3 * (i * m + j), q = p + 3 * m, r = p + 3, s = q + 3;
        for (let k = 0; k < 3; k++) {
            S[o + k] = a * X[p + k] + b * X[q + k] + c * X[r + k] + d * X[s + k];
            S[o + 3 + k] = a * U[p + k] + b * U[q + k] + c * U[r + k] + d * U[s + k];
            S[o + 6 + k] = a * V[p + k] + b * V[q + k] + c * V[r + k] + d * V[s + k];
            S[o + 9 + k] = a * N[p + k] + b * N[q + k] + c * N[r + k] + d * N[s + k];
        }
        const w = i * m + j;
        S[o + 12] = a * O[w] + b * O[w + m] + c * O[w + 1] + d * O[w + m + 1];
    }
    // the step (du, dv) of the net that goes along a small way (x, y, z) at the place asked into S[o ..]
    let du = 0, dv = 0;                                               // (where the net is folded almost shut it takes shorter steps rather than wild ones)
    function way(o, x, y, z) {
        const a = S[o + 3], b = S[o + 4], c = S[o + 5], d = S[o + 6], e = S[o + 7], f = S[o + 8], uu = a * a + b * b + c * c, uv = a * d + b * e + c * f, vv = d * d + e * e + f * f, p = a * x + b * y + c * z, q = d * x + e * y + f * z, U1 = uu + SOFT, V1 = vv + SOFT, k = 1 / (U1 * V1 - uv * uv + 1e-24);
        du = (V1 * p - uv * q) * k; dv = (U1 * q - uv * p) * k;
        du = du > 6 ? 6 : du < -6 ? -6 : du; dv = dv > 5 ? 5 : dv < -5 ? -5 : dv;
    }

    // ---- the order alone at a place
    function order(A, u, v) {
        const n = A.n, m = A.m, O = A.O;
        let i = Math.floor(u), j = Math.floor(v); i = i < 0 ? 0 : i > n - 2 ? n - 2 : i; j = j < 0 ? 0 : j > m - 2 ? m - 2 : j;
        const f = u - i, g = v - j, w = i * m + j;
        return (1 - g) * ((1 - f) * O[w] + f * O[w + m]) + g * ((1 - f) * O[w + 1] + f * O[w + m + 1]);
    }
    // ---- one plate: straight along the skin from its seat, as long as it is: where on the net its root, middle and tip lie, each with its right and its left
    function lay(p) {
        const A = sheets[Sh[p]], u0 = pu[p], v0 = pv[p], ia = Math.min(A.n - 1, Math.max(0, Math.round(u0))), k = A.size[ia], l = L[p] * k, a = A.a[ia], w = ACROSS * Wd[p] * k, half = 0.5 * l, D = ROW * p;
        ask(A, u0, v0, 0);
        // along the body, round it, out
        const sl = slant[p];
        let x = S[3] + sl * S[6], y = S[4] + sl * S[7], z = S[5] + sl * S[8], q = 1 / Math.sqrt(x * x + y * y + z * z + 1e-30); const sx = x * q, sy = y * q, sz = z * q;
        x = S[6]; y = S[7]; z = S[8]; q = x * sx + y * sy + z * sz; x -= q * sx; y -= q * sy; z -= q * sz; q = 1 / Math.sqrt(x * x + y * y + z * z + 1e-30); const cx = x * q, cy = y * q, cz = z * q;
        const an = turn[p] + (turnF[p] - turn[p]) * a, ca = Math.cos(an), sa = Math.sin(an);
        const tx = ca * sx + sa * cx, ty = ca * sy + sa * cy, tz = ca * sz + sa * cz;                          // the way of its tip
        const n0 = S[9], n1 = S[10], n2 = S[11], bx = ty * n2 - tz * n1, by = tz * n0 - tx * n2, bz = tx * n1 - ty * n0;          // across it, + his left where the tip looks tailward
        // half its length on, straight: no step aside, the way as long as the plate
        way(0, tx * half, ty * half, tz * half);
        let u1 = u0 + du, v1 = v0 + dv;
        ask(A, u1, v1, 13);
        for (let t = small[p] ? 1 : 0; t < 2; t++) {
            x = S[13] - S[0]; y = S[14] - S[1]; z = S[15] - S[2];
            const r = Math.sqrt(x * x + y * y + z * z) + 1e-12, off = x * bx + y * by + z * bz, on = (half - r) / r;
            way(13, on * x - off * bx, on * y - off * by, on * z - off * bz); u1 += du; v1 += dv; ask(A, u1, v1, 13);
        }
        // its whole length: the way turns with the skin (as on an arc), still without a step aside
        x = S[13] - S[0]; y = S[14] - S[1]; z = S[15] - S[2]; q = 1 / Math.sqrt(x * x + y * y + z * z + 1e-30); x *= q; y *= q; z *= q;
        q = 2 * (x * tx + y * ty + z * tz); const gx = q * x - tx, gy = q * y - ty, gz = q * z - tz;
        way(13, gx * half, gy * half, gz * half);
        let u2 = u1 + du, v2 = v1 + dv;
        ask(A, u2, v2, 26);
        for (let t = small[p] ? 1 : 0; t < 2; t++) {
            x = S[26] - S[13]; y = S[27] - S[14]; z = S[28] - S[15];
            const r = Math.sqrt(x * x + y * y + z * z) + 1e-12, off = (S[26] - S[0]) * bx + (S[27] - S[1]) * by + (S[28] - S[2]) * bz, on = (half - r) / r;
            way(26, on * x - off * bx, on * y - off * by, on * z - off * bz); u2 += du; v2 += dv; ask(A, u2, v2, 26);
        }
        out[D + 2] = u0; out[D + 3] = v0; out[D + 8] = u1; out[D + 9] = v1; out[D + 14] = u2; out[D + 15] = v2;
        // to both sides, square to its way there and to the skin
        way(0, bx * w, by * w, bz * w); out[D] = u0 - du; out[D + 1] = v0 - dv; out[D + 4] = u0 + du; out[D + 5] = v0 + dv;
        x = S[26] - S[0]; y = S[27] - S[1]; z = S[28] - S[2];
        let ax = y * S[24] - z * S[23], ay = z * S[22] - x * S[24], az = x * S[23] - y * S[22]; q = w / Math.sqrt(ax * ax + ay * ay + az * az + 1e-30);
        way(13, ax * q, ay * q, az * q); out[D + 6] = u1 - du; out[D + 7] = v1 - dv; out[D + 10] = u1 + du; out[D + 11] = v1 + dv;
        const tilt = (order(A, u1 + du, v1 + dv) - order(A, u1 - du, v1 - dv)) / (2 * w);
        x = S[26] - S[13]; y = S[27] - S[14]; z = S[28] - S[15];
        ax = y * S[37] - z * S[36]; ay = z * S[35] - x * S[37]; az = x * S[36] - y * S[35]; q = w / Math.sqrt(ax * ax + ay * ay + az * az + 1e-30);
        way(26, ax * q, ay * q, az * q); out[D + 12] = u2 - du; out[D + 13] = v2 - dv; out[D + 16] = u2 + du; out[D + 17] = v2 + dv;
        // the order at its seat (less how deep it sits), its size; how steeply it rises along and across
        out[D + 18] = S[12] + (root[p] - lift[p]) * k; out[D + 19] = k; out[D + 20] = A.start; out[D + 21] = 256 * A.n + A.m; out[D + 22] = tilt; out[D + 23] = (S[38] - S[12]) / l;
    }
    // ---- the skin under them: patches that hang on the same net, so much deeper; their rows never change
    let D = ROW * np;
    for (const k of skin) {
        const A = sheets[k.sheet];
        for (let i = 0; i + 2 < k.u.length; i += 2) for (let j = 0; j + 2 < k.v.length; j += 2, D += ROW) {
            for (let a = 0, q = D; a < 3; a++) for (let b = 0; b < 3; b++, q += 2) { out[q] = k.u[i + a]; out[q + 1] = k.v[j + b]; }
            out[D + 18] = k.depth; out[D + 19] = 0; out[D + 20] = A.start; out[D + 21] = 256 * A.n + A.m;
        }
    }
    const first = sheets.filter((A) => !A.over), then = sheets.filter((A) => A.over);
    return {
        rows, places, plates: np, sheets,
        /** ROW numbers a plate: nine places (u, v) of the net (root, middle, tip; right, middle, left), the order at its seat, its size (0: skin, that lies at a depth and not by the order), its sheet's first place, 256 n + m, how it rises across, along */
        out,
        /** eight numbers a place of the sheets, one sheet after the other: where it is, the order there; its direction */
        nodes,
        /** J: every joint of rec.joints as twelve numbers, three rows of [turn | step]: from its rest place to where it is now */
        solve(J) { for (const A of first) bend(A, J); for (const A of then) bend(A, J); for (let p = 0; p < np; p++) lay(p); return out; },
        /** for every rec.follow the frame of its place before the sheet was lifted over limbs: place, along, out */
        hems,
    };
}
/** where a point of a plate lies: flat (x: 1 = the outer hanging points, y 0 .. 1 along it, z metres out), T, X a solver's out and nodes, p the plate: what the vertex program does */
export function platePoint(T, X, p, x, y, z, o, O) {
    const D = ROW * p, a = [0.5 * x * (x - 1), 1 - x * x, 0.5 * x * (x + 1)], b = [(1 - y) * (1 - 2 * y), 4 * y * (1 - y), y * (2 * y - 1)];
    let u = 0, v = 0;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = a[i] * b[j]; u += w * T[D + 6 * j + 2 * i]; v += w * T[D + 6 * j + 2 * i + 1]; }
    const c = T[D + 21], n = Math.floor(c / 256), m = c - 256 * n, i = Math.min(n - 2, Math.max(0, Math.floor(u))), j = Math.min(m - 2, Math.max(0, Math.floor(v))), f = u - i, g = v - j, q = 8 * (T[D + 20] + i * m + j), k = T[D + 19];
    const at = (e) => (1 - g) * ((1 - f) * X[q + e] + f * X[q + 8 * m + e]) + g * ((1 - f) * X[q + 8 + e] + f * X[q + 8 * m + 8 + e]), l = Math.hypot(at(4), at(5), at(6)), h = ((k > 0 ? at(3) : 0) - T[D + 18] + z * k) / l;
    for (let e = 0; e < 3; e++) O[o + e] = at(e) + at(4 + e) * h;
}
/** joints of the bare skin that go where a place of a sheet goes (rec.follow): takes the joints as solve() does and writes theirs anew, from the sheets as they lie now */
export function followers(solver, rec) {
    const list = rec.follow ?? [], n = rec.joints.length, J = new Float64Array(12 * n), g = new Float64Array(12);
    for (let i = 0; i < n; i++) J[12 * i] = J[12 * i + 5] = J[12 * i + 10] = 1;
    const frame = (k) => {
        const f = solver.hems.subarray(9 * k, 9 * k + 9);
        let q = 1 / Math.hypot(f[6], f[7], f[8]); const nx = f[6] * q, ny = f[7] * q, nz = f[8] * q, d = f[3] * nx + f[4] * ny + f[5] * nz;
        let ax = f[3] - d * nx, ay = f[4] - d * ny, az = f[5] - d * nz; q = 1 / Math.hypot(ax, ay, az); ax *= q; ay *= q; az *= q;
        g[0] = ax; g[4] = ay; g[8] = az; g[1] = nx; g[5] = ny; g[9] = nz; g[2] = ay * nz - az * ny; g[6] = az * nx - ax * nz; g[10] = ax * ny - ay * nx; g[3] = f[0]; g[7] = f[1]; g[11] = f[2];
        return g;
    };
    solver.solve(J);
    const rest = list.map((c, k) => Float64Array.from(frame(k)));
    return (J, each) => {
        list.forEach((c, k) => {
            const a = frame(k), b = rest[k], o = 12 * c.joint;
            for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) J[o + 4 * r + s] = a[4 * r] * b[4 * s] + a[4 * r + 1] * b[4 * s + 1] + a[4 * r + 2] * b[4 * s + 2];
            for (let r = 0; r < 3; r++) J[o + 4 * r + 3] = a[4 * r + 3] - J[o + 4 * r] * b[3] - J[o + 4 * r + 1] * b[7] - J[o + 4 * r + 2] * b[11];
            each?.(c.joint, J.subarray(o, o + 12));
        });
        return J;
    };
}

// ================================================================================================================================ 2 IN THE ENGINE
/** the plates' vertex program, laid under a material that is dressed already. tex: one table, WIDE texels wide: first the places of the sheets (two texels each), then six texels a plate; `half` lines further down the same of the frame before */
const WIDE = 192;
export function layPlates(m, tex, places, half) {
    const { textureLoad, attribute, ivec2, vec2, int, float, mix, Fn, normalLocal, tangentLocal, positionPrevious } = THREE, f = attribute('_flat', 'vec4'), lean = attribute('_lean', 'vec4').mul(2.0).sub(1.0);
    m.positionNode = Fn((builder) => {
        const row = f.w.add(0.5).floor().mul(6.0).add(2.0 * places).toVar(), x = f.x.toVar(), y = f.y.toVar(), h = float(0.5), one = float(1.0);
        const a = [x.mul(x.sub(one)).mul(h), one.sub(x.mul(x)), x.mul(x.add(one)).mul(h)].map((q) => q.toVar()), c = [x.sub(h), x.mul(-2.0), x.add(h)].map((q) => q.toVar());
        const b = [one.sub(y).mul(one.sub(y.mul(2.0))), y.mul(4.0).mul(one.sub(y)), y.mul(y.mul(2.0).sub(one))].map((q) => q.toVar()), d = [y.mul(4.0).sub(3.0), float(4.0).sub(y.mul(8.0)), y.mul(4.0).sub(one)].map((q) => q.toVar());
        const face = (down, dressed) => {
            const cell = (i) => { const l = i.add(0.5).div(WIDE).floor().toVar(); return textureLoad(tex, ivec2(int(i.sub(l.mul(WIDE)).add(0.5)), int(l.add(down + 0.5)))).toVar(); };
            const q = Array.from({ length: 6 }, (_, k) => cell(row.add(k))), W = [q[0].xy, q[0].zw, q[1].xy, q[1].zw, q[2].xy, q[2].zw, q[3].xy, q[3].zw, q[4].xy];
            const line = (j, w) => W[3 * j].mul(w[0]).add(W[3 * j + 1].mul(w[1])).add(W[3 * j + 2].mul(w[2])), P = [0, 1, 2].map((j) => line(j, a).toVar());
            const uv = P[0].mul(b[0]).add(P[1].mul(b[1])).add(P[2].mul(b[2])).toVar();                               // its own place of the net
            const n = q[5].y.div(256.0).floor().toVar(), mm = q[5].y.sub(n.mul(256.0)).toVar(), i = uv.x.floor().clamp(0.0, n.sub(2.0)).toVar(), j = uv.y.floor().clamp(0.0, mm.sub(2.0)).toVar(), s = uv.x.sub(i).toVar(), t = uv.y.sub(j).toVar();
            const at = q[5].x.add(i.mul(mm)).add(j).mul(2.0).toVar(), dn = mm.mul(2.0), A = cell(at), B = cell(at.add(dn)), C = cell(at.add(2.0)), E = cell(at.add(dn).add(2.0));
            const p = mix(mix(A, B, s), mix(C, E, s), t).toVar(), N = mix(mix(cell(at.add(1.0)), cell(at.add(dn).add(1.0)), s), mix(cell(at.add(3.0)), cell(at.add(dn).add(3.0)), s), t).xyz.normalize().toVar();
            const k = q[4].w, out = p.xyz.add(N.mul(p.w.mul(k.greaterThan(0.0).select(one, float(0.0))).sub(q[4].z).add(f.z.mul(k)))).toVar();
            if (!dressed) return { at: out };
            const dx = line(0, c).mul(b[0]).add(line(1, c).mul(b[1])).add(line(2, c).mul(b[2])).toVar(), dy = P[0].mul(d[0]).add(P[1].mul(d[1])).add(P[2].mul(d[2])).toVar(), U = mix(B.sub(A), E.sub(C), t).xyz.toVar(), V = mix(C.sub(A), E.sub(B), s).xyz.toVar();
            return { at: out, N, X: U.mul(dx.x).add(V.mul(dx.y)).normalize().toVar(), Y: U.mul(dy.x).add(V.mul(dy.y)).normalize().toVar(), rise: q[5].zw };
        };
        const now = face(0, true), up = now.N.sub(now.X.mul(now.rise.x)).sub(now.Y.mul(now.rise.y)).normalize().toVar(), n = now.X.mul(lean.x).add(now.Y.mul(lean.y)).add(up.mul(lean.z)).normalize().toVar();
        normalLocal.assign(n);
        if (builder.geometry?.attributes?.tangent) tangentLocal.assign(now.X.mul(lean.w).sub(n.mul(n.dot(now.X).mul(lean.w))).normalize());
        if (builder.needsPreviousData?.()) positionPrevious.assign(face(half, false).at);
        return now.at;
    })();
    return m;
}

export function plateCoat(gltf, group, opts = {}) {
    const rec = opts.record ?? gltf.userData?.bestiary?.plates;
    let src = null;
    group.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes._flat) src = o; });
    if (!rec || !src) return null;
    // ---- the same points as a mesh without joints (the table moves it); its sphere stays smaller than the body's, whose first joint tells the levels where he is
    const g = new THREE.BufferGeometry(), old = src.geometry;
    for (const [k, a] of Object.entries(old.attributes)) if (k !== 'skinIndex' && k !== 'skinWeight') g.setAttribute(k, a);
    g.setIndex(old.index); g.userData = old.userData; g.name = old.name;
    if (!old.boundingSphere) old.computeBoundingSphere();
    let big = 0; group.traverse((o) => { if (o.isSkinnedMesh && o !== src) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); big = Math.max(big, o.geometry.boundingSphere.radius); } });
    g.boundingSphere = old.boundingSphere.clone(); if (big > 0) g.boundingSphere.radius = Math.min(g.boundingSphere.radius, 0.98 * big);
    // ---- the table: the sheets' places, then the plates; what the frame before had stands under it
    const S = plateSolver(rec), lines = Math.ceil((2 * S.places + 6 * S.rows) / WIDE), n = lines * WIDE * 4, data = new Float32Array(2 * n), tex = new THREE.DataTexture(data, WIDE, 2 * lines, THREE.RGBAFormat, THREE.FloatType);
    tex.name = 'eidoverse/data/plates';                                  // (the film engine turns every other 32-bit table with more than one row into a 16-bit one)
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace;
    const mesh = new THREE.Mesh(g, layPlates(src.material, tex, S.places, lines));
    mesh.name = src.name; mesh.position.copy(src.position); mesh.quaternion.copy(src.quaternion); mesh.scale.copy(src.scale); Object.assign(mesh.userData, src.userData, { plateCoat: true });
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = src.renderOrder; mesh.onBeforeRender = src.onBeforeRender;
    src.parent.add(mesh); src.parent.remove(src);
    // ---- every joint from its rest place to where it is now, in the mesh's own frame
    const sk = src.skeleton, bones = rec.joints.map((k) => sk.bones.find((b) => b.name === k)), back = bones.map((b) => sk.boneInverses[sk.bones.indexOf(b)]), J = new Float64Array(12 * bones.length), was = new Float64Array(J.length);
    const lost = rec.joints.filter((k, i) => !bones[i]); if (lost.length) throw new Error('plates.js: no joint named ' + lost.join(', '));
    const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), K = new THREE.Matrix4(), one = new THREE.Vector3(), follow = rec.follow?.length ? followers(S, rec) : null;
    let ctl = null, tick = 0, fresh = true, held = false;
    const own = new Set((rec.follow ?? []).map((f) => f.joint));
    const hold = () => { if (!held) { data.copyWithin(n, 0, n); tex.needsUpdate = true; held = true; } };           // (it lies still: the frame before was the same)
    function setBone(i, o) {
        const b = bones[i];
        M.set(o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9], o[10], o[11], 0, 0, 0, 1).premultiply(mesh.matrixWorld).multiply(K.copy(back[i]).invert());
        b.matrixWorld.copy(M);
        M.premultiply(K.copy(b.parent.matrixWorld).invert()).decompose(b.position, b.quaternion, one);
        for (const c of b.children) c.updateMatrixWorld(true);
    }
    const coat = {
        mesh, solver: S, ms: 0, rows: S.rows, plates: S.plates,
        levels(c) { ctl = c; return coat; },
        jump() { fresh = true; return coat; },
        update() {
            const t0 = opts.measure ? performance.now() : 0;
            if (!fresh && (ctl?.level ?? 0) >= 2 && (tick = (tick + 1) & 1)) return hold();
            group.updateWorldMatrix(true, true);
            inv.copy(mesh.matrixWorld).invert();
            let far = 0;
            for (let i = 0; i < bones.length; i++) {
                const e = M.multiplyMatrices(inv, bones[i].matrixWorld).multiply(back[i]).elements, o = 12 * i;
                J[o] = e[0]; J[o + 1] = e[4]; J[o + 2] = e[8]; J[o + 3] = e[12]; J[o + 4] = e[1]; J[o + 5] = e[5]; J[o + 6] = e[9]; J[o + 7] = e[13]; J[o + 8] = e[2]; J[o + 9] = e[6]; J[o + 10] = e[10]; J[o + 11] = e[14];
                if (!own.has(i)) for (let q = o; q < o + 12; q++) { const d = Math.abs(J[q] - was[q]); if (d > far) far = d; was[q] = J[q]; }
            }
            if (!fresh && far < 1e-6) return hold();
            if (!fresh) data.copyWithin(n, 0, n);
            S.solve(J);
            data.set(S.nodes, 0); data.set(S.out, 8 * S.places);
            if (fresh) data.copyWithin(n, 0, n);
            follow?.(J, setBone);
            fresh = held = false; tex.needsUpdate = true;
            if (opts.measure) coat.ms = performance.now() - t0;
        },
    };
    return coat;
}
