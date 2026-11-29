// makeRadialField.js — synthetic radial gradient, same shape as imageToField.

// Returns { field: Float32Array(w*h), w, h } with value 255 at center, 0 beyond radius.
export function makeRadialField(w, h, cx, cy, radius) {
    const field = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const d = Math.hypot(x - cx, y - cy);
            field[y * w + x] = 255 * Math.max(0, 1 - d / radius);
        }
    }
    return { field, w, h, img: null };
}


// charges = [{x, y, z, c}] - array of 3d coords, c = intensity
export function potential(charges, w, h) {
    const field = new Float32Array(w * h);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let val = 0;
            for (const charge of charges) {
                if (charge.z < 1e-7) charge.z = 1e-7;
                const d = Math.hypot(x - charge.x, y - charge.y, charge.z);
                val += charge.c / d; 
            }
            field[w * y + x] = 255 * Math.min(val, 1);
        }
    }
    return { field, w, h, img: null };
}