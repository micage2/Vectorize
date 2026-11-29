// marchingSquares.js — caxel map + field → segments (Alg 1: midpoints, Alg 2: interpolated).

// Edge codes: 0=bottom, 1=right, 2=top, 3=left.
// Each case maps to 1 or 2 edge pairs. Saddles (5, 10) use a fixed tie-break.
const CASE_EDGES = [
    [],           // 0  (none)
    [[3, 0]],      // 1  BL
    [[0, 1]],      // 2  BR
    [[3, 1]],      // 3  BL+BR
    [[1, 2]],      // 4  TR
    [[3, 0], [1, 2]],// 5  BL+TR  (saddle: isolate BL and TR)
    [[0, 2]],      // 6  BR+TR
    [[3, 2]],      // 7  BL+BR+TR
    [[2, 3]],      // 8  TL
    [[0, 2]],      // 9  TL+BL
    [[0, 3], [1, 2]],// 10 TL+BR  (saddle: isolate TL and BR)
    [[1, 2]],      // 11 TL+BL+BR
    [[1, 3]],      // 12 TL+TR
    [[0, 1]],      // 13 TL+TR+BL
    [[0, 3]],      // 14 TL+TR+BR
    [],           // 15 (all)
];

// Returns array of { ax, ay, bx, by } in field pixel coords.
// mode: 'midpoint' (Alg 1) or 'interpolated' (Alg 2).
export function marchingSquares(field, cases, w, h, level, mode = 'interpolated') {
    const cw = w - 1, ch = h - 1;
    const segs = [];

    for (let cy = 0; cy < ch; cy++) {
        const rowT = cy * w;
        const rowB = (cy + 1) * w;
        for (let cx = 0; cx < cw; cx++) {
            const c = cases[cy * cw + cx];
            const pairs = CASE_EDGES[c];
            if (pairs.length === 0) continue;

            const vBL = field[rowB + cx];
            const vBR = field[rowB + cx + 1];
            const vTR = field[rowT + cx + 1];
            const vTL = field[rowT + cx];

            for (const [e0, e1] of pairs) {
                const p0 = edgePoint(e0, cx, cy, vBL, vBR, vTR, vTL, level, mode);
                const p1 = edgePoint(e1, cx, cy, vBL, vBR, vTR, vTL, level, mode);
                if (!isFinite(p0[0]) || !isFinite(p0[1]) || !isFinite(p1[0]) || !isFinite(p1[1])) {
                    console.warn('bad seg at caxel', cx, cy, 'case', c, 'corners', vBL, vBR, vTR, vTL, 'level', level);
                    continue;
                }
                segs.push({ ax: p0[0], ay: p0[1], bx: p1[0], by: p1[1] });
            }
        }
    }
    return segs;
}

// Returns [x, y] of the crossing point on the given edge.
function edgePoint(edge, cx, cy, vBL, vBR, vTR, vTL, level, mode) {
    if (mode === 'midpoint') {
        switch (edge) {
            case 0: return [cx + 0.5, cy + 1]; // bottom
            case 1: return [cx + 1, cy + 0.5]; // right
            case 2: return [cx + 0.5, cy]; // top
            case 3: return [cx, cy + 0.5]; // left
        }
    }
    // interpolated
    let t;
    switch (edge) {
        case 0: t = (level - vBL) / (vBR - vBL); return [cx + t, cy + 1];
        case 1: t = (level - vBR) / (vTR - vBR); return [cx + 1, cy + 1 - t];
        case 2: t = (level - vTR) / (vTL - vTR); return [cx + 1 - t, cy];
        case 3: t = (level - vTL) / (vBL - vTL); return [cx, cy + t];
    }
}