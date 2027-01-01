const THREE = globalThis.THREE;
const D = Math.PI / 180;

export const LIGHTS = {
    studio: { key: [0xfff2e4, 4.2], rim: [0xe6edff, 1.9], az: -37, el: 27, rimAz: 157, rimEl: 30, sky: [[0.34, 0.34, 0.35], [0.080, 0.076, 0.072]], backdrop: 0x30393f, look: [1.35, 0.62, 1.3] },
    window: { key: [0xf1f5ff, 3.5], rim: [0xffffff, 1.1], az: -64, el: 24, rimAz: 156, rimEl: 32, sky: [[0.29, 0.33, 0.39], [0.130, 0.122, 0.112]], backdrop: 0x5d686d, look: [1.35, 0.70, 1.3] },
    evening: { key: [0xffb273, 3.3], rim: [0x8fb2ff, 2.3], az: 36, el: 13, rimAz: -152, rimEl: 28, sky: [[0.115, 0.150, 0.240], [0.065, 0.050, 0.040]], backdrop: 0x1e2430, look: [1.35, 0.85, 1.2] },
    night: { key: [0x9db8ff, 2.3], rim: [0xffac68, 2.9], az: -50, el: 16, rimAz: 150, rimEl: 28, sky: [[0.055, 0.070, 0.105], [0.036, 0.029, 0.024]], backdrop: 0x121822, look: [1.35, 1.0, 1.15] },
};

const LENS = { FROM: 0.16, TO: 0.60, STOPS: 0.95 };

export function develop(renderer, look = LIGHTS.studio.look) {
    const nodes = renderer.library?.toneMappingNodes;
    if (!nodes) throw new Error('develop() needs a WebGPURenderer');
    const { Fn, vec3, float, mat3, max, clamp, log2, pow, dot, mix, uniform } = THREE;
    const contrast = uniform(1), saturation = uniform(1), at = { stops: 0, more: 0 };
    const toWide = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
    const fromWide = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
    const inset = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
    const outset = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
    const curve = (x) => {
        const x2 = x.mul(x), x4 = x2.mul(x2);
        return x4.mul(x2).mul(15.5).sub(x4.mul(x).mul(40.14)).add(x4.mul(31.96)).sub(x2.mul(x).mul(6.868)).add(x2.mul(0.4298)).add(x.mul(0.1191)).sub(0.00232);
    };
    nodes.set(THREE.CustomToneMapping, Fn(([color, exposure]) => {
        const c = vec3(color).toVar(), LOW = float(-12.47393), HIGH = float(4.026069);
        c.assign(inset.mul(toWide.mul(c.mul(exposure))));
        c.assign(clamp(log2(max(c, 1e-10)).sub(LOW).div(HIGH.sub(LOW)), 0.0, 1.0));
        c.assign(pow(max(curve(c), vec3(0.0)), vec3(contrast)));
        c.assign(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, saturation));
        c.assign(fromWide.mul(pow(max(vec3(0.0), outset.mul(c)), vec3(2.2))));
        return clamp(c, 0.0, 1.0);
    }));
    renderer.toneMapping = THREE.CustomToneMapping;
    const lay = () => { renderer.toneMappingExposure = 2 ** (at.stops + at.more); };
    const api = {
        set([c, stops, s]) { contrast.value = c; saturation.value = s; at.stops = stops; lay(); return api; },
        more(stops) { at.more = stops; lay(); return api; },
        get stops() { return at.stops + at.more; },
    };
    return api.set(look);
}

function plainSky([up, down]) {
    const W = 256, H = 128, half = THREE.DataUtils.toHalfFloat, data = new Uint16Array(W * H * 4);
    for (let y = 0; y < H; y++) {
        const t = Math.min(1, Math.max(0, (Math.sin(((y + 0.5) / H - 0.5) * Math.PI) + 0.15) / 0.3)), k = t * t * (3 - 2 * t);
        const v = [0, 1, 2].map((i) => half(down[i] + (up[i] - down[i]) * k));
        for (let x = 0; x < W; x++) data.set([v[0], v[1], v[2], half(1)], 4 * (y * W + x));
    }
    const sky = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.minFilter = sky.magFilter = THREE.LinearFilter;
    sky.needsUpdate = true;
    return sky;
}

export function portraitStudio(renderer, scene, { light = 'studio', at = [0, 1.5, 0], from = 0, reach = 1, portraitWindow = null, backdrop = true, shadow = 4096 } = {}) {
    const picture = develop(renderer), target = new THREE.Vector3(...at), key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight();
    let L = null, side = from * D, open = 0;
    const said = globalThis._bloomParams?.threshold !== undefined;
    key.castShadow = true;
    key.shadow.mapSize.set(shadow, shadow);

    key.userData.skinSpecularSize = 0.19; key.userData.skinShadowSize = 0.245; rim.userData.skinSpecularSize = 0.57;
    portraitWindow?.(key);
    scene.add(key, key.target, rim, rim.target);
    let env = null;

    function place() {
        const put = (lamp, az, el, far) => {
            const a = side + az * D, e = el * D;
            lamp.target.position.copy(target); lamp.target.updateMatrixWorld();
            lamp.position.set(target.x + far * Math.cos(e) * Math.sin(a), target.y + far * Math.sin(e), target.z + far * Math.cos(e) * Math.cos(a));
        };
        put(key, L.az, L.el, 5); put(rim, L.rimAz, L.rimEl, 5);
    }
    function backdropNow() { if (backdrop) (scene.background ??= new THREE.Color()).set(L.backdrop).multiplyScalar(2 ** -open); }

    const studio = {
        key, rim, picture,

        light(name) {
            L = typeof name === 'string' ? LIGHTS[name] : { ...LIGHTS.studio, ...name };
            if (!L) throw new Error(`no such light: ${name} (there are ${Object.keys(LIGHTS).join(', ')})`);
            key.color.set(L.key[0]); key.intensity = L.key[1]; rim.color.set(L.rim[0]); rim.intensity = L.rim[1];
            const sky = plainSky(L.sky);
            if (env) env.value = sky; else env = scene.environmentNode = THREE.pmremTexture(sky);

            if (!said) globalThis._bloomParams = { ...globalThis._bloomParams, threshold: Math.max(0.85, 0.9 * (Math.max(L.key[1], L.rim[1]) / Math.PI + Math.max(...L.sky[0]))) };
            picture.set(L.look); place(); backdropNow();
            return studio;
        },

        reach(m) {
            const c = key.shadow.camera;
            c.left = c.bottom = -m; c.right = c.top = m; c.near = 0.05; c.far = 12; c.updateProjectionMatrix();
            key.shadow.bias = -0.00004 * Math.max(0.6, m); key.shadow.normalBias = 0.0004 * Math.max(0.75, m);
            return studio;
        },

        expose(people) {
            const X = people.map((h) => h.uniforms?.melanin?.value).filter(Number.isFinite).map((m) => { const x = Math.min(1, Math.max(0, (m - LENS.FROM) / (LENS.TO - LENS.FROM))); return x * x * (3 - 2 * x); });
            open = X.length ? LENS.STOPS * X.reduce((a, b) => a + b, 0) / X.length : 0;
            picture.more(open); backdropNow();
            return studio;
        },

        follow(camera, middle = target) {
            target.copy(middle);
            side = Math.atan2(camera.position.x - target.x, camera.position.z - target.z);
            place();
            return studio;
        },
    };
    return studio.reach(reach).light(light);
}
