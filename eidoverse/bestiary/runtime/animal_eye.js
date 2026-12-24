// animal_eye.js: THE EYE OF A LIVING ANIMAL: a clear dome, behind it an iris that stands back in the water (it swims when one walks round her) and a pupil that opens and closes while the game runs.
// For any glb material that says extras { bestiary: 'animal_eye', eye: { ... } }. One globe is a cap of some 230 triangles whose texture coordinates are the plane of the iris seen square from in front.
//
//   baseColorTexture    the whole eye painted flat (what a loader sees that does not know this file)
//   emissiveTexture     THE IRIS WITHOUT ITS PUPIL, unrolled: across = once round it from the top, up = from the pupil's edge (0) to the rim (1).  R how light the fibre is / 2, G warmer flecks, B the pale halo
//   metallicRoughness   R how open the place on the globe lies between the lids
//   extras.eye          millimetres: span (half the side the page shows), ball, dome, stand (the dome's middle before the globe's), limbus, iris_at, iris; water (its refraction); slit 1 | 0 (a cat's | a round pupil);
//                       first, last, copper, blue: { halo, belt, rim, fleck } linear colours of the iris
//
// NUMBERS WHILE SHE RUNS (uniforms, nothing is compiled anew):   eye.set({ pupil: 0 a line .. 1 wide open, colour: 0 .. 1 .. 2 (a cat: green, gold, copper), blue: 0 .. 1, bright })
//   a cat in the sun .05, in a room .30, at dusk .70: pupilFor(light) gives one from how light it is where she stands
const THREE = globalThis.THREE;

export function eyeUniforms(opts = {}) {
    return {
        pupil: THREE.uniform(opts.pupil ?? 0.17), colour: THREE.uniform(opts.colour ?? 0.55), blue: THREE.uniform(opts.blue ?? 0.0), bright: THREE.uniform(opts.bright ?? 1.0),
        set(o = {}) { for (const k of ['pupil', 'colour', 'blue', 'bright']) if (typeof o[k] === 'number') this[k].value = o[k]; return this; },
    };
}
// light: 0 night .. 1 the sun on snow
export const pupilFor = (light) => 0.04 + 0.86 * Math.pow(1 - Math.min(1, Math.max(0, light)), 1.7);

