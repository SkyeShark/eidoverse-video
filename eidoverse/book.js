// book.js — the video-repo adapters over BookCore (eidoverse/book_core.js).
//
// The rig itself — geometry, skinning, posing, page turning — lives in
// BookCore, engine-agnostic and shared verbatim with eidoverse-worlds. This
// file owns what is specific to THIS repo:
//
//   globalThis.makeBook(gltfOrScene, opts)   measure a book GLB into a spec
//       (the janus asset path — used by work/book_janus). Dimensions and the
//       wrap-U landmark are READ off the asset, never assumed; the returned
//       object keeps the pre-refactor API so existing scenes run unchanged.
//
//   globalThis.makeBookFromSpec(input, opts) build a book from DATA — no GLB.
//       input = {
//         size: { width, height, thickness },    // closed book, metres
//         pages?, openAt?,                       // leaf count / open-at-front
//         cover:  texture | { wrap, normal?, orm? } | { front?, back?, spine?, title? },
//                 each with color? (the cloth), finish? 'cloth' | 'leather' | 'paper', foil? '#rrggbb':
//                 what the art draws in that colour is stamped in metal leaf (without it the art is ink).
//                 title: stamped in leaf, foil's colour or gold, on a cover and a spine that have no picture.
//         lining?: texture | color,              // endpaper (plain span!)
//         edges?:  texture | color,              // block cut edges
//         spreads?: [texture|bytes|url ...],     // two-page scans, in order
//         pdf?: openPdf(...) | bytes | path | url, pdfPages?: [first, last],
//       }
//       Wherever it takes a picture it also takes (ctx, width, height) => {}, which draws one.
//       cover.height: {front?, back?, spine?} pictures or drawings of what stands up from the cloth (white: cover.relief metres);
//       cover.material: a NodeMaterial of your own for the case; cover.model: {front?, back?, spine?} 3D models that lie on the
//       case and move with it; cover.shell: false draws no boards at all, for models that are the whole cover.
//
//   book.direct([{at: 1, open: true, page: 7}, {at: 4, turn: 1}, {at: 6, page: 251}, {at: 10, shut: true}])
//       the whole performance by the second; see facade().
//
//   globalThis.openPdf(source)  -> {pages, size, title, outline, words(n), find(text), picture(n)}
//
//       A full arc-length `wrap` texture is used as-is. Given separate cover
//       images instead, the wrap is COMPOSED onto a canvas at the correct
//       arc-length layout (back | spine | front), so "any front cover jpg"
//       is enough to make a readable book.
//
//   TSL page glow — a hint of paper translucency via emissiveNode (plain
//       .emissive scalars do not bind on this NodeMaterial stack), driven by
//       each page's own map so print stays print. opts.pageGlow, 0 to 1.
//
//   const book = globalThis.makeBook(gltf);              // parsed by globalThis.GLTFLoader (tools-guides/assets.md)
//   book.layFlat();
//   await book.loadSpreads([...bytes]);
//   book.setOpen(1);
//   const show = await book.direct([{ at: 1, open: true }, { at: 4, turn: 1 }]);   // setup()
//   show.at(t);                                                                    // renderFrame(t)
//   // or by hand: book.setPage(3); book.poseTurn(0.5);

