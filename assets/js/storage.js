/* Persistência local: IndexedDB, sem servidor. */
window.MaisonStorage = (() => {
    let db;
    function open() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) return reject(new Error('IndexedDB indisponível'));
            const request = indexedDB.open('maison-closet-v1', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('state');
            request.onsuccess = () => { db = request.result; resolve(); };
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error('Banco local bloqueado'));
        });
    }
    function load() {
        return new Promise((resolve, reject) => {
            const request = db.transaction('state', 'readonly').objectStore('state').get('closet');
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
    }
    function save(state) {
        return new Promise((resolve, reject) => {
            if (!db) return reject(new Error('Banco local indisponível'));
            const tx = db.transaction('state', 'readwrite');
            tx.objectStore('state').put(state, 'closet');
            tx.oncomplete = () => resolve();
            tx.onerror = tx.onabort = () => reject(tx.error || new Error('Falha ao salvar'));
        });
    }
    return {open, load, save};
})();
