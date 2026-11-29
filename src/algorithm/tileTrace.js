// tileTrace.js — trace contours within a single tile of the caxel map.

// Edge codes: 0=bottom, 1=right, 2=top, 3=left.
const OPP = [2, 3, 0, 1];

// Case → edge pair (saddles handled in outEdge).
const CASE_PAIR = [
    null, [3, 0], [0, 1], [3, 1], [1, 2], null, [0, 2], [3, 2],
    [2, 3], [0, 2], null, [1, 2], [1, 3], [0, 1], [0, 3], null,
];

function crosses(c, e) {
    switch (e) {
        case 0: return ((c & 1) !== 0) !== ((c & 2) !== 0);
        case 1: return ((c & 2) !== 0) !== ((c & 4) !== 0);
        case 2: return ((c & 4) !== 0) !== ((c & 8) !== 0);
        case 3: return ((c & 8) !== 0) !== ((c & 1) !== 0);
    }
}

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

// Which slot of the saddle does this (case, inEdge) belong to?
// Bit 1 = pair A, bit 2 = pair B. Non-saddles always use bit 1.
function pairBit(c, inE) {
    if (c === 5) {
        // Pairs: (0,1) and (2,3).
        return (inE === 0 || inE === 1) ? 1 : 2;
    }
    if (c === 10) {
        // Pairs: (0,3) and (1,2).
        return (inE === 0 || inE === 3) ? 1 : 2;
    }
    return 1;
}

export function tileTrace(field, cases, cw, ch, level, x0, y0, tw, th) {
    const owner = new Uint8Array(tw * th); // 0 = unused; bit 1 / bit 2 = slot used
    const closed = [];
    const open = [];
    let nextId = 0;

    for (let lx = 0; lx < tw; lx++) {
        tryStartBorder(lx, 0, 2);
        tryStartBorder(lx, th - 1, 0);
    }
    for (let ly = 0; ly < th; ly++) {
        tryStartBorder(0, ly, 3);
        tryStartBorder(tw - 1, ly, 1);
    }
    for (let ly = 1; ly < th - 1; ly++) {
        for (let lx = 1; lx < tw - 1; lx++) {
            tryStartInterior(lx, ly);
        }
    }

    return { closed, open };

    function tryStartBorder(lx, ly, inE) {
        const idx = ly * tw + lx;
        const c = cases[(y0 + ly) * cw + (x0 + lx)];
        if (!crosses(c, inE)) return;
        const bit = pairBit(c, inE);
        if (owner[idx] & bit) return;
        walk(lx, ly, inE);
    }

    function tryStartInterior(lx, ly) {
        const idx = ly * tw + lx;
        const c = cases[(y0 + ly) * cw + (x0 + lx)];
        if (c === 0 || c === 15) return;
        const starts = (c === 5 || c === 10)
            ? [[0, pairBit(c, 0)], [2, pairBit(c, 2)]]
            : [[CASE_PAIR[c][0], 1]];
        for (const [inE, bit] of starts) {
            if (owner[idx] & bit) continue;
            walk(lx, ly, inE);
        }
    }

    function walk(lx, ly, inE) {
        const id = nextId++;
        const sx = lx, sy = ly, sIn = inE;
        const pts = [edgePoint(inE, x0 + lx, y0 + ly)];
        const crossings = [];
        const entryCross = sideOf(lx, ly, inE, tw, th);
        if (entryCross) crossings.push(entryCross);

        let x = lx, y = ly, incoming = inE;
        let brokeOnClose = false;
        let guard = tw * th * 2 + 4;

        while (--guard > 0) {
            const idx = y * tw + x;
            const c = cases[(y0 + y) * cw + (x0 + x)];
            const outgoing = outEdge(c, incoming);
            if (outgoing < 0) break;

            owner[idx] |= pairBit(c, incoming);
            pts.push(edgePoint(outgoing, x0 + x, y0 + y));

            const outCross = sideOf(x, y, outgoing, tw, th);
            if (outCross) crossings.push(outCross);

            const [nx, ny] = neighbor(x, y, outgoing);
            if (nx < 0 || ny < 0 || nx >= tw || ny >= th) break;

            const nextIn = OPP[outgoing];
            if (nx === sx && ny === sy && nextIn === sIn) {
                brokeOnClose = true;
                break;
            }
            const nextCase = cases[(y0 + ny) * cw + (x0 + nx)];
            const nextBit = pairBit(nextCase, nextIn);
            if (owner[ny * tw + nx] & nextBit) break; // real collision on same slot

            x = nx; y = ny; incoming = nextIn;
        }

        if (pts.length < 2) return;
        if (crossings.length === 0) {
            closed.push(pts);
        } else if (crossings.length === 2) {
            open.push({ path: pts, ends: crossings });
        } else if (crossings.length === 1 && brokeOnClose) {
            closed.push(pts);
        } else {
            console.warn('BAD', {
                tile: [x0, y0], start: [sx, sy], entry: sIn,
                crossings: crossings.map(c => c.side + c.pos).join(','),
                pts: pts.length, endX: x, endY: y,
                incomingAtBreak: incoming, brokeOnClose,
                lastCase: cases[(y0 + y) * cw + (x0 + x)],
                ownerAtEnd: owner[y * tw + x],
            });
        }
    }

    function sideOf(x, y, edge, tw, th) {
        switch (edge) {
            case 3: if (x === 0) return { side: 'W', pos: y }; break;
            case 1: if (x === tw - 1) return { side: 'E', pos: y }; break;
            case 2: if (y === 0) return { side: 'N', pos: x }; break;
            case 0: if (y === th - 1) return { side: 'S', pos: x }; break;
        }
        return null;
    }

    function edgePoint(edge, gx, gy) {
        const fw = cw + 1;
        const vBL = field[(gy + 1) * fw + gx];
        const vBR = field[(gy + 1) * fw + gx + 1];
        const vTR = field[gy * fw + gx + 1];
        const vTL = field[gy * fw + gx];
        let t;
        switch (edge) {
            case 0: t = safeT(level, vBL, vBR); return { x: gx + t, y: gy + 1 };
            case 1: t = safeT(level, vBR, vTR); return { x: gx + 1, y: gy + 1 - t };
            case 2: t = safeT(level, vTR, vTL); return { x: gx + 1 - t, y: gy };
            case 3: t = safeT(level, vTL, vBL); return { x: gx, y: gy + t };
        }
    }
}

function neighbor(x, y, edge) {
    switch (edge) {
        case 0: return [x, y + 1];
        case 1: return [x + 1, y];
        case 2: return [x, y - 1];
        case 3: return [x - 1, y];
    }
}

function safeT(level, va, vb) {
    const d = vb - va;
    if (Math.abs(d) < 1e-9) return 0.5;
    return (level - va) / d;
}