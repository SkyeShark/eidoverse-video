// "The Raven": a PDF bound in a cover of one's own. The case is leather with feathers pressed up from below (cover.height, drawn in code); on it lie
// models (cover.model): a brass raven before a moon, corner pieces with their rivets, bands across the spine. Guide: tools-guides/books.md.

const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const { sin, cos, PI } = Math;

// ---------------------------------------------------------------- materials
/** Old brass: bright where hands and sleeves rub it, brown in between. `at`: how large its clouds are, metres. */
function brass(tone = 0xb98a3e, at = 0.004) {
    const T = THREE, m = new THREE.MeshPhysicalNodeMaterial(), p = T.positionLocal, n = T.mx_fractal_noise_float(p.div(at), 4).mul(0.5).add(0.5), fine = T.mx_noise_float(p.div(at * 0.07)).mul(0.5).add(0.5);
    const up = T.normalLocal.z.abs().smoothstep(0.55, 0.98), old = n.mul(1.1).sub(up.mul(0.35)).add(0.12).clamp(0, 1);
    m.colorNode = T.mix(T.color(tone), T.color(0x3d2812), old.mul(0.78)); m.metalnessNode = T.float(1).sub(old.mul(0.25));
    m.roughnessNode = T.float(0.24).add(old.mul(0.34)).add(fine.mul(0.10));
    return m;
}
/** The moon: a disc of mother-of-pearl with its seas. */
function pearl() {
    const T = THREE, m = new THREE.MeshPhysicalNodeMaterial(), p = T.positionLocal, sea = T.mx_fractal_noise_float(p.div(0.011).add(3.7), 5).smoothstep(-0.05, 0.42), grain = T.mx_noise_float(p.div(0.0009)).mul(0.5).add(0.5);
    m.colorNode = T.mix(T.color(0xe9e2d0), T.color(0x9a97a0), sea.mul(0.75)).mul(grain.mul(0.10).add(0.92)); m.roughnessNode = T.float(0.30).add(sea.mul(0.22));
    m.iridescence = 0.55; m.iridescenceIOR = 1.6; m.clearcoat = 0.5; m.clearcoatRoughness = 0.18;
    return m;
}

// ------------------------------------------------------------ the cover's models (metres; +x right, +y to the head, +z out of the book)
const solid = (shape, depth, bevel, material) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 20 }), material);

/** A shape through points, smooth except where a point is marked as a corner ([x, y, 1]); `k` metres to a unit. */
function outline(points, k) {
    const s = new THREE.Shape(), n = points.length, v = points.map(([x, y]) => new THREE.Vector2(x * k, y * k)), corner = (i) => points[(i + n) % n][2];
    const pull = (i) => (corner(i) ? new THREE.Vector2() : v[(i + 1) % n].clone().sub(v[(i - 1 + n) % n]).multiplyScalar(1 / 6));
    s.moveTo(v[0].x, v[0].y);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = v[i].clone().add(pull(i)), b = v[j].clone().sub(pull(j)); s.bezierCurveTo(a.x, a.y, b.x, b.y, v[j].x, v[j].y); }
    return s;
}
/** A flight feather lying along +x from its root, `l` long and `w` wide. */
const feather = (l, w) => outline([[0, 0, 1], [l * 0.35, w * 0.5], [l * 0.82, w * 0.42], [l, 0, 1], [l * 0.75, -w * 0.5], [l * 0.3, -w * 0.4]], 1);

