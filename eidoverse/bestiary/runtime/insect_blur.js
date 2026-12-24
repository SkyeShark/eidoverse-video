// insect_blur.js: WHAT ONE SEES OF A WING THAT BEATS 230 TIMES A SECOND: no wing, two shimmering fans. Not painted: the motion of insect_sheet.js itself, gathered over the time a picture's
// shutter is open.
//
//   For every point of the picture a ray goes through the room the wing sweeps (a closed low hull round it, one draw for both sides). The beat is cut into short stretches of time; in each the wing is a sheet that
//   goes from one place to the next, and the ray meets it along a short path ACROSS the wing. How much of that path lies between its front and its hind edge is worked out exactly (no samples to count, so no
//   blades and no grain), its veins are read from her own wing page along the path (the page's own filter smears them: arcs round the shoulder), and what the skin does to the light there is added:
//   * it lets nearly everything through and takes a little away where veins are;
//   * it mirrors sky and sun: the sheet turns over at both ends of the stroke and catches the sun for a moment there: the bright bands at the edges of the fan;
//   * against the light its fine hairs glow.
//   The same beat gives the same picture: nothing flickers. A shutter shorter than a beat shows only the stretch it saw: slower and slower the fan narrows until it is the wing (insect_flight.js hands over there).
//
//   const f = sheetBlur({ sheet, record, bones, body, bodyW, where, page }); f.show(weight, ph, beats, k, o)          page: the wing material's own { pack, tint }
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, V4 = THREE.Vector4;
const RAD = Math.PI / 180;
const STEPS = 20;                                                   // stretches of the beat

// the scene's sun: its strongest directional light, looked for again now and then
const suns = new WeakMap();
function sunOf(scene) {
    let r = suns.get(scene);
    if (!r || --r.wait < 0 || (r.light && !r.light.parent)) {
        let best = null;
        scene.traverse((o) => { if (o.isDirectionalLight && o.visible && (!best || o.intensity > best.intensity)) best = o; });
        r = { light: best, wait: 60 };
        suns.set(scene, r);
    }
    return r.light;
}

