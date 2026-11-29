import DoubleArrayDeque from '../structures/DoubleArrayDeque.js';

const P = n => ({ x: n });
const path = (...ns) => {
    const d = new DoubleArrayDeque();
    d.pushBack(ns.map(P));
    return d;
};
const xs = d => d.finish().map(p => p.x);

const isAdjacent = (a, b) => a.x === b.x;

function mergePaths(topPath, leftPath) {
    const th = topPath.peekFront(), tt = topPath.peekBack();
    const lh = leftPath.peekFront(), lt = leftPath.peekBack();

    const join = (A, B, aRev, bRev) => {
        const r = new DoubleArrayDeque();
        const a = aRev ? A.toReversed() : A;
        const b = bRev ? B.toReversed() : B;
        r.pushFront(a.toReversed());
        r.pushBack(b);
        return r;
    };

    if (isAdjacent(tt, lh)) return join(topPath.finish(), leftPath.finish(), false, false);
    if (isAdjacent(tt, lt)) return join(topPath.finish(), leftPath.finish(), false, true);
    if (isAdjacent(th, lh)) return join(topPath.finish(), leftPath.finish(), true, false);
    if (isAdjacent(th, lt)) return join(topPath.finish(), leftPath.finish(), true, true);
    return null;
}

const tests = [
    { a: [0,1,2], b: [2,3,4], r: [0,1,2,2,3,4], label: 'back↔front, no flip' },
    { a: [0,1,2], b: [4,3,2], r: [0,1,2,2,3,4], label: 'back↔back, B flipped' },
    { a: [2,1,0], b: [2,3,4], r: [0,1,2,2,3,4], label: 'front↔front, A flipped' },
    { a: [2,1,0], b: [4,3,2], r: [0,1,2,2,3,4], label: 'front↔back, both flipped' },
];

let pass = 0, fail = 0;
for (const t of tests) {
    const m = mergePaths(path(...t.a), path(...t.b));
    const got = xs(m);
    const ok = JSON.stringify(got) === JSON.stringify(t.r);
    if (ok) { pass++; console.log(`✓ ${t.label}`); }
    else { fail++; console.log(`✗ ${t.label}\n  got [${got.join(', ')}]\n  exp [${t.r.join(', ')}]`); }
    console.log(`  A [${t.a}] + B [${t.b}] → [${got.join(', ')}]`);
}
console.log(`\n${pass} passed, ${fail} failed`);