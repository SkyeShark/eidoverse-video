// horn_scales.js: A COAT OF HORN SCALES, each a plate of its own with a tone of its own, over dry hide. It wears horn_hide.js (dust, tone, wear, wet: one set of numbers for scales, skin and face) and adds what a
// coat of many plates needs. For any glb material that says extras { bestiary: 'horn_scales' }.
//   attribute _SEAT (four bytes a point)   R the plate's own light or dark (.5 = as painted), G redder or greyer, B how dusty it is, A how open the place lies past his own body (every point has it, skin too)
//   opts of create, live too:  coat 0 every plate alike .. 1 as in life .. 2 a patchwork;  slate 0 as built .. 1 blue-grey, -1 brown;  dustColor: the earth he lives on (red-brown savanna soil)
const THREE = globalThis.THREE;
import { hornUniforms, hornMaterial } from './horn_hide.js';

export function scaleUniforms(o = {}) {
    const u = THREE.uniform;
    return { ...hornUniforms({ dustColor: 0x9b6a4c, ...o }), coat: u(o.coat ?? 1.0), slate: u(o.slate ?? 0.0) };
}

export function dressScales(o, U) {
    const { attribute, vec3, float, mix, texture, uv } = THREE;
    const src = o.material, page = src.userData?.page;
    if (!src.userData.bestiaryHorn) {
        const m = hornMaterial(src, U), seat = o.geometry.attributes._seat ? attribute('_seat', 'vec4') : null;
        if (seat) {
            m.aoNode = m.aoNode.mul(seat.a.mul(0.72).add(0.28));                                          // (hidden places are dim, not black: he rolls up, and then other places lie open)
            if (page === 'coat') {
                // light and dark, red and grey, plate by plate
                const t = seat.r.sub(0.5).mul(U.coat), h = seat.g.sub(0.5).mul(U.coat).sub(U.slate.mul(0.55));
                const pk = texture(src.roughnessMap, uv());
                const warm = h.clamp(0.0, 0.36).mul(pk.b.mul(U.dust.min(1.4)).mul(0.80).clamp(0.0, 0.85).oneMinus()), cool = h.min(0.0);      // belly and legs run into dark amber brown, the back stays a worn grey; earth in the gaps keeps its own colour
                let c = m.colorNode.mul(t.mul(1.5).exp()).mul(vec3(warm.mul(0.80).add(cool.mul(0.12)).add(1.0), warm.mul(-0.52).add(1.0), warm.mul(-1.55).add(cool.mul(-0.22)).add(1.0)));
                // an old coat: the ribs rubbed off, the back polished pale
                const up = THREE.normalWorldGeometry.y.smoothstep(0.1, 0.9), grey = c.dot(vec3(0.33, 0.45, 0.22));
                c = mix(c, vec3(grey.mul(1.25).add(0.02)).mul(vec3(1.06, 1.0, 0.92)), U.wear.mul(up.mul(0.6).add(0.15)));
                // earth stays in the grooves and where a plate comes out from under the others, on some plates more; only straight out of the burrow (dust over 1) it also lies as a thin veil on what looks up
                const groove = pk.b.mul(0.55).add(pk.r.oneMinus().mul(0.35)).clamp(0.0, 1.0), veil = groove.mul(seat.b.mul(0.55).add(0.20)).mul(up.mul(0.35).add(0.65)).mul(U.dust.min(1.0)).add(up.mul(0.42).mul(U.dust.sub(1.0).clamp(0.0, 1.0))).mul(U.wet.oneMinus()).clamp(0.0, 0.75);
                m.colorNode = mix(c, vec3(U.dustColor).mul(0.80), veil);
                m.roughnessNode = m.roughnessNode.add(0.02).add(seat.b.sub(0.45).mul(0.26)).add(veil.mul(0.40)).clamp(0.08, 1.0);          // the back rubbed dull, flanks and legs with a satin shine
                // each plate is a leaf of horn that is seen from below as well (the tail's edge, the ball as it opens): there it is plain, darker and duller, its ribs hardly show. Shadows are cast as before, by what looks away from the light
                const out = THREE.frontFacing.select(float(1.0), float(0.0));
                m.colorNode = mix(m.colorNode.mul(0.55).add(vec3(0.012, 0.009, 0.007)), m.colorNode, out); m.roughnessNode = mix(float(0.72), m.roughnessNode, out);
                m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide;
            }
        }
        m.userData = { ...src.userData, bestiaryHorn: true };
        m.name = src.name;
        o.material = m;
    }
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryHorn = true;
    return U;
}

// (one set of numbers for everybody, for a scene that dresses its meshes itself)
let one = null;
export const dress = (o) => (o.material?.userData?.bestiary === 'horn_scales' ? dressScales(o, (one ??= scaleUniforms())) : null);
