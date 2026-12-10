import DoubleArrayDeque from "../structures/DoubleArrayDeque.js";

// rotates a 4-bit value
const rotL = (x, n) => ((x << n) | (x >>> (4 - n))) & 0xF;

// Check if adjacent corner bits are different, returns boolean
// This implies that a path continues across an edge, unless it'a
// a border tile.
const bHasBottom = (C) => !!(C & 1) !== !!(C & 2);
const bHasRight  = (C) => !!(C & 2) !== !!(C & 4);
const bHasTop    = (C) => !!(C & 4) !== !!(C & 8);
const bHasLeft   = (C) => !!(C & 8) !== !!(C & 1);

// this version returns a number
const hasBottom = (C) => ( C       & 1) ^ ((C >> 1) & 1);
const hasRight  = (C) => ((C >> 1) & 1) ^ ((C >> 2) & 1);
const hasTop    = (C) => ((C >> 2) & 1) ^ ((C >> 3) & 1);
const hasLeft   = (C) => ((C >> 3) & 1) ^ ( C       & 1);

// Bottom = 1, Right = 2, Top = 4, Left = 8
// idx: [0,  1,  2,  3,  4,  5, 6,  7,  8,  9, 10, 11, 12, 13, 14, 15]
const hasEdges = [0,  9,  3, 10,  6, 15, 5, 12, 12,  5, 15,  6, 10,  3,  9,  0];


