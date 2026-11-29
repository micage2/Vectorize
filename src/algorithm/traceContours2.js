// traceContours.js — walk caxels following contours; no stitching.

// Edge codes: 0=bottom, 1=right, 2=top, 3=left.
const OPP = [2, 3, 0, 1];

// Case → list of edges crossed (single pair for most; saddles handled in outEdge).
const CASE_PAIR = [
    null,           // 0
    [3, 0],          // 1
    [0, 1],          // 2
    [3, 1],          // 3
    [1, 2],          // 4
    null,           // 5  saddle
    [0, 2],          // 6
    [3, 2],          // 7
    [2, 3],          // 8
    [0, 2],          // 9
    null,           // 10 saddle
    [1, 2],          // 11
    [1, 3],          // 12
    [0, 1],          // 13
    [0, 3],          // 14
    null,           // 15
];

// Given case and incoming edge, return outgoing edge.
// Saddles 5 (BL+TR) and 10 (TL+BR): isolate the set corners.
function outEdge(c, inE) {
    if (c === 5) {
        if (inE === 0 || inE === 1) return inE === 0 ? 1 : 0;
        return inE === 2 ? 3 : 2;
    }
    if (c === 10) {
        if (inE === 0 || inE === 3) return inE === 0 ? 3 : 0;
        return inE === 1 ? 2 : 1;
    }
    const p = CASE_PAIR[c];
    if (!p) return -1;
    return p[0] === inE ? p[1] : p[0];
}

// Does the given case cross the given edge?
function crosses(c, e) {
    if (c === 0 || c === 15) return false;
    if (c === 5 || c === 10) return true; // saddles cross all four edges
    const p = CASE_PAIR[c];
    return p[0] === e || p[1] === e;
}

// Returns polylines [{x,y},...]. Open paths end at image border; closed paths repeat start.
export function traceContours(field, cases, w, h, level, mode = 'interpolated') {
    const cw = w - 1, ch = h - 1;
    const owner = new Int32Array(cw * ch).fill(-1); // walk id that visited this caxel
    const paths = [];
    let nextWalk = 0;

    // --- Pass 1: walks entering from the image border ---
    for (let cx = 0; cx < cw; cx++) {
        tryStart(cx, 0, 2); // top border, enter on top edge
        tryStart(cx, ch - 1, 0); // bottom border, enter on bottom edge
    }
    for (let cy = 0; cy < ch; cy++) {
        tryStart(0, cy, 3); // left border, enter on left edge
        tryStart(cw - 1, cy, 1); // right border, enter on right edge
    }

    // --- Pass 2: interior closed loops not touched by Pass 1 ---
    for (let cy = 0; cy < ch; cy++) {
        for (let cx = 0; cx < cw; cx++) {
            const idx = cy * cw + cx;
            if (owner[idx] !== -1) continue;
            const c = cases[idx];
            if (c === 0 || c === 15) continue;
            const startEdge = c === 5 || c === 10 ? 0 : CASE_PAIR[c][0];
            tryStart(cx, cy, startEdge);
        }
    }

    return paths;

    // Starts a walk at (cx,cy) entering on edge inE, if valid and unvisited.
    function tryStart(cx, cy, inE) {
        if (cx < 0 || cy < 0 || cx >= cw || cy >= ch) return;
        const idx = cy * cw + cx;
        if (owner[idx] !== -1) return;
        const c = cases[idx];
        if (!crosses(c, inE)) return;
        walk(cx, cy, inE);
    }

    // Walks one contour from (cx,cy) with entry edge inE. Marks caxels with this walk's id.
    function walk(cx, cy, inE) {
        const id = nextWalk++;
        const startIdx = cy * cw + cx;
        const startEdge = inE;

        const pts = [edgePoint(inE, cx, cy, field, w, level, mode)];
        let x = cx, y = cy, incoming = inE;

        while (true) {
            const idx = y * cw + x;
            const c = cases[idx];
            const outgoing = outEdge(c, incoming);

            if (outgoing < 0) {
                console.warn('walk: dead-end at caxel', x, y, 'case', c, 'in', incoming);
                break;
            }

            owner[idx] = id;
            pts.push(edgePoint(outgoing, x, y, field, w, level, mode));

            const [nx, ny] = neighbor(x, y, outgoing);
            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) break; // exited map

            // Closed: returned to start caxel entering via the edge we exited on from start's opposite.
            const nextIncoming = OPP[outgoing];
            if (nx === cx && ny === cy && nextIncoming === startEdge) break;

            // Collision: another walk already owns this caxel.
            const nIdx = ny * cw + nx;
            if (owner[nIdx] !== -1 && owner[nIdx] !== id) {
                // console.warn('walk: collision with walk', owner[nIdx], 'at caxel', nx, ny);
                console.log('collision: walk', owner[nIdx], 'vs', id,
                    'at caxel', nx, ny,
                    '| walk', id, 'started at', cx, cy, 'edge', inE);
                    
                break;
            }

            x = nx; y = ny; incoming = nextIncoming;
        }

        if (pts.length >= 2) paths.push(pts);
    }
}

// Neighbor caxel across the given edge.
function neighbor(cx, cy, edge) {
    switch (edge) {
        case 0: return [cx, cy + 1];
        case 1: return [cx + 1, cy];
        case 2: return [cx, cy - 1];
        case 3: return [cx - 1, cy];
    }
}

// Point on the given edge of caxel (cx,cy), with divide-by-zero guard.
function edgePoint(edge, cx, cy, field, w, level, mode) {
    const rowT = cy * w, rowB = (cy + 1) * w;
    const vBL = field[rowB + cx];
    const vBR = field[rowB + cx + 1];
    const vTR = field[rowT + cx + 1];
    const vTL = field[rowT + cx];

    if (mode === 'midpoint') {
        switch (edge) {
            case 0: return { x: cx + 0.5, y: cy + 1 };
            case 1: return { x: cx + 1, y: cy + 0.5 };
            case 2: return { x: cx + 0.5, y: cy };
            case 3: return { x: cx, y: cy + 0.5 };
        }
    }
    let t;
    switch (edge) {
        case 0: t = safeT(level, vBL, vBR); return { x: cx + t, y: cy + 1 };
        case 1: t = safeT(level, vBR, vTR); return { x: cx + 1, y: cy + 1 - t };
        case 2: t = safeT(level, vTR, vTL); return { x: cx + 1 - t, y: cy };
        case 3: t = safeT(level, vTL, vBL); return { x: cx, y: cy + t };
    }
}

// Interpolation parameter with divide-by-zero fallback to 0.5.
function safeT(level, va, vb) {
    const d = vb - va;
    if (Math.abs(d) < 1e-9) return 0.5;
    return (level - va) / d;
}