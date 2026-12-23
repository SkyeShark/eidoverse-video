# Books, covers, spreads and PDFs

[Main instructions](../AGENTS.md) · [Tool inventory](../docs/TOOLS.md)

The renderer injects `BookCore` and the two scene adapters in `book.js`.
Use `makeBookFromSpec` for a book defined by dimensions and images. It is async.
Use `makeBook(gltf)` for a compatible authored book asset; it expects named
`board_front` and `board_back` meshes, not an arbitrary rectangular GLB.

```js
// In setup(); cover_front and spread_0 are declared image assets.
const book = await makeBookFromSpec({
  size: {width: 0.16, height: 0.23, thickness: 0.025},
  cover: {front: ASSETS.cover_front, color: '#264f54'},
  spreads: [ASSETS.spread_0]
});
_s.add(book.root);
book.layFlat();
book.setOpen(1);
```

## Design the cover

Four ways, from the least work to the most freedom; they go together in one book.

**1. A name or pictures.** `cover` accepts a texture, `{wrap}`, or separate
`{front, back, spine}` images; with each, `color` is the cloth where no image lies, `finish` what the case is
covered with (`'cloth'`, `'leather'` or `'paper'`), and `foil: '#c9a84c'`
stamps whatever the art draws in that color in metal leaf. Without `foil` the
art stays ink: name a color only when the art really has stamping in it.
`title` is stamped in leaf on a cover and spine without an image, in the `foil`
color or in gold. An authored wrap may bring its own `normal` and `orm` maps.
`lining` and `edges` accept a texture or color; `paper` tints the pages. A
spread is a two-page image; the adapter composes separate cover images into the
proper wrap. A texture you load yourself for `wrap`, `normal` or `orm` needs
`loadImageTexture(bytes, {flipY: false})`; bytes are turned the right way for you.
Keep authored text orientation and image aspect ratios.

Cloth is dyed as unevenly as real book cloth, by a photograph
(`eidoverse/assets/book_materials/`), leather is grained, and every cover is a
little rubbed at its edges and corners. Where depends on title, color and page
count: books that share all three look alike. `makeBook` shows a model's own
color, normal and metal/roughness maps in the same material; `makeBook(gltf,
{color})` names the color of its board edges where the one read from its
picture is wrong. `makeBook(gltf, {pdf: await openPdf(ASSETS.x)})` binds a PDF in
such a model.

**2. Drawn in code.** Wherever a picture goes (`front`, `back`, `spine`, `wrap`,
`lining`, `edges`, a spread) a function may stand: `(ctx, width, height) => {…}`
draws that panel on a canvas, upright, as one looks at it from outside.

```js
cover: { color: '#1d2836', foil: '#d2ab5c', finish: 'leather',
  front: (ctx, w, h) => {
    ctx.fillStyle = '#1d2836'; ctx.fillRect(0, 0, w, h);       // the cloth's own color
    ctx.fillStyle = '#d2ab5c';                                 // the foil color: metal leaf
    ctx.beginPath(); ctx.arc(w / 2, h * 0.4, w * 0.3, 0, 7); ctx.fill();
  } }
```

**3. Embossed, or in a material of its own.** `height: {front, back, spine}` takes
pictures or drawings of what stands up from the cloth: black is the cloth's own
level, white is `relief` metres above it (0.0006 unless you say otherwise). It
bends the light, not the outline, and its edges are rounded as covered board's are. `material` is a NodeMaterial for the whole case,
or a function `({map, color, size}) => material`; its `uv()` runs round the wrap,
back, spine, front.

**4. Your own 3D model.** `model: {front, back, spine}` lays models on the case.
They move with their boards when the book opens. Each is an Object3D, a loaded
GLB, a GLB's bytes (`ASSETS.x`), or a function `(panel) => Object3D` that is told
the panel's `{width, height, thickness}` in metres:

