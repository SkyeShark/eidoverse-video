import bank from './smile659.json' with { type: 'json' };

export function sampleSmile659(take, seconds) {
    if (take !== 'slow' && take !== 'bright') throw new TypeError('Expected slow or bright');
    if (!Number.isFinite(seconds)) throw new TypeError('Expected finite time in seconds');
    const f = Math.max(0, Math.min(bank.frames - 1, seconds * bank.fps));
    const i = Math.floor(f), j = Math.min(i + 1, bank.frames - 1);
    const p = { expr: {}, head: {}, gaze: [0, 0], focus: { offset: bank.focus.slice(), weight: 0 }, smileLift: 0 };
    for (const [path, values] of Object.entries(bank[take])) {
        const value = values[i] + (values[j] - values[i]) * (f - i);
        if (path === 'smileLift') p.smileLift = value;
        else {
            const [group, field] = path.split('.');
            p[group][field] = value;
        }
    }
    return p;
}
