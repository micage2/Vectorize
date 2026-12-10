import DoubleArrayDeque from "../structures/DoubleArrayDeque.js";


const rotL = (x, n) => ((x << n) | (x >>> (4 - n))) & 0xF;

/*
Possible right neighbors:
 0,  1,  8,  9  ->  0,  2,  4,  6
 2,  3, 10, 11  ->  1,  3,  5,  7
 4,  5, 12, 13  ->  8, 10, 12, 14
 6,  7, 14, 15  ->  9, 11, 13, 15

Possible left neighbors:
 0,  2,  4,  6  ->   0,  1,  8,  9
 1,  3,  5,  7  ->   2,  3, 10, 11
 8, 10, 12, 14  ->   4,  5, 12, 13
 9, 11, 13, 15  ->   6,  7, 14, 15

Possible bottom neighbors:
 0,  4,  8, 12  ->   0,  1,  2,  3
 1,  5,  9, 13  ->   8,  9, 10, 11
 2,  6, 10, 14  ->   4,  5,  6,  7
 3,  7, 11, 15  ->  12, 13, 14, 15

Possible top neighbors:
 0,  1,  2,  3  ->   0,  4,  8, 12 
 8,  9, 10, 11  ->   1,  5,  9, 13
 4,  5,  6,  7  ->   2,  6, 10, 14
12, 13, 14, 15  ->   3,  7, 11, 15
*/

export function scanline(cases, cw, ch) {
    let out = [];
    const prev = { left: null, top: new Array(cw).fill(null) };

    const count = [0, 0, 0, 0];

    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const c = cases[y * cw + x];
            if (c === 0 || c === 15) {
                prev.left = null;
                prev.top[x] = null;
                continue;
            }

            switch (c) {
                case 1:
                case 14: {
                    if (x === 0) {
                        prev.left = new DoubleArrayDeque();
                        prev.left.pushFront({ x, y, c, ei: 3 });
                        prev.left.pushFront({ x, y, c, ei: 0 });
                        out.push(prev.left);
                    }
                    else {
                        const left_head = prev.left.peekFront();
                        if (x - left_head.x === 1 && left_head.ei === 1)
                            prev.left.pushFront({ x, y, c, ei: 0 });
                        else
                            prev.left.pushBack({ x, y, c, ei: 0 });
                    }

                    prev.top[x] = prev.left;
                    prev.left = null;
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
                    prev.left = path;
                    prev.top[x] = path;
                    break;
                }
                case 3:
                case 12: {
                    if (x === 0) {
                        prev.left = new DoubleArrayDeque();
                        prev.left.pushBack({ x, y, c, ei: 3 });
                        prev.left.pushBack({ x, y, c, ei: 1 });
                        out.push(prev.left);
                    }
                    else {
                        const left_head = prev.left.peekFront();
                        if (x - left_head.x === 1 && left_head.ei ===1)
                            prev.left.pushFront({ x, y, c, ei: 1 });
                        else
                            prev.left.pushBack({ x, y, c, ei: 1 });
                    }
                    // prev.left unchanged
                    prev.top[x] = null;
                    break;
                }
                case 4:
                case 11: {
                    if (y === 0) {
                        prev.top[x] = new DoubleArrayDeque();
                        prev.top[x].pushBack({ x, y, c, ei: 2 });
                        prev.top[x].pushBack({ x, y, c, ei: 1 });
                        out.push(prev.top[x]);
                    }
                    else {
                        const top_head = prev.top[x].peekFront();
                        if (top_head.x === x && top_head.ei === 0)
                            prev.top[x].pushFront({ x, y, c, ei: 1 });
                        else
                            prev.top[x].pushBack({ x, y, c, ei: 1 });
                    }

                    prev.left = prev.top[x];
                    prev.top[x] = null;
                    break;
                }
                case 5:
                case 10: {
                    let cond = 0;
                    if (x === 0) cond += 1;
                    if (y === 0) cond += 2;

                    switch (cond) {
                        case 0: // x !== 0 && y !== 0
                            if (prev.top[x] !== prev.left) {
                                mergePaths(prev.top[x], prev.left, count);
                                prev.top = prev.top.map(v => v === prev.left ? prev.top[x] : v);
                                const idx = out.indexOf(prev.left);
                                out.splice(idx, 1);
                            }
                            break;
                        case 1: // x === 0 && y !== 0, left border
                            prev.top[x].pushBack({ x, y, c, ei: 3 });
                            break;
                        case 2: // x !== 0 && y === 0, top border
                            prev.left.pushBack({ x, y, c, ei: 2 });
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
                    prev.left = newPath;
                    prev.top[x] = newPath;
                    break;
                }
                case 6:
                case 9: {
                    if (y === 0) {
                        prev.top[x] = new DoubleArrayDeque();
                        prev.top[x].pushBack({ x, y, c, ei: 0 });
                        prev.top[x].pushBack({ x, y, c, ei: 2 });
                        out.push(prev.top[x]);
                    } else {
                        const top_head = prev.top[x].peekFront();
                        if (top_head.x === x && top_head.y + 1 === y)
                            prev.top[x].pushFront({ x, y, c, ei: 0 });
                        else
                            prev.top[x].pushBack({ x, y, c, ei: 0 });
                    }
                    prev.left = null;
                    break;
                }
                case 7:
                case 8: {
                    let cond = 0;
                    if (x === 0) cond += 1;
                    if (y === 0) cond += 2;

                    switch (cond) {
                        case 0: // x !== 0 && y !== 0
                            if (prev.top[x] !== prev.left) {
                                mergePaths(prev.top[x], prev.left, count);
                                prev.top = prev.top.map(v => v === prev.left ? prev.top[x] : v);
                                const idx = out.indexOf(prev.left);
                                out.splice(idx, 1);
                            }
                            break;
                        case 1: // x === 0 && y !== 0, left border
                            if (prev.top[x].peekFront().x === x)
                                prev.top[x].pushFront({ x, y, c, ei: 3 });
                            else
                                prev.top[x].pushBack({x, y, c, ei: 3});
                            break;
                        case 2: // x !== 0 && y === 0, top border
                            if (isAdjacent(prev.left.peekBack(), { x, y, c, ei: 2 }))
                                prev.left.pushBack({ x, y, c, ei: 2 });
                            else
                                prev.left.pushFront({ x, y, c, ei: 2 });
                            // prev.left.pushBack({ x, y, c, ei: 2 });
                            break;
                        case 3: // x === 0 && y === 0, left top corner
                            const path = new DoubleArrayDeque();
                            path.pushBack({ x, y, c, ei: 2 });
                            path.pushBack({ x, y, c, ei: 3 });
                            out.push(path);
                            break;
                    }

                    prev.left = null;
                    prev.top[x] = null;
                    break;
                }
            }
        }
    }

    console.log(count);

    out = out.map(p => p.finish());
    return out;
}

