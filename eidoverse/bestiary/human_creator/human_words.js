const RULES = {
    A: "[A]_=AX|_[ARE]_=AA R|_[AR]O=AX R|[AR]#=EH R|^[AS]#=EY S|[A]WA=AX|[AW]=AO|_:[ANY]=EH N IY|[A]^+#=EY|#:[ALLY]=AX L IY|_[AL]#=AX L|[AGAIN]=AX G EH N|#:[AG]E=IH JH|[A]^+:#=AE|_:[A]^+_=EY|[A]^%=EY|_[ARR]=AX R|[ARR]=AE R|_:[AR]_=AA R|[AR]_=ER|[AR]=AA R|[AIR]=EH R|[AI]=EY|[AY]=EY|[AU]=AO|#:[AL]_=AX L|#:[ALS]_=AX L Z|[ALK]=AO K|[AL]^=AO L|_:[ABLE]=EY B AX L|[ABLE]=AX B AX L|[ANG]+=EY N JH|[A]=AE",
    B: "_[BE]^#=B IH|[BEING]=B IY IH NG|_[BOTH]_=B OW TH|_[BUS]#=B IH Z|[BUIL]=B IH L|[B]=B",
    C: "_[CH]^=K|^E[CH]=K|[CH]=CH|_S[CI]#=S AY|[CI]A=SH|[CI]O=SH|[CI]EN=SH|[C]+=S|[CK]=K|[COM]%=K AH M|[C]=K",
    D: "#:[DED]_=D IH D|.E[D]_=D|#:^E[D]_=T|_[DE]^#=D IH|_[DO]_=D UW|_[DOES]=D AH Z|_[DOING]=D UW IH NG|_[DOW]=D AW|[DU]A=JH UW|[D]=D",
    E: "#:[E]_=|'^:[E]_=|_:[E]_=IY|#[ED]_=D|#:[E]D_=|[EV]ER=EH V|[E]^%=IY|[ERI]#=IY R IY|[ERI]=EH R IH|#:[ER]#=ER|[ER]#=EH R|[ER]=ER|_[EVEN]=IY V EH N|#:[E]W=|@[EW]=UW|[EW]=Y UW|[E]O=IY|#:&[ES]_=IH Z|#:[E]S_=|#:[ELY]_=L IY|#:[EMENT]=M EH N T|[EFUL]=F UH L|[EE]=IY|[EARN]=ER N|_[EAR]^=ER|[EAD]=EH D|#:[EA]_=IY AX|[EA]SU=EH|[EA]=IY|[EIGH]=EY|[EI]=IY|_[EYE]=AY|[EY]=IY|[EU]=Y UW|[E]=EH",
    F: "[FUL]=F UH L|[F]=F",
    G: "[GIV]=G IH V|_[G]I^=G|[GE]T=G EH|SU[GGES]=G JH EH S|[GG]=G|_B#[G]=G|[G]+=JH|[GREAT]=G R EY T|#[GH]=|[G]=G",
    H: "_[HAV]=HH AE V|_[HERE]=HH IY R|_[HOUR]=AW ER|[HOW]=HH AW|[H]#=HH|[H]=",
    I: "_[IN]=IH N|_[I]_=AY|[IN]D=AY N|[IER]=IY ER|#:R[IED]=IY D|[IED]_=AY D|[IEN]=IY EH N|[IE]T=AY EH|_:[I]%=AY|[I]%=IY|[IE]=IY|[I]^+:#=IH|[IR]#=AY R|[IZ]%=AY Z|[IS]%=AY Z|[I]D%=AY|+^[I]^+=IH|[I]T%=AY|#:^[I]^+=IH|[I]^+=AY|[IR]=ER|[IGH]=AY|[ILD]=AY L D|[IGN]_=AY N|[IGN]^=AY N|[IGN]%=AY N|[IQUE]=IY K|[I]=IH",
    J: "[J]=JH",
    K: "_[K]N=|[K]=K",
    L: "[LO]C#=L OW|L[L]=|#:^[L]%=AX L|[LEAD]=L IY D|[L]=L",
    M: "[MOV]=M UW V|[M]=M",
    N: "E[NG]+=N JH|[NG]R=NG G|[NG]#=NG G|[NGL]%=NG G AX L|[NG]=NG|[NK]=NG K|_[NOW]_=N AW|[N]=N",
    O: "[OF]_=AX V|[OROUGH]=ER OW|#:[OR]_=ER|#:[ORS]_=ER Z|[OR]=AO R|_[ONE]=W AH N|[OW]=OW|_[OVER]=OW V ER|[OV]=AH V|[O]^%=OW|[O]^EN=OW|[O]^I#=OW|[OL]D=OW L|[OUGHT]=AO T|[OUGH]=AH F|_[OU]=AW|H[OU]S#=AW|[OUS]=AX S|[OUR]=AO R|[OULD]=UH D|^[OU]^L=AH|[OUP]=UW P|[OU]=AW|[OY]=OY|[OING]=OW IH NG|[OI]=OY|[OOR]=AO R|[OOK]=UH K|[OOD]=UH D|[OO]=UW|[O]E=OW|[O]_=OW|[OA]=OW|_[ONLY]=OW N L IY|_[ONCE]=W AH N S|[ON'T]=OW N T|C[O]N=AA|[O]NG=AO|_:^[O]N=AH|I[ON]=AX N|#:[ON]_=AX N|#^[ON]=AX N|[O]ST_=OW|[OF]^=AO F|[OTHER]=AH DH ER|[OSS]_=AO S|#:^[OM]=AH M|[O]=AA",
    P: "[PH]=F|[PEOP]=P IY P|[POW]=P AW|[PUT]_=P UH T|[P]=P",
    Q: "[QUAR]=K W AO R|[QU]=K W|[Q]=K",
    R: "_[RE]^#=R IY|[R]=R",
    S: "[SH]=SH|#[SION]=ZH AX N|[SOME]=S AH M|#[SUR]#=ZH ER|[SUR]#=SH ER|#[SU]#=ZH UW|#[SSU]#=SH UW|#[SED]_=Z D|#[S]#=Z|[SAID]=S EH D|^[SION]=SH AX N|[S]S=|.[S]_=Z|#:.E[S]_=Z|#:^##[S]_=Z|#:^#[S]_=S|U[S]_=S|_:#[S]_=Z|_[SCH]=S K|[S]C+=|#[SM]=Z M|#[SN]'=Z AX N|[S]=S",
    T: "_[THE]_=DH AX|[TO]_=T UW|[THAT]_=DH AE T|_[THIS]_=DH IH S|_[THEY]=DH EY|_[THERE]=DH EH R|[THER]=DH ER|[THEIR]=DH EH R|_[THAN]_=DH AE N|_[THEM]_=DH EH M|[THESE]_=DH IY Z|_[THEN]=DH EH N|[THROUGH]=TH R UW|[THOSE]=DH OW Z|[THOUGH]_=DH OW|_[THUS]=DH AH S|[TH]=TH|#:[TED]_=T IH D|S[TI]#N=CH|[TI]O=SH|[TI]A=SH|[TIEN]=SH AX N|[TUR]#=CH ER|[TU]A=CH UW|_[TWO]=T UW|[T]=T",
    U: "_[UN]I=Y UW N|_[UN]=AH N|_[UPON]=AX P AO N|@[UR]#=UH R|[UR]#=Y UH R|[UR]=ER|[U]^_=AH|[U]^^=AH|[UY]=AY|_G[U]#=|G[U]%=|G[U]#=W|#N[U]=Y UW|@[U]=UW|[U]=Y UW",
    V: "[VIEW]=V Y UW|[V]=V",
    W: "_[WERE]=W ER|[WA]S=W AA|[WA]T=W AA|[WHERE]=W EH R|[WHAT]=W AA T|[WHOL]=HH OW L|[WHO]=HH UW|[WH]=W|[WAR]=W AO R|[WOR]^=W ER|[WR]=R|[W]=W",
    X: "[X]=K S",
    Y: "[YOUNG]=Y AH NG|_[YOU]=Y UW|_[YES]=Y EH S|_[Y]=Y|#:^[Y]_=IY|#:^[Y]I=IY|_:[Y]_=AY|_:[Y]#=AY|_:[Y]^+:#=IH|_:[Y]^#=AY|[Y]=IH",
    Z: "[Z]=Z",
};
const V_ = 'AEIOUY', isV = (c) => c !== undefined && c !== '' && V_.includes(c), isC = (c) => /[A-Z]/.test(c || '') && !isV(c);
let book = null;
const open = () => { book = {}; for (const [k, s] of Object.entries(RULES)) book[k] = s.split('|').map((r) => { const m = /^([^[]*)\[([^\]]+)\]([^=]*)=(.*)$/.exec(r); return [m[1], m[2], m[3], m[4] ? m[4].split(' ') : []]; }); };

