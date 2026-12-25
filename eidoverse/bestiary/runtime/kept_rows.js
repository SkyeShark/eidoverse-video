// kept_rows.js: A STATE THAT STEPS KEEPS ITS LAST SECONDS, AND EVERY OTHER MOMENT IS FOUND AGAIN.
//
//     const rows = keptRows(first, step);          first() -> row 0      step(i, before) -> row i, made of the row before it and of nothing else that changes; a row is never touched again after it is made
//     rows.upTo(n)    worked out up to row n       rows.at(i)    row i, however long ago       rows.cut(n)    he was told something: from row n on nothing is said any more       rows.last()    the last one
//     rows.reaches('c', 41.5)    the first row whose c has reached 41.5, for a number that never falls (a count of steps); -1: the last one has not. rows.last() and rows.length are those of whoever was asked last: ask for the present row first
//     (keep: how many rows, at least; more than anybody works out ahead of the present and looks back together)
//
// An animal is asked for any moment of his life, by anybody, as often as they like. So every row since his birth was kept: a tortoise 480 megabytes an hour. Now the last 2048 are, and a MARK every 1024 rows and at every command: one row to go on from.
// A row that is no longer kept is worked out by ANOTHER ONE, who begins at the last mark before it and then lives on by himself; the one who lives now is not touched by it. (Did the second one use the first one's marks on his way, he would leap wherever the two differ: he knows of a
// command before it is given, for `step` sees the whole plan. As with a film's plan, a foot may come down a finger's breadth elsewhere.)
export function keptRows(first, step, { keep = 2048, every = 1024 } = {}) {
    let me = null, other = null, marks = [];
    const run = (base, row) => ({ base, rows: [row], seen: base, idle: 0 }), end = (r) => r.base + r.rows.length, knows = (r, i) => i >= r.base && i < end(r) + 2 * every;
    const mark = (i, row, told = false) => {
        if (told && marks.at(-1)?.told && i - marks.at(-1).i < 60) marks.pop();                  // (led by the hand, a command at every picture)
        marks.push({ i, row, told });
        // (never more than 64: the one goes whose two neighbours lie closest together for their age)
        if (marks.length > 64) { let b = 1, least = Infinity; for (let q = 1; q < marks.length - 1; q++) { const c = (marks[q + 1].i - marks[q - 1].i) / (i + every - marks[q].i); if (c < least) { least = c; b = q; } } marks.splice(b, 1); }
    };
    const grow = (r, n) => {
        while (end(r) <= n) {
            const i = end(r), row = step(i, r.rows[r.rows.length - 1]); r.rows.push(row);
            if (i >= marks.at(-1).i + every) mark(i, row);
            if (r.rows.length >= keep + 512) { r.rows = r.rows.slice(512); r.base += 512; }
        }
    };
    // row i is asked for: he who is there knows it, or is about to. Else the one of the two who was last asked for a row near it; neither: a new one from the last mark, in the place of the one who is less far
    const who = (i) => {
        if (!me) { const row = first(); me = run(0, row); marks = [{ i: 0, row, told: false }]; }
        if (!(i >= me.base) || (other && end(other) > end(me) && i >= end(me))) {
            const q = [me, other].filter((r) => r && knows(r, i)).sort((a, b) => Math.abs(i - a.seen) - Math.abs(i - b.seen))[0];
            if (!q) { const stays = other && end(other) > end(me) ? other : me, m = marks.findLast((k) => k.i <= i); other = stays; me = run(m.i, m.row); } else if (q !== me) { other = me; me = q; }
            if (other) other.idle = 0;
        }
        me.seen = i;
    };
    const at = (i) => { i = Math.max(0, i); who(i); grow(me, i); return me.rows[i - me.base]; };
    return {
        get length() { return me ? end(me) : 0; }, last: () => me.rows[me.rows.length - 1], at,
        get back() { return !!other && end(other) > end(me); },                                    // (he who answers now is looked back at: there are rows after his last one that he has not been to yet; ask for them with at())
        upTo(n) { who(Math.max(0, n - 3)); grow(me, n); if (other && ++other.idle > 4000) other = null; },      // (for so many pictures nobody has asked for the other one: he goes)
        reaches(k, v) {
            const R = me.rows; if (R[R.length - 1][k] < v) return -1;
            if (R[0][k] < v) { let lo = 0, hi = R.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m][k] < v) lo = m; else hi = m; } return me.base + hi; }
            let i = marks.findLast((m) => m.row[k] < v)?.i ?? 0; while (at(i)[k] < v) i++; return i;          // (longer ago than he who is there remembers)
        },
        cut(n) {
            if (!me) return; n = Math.max(1, n); let told = false;
            const left = [me, other].filter((r) => r && r.base < n); for (const r of left) if (end(r) > n) { r.rows.length = n - r.base; told = true; }
            marks = marks.filter((m) => m.i < n); if (!left.length) { const m = marks.at(-1); left.push(run(m.i, m.row)); }
            me = left[0]; other = left[1] ?? null; if (told && end(me) === n) mark(n - 1, me.rows[me.rows.length - 1], true);
        },
    };
}
