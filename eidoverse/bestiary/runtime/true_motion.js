// true_motion.js: WHERE A SKINNED MESH WAS A FRAME AGO, told rightly to the temporal filter.
//
// three r184 writes the motion of a skinned mesh TWICE AS LONG as it is whenever its own world matrix moves (the root it hangs under walks, turns or grows): it takes the joints of the last
// frame, brings them into the mesh's own space with the inverse of where the mesh is NOW (bindMatrixInverse), and out into the world again with where it WAS (VelocityNode). The mesh's step is
// in it twice, and the filter fetches every pixel's past from a step too far back: smeared or grainy walkers that turn sharp the moment they stop.
//
//     trueMotion(mesh.skeleton, mesh);         once for each skeleton, any time before or after the first picture. mesh: one that draws with it (several under one parent: any of them)
//     trueMotionOf(group);                     the same for every skinned mesh under a group (a creature with its coat and its mounted parts)
//
// From then on, when the joints are worked out anew (Skeleton.update), the last ones, which three has just put aside, are carried along by the mesh's own step, now x before^-1. What three makes
// of them is then exactly where every vertex was. While the mesh stands still nothing is touched; no shader changes; one product a joint, only while it travels.
//   * nothing to do for a mesh bound `detached` (it has no such inverse), nor where nobody writes motion (no previousBoneMatrices);
//   * a skeleton is wrapped once, whoever asks: the mark on it is a symbol every copy of this function knows (the people's runtime holds one too);
//   * a new three must be asked again: once three does it right, this would be the mistake. Hence the number below.
//     (read in r186, not measured: the fault seems to be there still, but the last joints lie in a private map, where this function finds nothing to carry; another cure is needed there,
//     for instance the mesh's own world matrix kept at identity, so that only the bones travel)
const THREE = globalThis.THREE;
const CARRIED = Symbol.for('bestiary.trueMotion');
export function trueMotion(skeleton, mesh) {
    if (!skeleton || !mesh?.isSkinnedMesh || skeleton[CARRIED] || !(parseInt(THREE.REVISION, 10) <= 184)) return;
    skeleton[CARRIED] = true;
    const work = skeleton.update, before = new THREE.Matrix4(), step = new THREE.Matrix4();
    // (still: within a millionth of a millimetre. A placement worked out twice may differ in its last digit, and somebody who stands is not to be touched at all)
    const still = (n, b) => { for (let i = 0; i < 16; i++) if (!(Math.abs(n[i] - b[i]) < 1e-9)) return false; return true; };
    let known = false;
    skeleton.update = function (...a) {
        const now = mesh.bindMatrixInverse, P = this.previousBoneMatrices, B = this.boneMatrices;
        if (mesh.bindMode === THREE.AttachedBindMode && !(known && still(now.elements, before.elements))) {
            if (known && P) {
                const s = step.multiplyMatrices(mesh.matrixWorld, before).elements, a0 = s[0], a1 = s[1], a2 = s[2], a4 = s[4], a5 = s[5], a6 = s[6], a8 = s[8], a9 = s[9], a10 = s[10], x = s[12], y = s[13], z = s[14];
                for (let o = 0, l = Math.min(P.length, B.length); o < l; o += 16) {
                    let u = B[o], v = B[o + 1], w = B[o + 2];
                    P[o] = a0 * u + a4 * v + a8 * w; P[o + 1] = a1 * u + a5 * v + a9 * w; P[o + 2] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 4]; v = B[o + 5]; w = B[o + 6];
                    P[o + 4] = a0 * u + a4 * v + a8 * w; P[o + 5] = a1 * u + a5 * v + a9 * w; P[o + 6] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 8]; v = B[o + 9]; w = B[o + 10];
                    P[o + 8] = a0 * u + a4 * v + a8 * w; P[o + 9] = a1 * u + a5 * v + a9 * w; P[o + 10] = a2 * u + a6 * v + a10 * w;
                    u = B[o + 12]; v = B[o + 13]; w = B[o + 14];
                    P[o + 12] = a0 * u + a4 * v + a8 * w + x; P[o + 13] = a1 * u + a5 * v + a9 * w + y; P[o + 14] = a2 * u + a6 * v + a10 * w + z;
                }
            }
            before.copy(now); known = true;
        }
        return work.apply(this, a);
    };
}

export function trueMotionOf(group) {
    group?.traverse?.((o) => { if (o.isSkinnedMesh) trueMotion(o.skeleton, o); });
}
