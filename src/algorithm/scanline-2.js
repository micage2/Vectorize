// scanline.js — trace contours row by row.
import Janus from "../structures/DoubleArrayDeque.js"

const janus = new Janus();
janus.pushFront("Jan");
janus.pushBack("Feb");
janus.pushBack("March");
janus.pushBack("April");
janus.pushFront("Dec");
janus.pushBack("May");
const months = janus.finish();
console.log(months);


const edges = [3, 6, 12, 9];
function isEdgeSet(C, edgeIndex) {
    const bits = edges[edgeIndex];
    return (C & bits) !== 0 && (C & bits) !== bits;
}

// const intersections = new Array(16);
// for (let i = 0; i < 16; i++) {
//     for (let e = 0; e < 4; e++) {
//         if (isEdgeSet(i, e)) { intersections[i].push(e); }
//     }
// }

// pre-calculated edge intersections
const I = [
    [], [ 0, 3 ], [ 0, 1 ], [ 1, 3 ],               // 0, 1, 2, 3
    [ 1, 2 ], [ 0, 1, 2, 3 ], [ 0, 2 ], [ 2, 3 ],   // 4, 5, 6, 7
    [ 2, 3 ], [ 0, 2 ], [ 0, 1, 2, 3 ], [ 1, 2 ],   // 8, 9, 10, 11
    [ 1, 3 ], [ 0, 1 ], [ 0, 3 ], []                // 12, 13, 14, 15
];

export function scanline(cases, cw, ch) {
    console.log(`#cases: ${cases.length}`, "w", cw, "h", ch);

    const histo = new Array(16).fill(0);
    const out = [];
    const prev = { left: null, top: [] };

    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const C = cases[y * cw + x];

            handleCaxel({ x, y, C }, prev);
        }
    }

    return { histo, out: [] };

    // not used
    function addSegment(path, cax) {
        const intersections = I[cax.C];
        const head = path.peekFront();
        const tail = path.peekBack();
        // look for head or tail matching
    }

    function mergePaths(p1, p2) {
        const p = Janus.concat(p1.finish(), p2.finish());
        const idx1 = out.indexOf(p1);
        const idx2 = out.indexOf(p2);
        out[idx2] = p;
        out.splice(idx1, 1);
    }

    // starter create a new path
    // x-follower are always pushed back
    // for y-follower we have to check front and back entry
    // merger connect two possibly distinct paths
    // things to check for each caxel:
    // 1. is it a border caxel?
    // 2. what to put to prev?
    // 3. create new path or use existing
    // 4. insert to back or front?
    function handleCaxel(caxel, prev) {
        const C = caxel.C;
        const x = caxel.x;
        const y = caxel.y;
        histo[C]++;

        if (C === 0 || C === 15) return;

        // x-follower, open at bottom(0)
        else if (C === 1 || C === 14) {
            if (x === 0) {
                const janus = new Janus();
                janus.pushFront({ ...caxel, ei: 3, open: false });
                janus.pushBack({ ...caxel, ei: 0, open: true });
                prev.top.push({ x, path: janus });
                out.push(janus);
            }
            else {
                if(y === ch - 1) {
                    prev.left.pushBack({ ...caxel, ei: 0, open: false });
                }
                else {
                    prev.left.pushBack({ ...caxel, ei: 0, open: true });
                    prev.top.push({ x, path: prev.left });
                }
            }
        }

        // starter, open at bottom(0) and right(1)
        else if (C === 2 || C === 13) {
            const janus = new Janus();
            janus.pushFront({ ...caxel, ei: 0, open: true });
            janus.pushBack({ ...caxel, ei: 1, open: true });
            prev.top.push({x, path: janus});
            prev.left = janus;
            out.push(janus);
        }

        // x-follower, open at right(1)
        else if (C === 3 || C === 12) {
            if (x === 0) {
                // left map border -> close left edge
                const janus = new Janus();
                janus.pushFront({ ...caxel, ei: 3, open: false });
                janus.pushBack({ ...caxel, ei: 1, open: true });
                out.push(janus);
                prev.left = janus;
            }
            else {
                prev.left.pushBack({ ...caxel, ei: 1, open: x !== cw - 1 });
                // prev.left does not change
            }
        }

        // y-follower, open at right(1)
        else if (C === 4 || C === 11) {
            const janus_top = prev.top.find(v => v.x === x);

            if (x === 0) { // left map border
            }
            else {
                if (y === ch - 1) {
    
                }
                else { // interior

                }
            }
        }

        // x-follower, y-follower, open at right(1) and bottom(0)
        else if (C === 5) {
            const janus_top = prev.top.find(v => v.x === x).path;

            prev.top.push({x, path: prev.left});
            prev.left = janus_top;
        }

        // y-follower, open at bottom(0), starter for y == 0
        else if (C === 6 || C === 9) {
            prev.top.push({x, path: janus});
            if (y === 0) {
                const janus = new Janus();
                janus.pushFront({ x, y, C, ei: 2, open: false });
                janus.pushBack({ x, y, C, ei: 0, open: true });
                prev.top.push({ x, path: janus });
                out.push(janus);
            }
            else {
                const janus_top = prev.top.find(v => v.x === x).path;
                const head = janus_top.peekFront();
                const tail = janus_top.peekBack();
                if (head.x === x) {
                    janus_top.pushFront({ x, y, C, ei: 0, open: y === ch - 1 })
                }
                else {
                    janus_top.pushBack({ x, y, C, ei: 0, open: y === ch - 1 })                    
                }
            }
        }

        // merger
        else if (C === 7 || C === 8) {
            if (x===0) {}
            const janus_top = prev.top.find(v => v.x === x).path;
            prev.left.pushBack({ x, y, C, ei: 2, open: true })

            const head = janus_top.peekFront();
            if (head.x === x) {
                janus_top.pushFront({ x, y, C, ei: 2, open: true })
            } else {
                janus_top.pushBack({ x, y, C, ei: 2, open: true });
            }
            mergePaths(janus_top, prev.left);
        }

        // merger and starter
        else if (C === 10) {
            // handle merge
            const janus_top = prev.top.find(v => v.x === x);
            prev.left.pushBack({ x, y, C, ei: 2, open: false })

            const head = janus_top.peekFront();
            if (head.x === x) {
                janus_top.pushFront({ x, y, C, ei: 2, open: false })
            } else {
                janus_top.pushBack({ x, y, C, ei: 2, open: false });
            }
            mergePaths(janus_top, prev.left);

            // handle fresh start
            const janus = new Janus();
            janus.pushFront({ x, y, C, ei: 2, open: false });
            janus.pushBack({ x, y, C, ei: 0, open: true });
            prev.left = janus;
            prev.top.push({ x, path: janus });
            out.push(janus);
        }

    }
}