function raven(metal, dark) {
    const g = new THREE.Group(), k = 0.001;
    // seen from its left side, perched, its head turned to the left; units: millimetres
    const body = solid(outline([[-23.5, 17.5, 1], [-17, 21], [-13.5, 22.6], [-8, 24.6], [-2.5, 22.5], [1, 17], [6, 10], [11, 1], [14, -8], [12, -13], [6, -14.5], [-1, -13.5], [-7, -9], [-10.5, -1], [-11, 7], [-12.6, 13], [-15.5, 15.2]], k), 0.0010, 0.0009, metal);
    g.add(body);
    const beak = solid(outline([[-23.2, 17.4, 1], [-18.4, 18.2], [-14.6, 18.3, 1], [-15.6, 17.4], [-19, 17.2]], k), 0.0004, 0.0002, dark); beak.position.z = 0.0018; g.add(beak);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0010, 20, 14), dark); eye.position.set(-0.0100, 0.0200, 0.0021); g.add(eye);
    // the wing: rows of feathers, each lying on the one below it
    const rows = [[7, 25, 4.2, -50, -66, 1.5, 9], [6, 16, 3.8, -42, -66, 0.5, 11], [5, 9.5, 3.6, -34, -66, -0.5, 12.5]];
    rows.forEach(([n, l, w, a0, a1, x, y], r) => {
        for (let i = 0; i < n; i++) { const t = i / (n - 1), a = (a0 + (a1 - a0) * t) * PI / 180, f = solid(feather((l - 7 * t * (r ? 0.5 : 1)) * k, w * k), 0.0003, 0.00035, metal); f.rotation.z = a; f.position.set((x - 5.5 * t) * k, (y - 5.5 * t) * k, 0.0020 + r * 0.0008 + i * 0.00012); g.add(f); }
    });
    for (let i = 0; i < 4; i++) { const f = solid(feather((21 - i * 1.6) * k, 4.4 * k), 0.0004, 0.00035, metal); f.rotation.z = (-58 - i * 6) * PI / 180; f.position.set((10 - i * 1.8) * k, (-7 - i * 1.0) * k, 0.0006 + i * 0.0003); g.add(f); }
    // its feet on a branch
    const path = new THREE.CatmullRomCurve3([[-31, -19.5], [-20, -16.6], [-8, -17.6], [3, -16.2], [15, -18.6], [30, -14.6]].map(([x, y], i) => new THREE.Vector3(x * k, y * k, 0.0012 + 0.0003 * sin(i * 2)))), branch = new THREE.TubeGeometry(path, 90, 0.0016, 14);
    { const at = branch.attributes.position, c = new THREE.Vector3(); for (let i = 0; i < at.count; i++) { const row = Math.floor(i / 15), t = row / 90, q = i % 15; path.getPointAt(t, c); const thin = 0.62 + 0.38 * sin(PI * (0.12 + 0.76 * t)) + 0.09 * sin(q * 2.1 + t * 60) + 0.10 * sin(t * 37); at.setXYZ(i, c.x + (at.getX(i) - c.x) * thin, c.y + (at.getY(i) - c.y) * thin, c.z + (at.getZ(i) - c.z) * thin); } branch.computeVertexNormals(); }
    g.add(new THREE.Mesh(branch, dark));
    for (const x of [-3.6, 2.2]) for (const d of [-1.7, 0, 1.7]) { const claw = new THREE.Mesh(new THREE.TorusGeometry(0.0021, 0.0005, 10, 24, PI), metal); claw.rotation.set(PI / 2, PI / 2 + d * 0.12, 0, 'YXZ'); claw.rotation.set(0, PI / 2, PI / 2); claw.position.set((x + d) * k, -0.0168, 0.0010); g.add(claw); }
    for (const x of [-3.6, 2.2]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0008, 0.0030, 6, 12), metal); leg.position.set(x * k, -0.0142, 0.0014); g.add(leg); }
    return g;
}
/** A corner piece: two arms round a curl, a rivet in each. It belongs in the lower left corner; `u`, `v`: 1 or -1, to the others. */
function corner(metal, u, v) {
    const s = new THREE.Shape(), a = 0.026, k = 0.001; s.moveTo(0, 0); s.lineTo(a, 0); s.bezierCurveTo(a - 2 * k, 4 * k, a - 7 * k, 3 * k, a - 9 * k, 7 * k); s.bezierCurveTo(13 * k, 7 * k, 15 * k, 15 * k, 9.5 * k, 9.5 * k); s.bezierCurveTo(15 * k, 15 * k, 7 * k, 13 * k, 7 * k, a - 9 * k); s.bezierCurveTo(3 * k, a - 7 * k, 4 * k, a - 2 * k, 0, a); s.closePath();
    const g = new THREE.Group(), plate = solid(s, 0.0005, 0.0003, metal); g.add(plate);
    for (const [x, y, r] of [[4, 4, 1.7], [18.5, 3, 1.0], [3, 18.5, 1.0]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * k, 24, 12, 0, 2 * PI, 0, PI / 2), metal); b.rotation.x = PI / 2; b.position.set(x * k, y * k, 0.0008); g.add(b); }
    // the turned-over sides, down round the board's edges
    for (const [w, h, x, y] of [[a, 0.0005, a / 2, -0.0005], [0.0005, a, -0.0005, a / 2]]) { const lip = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.0034), metal); lip.position.set(x, y, -0.0009); g.add(lip); }
    // turned, not mirrored: a mirrored mesh would show its inside
    g.rotation.z = u > 0 ? (v > 0 ? 0 : -PI / 2) : (v > 0 ? PI / 2 : PI);
    return g;
}
function corners(metal, { width: w, height: h }) {
    const g = new THREE.Group(); for (const u of [1, -1]) for (const v of [1, -1]) { const c = corner(metal, u, v); c.position.set(-u * w / 2, -v * h / 2, 0); g.add(c); }
    return g;
}

