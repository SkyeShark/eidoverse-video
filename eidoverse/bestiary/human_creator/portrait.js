// Human Creator WIP 790. Launch the companion portrait.json from the repository root.
const sex = 'F';
let person, sampleSmile, pose;

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({
        canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE
    });
    renderer.setSize(WIDTH, HEIGHT);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    await renderer.init();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(23.5, WIDTH / HEIGHT, 0.05, 12);
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera });

    const kit = new URL('bestiary/human_creator/', EIDOVERSE_DIR);
    const { createHumanCandidate, portraitWindow } = await import(new URL('candidate790.js', kit).href);
    sampleSmile = (await import(new URL('smile780.js', kit).href)).sampleSmile780;

    scene.background = new THREE.Color(0x344150);
    const key = new THREE.DirectionalLight(0xffeedc, 2.3);
    key.position.set(-2, 2.5, 4);
    scene.add(key, new THREE.HemisphereLight(0xf2f6ff, 0xe2cfbd, 1.08));
    portraitWindow(key);

    person = await createHumanCandidate({
        sex, age: 68, face: { seed: 4 }, idles: false, heading: 0
    });
    if (!person.manifest.brows || !person.manifest.lashes || !person.coatCtl) {
        throw new Error('Missing face or hair assets. ' + person.report.join(' / '));
    }
    console.log('[portrait]', sex, person.report.join(' / '));
    // An opaque, high-neck studio swatch follows the existing skinned body.
    const body = person.vrm.scene.getObjectByName('skin_BODY');
    if (!body) throw new Error('Expected the 790 body');
    body.material = new THREE.MeshStandardNodeMaterial({ color: 0x243f4b, roughness: 0.94 });
    const edge = new THREE.DirectionalLight(0xc7ddff, 1.25);
    edge.position.set(2, 2, -3);
    scene.add(edge);
    scene.add(person.group);

    // Apply the take before the existing face evaluation. Keep one animation clock.
    const controller = person.controller;
    const before = controller.onPreVrmUpdate;
    const { humanoid, expressionManager } = person.vrm;
    controller.onPreVrmUpdate = dt => {
        if (pose) {
            for (const bone of ['hips', 'spine', 'chest', 'upperChest']) {
                humanoid.getNormalizedBoneNode(bone)?.quaternion.identity();
            }
            const rest = humanoid.normalizedRestPose?.hips?.position;
            if (rest) humanoid.getNormalizedBoneNode('hips').position.fromArray(rest);
            const gaze = person.vrm.lookAt;
            if (gaze) {
                gaze.autoUpdate = false;
                gaze.target = null;
                gaze.yaw = gaze.pitch = 0;
            }
            for (const [name, value] of Object.entries(pose.expr)) expressionManager.setValue(name, value);
            const { yaw, pitch, tilt } = pose.head;
            for (const [bone, share] of [['neck', 0.45], ['head', 0.55]]) {
                const unit = share * Math.PI / 180;
                humanoid.getNormalizedBoneNode(bone).rotation.set(
                    pitch * unit, yaw * unit, -tilt * unit, 'YXZ');
            }
        }
        before?.call(controller, dt);
    };
    // Find the initial framing only after the pose has been evaluated.
    camera.position.set(0, 1.6, 0.75);
    camera.lookAt(0, 1.6, 0);
};

globalThis.renderFrame = async function (t) {
    pose = sampleSmile(t);
    person.setPerformance({ focusPoint: pose.focus, smileLift: pose.smileLift });
    person.update(t);
    if (!globalThis._c.userData.framed) {
        person.group.updateMatrixWorld(true);
        const eyes = ['leftEye', 'rightEye'].map(name =>
            person.vrm.humanoid.getRawBoneNode(name).getWorldPosition(new THREE.Vector3()));
        const target = eyes[0].lerp(eyes[1], 0.5);
        target.y -= 0.017;
        const camera = globalThis._c;
        camera.position.copy(target).add(new THREE.Vector3(0.114, 0.018, 0.77));
        camera.lookAt(target);
        camera.userData.framed = true;
    }
    await globalThis._r.renderAsync(globalThis._s, globalThis._c);
};
