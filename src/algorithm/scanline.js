// scanline.js — trace contours row by row. Paths have R-end and B-end.

import { mergeTwoPaths } from './mergePaths.js';

const B = 'B', R = 'R', T = 'T', L = 'L';

function crossingsOf(c) {
    return {
        L: ((c & 8) !== 0) !== ((c & 1) !== 0),
        R: ((c & 4) !== 0) !== ((c & 2) !== 0),
        T: ((c & 4) !== 0) !== ((c & 8) !== 0),
        B: ((c & 2) !== 0) !== ((c & 1) !== 0),
    };
}

export function scanline(cases, cw, ch) {
    const finished = [];
    let leftPath = null;
    let abovePath = new Array(cw).fill(null);

    for (let cy = 0; cy < ch; cy++) {
        const nextAbove = new Array(cw).fill(null);
        leftPath = null;

        for (let cx = 0; cx < cw; cx++) {
            const x = crossingsOf(cases[cy * cw + cx]);
            const n = (x.L ? 1 : 0) + (x.R ? 1 : 0) + (x.T ? 1 : 0) + (x.B ? 1 : 0);
            if (n === 0) continue;

            const lp = leftPath;
            const ap = abovePath[cx];
            let newLeft = null;
            let newAbove = null;

            if (n === 1) {
                if (x.L && cx === 0) {
                    finish(makePath([[cx, cy, L]], 'R', true));
                } else if (x.T && cy === 0) {
                    finish(makePath([[cx, cy, T]], 'B', true));
                } else {
                    throw new Error(`1-crossing not at border (${cx},${cy})`);
                }
                continue;
            }

            if (n === 2) {
                if (x.L && x.R) {
                    if (lp) { appendR(lp, [cx, cy, R]); newLeft = lp; }
                    else newLeft = makePath([[cx, cy, L], [cx, cy, R]], 'R', true);
                } else if (x.T && x.B) {
                    if (ap) { appendB(ap, [cx, cy, B]); newAbove = ap; }
                    else newAbove = makePath([[cx, cy, T], [cx, cy, B]], 'B', true);
                } else if (x.L && x.T) {
                    if (lp && ap) {
                        if (lp === ap) {
                            appendR(lp, [cx, cy, L]);
                            appendB(lp, [cx, cy, T]);
                            finish(lp);
                        } else {
                            mergeLT(lp, ap, cx, cy);
                            newLeft = lp.rLive ? lp : null;
                            newAbove = lp.bLive ? lp : null;
                            tryFinish(lp);
                        }
                    } else if (lp) {
                        appendR(lp, [cx, cy, L]);
                        appendB(lp, [cx, cy, T]);
                        lp.border = true;
                        tryFinish(lp);
                    } else if (ap) {
                        appendB(ap, [cx, cy, T]);
                        appendR(ap, [cx, cy, L]);
                        ap.border = true;
                        tryFinish(ap);
                    } else {
                        finish(makePath([[cx, cy, L], [cx, cy, T]], null, true));
                    }
                } else if (x.R && x.B) {
                    const p = makePath([[cx, cy, R], [cx, cy, B]], 'RB', false);
                    newLeft = p; newAbove = p;
                } else if (x.L && x.B) {
                    if (lp) { appendR(lp, [cx, cy, L]); appendB(lp, [cx, cy, B]); newAbove = lp; }
                    else newAbove = makePath([[cx, cy, L], [cx, cy, B]], 'B', true);
                } else if (x.T && x.R) {
                    if (ap) { appendB(ap, [cx, cy, T]); appendR(ap, [cx, cy, R]); newLeft = ap; }
                    else newLeft = makePath([[cx, cy, T], [cx, cy, R]], 'R', true);
                }
            }

            if (n === 4) {
                if (lp && ap) {
                    if (lp === ap) {
                        appendR(lp, [cx, cy, L]);
                        appendB(lp, [cx, cy, T]);
                        finish(lp);
                    } else {
                        mergeLT(lp, ap, cx, cy);
                        newLeft = lp.rLive ? lp : null;
                        newAbove = lp.bLive ? lp : null;
                        tryFinish(lp);
                    }
                } else if (lp) {
                    appendR(lp, [cx, cy, L]);
                    appendB(lp, [cx, cy, T]);
                    lp.border = true;
                    tryFinish(lp);
                } else if (ap) {
                    appendB(ap, [cx, cy, T]);
                    appendR(ap, [cx, cy, L]);
                    ap.border = true;
                    tryFinish(ap);
                } else {
                    finish(makePath([[cx, cy, L], [cx, cy, T]], null, true));
                }
                const p2 = makePath([[cx, cy, R], [cx, cy, B]], 'RB', false);
                newLeft = p2; newAbove = p2;
            }

            leftPath = newLeft;
            nextAbove[cx] = newAbove;
        }

        if (leftPath) {
            leftPath.border = true;
            leftPath.rLive = false;
            tryFinish(leftPath);
            leftPath = null;
        }
        abovePath = nextAbove;
    }

    for (let cx = 0; cx < cw; cx++) {
        const p = abovePath[cx];
        if (p) {
            p.border = true;
            p.bLive = false;
            tryFinish(p);
        }
    }

    return finished;

    function makePath(atoms, ends, border) {
        const p = { atoms: atoms.slice(), rAt: false, bAt: false, rLive: false, bLive: false, border, done: false };
        if (ends === 'R') { p.rAt = true; p.rLive = true; }
        if (ends === 'B') { p.bAt = true; p.bLive = true; }
        if (ends === 'RB') { p.rAt = true; p.bAt = false; p.rLive = true; p.bLive = true; }
        return p;
    }

    function appendR(p, atom) {
        if (p.rAt) p.atoms.push(atom); else p.atoms.unshift(atom);
    }
    function appendB(p, atom) {
        if (p.bAt) p.atoms.push(atom); else p.atoms.unshift(atom);
    }

    // function mergeLT(lp, ap, cx, cy) {
    //     const endA = lp.rAt ? 'tail' : 'head';
    //     const endB = ap.bAt ? 'tail' : 'head';
    //     const m = mergeTwoPaths(lp, endA, ap, endB, [cx, cy, L], [cx, cy, T]);
    //     lp.atoms = m.edges;
    //     lp.bAt = false;   // B-end at head
    //     lp.rAt = true;    // R-end at tail
    //     lp.rLive = true;
    //     lp.bLive = true;
    //     lp.border = lp.border || ap.border;
    //     ap.done = true;
    // }
    function mergeLT(lp, ap, cx, cy) {
        const endA = lp.rAt ? 'tail' : 'head';
        const endB = ap.bAt ? 'tail' : 'head';
        const m = mergeTwoPaths(
            { edges: lp.atoms }, endA,
            { edges: ap.atoms }, endB,
            [cx, cy, L], [cx, cy, T]
        );
        lp.atoms = m.edges;
        lp.bAt = false;
        lp.rAt = true;
        lp.rLive = true;
        lp.bLive = true;
        lp.border = lp.border || ap.border;
        ap.done = true;
    }
    
    function tryFinish(p) {
        if (p.done) return;
        if (p.rLive && p.bLive) return;
        finish(p);
    }
    function finish(p) {
        if (p.done) return;
        p.done = true;
        finished.push({ atoms: p.atoms, open: p.border });
    }
}