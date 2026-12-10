const hasTop = (C) => !!(C & 4) !== !!(C & 8);
const hasLeft = (C) => !!(C & 1) !== !!(C & 8);
const hasBottom = (C) => !!(C & 1) !== !!(C & 2);
const hasRight = (C) => !!(C & 2) !== !!(C & 4);

function findContourPaths(tiles, pixels, width, height, threshold) {
    const tw = width - 1;
    const th = height - 1;
    const n = tw * th;

    const parent = new Int32Array(n);
    const hasConnector = new Uint8Array(n);
    for (let i = 0; i < n; i++) parent[i] = i;

    const find = (i) => {
        while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
        return i;
    };

    const union = (i, j) => {
        let ri = find(i), rj = find(j);
        if (ri === rj) return ri;
        parent[ri] = rj;
        return rj;
    };

    let prevLeft = -1;
    const prevTop = new Array(tw).fill(-1);

    for (let y = 0; y < th; y++) {
        prevLeft = -1;
        for (let x = 0; x < tw; x++) {
            const idx = y * tw + x;
            const C = tiles[idx];
            const b = hasBottom(C), r = hasRight(C), t = hasTop(C), l = hasLeft(C);

            hasConnector[idx] = b | r | t | l;

            if (hasConnector[idx] === 0) {
                prevLeft = -1;
                prevTop[x] = -1;
                continue;
            }

            const topPath = (t && prevTop[x] !== -1) ? find(prevTop[x]) : -1;
            const leftPath = (l && prevLeft !== -1) ? find(prevLeft) : -1;
            const hasIn = topPath !== -1 || leftPath !== -1;

            if (!hasIn && !r && !b) {
                prevLeft = -1;
                prevTop[x] = -1;
                continue;
            }

            if (topPath !== -1 && leftPath !== -1) {
                if (C === 5 || C === 10) {
                    // Saddle disambiguation: center pixel decides merge vs cross
                    const px = y * width + x;
                    const center = (pixels[px] + pixels[px + 1] +
                        pixels[px + width] + pixels[px + width + 1]) / 4;
                    const merge = center < threshold;
                    if (merge) {
                        union(topPath, leftPath);
                        union(idx, topPath);
                    } else {
                        union(idx, topPath);
                        union(idx, leftPath);
                    }
                } else {
                    union(topPath, leftPath);
                    union(idx, topPath);
                }
            } else if (topPath !== -1) {
                union(topPath, idx);
            } else if (leftPath !== -1) {
                union(leftPath, idx);
            }

            prevLeft = r ? find(idx) : -1;
            prevTop[x] = b ? find(idx) : -1;
        }
    }

    const pathMap = new Map();
    for (let i = 0; i < n; i++) {
        if (hasConnector[i] === 0) continue;
        const root = find(i);
        if (!pathMap.has(root)) pathMap.set(root, []);
        pathMap.get(root).push({ x: i % tw, y: (i / tw) | 0, value: tiles[i] });
    }

    return Array.from(pathMap.values());
}