"""Look into a PDF before binding it as a book, and the reader behind book.js' openPdf().

    python eidoverse/book_pdf.py work/<id>/moby.pdf                     what it is: pages, size, title, chapters
    python eidoverse/book_pdf.py work/<id>/moby.pdf --words 120-122     what stands on those pages
    python eidoverse/book_pdf.py work/<id>/moby.pdf --find "white whale"    the pages that say so
    python eidoverse/book_pdf.py work/<id>/moby.pdf --sheet work/<id>/pages.png [--pages 1-24]   a picture of the pages

Pages count from 1, as a PDF viewer counts them. Needs pymupdf (`pip install pymupdf`). Guide: tools-guides/books.md.
"""
import argparse
import json
import os
import re
import sys

try:
    import pymupdf
except ImportError:
    sys.exit('book_pdf: this needs pymupdf (pip install pymupdf)')

POINT = 0.0254 / 72      # metres


def opened(path):
    try:
        doc = pymupdf.open(path)
    except Exception as e:
        sys.exit(f'book_pdf: {path} can\'t be opened: {e}')
    if doc.needs_pass:
        sys.exit(f'book_pdf: {path} is locked with a password')
    if not doc.is_pdf:
        sys.exit(f'book_pdf: {path} is not a PDF')
    if not len(doc):
        sys.exit(f'book_pdf: {path} has no pages')
    return doc


def span(text, last):
    """'7' or '3-12' as page numbers, kept inside the document."""
    m = re.fullmatch(r'\s*(\d+)\s*(?:-\s*(\d+)\s*)?', text)
    if not m:
        sys.exit(f'book_pdf: "{text}" is no page or span of pages (7 or 3-12)')
    a, b = int(m[1]), int(m[2] or m[1])
    if not 1 <= a <= b or a > last:
        sys.exit(f'book_pdf: pages {text} are not in this document (1-{last})')
    return range(a, min(b, last) + 1)


def about(doc):
    r = doc[0].rect
    return {'pages': len(doc), 'size': {'width': round(r.width * POINT, 5), 'height': round(r.height * POINT, 5)},
            'title': (doc.metadata or {}).get('title') or '',
            'outline': [{'title': t, 'page': p, 'level': lv} for lv, t, p in doc.get_toc() if p > 0]}


def picture(page, height, path):
    z = height / max(1.0, page.rect.height)
    page.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False).save(path)


def sheet(doc, pages, out, cols=6, tile=420):
    """The pages in rows, each under its number."""
    shape = max(doc[p - 1].rect.height / max(1.0, doc[p - 1].rect.width) for p in pages)
    w, h, gap, cap = tile, tile * min(shape, 2.0), 14, 24
    rows = -(-len(pages) // cols)
    board = pymupdf.open().new_page(width=gap + cols * (w + gap), height=gap + rows * (h + cap + gap))
    board.draw_rect(board.rect, color=None, fill=(0.22, 0.22, 0.24))
    for k, p in enumerate(pages):
        x, y = gap + (k % cols) * (w + gap), gap + (k // cols) * (h + cap + gap)
        board.insert_text((x, y + 17), str(p), fontsize=16, color=(1, 1, 1))
        r = pymupdf.Rect(x, y + cap, x + w, y + cap + h)
        src = doc[p - 1]
        z = min(w / src.rect.width, h / src.rect.height)
        board.insert_image(r, pixmap=src.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False))
    board.get_pixmap().save(out)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('pdf')
    ap.add_argument('--words', metavar='PAGES', help='print the text of a page or a span of pages')
    ap.add_argument('--find', metavar='TEXT', help='the pages that hold these words, letter case and line breaks aside')
    ap.add_argument('--sheet', metavar='PNG', help='a picture of the pages side by side')
    ap.add_argument('--pages', help='which pages the sheet shows (default: the first 24)')
    ap.add_argument('--json', action='store_true', help='what it is, with every page\'s words, for a program')
    ap.add_argument('--draw', nargs=2, metavar=('FOLDER', 'HEIGHT'), help='every page as FOLDER/p_00001.png, HEIGHT pixels high (with --pages: those)')
    a = ap.parse_args()
    doc = opened(a.pdf)
    said = about(doc)
    if a.json:
        print(json.dumps({**said, 'words': [p.get_text() for p in doc]}, ensure_ascii=False))
    elif a.draw:
        folder, height = a.draw
        os.makedirs(folder, exist_ok=True)
        for p in span(a.pages, len(doc)) if a.pages else range(1, len(doc) + 1):
            picture(doc[p - 1], float(height), os.path.join(folder, f'p_{p:05d}.png'))
    elif a.words:
        for p in span(a.words, len(doc)):
            print(f'--- page {p}\n{doc[p - 1].get_text().strip()}')
    elif a.find:
        flat = lambda s: ' '.join(s.split())
        want, hits = flat(a.find).lower(), 0
        for p in doc:
            text = flat(p.get_text())
            at = text.lower().find(want)
            if want and at >= 0:
                hits += 1
                print(f'page {p.number + 1}: …{text[max(0, at - 60):at + len(want) + 60]}…')
        print(f'{hits} pages' if hits else 'no page says that (a scan has no words to search)')
    elif a.sheet:
        pages = list(span(a.pages or '1-24', len(doc)))
        sheet(doc, pages, a.sheet)
        print(f'{a.sheet}: pages {pages[0]}-{pages[-1]} of {len(doc)}')
    else:
        s = said['size']
        print(f"{said['pages']} pages, {s['width'] * 1000:.0f} x {s['height'] * 1000:.0f} mm" + (f", \"{said['title']}\"" if said['title'] else ''))
        for o in said['outline'][:60]:
            print(f"{'  ' * o['level']}{o['title']}  (page {o['page']})")


if __name__ == '__main__':
    main()
