// chainSegments.js — unordered segments → ordered polylines.

// Input: [{ax,ay,bx,by}], quantization eps for endpoint matching.
// Output: array of [{x,y},...] polylines (closed loops repeat first point at end).
export function chainSegments(segs, eps = 1e-6) {
    const key = (x, y) => `${Math.round(x / eps)}|${Math.round(y / eps)}`;

    // Map from endpoint key → list of {segIdx, end: 'a'|'b'}
    const byPoint = new Map();
    segs.forEach((s, i) => {
        for (const end of ['a', 'b']) {
            const k = key(s[end + 'x'], s[end + 'y']);
            if (!byPoint.has(k)) byPoint.set(k, []);
            byPoint.get(k).push({ segIdx: i, end });
        }
    });

    const used = new Uint8Array(segs.length);
    const paths = [];

    for (let start = 0; start < segs.length; start++) {
        if (used[start]) continue;

        const s = segs[start];
        used[start] = 1;
        const pts = [{ x: s.ax, y: s.ay }, { x: s.bx, y: s.by }];

        // Walk forward from `tail`.
        let tail = pts[pts.length - 1];
        while (true) {
            const cand = nextAt(byPoint, key(tail.x, tail.y), used);
            if (!cand) break;
            const seg = segs[cand.segIdx];
            used[cand.segIdx] = 1;
            const nextPt = cand.end === 'a'
                ? { x: seg.bx, y: seg.by }
                : { x: seg.ax, y: seg.ay };
            pts.push(nextPt);
            tail = nextPt;
            if (samePt(tail, pts[0])) break; // closed
        }

        // Walk backward from `head` (only if not already closed).
        if (!samePt(tail, pts[0])) {
            let head = pts[0];
            while (true) {
                const cand = nextAt(byPoint, key(head.x, head.y), used);
                if (!cand) break;
                const seg = segs[cand.segIdx];
                used[cand.segIdx] = 1;
                const nextPt = cand.end === 'a'
                    ? { x: seg.bx, y: seg.by }
                    : { x: seg.ax, y: seg.ay };
                pts.unshift(nextPt);
                head = nextPt;
            }
        }

        paths.push(pts);
    }

    return paths;
}

// Finds an unused segment touching the given point.
function nextAt(byPoint, k, used) {
    const list = byPoint.get(k);
    if (!list) return null;
    for (const c of list) if (!used[c.segIdx]) return c;
    return null;
}

// Float-tolerant point equality.
function samePt(a, b) {
    return Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
}