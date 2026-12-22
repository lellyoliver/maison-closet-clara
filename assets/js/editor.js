/* Editor visual: posicionamento, escala, camadas e teclado. */
window.MaisonEditor = class {
    constructor(getPiece) {
        this.getPiece = getPiece;
        this.board = document.getElementById('board');
        this.container = document.getElementById('canvasItems');
        this.items = [];
        this.selected = null;
        this.bindControls();
        this.watchBoardSize();
    }

    $(id) {
        return document.getElementById(id);
    }

    bindControls() {
        this.$('scale').oninput = e => this.resize(+e.target.value);
        this.$('plus').onclick = () => this.resize(+this.$('scale').value + 5);
        this.$('minus').onclick = () => this.resize(+this.$('scale').value - 5);
        this.$('back').onclick = () => this.layer(false);
        this.$('front').onclick = () => this.layer(true);
        this.$('remove').onclick = () => this.remove();

        this.board.ondragover = e => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        };
        this.board.ondrop = e => this.handleDrop(e);
        this.board.onpointerdown = e => {
            if (!e.target.closest('.canvas-piece')) this.select(null);
        };
    }

    watchBoardSize() {
        if (!window.ResizeObserver) return;
        new ResizeObserver(() => {
            if (this.board.clientWidth) this.render();
        }).observe(this.board);
    }

    handleDrop(e) {
        e.preventDefault();
        const rect = this.board.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width * 100 - 15;
        const y = (e.clientY - rect.top) / rect.height * 100 - 15;
        this.add(e.dataTransfer.getData('text/plain'), x, y);
    }

    get aspect() {
        return this.board.clientHeight / Math.max(1, this.board.clientWidth);
    }

    get active() {
        return this.items.find(item => item.key === this.selected);
    }

    height(item) {
        return item.w * this.getPiece(item.id).ratio / this.aspect;
    }

    fit(item) {
        const piece = this.getPiece(item.id);
        item.w = Math.min(80, 100 * this.aspect / piece.ratio, Math.max(10, item.w));
        item.x = Math.max(0, Math.min(100 - item.w, item.x));
        item.y = Math.max(0, Math.min(100 - this.height(item), item.y));
    }

    place(el, item) {
        el.style.left = `${item.x}%`;
        el.style.top = `${item.y}%`;
        el.style.width = `${item.w}%`;
        el.style.height = `${this.height(item)}%`;
    }

    defaultPosition(category) {
        const yByCategory = {
            'Calças': 36,
            'Saias': 36,
            'Sapatos': 76,
            'Bolsas': 34,
            'Acessórios': 15
        };
        return {
            x: category === 'Bolsas' ? 70 : 31,
            y: yByCategory[category] ?? 8
        };
    }

    defaultWidth(category) {
        return MaisonCloset.low.includes(category) ? 28 : 38;
    }

    add(id, x, y) {
        const piece = this.getPiece(id);
        if (!piece) return;
        const fallback = this.defaultPosition(piece.category);
        const item = {
            key: MaisonCloset.id(),
            id,
            x: x ?? fallback.x,
            y: y ?? fallback.y,
            w: this.defaultWidth(piece.category)
        };
        this.fit(item);
        this.items.push(item);
        this.selected = item.key;
        this.render();
    }

    setItems(items) {
        this.items = items.filter(item => this.getPiece(item.id)).map(item => ({ ...item }));
        this.selected = null;
        this.render();
    }

    snapshot() {
        return this.items.map(item => ({ ...item }));
    }

    clear() {
        this.setItems([]);
    }

    select(key) {
        this.selected = key;
        this.markSelected();
    }

    markSelected() {
        this.container.querySelectorAll('.canvas-piece').forEach(node => {
            const selected = node.dataset.key === this.selected;
            node.classList.toggle('selected', selected);
            node.setAttribute('aria-pressed', String(selected));
        });
        this.tools();
    }

    tools() {
        const item = this.active;
        ['minus', 'plus', 'scale', 'back', 'front', 'remove'].forEach(id => {
            this.$(id).disabled = !item;
        });
        this.$('scale').value = item ? item.w : 38;
    }

    pieceByKey(key) {
        return [...this.container.children].find(node => node.dataset.key === key);
    }

    renderEmpty() {
        const empty = document.createElement('p');
        empty.className = 'empty';
        empty.textContent = 'Seu próximo look começa aqui. Adicione uma peça do closet.';
        this.container.append(empty);
    }

    createPiece(item) {
        this.fit(item);
        const piece = this.getPiece(item.id);
        const el = document.createElement('button');
        el.className = 'canvas-piece';
        el.dataset.key = item.key;
        el.setAttribute('aria-label', piece.name);
        this.place(el, item);
        el.append(MaisonCloset.art(piece));
        el.onfocus = () => this.select(item.key);
        el.onpointerdown = e => this.startDrag(el, item, e);
        el.onkeydown = e => this.handleKey(el, item, e);
        return el;
    }

    startDrag(el, item, e) {
        if (e.button !== 0) return;
        e.preventDefault();
        this.select(item.key);
        const rect = this.board.getBoundingClientRect();
        const startX = e.clientX;
        const startY = e.clientY;
        const originX = item.x;
        const originY = item.y;
        el.setPointerCapture(e.pointerId);
        el.onpointermove = ev => {
            item.x = originX + (ev.clientX - startX) / rect.width * 100;
            item.y = originY + (ev.clientY - startY) / rect.height * 100;
            this.fit(item);
            this.place(el, item);
        };
        el.onpointerup = el.onpointercancel = () => {
            el.onpointermove = null;
        };
    }

    handleKey(el, item, e) {
        const delta = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1]
        }[e.key];
        if (delta) {
            e.preventDefault();
            item.x += delta[0];
            item.y += delta[1];
            this.fit(item);
            this.place(el, item);
        } else if (e.key === 'Delete') {
            e.preventDefault();
            this.remove();
        }
    }

    render() {
        if (!this.board.clientWidth) return;
        this.container.replaceChildren();
        if (!this.items.length) this.renderEmpty();
        this.items.forEach(item => this.container.append(this.createPiece(item)));
        this.markSelected();
    }

    resize(w) {
        const item = this.active;
        if (!item) return;
        item.w = w;
        this.fit(item);
        const el = this.pieceByKey(item.key);
        if (el) this.place(el, item);
        this.tools();
    }

    layer(front) {
        const index = this.items.findIndex(item => item.key === this.selected);
        if (index < 0) return;
        const item = this.items.splice(index, 1)[0];
        if (front) this.items.push(item);
        else this.items.unshift(item);
        this.render();
    }

    remove() {
        this.items = this.items.filter(item => item.key !== this.selected);
        this.selected = null;
        this.render();
    }
};