function after(p, t, i) {
    for (const q of p) {
        const c = t[i];
        if (q === '_') { if (c !== '_') return false; i++; } else if (q === '#') { if (!isV(c)) return false; while (isV(t[i])) i++; } else if (q === ':') { while (isC(t[i])) i++; } else if (q === '^') { if (!isC(c)) return false; i++; } else if (q === '.') { if (!'BDVGJLMNRWZ'.includes(c)) return false; i++; }
        else if (q === '+') { if (!'EIY'.includes(c)) return false; i++; } else if (q === '%') { const m = /^(ER|ES|ED|ELY|ING|E)/.exec(t.slice(i)); if (!m) return false; i += m[1].length; } else { if (c !== q) return false; i++; }
    }
    return true;
}
function before(p, t, i) {
    for (let k = p.length - 1; k >= 0; k--) {
        const q = p[k], c = t[i];
        if (q === '_') { if (c !== '_') return false; i--; } else if (q === '#') { if (!isV(c)) return false; while (isV(t[i])) i--; } else if (q === ':') { while (isC(t[i])) i--; } else if (q === '^') { if (!isC(c)) return false; i--; } else if (q === '.') { if (!'BDVGJLMNRWZ'.includes(c)) return false; i--; }
        else if (q === '+') { if (!'EIY'.includes(c)) return false; i--; } else if (q === '&') { if (c === 'H' && 'CS'.includes(t[i - 1])) i -= 2; else if ('SCGZXJ'.includes(c)) i--; else return false; } else if (q === '@') { if (c === 'H' && 'TCS'.includes(t[i - 1])) i -= 2; else if ('TSRDLZNJ'.includes(c)) i--; else return false; } else { if (c !== q) return false; i--; }
    }
    return true;
}

