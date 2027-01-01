import { cheekPull } from './human_express.js';
export function makeFaceEval(vrm, face, { warn = console.warn, coupleLids = true } = {}) {
    const THREE = globalThis.THREE;
    const em = vrm.expressionManager;
    const HUM = { jaw: 'jaw', eye_L: 'leftEye', eye_R: 'rightEye' };
    const controls = face.controls || {};
    const combos = face.combos || {};
    const J = {};
    const want = new Set();
    for (const keys of Object.values(controls)) for (const k of keys) want.add(k[0]);
    for (const nm of want) {
        if (nm.startsWith('eye_')) continue;
        const o = HUM[nm] ? vrm.humanoid.getNormalizedBoneNode(HUM[nm]) : vrm.scene.getObjectByName(nm);
        if (!o) { warn(`[human_face_eval] no joint ${nm}`); continue; }
        J[nm] = { o, p0: o.position.clone(), q0: o.quaternion.clone() };
    }
    const names = em ? em.expressions.map((e) => e.expressionName) : [];
    const tmp = new THREE.Vector3(), q = new THREE.Quaternion();
    const acc = {};
    for (const nm of Object.keys(J)) acc[nm] = { r: new THREE.Vector3(), t: new THREE.Vector3() };
    let last = {}, jawOff = false, glanceBound = false;

    const lining = vrm.scene.userData.liningTurn = { L: [0, 0, 0], R: [0, 0, 0] };

    const GD = face.gaze_deg || null;
    const gaze = GD ? { get out() { return GD.out || 25; }, get up() { return GD.up || 22; }, get down() { return GD.down || 25; } } : null;
    let lastGaze = null;
    const focusPoint=pointOfRegard168(vrm,gaze);

    const rotKey = (ctl, joint) => (controls[ctl] || []).find((k) => k[0] === joint && k[1] === 'rot') || null;
    const EYES = {}, LID_EASE = [12.0, 26.0];
    for (const S of ['Left', 'Right']) {
        const s = S[0], e = { down: `eyeLookDown${S}`, upper: `lid_upper_${s}`, bU: rotKey(`eyeBlink${S}`, `lid_upper_${s}`),
            bL: rotKey(`eyeBlink${S}`, `lid_lower_${s}`), dU: rotKey(`eyeLookDown${S}`, `lid_upper_${s}`), dL: rotKey(`eyeLookDown${S}`, `lid_lower_${s}`) };
        if (e.bU && e.bL && e.dU && e.dL) EYES[`eyeBlink${S}`] = e;
    }

    let corr = null;
    const smileMeshes=[];
    const findCorr = () => {
        corr = [];
        vrm.scene.traverse((o) => {
            if (!o.isMesh) return;
            if (o.morphTargetDictionary?.smileLift!=null) smileMeshes.push(o);
            for (const [nm, i] of Object.entries(o.morphTargetDictionary || {})) if (controls[nm]) corr.push([nm, o, i]);
            for (const [nm, u] of Object.entries(o.material?.userData?.faceControls || {})) if (controls[nm]) corr.push([nm, null, u, o.material.userData.gazeFold?.[nm], o.material.userData.lidPocket?.[nm], o.material.userData.useBlinkContact]);
        });
    };
    return {
        joints: J,

        rescan() { corr = null; smileMeshes.length = 0; },
        lastGaze: () => lastGaze,
        update(dt) {
            const w = {};
            const vowels = vrm.scene.userData.vowels;
            for (const nm of names) {
                const x = em.getValue(nm) || 0;
                if (x <= 0) continue;
                if (vowels?.takes(nm, x)) continue;
                const c = combos[nm];
                if (c) { for (const [k, s] of Object.entries(c)) if (controls[k]) w[k] = (w[k] || 0) + x * s; }
                else if (controls[nm]) w[nm] = (w[nm] || 0) + x;
            }

            if (coupleLids && vrm.lookAt && gaze) {
                const yaw = vrm.lookAt.yaw || 0, pitch = vrm.lookAt.pitch || 0, own = vrm.scene.userData.glance;
                if (own) { if (!glanceBound) glanceBound = bindGlance(vrm); vrm.lookAt.yaw = yaw; }
                const add = (k, x) => { if (x > 0 && controls[k]) w[k] = (w[k] || 0) + Math.min(1, x); };
                const hit=focusPoint(yaw,pitch);
                const [[xL,yL],[xR,yR]]=hit || (own ? [[yaw+own[0],pitch+own[1]],[yaw+own[0],pitch+own[1]]] : [[yaw,pitch],[yaw,pitch]]);
                add('eyeLookUpLeft', -yL/gaze.up); add('eyeLookUpRight', -yR/gaze.up);
                add('eyeLookDownLeft', yL/gaze.down); add('eyeLookDownRight', yR/gaze.down);
                add('eyeLookOutLeft', xL/gaze.out); add('eyeLookInRight', xR/gaze.out);
                add('eyeLookInLeft', -xL/gaze.out); add('eyeLookOutRight', -xR/gaze.out);
                lastGaze = { yaw, pitch };
            }

            vowels?.done();
            const talk = vrm.scene.userData.talk;
            if (talk) talk.mix(w);
            vrm.scene.userData.sides?.take(w, dt);

            const arcWeight=q=>{
                const t=Math.max(0,Math.min(1,(q||0)/.45));
                return t*t*(3.-2.*t);
            };
            const arcL=arcWeight(w.eyeBlinkLeft), arcR=arcWeight(w.eyeBlinkRight);

            const spare=['Left','Right'].map(S=>1-Math.min(1,Math.max(0,w['eyeLookUp'+S]||0)));
            const lashes=vrm.scene.userData.lashAction;
            if(lashes) {

                const close=(v)=>{
                    const x=Math.max(0,Math.min(1,((v||0)-.50)/.45));
                    return x*x*(3-2*x);
                };
                lashes.prev.value.copy(lashes.now.value);
                if(lashes.medial){
                    lashes.medialPrev.value.copy(lashes.medial.value);
                    lashes.medial.value.set(0,0);
                }

                const early=v=>{
                    const x=Math.min(1,Math.max(0,((v||0)-.16)/.56));
                    return x*x*(3-2*x);
                };
                lashes.fanPrev.value.copy(lashes.fan.value);
                lashes.fan.value.set(early(w.eyeBlinkLeft),early(w.eyeBlinkRight));
                const level=v=>{
                    const d=Math.max(0,Math.min(1,(v||0)*(gaze?.down||35)/35));
                    return 1-d*d*(3-2*d);
                };
                lashes.now.value.set(close(w.eyeBlinkLeft),close(w.eyeBlinkRight),
                    level(w.eyeLookDownLeft),level(w.eyeLookDownRight));
                if(lashes.lift){
                    lashes.liftPrev.value.copy(lashes.lift.value);
                    const drawn=(c,b)=>{ const t=Math.min(1,Math.max(0,b||0)/.6); return Math.min(1,Math.max(0,c||0))*(1-t*t*(3-2*t)); };
                    lashes.lift.value.set(drawn(w.eyeLookUpLeft,w.eyeBlinkLeft),drawn(w.eyeLookUpRight,w.eyeBlinkRight),spare[0]*drawn(w.eyeWideLeft,w.eyeBlinkLeft),spare[1]*drawn(w.eyeWideRight,w.eyeBlinkRight));
                }
            }

            const contactL=Math.min(1,Math.max(0,w.eyeBlinkLeft||0));
            const contactR=Math.min(1,Math.max(0,w.eyeBlinkRight||0));

            for (const [blink, e] of Object.entries(EYES)) {
                const b = w[blink], d = Math.min(1, w[e.down] || 0);
                if (!(b > 0) || !(d > 0)) continue;
                const open = e.bU[3] - e.bL[3], over = (e.dU[3] - e.dL[3]) * d;
                if (open > 1e-6 && over > 0) {

                    const close=Math.min(1,b);
                    w[blink]=close*Math.max(0,1-over/open-.115*d);
                }
            }

            const asked = vrm.scene.userData.smileLift, own = 0.6 * Math.min(1, Math.max(0, Math.min(w.mouthSmileLeft || 0, w.mouthSmileRight || 0))), liftNow = asked > 0 ? asked : own;
            const held = Math.min(1, Math.max(0, liftNow)); if (held) for (const S of ['Left', 'Right']) if (w[`mouthSmile${S}`]) w[`mouthSmile${S}`] *= 1 - 0.38 * held;
            for (const a of Object.values(acc)) { a.r.set(0, 0, 0); a.t.set(0, 0, 0); }
            for (const [q, b] of [[lining.L, contactL], [lining.R, contactR]]) { const t = Math.min(1, b / .6); q[0] = q[1] = 0; q[2] = t * t * (3 - 2 * t); }

            const lowerRate=(amount,turn,shut)=>{
                const s=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
                const range=s((.615*turn-11.5)/6);

                const steep=s((amount-.60)/.20);
                const release=.64-.477*steep;
                const open=1-s(shut/release);

                const hold=1-s((amount-.78)/.22);

                const seat=.017*steep*s((shut-.06)/.12)*(1-s((shut-.26)/.21));
                return 1+range*hold*(seat-.22*open*(1-.36*amount));
            };
            for (const [c, x0] of Object.entries(w)) {
                const x = Math.min(1, Math.max(0, x0));
                for (const k of controls[c]) {
                    const a = acc[k[0]];
                    if (!a) continue;

                    let share=x;

                    const down=c.startsWith('eyeLookDown') && k[0].startsWith('lid_');
                    const side=k[0].endsWith('_L')?'L':'R';
                    const close=side==='L'?contactL:contactR;
                    const top=k[0].startsWith('lid_upper');
                    if(down) {
                        if(k[1]==='rot')share*=top ? .780 : .615*lowerRate(x,k[3],close);
                        if(top && k[1]==='rot')a.r.x+=(vrm.scene.userData.downClosure?.[side]||0)*x*close;
                    }
                    if (k[0].startsWith('lid_') && !c.startsWith('eyeBlink') && !c.startsWith('eyeLook')) {
                        share*=1-(k[0].endsWith('_L')?contactL:contactR);
                    }
                    const lift=top && c.startsWith('eyeWide') ? spare[side==='L'?0:1] : 1;
                    share*=lift;

                    if (k[1] === 'rot') {
                        a.r.addScaledVector(tmp.fromArray(k[2]), (k[3] * share * Math.PI) / 180);
                        if (k[0].startsWith('lid_') && !c.startsWith('eyeBlink')) lining[side][top ? 0 : 1] += (k[2][0] * k[3] * share * Math.PI) / 180;
                    }
                    else a.t.addScaledVector(tmp.fromArray(k[2]), x * lift * (down && !top ? 1-.8*close : 1) * .001);
                }
            }

            const smile=liftNow;
            if(Number.isFinite(smile) && smile>0 && w.mouthUpperUp>0) {
                const f=Math.min(1,smile)*Math.min(1,w.mouthUpperUp);
                const q=Math.max(0,Math.min(1,((w.jawOpen||0)-.08)/.16));
                const arch=q*q*(3-2*q);
                const part=Math.max(0,Math.min(1,(w.mouthUpperUp-.58)/.31));
                const rim=part*part*(3-2*part);
                const flank=((.00165+.00151*arch)*rim-.00078)*f;
                acc.lip_upper_C.t.y+=(.00183+(.00030-.00023*arch)*rim)*f;
                acc.lip_upper_L.t.y-=flank;
                acc.lip_upper_R.t.y-=flank;

                const paired=Math.min(w.mouthStretchLeft||0,w.mouthStretchRight||0);
                if(paired>0) {
                    const reach=Math.min(1,paired/.22);
                    const lift=reach*reach*(3-2*reach)*f*rim*(1-arch);
                    acc.lip_upper_C.t.y+=.00114*lift;
                    acc.lip_upper_L.t.y+=.00095*lift;
                    acc.lip_upper_R.t.y+=.00095*lift;
                }
            }

            if (w.tongueOut > 0 && w.tongueOut < 1 && acc.tongue_02 && acc.tongue_03) { const k = 4 * w.tongueOut * (1 - w.tongueOut); acc.tongue_02.t.y += 0.0055 * k; acc.tongue_03.t.y += 0.0035 * k; }

            if (talk) talk.touch(acc);

            for(const side of ['L','R']){
                const key=side==='L'?'Left':'Right';
                const delta=vrm.scene.userData.levelClearance?.[key];
                if(!delta)continue;
                const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
                const b=side==='L'?contactL:contactR;
                const share=smooth((b-.35)/.65)*(1-smooth((w['eyeLookDown'+key]||0)/.39))*
                    (1-smooth((w['eyeLookUp'+key]||0)/.5));
                const t=acc['lid_upper_'+side].t;
                t.y+=share*delta[0];t.z+=share*delta[1];
            }
            for (const [nm, j] of Object.entries(J)) {
                const a = acc[nm];
                const ang = a.r.length();
                if (ang > 1e-9) q.setFromAxisAngle(tmp.copy(a.r).divideScalar(ang), ang);
                else q.identity();
                j.o.quaternion.copy(j.q0).multiply(q);
                j.o.position.copy(j.p0).add(a.t);
            }

            if (J.jaw && (acc.jaw.t.lengthSq() > 0 || jawOff)) {
                const raw = vrm.humanoid.getRawBoneNode('jaw'), rest = vrm.humanoid._rawHumanBones?.restPose?.jaw?.position;
                if (raw && rest) { raw.position.set(rest[0] + acc.jaw.t.x, rest[1] + acc.jaw.t.y, rest[2] + acc.jaw.t.z); jawOff = acc.jaw.t.lengthSq() > 0; }
            }

            if (!corr) findCorr();

            const happyWeight=combos.happy ? em.getValue('happy')||0 : 0;
            const padRise=(q,fromPreset)=>{
                const share=happyWeight*(fromPreset||0);
                const free=share>0 ? Math.max(0,1-share/Math.max(.00001,q)) : 1;
                const lift=Number.isFinite(smile)?Math.max(0,Math.min(1,smile)):0;
                const u=Math.max(0,Math.min(1,(q-.05)/.07));
                const crest=Math.max(0,Math.min(1,((w.jawOpen||0)-.045)/.2));
                const raw=q*1.45+free*free*lift*u*u*(3-2*u)*(.446+.163*crest);
                const limit=Math.min(1,raw);

                if(raw<=.8 || !lift || !share)return limit;
                const d=raw-.8, soft=.8+.2*d/(.2+d);
                const a=Math.min(1,share/.36)*lift;
                return limit+(soft-limit)*a*a*(3-2*a);
            };

            const front=Math.max(0,Math.min(1,((w.mouthUpperUp||0)-.63)/.35));
            const spread=front*front*(3-2*front);

            const archPart=Math.max(0,Math.min(1,((w.jawOpen||0)-.08)/.16));
            const holdGain=1-.76*archPart*archPart*(3-2*archPart);
            const releaseLift=w.mouthUpperUp||0;
            const lower562=w.mouthLowerDown||0;
            const gate562=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
            const cheekL=padRise(w.cheekSquintLeft||0,combos.happy?.cheekSquintLeft);
            const cheekR=padRise(w.cheekSquintRight||0,combos.happy?.cheekSquintRight);
            for (const o of smileMeshes) {
                const faceDict=o.morphTargetDictionary;
                if(faceDict.cheekRiseLeft!=null){
                    o.morphTargetInfluences[faceDict.cheekRiseLeft]=cheekL;
                    o.morphTargetInfluences[faceDict.cheekRiseRight]=cheekR;
                    if(faceDict.lipRelease!=null){
                        const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
                        const opening=smooth((releaseLift-.055)/.15);
                        const corner=Number.isFinite(smile)?smooth((smile-.05)/.30):0;
                        o.morphTargetInfluences[faceDict.lipRelease]=opening*corner;
                    }
                }
                const w=liftNow;
                const alpha=Number.isFinite(w)?Math.min(1,Math.max(0,w)):0;
                const t=Math.max(-.08,Math.min(.08,acc.jaw?.r.x||0));
                const dict=o.morphTargetDictionary, weights=o.morphTargetInfluences;
                const wide=alpha*spread,base=alpha-wide;
                weights[dict.smileLift]=base;
                weights[dict.smileJaw]=base*t;
                weights[dict.smileJaw2]=base*t*t;
                weights[dict.smileLiftWide]=wide;
                weights[dict.smileJawWide]=wide*t;
                weights[dict.smileJaw2Wide]=wide*t*t;
                if(dict.smileArch!=null) weights[dict.smileArch]=wide*holdGain;
                if(dict.lowerShelfDepth!=null) {
                    const d=gate562(.33,.76,releaseLift)*gate562(.10,.28,lower562)*gate562(.10,.40,alpha);
                    weights[dict.lowerShelfDepth]=d;
                    weights[dict.lowerShelfArc]=4*d*(1-d);
                }
            }
            for (const [nm, o, x, keepFold, pocket, useBlinkContact] of corr) {
                let v = Math.min(1, Math.max(0, w[nm] || 0)), vm = v; if (held && nm.startsWith('mouthSmile')) vm = v *= 1 - held;
                if (o && nm === 'jawOpen') vm = v = cheekPull(v, 0.5 * ((w.mouthSmileLeft || 0) + (w.mouthSmileRight || 0)));

                const e = EYES[nm], a = e ? acc[e.upper] : null;
                if(keepFold){

                    const down=Math.min(1,Math.max(0,w[e?.down]||0));
                    const t=Math.min(1,Math.max(0,(down-.16)/.47));

                    const blink=nm==='eyeBlinkLeft'?contactL:contactR;
                    const close=Math.min(1,Math.max(0,(blink-.13)/.87));
                    if(pocket) pocket.value=close*close*(3-2*close);
                    keepFold.value=t*t*(3-2*t)*(1-close*close*(3-2*close));
                }
                if (a && e.bU[3] > 1e-6) {

                    const deg = a.r.x * 180 / Math.PI, s = Math.min(1, Math.max(0, (deg - LID_EASE[0]) / (LID_EASE[1] - LID_EASE[0])));
                    const t = deg / e.bU[3] * s * s * (3 - 2 * s);

                    const free=1-(nm==='eyeBlinkLeft'?contactL:contactR);
                    const t2=Math.max(0,Math.min(1,((w[e.down]||0)-.16)/.47));
                    v = Math.min(1, Math.max(v, t, free*t2*t2*(3-2*t2)));
                    vm = Math.min(1.85, Math.max(vm, t));
                }
                if (o) {
                    o.morphTargetInfluences[x]=vm;
                    if (e && o.morphTargetDictionary.arcLeft!=null) {
                        const left=nm==='eyeBlinkLeft';
                        const j=o.morphTargetDictionary[left?'arcLeft':'arcRight'];
                        o.morphTargetInfluences[j]=left?arcL:arcR;
                        const m=o.morphTargetDictionary[left?'medialLeft':'medialRight'];
                        if(m!=null) {

                            const b=left?contactL:contactR;

                            const follow=Math.min(1,Math.max(0,w[e.down]||0));
                            const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};

                            const shallow=1-smooth((.615*e.dL[3]-11)/6);
                            const shut=smooth((b-.35)/.65);
                            const arc=1-follow*((.68-.44*shut)*(1-shallow)-.22*shallow*shut);

                            const near=smooth(follow/.31)*(1-smooth((follow-.37)/.407));

                            const raised=Math.max(0,w[left?'eyeLookUpLeft':'eyeLookUpRight']||0);
                            const level=1-smooth(Math.max(raised,follow)/.23);
                            const early=left?arcL:arcR;
                            const late=smooth((b-.20)/.72);

                            const release=1-smooth((b-.465)/.315);
                            const contour=early+level*release*(late-early);
                            o.morphTargetInfluences[j]=contour*(arc+.38*near*shut);
                            const nasal=.19*(1-shallow)*(1-smooth((b-.4)/.53));

                            const cheek=smooth((w[left?'cheekSquintLeft':'cheekSquintRight']||0)/.11);
                            const lift=.41*cheek*smooth((b-.12)/.32)*(1-smooth((b-.45)/.47));
                            o.morphTargetInfluences[m]=b*(.91+.39*b)+(.44*(1-b)+nasal*b+lift)*follow;
                            const roll=o.morphTargetDictionary[left?'rollLeft':'rollRight'];
                            if(roll!=null)o.morphTargetInfluences[roll]=follow*(1-.165*b*shallow)*lowerRate(follow,e.dL[3],b);
                            const support=o.morphTargetDictionary[left?'supportLeft':'supportRight'];
                            if(support!=null)o.morphTargetInfluences[support]=follow*b;
                            const key=left?'Left':'Right',dict=o.morphTargetDictionary;
                            const gap=dict['lining'+key];

                            if(dict['tuck'+key]!=null) {
                                const angle=Math.max(0,(a?.r.x||0)*180/Math.PI);

                                const released=Math.max(0,angle/Math.max(.01,e.bU[3])-vm);
                                o.morphTargetInfluences[dict['lidFacing'+key]]=released*smooth(angle/8);

                                o.morphTargetInfluences[dict['unfold'+key]]=smooth(follow/.89)*(1-smooth(b/.70));

                                const corner=dict['cornerGlide'+key];
                                if(corner!=null)o.morphTargetInfluences[corner]=smooth(follow/.89)*(1-smooth(b/.25));
                                const innerSlide=dict['innerSlide'+key];
                                if(innerSlide!=null)o.morphTargetInfluences[innerSlide]=
                                    b*(1+follow*(1-b));

                                const level=vrm.scene.userData.temporalRest?.[key]??0;
                                o.morphTargetInfluences[dict['temporal'+key]]=
                                    .76*follow+smooth(b/.80)*(level*(1-follow)+1.24*follow);
                                o.morphTargetInfluences[dict['tuck'+key]]=1-smooth(angle/25);

                                const reserve=dict['foldReserve'+key];
                                if(reserve!=null)o.morphTargetInfluences[reserve]=
                                    (1-smooth(angle/25))*(1-smooth((w['eyeLookUp'+key]||0)/.16));
                                o.morphTargetInfluences[dict['drape'+key]]=Math.min(1.5,angle/30)*smooth(angle/6);
                            }
                            if(gap!=null){

                                const up=w['eyeLookUp'+key]||0;
                                o.morphTargetInfluences[gap]=shut*(1-smooth(follow/.39))*(1-smooth(up/.5));

                                o.morphTargetInfluences[dict['innerFold'+key]]=
                                    smooth((b-.07)/.85)*(1-smooth(follow/(35/45)))*(1-smooth(up/.5));
                                const correction=vrm.scene.userData.levelClearance?.[key]?.[2]||0;
                                o.morphTargetInfluences[dict['temporal'+key]]+=correction*o.morphTargetInfluences[gap];

                                o.morphTargetInfluences[dict['edgeSeal'+key]]=smooth((b-.12)/.86);
                                const returnKey=dict['cornerClose'+key];
                                if(returnKey!=null){

                                    const short=vrm.scene.userData.shortReturn?.[key]??0;
                                    const remaining=1-.32*short*smooth((follow-26/45)/(14/45));
                                    o.morphTargetInfluences[returnKey]=smooth((b-.58)/.40)*remaining;

                                    const travel=vrm.scene.userData.medialTravel?.[key];
                                    if(lashes?.medial && travel){
                                        const active=lashes.medialMale?smooth(travel.outer/1.85):smooth(travel.mid/1.95);
                                        lashes.medial.value[left?'x':'y']=active*o.morphTargetInfluences[returnKey];
                                    }
                                }
                            }
                            const t=Math.max(0,Math.min(1,(b-.57)/.40));
                            const seal=o.morphTargetDictionary[left?'sealLeft':'sealRight'];
                            o.morphTargetInfluences[seal]=t*t*(3-2*t)*(1-.25*follow);
                        }
                    }
                }

                else if (useBlinkContact) x.value = nm==='eyeBlinkLeft' ? contactL : contactR;
                else x.value = v;
            }
            if(lashes?.follow){
                for(let i=1;i<lashes.follow.length;i++){
                    lashes.followPrev[i].copy(lashes.follow[i]);
                    lashes.follow[i].set(0,0,0,0);
                }
                lashes.seat?.(acc,contactL,contactR);
            }
            last = w;
            return w;
        },
        lastControls: () => last,
    };
}

