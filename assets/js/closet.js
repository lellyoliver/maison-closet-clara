/* Catálogo, categorias e leitura das imagens PNG/WebP. */
window.MaisonCloset = (() => {
    const categories = ['Todas', 'Blusas', 'Calças', 'Saias', 'Vestidos', 'Casacos', 'Sapatos', 'Bolsas', 'Acessórios'];
    const low = ['Sapatos', 'Bolsas', 'Acessórios'];
    const sample = [
        ['blazer', 'Blazer areia', 'Casacos'],
        ['white', 'Camiseta branca', 'Blusas'],
        ['blacktop', 'Cropped preto', 'Blusas'],
        ['trouser', 'Alfaiataria preta', 'Calças'],
        ['jeans', 'Jeans reto', 'Calças'],
        ['dress', 'Vestido oliva', 'Vestidos'],
        ['bag', 'Bolsa caramelo', 'Bolsas'],
        ['sneaker', 'Tênis off-white', 'Sapatos'],
        ['heel', 'Scarpin preto', 'Sapatos']
    ];

    function isLow(category) {
        return low.includes(category);
    }

    function pieceRatio(category) {
        return isLow(category) ? 100 / 120 : 140 / 120;
    }

    function defaults() {
        return sample.map(([id, name, category]) => ({
            id,
            name,
            category,
            src: `assets/img/${id}.svg`,
            ratio: pieceRatio(category)
        }));
    }

    function id() {
        return typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    function art(piece) {
        const img = document.createElement('img');
        img.src = piece.src;
        img.alt = piece.name;
        img.draggable = false;
        return img;
    }

    function normalize(text) {
        return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    function matchesFilter(piece, category, query) {
        const inCategory = category === 'Todas' || piece.category === category;
        return inCategory && normalize(piece.name).includes(normalize(query.trim()));
    }

    function createTab(name, category, onFilter) {
        const button = document.createElement('button');
        button.textContent = name;
        button.classList.toggle('active', name === category);
        button.setAttribute('aria-pressed', String(name === category));
        button.onclick = () => onFilter(name);
        return button;
    }

    function createHanger() {
        const hanger = document.createElement('img');
        hanger.src = 'assets/img/hanger.svg';
        hanger.alt = '';
        hanger.className = 'hanger';
        hanger.draggable = false;
        return hanger;
    }

    function createPieceButton(piece, onAdd) {
        const button = document.createElement('button');
        button.className = 'piece';
        button.title = `Adicionar ${piece.name}`;
        button.draggable = true;

        if (!isLow(piece.category)) button.append(createHanger());
        button.append(art(piece));

        const label = document.createElement('span');
        label.className = 'piece-name';
        label.textContent = piece.name;
        button.append(label);

        const plus = document.createElement('span');
        plus.className = 'add';
        plus.textContent = '+';
        plus.setAttribute('aria-hidden', 'true');
        button.append(plus);

        button.onclick = () => onAdd(piece.id);
        button.ondragstart = e => {
            e.dataTransfer.setData('text/plain', piece.id);
            e.dataTransfer.effectAllowed = 'copy';
        };
        return button;
    }

    function showEmpty(container) {
        if (container.children.length) return;
        const message = document.createElement('p');
        message.className = 'empty';
        message.textContent = 'Nenhuma peça neste espaço.';
        container.append(message);
    }

    function render({ pieces, category, query, onFilter, onAdd }) {
        const tabs = document.getElementById('categoryTabs');
        const hanging = document.getElementById('hanging');
        const shelf = document.getElementById('shelf');
        tabs.replaceChildren();
        hanging.replaceChildren();
        shelf.replaceChildren();

        categories.forEach(name => tabs.append(createTab(name, category, onFilter)));

        const filtered = pieces.filter(piece => matchesFilter(piece, category, query));
        document.getElementById('pieceCount').textContent = `${filtered.length} de ${pieces.length} peças`;

        filtered.forEach(piece => {
            const button = createPieceButton(piece, onAdd);
            (isLow(piece.category) ? shelf : hanging).append(button);
        });

        showEmpty(hanging);
        showEmpty(shelf);
    }

    function isSupportedFile(file) {
        const validExtension = /\.(png|webp)$/i.test(file.name);
        const validType = !file.type || ['image/png', 'image/webp'].includes(file.type);
        return validExtension && validType;
    }

    function readDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
        });
    }

    function measureRatio(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img.naturalHeight / img.naturalWidth);
            img.onerror = () => reject(new Error('Imagem inválida'));
            img.src = src;
        });
    }

    async function readFile(file, category) {
        if (!isSupportedFile(file)) throw new Error('Formato não suportado');
        const src = await readDataURL(file);
        const ratio = await measureRatio(src);
        return {
            id: id(),
            name: file.name.replace(/\.(png|webp)$/i, ''),
            category,
            src,
            ratio
        };
    }

    return { categories, low, defaults, id, art, render, readFile };
})();
