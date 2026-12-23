"""unpack.py: puts the five heaviest .blend files together (workshop, hill, guest_near, coat, fpv). Run it once after cloning; film/make.py does it by itself.

    python blender/films/ghosti/unpack.py          about 2.5 GB on disk, a minute or two

They lie here as pieces under 50 MB: name.blend.01.xz, .02.xz ... Every piece is an ordinary .xz file and the .blend is all of them one after the other,
so `cat name.blend.*.xz | xz -d > name.blend` does the same. All other .blend files open as they are."""
import glob, lzma, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))

def unpack(folder=HERE, say=print):
    for first in sorted(glob.glob(os.path.join(folder, 'assets', '**', '*.blend.01.xz'), recursive=True)):
        out = first[:-len('.01.xz')]; pieces = sorted(glob.glob(glob.escape(out) + '.??.xz'))
        if os.path.exists(out): continue
        with open(out + '.part', 'wb') as f:
            for p in pieces:
                with lzma.open(p) as z:
                    while True:
                        b = z.read(1 << 24)
                        if not b: break
                        f.write(b)
        os.replace(out + '.part', out); say(os.path.relpath(out, folder), round(os.path.getsize(out) / 1e6), 'MB', flush=True)

if __name__ == '__main__': unpack()
