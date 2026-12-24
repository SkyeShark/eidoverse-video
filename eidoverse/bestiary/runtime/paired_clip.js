// paired_clip.js: TWO CREATURES IN ONE PLAY: motion that was solved for both together (jaws on a leg, a sting between two plates, a body dragged by its limb) and is only
// played here, so that what touches, touches. Any two creatures whose joints carry the names in the file can be in it. No such file comes with the kit yet.
//     const play = pairedClip(bytes);                                    play.acts: { name: seconds }, play.marks
//     const act = play.cast('duel', { hawk: c1, spider: c2 });          both in the same space (one parent; each group at the size the play was made for: act.size[who] life mm a unit are the file's own business)
//     act.at(t, how = 1);                                                after both creatures' own update(t): every joint of the play is set (how < 1: blended over what the creature does by itself). Pure in t
const THREE = globalThis.THREE;

export function pairedClip(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== 'PAIR') throw new Error('[paired_clip] not such a file');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n))), base = 8 + n;
    const take = ([at, count], T) => new T(u8.slice(base + at, base + at + count * T.BYTES_PER_ELEMENT).buffer);
    const acts = {};
    for (const [k, a] of Object.entries(H.acts)) acts[k] = (a.frames - 1) / H.fps;
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
    return {
        acts, marks: H.marks || {}, fps: H.fps,
        cast(name, who) {
            const A = H.acts[name];
            if (!A) throw new Error(`[paired_clip] no act ${name}`);
            const parts = Object.entries(A.who).filter(([k]) => who[k]).map(([k, w]) => {
                const by = new Map();
                who[k].group.traverse((o) => { if (o.isBone) by.set(o.name, o); });
                return { q: take(w.q, Int16Array), root: take(w.root, Float32Array), bones: w.joints.map((j) => by.get(j) || null), rootBone: by.get('root'), J: w.joints.length };
            });
            return {
                seconds: acts[name], marks: H.marks?.[name] || {},
                at(t, how = 1) {
                    const f = Math.min(A.frames - 1, Math.max(0, t * H.fps)), i = Math.min(A.frames - 2, Math.floor(f)), u = f - i;
                    for (const p of parts) {
                        const { q, root, bones, rootBone, J } = p, a = i * J * 4, b = a + J * 4;
                        for (let j = 0; j < J; j++) {
                            const o = bones[j];
                            if (!o) continue;
                            qa.fromArray(q, a + 4 * j).normalize(); qb.fromArray(q, b + 4 * j).normalize();
                            qa.slerp(qb, u);
                            if (how >= 1) o.quaternion.copy(qa); else o.quaternion.slerp(qa, how);
                        }
                        if (rootBone) {
                            pa.fromArray(root, 7 * i).lerp(pb.fromArray(root, 7 * i + 7), u);
                            qa.fromArray(root, 7 * i + 3).normalize().slerp(qb.fromArray(root, 7 * i + 10).normalize(), u);
                            if (how >= 1) { rootBone.position.copy(pa); rootBone.quaternion.copy(qa); } else { rootBone.position.lerp(pa, how); rootBone.quaternion.slerp(qa, how); }
                        }
                    }
                },
            };
        },
    };
}
