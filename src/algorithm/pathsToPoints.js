// pathsToPoints.js
//
// paths   : output of scanline() — array of paths, each an array of edges {x,y,s}
// pixels  : flat array (length pw*ph) of grey values, index = py*pw + px
// pw, ph  : pixel map dimensions  (pw = cw+1, ph = ch+1)
// iso     : the iso-level used to build the case map
//
// Returns : array of polylines; each polyline = array of {x, y} in PIXEL coordinates.

export function pathsToPoints(paths, pixels, pw, ph, iso) {
    const out = [];
    for (const edges of paths) {
        const poly = [];
        for (let i = 0; i < edges.length; i++) {
            const e = edges[i];
            const vertex = edgeToVertex(e, pixels, pw, ph, iso);
            poly.push(vertex);
        }
        out.push(poly);
    }
    return out;
}

function edgeToVertex(e, pixels, pw, ph, iso) {
    const { x, y, ei } = e;
    // caxel corners in pixel coords:  
    // BL=(x,y)  BR=(x+1,y)  TR=(x+1,y+1)  TL=(x,y+1)
    let ax, ay, bx, by;
    switch (ei) {
        case 0: ax = x; ay = y + 1; bx = x + 1; by = y + 1; break; // bottom
        case 1: ax = x + 1; ay = y; bx = x + 1; by = y + 1; break; // right
        case 2: ax = x; ay = y; bx = x + 1; by = y; break; // top
        case 3: ax = x; ay = y; bx = x; by = y + 1; break; // left
        default: throw new Error('bad side ' + ei);
    }
    const va = pixels[ay * pw + ax];
    const vb = pixels[by * pw + bx];
    const denom = vb - va;
    const t = denom === 0 ? 0.5 : (iso - va) / denom;
    return {
        x: ax + t * (bx - ax),
        y: ay + t * (by - ay),
    };
}

function _edgeToVertex(e, pixels, pw, ph, iso) {
    const { x, y, ei } = e;
    // caxel corners in pixel coords:  
    // BL=(x,y)  BR=(x+1,y)  TR=(x+1,y+1)  TL=(x,y+1)
    let ax, ay, bx, by;
    switch (ei) {
        case 0: return {x: x + .5, y: y +  1}; // bottom
        case 1: return {x: x +  1, y: y + .5}; // right
        case 2: return {x: x + .5, y: y     }; // top
        case 3: return {x: x     , y: y + .5}; // left
    }
}

// same geometric edge = the shared boundary between two adjacent caxels
function sameGeomEdge(a, b) {
    // same caxel -> never the same geometric edge (different sides)
    if (a.x === b.x && a.y === b.y) return false;
    // adjacent horizontally: a is right of one, b is left of the other (or vice versa)
    if (a.y === b.y) {
        if (a.x + 1 === b.x && a.s === 1 && b.s === 3) return true;
        if (b.x + 1 === a.x && b.s === 1 && a.s === 3) return true;
    }
    // adjacent vertically: bottom/top pair
    if (a.x === b.x) {
        if (a.y + 1 === b.y && a.s === 0 && b.s === 2) return true;
        if (b.y + 1 === a.y && b.s === 0 && a.s === 2) return true;
    }
    return false;
}