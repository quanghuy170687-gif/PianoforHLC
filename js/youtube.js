// Học theo video YouTube bằng trình phát nhúng chính thức. YouTube không cho ứng dụng tách tiếng khỏi video, nên nốt lấy từ tệp của người dùng.
import { h } from './player.js';
import { store, save, scores } from './store.js';
import { ACCEPT, importFile, importAudio, recorder } from './mine.js';
import { SONGS } from './songs.js';
import { GSONGS } from './g-data.js';

const btn = (l, f, c = '') => h('button', { type: 'button', class: c, onclick: f }, l), link = (l, href, c = '') => h('a', { href, class: c }, l);
export function ytId(s) {
  s = s.trim(); if (/^[\w-]{11}$/.test(s)) return s;
  try { const u = new URL(/^https?:/i.test(s) ? s : 'https://' + s), host = u.hostname.replace(/^(www|m|music)\./, ''); let v = '';
    if (host === 'youtu.be') v = u.pathname.slice(1); else if (host === 'youtube.com' || host === 'youtube-nocookie.com') v = u.searchParams.get('v') || (/^\/(shorts|embed|live)\/([^/]+)/.exec(u.pathname) || [])[2] || '';
    v = v.split('/')[0]; return /^[\w-]{11}$/.test(v) ? v : ''; } catch { return ''; }
}
const KNOWN = [[/f[uü]r elise/, 'fur-elise'], [/m[ei]nuet/, 'minuet-sol'], [/ode to joy|niem vui/, 'niem-vui-1', 'g-niem-vui'], [/twinkle|sao lap lanh/, 'ngoi-sao', 'g-ngoi-sao'], [/jingle bells|chuong ngan/, 'chuong-ngan', 'gd-chuong'], [/silent night|dem thanh/, 'dem-thanh', 'gd-dem-thanh'], [/mary had/, 'mary', 'g-mary'], [/frere jacques|brother john|con buom vang/, 'buom-vang', 'g-buom'], [/clair de la lune/, 'anh-trang'], [/rising sun/, null, 'gr-rung'], [/amazing grace/, null, 'gd-amazing']];
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const similar = (title, inst) => { const k = KNOWN.find(([r]) => r.test(plain(title))), id = k && k[inst === 'guitar' ? 2 : 1]; return id ? (inst === 'guitar' ? GSONGS : SONGS).find(s => s.id === id) : null; };

