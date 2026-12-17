import { sampleSmile696 } from './smile696.js';

function ease(x, a, b) {
    const t = Math.min(1,Math.max(0,(x-a)/(b-a)));
    return t*t*(3-2*t);
}

export function sampleSmile780(seconds) {
    const p=sampleSmile696(seconds);
    const f=Math.max(0,Math.min(89,seconds*30));
    const beat=(a,b,c,d)=>ease(f,a,b)*(1-ease(f,c,d));

    const greeting=beat(9,25,29,47);
    const turn=beat(20,39,43,57);
    const listen=beat(65,74,77,89);
    const rise=.128*greeting+.238*turn+.102*listen;
    const e=p.expr;
    e.browInnerUp+=rise;
    e.browOuterUpLeft+=.045*greeting+.042*turn+.013*listen;
    e.browOuterUpRight+=.035*greeting+.030*turn+.018*listen;

    e.eyeSquintLeft*=1-.35*greeting-.59*turn;
    e.eyeSquintRight*=1-.31*greeting-.54*turn;

    p.head.pitch-=6.85*turn+.9*greeting;
    p.head.tilt-=.72*greeting+1.85*turn;
    return p;
}
