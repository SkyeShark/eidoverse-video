// insect_carry.js: AN INSECT CARRIES. A thing hung between an insect's jaws, the jaws opened to it, the head held as she holds a load: by the file's own record (extras.bestiary.carry:
// { socket, jaws (degrees each jaw opens for it), nod (degrees the head is lifted, negative = up), things, thing }).
//   const down = carry(ant, grain);     // ant: what Bestiary.create gave; grain: any object that lies right unturned in the socket; down() lays it aside
// The walk sets every joint anew each frame, so the grip is laid over it after each update.
const THREE = globalThis.THREE;
export function carry(creature, thing, rec = null) {
    const g = creature.group;
    let own = null;
    g.traverse((o) => { own ??= o.userData?.bestiary?.carry ?? null; });
    const r = { socket: 'socket_jaws', jaws: 20, nod: -20, ...(rec || own || {}) };
    const at = g.getObjectByName(r.socket), head = g.getObjectByName('head'), jaws = ['L', 'R'].map((s) => g.getObjectByName(`mandible_${s}`)).filter(Boolean);
    if (!at) throw new Error(`[insect_carry] this file has no node ${r.socket}`);
    at.add(thing);
    thing.traverse?.((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    const z = new THREE.Vector3(0, 0, 1), open = new THREE.Quaternion().setFromAxisAngle(z, r.jaws * Math.PI / 180), up = new THREE.Quaternion().setFromAxisAngle(z, r.nod * Math.PI / 180);
    const was = creature.update;
    creature.update = function (t) {
        was.call(this, t);
        head?.quaternion.multiply(up);
        for (const j of jaws) j.quaternion.multiply(open);
        g.updateMatrixWorld(true);
    };
    return () => { at.remove(thing); creature.update = was; };
}