export function animalEyeMaterial(src, U) {
    const { texture, uv, vec2, vec3, float, mix, dot, cross, normalize, sqrt, max, min, clamp, abs, smoothstep, step, positionViewDirection, normalView, tangentView, bitangentView, cameraViewMatrix, vec4, dFdx, dFdy, atan, fract, log2 } = THREE;
    const E = src.userData.eye, map = src.emissiveMap, open = src.roughnessMap;
    for (const t of [map, open]) if (t) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
    if (map) { map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping; map.anisotropy = 4; }
    const F = (v) => float(v), st = uv();
    // where on the globe: x outward, y up, z the way she looks (mm from the globe's middle)
    // (a page's height runs DOWN, the frame of a normal map runs UP: with q.y = v the water would bend every ray the wrong way in height, and a slit pupil would become a tall bar under the upper lid)
    const q = vec2(st.x.sub(0.5), F(0.5).sub(st.y)).mul(2 * E.span), r2 = dot(q, q);
    const dome = step(r2, F(E.limbus * E.limbus));
    const z = mix(sqrt(max(F(E.ball * E.ball).sub(r2), 0.0)), sqrt(max(F(E.dome * E.dome).sub(r2), 0.0)).add(E.stand), dome);
    const P = vec3(q.x, q.y, z);
    const N = normalize(vec3(q.x, q.y, z.sub(dome.mul(E.stand))));
    const T = normalize(vec3(1, 0, 0).sub(N.mul(N.x))), B = cross(N, T);
    // the same frame as the picture has it (carried by the bones): from one to the other and back
    const Tv = normalize(tangentView), Bv = normalize(bitangentView), Nv = normalize(normalView);
    const seen = vec3(dot(positionViewDirection, Tv), dot(positionViewDirection, Bv), dot(positionViewDirection, Nv));
    const V = normalize(T.mul(seen.x).add(B.mul(seen.y)).add(N.mul(seen.z)));
    const toView = (d) => normalize(Tv.mul(dot(d, T)).add(Bv.mul(dot(d, B))).add(Nv.mul(dot(d, N))));
    const upV = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
    const up = vec2(dot(upV, Tv).mul(T.x).add(dot(upV, Bv).mul(B.x)).add(dot(upV, Nv).mul(N.x)), dot(upV, Tv).mul(T.y).add(dot(upV, Bv).mul(B.y)).add(dot(upV, Nv).mul(N.y)));
    // through the water to the iris' plane
    const eta = 1 / (E.water ?? 1.336), c = clamp(dot(V, N), 0.02, 1.0);
    const k = sqrt(max(F(1).sub(F(eta * eta).mul(F(1).sub(c.mul(c)))), 0.0));
    const R = V.mul(-eta).add(N.mul(c.mul(eta).sub(k)));
    const X = P.xy.add(R.xy.mul(F(E.iris_at).sub(z).div(min(R.z, -0.05)))).toVar();
    const rr = X.length().max(1e-4), ca = abs(X.x).div(rr).add(1e-5), sa = abs(X.y).div(rr).add(1e-5);
    // the pupil: a slit is a short lens with pointed ends, wide open it is an oval; round for an animal without a slit
    const hw = U.pupil.mul(4.9).add(0.22), hh = (E.slit ?? 1) ? hw.mul(0.86).add(1.05) : hw;
    const lens = hw.mul(2).div(ca.add(sqrt(ca.mul(ca).add(hw.mul(hw).mul(4).mul(sa.mul(sa)).div(hh.mul(hh))))));
    const oval = F(1).div(sqrt(ca.div(hw).pow(2).add(sa.div(hh).pow(2))));
    const rp = (E.slit ?? 1) ? mix(lens, oval, clamp(U.pupil.sub(0.02).div(0.36), 0.0, 1.0)) : oval;           // (half open it is a soft lens, no diamond with straight sides, long before it is round)
    const t = clamp(rr.sub(rp).div(max(F(E.iris).sub(rp), 0.3)), 0.0, 1.0);
    const th = fract(atan(X.y, X.x).sub(Math.PI / 2).div(2 * Math.PI));
    const px = max(dFdx(X).length(), dFdy(X).length());
    const w = texture(map, vec2(th, t.mul(0.97).add(0.015))).level(clamp(log2(px.mul(E.texels ?? 11.9)), 0.0, 5.0));
    const cop = E.copper || E.last, blu = E.blue || E.first;                                           // colour 0 .. 1 .. 2: green, gold, copper; blue beside it
    const col = (n) => mix(mix(mix(vec3(...E.first[n]), vec3(...E.last[n]), clamp(U.colour, 0.0, 1.0).pow(1.5)), vec3(...cop[n]), clamp(U.colour.sub(1.0), 0.0, 1.0)), vec3(...blu[n]), U.blue);
    let C = mix(col('belt'), col('rim'), smoothstep(0.52, 0.94, t));
    C = mix(C, col('halo'), w.b.mul(0.80));
    C = mix(C, col('fleck'), w.g);
    C = C.mul(E.rays ? w.r.mul(2.0).pow(E.rays) : w.r.mul(2.0)).mul(mix(1.38, 0.96, smoothstep(0.0, 0.75, t)));                              // lighter toward the middle

    // fibres finer than a page of 256 holds; they fade before they are as small as a pixel
    const a2 = th.mul(2 * Math.PI), ring = vec2(a2.cos(), a2.sin());
    const fine = THREE.mx_noise_float(vec3(ring.mul(14.0), t.mul(2.4))).mul(0.55).add(THREE.mx_noise_float(vec3(ring.mul(36.0), t.mul(5.0).add(7.0))).mul(0.50));
    C = C.mul(F(1).add(fine.mul(0.60).mul(F(1).sub(smoothstep(0.05, 0.16, px)))));
    const rim = smoothstep(E.iris - (E.ring?.[0] ?? 1.15), E.iris - 0.05, rr);          // rays: how strongly light and dark fibres part (1 as painted); ring: [how wide, how late it begins, how dark] the dark ring is
    C = C.mul(F(1).sub((E.ring ? rim.pow(E.ring[1]) : rim).mul(E.ring?.[2] ?? 0.80)));                         // the dark ring where iris meets white

    C = C.mul(smoothstep(0.02, 0.34, rr.sub(rp)).mul(0.5).add(0.5));
    C = mix(vec3(0.0016, 0.0017, 0.0020), C, smoothstep(-0.06, 0.08, rr.sub(rp)));
    // light from above is gathered by the dome on the iris' lower half; the lids lie over its upper one
    const fall = clamp(dot(X, up).div(E.iris), -1.0, 1.0);
    C = C.mul(F(1.06).sub(fall.mul(0.42)));
    const on = F(1).sub(smoothstep(E.iris, E.iris + 0.30, rr)).mul(dome);
    const lid = open ? texture(open, st).r : F(1);
    const white = vec3(...(E.white || [0.090, 0.060, 0.048])).mul(0.8);
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.colorNode = mix(white, C.mul(U.bright).mul(1.62), on).mul(lid.mul(0.80).add(0.20));
    // the iris is a flat ring in the water: it takes the light as one plane, a little hollow; the wet dome over it carries the mirror
    const bowl = normalize(vec3(X.x.mul(-0.045), X.y.mul(-0.045), 1.0));
    m.normalNode = toView(normalize(mix(N, bowl, on.mul(0.86))));
    m.roughnessNode = mix(F(0.42), F(0.62), on);
    m.metalnessNode = F(0);
    // what lies under water mirrors nothing itself: else the sky lies on her iris twice, once on the water and once on the iris, and a black pupil is grey. three r184 never reads specularIntensityNode: three's own setupSpecular with the
    // share per pixel in its place, as bestiary.js does it for the beetle
    const own = F(1).sub(on.mul(0.96));
    m.setupSpecular = function () {
        const S = THREE.TSL;
        S.ior.assign(F(1.5));
        S.specularColor.assign(vec3(0.04).mul(own));
        S.specularColorBlended.assign(S.specularColor);
        S.specularF90.assign(own);
    };
    const mir = lid.mul(mix(F(E.shine?.[0] ?? 0.35), F(E.shine?.[1] ?? 1.0), smoothstep(-0.25, 0.75, dot(N.xy, up)))).add(0.03);
    // shine [below, above]: how much of the sky the dome mirrors; over 1 for a dark round eye that lives by the window in it (never more than all of the light, or its rim would take light away)
    m.clearcoatNode = E.shine ? min(mir, F(0.98).div(F(0.04).add(F(0.96).mul(F(1).sub(clamp(dot(V, N), 0.0, 1.0)).pow(5))))) : mir;                                                        // (the iris no longer mirrors by itself, so the water may mirror whole: the window stands in her eye)
    m.clearcoatRoughnessNode = F(E.wet ?? 0.13);                                                                  // (at .05 the lamp was one white point: an eye has a glint one sees across a room)
    m.clearcoatNormalNode = Nv;
    m.aoNode = lid.mul(0.7).add(0.3);
    m.name = (src.name || 'eye') + '_animal_eye';
    return m;
}

// dress a mesh whose material carries the key (bestiary.js's mesh walk, before every family's own route)
export function dressAnimalEye(o, U) {
    o.material = animalEyeMaterial(o.material, U);
    o.castShadow = false;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryEye = true;
}