export function scanline(cases, cw, ch) {
    let out = [];
    let prevLeft = null;
    let prevTop = new Array(cw).fill(null);
    const count = (new Array(4)).fill(0);

    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const c = cases[y * cw + x];
            if (c === 0 || c === 15) {
                prevLeft = null;
                prevTop[x] = null;
                continue;
            }

            switch (c) {
                case 1:
                case 14: {
                    if (x === 0) {
                        prevLeft = new DoubleArrayDeque();
                        prevLeft.pushFront({ x, y, c, ei: 3 });
                        prevLeft.pushFront({ x, y, c, ei: 0 });
                        out.push(prevLeft);
                    }
                    else {
                        const left_head = prevLeft.peekFront();
                        if (x - left_head.x === 1 && left_head.ei === 1)
                            prevLeft.pushFront({ x, y, c, ei: 0 });
                        else
                            prevLeft.pushBack({ x, y, c, ei: 0 });
                    }

                    prevTop[x] = prevLeft;
                    prevLeft = null;
                    break;
                }
                case 2:
                case 13: {
                    const path = new DoubleArrayDeque();
                    // if (x === cw - 1) {
                        // path.pushBack({ x, y, c, ei: 0 });
                        // path.pushBack({ x, y, c, ei: 1 });
                    // }
                    // else {
                        path.pushBack({ x, y, c, ei: 1 });
                        path.pushBack({ x, y, c, ei: 0 });
                    // }
                    out.push(path);
                    prevLeft = path;
                    prevTop[x] = path;
                    break;
                }
                case 3:
                case 12: {
                    if (x === 0) {
                        prevLeft = new DoubleArrayDeque();
                        prevLeft.pushBack({ x, y, c, ei: 3 });
                        prevLeft.pushBack({ x, y, c, ei: 1 });
                        out.push(prevLeft);
                    }
                    else {
                        const left_head = prevLeft.peekFront();
                        if (x - left_head.x === 1 && left_head.ei ===1)
                            prevLeft.pushFront({ x, y, c, ei: 1 });
                        else
                            prevLeft.pushBack({ x, y, c, ei: 1 });
                    }
                    // prevLeft unchanged
                    prevTop[x] = null;
                    break;
                }
                case 4:
                case 11: {
                    if (y === 0) {
                        prevTop[x] = new DoubleArrayDeque();
                        prevTop[x].pushBack({ x, y, c, ei: 2 });
                        prevTop[x].pushBack({ x, y, c, ei: 1 });
                        out.push(prevTop[x]);
                    }
                    else {
                        const top_head = prevTop[x].peekFront();
                        if (top_head.x === x && top_head.ei === 0)
                            prevTop[x].pushFront({ x, y, c, ei: 1 });
                        else
                            prevTop[x].pushBack({ x, y, c, ei: 1 });
                    }

                    prevLeft = prevTop[x];
                    prevTop[x] = null;
                    break;
                }
                case 5:
                case 10: {
                    let cond = 0;
                    if (x === 0) cond += 1;
                    if (y === 0) cond += 2;

                    switch (cond) {
                        case 0: // x !== 0 && y !== 0
                            if (prevTop[x] !== prevLeft) {
                                mergePaths(prevTop[x], prevLeft, count);
                                prevTop = prevTop.map(v => v === prevLeft ? prevTop[x] : v);
                                const idx = out.indexOf(prevLeft);
                                out.splice(idx, 1);
                            }
                            break;
                        case 1: // x === 0 && y !== 0, left border
                            prevTop[x].pushBack({ x, y, c, ei: 3 });
                            break;
                        case 2: // x !== 0 && y === 0, top border
                            prevLeft.pushBack({ x, y, c, ei: 2 });
                            break;
                        case 3: // x === 0 && y === 0, left top corner
                            const path = new DoubleArrayDeque();
                            path.pushBack({ x, y, c, ei: 3 });
                            path.pushBack({ x, y, c, ei: 2 });
                            out.push(path);
                            break;
                    }

                    const newPath = new DoubleArrayDeque();
                    newPath.pushBack({ x, y, c, ei: 1 });
                    newPath.pushBack({ x, y, c, ei: 0 });
                    out.push(newPath);
                    prevLeft = newPath;
                    prevTop[x] = newPath;
                    break;
                }
                case 6:
                case 9: {
                    if (y === 0) {
                        prevTop[x] = new DoubleArrayDeque();
                        prevTop[x].pushBack({ x, y, c, ei: 0 });
                        prevTop[x].pushBack({ x, y, c, ei: 2 });
                        out.push(prevTop[x]);
                    } else {
                        const top_head = prevTop[x].peekFront();
                        if (top_head.x === x && top_head.y + 1 === y)
                            prevTop[x].pushFront({ x, y, c, ei: 0 });
                        else
                            prevTop[x].pushBack({ x, y, c, ei: 0 });
                    }
                    prevLeft = null;
                    break;
                }
                case 7:
                case 8: {
                    let cond = 0;
                    if (x === 0) cond += 1;
                    if (y === 0) cond += 2;

                    switch (cond) {
                        case 0: // x !== 0 && y !== 0
                            if (prevTop[x] !== prevLeft) {
                                mergePaths(prevTop[x], prevLeft, count);
                                prevTop = prevTop.map(v => v === prevLeft ? prevTop[x] : v);
                                const idx = out.indexOf(prevLeft);
                                out.splice(idx, 1);
                            }
                            break;
                        case 1: // x === 0 && y !== 0, left border
                            if (prevTop[x].peekFront().x === x)
                                prevTop[x].pushFront({ x, y, c, ei: 3 });
                            else
                                prevTop[x].pushBack({x, y, c, ei: 3});
                            break;
                        case 2: // x !== 0 && y === 0, top border
                            if (isAdjacent(prevLeft.peekBack(), { x, y, c, ei: 2 }))
                                prevLeft.pushBack({ x, y, c, ei: 2 });
                            else
                                prevLeft.pushFront({ x, y, c, ei: 2 });
                            // prevLeft.pushBack({ x, y, c, ei: 2 });
                            break;
                        case 3: // x === 0 && y === 0, left top corner
                            const path = new DoubleArrayDeque();
                            path.pushBack({ x, y, c, ei: 2 });
                            path.pushBack({ x, y, c, ei: 3 });
                            out.push(path);
                            break;
                    }

                    prevLeft = null;
                    prevTop[x] = null;
                    break;
                }
            }
        }
    }

    out = out.map(p => p.finish());
    return out;
}

function isAdjacent(top, left) {
    const dx = top.x - left.x;
    const dy = left.y - top.y;
    const c1 = dx === 1;
    const c2 = dy === 1;
    const c3 = left.ei === 1;
    const c4 = top.ei === 0;
    return c1 && c2 && c3 && c4;
}



// 1. A.head, ..., A.tail, B.head, ..., B.tail
// 2. A.head, ..., A.tail, B.tail, ..., B.head
// 3. A.tail, ..., A.head, B.head, ..., B.tail
// 4. A.tail, ..., A.head, B.tail, ..., B.head
function mergePaths(topPath, leftPath, count) {
    const top_head = topPath.peekFront();
    const top_tail = topPath.peekBack();
    const left_head = leftPath.peekFront();
    const left_tail = leftPath.peekBack();

    if (isAdjacent(top_head, left_head)) {
        topPath.pushFront(leftPath.finish()); count[0]++;
    }
    else if (isAdjacent(top_tail, left_head)) {
        topPath.pushBack(leftPath.finish()); count[1]++;
    }
    else if (isAdjacent(top_head, left_tail)) {
        topPath.pushFront(leftPath.finish().reverse()); count[2]++;
    }
    else { // isAdjacent(top_tail, left_tail)
        topPath.pushBack(leftPath.finish().reverse()); count[3]++;
    }

    return topPath;
}