export function byRule(word) {
    if (!book) open(); const t = `_${word}_`, out = [];
    for (let i = 1; i < t.length - 1;) { const r = (book[t[i]] || []).find(([l, m, a]) => t.startsWith(m, i) && before(l, t, i - 1) && after(a, t, i + m.length)); if (!r) { i++; continue; } for (const s of r[3]) if (s !== out.at(-1) || /^[AEIOU]/.test(s)) out.push(s); i += r[1].length; }
    return out;
}

const WORDS = {};
export const addWords = (list) => { for (const e of list.split('|')) { const [w, s] = e.trim().split('='); if (s) WORDS[w.trim().toUpperCase()] = s.trim().split(/\s+/); } };
addWords(`the=DH AX|a=AX|an=AE N|to=T UW|two=T UW1|of=AH V|and=AE N D|i=AY|or=AO R|for=F AO R|are=AA R|was=W AH Z|were=W ER|you=Y UW|your=Y AO R|have=HH AE V|has=HH AE Z|do=D UW|does=D AH Z|been=B IH N|one=W AH1 N|once=W AH1 N S|as=AE Z|is=IH Z|i'm=AY M|you're=Y AO R|can't=K AE1 N T|won't=W OW1 N T|don't=D OW1 N T|aren't=AA1 R N T|says=S EH1 Z|said=S EH1 D|done=D AH1 N|gone=G AO1 N|none=N AH1 N`);
addWords(`again=AX G EH1 N|against=AX G EH1 N S T|about=AX B AW1 T|above=AX B AH1 V|across=AX K R AO1 S|allow=AX L AW1|among=AX M AH1 NG|another=AX N AH1 DH ER|because=B IH K AO1 Z|between=B IH T W IY1 N|believe=B IH L IY1 V|together=T AX G EH1 DH ER|altogether=AO L T AX G EH1 DH ER|today=T AX D EY1|tomorrow=T AX M AA1 R OW|tonight=T AX N AY1 T|goodbye=G UH D B AY1|hello=HH EH L OW1|hi=HH AY1|okay=OW K EY1|ok=OW K EY1|oh=OW1|maybe=M EY1 B IY|very=V EH1 R IY|many=M EH1 N IY|any=EH1 N IY|every=EH1 V R IY|often=AO1 F AX N|sometimes=S AH1 M T AY M Z|enough=IH N AH1 F|sure=SH UH1 R`);
addWords(`woman=W UH1 M AX N|women=W IH1 M IH N|children=CH IH1 L D R AX N|people=P IY1 P AX L|human=HH Y UW1 M AX N|father=F AA1 DH ER|friend=F R EH1 N D|company=K AH1 M P AX N IY|someone=S AH1 M W AH N|anyone=EH1 N IY W AH N|everyone=EH1 V R IY W AH N|nobody=N OW1 B AH D IY|nothing=N AH1 TH IH NG|thing=TH IH1 NG|yourself=Y AO R S EH1 L F|cousin=K AH1 Z AX N|soldier=S OW1 L JH ER`);
addWords(`water=W AO1 T ER|river=R IH1 V ER|ocean=OW1 SH AX N|island=AY1 L AX N D|desert=D EH1 Z ER T|planet=P L AE1 N AX T|weather=W EH1 DH ER|whether=W EH1 DH ER|wind=W IH1 N D|flower=F L AW1 ER|nature=N EY1 CH ER|animal=AE1 N AX M AX L|bear=B EH1 R|cow=K AW1|lion=L AY1 AX N|mouse=M AW1 S|tiger=T AY1 G ER|monkey=M AH1 NG K IY|wolf=W UH1 L F|iron=AY1 ER N|heaven=HH EH1 V AX N|autumn=AO1 T AX M|april=EY1 P R AX L|september=S EH P T EH1 M B ER|november=N OW V EH1 M B ER|december=D IH S EH1 M B ER|february=F EH1 B Y UW EH R IY|tuesday=T UW1 Z D EY|wednesday=W EH1 N Z D EY|friday=F R AY1 D EY|evening=IY1 V N IH NG`);
addWords(`heart=HH AA1 R T|blood=B L AH1 D|flood=F L AH1 D|tongue=T AH1 NG|stomach=S T AH1 M AX K|muscle=M AH1 S AX L|half=HH AE1 F|calf=K AE1 F|calm=K AA1 M|palm=P AA1 M|laugh=L AE1 F|cough=K AO1 F|ache=EY1 K|breath=B R EH1 TH|breathe=B R IY1 DH|death=D EH1 TH|health=HH EH1 L TH|healthy=HH EH1 L TH IY|heavy=HH EH1 V IY|busy=B IH1 Z IY|pretty=P R IH1 T IY|beauty=B Y UW1 T IY|beautiful=B Y UW1 T AX F AX L|brown=B R AW1 N|orange=AO1 R IH N JH|colour=K AH1 L ER|color=K AH1 L ER|wool=W UH1 L|full=F UH1 L|pull=P UH1 L|push=P UH1 SH|bull=B UH1 L|foot=F UH1 T`);
addWords(`breakfast=B R EH1 K F AX S T|sugar=SH UH1 G ER|chocolate=CH AO1 K L AX T|potato=P AX T EY1 T OW|tomato=T AX M EY1 T OW|banana=B AX N AE1 N AX|vegetable=V EH1 JH T AX B AX L|salmon=S AE1 M AX N|juice=JH UW1 S|fruit=F R UW1 T|soup=S UW1 P|honey=HH AH1 N IY|oven=AH1 V AX N|window=W IH1 N D OW|castle=K AE1 S AX L|money=M AH1 N IY|business=B IH1 Z N AX S|office=AO1 F AX S|city=S IH1 T IY|country=K AH1 N T R IY|government=G AH1 V ER M AX N T|school=S K UW1 L|library=L AY1 B R EH R IY|machine=M AX SH IY1 N|computer=K AX M P Y UW1 T ER|television=T EH1 L AX V IH ZH AX N|telephone=T EH1 L AX F OW N|program=P R OW1 G R AE M|language=L AE1 NG G W AX JH|english=IH1 NG G L IH SH`);
addWords(`idea=AY D IY1 AX|answer=AE1 N S ER|example=IH G Z AE1 M P AX L|exactly=IH G Z AE1 K T L IY|history=HH IH1 S T ER IY|science=S AY1 AX N S|education=EH JH AX K EY1 SH AX N|occasion=AX K EY1 ZH AX N|truth=T R UW1 TH|courage=K ER1 IH JH|universe=Y UW1 N AX V ER S|minute=M IH1 N AX T|second=S EH1 K AX N D|seven=S EH1 V AX N|eleven=IH L EH1 V AX N|hundred=HH AH1 N D R AX D|million=M IH1 L Y AX N|billion=B IH1 L Y AX N|month=M AH1 N TH|temperature=T EH1 M P R AX CH ER|comfortable=K AH1 M F T ER B AX L|favorite=F EY1 V R AX T|favourite=F EY1 V R AX T|interesting=IH1 N T R AX S T IH NG|terrible=T EH1 R AX B AX L|wonderful=W AH1 N D ER F AX L|usual=Y UW1 ZH UW AX L|casual=K AE1 ZH UW AX L|finally=F AY1 N AX L IY|quiet=K W AY1 AX T|foreign=F AO1 R AX N|poem=P OW1 AX M|character=K EH1 R AX K T ER|honest=AA1 N AX S T`);
addWords(`move=M UW1 V|lose=L UW1 Z|love=L AH1 V|live=L IH1 V|give=G IH1 V|come=K AH1 M|break=B R EY1 K|wear=W EH1 R|read=R IY1 D|create=K R IY EY1 T|listen=L IH1 S AX N|remember=R IH M EH1 M B ER|consider=K AX N S IH1 D ER|continue=K AX N T IH1 N Y UW|visit=V IH1 Z AX T|touch=T AH1 CH|heard=HH ER1 D|search=S ER1 CH|meant=M EH1 N T|build=B IH1 L D|guess=G EH1 S|climb=K L AY1 M|comb=K OW1 M|thumb=TH AH1 M|debt=D EH1 T|doubt=D AW1 T|receipt=R IH S IY1 T|sword=S AO1 R D|whistle=W IH1 S AX L|double=D AH1 B AX L|trouble=T R AH1 B AX L|couple=K AH1 P AX L|front=F R AH1 N T|glove=G L AH1 V|youth=Y UW1 TH|shoe=SH UW1|shoes=SH UW1 Z|whose=HH UW1 Z|cost=K AO1 S T|lost=L AO1 S T|height=HH AY1 T|muffin=M AH1 F AX N`);
addWords(`zero=Z IY1 R OW|nineteen=N AY N T IY1 N|nineteenth=N AY N T IY1 N TH|ninety=N AY1 N T IY|ninetieth=N AY1 N T IY AX TH|thousand=TH AW1 Z AX N D|thirteen=TH ER T IY1 N|fourteen=F AO R T IY1 N|fifteen=F IH F T IY1 N|sixteen=S IH K S T IY1 N|seventeen=S EH V AX N T IY1 N|seventy=S EH1 V AX N T IY|eighteen=EY T IY1 N|eighth=EY1 T TH|twelfth=T W EH1 L F TH|dollar=D AA1 L ER|percent=P ER S EH1 N T`);

