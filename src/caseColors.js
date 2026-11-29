// caseColors.js — 16-entry palette, one per case, bits visually readable.

// Palette indexed by case 0..15. R=BL bit, G=BR bit, B=TR bit, luminance=TL bit.
// Case 0 → black, case 15 → white. In-between cases show which corners are "on".
export const CASE_COLORS = (() => {
    const table = new Uint32Array(16 * 3); // RGB triples
    for (let i = 0; i < 16; i++) {
        const bl = (i & 1) ? 1 : 0;
        const br = (i & 2) ? 1 : 0;
        const tr = (i & 4) ? 1 : 0;
        const tl = (i & 8) ? 1 : 0;
        // TL as a luminance lift on all channels, so it reads without alpha.
        const base = 64;
        const tlBoost = tl ? 128 : 0;
        table[i * 3] = Math.min(255, base + tlBoost + bl * 120);
        table[i * 3 + 1] = Math.min(255, base + tlBoost + br * 120);
        table[i * 3 + 2] = Math.min(255, base + tlBoost + tr * 120);
    }
    return table;
})();
