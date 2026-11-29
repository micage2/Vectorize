// canvasView.js — wheel-zoom + drag-pan for a 2D canvas element.

export class CanvasView {
    // Attaches to canvas; redrawFn(viewState) is called on every change.
    constructor(canvas, viewState, redrawFn) {
        this.canvas = canvas;
        this.view = viewState;
        this.redraw = redrawFn;
        this._dragging = false;
        this._lastX = 0; this._lastY = 0;

        viewState.onChange = () => this.redraw(this.view);

        canvas.addEventListener('wheel', e => this._onWheel(e), { passive: false });
        canvas.addEventListener('mousedown', e => this._onDown(e));
        window.addEventListener('mousemove', e => this._onMove(e));
        window.addEventListener('mouseup', () => this._onUp());
    }

    // Wheel → zoom around cursor.
    _onWheel(e) {
        e.preventDefault();
        const r = this.canvas.getBoundingClientRect();
        const px = (e.clientX - r.left) * (this.canvas.width / r.width);
        const py = (e.clientY - r.top) * (this.canvas.height / r.height);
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
        const r = this.canvas.getBoundingClientRect();
        const sx = this.canvas.width / r.width;
        const sy = this.canvas.height / r.height;
        this.view.pan((e.clientX - this._lastX) * sx,
            (e.clientY - this._lastY) * sy);
        this._lastX = e.clientX; this._lastY = e.clientY;
    }

    // Mouse-up → end drag.
    _onUp() { this._dragging = false; }
}