# Animals in progress

> **WIP.** These animals are still being made: what you find here is a usable checkpoint of each one. Shapes, colours,
> file names and joints will change. What is still wrong with an animal stands beside it.

Realistic animals built for real time, part of [Creature Creator v2](../../../eidoverse/bestiary/README.md). You ask for one
by name, and it comes with its joints, its coat, lighter versions for the distance and its own way of moving. Wings, horns,
hides and machine legs can go from one to another.

![All of them, each as create() makes it](all_of_them.jpg)

Each as `create()` makes it, most of them under one light and one camera, the newest ones in pictures of their own; beneath the name
his size and the triangles he is drawn with near by, hair included.

## First steps

In a scene script's `setup()`:

```js
const { create } = await import(new URL('bestiary/runtime/bestiary.js', EIDOVERSE_DIR).href);

const coyote = await create({ species: 'coyote', auto: false });
scene.add(coyote.group);                     // life size, in metres; feet on y = 0, looking along +z
coyote.speed(0.8);                           // metres a second: 0.8 walks, 2.2 trots, 3.2 lopes, 6 gallops
```

Then call its `update(t)` in every frame, `t` in seconds. Without `auto: false` the engine does that by itself.
In a world whose clock has been running for minutes, say `born: 'first'` to `create()`: the animal's own time then begins with his first
picture. Otherwise some of them first live through all those minutes: an octopus brought into a world three minutes old takes about
five seconds for it, a llama half a second.
`Bestiary.species` lists every name. Small animals come in life size too: `size: 'hero'` shows them large.

Some of the pictures show a checkpoint a few hours older than the file.

