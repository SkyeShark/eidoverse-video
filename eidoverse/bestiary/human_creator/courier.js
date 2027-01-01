// Two messengers at night, in the outfit called the Night courier: strap boots, work trousers, a ribbed top and
// a rain jacket. After a second and a half she turns to him, the eyes first, then the head, then the rest.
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
    const camera = new THREE.PerspectiveCamera(22, WIDTH / HEIGHT, 0.05, 30);
    camera.position.set(-0.55, 1.25, 5.65);
    camera.lookAt(0.05, 0.93, 0);

    const { createHumanCandidate, portraitWindow, portraitStudio, LIGHTS } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    // 'night' with its lamps moved: a cold shop window on the side she turns to, a warm street lamp behind them on the other
    const light = { ...LIGHTS.night, key: [0xb9ccff, 4.6], az: 36, el: 17, rim: [0xffac68, 2.4], rimAz: -146 };
    const studio = portraitStudio(renderer, scene, { light, at: [0, 0.95, 0], reach: 1.3, portraitWindow });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardNodeMaterial({ color: 0x1f252b, roughness: 0.85 }));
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
    studio.expose(people);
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
