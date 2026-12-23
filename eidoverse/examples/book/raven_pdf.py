"""Sets Edgar Allan Poe's "The Raven" (1845, public domain) as raven.pdf, the document this example binds. `python raven_pdf.py`"""
from pathlib import Path
import pymupdf

POEM = """Once upon a midnight dreary, while I pondered, weak and weary,
Over many a quaint and curious volume of forgotten lore,
While I nodded, nearly napping, suddenly there came a tapping,
As of some one gently rapping, rapping at my chamber door.
“’Tis some visiter,” I muttered, “tapping at my chamber door—
Only this, and nothing more.”

Ah, distinctly I remember it was in the bleak December,
And each separate dying ember wrought its ghost upon the floor.
Eagerly I wished the morrow;—vainly I had sought to borrow
From my books surcease of sorrow—sorrow for the lost Lenore—
For the rare and radiant maiden whom the angels name Lenore—
Nameless here for evermore.

And the silken sad uncertain rustling of each purple curtain
Thrilled me—filled me with fantastic terrors never felt before;
So that now, to still the beating of my heart, I stood repeating
“’Tis some visiter entreating entrance at my chamber door—
Some late visiter entreating entrance at my chamber door;—
This it is, and nothing more.”

Presently my soul grew stronger; hesitating then no longer,
“Sir,” said I, “or Madam, truly your forgiveness I implore;
But the fact is I was napping, and so gently you came rapping,
And so faintly you came tapping, tapping at my chamber door,
That I scarce was sure I heard you”—here I opened wide the door;——
Darkness there, and nothing more.

Deep into that darkness peering, long I stood there wondering, fearing,
Doubting, dreaming dreams no mortal ever dared to dream before;
But the silence was unbroken, and the darkness gave no token,
And the only word there spoken was the whispered word, “Lenore!”
This I whispered, and an echo murmured back the word, “Lenore!”
Merely this, and nothing more.

Back into the chamber turning, all my soul within me burning,
Soon I heard again a tapping somewhat louder than before.
“Surely,” said I, “surely that is something at my window lattice;
Let me see, then, what thereat is, and this mystery explore—
Let my heart be still a moment and this mystery explore;—
’Tis the wind and nothing more!”

Open here I flung the shutter, when, with many a flirt and flutter,
In there stepped a stately raven of the saintly days of yore;
Not the least obeisance made he; not an instant stopped or stayed he;
But, with mien of lord or lady, perched above my chamber door—
Perched upon a bust of Pallas just above my chamber door—
Perched, and sat, and nothing more.

Then this ebony bird beguiling my sad fancy into smiling,
By the grave and stern decorum of the countenance it wore,
“Though thy crest be shorn and shaven, thou,” I said, “art sure no craven,
Ghastly grim and ancient raven wandering from the Nightly shore—
Tell me what thy lordly name is on the Night’s Plutonian shore!”
Quoth the raven “Nevermore.”"""

W, H = 354, 552                                        # points: 125 x 195 mm
INK, PALE, FACE = (0.10, 0.09, 0.09), (0.45, 0.40, 0.36), 'tiro'


def middle(page, y, text, size, face=FACE, color=INK):
    page.insert_text(((W - pymupdf.get_text_length(text, face, size)) / 2, y), text, fontname=face, fontsize=size, color=color)


doc = pymupdf.open()
page = doc.new_page(width=W, height=H)
middle(page, 200, 'THE RAVEN', 30)
middle(page, 232, 'Edgar Allan Poe', 13, 'tiit')
page.draw_line((W / 2 - 34, 256), (W / 2 + 34, 256), color=PALE, width=0.7)
middle(page, 470, '1845', 10, color=PALE)
doc.new_page(width=W, height=H)
for n, stanza in enumerate(POEM.split('\n\n')):
    page = doc.new_page(width=W, height=H)
    # the built-in Times knows the quotes and the dash by their places in Windows-1252
    lines = [s.replace('“', '\x93').replace('”', '\x94').replace('’', '\x92').replace('—', '\x97') for s in stanza.split('\n')]
    middle(page, 118, 'I II III IV V VI VII VIII'.split()[n], 13, color=PALE)
    y = 160
    for k, line in enumerate(lines):
        rows, row = [], ''
        for word in line.split():
            more = f'{row} {word}'.strip()
            if pymupdf.get_text_length(more, FACE, 12.5) > W - 100:
                rows.append(row)
                row = word
            else:
                row = more
        for q, r in enumerate(rows + [row]):
            page.insert_text((50 + (16 if q else 0) + (60 if k == 5 else 0), y), r, fontname=FACE, fontsize=12.5, color=INK)
            y += 19
        y += 5
    middle(page, H - 44, str(n + 3), 10, color=PALE)
doc.set_metadata({'title': 'The Raven', 'author': 'Edgar Allan Poe'})
doc.set_toc([[1, 'The Raven', 1]] + [[2, r, i + 3] for i, r in enumerate('I II III IV V VI VII VIII'.split())])
doc.save(Path(__file__).with_name('raven.pdf'), garbage=4, deflate=True)
