// mergePaths.js — join two open paths at a caxel, returning the merged path.

// A path is { edges: [[cx,cy,e], ...] }.
// An end is 'head' (edges[0]) or 'tail' (edges[last]).
// Joins pA's endA to pB's endB via crossA and crossB (crossA adjacent to pA's
// joining end, crossB adjacent to pB's).
// Returns { edges }. In the merged edges array, the loose ends are always
// 'head' (from pA's opposite end) and 'tail' (from pB's opposite end).
export function mergeTwoPaths(pA, endA, pB, endB, crossA, crossB) {
    const a = endA === 'tail' ? pA.edges.slice() : pA.edges.slice().reverse();
    const b = endB === 'head' ? pB.edges.slice() : pB.edges.slice().reverse();
    return { edges: a.concat([crossA], [crossB], b) };
}