// species.js (A1, the runtime spine; ROADMAP §3 A1 and §6 decision 5): THE SPECIES TABLE AS A MANIFEST. Each forge glb already
// carries its body plan in extras.bestiary (species, family, units, up, forward, life_scale, chains: every limb / tentacle / tail
// chain's joints, side, label and tip socket; the stand, the rig's records), so the runtime reads WHAT a creature is from its glb:
//   manifestOf(gltf, row) -> { species, family, motion (the locomotion case), lifeScale, materials, chains, sockets, seats, gait,
//                             body, swim, ... }
// and keeps here only WHERE each known glb lives and the tuned numbers the rig rounds gated before the glbs carried them (the
// rows below, moved verbatim from bestiary.js's SPECIES: data, not code). A glb's own extras.bestiary.motion ({ case, walk, swim,
// talk, idles }) overrides a row's numbers (axolotl.js already reads its walk / swim from there), so a rig round that re-tunes the
// motion writes the glb, not this file.
//
// A NEW BASE IS A GLB, NOT A CODE EDIT:
//   const hawk = await Bestiary.create({ path: 'work/bestiary/animals_in_progress/models/red_tailed_hawk_WIP.glb' });       // the glb says it all, or
//   Bestiary.register('hawk', { path: 'work/bestiary/animals_in_progress/models/red_tailed_hawk_WIP.glb' });                // a name for create({ species })
// its locomotion case from its manifest (motion.case, else the family and chains: radial -> 'radial'; arthropod on six legs ->
// 'hexapod'; a sprawl body plan with the salamander's rows -> 'salamander'; hominid -> 'limbed' (the biped; the VRM path is B1's);
// any other base standing on leg chains -> 'limbed' over its support slots), its materials from its materials' extras keys.
//
// THE ROWS (the tuned numbers per known glb; comments as they stood in bestiary.js):
//   octopus      body: the forge SPEC values the motion needs (species/octopus.py: arm radius at the crown and at the tip).
//                THE DEFAULT IS HIS NEW FORM, moved by soft_arms.js; variant 'before' is the light version he replaces (two lighter levels, a fifth of
//                the texture memory of the glb it was made from), 'cinematic' that glb, for a camera closer than a game's; machine arms can be
//                mounted on all of them
//   stag_beetle  (B11) BEETLE_PLAN §6.4-§6.6, B10's glb: one skinned mesh on the 104-joint skeleton, typed sockets, the hat and glasses
//                seats; authored at x10, so `lifeScale` 0.1 is its real size (create({ size: 'hero' }) keeps the authored x10). Its
//                materials by the extras key (beetle_cuticle.js), its motion the HEXAPOD gait (locomotion.js hexapodMotion): duty 0.65
//                at the usual walk (§6.4: 0.6-0.75); the stride 17 mm at life (0.17 authored), the step rate 1-3 Hz (fMin, fMax); the
//                hind and fore pairs' stance centred at 0.65 of it (b10/h11 + g01, h13_legclear); lift 2.4 mm. The VARIANTS built on it
//                (work/bestiary/beetle/variants, rigged by B10's r01_rig.py): create({ variant }), each its own glb; ice refracts.
//                THE DEFAULT IS HIS NEW FORM: head, jaws, legs, neck shield, belly and wing cases sculpted anew on a measured plan; the same 104
//                joints, sockets, materials and channels. 10,594 triangles near, 3,766, 1,788 and 722 by size (body_lod.js), 3 draws. Variant
//                'cinematic' and the others keep the former form
//   axolotl      (AX12) AXOLOTL_PLAN §9.3, §10, §11's AX12 row: AX11's glb at x4, lifeScale 0.25; body: the SPEC's numbers the motion
//                reads; gait: species/axolotl_rig.py's WALK (0.08 TL/s, stride 0.18 TL, duty fore 0.36 and hind 0.51 after Gamel
//                2024, the lateral sequence's phases, lift 2.2 / 2.6 life mm, sway 4 deg, jitter 0.03) and the runtime's own
//                (accel, v_settle, pivot, hinge); swim: the SPEC's motion rows and AX13's ADPRESS (runtime/axolotl.js).
//                THE DEFAULT IS HIS LIGHT VERSION (work/bestiary/realtime/axolotl: the same animal on the same skeleton, rings,
//                sockets, correctives, materials and channels; a quarter of the triangles, two lighter levels by size (body_lod.js), a
//                seventh of the texture memory); variant 'cinematic' is the glb he was made from, for a camera closer than a game's
export const SPECIES = {
    // HIS FORM MADE ANEW: short thick arms joined by a web, a low head, the breathing hole and its funnel, a net of raised cells; at rest every arm lies curled its own way, he crawls by holding and letting go, and swims with
    // his arms together (runtime/soft_arms.js). 'before' is the light version he replaces, 'cinematic' the glb that one was made from; both still move by the old law
    octopus: { path: 'work/bestiary/animals_in_progress/models/octopus_WIP.glb', asset: 'octopus', body: { armR0: 0.026, armTipR: 0.0011 },
        variants: { before: { path: 'work/bestiary/realtime/octopus/out/octopus_light.glb', asset: 'octopus_before' }, cinematic: { path: 'work/bestiary/octopus/octopus.glb', asset: 'octopus_cinematic' } } },
    stag_beetle: { path: 'work/bestiary/animals_in_progress/models/stag_beetle_WIP.glb', asset: 'stag_beetle', motion: 'hexapod',
        materials: 'beetle', lifeScale: 0.1,
        gait: { duty: 0.65, stride: 0.17, fMin: 1.0, fMax: 3.0, lift: 0.024, center: { f: 0.65, h: 0.65 } },
        variants: {
            cinematic: { path: 'work/bestiary/beetle/out_b58/stag_beetle_rig.glb', asset: 'stag_beetle_cinematic' },
            crystal: { path: 'work/bestiary/beetle/variants/crystal/out/crystal_r3/stag_beetle_crystal_rig.glb',
                asset: 'stag_beetle_crystal' },
            ice: { path: 'work/bestiary/beetle/variants/crystal/out/ice_clear_r3/stag_beetle_crystal_rig.glb',
                asset: 'stag_beetle_ice', opts: { growTrans: 0.9, growIOR: 1.31 } },
            cyborg: { path: 'work/bestiary/beetle/variants/cyborg_stag_beetle_rig.glb', asset: 'stag_beetle_cyborg' },
            cyborg_crystal: { path: 'work/bestiary/beetle/variants/cyborg_crystal/cyborg_crystal_stag_beetle_rig.glb',
                asset: 'stag_beetle_cyborg_crystal' },
        } },
    axolotl: { path: 'work/bestiary/realtime/axolotl/out/axolotl_light.glb', asset: 'axolotl', motion: 'salamander',
        materials: 'axolotl', lifeScale: 0.25,
        variants: { cinematic: { path: 'work/bestiary/axolotl/ax11/axolotl.glb', asset: 'axolotl_cinematic' } },
        body: { TL_mm: 241.6, k_mm: 0.004, s_hip: 0.465 },
        gait: { speed: 0.08, stride: 0.18, duty: [0.36, 0.51], phase: { hind_L: 0.0, fore_L: 0.25, hind_R: 0.5, fore_R: 0.75 },
            lift: [2.2, 2.6], yaw: 4.0, jitter: 0.03, accel: 0.12, v_settle: 1.0, pivot: 0.117,
            hinge: { fore: [60.0, 165.0], hind: [65.0, 165.0] } },
        swim: { wavelength: 0.60, amp: 0.097, stride: 0.345, above: 0.25, height: 0.04, blend: 0.6, accel: 0.8, hover: 0.0,
            neck_share: 0.5,
            adpress: { fore: [[0.65, -0.18, -1.0], [0.08, -0.50, -1.0], [0.10, -0.30, -1.0]],
                hind: [[0.42, -0.10, -1.0], [0.10, -0.45, -1.0], [0.30, -0.25, -1.0]] } } },
    // THE ANIMALS (work in progress: work/bestiary/animals_in_progress/README.md shows them and says what is still wrong with each): every glb says what it is, its chains and how it moves (extras.bestiary); the row says where it
    // lies and which COAT it is born with (bestiary.js: opts.coat replaces it, opts.coat false leaves it bare), and where the pages of its other coats are (`fur`, `colours`)
    // THE GREY WOLF: a light mesh drawn on the top of his underfur, his coat painted into the maps hair by hair, long locks as cards (create({ species: 'grey_wolf' }); the remix calls him 'wolf'). His coats: grey as
    // his file has him, and by numbers rust, dark, black, white: create({ species: 'grey_wolf', fur: 'black' }), later c.fur({ coat: 'white' }) (runtime/wolf_coat.js)
    grey_wolf: { path: 'work/bestiary/animals_in_progress/models/grey_wolf_WIP.glb', asset: 'grey_wolf',
        coat: { path: 'work/bestiary/animals_in_progress/models/grey_wolf_fur_WIP.glb', asset: 'grey_wolf_coat', shadows: true },
        fur: { path: 'work/bestiary/animals_in_progress/models/grey_wolf_coats/', kind: 'wolf' } },
    // THE COYOTE of the desert Southwest: designed on the wolf's light mesh, joints and sockets (parts, gaits and the cyborg foreleg exchange with him), a body of his own; painted coat, hair cards over it, a mouth
    // that opens; how he moves stands in his glb (motion.quad): c.speed(0.8) walks with his head low, 2.2 trots, 3.2 lopes, 6 gallops; c.animal.pose('howl' | 'sit' | 'sit_howl' | 'sniff' | 'low' | 'watch' | 'yawn')
    coyote: { path: 'work/bestiary/animals_in_progress/models/coyote_WIP.glb', asset: 'coyote',
        coat: { path: 'work/bestiary/animals_in_progress/models/coyote_fur_WIP.glb', asset: 'coyote_coat', shadows: true } },
    // THE RED FOX: a grown male in his winter coat: rust over grey wool, white from the lips to the breast, black stockings that thin out upward, black backs of the ears, the brush's white tip; hair painted into the maps, cards over it,
    // a mouth that opens; how he moves stands in his glb (motion.quad): c.speed(0.6) walks, 1.6 trots, 3 lopes, 6 gallops; c.animal.pose('listen' | 'sniff' | 'low' | 'watch' | 'sit' | 'yawn')
    red_fox: { path: 'work/bestiary/animals_in_progress/models/red_fox_WIP.glb', asset: 'red_fox', velvetEye: 1.3,
        coat: { path: 'work/bestiary/animals_in_progress/models/red_fox_fur_WIP.glb', asset: 'red_fox_coat', shadows: true } },
    // THE LION, a grown male with his mane, about 190 kg, 1.10 m at the shoulder: a light mesh, the short coat painted hair by hair, the mane a painted core under some 3,200 locks as cards on hanging joints of their own (it swings late while he goes), living eyes (animal_eye.js), whiskers, a mouth that opens on gums, teeth and tongue.
    // How he moves stands in his glb (motion.quad): c.speed(1.05) walks, 2.7 trots, 6.8 gallops; c.animal.pose('roar' | 'yawn' | 'half'), c.animal.pose('sit'), c.animal.pose('lie') (he sits down first, then his forefeet walk ahead till he lies), c.animal.pose('stand'): he takes his own time for it, 4.8 s down and 4.2 up, and the call gives back the seconds; told to walk while he lies he stands up first, c.animal.look(40, -10), c.animal.ears('back')
    lion: { path: 'work/bestiary/animals_in_progress/models/lion_WIP.glb', asset: 'lion',
        velvetEye: 1.4,
        coat: { path: 'work/bestiary/animals_in_progress/models/lion_fur_WIP.glb', asset: 'lion_coat', shadows: true } },
    // THE TIGER, a grown male of about 200 kg, one metre at the shoulder: a light mesh, his stripes painted hair by hair, the long hair of ruff, throat and belly as cards over it, living eyes (animal_eye.js), a mouth that opens on gums, teeth and tongue.
    // How he moves stands in his glb (motion.quad): c.speed(0.95) walks (a stride of 1.06 m), 2.4 trots, 5 gallops; c.animal.pose('yawn' | 'hiss' | 'half'), c.animal.look(40, -10), c.animal.ears('back'); no sit and no lying down yet
    tiger: { path: 'work/bestiary/animals_in_progress/models/tiger_WIP.glb', asset: 'tiger',
        velvetEye: 1.4,
        coat: { path: 'work/bestiary/animals_in_progress/models/tiger_fur_WIP.glb', asset: 'tiger_coat', shadows: true } },
    // THE COUGAR, a grown male of about 62 kg, 0.69 m at the shoulder: a light mesh, the short coat painted hair by hair, longer hair at throat, belly, seat, chin and tail as cards, living eyes (animal_eye.js), whiskers, a mouth that opens on gums, teeth and tongue.
    // How he moves stands in his glb (motion.quad): c.speed(1.08) walks (a stride of 1.06 m), 2.2 trots, 5.6 gallops; c.animal.pose('sit' | 'lie' | 'yawn' | 'hiss' | 'half') (sits down over his hind paws, lies down out of the sit, pose('stand') gets up), c.animal.look(40, -10), c.animal.ears('back')
    cougar: { path: 'work/bestiary/animals_in_progress/models/cougar_WIP.glb', asset: 'cougar',
        velvetEye: 1.4,
        coat: { path: 'work/bestiary/animals_in_progress/models/cougar_fur_WIP.glb', asset: 'cougar_coat', shadows: true } },
    // THE HOUSE CAT: a light mesh drawn on the top of her short coat, the coat painted into the maps hair by hair, fins and locks as cards. The file is the base tabby; she wears any house cat's coat and changes it while she runs:
    // create({ species: 'cat', fur: 'tuxedo' }), cat.fur({ coat: 'calico', seed: 7 }), cat.fur({ white: 0.4 }) (cat_coat.js names them); her eyes: cat.eyes.set({ pupil: 0 .. 1 }) (animal_eye.js: pupilFor(light))
    cat: { path: 'work/bestiary/animals_in_progress/models/tabby_cat_WIP.glb', asset: 'house_cat',
        coat: { path: 'work/bestiary/animals_in_progress/models/tabby_cat_fur_WIP.glb', asset: 'house_cat_coat', shadows: false },
        fur: { kind: 'cat', path: 'work/bestiary/animals_in_progress/models/tabby_cat_coats/' }, purr: true },
    // THE BROWN BEAR: a grown male in autumn weight; the volume of his fur lies in the mesh and in the maps, his coat is locks along outline, hump, belly, legs, cheeks and ears
    brown_bear: { path: 'work/bestiary/animals_in_progress/models/brown_bear_WIP.glb', asset: 'brown_bear',
        coat: { path: 'work/bestiary/animals_in_progress/models/brown_bear_fur_WIP.glb', asset: 'brown_bear_coat', shadows: true } },
    // THE DESERT COTTONTAIL (Sylvilagus audubonii): painted agouti coat and hair cards, a mouth with a real inside, light through her ears; how she moves stands in her glb (motion.quad with `leap`: leap.js): c.speed(.19) feeds and hops
    // step by step, .8 hops, 3 bounds; c.animal.pose('stand' | 'watch' | 'sit' | 'graze' | 'stretch' | 'rest' | 'up' | 'wash'), c.animal.wash(true), c.animal.look(40), c.animal.ears('back')
    desert_cottontail: { path: 'work/bestiary/animals_in_progress/models/cottontail_rabbit_WIP.glb', asset: 'desert_cottontail',
        coat: { path: 'work/bestiary/animals_in_progress/models/cottontail_rabbit_fur_WIP.glb', asset: 'desert_cottontail_coat', shadows: true } },
    // THE BROWN RAT: walks, trots, gallops, climbs a step, sits up, washes, holds food in both hands; fur: 'wild' | 'black' | 'grey' | 'white' | 'hooded' (rat_coat.js)
    brown_rat: { path: 'work/bestiary/animals_in_progress/models/brown_rat_WIP.glb', asset: 'brown_rat', fur: { program: 'rat', path: 'work/bestiary/animals_in_progress/models/brown_rat_places.png' },
        coat: { path: 'work/bestiary/animals_in_progress/models/brown_rat_fur_WIP.glb', asset: 'brown_rat_coat', shadows: true } },
    // THE LLAMA: painted wool in his maps, hanging locks as his coat, his colours by name (create({ species: 'llama', colours: 'cream' }): brown, cream, black, grey, patched, or a row of your own); how he moves
    // stands in his glb (motion.quad): c.speed(1.1), c.animal.pose('graze'), c.animal.ears('back')
    llama: { path: 'work/bestiary/animals_in_progress/models/llama_WIP.glb', asset: 'llama',
        velvetEye: 1.4,                                                                                                       // (a light in his eyes: velvet_cuticle.js)
        coat: { path: 'work/bestiary/animals_in_progress/models/llama_fur_WIP.glb', asset: 'llama_coat', shadows: true, look: { floor: 0.0 } },     // (floor: his locks lie on the ground when he does)
        colours: { path: 'work/bestiary/animals_in_progress/models/llama_coats/' } },
    // THE DESERT BIGHORN RAM: his short coat is painted into his maps, a few hair cards stand along his outline, on withers, breast, tail, ears and lids; his horns are a mesh of their own on horn_L / horn_R
    desert_bighorn: { path: 'work/bestiary/animals_in_progress/models/desert_bighorn_WIP.glb', asset: 'desert_bighorn',
        coat: { path: 'work/bestiary/animals_in_progress/models/desert_bighorn_fur_WIP.glb', asset: 'desert_bighorn_coat', shadows: true } },
    // THE HOOFED ANIMALS: a bay riding horse, his summer coat painted into his maps, mane, tail and feather as his coat file; a red deer stag in October, tufts of short hair and a neck mane as his
    // coat file, his antlers a mesh of their own (they are cast every spring: hide the node stag_antlers)
    // create({ species: 'horse', fur: 'palomino' }) or fur: { coat: 'bay', marks: ['blaze', 'socks'] }: any other coat out of his one set of pages (runtime/horse_coat.js)
    horse: { path: 'work/bestiary/animals_in_progress/models/horse_WIP.glb', asset: 'horse', fur: { path: 'work/bestiary/animals_in_progress/models/horse_coats/', kind: 'horse' },
        coat: { path: 'work/bestiary/animals_in_progress/models/horse_fur_WIP.glb', asset: 'horse_coat', shadows: true, look: { floor: 0.0 } } },     // (floor: the hair of his tail lies along the ground when he does)
    // THE RED DEER STAG in October: tufts of short hair and a neck mane as his coat file, his antlers a mesh of their own (they are cast every spring: hide the node stag_antlers). create({ species: 'red_deer', fur: 'wet' }): his other coats, small pictures of tones over the same pages (runtime/tone_coat.js)
    red_deer: { path: 'work/bestiary/animals_in_progress/models/red_deer_stag_WIP.glb', asset: 'red_deer', fur: { path: 'work/bestiary/animals_in_progress/models/red_deer_stag_coats/', kind: 'tones' },
        coat: { path: 'work/bestiary/animals_in_progress/models/red_deer_stag_fur_WIP.glb', asset: 'red_deer_coat', shadows: true } },
    // THE STAG'S FAMILY: a red deer hind in September and a calf of five weeks in his spots. The stag's joints, sockets and chains; short coat painted into their maps, tufts, tail and ears' hair as their coat files; how they walk,
    // trot and graze stands in their own files (extras.bestiary.motion, played by quadruped.js)
    red_deer_hind: { path: 'work/bestiary/animals_in_progress/models/red_deer_hind_WIP.glb', asset: 'red_deer_hind',
        coat: { path: 'work/bestiary/animals_in_progress/models/red_deer_hind_fur_WIP.glb', asset: 'red_deer_hind_coat', shadows: true } },
    red_deer_calf: { path: 'work/bestiary/animals_in_progress/models/red_deer_calf_WIP.glb', asset: 'red_deer_calf',
        coat: { path: 'work/bestiary/animals_in_progress/models/red_deer_calf_fur_WIP.glb', asset: 'red_deer_calf_coat', shadows: true } },
    // THE ELEPHANT: one glb with his four levels, his hair cards and his walk (extras.bestiary)
    elephant: { path: 'work/bestiary/animals_in_progress/models/african_elephant_WIP.glb', asset: 'elephant' },
    // THE DOMESTIC PIG (Sus domesticus), a grown Large White sow: bare skin under sparse bristles (bristled_hide.js), a mouth with a real inside, two walking toes and two dewclaws a foot, a snout that roots. One file, every coat a row of numbers:
    // create({ species: 'domestic_pig', colours: 'white' | 'black' | 'red' | 'spotted' | 'belted', hide: { mud, mudLine, stain, wet, spots, belt, ... } }), while she walks c.hide.set({ ... });
    // stances stand, watch, root, sniff, lie, hang; she walks, trots and gallops by the walkers' quadruped.js
    domestic_pig: { path: 'work/bestiary/animals_in_progress/models/domestic_pig_WIP.glb', asset: 'domestic_pig' },
    // THE ENTELODONT (Daeodon shoshonensis), extinct for 18 million years, 1.8 m at the hump, a skull of 89 cm with every tooth; its skin, bristles, mane, colour, ears and lips nobody knows: they are a guess. Long legs with two hoofs each,
    // jaws that open by forty degrees: create({ species: 'entelodont', colours: 'dusk' | 'ochre' | 'night', eyes: { pupil: 1 } }); stances stand, watch, threat (with c.animal.snarl(1)), root, sniff, lie; it walks, trots and runs, heavy and rolling
    entelodont: { path: 'work/bestiary/animals_in_progress/models/entelodont_WIP.glb', asset: 'entelodont' },
    // THE PLATYPUS: her fur painted into the maps hair by hair, locks as cards over it, and one number that wets her: create({ species: 'platypus', wet: 0 .. 1, ultraviolet: 0 .. 1 })
    platypus: { path: 'work/bestiary/animals_in_progress/models/platypus_WIP.glb', asset: 'platypus',
        coat: { path: 'work/bestiary/animals_in_progress/models/platypus_fur_WIP.glb', asset: 'platypus_coat', shadows: true } },
    // THE PALLID BAT (Antrozous pallidus, a grown one, span 37 cm): skin the sun shines through (runtime/bat_skin.js), hair cards, three draws, four levels; he hangs asleep at the group's origin, the wall at z = 0 behind him (runtime/bat_life.js):
    // c.sleep(), c.wake(), c.open(), c.open('left'), c.shut(), c.walk(0.06), c.turn(0.5), c.walkTo(x, z), c.fly(), c.flyTo({ x, y, z }, { land: true, facing }); create({ species: 'pallid_bat', start: 'asleep' | 'awake' | 'open' | 'ground' | 'fly' })
    pallid_bat: { path: 'work/bestiary/animals_in_progress/models/pallid_bat_WIP.glb', asset: 'pallid_bat' },
    // THE GROUND PANGOLIN: his horn by numbers (create({ species: 'ground_pangolin', dust: 0..2, tone: -1..1, wear: 0..1, wet: 0..1, coat: 0..2, slate: -1..1 })); how he moves stands in his glb (motion.roller): c.speed(0.22) on
    // his hind legs, c.animal.roll(), c.animal.open(), c.animal.dig(3), c.animal.sniff(1), c.animal.tongue(1), c.animal.look(30, -10)
    ground_pangolin: { path: 'work/bestiary/animals_in_progress/models/ground_pangolin_WIP.glb', asset: 'ground_pangolin' },
    // THE DESERT TORTOISE: horn and hide by numbers (create({ species: 'desert_tortoise', dust: 0..2, tone: -1..1, wear: 0..1, wet: 0..1 })); how he moves stands in his glb (motion.shelled): c.speed(0.06),
    // c.animal.hide(), c.animal.come(), c.animal.look(30, -10), c.animal.bite()
    desert_tortoise: { path: 'work/bestiary/animals_in_progress/models/desert_tortoise_WIP.glb', asset: 'desert_tortoise' },
    // THE KOMODO DRAGON, grown, 2.5 m: four levels, a mouth that opens on teeth and a forked tongue, lids. How he moves stands in his glb (motion.sprawl): c.speed(.3), c.animal.pose('bask'), c.animal.bite()
    komodo_dragon: { path: 'work/bestiary/animals_in_progress/models/komodo_dragon_WIP.glb', asset: 'komodo_dragon' },
    // THE ARIZONA ALLIGATOR LIZARD, five times life size in the file (life_scale 0.2); create({ gloss, dust, shed }): lizard_skin.js
    alligator_lizard: { path: 'work/bestiary/animals_in_progress/models/alligator_lizard_WIP.glb', asset: 'alligator_lizard' },
    // THE SONORAN DESERT TOAD: sits like a stone and breathes with his throat, walks low, leaps and lands on his hands, pumps himself up, shoots his tongue out and swallows with his eyes; everything he does stands in his glb
    // (motion.case 'toad'): c.speed(0.06), c.walkTo(x, z), c.leap(0.3), c.leap({ x, z }), c.snap({ x, y, z }), c.threat(true), c.blink(), c.gape(), c.look({ x, y, z }), c.pad() (where the pad of his tongue is)
    sonoran_toad: { path: 'work/bestiary/animals_in_progress/models/sonoran_toad_WIP.glb', asset: 'sonoran_toad' },
    // THE NORTHERN LEOPARD FROG: sits tense and pumps with her throat, creeps a few steps, goes anywhere far in leaps, swims with both hind legs at once, hangs in the water with her eyes out of it, blinks by drawing her eyes in; everything she does stands in her glb
    // (motion.case 'frog'): c.speed(0.3), c.walkTo(x, z), c.leap(0.6), c.leap({ x, z }), c.swim(), c.float(), c.land(), c.water(y), c.watch(true), c.blink(), c.gape(), c.snap({ x, y, z }) (her tongue goes there and back), c.pad() (where its sticky end is now), c.look({ x, y, z })
    leopard_frog: { path: 'work/bestiary/animals_in_progress/models/leopard_frog_WIP.glb', asset: 'leopard_frog' },
    // THE RED-TAILED HAWK: his glb says what he is, his chains, his poses and how he flies (extras.bestiary; api.flight, api.takePose('perch' | 'soar')); he is born sitting, at life size
    red_tailed_hawk: { path: 'work/bestiary/animals_in_progress/models/red_tailed_hawk_WIP.glb', asset: 'red_tailed_hawk', motion: 'perched' },
    // the red-crowned crane: a long bare neck of its own (runtime/bird_long.js), walks, flies, and DANCES: c.animal.act('bow' | 'leap' | 'sky' | 'wide' | 'toss' | 'feed'), in a plan [5, { act: 'leap', size: 1.1, turn: 90 }]
    red_crowned_crane: { path: 'work/bestiary/animals_in_progress/models/red_crowned_crane_WIP.glb', asset: 'red_crowned_crane' },
    // THE GREATER ROADRUNNER, at life size; how he goes stands in his glb (motion.walk): c.speed(3), c.walkTo([2, 1]), c.speed(0): he stops dead, tail and crest up; c.animal.look(40, 5), .crest(1), .sun(6), .beat(4), .bob(2), .call()
    greater_roadrunner: { path: 'work/bestiary/animals_in_progress/models/greater_roadrunner_WIP.glb', asset: 'greater_roadrunner' },
    // THE WESTERN GULL, by the same program: walks with a roll, c.animal.call(5) the long call, .oneLeg(6), .hunch(6), .fly({ way: [[1, x, y, z], ..], wind: [0, 0.8, -8], land: true }), .swim(true) rides on the water
    western_gull: { path: 'work/bestiary/animals_in_progress/models/western_gull_WIP.glb', asset: 'western_gull' },
    // THE FARMYARD FOWL, at life size: her two pages carry all plumages ('white', 'black', 'barred', 'buff', ..: runtime/fowl_coat.js); how they go and what they do stands in their glbs: c.speed(.4), c.walkTo([1, 0]), c.animal.scratch(3), .peck(4), .brood(true), .crow() (runtime/fowl_life.js)
    // the rooster (a red and black one unless told otherwise: 'golden_rooster', 'white_rooster', ..; c.animal.crow()); the chick in its down ('yellow', 'black'): c.animal.follow(hen)
    chicken_hen: { path: 'work/bestiary/animals_in_progress/models/chicken_hen_WIP.glb', asset: 'chicken_hen' },
    chicken_rooster: { path: 'work/bestiary/animals_in_progress/models/chicken_rooster_WIP.glb', asset: 'chicken_rooster', plumage: 'red_rooster' },
    chicken_chick: { path: 'work/bestiary/animals_in_progress/models/chicken_chick_WIP.glb', asset: 'chicken_chick' },
    // THE TIGER SHARK, 3.6 m at life size: her glb says how she swims (extras.bestiary.motion, runtime/swim.js)
    tiger_shark: { path: 'work/bestiary/animals_in_progress/models/tiger_shark_WIP.glb', asset: 'tiger_shark' },
    // THE GREENLAND SHARK, a female of 4.2 m, two hundred years old: swims by her glb's numbers like the tiger shark, one beat in 8.6 s (runtime/swim.js); skin like a rasp, clouded eyes with their crustacean (runtime/greenland_skin.js):
    // create({ species: 'greenland_shark', guest: false }) both eyes clear; parasite: 'left' | 'right' | 'both' | 'none'; without a word by seed: most on one eye, some on both, few on none
    greenland_shark: { path: 'work/bestiary/animals_in_progress/models/greenland_shark_WIP.glb', asset: 'greenland_shark' },
    // THE KOI: create({ species: 'koi', kind: 'kohaku' | 'tancho' | 'sanke' | 'showa' | 'asagi' | 'yamabuki' | ... | 'any', seed }): every one another animal out of one file (koi_pattern.js names the breeds)
    koi: { path: 'work/bestiary/animals_in_progress/models/koi_WIP.glb', asset: 'koi' },
    // THE MEXICAN REDKNEE TARANTULA, a grown female, her bristles as her coat file
    tarantula: { path: 'work/bestiary/tarantula/mexican_redknee_rig.glb', asset: 'tarantula',
        coat: { path: 'work/bestiary/tarantula/coat_mexican_redknee.glb', asset: 'tarantula_coat', shadows: true } },
    // THE GIANT DESERT HAIRY SCORPION, 130 mm at life size: create({ species: 'scorpion', ultraviolet: 0 .. 1 }); her glb says the rest
    scorpion: { path: 'work/bestiary/animals_in_progress/models/desert_hairy_scorpion_WIP.glb', asset: 'scorpion' },
    // the bold jumping spider (Phidippus audax, a grown female, 13 mm): scales, metal jaws, eyes that look about (runtime/jumper_skin.js); two draws, four levels; what she does: runtime/jumper_life.js, c.life.programme([...]), c.jump(x, z), c.look(x, z)
    jumping_spider: { path: 'work/bestiary/animals_in_progress/models/jumping_spider_WIP.glb', asset: 'jumping_spider' },
    // THE TARANTULA HAWK, a grown female: body, wings, spines and hairs in one glb, 3 draws; her numbers: opts.feeler (a colour: feelers of another colour than black), opts.wingGroundTo + wingGroundAmt
    // (the black-winged form: 0x0b0d16, 1), opts.pileShine, pileShift, life: false (no wing flicks, no beating feelers)
    tarantula_hawk: { path: 'work/bestiary/animals_in_progress/models/tarantula_hawk_WIP.glb', asset: 'tarantula_hawk' },
    honey_bee: { path: 'work/bestiary/bee/honey_bee_rig.glb', asset: 'honey_bee',
        coat: { path: 'work/bestiary/bee/coat_honey_bee_pile.glb', asset: 'honey_bee_coat', shadows: true } },
    monarch: { path: 'work/bestiary/animals_in_progress/models/monarch_WIP.glb', asset: 'monarch',
        coat: { path: 'work/bestiary/animals_in_progress/models/monarch_fur_WIP.glb', asset: 'monarch_coat', shadows: true } },
    luna: { path: 'work/bestiary/animals_in_progress/models/luna_moth_WIP.glb', asset: 'luna',
        coat: { path: 'work/bestiary/animals_in_progress/models/luna_moth_fur_WIP.glb', asset: 'luna_coat', shadows: true } },
    // THE YUCCA MOTH, 10 mm long: her hair is in her own mesh (no coat file); her record says how she flies and how she works on a flower (runtime/flower_life.js)
    yucca_moth: { path: 'work/bestiary/animals_in_progress/models/yucca_moth_WIP.glb', asset: 'yucca_moth', motion: 'winged' },
    // the eastern firefly (Photinus pyralis, a male, 12 mm): shell with a light inside (runtime/firefly_lantern.js), hairs, clear hind wings: three draws, four levels; what he does: runtime/firefly_life.js; a meadow of two hundred: runtime/firefly_meadow.js
    firefly: { path: 'work/bestiary/animals_in_progress/models/firefly_WIP.glb', asset: 'firefly' },
    // the water strider (a wingless Aquarius remigis, 14 mm): velvet and hairs in one file, two draws, four levels; it lives on runtime/water_skin.js by runtime/strider_life.js: create({ species: 'water_strider', pond: waterSkin(...) })
    water_strider: { path: 'work/bestiary/animals_in_progress/models/water_strider_WIP.glb', asset: 'water_strider' },
    // the red harvester ant, worker: shell and bristles in one file, two draws, four levels (runtime/insect_shell.js); how she walks and what she does: her file's own record, runtime/insect_life.js
    harvester_ant: { path: 'work/bestiary/animals_in_progress/models/harvester_ant_WIP.glb', asset: 'harvester_ant' },
    // other ants out of the harvester's program by numbers
    big_headed_soldier: { path: 'work/bestiary/animals_in_progress/models/big_headed_soldier_WIP.glb', asset: 'big_headed_soldier' },
    carpenter_ant: { path: 'work/bestiary/animals_in_progress/models/carpenter_ant_WIP.glb', asset: 'carpenter_ant' },
    leafcutter_ant: { path: 'work/bestiary/animals_in_progress/models/leafcutter_ant_WIP.glb', asset: 'leafcutter_ant' },
    harvester_queen: { path: 'work/bestiary/animals_in_progress/models/harvester_queen_WIP.glb', asset: 'harvester_queen' },
    // the earthworm (Lumbricus terrestris, a grown nightcrawler, 145 mm at rest): 150 rings, wet skin light goes through (runtime/ringed_skin.js); one draw, four levels; how he crawls: runtime/crawl.js, c.life.programme([...]); crumbs of soil on him: runtime/crumbs.js
    earthworm: { path: 'work/bestiary/animals_in_progress/models/earthworm_WIP.glb', asset: 'earthworm' },
    // THE STROBILISK, our own invented animal (60 cm at the shoulder): its glb says how it walks (extras.bestiary.motion, quadruped.js), its cone lives by runtime/cone_mantle.js
    strobilisk: { path: 'work/bestiary/animals_in_progress/models/strobilisk_WIP.glb', asset: 'strobilisk' },
    // (A1) the human's glb (H4d, the canonical base) for the runtime's non-VRM path (the limbed biped case; B1 builds the VRM path)
    human: { path: 'work/bestiary/human/h4d/build/glb/human_F.glb', asset: 'human_F',
        variants: { M: { path: 'work/bestiary/human/h4d/build/glb/human_M.glb', asset: 'human_M' } } },
};
// the remix's base name for it (remix/recipe.py SPECIES['beetle']: remix.js create() builds block.base)
SPECIES.beetle = SPECIES.stag_beetle;
SPECIES.wolf = SPECIES.grey_wolf;

