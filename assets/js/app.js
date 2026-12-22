/* Inicialização, navegação e integração dos módulos. */
(async function () {
    'use strict';

    const $ = id => document.getElementById(id);
    let pieces = MaisonCloset.defaults();
    let looks = [];
    let category = 'Todas';
    let editing = null;
    let storageReady = false;

    const getPiece = id => pieces.find(piece => piece.id === id);
    const editor = new MaisonEditor(getPiece);
    const status = message => { $('status').textContent = message; };
    const storageInfo = message => { $('storageInfo').textContent = message; };

    async function persist() {
        if (!storageReady) return false;
        try {
            await MaisonStorage.save({ pieces, looks });
            return true;
        } catch (err) {
            console.warn('Falha de persistência:', err);
            storageInfo('Falha ao gravar · dados nesta sessão');
            return false;
        }
    }

    function renderCloset() {
        MaisonCloset.render({
            pieces,
            category,
            query: $('search').value,
            onFilter: nextCategory => {
                category = nextCategory;
                renderCloset();
            },
            onAdd: id => editor.add(id)
        });
    }

    function showView(looksView) {
        $('closetView').hidden = looksView;
        $('looksView').hidden = !looksView;
        $('navCloset').classList.toggle('active', !looksView);
        $('navLooks').classList.toggle('active', looksView);
        if (looksView) renderLooks();
        else editor.render();
    }

    function newLook() {
        editor.clear();
        editing = null;
        $('lookName').value = '';
        $('occasion').value = 'Casual';
        status('Novo look iniciado.');
    }

    function openLook(look) {
        editing = look.id;
        $('lookName').value = look.name;
        $('occasion').value = look.occasion;
        showView(false);
        editor.setItems(look.items);
        status('Look aberto para edição.');
    }

    function renderLookPreview(look) {
        const preview = document.createElement('div');
        preview.className = 'look-preview';
        const aspect = look.aspect || 1.25;
        preview.style.aspectRatio = `1 / ${aspect}`;
        look.items.forEach(item => {
            const piece = getPiece(item.id);
            if (!piece) return;
            const img = MaisonCloset.art(piece);
            img.style.left = `${item.x}%`;
            img.style.top = `${item.y}%`;
            img.style.width = `${item.w}%`;
            img.style.height = `${item.w * piece.ratio / aspect}%`;
            preview.append(img);
        });
        return preview;
    }

    async function deleteLook(look) {
        if (!window.confirm(`Excluir o look "${look.name}"?`)) return;
        looks = looks.filter(item => item.id !== look.id);
        if (editing === look.id) editing = null;
        renderLooks();
        await persist();
    }

    function renderLookCard(look) {
        const card = document.createElement('article');
        card.className = 'look-card';

        const open = document.createElement('button');
        open.className = 'open-look';
        open.onclick = () => openLook(look);

        const title = document.createElement('strong');
        title.textContent = look.name;
        open.append(renderLookPreview(look), title);
        card.append(open);

        const details = document.createElement('div');
        details.className = 'card-details';
        const occasion = document.createElement('p');
        occasion.textContent = look.occasion;
        const del = document.createElement('button');
        del.className = 'delete-look';
        del.textContent = 'Excluir';
        del.onclick = () => deleteLook(look);
        details.append(occasion, del);
        card.append(details);

        return card;
    }

    function renderLooks() {
        $('lookCount').textContent = looks.length;
        $('savedShort').replaceChildren();
        $('gallery').replaceChildren();

        if (!looks.length) {
            const empty = document.createElement('p');
            empty.textContent = 'Você ainda não salvou nenhum look.';
            $('gallery').append(empty);
            return;
        }

        looks.forEach(look => {
            const short = document.createElement('button');
            short.textContent = look.name;
            short.onclick = () => openLook(look);
            $('savedShort').append(short);
            $('gallery').append(renderLookCard(look));
        });
    }

    async function saveLook() {
        if (!editor.items.length) {
            status('Adicione pelo menos uma peça.');
            return;
        }

        const name = $('lookName').value.trim() || `Look ${looks.length + 1}`;
        const look = {
            id: editing || MaisonCloset.id(),
            name,
            occasion: $('occasion').value,
            aspect: editor.aspect,
            items: editor.snapshot()
        };
        const index = looks.findIndex(item => item.id === look.id);
        if (index < 0) looks.push(look);
        else looks[index] = look;
        editing = look.id;
        $('lookName').value = name;
        renderLooks();
        status(await persist() ? '✓ Look salvo neste navegador.' : 'Look salvo apenas nesta sessão.');
    }

    function fillUploadCategories() {
        MaisonCloset.categories.slice(1).forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            $('uploadCategory').append(option);
        });
    }

    function uploadSummary(added, failed, saved) {
        const invalid = failed ? ` ${failed} arquivo(s) inválido(s).` : '';
        const session = saved ? '' : ' Dados apenas nesta sessão.';
        return `${added} peça(s) adicionada(s).${invalid}${session}`;
    }

    async function handleUpload(e) {
        e.preventDefault();
        const files = [...$('fileInput').files];
        const uploadCategory = $('uploadCategory').value;
        let added = 0;
        let failed = 0;
        $('uploadSubmit').disabled = true;
        $('uploadStatus').textContent = 'Importando imagens…';

        try {
            for (const file of files) {
                try {
                    pieces.push(await MaisonCloset.readFile(file, uploadCategory));
                    added++;
                } catch (err) {
                    failed++;
                    console.warn(file.name, err);
                }
            }

            if (added) {
                category = uploadCategory;
                $('search').value = '';
                renderCloset();
                showView(false);
                const saved = await persist();
                $('fileInput').value = '';
                $('uploadDialog').close();
                status(uploadSummary(added, failed, saved));
            } else {
                $('uploadStatus').textContent = 'Nenhuma imagem válida. Escolha arquivos PNG ou WebP.';
            }
        } finally {
            $('uploadSubmit').disabled = false;
        }
    }

    function bindEvents() {
        $('search').oninput = renderCloset;
        $('navCloset').onclick = () => showView(false);
        $('navLooks').onclick = () => showView(true);
        $('goCloset').onclick = () => {
            showView(false);
            newLook();
        };
        $('clearBoard').onclick = () => {
            editor.clear();
            status('Área de montagem limpa.');
        };
        $('newLook').onclick = newLook;
        $('saveLook').onclick = saveLook;
        $('uploadToggle').onclick = () => {
            $('uploadStatus').textContent = '';
            $('uploadDialog').showModal();
        };
        $('closeUpload').onclick = () => $('uploadDialog').close();
        $('uploadForm').onsubmit = handleUpload;
    }

    async function restoreStorage() {
        try {
            await MaisonStorage.open();
            const saved = await MaisonStorage.load();
            if (saved && Array.isArray(saved.pieces) && Array.isArray(saved.looks)) {
                pieces = saved.pieces;
                looks = saved.looks;
            }
            storageReady = true;
            storageInfo('Armazenamento local ativo');
        } catch (err) {
            console.warn('Armazenamento indisponível:', err);
            storageInfo('Armazenamento indisponível · somente sessão');
        }
    }

    function loadDemoLook() {
        editor.setItems([
            { key: 'demo-1', id: 'blacktop', x: 30, y: 4, w: 40 },
            { key: 'demo-2', id: 'trouser', x: 28, y: 32, w: 44 },
            { key: 'demo-3', id: 'sneaker', x: 32, y: 76, w: 34 },
            { key: 'demo-4', id: 'bag', x: 71, y: 34, w: 25 }
        ]);
    }

    await restoreStorage();
    fillUploadCategories();
    bindEvents();
    renderCloset();
    renderLooks();
    loadDemoLook();
})();
