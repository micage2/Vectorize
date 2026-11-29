// viewState.js — shared {scale, tx, ty} transform with clamping.

// Creates a view state for a viewport of vw×vh showing content of cw×ch.
// Clamps so the content always fills the viewport (no blank space).
export class ViewState {
    constructor(vw, vh, cw, ch) {
        this.vw = vw; this.vh = vh;
        this.cw = cw; this.ch = ch;
        this.scale = 1; this.tx = 0; this.ty = 0;
        this.onChange = null;
        this._clamp();
    }

    // Clamps scale and translation so content covers viewport.
    _clamp() {
        const minScale = Math.max(this.vw / this.cw, this.vh / this.ch);
        if (this.scale < minScale) this.scale = minScale;

        const scaledW = this.cw * this.scale;
        const scaledH = this.ch * this.scale;
        this.tx = Math.min(0, Math.max(this.vw - scaledW, this.tx));
        this.ty = Math.min(0, Math.max(this.vh - scaledH, this.ty));
    }

    // Applies a change then clamps and notifies.
    _apply() {
        this._clamp();
        if (this.onChange) this.onChange(this);
    }

    // Pans by screen-space dx, dy.
    pan(dx, dy) { this.tx += dx; this.ty += dy; this._apply(); }

    // Zooms by factor around viewport point (px, py).
    zoomAt(px, py, factor) {
        const ns = Math.max(0.1, Math.min(64, this.scale * factor));
        const f = ns / this.scale;
        this.tx = px - (px - this.tx) * f;
        this.ty = py - (py - this.ty) * f;
        this.scale = ns;
        this._apply();
    }

    // Resets to fit-and-center.
    reset() {
        this.scale = Math.max(this.vw / this.cw, this.vh / this.ch);
        this.tx = (this.vw - this.cw * this.scale) / 2;
        this.ty = (this.vh - this.ch * this.scale) / 2;
        this._apply();
    }
}