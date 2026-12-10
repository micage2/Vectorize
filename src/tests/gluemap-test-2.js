const glueTilesIntoPaths = (tiles, width, height) => {
    const hasBottom = (C) => !!(C & 1) !== !!(C & 2);
    const hasRight = (C) => !!(C & 2) !== !!(C & 4);

    let prevLeft = null;
    const prevTop = new Array(width).fill(null);
    const pathOf = new Int32Array(width * height).fill(-1);
    let nextPathId = 0;
    const pathAlive = new Set();

    for (let y = 0; y < height; y++) {
        prevLeft = null;
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            const tile = tiles[idx];
            const topPath = prevTop[x];
            const leftPath = prevLeft;
            const hasOut = hasRight(tile) || hasBottom(tile);
            const hasIn = topPath !== null || leftPath !== null;

            if (!hasOut && !hasIn) {
                // Skip: no connectors, no glue
                console.log(`[${y},${x}][${tile}] SKIP (no connectors, no glue)`);
                continue;
            }

            if (topPath === null && leftPath === null) {
                // New path (has outgoing connectors)
                pathOf[idx] = nextPathId;
                pathAlive.add(nextPathId);
                console.log(`[${y},${x}][${tile}] NEW ${nextPathId}`);
                nextPathId++;
            } else if (topPath !== null && leftPath === null) {
                pathOf[idx] = topPath;
                console.log(`[${y},${x}][${tile}] -> top ${topPath}`);
            } else if (topPath === null && leftPath !== null) {
                pathOf[idx] = leftPath;
                console.log(`[${y},${x}][${tile}] -> left ${leftPath}`);
            } else {
                console.log(`[${y},${x}][${tile}] MERGE ${leftPath} -> ${topPath}`);
                for (let i = 0; i < idx; i++) {
                    if (pathOf[i] === leftPath) pathOf[i] = topPath;
                }
                pathAlive.delete(leftPath);
                pathOf[idx] = topPath;
            }

            if (hasRight(tile)) {
                prevLeft = pathOf[idx];
            } else {
                prevLeft = null;
            }

            if (hasBottom(tile)) {
                prevTop[x] = pathOf[idx];
            } else {
                prevTop[x] = null;
            }
        }
    }

    const pathMap = new Map();
    for (let i = 0; i < width * height; i++) {
        if (pathOf[i] === -1) continue;
        const pid = pathOf[i];
        if (!pathAlive.has(pid)) continue;
        if (!pathMap.has(pid)) pathMap.set(pid, []);
        pathMap.get(pid).push({ x: i % width, y: (i / width) | 0, value: tiles[i] });
    }

    return Array.from(pathMap.values());
};

const tiles = [
    2, 7, 11, 3,
    6, 15, 15, 15,
    4, 14, 13, 12,
    0, 4, 8, 0
];

const paths = glueTilesIntoPaths(tiles, 4, 4);
console.log("\n=== Result ===");
let pn = 0;
for (const p of paths) {
    console.log(`Path ${pn++} (size=${p.length}): ${p.map(t => `(${t.x},${t.y})[${t.value}]`).join(' → ')}`);
}
console.log("Total:", paths.length);