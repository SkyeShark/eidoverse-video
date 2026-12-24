// fur_taa.js: THE TEMPORAL FILTER THAT HOLDS FUR, WOOL AND GRASS TOGETHER WHILE THEY MOVE.
//
// Hair cards are drawn with a one-bit dither: a hair that covers 40 per cent of a pixel stands in 40 per cent of the pictures, and the temporal filter makes a soft hair of it. three's own filter (TRAANode, r184) does that
// for what stands still. When something moves by parts of a pixel it takes up to 30 per cent of the newest picture, and takes it raw, one pixel's yes or no; and where a hanging lock lies some centimetres before the skin it
// throws its memory away with every other picture. So wool turns into a grain of dots as soon as the animal walks. Five changes (and one repair, see ONE SAMPLE A PIXEL below):
//   1. THE NEWEST PICTURE IS SMOOTHED FIRST: its 3 x 3 neighbours, each by how near its sample lies to the middle of this pixel (the camera's sub-pixel step is taken into account). The dither is made for just that neighbourhood.
//   2. THE PAST IS FETCHED SHARPLY (Catmull-Rom, five fetches) instead of blurred a little with every picture, so the newest one needs no more than `least`.
//   3. THE PAST IS FORGOTTEN ONLY WHERE SOMETHING CAME INTO VIEW: distances in metres against `loose` x the distance from the eye, and only if the whole past neighbourhood was nearer: a gap between two hairs is not new ground.
//   4. IT COUNTS: where the past was forgotten the first pictures are averaged evenly (1/2, 1/3, 1/4 ...), so the first dots do not stay for twenty pictures.
//   5. NO ECHO BEHIND AN EDGE: the pixel beside a leg holds half of the leg's colour; when the leg has gone on (it stood within one pixel in the last picture and is not within two now) that place forgets. Without this a walking
//      leg pulls a row of thin light lines after it, one a picture, each with a quarter of its brightness.
//
//   import { holdFur } from '.../fur_taa.js';
//   globalThis._taa = true; holdFur();                          // in a scene of the film harness: before the first picture
//   const taa = traa(beauty, depth, velocity, camera); holdFur(taa);      // a host that builds its own pipeline
//   options: { least: .06 (the newest picture's share at rest), most: 24 (pictures remembered evenly), loose: .02, room: 1.25 (how many spreads of the neighbourhood the past may differ), smooth: 3 (the 3 x 3 kernel, larger = narrower),
//              soft: .5 (what lies outside that room is drawn in by this share a picture, 1 = at once: thin hair, of which a 3 x 3 neighbourhood sometimes holds nothing, keeps its tone) }
const THREE = globalThis.THREE;

