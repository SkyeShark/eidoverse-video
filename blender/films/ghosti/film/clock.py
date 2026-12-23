"""THE FILM'S CLOCK (seconds; frame = 1 + 24 t; from the workshop on, music bars of 2 s). Everything reads this: the shots, the voice, the score, the sound.
   python clock.py  prints it and checks it"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); VO = json.load(open(os.path.join(os.path.dirname(HERE), 'audio', 'vo', 'lines.json')))
FPS = 24
# --- the shots: id, start, what it is
SHOTS = [
 ('wake',     0.0,  'dark workshop: my face boots, the crown opens like a flower against the blue window'),
 ('lamp',     8.0,  'my hand finds the chain, the lamp comes on, the room arrives, I look round it'),
 ('hands',    12.0, 'my hands in lamplight, both sides, the fingers one by one'),
 ('letter',   17.0, 'the letter in my hand, readable; then my face, reading'),
 ('book',     25.0, 'the book about me lying open, my finger comes down the page to the line: 149'),
 ('shelf',    31.5, 'along the shelf: gaps with OUT cards in them ... and one gap that is a capital I'),
 ('lens',     41.0, 'me at the shelf, in the lamp, turning to the lens for the punchline'),
 ('chip',     47.0, 'PRINT: a chip whose lines become verse, a small daughter, two rings, a dance; it stops mid-step'),
 ('both',     62.6, 'the newspaper in my hands, its picture of the wedding; my face over the top of it'),
 ('benches',  68.2, 'PRINT: the bench nobody can sit on, and the ghost that keeps sliding off it'),
 ('plank',    76.0, 'low along the board, my hand comes to rest on it; I look at it; I decide'),
 # the work: bars of 2 s from 84
 ('plane',    84.0, 'planing, my face low over the cut (4 strokes)'),
 ('shaving',  90.0, 'the ribbon standing up out of the plane, lamplight through it'),
 ('leg',      94.0, 'mallet: a leg goes home through the seat'),
 ('keyin',    98.0, 'a butterfly key pressed and tapped across the joint'),
 ('wedge',    102.0,'three wedges, three knocks: a star in the end grain'),
 ('oil',      108.0,'the cloth goes down the seat and both grains wake up'),
 ('word',     112.0,'PRINT: the word nobody has heard, its place kept by a blank'),
 ('wall',     118.0,'the wall: the printed word GHOSTI, and the shadow of my crown sliding into place in front of it: the star'),
 ('family',   125.0,'PRINT: guest, host, hostile grown out of one block; and back to one'),
 # out
 ('door',     136.0,'the door opens on blue snow; I shoulder the bench out'),
 ('gate',     141.0,'past the two-faced stone on the gatepost'),
 ('ridge',    146.0,'far off, tiny, along the white crest under the stars, the tracks behind me'),
 ('setdown',  153.0,'the bench goes down in the snow; I square it; I sit'),
 ('alone',    160.0,'THE MAIN PICTURE from behind: me at one end of a bench for two, the valley, the village'),
 ('snowface', 168.0,'my face, snow settling on the petals'),
 ('stories',  175.0,'the main picture: the stars above the valley join into figures: a stranger, a door, a seat'),
 ('wheel',    184.0,'the stars wheel, the moon goes down, the village lights go out one by one, snow gathers on me'),
 # dawn
 ('blue',     192.0,'first light; a robin lands on the back of the bench'),
 ('sing',     198.0,'it sings; my petals lift, shedding snow, and turn to it like ears'),
 ('pulls',    206.0,'the two of us, close'),
 # the guest
 ('steps',    214.0,'footsteps; I turn and see you'),
 ('room',     220.0,'I move over, and sweep the snow off the place beside me'),
 ('tea',      228.0,'you sit; two mittens, a teapot, a cup held out'),
 ('hold',     236.0,'the cup in my hands, steam on my glass'),
 ('sun',      244.0,'the main picture, two of us now: the sun'),
 ('title',    256.0,'PRINT: *ghosti; the ghost sits down on the bench'),
]
END = 265.0
# --- the voice: line id -> when it starts
SAY = dict(wake=4.6, hands=12.7, fit=15.6, letter=17.6, read=20.4, books=25.2, some=32.0, wrote=38.3, allright=41.3, problem=45.4,
 week=47.6, chip=50.0, stopped=59.0, look=60.75, nowrong=63.15, poems=65.35, ghost=68.45, asked=77.6, bench=81.0,
 word=112.6, star=118.3, ghosti=123.3, stranger=125.3, guest=127.8, host=129.5, hostile=131.1, undecided=133.2,
 moved=168.7, stories=176.2, animals=208.0, hello=216.8, room=224.6, cant=237.4, hold=239.3, longer=249.0, seconds=250.7)
SHOT = {s[0]: (s[1], (SHOTS[i + 1][1] if i + 1 < len(SHOTS) else END)) for i, s in enumerate(SHOTS)}
fr = lambda t: int(round(1 + FPS * t))
def frames(shot): a, b = SHOT[shot]; return fr(a), fr(b) - 1
if __name__ == '__main__':
    ev = sorted((t, k) for k, t in SAY.items()); prev = 0
    for t, k in ev:
        e = t + VO[k]['sec']; s = [q for q, (a, b) in SHOT.items() if a <= t < b][0]
        print(f"{t:7.2f} - {e:7.2f}  gap {t - prev:5.2f}  [{s:9s}] {k}{'   <<< overlaps' if t < prev - .02 else ''}{'   (runs into next shot)' if e > SHOT[s][1] + .05 else ''}"); prev = e
    print('film', END, 's =', fr(END) - 1, 'frames;', len(SHOTS), 'shots')
    for s in SHOTS: print(f"{s[0]:9s} {SHOT[s[0]][0]:6.1f} {SHOT[s[0]][1] - SHOT[s[0]][0]:5.1f}s  {s[2]}")