addWords(`ah=AA1|ahh=AA1|aah=AA1|uh=AH1|uhh=AH1|um=AH1 M|umm=AH1 M|er=ER1|erm=ER1 M|hm=M|hmm=M|mm=M|mmm=M|huh=HH AH1|eh=EH1|wow=W AW1|ouch=AW1 CH|ow=AW1|ooh=UW1|oops=UW1 P S|shh=SH|psst=P S T|yeah=Y EH1 AX|yep=Y EH1 P|nope=N OW1 P|haha=HH AA HH AA1|aha=AA HH AA1|ugh=AH1 G`);

const WEAK = new Set('a an the and or but nor of to in on at for from with by as is are was were be been am have has had do does did will would can could shall should may might must i you he she it we they me him her us them my your his its our their this that there if than then so not'.split(' '));

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export function sayNumber(n) {
    n = Math.floor(Math.abs(n)); if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : ''); if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${sayNumber(n % 100)}` : ''}`;
    for (const [v, w] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= v) return `${sayNumber(Math.floor(n / v))} ${w}${n % v ? ` ${sayNumber(n % v)}` : ''}`; return String(n);
}
const year = (n) => { const a = Math.floor(n / 100), b = n % 100; return a % 10 === 0 && b < 10 ? sayNumber(n) : `${sayNumber(a)} ${b === 0 ? 'hundred' : b < 10 ? `oh ${ONES[b]}` : sayNumber(b)}`; };
const NTH = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }, nth = (n) => sayNumber(n).replace(/([a-z]+)$/, (w) => NTH[w] || (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));

