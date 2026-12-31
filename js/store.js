// Lưu cài đặt, tiến độ (localStorage) và bản nhạc tải lên (IndexedDB) ngay trong trình duyệt
const KEY = 'hoc-dan-piano';
const DEF = { labels: 'solfa', volume: 0.85, full: false, accomp: true, metronome: false, done: {}, coach: {}, last: '', days: [] };
let data; try { data = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { data = { ...DEF }; }
export const store = data;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* chế độ riêng tư */ } }
export function touchDay() { const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (!data.days.includes(k)) { data.days.push(k); data.days = data.days.slice(-400); save(); } }

const mem = new Map(); let dbp;
const open = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('scores', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const run = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('scores', mode), q = fn(t.objectStore('scores')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const scores = {
  async all() { try { return (await run('readonly', s => s.getAll())).sort((a, b) => b.added - a.added); } catch { return [...mem.values()]; } },
  async get(id) { try { return await run('readonly', s => s.get(id)); } catch { return mem.get(id); } },
  async put(x) { try { await run('readwrite', s => s.put(x)); return true; } catch { mem.set(x.id, x); return false; } },
  async del(id) { mem.delete(id); try { await run('readwrite', s => s.delete(id)); } catch { /* bộ nhớ tạm */ } },
};
