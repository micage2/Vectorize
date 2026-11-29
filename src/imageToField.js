import { GRAY_709 } from './config.js';

export function imageToField(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, w, h);

    const field = new Float32Array(w * h);
    const [wr, wg, wb] = GRAY_709;
    for (let i = 0, j = 0; j < field.length; i += 4, j++) {
        field[j] = wr * data[i] + wg * data[i + 1] + wb * data[i + 2];
    }
    return { field, w, h };
}
