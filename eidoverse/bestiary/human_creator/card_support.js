export function installCardSupport(man, ctl, arc = false) {
    const names = man.springs?.cardSupport;
    if (!names) return false;
    if (man.style !== 'human_long_side_part' || ![2,5].includes(names.length)) throw Error('Unknown card support');
    const head = ctl.parent;
    const body = ctl.colliders.find(c => c.name === 'bust')?.object;
    const bones = names.map(n => head.children.find(o => o.isBone && o.name === n));
    if (!body || !bones.every(Boolean)) throw Error('Incomplete card support');

    for (const b of bones) b.userData.cardSupport = true;
    const local = new THREE.Quaternion(), h = new THREE.Quaternion();
    const pivot = new THREE.Vector3(), lift = new THREE.Vector3();
    const z = new THREE.Vector3(0, 0, 1);
    const step = ctl.step;
    ctl.step = function(t) {
        step(t);
        body.getWorldQuaternion(local).invert().multiply(head.getWorldQuaternion(h)).normalize();
        const roll = -Math.asin(Math.max(-1, Math.min(1, 2*(local.x*local.y + local.z*local.w))));
        const u = Math.min(1, Math.max(0, (Math.abs(roll)*180/Math.PI-16)/19));
        const mix = ctl.enabled ? u*u*(3-2*u) : 0;
        for (let i=0; i<2; i++) {
            const side = i ? -1 : 1, b = bones[i];
            const a = side*roll > 0 ? mix : 0;

            const angle = arc ? (i ? 18 : 22) : (i ? 5.625 : 9);
            b.quaternion.setFromAxisAngle(z, side*angle*Math.PI/180*a);
            if (!a) b.position.set(0,0,0);
            else {
                pivot.set(side*.115,-.03,-.04);
                if (arc) lift.set(side*(i ? .0035 : .005),i ? .0165 : .023,0);
                else lift.set(side*.002,.013,0).multiplyScalar(i ? .625 : 1);
                lift.multiplyScalar(a).applyQuaternion(h.copy(local).invert());
                b.position.copy(pivot).applyQuaternion(b.quaternion).negate().add(pivot).add(lift);
            }
            b.updateMatrixWorld(true);
        }
        if (bones.length === 5) {

            const pitch = Math.asin(Math.max(-1, Math.min(1,2*(local.y*local.z-local.x*local.w))));
            const amount = Math.min(1, Math.max(0, (pitch*180/Math.PI-23)/27));
            const reach = ctl.enabled ? amount*amount*(3-2*amount) : 0;
            lift.set(0,.027,-.024).multiplyScalar(reach).applyQuaternion(h.copy(local).invert());
            for (let i=2; i<5; i++) {
                const b = bones[i];
                if (i===2) {
                    b.position.copy(lift);
                    b.quaternion.identity();
                } else {
                    b.position.copy(bones[i-3].position).add(lift);
                    b.quaternion.copy(bones[i-3].quaternion);
                }
                b.updateMatrixWorld(true);
            }
        }
    };
    return true;
}
