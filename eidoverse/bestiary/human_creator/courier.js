// Two messengers at night, in the outfit called the Night courier: strap boots, work trousers, a ribbed top and
// a rain jacket. After a second and a half she turns to him, the eyes first, then the head, then the rest.
const people = [];

// a night sky over a lit street: dark above, a little cold light along the horizon
function nightSky() {
    const W = 256, H = 128, data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < H; y++) {
        const up = Math.sin(((y + 0.5) / H - 0.5) * Math.PI), band = Math.exp(-((up - 0.12) ** 2) / 0.03);
        for (let x = 0; x < W; x++) data.set([half(0.10 + 0.24 * band), half(0.125 + 0.30 * band), half(0.155 + 0.37 * band), half(1)], 4 * (y * W + x));
    }
    const sky = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.minFilter = sky.magFilter = THREE.LinearFilter;
    sky.needsUpdate = true;
    return THREE.pmremTexture(sky);
}

// a light that casts its shadow over both; size: how large it looks from the skin (radians)
function lamp(colour, intensity, position, size) {
    const light = new THREE.DirectionalLight(colour, intensity);
    light.position.set(...position);
    light.target.position.set(0, 0.95, 0);
    light.castShadow = true;
    light.shadow.mapSize.set(4096, 4096);
    light.shadow.bias = -0.00004;
    light.shadow.normalBias = 0.0004;
    Object.assign(light.shadow.camera, { left: -1.3, right: 1.3, top: 1.2, bottom: -1.2, near: 0.5, far: 12 });
    light.userData.skinSpecularSize = size;
    return light;
}

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({
        canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE
    });
    renderer.setSize(WIDTH, HEIGHT);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.6;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    await renderer.init();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x16202a);
    scene.environmentNode = nightSky();
    const camera = new THREE.PerspectiveCamera(22, WIDTH / HEIGHT, 0.05, 30);
    camera.position.set(-0.55, 1.25, 5.65);
    camera.lookAt(0.05, 0.93, 0);

    const { createHumanCandidate, portraitWindow } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    const key = lamp(0xe6efff, 3.4, [-2.4, 3.4, 4.6], 0.25);              // a shop window
    const street = lamp(0xffb070, 1.9, [2.8, 3.6, -3.0], 0.3);            // a street lamp behind them
    scene.add(key, key.target, street, street.target);
    portraitWindow(key);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardNodeMaterial({ color: 0x2a3138, roughness: 0.55 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const wear = ['strapboots', 'courier', 'ribtop', 'rainshell'];
    const her = await createHumanCandidate({
        sex: 'F', age: 27, face: { seed: 41 }, body: { height_cm: 170, bmi: 21.5 }, skin: { tone: 'light' }, eyes: 'green',
        hair: { style: 'bob_bangs', colour: 'black' }, position: [-0.43, 0, 0.02], heading: 0.18, outfit: { wear }
    });
    const him = await createHumanCandidate({
        sex: 'M', age: 33, face: { seed: 14 }, body: { height_cm: 181, bmi: 23.5 }, skin: { tone: 'deep' }, eyes: 'dark_brown',
        hair: { style: 'locs', colour: 'black' }, beard: 'stubble', position: [0.43, 0, 0], heading: -0.26, outfit: { wear }
    });
    for (const h of [her, him]) { scene.add(h.group); people.push(h); }
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    if (t >= 1.5 && !globalThis._turned) {
        globalThis._turned = true;
        people[0].lookTo({ yaw: 55, up: 4 }, { body: 0.5 });
    }
    for (const h of people) h.update(t);
    await globalThis._r.renderAsync(globalThis._s, globalThis._c);
};
