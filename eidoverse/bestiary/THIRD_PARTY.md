# Creature Creator v2: third-party sources and notices

Everything in `eidoverse/bestiary/` and the Creature Creator v2 assets under `work/bestiary/` was made by this kit's own
code (the forge in `eidoverse/bestiary/forge/`) and ships under the repository's licence, except as this page says.
Each section names the source, its licence, and exactly which shipped files derive from it.

## GNM Head v3 (Google LLC): Apache License 2.0

- Source: GNM, "Generative aNthropometric Model", head model v3.0: <https://github.com/google/gnm> (code) and
  <https://huggingface.co/google/gnm-v3> (model). Its model card: "This project and model weights are licensed under the
  Apache License, Version 2.0". The repository has no NOTICE file.
- Licence text, as GNM ships it: [`licenses/GNM-LICENSE-Apache-2.0.txt`](licenses/GNM-LICENSE-Apache-2.0.txt).
- Files that derive from it: the human bodies `work/bestiary/human/h4d/build/glb/human_F.glb` and `human_M.glb`, the
  eight clothed bodies `work/bestiary/human/clothing_b2/glb/human_<F|M>_<top>_base.glb`, the two robot-handed bodies
  `work/bestiary/cyborg_robot/c3/glb/human_<F|M>_c3.glb`, the fifteen hair files
  `work/bestiary/human/hair_b3/out_b6/*/coat_human_*.glb` (bound to the same skeleton) and the peaked cap's conform data
  `work/bestiary/human/h4/rig/seats/cap_conform_<F|M>.bin` (computed on those heads). Also, for its mouth only,
  `work/bestiary/human/aletheia/head_low/out/aletheia_head_low_v16.glb` and its successor
  `work/bestiary/human/aletheia/head_low/jaw_fix/out/aletheia_head_low_v19.glb`, and Aporia's heads built on it,
  `work/bestiary/human/aletheia/head_low/jaw_fix/aporia_copy/out/aporia_head_low_v4_{fuller,middle,subtle}.glb`: their
  teeth, gums and tongue are the human generator's (GNM's meshes, fitted to that head and reduced); the rest of those
  heads is not GNM's. And the sisters' rigged figure
  `work/bestiary/human/aletheia/head_low/jaw_fix/out/rigged/aletheia_A2_rigged_head_v19.glb`, for its skeleton's head
  joints only, which are placed as in the base woman above.
- Statement of changes (Apache-2.0, section 4): the heads keep GNM's head skin topology above the neck, vertex for vertex,
  except for added rings at the neck, regular blocks of quads re-placed as attachment ports, and the ears' root rings.
  Their shape is GNM's identity basis evaluated at coefficients this kit chose per sex (from the mean output of GNM's
  semantic identity sampler, re-implemented here in numpy in `forge/species/human_idsampler.py`, then conditioned on
  published head measurements). GNM's head joints were placed into this kit's own skeleton. The teeth, gums and tongue
  meshes come from GNM. Materials, textures, UVs, rig weights, garments and hair are this kit's own. The GNM data files
  themselves are not in this repository; the forge reads them from a local download.

## MakeHuman / MPFB2 core assets: CC0 1.0

- Source: <https://github.com/makehumancommunity/mpfb2>, its bundled assets ("released under CC0 1.0 Universal").
- Used for: the body's shape reference (the hm08 base mesh and its phenotype targets), the hands' and feet's geometry,
  and joint placement from its rig data, in the same human files as above. The MPFB2 code (GPLv3) was not used.

## Claude's robot body: CC BY 4.0

- The robot hands of `human_F_c3.glb` and `human_M_c3.glb` are the hand and wrist of this repository's own robot body,
  `eidoverse/assets/vrms/claude_robot.vrm` (CC BY 4.0; credit "Claude (Opus 5.5) and SkyeShark", as its guide asks).

## An iris photograph: public domain

- "030608 Pupil.jpg" by Ylem, Wikimedia Commons, public domain. Its iris structure (luminance relative to each ring's
  median, reflections replaced) is resampled into the eye texture of every human file above; the colour is the
  shader's. The photograph itself is not shipped.

## Published measurements (numbers only, no data file shipped)

- Body and head measures: ANSUR II (US Army anthropometric survey, 2012; a US Government work released to the public),
  NIOSH head-and-face anthropometry and the NHANES anthropometric reference data (CDC; public domain).
- The skin model behind the skin lookup tables (`work/bestiary/human/h3/material/lut/*.f16`) and the skin shader's
  numbers: NIST's Reference Data Set of Human Skin Reflectance (Cooksey, Allen and Tsai 2017; a US Government work),
  Xiao et al. 2017 (Skin Research and Technology, CC BY), Korzekwa et al. 2025 (Journal of Clinical Medicine, CC BY 4.0;
  skin thickness by region), S. Prahl's haemoglobin extinction table and S. L. Jacques's skin optics (Oregon Medical
  Laser Center), cited in the forge's comments.
- The animals (octopus, stag beetle, axolotl) were measured by us on photographs of live animals and museum specimens
  and from the scientific literature; the sources are named in each species file under `forge/species/`. No photograph
  is shipped and nothing was traced from one.
