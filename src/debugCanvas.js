// debugCanvas.js — nearest-neighbor render of images, fields, and case buffers.

import { CASE_COLORS } from './caseColors.js';

// Draws an HTMLImageElement through a ViewState, nearest-neighbor.
export function drawImage(ctx, img, w, h, view) {
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    tmp.getContext('2d').drawImage(img, 0, 0, w, h);
    _blitScaled(ctx, tmp, view);
}

// Draws a float field (0..255) through a ViewState, nearest-neighbor.
export function drawField(ctx, field, w, h, view) {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
        const v = Math.max(0, Math.min(255, field[i])) | 0;
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v;
        img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
    }
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    tmp.getContext('2d').putImageData(img, 0, 0);
    _blitScaled(ctx, tmp, view);
}

// Draws a Uint8 case buffer (0..15) through a ViewState, false-colored.
export function drawCaseBuffer(ctx, cases, cw, ch, view) {
    const img = ctx.createImageData(cw, ch);
    for (let i = 0; i < cw * ch; i++) {
        const c = cases[i];
        img.data[i * 4] = CASE_COLORS[c * 3];
        img.data[i * 4 + 1] = CASE_COLORS[c * 3 + 1];
        img.data[i * 4 + 2] = CASE_COLORS[c * 3 + 2];
        img.data[i * 4 + 3] = 255;
    }
    const tmp = document.createElement('canvas');
    tmp.width = cw; tmp.height = ch;
    tmp.getContext('2d').putImageData(img, 0, 0);
    _blitScaled(ctx, tmp, view);
}

// Internal: clears target, applies view transform, draws temp canvas.
function _blitScaled(ctx, tmp, view) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.tx, view.ty);
    ctx.drawImage(tmp, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
}