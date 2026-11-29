import Janus from "../structures/DoubleArrayDeque.js";

// bit 0 = BL, bit 1 = BR, bit 2 = TR, bit 3 = TL   (CCW from BL)
// port  0 = bottom, 1 = right, 2 = top, 3 = left
//
// Saddle convention:
//   case 5  -> left↔bottom, top↔right
//   case 10 -> left↔top,    bottom↔right   (isolates the *set* corners too)

export function scanline(cases, cw, ch) {
    const histo = new Array(16).fill(0);
    const paths  = new Map();   // id -> Janus
    const parent = new Map();   // union-find over ids
    let nextId = 0;

    const newId = () => {
        const id = nextId++;
        paths.set(id, new Janus());
        parent.set(id, id);
        return id;
    };
    const find = (id) => {
        let root = id;
        while (parent.get(root) !== root) root = parent.get(root);
        while (parent.get(id) !== root) {
            const n = parent.get(id);
            parent.set(id, root);
            id = n;
        }
        return root;
    };
    const deque = (id) => paths.get(find(id));

    const isBorder = (port, x, y) => {
        if (port === 0) return y === ch - 1;
        if (port === 1) return x === cw - 1;
        if (port === 2) return y === 0;
        return x === 0;                                  // port 3
    };
    const makeEdge = (x, y, C, port) => ({
        x, y, C, ei: port, open: !isBorder(port, x, y)
    });
    const addEdge = (ref, edge) => {
        const d = deque(ref.id);
        if (ref.atFront) d.pushFront(edge);
        else             d.pushBack(edge);
    };
    const mergeRefs = (r1, r2) => {
        const id1 = find(r1.id), id2 = find(r2.id);
        if (id1 === id2) return;                         // loop closed
        const d1 = paths.get(id1), d2 = paths.get(id2);
        // L part: L's far end -> L's active end
        const a = r1.atFront ? d1.finish().reverse() : d1.finish();
        // T part: T's active end -> T's far end
        const b = r2.atFront ? d2.finish() : d2.finish().reverse();
        paths.set(id1, Janus.concat(a, b));
        parent.set(id2, id1);
    };

    const prev = { left: null, top: [] };
    const isIn  = (p) => p === 2 || p === 3;
    const isOut = (p) => p === 0 || p === 1;

    function connect(p1, p2, ctx) {
        const { x, y, C, L, T } = ctx;
        const getIn = (p) => p === 3 ? L : p === 2 ? T : null;
        const setOut = (p, ref) => {
            if (p === 1) prev.left   = ref;
            else if (p === 0) prev.top[x] = ref;
        };

        // --- both inputs (left↔top) ---
        if (isIn(p1) && isIn(p2)) {
            const r1 = getIn(p1), r2 = getIn(p2);
            if (r1 && r2)      mergeRefs(r1, r2);
            else if (r1)       addEdge(r1, makeEdge(x, y, C, p2)); // p2 at border
            else if (r2)       addEdge(r2, makeEdge(x, y, C, p1));
            else {
                const id = newId(), d = paths.get(id);
                d.pushFront(makeEdge(x, y, C, p1));
                d.pushBack (makeEdge(x, y, C, p2));
            }
            return;
        }

        // --- both outputs (bottom↔right) ---
        if (isOut(p1) && isOut(p2)) {
            const id = newId(), d = paths.get(id);
            d.pushFront(makeEdge(x, y, C, p1));
            d.pushBack (makeEdge(x, y, C, p2));
            if (!isBorder(p1, x, y)) setOut(p1, { id, atFront: true  });
            if (!isBorder(p2, x, y)) setOut(p2, { id, atFront: false });
            return;
        }

        // --- one input, one output ---
        const inPort  = isIn(p1)  ? p1 : p2;
        const outPort = isOut(p1) ? p1 : p2;
        const ref = getIn(inPort);
        if (ref) {
            addEdge(ref, makeEdge(x, y, C, outPort));
            if (!isBorder(outPort, x, y)) setOut(outPort, ref);
        } else {
            const id = newId(), d = paths.get(id);
            d.pushFront(makeEdge(x, y, C, inPort));   // border start
            d.pushBack (makeEdge(x, y, C, outPort));
            if (!isBorder(outPort, x, y)) setOut(outPort, { id, atFront: false });
        }
    }

    function handleCell(x, y, C) {
        histo[C]++;
        const ctx = { x, y, C, L: prev.left, T: prev.top[x] ?? null };
        // consume — the cell owns these slots for the rest of the iteration
        prev.left = null;
        prev.top[x] = null;

        switch (C) {
            case 0:  case 15: break;
            case 1:  case 14: connect(3, 0, ctx); break;
            case 2:  case 13: connect(0, 1, ctx); break;
            case 3:  case 12: connect(3, 1, ctx); break;
            case 4:  case 11: connect(2, 1, ctx); break;
            case 5:           connect(3, 0, ctx);
                              connect(2, 1, ctx); break;
            case 6:  case 9:  connect(2, 0, ctx); break;
            case 7:  case 8:  connect(3, 2, ctx); break;
            case 10:          connect(3, 2, ctx);
                              connect(0, 1, ctx); break;
        }
    }

    for (let y = 0; y < ch; y++)
        for (let x = 0; x < cw; x++)
            handleCell(x, y, cases[y * cw + x]);

    const out = [];
    for (const id of paths.keys())
        if (find(id) === id) out.push(paths.get(id).finish());

    return { histo, out };
}