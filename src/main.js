// main.js — entry point: pipeline + view wiring.

import { computeLevels, posterize } from './pipeline.js';
import { drawImage, drawField, drawLevelIndex, drawCaseBuffer, drawSegments } from './render.js';
import { buildCaseBuffer } from './buildCaseBuffer.js';
import { ViewState } from './viewState.js';
import { CanvasView } from './canvasView.js';
import { SvgView } from './svgView.js';
import { PANEL } from './config.js';
import { getSource, SOURCE_NAMES } from './source.js';
import { marchingSquares } from './algorithm/marchingSquares.js';
import { chainSegments } from './algorithm/chainSegments.js';
import { renderPaths } from './algorithm/svgExport.js';
import { traceContours } from './algorithm/traceContours1.js';
import { tileContours } from './algorithm/tileContours.js';
// import { scanline } from './algorithm/scanline-2.js';
// import { scanline } from './algorithm/scanline-4.js';
// import { scanline } from './algorithm/scanline-5.js';
import { scanline } from './algorithm/scanline-leo-3.js';
import { pathsToPoints } from './algorithm/pathsToPoints.js';
import { SourceSelector } from './SourceSelector.js';

function logRegion(cases, cw, ch, x0, y0, x1, y1) {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    x1 = Math.min(cw - 1, x1); y1 = Math.min(ch - 1, y1);

    // header: column indices
    let header = '    ';
    for (let x = x0; x <= x1; x++) header += String(x).padStart(4);
    console.log(header);

    for (let y = y0; y <= y1; y++) {
        let line = String(y).padStart(3) + ' ';
        for (let x = x0; x <= x1; x++) {
            const c = cases[y * cw + x];
            line += String(c).padStart(4);
        }
        console.log(line);
    }
}

function logSubArray(cases, W, H) {
    for (let i = 0; i < W; i++) {
        console.log(i, cases.subarray(i * W, i * W + W).join(' '));
    }
}

const resX = 480, resY = 480;

const selector = new SourceSelector({
    parent: document.body,
    sources: SOURCE_NAMES,
    onSelect: async (src) => {
        const source = await getSource(src);
        main(source);
    }
});

function main({field, w, h, img}) {
    const { boundaries } = computeLevels(field);
    const levelIdx = posterize(field, boundaries);

    // --- A: source, toggleable rgb / grey ---
    const aCanvas = document.getElementById(PANEL.A.id);
    const aCtx = aCanvas.getContext('2d');
    const aView = new ViewState(resX, resY, w, h);
    aView.reset();
    let aMode = 'rgb';
    const aDraw = v => (aMode === 'rgb' && img)
        ? drawImage(aCtx, img, w, h, v)
        : drawField(aCtx, field, w, h, v);
    new CanvasView(aCanvas, aView, aDraw);
    aDraw(aView);

    const aBtn = document.getElementById('a-toggle');
    aBtn.onclick = () => {
        aMode = aMode === 'rgb' ? 'grey' : 'rgb';
        aBtn.textContent = aMode;
        aDraw(aView);
    };

    // --- B: posterized levels ---
    const bCanvas = document.getElementById(PANEL.B.id);
    const bCtx = bCanvas.getContext('2d');
    const bView = new ViewState(resX, resY, w, h);
    bView.reset();
    const bDraw = v => drawLevelIndex(bCtx, levelIdx, w, h, boundaries.length + 1, v);
    new CanvasView(bCanvas, bView, bDraw);
    bDraw(bView);

    // --- C: case buffer at selected boundary ---
    const cw = w - 1, ch = h - 1;
    const cCanvas = document.getElementById(PANEL.C.id);
    const cCtx = cCanvas.getContext('2d');
    const cViewState = new ViewState(resX, resY, cw, ch);
    cViewState.reset();
    let selectedBoundary = 0;
    let cases = null;
    const cLevelLabel = document.getElementById('c-level');

    const cDraw = viewState => {
        if (!cases) return;
        drawCaseBuffer(cCtx, cases, cw, ch, viewState);
        const segs = marchingSquares(field, cases, w, h, boundaries[selectedBoundary], 'interpolated');
        console.log('segments:', segs.length, "level:", selectedBoundary);
    };

    new CanvasView(cCanvas, cViewState, cDraw);

    document.getElementById('c-minus').onclick = () => {
        selectedBoundary = Math.max(0, selectedBoundary - 1);
        rebuildCases();
    };
    document.getElementById('c-plus').onclick = () => {
        selectedBoundary = Math.min(boundaries.length - 1, selectedBoundary + 1);
        rebuildCases();
    };

    // --- D: SVG (empty) ---
    const dPanel = document.querySelector(".panel.svg");
    const svgDoc = document.getElementById(PANEL.D.id);
    const dContent = svgDoc.querySelector('g.content');
    dContent.innerHTML = '';
    const dView = new ViewState(resX, resY, w, h);
    dView.reset();
    const svgView = new SvgView(svgDoc, dView, dContent);

    const oldButtonbar = dPanel.querySelector(".button-bar");
    if (oldButtonbar) oldButtonbar.remove();

    const buttonbar = document.createElement("div");
    buttonbar.className = "button-bar";
    dPanel.appendChild(buttonbar);
    for (let i = 0; i < 7; i++) {
        const button = document.createElement('button');
        button.className = "level";
        button.textContent = `${i}`;
        button.disabled = true;
        button.onclick = (ev) => {
            const level = parseInt(ev.target.textContent);
            console.log("contour selected:", level);
            const contour = dContent.querySelector('#level-' + i);
            if (contour)
                contour.style.display = contour.style.display === 'none' ? '' : 'none';
            button.classList.toggle('active');
        };
        buttonbar.appendChild(button);
    }

    let segs = [], paths = [];
    const rebuildCases = () => {
        cases = buildCaseBuffer(field, w, h, boundaries[selectedBoundary]);

        const t0 = performance.now();
        segs = marchingSquares(field, cases, w, h, boundaries[selectedBoundary], 'interpolated');
        const paths_1 = chainSegments(segs);

        // const msHist = {};
        // for (const p of paths_1) msHist[p.length] = (msHist[p.length] || 0) + 1;
        // console.log('MS+chain length histogram:', msHist);

        const t1 = performance.now();
        const paths_2 = traceContours(field, cases, w, h, boundaries[selectedBoundary], 'interpolated');
        const t2 = performance.now();

        const start = t2;
        const paths_3 = tileContours(field, cases, w, h, boundaries[selectedBoundary], 64);
        const end = performance.now();
        console.log("tileContours:", (end - start).toFixed(2), "ms");

        (() => {
            const t0 = performance.now();
            const res = scanline(cases, cw, ch);
            window.out = res; // for debugging

            // measure time
            const t1 = performance.now();
            const paths = pathsToPoints(res, field, w, h, boundaries[selectedBoundary]);
            window.paths = res; // for debugging
            const t2 = performance.now();

            console.log("scanline:", (t1 - t0).toFixed(2), "ms");
            console.log("pathsToPoints:", (t2 - t1).toFixed(2), "ms");

            const contour = dContent.querySelector('#level-' + selectedBoundary);
            if (contour) return;

            const s = svgView.scale;
            console.log("scale:", s);

            renderPaths(dContent, paths, selectedBoundary, {
                stroke: '#0f0',
                strokeWidth: 0.5 / s
            });
            const buttonBar = document.querySelector('.svg .button-bar');
            const btn = buttonBar.children[selectedBoundary];
            btn.disabled = false;
            btn.classList.toggle('active');
        })();

        cLevelLabel.textContent = selectedBoundary;
        cDraw(cViewState);
    };

    rebuildCases();
}

