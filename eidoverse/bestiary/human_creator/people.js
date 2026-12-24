// A group portrait of four strangers. randomPerson(seed) returns plain options for the creator:
// change the seeds, or give what you want kept, e.g. randomPerson(7, { sex: 'M', age: 62 }).
const SEEDS = [60, 5, 31, 14];
const people = [];

// a studio's soft grey sky: skin, eyes and hair all live from it
function studioSky() {
    const W = 256, H = 128, data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat;
    for (let y = 0; y < H; y++) {
        const up = Math.min(1, Math.max(0, (Math.sin(((y + 0.5) / H - 0.5) * Math.PI) + 0.15) / 0.3));
        const v = half(0.1 + 0.42 * up * up * (3 - 2 * up));
        for (let x = 0; x < W; x++) data.set([v, v, v, half(1)], 4 * (y * W + x));
    }
    const sky = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.minFilter = sky.magFilter = THREE.LinearFilter;
    sky.needsUpdate = true;
    return THREE.pmremTexture(sky);
}

// a light that casts its shadow over the group; size: how large it looks from the skin (radians)
function lamp(colour, intensity, position, size) {
    const light = new THREE.DirectionalLight(colour, intensity);
    light.position.set(...position);
    light.target.position.set(0, 1.55, -0.1);
    light.castShadow = true;
    light.shadow.mapSize.set(4096, 4096);
    light.shadow.bias = -0.00004;
    light.shadow.normalBias = 0.0004;
    Object.assign(light.shadow.camera, { left: -0.95, right: 0.95, top: 0.6, bottom: -0.6, near: 0.5, far: 12 });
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
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    await renderer.init();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a3840);
    scene.environmentNode = studioSky();
    const camera = new THREE.PerspectiveCamera(8.8, WIDTH / HEIGHT, 0.05, 20);

    const { createHumanCandidate, portraitWindow, randomPerson } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    const key = lamp(0xfff2e4, 2.9, [-1.9, 3.9, 4.6], 0.19);
    const edge = lamp(0xdfe8ff, 1.3, [2.6, 3.4, -3.6], 0.57);
    scene.add(key, key.target, edge, edge.target);
    portraitWindow(key);

    // what they wear: the wardrobe's own T-shirt, jeans, socks and sneakers, each shirt in another dye
    const DYES = [0x7c2f3a, 0x2f4a5e, 0xd9d3c6, 0x4a5a3c];
    for (const [i, seed] of SEEDS.entries()) {
        const who = randomPerson(seed);
        // as for a group portrait: two rows, and shorter people on a step (position's height is their ground)
        const step = (174 - who.body.height_cm) * 0.0075;
        const outfit = { wear: ['socks', 'sneakers', 'jeans', 'tee'], dye: { tee: DYES[i % DYES.length] } };
        const h = await createHumanCandidate({ ...who, outfit, position: [(i - (SEEDS.length - 1) / 2) * 0.27, step, i % 2 ? -0.3 : 0] });
        scene.add(h.group);
        people.push(h);
        console.log('[people]', JSON.stringify(who));
    }
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    // they blink and look about by themselves; a face can be asked for more
    if (t >= 1.5 && !globalThis._asked) {
        globalThis._asked = true;
        people[1].express('smile', { for: 2.5 });
        people[3].express('doubt', { for: 2 });
    }
    for (const h of people) h.update(t);
    // the camera looks at the middle of all eyes; it follows them until everybody stands, then keeps still
    const camera = globalThis._c;
    if (!(camera.userData.still > 20)) {
        const eye = new THREE.Vector3();
        let height = 0;
        for (const h of people) {
            h.group.updateMatrixWorld(true);
            height += h.vrm.humanoid.getRawBoneNode('leftEye').getWorldPosition(eye).y / people.length;
        }
        camera.userData.still = Math.abs(height - (camera.userData.height ?? 0)) < 0.002 ? (camera.userData.still ?? 0) + 1 : 0;
        camera.userData.height = height;
        camera.position.set(0, height + 0.05, 3.9);
        camera.lookAt(0, height - 0.055, -0.15);
    }
    await globalThis._r.renderAsync(globalThis._s, camera);
};
