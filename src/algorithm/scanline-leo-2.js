import DoubleArrayDeque from "../structures/DoubleArrayDeque.js";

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
                        if (x - left_head.x === 1) prev.left.pushFront({ x, y, c, ei: 0 });
                        else prev.left.pushBack({ x, y, c, ei: 0 });
                    }

                    prev.top[x] = prev.left;
                    prev.left = null;
                    break;
                }
                case 2:
                case 13: {
                    const path = new DoubleArrayDeque();
                    if (x === cw - 1) {
                        path.pushBack({ x, y, c, ei: 0 });
                        path.pushBack({ x, y, c, ei: 1 });
                    }
                    else {
                        path.pushBack({ x, y, c, ei: 1 });
                        path.pushBack({ x, y, c, ei: 0 });
                    }
                    out.push(path);
                    prev.left = path;
                    prev.top[x] = path;
                    break;
                }
                case 3:
                case 12: {
                    if (x === 0) {
                        prev.left = new DoubleArrayDeque();
                        prev.left.pushFront({ x, y, c, ei: 3 });
                        prev.left.pushFront({ x, y, c, ei: 1 });
                        out.push(prev.left);
                    }
                    else {
                        const left_head = prev.left.peekFront();
                        if (x - left_head.x === 1) prev.left.pushFront({ x, y, c, ei: 1 });
                        else prev.left.pushBack({ x, y, c, ei: 1 });
                    }
                    prev.top[x] = null;
                    break;
                }
                case 4:
                case 11: {
                    if (y === 0) {
                        prev.top[x] = new DoubleArrayDeque();
                        prev.top[x].pushFront({ x, y, c, ei: 1 });
                        prev.top[x].pushFront({ x, y, c, ei: 2 });
                    }
                    else {
                        const top_head = prev.top[x].peekFront();
                        if (top_head.x === x) prev.top[x].pushFront({ x, y, c, ei: 1 });
                        else prev.top[x].pushBack({ x, y, c, ei: 1 });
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
                        if (top_head.x === x) prev.top[x].pushFront({ x, y, c, ei: 0 });
                        else prev.top[x].pushBack({ x, y, c, ei: 0 });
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
    const c1 = dx === 1;
    const c2 = ((left.ei + 1) & 4) === top.ei;
    const c3 = ((left.ei - 1) & 4) === top.ei;
    return c1 && (c2 || c3);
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