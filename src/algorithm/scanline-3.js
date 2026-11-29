// scanline.js
//
// Topological Marching Squares contour tracer (no interpolation).
// cases: flat array (length cw*ch), index = y*cw + x, values 0..15.
// Corners bit0=BL, bit1=BR, bit2=TR, bit3=TL.
// side: 0=bottom, 1=right, 2=top, 3=left.  edge bits = [3,6,12,9].
//
// A path is a list of edges; head = edges[0], tail = edges[last].
// An edge = { x, y, s }  (caxel coords + side). Two edges are equal iff
// same x, same y, same s. Adjacent caxels share a geometric edge but each
// caxel records its OWN edge id (two identities), so head===tail only on
// genuine closure.
//
// A path is finished when head===tail (loop) or both ends are border-terminated.

export function scanline(cases, cw, ch) {
    // ---- edge signature: which sides are crossed, per case ----------------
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

    // ---- pair table: for each case, list of [freeEdge, connectingEdge] -----
    // classified per side. But classification (in/out) depends on scan position,
    // not the case, so we DON'T pre-bake in/out. Instead we pre-bake the
    // geometric pairing (which crossed side pairs with which), and at runtime
    // we look at each pair: if one side has a predecessor (top for side2,
    // left for side3) it's the connecting edge; the other is free.
    //
    // Pairing by case (geometric, side indices):
    //   C=1 : [3,0]   C=14: [3,0]
    //   C=2 : [0,1]   C=13: [0,1]
    //   C=3 : [1,3]   C=12: [1,3]
    //   C=4 : [1,2]   C=11: [1,2]
    //   C=6 : [0,2]   C=9 : [0,2]
    //   C=7 : [2,3]   C=8 : [2,3]      (merge)
    //   C=5 : [1,2],[0,3]              (two continues)
    //   C=10: [2,3],[0,1]  (first merges, second new path)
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

    // side helpers
    const isInSide = (s) => s === 2 || s === 3;      // top, left
    const dx = (s) => (s === 1 ? 1 : s === 3 ? -1 : 0);
    const dy = (s) => (s === 0 ? 1 : s === 2 ? -1 : 0);
    const opposite = (s) => (s + 2) & 3;

    const edgeKey = (x, y, s) => ((y * cw + x) * 4 + s);
    const sameEdge = (a, b) => a.x === b.x && a.y === b.y && a.s === b.s;

    // openEnds: Map edgeKey -> { path, atHead }  (this edge is head or tail)
    const openEnds = new Map();
    const register = (e, path, atHead) => openEnds.set(edgeKey(e.x, e.y, e.s), { path, atHead });
    const unregister = (e) => openEnds.delete(edgeKey(e.x, e.y, e.s));
    const lookup = (e) => openEnds.get(edgeKey(e.x, e.y, e.s)) || null;

    // ---- paths -----------------------------------------------------------
    const paths = [];
    const newPath = () => { const p = { edges: [] }; paths.push(p); return p; };

    const prepend = (p, e) => p.edges.unshift(e);
    const append = (p, e) => p.edges.push(e);

    // ---- main scan -------------------------------------------------------
    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const C = cases[y * cw + x];
            if (C === 0 || C === 15) continue;

            const pairs = PAIRS[C];

            for (let pi = 0; pi < pairs.length; pi++) {
                const [sa, sb] = pairs[pi];

                // predecessor for a side exists iff it's an in-side and the
                // neighbor's facing edge is still open.
                const predA = isInSide(sa) ? lookup({ x: x + dx(sa), y: y + dy(sa), s: opposite(sa) }) : null;
                const predB = isInSide(sb) ? lookup({ x: x + dx(sb), y: y + dy(sb), s: opposite(sb) }) : null;

                const haveA = predA !== null;
                const haveB = predB !== null;

                if (haveA && haveB) {
                    // merge the two predecessors through this caxel's pair.
                    const eA = { x: x + dx(sa), y: y + dy(sa), s: opposite(sa) }; // = neighbor's edge (already consumed)
                    const eB = { x: x + dx(sb), y: y + dy(sb), s: opposite(sb) };
                    unregister(eA);
                    unregister(eB);

                    const pA = predA.path, pB = predB.path;

                    if (pA === pB) {
                        // head meets tail: close the loop.
                        // append the caxel's two edges onto whichever end is closer,
                        // then the path is closed. We record both edge ids so the
                        // segment through this caxel exists in the geometry.
                        // Insert them so order is continuous: if predA.atHead then pA
                        // head is this caxel's sa side; connect sa to the head.
                        insertBothAtConnect(pA, predA.atHead, { x, y, s: sa }, { x, y, s: sb });
                        // now finished; no further registration
                        continue;
                    }

                    // merge two distinct paths through this caxel.
                    // Order: pA and pB become one path. The two consumed ends meet at
                    // this caxel; the caxel's own two edges (sa, sb) are inserted at
                    // the junction.
                    mergeThrough(pA, predA.atHead, pB, predB.atHead, { x, y, s: sa }, { x, y, s: sb });
                    continue;
                }

                if (haveA && !haveB) {
                    // continue A -> B ; B's edge becomes the new head/tail.
                    const eA = { x: x + dx(sa), y: y + dy(sa), s: opposite(sa) };
                    unregister(eA);
                    const p = predA.path;
                    const newEdge = { x, y, s: sb };
                    if (predA.atHead) { prepend(p, newEdge); register(newEdge, p, true); }
                    else { append(p, newEdge); register(newEdge, p, false); }
                    finishIfBorderOrClosed(p, newEdge, x, y);
                    continue;
                }

                if (!haveA && haveB) {
                    const eB = { x: x + dx(sb), y: y + dy(sb), s: opposite(sb) };
                    unregister(eB);
                    const p = predB.path;
                    const newEdge = { x, y, s: sa };
                    if (predB.atHead) { prepend(p, newEdge); register(newEdge, p, true); }
                    else { append(p, newEdge); register(newEdge, p, false); }
                    finishIfBorderOrClosed(p, newEdge, x, y);
                    continue;
                }

                // neither connects: new path with both edges open (or a single
                // border-terminated edge if the caxel is on the relevant border).
                const p = newPath();
                const ea = { x, y, s: sa };
                const eb = { x, y, s: sb };
                append(p, ea);
                append(p, eb);
                // ea -> head, eb -> tail
                if (!isBorder(x, y, sa)) register(ea, p, true);
                if (!isBorder(x, y, sb)) register(eb, p, false);
                // a lone edge at a border: finish immediately
                if (isBorder(x, y, sa) && isBorder(x, y, sb)) p.done = true;
                else if (isBorder(x, y, sa) && p.edges.length === 2) {
                    // only tail remains open
                }
                // no head===tail possible for a fresh 2-edge path
            }
        }
    }

    // ---- helpers ---------------------------------------------------------
    function isBorder(x, y, s) {
        if (s === 0 && y === ch - 1) return true; // bottom edge on last row
        if (s === 2 && y === 0) return true;       // top edge on row 0
        if (s === 1 && x === cw - 1) return true;  // right edge on last col
        if (s === 3 && x === 0) return true;       // left edge on col 0
        return false;
    }

    function finishIfBorderOrClosed(p, newEdge, x, y) {
        // If the new edge is on a border, this end is terminated -> not registered
        if (isBorder(x, y, newEdge.s)) {
            unregister(newEdge);
        }
        // If head equals tail, finished.
        if (p.edges.length >= 1) {
            const h = p.edges[0], t = p.edges[p.edges.length - 1];
            if (sameEdge(h, t)) p.done = true;
        }
    }

    function insertBothAtConnect(p, atHead, e1, e2) {
        // insert a pair at the connecting end. Order chosen so continuity holds.
        if (atHead) { prepend(p, e2); prepend(p, e1); }
        else { append(p, e1); append(p, e2); }
    }

    function mergeThrough(pA, aAtHead, pB, bAtHead, eA, eB) {
        // Build merged path. Consumed end of A is aAtHead?head:tail.
        // We must splice pB onto pA so the two consumed ends meet via (eA, eB).
        // Normalize: make the *consumed* end of A the tail, and the *consumed*
        // end of B the head.
        let A = pA, B = pB;
        let A_consTail = !aAtHead; // A consumed end is tail already?
        if (aAtHead) { A.edges.reverse(); A_consTail = true; }
        let B_consHead = bAtHead; // B consumed end is head already?
        if (!bAtHead) { B.edges.reverse(); B_consHead = true; }

        // A now has its consumed end at tail. B now has its consumed end at head.
        // Merge: A.edges + [eA, eB] + B.edges
        const merged = A.edges.concat([eA, eB], B.edges);
        A.edges = merged;
        B.edges = null;
        // Rebind any open ends that pointed at B.
        for (const [, v] of openEnds) {
            if (v.path === B) v.path = A;
        }
        // New head/tail of merged path:
        const h = A.edges[0], t = A.edges[A.edges.length - 1];
        // They were already registered under their own keys; just ensure mapping.
        const hk = edgeKey(h.x, h.y, h.s);
        const tk = edgeKey(t.x, t.y, t.s);
        if (openEnds.has(hk)) openEnds.get(hk).path = A;
        if (openEnds.has(tk)) openEnds.get(tk).path = A;
        // If merged path collapsed to a loop, mark done.
        if (sameEdge(h, t)) A.done = true;
    }

    // ---- collect ---------------------------------------------------------
    const out = [];
    for (const p of paths) {
        if (p.edges && p.edges.length >= 2) out.push(p.edges);
    }
    return out;
}