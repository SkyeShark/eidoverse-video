// "simulacra and simulators" by janus, all 351 pages: a PDF in the cover the printed copy has (one picture round the whole case, with its relief and its
// metal), opened at the preface, leafed through to "Simulators", shut. Guide: tools-guides/books.md.

const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

globalThis.setup = async function () {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, adapter: GPU_ADAPTER, device: GPU_DEVICE });
    renderer.setSize(WIDTH, HEIGHT); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; await renderer.init();
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x15120f);

    // daylight from a wide window on the left, a pale room round it: what the gold shows
    const W = 256, H = 128, half = THREE.DataUtils.toHalfFloat, px = new Uint16Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / W, v = 1 - y / H, win = 7 * Math.exp(-(((u - 0.20) / 0.075) ** 4) - (((v - 0.30) / 0.17) ** 4)) * (Math.abs(u - 0.20) < 0.005 ? 0.2 : 1), room = 0.32 - 0.16 * v;
        px.set([room + win * 0.94, room * 0.93 + win, room * 0.84 + win * 1.06, 1].map(half), (y * W + x) * 4);
    }
    const env = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.minFilter = env.magFilter = THREE.LinearFilter; env.needsUpdate = true;
    scene.environmentNode = THREE.pmremTexture(env); scene.environmentIntensity = 0.40;
    const sun = new THREE.DirectionalLight(0xffecd2, 1.05); sun.position.set(-0.8, 0.9, 0.15); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.00015; sun.shadow.normalBias = 0.0005;
    Object.assign(sun.shadow.camera, { left: -0.35, right: 0.35, top: 0.35, bottom: -0.35, near: 0.2, far: 2.2 }); scene.add(sun, sun.target);
    const T = THREE, m = new THREE.MeshStandardNodeMaterial(), p = T.positionWorld, plank = p.z.div(0.14).floor(), grain = T.mx_fractal_noise_float(T.vec3(p.x.mul(14).add(plank.mul(5.1)), p.z.mul(190), plank), 4), seam = p.z.div(0.14).fract().sub(0.5).abs().smoothstep(0.489, 0.497);
    m.colorNode = T.mix(T.color(0x8a6a4a), T.color(0x5b4029), grain.mul(0.9).add(0.45).clamp(0, 1)).mul(T.float(1).sub(seam.mul(0.8))); m.roughnessNode = T.float(0.66).add(grain.mul(0.12));
    const table = new THREE.Mesh(new THREE.BoxGeometry(2, 0.04, 1.2).translate(0, -0.02, 0), m); table.receiveShadow = true; scene.add(table);

    const A = globalThis.ASSETS, pdf = await openPdf(A.pdf);
    const book = await makeBookFromSpec({
        pdf, size: { width: 0.15, height: 0.222 }, lining: A.lining, edges: A.edges,
        cover: { wrap: A.wrap, normal: A.wrap_normal, orm: A.wrap_orm, color: '#911b2a' },
    });
    scene.add(book.root); book.layFlat(); book.root.rotation.z = -0.06; book.restOn(0);
    book.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    // where its essays begin, by the pages of the PDF
    const at = { preface: 7, simulators: 251 }, from = book.opening(at.preface), to = book.opening(at.simulators);
    console.log(`[janus] ${pdf.pages} pages; "${pdf.words(at.simulators).trim().split('\n').slice(0, 3).join(' / ')}" stands on opening ${to} of ${book.maxPage}`);
    await book.prepare(from, from + 1, to, to + 1);

    const camera = new THREE.PerspectiveCamera(28, WIDTH / HEIGHT, 0.02, 20);
    Object.assign(globalThis, { _r: renderer, _s: scene, _c: camera, _book: book, _from: from, _to: to });
};

// when, from which opening, how many sheets at once
const film = () => [[5.3, 6.4, _from, 1], [6.9, 8.6, _from + 1, _to - _from - 1], [9.0, 10.1, _to, 1]];
globalThis.renderFrame = async function (t) {
    const book = globalThis._book, c = globalThis._c, now = film().find(([a, b]) => t >= a && t < b), past = film().filter(([, b]) => t >= b).at(-1);
    book.setOpen(ease((t - 2.8) / 1.7) * (1 - ease((t - 10.8) / 1.5)));
    const page = now ? now[2] : past ? past[2] + past[3] : globalThis._from;
    if (book.page !== page || !now) book.setPage(page);
    if (now) book.poseTurn(ease((t - now[0]) / (now[1] - now[0])), now[3]);
    const k = ease((t - 2.4) / 2.0) * (1 - ease((t - 10.6) / 1.8)), drift = 0.05 * Math.sin(t / 4);
    c.position.set(0.09 - 0.15 * k + drift, 0.37 + 0.19 * k, 0.31 + 0.10 * k); c.lookAt(-0.06 * k, 0.02, 0.008); c.updateProjectionMatrix();
    await globalThis._r.renderAsync(globalThis._s, c);
};
