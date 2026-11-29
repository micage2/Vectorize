// atomsToPoints.js — edge atoms (caxelX, caxelY, edgeId) to interpolated points.

function safeT(level, va, vb) {
    const d = vb - va;
    if (Math.abs(d) < 1e-9) return 0.5;
    return (level - va) / d;
}

// Returns [{x, y}, ...] for an array of atoms [[cx, cy, e], ...].
export function atomsToPoints(atoms, field, cw, level) {
    const fw = cw + 1;
    const points = new Array(atoms.length);
    for (let i = 0; i < atoms.length; i++) {
        const [cx, cy, e] = atoms[i];
        const vTL = field[cy * fw + cx];
        const vTR = field[cy * fw + cx + 1];
        const vBL = field[(cy + 1) * fw + cx];
        const vBR = field[(cy + 1) * fw + cx + 1];
        let x, y;
        switch (e) {
            case 'B': {
                const t = safeT(level, vBL, vBR);
                x = cx + t; y = cy + 1;
                break;
            }
            case 'R': {
                const t = safeT(level, vBR, vTR);
                x = cx + 1; y = cy + 1 - t;
                break;
            }
            case 'T': {
                const t = safeT(level, vTR, vTL);
                x = cx + 1 - t; y = cy;
                break;
            }
            case 'L': {
                const t = safeT(level, vTL, vBL);
                x = cx; y = cy + t;
                break;
            }
        }
        points[i] = { x, y };
    }
    return points;
}