export function sheetBlur({ sheet, record: R, body, bodyW, where, page }) {
    const { uniform, uniformArray, attribute, positionLocal, cameraPosition, modelWorldMatrixInverse, texture, vec2, vec3, vec4, float, int, mix, min, max, clamp, abs, exp, pow, smoothstep, select, dot, cross, fwidth, Fn, Loop, If } = THREE;
    const H = R.sheet, U = H.mm, L = R.length / U, E = H.edges;

    // ---- the hull: a flat slab over the outline of the widest beat, one for each side. CONVEX, so that a ray enters it once and no place of the fan is added twice (laid close round the sheet it would fold over
    // itself, and a pale triangle with hard edges would stand in the wing)
    const pts = [];
    for (const wide of [1.0, 1.40]) for (const mid of [0, -13]) for (let i = 0; i < 40; i++) for (const u of [2, 5.5, 7.5, 9.4]) {
        const f = sheet.at(i / 40, u, 1, { wide, mid });
        for (const [c, e] of [[f.ch, E.front], [f.cw, E.pair || E.hind]]) { let q = 0; while (q < E.u.length - 2 && u > E.u[q + 1]) q++; pts.push(f.sp.clone().multiplyScalar(u).addScaledVector(c, e[q] + (e[q + 1] - e[q]) * (u - E.u[q]) / (E.u[q + 1] - E.u[q]))); }
    }
    const fore = new V3(0, 0, 1), top = new V3(0, 1, 0), pos = [], side_ = [], idx = [], x0 = Math.abs(R.root[0]);      // (the slab lies in the body's own axes, wide enough for every plane she beats in: 20 to 62 degrees)
    const cloud = []; for (const deg of [20, 34, 48, 62]) { const t = (deg - R.plane) * RAD; for (const p of pts) cloud.push(p.clone().applyAxisAngle(new V3(1, 0, 0), t)); }
    // its own plane: the middle one
    { const b = 41 * RAD; fore.set(0, -Math.sin(b), Math.cos(b)); top.set(0, Math.cos(b), Math.sin(b)); }
    const flat = cloud.map((p) => [p.x, p.dot(fore)]).concat([[-0.3, 0]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const half = (L_) => { const h = []; for (const p of L_) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) h.pop(); else break; } h.push(p); } h.pop(); return h; };
    let ring = half(flat).concat(half([...flat].reverse()));
    while (ring.length > 14) { let least = Infinity, at = 0; ring.forEach((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], d = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); if (d < least) { least = d; at = i; } }); ring.splice(at, 1); }      // (fourteen corners do; it is grown a little for what they cut off)
    const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length, ys = cloud.map((p) => p.dot(top)).sort((a, b) => a - b), y0 = ys[0] - 0.1, y1 = ys[ys.length - 1] + 0.1;
    ring = ring.map(([x, z]) => [cx + (x - cx) * 1.035, cz + (z - cz) * 1.035]);
    for (const s of [1, -1]) {
        const v0 = pos.length / 3, n = ring.length, put = (x, y, z) => { const p = new V3(x, 0, 0).addScaledVector(fore, z).addScaledVector(top, y).multiplyScalar(U); pos.push((p.x + x0) * s, p.y, p.z); side_.push(s); };
        for (const y of [y0, y1]) for (const [x, z] of ring) put(x, y, z);
        const tri = (a, b, c) => idx.push(...(s > 0 ? [a, b, c] : [a, c, b]).map((q) => q + v0));
        for (let i = 1; i < n - 1; i++) { tri(0, i, i + 1); tri(n, n + i + 1, n + i); }
        for (let i = 0; i < n; i++) { const k = (i + 1) % n; tri(i, n + i, n + k); tri(i, n + k, k); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('side', new THREE.Float32BufferAttribute(side_, 1));
    geo.setIndex(idx);
    // (outward faces: seen from the hull's middle every normal must look away)
    { const c = new V3(), A = new V3(), B = new V3(), C = new V3(), mid = [new V3(), new V3()], n = geo.attributes.position, half_ = n.count / 2; for (let i = 0; i < n.count; i++) mid[i < half_ ? 0 : 1].add(c.fromBufferAttribute(n, i)); mid.forEach((m) => m.divideScalar(half_));
        for (let i = 0; i < idx.length; i += 3) { A.fromBufferAttribute(n, idx[i]); B.fromBufferAttribute(n, idx[i + 1]); C.fromBufferAttribute(n, idx[i + 2]); if (B.clone().sub(A).cross(C.clone().sub(A)).dot(A.clone().sub(mid[idx[i] < half_ ? 0 : 1])) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; }
        geo.setIndex(idx); }
    // her own body hides what beats behind it: head, breast and abdomen as egg shapes in the frame of the slab (the depth test knows only the slab's front)
    const eggs = (H.eggs || []).map(([c, r]) => [[c[0] / U, (c[1] - R.root[1]) / U, (c[2] - R.root[2]) / U], r.map((v) => 0.97 * v / U)]);

    // ---- what changes from picture to picture
    const A_ = Array.from({ length: STEPS + 1 }, () => new V4(1, 0, 0, 0)), C_ = Array.from({ length: STEPS + 1 }, () => new V4(0, 1, 0, 0));
    const uA = uniformArray(A_, 'vec4'), uC = uniformArray(C_, 'vec4');
    const EN = 16, edge = Array.from({ length: EN }, (_, i) => { const u = i / (EN - 1) * L * 1.0, f = (e) => { let q = 0; while (q < E.u.length - 2 && u > E.u[q + 1]) q++; return e[q] + (e[q + 1] - e[q]) * Math.min(1.35, Math.max(0, (u - E.u[q]) / (E.u[q + 1] - E.u[q]))); }; const shut = u > 9.2 ? (u - 9.2) / 0.3 : 0, a = f(E.front), b = f(E.hind), p = f(E.pair || E.hind), m = 0.5 * (a + b); return new V4(a + (m - a) * shut, b + (m - b) * shut, Math.max(p, b) + (m - Math.max(p, b)) * shut, 0); });
    const uE = uniformArray(edge, 'vec4');
    const K = { weight: uniform(0), sun: uniform(new V3(0, 1, 0)), sunColor: uniform(new THREE.Color(0, 0, 0)), up: uniform(new V3(0, 1, 0)), gloss: uniform(1), glow: uniform(1), veins: uniform(1) };

    const m = new THREE.MeshBasicNodeMaterial();
    Object.assign(m, { name: 'insect_blur', transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, fog: false });
    const P = H.page;                                               // { fore: [u0, du, v0, dv], hind: [...], hind_at, hind_turn }: where a place of the wing (mm) lies on the wing's page
    const tint = page?.tint || [0.115, 0.078, 0.045];
    const gather = Fn((builder) => {
        const sd = attribute('side', 'float'), flip = vec3(sd, 1.0, 1.0), k0 = 1 / U;
        const cam = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1.0)).xyz;
        const ro = cam.mul(flip).sub(vec3(x0, 0, 0)).mul(k0).toVar(), to = positionLocal.mul(flip).sub(vec3(x0, 0, 0)).mul(k0);
        const rd = to.sub(ro).normalize().toVar(), wide = fwidth(rd).length().toVar();
        const Ld = K.sun.mul(flip).toVar(), Up = K.up.mul(flip).toVar();
        // the sky above, the ground below, as the wing mirrors them: two soft looks into the scene's own light
        const env = builder?.environmentNode, look = (d) => (env ? env.context({ getUV: () => d, getTextureLevel: () => float(0.85) }).mul(THREE.materialEnvIntensity ?? 1.0) : vec3(0.35)).rgb;
        const sky = look(vec3(0, 1, 0)).toVar(), low = look(vec3(0, -1, 0)).toVar();
        const wall = float(1.0e6).toVar();
        for (const [c, r] of eggs) { const o = ro.add(vec3(x0 * k0, 0, 0)).sub(vec3(c[0], c[1], c[2])).div(vec3(...r)), d = rd.div(vec3(...r)), a = dot(d, d), b = dot(o, d), q = b.mul(b).sub(a.mul(dot(o, o).sub(1.0))), t = b.negate().sub(q.max(0.0).sqrt()).div(a); wall.assign(select(q.greaterThan(0.0).and(t.greaterThan(0.0)), min(wall, t), wall)); }
        const sum = vec4(0.0).toVar(), was = vec4(0.0).toVar(), wasN = vec3(0.0).toVar();                 // was: (r, x, t, which side of the sheet) at the stretch's beginning
        const ahead = dot(rd, Ld).toVar();
        const through = pow(max(ahead, 0.0), float(14.0)).mul(1.5).add(pow(max(ahead, 0.0), float(3.0)).mul(0.22)).toVar();
        Loop({ start: int(0), end: int(STEPS + 1), type: 'int', condition: '<' }, ({ i }) => {
            const a = uA.element(i), c = uC.element(i), n = cross(a.xyz, c.xyz).toVar();
            const t0 = dot(ro, n).negate().div(dot(rd, n).add(1.0e-5)), r0 = clamp(dot(ro.add(rd.mul(t0)), a.xyz), 0.0, L * 1.1);
            const th = a.w.mul(r0.div(L).sub(0.6)), cs = th.cos(), sn = th.sin();
            const c1 = c.xyz.mul(cs).add(n.mul(sn)).toVar(), n1 = n.mul(cs).sub(c.xyz.mul(sn)).toVar();
            const den = dot(rd, n1).toVar(), t = dot(ro, n1).negate().div(den.add(select(den.lessThan(0.0), float(-1.0e-5), float(1.0e-5)))).toVar();
            const p = ro.add(rd.mul(t)).toVar(), now = vec4(dot(p, a.xyz), dot(p, c1), t, den.sign()).toVar();
            If(i.greaterThan(int(0)).and(now.z.greaterThan(0.0)).and(was.z.greaterThan(0.0)).and(now.w.mul(was.w).greaterThan(0.0)).and(now.z.lessThan(wall)), () => {
                const r = now.x.add(was.x).mul(0.5).toVar(), x = now.y.add(was.y).mul(0.5).toVar();
                If(r.greaterThan(0.1).and(r.lessThan(L)), () => {
                    const q = r.div(L).mul(EN - 1), q0 = int(q.floor()), e = mix(uE.element(q0), uE.element(min(q0.add(1), int(EN - 1))), q.fract()).toVar();
                    const cosv = abs(dot(rd, now.w.greaterThan(0.0).select(n1, n1))).toVar();
                    const px = wide.mul(t).div(max(cosv, 0.12)).mul(0.5);
                    const h = max(abs(now.y.sub(was.y)).mul(0.5), px).add(0.02).toVar();
                    const cov = clamp(min(x.add(h), e.z).sub(max(x.sub(h), e.x)).div(h.mul(2.0)), 0.0, 1.0).mul(smoothstep(0.1, 0.9, r)).toVar();
                    If(cov.greaterThan(0.002), () => {
                        // ---- her own page along the path
                        const on = clamp(x, e.x, e.z), hind = on.greaterThan(e.y);
                        const d = now.xy.sub(was.xy);
                        const uvF = vec2(r.mul(P.fore[1]).add(P.fore[0]), on.mul(P.fore[3]).add(P.fore[2])), gF = vec2(d.x.mul(P.fore[1]), d.y.mul(P.fore[3]));
                        const ct = Math.cos(P.hind_turn * RAD), st = Math.sin(P.hind_turn * RAD), rx = r.sub(P.hind_at[0]), xx = on.sub(P.hind_at[1]);
                        const hu = rx.mul(ct).add(xx.mul(st)), hv = xx.mul(ct).sub(rx.mul(st)), hd = vec2(d.x.mul(ct).add(d.y.mul(st)), d.y.mul(ct).sub(d.x.mul(st)));
                        const uvH = vec2(hu.mul(P.hind[1]).add(P.hind[0]), hv.mul(P.hind[3]).add(P.hind[2])), gH = vec2(hd.x.mul(P.hind[1]), hd.y.mul(P.hind[3]));
                        const st_ = select(hind, uvH, uvF), g_ = select(hind, gH, gF), gx = vec2(px.mul(P.fore[1]), 0.0);
                        const pk = page?.pack ? texture(page.pack, st_).grad(g_, gx) : vec4(0.16, 0.4, 1.0, 1.0);
                        const op = clamp(pk.r.mul(K.veins), 0.0, 1.0).toVar();
                        // ---- the skin there
                        const nf = n1.mul(now.w.negate()).toVar(), turned = nf.sub(wasN).toVar(), spread = min(dot(turned, turned).mul(0.12), 0.25);
                        const f0 = mix(float(0.105), float(0.030), op), F = f0.add(pow(cosv.oneMinus(), float(5.0)).mul(0.27)).toVar();
                        const ref = rd.sub(nf.mul(dot(rd, nf).mul(2.0))), sees = mix(low, sky, smoothstep(-0.35, 0.55, dot(ref, Up)));
                        const half = Ld.sub(rd).normalize(), off = dot(nf, half).abs().oneMinus().mul(2.0), s2 = spread.add(0.030);           // (its pleats and ripples lean ten degrees either way)
                        const lobe = exp(off.div(s2.mul(-2.0))).div(s2.mul(6.2832)).mul(0.25).div(max(cosv, 0.25)).mul(K.gloss);
                        const lit = dot(nf, Ld), dif = max(lit, 0.0).add(max(lit.negate(), 0.0).mul(0.6)).mul(0.3183);
                        const skin = mix(vec3(0.060, 0.056, 0.050), vec3(...tint).mul(1.6), op);
                        const L_ = sees.mul(F).add(K.sunColor.mul(F.mul(lobe).add(0.0)))
                            .add(skin.mul(K.sunColor.mul(dif).add(mix(low, sky, 0.5))))
                            .add(mix(vec3(0.085, 0.075, 0.058), vec3(0.30, 0.17, 0.06), op).mul(K.sunColor).mul(through).mul(0.3183).mul(K.glow));
                        const stop = op.mul(0.80).add(op.oneMinus().mul(F.add(0.035))).div(max(cosv, 0.35)).min(1.0);
                        sum.addAssign(vec4(L_, stop).mul(cov));
                    });
                });
            });
            was.assign(now); wasN.assign(n1.mul(now.w.negate()));
        });
        return sum.div(float(STEPS)).mul(K.weight);
    });
    const got = gather().toVar('insectBlur');
    m.colorNode = got.rgb;
    m.opacityNode = clamp(got.a, 0.0, 1.0);
    // ---- the picture filter. What lies behind the fan is seen through it: it must be followed as what it is, not as the wing: so the fan says for its place how a far thing behind it goes when the camera moves
    const nowVP = uniform(new THREE.Matrix4()), wasVP = uniform(new THREE.Matrix4()), last = new THREE.Matrix4(), vp = new THREE.Matrix4();
    let frameNo = -1, first = true;
    if (THREE.mrt && !globalThis.EANPA_NO_MRT) {
        const wp = THREE.positionWorld.sub(cameraPosition).normalize().mul(1.0e4).add(cameraPosition);
        const a = nowVP.mul(vec4(wp, 1.0)), b = wasVP.mul(vec4(wp, 1.0)), far = a.xy.div(a.w).sub(b.xy.div(b.w));
        const g = THREE.mrt({ normal: vec4(0.0), metalrough: vec4(0.0), velocity: vec4(far, 0.0, 1.0) });
        const setup = Object.getPrototypeOf(Object.getPrototypeOf(g)).setup;
        g.setup = function (builder) { this.members = [vec4(THREE.output)]; return setup.call(this, builder); };
        m.mrtNode = g;
    }

    const mesh = new THREE.Mesh(geo, m), hold = new THREE.Group(), inv = bodyW.clone().invert();
    Object.assign(mesh, { name: 'insect_blur', castShadow: false, receiveShadow: false, frustumCulled: false, renderOrder: 3, visible: false });
    hold.quaternion.copy(inv);
    hold.position.copy(new V3(0, R.root[1], R.root[2]).sub(where(body.name)).applyQuaternion(inv));
    hold.add(mesh); body.add(hold);
    const q = new THREE.Quaternion(), v = new V3(), w = new V3();
    mesh.onBeforeRender = (renderer, scene, camera) => {
        if (!camera?.isPerspectiveCamera && !camera?.isOrthographicCamera) return;
        const s = sunOf(scene);
        mesh.getWorldQuaternion(q).invert();
        if (s) { K.sun.value.copy(v.setFromMatrixPosition(s.matrixWorld).sub(w.setFromMatrixPosition(s.target.matrixWorld)).normalize().applyQuaternion(q)); K.sunColor.value.copy(s.color).multiplyScalar(s.intensity); } else K.sunColor.value.setRGB(0, 0, 0);
        K.up.value.set(0, 1, 0).applyQuaternion(q);
        const f = renderer.info?.frame ?? renderer.info?.render?.frame ?? 0;
        if (f !== frameNo) { frameNo = f; vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); wasVP.value.copy(first ? vp : last); nowVP.value.copy(vp); last.copy(vp); first = false; }
    };

    /** weight 0 .. 1; ph: the moment in the middle of the shutter's time (beats); beats: how many beats it gathers (one and more: the whole fan); k, o: as the sheet is laid (insect_sheet.js) */
    const show = (weight, ph, beats, k, o = {}) => {
        mesh.visible = weight > 0.002;
        K.weight.value = weight;
        if (!mesh.visible) return;
        const whole = beats >= 1, from = whole ? 0 : ph - 0.5 * beats, span = whole ? 1 : beats;
        for (let i = 0; i <= STEPS; i++) {
            const p = from + span * i / STEPS, f = sheet.at(p, 5.6, k, o), tip = sheet.at(p, 8.6, k, o), c = f.ch.clone().multiplyScalar(0.55).addScaledVector(f.cb, 0.30).addScaledVector(f.cw, 0.15);
            c.addScaledVector(f.sp, -c.dot(f.sp)).normalize();
            const n = new V3().crossVectors(f.sp, c), t = tip.ch;
            const twist = Math.atan2(t.dot(n), t.dot(c)) - Math.atan2(f.ch.dot(n), f.ch.dot(c));
            A_[i].set(f.sp.x, f.sp.y, f.sp.z, twist / ((8.6 - 5.6) / L));
            C_[i].set(c.x, c.y, c.z, 0);
        }
    };
    return { mesh, show, uniforms: K, steps: STEPS, W: K.weight };
}
