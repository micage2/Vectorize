// svgView.js — wheel-zoom + drag-pan for an SVG element via a transform group.

export class SvgView {
    // Attaches to svg; content must live inside <g class="content">.
    constructor(svg, viewState, contentG) {
        this.svg = svg;
        this.view = viewState;
        this.g = contentG;
        this._dragging = false;
        this._lastX = 0; this._lastY = 0;

        viewState.onChange = () => this._apply();

        svg.addEventListener('wheel', e => this._onWheel(e), { passive: false });
        svg.addEventListener('mousedown', e => this._onDown(e));
        window.addEventListener('mousemove', e => this._onMove(e));
        window.addEventListener('mouseup', () => this._onUp());

        // this.g.innerHTML = this.cax("c0_0", 10, 1, 4);
        // this.g.innerHTML += this.cax("c1_0", 1, 2, 4);
        // this.g.innerHTML += this.cax("c1_0", 4, 1, 5);
        // this.g.innerHTML += this.cax("c1_0", 0, 2, 5);

        this._apply();
    }

    cax(name, bit, u, v) {
        const fill = "#2d2", empty="none";
        return `<g id="${name}" fill="none" stroke="#ddd" transform="translate(${u * 30}, ${v * 30})">
            <circle cx="0" cy="20"}" r="2" fill="${bit & 1 ? fill: empty}"/>
            <circle cx="20" cy="20" r="2" fill="${bit & 2 ? fill: empty}"/>
            <circle cx="20" cy="0" r="2" fill="${bit & 4 ? fill: empty}"/>
            <circle cx="0" cy="0" r="2" fill="${bit & 8 ? fill: empty}"/>
        </g>`;
    }

    // Writes viewState into the group transform.
    _apply() {
        const { scale, tx, ty } = this.view;
        this.g.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`);
    }

    // Wheel → zoom around cursor.
    _onWheel(e) {
        e.preventDefault();
        const r = this.svg.getBoundingClientRect();
        const px = (e.clientX - r.left) * (this.view.vw / r.width);
        const py = (e.clientY - r.top) * (this.view.vh / r.height);
        const factor = Math.exp(-e.deltaY * 0.0015);
        this.view.zoomAt(px, py, factor);
    }

    // Mouse-down → start drag.
    _onDown(e) {
        this._dragging = true;
        this._lastX = e.clientX; this._lastY = e.clientY;
    }

    // Mouse-move → pan while dragging.
    _onMove(e) {
        if (!this._dragging) return;
        const r = this.svg.getBoundingClientRect();
        const sx = this.view.vw / r.width;
        const sy = this.view.vh / r.height;
        this.view.pan((e.clientX - this._lastX) * sx,
            (e.clientY - this._lastY) * sy);
        this._lastX = e.clientX; this._lastY = e.clientY;
    }

    // Mouse-up → end drag.
    _onUp() { this._dragging = false; }
}