const SHORT = { __proto__: null, 'mr.': 'mister', 'mrs.': 'missis', 'ms.': 'miz', 'dr.': 'doctor', 'st.': 'saint', 'vs.': 'versus', 'etc.': 'etcetera', 'e.g.': 'for example', 'i.e.': 'that is', '&': 'and', '+': 'plus', '=': 'equals', '@': 'at', '%': 'percent' };
const NAMES = { A: 'EY1', B: 'B IY1', C: 'S IY1', D: 'D IY1', E: 'IY1', F: 'EH1 F', G: 'JH IY1', H: 'EY1 CH', I: 'AY1', J: 'JH EY1', K: 'K EY1', L: 'EH1 L', M: 'EH1 M', N: 'EH1 N', O: 'OW1', P: 'P IY1', Q: 'K Y UW1', R: 'AA1 R', S: 'EH1 S', T: 'T IY1', U: 'Y UW1', V: 'V IY1', W: 'D AH1 B AX L Y UW', X: 'EH1 K S', Y: 'W AY1', Z: 'Z IY1' };
function plain(text) {

    text = ` ${text} `.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00df/g, 'ss').replace(/\u00e6/gi, 'ae').replace(/\u00f8/gi, 'o').replace(/\bwww\./gi, 'WWW dot ').replace(/\.(com|org|net|io|ai|dev|gov|edu)\b/gi, ' dot $1').replace(/\b(?:[A-Za-z]\.){2,}/g, (m) => (SHORT[m.toLowerCase()] ? m : `\u0002${m.replace(/\./g, '').toUpperCase()} `));
    return text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d"()[\]{}*_~#]/g, ' ').replace(/[\u2014\u2013]| - |--+/g, ' , ').replace(/\u2026|\.\.\.+/g, ' . ')
        .replace(/\$\s?([\d,]+)(?:\.(\d\d))?/g, (_, a, c) => `${a} dollars${c ? ` and ${+c} cents` : ''}`).replace(/\b(\d{1,3}(?:,\d{3})+)(\.\d+)?/g, (_, a, b) => (b ? a.replace(/,/g, '') + b : sayNumber(+a.replace(/,/g, '')))).replace(/(\d+)%/g, '$1 percent').replace(/\b(\d{1,2}):(\d\d)\b/g, (_, h, m) => `${h} ${m === '00' ? "o'clock" : +m < 10 ? `oh ${+m}` : +m}`)
        .replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (_, n) => nth(+n)).replace(/(\d+)\.(\d+)/g, (_, a, b) => `${sayNumber(+a)} point ${[...b].map((c) => ONES[+c]).join(' ')}`).replace(/\b(1[1-9]\d\d|20[1-9]\d)\b/g, (n) => year(+n)).replace(/\d+/g, (n) => ` ${sayNumber(+n)} `);
}

