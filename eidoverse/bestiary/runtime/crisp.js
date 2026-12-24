// crisp.js: THE LAST STEP OF THE PICTURE UNDER A TEMPORAL FILTER. The film harness ends every picture with FXAA, a smoother for hard edges that looks at one picture only. After a temporal filter there are no hard edges left,
// and FXAA takes hair for edges: it paints fine wool into brush strokes. Here it steps aside, and a sharpening takes its place that gives back what the temporal filter took: strong in even, middle tones, weak where light and dark
// already stand side by side, so no bright rims (contrast adaptive sharpening, on the finished picture, after tone and colour).
//
//     const { crisp } = await import('.../crisp.js');  await crisp(0.5);        // in a scene's setup(), before the first picture; 0 = FXAA out and nothing else
const THREE = globalThis.THREE;

export async function crisp(amount = 0.5) {
    let FX;
    try { FX = (await import('npm:three@0.184.0/addons/tsl/display/FXAANode.js')).default; } catch (e) { console.log(`[crisp] the harness's own last step stays: ${e.message}`); return false; }
    const { Fn, vec2, vec4, uv, min, max, sqrt, float, uniform } = THREE, k = uniform(amount);
    FX.prototype.setup = function () {
        const t = this.textureNode, at = t.uvNode || uv(), px = this._invSize;
        return Fn(() => {
            const g = (x, y) => t.sample(at.add(px.mul(vec2(x, y)))).rgb.toVar(), e = g(0, 0);
            const b = g(0, -1), d = g(-1, 0), f = g(1, 0), h = g(0, 1), a = g(-1, -1), c = g(1, -1), p = g(-1, 1), q = g(1, 1);
            const lo = min(min(min(d, e), min(f, b)), h).toVar(), hi = max(max(max(d, e), max(f, b)), h).toVar();
            lo.addAssign(min(lo, min(min(a, c), min(p, q)))); hi.addAssign(max(hi, max(max(a, c), max(p, q))));
            const room = sqrt(min(lo, hi.oneMinus().add(1.0)).div(hi.max(1e-4)).clamp(0.0, 1.0)), w = room.mul(k).mul(-0.125).toVar();
            return vec4(b.add(d).add(f).add(h).mul(w).add(e).div(w.mul(4.0).add(1.0)).clamp(0.0, 1.0), 1.0);
        })();
    };
    console.log(`[crisp] sharpening ${amount} in place of FXAA`);
    return true;
}
