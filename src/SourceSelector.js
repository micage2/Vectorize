export
class SourceSelector {
    constructor(opts = {}) {
        this.parent = opts.parent || document.body;
        this.sources = opts.sources || [];
        this.onSelect = opts.onSelect || (() => { });
        this.selected = this.sources[0] || null;
        this._build();
        if (this.selected) this.onSelect(this.selected);
    }

    _build() {  
        this.el = document.createElement('div');
        this.el.className = 'iss-root';

        // Hamburger button
        this.btn = document.createElement('div');
        this.btn.className = 'iss-btn';
        this.btn.innerHTML = '<span></span><span></span><span></span>';
        this.btn.title = 'Image Source';

        // Overlay wrapper
        this.overlay = document.createElement('div');
        this.overlay.className = 'iss-overlay';
        this.overlay.style.display = 'none';

        // Menu panel
        this.panel = document.createElement('div');
        this.panel.className = 'iss-panel';

        this.sources.forEach(name => {
            const item = document.createElement('div');
            item.className = 'iss-item' + (name === this.selected ? ' active' : '');
            item.textContent = name;
            item.dataset.src = name;
            item.addEventListener('click', () => this._select(name, item));
            this.panel.appendChild(item);
        });

        this.overlay.appendChild(this.panel);
        this.el.appendChild(this.btn);
        this.el.appendChild(this.overlay);

        // Events
        this.btn.addEventListener('click', e => {
            e.stopPropagation();
            this.open = !this.open;
            this.overlay.style.display = this.open ? 'block' : 'none';
        });

        // this.overlay.addEventListener('mouseleave', () => {
        //     if (this.open) { this.open = false; this.overlay.style.display = 'none'; }
        // });
        this.el.addEventListener('mouseleave', () => {
            if (this.open) { this.open = false; this.overlay.style.display = 'none'; }
        });

        this.parent.appendChild(this.el);
    }

    _select(name, el) {
        this.selected = name;
        this.onSelect(name);
        this.open = false;
        this.overlay.style.display = 'none';
        this.panel.querySelectorAll('.iss-item').forEach(i => i.classList.remove('active'));
        el.classList.add('active');
    }
}

