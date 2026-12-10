const glueTilesIntoPaths = (tiles, width, height) => {
    const hasBottom = (C) => !!(C & 1) !== !!(C & 2);
    const hasRight = (C) => !!(C & 2) !== !!(C & 4);
    const hasTop = (C) => !!(C & 4) !== !!(C & 8);
    const hasLeft = (C) => !!(C & 1) !== !!(C & 8);

    const n = width * height;
    const parent = new Int32Array(n);
    const rank = new Int8Array(n);
    for (let i = 0; i < n; i++) parent[i] = i;

    const find = (i) => {
        while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
        return i;
    };

    const union = (i, j) => {
        let ri = find(i), rj = find(j);
        if (ri === rj) return;
        if (rank[ri] < rank[rj]) { parent[ri] = rj; }
        else if (rank[ri] > rank[rj]) { parent[rj] = ri; }
        else { parent[rj] = ri; rank[ri]++; }
    };

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            const tile = tiles[idx];

            if (x > 0) {
                const leftTile = tiles[idx - 1];
                if (hasRight(leftTile) && hasLeft(tile)) {
                    union(idx - 1, idx);
                }
            }

            if (y > 0) {
                const topTile = tiles[idx - width];
                if (hasBottom(topTile) && hasTop(tile)) {
                    union(idx - width, idx);
                }
            }
        }
    }

    const pathMap = new Map();
    for (let i = 0; i < n; i++) {
        const root = find(i);
        if (!pathMap.has(root)) pathMap.set(root, []);
        pathMap.get(root).push({
            x: i % width,
            y: (i / width) | 0,
            value: tiles[i]
        });
    }

    return Array.from(pathMap.values());
};

// Quick test
const grid = [
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12],
    [13, 14, 15, 0],
];
const h = grid.length, w = grid[0].length;
const tiles = new Uint8Array(h * w);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tiles[y * w + x] = grid[y][x];

// const paths = glueTilesIntoPaths(tiles, w, h);
// console.log(JSON.stringify(paths, null, 2));

const tiles2 = [
    2,  7, 11, 3,
    6, 15, 15, 15,
    4, 14, 13, 12,
    0,  4,  8,  0
];
const paths2 = glueTilesIntoPaths(tiles2, 4, 4);
console.log(JSON.stringify(paths2, null, 2));

