// A group portrait of five strangers. randomPerson(seed) returns plain options for the creator:
// change the seeds, or give what you want kept, e.g. randomPerson(7, { sex: 'M', age: 62 }).
const WHO = [
    { seed: 60, x: -0.62, z: 0.02, turn: 14, top: 'tee', dye: 0xb8453f },
    { seed: 5, x: -0.30, z: -0.34, turn: 9, top: 'hoodie', dye: 0x3f5a70 },
    { seed: 31, x: 0.02, z: 0.10, turn: -4, top: 'jumper' },
    { seed: 14, x: 0.35, z: -0.32, turn: -10, top: 'longsleeve', dye: 0x4a5a3c },
    { seed: 40, x: 0.66, z: 0.00, turn: -16, top: 'hoodie', dye: 0xc8b48c }
];
// 'studio', 'window', 'evening' or 'night'
const LIGHT = 'studio';
const people = [];

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({
        canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE
    });
    renderer.setSize(WIDTH, HEIGHT);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    await renderer.init();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(13.5, WIDTH / HEIGHT, 0.05, 20);

    const { createHumanCandidate, portraitWindow, portraitStudio, randomPerson } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    const studio = portraitStudio(renderer, scene, { light: LIGHT, at: [0, 1.5, -0.1], reach: 1.05, portraitWindow });

    for (const { seed, x, z, turn, top, dye } of WHO) {
        const who = randomPerson(seed);
        // as for a group portrait: two rows, and shorter people on a step (position's height is their ground)
        const step = (174 - who.body.height_cm) * 0.0075;
        const outfit = { wear: ['socks', 'sneakers', 'jeans', top], dye: dye ? { [top]: dye } : {} };
        const h = await createHumanCandidate({ ...who, outfit, position: [x, step, z], heading: turn * Math.PI / 180 });
        scene.add(h.group);
        people.push(h);
        console.log('[people]', JSON.stringify(who));
    }
    // the lens opens a little for deep skin, as a photographer does
    studio.expose(people);
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    // they blink and look about by themselves; a face can be asked for more
    if (t >= 0.5 && !globalThis._asked) {
        globalThis._asked = true;
        people[1].express('smile', { for: 4, amount: 0.8 });
        people[2].express('smile', { for: 4, amount: 0.45 });
        people[4].express('smile', { for: 4, amount: 0.6 });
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
        camera.position.set(0, height + 0.02, 4.1);
        camera.lookAt(0, height - 0.22, -0.12);
    }
    await globalThis._r.renderAsync(globalThis._s, camera);
};