function isAdjacent(top, left) {
    const dx = top.x - left.x;
    const dy = left.y - top.y;
    const c1 = dx === 1;
    const c2 = dy === 1;
    const c3 = ((left.ei + 1) & 4) === top.ei;
    const c3a = left.ei === 1;
    const c4 = ((left.ei - 1) & 4) === top.ei;
    const c4a = top.ei === 0;
    // return c2 && (c3 || c4);
    // return c1 && (c3 || c4);
    // return c1 && c2 && (c3 || c4);
    // return c1 && c2;
    // return c1 && c2 && (c3a || c4a);
    return c1 && c2 && c3a && c4a;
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

    function pos(edge) {
        switch (edge.ei) {
            case 0: return { x: .5, y: 1 };
            case 1: return { x: 1, y: .5 };
            case 2: return { x: .5, y: 0 };
            case 3: return { x: 0, y: .5 };
        }
    }
}

/*
tile_map = [
    [2, 7, 11, 3],
    [6, 15, 15, 15],
    [4, 14, 13, 12],
    [0, 4, 8, 0]
]

line 0: [
    [{ x: 0, y: 0, c: 2 }, { x: 1, y: 0, c: 7 }],
    [{ x: 2, y: 0, c: 11 }, { x: 3, y: 0, c: 3 }]
],
line 1: [
    [{ x: 0, y: 1, c: 6 }, { x: 0, y: 0, c: 2 }, { x: 1, y: 0, c: 7 }], 
    [{ x: 2, y: 0, c: 11 }, { x: 3, y: 0, c: 3 }]
],
line 2: [
    [{ x: 1, y: 2, c: 14 }, { x: 0, y: 2, c: 4 }, { x: 0, y: 1, c: 6 }, { x: 0, y: 0, c: 2 }, { x: 1, y: 0, c: 7 }],
    [{ x: 2, y: 0, c: 11 }, { x: 3, y: 0, c: 3 }],
    [{ x: 2, y: 2, c: 13 }, { x: 3, y: 2, c: 12 }],
],

before merge at (2, 3) by tile 8 (has top an left connector):
line 3: [
    [{ x: 1, y: 3, c: 4 }, { x: 1, y: 2, c: 14 }, { x: 0, y: 2, c: 4 }, { x: 0, y: 1, c: 6 }, { x: 0, y: 0, c: 2 }, { x: 1, y: 0, c: 7 }],
    [{ x: 2, y: 0, c: 11 }, { x: 3, y: 0, c: 3 }],
    [{ x: 2, y: 2, c: 13 }, { x: 3, y: 2, c: 12 }],
],

after merge at (2, 3) by tile 8:
line 3: [
    [{ x: 3, y: 2, c: 12 }, { x: 2, y: 2, c: 13 }, { x: 2, y: 3, c: 8 }, { x: 1, y: 3, c: 4 }, { x: 1, y: 2, c: 14 }, { x: 0, y: 2, c: 4 }, { x: 0, y: 1, c: 6 }, { x: 0, y: 0, c: 2 }, { x: 1, y: 0, c: 7 }],
    [{ x: 2, y: 0, c: 11 }, { x: 3, y: 0, c: 3 }],
],
*/