/** Five bands across the spine, bent as it is while the book is shut. */
function bands(metal, { width: w, height: h, bulge }) {
    const g = new THREE.Group(), half = w * 0.36, path = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const x = (i / 4 - 1) * half; return new THREE.Vector3(x, 0, 0.0002 - bulge * (1 - Math.sqrt(1 - (x / (w / 2)) ** 2))); })), tube = new THREE.TubeGeometry(path, 40, 0.0010, 12);
    for (const y of [-0.40, -0.24, 0.24, 0.32, 0.40]) { const b = new THREE.Mesh(tube, metal); b.position.y = y * h; g.add(b); }
    return g;
}

// ------------------------------------------------------- drawings on the leather
/** One feather with its barbs, drawn in greys: what is lighter stands up. */
function plume(ctx, x, y, l, turn, bend) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.lineCap = 'round';
    for (let i = 0; i <= 90; i++) { const t = i / 90, w = l * 0.13 * Math.pow(sin(PI * Math.min(1, t * 0.94 + 0.05)), 0.7) * (i % 17 === 11 ? 0.6 : 1), px = l * t, py = bend * l * t * t; ctx.strokeStyle = i % 3 ? '#a0a0a0' : '#606060'; ctx.lineWidth = l / 105; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + w * 0.5, py + s * w * 0.62, px + w * 1.0, py + s * w); ctx.stroke(); } }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = l / 60; ctx.beginPath(); ctx.moveTo(-l * 0.12, 0); ctx.quadraticCurveTo(l * 0.5, 0, l, bend * l); ctx.stroke(); ctx.restore();
}
const plumes = (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    [[0.20, 0.10, 0.30, 0.5, 0.20], [0.80, 0.13, 0.27, 2.5, -0.2], [0.12, 0.62, 0.25, 1.1, -0.15], [0.90, 0.60, 0.25, 2.0, 0.2], [0.27, 0.93, 0.26, -0.35, -0.2], [0.76, 0.92, 0.25, 3.6, 0.2]].forEach(([x, y, l, a, b]) => plume(ctx, x * w, y * h, l * h, a, b));
    ctx.strokeStyle = '#bbb'; ctx.lineWidth = w * 0.006; ctx.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1);
};

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE });
    renderer.setSize(WIDTH, HEIGHT); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; await renderer.init();
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0a0c);

    // a dark room for the metal to show: a tall window on the left, a lamp's glow on the right
    const W = 256, H = 128, px = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat;      // (half floats: this renderer keeps no others that size)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = 1 - y / H, soft = (c, r) => Math.exp(-(((u - c[0]) / r[0]) ** 4) - (((v - c[1]) / r[1]) ** 4)), bar = Math.abs(u - 0.18) < 0.005 || Math.abs(v - 0.27) < 0.012 ? 0.15 : 1;
        const win = 9 * soft([0.18, 0.27], [0.055, 0.15]) * bar, lamp = 6 * soft([0.62, 0.32], [0.05, 0.08]), room = 0.10 + 0.10 * (1 - v);
        px.set([room * 1.05 + win * 0.78 + lamp * 1.25, room + win * 0.90 + lamp * 0.78, room * 1.02 + win * 1.15 + lamp * 0.36, 1].map(half), (y * W + x) * 4);
    }
    const env = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.minFilter = env.magFilter = THREE.LinearFilter; env.needsUpdate = true;
    scene.environmentNode = THREE.pmremTexture(env); scene.environmentIntensity = 0.34;
    const light = (color, power, at, size) => { const l = new THREE.SpotLight(color, power, 0, 0.42, 0.7, 2); l.position.set(...at); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0002; l.shadow.normalBias = 0.0004; l.shadow.radius = 4; l.shadow.camera.near = 0.2; l.shadow.camera.far = 3; scene.add(l, l.target); };
    light(0xffc88a, 1.9, [0.55, 0.75, 0.10], 4096); light(0x9db8ff, 0.9, [-0.70, 0.80, -0.35], 2048);

    // a table of dark boards
    const T = THREE, m = new THREE.MeshStandardNodeMaterial(), p = T.positionWorld, plank = p.z.div(0.12).floor(), grain = T.mx_fractal_noise_float(T.vec3(p.x.mul(16).add(plank.mul(7.3)), p.z.mul(210), plank), 4), seam = p.z.div(0.12).fract().sub(0.5).abs().smoothstep(0.488, 0.497);
    m.colorNode = T.mix(T.color(0x3a2416), T.color(0x1a0f09), grain.mul(0.9).add(0.45).clamp(0, 1)).mul(T.float(1).sub(seam.mul(0.85))); m.roughnessNode = T.float(0.62).add(grain.mul(0.14));
    const table = new THREE.Mesh(new THREE.BoxGeometry(2, 0.04, 1.2).translate(0, -0.02, 0), m); table.receiveShadow = true; scene.add(table);

    // ---- the book
    const pdf = await openPdf(ASSETS.raven), there = pdf.find('stately raven')[0].page;      // the page this film is about
    console.log(`[raven] "${pdf.title}", ${pdf.pages} pages, ${JSON.stringify(pdf.size)} m; the raven comes in on page ${there}`);
    const metal = brass(), dark = brass(0x6b4a24, 0.003);
    const book = await makeBookFromSpec({
        pdf, size: { height: 0.207, thickness: 0.024 }, paper: '#f3e8d2', lining: '#3b1620', edges: '#d8c49a',
        cover: {
            color: '#1d2836', finish: 'leather', foil: '#d2ab5c', title: 'The Raven', relief: 0.0016,
            front: (ctx, w, h) => { ctx.fillStyle = '#1d2836'; ctx.fillRect(0, 0, w, h); },        // (no name on the front: the raven is there)
            height: { front: plumes, back: plumes },
            model: {
                front: (panel) => {
                    const g = new THREE.Group(), moon = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0345, 0.0016, 96).rotateX(PI / 2), pearl()), ring = new THREE.Mesh(new THREE.TorusGeometry(0.0350, 0.0017, 18, 120), metal); moon.position.z = 0.0006; ring.position.z = 0.0009;
                    const bird = raven(brass(0x5e3f1f, 0.003), dark); bird.position.set(0.002, -0.001, 0.0016); bird.scale.setScalar(1.12); const plate = new THREE.Group(); plate.add(moon, ring, bird); plate.position.y = 0.006; g.add(plate, corners(metal, panel)); return g;
                },
                back: (panel) => corners(metal, panel),
                spine: (panel) => bands(metal, panel),
            },
        },
    });
    scene.add(book.root); book.layFlat(); book.root.rotation.z = 0.10; book.restOn(0);
    book.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    book.toPage(3); await book.preparePages(1, 3, 5, 7, 9);

    const camera = new THREE.PerspectiveCamera(28, WIDTH / HEIGHT, 0.02, 20);
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera, _book: book, _there: there });
};

