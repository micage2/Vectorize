import Janus from "../structures/DoubleArrayDeque.js";

export function scanline(cases, cw, ch) {
    const closedPaths = [];
    const prev = { left: null, top: new Array(cw).fill(null) };

    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const c = cases[y * cw + x];
            if (c === 0 || c === 15) {
                prev.left = null;
                prev.top[x] = null;
                continue;
            }

            let path = null;
            let newPath = null;
            const isRightBoundary = (x === cw - 1);
            const isBottomBoundary = (y === ch - 1);

            switch (c) {
                case 1:
                case 14: {
                    path = prev.left;
                    const eB = { x, y, c, ei: 0, closed: isBottomBoundary };
                    path.pushBack(eB);
                    prev.left = null;
                    prev.top[x] = path;
                    break;
                }
                case 2:
                case 13: {
                    const eR = { x, y, c, ei: 1, closed: isRightBoundary };
                    const eB = { x, y, c, ei: 0, closed: isBottomBoundary };
                    path = new Janus();
                    path.pushBack(eR);
                    path.pushBack(eB);
                    if (path.peekFront().closed && path.peekBack().closed) closedPaths.push(path);
                    prev.left = path;
                    prev.top[x] = path;
                    break;
                }
                case 3:
                case 12: {
                    path = prev.left;
                    const eR = { x, y, c, ei: 1, closed: isRightBoundary };
                    path.pushBack(eR);
                    prev.left = path;
                    prev.top[x] = null;
                    break;
                }
                case 4:
                case 11: {
                    path = prev.top[x];
                    const eR = { x, y, c, ei: 1, closed: isRightBoundary };
                    path.pushBack(eR);
                    prev.left = path;
                    prev.top[x] = null;
                    break;
                }
                case 5:
                case 10: {
                    const eT = { x, y, c, ei: 2 };
                    const eL = { x, y, c, ei: 3 };
                    const merged = mergePaths(prev.top[x], prev.left, eT, eL);

                    const eR = { x, y, c, ei: 1, closed: isRightBoundary };
                    const eB = { x, y, c, ei: 0, closed: isBottomBoundary };
                    newPath = new Janus();
                    newPath.pushBack(eR);
                    newPath.pushBack(eB);
                    if (newPath.peekFront().closed && newPath.peekBack().closed) closedPaths.push(newPath);

                    prev.left = merged;
                    prev.top[x] = newPath;
                    break;
                }
                case 6:
                case 9: {
                    path = prev.top[x];
                    const eB = { x, y, c, ei: 0, closed: isBottomBoundary };
                    path.pushBack(eB);
                    prev.left = null;
                    prev.top[x] = path;
                    break;
                }
                case 7:
                case 8: {
                    const eT = { x, y, c, ei: 2 };
                    const eL = { x, y, c, ei: 3 };
                    const merged = mergePaths(prev.top[x], prev.left, eT, eL);
                    if (merged.peekFront().closed && merged.peekBack().closed) closedPaths.push(merged);
                    prev.left = null;
                    prev.top[x] = null;
                    break;
                }
            }
        }
    }
    return closedPaths;
}

function mergePaths(topPath, leftPath, eT, eL) {
    let t = topPath;
    if (t.peekFront() && isAdjacent(t.peekFront(), eL)) {
        t.pushFront(eL);
    } else {
        t.pushBack(eL);
    }

    let l = leftPath;
    l.pushBack(eT);

    return Janus.concat(t.finish(), l.finish());
}

function isAdjacent(edge, target) {
    return edge.x === target.x && Math.abs(edge.y - target.y) === 1;
}
