export const VISEMES = ['aa', 'ih', 'ou', 'ee', 'oh'];

export function smoothVisemes(track, { lead = 0.05, attack = 0.075, release = 0.095, gain = 0.68, simHz = 240 } = {}) {
    const fps = track.fps || 30;
    const frames = track.frames || [];
    const dur = frames.length / fps + 0.6;
    const n = Math.ceil(dur * simHz) + 1;
    const dt = 1.0 / simHz;
    const tauA = attack / 3.36, tauR = release / 3.36;
    const out = {};
    for (const k of VISEMES) out[k] = new Float32Array(n);
    const target = (k, t) => {
        const f = Math.floor((t + lead) * fps);
        return f >= 0 && f < frames.length ? (frames[f][k] || 0) : 0;
    };
    for (const k of VISEMES) {
        let s1 = 0, s2 = 0;
        const o = out[k];
        for (let i = 0; i < n; i++) {
            const x = target(k, i * dt);
            const a1 = 1.0 - Math.exp(-dt / (x > s1 ? tauA : tauR));
            s1 += (x - s1) * a1;
            const a2 = 1.0 - Math.exp(-dt / (s1 > s2 ? tauA : tauR));
            s2 += (s1 - s2) * a2;
            o[i] = s2;
        }
    }

    for (let i = 0; i < n; i++) {
        let s = 0;
        for (const k of VISEMES) s += out[k][i];
        if (s > 1.0) for (const k of VISEMES) out[k][i] /= s;
    }
    return {
        duration: dur,
        at(t) {
            const w = {};
            const x = t * simHz;
            const i0 = Math.floor(x);
            for (const k of VISEMES) {
                if (i0 < 0 || i0 >= n - 1) { w[k] = 0; continue; }
                const f = x - i0;
                w[k] = gain * (out[k][i0] * (1 - f) + out[k][i0 + 1] * f);
            }
            return w;
        },
    };
}