```js
cover: { color: '#1d2836', finish: 'leather', model: {
  front: (panel) => {
    const g = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.012, 1), gemMaterial);
    gem.position.z = 0.010; g.add(gem); return g;              // in the middle of the front, set in a little
  },
  spine: ASSETS.spine_glb, fit: ['spine'] } }
book.restOn(0);                                                // the table's height
```

- A model's origin comes to the middle of that panel's outer face, seen from
  outside: +x right, +y to the book's head, +z out of the book, in metres.
  `fit: true` (or a list of sides, `['front']`) centres a model of any size, lays
  it on its back and scales it into its panel instead.
- What reaches deeper than `panel.thickness` below its face (some 2.5 mm) comes
  out among the pages. Look at the first and the last page once.
- `restOn(y)` keeps the book standing on a table at height `y` in every pose, on
  whatever stands out furthest: studs on the back cover lift a shut book, and an
  open one lies on the ornaments of both. Use it whenever a cover has models.
- The boards stay under the models. `shell: false` leaves them out, spine
  included, where the models are the whole cover: then they need their own
  thickness, from z = -`panel.thickness` outwards, and a spine.
- The spine bends as the book opens. What lies on it moves with its middle and
  stays stiff: narrow bands and plates look right, a plate over its whole width
  does not.
- `await book.attach('front', model, {fit})` does the same later on;
  `book.covers` has the panels' sizes.

Two examples to render and to take apart, in `eidoverse/examples/book/`:

- `janus.json`: *simulacra and simulators* by janus, all 351 pages, in the cover
  of the printed copy: one wrap with its `normal` and `orm` maps, endpapers, cut
  edges, a leap over 120 sheets at once.
- `scene.json`: Poe's "The Raven": embossed leather, brass corners and a raven
  before a moon, all made in the scene.

## Direct the book

Say what happens and when; the book does it at the pace of hands. The same second
always gives the same picture, so stills and `--jump` match the film.

```js
// setup(): it prints the pages it will show
const show = await book.direct([
  { at: 1.0, open: true, page: 7 },     // opens at page 7 of the PDF
  { at: 4.0, turn: 1 },                 // a sheet on; -1: back; 2 or 3: one after the other
  { at: 6.0, page: 251 },               // leafs there, all sheets between at once
  { at: 9.0, shut: true },              // or 'back': closed from behind, its back cover up
]);
show.save('work/<id>/book_cues.json');  // its sounds
// renderFrame(t)
show.at(t);
```

- Pages are the PDF's; a book of spreads says `opening: 4` instead. `over: 2.5`
  gives a step another length in seconds (a cover takes 1.4, a page 0.9, a leap 1
  to 1.5). A step that begins too early waits for the one before it and says so.
- It begins shut on its back; `book.direct(steps, {from: {open: true, page: 7}})`
  begins otherwise. `show.duration` is when the last step ends.
- What can't be done (turning a shut book, a page it doesn't have) is refused in
  `setup()`, with the number of the step.
- Its sounds, recorded from real books, go under the finished film with
  `python eidoverse/book_sounds.py work/<id>/book_cues.json film.mp4 film_with_book.mp4`.
  Sound the film has already stays; `--wav` writes them alone, to mix yourself.

## Or pose it by hand

For motion `direct` doesn't have, drive these from media time:


- `setOpen(k, 'front')` controls the front cover. `setOpen(k, 'back')` closes
  or reopens the back cover; `k=0` rests back-cover-up, `k=1` is fully open.
  Omitting the side retains the previous side (initially `'front'`).
- `setPage(index)` chooses a page turn; `poseTurn(0..1)` poses that turn.
- `riffle(t, {start, secondsPerPage})` drives a sequence from media time.
- `await loadSpreads(images)` replaces the spread images.
- `root`, `seatBox`, `frames`, `metrics`, `page`, `maxPage`, `spreadCount` and
  `openAmount` expose placement and state. Inspect the available range.
  `seatBox()` is the shut case where it stands: after `layFlat()`,
  `book.root.position.y -= book.seatBox().min.y` sets the book on y = 0.

