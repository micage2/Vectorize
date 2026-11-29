// scanline.js
export function scanline(cases, cw, ch) {
    const TRACE = true;
    const log = (...a) => { if (TRACE) console.log(...a); };

    const EB = [3, 6, 12, 9];
    const crossedSides = new Array(16);
    for (let C = 0; C < 16; C++) {
        const s = [];
        for (let i = 0; i < 4; i++) {
            const b = EB[i];
            if ((C & b) !== 0 && (C & b) !== b) s.push(i);
        }
        crossedSides[C] = s;
    }

    const PAIRS = {
        0: [], 15: [],
        1: [[3, 0]], 14: [[3, 0]],
        2: [[0, 1]], 13: [[0, 1]],
        3: [[1, 3]], 12: [[1, 3]],
        4: [[1, 2]], 11: [[1, 2]],
        6: [[0, 2]], 9: [[0, 2]],
        7: [[2, 3]], 8: [[2, 3]],
        5: [[1, 2], [0, 3]],
        10: [[2, 3], [0, 1]],
    };

    const isInSide = (s) => s === 2 || s === 3;
    const dx = (s) => (s === 1 ? 1 : s === 3 ? -1 : 0);
    const dy = (s) => (s === 0 ? 1 : s === 2 ? -1 : 0);
    const opposite = (s) => (s + 2) & 3;

    const edgeKey = (x, y, s) => ((y * cw + x) * 4 + s);
    const sameEdge = (a, b) => a.x === b.x && a.y === b.y && a.s === b.s;

    const openEnds = new Map();
    const register = (e, path, atHead) => openEnds.set(edgeKey(e.x, e.y, e.s), { path, atHead });
    const unregister = (e) => openEnds.delete(edgeKey(e.x, e.y, e.s));
    const lookup = (e) => openEnds.get(edgeKey(e.x, e.y, e.s)) || null;

    const paths = [];
    const newPath = () => { const p = { edges: [], done: false }; paths.push(p); return p; };

    const prepend = (p, e) => p.edges.unshift(e);
    const append = (p, e) => p.edges.push(e);

    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const C = cases[y * cw + x];
            if (C === 0 || C === 15) continue;

            const pairs = PAIRS[C];

            for (let pi = 0; pi < pairs.length; pi++) {
                const [sa, sb] = pairs[pi];
                if (TRACE && x >= 10 && x <= 20 && y >= 2 && y <= 6) {
                    log(`C=(${x},${y}) case=${C} pair=[${sa},${sb}]`);
                }

                const predA = isInSide(sa) ? lookup({ x: x + dx(sa), y: y + dy(sa), s: opposite(sa) }) : null;
                const predB = isInSide(sb) ? lookup({ x: x + dx(sb), y: y + dy(sb), s: opposite(sb) }) : null;

                const haveA = predA !== null;
                const haveB = predB !== null;

                if (haveA && haveB) {
                    console.log(`  MERGE  predA=${predA ? predA.path.edges.length : null} predB=${predB ? predB.path.edges.length : null} same=${predA && predB && predA.path === predB.path}`);

                    const eA = { x: x + dx(sa), y: y + dy(sa), s: opposite(sa) };
                    const eB = { x: x + dx(sb), y: y + dy(sb), s: opposite(sb) };
                    unregister(eA);
                    unregister(eB);

                    const pA = predA.path, pB = predB.path;

                    if (pA === pB) {
                        insertBothAtConnect(pA, predA.atHead, { x, y, s: sa }, { x, y, s: sb });
                        pA.done = true;
                        continue;
                    }

                    mergeThrough(pA, predA.atHead, pB, predB.atHead, { x, y, s: sa }, { x, y, s: sb });
                    continue;
                }

                if (haveA && !haveB) {
                    log(`  CONT-A predA.atHead=${predA.atHead} predA.len=${predA.path.edges.length} headEdge=${JSON.stringify(predA.path.edges[0])} tailEdge=${JSON.stringify(predA.path.edges[predA.path.edges.length - 1])}`);

                    const eA = { x: x + dx(sa), y: y + dy(sa), s: opposite(sa) };
                    unregister(eA);
                    const p = predA.path;
                    const connEdge = { x, y, s: sa };
                    const newEdge = { x, y, s: sb };

                    if (predA.atHead) {
                        prepend(p, connEdge);
                        prepend(p, newEdge);
                        register(newEdge, p, true);
                    } else {
                        append(p, connEdge);
                        append(p, newEdge);
                        register(newEdge, p, false);
                    }
                    finishIfBorderOrClosed(p, newEdge, x, y);
                    continue;
                }

                if (!haveA && haveB) {
                    log(`  CONT-B predB.atHead=${predB.atHead} predB.len=${predB.path.edges.length} headEdge=${JSON.stringify(predB.path.edges[0])} tailEdge=${JSON.stringify(predB.path.edges[predB.path.edges.length - 1])}`);

                    const eB = { x: x + dx(sb), y: y + dy(sb), s: opposite(sb) };
                    unregister(eB);
                    const p = predB.path;
                    const connEdge = { x, y, s: sb };
                    const newEdge = { x, y, s: sa };

                    if (predB.atHead) {
                        prepend(p, connEdge);
                        prepend(p, newEdge);
                        register(newEdge, p, true);
                    } else {
                        append(p, connEdge);
                        append(p, newEdge);
                        register(newEdge, p, false);
                    }
                    finishIfBorderOrClosed(p, newEdge, x, y);
                    continue;
                }

                const p = newPath();
                const ea = { x, y, s: sa };
                const eb = { x, y, s: sb };
                append(p, ea);
                append(p, eb);
                if (!isBorder(x, y, sa)) register(ea, p, true);
                if (!isBorder(x, y, sb)) register(eb, p, false);
                if (isBorder(x, y, sa) && isBorder(x, y, sb)) p.done = true;

                if (TRACE && y >= 2 && y <= 6) {
                    for (const [k, v] of openEnds) {
                        const s = k % 4, p = (k - s) / 4, ox = p % cw, oy = (p - ox) / cw;
                        if (oy >= 2 && oy <= 6 && ox >= 10 && ox <= 20) {
                            log(`  OPEN (${ox},${oy},s${s}) -> path.len=${v.path.edges.length} atHead=${v.atHead}`);
                        }
                    }
                }
            }
        }
    }

    function isBorder(x, y, s) {
        if (s === 0 && y === ch - 1) return true;
        if (s === 2 && y === 0) return true;
        if (s === 1 && x === cw - 1) return true;
        if (s === 3 && x === 0) return true;
        return false;
    }

    function finishIfBorderOrClosed(p, newEdge, x, y) {
        if (isBorder(x, y, newEdge.s)) {
            unregister(newEdge);
        }
        if (p.edges.length >= 1) {
            const h = p.edges[0], t = p.edges[p.edges.length - 1];
            if (sameEdge(h, t)) p.done = true;
        }
    }

    function insertBothAtConnect(p, atHead, e1, e2) {
        if (atHead) { prepend(p, e1); prepend(p, e2); }
        else { append(p, e1); append(p, e2); }
    }

    function mergeThrough(pA, aAtHead, pB, bAtHead, eA, eB) {
        let A = pA, B = pB;
        if (aAtHead) { A.edges.reverse(); }
        if (!bAtHead) { B.edges.reverse(); }

        A.edges.push(eA);
        A.edges.push(eB);
        A.edges.push(...B.edges);
        B.edges = null;

        for (const [k, v] of openEnds) {
            if (v.path === A) {
                if (aAtHead) v.atHead = !v.atHead;
            }
            if (v.path === B) {
                v.path = A;
                v.atHead = false;
            }
        }
    }

    const out = [];
    for (const p of paths) {
        if (p.edges && p.edges.length >= 2) out.push(p.edges);
    }
    return out;
}