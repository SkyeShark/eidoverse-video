// feather_gloss.js: THE GREEN AND BRONZE THAT LIE ON DARK FEATHERS: thin layers in the barbs throw back one colour more than the others, and another one at a flat angle. A number a point says how much of it a feather has (TEXCOORD_1, x), two colours say which
// (the material's extras gloss: { near: [r, g, b], far: [r, g, b], power, rough }); pale parts of a feather have none. A plumage without the numbers stays as it is.
// near2, far2: a second pair of colours, y says how much of it (blue to violet beside green to bronze).
//   feathersGloss(mesh, uniforms, opts)      after plumage.js dressPlumage
const THREE = globalThis.THREE;
export function feathersGloss(o, U = null, opts = {}) {
    const m = o.material, g = m?.userData?.gloss;
    if (!g || !o.geometry.hasAttribute('uv1') || o.userData.glossed) return;
    o.userData.glossed = true;
    const { attribute, float, vec3, mix, smoothstep, clamp, dot, normalView, positionViewDirection, diffuseColor, specularColor, specularColorBlended, specularF90 } = THREE;
    const k = opts.gloss ?? 1, much = attribute('uv1', 'vec2').x, lum = dot(diffuseColor.rgb, vec3(0.30, 0.55, 0.15)), dark = smoothstep(0.20, 0.035, lum), nv = clamp(dot(normalView, positionViewDirection), 0, 1);
    const pair = attribute('uv1', 'vec2').y, two = (a, b) => (b ? mix(vec3(...a), vec3(...b), pair) : vec3(...a)), tint = mix(two(g.far, g.far2), two(g.near, g.near2), smoothstep(0.30, 0.80, nv)), much2 = much.mul(dark).mul(g.power ?? 1).mul(k);
    const inner = m.setupSpecular?.bind(m);
    m.setupSpecular = () => { inner?.(); const c = mix(vec3(0.022), tint, much2); specularColor.assign(c); specularColorBlended?.assign(c); specularF90.assign(mix(float(0.12), float(0.42), much2)); };
    if (m.roughnessNode) m.roughnessNode = mix(m.roughnessNode, float(g.rough ?? 0.36), much2.clamp(0, 1).mul(0.75));
    else { const { texture, uv } = THREE; if (m.roughnessMap) m.roughnessNode = mix(texture(m.roughnessMap, uv()).g, float(g.rough ?? 0.36), much2.clamp(0, 1).mul(0.75)); }
}
