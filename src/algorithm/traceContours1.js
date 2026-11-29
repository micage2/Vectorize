// traceContours.js — walk the caxel map following contours; no stitching step.

// Edge codes: 0=bottom, 1=right, 2=top, 3=left.
// Opposite edge: 0<->2, 1<->3.
const OPP = [2, 3, 0, 1];

// For each case, the two edges it crosses (same as CASE_EDGES in marchingSquares).
const CASE_PAIR = [
    null,           // 0
    [3, 0],          // 1
    [0, 1],          // 2
    [3, 1],          // 3
    [1, 2],          // 4
    [3, 0, 1, 2],      // 5  saddle: two pairs, handled specially
    [0, 2],          // 6
    [3, 2],          // 7
    [2, 3],          // 8
    [0, 2],          // 9
    [3, 0, 1, 2],      // 10 saddle
    [1, 2],          // 11
    [1, 3],          // 12
    [0, 1],          // 13
    [0, 3],          // 14
    null,           // 15
];

// Given case and incoming edge, return outgoing edge.
// Saddles (5, 10): isolate the set corners (BL+TR for 5, TL+BR for 10).
function outEdge(c, inE) {
    if (c === 5) {
        // case 5 = BL+TR set. Pair A: bottom<->right, Pair B: top<->left.
        // If entering on bottom(0) or right(1), stay in pair A.
        // If entering on top(2) or left(3), stay in pair B.
        if (inE === 0) return 1;
        if (inE === 1) return 0;
        if (inE === 2) return 3;
        if (inE === 3) return 2;
    }
    if (c === 10) {
        // case 10 = TL+BR set. Pair A: bottom<->left, Pair B: right<->top.
        if (inE === 0) return 3;
        if (inE === 3) return 0;
        if (inE === 1) return 2;
        if (inE === 2) return 1;
    }
    const p = CASE_PAIR[c];
    if (!p) return -1;
    return p[0] === inE ? p[1] : p[0];
}

// Returns array of polylines [{x,y},...] from the caxel map.
// mode: 'midpoint' | 'interpolated'. Contours from the image border are open paths;
// interior contours are closed loops.
export function traceContours(field, cases, w, h, level, mode = 'interpolated') {
    const cw = w - 1, ch = h - 1;
    const visited = new Uint8Array(cw * ch);
    const paths = [];

    // --- Pass 1: border-started walks ---
    // Top row, bottom row, left column, right column.
    for (let cx = 0; cx < cw; cx++) {
        walkFrom(cx, 0, 2, true);  // top border, enter on top edge
        walkFrom(cx, ch - 1, 0, true); // bottom border, enter on bottom edge
    }
    for (let cy = 0; cy < ch; cy++) {
        walkFrom(0, cy, 3, true);  // left border, enter on left edge
        walkFrom(cw - 1, cy, 1, true);  // right border, enter on right edge
    }

    // --- Pass 2: interior closed loops ---
    for (let cy = 0; cy < ch; cy++)
        for (let cx = 0; cx < cw; cx++)
            walkFrom(cx, cy, -1, false);

    return paths;

    // Walks one contour starting at (cx,cy) with given incoming edge,
    // or picks any edge if inE < 0. Marks caxels visited.
    function walkFrom(cx, cy, inE, allowOutside) {
        let x = cx, y = cy;
        let incoming = inE;

        // Skip if already visited or no contour here.
        let idx = y * cw + x;
        if (visited[idx]) return;
        let c = cases[idx];
        if (!CASE_PAIR[c] && c !== 5 && c !== 10) return;
        if (incoming < 0) {
            // Pick first edge of the case as entry.
            incoming = c === 5 || c === 10 ? 0 : CASE_PAIR[c][0];
        }

        const pts = [];
        let guard = cw * ch * 2 + 10;

        while (true) {
            idx = y * cw + x;
            c = cases[idx];
            const outgoing = outEdge(c, incoming);
            if (outgoing < 0) break;

            const ptA = edgePoint(incoming, x, y, field, w, level, mode);
            const ptB = edgePoint(outgoing, x, y, field, w, level, mode);

            if (pts.length === 0) pts.push({ x: ptA[0], y: ptA[1] });
            pts.push({ x: ptB[0], y: ptB[1] });

            visited[idx] = 1;

            // Step across outgoing edge.
            const [nx, ny] = neighbor(x, y, outgoing);
            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) break; // exited map
            if (visited[ny * cw + nx]) break; // closed (or revisited)

            x = nx; y = ny;
            incoming = OPP[outgoing];

            if (--guard <= 0) break; // safety
        }

        if (pts.length >= 2) paths.push(pts);
    }
}

// Neighbor caxel across the given edge from (cx,cy).
function neighbor(cx, cy, edge) {
    switch (edge) {
        case 0: return [cx, cy + 1];
        case 1: return [cx + 1, cy];
        case 2: return [cx, cy - 1];
        case 3: return [cx - 1, cy];
    }
}

const mini = (val) => val < 1e-10 ? 1e-10 : val;

// Point on the given edge of caxel (cx,cy); same as marchingSquares.edgePoint.
function edgePoint(edge, cx, cy, field, w, level, mode) {
    const rowT = cy * w, rowB = (cy + 1) * w;
    const vBL = field[rowB + cx];
    const vBR = field[rowB + cx + 1];
    const vTR = field[rowT + cx + 1];
    const vTL = field[rowT + cx];

    if (mode === 'midpoint') {
        switch (edge) {
            case 0: return [cx + 0.5, cy + 1];
            case 1: return [cx + 1, cy + 0.5];
            case 2: return [cx + 0.5, cy];
            case 3: return [cx, cy + 0.5];
        }
    }
    let t;
    switch (edge) {
        case 0: t = (level - vBL) / (vBR - vBL); return [cx + t, cy + 1];
        case 1: t = (level - vBR) / (vTR - vBR); return [cx + 1, cy + 1 - t];
        case 2: t = (level - vTR) / (vTL - vTR); return [cx + 1 - t, cy];
        case 3: t = (level - vTL) / (vBL - vTL); return [cx, cy + t];
    }
}