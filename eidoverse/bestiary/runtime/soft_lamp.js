// soft_lamp.js: THE SHADOW OF A LAMP THAT HAS A SIZE: sharp where a claw touches, soft where a petal stands far off.
//
//     const lamp = softLamp(light);                    // in setup(): light = a DirectionalLight that casts, renderer.shadowMap.type = THREE.PCFShadowMap (its map can be read raw and compared)
//     lamp.set(camera, { wide: 4, turn: 0 });          // every frame, after the camera, the light, its target and its shadow camera are placed. wide: the lamp's half width as the thing sees it, degrees (0.27: the sun);
//                                                      // turn: another start of the spiral (a film frame that is the mean of several pictures gives each its own)
//
// WHAT A PLAIN WIDE FILTER DOES WRONG:
//   * it compares every place it asks with ONE depth. On a surface that lies slanting to the light half of these places are nearer to the lamp than the point itself: the surface shades itself, a white wing stands there grey.
//     Here each place is compared with the depth the surface's OWN PLANE has there;
//   * it is equally soft everywhere: narrow, and the shadow of a leaf far off is a paper cutting with every corner of its mesh; wide, and legs of a tenth of a millimetre lose their shadow and float. Here the map is first asked how
//     far away the thing is that shades (12 places), and the blur is as wide as this lamp makes it from there (20 places);
//   * things that let light through are drawn into the map with open texels (two by two). A place between two texels sees them unevenly: a comb of dots. Here every place is moved to the nearest CORNER of four texels: there the
//     map's own smoothing gives their exact mean.
const THREE = globalThis.THREE;
export function softLamp(light, { looks = 20, search = 12 } = {}) {
    const { Fn, uniform, vec2, ivec2, float, int, texture, textureLoad, interleavedGradientNoise, vogelDiskSample, screenCoordinate, normalViewGeometry, select, step } = THREE;
    const sh = light.shadow, S = sh.mapSize.x, V = () => uniform(new THREE.Vector3(0, 0, 1));
    const U = { right: V(), up: V(), to: V(), texel: uniform(1e-4), spread: uniform(100), most: uniform(40), turn: uniform(0) };           // (texel: a texel's width as a depth of the map, 0 .. 1; spread: texels of blur for a whole depth of distance)
    sh.filterNode = Fn(({ depthTexture, shadowCoord }) => {
        const at = shadowCoord.xy.mul(S).toVar(), z = shadowCoord.z.toVar();
        // how the depth of the surface's own plane changes from texel to texel (right, down)
        const n = normalViewGeometry, nl = n.dot(U.to), w = select(nl.lessThan(0.0), nl.min(-0.22), nl.max(0.22));
        const tilt = vec2(n.dot(U.right), n.dot(U.up).negate()).div(w).mul(U.texel).toVar(), four = tilt.x.abs().add(tilt.y.abs()).mul(0.5).toVar();
        const phi = interleavedGradientNoise(screenCoordinate.xy.floor()).add(U.turn).fract().mul(6.2831853).toVar();
        let sum = float(0.0), count = float(0.0);
        for (let i = 0; i < search; i++) {
            const o = vogelDiskSample(int(i), int(search), phi).mul(U.most).toVar();
            const gap = z.add(tilt.dot(o)).sub(textureLoad(depthTexture, ivec2(at.add(o).clamp(0.0, S - 1)))).toVar();
            const hit = step(four.add(U.texel.mul(o.length().mul(0.12).add(1.5))), gap).toVar();
            sum = sum.add(gap.mul(hit)); count = count.add(hit);
        }
        const c = count.toVar(), r = sum.div(c.max(1.0)).mul(U.spread).clamp(1.0, U.most).toVar();
        let lit = float(0.0);
        for (let i = 0; i < looks; i++) {
            const q = at.add(vogelDiskSample(int(i), int(looks), phi).mul(r)).add(0.5).floor().toVar(), o = q.sub(at).toVar();
            lit = lit.add(texture(depthTexture, q.div(S)).compare(z.add(tilt.dot(o)).sub(four).sub(U.texel.mul(o.length().mul(0.06).add(1.0)))));
        }
        return select(c.lessThan(0.5), float(1.0), lit.div(looks));
    });
    const v = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    return {
        uniforms: U,
        set(camera, { wide = 3, turn = 0, reach = 0.5 } = {}) {                                          // (reach: how far away, scene units, a thing still softens; beyond that no more)
            const c = sh.camera, texel = (c.right - c.left) / S, range = c.far - c.near;
            light.updateMatrixWorld(); light.target.updateMatrixWorld();
            // the shadow camera stands at the light and looks at its target, its own `up` as three sets it
            Z.copy(P.setFromMatrixPosition(light.matrixWorld)).sub(Q.setFromMatrixPosition(light.target.matrixWorld)).normalize(); X.crossVectors(c.up, Z).normalize(); Y.crossVectors(Z, X);
            for (const [k, a] of [['right', X], ['up', Y], ['to', Z]]) U[k].value.copy(v.copy(a).transformDirection(camera.matrixWorldInverse));
            const t = Math.tan(wide * Math.PI / 180);
            U.texel.value = texel / range; U.spread.value = t * range / texel; U.most.value = Math.min(110, Math.max(2, t * reach / texel)); U.turn.value = turn;
            sh.bias = -0.4 * texel / range; sh.normalBias = 0.8 * texel;
        },
    };
}
