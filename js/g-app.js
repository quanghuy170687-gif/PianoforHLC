// Các trang của phần guitar
import { piano } from './audio.js';
import { input, micBuffer, startMic, stopMic, onStatus } from './input.js';
import { pitchHz } from './detect.js';
import { h } from './player.js';
import { store, save, touchDay } from './store.js';
import { guitar, Board, hear, hearNeed, gname } from './g-board.js';
import { GPlayer } from './g-player.js';
import { CHORDS, GSONGS, GLEVELS, OPEN, loadSong, midiOf, fromScore } from './g-data.js';
import { parseXml } from './score.js';
import { scores } from './store.js';
import { ACCEPT, importFile, importAudio, recorder } from './mine.js';
import { ytBox, ytView } from './youtube.js';
import { GCHAPTERS, GLESSONS } from './g-lessons.js';

const btn = (label, fn, cls = '') => h('button', { type: 'button', class: cls, onclick: fn }, label);
const link = (label, href, cls = '') => h('a', { href, class: cls }, label);
export const gdone = () => GLESSONS.filter(l => store.done[l.id]).length;
export const gnext = () => GLESSONS.find(l => !store.done[l.id]) || GLESSONS[GLESSONS.length - 1];
export const gcount = GLESSONS.length;

/* ----- hình vẽ ----- */
export function chordSvg(c) {
  const X = s => 24 + (6 - s) * 18, Y = f => 40 + (f - 0.5) * 24; let o = '';
  for (let s = 1; s <= 6; s++) o += `<path d="M${X(s)} 40V136" stroke="#1c1413" stroke-width="${1 + s * .22}"/>${c.f[s] < 0 ? `<path d="M${X(s) - 4} 23l8 8m0-8l-8 8" stroke="#a3182b" stroke-width="2"/>` : c.f[s] === 0 ? `<circle cx="${X(s)}" cy="27" r="4.5" fill="none" stroke="#1c1413" stroke-width="1.6"/>` : ''}`;
  for (let f = 0; f <= 4; f++) o += `<path d="M23 ${40 + f * 24}H115" stroke="#1c1413" stroke-width="${f ? 1.2 : 5}"/>`;
  if (c.barre) { const a = Math.max(...c.strs), b = Math.min(...c.strs); o += `<rect x="${X(a) - 8}" y="${Y(c.barre) - 8}" width="${X(b) - X(a) + 16}" height="16" rx="8" fill="#1c1413"/>`; }
  for (const s of c.strs) if (c.f[s] > 0) o += `<circle cx="${X(s)}" cy="${Y(c.f[s])}" r="8.5" fill="#1c1413"/><text x="${X(s)}" y="${Y(c.f[s]) + 4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${c.g[s]}</text>`;
  return `<svg viewBox="0 0 138 142" role="img" aria-label="Sơ đồ hợp âm ${c.name}">${o}</svg>`;
}
const body = (x = 0, col = '#d9a45c') => `<g transform="translate(${x} 0)"><path d="M250 72c26-26 64-26 82-8c14 13 30 12 46 0c30-22 82-14 96 26c8 22 8 38 0 60c-14 40-66 48-96 26c-16-12-32-13-46 0c-18 18-56 18-82-8c-22-24-22-72 0-96z" fill="${col}" stroke="#5a3412" stroke-width="4"/><circle cx="350" cy="120" r="27" fill="#1d0f08" stroke="#7b4a1d" stroke-width="6"/><rect x="418" y="92" width="13" height="56" rx="3" fill="#3a2010"/><rect x="66" y="106" width="262" height="28" fill="#4d2f1f"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${78 + i * 22} 106v28" stroke="#cfc8be" stroke-width="2"/>`).join('')}<path d="M66 102l-46 -6q-8 0 -8 8v32q0 8 8 8l46 -6z" fill="#3a2010"/><rect x="63" y="104" width="5" height="32" fill="#efe6d4"/>${Array.from({ length: 6 }, (_, i) => `<path d="M24 ${106 + i * 5.6}L66 ${110 + i * 4}H424" fill="none" stroke="#f1e6cf" stroke-width="${.8 + i * .2}"/>`).join('')}${[24, 38, 52].map(p => `<circle cx="${p}" cy="90" r="5" fill="#cfc8be"/><circle cx="${p}" cy="150" r="5" fill="#cfc8be"/>`).join('')}</g>`;
export const guitarSvg = () => `<svg viewBox="6 46 480 148" aria-hidden="true">${body()}</svg>`;
const T = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="15" font-weight="600" fill="currentColor">${t}</text>`;
const FIGS = {
  parts: () => `<svg viewBox="0 0 490 250" role="img" aria-label="Các phần của đàn guitar">${body()}<g stroke="#a3182b" stroke-width="2"><path d="M38 80V44M89 138V206M210 104V44M350 90V34M425 152V214"/></g>${T(44, 36, 'Khóa đàn')}${T(100, 224, 'Ngăn 1')}${T(210, 36, 'Cần đàn')}${T(350, 26, 'Lỗ thoát âm')}${T(425, 232, 'Ngựa đàn')}</svg>`,
  fingers: () => { const FG = [[-34, 20, -44, -62], [-8, 12, -9, -84], [18, 16, 26, -66], [42, 32, 58, -30]]; const hand = (cx, m, ns, col, th) => { const s = m ? -1 : 1; return `<g stroke="#e9b896" stroke-width="29" stroke-linecap="round"><line x1="${cx - s * 58}" y1="196" x2="${cx - s * 92}" y2="152"/>${FG.map(([a, b, c, d]) => `<line x1="${cx + s * a}" y1="${130 + b}" x2="${cx + s * c}" y2="${130 + d}"/>`).join('')}</g><path d="M${cx - 48} 150Q${cx} 128 ${cx + 48} 150L${cx + 42} 238Q${cx} 252 ${cx - 42} 238Z" fill="#e9b896" stroke="#e9b896" stroke-width="14" stroke-linejoin="round"/>${ns.map((n, i) => n ? `<circle cx="${cx + s * FG[i][2]}" cy="${130 + FG[i][3]}" r="12.5" fill="${col}"/><text x="${cx + s * FG[i][2]}" y="${135.5 + FG[i][3]}" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">${n}</text>` : '').join('')}${th ? `<circle cx="${cx - s * 92}" cy="152" r="12.5" fill="${col}"/><text x="${cx - s * 92}" y="157" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">${th}</text>` : ''}`; }; return `<svg viewBox="0 0 480 296" role="img" aria-label="Tay trái đánh số 1 đến 4 từ ngón trỏ tới ngón út, tay phải là p, i, m, a">${hand(125, true, [1, 2, 3, 4], '#3d8f0b')}${hand(355, false, ['i', 'm', 'a', ''], '#a3182b', 'p')}${T(125, 284, 'Tay trái')}${T(355, 284, 'Tay phải')}</svg>`; },
  tab: () => { const N = [[1, 0, 90], [2, 3, 160], [2, 1, 230], [3, 2, 300], [5, 3, 370]]; return `<svg viewBox="0 0 440 190" role="img" aria-label="Ví dụ một dòng tab">${[1, 2, 3, 4, 5, 6].map(s => `<path d="M56 ${s * 26}H430" stroke="#6a5d5a" stroke-width="${.8 + s * .25}"/><text x="4" y="${s * 26 + 5}" font-size="14" font-weight="600" fill="currentColor">Dây ${s}</text>`).join('')}${N.map(([s, f, x]) => `<circle cx="${x}" cy="${s * 26}" r="13" fill="#74c832"/><text x="${x}" y="${s * 26 + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#0d1a05">${f}</text>`).join('')}</svg>`; },
};

