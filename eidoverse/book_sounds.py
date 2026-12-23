"""Lays a book's own sounds under a film: covers, single pages, many at once, where book.direct() moved them.

    python eidoverse/book_sounds.py work/<id>/book_cues.json work/<id>/film.mp4 work/<id>/film_with_book.mp4
    python eidoverse/book_sounds.py work/<id>/book_cues.json --wav work/<id>/book.wav        only the sounds, to mix yourself

The scene writes the cues: `show.save('work/<id>/book_cues.json')` after `const show = await book.direct([...])`. A film that
has sound already keeps it, with the book's on top. The recordings are eidoverse/assets/book_sfx (CC0). Needs numpy and,
for a film, ffmpeg. Guide: tools-guides/books.md.
"""
import argparse
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SFX = Path(__file__).resolve().parent / 'assets' / 'book_sfx'
RATE = 48000
QUIET = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
# the recordings of each kind (taken in turn), how loud, and when in them the cover lands
KINDS = {'page': (['page_turn', 'page_turn_alt'], 0.50, None), 'fan': (['page_fan', 'page_fan_alt'], 0.55, None),
         'open': (['page_open'], 0.50, 1.44), 'close': (['page_close'], 0.60, 0.46)}


def recording(name):
    with wave.open(str(SFX / f'{name}.wav')) as w:
        if w.getsampwidth() != 2:
            sys.exit(f'book_sounds: {name}.wav is not 16 bit')
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()).mean(1) / 32768
        rate = w.getframerate()
    return np.interp(np.arange(int(len(x) * RATE / rate)) * rate / RATE, np.arange(len(x)), x)


def lay(cues, seconds, gain=1.0):
    mix, used = np.zeros(int(seconds * RATE)), {}
    for cue in cues:
        kind, at, sec = cue['kind'], float(cue['at']), float(cue['sec'])
        if kind not in KINDS:
            sys.exit(f'book_sounds: no sound for "{kind}" (there are {", ".join(KINDS)})')
        names, loud, lands = KINDS[kind]
        x = recording(names[used.get(kind, 0) % len(names)]) * loud
        used[kind] = used.get(kind, 0) + 1
        if lands is not None:                                   # the thump falls where the cover lies down
            x, at = x[int(max(0.0, lands - sec) * RATE):].copy(), at + max(0.0, sec - lands)
            n = min(len(x), int(0.02 * RATE))
            x[:n] *= np.linspace(0, 1, n)
        a = int(at * RATE)
        x = x[:max(0, len(mix) - a)]
        mix[a:a + len(x)] += x
    return np.clip(mix * gain, -0.98, 0.98)


def save(mix, path):
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((np.repeat(mix[:, None], 2, 1) * 32767).astype('<i2').tobytes())


def probe(film, what):
    out = subprocess.run(['ffprobe', '-v', 'error', *what, '-of', 'csv=p=0', str(film)], capture_output=True, text=True, creationflags=QUIET)
    if out.returncode:
        sys.exit(f'book_sounds: {film} can\'t be read: {out.stderr.strip()[-200:]}')
    return out.stdout.strip()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cues')
    ap.add_argument('film', nargs='?')
    ap.add_argument('out', nargs='?')
    ap.add_argument('--wav', help='write only the sounds')
    ap.add_argument('--gain', type=float, default=1.0, help='louder or quieter (1)')
    a = ap.parse_args()
    if not a.wav and not (a.film and a.out):
        ap.error('give a film and where to write it with its sounds, or --wav')
    if a.out and Path(a.out).resolve() == Path(a.film).resolve():
        ap.error('the film with sounds needs a name of its own')
    cues = json.loads(Path(a.cues).read_text(encoding='utf-8'))
    seconds = float(probe(a.film, ['-show_entries', 'format=duration'])) if a.film else max((c['at'] + c['sec'] for c in cues), default=0) + 2
    mix = lay(cues, seconds, a.gain)
    if a.wav:
        save(mix, a.wav)
        print(f'{a.wav}: {len(cues)} sounds, {seconds:.1f} s')
    if a.out:
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / 'book.wav'
            save(mix, wav)
            sound = ['-filter_complex', '[0:a][1:a]amix=inputs=2:duration=first:normalize=0[a]', '-map', '0:v', '-map', '[a]'] \
                if probe(a.film, ['-select_streams', 'a', '-show_entries', 'stream=index']) else ['-map', '0:v', '-map', '1:a']
            done = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', a.film, '-i', str(wav), *sound, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                                   '-movflags', '+faststart', a.out], capture_output=True, text=True, creationflags=QUIET)
        if done.returncode:
            sys.exit(f'book_sounds: {done.stderr.strip()[-400:]}')
        print(f'{a.out}: {len(cues)} sounds under {seconds:.1f} s')


if __name__ == '__main__':
    main()
