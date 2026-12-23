# book template: bring your own book

Any book, from a PDF and cover art or from a folder of images. No 3D work: the
rig (the case, every page and how they move) is generated; you supply artwork.

**Orientation is automatic.** Author every panel upright, exactly as you'd see
it looking at the closed book from outside: front and back as portraits, the
spine as its tall strip. The composer owns every flip.

## The fastest path: a PDF

```js
// in setup(); the files are declared scene assets
const book = await globalThis.makeBookFromSpec({
    size: { width: 0.135, height: 0.20 },   // metres; the thickness follows from the page count
    pdf: ASSETS.pdf,
    cover: { front: ASSETS.front, back: ASSETS.back, spine: ASSETS.spine,
             color: '#1e4d2b', foil: '#c9a84c' },
    lining: ASSETS.lining,
});
```

No cover art at all works too: `cover: { title: 'Moby-Dick', color: '#23323f',
finish: 'leather' }` stamps the name on front and spine.

Leave `size` out and the book is as large as the PDF's own paper. A book holds up
to 1,000 pages. `book.maxPage` is the last opening one can turn
to; a longer document isn't fully reachable. `pdfPageHeight` (1200 px unless you
say otherwise) sets how sharply the pages are drawn.

## The slots

| file          | what it is                       | how to draw it                  | without it |
|---------------|----------------------------------|---------------------------------|------------|
| `front.png`   | front cover art                  | upright, as printed             | cloth in `cover.color` |
| `back.png`    | back cover art                   | upright, as printed             | a faint echo of the front |
| `spine.png`   | spine strip                      | TALL, text running head to tail | cloth in `cover.color` |
| `lining.png`  | endpaper, the inside of the case | upright, LANDSCAPE: one picture over both boards and the spine, inside the cloth border; about (2 × width + spine) : height | plain cream |
| `edges.png`   | the cut edges of the pages       | speckle, marbling or gilding, LANDSCAPE: one picture over each whole edge. Not for letters: some edges show it mirrored | plain paper |
| `spread_NN.*` | two-page scans, in reading order | left page \| right page, top up | blank paper |

A cover of another shape than its board is stretched by up to a seventh; what is
still too much is cropped evenly. Spreads are best about 2 : 1.4. Without a PDF
and without spreads, give `size.thickness` too.

## From images

```js
const book = await globalThis.makeBookFromSpec({
    size: { width: 0.15, height: 0.222, thickness: 0.026 },   // metres, closed
    pages: 26,                       // leaves
    cover: { front: ASSETS.front, back: ASSETS.back, spine: ASSETS.spine,
             color: '#8a1420' },
    lining: ASSETS.lining, edges: ASSETS.edges,
    spreads: [ASSETS.spread_00, ASSETS.spread_01 /* … */],
});
scene.add(book.root); book.layFlat();
book.root.position.y -= book.seatBox().min.y;      // on the desk (y = 0)
book.setOpen(1);                                   // 0..1
book.setPage(3);                                   // to an opening
book.poseTurn(0.5);                                // the next page, half way over
book.riffle(t, { start: 5, secondsPerPage: 1.2 }); // or turns timed by the film
```

`cover: { wrap: ASSETS.wrap }` takes the whole cover as one picture instead: back,
spine and front as printed flat, the spine as wide as it is round the book.

No art yet? Every slot also takes a function that draws it, and a cover can carry
raised patterns and whole 3D models.

[The book guide](../../../tools-guides/books.md) has the rest: covers of your own,
finishes and metal leaf, looking into a PDF, turning many pages at once, having pages ready before a shot.

## Looking a new book over

Render it shut, open near its first, middle and last pages, and with a page in the
air; from above, and low from the side. Text must read the right way round on both
covers and the spine, the shut covers lie level, and nothing sinks into the table.

The files in this folder are labelled test panels that make a wrong orientation or
a stretched picture easy to see. Use your own art from your own project folder and
leave these as they are.