(function () {

    const PAGE_STOCK = [0.88, 0.87, 0.84];
    globalThis.BookCore?.setSharpen((t) => { t.anisotropy = 8; return t; });

    // Paper-translucency hook: the underside of a lifting page faces away
    // from every light and reads as a hole without it. Emissive from the
    // page's OWN map is the honest proxy; must be emissiveNode on this stack.
    function pageGlowHook(glow) {
        return (mat, tex) => {
            const stock = THREE.vec3(...PAGE_STOCK).mul(glow);
            mat.emissiveNode = tex ? THREE.texture(tex).mul(glow) : stock;
        };
    }

    async function decodeSpreads(list, shape = 1.4) {
        const out = [];
        for (const b of list) out.push(await asTexture(b, true, Math.round(1400 * shape), 1400));
        return out;
    }

    /** What a drawing function paints, as the bytes of a picture `w` by `h`, seen upright. Anything else is handed back as it is. */
    async function pictured(v, w, h) {
        if (typeof v !== 'function') return v;
        const { c, ctx } = globalThis.BookCore.canvas2d(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
        await v(ctx, c.width, c.height);
        return new Uint8Array(c.toBuffer('image/png'));
    }

    // ------------------------------------------------- models on the covers

    /** Places on the case for models of one's own: {front, back, spine}, each a Group whose origin is the middle of that panel's outer
     *  face, +x to its right and +y to the book's head as one looks at it from outside, +z out of the book; metres. They follow the
     *  boards through every pose, never squeezed (the spine's own bones are). `place()` after each pose. */
    function panels(rig) {
        const m = rig.metrics, bones = rig.caseBones, n = bones.length;
        const at = { back: [1, m.S_BEND0 / 6, 0], front: [n - 3, 0, 0], spine: [Math.round((n - 1 - 4 + 3) / 2), 0, 0] };
        const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
        // a bone: x along the unrolled case from the back's fore-edge to the front's, y into the book, z to the head
        const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), groups = {};
        for (const side of Object.keys(at)) { const g = groups[side] = new THREE.Group(); g.name = `cover_${side}`; g.matrixAutoUpdate = false; rig.root.add(g); }
        function place() {
            rig.root.updateWorldMatrix(true, true); _inv.copy(rig.root.matrixWorld).invert();
            for (const [side, [i, along]] of Object.entries(at)) {
                const g = groups[side]; _m.multiplyMatrices(_inv, bones[i].matrixWorld).decompose(_p, _q, _s);
                if (side === 'spine') {        // it bends: the middle of its bones' two directions there
                    const q = new THREE.Quaternion(); _m.multiplyMatrices(_inv, bones[i - 1].matrixWorld).decompose(new THREE.Vector3(), q, _s); _q.slerp(q, 0.5);
                }
                _p.add(new THREE.Vector3(along, 0, 0).applyQuaternion(_q));
                g.matrix.compose(_p, _q.multiply(turned), _s.set(1, 1, 1)); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true);
            }
        }
        return { groups, place };
    }

    /** A model as an Object3D: one already, a loaded GLB, or a GLB's bytes. */
    async function modelOf(v) {
        if (v instanceof Uint8Array || v instanceof ArrayBuffer) {
            const { buffer, byteOffset, byteLength } = v instanceof Uint8Array ? v : new Uint8Array(v);
            v = await new globalThis.GLTFLoader().parseAsync(buffer.slice(byteOffset, byteOffset + byteLength), '');
        }
        const o = v?.scene ?? v;
        if (!o?.isObject3D) throw new Error('[book] a cover model is an Object3D, a loaded GLB, its bytes, or a function that makes one');
        return o;
    }

    // How long things take by hand, seconds: a cover, a page, one of several pages turned in a row, a leap over many.
    const OPEN_SEC = 1.4, TURN_SEC = 0.9, HURRY_SEC = 0.5, leapSec = (sheets) => 1 + 0.5 * Math.min(1, sheets / 60);

    /** The steps of book.direct() as acts with their times, and the pose at any second: {spread, open: 0..1, side, air: {phase, sheets} or null}. */
    function planBook(steps, { from = {}, last, opening }) {
        const bad = (n, why) => { throw new Error(`[book.direct] step ${n + 1}: ${why}`); };
        const goal = (s, n, now) => {
            const to = s.page !== undefined ? opening(s.page) : s.opening ?? (s.turn !== undefined ? now + s.turn : now);
            if (!Number.isInteger(to) || to < 0 || to > last) bad(n, `there is no opening ${to}; this book has 0 to ${last}`); return to;
        };
        const firstOpen = steps.find((s) => s.open), start = from.page !== undefined || from.opening !== undefined ? goal(from, -1, 0) : firstOpen ? goal({ ...firstOpen, turn: undefined }, steps.indexOf(firstOpen), 0) : 0;
        let spread = start, open = !!from.open, side = 'front', free = 0; const acts = [], cues = [], shown = new Set([start]), round = (x) => +x.toFixed(3);
        const cover = (t, sec, a, b) => { acts.push({ t, sec, spread, side, a, b }); cues.push({ at: round(t), kind: b ? 'open' : 'close', sec: round(sec) }); free = t + sec; };
        const turn = (t, sec, to) => { const sheets = Math.abs(to - spread); acts.push({ t, sec, spread, to, side, sheets }); cues.push({ at: round(t), kind: sheets > 1 ? 'fan' : 'page', sec: round(sec) }); spread = to; shown.add(to); free = t + sec; };
        const go = (t, to, over) => {
            const far = Math.abs(to - spread); if (!far) return; if (far > 3) return turn(t, over ?? leapSec(far), to);
            const each = over ? over / far : far > 1 ? HURRY_SEC : TURN_SEC; for (let i = 0; i < far; i++) turn(t + i * each, each, spread + Math.sign(to - spread));
        };
        steps.forEach((s, n) => {
            if (!(s.at >= 0)) bad(n, 'it needs `at`, the second it begins'); if (s.over !== undefined && !(s.over > 0)) bad(n, '`over` is a number of seconds');
            const t = Math.max(s.at, free); if (t > s.at + 0.02) console.warn(`[book.direct] step ${n + 1} begins at ${t.toFixed(2)} s, not ${s.at}: the one before it takes that long`);
            if (s.shut) { if (!open) bad(n, 'the book is shut already'); side = s.shut === 'back' ? 'back' : 'front'; cover(t, s.over ?? OPEN_SEC, 1, 0); open = false; return; }
            const to = goal(s, n, spread);
            if (s.open) {
                if (open) bad(n, 'the book is open already');
                if (side === 'front') { spread = to; shown.add(to); }           // (shut, nobody sees it leaf)
                cover(t, s.over ?? OPEN_SEC, 0, 1); open = true; side = 'front'; go(free, to); return;
            }
            if (s.page === undefined && s.opening === undefined && s.turn === undefined) bad(n, 'it says nothing to do: open, shut, page, opening or turn');
            if (!open) bad(n, 'the book is shut; open it first'); go(t, to, s.over);
        });
        const ease = (x) => x * x * (3 - 2 * x), begun = { spread: start, open: from.open ? 1 : 0, side: 'front', air: null };
        function pose(t) {
            const act = acts.findLast((a) => a.t <= t); if (!act) return begun; const p = Math.min(1, (t - act.t) / act.sec);
            if (act.to === undefined) return { spread: act.spread, open: ease(act.a + (act.b - act.a) * p), side: act.side, air: null };
            if (p >= 1) return { spread: act.to, open: 1, side: 'front', air: null }; const back = act.to < act.spread;
            return { spread: Math.min(act.spread, act.to), open: 1, side: 'front', air: { phase: back ? 1 - p : p, sheets: act.sheets } };
        }
        return { pose, cues, duration: free, shown: [...shown] };
    }

    // Shared façade: the pre-refactor surface expected by scenes and probes.
    function facade(rig, { root, part, layFlat, gated, seatBox = rig.seatBox, pdf = null, first = 1, last = 0 }) {
        let on = null, rest = null; const lying = [];         // on: panels(), once a model is attached; lying: the corners of its meshes
        const m = rig.metrics, sizes = {
            front: { width: m.BOARD_LEN, height: 2 * m.HALF_H, thickness: m.BOARD_TH }, back: { width: m.BOARD_LEN, height: 2 * m.HALF_H, thickness: m.BOARD_TH },
            spine: { width: 2 * m.HALF_T, height: 2 * m.HALF_H, thickness: m.BOARD_TH, bulge: m.SPINE_D } };
        const _v = new THREE.Vector3();
        /** After each pose: the models go with their boards, and the book stands on whatever is lowest. */
        function settle() {
            on?.place(); if (rest === null) return;
            const up = root.parent ? root.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); let low = seatBox().min.y;
            root.updateWorldMatrix(true, true);
            for (const { mesh, corners } of lying) for (const c of corners) low = Math.min(low, _v.copy(c).applyMatrix4(mesh.matrixWorld).applyMatrix4(up).y);
            root.position.y += rest - low; root.updateMatrixWorld(true);
        }
        const posed = (f) => (...a) => { const out = f(...a); if (on || rest !== null) settle(); return out; };
        const setPage = posed(rig.setPage), opening = (p) => {
            if (!(p >= first && p <= last)) throw new Error(`[book] page ${p} is not bound in this book (${last ? `${first}-${last}` : 'it has no PDF'})`);
            return Math.floor((p - first + 1) / 2);
        };
        return {
            root, part, pdf,
            setOpen: posed(rig.setOpen),
            setPage,
            poseTurn: posed(rig.poseTurn),
            riffle: posed(rig.riffle),
            /** The opening on which a page of the PDF lies, as setPage counts them; pages count from 1, as in a PDF viewer. */
            opening,
            toPage: (p) => setPage(opening(p)),
            /** A performance: `steps` in their order, each `{at: second, …}` with one of
             *    open: true, and `page` (of the PDF) or `opening` to open it at      shut: true, or 'back': its back cover up
             *    page: 251 or opening: 4      turn: 1, -2 …, so many sheets on or back      `over`: how many seconds it takes
             *  It begins shut, or as `from` says ({page or opening, open: true}). A step waits for the one before it. Prints the pages it shows, and
             *  answers {at(t): poses the book for any second, in any order; cues, duration, save(path): its sounds, for book_sounds.py}. */
            async direct(steps, { from = {} } = {}) {
                const show = planBook(steps, { from, last: rig.maxPage, opening });
                await rig.prepare(...show.shown);
                const lay = (spread, k, side) => { if (side === 'back' && k < 1) rig.setOpen(1, 'back'); rig.setPage(spread); rig.setOpen(k, side); };
                const at = posed((t) => { const p = show.pose(t); lay(p.spread, p.open, p.side); if (p.air) rig.poseTurn(p.air.phase, p.air.sheets); });
                at(0);
                return { at, cues: show.cues, duration: show.duration, save: (path) => Deno.writeTextFileSync(path, JSON.stringify(show.cues, null, 1)) };
            },
            /** Prints the openings with these pages of the PDF, for scenes that show them. In setup(). */
            preparePages: (...pages) => rig.prepare(...new Set(pages.map(opening))),
            /** The panels a model can lie on, metres: {front, back, spine}, each {width, height, thickness}. */
            covers: sizes,
            /** Lays a model on a cover ('front', 'back', 'spine'), where it stays through every pose. Its origin comes to the middle of that panel's
             *  outer face: +x right, +y to the head, +z out of the book, metres. `fit`: it is centred, laid on its back and scaled into the panel. */
            async attach(side, model, { fit = false } = {}) {
                if (!sizes[side]) throw new Error(`[book] a model goes on 'front', 'back' or 'spine', not '${side}'`);
                const o = await modelOf(typeof model === 'function' ? await model(sizes[side]) : model);
                on ??= panels(rig);
                if (fit) {
                    const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(sizes[side].width / s.x, sizes[side].height / s.y);
                    const held = new THREE.Group(); held.add(o); o.position.sub(new THREE.Vector3(c.x, c.y, b.min.z)); held.scale.setScalar(k); on.groups[side].add(held);
                } else on.groups[side].add(o);
                o.traverse((x) => {
                    if (!x.isMesh) return; x.castShadow = x.receiveShadow = true; x.geometry.computeBoundingBox(); const { min, max } = x.geometry.boundingBox;
                    lying.push({ mesh: x, corners: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)) });
                });
                settle(); return o;
            },
            /** Stands the book on a table at height `y`, and keeps it there through every pose: on its case, or on what stands out from it. */
            restOn(y = 0) { rest = y; settle(); return root.position.y; },
            setSpread() { /* stack carries every spread; kept for compat */ },
            async loadSpreads(list) {
                return rig.setSpreadTextures(await decodeSpreads(list, m.BOARD_LEN / m.HALF_H));
            },
            update() { /* posed directly from the timeline */ },
            layFlat,
            seatBox,        // the shut case where root stands, in root's parent's space
            prepare: rig.prepare, still: rig.still, dispose: rig.dispose,
            pageMaterials: rig.pageMaterials,
            edgeMaterial: rig.edgeMaterial,
            codeSurfaces: gated ? (() => (gated() ? rig.codeSurfaces() : false))
                                : rig.codeSurfaces,
            caseMesh: rig.caseMesh, caseBones: rig.caseBones,
            leafField: rig.leafField,   // leaves are GPU-posed now — no per-leaf meshes

            frames: rig.frames, metrics: rig.metrics,
            get spreadCount() { return rig.spreadCount; },
            get openAmount() { return rig.openAmount; },
            get page() { return rig.page; },
            get maxPage() { return rig.maxPage; },
        };
    }

    /** The photograph every cloth cover is dyed by (book_materials/SOURCES.md), read once. Without it covers are dyed evenly. */
    let tone = null;
    const clothTone = () => (tone ??= (async () => globalThis.BookCore.setClothTone(THREE, await Deno.readFile('eidoverse/assets/book_materials/cloth_tone.jpg')))().catch((e) => console.warn(`[book] the photograph of cloth could not be read: ${e.message}`)));

    // ------------------------------------------------------------ GLB path

    /** A model's own cover maps in the rig's cover material: the relief of its cloth and lettering, metal that shines unevenly, rubbed edges. */
    function covered(m, color) {
        if (!m.map || !m.normalMap || !(m.metalnessMap || m.roughnessMap)) return m;
        const cloth = color ?? clothOf(m.map); if (!cloth) return m;
        void clothTone(); return Object.assign(globalThis.BookCore.coverMaterial(THREE, THREE, { map: m.map, relief: m.normalMap, orm: m.metalnessMap || m.roughnessMap, color: cloth, finish: 'cloth', imageUp: -1 }), { name: m.name });
    }
    /** The colour of a wrap's own cloth, for the boards' edges, where no picture lies: its mean along the outer edge of the back cover. Null for
     *  a picture whose bytes can't be read. */
    function clothOf(map) {
        const { data, width: w, height: h } = map.image ?? {}; if (!data || data.length !== w * h * 4) return null;
        const sum = [0, 0, 0]; let n = 0;
        for (let y = Math.floor(h * 0.2); y < h * 0.8; y += 2) for (let x = Math.floor(w * 0.02); x < w * 0.08; x += 2) { const at = (y * w + x) * 4; for (let c = 0; c < 3; c++) sum[c] += data[at + c]; n++; }
        return new THREE.Color().setRGB(...sum.map((v) => v / n / 255), THREE.SRGBColorSpace);
    }

    globalThis.makeBook = function makeBook(gltfOrScene, opts = {}) {
        const root = gltfOrScene.scene ? gltfOrScene.scene : gltfOrScene;
        root.updateMatrixWorld(true);

        const part = {}, matByName = {};
        root.traverse((o) => {
            if (o.isMesh) {
                const mn = o.material && o.material.name;
                if (mn && !matByName[mn]) matByName[mn] = o.material;
                if (o.name && !part[o.name]) part[o.name] = o;
            }
        });
        root.traverse((o) => {              // named nodes wrapping primitives
            if (o.isMesh || !o.name || part[o.name]) return;
            let f = null; o.traverse((c) => { if (!f && c.isMesh) f = c; });
            if (f) part[o.name] = f;
        });
        for (const n of ['board_front', 'board_back']) {
            if (!part[n]) throw new Error('[makeBook] missing ' + n);
        }

        // ---- measure, never assume ----------------------------------------
        const bbAll = new THREE.Box3().setFromObject(root);
        const bbBack = new THREE.Box3().setFromObject(part.board_back);
        const halfT = Math.max(Math.abs(bbAll.min.z), Math.abs(bbAll.max.z));
        const halfH = Math.max(Math.abs(bbAll.min.y), Math.abs(bbAll.max.y));
        const jointX = -bbBack.min.x;
        const foreX = bbBack.max.x;

        // The spine piece answers two different questions — how far the cloth
        // runs flat past the board (the French groove lip) and how far it then
        // bulges (the round) — and they must not be conflated.
        let lip = 0.005, round = 0.003;
        if (part.spine) {
            const g = part.spine.geometry.attributes.position;
            let maxAll = 0, maxAtEdge = 0;
            for (let i = 0; i < g.count; i++) {
                const cx = -g.getX(i), cz = Math.abs(g.getZ(i));
                if (cx > maxAll) maxAll = cx;
                if (cz > halfT * 0.95 && cx > maxAtEdge) maxAtEdge = cx;
            }
            lip = Math.max(0.0005, maxAtEdge - jointX);
            round = Math.max(0.001, maxAll - maxAtEdge);
        }

        // Wrap-U at the joint: read off the asset's own UVs (recomputing it
        // from lengths is how the spine artwork once came out stretched).
        let uJoint = 0.4573;
        {
            const uv = part.board_back.geometry.attributes.uv;
            if (uv) {
                let m = 0;
                for (let i = 0; i < uv.count; i++) m = Math.max(m, uv.getX(i));
                if (m > 0.2 && m < 0.5) uJoint = m;
            }
        }

        console.log(`[makeBook] case halfT=${halfT.toFixed(4)} halfH=${halfH.toFixed(4)} `
            + `board=${(jointX + foreX).toFixed(4)} joint=${jointX.toFixed(4)} `
            + `lip=${lip.toFixed(4)} round=${round.toFixed(4)} uJoint=${uJoint.toFixed(4)}`);

        // a PDF for its pages: what openPdf() answered (this function doesn't wait for anything)
        if (opts.pdf && !opts.pdf.isPdfBook) throw new Error('[makeBook] pdf: give it what openPdf() answers, `pdf: await openPdf(...)`');
        const [first, last] = opts.pdf ? spanOf(opts.pdf, opts.pdfPages) : [1, 0];

        const rig = globalThis.BookCore.makeBookRig(THREE, {
            boardLen: jointX + foreX, jointX, foreX,
            halfH, halfT, lip, round, uJoint,
            pages: opts.pages ?? (opts.pdf ? leavesFor(last - first + 1) : 26),
            openAt: opts.openAt ?? 1,
            angle: opts.angle ?? 180,
            pageAngle: opts.pageAngle ?? 179,
        }, {
            cloth: covered(matByName['case_cloth'] || part.board_front.material, opts.color),
            lining: matByName['case_inner'],
            edge: matByName['page_edges'],
            spread: matByName['page_spread'],
        }, {
            onPageFace: pageGlowHook(opts.pageGlow ?? 0.12),
            log: (m) => console.log(m),
        });

        // The rig rides inside the GLB root; source pieces stay (scene code
        // measures them to seat the book) but never draw.
        root.add(rig.root);
        const HIDE = ['board_front', 'board_back', 'spine',
                      'block_left', 'block_right', 'page_left', 'page_right'];
        root.traverse((o) => {
            const n = o.name || '';
            if (HIDE.some((h) => n === h || n.startsWith(h + '_'))) {
                o.visible = false;
                o.traverse((c) => { c.visible = false; });
            }
        });

        if (opts.pdf) rig.setSpreadSource(pdfSpreadSource(opts.pdf, first, last, opts.pdfPageHeight ?? 1200, '#f4f1e8'));
        return facade(rig, {
            root, part, pdf: opts.pdf ?? null, first, last,
            layFlat() {
                root.rotation.set(-Math.PI / 2, 0, 0);   // model thickness is +z
                root.updateMatrixWorld(true);
                return root;
            },
            gated: () => (opts.code || globalThis.__CODE_SURFACES),
            seatBox() { root.updateMatrix(); return rig.seatBox().applyMatrix4(root.matrix); },
        });
    };

    // ----------------------------------------------------------- spec path

    async function asTexture(v, srgb, w = 1024, h = 1024) {
        if (v?.isTexture) return v;
        return globalThis.loadImageTexture(await pictured(v, w, h), { srgb });
    }

    /** Pictures of height (black: the cloth's own level, white: `up` metres above it) as the slopes the cover material adds to its weave. */
    async function reliefOf(pictures, { uJoint, panel, joint, up, wide, high }) {
        const flat = await globalThis.BookCore.composeWrapTexture(THREE, { front: pictures.front, back: pictures.back, spine: pictures.spine, wrap: pictures.wrap, color: '#000000', foil: '#00ff00', panel, joint }, uJoint);      // (with a foil it hands out bytes; no grey is that green)
        const { data: px, width: W, height: H } = flat.image, h = new Float32Array(W * H), d = new Uint8Array(W * H * 4);
        for (let i = 0; i < h.length; i++) h[i] = px[i * 4] / 255 * up;
        // leather or cloth drawn over an edge rounds it, about as far as it is high: a running mean, twice each way
        for (const [count, length, step, next, r] of [[H, W, 1, W, Math.round(up * 0.4 * W / wide)], [W, H, W, 1, Math.round(up * 0.4 * H / high)]]) {
            if (r < 1) continue; const line = new Float32Array(length);
            for (let pass = 0; pass < 2; pass++) for (let c = 0, o = 0; c < count; c++, o += next) {
                for (let i = 0, k = o; i < length; i++, k += step) line[i] = h[k];
                const get = (i) => line[Math.min(length - 1, Math.max(0, i))]; let sum = 0; for (let i = -r; i <= r; i++) sum += get(i);
                for (let i = 0, k = o; i < length; i++, k += step) { h[k] = sum / (2 * r + 1); sum += get(i + r + 1) - get(i - r); }
            }
        }
        // the rows run head down, as the wrap does; the texture is turned over when it is uploaded, so v runs against them
        const at = (x, y) => h[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))], kx = W / wide / 2, ky = H / high / 2, byte = (v) => Math.round(Math.min(1, Math.max(0, v * 0.5 + 0.5)) * 255);
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { d[i] = byte((at(x - 1, y) - at(x + 1, y)) * kx); d[i + 1] = byte((at(x, y + 1) - at(x, y - 1)) * ky); d[i + 2] = 255; d[i + 3] = 255; }
        flat.dispose(); return Object.assign(new THREE.DataTexture(d, W, H, THREE.RGBAFormat), { flipY: true, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
    }

    function flatCanvasTexture(color, w = 8, h = 8) {
        const { c, ctx } = globalThis.BookCore.canvas2d(w, h);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }

    // ------------------------------------------------------------------ PDFs
    // eidoverse/book_pdf.py reads and draws them (pymupdf: pdf.js can't paint standard fonts here). What it drew is kept under
    // eidoverse/assets/cache/book_pdf by the file's own hash, so a second render of the scene begins at once.

    const READER = 'eidoverse/book_pdf.py', KEPT = 'eidoverse/assets/cache/book_pdf';
    const run = async (py, args) => { try { return await new Deno.Command(py, { args, stdout: 'piped', stderr: 'piped' }).output(); } catch { return null; } };
    let python = null;
    /** The Python that has pymupdf: BOOK_PYTHON, or the first of the usual names. */
    const findPython = () => (python ??= (async () => {
        const named = Deno.env.get('BOOK_PYTHON'), names = named ? [named] : ['python', 'python3', 'py'];
        for (const py of names) if ((await run(py, ['-c', 'import pymupdf']))?.success) return py;
        python = null; throw new Error(`[book] reading a PDF needs Python with pymupdf (pip install pymupdf); tried ${names.join(', ')}. BOOK_PYTHON names another one.`);
    })());
    async function read(args) {
        const out = await run(await findPython(), [READER, ...args]);
        if (!out?.success) throw new Error(`[book] ${new TextDecoder().decode(out?.stderr ?? new Uint8Array()).trim().slice(-400)}`);
        return new TextDecoder().decode(out.stdout);
    }
    const there = async (path) => { try { return await Deno.stat(path); } catch { return null; } };

    /** A PDF to look into and to bind: `source` is an asset's bytes, a path or an https address. Pages count from 1.
     *  {pages, size: {width, height} metres of its first page, title, outline: [{title, page, level}], words(n), find(text) -> [{page, around}],
     *   await picture(n, {height}) -> the bytes of a picture, good wherever this file takes one} */
    globalThis.openPdf = async function openPdf(source) {
        if (source?.isPdfBook) return source;
        let bytes = source;
        if (typeof source === 'string') {
            if (/^https?:/.test(source)) {
                const r = await fetch(source); if (!r.ok) throw new Error(`[book] ${source} answered ${r.status}`);
                bytes = new Uint8Array(await r.arrayBuffer());
            } else bytes = await Deno.readFile(source).catch(() => { throw new Error(`[book] there is no PDF at ${source}`); });
        }
        if (bytes instanceof ArrayBuffer) bytes = new Uint8Array(bytes);
        if (!(bytes instanceof Uint8Array)) throw new Error('[book] openPdf takes a PDF\'s bytes (ASSETS.x), its path or its address');
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 10).map((b) => b.toString(16).padStart(2, '0')).join(''), dir = `${KEPT}/${hash}`, file = `${dir}/book.pdf`;
        await Deno.mkdir(dir, { recursive: true });
        /** Written beside its place and moved there: a render that is stopped, or two at once, never leave half a thing. */
        const keep = async (path, make) => {
            if (await there(path)) return; const part = `${path}.${crypto.randomUUID().slice(0, 8)}.part`; await make(part);
            try { await Deno.rename(part, path); } catch (e) { await Deno.remove(part, { recursive: true }); if (!(await there(path))) throw e; }
        };
        await keep(file, (part) => Deno.writeFile(part, bytes));
        await keep(`${dir}/about.json`, async (part) => Deno.writeTextFile(part, await read([file, '--json'])));
        const { words, ...about } = JSON.parse(await Deno.readTextFile(`${dir}/about.json`)), flat = (t) => t.replace(/\s+/g, ' ').trim();
        const real = (n) => { if (!(Number.isInteger(n) && n >= 1 && n <= about.pages)) throw new Error(`[book] page ${n}: this PDF has pages 1 to ${about.pages}`); return n; };
        const name = (n) => `p_${String(n).padStart(5, '0')}.png`;
        return {
            isPdfBook: true, ...about,
            words: (n) => words[real(n) - 1],
            find(text) {
                const want = flat(text).toLowerCase(); if (!want) return [];
                return words.flatMap((w, i) => { const t = flat(w), at = t.toLowerCase().indexOf(want); return at < 0 ? [] : [{ page: i + 1, around: t.slice(Math.max(0, at - 80), at + want.length + 80) }]; });
            },
            async picture(n, { height = 2000 } = {}) {
                real(n); const path = `${dir}/one_${Math.round(height)}_${name(n)}`;
                await keep(path, async (part) => { const to = `${part}.d`; await read([file, '--draw', to, String(Math.round(height)), '--pages', String(n)]); await Deno.rename(`${to}/${name(n)}`, part); await Deno.remove(to, { recursive: true }); });
                return Deno.readFile(path);
            },
            /** Every page drawn `height` pixels high: (n) -> the path of its picture. */
            async drawn(height) { const to = `${dir}/pages_${Math.round(height)}`; await keep(to, (part) => read([file, '--draw', part, String(Math.round(height))])); return (n) => `${to}/${name(n)}`; },
        };
    };

    /** Pages `first` to `last` of a PDF as the rig's openings: the first is a right-hand page, with the inside of the cover on its left. */
    function pdfSpreadSource(pdf, first, last, pageH, paper) {
        const drawn = pdf.drawn(pageH); drawn.catch(() => {});                 // (whoever asks for a page hears of it)
        const pageImg = async (n) => (n < first || n > last ? null : globalThis.loadCanvasImage(await Deno.readFile((await drawn)(n))));
        const get = async (i) => {
            const [li, ri] = await Promise.all([pageImg(first + 2 * i - 1), pageImg(first + 2 * i)]), ref = ri || li;
            if (!ref) return null;
            const pw = ref.width, ph = ref.height, { c, ctx } = globalThis.BookCore.canvas2d(pw * 2, ph);
            ctx.fillStyle = paper; ctx.fillRect(0, 0, pw * 2, ph);
            // a page of another shape than its neighbour stands in the middle of its leaf
            [li, ri].forEach((im, k) => { if (!im) return; const z = Math.min(pw / im.width, ph / im.height), w = im.width * z, h = im.height * z; ctx.drawImage(im, k * pw + (pw - w) / 2, (ph - h) / 2, w, h); });
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
            return t;
        };
        return { count: Math.floor((last - first + 1) / 2) + 1, get, pages: last - first + 1, drawn };
    }
    /** The span of a PDF to bind, from `pdfPages`: [first, last]. */
    function spanOf(pdf, given) {
        const first = given?.[0] ?? 1, last = Math.min(pdf.pages, given?.[1] ?? pdf.pages);
        if (!(first >= 1 && first <= last)) throw new Error(`[book] pdfPages ${JSON.stringify(given)}: this PDF has pages 1 to ${pdf.pages}`); return [first, last];
    }
    const BIND_LEAVES = 502, leavesFor = (pages) => Math.max(12, Math.min(BIND_LEAVES, Math.ceil(pages / 2) + 2));      // binds 1,000 pages

    globalThis.makeBookFromSpec = async function makeBookFromSpec(input, opts = {}) {
        const { openAt = 1 } = input;
        // a PDF loads FIRST so the body can be honest about it: thickness
        // defaults to what that many pages of real paper measures (~0.10mm
        // a LEAF = 0.05mm a page, plus boards) — a 350-pager is a normal
        // ~26mm novel; fat tomes take 1000+ pages. Thickness counts only
        // pages the binding holds (BIND_PAGES) so an over-cap document
        // cannot wear a body its binding doesn't have.
        const BIND_PAGES = (BIND_LEAVES - 2) * 2;
        let pdfSource = null;
        const pdf = input.pdf ? await globalThis.openPdf(input.pdf) : null, [first, last] = pdf ? spanOf(pdf, input.pdfPages) : [1, 0];
        if (pdf) { pdfSource = pdfSpreadSource(pdf, first, last, input.pdfPageHeight ?? 1200, '#f4f1e8'); await pdfSource.drawn; }
        // a PDF knows how large its pages are; the boards stand out round them (SQUARE, a fore-edge's and both ends')
        const SQUARE = [0.0047, 0.012], page = pdf ? pdf.size : null, shape = page ? page.width / page.height : 0, given = input.size ?? {};
        const pageH = page && (given.height ? given.height - SQUARE[1] : given.width ? (given.width - SQUARE[0]) / shape : page.height);
        const size = {
            width: given.width ?? (page ? pageH * shape + SQUARE[0] : 0.14),
            height: given.height ?? (page ? pageH + SQUARE[1] : 0.2),
            thickness: input.size?.thickness
                ?? (pdfSource ? Math.min(0.08, Math.max(0.012, 0.008 + Math.min(pdfSource.pages, BIND_PAGES) * 0.00005))
                : input.spreads?.length
                    ? Math.min(0.08, Math.max(0.01, 0.008 + input.spreads.length * 2 * 0.00005))
                    : null),
        };
        if (!size.width || !size.height || !size.thickness)
            throw new Error('[makeBookFromSpec] size {width, height, thickness} required');
const pages = input.pages
            ?? (pdfSource ? leavesFor(pdfSource.pages)
            : input.spreads?.length ? input.spreads.length + 1 : 26);

        const boardTh = input.boardTh ?? 0.0025;
        const lip = input.lip ?? Math.max(0.003, size.thickness * 0.21);
        const round = input.round ?? Math.max(0.0015, size.thickness * 0.09);
        const halfT = size.thickness / 2;
        const halfH = size.height / 2;
        const boardLen = size.width;

        const uJoint = input.uJoint
            ?? globalThis.BookCore.solveWrapLayout({ boardLen, lip, round, halfT });

        // ---- materials ------------------------------------------------------
        const Mat = THREE.MeshStandardNodeMaterial || THREE.MeshStandardMaterial;
        const mat = (o) => Object.assign(new Mat(), o);

        // A wrap with maps of its own is laid on as authored (upright: flipY off). Everything else is composed,
        // which also finds the metal leaf.
        const given3d = input.cover?.model, cover = input.cover?.isTexture ? input.cover : { ...(input.cover || {}) };
        const HIGH = 1380, panel = { front: [HIGH * boardLen / size.height, HIGH], back: [HIGH * boardLen / size.height, HIGH], spine: [HIGH * (1 - 2 * uJoint) / uJoint * (boardLen + lip) / size.height, HIGH], wrap: [HIGH * (boardLen + lip) / uJoint / size.height, HIGH] };
        const drawnOn = async (o) => { const out = { ...o }; for (const [k, [w, h]] of Object.entries(panel)) if (typeof o?.[k] === 'function') out[k] = await pictured(o[k], w, h); return out; };
        if (!cover.isTexture) Object.assign(cover, await drawnOn(cover));
        const color = cover.color || '#8a1420', finish = cover.finish || 'cloth';
        // (loadImageTexture turns a picture over unless it is told not to; the case's own coordinates begin at the head, as a GLB's do)
        const upright = async (v, srgb) => { if (!v) return null; if (!v.isTexture) return globalThis.loadImageTexture(v, { srgb, flipY: false }); if (v.flipY) { v.flipY = false; v.needsUpdate = true; } return v; };
        const authored = cover.isTexture ? cover : cover.wrap && (cover.normal || cover.orm || cover.wrap.isTexture) ? await upright(cover.wrap, true) : null;
        const map = authored ? authored
            : cover.wrap || cover.front || cover.back || cover.spine || cover.title
                ? await globalThis.BookCore.composeWrapTexture(THREE, { ...cover, color, echo: true, panel: boardLen / size.height, joint: lip / (boardLen + lip) }, uJoint) : null;

        const liningTex = input.lining?.isTexture ? input.lining
            : input.lining && typeof input.lining !== 'string' ? await asTexture(input.lining, true, HIGH * (2 * boardLen + size.thickness) / size.height, HIGH)
            : flatCanvasTexture(typeof input.lining === 'string' ? input.lining : '#efe9dc');
        const edgeTex = input.edges?.isTexture ? input.edges
            : input.edges && typeof input.edges !== 'string' ? await asTexture(input.edges, true, 2048, 256)
            : flatCanvasTexture(typeof input.edges === 'string' ? input.edges : '#ddd8ca');

        // Rims and turn-ins are the cover's own cloth in cover.color; a cover.trim texture covers them instead.
        if (finish === 'cloth') await clothTone();
        const raised = cover.height ? await reliefOf(await drawnOn(cover.height), { uJoint, panel: boardLen / size.height, joint: lip / (boardLen + lip), up: cover.relief ?? 0.0006, wide: (boardLen + lip) / uJoint, high: size.height }) : null;
        const seed = [...`${cover.title ?? ''}${color}${pages}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
        const cloth = globalThis.BookCore.coverMaterial(THREE, THREE, { map, color, finish, seed, relief: raised ?? await upright(cover.normal, false), raised: !!raised, orm: await upright(cover.orm, false), imageUp: raised ? 1 : -1 });
        cloth.name = 'case_cloth';
        const own = typeof cover.material === 'function' ? await cover.material({ map, color: new THREE.Color(color), size }) : cover.material;
        const materials = {
            cloth: own ?? cloth,
            lining: mat({ map: liningTex, roughness: 0.94, name: 'case_inner' }),
            edge: mat({ map: edgeTex, roughness: 0.92, name: 'page_edges' }),
            spread: mat({ roughness: 0.9, color: new THREE.Color(input.paper || '#ffffff'), name: 'page_spread' }),
            ...(cover.trim ? { trim: mat({ map: await asTexture(cover.trim, true), roughness: 0.9, name: 'case_trim' }) } : {}),
        };

        const rig = globalThis.BookCore.makeBookRig(THREE, {
            boardLen, halfH, halfT, boardTh, lip, round, uJoint,
            liningFit: true, bandColors: ['#efe6cf', color],
            pages, openAt,
            angle: opts.angle ?? 180, pageAngle: opts.pageAngle ?? 179,
        }, materials, {
            onPageFace: pageGlowHook(opts.pageGlow ?? 0.12),
            log: (m) => console.log(m),
        });

        const book = facade(rig, {
            root: rig.root, part: {},
            layFlat: rig.layFlat, pdf, first, last,
            gated: () => (opts.code || globalThis.__CODE_SURFACES),
        });
        if (pdfSource) rig.setSpreadSource(pdfSource);
        else if (input.spreads?.length) await book.loadSpreads(input.spreads);
        if (cover.shell === false) for (const k of [0, 2]) { const own = rig.caseMesh.material[k]; rig.caseMesh.material[k] = Object.assign(own.clone(), { visible: false }); }
        for (const side of ['front', 'back', 'spine']) if (given3d?.[side]) await book.attach(side, given3d[side], { fit: Array.isArray(given3d.fit) ? given3d.fit.includes(side) : !!given3d.fit });
        return book;
    };
})();