| | | |
|---|---|---|
| ![A jackalope, a whole remix by name](jackalope.jpg) | ![Strobilisk, an animal that does not exist](strobilisk.jpg) | ![The jackalope from near by](jackalope_near.jpg) |
| A jackalope, a whole remix by name (WIP) | Strobilisk, an animal that does not exist (WIP) | The jackalope from near by (WIP) |
| ![Harvester ant, a young queen](harvester_queen.jpg) | ![Carpenter ant](carpenter_ant.jpg) | ![Cougar](cougar.jpg) |
| Harvester ant, a young queen (WIP) | Carpenter ant (WIP) | Cougar (WIP) |
| ![The cougar lying](cougar_lying.jpg) | ![Coyote in his winter coat](coyote.jpg) | ![The coyote walking](coyote_walking.jpg) |
| The cougar lying (WIP) | Coyote in his winter coat (WIP) | The coyote walking (WIP) |
| ![Greenland shark: left as she is, a crustacean on her clouded eye, right without it and with a machine eye](greenland_shark_machine_eye.jpg) | ![The Greenland shark whole](greenland_shark.jpg) | ![Her own two eyes: one with the crustacean on it, one that still sees](greenland_shark_eyes.jpg) |
| Greenland shark: left as she is, a crustacean on her clouded eye, right without it and with a machine eye (WIP) | The Greenland shark whole (WIP) | Her own two eyes: one with the crustacean on it, one that still sees (WIP) |
| ![Lion](lion_face.jpg) | ![The lion roaring](lion_roaring.jpg) | ![The lion sitting](lion.jpg) |
| Lion (WIP) | The lion roaring (WIP) | The lion sitting (WIP) |
| ![A winged lion, a whole remix by name](winged_lion.jpg) | ![Grey wolf](grey_wolf.jpg) | ![Brown bear](brown_bear.jpg) |
| A winged lion, a whole remix by name (WIP) | Grey wolf (WIP) | Brown bear (WIP) |
| ![Red fox](red_fox_face.jpg) | ![The fox asleep](red_fox.jpg) | ![Tiger](tiger.jpg) |
| Red fox (WIP) | The fox asleep (WIP) | Tiger (WIP) |
| ![House cat, greeting](house_cat.jpg) | ![The cat washing](house_cat_washing.jpg) | ![Pallid bat, both wings open on a rock](pallid_bat.jpg) |
| House cat, greeting (WIP) | The cat washing (WIP) | Pallid bat, both wings open on a rock (WIP) |
| ![The bat walking on his wrists](pallid_bat_on_the_ground.jpg) | ![The bat in flight, the sun through his wings](pallid_bat_in_the_sun.jpg) | ![Sonoran Desert toad](sonoran_toad.jpg) |
| The bat walking on his wrists (WIP) | The bat in flight, the sun through his wings (WIP) | Sonoran Desert toad (WIP) |
| ![The toad leaping](sonoran_toad_leaping.jpg) | ![Northern leopard frog](leopard_frog.jpg) | ![The frog leaping](leopard_frog_leaping.jpg) |
| The toad leaping (WIP) | Northern leopard frog (WIP) | The frog leaping (WIP) |
| ![Her tongue on its way](leopard_frog_tongue.jpg) | ![Horse](horse.jpg) | ![The horse grazing](horse_grazing.jpg) |
| Her tongue on its way (WIP) | Horse (WIP) | The horse grazing (WIP) |
| ![Red deer: hind, stag and calf in the evening](red_deer_family.jpg) | ![Red deer stag](red_deer_stag.jpg) | ![Red deer hind](red_deer_hind.jpg) |
| Red deer: hind, stag and calf in the evening (WIP) | Red deer stag (WIP) | Red deer hind (WIP) |
| ![Red deer calf](red_deer_calf.jpg) | ![Desert bighorn ram](desert_bighorn.jpg) | ![Llama](llama.jpg) |
| Red deer calf (WIP) | Desert bighorn ram (WIP) | Llama (WIP) |
| ![African elephant](african_elephant.jpg) | ![Entelodont](entelodont.jpg) | ![Platypus, shaking the water off](platypus.jpg) |
| African elephant (WIP) | Entelodont (WIP) | Platypus, shaking the water off (WIP) |
| ![The platypus hunting along the bed](platypus_hunting.jpg) | ![Desert cottontail](cottontail_rabbit.jpg) | ![Brown rat](brown_rat.jpg) |
| The platypus hunting along the bed (WIP) | Desert cottontail (WIP) | Brown rat (WIP) |
| ![Red-tailed hawk](red_tailed_hawk.jpg) | ![The hawk from above](red_tailed_hawk_from_above.jpg) | ![The hawk on a branch](red_tailed_hawk_on_a_branch.jpg) |
| Red-tailed hawk (WIP) | The hawk from above (WIP) | The hawk on a branch (WIP) |
| ![The hawk landing](red_tailed_hawk_landing.jpg) | ![Greater roadrunner](greater_roadrunner.jpg) | ![Western gull](western_gull.jpg) |
| The hawk landing (WIP) | Greater roadrunner (WIP) | Western gull (WIP) |
| ![Red-crowned crane](red_crowned_crane.jpg) | ![The crane in a leap of his dance](red_crowned_crane_leaping.jpg) | ![Two cranes dancing in the snow](red_crowned_crane_dancing.jpg) |
| Red-crowned crane (WIP) | The crane in a leap of his dance (WIP) | Two cranes dancing in the snow (WIP) |
| ![Hen](hen.jpg) | ![Rooster](rooster.jpg) | ![Chick](chick.jpg) |
| Hen (WIP) | Rooster (WIP) | Chick (WIP) |
| ![Domestic pig, a sow](domestic_pig.jpg) | ![Ground pangolin](ground_pangolin.jpg) | ![Komodo dragon](komodo_dragon.jpg) |
| Domestic pig, a sow (WIP) | Ground pangolin (WIP) | Komodo dragon (WIP) |
| ![Desert tortoise](desert_tortoise.jpg) | ![Arizona alligator lizard](alligator_lizard.jpg) | ![Common octopus, startled](octopus.jpg) |
| Desert tortoise (WIP) | Arizona alligator lizard (WIP) | Common octopus, startled (WIP) |
| ![The octopus creeping](octopus_creeping.jpg) | ![Tiger shark](tiger_shark.jpg) | ![Koi at feeding time](koi.jpg) |
| The octopus creeping (WIP) | Tiger shark (WIP) | Koi at feeding time (WIP) |
| ![Mexican redknee tarantula](tarantula.jpg) | ![Bold jumping spider](jumping_spider.jpg) | ![Giant desert hairy scorpion](desert_hairy_scorpion.jpg) |
| Mexican redknee tarantula (WIP) | Bold jumping spider (WIP) | Giant desert hairy scorpion (WIP) |
| ![The scorpion under ultraviolet light](desert_hairy_scorpion_ultraviolet.jpg) | ![Tarantula hawk](tarantula_hawk.jpg) | ![Honey bee, bringing pollen](honey_bee.jpg) |
| The scorpion under ultraviolet light (WIP) | Tarantula hawk (WIP) | Honey bee, bringing pollen (WIP) |
| ![Stag beetle](stag_beetle.jpg) | ![Red harvester ant with a seed](harvester_ant.jpg) | ![Leafcutter ant](leafcutter_ant.jpg) |
| Stag beetle (WIP) | Red harvester ant with a seed (WIP) | Leafcutter ant (WIP) |
| ![Big-headed ant, a soldier](big_headed_ant.jpg) | ![Monarch](monarch.jpg) | ![Luna moth](luna_moth.jpg) |
| Big-headed ant, a soldier (WIP) | Monarch (WIP) | Luna moth (WIP) |
| ![Yucca moth](yucca_moth.jpg) | ![Eastern firefly, the female answers](firefly.jpg) | ![Water strider](water_strider.jpg) |
| Yucca moth (WIP) | Eastern firefly, the female answers (WIP) | Water strider (WIP) |
| ![Earthworm](earthworm.jpg) | ![A dragon: a Komodo dragon with wings of skin and horns](dragon.jpg) | ![The wolf's five coats](grey_wolf_coats.jpg) |
| Earthworm (WIP) | A dragon: a Komodo dragon with wings of skin and horns (WIP) | The wolf's five coats (WIP) |
| ![A bear with a ram's horns](horned_bear.jpg) | ![A coyote with a hawk's wings](winged_coyote.jpg) | ![The same wings shut, on a wolf](winged_wolf.jpg) |
| A bear with a ram's horns (WIP) | A coyote with a hawk's wings (WIP) | The same wings shut, on a wolf (WIP) |
| ![Stag, ram and llama on machine legs](machine_legs_with_hooves.jpg) | ![A llama on one machine foreleg](machine_foreleg.jpg) | ![A wolf on a machine foreleg](machine_foreleg_in_the_snow.jpg) |
| Stag, ram and llama on machine legs (WIP) | A llama on one machine foreleg (WIP) | A wolf on a machine foreleg (WIP) |
| ![An octopus with two machine arms](octopus_machine_arms.jpg) |  |  |
| An octopus with two machine arms (WIP) |  |  |

## The animals

57 of them load by name.

| Animal | `species` | What it does | Still wrong |
|---|---|---|---|
| Grey wolf | `grey_wolf` | walks, trots, gallops, sits, sniffs, howls, snarls with his whole face, lies down and gets up, curls up to sleep with the tail over his nose | lying, his hind paws hang a hand's breadth over the ground; seen from in front, his shut mouth seems to smile; howling, his neck swells at its foot; in the open mouth his tongue is too dark; under a blue sky the black of his ruff looks navy |
| Coyote | `coyote` | in his full winter coat: walks, trots, lopes, gallops, sits on his haunches, sniffs, howls, yawns | near by the rows of black tips on his back stand a little too evenly; from in front a trace of a smile |
| Red fox | `red_fox` | a grown male in his winter coat, 42 cm at the shoulder, 96 cm from nose to tail as he stands: walks, trots, lopes, gallops, listens, sniffs, creeps, sits, yawns, curls up to sleep with his brush over his nose | his brush is thinner than a living one's in winter; the pale fur of his rump ends too suddenly |
| Lion | `lion` | a grown male, 1.08 m at the shoulder, 2.45 m from nose to tail as he stands: walks, trots, gallops, looks about, sits, lies down and gets up, roars, yawns; his mane hangs on joints of its own, swings late and is parted by his ears | sitting down, a hind leg rises too high; the inner sides of his legs are too white; a brown smudge at the elbow |
| Tiger | `tiger` | a grown male, 1.00 m at the shoulder, 2.38 m from nose to tail as he stands: walks with a great cat's long steps, trots, gallops, looks about, hisses, yawns | the shut corner of his mouth is a small knot of folded skin, his lower jaw a little brown; he cannot sit or lie down yet |
| Cougar | `cougar` | a grown male, 69 cm at the shoulder, 1.69 m from nose to tail as he stands: walks with long steps, trots, gallops, sits down over his hind paws, lies down out of the sit, gets up, looks about, hisses, yawns | the white under his belly looks like strewn salt; the line of his brow is like a cut; near by his nose is too pebbled |
| Brown bear | `brown_bear` | walks, ambles, gallops, sits, stands up, sniffs, rubs his back | white glints on the bridge of the nose in low sun; loose hairs on the crown; sitting, the hair of his belly goes into the ground |
| House cat | `cat` | 25 cm at the shoulder, 69 cm from nose to tail as she stands: walks, trots, gallops, springs onto a wall, sits, lies, folds into a loaf, lies on her side, stretches, washes, raises her tail in greeting, purrs, yawns, hisses, shuts her eyes slowly at you; sixteen coats and everything between them (`fur`) | sitting, a small lobe of skin hangs between her thighs; her loaf is longer than a living one's; the shadow of her chin ends too hard on her breast |
| Desert cottontail | `desert_cottontail` | grazes, hops, bounds, stretches, washes, stands up to look | from in front her half-open lids slant toward the nose and she looks stern; a dull flat tuft stands before the foot of the ear; in the hop the paw is squeezed thin |
| Brown rat | `brown_rat` | walks, trots, gallops, sniffs, sits up, eats out of his hands, washes | the coat is too even; dark smudges at bent knees and elbows |
| Llama | `llama` | walks, paces, gallops, grazes, lies down on folded legs and gets up rump first, chews, threatens to spit | near by the eye looks like a glass ball; the white legs look like cotton |
| Desert bighorn ram | `desert_bighorn` | walks, trots, gallops, climbs, leaps over gaps, grazes, lies down and gets up, threatens | in low sun his side is calmer than a living ram's; the horns are too smooth from a distance |
| Horse | `horse` | a riding horse, 1.7 m at the shoulder: walks, trots, canters, gallops, grazes, looks about, yawns, lies down and gets up; mane, forelock and tail hang in three lengths and swing on joints of their own; thirteen coats and white marks (`fur`) | opened, his lower jaw is a narrow trough and his front teeth are too small |
| Red deer stag | `red_deer` | walks, trots, gallops, grazes, roars, lies down and gets up; his mane hangs and swings, his antlers are a mesh of their own | from the side the body is a barrel without a clear thigh; antler tips too white |
| Red deer hind | `red_deer_hind` | walks, trots, gallops, grazes, looks up, lies down and gets up | the coat on back and flank lies too combed, without shaggy locks; near by the hair round the eye and on the legs is painted too softly |
| Red deer calf | `red_deer_calf` | walks, trots, gallops, grazes, looks up, lies down and gets up | the tail has not got its orange yet; the coat as the hind's |
| African elephant bull | `elephant` | walks, fans his ears, displays, drinks, dozes; the trunk swings, feels, sniffs, reaches | from a distance the face loses its form |
| Domestic pig | `domestic_pig` | a grown sow: walks, trots, gallops, sniffs, roots with disc, neck and ears, lies on her belly, gets up forefeet first; five coats (`colours`) | her skin is too orange; the ears are like leaves |
| Entelodont | `entelodont` | a beast that died out in the Miocene: walks, trots, gallops, roots, threatens, lies down and gets up | at the height of his threat he stands like a statue; white slivers of gum beside the teeth |
| Platypus | `platypus` | walks on her knuckles, digs, swims, dives, hunts along the bed, scratches herself, shakes herself dry, glows under ultraviolet light | soaked, single hairs hardly show in the locks; on land a bent forearm now and then falls to its other side |
| Ground pangolin | `ground_pangolin` | walks on his hind legs, sniffs, digs, eats with a long tongue, curls up into a ball and opens again | he curls up too fast; closed, some plates at the side show splintered edges and dark gaps, and he does not breathe |
| Desert tortoise | `desert_tortoise` | walks, draws in and comes out again, looks about, bites | too dark, with a scowling brow |
| Komodo dragon | `komodo_dragon` | walks low and high, runs, basks, rests, rises, tastes the air | the deepest folds of the neck are too black |
| Arizona alligator lizard | `alligator_lizard` | walks, flees like a snake, basks, threatens, holds on in twigs, drops her tail and grows another | each scale has one flat colour with a hard edge |
| Pallid bat | `pallid_bat` | 7 cm long, 37 cm from wing tip to wing tip: hangs asleep, wakes, unrolls his ears, opens one wing and then the other, shuts them, walks on his wrists, flies, turns over and lands on a wall, calls; the sun shines through his wings | near by the front foot of the ear is cut like paper; while one wing is open a dark notch stands beside his hip |
| Sonoran Desert toad | `sonoran_toad` | 15 cm long: sits and breathes with his throat, walks low, leaps and lands on his hands, pumps himself up, rolls his tongue out and swallows with his eyes | the folds behind the thigh are too shallow |
| Northern leopard frog | `leopard_frog` | 9 cm long: sits tense and pumps with her throat, creeps, leaps, swims with both hind legs at once, hangs in the water with her eyes out of it, blinks by drawing her eyes in, rolls her tongue out and carries home what sticks to it | in the leap the trailing toes are thin and straight like twigs; near by a thin seam runs down the middle of her chin |
| Red-tailed hawk | `red_tailed_hawk` | sits, takes off, flaps, glides, circles, lands, shakes himself, folds his wings | near by a fine pale edge still runs round some of the small plumes; on flat ground his toes curl as round a branch |
| Greater roadrunner | `greater_roadrunner` | walks, sprints, stops dead, glides a little way, raises his crest, suns his back, calls | with the bill wide open a comb of stiff quills stands under the jaw; thigh and belly are pale and plush; the crest is too blue |
| Western gull | `western_gull` | walks with a roll, stands on one leg, calls, takes off, flies, lands on her feet, rides on the water | with the head turned far, two dark specks between neck and shoulder; when she throws her head up to call, the feathers of the shoulder stand off the neck |
| Red-crowned crane | `red_crowned_crane` | 1.49 m tall as he stands: walks, runs, flies, lands, folds his wings round the wrist, feeds, and dances: bows, leaps, points to the sky, opens his wings, tosses a twig | from the side one or two white edges of the tail show between the black plumes; feeding, some feathers of the shoulder stand up to two centimetres off his skin |
| Hen | `chicken_hen` | 43 cm tall: walks, runs, pecks, scratches, drinks, preens, stretches, flaps, bathes in the dust, broods, sleeps with her head under her feathers, flies up onto a perch; seven plumages (`plumage`) | a black slit at the front of the shut wing; at its end the square roots of a few feathers lie bare |
| Rooster | `chicken_rooster` | 55 cm tall: as the hen, and crows; red, golden or white (`plumage`) | the brown field of his shut wing is a folded ribbon, not a row of feathers; the long feathers of his tail look like bands; while he bathes his claws come out through his breast |
| Chick | `chicken_chick` | 8 cm tall: runs after the hen, pecks, scratches, preens, lies down in its own down; brown, yellow or black (`plumage`) | the pale ring round its eye is a doll's; its wing is an oval patch |
| Tiger shark | `tiger_shark` | swims, turns, dives, circles, follows with her eye, bites | the shut mouth is one clean line; the lower jaw is too smooth |
| Greenland shark | `greenland_shark` | a female of 4.2 m: swims with one slow beat in eight and a half seconds, turns, climbs, sinks, opens her mouth; skin like a rasp; most of these sharks carry a small crustacean on an eye, and the eye clouds over: hers too (`parasite: "left"`, `"right"`, `"both"`, `"none"`, or `guest: false`) | the band of her lower teeth is too bright and even, at rest they show, and she seems to grin; wide open, her upper lip is a straight board between two pinched corners |
| Koi | `koi` | 67 cm long; 27 breeds out of one file, every seed another fish (`kind`, `seed`): swims, turns on the spot, comes up, sucks in food, begs; a pond full of them with `school.js` | where the skin ends on the tail stands a hard border, plainest on the asagi; from in front the shut lips are two soft bands |
| Honey bee, worker | `honey_bee` | walks, hovers, darts, lands on a flower, drinks, cleans herself, carries pollen home | hovering, the blur of her wings looks like grey smoke |
| Mexican redknee tarantula | `tarantula` | walks, feels about with her front legs | thighs and head shield are too black to show their form |
| Tarantula hawk | `tarantula_hawk` | a wasp that hunts tarantulas: walks, flies, lands, drinks, flicks her wings | the shut wings are stiff; the feelers bend in straight pieces |
| Giant desert hairy scorpion | `scorpion` | walks, threatens, stings, glows under ultraviolet light | when she threatens, the near arm swings out too far |
| Bold jumping spider | `jumping_spider` | walks in darts, turns to look, crouches, leaps with a thread behind her, cleans herself | walking, her body glides as if on rails; the pattern on her green jaws is too busy |
| Water strider | `water_strider` | rows over the water, turns, jumps, cleans itself; needs a pond from `water_skin.js` for its dimples | nothing we know of |
| Eastern firefly | `firefly` | sits, walks, opens his wing cases, flies, flashes, lands; the female answers | the pale rim of the wing cases is too even |
| Monarch butterfly | `monarch` | sits, drinks, opens his wings, flies, lands | near by the body is too black to show its form |
| Luna moth | `luna` | rests, warms up, flies, lands | the wings are too flat and too bright |
| Yucca moth | `yucca_moth` | sits, flies; given a flower, she gathers pollen and carries it to the next one | a broken dark line along the upper edge of the wing; fine lines in the blur of the beating wings |
| Earthworm | `earthworm` | crawls, feels about, goes into his hole, opens his mouth | from afar the glints on his skin run together |
| Red harvester ant | `harvester_ant` | a worker: walks, feels about, carries what you put between her jaws (`insect_carry.js`); hundreds of them on one trail (`insect_trail.js`) | from in front the eye is small and pale |
| Big-headed ant, soldier | `big_headed_soldier` | a soldier with a great head: walks, feels about | as the harvester ant |
| Carpenter ant | `carpenter_ant` | walks, feels about, carries as the harvester ant | the armour is a little too even |
| Leafcutter ant | `leafcutter_ant` | walks, feels about, carries as the harvester ant | the spines on her back are coarse |
| Harvester ant, young queen | `harvester_queen` | a young queen of the harvester ant with her wings still on: walks, feels about | the shut wings lie like one stiff sheet of glass |
| Strobilisk | `strobilisk` | an animal that does not exist, 63 cm tall: head and neck are wrapped in a cone of overlapping plates; it walks, stops and listens, and where it hears something the plates open in a slow wave; frightened, it shuts them all at once | the lips are one straight cut; the skin round the eye is too smooth |
| Common octopus | `octopus` | rests with every arm curled its own way, crawls by holding and letting go, feels about, startles, jets off, changes colour in a wave; moved by a small simulation of muscles, suckers and water (`soft_arms.js`) | near by a few suckers at the roots of the arms look like small stones from the side; heavier than he should be (35,708 triangles) |
| Axolotl | `axolotl` | stands, walks, swims | the legs bend at too sharp an angle |
| Stag beetle | `stag_beetle` | a new shape: walks, lifts his jaws; the variants in crystal, ice and armour (`variant: 'crystal'`, `'ice'`, `'cyborg'`) keep the older one | the golden brush before the neck shield ends too straight in front |

Five of them (roadrunner, gull, tortoise, alligator lizard, scorpion) still have small holes in their lighter versions, most of them in
the open mouth: closed in our tree, and following with the next checkpoint.

More are being made.

## Telling them what to do

Every order holds until the next one. What an animal does is a function of time, so a frame reached by a jump is the frame
reached step by step.

| Who | Orders |
|---|---|
| **four legs**: wolf, coyote, fox, lion, tiger, cougar, cat, bear, rabbit, rat, llama, bighorn, horse, stag, hind, calf, elephant, pig, entelodont, strobilisk | `c.speed(m/s)`, `c.turn(rad/s)`, `c.walkTo(x, z)`; `c.animal.pose(name, { in: seconds })` (gives back the seconds until it is there), `.look(yaw, pitch)`, `.ears("back")`, `.mouth(degrees)`, `.yawn()`, `.tail("up")` (or `"level"`, `"low"`); horse, stag, hind, calf come up from the grass in peace with `c.animal.pose("rise")` and a second later `c.animal.pose("stand")`; without the first they start up as if alarmed; elephant: `.trunk("sniff")`; the strobilisk opens its cone with `c.cone.hear([1, 1, 3])` (it listens to that place in the scene), `.hear(null)`, `.whole(1)`, `.fright()`; the cat (her `pose` goes over the stances between and gives back no seconds) has besides `c.animal.leap([0, 0.3, 0.5])` (metres to her left, up, ahead), `.face("yawn")`, `.blink({ slow: 1 })`, and `c.eyes.set({ pupil: 0.5 })`, `c.purr(1)` |
| **reptiles**: Komodo dragon, tortoise, alligator lizard | `speed`, `turn`, `walkTo`; Komodo dragon `c.animal.pose("bask")`, `.tongue("now")`; tortoise `c.animal.hide()`, `.come()`; alligator lizard `c.bask(true)`, `c.flee(x, z)`, `c.threaten({ from })` |
| **on his hind legs**: pangolin | `c.speed(0.22)`, `c.turn(rad/s)`; `c.animal.roll()`, `.open()`, `.dig(3)`, `.sniff(1)`, `.tongue(1)`, `.look(30, -10)` |
| **birds on foot**: roadrunner, gull, crane, hen, rooster, chick | `c.speed(1.2)`, `c.turn(rad/s)`, `c.walkTo([x, z])`; `c.animal.look(40, 5)`, `.bill(0.5)`, `.call()`, `.shake()`; roadrunner `c.animal.crest(1)`, `.sun(6)`, `.bob(2)`, `.glide({ metres: 2.5, high: 300 })` while he runs; gull `c.animal.oneLeg(6)`, `.hunch(6)`, `.fly({ way: [[1, 0, 2, 4], [3, 3, 3, 9]], land: true })` (seconds, then metres in her own frame), `.swim(true)`; the crane flies as the gull does and dances: `c.animal.act("bow")`, `.act("leap")`, `.act("sky")`, `.act("wide")`, `.act("toss")`, `.act("feed")`; hen, rooster, chick have besides `c.animal.peck(4)`, `.scratch(2)`, `.drink(2)`, `.preen("wing")`, `.stretch("L")`, `.flap(4)`, `.bathe(7)`, `.sleep(true)`, `.perch({ to: [0.5, 0], high: 0.3 })`; the hen `c.animal.brood(true)`; the rooster `c.animal.crow()`; the chick `c.animal.follow(hen)` |
| **swimmers**: platypus, tiger shark, Greenland shark, koi | platypus `c.water(height)`, `c.walk()`, `c.swim()`, `c.dive(0.35)`, `c.forage()`, `c.groom("L")`, `c.shake()`, `c.dig(2)`, `c.rest()`; tiger shark, Greenland shark `c.speed(0.6)`, `c.turn(rad/s)`, `c.swimTo(x, y, z)`, `c.circle(x, y, z, r)`, `c.depth(-2)`, `c.lookAt({ x, y, z })`, `c.mouth(0.5)`, `c.bite()`; koi `c.speed(0.3)`, `c.turn(rad/s)`, `c.depth(-0.4)`, `c.feed(x, y, z, { times: 3 })`, `c.beg(x, y, z)`, `c.koi.set({ kind: "showa", seed: 5 })`; many of them in one water: `school.js` |
| **fliers**: hawk, honey bee, tarantula hawk | `c.fly(height)`, `c.land()`; hawk `c.flight.plan([...])`; bee also `speed`, `walkTo`, `c.pollen(0.8)` and `c.flight.programme([...])`, a way through the air and onto a flower (head of `insect_way.js`); wasp also `speed`, `walkTo` |
| **small lives**: monarch, luna moth, yucca moth, firefly, water strider, jumping spider, earthworm | `c.life.programme([...])`, a list of acts; one act more for firefly, water strider, jumping spider, earthworm: `c.life.do(act, t)`; for monarch, luna moth: `c.life.fly([[x, y, z]], { land })` (without `land` it flies home) and `c.life.sit(seconds)`; the yucca moth only follows a programme; the acts stand at the heads of `wing_life.js`, `flower_life.js`, `firefly_life.js`, `strider_life.js`, `jumper_life.js`, `crawl.js` |
| **on a wall and in the air**: bat | hanging `c.wake()`, `c.open("left")`, `c.open()`, `c.shut()`, `c.sleep()`; on the ground `c.walk(0.06)`, `c.turn(rad/s)`, `c.walkTo(x, z)`, `c.stop()`; in the air `c.fly()`, `c.flyTo({ x, y, z })`, `c.flyTo({ x, y, z }, { land: true })`; `c.gape(28)`, `c.call(true)`, `c.blink()` |
| **in leaps**: toad, frog | `c.speed(0.06)`, `c.turn(rad/s)`, `c.walkTo(x, z)`, `c.leap(0.3)`, `c.leap({ x, z })`, `c.snap({ x, y, z })`, `c.look({ x, y, z })`, `c.gape()`, `c.blink()`; the toad `c.threat(true)`; the frog `c.watch(true)` (she lifts her breast and looks), `c.water(0.1)`, `c.swim()`, `c.float()`, `c.land()` |
| **on eight arms**: octopus | `c.speed(0.08)`, `c.turn(rad/s)`, `c.walkTo(x, z)`; `c.animal.pose("rest")`, `.jet({ heading, speed })`, `.alarm()`, `.feel(2, 3)`, `.stand(3)`, `.flatten(1)`, `.colour({ dark: 0.8, spots: 0.6 }, 2)`, `.skin(1)` |
| **the others**: tarantula, scorpion, harvester ant, big-headed ant, carpenter ant, ant queen, leafcutter ant, stag beetle, axolotl | `speed`, `turn`, `walkTo`; scorpion `c.gait.controls.play("sting")`, `("guard")` |
| **stances** for `c.animal.pose(...)`, besides `stand` | wolf `sit`, `watch`, `sniff`, `howl`, `snarl`, `curl`, `lie`; coyote `watch`, `low`, `sniff`, `howl`, `yawn`, `sit`, `sit_howl`; fox `watch`, `low`, `sniff`, `yawn`, `sit`, `listen`, `yawn_in`, `curl`, `pounce`, `nose_in`; lion `sit`, `lie`, `yawn_in`, `yawn`, `roar`, `half`; tiger `yawn_in`, `yawn`, `hiss`, `half`; cougar `yawn`, `half`, `hiss`, `yawn_in`, `lie`, `sit`; bear `watch`, `sniff`, `up`, `sit`, `rub`; cat `sit`, `lie`, `loaf`, `side`, `wash`, `stretch`, `recline`; rabbit `watch`, `sit`, `graze`, `stretch`, `rest`, `up`, `wash`; rat `alert`, `sniff`, `sit`, `rest`, `up`, `eat`, `wash`, `grip`; llama `watch`, `graze`, `flank`, `spit`, `lie`, `rise`; bighorn `watch`, `graze`, `flank`, `lie`, `flehmen`, `threat`, `gather`, `perch`, `rear`, `lunge`, `rise`; horse `graze`, `rise`, `lie`; stag `watch`, `graze`, `rise`, `lie`, `roar`; hind `watch`, `graze`, `rise`, `look_up`, `lie`; calf `watch`, `graze`, `rise`, `look_up`, `lie`; elephant `alert`, `display`, `drink`, `doze`; pig `watch`, `root`, `lie`, `root2`, `sniff`; entelodont `watch`, `threat`, `root`, `lie`, `sniff`; Komodo dragon `bask`, `rest`, `raised`, `upright`; strobilisk `watch`, `low`, `lean`, `back`; octopus `rest`, `rest2`, `watch` |

```js
coyote.animal.pose('howl');                  // and later pose('stand')
coyote.walkTo(4, 2);                         // metres in the scene

const fox = await create({ species: 'red_fox', auto: false });
fox.animal.pose('curl', { in: 2 });                    // he lies down in a ring and sleeps; pose('stand') and he gets up again
const lion = await create({ species: 'lion', auto: false });
const seconds = lion.animal.pose('lie');              // he sits down first, then his forefeet walk ahead until he lies; it takes him so many seconds; told to walk he gets up first
const cat = await create({ species: 'cat', fur: 'tuxedo', auto: false });
cat.animal.pose('loaf'); cat.animal.blink({ slow: 1 });       // sit, lie, side, wash, stretch .. ; later cat.fur({ coat: 'calico', seed: 7 }) or cat.fur('black') and she wears another coat
const bat = await create({ species: 'pallid_bat', start: 'awake', auto: false });       // or 'asleep', 'open', 'ground', 'fly'
bat.open();                                     // he hangs head down at the group's origin, the wall is the plane z = 0 behind him; later bat.flyTo({ x: 1, y: 0.4, z: 1.5 })
const toad = await create({ species: 'sonoran_toad', auto: false });
toad.speed(0.06); toad.leap(0.3);                 // metres; toad.snap({ x: 0, y: 0.02, z: 0.2 }) and his tongue is there and back again
const frog = await create({ species: 'leopard_frog', auto: false });
frog.leap(0.5); frog.look({ x: 0.3, y: 0.1, z: 1 });       // metres; later frog.water(0.1); frog.swim(); frog.speed(0.3); and frog.land() on her feet again
const old = await create({ species: 'greenland_shark', parasite: 'left', auto: false });      // the crustacean on her left eye; guest: false and both her eyes are clear
old.speed(0.3); old.turn(0.05);              // she is slow: 0.3 metres a second
const shark = await create({ species: 'tiger_shark', auto: false });
shark.speed(0.9); shark.turn(0.3); shark.bite();
const octopus = await create({ species: 'octopus', auto: false });
octopus.speed(0.08);                         // he crawls; octopus.animal.alarm() startles him, octopus.animal.jet({ heading: 0, speed: 0.6 }) sends him off through the water
const hawk = await create({ species: 'red_tailed_hawk', auto: false });
hawk.fly(6);                                // leaves his perch and circles six metres over it; hawk.land() brings him back
const platypus = await create({ species: 'platypus', auto: false });
platypus.water(0.25); platypus.swim();             // the water's surface 0.25 m over her ground
const gull = await create({ species: 'western_gull', auto: false });
gull.animal.fly({ way: [[1, 0, 2, 4], [3, 3, 3, 9]], land: true });       // after one second 2 m up and 4 m ahead, after three seconds farther on; then she lands
const hen = await create({ species: 'chicken_hen', plumage: 'barred', auto: false }), chick = await create({ species: 'chicken_chick', auto: false });
hen.speed(0.4); chick.animal.follow(hen);      // later hen.animal.scratch(3) stops her walk by itself, and she goes on afterwards
const pangolin = await create({ species: 'ground_pangolin', auto: false });
pangolin.animal.roll();                    // and later pangolin.animal.open()
const lizard = await create({ species: 'alligator_lizard', auto: false });
lizard.speed(0.04); lizard.dropTail({ at: 0.2 });       // her tail comes off; regrowTail() gives her a new one
const scorpion = await create({ species: 'scorpion', size: 'hero', auto: false });
scorpion.ultraviolet(1); scorpion.gait.controls.play('sting');        // or 'guard'

// insects, spiders and the worm follow a list of acts: millimetres, degrees and seconds of life
const spider = await create({ species: 'jumping_spider', size: 'hero', auto: false });
spider.life.programme([{ at: [0, 0], heading: 20 }, { stand: 1 }, { walk: { to: [40, 10] } }, { face: [80, 60] }, { crouch: 0.6 }, { thread: 1 }, { jump: { to: [80, 60] } }]);
const worm = await create({ species: 'earthworm', size: 'hero', auto: false });
worm.life.programme([{ hole: [0, 0], heading: 30, out: 60 }, { feel: 2.5 }, { crawl: { to: [80, 40] } }, { rest: 1 }, { touch: 1 }, { home: true }]);
const moth = await create({ species: 'luna', size: 'hero', auto: false });
moth.life.programme([{ sit: 3, at: { at: [0, 0, 0] } }, { fly: [[0, 0.4, 0.8]], land: { at: [0.6, 0.2, 2] } }, { sit: 4 }]);        // places in metres of the scene; without `land` it flies home
```

A whole hive in a few draw calls, for what is small on the screen:

```js
const hive = await Bestiary.swarm({ path: 'work/bestiary/bee/honey_bee_rig.glb', coat: 'work/bestiary/bee/coat_honey_bee_pile.glb', n: 60, level: 2 });
scene.add(hive.group);
const up = new THREE.Vector3(0, 1, 0);
// in every frame, i = 0 .. 59: where each one stands (metres), which way she looks, how far she has walked
hive.update(0, (i, t, o) => { o.p.set((i % 10) * 0.03, 0, Math.floor(i / 10) * 0.03); o.q.setFromAxisAngle(up, i); o.walk = 0.02 * t; });
```

A pond full of koi, each another fish, that drift together, give way to one another and come when food falls:

```js
const { school } = await import(new URL('bestiary/runtime/school.js', EIDOVERSE_DIR).href);
const fish = [], places = [[0, 0], [1.2, 0.4], [-1.1, 0.7], [0.3, -1.3], [-0.9, -1.0], [1.5, -0.9]];
for (const [i, [x, z]] of places.entries())
    fish.push(await create({ species: 'koi', kind: 'any', seed: i + 1, waterline: 0, auto: false, swim: { seed: i + 1, start: { at: [x, -0.4, z], heading: i, under_way: true } } }));
for (const f of fish) scene.add(f.group);
const pond = school(fish, { seed: 3, water: 0, floor: -0.9, bank: (x, z) => 4 - Math.hypot(x, z) });        // the water's surface at y = 0, a round pond four metres to the bank
// in every frame: pond.update(t);        and now and then: pond.food(0, 1.5, { n: 6 });
```

Hundreds of ants on one trail, the nearest ones as whole creatures:

```js
const { makeTrail } = await import(new URL('bestiary/runtime/insect_trail.js', EIDOVERSE_DIR).href);
const road = await makeTrail({ path: 'work/bestiary/animals_in_progress/models/harvester_ant_WIP.glb', line: [[0, 0], [300, 120], [700, 60]], n: 120, near: 3 });        // millimetres of theirs
scene.add(road.group);
// in every frame: road.update(t, camera);
```

## Remixing them

| What | Who | How | Cost | Still wrong |
|---|---|---|---|---|
| Wings of a hawk, laid on the wearer's own back | any animal with a back; tried on coyote, wolf, bear, cat, lion, llama, horse, stag, rat, tortoise, axolotl | `wings: true` or `wings: { size: 1.1, colour: "own" }` | about 11,000 triangles, 2 draw calls | near by every small feather has a hard pale line round it (on the hawk himself it is nearly gone); the closing wing is held off his side for a moment; sitting, the upper arm of a large wearer comes through its lowest corner |
| Horns of a ram | brown bear, llama | `wearHorns(c, { as })` | 3,562 triangles and their hair, 4 draw calls | only these two heads have a seat yet |
| Hide of a Komodo dragon | any animal; best on short coats | `hide: "komodo", coat: false` | one picture for everybody | an animal built to lie under long fur looks like it wears a sack |
| Plates of the alligator lizard | any bare skin | `plates: true` | no file, no triangles | tried in numbers, not yet looked at on everybody |
| Steel blue of the tarantula hawk | any skin or shell | `sheen: true` | no file, no triangles | nothing we know of |
| Other coats | cat, wolf, rat, stag, horse, pig, llama, entelodont, hen, rooster, chick | cat `fur`: tabby, few_stripes, dark_saddle, blotched, black, grey, white, orange, cream, tuxedo, black_white, orange_white, tabby_white, calico, tortoiseshell, pointed; wolf `fur`: grey, rust, dark, black, white; rat `fur`: wild, black, grey, white, hooded; stag `fur`: wet, summer, dark, sand; horse `fur`: bay, dark_bay, black, chestnut, flaxen, palomino, buckskin, dun, dapple_grey, white_grey, bay_roan, blue_roan, pinto; pig `colours`: white, black, red, spotted, belted; llama `colours`: brown, cream, black, grey, patched; entelodont `colours`: dusk, ochre, night; hen `plumage`: brown, white, black, barred, buff, silver, speckled; rooster `plumage`: red_rooster, golden_rooster, white_rooster; chick `plumage`: brown, yellow_chick, black_chick | mixed when the animal is made | the black wolf has no lighter belly |

```js
const winged = await create({ species: 'coyote', wings: true, auto: false });
winged.wings.fold(0, 0.6);                    // 0 spread .. 1 shut, in 0.6 seconds; winged.wings.beat(true) flaps
const { wearHorns } = await import(new URL('bestiary/runtime/horns.js', EIDOVERSE_DIR).href);
const bear = await create({ species: 'brown_bear', auto: false });
const horns = await wearHorns(bear, { as: 'brown_bear' });      // horns.remove() takes them off
const scaled = await create({ species: 'red_deer', hide: 'komodo', coat: false, auto: false });
const plated = await create({ species: 'axolotl', plates: true, auto: false });
const blue = await create({ species: 'tarantula', sheen: true, auto: false });         // the tarantula hawk's steel blue
const black = await create({ species: 'grey_wolf', fur: 'black', auto: false });     // another coat of his own
const golden = await create({ species: 'horse', fur: { coat: 'palomino', marks: ['blaze', 'socks'] }, auto: false });
golden.fur({ coat: 'dapple_grey' });                  // and another one while he lives
const calico = await create({ species: 'cat', fur: { coat: 'calico', seed: 7 }, auto: false });       // every seed another one; whoever was made with `fur` can change it later: calico.fur('black')
const spotted = await create({ species: 'domestic_pig', colours: 'spotted', auto: false });
```

### Whole remixes, by name

`create({ remix: 'jackalope' })` is a desert cottontail with a small crown of roebuck's antlers that grow out of his own skin: a burr
of knobs, six points, ends worn to ivory; `variant: 'velvet'` wears them some weeks earlier; 20,886 triangles and 7 draw calls near by.
He sits, hops, stands up, turns his ears, and carries his head a little lower for the weight. Still wrong: against the sun the inside of
his ear glows in too even a pink.

`create({ remix: 'winged_lion' })` is a lion whose wings grow out from under his mane: tan like him at the shoulder, cream feathers, tips as
dark as the mane, which every stroke blows about; 55,628 triangles and 7 draw calls near by. Still wrong: when he sits, his upper arm comes
through the lowest corner of the shut wing; with the wings raised, the smallest feathers at their root end in a ragged line
on his back; the rest as with the lion.

`create({ remix: 'dragon' })` puts a new animal together from several: a Komodo dragon with great wings of skin on a shoulder of
their own, long horns swept back, a crest and amber eyes; 42,235 triangles and 6 draw calls near by. He walks, opens and shuts his
wings and holds one to the sun. Still wrong: the folded upper arms stand on his back like two loaves; out of the sun one wrist jolts.

```js
const hare = await create({ remix: 'jackalope', auto: false });           // variant: 'velvet' for the soft ones
hare.animal.pose('up');                                     // he stands up and looks; hare.speed(0.8) and he hops away
const king = await create({ remix: 'winged_lion', auto: false });
king.wings.fold(0, 1); king.wings.beat(1.4);                 // open and beating; .beat(false) and .fold(1, 1.2) shut them
const dragon = await create({ remix: 'dragon', auto: false });
dragon.speed(0.3); dragon.worn.wings.spread({ in: 2.4 });        // .fold(1, 2.6) shuts them, .sun('L') holds one to the sun, .shake()
// a remix of your own is an object: which animal, and what he wears (the head of remixes.js lists every word)
const horned = await create({ remix: { recipe: { animal: { species: 'llama' }, parts: { horns: { from: './horns.js', wear: 'wearHorns', as: 'llama' } } } }, auto: false });
```

### Machine legs, arms and eyes

Ask for a limb and a side: `'L'`, `'R'` or `'both'`, the wearer's own left and right.

| Part | Limb | Who | Triangles | Still wrong |
|---|---|---|---:|---|
| Foreleg with a paw | `foreleg` | wolf, coyote, cat, bear, rabbit, horse, llama, axolotl | 11,300 to 13,000 each | locks at the collar look pressed on from near |
| Legs with hooves | `foreleg`, `hindleg` | horse, stag, hind, ram, llama | 12,000 each | the short hair at the collar is cut too evenly |
| Digging legs and lens eyes | `foreleg`, `eye` | stag beetle | 8,000 each | nothing we know of |
| Eyes for the deep, in place of two that have gone blind | `eye` | Greenland shark | 3,200 for both | near by the black rubber in the corner of the lids ends too straight |
| Forearm with hand | `arm` | grown people | 10,900 each | the thumb points stiffly forward |
| Tentacle, the outer half of an arm | `arm` | octopus | 13,800 each | the looks leave it white; as he shoots off, a neighbouring arm touches the metal for a moment |

```js
const half = await create({ species: 'grey_wolf', cyborg: { foreleg: 'L' }, auto: false });
const stag = await create({ species: 'red_deer', cyborg: { foreleg: 'both', hindleg: 'both', style: 'black_gold' }, auto: false });
stag.cyborg({ style: 'copper' });                      // another look later on
const digger = await create({ species: 'stag_beetle', cyborg: { foreleg: 'both', eye: 'both' }, auto: false });
const healed = await create({ species: 'greenland_shark', cyborg: { eye: 'both' }, auto: false });      // the crustacean is gone on a side that wears one
healed.cyborgParts[0].eye.look([2, 0, 6]);        // both turn to a place in the world, slowly; .set({ light: 1 }) shuts the blades, .wear('none') gives her own eyes back
const diver = await create({ species: 'octopus', cyborg: { arm: 'both' }, auto: false });
const woman = await create({ species: 'human', sex: 'F', age: 30, cyborg: { arm: 'R' }, auto: false });
```

Looks (`style`): `family` (white ceramic and titanium, as drawn), `black_gold`, `gold_black`, `ivory_gold`, `copper`, plain
colours such as `ivory`, `red`, `blue`, `celadon`, and more in
[`cyborg_styles.js`](../../../eidoverse/bestiary/runtime/cyborg_styles.js). Machine parts are for grown people only: `create()`
refuses them for anybody under 18.

## What each one costs

Triangles near by with hair, then the body's lighter versions; draw calls near by; memory of all its pictures on the
graphics card with their smaller copies, uncompressed.

| Animal | Triangles | Lighter versions | Draw calls | Pictures, MB | Joints | Files, MB |
|---|---:|---|---:|---:|---:|---:|
| Grey wolf | 43,534 | 6,467 / 2,716 / 704 | 4 | 151 | 135 | 19.5 |
| Coyote | 43,009 | 6,476 / 2,764 / 730 | 4 | 151 | 120 | 18.4 |
| Red fox | 34,528 | 5,414 / 2,124 / 992 | 5 | 160 | 118 | 11.4 |
| Lion | 46,008 | 7,508 / 2,554 / 1,218 | 5 | 201 | 132 | 15.9 |
| Tiger | 49,776 | 6,405 / 2,262 / 778 | 5 | 160 | 118 | 14.9 |
| Cougar | 32,480 | 7,338 / 2,286 / 866 | 5 | 160 | 120 | 11.7 |
| Brown bear | 45,741 | 5,472 / 2,278 / 930 | 4 | 151 | 67 | 17.7 |
| House cat | 40,094 | 6,870 / 2,430 / 726 | 5 | 116 | 120 | 14.5 |
| Desert cottontail | 16,902 | 3,154 / 1,052 | 3 | 83 | 117 | 7.5 |
| Brown rat | 17,794 | 3,034 / 748 / 504 | 3 | 60 | 138 | 6.9 |
| Llama | 44,664 | 7,880 / 2,226 / 1,086 | 4 | 148 | 82 | 18.0 |
| Desert bighorn ram | 26,994 | 9,060 / 3,364 / 768 | 5 | 140 | 75 | 10.9 |
| Horse | 33,659 | 7,366 / 2,294 / 810 | 4 | 151 | 84 | 10.2 |
| Red deer stag | 39,397 | 11,138 / 2,990 / 804 | 5 | 151 | 83 | 15.2 |
| Red deer hind | 27,616 | 7,358 / 2,350 / 626 | 4 | 144 | 71 | 8.8 |
| Red deer calf | 25,864 | 7,358 / 2,350 / 626 | 4 | 144 | 71 | 8.2 |
| African elephant bull | 23,966 | 15,200 / 4,370 / 1,142 | 2 | 143 | 93 | 12.2 |
| Domestic pig | 27,638 | 9,736 / 2,918 / 528 | 4 | 107 | 74 | 6.8 |
| Entelodont | 31,024 | 13,250 / 4,296 / 540 | 4 | 107 | 74 | 7.8 |
| Platypus | 26,340 | 6,536 / 2,040 / 468 | 4 | 131 | 67 | 9.6 |
| Ground pangolin | 19,286 | 5,929 / 2,799 / 1,777 | 3 | 84 | 78 | 5.2 |
| Desert tortoise | 10,810 | 4,988 / 1,540 / 610 | 3 | 84 | 45 | 6.3 |
| Komodo dragon | 24,064 | 8,291 / 2,673 / 794 | 2 | 134 | 143 | 17.5 |
| Arizona alligator lizard | 15,440 | 4,162 / 1,380 / 338 | 1 | 67 | 94 | 4.7 |
| Pallid bat | 24,718 | 7,587 / 2,207 / 762 | 3 | 112 | 486 | 16.8 |
| Sonoran Desert toad | 17,610 | 4,365 / 1,925 / 800 | 1 | 56 | 78 | 5.3 |
| Northern leopard frog | 11,764 | 3,768 / 1,174 / 608 | 1 | 56 | 107 | 4.2 |
| Red-tailed hawk | 25,848 | 9,793 / 2,233 / 627 | 3 | 134 | 175 | 11.9 |
| Greater roadrunner | 25,204 | 8,538 / 3,346 / 2,226 | 3 | 117 | 178 | 13.2 |
| Western gull | 22,466 | 7,976 / 3,106 / 2,170 | 3 | 117 | 173 | 8.4 |
| Red-crowned crane | 25,492 | 6,316 / 1,918 / 662 | 4 | 134 | 178 | 9.6 |
| Hen | 28,812 | 10,614 / 3,258 / 720 | 3 | 101 | 179 | 13.1 |
| Rooster | 30,928 | 10,718 / 3,194 / 778 | 3 | 101 | 183 | 13.1 |
| Chick | 17,680 | 10,040 / 3,372 / 704 | 3 | 25 | 163 | 5.0 |
| Tiger shark | 14,560 | 5,175 / 1,565 / 798 | 1 | 50 | 43 | 2.1 |
| Greenland shark | 12,187 | 4,524 / 2,066 / 604 | 1 | 67 | 44 | 2.7 |
| Koi | 15,058 | 6,440 / 2,356 / 752 | 2 | 67 | 47 | 3.2 |
| Honey bee, worker | 19,948 | 2,628 / 882 / 460 | 4 | 93 | 111 | 8.7 |
| Mexican redknee tarantula | 28,446 | 6,678 / 2,191 | 2 | 48 | 94 | 14.1 |
| Tarantula hawk | 11,970 | 3,086 / 888 / 388 | 3 | 84 | 99 | 7.7 |
| Giant desert hairy scorpion | 14,962 | 5,872 / 1,694 / 430 | 2 | 67 | 89 | 4.1 |
| Bold jumping spider | 9,464 | 2,992 / 1,178 / 310 | 2 | 56 | 80 | 5.7 |
| Water strider | 6,014 | 1,935 / 652 / 232 | 2 | 52 | 52 | 2.7 |
| Eastern firefly | 6,964 | 2,160 / 640 / 246 | 3 | 59 | 74 | 2.9 |
| Monarch butterfly | 11,916 | 1,780 / 368 | 3 | 121 | 124 | 7.7 |
| Luna moth | 12,428 | 1,814 / 488 | 4 | 121 | 124 | 8.4 |
| Yucca moth | 7,958 | 2,000 / 400 | 1 | 67 | 137 | 4.2 |
| Earthworm | 6,346 | 2,309 / 616 / 112 | 1 | 25 | 52 | 1.3 |
| Red harvester ant | 8,539 | 2,344 / 694 / 386 | 2 | 67 | 67 | 3.3 |
| Big-headed ant, soldier | 8,695 | 2,520 / 710 / 386 | 2 | 67 | 67 | 3.1 |
| Carpenter ant | 8,055 | 2,376 / 710 / 386 | 2 | 67 | 67 | 3.5 |
| Leafcutter ant | 8,331 | 2,460 / 710 / 386 | 2 | 67 | 67 | 3.5 |
| Harvester ant, young queen | 9,219 | 2,568 / 710 / 394 | 3 | 75 | 67 | 4.3 |
| Strobilisk | 29,992 | 11,876 / 3,385 | 3 | 112 | 85 | 15.6 |
| Common octopus | 35,708 | 10,520 / 1,514 | 5 | 105 | 203 | 14.6 |
| Axolotl | 19,874 | 6,597 / 2,448 | 3 | 63 | 132 | 9.3 |
| Stag beetle | 10,870 | 3,958 / 1,918 / 782 | 3 | 119 | 104 | 6.6 |

## Files

Models are plain glTF 2.0 and open in any viewer: [`models/`](models/) holds `<name>_WIP.glb` and, for a coat of hair cards,
`<name>_fur_WIP.glb`. A viewer shows shapes, joints and base pictures; the look in the renders also needs the materials of
the runtime. The next checkpoint overwrites a file under the same name.

Older files that stay until better ones come:
`cyborg_forearm_and_hand`, `cyborg_lower_leg`, `cyborg_leg_with_a_hoof`, `cyborg_hind_leg_with_a_hoof`,
`cyborg_leg_with_a_split_hoof` (single left parts, to look at) and `cyborg_plates_for_the_stag_beetle` / `_axolotl` (plates for the
back, laid on by [`plating.js`](../../../eidoverse/bestiary/runtime/plating.js)).

```js
const M = 'work/bestiary/animals_in_progress/models/';
const { wearPlating } = await import(new URL('bestiary/runtime/plating.js', EIDOVERSE_DIR).href);
const beetle = await create({ species: 'stag_beetle', auto: false });
await wearPlating(beetle, { path: M + 'cyborg_plates_for_the_stag_beetle_WIP.glb', style: 'black_gold' });
```

## How they are made to move and to look

Everything is in [`eidoverse/bestiary/runtime/`](../../../eidoverse/bestiary/runtime/); the head of each file explains its calls.

- **Walking and running:** `quadruped.js` for four legs, with `leap.js` (rabbits), `rodent.js` (tail, whiskers, hands), `trunk_life.js`
  (trunk, ears, soft feet), `rough.js` (uneven ground, jumps), `face_muscles.js` (snarl and howl), `getting_up.js` (lying down on
  folded legs and getting up again), `laid_down.js` (curled up asleep, a lion lying down), `cat_life.js` (sitting, washing, springing: what a cat does when she goes nowhere) and `skin_glide.js` (necks that stay taut); `bird_walk.js` and `bird_body.js` for birds on foot, `fowl_life.js` for hen, rooster and chick, `roller.js` for the pangolin, `sprawl.js` and
  `squamate.js` for lizards, `shelled.js` for tortoises, `toad_life.js` for the toad, `frog_life.js` for the frog, `insect_life.js` and `hinge_legs.js` for six and eight legs. No recorded clips: a
  foot stays where it came down. `kept_rows.js`: they keep their last seconds and find any other moment again.
- **Air and water:** `bird_flight.js`, `bird_air.js`, `bat_life.js`, `insect_flight.js` with `insect_way.js`, `insect_sheet.js` and `insect_blur.js`,
  `wing_life.js` (butterflies and moths), `swim.js`, `paddler.js` with drops, bubbles and rings in `water_life.js`, `strider_life.js` with the
  water's skin in `water_skin.js`; `school.js`: many swimmers in one water.
- **Without bones:** `soft_arms.js`: eight arms as muscles, suckers and water.
- **Small lives:** `jumper_life.js`, `firefly_life.js` and `firefly_meadow.js`, `flower_life.js`, `crawl.js`, `insect_load.js` and `insect_carry.js`; `swarm.js` and
  `insect_trail.js` for many of one kind.
- **Coats and skins:** `coat.js` (hair cards), `velvet_cuticle.js` (short pile in the pictures), `wet_coat.js`, `wolf_coat.js`, `horse_coat.js`,
  `rat_coat.js`, `coat_colours.js`, `tone_coat.js`; `plates.js` (stiff plates that cannot cut one another); `scaled_skin.js`, `lizard_skin.js`, `horn_scales.js`, `thick_hide.js`, `bristled_hide.js`,
  `koi_skin.js` with `koi_pattern.js` (27 breeds, every seed another fish), `cat_coat.js` (sixteen coats out of one set of pages), `bat_skin.js` (the sun shines through), `toad_skin.js`, `frog_skin.js`, `greenland_skin.js` (a skin like a rasp, an eye that has gone blind), `fowl_coat.js` (every plumage out of one pair of pages), `scorpion_shell.js`, `steel_pile.js`, `insect_wing.js`, `plumage.js`; `animal_eye.js`.
- **Worn parts:** `remixes.js` (whole remixes by name), `antlers.js` (small antlers that grow out of the wearer's own skin), `worn_wings.js`, `skin_wings.js`, `horns.js`, `plated_skin.js`, `cyborg_sides.js`, `cyborg_styles.js`, `cuff_hair.js`, `mech_foreleg.js`,
  `mech_forearm.js`, `machine_links.js` and `machine_cuff.js` (the octopus' machine arm), `deep_eye.js` (a thick glass, blades and a last lens behind it, all in one opaque draw), `plating.js`.
- **For every animal:** `body_lod.js` picks the lighter version by the size on the screen (`stance_size.js`: a bird with shut wings counts as small as he stands); `true_motion.js` keeps a walking
  animal sharp under temporal anti-aliasing.

The wings of the monarch and the luna moth also exist alone, for anything:

```js
const load = async (path) => {
    const b = Deno.readFileSync(path);
    return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
};
const { dressWings } = await import(new URL('bestiary/runtime/insect_wing.js', EIDOVERSE_DIR).href);
const wings = await load('work/bestiary/lepidoptera/monarch_wings_rig.glb');
dressWings(wings.scene);
scene.add(wings.scene);
```
