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

`cover` accepts a texture, `{wrap}`, or separate `{front, back, spine}` images;
with each, `color` is the cloth where no image lies, `finish` what the case is
covered with (`'cloth'`, `'leather'` or `'paper'`), and `foil: '#c9a84c'`
stamps whatever the art draws in that color in metal leaf. Without `foil` the
art stays ink: name a color only when the art really has stamping in it.
`title` is stamped in leaf on a cover and spine without an image, in the `foil`
color or in gold. An authored wrap may bring its own `normal` and `orm` maps.
`lining` and `edges` accept a texture or color; `paper` tints the pages. A
spread is a two-page image; the adapter composes separate cover images into the
proper wrap. Keep authored text orientation and image aspect ratios.

Cloth is dyed as unevenly as real book cloth, by a photograph
(`eidoverse/assets/book_materials/`), leather is grained, and every cover is a
little rubbed at its edges and corners. Where depends on title, color and page
count: books that share all three look alike. `makeBook` shows a model's own
color, normal and metal/roughness maps in the same material; `makeBook(gltf,
{color})` names the color of its board edges where the one read from its
picture is wrong.

## Drive the book from media time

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

## Read a PDF

```js
const book = await makeBookFromSpec({
  pdf: ASSETS.document_pdf,
  pdfPageHeight: 1200,
  size: {width: 0.16, height: 0.23},
  cover: {front: ASSETS.cover_front, color: '#264f54'}
});
_s.add(book.root);
```

The current PDF adapter accepts raw bytes or a filename. It requires Python
with `pymupdf`; `BOOK_PYTHON` selects the executable. It rasterizes pages once
to temporary files, then loads a window of spreads around the current opening.
Without an explicit thickness it estimates one from the bound page count.
The current binding caps document capacity at 1,000 pages; inspect `maxPage`
rather than animating beyond it. Scanned spread images avoid the PDF dependency.

`BookCore.makeBookRig(THREE, spec, materials, hooks)` is the lower-level rig
for toolkit maintenance. Scene work should normally use the adapters, which
prepare NodeMaterials, page images and paper lighting consistently.

The shared rig's `eidoverse/data/book-*` Float32 textures hold a row of samples
for every sheet (position, heading, light). Preserve that label prefix and the
precision in the native renderer; they must not undergo the HDR render-target
format conversion. Worlds carries the same rig as `client/lib/realize/book-rig.js`
and `book-cover.js`; its `docs/research/book-rig.md` explains how the sheets lie
and turn. When maintaining the rig, change both and check both renderers.
