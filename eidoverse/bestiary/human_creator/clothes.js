// Two people from head to foot, dressed from the wardrobe. After three seconds they change:
// the flowers of her dress at once, and his trousers to another cloth while the scene goes on.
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
    camera.position.set(0.6, 1.2, 5.95);
    camera.lookAt(0.02, 0.94, 0);

    const { createHumanCandidate, portraitWindow, portraitStudio } =
        await import(new URL('bestiary/human_creator/human_creator.js', EIDOVERSE_DIR).href);
    // at: what the lamps stand round, here the middle of their bodies; reach: as far as the key's shadow goes, metres to each side
    const studio = portraitStudio(renderer, scene, { light: 'studio', at: [0, 0.95, 0], reach: 1.3, portraitWindow });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardNodeMaterial({ color: 0x55636a, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // a list is worn from the skin outwards; `dye` gives any of it another colour, `cloth` another cloth, `print` a pattern or a picture
    const her = await createHumanCandidate({
        sex: 'F', age: 31, face: { seed: 611, uneven: 1 }, body: { height_cm: 169, bmi: 22.5 }, skin: { tone: 'tan' }, eyes: 'hazel',
        hair: { style: 'long_bangs', colour: 'auburn' }, position: [-0.50, 0, 0], heading: 0.25,
        outfit: { wear: ['socks', 'sneakers', 'dress'], print: 'meadow' }
    });
    const him = await createHumanCandidate({
        sex: 'M', age: 38, face: { seed: 21, uneven: 1 }, body: { height_cm: 182, bmi: 25 }, skin: { tone: 'brown' }, eyes: 'dark_brown',
        hair: { style: 'fade', colour: 'black' }, beard: 'short', position: [0.48, 0, -0.05], heading: -0.2,
        outfit: { wear: ['socks', 'sneakers', 'jeans', 'tee'], dye: { tee: 0x1b1c20 }, cloth: { jeans: 'tartan_red' }, print: { tee: 'soup_riot' } }
    });
    for (const h of [her, him]) { scene.add(h.group); people.push(h); }
    studio.expose(people);
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });
};

globalThis.renderFrame = async function (t) {
    if (t >= 3 && !globalThis._changed) {
        globalThis._changed = true;
        people[0].dye({ print: 'meadow_green' });
        people[1].dress({ wear: ['socks', 'sneakers', 'jeans', 'tee'], dye: { tee: 0x1b1c20 }, cloth: { jeans: 'glen_check' }, print: { tee: 'soup_riot' } }, { slices: true });
    }
    for (const h of people) h.update(t);
    await globalThis._r.renderAsync(globalThis._s, globalThis._c);
};
