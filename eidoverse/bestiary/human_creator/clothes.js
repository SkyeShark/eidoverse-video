// Two people from head to foot, dressed from the wardrobe. After three seconds they change:
// another dye at once, and one garment less while the scene goes on.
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
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    await renderer.init();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a3840);
    scene.environmentNode = studioSky();
    const camera = new THREE.PerspectiveCamera(22, WIDTH / HEIGHT, 0.05, 30);
    camera.position.set(0.7, 1.2, 5.35);
    camera.lookAt(0, 0.92, 0);

    const { createHumanCandidate, portraitWindow } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    const key = lamp(0xfff2e4, 2.3, [-1.9, 3.9, 4.6], 0.19);
    const edge = lamp(0xdfe8ff, 1.3, [2.6, 3.4, -3.6], 0.57);
    scene.add(key, key.target, edge, edge.target);
    portraitWindow(key);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardNodeMaterial({ color: 0x55636a, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // a list is worn from the skin outwards; `dye` gives any of it another colour
    const her = await createHumanCandidate({
        sex: 'F', age: 31, face: { seed: 611 }, body: { height_cm: 169, bmi: 22.5 }, skin: { tone: 'tan' }, eyes: 'hazel',
        hair: { style: 'wavy', colour: 'brown' }, position: [-0.42, 0, 0], heading: 0.25,
        outfit: { wear: ['socks', 'sneakers', 'jeans', 'longsleeve'], dye: { longsleeve: 0x8a4a34 } }
    });
    const him = await createHumanCandidate({
        sex: 'M', age: 38, face: { seed: 21 }, body: { height_cm: 182, bmi: 25 }, skin: { tone: 'brown' }, eyes: 'dark_brown',
        hair: { style: 'fade', colour: 'black' }, beard: 'short', position: [0.42, 0, 0.05], heading: -0.2,
        outfit: { wear: ['socks', 'strapboots', 'jeans', 'tee', 'hoodie'], dye: { hoodie: 0x3d5145, tee: 0xc9c2b4 } }
    });
    for (const h of [her, him]) { scene.add(h.group); people.push(h); }
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    if (t >= 3 && !globalThis._changed) {
        globalThis._changed = true;
        people[0].dye({ longsleeve: 0x2b3a55 });
        people[1].dress({ wear: ['socks', 'strapboots', 'jeans', 'tee'], dye: { tee: 0xc9c2b4 } }, { slices: true });
    }
    for (const h of people) h.update(t);
    await globalThis._r.renderAsync(globalThis._s, globalThis._c);
};