Use one page-turn driver at a time. `update()` is a compatibility no-op; it
does not advance a book by itself. The current rig uses GPU-posed leaves, so
do not recreate pages or rewrite their vertices in each frame. Place the book
using its actual dimensions and verify cover, page and table contact while
opening and turning.

A page is blank paper until its own picture is decoded. In `setup()`, print every
opening the scene will show: `await book.prepare(60, 61, 62)`; they stay until the
next `prepare`. Never wait for one inside `renderFrame`: a frame that yields to
timers can stall the native renderer for good.

`poseTurn(phase, sheets)` turns several sheets at once for a long skip; the page it
lands on must be prepared too. Call `setPage(target)` when the phase reaches 1.

Keep the case fully open while turning a page. Finish the active
`poseTurn` arc, then commit its destination with `setPage` before closing
either cover. A backward turn starts with `setPage(destination)` and runs
`poseTurn(1)` down to `poseTurn(0)`. `setPage` indices count two-page spreads,
not individual PDF pages.

## Bind a PDF

Look into it before writing the scene:

```bash
python eidoverse/book_pdf.py work/<id>/moby.pdf                  # pages, size, title, chapters
python eidoverse/book_pdf.py work/<id>/moby.pdf --find "white whale"
python eidoverse/book_pdf.py work/<id>/moby.pdf --words 120-122
python eidoverse/book_pdf.py work/<id>/moby.pdf --sheet work/<id>/pages.png --pages 1-24
```

```js
// ASSETS.moby is the PDF, declared in scene.json; a path or an https address works too
const pdf = await openPdf(ASSETS.moby);
const book = await makeBookFromSpec({
  pdf,                                          // or the bytes themselves
  pdfPages: [2, pdf.pages],                     // the span to bind (all of it, if left out)
  cover: { front: await pdf.picture(1), color: '#264f54' }   // its first page as the front cover
});
_s.add(book.root); book.layFlat(); book.restOn(0);

const [hit] = pdf.find('white whale');          // [{page, around}, …]
await book.preparePages(hit.page, hit.page + 2); // print what the scene shows, in setup()
book.setOpen(1); book.toPage(hit.page);
```

- Pages count from 1 everywhere here, as in a PDF viewer. `setPage`, `poseTurn`
  and `prepare` count openings: `book.opening(page)` says on which one a page
  lies. The first bound page is a right-hand page.
- `openPdf` answers with `pages`, `size` (metres), `title`, `outline` (the
  chapters: `{title, page, level}`), `words(page)`, `find(text)` and
  `await picture(page, {height})`, a picture good for any slot of a book or for
  `loadImageTexture`.
- Without `size` the book is as large as the PDF's own paper; with one of
  `width` and `height` the other follows from the page's shape, and the thickness
  from the page count. `pdfPageHeight` (1200) is how sharply pages are drawn.
- It needs Python with `pymupdf` (`pip install pymupdf`); `BOOK_PYTHON` names
  another Python. What it drew is kept in `eidoverse/assets/cache/book_pdf/`, so the
  first render of a long book takes a while (1,000 pages: about half a minute)
  and the next ones don't. Delete that
  folder whenever you like.
- A book holds up to 1,000 pages; inspect `maxPage` rather than animating beyond
  it. A locked or broken file is refused in words.

`BookCore.makeBookRig(THREE, spec, materials, hooks)` is the lower-level rig
for toolkit maintenance. Scene work should normally use the adapters, which
prepare NodeMaterials, page images and paper lighting consistently.

The shared rig's `eidoverse/data/book-*` Float32 textures hold a row of samples
for every sheet (position, heading, light). Preserve that label prefix and the
precision in the native renderer; they must not undergo the HDR render-target
format conversion. Worlds carries the same rig as `client/lib/realize/book-rig.js`
and `book-cover.js`; its `docs/research/book-rig.md` explains how the sheets lie
and turn. When maintaining the rig, change both and check both renderers.