/* ----- trang ----- */
export function guitarView(k, { app, later, toast, dialog, rebuild }) {
  later(() => { guitar.silence(); }); guitar.load();
  const quiet = cb => { const f = hear(() => [], cb || (() => {})); return f; };
  if (k === 'guitar') return path(); if (/^g-\d/.test(k)) return lesson(k); if (k.startsWith('gtap-')) return practice(k.slice(5));
  if (k.startsWith('gyt-')) return ytView(k, k.slice(4), 'guitar', { app, later, dialog, toast }, el => { const B = new Board(el, { maxFret: 5 }), off = quiet(); return () => { off(); B.dispose(); }; });
  if (k === 'guitar-bai') return songs(); if (k === 'guitar-hop-am') return chords(); if (k === 'guitar-len-day') { const b = h('div', { class: 'wrap songs' }, h('h1', {}, 'Lên dây')); app.append(b); return later(tuner(b)); }
  return path();

  function path() {
    const nx = gnext(), n = gdone(), kb = h('div', { class: 'herokb gb' });
    app.append(h('section', { class: 'hero' }, h('div', { class: 'wrap' }, h('h1', {}, 'Học guitar từ sáu dây buông'), h('p', {}, n ? `Bạn đã học xong ${n} trên ${gcount} bài.` : 'Từ cách cầm đàn, lên dây, đọc tab tới đệm hát và rải ngón. Bật micro để phần mềm nghe đàn thật của bạn.'),
      h('div', { class: 'row' }, link(n ? `Học tiếp: ${nx.title}` : 'Bắt đầu bài 1', '#' + nx.id, 'cta'), link('Chọn bài hát', '#guitar-bai', 'cta alt'))), kb));
    const B = new Board(kb, { maxFret: 3 }); B.show(CHORDS.Em); later(() => B.dispose()); later(quiet());
    app.append(h('div', { class: 'wrap path' }, ...GCHAPTERS.map((c, i) => h('section', { class: 'chap' }, h('div', { class: 'ch' }, h('h2', {}, `Chương ${i + 1}. ${c.title}`), h('p', {}, c.sub), h('p', { class: 'cnt' }, `${c.lessons.filter(l => store.done[l.id]).length}/${c.lessons.length} bài`)),
      h('ol', {}, ...c.lessons.map((l, j) => h('li', {}, h('a', { href: '#' + l.id, class: store.done[l.id] ? 'ok' : l.id === nx.id ? 'cur' : '' }, h('span', { class: 'no' }, store.done[l.id] ? '✓' : `${i + 1}.${j + 1}`), h('span', { class: 'ti' }, l.title), h('span', { class: 'mi' }, `${l.min} phút`)))))))));
  }

  function songs() {
    const note = h('div'), mine = h('div'), open = r => { if (!r) return; if (!r.kept) toast('Trình duyệt không cho lưu lâu dài, bài chỉ giữ tới khi đóng trang.'); location.hash = 'gtap-' + r.id; }, bad = e => { console.error(e); note.replaceChildren(h('p', { class: 'err' }, e.scan ? 'Chưa đọc được PDF và ảnh cho guitar.' : e.message)); };
    const inp = h('input', { type: 'file', accept: ACCEPT, onchange: async () => { const f = inp.files[0]; inp.value = ''; if (f) try { open(await importFile(f, { inst: 'guitar', dialog, note })); } catch (e) { bad(e); } } });
    const rec = recorder(async b => { try { open(await importAudio(b, 'Bản thu của tôi', { inst: 'guitar', dialog, note })); } catch (e) { bad(e); } }, bad); later(() => rec.stopRec());
    const drawMine = async () => { const a = (await scores.all()).filter(s => s.inst === 'guitar'); mine.replaceChildren(...(a.length ? [h('h2', {}, 'Bài của bạn'), h('ul', { class: 'list' }, ...a.map(s => { let armed = false; const d = btn('Xóa', async () => { if (!armed) { armed = true; d.textContent = 'Bấm lần nữa để xóa'; setTimeout(() => { armed = false; d.textContent = 'Xóa'; }, 3000); return; } await scores.del(s.id); drawMine(); }, 'mini'); return h('li', {}, link(s.title, '#gtap-' + s.id), h('span', {}, s.composer || ''), h('span', { class: 'cnt' }, d)); }))] : [])); }; drawMine();
    app.append(h('div', { class: 'wrap songs' }, h('h1', {}, 'Bài hát cho guitar'), ytBox('guitar'), h('label', { class: 'drop' }, h('b', {}, 'Tải bài của bạn lên'), h('span', {}, 'Bản nhạc MusicXML, MIDI, hoặc tệp âm thanh (MP3, M4A, WAV). Máy tự xếp nốt lên cần đàn.'), inp), h('div', { class: 'row recrow' }, rec, h('span', { class: 'cnt' }, 'Hoặc thu tiếng đàn bằng micro để máy chép lại.')), note, mine, ...Object.entries(GLEVELS).map(([lv, t]) => h('section', {}, h('h2', {}, t), h('ul', { class: 'list' }, ...GSONGS.filter(s => !s.hidden && s.level === +lv).map(s => h('li', {}, link(s.title, '#gtap-' + s.id), h('span', {}, [s.composer, loadSong(s.id).chords.join(' ')].filter(Boolean).join(' · ')), h('span', { class: 'cnt' }, store.gbest?.[s.id] ? `tốt nhất ${store.gbest[s.id]}%` : ''))))))));
  }

  async function practice(id) {
    let s = loadSong(id), u; if (!s) { u = await scores.get(id); if (location.hash.slice(1) !== k) return; if (!u) return songs(); try { s = fromScore(parseXml(u.xml, u.title), id); s.title = u.title; } catch (e) { console.error(e); app.append(h('div', { class: 'wrap songs' }, h('p', { class: 'err' }, e.message), link('Về danh sách bài hát', '#guitar-bai'))); return; } } touchDay();
    const box = h('div', { class: 'practice' }, h('div', { class: 'phead' }, link('← Bài hát', '#guitar-bai', 'back'), h('h1', {}, s.title), h('span', {}, s.composer), u?.raw ? btn('Chỉnh lại', () => rebuild(u), 'mini') : null, u?.yt ? link('Xem video', '#gyt-' + u.yt, 'back') : null, h('div', { class: 'ghint' }, s.chords.length ? `Hợp âm: ${s.chords.join(', ')}` : ''))); app.append(box);
    const P = new GPlayer(box, s, { mode: 'demo' }); later(() => P.destroy()); globalThis.__gp = P;
  }

  function chords() {
    const nm = h('p', { class: 'fnote' }), sub = h('p', { class: 'fsub' }), bd = h('div', { class: 'kbwrap' }), list = h('div', { class: 'cgrid' }); let B;
    const pick = (c, play) => { B.show(c); nm.textContent = c.name; sub.textContent = `${c.vn}. Gồm các nốt ${[...new Set(c.strs.map(s => gname(midiOf(s, c.f[s]))))].join(', ')}.`; list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === c.name))); if (play) { piano.resume(); B.strumAll('d'); } };
    app.append(h('div', { class: 'gchords' }, list, h('div', { class: 'gcd' }, h('div', {}, nm, sub), bd)));
    B = new Board(bd, { maxFret: 4 }); later(() => B.dispose()); later(quiet());
    for (const c of Object.values(CHORDS)) { const b = btn(c.name, () => pick(c, true)); b.dataset.c = c.name; const d = h('span', { 'aria-hidden': 'true' }); d.innerHTML = chordSvg(c); b.append(d); list.append(b); } pick(CHORDS.Em);
  }

  /** Máy lên dây dùng micro, kèm tiếng mẫu. Trả về hàm hủy. */
  function tuner(host) {
    let sel = 0, raf, hist = [], last = 0; const ok = new Set();
    const note = h('p', { class: 'tn' }, '–'), tip = h('p', { class: 'tt', 'aria-live': 'polite' }), nd = h('i'), mic = btn('', async () => { if (input.mic) stopMic(); else try { await startMic(); } catch (e) { toast(e.message); } });
    const strs = h('div', { class: 'tstr' }, ...[6, 5, 4, 3, 2, 1].map(s => { const b = btn(`Dây ${s}`, () => { sel = sel === s ? 0 : s; piano.resume(); guitar.pluck(s, OPEN[s], 0.8); hist = []; draw(); }); b.dataset.s = s; b.append(h('b', {}, gname(OPEN[s]))); return b; }));
    const draw = () => { mic.textContent = input.mic ? 'Tắt micro' : 'Bật micro để lên dây'; mic.className = input.mic ? 'alt' : 'cta'; strs.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', String(+b.dataset.s === sel)); b.classList.toggle('ok', ok.has(+b.dataset.s)); }); if (!input.mic) { note.textContent = '–'; nd.style.left = '50%'; nd.className = ''; tip.textContent = 'Bấm tên dây để nghe tiếng mẫu, hoặc bật micro rồi gảy từng dây trên đàn thật.'; } else tip.textContent = 'Gảy một dây và để dây ngân.'; };
    host.append(h('div', { class: 'tuner' }, note, h('div', { class: 'tm' }, h('span'), nd), tip, strs, mic)); const off = onStatus(k => k === 'mic' && draw()); draw();
    const loop = t => { raf = requestAnimationFrame(loop); if (!input.mic || t - last < 70) return; last = t; const buf = micBuffer(), hz = buf && pitchHz(buf, piano.ctx.sampleRate); if (!hz) return;
      const m = 69 + 12 * Math.log2(hz / 440); hist.push(m); if (hist.length > 5) hist.shift(); const v = [...hist].sort((a, b) => a - b)[hist.length >> 1]; if (hist.length < 3 || Math.abs(m - v) > 0.6) return;
      const s = sel || [1, 2, 3, 4, 5, 6].reduce((a, b) => (Math.abs(OPEN[b] - v) < Math.abs(OPEN[a] - v) ? b : a)), c = (v - OPEN[s]) * 100, good = Math.abs(c) <= 6;
      note.textContent = `Dây ${s} · ${gname(OPEN[s])}`; nd.style.left = `${50 + Math.max(-48, Math.min(48, c))}%`; nd.className = good ? 'ok' : ''; tip.textContent = good ? 'Chuẩn rồi. Sang dây tiếp theo.' : Math.abs(c) > 250 ? `Đang nghe được nốt ${gname(Math.round(v))}, còn xa. ${c < 0 ? 'Vặn căng dây từ từ.' : 'Vặn chùng dây từ từ.'}` : c < 0 ? 'Hơi thấp, vặn căng dây thêm.' : 'Hơi cao, vặn chùng dây bớt.'; if (good && !ok.has(s)) { ok.add(s); strs.querySelector(`[data-s="${s}"]`).classList.add('ok'); } };
    raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); off(); };
  }

  function lesson(id) {
    const at = GLESSONS.findIndex(l => l.id === id), L = GLESSONS[at]; if (!L) return path(); const nextL = GLESSONS[at + 1]; store.glast = id; save();
    let i = 0, off = []; const dots = h('div', { class: 'dots' }), bd = h('div', { class: 'lbody' }), foot = h('div', { class: 'lfoot' });
    app.append(h('div', { class: 'lesson' }, h('div', { class: 'lhead' }, link('← Lộ trình', '#guitar', 'back'), h('h1', {}, `${L.no} ${L.title}`), dots), bd, foot));
    const clear = () => { off.forEach(f => f()); off = []; bd.textContent = ''; guitar.silence(); }; later(clear);
    const go = n => { if (n >= L.steps.length) return done(); i = n; show(); };
    function done() { clear(); store.done[id] = 1; touchDay(); save(); dots.replaceChildren(); foot.replaceChildren(); bd.className = 'lbody'; bd.append(h('div', { class: 'fin' }, h('h2', {}, `Xong bài ${L.no}`), h('p', {}, nextL ? `Bài tiếp theo là ${nextL.title}. Nghỉ cho đầu ngón tay bớt đau rồi học tiếp.` : 'Bạn đã đi hết lộ trình guitar. Giờ hãy chọn một bài hát bạn thích.'), h('div', { class: 'row' }, nextL ? link('Bài tiếp theo', '#' + nextL.id, 'cta') : link('Chọn bài hát', '#guitar-bai', 'cta'), btn('Học lại bài này', () => go(0), 'alt')))); }
    function show() {
      clear(); const s = L.steps[i], last = i === L.steps.length - 1, lab = last ? 'Hoàn thành bài' : 'Tiếp tục';
      dots.replaceChildren(...L.steps.map((_, n) => h('button', { type: 'button', 'aria-label': `Bước ${n + 1}`, 'aria-current': n === i ? 'step' : null, class: n < i ? 'ok' : '', onclick: () => go(n) })));
      foot.replaceChildren(i ? btn('Quay lại', () => go(i - 1), 'alt') : h('span'), h('span', { class: 'st' }, `Bước ${i + 1} trên ${L.steps.length}`), btn(lab, () => go(i + 1), s.k === 'read' || s.k === 'tune' ? 'cta' : 'alt'));
      bd.className = 'lbody k-' + s.k; ({ read, find, tune, chord, play })[s.k](s, { label: lab, go: () => go(i + 1) }); scrollTo(0, 0);
    }
    const board = (o, cb = () => {}, want = () => []) => { const e = h('div', { class: 'kbwrap low' }); bd.append(e); const B = new Board(e, { onplay: cb, ...o }); off.push(() => B.dispose(), hear(want, cb)); return B; };
    const auto = adv => { const t = setTimeout(adv.go, 1200); off.push(() => clearTimeout(t)); };
    function read(s) {
      const fig = s.fig || s.chords ? h('div', { class: 'fig' + (s.chords ? ' cf' : '') }) : null; if (s.fig) fig.innerHTML = FIGS[s.fig](); else if (s.chords) fig.innerHTML = s.chords.map(c => `<figure>${chordSvg(CHORDS[c])}<figcaption>${c}</figcaption></figure>`).join('');
      bd.append(h('div', { class: 'read' + (fig ? ' two' : '') }, h('div', {}, h('h2', {}, s.h), ...s.t.map(t => h('p', {}, t))), fig));
      if (s.board) { const B = board({ maxFret: 3 }); if (s.dots) B.show(null, s.dots.map(([a, f]) => ({ s: a, f, g: f }))); }
    }
    function tune(s) { const w = h('div', { class: 'read mid' }, h('h2', {}, s.h), h('p', {}, s.text)); bd.append(w); off.push(tuner(w)); }
    function find(s, adv) {
      const ask = h('p', { class: 'ask', 'aria-live': 'polite' }), cnt = h('p', { class: 'cnt' }); bd.append(h('div', { class: 'read mid' }, h('h2', {}, s.h), h('p', {}, s.text), ask, cnt)); let n = 0, miss = 0, t0 = 0;
      const nt = x => ({ s: x[0], f: x[1], g: x[1], midi: midiOf(...x) });
      const B = board({ maxFret: 3 }, e => { if (e.k !== 'note' || n >= s.list.length || e.cross) return; const c = nt(s.list[n]), hit = e.s ? e.s === c.s && e.f === c.f : e.midi === c.midi; if (hit) { if (e.s) B.mk(c.s, c.f, true); n++; miss = 0; t0 = performance.now(); } else if (e.s && performance.now() - t0 > 250) { B.mk(e.s, e.f, false); miss++; } upd(); if (n >= s.list.length) auto(adv); }, () => (n < s.list.length ? [midiOf(...s.list[n])] : []));
      const upd = () => { const c = s.list[n] && nt(s.list[n]); cnt.textContent = `${n}/${s.list.length}`; ask.textContent = c ? `Dây ${c.s}${c.f ? `, ngăn ${c.f}` : ''} (${gname(c.midi)})` : 'Tốt lắm!'; B.show(null, c && (!s.blind || miss >= 2) ? [c] : null); }; upd();
    }
    function chord(s, adv) {
      const c = CHORDS[s.chord], cnt = h('p', { class: 'cnt', 'aria-live': 'polite' }), f = h('div', { class: 'fig cf' }); f.innerHTML = `<figure>${chordSvg(c)}</figure>`;
      bd.append(h('div', { class: 'read two' }, h('div', {}, h('h2', {}, `${c.name}, ${c.vn}`), h('p', {}, s.text), cnt), f)); let n = 0, set = new Set(), t0 = 0; const need = hearNeed(c.strs.length);
      const upd = () => { cnt.textContent = n >= 4 ? 'Tốt lắm!' : `Quạt xuống bốn lần: ${n}/4`; }; upd();
      const hit = () => { if (n >= 4) return; n++; upd(); if (n === 4) auto(adv); };
      const B = board({ maxFret: 3 }, e => { if (e.k === 'strum') return hit(); if (e.src !== 'mic') return; const t = performance.now(); if (t - t0 > 700) { set = new Set(); t0 = t; } set.add(e.midi); if (set.size === need) hit(); }, () => c.strs.map(x => midiOf(x, c.f[x]))); B.show(c, null, 'd');
    }
    function play(s, adv) {
      bd.append(h('p', { class: 'tip' }, s.text)); const P = new GPlayer(bd, loadSong(s.song), { mode: s.mode, rate: s.rate, onresult: r => (r.whole && r.pass && (r.mode === s.mode || r.mode === 'tempo') ? adv : null) }); off.push(() => P.destroy()); globalThis.__gp = P;
      const flat = matchMedia('(max-height:500px) and (orientation:landscape)'), snap = () => { if (flat.matches) setTimeout(() => P.root.isConnected && P.root.scrollIntoView({ block: 'start' }), 260); }; flat.addEventListener('change', snap); off.push(() => flat.removeEventListener('change', snap)); snap();
    }
    go(0);
  }
}

