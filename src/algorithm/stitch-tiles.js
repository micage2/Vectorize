// stitchTiles.js — merge per-tile open paths into global paths.

// tileGrid = { tiles: [{tx, ty, tw, th, closed, open}], tileSize }
// Each open path: { path: [{x,y},...], ends: [{side,pos}, {side,pos}] }
// Returns array of merged paths, each [{x,y},...].
export function stitchTiles(tileGrid) {
    const { tiles, tileSize: S } = tileGrid;

    const out = [];
    const paths = [];
    const endRecords = [];
    const keyToEnds = new Map();

    for (const t of tiles) {
        for (const p of t.closed) out.push(p);
        for (const o of t.open) {
            const pid = paths.length;
            paths.push(o.path);
            for (let which = 0; which < 2; which++) {
                const key = edgeKey(t, o.ends[which], S);
                const rec = { pathId: pid, which, key };
                endRecords.push(rec);
                if (!keyToEnds.has(key)) keyToEnds.set(key, []);
                keyToEnds.get(key).push(rec);
            }
        }
    }

    // Match ends pairwise on key.
    const partner = new Map();
    for (const rec of endRecords) {
        const selfKey = rec.pathId + ':' + rec.which;
        if (partner.has(selfKey)) continue;
        const candidates = keyToEnds.get(rec.key) || [];
        for (const other of candidates) {
            const otherKey = other.pathId + ':' + other.which;
            if (other.pathId === rec.pathId && other.which === rec.which) continue;
            if (partner.has(otherKey)) continue;
            partner.set(selfKey, otherKey);
            partner.set(otherKey, selfKey);
            break;
        }
    }

    let unmatched = 0;
    for (const rec of endRecords) {
        if (!partner.has(rec.pathId + ':' + rec.which)) unmatched++;
    }
    console.log('stitch unmatched:', unmatched, 'of', endRecords.length,
        '| open paths:', paths.length);

    // Walk chains of matched paths.
    const visitedPaths = new Set();
    for (let pid = 0; pid < paths.length; pid++) {
        if (visitedPaths.has(pid)) continue;
        const chain = buildChain(pid, partner, paths, visitedPaths);
        const merged = concatChain(chain, paths, partner);
        if (merged.length >= 2) out.push(merged);
    }

    return out;
}

// Builds a linear chain of pathIds starting from pid, following partner links.
function buildChain(pid, partner, paths, visited) {
    const forward = [pid];
    visited.add(pid);
    let cur = pid, side = 1;
    while (true) {
        const pkey = partner.get(cur + ':' + side);
        if (!pkey) break;
        const [nextPidStr, nextSideStr] = pkey.split(':');
        const nextPid = +nextPidStr, nextSide = +nextSideStr;
        if (visited.has(nextPid)) break;
        forward.push(nextPid);
        visited.add(nextPid);
        cur = nextPid;
        side = 1 - nextSide;
    }

    const backward = [];
    cur = pid; side = 0;
    while (true) {
        const pkey = partner.get(cur + ':' + side);
        if (!pkey) break;
        const [prevPidStr, prevSideStr] = pkey.split(':');
        const prevPid = +prevPidStr, prevSide = +prevSideStr;
        if (visited.has(prevPid)) break;
        backward.unshift(prevPid);
        visited.add(prevPid);
        cur = prevPid;
        side = 1 - prevSide;
    }

    return backward.concat(forward);
}

// Concatenates a chain of paths, orienting the first path and each subsequent
// path so each junction is head-to-tail.
function concatChain(chain, paths, partner) {
    if (chain.length === 0) return [];

    // Orient the first path so its exit toward chain[1] is at its end 1.
    const first = chain[0];
    let startReversed = false;
    if (chain.length >= 2) {
        const second = chain[1];
        let firstOutSide = -1;
        for (const s of [0, 1]) {
            const pkey = partner.get(first + ':' + s);
            if (!pkey) continue;
            const [nPidStr] = pkey.split(':');
            if (+nPidStr === second) { firstOutSide = s; break; }
        }
        if (firstOutSide === 0) startReversed = true;
    }

    const result = startReversed
        ? [...paths[first]].reverse()
        : [...paths[first]];

    for (let i = 1; i < chain.length; i++) {
        const prev = chain[i - 1];
        const next = chain[i];

        // Find the pairing between prev and next.
        let prevExitSide = -1, nextEntrySide = -1;
        for (const s of [0, 1]) {
            const pkey = partner.get(prev + ':' + s);
            if (!pkey) continue;
            const [nPidStr, nSideStr] = pkey.split(':');
            if (+nPidStr === next) { prevExitSide = s; nextEntrySide = +nSideStr; break; }
        }

        if (prevExitSide === -1) {
            // Chain broke; append without orientation. (Should not happen in a
            // well-formed chain — log if it does.)
            console.warn('concat: chain break at', i, prev, '→', next);
            result.push(...paths[next]);
            continue;
        }

        // If we've been consistent, prev should exit at end 1 here. If not, the
        // accumulated result ends at the wrong end; reverse it.
        if (prevExitSide === 0) {
            result.reverse();
        }

        // Orient next so its entry side is at its start.
        const nextPath = paths[next];
        const oriented = nextEntrySide === 0
            ? [...nextPath]
            : [...nextPath].reverse();

        // Drop duplicate junction point and append.
        result.pop();
        result.push(...oriented);
    }

    return result;
}

// Computes the global edge key for a loose end.
// Matches across tile borders: E of tile (tx,ty) at pos == W of (tx+1,ty) at pos.
function edgeKey(tile, end, S) {
    const baseX = tile.tx * S, baseY = tile.ty * S;
    switch (end.side) {
        case 'E': return `V|${baseX + S}|${baseY + end.pos}`;
        case 'W': return `V|${baseX}|${baseY + end.pos}`;
        case 'S': return `H|${baseX + end.pos}|${baseY + S}`;
        case 'N': return `H|${baseX + end.pos}|${baseY}`;
    }
}