// STILL BEING MADE, not public yet: create({ species }) says so instead of "unknown species"
export const NOT_YET = {
};

// a new base by name (its glb's path or ASSETS key; the rest comes from the glb)
export function registerSpecies(name, row) {
    if (!row || (!row.path && !row.asset && !row.bytes)) throw new Error(`[Bestiary] register('${name}'): give a path, asset or bytes`);
    SPECIES[name] = { ...row };
    return SPECIES[name];
}

// the glb's own record (extras.bestiary: the root's extras; the beetle's later rounds nest a manifest block too)
export function extrasOf(gltf) {
    const ex = gltf?.userData?.bestiary || gltf?.parser?.json?.extras?.bestiary || {};
    return ex;
}

// THE LOCOMOTION CASE from the record: an explicit motion.case, else the family and the chains
export function motionCase(ex) {
    if (ex.motion?.case) return ex.motion.case;
    const fam = ex.family || ex.manifest?.family;
    const chains = ex.chains || [];
    const legs = chains.filter((c) => /^leg/.test(c.kind)).length;
    if (fam === 'radial') return 'radial';
    if (fam === 'arthropod' && legs === 6) return 'hexapod';
    if (legs === 6 && chains.some((c) => c.kind === 'leg' && /^coxa_/.test(c.joints?.[0] || ''))) return 'hexapod';
    if (ex.body_plan === 'sprawl' && ex.species === 'axolotl') return 'salamander';
    if (legs >= 2) return 'limbed';
    return 'none';
}