/** Ô dán link và danh sách video đã lưu, đặt trong trang bài nhạc. */
export function ytBox(inst) {
  const pre = inst === 'guitar' ? 'gyt-' : 'yt-', err = h('p', { class: 'err', role: 'alert' }), inp = h('input', { type: 'text', inputmode: 'url', placeholder: 'https://www.youtube.com/watch?v=…', 'aria-label': 'Link YouTube', autocomplete: 'off' });
  const f = h('form', { class: 'ytform' }, h('b', {}, 'Học theo video YouTube'), h('div', { class: 'row' }, inp, h('button', { class: 'cta', type: 'submit' }, 'Mở video')), err); f.addEventListener('submit', e => { e.preventDefault(); const id = ytId(inp.value); if (id) location.hash = pre + id; else err.textContent = 'Link này không đúng dạng của YouTube. Hãy chép lại từ nút Chia sẻ.'; });
  const list = h('div'), draw = () => { const v = Object.entries(store.yt || {}).filter(([k]) => k.startsWith(pre)).sort((a, b) => b[1].at - a[1].at); list.replaceChildren(...(v.length ? [h('h2', {}, 'Video của bạn'), h('ul', { class: 'list' }, ...v.map(([k, x]) => h('li', {}, link(x.title || 'Video YouTube', '#' + k), h('span', {}, x.score ? 'Đã có bài tập từng nốt' : ''), h('span', { class: 'cnt' }, btn('Xóa', () => { delete store.yt[k]; save(); draw(); }, 'mini')))))] : [])); }; draw();
  return h('div', {}, f, list);
}
let api;
const loadApi = () => (api ||= new Promise((ok, no) => { if (globalThis.YT?.Player) return ok(); globalThis.onYouTubeIframeAPIReady = () => ok(); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; s.remove(); no(new Error('Không tải được trình phát YouTube. Hãy kiểm tra mạng rồi thử lại.')); }; document.head.append(s); }));
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Trang học theo video. board(el) dựng đàn ở dưới và trả về hàm hủy. */
export function ytView(key, vid, inst, { app, later, dialog, toast }, board) {
  const v = ((store.yt ||= {})[key] ||= { title: '', at: 0 }); v.at = Date.now(); save();
  let P = null, A = null, B = null, rate = 1; const tapp = inst === 'guitar' ? '#gtap-' : '#tap-', back = inst === 'guitar' ? '#guitar-bai' : '#ban-nhac';
  const ttl = h('h1', {}, v.title || 'Video YouTube'), slot = h('div', { class: 'vid' }, h('div')), st = h('p', { class: 'cnt', 'aria-live': 'polite' }), notes = h('div', { class: 'ynote' }), kb = h('div', { class: 'kbwrap' });
  const need = f => () => { if (!P?.getCurrentTime) return toast('Trình phát chưa sẵn sàng.'); f(P.getCurrentTime()); };
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Tốc độ' }, ...[0.5, 0.75, 1].map(r => { const b = btn(`${r * 100}%`, () => { rate = r; P?.setPlaybackRate?.(r); seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }); b.setAttribute('aria-pressed', String(r === 1)); return b; }));
  const loopTx = () => { st.textContent = A === null ? 'Chọn đoạn khó rồi cho lặp lại: bấm "Đầu đoạn" lúc đoạn bắt đầu, "Cuối đoạn" lúc kết thúc.' : B === null ? `Bắt đầu từ ${mmss(A)}. Bấm "Cuối đoạn" khi tới chỗ kết thúc.` : `Đang lặp từ ${mmss(A)} đến ${mmss(B)}.`; clr.hidden = A === null; };
  const clr = btn('Bỏ lặp', () => { A = B = null; loopTx(); }, 'tog');
  const ctl = h('div', { class: 'yctl' }, h('div', { class: 'row' }, seg, btn('Lùi 5 giây', need(t => P.seekTo(Math.max(0, t - 5), true)), 'tog')), h('div', { class: 'row' }, btn('Đầu đoạn', need(t => { A = t; if (B !== null && B <= A + 0.5) B = null; loopTx(); }), 'tog'), btn('Cuối đoạn', need(t => { if (A === null) A = 0; if (t < A + 0.5) return toast('Cuối đoạn phải sau đầu đoạn.'); B = t; P.seekTo(A, true); loopTx(); }), 'tog'), clr), st); loopTx();
  app.append(h('div', { class: 'ytp' }, h('div', { class: 'phead' }, link(inst === 'guitar' ? '← Bài hát' : '← Bản nhạc', back, 'back'), ttl), h('div', { class: 'yg' }, slot, h('div', { class: 'yside' }, ctl, notes)), kb)); later(board(kb));
  const tm = setInterval(() => { if (B !== null && P?.getCurrentTime) { const t = P.getCurrentTime(); if (t >= B || t < A - 1.5) P.seekTo(A, true); } }, 150); later(() => { clearInterval(tm); P?.destroy?.(); P = null; });
  const fail = t => { slot.replaceChildren(h('div', { class: 'vfail' }, h('p', {}, t), h('a', { href: 'https://www.youtube.com/watch?v=' + vid, target: '_blank', rel: 'noopener', class: 'cta' }, 'Mở trên YouTube'))); };
  if (location.protocol === 'file:') fail('YouTube không cho phát video trong tệp mở từ máy. Hãy dùng bản trên trang web.');
  else loadApi().then(() => { if (!slot.isConnected) return; P = new globalThis.YT.Player(slot.firstChild, { videoId: vid, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
    onReady: () => { const t = P?.getVideoData?.().title; if (t) { v.title = t; ttl.textContent = t; save(); draw(); } P?.setPlaybackRate?.(rate); },
    onError: e => fail({ 100: 'Video này đã bị xóa hoặc đặt riêng tư.', 101: 'Chủ video không cho phát ở trang khác.', 150: 'Chủ video không cho phát ở trang khác.' }[e.data] || `YouTube báo lỗi ${e.data} khi mở video.`) } }); }).catch(e => slot.isConnected && fail(e.message));

  async function draw() {
    const have = v.score && await scores.get(v.score); if (!notes.isConnected) return; const near = v.title && similar(v.title, inst), msg = h('div');
    const done = r => { if (!r) return; if (!r.kept) toast('Trình duyệt không cho lưu lâu dài, bài chỉ giữ tới khi đóng trang.'); v.score = r.id; save(); location.hash = tapp.slice(1) + r.id; }, bad = e => { console.error(e); msg.replaceChildren(h('p', { class: 'err' }, e.scan ? 'PDF và ảnh cần chuyển đổi trước, xem hướng dẫn ở trang Bản nhạc.' : e.message)); }, ctx = { inst, dialog, note: msg };
    const inp = h('input', { type: 'file', accept: ACCEPT, onchange: async () => { const f = inp.files[0]; inp.value = ''; if (!f) return; try { done(await importFile(f, { ...ctx, link: vid })); } catch (e) { bad(e); } } });
    const rec = recorder(async b => { try { done(await importAudio(b, v.title || 'Bản thu của tôi', { ...ctx, yt: vid })); } catch (e) { bad(e); } }, bad); later(() => rec.stopRec());
    const q = encodeURIComponent(v.title.replace(/\(.*?\)|\[.*?\]|\|.*$|official|video|tutorial|lyrics?/gi, ' ').replace(/\s+/g, ' ').trim());
    notes.replaceChildren(h('h2', {}, 'Tập từng nốt'), ...(have ? [h('p', {}, 'Bài này đã có nốt.'), link('Tập từng nốt', tapp + v.score, 'cta')] : [near ? h('p', {}, 'Phần mềm có sẵn bản dễ của bài này: ', link(near.title, tapp + near.id)) : null, h('p', {}, 'YouTube không cho phần mềm lấy tiếng từ video. Để có bài tập từng nốt, hãy đưa vào một tệp của bài này: bản nhạc, MIDI, hoặc bản thu âm bạn có quyền dùng.')].filter(Boolean)),
      h('div', { class: 'row' }, h('label', { class: 'alt pick' }, have ? 'Đổi tệp khác' : 'Chọn tệp', inp), rec, v.title ? h('a', { href: 'https://musescore.com/sheetmusic?text=' + q, target: '_blank', rel: 'noopener noreferrer' }, 'Tìm bản nhạc trên MuseScore') : null), msg);
  }
  draw();
}
