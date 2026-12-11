// svgExport.js — polylines → SVG <path> elements inside a group.
import {RDP} from "./rdp.js";
import Visva from "./visvalingam.js";

// Renders paths (each: [{x,y},...]) into a <g id="level-N"> under parentG.
// Replaces any existing group with that id.
const ns = 'http://www.w3.org/2000/svg';

export function renderPaths(parentG, paths, levelIndex, opts = {}) {
    const doc = parentG.ownerDocument;
    const id = 'level-' + levelIndex;

    // in filter
    paths = paths.filter(p => p.length > 6);

    // Ramer–Douglas–Peucker line simplification
    if (opts.rdp) {
        for (let i = 0; i < paths.length; i++) {
            const path = paths[i];
            // paths[i] = RDP(path, opts.rdp.epsilon);
            paths[i] = Visva(path, Math.floor(path.length/3 + 4));
        }
    }

    // out filter
    paths = paths.filter((p, i) => p.length > 3);

    const old = parentG.querySelector('#' + id);
    if (old) old.remove();

    const g = doc.createElementNS(ns, 'g');
    g.setAttribute('id', id);
    g.setAttribute('fill', 'none');
    g.setAttribute('stroke', opts.stroke ?? '#0f0');
    // g.setAttribute('stroke-width', opts.strokeWidth ?? '0.5');
    // g.setAttribute('vector-effect', 'non-scaling-stroke');

    for (const pts of paths) {
        if (pts.length < 2) continue;
        
        let d = `M${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
            d += `L${pts[i].x} ${pts[i].y}`;
        }

        // glue first and last point if they are close
        const p0 = pts.at(0), p1 = pts.at(-1);
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        if (dist < 2) d += 'z';

        const p = doc.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        // p.setAttribute('vector-effect', 'non-scaling-stroke');
        // p.setAttribute('stroke-width', .5);

        g.appendChild(p);
    }

    parentG.appendChild(g);
}