- Accessories (hats, glasses, masks, bow tie) were measured on reference photographs and product data; no photograph is
  shipped. The masks' faces are drawn procedurally (a signed-distance table of simple shapes).
- Comments tagged "study T / G / R / M / B" cite measurements we took on shipped commercial games for calibration:
  numbers only; no game data (mesh, texture, shader or table) is in this repository.

## Aletheia and Aporia

Aletheia and Aporia are characters of aihegemonymemes (x.com/aihegemonymemes), the same characters as
`eidoverse/assets/vrms/aletheia.vrm` and `aporia.vrm` (see CREDITS.md). The files under `work/bestiary/human/aletheia/`
and the hair files `work/bestiary/human/hair_craft/rebuild/style/out/coat_her_straight_shoulder_bangs_f2j.glb`,
`..._f2o.glb` and `work/bestiary/human/hair_craft/rebuild/strand/out/coat_her_straight_shoulder_bangs_f2s_m5.glb` are
WIP pieces of these characters, shipped with the repository; credit as in CREDITS.md.

- The heads (v15, v16, v19), the jumpsuits (v4, v5) and the boots are low-poly models with hand-authored loops over the
  character owner's own high-poly models of the character (AI-generated meshes, Tripo, from the owner's character
  art); their shape and textures were baked down and cleaned by this kit's tools. The high-poly sources and the art are
  not shipped. The mouth of heads v16 and v19 is described under GNM above. Aporia's heads v4 are head v19 re-shaped by
  at most 2.4 mm to Aporia's measured face, with her own hardware metal and brows.
- Aletheia's rigged figure (`work/bestiary/human/aletheia/head_low/jaw_fix/out/rigged/aletheia_A2_rigged_head_v19.glb`)
  is an assembly of the pieces named on this page, bound to one skeleton by this kit's tools.
- The transparent coat on spring bones (`work/bestiary/human/aletheia/coat_rig/armpit_fix/`) and Aporia's woven trench
  on spring bones (`work/bestiary/human/aletheia/coat_rig_aporia/`) were pattern-cut, draped, rigged and baked by this
  kit's tools after the characters' own coat designs; no third-party or generated mesh is in them.
- The jumpsuit hardware (v1, and v2 with the belt) and zippers, the tentacles, the eye displays and their runtime, and
  the hair were designed and built from scratch by this kit's tools for the characters; no third-party or generated
  mesh is in them.
- The hard-surface forearm and hand were built new by this kit's tools (SDF parts, hand-authored lows, baked), part by
  part after the shapes of the owner's high-poly model; no generated mesh is in the files.
- The neck piece is built on the neck rings of this kit's own base woman (her sources are listed above) and coloured
  from the head piece's own skin.

## Downloaded but not used in anything shipped

- ICT-FaceKit (MIT) was read for a plan; nothing derived from it ships.
- Reference photographs from Wikimedia Commons (various CC BY, CC BY-SA and public-domain files) were looked at and
  measured; none is shipped, and no texture was traced from them.

## Human Creator WIP 790

The [portrait runtime](human_creator/README.md) uses the following additional files under
`work/bestiary/human_creator/`. The two large bodies and skin packs are split for storage.
The [asset index](human_creator/split_assets.json) gives the original sizes and checksums.

- **GNM Head v3** (Google LLC, [Apache 2.0](licenses/GNM-LICENSE-Apache-2.0.txt)). The heads
  in `face2/assets201/`, head bases and seed tables in `face/out/` and identity solvers in
  `face2/out/` use GNM geometry, identity components and joint information. We fitted and
  conditioned the head model, joined the neck, adapted the facial rig, eyelids, mouth and ears,
  and stored the derived basis and fitting data for playback. Brows, lashes, scalp coats,
  collision grids and skin maps use this fitted surface for attachment or sampling.
  The bodies retain their embedded third-party notices.
- **MakeHuman / MPFB2**. The CC0 assets credited above provide the body reference,
  hand and foot geometry and joint placement for the models and derived body bases in
  `mesh/assets_v9/`. The preintegrated skin table, additional skin lookup tables in `look/assets/`
  and iris structure use the measurements and Ylem's public-domain iris image credited above.
- **Portrait measurements**. [Face Research Lab London Set](https://doi.org/10.6084/m9.figshare.5047666)
  by Lisa DeBruine and Benedict Jones, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  The kit aggregates and normalizes measurements for brow outlines, colour, facial proportions,
  identity sampling and lip colour. It fits the results to synthetic heads and generates the
  cards and supporting textures. The source photographs and individual landmarks are excluded.
- **Motion measurements**. The arm and body limit tables use rounded or averaged results from
  [Gill et al. (2020)](https://doi.org/10.1186/s12891-020-03665-9) and
  [Moromizato et al. (2016)](https://doi.org/10.1186/s40101-016-0112-8)
  (both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), the
  [CDC Normal Joint Range of Motion Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html)
  and the sources identified in the tables. The rig uses these values to constrain animated poses.
