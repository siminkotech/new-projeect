// Préférences du visiteur (langue, pays, devise, favoris) : stockage local avec repli en mémoire si indisponible.
// Données de démonstration plus volumineuses : IndexedDB (idb), avec repli sur le stockage local puis la mémoire.
const NS = 'siminkotech-lab:';
const mem = new Map();
let backend = 'memoire';

function ls() { try { const s = globalThis.localStorage; const k = NS + '__t'; s.setItem(k, '1'); s.removeItem(k); return s; } catch { return null; } }

export const prefs = {
  get(key, fallback) {
    const s = ls();
    try { const raw = s ? s.getItem(NS + key) : mem.get(key); return raw == null ? fallback : JSON.parse(raw); } catch { return fallback; }
  },
  set(key, value) {
    const raw = JSON.stringify(value), s = ls();
    try { if (s) s.setItem(NS + key, raw); else mem.set(key, raw); return true; } catch { mem.set(key, raw); return false; }
  },
  remove(key) { const s = ls(); try { if (s) s.removeItem(NS + key); } catch { /* ignoré */ } mem.delete(key); },
  persistent() { return !!ls(); }
};

const DB = 'siminkotech-lab', STORE = 'kv';
function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('indexedDB indisponible'));
    let req; try { req = indexedDB.open(DB, 1); } catch (e) { return reject(e); }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('indexedDB bloquée'));
  });
}
function tx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE), r = fn(st);
    t.oncomplete = () => { db.close(); resolve(r && 'result' in r ? r.result : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error); };
  }));
}
export const idb = {
  async get(key, fallback) {
    try { const v = await tx('readonly', (s) => s.get(key)); backend = 'indexeddb'; return v === undefined ? fallback : v; }
    catch { backend = prefs.persistent() ? 'localstorage' : 'memoire'; return prefs.get('idb:' + key, fallback); }
  },
  async set(key, value) {
    try { await tx('readwrite', (s) => s.put(value, key)); backend = 'indexeddb'; return true; }
    catch { backend = prefs.persistent() ? 'localstorage' : 'memoire'; return prefs.set('idb:' + key, value); }
  },
  async remove(key) {
    try { await tx('readwrite', (s) => s.delete(key)); } catch { prefs.remove('idb:' + key); }
  },
  backend() { return backend; }
};
