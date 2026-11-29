// buildCaseBuffer.js — per-cell 4-bit case index from field + level.

// Returns Uint8Array of length (w-1)*(h-1), values 0..15.
// Bit order: 1=BL, 2=BR, 4=TR, 8=TL (value >= level sets the bit).
export function buildCaseBuffer(field, w, h, level) {
    const cw = w - 1, ch = h - 1;
    const cases = new Uint8Array(cw * ch);
    for (let cy = 0; cy < ch; cy++) {
        const rowT = cy * w;
        const rowB = (cy + 1) * w;
        const out = cy * cw;
        for (let cx = 0; cx < cw; cx++) {
            let idx = 0;
            if (field[rowB + cx] >= level) idx |= 1; // BL
            if (field[rowB + cx + 1] >= level) idx |= 2; // BR
            if (field[rowT + cx + 1] >= level) idx |= 4; // TR
            if (field[rowT + cx] >= level) idx |= 8; // TL
            cases[out + cx] = idx;
        }
    }
    return cases;
}