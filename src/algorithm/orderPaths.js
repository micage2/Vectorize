// orderPaths.js — reorder atoms into traversal order by walking caxel-edge
// adjacency. Duplicate crossings (same physical edge seen from both sides)
// are collapsed by canonical key.

// Canonical key for a crossing:
//   R of (cx,cy) = L of (cx+1,cy): vertical edge at column cx+1, row cy.
//   B of (cx,cy) = T of (cx,cy+1): horizontal edge at column cx, row cy+1.
function canonKey(cx, cy, e) {
    if (e === 'R') return `V|${cx + 1}|${cy}`;
    if (e === 'L') return `V|${cx}|${cy}`;
    if (e === 'B') return `H|${cx}|${cy + 1}`;
    if (e === 'T') return `H|${cx}|${cy}`;
}

export function orderPaths(paths) {
    return paths.map(orderOne);
}

function orderOne(atoms) {
    if (atoms.length <= 1) return atoms.slice();

    // Build per-path canonical node set and adjacency.
    // For each raw atom, find its canonical node; record one representative atom per node.
    const nodeOf = new Map();       // canonKey -> nodeIdx
    const nodeAtom = [];            // nodeIdx -> representative atom
    const atomNodes = new Array(atoms.length);

    for (let i = 0; i < atoms.length; i++) {
        const [cx, cy, e] = atoms[i];
        const k = canonKey(cx, cy, e);
        let node = nodeOf.get(k);
        if (node === undefined) {
            node = nodeAtom.length;
            nodeOf.set(k, node);
            nodeAtom.push(atoms[i]);
        }
        atomNodes[i] = node;
    }

    const N = nodeAtom.length;
    if (N <= 1) return nodeAtom.slice();

    // Build node adjacency by caxel.
    // Each node is a crossing on a caxel edge. Two nodes are adjacent iff:
    //  - same caxel, different edges (non-saddle: exactly 2 nodes share the caxel)
    //  - saddle caxel: pair by tie-break (L,T) and (R,B)
    const adj = new Array(N).fill(null).map(() => []);

    // Group nodes by caxel (cx, cy) for same-caxel adjacency.
    const byCaxel = new Map();
    for (let n = 0; n < N; n++) {
        const [cx, cy, e] = nodeAtom[n];
        // A crossing at edge L of (cx,cy) also belongs to caxel (cx-1,cy) as R.
        // To keep same-caxel pairing clean, use the "owner" caxel: for V edges, owner is min(cx) side; for H edges, owner is min(cy) side.
        // Actually simpler: for each caxel, list nodes whose atom is on one of its edges.
        // Every crossing belongs to TWO caxels. For same-caxel pairing we only need
        // to pair crossings on the SAME caxel — and both caxels that share a crossing
        // give the same pairing. Use the caxel where the atom was recorded.
        const k = cx + ',' + cy;
        if (!byCaxel.has(k)) byCaxel.set(k, []);
        byCaxel.get(k).push(n);
    }

    for (const [, nodes] of byCaxel) {
        // All nodes in this group are on the same caxel, but each represents a
        // crossing that also belongs to an adjacent caxel. Pair them per the
        // caxel's pairing rule.
        // Determine if this is a saddle: 4 distinct crossings at one caxel.
        // The nodes list has at most 2 for non-saddles (the two edges), and 4 for
        // saddles.
        if (nodes.length === 2) {
            adj[nodes[0]].push(nodes[1]);
            adj[nodes[1]].push(nodes[0]);
        } else if (nodes.length === 4) {
            // Saddle: pair (L, T) and (R, B), matching scanline's tie-break.
            const byEdge = new Map();
            for (const n of nodes) {
                byEdge.set(nodeAtom[n][2], n);
            }
            const L = byEdge.get('L'), T = byEdge.get('T'), R = byEdge.get('R'), B = byEdge.get('B');
            if (L !== undefined && T !== undefined) { adj[L].push(T); adj[T].push(L); }
            if (R !== undefined && B !== undefined) { adj[R].push(B); adj[B].push(R); }
        }
    }

    // Across-edge adjacency: for each node, find the node for the SAME crossing
    // (already merged by canonical key) — no extra adjacency needed! The
    // canonicalization already merged them.
    // Wait — across-edge adjacency is between DIFFERENT crossings across a caxel
    // boundary. E.g. [cx,cy,B] and [cx,cy+1,T] are the SAME crossing (merged).
    // But [cx,cy,B] as the exit of caxel (cx,cy) and the next atom along the
    // contour is the EXIT of caxel (cx,cy+1) — which is a DIFFERENT crossing.
    // So across-edge adjacency is not needed: consecutive atoms along the contour
    // are always within the same caxel (same-caxel adjacency) and then the path
    // moves to the adjacent caxel whose atom is the canonical duplicate — which
    // is already merged.
    //
    // So the graph is: nodes = canonical crossings; edges = same-caxel pairings.
    // Each node has degree 2.

    // Walk.
    const visited = new Uint8Array(N);
    const order = [];
    walk(0, true);
    walk(0, false);

    return order.map(n => nodeAtom[n]);

    function walk(from, forward) {
        let cur = from;
        while (cur !== -1 && !visited[cur]) {
            visited[cur] = 1;
            if (forward) order.push(cur);
            else order.unshift(cur);
            let next = -1;
            for (const nb of adj[cur]) {
                if (!visited[nb]) { next = nb; break; }
            }
            cur = next;
        }
    }
}