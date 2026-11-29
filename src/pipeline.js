// pipeline.js — buffer stages: source, levels, posterize.

// const NUM_LEVELS = 8;
import {NUM_LEVELS} from "./config.js";

// Returns { boundaries, min, max, step }; boundaries.length === NUM_LEVELS - 1.
export function computeLevels(field) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < field.length; i++) {
        const v = field[i];
        if (v < min) min = v;
        if (v > max) max = v;
    }
    const step = (max - min) / NUM_LEVELS;
    const boundaries = [];
    for (let k = 1; k < NUM_LEVELS; k++) boundaries.push(min + k * step);
    return { boundaries, min, max, step };
}

// Returns Uint8Array of level indices 0..NUM_LEVELS-1 per pixel.
export function posterize(field, boundaries) {
    const out = new Uint8Array(field.length);
    for (let i = 0; i < field.length; i++) {
        const v = field[i];
        let level = 0;
        while (level < boundaries.length && v >= boundaries[level]) level++;
        out[i] = level;
    }
    return out;
}