function bindGlance(vrm) {
    const ap = vrm.lookAt?.applier, base = ap && !Object.prototype.hasOwnProperty.call(ap, 'applyYawPitch') ? ap : Object.getPrototypeOf(ap), run = base.applyYawPitch, state = vrm.scene.userData;
    const own = function (yaw, pitch) { const g = state.glance; return run.call(this, yaw + (g ? g[0] : 0), pitch + (g ? g[1] : 0)); };
    if (base === ap) ap.applyYawPitch = own; else Object.defineProperty(base, 'applyYawPitch', { value: own, configurable: true, writable: true });
    return true;
}
function pointOfRegard168(vrm, gaze) {
    const {Vector3,Quaternion,Euler,MathUtils}=globalThis.THREE;
    const hum=vrm.humanoid, state=vrm.scene.userData, la=vrm.lookAt;
    const head=hum.getRawBoneNode('head'), nh=hum.getNormalizedBoneNode('head');
    const eyes=['leftEye','rightEye'].map(name=>[hum.getRawBoneNode(name),hum.getNormalizedBoneNode(name)]);
    const apply=la?.applier;
    if (!gaze || !apply?.rangeMapHorizontalInner || !nh || !head ||
        !eyes.every(([raw,n])=>raw && n && raw.parent===head && Math.abs(raw.quaternion.w)>.99999)) return ()=>null;
    const q=new Quaternion(), t=new Vector3(), ray=new Vector3(), e=new Euler(0,0,0,'YXZ');

    const p=new Quaternion(), s=new Quaternion(), se=new Euler(), under=hum.getNormalizedBoneNode('upperChest')||hum.getNormalizedBoneNode('chest');
    const spoken=()=>{ const h=state.headTurn; if(h&&under) q.premultiply(under.getWorldQuaternion(p).invert()).premultiply(s.setFromEuler(se.set(h[0],h[1],h[2]))).premultiply(p.invert()); };
    let solve=null;
    const limits = [[apply.rangeMapHorizontalInner,apply.rangeMapHorizontalOuter],
                    [apply.rangeMapHorizontalOuter,apply.rangeMapHorizontalInner],
                    [apply.rangeMapVerticalDown,apply.rangeMapVerticalUp]];
    const map=(angle,[minus,plus])=>angle<0 ? -minus.map(-angle) : plus.map(angle);
    const D=MathUtils.DEG2RAD;

    const driver=Object.create(apply);
    driver.applyYawPitch=(yaw,pitch)=>{
        if (!solve || la.autoUpdate && la.target) return apply.applyYawPitch(yaw,pitch);
        eyes.forEach(([raw,n],i)=>{
            const [x,y]=solve[i];
            e.set(y*D,x*D,0,'YXZ');
            n.quaternion.setFromEuler(e);
            raw.quaternion.copy(n.quaternion);
        });
    };
    return (yaw,pitch)=>{
        solve=null;
        const f=state.focusPoint;
        if (!f && la.applier!==driver) return null;
        state.focusAngles=null;
        if (!(Number.isFinite(f?.weight) && f.weight>0) || la.autoUpdate && la.target ||
            !Array.isArray(f.offset) || f.offset.length!==3 || !f.offset.every(Number.isFinite)) {
            if (la.applier===driver) {la.applier=apply; la.yaw=yaw;}
            return null;
        }
        nh.getWorldQuaternion(q); spoken(); q.invert();
        t.fromArray(f.offset).applyQuaternion(q);
        if (eyes.some(([raw])=>t.z<=raw.position.z)) {
            if (la.applier===driver) {la.applier=apply; la.yaw=yaw;}
            return null;
        }
        const mix=(a,b)=>a+(b-a)*Math.min(1,f.weight);
        solve=eyes.map(([raw],i)=>{
            ray.copy(t).sub(raw.position);
            const az=Math.atan2(ray.x,ray.z)/D;
            const el=Math.atan2(-ray.y,Math.hypot(ray.x,ray.z))/D;
            const g=state.glance;
            return [map(mix(yaw,az)+(g ? g[0] : 0),limits[i]),map(mix(pitch,el)+(g ? g[1] : 0),limits[2])];
        });
        state.focusAngles=solve;
        la.applier=driver;
        la.yaw=yaw;
        return solve;
    };
}