const strong = (s) => /^[AEIOU]/.test(s) && s !== 'AX';
function stressed(word, s) {
    const v = s.map((x, i) => (/^[AEIOU]/.test(x) ? i : -1)).filter((i) => i >= 0); if (!v.length || s.some((x) => /1$/.test(x))) return s; let k = 0;
    if (v.length > 1) { const end = /(TIONS?|SIONS?|CIANS?|ICS?|ICAL|ICALLY|ITY|ITIES|IAL|IALLY|IOUS|IOUSLY|UOUS|GRAPHY|LOGY)$/.exec(word); if (end) { const inEnd = { ITY: 2, ITIES: 2, ICAL: 2, ICALLY: 3, IALLY: 2, IOUSLY: 2, UOUS: 2, GRAPHY: 2, LOGY: 2 }[end[1]] ?? 1; k = Math.max(0, v.length - 1 - inEnd); } else if (v.length <= 3 && /^(A[^AEIOUY]|BE|DE|RE|EX|EN|EM|IM|IN[^GKN]|CON|COM|PRE|PRO|PER|DIS|SUR|TO|UN)[A-Z]/.test(word) && !/(ING|ER|LY)$/.test(word) && strong(s[v[1]])) k = 1; while (k < v.length - 1 && !strong(s[v[k]])) k++; }

    return s.map((x, i) => (i === v[k] ? `${x}1` : v.length > 1 && /^(AE|AA|AH|EH)$/.test(x) && s[i + 1] !== 'R' ? 'AX' : x));
}
const cache = new Map();
const hiss = /^(S|Z|SH|ZH|CH|JH)$/, dull = /^(P|T|K|F|TH)$/, plural = (a) => { const z = a.at(-1); return [...a, ...(hiss.test(z) ? ['IH', 'Z'] : dull.test(z) ? ['S'] : ['Z'])]; };