// the materials' family from their extras keys (bestiary.js routes by these)
export function materialsOf(gltf) {
    const ms = gltf?.parser?.json?.materials || [];
    if (ms.some((m) => ['cuticle', 'compound_eye', 'membrane'].includes(m.extras?.bestiary))) return 'beetle';
    if (ms.some((m) => m.extras?.recipe === 'axolotl')) return 'axolotl';
    if (ms.some((m) => String(m.extras?.bestiary || '').startsWith('human_'))) return 'human';
    return null;
}

// THE MANIFEST: the glb's record under the row's tuned numbers (the row wins where it has a key: the gated numbers), the glb's
// motion block over both
export function manifestOf(gltf, row = {}, name = null) {
    const ex = extrasOf(gltf);
    const M = ex.motion || {};
    const sockets = [], seats = [];
    gltf.scene?.traverse?.((o) => {
        if (o.name?.startsWith('socket_')) sockets.push(o.name);
        if (o.name?.startsWith('seat_')) seats.push(o.name);
    });
    const sp = {
        species: name || ex.species || ex.manifest?.species || 'creature',
        family: ex.family || ex.manifest?.family || null,
        motion: motionCase(ex),
        lifeScale: ex.life_scale ?? 1.0,
        materials: materialsOf(gltf),
        chains: ex.chains || [],
        sockets, seats,
        ...row,
    };
    if (M.walk) sp.gait = { ...(sp.gait || {}), ...M.walk };
    if (M.swim) sp.swim = { ...(sp.swim || {}), ...M.swim };
    if (M.talk) sp.talk = { ...(sp.talk || {}), ...M.talk };
    if (M.idles) sp.idles = { ...(sp.idles || {}), ...M.idles };
    return sp;
}