// ------------------------------------------------------------------ the film
const OPENS = [3.2, 4.8], SHUTS = [10.6, 12.2], TURNS = [[5.4, 6.6], [6.9, 8.0], [8.2, 9.3]];
globalThis.renderFrame = async function (t) {
    const book = globalThis._book, c = globalThis._c, first = book.opening(3), turning = TURNS.find(([a, b]) => t >= a && t < b), done = TURNS.filter(([, b]) => t >= b).length;
    book.setOpen(ease((t - OPENS[0]) / (OPENS[1] - OPENS[0])) * (1 - ease((t - SHUTS[0]) / (SHUTS[1] - SHUTS[0]))));
    if (book.page !== first + done) book.setPage(first + done);
    if (turning) book.poseTurn(ease((t - turning[0]) / (turning[1] - turning[0])));
    // over the cover while it is shut, back for the open book, near again at the end
    const k = ease((t - 2.8) / 2.0) * (1 - ease((t - 10.8) / 1.6)), drift = t / 13;
    c.position.set(0.10 - 0.16 * k + 0.05 * sin(drift * 3), 0.36 + 0.17 * k, 0.30 + 0.10 * k); c.lookAt(0.0 - 0.055 * k, 0.02, 0.012); c.updateProjectionMatrix();
    await globalThis._r.renderAsync(globalThis._s, c);
};
