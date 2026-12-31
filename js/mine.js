// Bài của người dùng: đọc tệp, chép nốt từ âm thanh, thu tiếng đàn
import { h } from './player.js';
import { readFile, parseXml } from './score.js';
import { scores } from './store.js';
import { listenFile, toXml } from './transcribe.js';

const btn = (l, f, c = '') => h('button', { type: 'button', class: c, onclick: f }, l);
export const AUDIO = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i;
export const ACCEPT = '.musicxml,.xml,.mxl,.mid,.midi,.mp3,.m4a,.aac,.wav,.ogg,.flac';
const newId = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);

/** Hộp chọn cách chép nốt. raw là danh sách nốt đã nghe được. onsave(kết quả của toXml, lựa chọn) */
export function askBuild(dialog, raw, o, onsave) {
  const name = h('input', { type: 'text', value: o.title, maxlength: 90 }), sel = (v, items) => { const s = h('select', {}, ...items.map(([k, l]) => h('option', { value: k }, l))); s.value = v; return s; };
  const mt = sel(String(o.meter || 0), [['0', 'Máy tự đoán'], ['2', '2 phách'], ['3', '3 phách (valse)'], ['4', '4 phách']]), tn = sel(o.tune ? '1' : '0', [['0', 'Đủ các nốt'], ['1', 'Chỉ giai điệu, dễ hơn']]), bp = h('input', { type: 'number', min: 30, max: 220, value: o.bpm || '', placeholder: 'tự đoán' }), err = h('p', { class: 'err' });
  dialog('Chép thành bài tập', h('p', {}, `Máy nghe được ${raw.length} nốt. Bạn có thể để nguyên rồi bấm tạo bài, nếu nhịp sai thì quay lại chỉnh.`),
    h('label', { class: 'fl' }, 'Tên bài', name), h('label', { class: 'fl' }, 'Phần cần học', tn), h('label', { class: 'fl' }, 'Mỗi ô nhịp có', mt), h('label', { class: 'fl' }, 'Số nhịp mỗi phút', bp), err,
    h('div', { class: 'row' }, btn('Tạo bài tập', async () => { try { const opt = { title: name.value.trim() || 'Bài của tôi', meter: +mt.value, tune: tn.value === '1', bpm: Math.max(0, Math.min(220, +bp.value || 0)) }; await onsave(toXml(raw, opt), opt); document.getElementById('dlg').close(); } catch (e) { console.error(e); err.textContent = e.message; } }, 'cta')));
}
/** Nhận một tệp. Trả về mã bài (hoặc null nếu người dùng đóng hộp chọn). */
export async function importFile(file, { inst, dialog, note, link: yt }) {
  if (AUDIO.test(file.name) || (/^audio\//.test(file.type) && !/midi?$/i.test(file.type) && !/\.midi?$/i.test(file.name))) return importAudio(await file.arrayBuffer(), file.name.replace(/\.[^.]+$/, ''), { inst, dialog, note, yt });
  const r = await readFile(file), sc = parseXml(r.xml, r.title), title = /^(untitled|title|score|không tên|tiêu đề)?$/i.test(sc.title.trim()) ? r.title : sc.title, id = newId();
  const kept = await scores.put({ id, inst, title, composer: sc.composer, xml: r.xml, kind: r.kind, yt, added: Date.now() }); return { id, kept };
}
export async function importAudio(buf, title, { inst, dialog, note, yt }) {
  const bar = h('progress', { max: 1, value: 0 }), tx = h('span', {}, 'Đang tải bộ nhận nốt, lần đầu mất vài giây…'); const box = h('p', { class: 'busy', role: 'status' }, tx, bar); note.replaceChildren(box);
  let raw; try { raw = await listenFile(buf, p => { tx.textContent = `Đang nghe và chép nốt: ${Math.round(p * 100)}%`; bar.value = p; }); } finally { box.remove(); }
  if (raw.length < 4) throw new Error('Không nghe ra nốt nào rõ. Hãy dùng bản thu chỉ có một cây đàn, ít tiếng ồn.');
  return new Promise(ok => { const d = document.getElementById('dlg'); let id = null, kept = true; askBuild(dialog, raw, { title, tune: inst === 'guitar' }, async (r, opt) => { id = newId(); kept = await scores.put({ id, inst, title: opt.title, composer: '', xml: r.xml, kind: 'audio', raw, opt, yt, added: Date.now() }); }); d.addEventListener('close', () => ok(id && { id, kept }), { once: true }); });
}
/** Nút thu tiếng đàn bằng micro. done(ArrayBuffer) */
export function recorder(done, fail) {
  let rec, st, tm; const b = btn('Thu tiếng đàn', async () => {
    if (rec) { rec.stop(); return; }
    try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { return fail(new Error('Chưa được phép dùng micro.')); }
    const parts = [], t0 = Date.now(); rec = new MediaRecorder(st); rec.ondataavailable = e => parts.push(e.data);
    rec.onstop = async () => { clearInterval(tm); st.getTracks().forEach(t => t.stop()); const ty = rec.mimeType; rec = null; b.textContent = 'Thu tiếng đàn'; b.classList.remove('on'); if (b.isConnected) done(await new Blob(parts, { type: ty }).arrayBuffer()); };
    rec.start(); b.classList.add('on'); const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); b.textContent = `Dừng thu (${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')})`; if (s >= 470) rec?.stop(); }; tick(); tm = setInterval(tick, 500);
  }, 'alt'); b.stopRec = () => { if (rec) { rec.onstop = null; rec.stop(); clearInterval(tm); st.getTracks().forEach(t => t.stop()); rec = null; } }; return b;
}
