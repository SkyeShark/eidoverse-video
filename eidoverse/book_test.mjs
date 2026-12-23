// The books without a renderer: what book.direct() plans, how its poses follow one another, PDFs, covers with models, the pages' numbers.
//   deno test --no-check --allow-all --unstable-webgpu --node-modules-dir=manual --no-lock eidoverse/book_test.mjs      (from the repository's root; PDFs need pymupdf)
import * as WEBGPU from 'npm:three@0.184.0/webgpu';
import * as TSL from 'npm:three@0.184.0/tsl';
import * as canvas from 'npm:@napi-rs/canvas@0.1.69';
import { Buffer } from 'node:buffer';

const THREE = globalThis.THREE = { ...WEBGPU, ...TSL };
globalThis.OffscreenCanvas = class { constructor(w, h) { return Object.assign(canvas.createCanvas(w, h), {}); } };
globalThis.document ??= { createElement: () => canvas.createCanvas(8, 8) };
globalThis.loadCanvasImage = (b) => canvas.loadImage(Buffer.from(b));
globalThis.loadImageTexture = async (b, o = {}) => {
    const im = await canvas.loadImage(Buffer.from(b)), c = canvas.createCanvas(im.width, im.height), g = c.getContext('2d');
    if (o.flipY !== false) { g.translate(0, im.height); g.scale(1, -1); } g.drawImage(im, 0, 0);
    return new THREE.DataTexture(new Uint8Array(g.getImageData(0, 0, im.width, im.height).data), im.width, im.height);
};
const log = console.log; console.log = () => {};
for (const f of ['book_core.js', 'book.js']) (0, eval)(Deno.readTextFileSync(new URL(f, import.meta.url)));
console.log = log;

