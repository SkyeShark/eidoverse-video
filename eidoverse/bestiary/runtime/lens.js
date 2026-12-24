// lens.js: A CLOSE-UP LENS. A picture of an animal ten millimetres long is taken from a hand's breadth away: a few millimetres are sharp, what lies before and behind melts away. Without it a
// macro picture looks like a model on a table, and every texel of the ground behind her is seen. One pass on the lit frame before tone mapping, 72 looks round every pixel.
//
//     const lens = closeUpLens({ width: WIDTH, height: HEIGHT });       // in setup(), before the first frame (it takes the engine's colour hook: globalThis._autoEnhanceColorHook)
//     lens.set(camera, { focus, sharp, fall, radius, turn });           // every frame, scene units: focus = how far away the sharp plane lies; sharp = how far on both sides nothing softens;
//                                                                       // fall = distance beyond that at which half of the full softness is reached; radius = the full softness in pixels (0: off); turn: another start of the spiral
// HOW: a pixel gathers what its neighbours throw onto it: each neighbour reaches as far as it is out of focus itself; one that lies BEHIND the pixel reaches over it only as far as the pixel is out of focus too. So a soft leaf
// before her spreads over her edge, and a soft ground never eats into her sharp outline (three's own node does both wrongly: a bright rim round sharp things). Depth is read as it is (a copy in half precision is off by almost a
// life millimetre here).
const THREE = globalThis.THREE;
export function closeUpLens({ width, height, looks = 72 }) {
    const { Fn, Loop, uniform, uv, vec2, vec4, float, smoothstep, mix, min, select, fract, dot, screenCoordinate, convertToTexture, perspectiveDepthToViewZ } = THREE;
    const U = { focus: uniform(5), sharp: uniform(0.01), fall: uniform(0.3), radius: uniform(0), near: uniform(0.1), far: uniform(100), turn: uniform(0), px: uniform(new THREE.Vector2(1 / width, 1 / height)) };
    const soft = (z) => { const x = z.sub(U.focus).abs().sub(U.sharp).max(0.0); return x.div(x.add(U.fall)).mul(U.radius); };
    globalThis._autoEnhanceColorHook = (colorOut, sceneDepth) => {
        const src = convertToTexture(colorOut), far = (at) => perspectiveDepthToViewZ(sceneDepth.sample(at).r, U.near, U.far).negate();
        return Fn(() => {
            const at = uv().toVar(), z0 = far(at).toVar(), r0 = soft(z0).toVar(), sum = src.sample(at).rgb.toVar(), n = float(1.0).toVar();
            const turn = fract(fract(dot(screenCoordinate.xy.floor(), vec2(0.06711056, 0.00583715))).mul(52.9829189)).mul(6.2831853).add(U.turn).toVar();
            const gap = U.radius.mul(0.9 / Math.sqrt(looks)).max(0.5).toVar();
            Loop(looks, ({ i }) => {
                const r = float(i).add(0.5).div(looks).sqrt().mul(U.radius).toVar(), a = float(i).mul(2.39996323).add(turn).toVar(), q = at.add(vec2(a.cos(), a.sin()).mul(r).mul(U.px)).toVar();
                const c = src.sample(q).rgb.toVar(), z = far(q).toVar(), s = soft(z).toVar(), reach = select(z.greaterThan(z0), min(s, r0.mul(2.0)), s);
                sum.addAssign(mix(sum.div(n), c, smoothstep(r.sub(gap), r.add(gap), reach)));
                n.addAssign(1.0);
            });
            return vec4(sum.div(n), 1.0);
        })();
    };
    return {
        uniforms: U,
        set(camera, o) { U.near.value = camera.near; U.far.value = camera.far; for (const k of ['focus', 'sharp', 'fall', 'radius', 'turn']) if (o[k] != null) U[k].value = o[k]; },
    };
}
