import brows from './brows187.json' with { type: 'json' };

const HC = 'work/bestiary/human_creator';
const defaultBase = sex => `${HC}/mesh/thenar63/assets134/human_${sex}.glb`;
const basis = sex => `${HC}/mesh/assets_v9/body_basis_${sex}.json`;

export function bindHumanPreview({ createHuman, HUMAN_SLOTS, IDENTITY_SLOTS, eyeLight,
    base = defaultBase, steadyCrop = false, skinSource = sex => `${HC}/skin3/fold59/skin_maps_${sex}.skm` }) {
    HUMAN_SLOTS.base = base;
    IDENTITY_SLOTS.body = basis;

    function applyBrowWeights(h, sex) {
        const head = h.vrm.scene.getObjectByName('skin_HEAD');
        const { count, rows } = brows[sex];
        const { skinIndex, skinWeight } = head.geometry.attributes;
        if (skinIndex.count !== count || skinWeight.count !== count) throw Error('Candidate head topology mismatch');
        for (const [i, ids, weights] of rows) {
            skinIndex.setXYZW(i, ...ids);
            skinWeight.setXYZW(i, ...weights);
        }
        skinIndex.needsUpdate = skinWeight.needsUpdate = true;
    }

    function portraitWindow(key, { size = [.37,.35], bounce = true } = {}) {
        if (!key?.isDirectionalLight || !Array.isArray(size) || size.length !== 2 ||
            ![size[0],size[1]].every(v => Number.isFinite(v) && v > 0) || typeof bounce !== 'boolean') {
            throw new TypeError('Expected a directional light, positive half tangents and a boolean bounce');
        }
        key.userData.portraitWindow = true;
        eyeLight.box.value = 1;
        eyeLight.size.value.set(...size);
        eyeLight.soft.value = .12;
        eyeLight.gain.value = 2.55;
        eyeLight.window.value.set(1, bounce ? 1 : 0);
    }

    function record(value, label, keys) {
        if (!value || typeof value !== 'object' ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
            throw new TypeError(`${label} must be an object`);
        }
        if (keys) for (const key of Object.keys(value)) {
            if (!keys.includes(key)) throw new TypeError(`Unknown ${label} field ${key}`);
        }
    }

    function weight(value, label) {
        if (!Number.isFinite(value) || value < 0 || value > 1) {
            throw new RangeError(`${label} must be a finite number from 0 to 1`);
        }
        return value;
    }

    function handWeights(value, label) {
        if (value == null) return undefined;
        record(value, label, ['L', 'R']);
        const result = {};
        for (const side of Object.keys(value)) result[side] = weight(value[side], `${label}.${side}`);
        return result;
    }

    function focusPoint(value) {
        if (value == null) return undefined;
        record(value, 'focusPoint', ['offset', 'weight']);
        const { offset, weight: amount = 1 } = value;

        if (!Array.isArray(offset) || offset.length !== 3 ||
            ![offset[0], offset[1], offset[2]].every(Number.isFinite)) {
            throw new TypeError('focusPoint.offset requires three finite numbers');
        }
        return { offset: offset.slice(), weight: weight(amount, 'focusPoint.weight') };
    }

    const channels = ['focusPoint', 'smileLift', 'independentThumb', 'reachWeb', 'thumbPressure'];

    async function createHumanCandidate(opts = {}) {
        record(opts, 'options');
        const { sex = 'F', auto = false, hand, outfit, path, bytes, asset } = opts;
        if (sex !== 'F' && sex !== 'M') throw new TypeError('Expected sex F or M');
        if (auto !== false) throw new TypeError('Candidate requires manual h.update(t)');

        if ((outfit && !HUMAN_SLOTS.sewn?.(sex, outfit)) || hand === true || hand === 'robot' || hand?.L === 'robot' || hand?.R === 'robot' ||
            path != null || bytes != null || asset != null) {
            throw new TypeError('Candidate supports only the two staged human bases');
        }
        if (HUMAN_SLOTS.base !== base || IDENTITY_SLOTS.body !== basis) {
            throw new Error('Candidate asset slots were replaced');
        }

        const cut = sex === 'F' ? { style: 'longGuard', arc: true } :
            (steadyCrop ? { style: 'crop', look: { ditherWalk: 0 } } : { style: 'crop' });
        const { skinMaps = skinSource(sex), browMotion = true } = opts;

        const said = opts.hair, bare = said && typeof said === 'object' && said.style == null && said.bytes == null;
        const hair = said === undefined ? cut : bare ? { ...cut, ...said, style: cut.style, ...(cut.look || said.look ? { look: { ...cut.look, ...said.look } } : {}) } : said;
        const h = await createHuman({ ...opts, sex, auto, hair, skinMaps, browMotion });

        const fallback = h.report.find(line => /^(identity: .*left out|skin maps: none)/.test(line));
        if (fallback) throw new Error(`Candidate failed to load: ${fallback}`);
        applyBrowWeights(h, sex);
        h.refitExpressions?.();

        h.setPerformance = (sample = {}) => {
            record(sample, 'performance', channels);
            const { smileLift = 0 } = sample;

            Object.assign(h.vrm.scene.userData, {
                focusPoint: focusPoint(sample.focusPoint),
                smileLift: weight(smileLift, 'smileLift'),
                independentThumb: handWeights(sample.independentThumb, 'independentThumb'),
                reachWeb: handWeights(sample.reachWeb, 'reachWeb'),
                thumbPressure: handWeights(sample.thumbPressure, 'thumbPressure'),
            });
            return h;
        };
        return h;
    }

    return { createHumanCandidate, portraitWindow };
}
