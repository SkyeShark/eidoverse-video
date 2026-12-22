// Four strangers side by side. randomPerson(seed) returns plain options for the creator:
// change the seeds, or give what you want kept, e.g. randomPerson(7, { sex: 'M', age: 62 }).
const SEEDS = [34, 5, 9, 21];
const people = [];

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({
        canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE
    });
    renderer.setSize(WIDTH, HEIGHT);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    await renderer.init();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x344150);
    const camera = new THREE.PerspectiveCamera(13.5, WIDTH / HEIGHT, 0.05, 20);

    const { createHumanCandidate, portraitWindow, randomPerson } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    const key = new THREE.DirectionalLight(0xffeedc, 2.9);
    key.position.set(-2, 2.5, 4);
    const edge = new THREE.DirectionalLight(0xc7ddff, 1.25);
    edge.position.set(2, 2, -3);
    scene.add(key, edge, new THREE.HemisphereLight(0xf2f6ff, 0xe2cfbd, 1.25));
    portraitWindow(key);

    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0x243f4b, roughness: 0.94 });
    for (const [i, seed] of SEEDS.entries()) {
        const who = randomPerson(seed);
        const h = await createHumanCandidate({ ...who, position: [(i - (SEEDS.length - 1) / 2) * 0.37, 0, i % 2 ? -0.32 : 0] });
        h.vrm.scene.getObjectByName('skin_BODY').material = cloth;
        scene.add(h.group);
        people.push(h);
        console.log('[people]', JSON.stringify(who));
    }
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    for (const h of people) h.update(t);
    // the camera looks at the middle of all eyes; it follows them until everybody stands, then keeps still
    const camera = globalThis._c;
    if (!(camera.userData.still > 20)) {
        const eyes = new THREE.Vector3();
        let height = 0;
        for (const h of people) {
            h.group.updateMatrixWorld(true);
            height += h.vrm.humanoid.getRawBoneNode('leftEye').getWorldPosition(eyes).y / people.length;
        }
        camera.userData.still = Math.abs(height - (camera.userData.height ?? 0)) < 0.002 ? (camera.userData.still ?? 0) + 1 : 0;
        camera.userData.height = height;
        camera.position.set(0, height + 0.02, 3.35);
        camera.lookAt(0, height - 0.07, -0.16);
    }
    await globalThis._r.renderAsync(globalThis._s, camera);
};
