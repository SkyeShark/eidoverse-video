// book_core.js — the hardcover book rig, engine-agnostic and asset-agnostic.
//
// This is the distillation of the janus-book build (work/book_janus, 2026-08):
// a case binding that opens like a case binding, and a text block whose pages
// turn like paper. Everything here is a pure function of a SPEC — no GLB, no
// globals, no material creation, no TSL. Adapters own those:
//
//   eidoverse-video  eidoverse/book.js          measures a GLB into a spec,
//                                               wires NodeMaterial page glow
//   eidoverse-worlds client/lib/book_core.js    vendored copy of this file;
//                                               the `book` comp evaluator
//                                               builds specs from comp data
//
// makeBookRig(THREE, spec, materials, hooks?) -> rig
//
//   spec = {
//     boardLen,   // board width, joint -> fore-edge          (m)
//     halfH,      // half the board height                    (m)
//     halfT,      // half the CLOSED outer thickness          (m)
//     boardTh,    // board + cloth thickness                  (m)   [0.0025]
//     lip,        // French groove width (joint -> spine lip) (m)   [0.0056]
//     round,      // spine bulge past the lip                 (m)   [0.0024]
//     uJoint,     // wrap-U at the joint (arc-length layout)        [0.4573]
//     pages,      // leaf count                                     [26]
//     openAt,     // leaves already on the left when open           [1]
//     angle,      // case opening sweep, degrees                    [180]
//     pageAngle,  // where a turned leaf lies, degrees              [179]
//     square,     // board overhang past pages, fore-edge (closed)  [0.0047]
//     squareHT,   // board overhang past pages, head/tail           [0.006]
//     gutterIn,   // how far the block tucks toward the spine       [0.0045]
//   }
//
//   materials = { cloth, lining, edge, spread }   THREE.Material instances.
//     cloth   the wrap: arc-length U (0 back fore-edge .. uJoint back joint
//             .. 0.5 spine apex .. 1-uJoint front joint .. 1 front fore-edge)
//     lining  endpaper; sampled u 0.05..0.40, so keep that span plain
//     edge    the block's cut edges (never tinted by scene code)
//     spread  template for page faces; cloned per leaf face
//
//   hooks = {
//     onPageFace(mat, tex|null)   called whenever a leaf face (a clone of
//                                 `spread`) gets its texture; the video
//                                 adapter adds the TSL translucency glow here
//   }
//
//   rig.setOpen(k)                0..1, closed -> lying open
//   rig.setPage(n)                n leaves turned onto the left, instantly
//   rig.poseTurn(phase)           the NEXT leaf mid-flight at phase 0..1
//                                 (state machine: setPage(page+1) when done)
//   rig.riffle(t, opts)           the film driver: timed sequential turns
//   rig.loadSpreads(textures)     page artwork; loader owns decode
//   rig.layFlat()                 rotate root so thickness is world +Y
//   rig.seatBox()                 closed-case Box3 in root space, for seating
//   rig.metrics / rig.codeSurfaces() / rig.pageMaterials()
//
// THE THREE IDEAS EVERYTHING ELSE SERVES
//
// 1. One strip, one parameter. The case is a single continuous mesh — the
//    unrolled bookcloth — skinned to one bone chain by arc length s, and the
//    wrap texture is arc-length parameterized at the same scale. Artwork,
//    geometry and rig cannot drift apart, and the cloth cannot tear, because
//    they are all views of the same coordinate.
//
// 2. Poses, not shapes. The bind pose is the strip laid FLAT; the closed book
//    is a pose (the cross-section's rest tangents), and opening adds rotation
//    into the two joint grooves — the spine round rotates almost as a unit,
//    which is what carries the front joint down so both boards finish flat.
//    Measured alternatives both fail: rotation through the spine straightens
//    it (asymmetric squares), a rigid spine strands the joint mid-air (the
//    cover becomes a ramp through the page block).
//
// 3. Pages are arcs. A sheet leaving the gutter is a circular arc meeting a
//    straight tail, tangent-continuous — arc-length parameterized, so paper
//    is inextensible by construction. On a bone chain that is one tangent-
//    angle schedule; chains are posed by SEGMENT-MIDPOINT tangents, which
//    lands chain vertices exactly on the arc (start-tangent posing bows off
//    it by millimetres).
//
// Hard-won constraints preserved from the build (each one was a visible bug):
//   - the fold is MEASURED off the posed joints every move; a formula in the
//     open amount outruns the case and pages escape through the spine cloth
//   - the whole book rides up on its own spine (lowest chain bone = contact)
//   - leaf stack height splits radius/root (TAPER_FRAC), root term shifted
//     non-negative; either extreme puts pages through the spine
//   - one monotonic fan across the whole block; two scales let landed leaves
//     lie FLATTER than the ones beneath and tails climb through each other
//   - rims are double-sided and never sample the wrap near the spine artwork
//   - the turn-in exists only where there is a board; the hollow is lined

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.BookCore = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
    'use strict';

    const DEFAULTS = {
        boardTh: 0.0025, lip: 0.0056, round: 0.0024, uJoint: 0.4573,
        pages: 26, openAt: 1, angle: 180, pageAngle: 179,
        square: 0.0047, squareHT: 0.006, gutterIn: 0.0045,
    };

    /** uJoint for a composed wrap: solved so texel density is uniform along
     *  the developed cross-section (board+lip vs the spine round). */
    function solveWrapLayout({ boardLen, lip, round, halfT }) {
        let arc = 0;
        let px = lip + round * Math.cos(-Math.PI / 2);
        let py = halfT * Math.sin(-Math.PI / 2);
        for (let i = 1; i <= 26; i++) {
            const ph = -Math.PI / 2 + Math.PI * (i / 26);
            const x = lip + round * Math.cos(ph), y = halfT * Math.sin(ph);
            arc += Math.hypot(x - px, y - py); px = x; py = y;
        }
        return (boardLen + lip) / (2 * (boardLen + lip) + arc);
    }

    /** mulberry32: the same cloth and paper every time. */
    const mulberry32 = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    /** One shader for all books: three compiles once per node graph and tells graphs apart by their node objects, so each kind of
     *  surface is built once here, and whatever belongs to one book is looked up on the mesh being drawn (userData.book): a room full
     *  of books compiles what one does. On the mesh, not its material: the shadow pass draws a mesh with a material of its own. */
    const kinds = new Map();
    const kindOf = (key, make) => { let k = kinds.get(key); if (!k) kinds.set(key, k = make()); return k; };
    const ownValue = (T, name, type) => T.reference('userData.book.' + name, type);
    const ownTexture = (T, name, uv) => T.reference('userData.book.' + name, 'texture').context({ getUV: () => uv });
    let sharpen = (t) => t;
    /** What keeps its own textures sharp at a slant: `f` is given each of them before its upload, and sets its anisotropy. */
    const setSharpen = (f) => { sharpen = f; };

    /** A hardcover to be posed. `spec`: its measures in metres (boardLen and halfH, a cover's width and half its height; halfT; lip and
     *  round, what the spine adds; uJoint, solveWrapLayout's) and `pages`, how many leaves it has. `materials`: {cloth, lining, edge,
     *  spread}. `hooks`: {tsl, onPageFace(material, texture or null), log}. Its root stands upright until layFlat(). How it lies and
     *  turns, and why: docs/research/book-rig.md of eidoverse-worlds. */
    function makeBookRig(THREE, specIn, materials, hooks = {}) {
        const spec = Object.assign({}, DEFAULTS, specIn);
        // The root origin need not bisect the board: a measured GLB keeps its
        // own origin (janus: joint at -0.0727, fore-edge at +0.0777), and the
        // scene's framing depends on it. Default = symmetric.
        if (spec.jointX === undefined) spec.jointX = spec.boardLen / 2;
        if (spec.foreX === undefined) spec.foreX = spec.boardLen - spec.jointX;
        const {
            boardLen: BOARD_LEN, halfH: HALF_H, halfT: HALF_T,
            lip: LIP, round: SPINE_D, uJoint: U_JOINT,
            pages: N_LEAF, openAt, angle, pageAngle,
            square: SQUARE, squareHT: SQUARE_HT, gutterIn: GUTTER_IN,
        } = spec;
        const BOARD_TH = Math.min(spec.boardTh, 0.5 * HALF_T);             // a slim book has thinner boards
        const clothMat = materials.cloth;
        const innerMat = materials.lining || clothMat;
        const edgeMat = materials.edge || innerMat;
        const spreadMat = materials.spread || innerMat;
        // TRIM: the plain bookcloth that wraps board edges (rims) and folds
        // onto the board interiors (turn-ins). For a measured asset whose wrap
        // has plain cloth to sample (janus) this can BE the cloth material;
        // for composed wraps there is no plain region — the back cover's art
        // sits exactly where the old sampling looked, and it smeared onto
        // every edge of the case. Adapters pass a plain cloth here.
        // An explicit trim material is used AS-IS (cloning a NodeMaterial here
        // lost its map on this stack — the clone rendered white); only the
        // janus-style fallback, sharing the cloth texture, needs the clone so
        // DoubleSide doesn't leak onto the cover.
        const trimMat = materials.trim || (clothMat.userData.trims ? clothMat : clothMat.clone());
        trimMat.side = THREE.DoubleSide;
        const onPageFace = hooks.onPageFace || (() => {});
        // TSL: the leaf field computes its fold in the VERTEX STAGE, so the
        // rig needs the node-function namespace. Video's THREE carries TSL
        // merged (THREE.Fn exists); worlds passes it via hooks.tsl
        // (import * as tsl from 'three/tsl').
        const tsl = hooks.tsl || (typeof THREE.Fn === 'function' ? THREE : null);
        if (!tsl) throw new Error('[bookRig] no TSL: pass hooks.tsl (three/tsl) or a THREE build that includes it');
        const log = hooks.log || ((m) => console.log(m));

        // ---- shared helpers -------------------------------------------------

        // Skin a geometry to a chain by a per-vertex arc length, blending the
        // two bracketing bones so the surface stays smooth across bones.
        function skinByCoord(geo, coord, boneS) {
            const n = coord.length;
            const idx = new Uint16Array(n * 4);
            const wgt = new Float32Array(n * 4);
            const last = boneS.length - 1;
            for (let v = 0; v < n; v++) {
                const c = coord[v];
                let i = 0;
                while (i < last - 1 && boneS[i + 1] < c) i++;
                const span = Math.max(1e-9, boneS[i + 1] - boneS[i]);
                const f = Math.max(0, Math.min(1, (c - boneS[i]) / span));
                idx[v * 4] = i; idx[v * 4 + 1] = i + 1;
                wgt[v * 4] = 1 - f; wgt[v * 4 + 1] = f;
            }
            geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
            geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4));
        }

        // A STRAIGHT chain along local +X at the given arc positions. The bind
        // pose is straight; ALL shape — including the case's rest curvature —
        // comes from posing, so the bind matrix can never disagree with it.
        function makeChain(boneS) {
            const bones = [];
            for (let i = 0; i < boneS.length; i++) {
                const b = new THREE.Bone();
                b.name = `b${i}`;
                b.position.x = i === 0 ? boneS[0] : boneS[i] - boneS[i - 1];
                if (i > 0) bones[i - 1].add(b);
                bones.push(b);
            }
            return bones;
        }

        function bindSkinned(geo, mat, bones, parent) {
            const mesh = new THREE.SkinnedMesh(geo, mat);
            parent.add(mesh);
            mesh.add(bones[0]);
            mesh.updateMatrixWorld(true);
            mesh.bind(new THREE.Skeleton(bones));
            // Culling stays ON: the naive reason to disable it (posed verts
            // leave the bind bbox) is answered by the generous spheres below,
            // which the frustum test uses. With it off, every book in a world
            // drew all ~120 calls per frame even fully off-screen — the
            // opposite of what a many-visitor server needs.
            mesh.frustumCulled = true;
            mesh.userData.noSupportCheck = true;
            // ...and give raycasters a sphere that contains the posed verts.
            // BOTH spheres: Mesh.raycast reads the geometry's, but
            // SkinnedMesh.raycast (three r158+) reads the mesh-level one —
            // and computes it ONCE from the current pose if left null, so a
            // sphere cached at the closed pose silently skips the swung-open
            // board and rays report phantom page escapes behind it.
            // It is measured from the strip's first edge, which nothing on it is further from than the strip is long.
            const reach = Math.hypot(S_END, HALF_H) + 2 * BOARD_TH;
            geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), reach);
            mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), reach);
            return mesh;
        }

        // Segment-midpoint tangent angles -> per-bone LOCAL rotations.
        function poseChain(bones, dirAt) {
            let prev = 0;
            for (let i = 0; i < bones.length; i++) {
                const a = dirAt(i);
                bones[i].rotation.z = a - prev;
                prev = a;
            }
        }

        function frame(parent, X, Y, Z, origin) {
            const g = new THREE.Group();
            g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
            g.position.copy(origin);
            parent.add(g);
            return g;
        }
        const EX = () => new THREE.Vector3(1, 0, 0);
        const EY = () => new THREE.Vector3(0, 1, 0);
        const EZ = () => new THREE.Vector3(0, 0, 1);

        // ---- frames ---------------------------------------------------------
        // root:  the book's own node (thickness +z until layFlat)
        // body:  everything hangs here so the book can RIDE UP on its spine —
        //        opening rolls the round to face down, below the seating plane
        // caseFrame: X back-fore-edge -> spine -> front-fore-edge, Y out
        //        through the front cover, Z the turning axis; origin at the
        //        cross-section's START (the back board's fore-edge)
        const root = new THREE.Group();
        root.name = 'book';
        const body = new THREE.Group();
        root.add(body);
        const JOINT_X = spec.jointX;
        const FORE_X = spec.foreX;
        const caseFrame = frame(body, EX().negate(), EZ(), EY(),
            new THREE.Vector3(FORE_X, 0, -HALF_T));

        // =====================================================================
        // THE CASE — one continuous strip on one bone chain
        // =====================================================================

        // The cross-section, walked once as a polyline in caseFrame's XY plane;
        // each sample carries arc length s and wrap coordinate u. U runs
        // CONTINUOUSLY through both joint grooves — a groove with zero U width
        // smears one texel column across its 5.6 mm (the "stretched patch"),
        // so each groove borrows its share of u from the board beside it
        // (compressing that board's artwork ~3.6%: invisible).
        const CS = [];
        const push = (x, y, u) => {
            const p = { x, y, u, s: 0 };
            if (CS.length) {
                const q = CS[CS.length - 1];
                p.s = q.s + Math.hypot(x - q.x, y - q.y);
            }
            CS.push(p);
        };
        const NB = 43, NS = 26;
        const U_BOARD = U_JOINT * BOARD_LEN / (BOARD_LEN + LIP);
        for (let i = 0; i <= NB; i++) {                       // back board
            const f = i / NB;
            push(-FORE_X + f * BOARD_LEN, -HALF_T, f * U_BOARD);
        }
        const I_GROOVE_B = CS.length - 1;
        push(JOINT_X + LIP, -HALF_T, U_JOINT);                // back groove
        for (let i = 1; i <= NS; i++) {                       // spine round
            const ph = -Math.PI / 2 + Math.PI * (i / NS);
            push(JOINT_X + LIP + SPINE_D * Math.cos(ph), HALF_T * Math.sin(ph),
                 U_JOINT + (1 - 2 * U_JOINT) * (i / NS));
        }
        const I_GROOVE_F0 = CS.length - 1;
        push(JOINT_X, HALF_T, (1 - U_JOINT) + (U_JOINT - U_BOARD));  // front groove
        const I_GROOVE_F1 = CS.length - 1;
        for (let i = 1; i <= NB; i++) {                       // front board
            const f = i / NB;
            push(JOINT_X - f * BOARD_LEN, HALF_T,
                 (1 - U_JOINT) + (U_JOINT - U_BOARD) + f * U_BOARD);
        }
        for (let i = 0; i < CS.length; i++) {                 // tangents + normals
            const a = CS[Math.max(0, i - 1)], b = CS[Math.min(CS.length - 1, i + 1)];
            const tx = b.x - a.x, ty = b.y - a.y;
            const l = Math.hypot(tx, ty) || 1;
            CS[i].ang = Math.atan2(ty, tx);
            CS[i].nx = ty / l; CS[i].ny = -tx / l;
        }
        const S_END = CS[CS.length - 1].s;
        const S_BEND0 = CS[I_GROOVE_B].s;
        const S_BEND1 = CS[I_GROOVE_F1].s;
        const S_GROOVE_F = CS[I_GROOVE_F0].s;
        const S_GROOVE_B = CS[I_GROOVE_B + 1].s;
        // The columns that are drawn: those, closer ones where the cloth goes down a board's bevel, and the spine's two ends twice, because there the
        // groove's far wall meets the crown in an edge. (No more on the lip itself: the case turns within one bone's length at its end, and a vertex
        // in there bulges into the pages.)
        const BEVEL = 0.004, CM = [], AT = [];             // AT: the drawn column of each of the cross-section's
        {
            const extra = [S_BEND0 - BEVEL, S_BEND0 - 0.7 * BEVEL, S_BEND0 - 0.35 * BEVEL, S_BEND1 + 0.35 * BEVEL, S_BEND1 + 0.7 * BEVEL, S_BEND1 + BEVEL]; let e = 0;
            for (let i = 0; i < CS.length; i++) {
                for (const p = CS[i - 1]; e < extra.length && extra[e] < CS[i].s + 0.0004; e++) if (p && extra[e] > p.s + 0.0004 && extra[e] < CS[i].s - 0.0004) CM.push({ s: extra[e], u: p.u + (CS[i].u - p.u) * (extra[e] - p.s) / (CS[i].s - p.s) });
                if (i === I_GROOVE_B + 1) CM.push({ ...CS[i], wall: 1 });
                AT[i] = CM.length; CM.push(CS[i]);
                if (i === I_GROOVE_F0) CM.push({ ...CS[i], wall: -1 });
            }
        }

        // Bone chain along s: dense across the spine and grooves, sparse on
        // the rigid boards.
        const caseBoneS = [0];
        for (let i = 1; i <= 3; i++) caseBoneS.push(S_BEND0 * (i / 3));
        for (let i = 1; i <= 24; i++)
            caseBoneS.push(S_BEND0 + (S_BEND1 - S_BEND0) * (i / 24));
        for (let i = 1; i <= 4; i++)
            caseBoneS.push(S_BEND1 + (S_END - S_BEND1) * (i / 4));
        const caseBones = makeChain(caseBoneS);

        // THE SPINE BAND — how the case opens. Every mechanism that keeps the
        // cloth's full length has to put it somewhere when the boards lie
        // flat: rotate the strip flat (joints a spine-width apart → the
        // block, whose fold is measured between the joints, slid ~40 mm
        // along its own board: the squish), let it hang in a loop (below
        // the desk: "the spine clips into the desk"), or arch it up (through
        // the block's throw-up). None survives her eyes. So the band is
        // posed, not conserved:
        //   closed        — the rest chain, exactly (rims flat, round bulging)
        //   rims          — the groove cloth TIGHTENS over the first third of
        //                   the sweep (the hinge hugs the block; no hairpins)
        //   round         — a rigid spine that tilts toward the desk and, over
        //                   the second half, COMPRESSES uniformly into the gap
        //                   under the gutter (its title squashes where the
        //                   boards and pages hide it)
        //   front rim+board — rotate through the sweep as before
        // Nothing ever drops below the board plane, nothing crosses the
        // block, the joints end ~0.15 T apart, and the fold's travel stays
        // under a centimetre on a 1000-page tome. Bones carry their segment
        // length in position.x, so compression is a per-bone length scale.
        const isBackRim = (s) => s > S_BEND0 + 1e-6 && s <= S_GROOVE_B + 1e-6;
        const isRound = (s) => s > S_GROOVE_B + 1e-6 && s < S_GROOVE_F - 1e-6;
        const isFrontRim = (s) => s >= S_GROOVE_F - 1e-6 && s < S_BEND1 - 1e-6;
        const smooth01 = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
        // THE CASE IS A FOUR-BAR. Back board fixed; the spine inlay hinged to it
        // at the back groove; the front board hinged to the inlay's far end.
        // Nothing compresses (cloth and card do not): the cover swings on the
        // standing spine until it is upright, then, as it leans past vertical,
        // the spine TIPS BACK onto the desk under it — the front joint descends
        // continuously — and the round unbends as it lies down, so the open
        // case is back board, a flat spine a full spine's width, front board:
        // exactly what a thick hardcover shows lying open. (The previous band
        // compressed the round to 15% and collapsed it in the last 15% of the
        // sweep: the cover rode 55 mm up in the air and dropped, and the open
        // book had no spine at all.)
        // THE CASE FOLLOWS THE READING. Where the spine goes when the cover is
        // open depends on where the block is. Mid-book the two stacks pull it
        // flat onto the desk and the block's spine throws up over it (the
        // hollow back). At the first page the block is whole on the back
        // board and the spine stays wrapped round it, standing; the cover
        // hinges at the top of that spine — a board's length from its far
        // edge, a block's height up — so it cannot lie flat: it PROPS, its far
        // edge on the desk at asin(height / length) (a 5 cm tome: 20°; a
        // novel: 6°). At the last page the mirror: the spine hangs from the
        // raised back joint and the BACK board props on its fore-edge.
        // Everything is continuous in the page fraction f: the spine's tip
        // runs 0 → 90° → 180° across the book and its round straightens only
        // around the middle. Over the sweep (k) the cover swings on the
        // standing spine until upright, then the spine tips as the cover
        // leans past vertical.
        const sweep = (k) => smooth01((k - 0.5) / 0.5);
        const tipTarget = (f) => Math.PI * f;                                  // at k = 1
        const flatTarget = (f) => smooth01(2 * Math.min(f, 1 - f));            // round straightened, at k = 1
        const caseState = { f: 0.5, c: 0, tip: 0, beta: 0, alpha: 0, side: 'front' };
        // THE SHOULDER NEVER FOLDS BACK OVER ITS LIP. Tipping the round by the
        // full reading turned its first bone 177° from a propped board's lip:
        // a fin of cloth standing back over the block's folds at the first and
        // last pages (the sheets' folds sat inside it). Every later bone turns
        // 100–120° from that lip; the first is capped to 125°, so the shoulder
        // drops from the lip's end instead of doubling back. The chain is
        // open, so the props (alpha, beta) re-solve around the new shoulder.
        // A shoulder bone that would fold back (more than SHOULDER_MAX from its lip) takes the heading of
        // the round's continuation just past the shoulder instead: the bogs lip runs down-right and its
        // round drops, so the short way is the OTHER sign from janus's — the continuation carries it.
        const SHOULDER_MAX = 125 * Math.PI / 180, SHOULDER_R = 0.004;
        const roundDir = (s, sign) => { const r = restAng(s); return r + (Math.PI / 2 - r) * caseState.c + sign * caseState.tip; };
        const SHOULDER_EASE = 0.35;                         // it takes that heading over the last 20 degrees before, not at once: a page turned must not twitch
        const capShoulder = (h, hl, hn) => {
            const short = (a) => Math.atan2(Math.sin(a), Math.cos(a)), d = short(h - hl), w = smooth01((Math.abs(d) - SHOULDER_MAX + SHOULDER_EASE) / SHOULDER_EASE); if (w <= 0) return h;
            let dn = short(hn - hl); if (d * dn < 0 && Math.abs(d - dn) > Math.PI) dn += Math.sign(d) * 2 * Math.PI;
            return hl + d + (dn - d) * w;
        };
        function caseDirAtS(s, k, sign) {                   // the strip's heading at arc length s
            const rest = restAng(s);
            if (isRound(s)) {
                let h = roundDir(s, sign);
                if (s < S_GROOVE_B + SHOULDER_R && caseState.beta > 0.001) h = capShoulder(h, restAng(S_GROOVE_B - 1e-4) - sign * caseState.beta, roundDir(S_GROOVE_B + SHOULDER_R + 0.002, sign));
                else if (s > S_GROOVE_F - SHOULDER_R && caseState.alpha > 0.001) h = capShoulder(h, restAng(S_GROOVE_F + 1e-4) + sign * (OPEN_DEG * Math.PI / 180 + caseState.alpha) * k, roundDir(S_GROOVE_F - SHOULDER_R - 0.002, sign));
                return h;
            }
            if (isFrontRim(s) || s >= S_BEND1 - 1e-6)
                return rest + sign * (OPEN_DEG * Math.PI / 180 + caseState.alpha) * k;
            return rest - sign * caseState.beta;                  // back board + back rim: the prop
        }
        // (A hinged lip — its heading curling from the round's end to the
        // board's along its 12 mm — was tried for the flap a drooping cover
        // folds back over the crown: the curl stood up as a loop and carried
        // the board's plane 8 mm off the block. The lip stays rigid with its
        // board; the joint's inside is roofed by the mull's flange instead.)
        function caseDirAt(i, k, sign) { return caseDirAtS(caseMidS[i], k, sign); }
        const caseScaleAt = () => 1;
        // Compression is a bone SCALE, not a bone spacing: skinned vertices
        // keep their bind offset from their bone, so bunching the bones left
        // the rim's 12 mm of cloth hanging off them as a grey band between
        // spine and cover. But a rotation inside a parent's non-uniform scale
        // is a SHEAR, so the scale cannot ride the hierarchy either (it put
        // the hinge 70 mm up and the cloth under the desk). Each bone's local
        // matrix is therefore written directly:
        //   local = T(L) · S(parent)⁻¹ · Rz(Δangle) · S(own)
        // which composes to  rigid(parent) · T(parentScale·L) · Rz · S(own):
        // the parent's scale shortens THIS segment, this bone's frame stays
        // rigid, and its own scale compresses only the cloth bound to it.
        const _mSi = new THREE.Matrix4(), _mR = new THREE.Matrix4(), _mS = new THREE.Matrix4();
        function writeCase(dirAt, scaleAt) {
            let prevA = 0, prevS = 1;
            for (let i = 0; i < caseBones.length; i++) {
                const b = caseBones[i];
                const a = dirAt(i), s = scaleAt(i);
                const L = i === 0 ? caseBoneS[0] : caseBoneS[i] - caseBoneS[i - 1];
                b.matrixAutoUpdate = false;
                b.matrix.makeTranslation(L, 0, 0)
                    .multiply(_mSi.makeScale(1 / prevS, 1, 1))
                    .multiply(_mR.makeRotationZ(a - prevA))
                    .multiply(_mS.makeScale(s, 1, 1));
                b.matrixWorldNeedsUpdate = true;
                prevA = a; prevS = s;
            }
        }
        const _gv = new THREE.Vector3();
        function grooveY(bone) {                          // a groove's height over the desk (caseFrame y)
            // bring the chain AND caseFrame up from their ancestors: a book posed the frame it was
            // placed (a late joiner's open book) has stale ancestor matrices, the two frames disagreed,
            // the groove read far too high and both props clamped to 90° — the case stood on its edge
            caseBones[0].parent?.updateWorldMatrix(true, false);   // (none yet while the rig is built)
            caseBones[0].updateMatrixWorld(true);
            caseFrame.updateWorldMatrix(true, false);
            bone.getWorldPosition(_gv);
            caseFrame.worldToLocal(_gv);
            return _gv.y;
        }
        let B_GB = 0, B_GF = 0, HINGE_R = 1;              // set once the chain exists (below)
        // THE OTHER COVER. A book shut from its back — the back cover swung
        // over the block lying on the front board — is the front close seen
        // in a mirror: the strip is symmetric end to end, so the reflection
        // of the front close at the mirrored page fraction (1 - f) is
        // exactly it, board for board. Side 'back' solves the front close
        // at 1 - f (its props, tip and round come out right for the other
        // board by that symmetry), then writes the chain REFLECTED: bone i
        // takes the heading of the arc length across from it, negated (a
        // reflection turns the strip around and flips its angles). The
        // chain's own ground is still bone 0, so pinBody() then carries the
        // body to hold the front board where the reader saw it lie open
        // (pinRef: the front side's k = 1 pose for this reading). In the
        // world that reads as the back cover alone swinging over a still
        // block, the spine standing up with it, and shut it lies front-
        // cover-down where the open book's front board was: finished.
        // (Merely pinning the front board under the front close's own pose
        // is NOT the mirror: mid-sweep that round stood on the back board's
        // edge and, laid over, hung 14 mm into the desk with the whole block
        // rooted to it. And the finish before that composed the front close
        // with a cartwheel of the book about the shut spine's line — a 60 mm
        // spine lying flat swept through the desk, and the two rotations
        // never cancelled.)
        let pinRef = null, pinFrom = null;                // pinFrom: where it lay shut, when it is opened at another page than it was shut at
        function poseCase(k, sign, f = 0.5, side = 'front') {
            if (side === 'back') {
                poseCase(1, sign, f);                       // what the reader sees open: the pin's reference
                pinRef = frontFrameCase();
                // A lightly loaded front board can be propped while reading.
                // As the back closes, lower that prop too: preserving its open
                // pitch left a finished thick book balancing on one edge.
                const openHeading = pinRef[2];
                const flatHeading = Math.cos(openHeading) < 0
                    ? (openHeading < 0 ? -Math.PI : Math.PI) : 0;
                pinRef[2] = flatHeading + (openHeading - flatHeading) * sweep(k);
                poseCase(k, sign, 1 - f);                   // the front close of the mirrored reading
                writeCase((i) => -caseDirAtS(S_END - caseMidS[i], k, sign), (i) => 1);
                // The reflected solve exchanges the physical shoulders too.
                // Consumers (outer cloth and the page bridge) use book-side
                // names, not the temporary mirrored front solve's names.
                [caseState.alpha, caseState.beta] = [caseState.beta, caseState.alpha];
                caseState.f = f;
                caseState.side = 'back';
                return;
            }
            caseState.side = 'front';
            const sw = sweep(k);
            caseState.f = f;
            caseState.tip = tipTarget(f) * sw;
            caseState.c = flatTarget(f) * sw;
            caseState.beta = 0; caseState.alpha = 0;
            const write = () => writeCase((i) => caseDirAt(i, k, sign), (i) => caseScaleAt(i, k));
            write();
            // a spine tipped past flat would hang below the desk — and a
            // tipping round's first corner digs into it: the back board props
            // on its fore-edge by just enough to lift the lowest of them to it
            let yg0 = grooveY(caseBones[B_GF]);
            for (let i = B_GB; i < B_GF; i++) yg0 = Math.min(yg0, grooveY(caseBones[i]));
            if (yg0 < -1e-6) { caseState.beta = Math.asin(Math.min(1, -yg0 / HINGE_R)); write(); }
            // the front board falls no further than the desk: with its groove
            // this high, its far edge lands at −asin(h / R) — the prop
            const yg = grooveY(caseBones[B_GF]);
            caseState.alpha = yg > 1e-6 ? Math.asin(Math.min(1, yg / HINGE_R)) : 0;
            write();
        }
        function bindRestCase() {
            writeCase(() => 0, () => 1);
        }
        const caseMidS = caseBoneS.map((v, i) =>
            i < caseBoneS.length - 1 ? (v + caseBoneS[i + 1]) / 2 : v);

        function restAng(s) {
            let i = 0;
            while (i < CS.length - 2 && CS[i + 1].s < s) i++;
            const span = Math.max(1e-9, CS[i + 1].s - CS[i].s);
            const f = (s - CS[i].s) / span;
            const a0 = CS[i].ang; let a1 = CS[i + 1].ang;
            while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
            while (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
            return a0 + (a1 - a0) * f;
        }

        // Which rotation sense opens the cover, measured at MID-sweep (the end
        // states are indistinguishable: 180±angle both land near flat; only
        // the route differs — up over the top vs down through the desk). The
        // chain needs no scene parent for this: bones compose their own world.
        const OPEN_DEG = angle, PAGE_DEG = pageAngle;
        const nearestBone = (target) => caseBoneS.reduce((best, v, i) =>
            Math.abs(v - target) < Math.abs(caseBoneS[best] - target) ? i : best, 0);
        const B_BACK = nearestBone(S_BEND0), B_FRONT = nearestBone(S_BEND1);
        B_GB = nearestBone(S_GROOVE_B); B_GF = nearestBone(S_GROOVE_F);
        HINGE_R = LIP + BOARD_LEN;                       // front groove -> the cover's far edge
        let openSign = -1;
        let foldOpenSep = S_BEND1 - S_BEND0;   // fallback: fully developed
        let tubeDepth = 0;                     // closed spine hollow, joint -> round interior
        {
            const _p = new THREE.Vector3(), _q = new THREE.Vector3();
            const poseK = (sg, k) => {
                poseCase(k, sg);
                caseBones[0].updateMatrixWorld(true);
            };
            const tipY = (sg) => {
                poseK(sg, 0.5);
                return caseBones[caseBones.length - 1].getWorldPosition(_p).y;
            };
            const up = tipY(1), dn = tipY(-1);
            openSign = up >= dn ? 1 : -1;
            // The OPEN joint separation, measured off the posed chain — this is
            // what sizes the turn-in so the pasted panel meets the pages. A
            // fixed panel width kept the janus-era value while the open square
            // moved, and the panel edge missed the page edge by ~6 mm.
            poseK(openSign, 1);
            caseBones[B_BACK].getWorldPosition(_p);
            caseBones[B_FRONT].getWorldPosition(_q);
            foldOpenSep = Math.abs(_q.x - _p.x);
            // The CLOSED spine hollow: from the joint line to the round's
            // interior. A flat-backed block leaves all of it visible down the
            // head slot — an unread shadow line on a 22 mm book, an open cave
            // on a 75 mm one. Measured here so the block can be ROUNDED into
            // it (the binder's rounding-and-backing), sized to the real tube.
            poseK(openSign, 0);
            const jointX = caseBones[B_BACK].getWorldPosition(_p).x;
            let apexX = jointX;
            for (let i = B_BACK; i <= B_FRONT; i++) {
                const x = caseBones[i].getWorldPosition(_q).x;
                if (Math.abs(x - jointX) > Math.abs(apexX - jointX)) apexX = x;
            }
            tubeDepth = Math.max(0, Math.abs(apexX - jointX) - BOARD_TH);
            bindRestCase();                       // back to bind rest
        }
        // Rounding amplitude: the block's spine edge bows into the hollow,
        // deepest at mid-stack, leaving a real clearance to the cloth. The
        // fore-edge goes correspondingly concave — as on any thick book.

        // ---- the strip mesh, authored FLAT ----------------------------------
        // Rest shape = the unrolled cloth: a straight ribbon along +X, cloth
        // face -Y, board thickness +Y. Closed is a pose; authoring the curved
        // cross-section instead bakes a constant offset into every skinned
        // section (the bind chain is straight) and the case comes apart.
        const ROWS = 2;
        const casePos = [], caseNor = [], caseUv = [], caseCoord = [];
        // the covering's own coordinates in metres, and the tangent along them (w: which way the other one runs)
        const caseCloth = [], caseTan = [], weave = (u, v, tx, ty, tz, w) => { caseCloth.push(u, v); caseTan.push(tx, ty, tz, w); };
        const idxOuter = [], idxInner = [], idxRim = [], idxInlay = [];
        const zAt = (j) => HALF_H - (2 * HALF_H) * (j / ROWS);
        const vAt = (j) => j / ROWS;

        // The lining walks a narrow plain window of the endpaper texture; the
        // rims ping-pong through plain back-board cloth at the wrap's own
        // metre scale (never reaching the spine artwork), with real 2D extent
        // across the strip — a rim whose two vertices share a uv smears one
        // texel column around the whole edge.
        // Two lining mappings. 'window' walks a narrow plain span of the
        // texture — right for the janus endpaper, whose art bakes the whole
        // interior into one image at its own layout. 'fit' is the TEMPLATE
        // contract: the interior of an opened empty case is ONE continuous
        // paper field across both boards AND the spine, framed by the cloth
        // turn-in — so the endpaper image spans that whole field once,
        // u proportional to developed arc length, v to height. Uniform
        // density everywhere: nothing can stretch, and a standard landscape
        // endpaper scan drops straight in.
        const LINING_FIT = spec.liningFit === true;
        // fit-mode orientation measured off the labeled endpaper: the field
        // reads upright with the open book head-up after a 180° turn of the
        // naive mapping (u and v both flip).
        const U_LINING = (s) => LINING_FIT ? (1 - s / S_END)
            : 0.05 + 0.35 * (s / S_END);
        const V_LINING = (v) => LINING_FIT ? (1 - v) : v;
        const RIM_RATE = U_JOINT / (BOARD_LEN + LIP);
        const RIM_SPAN = 0.35;
        const U_RIM = (t) => {
            const p = ((t * RIM_RATE) % (2 * RIM_SPAN) + 2 * RIM_SPAN) % (2 * RIM_SPAN);
            return 0.05 + (p < RIM_SPAN ? p : 2 * RIM_SPAN - p);
        };
        const RIM_DU = BOARD_TH * RIM_RATE;
        const RIM_DV = BOARD_TH / (2 * HALF_H);

        // The turn-in: cloth folds over the board edges onto the inside, and
        // the endpaper is pasted down INSIDE that fold, so each board interior
        // is a cloth border framing a paper panel. It exists only where there
        // is a BOARD — the hollow between the joints is lined, not wrapped
        // (running it across the spine put the gold spine stamping on the
        // book's top edge). Fore-edge width tracks the OPEN square, head/tail
        // the closed one, so the panel frames the pages when you actually see
        // it. Widths snap to cross-section samples for a crisp paste line.
        // Head/tail paste line TUCKS UNDER the block (fit mode): at
        // TI_HEAD = SQUARE_HT exactly, the cloth->endpaper seam sat right at
        // the page edge, visible down the closed book's head slot along with
        // the fore-edge mismatch running off it. Real endpapers end under the
        // pages, and head/tail never slide with opening, so the tuck hides
        // the seam in BOTH states. (The janus window mapping keeps the exact
        // square — its interior art bakes its own layout.)
        const TI_HEAD = SQUARE_HT + (LINING_FIT ? 0.003 : 0);
        // Fore-edge turn-in width = the OPEN square, derived from the same
        // numbers the pages obey (root lands fold-centred when open; a leaf
        // reaches boardLen - square + gutterIn past it) — so the pasted
        // panel's edge MEETS the page edge with the book lying open, for any
        // book, instead of tracking a fixed fraction tuned on janus.
        const TI_FORE = Math.max(BOARD_LEN * 2 / NB,
            SQUARE - GUTTER_IN + foldOpenSep / 2);
        const OUT_Z = [], IN_Z = [HALF_H, HALF_H - TI_HEAD, HALF_H * 0.45, 0,
            -HALF_H * 0.45, -(HALF_H - TI_HEAD), -HALF_H];
        for (let j = 0; j <= ROWS; j++) OUT_Z.push(zAt(j));
        // Fore-edge turn-ins exist only where there is a board. The head/tail
        // band is different: real cloth wraps over the spine ends too (the
        // HEADCAPS), and with trim now a dedicated plain material there is no
        // artwork to bleed — so under liningFit the band runs the full width,
        // and the HOLLOW between the joints is cloth-backed rather than bare
        // lining (a real case shows cloth down the open gutter). The measured
        // janus asset keeps its approved cream hollow: its trim shares the
        // wrap texture, where the band over the spine would sample the gold
        // stamping — the exact bug that once banished spine turn-ins.
        const ON_BOARD = (s) => s < S_BEND0 || s > S_BEND1;
        const IS_TURNIN = (s, z) =>
            (ON_BOARD(s) && (s < TI_FORE || S_END - s < TI_FORE))
            || (HALF_H - Math.abs(z) < TI_HEAD);

        const T_JOINT = Math.min(BOARD_TH, 0.0003), T_SPINE = Math.min(BOARD_TH, 0.0008);
        const thickAt = (sv) => {
            const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
            if (sv <= S_BEND0) return BOARD_TH - (BOARD_TH - T_JOINT) * ease((sv - (S_BEND0 - BEVEL)) / BEVEL);
            if (sv >= S_BEND1) return BOARD_TH - (BOARD_TH - T_JOINT) * ease(((S_BEND1 + BEVEL) - sv) / BEVEL);
            if (sv < S_GROOVE_B) return T_JOINT + (T_SPINE - T_JOINT) * ease((sv - (S_GROOVE_B - 0.004)) / 0.004);
            if (sv > S_GROOVE_F) return T_JOINT + (T_SPINE - T_JOINT) * ease(((S_GROOVE_F + 0.004) - sv) / 0.004);
            return T_SPINE;
        };
        // THE JOINT GROOVE. A case's inside is FLUSH across its joints — the
        // pastedown and the super run flat from the board over the joint to
        // the block's shoulder — and the cloth is pressed into a groove on
        // the OUTSIDE, between each board's edge and the spine (the French
        // groove). Authoring the thin joint on the bone line put the groove
        // inside and left a smooth crown outside: with a board propped, that
        // crown stood a board's thickness proud of the sheets lying on it and
        // ran along the crease as a ridge of cloth, gold rule and all, at the
        // front and end of every book (her "grey folding line"). So the inner
        // face is held at the boards' inner faces over the lips and down the
        // spine's shoulders, and the outer face is whatever thickness is left
        // beneath it. The bone line stays the boards' outer face.
        const SH_W = 0.22;                                // the shoulders' reach in u from each groove
        const shoulderOff = (sv) => {
            if (sv < S_BEND0 - BEVEL || sv > S_BEND1 + BEVEL) return 0;
            if (sv < S_GROOVE_B || sv > S_GROOVE_F) return BOARD_TH;
            const u = (sv - S_GROOVE_B) / (S_GROOVE_F - S_GROOVE_B);
            return BOARD_TH * smooth01(1 - Math.min(u, 1 - u) / SH_W);
        };
        const innerAt = (sv) => Math.max(thickAt(sv), shoulderOff(sv));   // the case's inner face, off the bone line
        // its outer face: the groove, inward — over the lips and the boards'
        // edge bevels only. The spine piece keeps its crown: dipping its
        // shoulders too put a trench in the cloth beside the crease at the
        // last pages, where the hanging round's shoulder faces up.
        const outerAt = (sv) => {
            if (sv <= S_BEND0 || sv >= S_BEND1) return innerAt(sv) - thickAt(sv);
            const t = sv < S_GROOVE_B ? (sv - S_BEND0) / (S_GROOVE_B - S_BEND0) : sv > S_GROOVE_F ? (S_BEND1 - sv) / (S_BEND1 - S_GROOVE_F) : 1;
            return (BOARD_TH - T_JOINT) * (1 - t);                          // from the board's edge straight up to the spine's crown
        };
        // how steeply the cloth is lit there: down the bevel, level at the groove's floor, and up its far wall, so that one strip looks like a round valley
        const slopeAt = ({ s: sv, wall }) => (wall ? -wall * 1.7 * (BOARD_TH - T_JOINT) / (S_GROOVE_B - S_BEND0) : sv > S_BEND0 - 1e-6 && sv < S_BEND1 + 1e-6 ? 0 : (outerAt(sv + 0.0001) - outerAt(sv - 0.0001)) / 0.0002);
        let OUTER_BASE = -1, OUT_MID = 0;                  // first outer-strip vertex (CM[i] x OUT_Z[j] order), the row nearest z = 0
        (function outerStrip() {
            const NR = OUT_Z.length, base = casePos.length / 3;
            OUTER_BASE = base; for (let j = 1; j < NR; j++) if (Math.abs(OUT_Z[j]) < Math.abs(OUT_Z[OUT_MID])) OUT_MID = j;
            for (let i = 0; i < CM.length; i++)
                for (let j = 0; j < NR; j++) {
                    const g = slopeAt(CM[i]), l = Math.hypot(g, 1);
                    casePos.push(CM[i].s, outerAt(CM[i].s), OUT_Z[j]);
                    caseNor.push(g / l, -1 / l, 0);
                    caseUv.push(CM[i].u, (HALF_H - OUT_Z[j]) / (2 * HALF_H));
                    weave(CM[i].s, -OUT_Z[j], 1 / l, g / l, 0, -1);
                    caseCoord.push(CM[i].s);
                }
            for (let i = 0; i < CM.length - 1; i++)
                for (let j = 0; j < NR - 1 && CM[i].s < CM[i + 1].s; j++) {
                    const a = base + i * NR + j, b = a + 1;
                    const c = base + (i + 1) * NR + j, d = c + 1;
                    idxOuter.push(a, b, c, b, d, c);
                }
        })();

        // Interior: two complete vertex sets over one grid — pastedown UVs and
        // cloth UVs — each quad drawn from whichever set its centroid belongs
        // to. Crisp paste line, no UV ramp. The cloth set MIRRORS the wrap
        // into the plain back-board half (u -> 1-u past 0.5): the front
        // board's artwork must never appear inside, and the mirrored
        // coordinate keeps the weave at natural size.
        // THE GROOVES. The strip is a board's thickness on the boards, cloth
        // alone over the joints (T_JOINT), a card inlay over the spine
        // (T_SPINE): lying open the case reads as board · groove · spine ·
        // groove · board, not one flat slab, and the shut block's spine
        // overhangs a real hollow at the joints.
        // kraft-backed open-weave cloth: a 1 cm tile, ten threads each way
        const mullTexture = (base) => kindOf('mull' + base, () => {
            const S = 256;
            const { c, ctx } = canvas2d(S, S);
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, S, S);
            const rnd = mulberry32(7);
            for (let i = 0; i < 5000; i++) {               // paper fibre
                const g = 40 + rnd() * 70;
                ctx.fillStyle = `rgba(${g | 0},${(g * 0.78) | 0},${(g * 0.5) | 0},${0.05 + rnd() * 0.12})`;
                ctx.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1);
            }
            const pitch = S / 10;
            for (let k = 0; k < 10; k++) {                 // the threads, wandering periodically
                const o = k * pitch + pitch / 2;
                for (const [col, w, dy] of [['rgba(120,108,88,0.30)', 1.4, 0], ['rgba(224,214,192,0.28)', 0.8, 1.2]]) {
                    ctx.strokeStyle = col; ctx.lineWidth = w;
                    ctx.beginPath();
                    for (let x = 0; x <= S; x += 4) {
                        const y = o + dy + 0.9 * Math.sin((x / S) * Math.PI * 2 * 3 + k);
                        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                    ctx.beginPath();
                    for (let y = 0; y <= S; y += 4) {
                        const x = o + dy + 0.9 * Math.sin((y / S) * Math.PI * 2 * 3 + k * 1.7);
                        if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                }
            }
            const t = new THREE.CanvasTexture(c);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.colorSpace = THREE.SRGBColorSpace;
            sharpen(t);
            return t;
        });
        const inlayMat = new THREE.MeshStandardNodeMaterial();   // the hollow's kraft tube
        inlayMat.map = mullTexture('#a3855f');
        inlayMat.roughness = 0.96;
        const mullMat = new THREE.MeshStandardNodeMaterial();    // the super: natural cotton
        mullMat.map = mullTexture('#e7e2d7');
        mullMat.roughness = 0.96;
        mullMat.side = THREE.DoubleSide;
        let INNER_BASE = -1;                               // first lining-strip vertex (CM[i] x IN_Z[j] order)
        (function innerSurface() {
            const NR = IN_Z.length;
            const baseP = casePos.length / 3;
            INNER_BASE = baseP;
            for (let i = 0; i < CM.length; i++)
                for (let j = 0; j < NR; j++) {
                    casePos.push(CM[i].s, innerAt(CM[i].s), IN_Z[j]);
                    caseNor.push(0, 1, 0);
                    caseUv.push(U_LINING(CM[i].s),
                        V_LINING((HALF_H - IN_Z[j]) / (2 * HALF_H)));
                    weave(CM[i].s, -IN_Z[j], 1, 0, 0, 1);
                    caseCoord.push(CM[i].s);
                }
            const baseC = casePos.length / 3;
            for (let i = 0; i < CM.length; i++)
                for (let j = 0; j < NR; j++) {
                    casePos.push(CM[i].s, innerAt(CM[i].s), IN_Z[j]);
                    caseNor.push(0, 1, 0);
                    // U_RIM, not mirrored wrap: the mirror lands on the spine
                    // stamping at u~0.5, which is what once forced the head
                    // band to stop at the boards and left a pale notch in the
                    // gutter's ends; the ping-pong walks plain cloth only, so
                    // the band can run the full width on every book.
                    caseUv.push(U_RIM(CM[i].s), (HALF_H - IN_Z[j]) / (2 * HALF_H));
                    weave(CM[i].s, -IN_Z[j], 1, 0, 0, 1);
                    caseCoord.push(CM[i].s);
                }
            // THE SPINE INLAY: over the round the case's inside is the stiff
            // kraft strip the cloth is glued to, not the endpaper — it is
            // what you see on the floor of the hollow when the book lies open
            const baseI = casePos.length / 3;
            for (let i = 0; i < CM.length; i++)
                for (let j = 0; j < NR; j++) {
                    casePos.push(CM[i].s, innerAt(CM[i].s), IN_Z[j]);
                    caseNor.push(0, 1, 0);
                    caseUv.push(CM[i].s / 0.01, IN_Z[j] / 0.01);
                    weave(CM[i].s, -IN_Z[j], 1, 0, 0, 1);
                    caseCoord.push(CM[i].s);
                }
            for (let i = 0; i < CM.length - 1; i++)
                for (let j = 0; j < NR - 1 && CM[i].s < CM[i + 1].s; j++) {
                    const sc = (CM[i].s + CM[i + 1].s) / 2;
                    const zc = (IN_Z[j] + IN_Z[j + 1]) / 2;
                    const turn = IS_TURNIN(sc, zc);
                    const inlay = !turn && sc > S_GROOVE_B && sc < S_GROOVE_F;
                    const b = turn ? baseC : inlay ? baseI : baseP;
                    const a = b + i * NR + j, bb = a + 1;
                    const c = b + (i + 1) * NR + j, dd = c + 1;
                    (turn ? idxRim : inlay ? idxInlay : idxInner).push(a, c, bb, bb, c, dd);
                }
        })();

        // Rims: head/tail bands + the two fore-edges, closing the case from
        // every angle. Drawn double-sided — at 2.5 mm that costs nothing and
        // makes them immune to winding mistakes (both fore-edge bands once
        // faced inward and the case had a hole at each end).
        function edgeBand(j) {
            const base = casePos.length / 3;
            const z = zAt(j), nz = j === 0 ? 1 : -1;
            for (let i = 0; i < CM.length; i++)
                for (const [q, y] of [[0, outerAt(CM[i].s)], [1, innerAt(CM[i].s)]]) {
                    casePos.push(CM[i].s, y, z);
                    caseNor.push(0, 0, nz);
                    const off = (q === 0 ? 0 : (j === 0 ? -RIM_DV : RIM_DV));
                    caseUv.push(U_RIM(CM[i].s), vAt(j) + off);
                    weave(CM[i].s, y, 1, 0, 0, nz);
                    caseCoord.push(CM[i].s);
                }
            for (let i = 0; i < CM.length - 1; i++) {
                if (CM[i].s === CM[i + 1].s) continue;
                const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
                if (nz > 0) idxRim.push(a, c, b, b, c, d);
                else idxRim.push(a, b, c, b, d, c);
            }
        }
        const RIMS = casePos.length / 3;
        edgeBand(0);
        edgeBand(ROWS);
        const FORE = 10;                                  // (metres: so far from the rest of the covering lie the fore-edges, which run the other way)
        function foreBand(i, outward) {
            const base = casePos.length / 3;
            const c = CS[i];
            for (let j = 0; j <= ROWS; j++)
                for (const y of [0, BOARD_TH]) {
                    casePos.push(c.s, y, zAt(j));
                    caseNor.push(outward, 0, 0);
                    const u0 = 0.20 + (y === 0 ? 0 : outward * RIM_DU);
                    caseUv.push(u0, vAt(j));
                    weave(FORE + zAt(j), y, 0, 0, 1, -outward);
                    caseCoord.push(c.s);
                }
            for (let j = 0; j < ROWS; j++) {
                const a = base + j * 2, b = a + 1, cc = a + 2, d = a + 3;
                if (outward > 0) idxRim.push(a, cc, b, b, cc, d);
                else idxRim.push(a, b, cc, b, d, cc);
            }
        }
        foreBand(0, -1);
        foreBand(CS.length - 1, 1);

        const caseGeo = new THREE.BufferGeometry();
        caseGeo.setAttribute('position', new THREE.Float32BufferAttribute(casePos, 3));
        // THE SHOULDER THINS WHILE ITS BOARD IS PROPPED. The lining is held a board's thickness off the
        // bone line over each shoulder (a flush inside) while the outer face keeps the spine's crown:
        // a wedge up to BOARD_TH thick. Mid-book and shut that crown is right; at a propped groove the
        // wedge stands up and its crown rises above the lip's inner face, through the pages lying on
        // it. So the outer face and rims over a shoulder follow the lining at cloth thickness, blended
        // in by the board's prop and out again as it lies down.
        const shoulderVerts = [[], []];                 // back, front: [vertex, y at rest, y thinned]
        {
            const NV = casePos.length / 3;
            for (let v = 0; v < NV; v++) {
                const sv = caseCoord[v]; if (sv === undefined) continue;
                // Include the groove endpoints: leaving that shared row at
                // full board thickness makes a triangular wedge through the
                // taut pages even though the rest of the shoulder is thin.
                if (sv <= S_BEND0 || sv >= S_BEND1) continue;       // the round, and the groove's way up to it
                const y1 = innerAt(sv) - thickAt(sv), y0 = casePos[v * 3 + 1];
                if (y1 <= y0 + 1e-7) continue;
                const outerFace = v >= OUTER_BASE && v < OUTER_BASE + CM.length * OUT_Z.length, rim = Math.abs(caseNor[v * 3 + 2]) === 1 && Math.abs(y0 - outerAt(sv)) < 1e-8;
                if (!outerFace && !rim) continue;
                const u = (sv - S_GROOVE_B) / (S_GROOVE_F - S_GROOVE_B);
                shoulderVerts[u < 0.5 ? 0 : 1].push([v, y0, y1]);
            }
        }
        let _shW = [-1, -1];
        function thinShoulders() {
            const wB = smooth01((caseState.beta - 0.005) / 0.04), wF = smooth01((caseState.alpha - 0.005) / 0.04);
            if (wB === _shW[0] && wF === _shW[1]) return;
            const pos = caseGeo.attributes.position;
            for (const [side, w] of [[0, wB], [1, wF]]) for (const [v, y0, y1] of shoulderVerts[side]) pos.setY(v, y0 + (y1 - y0) * w);
            pos.needsUpdate = true; _shW = [wB, wF];
        }
        caseGeo.setAttribute('normal', new THREE.Float32BufferAttribute(caseNor, 3));
        caseGeo.setAttribute('uv', new THREE.Float32BufferAttribute(caseUv, 2));
        caseGeo.setAttribute('cloth', new THREE.Float32BufferAttribute(caseCloth, 2));
        caseGeo.setAttribute('tangent', new THREE.Float32BufferAttribute(caseTan, 4));
        const plain = new Float32Array(casePos.length / 3).fill(1); for (const v of idxOuter) plain[v] = 0; for (let v = RIMS; v < plain.length; v++) plain[v] = 2;
        caseGeo.setAttribute('plain', new THREE.BufferAttribute(plain, 1));                 // 0 where the cover's picture lies, 1 on bare cloth, 2 at a board's very edge
        caseGeo.setIndex([...idxOuter, ...idxRim, ...idxInner, ...idxInlay]);
        if (trimMat === clothMat) caseGeo.addGroup(0, idxOuter.length + idxRim.length, 0); else { caseGeo.addGroup(0, idxOuter.length, 0); caseGeo.addGroup(idxOuter.length, idxRim.length, 2); }
        caseGeo.addGroup(idxOuter.length + idxRim.length, idxInner.length, 1);
        caseGeo.addGroup(idxOuter.length + idxRim.length + idxInner.length, idxInlay.length, 3);
        skinByCoord(caseGeo, caseCoord, caseBoneS);

        const caseMesh = bindSkinned(caseGeo, [clothMat, innerMat, trimMat, inlayMat],
                                     caseBones, caseFrame);
        if (clothMat.userData.book) { caseMesh.userData.book = clothMat.userData.book; clothMat.userData.book.span?.set(S_END, HALF_H, S_BEND0, S_GROOVE_B); }
        caseMesh.name = 'case';
        // =====================================================================
        // THE SHEETS
        // =====================================================================
        // Worked out in pageFrame, in the plane across the spine: x towards the
        // back board's fore-edge, y up, the resting pile on the right. Paper
        // does not stretch, so a sheet is its fold and a heading at every arc
        // length s from the fold. Whatever poses it (a pile, a taut wrap over a
        // propped board, a page in the air), it ends as ONE ROW OF SAMPLES:
        // x, y, heading and light at each of its mesh columns. The shader reads
        // the row, tests read the same row: nothing is approximated twice.
        const PAGE_R = HALF_T - BOARD_TH;
        const CLEAR = Math.min(0.0016, 0.3 * PAGE_R);   // air under the pastedown
        const TH_FRAC = 0.32;       // half a sheet as a share of its slot
        const BLOCK_H = (PAGE_R - CLEAR) / (1 + 2 * TH_FRAC / N_LEAF);     // half the paper block
        const PITCH = (BLOCK_H * 2) / N_LEAF, LEAF_TH = PITCH * TH_FRAC;   // a sheet's slot; HALF its thickness
        // The shut block's outermost sheet, its fold at the groove one lip past
        // the joint, ends one square short of the boards' edge.
        const LEAF_W = BOARD_LEN - SQUARE + LIP, LEAF_H = HALF_H * 2 - 2 * SQUARE_HT;
        const R_CREASE = Math.max(LEAF_TH * 3, 0.0004);                    // the fold's own tight curl
        const R_BEND = Math.min(0.012, 0.3 * BLOCK_H + 0.002);             // how tightly a sheet bends elsewhere
        const R_REACH = 0.5 * LEAF_W;                                      // the widest curl it makes to reach its plane
        const HANG_MIN = 3 * R_BEND;                                       // higher above its plane than this it drops, lower it dips
        const FOLD_UP = Math.max(0.00015, 2 * LEAF_TH);                    // the folds' clearance over the cloth (the mull lives in it)
        const MULL_OVER = 0.00006, SHEET_LIFT = 4 * MULL_OVER;             // the mull over the case's face; the first sheet over the mull

        const pageFrame = frame(body, EX(), EZ(), EY().negate(),
            new THREE.Vector3(-(JOINT_X + GUTTER_IN), 0, -(HALF_T - BOARD_TH)));

        // The columns. FINE: a sheet someone looks at closely (the open pages,
        // a page in the air, what lies right under them): dense where paper
        // bends at the fold. BENT: a sheet deeper in a pile wrapped over a
        // propped board, a third of those. COARSE: one inside a flat pile.
        const DENSE = 160, DENSE_LEN = Math.min(0.040, 0.5 * LEAF_W), DS = DENSE_LEN / DENSE;
        const FINE = [], COARSE = [], THIRD = 3;
        for (let m = 0; m <= DENSE; m++) FINE.push(m * DS);
        for (let i = 1; i <= 24; i++) { const s = LEAF_W * (i / 24) ** 2; if (s > DENSE_LEN + 0.002) FINE.push(s); }
        for (let i = 0; i <= 26; i++) COARSE.push(LEAF_W * (i / 26) ** 2.2);
        const BENT = FINE.filter((_, m) => m > DENSE || m % THIRD === 0);
        const RIM = Math.min(0.0008, 0.01 * LEAF_W); for (const c of [FINE, BENT, COARSE]) c.splice(c.length - 1, 0, LEAF_W - RIM);      // (the fore-edge's own last strip)

        // ---- one sheet's shape ------------------------------------------------
        // P: the last solved path: a fold (x, y), a heading phi0 leaving it, a
        // straight lead, a curl of radius r to the plane's heading rad, straight on
        const P = { x: 0, y: 0, phi0: 0, lead: 0, r: 1, rad: 0, dl: 0 };
        const shape = (n) => ({ x: new Float64Array(n), y: new Float64Array(n), h: new Float64Array(n) });
        /** The path `q` sampled at the columns. */
        function samplePath(q, cols, S) {
            const r = Math.max(1e-4, q.r), lead = q.lead;
            let d = q.rad - q.phi0; d = Math.atan2(Math.sin(d), Math.cos(d));      // the short way round
            const sg = Math.sign(d) || 1, ad = Math.abs(d), len = r * ad;
            const c0 = Math.cos(q.phi0), s0 = Math.sin(q.phi0), cr = Math.cos(q.rad), sr = Math.sin(q.rad);
            const cx = q.x + lead * c0 - sg * r * s0, cy = q.y + lead * s0 + sg * r * c0, ex = cx + sg * r * sr, ey = cy - sg * r * cr;
            for (let c = 0; c < cols.length; c++) {
                const s = cols[c];
                if (s <= lead) { S.x[c] = q.x + s * c0; S.y[c] = q.y + s * s0; S.h[c] = q.phi0; }
                else if (s < lead + len) { const ph = q.phi0 + sg * (s - lead) / r; S.x[c] = cx + sg * r * Math.sin(ph); S.y[c] = cy - sg * r * Math.cos(ph); S.h[c] = ph; }
                else { const t = s - lead - len; S.x[c] = ex + t * cr; S.y[c] = ey + t * sr; S.h[c] = q.phi0 + d; }
            }
        }
        /** A polyline [[x, y], ...] from the fold, sampled at the columns by its own length; straight on past its end. */
        function sampleChain(chain, cols, S) {
            const n = cols.length; let v = 1, acc = 0, seg = 0;
            const len = (i) => Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1]);
            seg = len(1);
            for (let c = 0; c < n; c++) {
                while (v < chain.length - 1 && cols[c] > acc + seg) { acc += seg; v++; seg = len(v); }
                const a = chain[v - 1], b = chain[v], f = seg > 1e-12 ? (cols[c] - acc) / seg : 0;
                S.x[c] = a[0] + (b[0] - a[0]) * f; S.y[c] = a[1] + (b[1] - a[1]) * f;
            }
            for (let c = 0, was = 0; c < n; c++) {
                const a = Math.max(0, c - 1), b = Math.min(n - 1, c + 1); let h = Math.atan2(S.y[b] - S.y[a], S.x[b] - S.x[a]);
                if (c) h = was + (h - was - Math.round((h - was) / TAU) * TAU); S.h[c] = was = h;
            }
        }
        // BETWEEN TWO PLACES. A sheet that is neither on one pile nor on the other takes, at every arc length, a heading between the
        // two it would have lying there: A in the resting pile, B in the turned one. Each part of it leaves the fold between the pile's
        // top sheets and so cannot pass through either; at weight 0 and 1 it IS the lying sheet, so nothing jumps when it lands. Sheets
        // in the air together keep their order as long as a sheet further on has the greater weight everywhere (flightWeight does).
        function between(A, B, cols, weight, C) {
            const n = cols.length, ds = cols; let a0 = 0, b0 = 0, turn = 0;
            { const d = B.h[n - 1] - A.h[n - 1]; turn = -Math.floor(d / TAU) * TAU; }          // over the top, never down through the desk
            C.x[0] = A.x[0] + (B.x[0] - A.x[0]) * weight(0); C.y[0] = A.y[0] + (B.y[0] - A.y[0]) * weight(0); C.h[0] = A.h[0] + (B.h[0] + turn - A.h[0]) * weight(0);
            for (let c = 1; c < n; c++) {
                const ax = A.x[c] - A.x[c - 1], ay = A.y[c] - A.y[c - 1], bx = B.x[c] - B.x[c - 1], by = B.y[c] - B.y[c - 1];
                const ha = near(Math.atan2(ay, ax), (A.h[c] + A.h[c - 1]) / 2), hb = near(Math.atan2(by, bx), (B.h[c] + B.h[c - 1]) / 2) + turn;
                const w = weight((ds[c] + ds[c - 1]) / (2 * LEAF_W)), h = ha + (hb - ha) * w, la = Math.hypot(ax, ay), l = la + (Math.hypot(bx, by) - la) * w;
                C.x[c] = C.x[c - 1] + l * Math.cos(h); C.y[c] = C.y[c - 1] + l * Math.sin(h);
                const wc = weight(ds[c] / LEAF_W); C.h[c] = A.h[c] + (B.h[c] + turn - A.h[c]) * wc;
            }
        }
        const near = (h, to) => h - Math.round((h - to) / TAU) * TAU;
        // A PAGE IN THE AIR, by phase p. It peels: the outer edge lifts first while the paper at the fold still lies; it wavers as it
        // passes the top; then the part at the fold lies down first and the outer edge follows. w stays within 0..1, and grows with p
        // at every point of the sheet: that is what keeps it, and a bundle of them, from cutting through anything.
        function flightWeight(p) {
            const W = p * p * (3 - 2 * p), room = W * (1 - W), lead = Math.sin(Math.PI / 2 * Math.cos(Math.PI * p)), sway = 0.32 * Math.sin(Math.PI * p);
            return (u) => W + 0.94 * room * (-lead * Math.cos(Math.PI * u) + sway * Math.cos(TAU * u));
        }

        // ---- the rows ---------------------------------------------------------
        const MARKS = [0.026, 0.039, 0.055, 0.074, 0.096, 0.15, 0.4, 0.97].map((u) => u * LEAF_W);  // where along two sheets one looks how far apart they are
        /** Rows of samples for sheets over the same columns, as a texture: texel (column, row) = x, y, heading, light (recto and
         *  verso packed). The texel after the last column holds the leaf's number, how many slots high its cut edges are (less than 0:
         *  it goes over by itself), and the way to the fold after it (`neighbours`). */
        function sheetSet(cols, capacity, name, dense = 0, step = 1) {      // (dense, step: the light in the gutter skips over close columns)
            const n = cols.length, w = n + 1, data = new Float32Array(w * capacity * 4);
            const tex = new THREE.DataTexture(data, w, capacity, THREE.RGBAFormat, THREE.FloatType);
            // vertex data, not a picture: Video's renderer keeps full Float32 for this label
            tex.name = 'eidoverse/data/book-' + name;
            tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
            const marks = MARKS.map((s) => { let c = 1; while (c < n - 1 && cols[c] < s) c++; return c; });
            return { cols, n, w, capacity, data, tex, dense, step, marks, used: 0, A: shape(n), B: shape(n), C: shape(n) };
        }
        // four sets: the open pages and what is in the air next to them; the sheets right under them in a wrapped pile; the rest of that pile;
        // the flat piles
        const open = sheetSet(FINE, 8, 'open', DENSE, 8), fine = sheetSet(FINE, 8, 'fine', DENSE, 8), bent = sheetSet(BENT, N_LEAF, 'bent', Math.floor(DENSE / THIRD), 3), coarse = sheetSet(COARSE, N_LEAF, 'coarse'), sets = [open, fine, bent, coarse];
        const LIT = 1023 + 0.998;                         // light 1 on both faces, packed
        const drawnIn = new Array(N_LEAF).fill(null), drawnRow = new Int32Array(N_LEAF).fill(-1);   // where each leaf's samples are
        function writeRow(set, S, leaf) {
            const row = set.used++, d = set.data; let o = row * set.w * 4;
            for (let c = 0; c < set.n; c++, o += 4) { d[o] = S.x[c]; d[o + 1] = S.y[c]; d[o + 2] = S.h[c]; d[o + 3] = LIT; }
            d[o] = leaf; d[o + 1] = 1; drawnIn[leaf] = set; drawnRow[leaf] = row;
            return row;
        }
        /** How far sheet i is from sheet j at the m-th mark. */
        function apart(i, j, m) {
            const set = drawnIn[i], o = (drawnRow[i] * set.w + set.marks[m]) * 4, x = set.data[o], y = set.data[o + 1], to = drawnIn[j], d = to.data, o0 = drawnRow[j] * to.w * 4, c = to.marks[m]; let best = Infinity;
            for (let q = Math.max(1, c - 2); q <= Math.min(to.n - 1, c + 3); q++) {
                const p = o0 + q * 4, ax = d[p - 4], ay = d[p - 3], bx = d[p] - ax, by = d[p + 1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1)));
                best = Math.min(best, Math.hypot(x - ax - bx * t, y - ay - by * t));
            }
            return best;
        }
        const endOf = (i) => (drawnRow[i] * drawnIn[i].w + drawnIn[i].n) * 4;
        /** What a sheet's row can only say once its neighbours have theirs. The folds lie further apart than paper is thick, so each face ends in
         *  a foot, a little over half way to the next fold: without it one looks down between two pages, all along the gutter, at the light cloth
         *  under them. And a sheet that goes over in a clump with the one before it (`clings`) stands up to a few slots away from it, as their
         *  folds do: the cut edges of both reach across. */
        function neighbours(i, clings, alone) {
            const a = Math.max(0, i - 1), b = Math.min(N_LEAF - 1, i + 1), A = drawnIn[a].data, B = drawnIn[b].data, oa = drawnRow[a] * drawnIn[a].w * 4, ob = drawnRow[b] * drawnIn[b].w * 4, d = drawnIn[i].data, e = endOf(i), k = 0.6 / Math.max(1, b - a);
            d[e + 2] = (B[ob] - A[oa]) * k; d[e + 3] = (B[ob + 1] - A[oa + 1]) * k;
            if (alone) d[e + 1] = -1;
            if (!clings) return; let high = 1;
            for (let m = 0; m < MARKS.length; m++) high = Math.max(high, 1.1 * apart(i, i - 1, m) / (2 * wallAt(MARKS[m])));
            for (const q of [i - 1, i]) { const D = drawnIn[q].data, o = endOf(q) + 1; D[o] = Math.max(D[o], high); }
        }
        /** The cut edges of a sheet in a pile reach up to those of the sheet on it: by the fold sheets part a little, and one would see into the block. */
        function shut(i, on) {
            let high = 1; for (let m = 0; m < MARKS.length; m++) high = Math.max(high, 1.1 * apart(i, on, m) / wallAt(MARKS[m]) - 1);
            const D = drawnIn[i].data, o = endOf(i) + 1; if (high > D[o]) D[o] = high;
        }

        // ---- the surfaces -----------------------------------------------------
        // A sheet is two faces and three walls (head, tail, fore-edge). The faces keep a sheet's own thickness; the walls are as high as
        // its slot, so the block's sides are closed: gaps a tenth of a millimetre wide are what made them shimmer from a distance. The
        // slots widen towards the fore-edge by the pile's fan, and overlap by a third: neighbours are not quite the same polyline.
        const FAN = 1.2;                                  // degrees a whole open pile spreads by
        const hAt = (x) => LEAF_TH + (PITCH * 0.48 - LEAF_TH) * (x / LEAF_W) ** 2;
        // At the fold they lie further apart than in the block: the spine is an arc, longer than the block is thick.
        const FOLD_SLOT = (S_GROOVE_F - S_GROOVE_B) * Math.min(1, 1.6 * BLOCK_H * 2 / (S_GROOVE_F - S_GROOVE_B)) / N_LEAF;
        const wallAt = (x) => PITCH * 0.68 + Math.max(0, FOLD_SLOT - 0.68 * PITCH) * (1 - smooth01(x / (1.5 * R_BEND))) + x * FAN * Math.PI / 180 / (2 * Math.max(1, N_LEAF - 1));
        const BOUND = new THREE.Sphere(new THREE.Vector3(), 1.8 * Math.max(BOARD_LEN, HALF_H * 2) + 2 * HALF_T);
        function surface(cols, build, instanced) {
            const pos = [], nor = [], uv = [], col = [], idx = [], groups = [];
            build((x, y, z, nx, ny, nz, u, v, c) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); col.push(c); return pos.length / 3 - 1; }, idx, groups, cols);
            const g = instanced ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('col', new THREE.Float32BufferAttribute(col, 1));
            g.setIndex(idx); for (const [s, c, m] of groups) g.addGroup(s, c, m);
            g.boundingSphere = BOUND.clone();
            return g;
        }
        const Z0 = -LEAF_H / 2, Z1 = LEAF_H / 2;          // -z is the book's head
        // recto = the right half of its spread; the verso mirrors, so it reads correctly once turned
        const facesOf = (put, idx, groups, cols) => {
            for (const sg of [1, -1]) {
                const from = idx.length; let a = put(-1, 0, Z0, 0, sg, 0, 0.5, 1, 0), b = put(-1, 0, Z1, 0, sg, 0, 0.5, 0, 0);      // (x < 0: the foot, set by the shader)
                cols.forEach((s, c) => {
                    const u = 0.5 + sg * 0.5 * s / LEAF_W, p = put(s, sg * hAt(s), Z0, 0, sg, 0, u, 1, c), q = put(s, sg * hAt(s), Z1, 0, sg, 0, u, 0, c);
                    if (sg > 0) idx.push(a, b, p, b, q, p); else idx.push(a, p, b, b, p, q); a = p; b = q;
                });
                groups.push([from, idx.length - from, sg > 0 ? 0 : 1]);
            }
        };
        // uv: along the edge, and 0..1 across the slot
        const wallsOf = (put, idx, groups, cols) => {
            for (const [z, nz] of [[Z0, -1], [Z1, 1]]) {
                let a = -1, b = -1;
                cols.forEach((s, c) => { const p = put(s, wallAt(s), z, 0, 0, nz, s / LEAF_W, 1, c), q = put(s, -wallAt(s), z, 0, 0, nz, s / LEAF_W, 0, c); if (c) { if (nz > 0) idx.push(a, b, p, b, q, p); else idx.push(a, p, b, b, p, q); } a = p; b = q; });
            }
            // the fore-edge, and a lid above and below it shaded like it, just inside the sheet's own faces: leaves end a few hundredths of a
            // millimetre apart, and through the steps one would look into the block
            const s = LEAF_W, c = cols.length - 1, rim = (v, y, col) => [put(cols[col], y, Z0, 1, 0, 0, 0, v, col), put(cols[col], y, Z1, 1, 0, 0, 1, v, col)], h = wallAt(s), lid = 0.9 * hAt(s);
            const [p, r] = rim(1, h, c), [q, t] = rim(0, -h, c), [a1, b1] = rim(0.8, lid, c), [a2, b2] = rim(0.8, lid, c - 1), [e1, f1] = rim(0.2, -lid, c), [e2, f2] = rim(0.2, -lid, c - 1);
            idx.push(p, r, q, q, r, t, a2, b2, a1, a1, b2, b1, e1, f1, e2, e2, f1, f2);
        };

        // ---- the materials ----------------------------------------------------
        const T = tsl;
        // Cache keys are unique per rig: these materials close over THIS book's textures and uniforms, and a key shared by two books
        // lets the backend draw one with the other's bindings.
        /** Position, normal and light of a sheet from its row. Everything read from the texture is read in the vertex stage. */
        const sheetNodes = (key, row) => kindOf('sheet-' + key, () => {
            const grid = ownValue(T, 'grid', 'vec3'), at = (c) => ownTexture(T, 'rows', T.vec2(c.add(0.5).div(grid.x), row().add(0.5).div(grid.y)));
            const smp = at(T.attribute('col', 'float')).toVar(), end = at(grid.z), leaf = T.varying(end.x), turn = T.varying(smp.z);
            const light = T.varying(T.select(T.normalGeometry.y.greaterThan(0), T.floor(smp.w).div(1023), T.fract(smp.w).div(0.998)));
            const positionNode = T.Fn(() => { const p = T.positionGeometry, up = T.normalGeometry.y, off = p.y.mul(T.select(up.abs().greaterThan(0.5), 1, end.y.abs())).toVar(), c = T.cos(smp.z).toVar(), s = T.sin(smp.z).toVar(); return T.vec3(T.select(p.x.lessThan(0), smp.xy.sub(end.zw.mul(up)), T.vec2(smp.x.sub(off.mul(s)), smp.y.add(off.mul(c)))), p.z); })();
            const normalNode = T.Fn(() => { const n = T.varying(T.normalGeometry), c = T.cos(turn).toVar(), s = T.sin(turn).toVar(); return T.transformNormalToView(T.vec3(n.x.mul(c).sub(n.y.mul(s)), n.x.mul(s).add(n.y.mul(c)), n.z)); })();
            // The edge of a sheet by itself is a tenth of a millimetre, and light comes through it: shaded as an edge it was a dashed dark line. It is as bright
            // as the face beside it that one sees.
            const thinNormal = T.Fn(() => { const f = T.transformNormalToView(T.vec3(T.sin(turn).negate(), T.cos(turn), 0)).toVar(); return T.mix(normalNode, f.mul(T.sign(f.dot(T.positionViewDirection))), T.varying(T.step(end.y, 0))); })();
            return { positionNode, normalNode, thinNormal, light, leaf };
        });
        const piled = () => sheetNodes('piled', () => T.attribute('row', 'float')), single = () => sheetNodes('single', () => ownValue(T, 'row', 'float'));
        const ownOf = (set) => ({ rows: set.tex, grid: new THREE.Vector3(set.w, set.capacity, set.n), row: 0, edge: edgeMat.map ?? WHITE, tint: edgeMat.color, leaves: N_LEAF });
        const sheetMaterial = (base, nodes) => {
            const m = new THREE.MeshStandardNodeMaterial();
            m.roughness = base?.roughness ?? 0.9; m.side = THREE.FrontSide;
            if (base?.color) m.color.copy(base.color);
            m.positionNode = nodes.positionNode; m.normalNode = nodes.normalNode;
            return m;
        };
        // bare paper is a picture too, sampled like the pages': a page gets its picture without a new program
        const WHITE = kindOf('white', () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); return Object.assign(t, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); });
        // The cut edges of the paper: the edge picture lies over the WHOLE block, a leaf shows its own strip of it, and up close a hair
        // of shadow parts it from its neighbours; from a distance, where many leaves share a pixel, that line fades out.
        function edgeMaterial(whole = false) {
            const m = whole ? new THREE.MeshStandardNodeMaterial() : sheetMaterial(edgeMat, piled()), upright = !!spec.edgesUpright;
            if (whole) m.roughness = edgeMat.roughness; else m.normalNode = piled().thinNormal;
            m.side = THREE.DoubleSide;                     // through a pinhole between two sheets one sees the far side: paper too
            m.colorNode = kindOf(`edge-${upright}-${whole}`, () => {
                const q = T.uv(), leaves = ownValue(T, 'leaves', 'float'), run = whole ? q.y.mul(leaves).toVar() : piled().leaf.add(0.5).floor().add(q.y.clamp(0, 0.9999)).toVar(), slot = run.floor(), v = whole ? run.fract() : q.y;
                const across = T.fwidth(whole ? run : q.y), close = T.float(1).sub(T.smoothstep(0.18, 0.62, across));
                const line = T.smoothstep(0.30, 0.48, v.sub(0.5).abs()).mul(close).mul(0.42), over = run.div(leaves);
                // from further off than one sees single leaves: a book is sewn of gatherings of sixteen, each cut and pressed a little differently, and within
                // them some lie closer than others. Every layer goes where it would get finer than the picture.
                const layer = (n, deep) => {
                    const at = slot.add(0.5).div(n), own = T.fract(T.sin(at.floor().add(n).mul(12.9898)).mul(43758.5453)), wave = T.sin(q.x.mul(2 + n / 4).add(own.mul(6.28))).mul(0.3).add(0.7);
                    return own.sub(0.5).mul(deep).mul(wave).mul(T.float(1).sub(T.smoothstep(0.5, 1.6, across.div(n))));
                };
                const px = across.div(16), seam = T.smoothstep(T.float(0.5).sub(T.max(px, 0.05)), 0.5, run.div(16).fract().sub(0.5).abs()).mul(T.float(1).sub(T.smoothstep(0.12, 0.5, px))).mul(0.13);
                const tone = layer(1, 0.10).add(layer(5, 0.07)).add(layer(16, 0.09)).sub(seam);
                return ownTexture(T, 'edge', upright ? T.vec2(over, q.x) : T.vec2(q.x, over)).mul(T.vec4(ownValue(T, 'tint', 'color'), 1)).mul(T.float(1).add(tone).sub(line));
            });
            return m;
        }
        function paperMaterial(nodes) { const m = sheetMaterial(spreadMat, nodes); m.map = WHITE; m.aoNode = nodes.light; return m; }
        const noRay = () => {};                           // posed on the GPU: the bind pose would lie to a ray
        const sheetMesh = (geo, mat, name, book = null) => {
            const m = new THREE.Mesh(geo, mat); m.name = name; m.raycast = noRay; m.userData.noSupportCheck = true; if (book) m.userData.book = book;
            pageFrame.add(m); return m;
        };
        /** All sheets of a set that nobody reads: plain paper and their edges, one draw each. */
        function sheetDraws(set, name) {
            const out = {};
            for (const [what, build] of [['faces', facesOf], ['walls', wallsOf]]) {
                const g = surface(set.cols, build, true); g.clearGroups();
                const rows = new THREE.InstancedBufferAttribute(new Float32Array(set.capacity), 1); rows.setUsage(THREE.DynamicDrawUsage); g.setAttribute('row', rows); g.instanceCount = 0;
                const m = what === 'faces' ? paperMaterial(piled()) : edgeMaterial(), mesh = sheetMesh(g, m, `book_${name}_${what}`, ownOf(set));
                if (what === 'faces') onPageFace(m, null); else mesh.renderOrder = -1;     // the walls first: they hide what lies inside
                out[what] = { mesh, mat: m, rows, n: 0 };
            }
            return out;
        }
        const draws = sets.map((set) => sheetDraws(set, set.tex.name.split('-').pop()));
        const show = (d, row) => { d.rows.array[d.n++] = row; };
        // THE OPEN PAGES: four textured sheets, each two faces, drawn only while that face can be seen. Their picture is never missing
        // (WHITE stands in for bare paper), so a material's shape, and with it its compiled program, never changes.
        const oneFace = (want) => surface(FINE, (put, idx, groups, cols) => { const all = [], g = []; facesOf(put, all, g, cols); const [s, n] = g[want]; for (let q = s; q < s + n; q++) idx.push(all[q]); }, false);
        const rectoGeo = oneFace(0), versoGeo = oneFace(1), pages = [];
        for (let w = 0; w < 4; w++) {
            const recto = paperMaterial(single()), verso = paperMaterial(single()), book = ownOf(open);
            const faces = [sheetMesh(rectoGeo, recto, `book_recto_${w}`, book), sheetMesh(versoGeo, verso, `book_verso_${w}`, book)]; for (const f of faces) f.visible = false;
            pages.push({ faces, set row(r) { book.row = r; }, recto, verso, leaf: -1, art: [undefined, undefined] });
        }


        // =====================================================================
        // THE BLOCK'S SPINE
        // =====================================================================
        // The posed cloth from the back joint to the front joint, in pageFrame, with a normal per bone into the block.
        const clothPts = [], clothNrm = [], _cp = new THREE.Vector3();
        function refreshCloth() {
            pageFrame.updateMatrixWorld(true);
            clothPts.length = clothNrm.length = 0;
            for (let i = B_BACK; i <= B_FRONT; i++) { pageFrame.worldToLocal(caseBones[i].getWorldPosition(_cp)); clothPts.push(_cp.x, _cp.y); }
            const n = clothPts.length / 2;
            for (let j = 0; j < n; j++) {
                const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1), dx = clothPts[b * 2] - clothPts[a * 2], dy = clothPts[b * 2 + 1] - clothPts[a * 2 + 1], L = Math.hypot(dx, dy) || 1;
                clothNrm.push(dy / L, -dx / L);
            }
        }
        // The case's two faces at a cross-section sample, read off the SKINNED mesh: an offset from the bones misses it by up to half
        // a millimetre where the chain bends, which is where sheets lie on it. Cached per pose: the fold line asks 1,600 times.
        const _fv = new THREE.Vector3();
        const faceCache = (first, stride, mid) => {
            const seen = new Int32Array(CS.length).fill(-1), xy = new Float32Array(CS.length * 2);
            return (i, out) => {
                if (seen[i] !== faceStamp) {
                    caseMesh.getVertexPosition(first + AT[i] * stride + mid, _fv); caseMesh.localToWorld(_fv); pageFrame.worldToLocal(_fv);
                    xy[i * 2] = _fv.x; xy[i * 2 + 1] = _fv.y; seen[i] = faceStamp;
                }
                out.x = xy[i * 2]; out.y = xy[i * 2 + 1]; return out;
            };
        };
        let faceStamp = 0;
        const facePt = faceCache(INNER_BASE, IN_Z.length, 3), outerPt = faceCache(OUTER_BASE, OUT_Z.length, OUT_MID);
        function refreshSkin() {
            caseMesh.updateMatrixWorld(true);              // SkinnedMesh's override keeps bindMatrixInverse current
            caseMesh.skeleton.update();                    // this pose's bones, not the last frame's
            faceStamp++;
        }
        /** The cloth's inner face at arc length s, `off` into the block; the normal is blended between bones. */
        const _sp = { x: 0, y: 0, ang: 0 };
        function caseInnerAt(s, off) {
            s = Math.min(S_BEND1, Math.max(S_BEND0, s));
            let j = B_BACK; while (j < B_FRONT - 1 && caseBoneS[j + 1] < s) j++;
            const s0 = caseBoneS[j], t = Math.min(1, Math.max(0, (s - s0) / Math.max(1e-9, caseBoneS[j + 1] - s0))), a = (j - B_BACK) * 2, b = a + 2;
            let nx = clothNrm[a] + (clothNrm[b] - clothNrm[a]) * t, ny = clothNrm[a + 1] + (clothNrm[b + 1] - clothNrm[a + 1]) * t;
            const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
            _sp.x = clothPts[a] + (clothPts[b] - clothPts[a]) * t + nx * off; _sp.y = clothPts[a + 1] + (clothPts[b + 1] - clothPts[a + 1]) * t + ny * off; _sp.ang = Math.atan2(ny, nx);
            return _sp;
        }
        // THE FOLD LINE. u runs 0..1 from the back groove to the front one; leaf N-1 folds at the back, leaf 0 at the front. The folds
        // occupy the paper, not the board-thick round: a thin block uses the round's middle only.
        const FOLD_SPAN = Math.min(1, 1.6 * BLOCK_H * 2 / (S_GROOVE_F - S_GROOVE_B));
        const foldS = (u) => S_GROOVE_B + (S_GROOVE_F - S_GROOVE_B) * (0.5 + (Math.min(1, Math.max(0, u)) - 0.5) * FOLD_SPAN);
        const spineAt = (u) => { const s = foldS(u); return caseInnerAt(s, innerAt(s) + 0.5 * LEAF_TH + FOLD_UP); };
        // THE HOLLOW BACK. Shut, the block's spine lies in the round of the case. As the case spine tips back and flattens, the block's,
        // glued and stiff, does not: it lifts off and throws up into an arch between its shoulders, the hollow beneath.
        const ARCH_DEG = 126;                             // the open arch; its feet draw in with the chord, so open pages keep their reach
        let thetaD = 1.7;                                 // the shut round's angle, measured at build
        const arch = { w: 0, ax: 0, ay: 0, bx: 0, by: 0, th: 0 };
        function archSet(w) {                             // w: how far the round has straightened
            arch.w = w; if (w <= 0) return;
            const A = spineAt(0), ax = A.x, ay = A.y, B = spineAt(1), bx = B.x, by = B.y;
            const L = (S_GROOVE_F - S_GROOVE_B) * FOLD_SPAN, thA = ARCH_DEG * Math.PI / 180 * FOLD_SPAN, cA = L * Math.sin(thA / 2) / (thA / 2);
            let cx = bx - ax, cy = by - ay; const d = Math.hypot(cx, cy) || 1; cx /= d; cy /= d;
            const mx = (ax + bx) / 2, my = (ay + by) / 2, half = (d + (cA - d) * w) / 2;
            arch.ax = mx - cx * half; arch.ay = my - cy * half; arch.bx = mx + cx * half; arch.by = my + cy * half;
            arch.th = -thetaD + (thA + thetaD) * w;
        }
        const _fd = { x: 0, y: 0 };
        function archAt(u) {                              // the arc through the feet
            const { ax, ay, bx, by, th } = arch; let cx = bx - ax, cy = by - ay; const d = Math.hypot(cx, cy) || 1; cx /= d; cy /= d;
            const nx = cy, ny = -cx, mx = (ax + bx) / 2, my = (ay + by) / 2;
            if (Math.abs(th) < 1e-3) { _fd.x = mx + cx * d * (u - 0.5); _fd.y = my + cy * d * (u - 0.5); return _fd; }
            const R = d / (2 * Math.sin(th / 2)), b = -th / 2 + th * u, run = R * Math.sin(b), out = R * (Math.cos(b) - Math.cos(th / 2));
            _fd.x = mx + cx * run + nx * out; _fd.y = my + cy * run + ny * out; return _fd;
        }
        // In the round the folds ride the skinned lining itself, off the wall by its own direction. The lining dents into the case at
        // each groove; the fold line runs the chord across the dent (folds inside it crossed its walls while a cover swung). In other
        // poses it bulges there, past the chord: then the folds go over the bulge, or it would hide where the pages start.
        const _sm = { x: 0, y: 0 }, _a = { x: 0, y: 0 }, _b = { x: 0, y: 0 }, _oa = { x: 0, y: 0 }, _ob = { x: 0, y: 0 };
        const DENTS = [[I_GROOVE_B + 1, I_GROOVE_B + 5], [I_GROOVE_F0 - 6, I_GROOVE_F0]], bulge = [0, 0]; let bulgeStamp = -1;
        /** For each end, 0 where the lining lies behind the chord across its dent, 1 where it bulges past it. */
        function bulges() {
            if (bulgeStamp === faceStamp) return bulge; bulgeStamp = faceStamp;
            DENTS.forEach(([iA, iB], e) => {
                facePt(iA, _a); facePt(iB, _b); outerPt(iA, _oa); outerPt(iB, _ob);
                let nx = _a.y - _b.y, ny = _b.x - _a.x; const L = Math.hypot(nx, ny) || 1, to = nx * (_a.x - _oa.x + _b.x - _ob.x) + ny * (_a.y - _oa.y + _b.y - _ob.y) < 0 ? -1 / L : 1 / L; nx *= to; ny *= to;
                let most = 0; for (let i = iA + 1; i < iB; i++) { facePt(i, _ob); most = Math.max(most, (_ob.x - _a.x) * nx + (_ob.y - _a.y) * ny); }
                bulge[e] = smooth01(most / 0.0003);
            });
            return bulge;
        }
        /** The point between samples iA and iB of the lining at arc length s, off the wall by the folds' clearance. */
        function overLining(iA, iB, s, out) {
            const t = Math.min(1, Math.max(0, (s - CS[iA].s) / Math.max(1e-9, CS[iB].s - CS[iA].s)));
            facePt(iA, _a); facePt(iB, _b); outerPt(iA, _oa); outerPt(iB, _ob);
            const nx = (_a.x - _oa.x) * (1 - t) + (_b.x - _ob.x) * t, ny = (_a.y - _oa.y) * (1 - t) + (_b.y - _ob.y) * t, k = (FOLD_UP + 0.5 * LEAF_TH) / (Math.hypot(nx, ny) || 1);
            out.x = _a.x + (_b.x - _a.x) * t + nx * k; out.y = _a.y + (_b.y - _a.y) * t + ny * k; return out;
        }
        const _ch = { x: 0, y: 0 };
        function spineMesh(u) {
            const s = foldS(u); let i = I_GROOVE_B + 1; while (i < I_GROOVE_F0 - 1 && CS[i + 1].s < s) i++;
            overLining(i, i + 1, s, _sm); const e = i < DENTS[0][1] ? 0 : i >= DENTS[1][0] ? 1 : -1; if (e < 0) return _sm;
            const w = bulges()[e]; if (w < 1) { overLining(...DENTS[e], s, _ch); _sm.x = _ch.x + (_sm.x - _ch.x) * w; _sm.y = _ch.y + (_sm.y - _ch.y) * w; }
            return _sm;
        }
        const _fo = { x: 0, y: 0 };
        function foldAt(u) {
            const q = spineMesh(u); _fo.x = q.x; _fo.y = q.y;
            if (arch.w > 0) { const a = archAt(u); _fo.x += (a.x - _fo.x) * arch.w; _fo.y += (a.y - _fo.y) * arch.w; }
            return _fo;
        }

        // ---- the mull ---------------------------------------------------------
        // A case-bound block is not glued to its case. Its spine is lined with an open cloth, the mull, whose flanges run over the joints
        // and are pasted to the boards under the endpapers: that cloth is all that ties block and case. One ribbon, posed every move:
        // back joint, lip, foot, the strip behind the folds, foot, lip, front joint.
        const MULL_LIP = 6, MULL_STRIP = 40, MULL_PTS = 2 * (MULL_LIP + 1) + MULL_STRIP + 1;
        const mullGeo = new THREE.BufferGeometry(), _mp = new Float32Array(MULL_PTS * 2), _strip = new Float32Array((MULL_STRIP + 1) * 2);
        {
            const idx = []; for (let q = 0; q < MULL_PTS - 1; q++) { const a = q * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
            for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const at = new THREE.BufferAttribute(new Float32Array(MULL_PTS * 2 * size), size); at.setUsage(THREE.DynamicDrawUsage); mullGeo.setAttribute(name, at); }
            mullGeo.setIndex(idx); mullGeo.boundingSphere = BOUND.clone();
        }
        const mull = sheetMesh(mullGeo, mullMat, 'mull');
        // The headbands: a roll of two-coloured silk over the folds at the head and at the tail, on the paper's end.
        const BAND_R = Math.min(0.0009, 0.15 * SQUARE_HT), BAND_N = 7, bandGeo = new THREE.BufferGeometry(), _spine = new Float32Array((MULL_STRIP + 1) * 4);
        {
            const n = (MULL_STRIP + 1) * BAND_N * 2, idx = [];
            for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const at = new THREE.BufferAttribute(new Float32Array(n * size), size); at.setUsage(THREE.DynamicDrawUsage); bandGeo.setAttribute(name, at); }
            for (let e = 0; e < 2; e++) for (let i = 0; i < MULL_STRIP; i++) for (let q = 0; q < BAND_N - 1; q++) { const a = (e * (MULL_STRIP + 1) + i) * BAND_N + q, b = a + 1, c = a + BAND_N, d = c + 1; if (e) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
            bandGeo.setIndex(idx); bandGeo.boundingSphere = BOUND.clone();
        }
        const [one, two] = (spec.bandColors || ['#efe6cf', '#8a1420']).map((c) => new THREE.Color(c)), bandOwn = { one, two };
        /** Silk, wound side by side; the stripes blur into one tone where a pixel holds several. */
        function bandMaterial() {
            const m = new THREE.MeshStandardNodeMaterial(); m.roughness = 0.62; m.side = THREE.DoubleSide;
            m.colorNode = kindOf('band', () => {
                const run = T.uv().x, w = T.fwidth(run), wave = T.sin(run.mul(TAU)).mul(1.8).clamp(-1, 1).mul(0.5).add(0.5), fade = T.smoothstep(0.25, 0.8, w);
                return T.vec4(T.mix(ownValue(T, 'one', 'color'), ownValue(T, 'two', 'color'), T.mix(wave, T.float(0.5), fade)).mul(T.mix(T.sin(run.mul(TAU * 4)).mul(0.10).add(0.94), T.float(0.94), T.smoothstep(0.06, 0.2, w))), 1);
            });
            return m;
        }
        const bandMat = bandMaterial();
        sheetMesh(bandGeo, bandMat, 'headbands', bandOwn);
        function poseBands() {
            const pos = bandGeo.attributes.position, nor = bandGeo.attributes.normal, uv = bandGeo.attributes.uv; let run = 0;
            for (let i = 0; i <= MULL_STRIP; i++) {
                const x = _spine[i * 4], y = _spine[i * 4 + 1], nx = _spine[i * 4 + 2], ny = _spine[i * 4 + 3]; if (i) run += Math.hypot(x - _spine[i * 4 - 4], y - _spine[i * 4 - 3]);
                for (let e = 0; e < 2; e++) for (let q = 0; q < BAND_N; q++) {
                    const a = -0.35 + (Math.PI + 0.7) * q / (BAND_N - 1), c = Math.cos(a), s = Math.sin(a) * (e ? 1 : -1), k = (e * (MULL_STRIP + 1) + i) * BAND_N + q, in_ = 0.6 * BAND_R + BAND_R * c;
                    pos.setXYZ(k, x + nx * in_, y + ny * in_, (e ? Z1 : Z0) + BAND_R * s); nor.setXYZ(k, nx * c, ny * c, s); uv.setXY(k, run / 0.0013, q / (BAND_N - 1));
                }
            }
            pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true;
        }
        // a flange's anchors: the case's face at the joint and at the groove's end, off it by the mull, on the block's side of the bones
        const _fa = { x: 0, y: 0 }, _fg = { x: 0, y: 0 };
        function flange(iJoint, iGroove, refX, refY) {
            facePt(iJoint, _fa); facePt(iGroove, _fg);
            let nx = -(_fg.y - _fa.y), ny = _fg.x - _fa.x; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
            if (nx * (_fa.x - refX) + ny * (_fa.y - refY) < 0) { nx = -nx; ny = -ny; }
            return [_fa.x + nx * MULL_OVER, _fa.y + ny * MULL_OVER, _fg.x + nx * MULL_OVER, _fg.y + ny * MULL_OVER];
        }
        function poseMull(uOpen) {                        // uOpen: where the book is open, along the fold line
            const back = FOLD_UP + 0.5 * LEAF_TH - MULL_OVER, end = Math.min(back, 1.2 * LEAF_TH), e = 0.004;
            for (let i = 0; i <= MULL_STRIP; i++) {
                const u = i / MULL_STRIP, f = foldAt(u), x = f.x, y = f.y, p = foldAt(Math.min(1, u + e)), x1 = p.x, y1 = p.y, q = foldAt(Math.max(0, u - e));
                let nx = y1 - q.y, ny = -(x1 - q.x); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
                _spine[i * 4] = x; _spine[i * 4 + 1] = y; _spine[i * 4 + 2] = nx; _spine[i * 4 + 3] = ny;
                // it lies close under the folds at its ends and where the book is open, where it can be seen between two sheets
                const bk = end + (back - end) * Math.min(smooth01(Math.min(u, 1 - u) / 0.05), smooth01(Math.abs(u - uOpen) / 0.05));
                _strip[i * 2] = x - nx * bk; _strip[i * 2 + 1] = y - ny * bk;
            }
            let n = 0; const put = (x, y) => { _mp[n * 2] = x; _mp[n * 2 + 1] = y; n++; }, two = (a, b, c, t) => (t <= 0.5 ? put(a[0] + (b[0] - a[0]) * t * 2, a[1] + (b[1] - a[1]) * t * 2) : put(b[0] + (c[0] - b[0]) * (t * 2 - 1), b[1] + (c[1] - b[1]) * (t * 2 - 1)));
            const B = flange(I_GROOVE_B, I_GROOVE_B + 1, clothPts[0], clothPts[1]), F = flange(I_GROOVE_F1, I_GROOVE_F0, clothPts[clothPts.length - 2], clothPts[clothPts.length - 1]), last = MULL_STRIP * 2;
            for (let i = 0; i <= MULL_LIP; i++) two([B[0], B[1]], [B[2], B[3]], [_strip[0], _strip[1]], i / MULL_LIP);
            for (let i = 0; i <= MULL_STRIP; i++) put(_strip[i * 2], _strip[i * 2 + 1]);
            for (let i = 0; i <= MULL_LIP; i++) two([_strip[last], _strip[last + 1]], [F[2], F[3]], [F[0], F[1]], i / MULL_LIP);
            const pos = mullGeo.attributes.position, nor = mullGeo.attributes.normal, uv = mullGeo.attributes.uv; let arc = 0;
            for (let q = 0; q < MULL_PTS; q++) {
                const x = _mp[q * 2], y = _mp[q * 2 + 1], a = Math.max(0, q - 1) * 2, b = Math.min(MULL_PTS - 1, q + 1) * 2; let tx = _mp[b] - _mp[a], ty = _mp[b + 1] - _mp[a + 1]; const L = Math.hypot(tx, ty) || 1;
                if (q) arc += Math.hypot(x - _mp[q * 2 - 2], y - _mp[q * 2 - 1]);
                for (let j = 0; j < 2; j++) { pos.setXYZ(q * 2 + j, x, y, j ? Z1 : Z0); nor.setXYZ(q * 2 + j, ty / L, -tx / L, 0); uv.setXY(q * 2 + j, arc / 0.01, j * LEAF_H / 0.01); }
            }
            pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true;
        }

        // =====================================================================
        // THE PILES
        // =====================================================================
        const split = openAt;
        const restingFan = (i) => FAN * (N_LEAF - 1 - i) / Math.max(1, N_LEAF - 1 - split);
        const turnedFan = (i) => PAGE_DEG - FAN * i / Math.max(1, N_LEAF - 1);
        // A board's joint and heading in pageFrame, read off the posed bones.
        const _pj = new THREE.Vector3(), _pt = new THREE.Vector3();
        const boardAng = (joint, end) => { pageFrame.worldToLocal(caseBones[joint].getWorldPosition(_pj)); pageFrame.worldToLocal(caseBones[end].getWorldPosition(_pt)); return Math.atan2(_pt.y - _pj.y, _pt.x - _pj.x); };
        let headGap = 0;                                  // the shut cover's clearance over the block

        // FROM THE FOLD TO THE PILE. Solves P for leaf i: its plane has heading `rad` and normal n off its board into the block, and lies
        // `layer` over the point J on the board. Below its plane a sheet leaves the fold along the spine's normal and curls up to it;
        // a little above, it dips onto it in one arc; well above, it hangs straight down and bends onto it. dlMin: the take-off of the
        // sheet beneath: a sheet may leave a little gentler than that one, by no more than keeps the two a third of a slot apart. P.dl hands
        // the allowance on.
        // The spine's direction is taken over a millimetre and a half either way: it has corners at its shoulders, and round a corner paper fans out.
        const SPINE_E = Math.min(0.0015, 0.12 * BLOCK_H) / ((S_GROOVE_F - S_GROOVE_B) * FOLD_SPAN);
        function place(i, rad, layer, nx, ny, jx, jy, dlMin) {
            const u = (N_LEAF - 0.5 - i) / N_LEAF, e = SPINE_E, f = foldAt(u), px = f.x, py = f.y;
            const p1 = foldAt(Math.min(1, u + e)), x1 = p1.x, y1 = p1.y, p0 = foldAt(Math.max(0, u - e)), spineAng = Math.atan2(-(x1 - p0.x), y1 - p0.y);
            const d = (px - jx) * nx + (py - jy) * ny - layer, up = Math.sign(-Math.sin(rad) * nx + Math.cos(rad) * ny) || 1;
            let phi0 = rad, r = R_CREASE, lead = 0, dlOut = 0;
            if (d > 1e-7) {
                if (d < HANG_MIN) { const dl = Math.acos(Math.max(-1, 1 - d / Math.max(R_BEND, 4 * d))); phi0 = rad - up * dl; r = d / (1 - Math.cos(dl)); }
                else { phi0 = rad - up * Math.PI / 2; r = Math.min(R_BEND, d); lead = d - r; }
            } else if (d < -1e-7) {
                let dl = Math.abs(Math.atan2(Math.sin(rad - spineAng), Math.cos(rad - spineAng)));
                // past 90 degrees the sheet folds over the block's shoulder: between the normal and the strip's tangent, continuously
                if (dl > Math.PI / 2) dl = dl > 0.75 * Math.PI ? dl - Math.PI / 2 : Math.PI - dl;
                dl = Math.min(dl, Math.acos(Math.max(-1, 1 + d / R_BEND)));          // a small rise makes a small angle: paper is stiff
                // on its plane by the time it reaches the board's joint: the board's face stands above the lip before it
                const runJ = (jx - px) * Math.cos(rad) + (jy - py) * Math.sin(rad); if (runJ > 1e-4) dl = Math.max(dl, Math.min(2.4, 2 * Math.atan(-d / runJ)));
                dl = Math.max(dl, dlMin); r = -d / (1 - Math.cos(Math.max(dl, 1e-3)));
                const rCap = Math.min(R_REACH, Math.max(R_BEND, -d * 0.35 + (1 - Math.abs(Math.sin(rad))) * R_REACH));
                // wider than that it leaves steeper: in one curl as wide as may be, and for a higher climb at 45 degrees and straight on for a while. (Each
                // of these begins where the last ends. With a jump between them the block showed slits, a millimetre of light between two sheets.)
                if (r > rCap) { dl = Math.max(dl, Math.min(0.79, Math.acos(Math.max(-1, 1 + d / rCap)))); r = Math.min(rCap, -d / (1 - Math.cos(dl))); lead = Math.max(0, (-d - r * (1 - Math.cos(dl))) / Math.sin(dl)); }
                if (r < R_CREASE) { r = R_CREASE; dl = Math.acos(Math.max(-1, 1 + d / R_CREASE)); }      // no tighter than paper folds: it leaves gentler instead
                dlOut = Math.max(0, dl - 1.2 * PITCH * Math.tan(dl / 2) / -d);
                phi0 = rad + up * dl;
            }
            P.x = px; P.y = py; P.rad = rad; P.phi0 = phi0; P.lead = lead; P.dl = dlOut; P.r = Math.max(R_CREASE, Math.min(0.8 * LEAF_W, r));
        }

        // ---- taut over a propped board ------------------------------------------
        // At the first and the last pages of a thick book one board is propped, and its few sheets ride over the end of the spine. There
        // each is the TAUT STRING from its fold over the mull and over the sheets inside it onto the board: a convex hull does the
        // wrapping. Where a wrap has room, it becomes an S of paper's own bend radius.
        const C0 = LEAF_TH + 0.00002, FREE = 0.06, TOUCH = 2 * LEAF_TH, SPREAD = 0.003, RHO = Math.max(0.0008, Math.min(0.0016, 0.25 * R_BEND));
        function hull(pts) {                              // Andrew's monotone chain, counter-clockwise
            pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
            const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), lo = [], up = [];
            for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
            for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
            lo.pop(); up.pop(); return lo.concat(up);
        }
        function disc(out, x, y, r, id = -1, a0 = 0, sweepBy = TAU) {
            const n = Math.max(Math.abs(sweepBy) < 1 ? 2 : 8, Math.min(160, Math.ceil(Math.abs(sweepBy) * r / 0.00005))), whole = Math.abs(sweepBy) >= TAU - 1e-9;
            for (let q = 0; q <= n; q++) { if (whole && q === n) break; const t = a0 + sweepBy * q / n; out.push([x + r * Math.cos(t), y + r * Math.sin(t), id]); }
        }
        /** The hull's chain from the fold R to the far end E, on the side that arrives along the board. */
        function stringOf(pts, R, E, nbx, nby) {
            const h = hull(pts), n = h.length, nearest = (p) => { let best = Infinity, at = 0; for (let q = 0; q < n; q++) { const d = (h[q][0] - p[0]) ** 2 + (h[q][1] - p[1]) ** 2; if (d < best) { best = d; at = q; } } return [at, best]; };
            let iR = h.indexOf(R), iE = h.indexOf(E), depth = 0;       // depth: how far the fold lies within the hull
            if (iE < 0) { const [q, d] = nearest(E); if (d > 0.0005 ** 2) return null; iE = q; }
            if (iR < 0) { const [q, d] = nearest(R); iR = q; depth = Math.sqrt(d); } const far = depth > 0.0003;      // a fold within the padding: folds lie closer than paper is thick
            const A = [], B = []; for (let q = iR; ; q = (q + 1) % n) { A.push(h[q]); if (q === iE) break; } for (let q = iR; ; q = (q - 1 + n) % n) { B.push(h[q]); if (q === iE) break; }
            const climb = (ch) => { const p = ch[ch.length - 2], q = ch[ch.length - 1]; if (!p) return Infinity; const dx = q[0] - p[0], dy = q[1] - p[1]; return (dx * nbx + dy * nby) / (Math.hypot(dx, dy) || 1); };
            const ccw = climb(A) <= climb(B), chain = ccw ? A : B;
            if (depth > 0 && !far) { const id = chain[0][2]; let j = 0; if (id !== undefined && id >= 0) while (j + 1 < chain.length - 1 && chain[j + 1][2] === id) j++; if (j) chain.splice(0, j); }
            if (far) chain.unshift(R);
            return { chain, ccw, depth };
        }
        function ease(ch, ccw, pads) {                    // the S-bends
            const outN = (dx, dy) => (ccw ? [dy, -dx] : [-dy, dx]), out = [ch[0]]; let v = 1, lastT = 0;
            const arc = (cx, cy, r, x0, y0, x1, y1) => { const a0 = Math.atan2(y0 - cy, x0 - cx); let da = Math.atan2(y1 - cy, x1 - cx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const n = Math.max(2, Math.ceil(Math.abs(da) * r / 0.00005)); for (let q = 1; q < n; q++) { const t = a0 + da * q / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t), -1]); } };
            while (v < ch.length - 1) {
                const id = ch[v][2]; if (id === undefined || id < 0) { out.push(ch[v++]); continue; }
                let w = v, done = false; while (w + 1 < ch.length - 1 && ch[w + 1][2] === id) w++;
                const F = pads[id];
                if (F[2] < 0.5 * RHO && v - 1 >= lastT) {
                    const pi = ch[v - 1], po = ch[w + 1]; let ix = ch[v][0] - pi[0], iy = ch[v][1] - pi[1], ox = po[0] - ch[w][0], oy = po[1] - ch[w][1];
                    const legA = Math.hypot(ix, iy), legB = Math.hypot(ox, oy); ix /= legA || 1; iy /= legA || 1; ox /= legB || 1; oy /= legB || 1;
                    const turn = Math.atan2(ix * oy - iy * ox, ix * ox + iy * oy);
                    if (Math.abs(turn) > 0.09 && Math.abs(turn) < 2.1) {                                  // a hairpin is a fold's wrap, not a shoulder
                        const n1 = outN(ix, iy), n2 = outN(ox, oy); let bx = n1[0] + n2[0], by = n1[1] + n2[1]; const l = Math.hypot(bx, by) || 1; bx /= l; by /= l;
                        for (let rho = RHO; rho >= 0.12 * RHO && !done; rho *= 0.95) {          // (in small steps: the widest that fits must not jump as a page goes over)
                            const cx = F[0] - bx * (rho - F[2]), cy = F[1] - by * (rho - F[2]);           // the apex circle holds the pad
                            const tA = (cx - pi[0]) * ix + (cy - pi[1]) * iy, qx = pi[0] + ix * tA, qy = pi[1] + iy * tA, dA = -((cx - qx) * n1[0] + (cy - qy) * n1[1]); if (dA < 0 || dA > rho) continue;
                            const uA = Math.sqrt(Math.max(0, 4 * rho * rho - (rho + dA) ** 2)), ax = qx - ix * uA, ay = qy - iy * uA, Ax = ax + n1[0] * rho, Ay = ay + n1[1] * rho;
                            const tB = (cx - ch[w][0]) * ox + (cy - ch[w][1]) * oy, q2x = ch[w][0] + ox * tB, q2y = ch[w][1] + oy * tB, dB = -((cx - q2x) * n2[0] + (cy - q2y) * n2[1]); if (dB < 0 || dB > rho) continue;
                            const uB = Math.sqrt(Math.max(0, 4 * rho * rho - (rho + dB) ** 2)), ex = q2x + ox * uB, ey = q2y + oy * uB, Bx = ex + n2[0] * rho, By = ey + n2[1] * rho;
                            const sA = (ax - pi[0]) * ix + (ay - pi[1]) * iy, sB = (po[0] - ex) * ox + (po[1] - ey) * oy; if (sA < 0.00002 || sB < 0.00002 || sA > legA || sB > legB) continue;
                            const m1x = (Ax + cx) / 2, m1y = (Ay + cy) / 2, m2x = (Bx + cx) / 2, m2y = (By + cy) / 2;
                            out.push([ax, ay, -1]); arc(Ax, Ay, rho, ax, ay, m1x, m1y); out.push([m1x, m1y, -1]); arc(cx, cy, rho, m1x, m1y, m2x, m2y); out.push([m2x, m2y, -1]); arc(Bx, By, rho, m2x, m2y, ex, ey); out.push([ex, ey, -1]);
                            lastT = w + 1; done = true;
                        }
                    }
                }
                if (!done) for (let q = v; q <= w; q++) out.push(ch[q]);
                v = w + 1;
            }
            out.push(ch[ch.length - 1]); return out;
        }
        /** A string with its bends, less the points that lie on top of one another. */
        function pathOf({ chain, ccw }, pads) {
            const full = ease(chain, ccw, pads), thin = [full[0]];
            for (let v = 1; v < full.length - 1; v++) { const p = thin[thin.length - 1]; if ((full[v][0] - p[0]) ** 2 + (full[v][1] - p[1]) ** 2 >= 0.00005 ** 2) thin.push(full[v]); }
            thin.push(full[full.length - 1]); return thin;
        }
        /** A way with points where the padding of the next one grows. It is padded at its points, and without these a pile swelled beside the fold
         *  or not by whether a corner happened to lie there. */
        function marked(way) {
            const out = [way[0]]; let s = 0, next = SPREAD / 6;
            for (let v = 1; v < way.length; v++) {
                const p = way[v - 1], q = way[v], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
                for (; next <= SPREAD + 1e-9 && next < s + l; next += SPREAD / 6) if (next > s + 0.00003 && next < s + l - 0.00003) { const f = (next - s) / l; out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
                s += l; out.push(q);
            }
            return out;
        }
        /** Between two ways from a fold to one end: at every share of their lengths, `t` of the way from P to Q. */
        const lengthOf = (ch) => { let l = 0; for (let v = 1; v < ch.length; v++) l += Math.hypot(ch[v][0] - ch[v - 1][0], ch[v][1] - ch[v - 1][1]); return l; };
        const SHARES = Array.from({ length: 160 }, (_, c) => (c / 159) ** 1.5), _m1 = shape(160), _m2 = shape(160);
        function mixed(P, Q, t) {
            const p = lengthOf(P), q = lengthOf(Q); sampleChain(P, SHARES.map((x) => x * p), _m1); sampleChain(Q, SHARES.map((x) => x * q), _m2);
            return SHARES.map((_, c) => [_m1.x[c] + (_m2.x[c] - _m1.x[c]) * t, _m1.y[c] + (_m2.y[c] - _m1.y[c]) * t]);
        }
        /** A pile wrapped taut over a propped board, from the innermost sheet out: their folds `roots`, the bridge under them [[x, y, pad], ...] from the
         *  joint J, the board's direction bd and its inner normal nb, the spine's direction t0 at the first fold. A string is a hull of hundreds of
         *  points, so it is drawn for some sheets, close together at the inside, where each lies in a wider bend than the last, further and further
         *  apart outwards; the others lie between two of those (`onPile`).
         *  {strings: [{n: which sheet, chain: its polyline}], ccw}, or null when one cannot be drawn. */
        function tautPile(roots, bridge, J, bd, [nbx, nby], t0) {
            const pads0 = bridge.map((p) => p.slice()), base = [], strings = []; for (let d = 0; d <= FREE; d += 0.002) pads0.push([J[0] + bd[0] * d, J[1] + bd[1] * d, C0]);
            pads0.forEach((p, j) => disc(base, p[0], p[1], p[2], j));
            const last = roots.length - 1, drawn = new Set([0, last - 3, last - 2, last - 1, last]); for (let q = 1; q < last; q = Math.ceil(q * 1.35)) drawn.add(q);
            let prev = null, prevCcw = true, was = 0;
            for (const a of [...drawn].filter((n) => n >= 0 && n <= last).sort((p, q) => p - q)) {
                const R = [roots[a][0], roots[a][1]], pts = prev ? [] : base.slice(), pads = prev ? [] : pads0.slice(), h = C0 + PITCH * a, L = FREE + 0.001 * a, E = [J[0] + bd[0] * L + nbx * h, J[1] + bd[1] * L + nby * h];
                if (prev) {                               // the last one drawn, padded by the sheets up to this one: paper's thickness each at the fold, a full slot three millimetres on
                    const m = a - was, padAt = (r) => { const t = Math.min(1, r / SPREAD); return m * (TOUCH + (PITCH - TOUCH) * t * t * (3 - 2 * t)); }, r0 = Math.min(m * TOUCH * 0.9, Math.max(0, Math.hypot(R[0] - prev[0][0], R[1] - prev[0][1]) - 0.00001)); let run = 0, was1 = NaN;
                    pads.push([prev[0][0], prev[0][1], r0]); disc(pts, prev[0][0], prev[0][1], r0, pads.length - 1);
                    for (let v = 1; v < prev.length; v++) {
                        const p = prev[v - 1], q = prev[v]; let dx = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const ox = prevCcw ? dy : -dy, oy = prevCcw ? -dx : dx, dp = padAt(run); run += l; const dq = padAt(run);
                        const way = Math.atan2(oy, ox), bend = Math.atan2(Math.sin(way - was1), Math.cos(way - was1)); was1 = way;
                        if (Math.abs(bend) > 0.1) { pads.push([p[0], p[1], dp]); disc(pts, p[0], p[1], dp, pads.length - 1, way - bend, bend); }     // round a corner; elsewhere the two sides' ends are near enough
                        pts.push([p[0] + ox * dp, p[1] + oy * dp], [q[0] + ox * dq, q[1] + oy * dq]);
                    }
                }
                pts.push(R, E);
                const res = stringOf(pts, R, E, nbx, nby); if (!res) return null;
                let way = pathOf(res, pads);
                if (a === 0 && t0) {                      // the first sheet leaves its fold along the spine, on an arc: the less of one the deeper its fold lies in there
                    const sg = res.ccw ? 1 : -1, cx = R[0] - t0[1] * sg * RHO, cy = R[1] + t0[0] * sg * RHO, more = pts.slice(); disc(more, cx, cy, RHO, -1, Math.atan2(R[1] - cy, R[0] - cx), sg * 100 * Math.PI / 180);
                    const arc = stringOf(more, R, E, nbx, nby), less = arc && arc.ccw === res.ccw ? smooth01((arc.depth - 0.00002) / 0.0004) : 1;
                    if (less < 1) way = less > 0 ? mixed(pathOf(arc, pads), way, less) : pathOf(arc, pads);
                }
                if (way.some((p) => !Number.isFinite(p[0] + p[1]))) return null;
                way = marked(way);
                strings.push({ n: a, chain: way }); prev = way; prevCcw = res.ccw; was = a;
            }
            return { strings, ccw: prevCcw };
        }
        /** Two lies of a sheet that hardly differ, mixed: at every length the heading `t` of the way from A's to B's. (C is neither of them.) */
        function blend(A, B, cols, t, C) {
            C.x[0] = A.x[0] + (B.x[0] - A.x[0]) * t; C.y[0] = A.y[0] + (B.y[0] - A.y[0]) * t; C.h[0] = A.h[0] + (near(B.h[0], A.h[0]) - A.h[0]) * t;
            for (let c = 1; c < cols.length; c++) {
                const ax = A.x[c] - A.x[c - 1], ay = A.y[c] - A.y[c - 1], bx = B.x[c] - B.x[c - 1], by = B.y[c] - B.y[c - 1], ha = Math.atan2(ay, ax), h = ha + (near(Math.atan2(by, bx), ha) - ha) * t, la = Math.hypot(ax, ay), l = la + (Math.hypot(bx, by) - la) * t;
                C.x[c] = C.x[c - 1] + l * Math.cos(h); C.y[c] = C.y[c - 1] + l * Math.sin(h); C.h[c] = A.h[c] + (near(B.h[c], A.h[c]) - A.h[c]) * t;
            }
        }
        const laid = (s, cols) => { if (s.cols !== cols) { s.cols = cols; s.S = shape(cols.length); sampleChain(s.chain, cols, s.S); } return s.S; };
        /** The `n`-th sheet of a wrapped pile. */
        function onPile({ strings }, n, cols, S) {
            let q = 0; while (q < strings.length - 1 && strings[q].n < n) q++;
            const hi = strings[q], lo = strings[q - 1]; if (hi.n === n || !lo) { sampleChain(hi.chain, cols, S); return; }
            blend(laid(lo, cols), laid(hi, cols), cols, (n - lo.n) / (hi.n - lo.n), S);
        }
        /** The sheet that would lie `n` slots outside the wrapped sheet `chain`, from a fold of its own further along the spine. */
        function outside(chain, ccw, n, fold) {
            const d = n * PITCH, step = Math.max(1, Math.floor(chain.length / 60)), out = [fold];
            for (let v = 0; v < chain.length; v += v + step < chain.length || v === chain.length - 1 ? step : chain.length - 1 - v) {
                const a = chain[Math.max(0, v - 1)], b = chain[Math.min(chain.length - 1, v + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
                const x = chain[v][0] + (ccw ? dy : -dy) / l * d, y = chain[v][1] + (ccw ? -dx : dx) / l * d, q = out[out.length - 1];
                if (out.length < 2 || (x - q[0]) * dx + (y - q[1]) * dy > 0) out.push([x, y]); if (v === chain.length - 1) break;     // round a bend tighter than d the offset runs backwards
            }
            return out;
        }
        const _mpt = (q) => [_mp[q * 2], _mp[q * 2 + 1]];
        /** What a pile over the back (front = false) or the front board wraps: the mull from the joint to the strip, the case's crest, the
         *  strip up to the innermost fold. */
        function bridgeUnder(front, roots) {
            const g0 = front ? I_GROOVE_F0 : I_GROOVE_B + 1, step = front ? -1 : 1, strip0 = MULL_LIP + 1, strip1 = strip0 + MULL_STRIP, flat = (q) => (front ? strip1 + 1 + MULL_LIP - q : q), out = [];
            for (let q = 0; q <= MULL_LIP; q++) { const p = _mpt(flat(q)); out.push([p[0], p[1], C0]); }
            facePt(g0, _b); const R = roots[0], reach = Math.hypot(R[0] - _b.x, R[1] - _b.y) + 0.0003;
            for (let k = front ? 1 : 0; k <= (front ? 4 : 3); k++) { facePt(g0 + step * k, _a); if (Math.hypot(_a.x - _b.x, _a.y - _b.y) <= reach) out.push([_a.x, _a.y, C0]); }
            outerPt(g0, _a); out.push([_a.x, _a.y, C0]);  // at the lip's end the cloth stands higher than the lining
            let best = Infinity, at = strip0; for (let q = strip0; q <= strip1; q++) { const d = (_mp[q * 2] - R[0]) ** 2 + (_mp[q * 2 + 1] - R[1]) ** 2; if (d < best) { best = d; at = q; } }
            for (let q = front ? strip1 : strip0; q !== at; q += step) { const p = _mpt(q); let c = Infinity; for (const r of roots) c = Math.min(c, Math.hypot(p[0] - r[0], p[1] - r[1])); out.push([p[0], p[1], Math.max(0, Math.min(C0, c - 0.00001))]); }
            facePt(front ? I_GROOVE_F0 - 6 : I_GROOVE_B + 5, _a); facePt(g0, _b); const dx = _b.x - _a.x, dy = _b.y - _a.y, l = Math.hypot(dx, dy) || 1;
            return { bridge: out, joint: _mpt(front ? strip1 + 1 + MULL_LIP : 0), t0: [dx / l, dy / l] };
        }

        // ---- the case on the desk -------------------------------------------------
        /** The front board's joint and heading in caseFrame: the chain's own pose, whatever the body does. */
        const _pinP = new THREE.Vector3(), _pinT = new THREE.Vector3();
        function frontFrameCase() {
            caseFrame.worldToLocal(caseBones[B_FRONT].getWorldPosition(_pinP)); caseFrame.worldToLocal(caseBones[caseBones.length - 1].getWorldPosition(_pinT));
            return [_pinP.x, _pinP.y, Math.atan2(_pinT.y - _pinP.y, _pinT.x - _pinP.x)];
        }
        /** Closing from the back: the body moves so that the front board stays where the reader saw it lie. (body = C F_open F_now^-1 C^-1, C the
         *  caseFrame's matrix, F the front board's frame in it.) */
        const _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4(), _mC = new THREE.Matrix4(), _mD = new THREE.Matrix4(), _vS = new THREE.Vector3();
        const frameMat = (m, f) => m.makeRotationZ(f[2]).setPosition(f[0], f[1], 0);
        function pinBody() {
            body.quaternion.identity(); body.position.set(0, 0, 0);
            if (caseState.side !== 'back' || !pinRef) return;
            const now = frontFrameCase(); caseFrame.updateMatrix();
            _mB.copy(frameMat(_mD, now)).invert(); _mC.copy(caseFrame.matrix).invert();
            const w = pinFrom ? smooth01(openK) : 1, pin = pinRef.map((x, q) => (pinFrom ? pinFrom[q] + ((q === 2 ? near(x, pinFrom[2]) : x) - pinFrom[q]) * w : x));
            _mA.copy(caseFrame.matrix).multiply(frameMat(_mD, pin)).multiply(_mB).multiply(_mC);
            _mA.decompose(body.position, body.quaternion, _vS);
        }
        /** The lowest BOARD rests on the desk, whichever way the book moves. Grooves and round may hang into the hollow and never lift it.
         *  Read in root space (the desk is z = -HALF_T), with the whole chain brought up to date first. */
        const _v = new THREE.Vector3();
        function reseat() {
            body.updateWorldMatrix(true, true); let low = Infinity;
            for (let i = 0; i < caseBones.length; i++) {
                if (openSide !== 'back' && caseBoneS[i] > S_BEND0 + 1e-6 && caseBoneS[i] < S_BEND1 - 1e-6) continue;    // (the round hangs lower only while the back cover comes over)
                caseFrame.worldToLocal(caseBones[i].getWorldPosition(_v)).applyMatrix4(caseFrame.matrix).applyMatrix4(body.matrix);
                low = Math.min(low, _v.z);
            }
            body.position.z -= low + HALF_T; body.updateWorldMatrix(true, true);
        }

        // =====================================================================
        // THE POSE
        // =====================================================================
        let openK = null, openSide = 'front';             // the swinging cover's sweep 0..1, and which cover it is
        let page = 0;                                     // leaves turned, atop `split`
        let turnPhase = null, turnWad = 1;                // while sheets are in the air: how far, and how many
        let source = null;                                // what is printed on the pages
        const LAST = N_LEAF - split - 1, maxPage = () => Math.max(0, source ? Math.min(source.count - 1, LAST) : LAST);
        const clamp01 = (t) => Math.min(1, Math.max(0, t));
        const airborne = () => (turnPhase === null ? 0 : Math.min(turnWad, N_LEAF - split - page));
        // Each sheet of a bundle lags the one above it, so a bundle goes over like leaves under a thumb, never quite evenly. And paper clings: of a
        // thick bundle a few sheets at a time go as one, more of them in its middle. (Four hundred that each went alone would lie closer
        // together than the lines of a picture, and shimmer.)
        const LAG = 0.45, CLUMPS = 40, lags = new Float64Array(N_LEAF), own = (i) => { const r = Math.sin((i + 1) * 12.9898) * 43758.5453; return r - Math.floor(r); };
        let lagsPage = -1, lagsN = 0;
        /** How far the j-th of n sheets in the air is behind the first, of the way the last one is: 0..1. */
        function lagOf(j, n) {
            if (lagsPage !== page || lagsN !== n) {
                lagsPage = page; lagsN = n; let at = 0, last = 0;
                for (let q = 0; q < n;) {
                    const many = n <= CLUMPS ? 1 : Math.max(1, Math.round(n / CLUMPS * (0.5 + Math.sin(Math.PI * (q + 0.5) / n)) * (0.5 + own(page + q)))), end = Math.min(n, q + many);
                    last = at; at += (end - q) * (0.6 + 0.8 * own(page + q + 0.5)); while (q < end) lags[q++] = last;
                }
                for (let q = 0; q < n; q++) lags[q] /= last || 1;
            }
            return lags[j];
        }
        const phaseOf = (j, n) => (n > 1 ? clamp01(turnPhase * (1 + LAG) - LAG * lagOf(j, n)) : turnPhase);
        /** Whether one sees a face of the j-th of n sheets in the air, or it is inside a clump. */
        const bare = (j, n) => j === 0 || j === n - 1 || lagOf(j, n) !== lagOf(j - 1, n) || lagOf(j, n) !== lagOf(j + 1, n);
        /** Sheets turned, counting one in the air by how far it has gone. */
        function turnedSheets() { const n = airborne(); let t = split + page; for (let j = 0; j < n; j++) t += smooth01(phaseOf(j, n)); return t; }

        // A pile cannot rest on a cover that stands over it: as a cover closes past upright, the sheets on it drop onto the block, ahead
        // of it. Opening a shut book at a bookmark is the other thing: the sheets before the mark go up WITH the cover. So a pile falls
        // only off a cover that has been open; shut, both are the same pose.
        const hasOpened = { front: false, back: false };
        const props = [0, 0]; let propsAt = -1;           // how far the back and the front board are propped at this reading, fully open
        const placeA = new Float64Array(N_LEAF * 6), placeB = new Float64Array(N_LEAF * 6), _q = { x: 0, y: 0, phi0: 0, lead: 0, r: 1, rad: 0 };
        const keep = (to, i) => { const o = i * 6; to[o] = P.x; to[o + 1] = P.y; to[o + 2] = P.phi0; to[o + 3] = P.lead; to[o + 4] = P.r; to[o + 5] = P.rad; };
        const kept = (from, i) => { const o = i * 6; _q.x = from[o]; _q.y = from[o + 1]; _q.phi0 = from[o + 2]; _q.lead = from[o + 3]; _q.r = from[o + 4]; _q.rad = from[o + 5]; return _q; };
        const _fj = { x: 0, y: 0 }, _w1 = shape(FINE.length), _w2 = shape(FINE.length), outermost = (turned) => (turned ? 0 : N_LEAF - 1);
        function poseAll() {
            const k = openK ?? 0, turnedNow = turnedSheets(), reading = clamp01(turnedNow / N_LEAF);
            if (reading !== propsAt) { poseCase(1, openSign, reading, 'front'); props[0] = caseState.beta; props[1] = caseState.alpha; propsAt = reading; }
            poseCase(k, openSign, reading, openSide);
            pinBody(); reseat();
            refreshCloth(); thinShoulders(); refreshSkin(); archSet(caseState.c);
            const kL = Math.min(1, k), centre = split + page, air = airborne(), rest = centre + air;
            // the two boards: headings, inner faces' normals, and the point at each joint a pile lies on
            const aF = boardAng(B_FRONT, caseBones.length - 1), aB = boardAng(B_BACK, 0), nfx = Math.sin(aF), nfy = -Math.cos(aF), nbx = -Math.sin(aB), nby = Math.cos(aB);
            facePt(I_GROOVE_F1, _fj); const jfx = _fj.x + nfx * SHEET_LIFT, jfy = _fj.y + nfy * SHEET_LIFT;
            facePt(I_GROOVE_B, _fj); const jbx = _fj.x + nbx * SHEET_LIFT, jby = _fj.y + nby * SHEET_LIFT;
            // how far the pile on the swinging cover has dropped off it
            const swing = Math.abs(Math.atan2(Math.sin(aF - aB), Math.cos(aF - aB))) * 180 / Math.PI;      // the angle between the covers
            if (swing >= 95 || k === 1) hasOpened[openSide] = true;
            const drop = hasOpened[openSide] && k < 1 ? smooth01((95 - swing) / 20) : 0;
            const flop = openSide === 'front' ? (k === 0 ? 1 : drop) : 0, flopR = openSide === 'back' ? (k === 0 ? 1 : drop) : 0;
            if (k === 0) hasOpened.front = hasOpened.back = false;
            // the head slot over a shut block: the turned pile keeps it until the cover has lifted
            const lift = headGap * (1 - smooth01(k / 0.15)), gap = openSide === 'back' ? 0 : lift, gapR = lift - gap;

            // Where every sheet lies, each pile from its board up: A in the resting pile on the back board, B in the turned one on the
            // front board. A sheet in the air, and a dropping pile, need both.
            let dl = 0;
            const lastB = flopR > 0 ? N_LEAF : rest, firstA = flop > 0 ? 0 : centre;
            for (let i = 0; i < lastB; i++) { place(i, aF + (turnedFan(i) - 180) * Math.PI / 180 * kL, (i + 0.5) * PITCH + gap, nfx, nfy, jfx, jfy, dl); dl = P.dl; keep(placeB, i); }
            dl = 0;
            for (let i = N_LEAF - 1; i >= firstA; i--) { place(i, aB + restingFan(i) * Math.PI / 180 * kL, (N_LEAF - 0.5 - i) * PITCH + gapR, nbx, nby, jbx, jby, dl); dl = P.dl; keep(placeA, i); }
            poseMull(1 - turnedNow / N_LEAF); poseBands();

            // Taut over a propped board: the pile on it, and what is about to land there. That is how it lies on a cover that has come over; on one
            // that still stands up it lies as in the shut book, and it goes from the one to the other in the middle third of the swing. So it does as a
            // board comes to be propped, over a degree of it: a pile that lies flat fans out, one pulled taut doesn't.
            const taut = { A: null, B: null }, withAir = air <= 2 ? air : 0, over = smooth01(3 * swing / (180 - (props[0] + props[1]) * 180 / Math.PI) - 1);
            const wrap = (front, count, from, ang, inner) => {
                const tight = over * smooth01(((front ? caseState.alpha : caseState.beta) - 0.01) / 0.02), of = front ? (i) => i : (i) => N_LEAF - 1 - i, roots = []; if (count < 1 || tight <= 0) return null;
                for (let n = 0; n < count; n++) { const i = of(n); roots.push([from[i * 6], from[i * 6 + 1]]); }
                const u = bridgeUnder(front, roots), pile = tautPile(roots, u.bridge, u.joint, [Math.cos(ang), Math.sin(ang)], inner, u.t0); return pile && Object.assign(pile, { count, of, tight });
            };
            if (k > 0 && flopR < 1 && props[0] > 0.01 && caseState.beta > 0.01) taut.A = wrap(false, N_LEAF - rest + withAir, placeA, aB, [nbx, nby]);
            if (k > 0 && flop < 1 && props[1] > 0.01 && caseState.alpha > 0.01) taut.B = wrap(true, centre + withAir, placeB, aF, [nfx, nfy]);

            // the rows
            for (const s of sets) s.used = 0; for (const d of draws) d.faces.n = d.walls.n = 0;
            dress(centre, air);
            const depth = (pile, i) => (pile && pile.of(i) < pile.count ? pile.count - pile.of(i) : 0);        // how many sheets in from a wrapped pile's top one, from 1; 0: not of it
            /** Sheet i as it lies on `pile`, whose taut lie `string` gives; or, `string` left out, as in a pile that isn't wrapped. */
            const lay = (pile, from, i, cols, S, string) => {
                if (!string) samplePath(kept(from, i), cols, S);
                else if (pile.tight >= 1) string(S);
                else { samplePath(kept(from, i), cols, _w1); string(_w2); blend(_w1, _w2, cols, pile.tight, S); }
                return S;
            };
            const lie = (pile, from, i, cols, S) => lay(pile, from, i, cols, S, depth(pile, i) ? (C) => onPile(pile, pile.of(i), cols, C) : null);
            // a bundle comes down on a wrapped pile sheet over sheet, the n-th n slots outside the pile's top one
            const land = (pile, n, from, i, cols, S) => (!pile || depth(pile, i) ? lie(pile, from, i, cols, S)
                : lay(pile, from, i, cols, S, (C) => sampleChain(outside(pile.strings[pile.strings.length - 1].chain, pile.ccw, n, [from[i * 6], from[i * 6 + 1]]), cols, C)));
            for (let i = 0; i < N_LEAF; i++) {
                const flying = i >= centre && i < rest, turned = i < centre, deep = flying ? 0 : depth(taut.A, i) || depth(taut.B, i), p = pageOf(i);
                const set = p ? open : !deep ? coarse : deep < 5 ? fine : bent, w = turned ? flop : flopR; let S;
                if (flying) between(land(taut.A, rest - i, placeA, i, set.cols, set.A), land(taut.B, i - centre + 1, placeB, i, set.cols, set.B), set.cols, flightWeight(phaseOf(i - centre, air)), S = set.C);
                else if (w > 0 && w < 1) between(lie(taut.A, placeA, i, set.cols, set.A), lie(taut.B, placeB, i, set.cols, set.B), set.cols, turned ? () => 1 - w : () => w, S = set.C);
                else S = turned === (w === 0) ? lie(taut.B, placeB, i, set.cols, set.B) : lie(taut.A, placeA, i, set.cols, set.A);
                const row = writeRow(set, S, i), d = draws[sets.indexOf(set)];
                if (p) p.row = row;
                else if (flying ? bare(i - centre, air) : w > 0 && i === outermost(turned)) show(d.faces, row);      // in a pile only the top sheet's face is seen, and that one is a page
                show(d.walls, row);
            }
            const same = (j) => j > 0 && j < air && lagOf(j, air) === lagOf(j - 1, air);      // in one clump with the one before it
            for (let i = centre; i < rest; i++) neighbours(i, same(i - centre), !same(i - centre) && !same(i - centre + 1));
            for (const i of [0, centre - 1, rest, N_LEAF - 1]) if (i >= 0 && i < N_LEAF) neighbours(i, false);
            for (let i = 0; i < centre - 1; i++) shut(i, i + 1);
            for (let i = N_LEAF - 1; i > rest; i--) shut(i, i - 1);
            light(centre, air);
            for (const d of draws) for (const q of [d.faces, d.walls]) { q.mesh.geometry.instanceCount = q.n; q.mesh.visible = q.n > 0; q.rows.needsUpdate = true; }
            // a leaf in the air shows both faces; of the piles one sees the last page turned and the next one to turn, and once a pile drops off a
            // cover that shuts, the sheet that lay against that cover
            for (const p of pages) { const i = p.leaf, flying = i >= centre && i < rest; p.faces[0].visible = k > 0 && i >= 0 && (flying || i === rest || (flop > 0 && i === 0)); p.faces[1].visible = k > 0 && i >= 0 && (flying || i === centre - 1 || (flopR > 0 && i === N_LEAF - 1)); }
            mull.visible = k > 0;
            for (const s of sets) if (s.used) s.tex.needsUpdate = true;
        }

        // ---- light in the gutter -------------------------------------------------
        // How much of the sky each part of an open page sees past the pages around it, in the plane across the spine: the hollow of the
        // gutter, the shade under a page coming down. It dims what falls in from everywhere, not the sun. White paper lights itself:
        // the last step gives back what bounces.
        const BINS = 32, _seen = new Uint8Array(BINS);
        function skyAt(x, y, h, side, others) {           // the sky over a point of a sheet with heading h, on its recto (+1) or verso (-1)
            _seen.fill(0); const tx = Math.cos(h), ty = Math.sin(h), nx = -ty * side, ny = tx * side;
            for (const [set, row] of others) {
                const d = set.data, o0 = row * set.w * 4; let was = NaN;
                for (let c = 0; c < set.n; c += c < set.dense ? set.step : 1) {
                    const o = o0 + c * 4, dx = d[o] - x, dy = d[o + 1] - y, up = dx * nx + dy * ny, along = dx * tx + dy * ty, r = Math.hypot(along, up);
                    // where that point stands along the horizon: -1 at one side, 1 at the other; bins of equal weight for a matt surface
                    const v = r < 1e-6 || up <= 0 ? NaN : along / r;
                    if (v === v && was === was) { const a = Math.floor((Math.min(v, was) + 1) / 2 * BINS), b = Math.ceil((Math.max(v, was) + 1) / 2 * BINS); for (let q = Math.max(0, a); q < Math.min(BINS, b); q++) _seen[q] = 1; }
                    was = v;
                }
            }
            let free = 0; for (let q = 0; q < BINS; q++) free += 1 - _seen[q];
            const V = free / BINS; return V / (1 - 0.72 * (1 - V));
        }
        function light(centre, air) {
            const rest = centre + air, around = [];       // what can shade a page: both piles' top sheets and what is in the air
            for (const i of new Set([centre - 1, rest, centre, rest - 1])) if (i >= 0 && i < N_LEAF) around.push(i);
            for (const p of pages) {
                if (p.leaf < 0 || !around.includes(p.leaf)) continue; const i = p.leaf, row = drawnRow[i], d = open.data, o0 = row * open.w * 4, flying = i >= centre && i < rest;
                const others = around.filter((j) => j !== i).map((j) => [drawnIn[j], drawnRow[j]]); others.push([open, row]);      // (its own curl too)
                let was = 0, lit = null;
                for (let c = 0; c < open.n; c = c < DENSE ? Math.min(DENSE, c + 8) : c + 1) {
                    const o = o0 + c * 4, x = d[o], y = d[o + 1], h = d[o + 2], up = !flying && i >= rest ? 1 : -1, a = up > 0 || flying ? skyAt(x - Math.sin(h) * LEAF_TH, y + Math.cos(h) * LEAF_TH, h, 1, others) : 1, b = up < 0 || flying ? skyAt(x + Math.sin(h) * LEAF_TH, y - Math.cos(h) * LEAF_TH, h, -1, others) : 1;
                    for (let q = lit ? was + 1 : 0; q <= c; q++) { const t = lit ? (q - was) / (c - was) : 1, ra = lit ? lit[0] + (a - lit[0]) * t : a, rb = lit ? lit[1] + (b - lit[1]) * t : b; d[o0 + q * 4 + 3] = Math.floor(clamp01(ra) * 1023) + clamp01(rb) * 0.998; }
                    was = c; lit = [a, b];
                }
            }
        }

        // =====================================================================
        // WHAT IS PRINTED ON THEM
        // =====================================================================
        // A source { count, get(i) -> texture | Promise<texture | null> } prints a picture over each opening, two pages wide. Leaf i
        // carries the right half of spread i - split on its recto and the left half of the next on its verso, whatever happens to it: a
        // page's picture travels with its sheet. Only the sheets around the opening have their pictures made; a face wears what it wore
        // until its own is there, so a page never goes blank in the middle of a turn.
        const art = new Map();                            // spread -> texture, or the promise of one
        const pageOf = (leaf) => { for (const p of pages) if (p.leaf === leaf) return p; return null; };
        /** Puts the picture of `spread` on a side of a page, blank paper until it is there, or for undefined. One that got lost is asked for again (`inked`). */
        function wear(p, side, spread) {
            if (p.art[side] === spread) return; p.art[side] = spread;
            const mat = side ? p.verso : p.recto, put = (t) => { if (p.art[side] !== spread || mat.map === t) return; mat.map = t; onPageFace(mat, t === WHITE ? null : t); };
            const t = spread === undefined ? null : picture(spread); if (t?.isTexture) { put(t); return; }
            put(WHITE); t?.then((x) => { if (x) put(x); else if (p.art[side] === spread) p.art[side] = undefined; });
        }
        /** Whether the picture of an opening is still of use: of the open pages or their neighbours, on a page now, or asked for ahead. */
        const wanted = (s) => Math.abs(s - page) <= 1 || ahead.has(s) || pages.some((p) => p.leaf >= 0 && p.art.includes(s));
        /** The picture of an opening, or a promise of it. A source is told how to ask whether it is still wanted: leafing on, one passes many. */
        function picture(spread) {
            if (!source || spread < 0 || spread >= source.count) return null;
            let t = art.get(spread);
            if (!t) {
                const from = source, use = () => source === from && wanted(spread), got = Promise.resolve(from.get(spread, use)).catch(() => null).then((x) => {
                    if (x && !use()) { if (from.dispose !== false) x.dispose?.(); x = null; }
                    if (art.get(spread) === got) { if (x) art.set(spread, x); else art.delete(spread); }
                    return x;
                });
                art.set(spread, t = got);
            }
            return t;
        }
        /** Which sheets are open to the eye, and what they show. */
        function dress(centre, air) {
            const rest = centre + air, want = (air > 1 ? [centre - 1, centre, rest - 1, rest] : [centre - 1, centre, centre + 1, centre - 2]).filter((i) => i >= 0 && i < N_LEAF);
            const free = pages.filter((p) => !want.includes(p.leaf));
            for (const i of want) if (!pageOf(i)) free.pop().leaf = i;
            for (const p of free) if (!want.includes(p.leaf)) p.leaf = -1;
            if (!openK) return;                           // a shut book needs no pictures
            // of the two sheets beside the open ones only the sides a turn uncovers: three openings' pictures in all
            for (const p of pages) if (p.leaf >= 0) {
                const s = p.leaf - split; wear(p, 0, (air < 2 ? p.leaf > centre - 2 : p.leaf === centre || p.leaf === rest) ? s : undefined); wear(p, 1, (air < 2 ? p.leaf < centre + 1 : p.leaf === rest - 1 || p.leaf === centre - 1) ? s + 1 : undefined);
            }
        }
        /** Whether the open pages have their pictures (a shut book needs none). Asks again for one that was lost. */
        function inked() {
            if (!source || !openK || page >= source.count) return true;
            dress(split + page, airborne()); return !!art.get(page)?.isTexture;
        }
        /** Lets go of pictures far from the opening, unless a page still wears them. */
        function tidy() {
            const worn = new Set(); for (const p of pages) worn.add(p.recto.map).add(p.verso.map);
            for (const [s, t] of art) if (t.isTexture && Math.abs(s - page) > 1 && !worn.has(t) && !ahead.has(s)) { art.delete(s); if (source?.dispose !== false) t.dispose(); }
        }
        const ahead = new Set();
        /** Has pictures made before they are needed, and keeps them until it is told of others: a long skip asks for where it is going first. The promise
         *  it gives is kept when all of them are there. */
        function prepare(...spreads) { ahead.clear(); for (const s of spreads) ahead.add(s); return Promise.all(spreads.map(picture)); }
        function setSpreadSource(s) {
            for (const t of art.values()) if (t.isTexture && source?.dispose !== false) t.dispose();
            art.clear(); ahead.clear();
            for (const p of pages) { p.art = [undefined, undefined]; for (const m of [p.recto, p.verso]) if (m.map !== WHITE) { m.map = WHITE; onPageFace(m, null); } }
            source = s && s.count > 0 && typeof s.get === 'function' ? s : null; page = 0; turnPhase = null;
            poseAll();
            return source ? source.count : 0;
        }
        /** A list of ready textures, one per spread. They stay the caller's. */
        function setSpreadTextures(textures) { const list = textures.slice(); return setSpreadSource({ count: list.length, get: (i) => list[i], dispose: false }); }

        // =====================================================================
        // THE BOOK, TO ITS DRIVER
        // =====================================================================
        /** k 0..1: how far the cover `side` has swung. Shut from the back, the finished book lies on its front cover. */
        function setOpen(k, side = openSide) {
            k = clamp01(k); side = side === 'back' ? 'back' : 'front';
            if (k === openK && side === openSide) return;
            openK = k; openSide = side; if (k === 1 || side === 'front') pinFrom = null; poseAll();
        }
        /** `stay`: the shut book is about to be opened at `n`. Shut from its back it lies elsewhere for every page, and would hop to n's place. */
        function setPage(n, stay = false) {
            n = Math.max(0, Math.min(maxPage(), Math.round(n)));
            if (n === page && turnPhase === null) return page;
            pinFrom = stay && openK === 0 && openSide === 'back' ? pinFrom ?? pinRef : null;
            page = n; turnPhase = null; turnWad = 1; poseAll(); tidy();
            return page;
        }
        /** `count` sheets in the air from the current page, phase 0 (lying on the right) to 1 (on the left); then setPage(page + count).
         *  Turning back: setPage(page - count) and run the phase from 1 to 0. */
        function poseTurn(phase, count = 1) {
            if (page > maxPage()) return false;
            turnPhase = clamp01(phase); turnWad = Math.max(1, Math.round(count)); poseAll();
            return true;
        }
        /** The film driver: a page every `secondsPerPage`, turning for `turnFraction` of it. */
        function riffle(t, { start = 0, secondsPerPage = 1.2, turnFraction = 0.72 } = {}) {
            if (!source) return 0;
            const local = Math.max(0, t - start), n = Math.floor(local / secondsPerPage), at = Math.min(n, maxPage());
            page = at; turnWad = 1; turnPhase = n > maxPage() ? null : Math.min(1, (local % secondsPerPage) / secondsPerPage / turnFraction);
            if (at === maxPage()) turnPhase = null;       // the last opening stays open
            poseAll(); tidy();
            return at;
        }
        function layFlat() { root.rotation.set(-Math.PI / 2, 0, 0); root.updateMatrixWorld(true); return root; }
        /** The shut case in root space, for seating it. */
        function seatBox() {
            const b = new THREE.Box3(new THREE.Vector3(-(JOINT_X + LIP + SPINE_D), -HALF_H, -HALF_T - 0.0002), new THREE.Vector3(FORE_X, HALF_H, HALF_T + 0.0002));
            return b.applyMatrix4(root.matrix);
        }
        const _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _ri = new THREE.Matrix4();
        /** Which open page a ray meets first, where it lies now: 1 the right one, -1 the left one, 0 none (the case, or past the book).
         *  `from` and `along`, its origin and direction, in the world. */
        function pageAt(from, along) {
            pageFrame.updateWorldMatrix(true, false); _ri.copy(pageFrame.matrixWorld).invert(); _ro.copy(from).applyMatrix4(_ri); _rd.copy(from).add(along).applyMatrix4(_ri).sub(_ro);
            let near = Infinity, side = 0; const centre = split + page;
            for (const [i, s] of [[centre - 1, -1], [centre + airborne(), 1]]) {
                if (i < 0 || i >= N_LEAF || !drawnIn[i]) continue; const p = api.sheet(i);
                for (let q = 1; q < p.length; q++) {
                    const [ax, ay] = p[q - 1], ux = p[q][0] - ax, uy = p[q][1] - ay, den = _rd.x * uy - _rd.y * ux; if (Math.abs(den) < 1e-15) continue;
                    const t = ((ax - _ro.x) * uy - (ay - _ro.y) * ux) / den, u = ((ax - _ro.x) * _rd.y - (ay - _ro.y) * _rd.x) / den;
                    if (t > 0 && t < near && u >= 0 && u <= 1 && Math.abs(_ro.z + _rd.z * t) <= LEAF_H / 2) { near = t; side = s; }
                }
            }
            return side;
        }
        /** What one sees of the shut book, as it lies now, in two plain meshes and the headbands: for a distance, and for as long as
         *  nobody touches it. It outlives the rig: it wears the cover's material, and edges and headbands of its own. The caller disposes the
         *  geometries and those two materials. */
        function still() {
            root.updateMatrixWorld(true); caseMesh.skeleton.update();
            const out = new THREE.Group(); out.position.copy(root.position); out.quaternion.copy(root.quaternion);
            const home = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), B = new THREE.Matrix4(), v = new THREE.Vector3();
            const mesh = (geo, mat, name, book) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.raycast = noRay; m.userData.noSupportCheck = true; if (book) m.userData.book = book; geo.computeBoundingSphere(); out.add(m); return m; };
            {   // the case, its skin worked out once
                const at = caseGeo.attributes, used = new Map(), index = [], src = caseGeo.index.array, end = idxOuter.length + idxRim.length, bones = caseMesh.skeleton.boneMatrices;
                for (let q = 0; q < end; q++) { let to = used.get(src[q]); if (to === undefined) used.set(src[q], to = used.size); index.push(to); }
                const geo = new THREE.BufferGeometry(), put = {}; for (const k of ['position', 'normal', 'uv', 'cloth', 'tangent', 'plain']) put[k] = new Float32Array(used.size * at[k].itemSize);
                const toRoot = new THREE.Matrix4().multiplyMatrices(home, caseMesh.matrixWorld).multiply(caseMesh.bindMatrixInverse);
                for (const [from, to] of used) {
                    const e = M.elements; e.fill(0); for (let q = 0; q < 4; q++) { const w = at.skinWeight.getComponent(from, q); if (w) { const o = at.skinIndex.getComponent(from, q) * 16; for (let c = 0; c < 16; c++) e[c] += bones[o + c] * w; } }
                    M.premultiply(toRoot).multiply(caseMesh.bindMatrix); N.setFromMatrix4(M);
                    v.fromBufferAttribute(at.position, from).applyMatrix4(M).toArray(put.position, to * 3);
                    v.fromBufferAttribute(at.normal, from).applyMatrix3(N).normalize().toArray(put.normal, to * 3);
                    v.fromBufferAttribute(at.tangent, from).applyMatrix3(N).normalize().toArray(put.tangent, to * 4); put.tangent[to * 4 + 3] = at.tangent.getW(from);
                    for (const k of ['uv', 'cloth', 'plain']) for (let c = 0; c < at[k].itemSize; c++) put[k][to * at[k].itemSize + c] = at[k].getComponent(from, c);
                }
                for (const k in put) geo.setAttribute(k, new THREE.BufferAttribute(put[k], at[k].itemSize)); geo.setIndex(index);
                if (trimMat !== clothMat) { geo.addGroup(0, idxOuter.length, 0); geo.addGroup(idxOuter.length, idxRim.length, 1); }
                mesh(geo, trimMat !== clothMat ? [clothMat, trimMat] : clothMat, 'case', clothMat.userData.book);
            }
            B.multiplyMatrices(home, pageFrame.matrixWorld);
            {   // the block's three sides: its sheets' ends, a dozen of them, and what lies between in straight lines
                const ROWS = Math.min(14, N_LEAF - 1), S = [0, 0.004, 0.012, 0.03, 0.07, 0.15, 0.3, 0.55, 0.8, 1].map((f) => f * LEAF_W), pos = [], nor = [], uv = [], index = [];
                const point = (i, s) => { const p = api.sheet(i); let c = 1; while (c < p.length - 1 && p[c][2] < s) c++; const a = p[c - 1], b = p[c], t = Math.min(1, Math.max(0, (s - a[2]) / (b[2] - a[2]))); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
                const lines = []; for (let r = 0; r <= ROWS; r++) { const run = r / ROWS * N_LEAF, i = Math.min(N_LEAF - 2, Math.max(0, Math.floor(run - 0.5))), t = run - 0.5 - i, a = S.map((s) => point(i, s)), b = S.map((s) => point(i + 1, s)); lines.push(a.map(([x, y], c) => [x + (b[c][0] - x) * t, y + (b[c][1] - y) * t])); }
                const put = (x, y, z, nx, ny, nz, u, w) => { v.set(x, y, z).applyMatrix4(B); pos.push(v.x, v.y, v.z); v.set(nx, ny, nz).transformDirection(B); nor.push(v.x, v.y, v.z); uv.push(u, w); return pos.length / 3 - 1; };
                const face = (rows, cols, at) => { const o = pos.length / 3; for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) at(r, c); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = o + r * (cols + 1) + c, d = a + cols + 1; index.push(a, a + 1, d, a + 1, d + 1, d); } };
                for (const [z, nz] of [[Z0, -1], [Z1, 1]]) face(ROWS, S.length - 1, (r, c) => put(...lines[r][c], z, 0, 0, nz, S[c] / LEAF_W, r / ROWS));
                face(ROWS, 1, (r, c) => { const l = lines[r], p = l[S.length - 1], q = l[S.length - 2], d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; put(...p, c ? Z1 : Z0, (p[0] - q[0]) / d, (p[1] - q[1]) / d, 0, c, r / ROWS); });
                // every triangle faces the way its normal points: the light on a two-sided surface follows the triangle
                for (let q = 0; q < index.length; q += 3) {
                    const [a, b, c] = [index[q] * 3, index[q + 1] * 3, index[q + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
                    if ((uy * wz - uz * wy) * nor[a] + (uz * wx - ux * wz) * nor[a + 1] + (ux * wy - uy * wx) * nor[a + 2] < 0) { const t = index[q + 1]; index[q + 1] = index[q + 2]; index[q + 2] = t; }
                }
                const geo = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); geo.setIndex(index);
                mesh(geo, edgeMaterial(true), 'edges', { edge: edgeMat.map ?? WHITE, tint: edgeMat.color, leaves: N_LEAF });
            }
            const band = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) band.setAttribute(k, new THREE.BufferAttribute(bandGeo.attributes[k].array.slice(), bandGeo.attributes[k].itemSize)); band.setIndex(bandGeo.index); band.applyMatrix4(B);
            mesh(band, bandMaterial(), 'headbands', bandOwn);
            return out;
        }
        const paper = () => [...draws.map((d) => d.faces.mat), ...pages.flatMap((p) => [p.recto, p.verso])];
        /** For finding out what one is looking at: cloth red, lining blue, rims cyan, rectos green, versos yellow, edges magenta. */
        function codeSurfaces() {
            const flat = (m, hex) => { m.map = m.map ? WHITE : null; m.emissiveNode = null; m.color.setHex(hex); m.needsUpdate = true; return m; };
            [0xdd2222, 0x2255ee, 0x00cccc].forEach((c, i) => flat(caseMesh.material[i], c));
            for (const p of pages) { flat(p.recto, 0x22cc22); flat(p.verso, 0xdddd22); } for (const d of draws) { flat(d.faces.mat, 0x116611); d.walls.mat.colorNode = T.vec3(0.87, 0.13, 0.87); d.walls.mat.needsUpdate = true; }
            log('[bookRig] surfaces colour-coded'); return true;
        }
        function dispose() {
            setSpreadSource(null);
            root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); caseMesh.skeleton.dispose();
            for (const m of [...paper(), ...draws.map((d) => d.walls.mat), inlayMat, mullMat, bandMat]) m?.dispose();
            for (const s of sets) s.tex.dispose();
        }

        setOpen(0);
        const SEATED_T = (() => { let hi = 0; const v = new THREE.Vector3(); caseFrame.updateMatrixWorld(true); for (const b of caseBones) { caseFrame.worldToLocal(b.getWorldPosition(v)); hi = Math.max(hi, v.y); } return hi; })();
        {   // measured off the shut case: the head slot over the block, and the round's angle from its chord over its arc
            const v = new THREE.Vector3(); pageFrame.updateMatrixWorld(true);
            headGap = Math.max(0, pageFrame.worldToLocal(caseBones[B_FRONT].getWorldPosition(v)).y - BOARD_TH - 2 * BLOCK_H);
            refreshCloth(); const A = spineAt(0), ax = A.x, ay = A.y, B = spineAt(1), ratio = Math.min(0.999, Math.hypot(B.x - ax, B.y - ay) / ((S_GROOVE_F - S_GROOVE_B) * FOLD_SPAN));
            let t = 1; for (let it = 0; it < 12; it++) t = Math.min(Math.PI, Math.max(1e-3, t - (Math.sin(t) - ratio * t) / ((Math.cos(t) - ratio) || 1e-6)));
            thetaD = 2 * t; poseAll();
        }
        log(`[bookRig] ${N_LEAF} leaves, ${casePos.length / 3} vertices in the case`);
        const api = {
            root, body, caseMesh, caseBones, mull,
            leafField: { draws, pages },
            setOpen, setPage, poseTurn, riffle, prepare, setSpreadSource, setSpreadTextures, layFlat, seatBox, still, pageAt, inked, dispose,
            pageMaterials: paper, edgeMaterial: edgeMat, codeSurfaces,
            frames: { caseFrame, pageFrame },
            metrics: {
                HALF_T, HALF_H, BOARD_LEN, BOARD_TH, JOINT_X, LIP, SPINE_D, U_JOINT, S_END, S_BEND0, S_BEND1, LEAF_W, LEAF_H, LEAF_TH, PITCH,
                BLOCK_H, PAGE_R, N_LEAF, split, openSign, SEATED_T, caseVerts: casePos.length / 3, caseBoneCount: caseBones.length,
            },
            get spreadCount() { return source ? source.count : 0; },
            get openAmount() { return openK; },
            get page() { return page; },
            get maxPage() { return maxPage(); },
            /** Leaf i as it is drawn: [[x, y, arc length], ...] in the plane across the spine, metres. For tests. */
            sheet: (i) => { const set = drawnIn[i], o0 = drawnRow[i] * set.w * 4; return set.cols.map((s, c) => [set.data[o0 + c * 4], set.data[o0 + c * 4 + 1], s]); },
            probe: () => ({
                centre: split + page, air: airborne(), turnPhase, openSide, joints: { back: B_BACK, front: B_FRONT }, caseState: { ...caseState }, headGap, thetaD, archW: arch.w, R_BEND, FOLD_UP,
                body: [...body.position.toArray(), ...body.quaternion.toArray()], open: open.used, fine: fine.used, coarse: coarse.used,
                lining: (i) => { const p = facePt(i, { x: 0, y: 0 }); return [p.x, p.y]; }, outer: (i) => { const p = outerPt(i, { x: 0, y: 0 }); return [p.x, p.y]; },
                fold: (u) => { const q = foldAt(u); return [q.x, q.y]; }, mull: () => Array.from(_mp),
                cs: { GB: I_GROOVE_B, GF0: I_GROOVE_F0, GF1: I_GROOVE_F1, n: CS.length },
            }),
        };
        return api;
    }

    // =========================================================================
    // WHAT A BOOK IS MADE OF
    // =========================================================================
    // Surfaces are computed, not photographed: two tiles, made once and shared by every book. Texel = the relief's slope (rg), its
    // height (b), and the thread's or the pore's own tone (a).
    const TILE = 0.0144;                                  // metres a tile covers: 32 threads of 0.45 mm
    const tiles = new Map();
    function tile(THREE, kind) {
        if (tiles.has(kind)) return tiles.get(kind);
        const S = 256, H = new Float32Array(S * S), A = new Float32Array(S * S);
        const rnd = mulberry32(11);
        if (kind === 'cloth') {
            // plain weave: each thread a round bar that goes over one neighbour and under the next, no two quite alike
            const N = 32, P = S / N, own = () => Array.from({ length: N }, () => [0.86 + 0.16 * rnd(), 0.90 + 0.20 * rnd(), rnd() * TAU, 0.5 * rnd()]), warp = own(), weft = own();
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                const bar = (t, across, along, odd) => {
                    const i = Math.floor(across / P) % N, [width, tone, ph, wander] = t[i], off = (across / P - Math.floor(across / P) - 0.5) * 2 + 0.10 * wander * Math.sin(TAU * along / S * 3 + ph);
                    const e = Math.abs(off) / width; if (e >= 1) return [-1, tone];
                    const up = Math.cos(Math.PI * (along / P - 0.5) + (odd(i) ? Math.PI : 0));
                    return [0.55 * Math.sqrt(1 - e * e) + 0.36 * up + 0.05 * Math.sin(TAU * (along / P * 2.5 + off * 0.8)), tone];         // (the twist of the yarn)
                };
                const a = bar(warp, x, y, (i) => i & 1), b = bar(weft, y, x, (i) => !(i & 1)), top = a[0] > b[0] ? a : b, k = y * S + x;
                H[k] = Math.max(-0.35, top[0]); A[k] = top[1];
            }
        } else if (kind === 'paper') {
            // the paper over a printed board: fibres lying every way, a hair above or below their neighbours
            for (let q = 0; q < 2600; q++) {
                let x = rnd() * S, y = rnd() * S, a = rnd() * TAU; const bend = (rnd() - 0.5) * 0.18, up = (rnd() - 0.45) * 0.6, tint = rnd() < 0.04 ? -0.30 : (rnd() - 0.5) * 0.16, L = 8 + 26 * rnd();
                for (let l = 0; l < L; l++) { const k = ((Math.round(y) + S) % S) * S + ((Math.round(x) + S) % S), w = Math.sin(Math.PI * l / L); H[k] += up * w; A[k] += tint * w; x += Math.cos(a); y += Math.sin(a); a += bend; }
            }
            for (let k = 0; k < S * S; k++) { H[k] = 0.62 + 0.30 * Math.tanh(H[k]) + 0.06 * (rnd() - 0.5); A[k] = 1 + Math.max(-0.26, Math.min(0.10, A[k])); }
        } else {
            // leather: domes of all sizes, the valleys between them soft, deep here and nearly closed there, as skin stretched; pores. Each dome
            // writes into its own surroundings, twice: whose ground a texel is, then how deep the valleys towards the others run there.
            const N = 34, P = S / N, M = S - 1, pts = Array.from({ length: N * N }, () => [0.12 + 0.76 * rnd(), 0.12 + 0.76 * rnd(), 0.30 * rnd() * rnd(), rnd()]);
            const deep = Float32Array.from({ length: 977 }, () => 0.22 + 0.78 * rnd() ** 0.7), sin = Float32Array.from({ length: S }, (_, q) => Math.sin(TAU * q / S)), U = new Float32Array(S * S), V = new Float32Array(S * S);
            for (let w = 0; w < 6; w++) { const i = 1 + (w % 3), j = 1 + ((w * 2 + 1) % 4), a = Math.floor(rnd() * S), b = Math.floor(rnd() * S); for (let y = 0, k = 0; y < S; y++) for (let x = 0; x < S; x++, k++) { U[k] += 0.16 * sin[(i * y + j * x + a) & M]; V[k] += 0.16 * sin[(j * y - i * x + b) & M]; } }   // the ground they stand on, warped
            const d1 = new Float32Array(S * S).fill(9), own = new Int16Array(S * S), valley = new Float32Array(S * S), R = Math.ceil(1.9 * P);
            for (let pass = 0; pass < 2; pass++) for (let q = 0; q < N * N; q++) {
                const qx = q % N + pts[q][0], qy = Math.floor(q / N) + pts[q][1], big = pts[q][2]; let X = Math.round(qx * P), Y = Math.round(qy * P); const k0 = (Y & M) * S + (X & M); X -= Math.round(U[k0] * P); Y -= Math.round(V[k0] * P);
                for (let y = Y - R; y <= Y + R; y++) for (let x = X - R, o = (y & M) * S; x <= X + R; x++) {
                    const k = o + (x & M), dx = x / P + U[k] - qx, dy = y / P + V[k] - qy, e = dx * dx + dy * dy; if (e > 3) continue; const d = Math.sqrt(e) - big, id = own[k];
                    if (!pass) { if (d < d1[k]) { d1[k] = d; own[k] = q; } }
                    else if (q !== id) { const t = (d - d1[k]) / 0.36; if (t < 2.2) valley[k] = Math.max(valley[k], deep[(id < q ? id * 31 + q * 17 : q * 31 + id * 17) % 977] * Math.exp(-t * t)); }
                }
            }
            for (let k = 0; k < S * S; k++) { H[k] = 0.86 - 0.62 * valley[k] - 0.30 * Math.max(0, d1[k] + 0.15) ** 2; A[k] = 0.97 + 0.06 * pts[own[k]][3]; }
            for (let q = 0; q < 900; q++) { const px = rnd() * S, py = rnd() * S, r = 0.6 + 0.6 * rnd(); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = Math.round(px) + i, y = Math.round(py) + j; H[(y & M) * S + (x & M)] -= 0.12 * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (r * r)); } }
        }
        const d = new Uint8Array(S * S * 4), at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)], steep = kind === 'cloth' ? 2.6 : kind === 'paper' ? 1.5 : 1.25, byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            const k = y * S + x, sx = (at(x - 1, y) - at(x + 1, y)) * steep, sy = (at(x, y - 1) - at(x, y + 1)) * steep, l = Math.hypot(sx, sy, 1);
            d[k * 4] = byte(sx / l * 0.5 + 0.5); d[k * 4 + 1] = byte(sy / l * 0.5 + 0.5); d[k * 4 + 2] = byte(H[k] * 0.72 + 0.28); d[k * 4 + 3] = byte(A[k] / 1.12);
        }
        const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; sharpen(t); t.needsUpdate = true;
        tiles.set(kind, t);
        return t;
    }
    const TAU = 2 * Math.PI;
    /** Clouds, as a tile: red big soft ones, green small ones. Dye, rubbing and tarnish are uneven by them. */
    function clouds(THREE) {
        if (tiles.has('clouds')) return tiles.get('clouds');
        const S = 256, rnd = mulberry32(5), ease = (t) => t * t * (3 - 2 * t), d = new Uint8Array(S * S * 4).fill(255);
        [[4, 8, 16, 32], [24, 48, 96]].forEach((cells, c) => {
            const sum = new Float32Array(S * S); let lo = Infinity, hi = -Infinity;
            cells.forEach((n, o) => {
                const g = Float32Array.from({ length: n * n }, rnd), w = 0.6 ** o;
                for (let y = 0, k = 0; y < S; y++) { const v = y / S * n, j = Math.floor(v), b = ease(v - j), r0 = j * n, r1 = ((j + 1) % n) * n; for (let x = 0; x < S; x++, k++) { const u = x / S * n, i = Math.floor(u), a = ease(u - i), i1 = (i + 1) % n; sum[k] += w * ((g[r0 + i] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + i1] * a) * b); } }
            });
            for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
            for (let k = 0; k < S * S; k++) d[k * 4 + c] = Math.round((sum[k] - lo) / (hi - lo) * 255);
        });
        const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); tiles.set('clouds', t);
        return Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    }
    // Real book cloth is dyed unevenly and woven of threads of every thickness, and from a step away that is all one sees of it. A photograph
    // of cloth says how (eidoverse/assets/book_materials/cloth_tone.jpg, setClothTone): mid grey is the cloth's own colour. Until it is there, or
    // without it, the cloth is dyed evenly.
    const TONE = 0.173;                                   // metres the photograph covers
    function clothTone(THREE) {
        if (!tiles.has('tone')) tiles.set('tone', Object.assign(new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }));
        return tiles.get('tone');
    }
    /** Gives all cloth covers their photograph: its bytes, a blob or a bitmap. Once is enough, before or after the covers are made. */
    async function setClothTone(THREE, picture) {
        const im = await drawable(picture), { width: w, height: h } = im, { ctx } = canvas2d(w, h, true); ctx.drawImage(im, 0, 0);
        const px = ctx.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = px[i * 4];
        const t = clothTone(THREE); t.dispose(); t.image = { data: d, width: w, height: h }; sharpen(t); t.needsUpdate = true;
    }
    /** One covering material over the case's own coordinates (attributes `cloth`: metres along it; `tangent`; `plain`: 0 where the picture lies, 1 turned in, 2
     *  a board's very edge). map: the cover's picture over the whole wrap (composeWrapTexture's: its alpha is metal leaf), or none: plain `color`, as on
     *  its rims. orm, relief: an authored wrap's own occlusion/roughness/metal and slope maps; `raised`: the relief is only what stands up from the cloth. finish: 'cloth' | 'leather' | 'paper'. seed: any number;
     *  no two books are dyed and rubbed alike. */
    function coverMaterial(THREE, T, { map = null, color = '#8a1420', finish = 'cloth', orm = null, relief = null, raised = false, imageUp = 1, seed = 0 } = {}) {
        const m = new THREE.MeshStandardNodeMaterial(), woven = finish === 'cloth', board = finish === 'paper', foil = !!map?.userData.leaf, authored = !!relief && !raised, painted = authored || !!map?.userData.painted;
        const off = (k) => { const v = Math.sin((seed + 1) * k) * 43758.5453; return v - Math.floor(v); };
        m.userData.trims = true; m.userData.book = { map, orm, relief, cloth: new THREE.Color(color), seed: new THREE.Vector2(off(12.9898), off(78.233)), span: new THREE.Vector4(9, 9, 9, 9) };      // (span: the rig says how large the case is)
        const look = kindOf(['cover', finish, !!map, foil, painted, !!orm, !!relief, raised, imageUp].join(), () => {
            const uv = T.uv(), at = T.attribute('cloth', 'vec2'), where = T.varying(T.attribute('plain', 'float')), seeds = ownValue(T, 'seed', 'vec2'), span = ownValue(T, 'span', 'vec4');
            const big = T.texture(clouds(THREE), at.div(0.23).add(seeds)).r.toVar(), small = T.texture(clouds(THREE), at.div(0.051).add(seeds.yx)).g.toVar(), uneven = big.sub(0.5).toVar();
            // the threads wander a little, or the weave would be a grid
            const wander = woven ? T.texture(clouds(THREE), at.div(0.31).add(seeds.yx)).rg.sub(0.5).mul(0.0022) : T.vec2(0), weave = T.texture(tile(THREE, finish), at.add(wander).div(TILE * (woven ? 1 : board ? 1.6 : 2.4))).toVar(), high = weave.b;
            const bareCloth = ownValue(T, 'cloth', 'color'), rim = map ? where.min(1).toVar() : T.float(1), printed = T.float(1).sub(rim), art = map ? ownTexture(T, 'map', uv).toVar() : null, ormAt = orm ? ownTexture(T, 'orm', uv).toVar() : null;
            const base = (art ? T.mix(art.rgb, bareCloth, rim) : bareCloth).toVar(), lum = (c) => c.dot(T.vec3(0.2126, 0.7152, 0.0722));

            // WHERE IT IS RUBBED: at its edges, most at the corners and the ends of the spine, and along the ridge where a board ends at the joint; more
            // here than there, and what stands up first. `away`, `tall`: how far it is to the nearer fore-edge, and to head or tail.
            const away = T.min(at.x, span.x.sub(at.x)).toVar(), tall = span.y.sub(at.y.abs()).toVar(), by = (d, w) => T.exp(d.max(0).div(-w)), brink = where.sub(1).clamp(0, 1).toVar();
            
            // on the very edge of a board its two long lines go first (at.y: how far across it), and its ends; the fore-edges lie ten metres off (`FORE`)
            const lines = T.max(by(at.y, 0.00042), by(T.float(0.0025).sub(at.y), 0.00042)), ends = T.select(at.x.greaterThan(5), by(span.y.sub(at.x.sub(10).abs()), 0.0036), by(away, 0.0036));
            const edge = T.mix(T.max(by(away, 0.0010), by(tall, 0.0010)), board ? lines : lines.mul(0.55).add(0.40), brink), corner = T.mix(by(away.add(tall), 0.0042), ends.mul(0.9), brink), ridge = by(away.sub(span.z).abs(), 0.0011).mul(0.42), caps = by(tall, 0.0024).mul(T.step(span.w, away)).mul(0.55);
            const rub = edge.add(corner).add(T.mix(ridge.add(caps), 0, brink)).toVar(), touch = rub.mul(big.mul(1.15).add(0.22).add(small.sub(0.5).mul(0.7)).add(high.sub(0.6).mul(0.55)));
            const worn = (board ? T.smoothstep(0.86, 1.02, touch) : T.smoothstep(0.34, 1.05, touch).mul(woven ? 0.72 : 0.80)).toVar();
            // the joints lie in a valley, and gather shade
            const valley = by(away.sub(span.z.add(span.w).mul(0.5)).abs(), 0.0016).mul(T.float(1).sub(brink)).mul(painted ? 0.10 : 0.30);

            // THE LEAF: a stamp presses it in. `ring`: just outside its rim, where the cloth is pressed smooth, `inner`: just inside, in its shade.
            const dx = 1.25 / 2048, dy = 1.25 / 690, tap = (x, y) => (orm ? ownTexture(T, 'orm', uv.add(T.vec2(x, y))).b : ownTexture(T, 'map', uv.add(T.vec2(x, y))));
            const leafAll = (ormAt ? ormAt.b : foil ? art.a : T.float(0)).mul(printed).toVar(); let press = T.vec2(0), ring = T.float(0), inner = T.float(0), threads = null;
            if (ormAt || foil) {
                const [E, W, N, Z] = [[dx, 0], [-dx, 0], [0, dy], [0, -dy]].map(([x, y]) => tap(x, y).toVar()), [e, w, n, z] = orm ? [E, W, N, Z] : [E.a, W.a, N.a, Z.a], soft = e.add(w).add(n).add(z).mul(0.25).mul(printed).toVar();
                press = T.vec2(e.sub(w), n.sub(z)).mul(printed); ring = soft.sub(leafAll).clamp(0, 1).toVar(); inner = leafAll.sub(soft).clamp(0, 1).toVar();
                if (painted && !orm) {                    // cloth painted into the picture stands up by its own light and shade; where two inks meet, nothing does
                    const rise = (a, b) => { const p = lum(a.rgb), q = lum(b.rgb), d = p.sub(q).div(p.add(q).add(0.015)); return d.mul(T.float(1).sub(T.smoothstep(0.30, 0.65, d.abs()))); };
                    threads = T.vec2(rise(W, E), rise(Z, N)).mul(T.float(1).sub(soft.mul(4).clamp(0, 1))).mul(printed);
                }
            }
            // it is thin, and crinkles. It holds on what stands up; in the hollows between the threads, and here and there, there is none, and where it is rubbed it goes
            const crinkle = foil || ormAt ? T.texture(tile(THREE, 'paper'), at.div(0.021).add(seeds.yx)).toVar() : T.vec4(0.5, 0.5, 0.73, 0.9);
            const gone = T.smoothstep(0.62, 1.02, high.oneMinus().mul(woven ? 0.86 : board ? 0.45 : 0.85).add(crinkle.b.oneMinus().mul(0.62)).add(small.sub(0.5).mul(0.80)).add(uneven.mul(0.30))).mul(woven ? 0.85 : 0.6), leaf = leafAll.mul(T.float(1).sub(gone)).mul(T.float(1).sub(worn.mul(0.85))).toVar();

            // THE COLOUR
            const dye = woven ? T.texture(clothTone(THREE), at.add(wander.mul(0.6)).div(TONE).add(seeds)).r.mul(2).toVar() : T.float(1), tint = woven ? T.mix(T.float(1), dye, painted ? 0.20 : 0.78).toVar() : T.float(1);
            const shade = woven ? T.mix(0.56, 1.10, high).mul(weave.a.mul(0.5).add(0.62)) : board ? weave.a.mul(1.12) : T.mix(1, T.mix(0.56, 1.10, high).mul(weave.a.mul(1.12)), 0.55);
            let skin = base.mul(shade).mul(tint).mul(uneven.mul(board ? 0.13 : woven ? 0.16 : 0.26).add(1)).mul(T.float(1).sub(valley)).toVar();
            if (woven) skin = T.mix(skin, T.vec3(lum(skin)).mul(0.6).add(skin.mul(0.4)).add(0.012), T.smoothstep(1.05, 1.9, tint).mul(0.45));                      // the light threads took less dye
            const own = lum(base).toVar(), dark = T.float(1).sub(T.smoothstep(0.22, 0.60, own)).toVar();
            // dark cloth is rubbed pale, light cloth is soiled; leather shows its warm inside, a printed board its white core
            const bared = woven ? T.mix(T.vec3(0.36, 0.32, 0.27), T.mix(base, T.vec3(own), 0.35).mul(1.9).add(0.055), dark) : board ? T.mix(T.vec3(0.37, 0.31, 0.23), T.vec3(0.66, 0.62, 0.54), dark).mul(small.mul(0.35).add(0.80)) : T.mix(T.vec3(0.40, 0.33, 0.25), base.mul(1.7).add(T.vec3(0.060, 0.034, 0.017)), dark);
            skin = T.mix(skin, bared.mul(shade), worn).mul(T.float(1).sub(ring.mul(0.10)));
            const metal = base.mul(uneven.mul(0.30).add(small.sub(0.5).mul(0.30)).add(1.58)).mul(T.mix(0.86, 1.05, high)).mul(T.mix(0.45, 1.20, crinkle.b)).mul(T.float(1).sub(inner.mul(1.1).clamp(0, 0.5)));      // (the shade of a letter lies in it, not round it: that would raise it)

            // HOW IT SHINES
            const matt = woven ? T.float(0.93).sub(high.mul(0.10)).sub(tint.sub(1).mul(0.06)) : board ? T.float(0.46).add(uneven.mul(0.16)).add(worn.mul(0.34)) : T.float(0.80).sub(high.mul(0.34)).add(uneven.mul(0.12)).sub(worn.mul(0.10));
            const gloss = T.float(0.22).add(high.oneMinus().mul(0.16)).add(crinkle.b.oneMinus().mul(0.30)).add(small.mul(0.12)).add(uneven.mul(0.10)), roughness = T.mix(ormAt ? T.mix(ormAt.g, matt, T.max(rim, 0.35)) : matt, gloss, leaf).clamp(0.12, 1);

            // ITS RELIEF
            let slope = weave.xy.mul(2).sub(1).mul(board ? 0.8 : authored ? 0.45 : painted ? T.mix(0.55, 1, leafAll) : 1).mul(leaf.mul(woven ? -0.84 : -0.55).add(1)).mul(T.float(1).sub(ring.mul(0.6)));
            if (woven && !painted) {                      // a thick thread stands up
                const d = 1 / 1024, u = at.add(wander.mul(0.6)).div(TONE).add(seeds), t = (x, y) => T.texture(clothTone(THREE), u.add(T.vec2(x, y))).r;
                slope = slope.add(T.vec2(t(-d, 0).sub(t(d, 0)), t(0, -d).sub(t(0, d))).mul(1.2).mul(T.float(1).sub(leaf.mul(0.7))));
            }
            if (relief) slope = slope.add(ownTexture(T, 'relief', uv).xy.mul(2).sub(1).mul(T.vec2(1, imageUp)).mul(printed));
            if (threads) slope = slope.add(threads.mul(0.95));
            if (foil || ormAt) slope = slope.add(crinkle.xy.mul(2).sub(1).mul(leaf).mul(authored ? 0.6 : 2.1));
            slope = slope.add(press.mul(authored ? 0.22 : 0.42));
            // leaf on a cover is no mirror: some of it scatters, so that it reads as metal under a dark sky too
            return { color: T.vec4(T.mix(skin, metal, leaf), 1), roughness, metal: leaf.mul(0.62), normal: T.normalize(T.tangentView.mul(slope.x).add(T.bitangentView.mul(slope.y)).add(T.normalView)) };
        });
        m.colorNode = look.color; m.roughnessNode = look.roughness; m.metalnessNode = look.metal; m.normalNode = look.normal;
        return m;
    }

    /** A 2D canvas that works everywhere this runs: browsers, and the deno
     *  render harness (whose OffscreenCanvas is WebGPU-only — its 2d context
     *  is null, so document.createElement's shim canvas comes FIRST). */
    function canvas2d(W, H, readBack = false) {
        if (typeof document !== 'undefined') {
            const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
            const ctx = c.getContext('2d', { willReadFrequently: readBack });
            if (ctx) return { c, ctx };
        }
        if (typeof OffscreenCanvas !== 'undefined') {
            const c = new OffscreenCanvas(W, H);
            const ctx = c.getContext('2d', { willReadFrequently: readBack });
            if (ctx) return { c, ctx };
        }
        throw new Error('[BookCore] no 2d canvas available');
    }

    // THE AUTHORING CONTRACT: every panel is authored UPRIGHT, exactly as you'd see it looking at the closed book from outside: front
    // and back as portraits (top = head), the spine as its tall strip, a whole wrap as it is printed flat (back, spine, front). The
    // composer owns every flip: the one continuous strip carries one inherent vertical inversion, so everything takes the same
    // vertical flip and nothing else.
    /** The outside of a case as one picture along its cross-section, from `wrap` or from `front`, `back` and `spine` (bytes, blobs or
     *  bitmaps). `title`: stamped on the front and the spine that have no picture. `foil`: whatever is drawn in this colour is metal
     *  leaf; the picture's alpha then says where, and its userData.leaf is true. `panel`: a cover's width by its height, to crop art
     *  of another shape; `joint`: how much of the way from its fore-edge to the spine is groove. A cover's art fills the board, and its edge runs
     *  on into the groove: a frame drawn round it would be bent there. `echo`: a back without a picture shows the front's, faintly. */
    async function composeWrapTexture(THREE, { wrap, front, back, spine, title = '', color = '#8a1420', foil = null, panel = 0, joint = 0, echo = false }, uJoint, res = 4096) {
        const W = res, H = Math.round(res * 1380 / 4096), xJ = Math.round(W * uJoint), xJ2 = W - xJ, wide = Math.round(xJ * (1 - joint));
        const [wi, fi, bi, si] = await Promise.all([wrap, front, back, spine].map(drawable)), named = !!title && !wi && !(fi && si), { c, ctx } = canvas2d(W, H, !!foil || named);
        ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
        ctx.translate(0, H); ctx.scale(1, -1);
        /** Stretched into its panel up to a seventh; the rest of a wrong shape is cropped, evenly. */
        const put = (im, x, w, shape) => {
            const k = shape ? im.width / im.height / shape : 1, sw = k > 1.15 ? im.width * 1.15 / k : im.width, sh = k < 0.87 ? im.height * k / 0.87 : im.height, sx = (im.width - sw) / 2, sy = (im.height - sh) / 2;
            ctx.drawImage(im, sx, sy, sw, sh, x, 0, w, H);
            return (edge, from, to) => { if (to > from) ctx.drawImage(im, Math.round(edge > 0 ? sx + sw - 1 : sx), sy, 1, sh, from, 0, to - from, H); };     // its last column on that side, drawn out
        };
        const done = (t) => Object.assign(sharpen(t).userData, { painted: !!wi }) && t;      // (a whole wrap brings its own cloth, painted in)
        if (wi) put(wi, 0, W, 0);
        else {
            if (bi) put(bi, 0, wide, panel)(1, wide, xJ); else if (fi && echo) { ctx.globalAlpha = 0.05; put(fi, 0, wide, panel); ctx.globalAlpha = 1; }
            if (si) put(si, xJ, xJ2 - xJ, 0);
            if (fi) put(fi, W - wide, wide, panel)(-1, xJ2, W - wide);
        }
        // The name is drawn on a sheet of its own: what it covers there is leaf, whatever colours lie beside it.
        const leaf = foil ?? '#c9a84c', sheet = named ? canvas2d(W, H, true) : null;
        if (sheet) {
            const s = sheet.ctx, squeeze = panel ? wide / H / panel : 1; s.translate(0, H); s.scale(1, -1);
            if (!si) stampSpine(s, title, leaf, xJ, xJ2 - xJ, H, squeeze); if (!fi) stampFront(s, title, leaf, W - wide, wide, H, squeeze);
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet.ctx.canvas, 0, 0);     // (a render harness may hand out a wrapper as its canvas: its context knows the real one)
        }
        if (!foil && !sheet) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return done(t); }
        // METAL LEAF BY COLOUR, where the caller names one: pictures are ink otherwise. (Bytes, not the canvas: a canvas loses the colour where its alpha is 0.)
        const px = ctx.getImageData(0, 0, W, H).data, on = sheet?.ctx.getImageData(0, 0, W, H).data, want = new THREE.Color(leaf).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace), r = want.r * 255, g = want.g * 255, b = want.b * 255, near = (0.18 * 255) ** 2, far = (0.34 * 255) ** 2;
        for (let i = 0; i < px.length; i += 4) { const x = px[i] - r, y = px[i + 1] - g, z = px[i + 2] - b, d = x * x + y * y + z * z; px[i + 3] = Math.max(on ? on[i + 3] : 0, !foil || d >= far ? 0 : d <= near ? 255 : 255 * (0.34 - Math.sqrt(d) / 255) / 0.16); }
        const t = new THREE.DataTexture(new Uint8Array(px.buffer), W, H, THREE.RGBAFormat);
        t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.userData.leaf = true; t.needsUpdate = true;
        return done(t);
    }
    /** Something this environment's canvas can draw: a browser draws ImageBitmaps, the render harness has its own loadCanvasImage. */
    async function drawable(v) {
        if (!v || (v.width > 0 && (v.close || v.src !== undefined))) return v || null;
        const bytes = typeof v === 'string' ? await (await fetch(v)).arrayBuffer() : v instanceof Blob ? await v.arrayBuffer() : v;
        return typeof globalThis.loadCanvasImage === 'function' ? globalThis.loadCanvasImage(new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength)) : createImageBitmap(new Blob([bytes]));
    }
    const FACE = "Georgia, 'Times New Roman', 'DejaVu Serif', serif";
    /** The lines `text` breaks into within `wide`, at the largest size up to `size` that needs no more than `rows` of them. */
    function setLines(ctx, text, wide, size, rows) {
        const words = text.trim().split(/\s+/);
        for (let px = size; ; px *= 0.9) {
            ctx.font = `600 ${px}px ${FACE}`; const lines = []; let line = '';
            for (const w of words) { const more = line ? `${line} ${w}` : w; if (line && ctx.measureText(more).width > wide) { lines.push(line); line = w; } else line = more; }
            lines.push(line);
            if ((lines.length <= rows && lines.every((l) => ctx.measureText(l).width <= wide)) || px < size * 0.2) return { px, lines: lines.slice(0, rows) };
        }
    }
    /** `wide`: how much wider than high a pixel of this picture lies on the book's cover, so that letters keep their shape. */
    function stampFront(ctx, title, color, x, w, H, squeeze) {
        ctx.save(); ctx.translate(x, 0); ctx.scale(squeeze, 1); const W = w / squeeze, m = W * 0.085, r = W * 0.012;
        ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = r * 0.8; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.lineWidth = r * 0.35; ctx.strokeRect(m + r * 2, m + r * 2, W - 2 * m - r * 4, H - 2 * m - r * 4);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const { px, lines } = setLines(ctx, title, W * 0.68, W * 0.115, 5), y = H * 0.36; lines.forEach((l, i) => ctx.fillText(l, W / 2, y + (i - (lines.length - 1) / 2) * px * 1.24));
        const d = W * 0.022, oy = Math.max(H * 0.62, y + lines.length * px * 0.62 + d * 3); ctx.beginPath(); ctx.moveTo(W / 2 - d, oy); ctx.lineTo(W / 2, oy - d * 1.5); ctx.lineTo(W / 2 + d, oy); ctx.lineTo(W / 2, oy + d * 1.5); ctx.closePath(); ctx.fill();
        for (const s of [-1, 1]) ctx.fillRect(W / 2 + (s > 0 ? d * 2 : -d * 2 - W * 0.12), oy - r * 0.25, W * 0.12, r * 0.5);
        ctx.restore();
    }
    /** Along the spine, its head at the top of the letters' line: readable as the book lies with its front cover up. */
    function stampSpine(ctx, title, color, x, w, H, squeeze) {
        ctx.save(); ctx.translate(x, 0); ctx.scale(squeeze, 1); const W = w / squeeze; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = Math.max(1, W * 0.02);
        for (const y of [0.055, 0.075, 0.925, 0.945]) { ctx.beginPath(); ctx.moveTo(0, H * y); ctx.lineTo(W, H * y); ctx.stroke(); }
        ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const { px, lines } = setLines(ctx, title, H * 0.76, Math.min(W * 0.52, H * 0.09), 1); if (px * 0.7 < W) ctx.fillText(lines[0], 0, 0);
        ctx.restore();
    }

    return { makeBookRig, coverMaterial, composeWrapTexture, setClothTone, solveWrapLayout, setSharpen, canvas2d, DEFAULTS };
});