export function guitarDevices(dialog, err = '') {
  dialog('Đàn guitar của bạn', err ? h('p', { class: 'err' }, err) : '', h('h3', {}, 'Nghe đàn thật qua micro'), h('p', {}, input.mic ? 'Đang nghe qua micro.' : 'Đặt máy cách đàn khoảng nửa mét, phòng yên tĩnh. Hãy lên dây trước, vì đàn lệch dây thì phần mềm không nhận đúng nốt.'), h('p', {}, 'Micro nghe tốt từng nốt đơn. Với hợp âm, phần mềm chỉ kiểm tra được phần lớn các nốt có vang lên, chưa chỉ ra được dây nào bấm hỏng.'),
    h('div', { class: 'row' }, btn(input.mic ? 'Tắt micro' : 'Bật micro', async () => { if (input.mic) { stopMic(); guitarDevices(dialog); } else try { await startMic(); guitarDevices(dialog); } catch (e) { guitarDevices(dialog, e.message); } }, 'alt')),
    h('h3', {}, 'Chưa có đàn'), h('p', {}, 'Chạm cần đàn trên màn hình. Vuốt dọc qua vùng gảy để quạt hợp âm. Trên máy tính, phím 1 đến 6 gảy từng dây, mũi tên xuống và lên để quạt.'));
}