export function wordSounds(w) {
    const W = w.toUpperCase(); if (cache.has(W)) return cache.get(W); let s = WORDS[W];
    if (!s) {

        const past = (a) => { const z = a.at(-1); return [...a, ...(/^[TD]$/.test(z) ? ['IH', 'D'] : dull.test(z) || hiss.test(z) && /^(S|SH|CH)$/.test(z) ? ['T'] : ['D'])]; };
        const of = (x) => (x.length > 2 && x !== 'THE' ? WORDS[x] : null), m = (re) => re.exec(W)?.[1]; let b;
        if ((b = m(/^(.+)'S$/))) s = plural(wordSounds(b)); else if ((b = m(/^(.+)S'$/))) s = plural(wordSounds(b)); else if ((b = m(/^(.+)'LL$/))) s = [...wordSounds(b), 'L']; else if ((b = m(/^(.+)'VE$/))) s = [...wordSounds(b), 'V']; else if ((b = m(/^(.+)'RE$/))) s = [...wordSounds(b), 'R']; else if ((b = m(/^(.+)'D$/))) s = [...wordSounds(b), 'D']; else if ((b = m(/^(.+)N'T$/))) s = [...wordSounds(b), 'AX', 'N', 'T'];
        else if ((b = m(/^(.+)S$/)) && of(b)) s = plural(of(b)); else if ((b = m(/^(.+)ES$/)) && of(b)) s = plural(of(b)); else if ((b = m(/^(.+)D$/)) && /E$/.test(b) && of(b)) s = past(of(b)); else if ((b = m(/^(.+)ED$/)) && of(b)) s = past(of(b)); else if ((b = m(/^(.+)ING$/)) && (of(b) || of(`${b}E`))) s = [...(of(`${b}E`) || of(b)), 'IH', 'NG']; else if ((b = m(/^(.+)LY$/)) && of(b)) s = [...of(b), 'L', 'IY'];
        else s = byRule(W);
    }
    s = stressed(W, s); if (cache.size > 4000) cache.clear(); cache.set(W, s); return s;
}

const SMALL = new Set(('am an as at be by do go he hi if in is it me my no of oh on or so to up us we ha ho ya yo ye ace act add age ago aid aim air all and ant any ape arc are ark arm art ash ask ate awe axe bad bag ban bar bat bay bed bee beg bet bid big bin bit bow box boy bud bug bun bus but buy bye '
    + 'cab can cap car cat cop cot cow cry cub cue cup cut dad dam day den did die dig dim din dip dog dot dry due dug dye ear eat egg ego elf end era eve eye fan far fat fed fee few fig fin fit fix flu fly foe fog for fox fry fun fur gap gas gay gel gem get gif god got gum gun gut guy gym had ham has hat hay hen her hey hid him hip his hit '
    + 'hop hot how hug hum hut ice icy ill ink inn ion its ivy jam jar jaw jet job jog joy jug key kid kin kit lab lad lap law lay led leg let lid lie lip lit log lot low mad man map mat may men met mix mob mom mud mug mum nap net new nod nor not now nun nut oak odd off oil old one opt orb ore our out owe owl own pad pal pan par pat paw pay '
    + 'pea peg pen pet pie pig pin pit pod pop pot pro pub pug put ram ran rat raw ray red rib rid rim rob rod rom rot row rub rug rum run rye sad sag sat saw say sea see set sew sex she shy sim sin sip sir sit six ski sky sly sob son sow soy spa spy sue sum sun tag tan tap tar tax tea ten the thy tie tin tip toe ton too top toy try tub tug two '
    + 'use van vet via vow wag war was wax way web wed wet who why wig win wit woe wok won yam yes yet you zip zoo aww boo duh eww gee hah nah oof pew tsk yay yup yum max min mid sub ups ads tab zap nip hog lag nag rag wry con cod dub fad gag hub jab mop nil rig sap sis tot tux vat vex zen hex fir').toUpperCase().split(' '));
const SPELLED = /^(AI|API|ID|IP|IQ|UI|UK|UN|EU|EV|UV|AC|CIA|CEO|CFO|COO|CTO|CIO|DIY|ICU|IOU|IPO|UFO|ETA|USA|UAE|AKA|FAQ|ISO|GPA|MBA|NBA|RIP|VIP|SUV|UCLA|ACLU|AARP|ASAP|YMCA|YWCA)$/, BESIDE = /^(US|IT|OR|WHO|ER|AM)$/;
const SAYABLE = (() => { const on = '(?:B[LR]?|C(?:HR?|L|R)?|D[RW]?|F[LR]?|G[HLNR]?|H|J|K[LNR]?|L|M|N|P[HLRS]?|QU|RH?|S(?:C[HR]?|HR?|K|L|M|N|P[LR]?|QU|TR?|W)?|T(?:HR?|R|W)?|V|W[HR]?|X|Y|Z)';
    const off = '(?:BB?|CK?|CT|DD?|FF?|FT|FTH|GG?|GH|GHT|GN|H|K|L[BDFKLMPT]?|LTH|LCH|M[BNP]?|MPH|N[DGKNTX]?|NTH|NCH|PP?|PT|R[BCDFGKLMNPRT]?|RCH|RLD|RSH|RST|RTH|S[HKMPST]?|TT?|TCH|TH|TZ|V|W[DKLN]?|X|XT|XTH|ZZ?)'; return new RegExp(`^${on}?[AEIOUY]{1,4}(?:${off}?${on}?[AEIOUY]{1,4})*${off}?S?$`); })();
const COUNTED = new Set([...ONES, ...TENS, 'hundred', 'thousand', 'million', 'billion']);

function letterByLetter(w, was, shout) {
    if (SPELLED.test(w) || (BESIDE.test(w) && was && (/^(the|a|an)$/.test(was) || (/^(US|IT)$/.test(w) && /^(my|your|our|their)$/.test(was)) || (/^(US|AM)$/.test(w) && COUNTED.has(was))))) return true;
    return !(WORDS[w] || SMALL.has(w)) && ((w.length < 4 && !shout) || !SAYABLE.test(w));
}

export function soundsOf(text) {
    const out = [], shout = !/[a-z]/.test(text); for (const raw of plain(String(text)).split(/\s+/)) {
        if (!raw) continue; const low = raw.toLowerCase(); let list = SHORT[low] ? SHORT[low].split(' ').map((w) => [w, null]) : null, sign = '';
        if (!list) { const m = /^([,.;:!?/'-]*)(.*?)([,.;:!?/'-]*)$/.exec(raw), tail = m[3].replace(/^'/, ''); sign = /[.!?]/.exec(tail)?.[0] || (/[,;:]/.test(tail) ? ',' : ''); if (!m[2]) { if (out.length && (sign || /[,.;:!?]/.test(raw))) out.at(-1).after = out.at(-1).after || (/[.!?]/.exec(raw)?.[0] ?? ','); continue; }
            let was = out.at(-1)?.after ? '' : out.at(-1)?.word;
            list = m[2].split(/[-/]/).filter(Boolean).flatMap((w) => {
                const dots = w[0] === '\u0002', [, big, s] = /^\u0002?([A-Z]{1,5})('?s)?$/.exec(w) || [], one = SHORT[w.toLowerCase()] ? SHORT[w.toLowerCase()].split(' ').map((q) => [q, null]) : big && (dots || letterByLetter(big, was, shout)) ? [...big].map((c, i) => [c, i === big.length - 1 && s ? plural(NAMES[c].split(' ')) : NAMES[c].split(' ')]) : [[w.replace(/[^A-Za-z']/g, ''), null]];
                was = one.at(-1)?.[0].toLowerCase(); return one;
            }); }
        list = list.filter(([w]) => w); list.forEach(([w, s], i) => out.push({ word: w.toLowerCase(), sounds: s || wordSounds(w), weak: !s && WEAK.has(w.toLowerCase().replace(/'.*$/, '')) && !/n't$/i.test(w), after: i === list.length - 1 ? sign : '' }));
    }

    out.forEach((w, i) => { if (w.word === 'the' && out[i + 1] && /^[AEIOU]/.test(out[i + 1].sounds[0])) w.sounds = ['DH', 'IY']; if (w.weak && (w.after === '.' || w.after === '?' || w.after === '!' || i === out.length - 1) && !/^(the|a|an|it|to|of)$/.test(w.word)) w.weak = false; });
    return out;
}

const LONG = { AA: [240, 100], AE: [230, 80], AH: [140, 60], AO: [240, 100], AW: [260, 100], AX: [120, 60], AY: [250, 150], EH: [150, 70], ER: [180, 80], EY: [190, 100], IH: [135, 40], IY: [155, 55], OW: [220, 80], OY: [280, 150], UH: [160, 60], UW: [210, 70],
    B: [85, 60], CH: [70, 50], D: [75, 50], DH: [50, 30], F: [100, 80], G: [80, 60], HH: [80, 20], JH: [70, 50], K: [80, 60], L: [80, 40], M: [70, 60], N: [60, 50], NG: [95, 60], P: [90, 50], R: [80, 30], S: [105, 60], SH: [105, 80], T: [75, 50], TH: [90, 60], V: [60, 40], W: [80, 60], Y: [80, 40], Z: [75, 40], ZH: [70, 40] };
export const PAUSE = { ',': 0.20, '.': 0.42, '?': 0.42, '!': 0.42 };
const vow = (s) => /^[AEIOU]/.test(s), son = (s) => /^(L|R|M|N|NG|W|Y)$/.test(s);
export function lengthsOf(words, { rate = 165 } = {}) {
    const P = [], k = 165 / Math.min(420, Math.max(60, rate)); let t = 0;
    words.forEach((w, wi) => {
        const S = w.sounds.map((x) => [x.replace(/\d$/, ''), /1$/.test(x) && !w.weak ? 1 : 0]), vs = S.map(([s], i) => (vow(s) ? i : -1)).filter((i) => i >= 0), lastV = vs.at(-1), final = !!w.after || wi === words.length - 1;

        S.forEach((x, i) => { if (!vow(x[0])) { const n = vs.find((q) => q > i); if (n != null && S[n][1] && !vs.some((q) => q > i && q < n) && (i === 0 || S.slice(i, n).every(([s]) => !vow(s)))) x[1] = 1; } });
        S.forEach(([s, stress], i) => {
            let [inh, min] = LONG[s] || [80, 50], p = 1; const v = vow(s), next = S[i + 1]?.[0], prev = S[i - 1]?.[0], inLast = lastV != null && i >= lastV;
            if (v) {
                if (final && inLast) p *= 1.4; if (!final || !inLast) p *= final ? 0.6 : 0.6 + 0.12 * (inLast ? 1 : 0); if (!inLast) p *= 0.85; if (vs.length > 1) p *= 0.8;

                let q = 1; if (!next) q = 1.2; else if (/^(V|DH|Z|ZH)$/.test(next)) q = 1.6; else if (/^(B|D|G|JH)$/.test(next)) q = 1.2; else if (/^(M|N|NG)$/.test(next)) q = 0.85; else if (/^(P|T|K|CH)$/.test(next)) q = 0.7; p *= final && inLast ? q : 0.7 + 0.3 * q; if (next && vow(next)) p *= 1.2; if (prev && vow(prev)) p *= 0.7;
            } else { if (final && inLast && i > (lastV ?? -1)) p *= 1.4; if (i > 0) p *= 0.85; if (next && !vow(next)) p *= 0.7; if (prev && !vow(prev)) p *= 0.7; }
            if (!stress) { min *= 0.5; p *= v ? (i === lastV || i === vs[0] ? 0.7 : 0.5) : son(s) && next && vow(next) ? 0.45 : 0.7; }
            let ms = (inh - min) * p + min; if (stress && (v || son(s)) && /^(P|T|K)$/.test(prev || '')) ms += 25;

            ms *= v ? k : k ** 0.72; const d = Math.max(v ? 30 : 28, ms) / 1000; P.push({ s, t0: t, t1: t + d, stress, weak: w.weak, word: wi, first: i === 0, last: i === S.length - 1 }); t += d;
        });
        if (w.after && wi < words.length - 1) { const d = (PAUSE[w.after] || 0.2) * k ** 0.8; P.push({ s: '_', t0: t, t1: t + d, stress: 0, weak: true, word: wi, first: false, last: false, sign: w.after }); t += d; }
    });
    return { phones: P, seconds: t };
}
