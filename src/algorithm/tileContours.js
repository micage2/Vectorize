// tileContours.js — tile-based contour extraction driver.

import { tileTrace } from './tileTrace.js';
import { stitchTiles } from './stitch-tiles.js';

// Returns final paths (same shape as traceContours).
export function tileContours(field, cases, w, h, level, tileSize = 64, opts = {}) {
    const cw = w - 1, ch = h - 1;
    const tiles = [];
    const S = tileSize;

    for (let ty = 0; ty * S < ch; ty++) {
        for (let tx = 0; tx * S < cw; tx++) {
            const x0 = tx * S, y0 = ty * S;
            const tw = Math.min(S, cw - x0);
            const th = Math.min(S, ch - y0);
            const result = tileTrace(field, cases, cw, ch, level, x0, y0, tw, th);
            tiles.push({ tx, ty, tw, th, closed: result.closed, open: result.open });
        }
    }

    if (opts.returnTiles) return { tiles, tileSize: S };
    return stitchTiles({ tiles, tileSize: S });
}