// svgExport.js — polylines → SVG <path> elements inside a group.

// Renders paths (each: [{x,y},...]) into a <g id="level-N"> under parentG.
// Replaces any existing group with that id.
const ns = 'http://www.w3.org/2000/svg';

export function renderPaths(parentG, paths, levelIndex, opts = {}) {
    const doc = parentG.ownerDocument;
    const id = 'level-' + levelIndex;

    // for (let i = 0; i < 7; i++) {
    //     if (levelMask & i) {}
    // }

    const old = parentG.querySelector('#' + id);
    if (old) old.remove();

    const g = doc.createElementNS(ns, 'g');
    g.setAttribute('id', id);
    g.setAttribute('fill', 'none');
    g.setAttribute('stroke', opts.stroke ?? '#0f0');
    g.setAttribute('stroke-width', opts.strokeWidth ?? '0.5');
    g.setAttribute('vector-effect', 'non-scaling-stroke');

    for (const pts of paths) {
        if (pts.length < 2) continue;
        let d = `M${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) d += `L${pts[i].x} ${pts[i].y}`;

        const p0 = pts.at(0), p1 = pts.at(-1);
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        if (dist < 1.4) d += 'z';

        const p = doc.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('vector-effect', 'non-scaling-stroke');

        // const circle = doc.createElementNS(ns, 'circle');
        // circle.setAttribute('cx', 16);
        // circle.setAttribute('cy', 16);
        // circle.setAttribute('r', 12.5);
        // circle.setAttribute('stroke', '#fff');
        // circle.setAttribute('vector-effect', 'non-scaling-stroke');
        // g.appendChild(circle);

        g.appendChild(p);
    }

    parentG.appendChild(g);
}