const ok = (v, why) => { if (!v) throw new Error(why); };
const same = (a, b, why) => ok(JSON.stringify(a) === JSON.stringify(b), `${why}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
const said = async (f) => { try { await f(); } catch (e) { return e.message; } return 'nothing'; };
const quiet = async (f) => { const { log, warn } = console, heard = []; console.log = () => {}; console.warn = (...a) => heard.push(a.join(' ')); try { return [await f(), heard]; } finally { Object.assign(console, { log, warn }); } };
const blank = (n) => Array.from({ length: n }, () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); return t; });
const make = async (o = {}) => (await quiet(() => makeBookFromSpec({ size: { width: 0.14, height: 0.21, thickness: 0.024 }, spreads: blank(60), cover: { color: '#224466', finish: 'leather' }, ...o })))[0];
const near = (a, b, e, why) => ok(Math.abs(a - b) <= e, `${why}: ${a}, not ${b}`);
/** Where a book is drawn: its case's bones and the sheets lying uppermost, in the world. */
const drawn = (book) => { book.root.updateWorldMatrix(true, true); const v = new THREE.Vector3(); return book.caseBones.flatMap((b) => b.getWorldPosition(v).toArray()); };

Deno.test('a performance opens, turns, leaps and shuts, and its sounds say when', async () => {
    const book = await make(), show = await book.direct([{ at: 1, open: true, opening: 4 }, { at: 3, turn: 1 }, { at: 5, turn: 2 }, { at: 7, opening: 40 }, { at: 9, turn: -1 }, { at: 11, shut: true }]);
    show.at(0); same([book.page, book.openAmount], [4, 0], 'before it begins'); show.at(2.9); same([book.page, book.openAmount], [4, 1], 'open');
    show.at(4.5); same(book.page, 5, 'a sheet on'); show.at(6.9); same(book.page, 7, 'two more'); show.at(8.9); same(book.page, 40, 'the leap'); show.at(10.5); same(book.page, 39, 'one back'); show.at(99); same([book.page, book.openAmount], [39, 0], 'shut');
    same(show.cues.map((c) => c.kind).join(), 'open,page,page,page,fan,page,close', 'sounds'); near(show.duration, 12.4, 1e-6, 'its length');
});
Deno.test('any second can be asked for in any order: a still is the film\'s own frame', async () => {
    const steps = [{ at: 0.2, open: true, opening: 3 }, { at: 2, turn: 1 }, { at: 3.2, opening: 30 }, { at: 5, shut: 'back' }, { at: 7, open: true }, { at: 8.6, turn: -1 }], a = await make(), b = await make(), film = await a.direct(steps), jump = await b.direct(steps), seen = new Map();
    for (let t = 0; t <= 10; t += 0.25) { film.at(t); seen.set(t, drawn(a)); }
    for (const t of [9, 0.5, 6.25, 2.5, 5.5, 3.75, 7.5, 0, 10]) { jump.at(t); const x = drawn(b), y = seen.get(t); ok(x.every((v, i) => Math.abs(v - y[i]) < 1e-6), `second ${t} looks different when it is jumped to`); }
});
Deno.test('nothing hops: from one frame to the next the case moves by millimetres', async () => {
    const book = await make(); book.layFlat(); book.restOn(0); const show = await book.direct([{ at: 0.1, open: true, opening: 20 }, { at: 2, opening: 45 }, { at: 4, shut: 'back' }, { at: 6, open: true }]); let last = null;
    for (let t = 0; t < 7.6; t += 1 / 60) { show.at(t); const now = drawn(book); if (last) { const most = Math.max(...now.map((v, i) => Math.abs(v - last[i]))); ok(most < 0.012, `at ${t.toFixed(2)} s it hops ${(most * 1000).toFixed(1)} mm`); } last = now; }
});
Deno.test('a step that comes too early waits, and says so; what cannot be done is refused in words', async () => {
    const book = await make(), [show, heard] = await quiet(() => book.direct([{ at: 0, open: true }, { at: 0.5, turn: 1 }]));
    near(show.cues[1].at, 1.4, 1e-6, 'the turn waits for the cover'); ok(/step 2 begins at 1\.40/.test(heard.join()), 'it is said');
    for (const [steps, why] of [[[{ at: 0, turn: 1 }], /shut; open it first/], [[{ at: 0, open: true }, { at: 2, opening: 900 }], /no opening 900/], [[{ open: true }], /needs `at`/], [[{ at: 0, shut: true }], /shut already/], [[{ at: 0, open: true }, { at: 2 }], /nothing to do/], [[{ at: 0, open: true, page: 3 }], /has no PDF/]]) ok(why.test(await said(() => book.direct(steps))), `${JSON.stringify(steps)}: ${await said(() => book.direct(steps))}`);
});
Deno.test('a PDF: what it is, its words, its own page numbers, bound whole and in part, as large as its paper', async () => {
    const pdf = await openPdf('eidoverse/examples/book/raven.pdf'); same([pdf.pages, pdf.title, pdf.outline.length], [10, 'The Raven', 9], 'what it is');
    same(pdf.find('STATELY  raven').map((h) => h.page), [9], 'found'); ok(/midnight dreary/.test(pdf.words(3)), 'words'); ok(/1 to 10/.test(await said(() => pdf.words(11))) && /no PDF at/.test(await said(() => openPdf('none.pdf'))), 'refusals');
    const whole = await make({ pdf, spreads: undefined, size: undefined }), part = await make({ pdf, pdfPages: [3, 10], spreads: undefined });
    same([1, 2, 3, 4, 10].map(whole.opening), [0, 1, 1, 2, 5], 'openings'); same([3, 4, 5].map(part.opening), [0, 1, 1], 'openings of a part'); near(whole.covers.front.width, 0.12488 + 0.0047, 1e-4, 'as wide as its paper and the boards\' edge');
    const show = await whole.direct([{ at: 0, open: true, page: 3 }, { at: 2, page: 9 }]); show.at(9); same(whole.page, 4, 'by page number');
});
Deno.test('models lie on the outside of their covers, the right way up, and the book stands on what sticks out', async () => {
    const mark = () => { const g = new THREE.Group(); for (const [n, x, y, z] of [['o', 0, 0, 0], ['x', 0.05, 0, 0], ['y', 0, 0.05, 0], ['z', 0, 0, 0.004]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1e-4, 1e-4, 1e-4)); m.name = n; m.position.set(x, y, z); g.add(m); } return g; };
    const book = await make({ cover: { color: '#224466', finish: 'leather', model: { front: mark(), back: mark(), spine: mark() } } }); book.layFlat(); book.restOn(0.5);
    const at = (side) => { book.root.updateWorldMatrix(true, true); const g = book.root.getObjectByName(`cover_${side}`), p = (n) => g.getObjectByName(n).getWorldPosition(new THREE.Vector3()), o = p('o'); return ['x', 'y', 'z'].map((n) => p(n).sub(o).normalize().toArray().map((v) => Math.round(v) + 0)); };
    same(at('front'), [[1, 0, 0], [0, 0, -1], [0, 1, 0]], 'front: right, head, up'); same(at('back'), [[-1, 0, 0], [0, 0, -1], [0, -1, 0]], 'back: seen from below'); same(at('spine'), [[0, 1, 0], [0, 0, -1], [-1, 0, 0]], 'spine: looks left');
    const low = () => { let y = Infinity; book.root.traverse((m) => { if (m.isMesh && 'oxyz'.includes(m.name) && m.name) y = Math.min(y, m.getWorldPosition(new THREE.Vector3()).y); }); return y; };
    for (const [k, side] of [[0, 'front'], [0.5, 'front'], [1, 'front'], [0, 'back']]) { book.setOpen(1, side); book.setOpen(k, side); near(low(), 0.5, 1.2e-4, `stands on its studs, ${side} ${k}`); }
    ok(/'front', 'back' or 'spine'/.test(await said(() => book.attach('top', mark()))), 'no such cover');
});
Deno.test('a whole wrap with maps of its own lies as it is printed: its head at the head', async () => {
    const c = canvas.createCanvas(64, 32), g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#00f'; g.fillRect(0, 16, 64, 16); const png = new Uint8Array(c.toBuffer('image/png'));
    const book = await make({ cover: { wrap: png, normal: png, orm: png, color: '#224466' } }), { image } = book.caseMesh.userData.book.map, uv = book.caseMesh.geometry.attributes.uv, pos = book.caseMesh.geometry.attributes.position;
    let head = 0; for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > pos.getZ(head)) head = i;             // the unrolled case: z runs to the head
    const row = Math.min(31, Math.floor(uv.getY(head) * 32)); same([image.data[row * 64 * 4], image.data[row * 64 * 4 + 2]], [255, 0], 'the colour at the head');
});