// three's own sub-pixel steps (Halton 2, 3): the kernel below has to know where this picture's samples lie
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const STEPS = Array.from({ length: 32 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

export function holdFur(node = null, o = {}) {
    if (!node) {
        let held = globalThis._traaNode ?? null;
        if (held) return holdFur(held, o);
        Object.defineProperty(globalThis, '_traaNode', { configurable: true, get: () => held, set(n) { held = n ? holdFur(n, o) : n; } });
        return null;
    }
    if (!node.isTRAANode || node.holdsFur) return node;
    const { Fn, If, float, vec2, vec3, vec4, uv, uniform, texture, max, dot, exp, floor, sqrt, luminance, getViewPosition, perspectiveDepthToViewZ, orthographicDepthToViewZ, logarithmicDepthToViewZ } = THREE;
    const step = uniform(new THREE.Vector2()), least = uniform(o.least ?? 0.06), most = uniform(o.most ?? 24), loose = uniform(o.loose ?? 0.02), room = uniform(o.room ?? 1.25), smooth = uniform(o.smooth ?? 3.0), soft = uniform(o.soft ?? 0.5);
    // ONE SAMPLE A PIXEL: a renderer made with antialias: true gives the scene's pass four, and the device then refuses the filter's copy of the depth without a word ("source sample count (4) and destination sample count (1) are not
    // equal"): the past reads as standing at the eye, every even surface forgets it each picture, and dithered hair stays a grain of dots. So the pass is told here, before it is built
    const pass = node.depthNode?.passNode;
    if (pass) { if (pass.options) pass.options.samples = 0; if (pass.renderTarget) pass.renderTarget.samples = 0; }
    const setup0 = node.setup, offset0 = node.setViewOffset;
    node.holdsFur = { step, least, most, loose, room, smooth, soft };
    node.setViewOffset = function (w, h) { step.value.fromArray(STEPS[this._jitterIndex]); return offset0.call(this, w, h); };
    node.setup = function (builder) {
        setup0.call(this, builder);                                                          // (the hooks round the picture, the velocity's matrices: three's own)
        const self = this, near = this._cameraNearFar.x, far = this._cameraNearFar.y, R = builder.renderer;
        const metres = (d) => (R.logarithmicDepthBuffer ? logarithmicDepthToViewZ(d, near, far) : self.camera.isOrthographicCamera ? orthographicDepthToViewZ(d, near, far) : perspectiveDepthToViewZ(d, near, far)).negate();
        const now = (q) => { const d = self.depthNode.load(q).r; return metres(R.reversedDepthBuffer ? d.oneMinus() : d); };
        const memory = texture(this._historyRenderTarget.texture);
        const resolve = Fn(() => {
            const at = uv(), size = vec2(self.beautyNode.size()).toVar(), px = at.mul(size).toVar(), lo = vec2(0.5), hi = size.sub(0.5).toVar();
            // ---- this picture round the pixel: the nearest thing (its motion counts), the smoothed colour, mean and spread
            const nearest = float(1e9).toVar(), still = float(1e9).toVar(), whose = vec2(px).toVar(), sum = vec3(0).toVar(), ws = float(0).toVar(), m1 = vec3(0).toVar(), m2 = vec3(0).toVar();
            for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
                const q = px.add(vec2(x, y)).clamp(lo, hi).toVar(), z = now(q).toVar();
                still.assign(THREE.min(still, z));                                           // (the nearest thing within two pixels: for 5. below)
                if (Math.abs(x) > 1 || Math.abs(y) > 1) continue;
                const c = self.beautyNode.load(q).rgb.max(0.0).toVar();
                If(z.lessThan(nearest), () => { nearest.assign(z); whose.assign(q); });
                const d = vec2(x, y).add(step), w = exp(dot(d, d).mul(smooth).negate()).toVar();
                sum.addAssign(c.mul(w)); ws.addAssign(w); m1.addAssign(c); m2.addAssign(c.mul(c));
            }
            const fresh = sum.div(ws).toVar(), mean = m1.div(9).toVar(), spread = sqrt(m2.div(9).sub(mean.mul(mean)).max(0.0)).mul(room).add(1e-6).toVar();
            // ---- where it was
            const moved = self._velocityNode ? self.velocityNode.load(whose).xy.mul(vec2(0.5, -0.5)).toVar() : vec2(0).toVar(), was = at.sub(moved).toVar(), sp = was.mul(size).toVar();
            const behind = float(0).toVar(), before = float(1e9).toVar();
            const then = (x, y) => {
                const q = sp.add(vec2(x, y)).clamp(lo, hi).toVar(), d = self._previousDepthNode.load(q).r;
                const v = getViewPosition(q.div(size), R.reversedDepthBuffer ? d.oneMinus() : d, self._previousCameraProjectionMatrixInverse), w = self._previousCameraWorldMatrix.mul(vec4(v, 1)).xyz;
                return self._cameraWorldMatrixInverse.mul(vec4(w, 1)).z.negate().toVar();
            };
            for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const z = then(x, y); behind.assign(max(behind, z)); before.assign(THREE.min(before, z)); }
            for (const [x, y] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) behind.assign(max(behind, then(x, y)));
            // ---- 5. something nearer stood here and has gone: what is remembered here has its edge in it
            const left = before.lessThan(still.mul(loose.oneMinus()));
            const known = was.greaterThanEqual(0).all().and(was.lessThanEqual(1).all()).and(nearest.sub(behind).lessThan(nearest.mul(loose))).and(left.not());
            // ---- the past, fetched sharply
            const t1 = floor(sp.sub(0.5)).add(0.5).toVar(), f = sp.sub(t1).toVar();
            const w0 = f.mul(f.mul(f.mul(-0.5).add(1.0)).sub(0.5)).toVar(), w1 = f.mul(f).mul(f.mul(1.5).sub(2.5)).add(1.0), w2 = f.mul(f.mul(f.mul(-1.5).add(2.0)).add(0.5)).toVar(), w3 = f.mul(f).mul(f.mul(0.5).sub(0.5)).toVar();
            const w12 = w1.add(w2).toVar(), a0 = t1.sub(1.0).div(size).toVar(), a3 = t1.add(2.0).div(size).toVar(), a12 = t1.add(w2.div(w12)).div(size).toVar();
            const mid = memory.sample(a12).toVar(), old = vec3(0).toVar(), ow = float(0).toVar();
            for (const [c, w] of [[mid.rgb, w12.x.mul(w12.y)], [memory.sample(vec2(a12.x, a0.y)).rgb, w12.x.mul(w0.y)], [memory.sample(vec2(a0.x, a12.y)).rgb, w0.x.mul(w12.y)], [memory.sample(vec2(a3.x, a12.y)).rgb, w3.x.mul(w12.y)], [memory.sample(vec2(a12.x, a3.y)).rgb, w12.x.mul(w3.y)]]) { old.addAssign(c.mul(w)); ow.addAssign(w); }
            old.assign(old.div(ow).max(0.0));
            // ---- it may differ from its neighbourhood by so much and no more
            const v = old.sub(mean).toVar(), u = v.abs().div(spread).toVar(), over = max(max(u.x, u.y), u.z).max(1.0);
            old.assign(THREE.mix(old, mean.add(v.div(over)), soft));
            // ---- and the two together
            const n = known.select(mid.a.add(1.0).min(most), float(1.0)).toVar(), speed = moved.mul(size).length().div(128.0).min(0.25);
            const share = max(float(1.0).div(n), least.add(speed)).toVar(), wn = share.div(luminance(fresh).add(1.0)), wo = share.oneMinus().div(luminance(old).add(1.0));
            if (o.show === 'past') return vec4(behind.mul(0.05), nearest.mul(0.05), moved.mul(size).x.mul(0.1).add(0.5), n);           // (to look at: how far away the past says this place was, how far it is now, how it moved)
            if (o.show === 'count') return vec4(vec3(n.div(most)), n);
            return vec4(fresh.mul(wn).add(old.mul(wo)).div(wn.add(wo).max(1e-5)), n);
        });
        // (the fourth number is the count, so the material has to write it as it is)
        this._resolveMaterial.colorNode = null;
        this._resolveMaterial.fragmentNode = resolve();
        this._resolveMaterial.blending = THREE.NoBlending;
        this._resolveMaterial.needsUpdate = true;
        return vec4(this._textureNode.rgb, 1.0);
    };
    return node;
}
