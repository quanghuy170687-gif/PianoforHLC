import { piano, asset } from './audio.js';
import { input, listen, onStatus, notifyStatus, connectMidi, midiPermission, startMic, stopMic } from './input.js';
import { Keyboard } from './keyboard.js';
import { Player, h } from './player.js';
import { Sheet } from './sheet.js';
import { parseXml, songXml, noteName, chord, unpackMxl, midiToXml, decodeText } from './score.js';
import { SONGS, song, LEVELS } from './songs.js';
import { CHAPTERS, LESSONS, lesson } from './lessons.js';
import { store, save, scores, touchDay } from './store.js';
import { ACCEPT, askBuild, importFile, importAudio, recorder } from './mine.js';
import { ytBox, ytView } from './youtube.js';
import { guitarView, guitarDevices, guitarSvg, gdone, gnext, gcount } from './g-app.js';

const app = document.getElementById('app'), dlg = document.getElementById('dlg');
let cleanup = [], inst = '';
const nm = m => noteName(m, store.labels === 'none' ? 'solfa' : store.labels);
const btn = (label, fn, cls = '') => h('button', { type: 'button', class: cls, onclick: fn }, label);
const link = (label, href, cls = '') => h('a', { href, class: cls }, label);
let tt; const toast = t => { const e = document.getElementById('toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => (e.className = ''), 4200); };
const later = fn => cleanup.push(fn);

/* ---------- Màn hình đầu: chọn loại đàn ---------- */
function choose() {
  const n = LESSONS.filter(l => store.done[l.id]).length, nx = LESSONS.find(l => !store.done[l.id]) || LESSONS[LESSONS.length - 1], g = gdone();
  const keys = '<svg viewBox="0 0 480 148" aria-hidden="true">' + Array.from({ length: 10 }, (_, i) => `<rect x="${i * 48 + 1}" y="0" width="46" height="146" rx="5" fill="#fff"/>`).join('') + [0, 1, 3, 4, 5, 7, 8].map(i => `<rect x="${i * 48 + 33}" y="0" width="29" height="90" rx="3" fill="#17110f"/>`).join('') + '</svg>';
  const card = (cls, href, title, text, done, total, next, art) => { const a = h('span', { class: 'art' }); a.innerHTML = art; return h('a', { class: 'inst ' + cls, href }, a, h('span', { class: 'it' }, h('b', {}, title), h('span', {}, done ? `Đã học ${done} trên ${total} bài. Tiếp theo: ${next}` : text), h('span', { class: 'cta' }, done ? 'Học tiếp' : `Học ${title.toLowerCase()}`))); };
  app.append(h('div', { class: 'choose' }, h('h1', {}, 'Hôm nay bạn học đàn nào?'), h('div', { class: 'insts' },
    card('pn', '#hoc', 'Piano', `${LESSONS.length} bài, từ phím đầu tiên tới Für Elise. Mở được bản nhạc của bạn.`, n, LESSONS.length, nx.title, keys),
    card('gt', '#guitar', 'Guitar', `${gcount} bài: lên dây, đọc tab, hợp âm, đệm hát và rải ngón.`, g, gcount, gnext().title, guitarSvg()))));
}

/* ---------- Trang chủ: lộ trình ---------- */
function home() {
  const next = LESSONS.find(l => !store.done[l.id]) || LESSONS[LESSONS.length - 1], n = LESSONS.filter(l => store.done[l.id]).length;
  const kb = h('div');
  app.append(h('section', { class: 'hero' },
    h('div', { class: 'wrap' }, h('h1', {}, 'Học đàn piano từ phím đầu tiên'),
      h('p', {}, n ? `Bạn đã học xong ${n} trên ${LESSONS.length} bài${store.days.length > 1 ? ` trong ${store.days.length} ngày tập` : ''}.` : 'Chưa cần biết nốt nhạc. Mỗi bài từ 5 đến 15 phút, có bản nhạc, nốt rơi và số ngón tay trên từng phím.'),
      h('div', { class: 'row' }, link(n ? `Học tiếp: ${next.title}` : 'Bắt đầu bài 1', '#' + next.id, 'cta'), link('Tập bản nhạc của bạn', '#ban-nhac', 'cta alt'))),
    h('div', { class: 'herokb' }, kb)));
  const K = new Keyboard(kb, { from: innerWidth < 600 ? 60 : 48, to: innerWidth < 600 ? 76 : 84, labels: store.labels, pc: true }); later(() => K.dispose());
  later(listen(e => { K.press(e.midi, e.type === 'on'); e.type === 'on' ? K.mark(e.midi, e.midi < 60 ? 'L' : 'R') : K.unmark(e.midi); }));
  app.append(h('div', { class: 'wrap path' }, ...CHAPTERS.map((c, i) => {
    const d = c.lessons.filter(l => store.done[l.id]).length;
    return h('section', { class: 'chap' }, h('div', { class: 'ch' }, h('h2', {}, `Chương ${i + 1}. ${c.title}`), h('p', {}, c.sub), h('p', { class: 'cnt' }, `${d}/${c.lessons.length} bài`)),
      h('ol', {}, ...c.lessons.map((l, j) => h('li', {}, h('a', { href: '#' + l.id, class: store.done[l.id] ? 'ok' : l.id === next.id ? 'cur' : '' }, h('span', { class: 'no' }, store.done[l.id] ? '✓' : `${i + 1}.${j + 1}`), h('span', { class: 'ti' }, l.title), h('span', { class: 'mi' }, `${l.min} phút`))))));
  })));
}

/* ---------- Bài học ---------- */
function lessonView(id) {
  const L = lesson(id); if (!L) return home();
  store.last = id; save();
  const at = LESSONS.findIndex(l => l.id === id), nextL = LESSONS[at + 1];
  let i = 0, off = [];
  const dots = h('div', { class: 'dots' }), body = h('div', { class: 'lbody' }), foot = h('div', { class: 'lfoot' });
  app.append(h('div', { class: 'lesson' }, h('div', { class: 'lhead' }, link('← Lộ trình', '#hoc', 'back'), h('h1', {}, `${L.no} ${L.title}`), dots), body, foot));
  const clear = () => { off.forEach(f => f()); off = []; body.textContent = ''; piano.silence(); }; later(clear);
  const go = k => { if (k >= L.steps.length) return done(); i = k; show(); };
  function done() {
    clear(); store.done[id] = 1; touchDay(); save(); dots.replaceChildren(); foot.replaceChildren();
    body.className = 'lbody'; body.append(h('div', { class: 'fin' }, h('h2', {}, `Xong bài ${L.no}`), h('p', {}, nextL ? `Bài tiếp theo là ${nextL.title}. Nghỉ tay một phút rồi học tiếp, hoặc để mai: học đều mỗi ngày tốt hơn học dồn.` : 'Bạn đã đi hết lộ trình. Giờ hãy chọn một bản nhạc bạn thích và luyện từng đoạn.'),
      h('div', { class: 'row' }, nextL ? link('Bài tiếp theo', '#' + nextL.id, 'cta') : link('Chọn bản nhạc', '#ban-nhac', 'cta'), btn('Học lại bài này', () => go(0), 'alt'))));
  }
  function show() {
    clear(); const s = L.steps[i], last = i === L.steps.length - 1;
    dots.replaceChildren(...L.steps.map((_, k) => h('button', { type: 'button', 'aria-label': `Bước ${k + 1}`, 'aria-current': k === i ? 'step' : null, class: k < i ? 'ok' : '', onclick: () => go(k) })));
    foot.replaceChildren(i ? btn('Quay lại', () => go(i - 1), 'alt') : h('span'), h('span', { class: 'st' }, `Bước ${i + 1} trên ${L.steps.length}`), btn(last ? 'Hoàn thành bài' : 'Tiếp tục', () => go(i + 1), s.k === 'read' || s.k === 'song' ? 'cta' : 'alt'));
    const adv = { label: last ? 'Hoàn thành bài' : 'Tiếp tục', go: () => go(i + 1) };
    body.className = 'lbody k-' + s.k;
    ({ read, find, quiz, play: playStep, song: playStep })[s.k](s, adv);
  }
  const kbd = (o = {}) => { const e = h('div'); body.append(h('div', { class: 'kbwrap low' }, e)); const small = innerWidth < 600, r = o.range || (o.def || [55, 79]); const K = new Keyboard(e, { from: r[0], to: small && !o.range ? r[0] + 21 : r[1], labels: o.hide ? 'none' : store.labels, hide: !!o.hide, pc: true }); off.push(() => K.dispose()); off.push(listen(x => K.press(x.midi, x.type === 'on'))); return K; };
  const auto = (adv, ms = 1100) => { const t = setTimeout(adv.go, ms); off.push(() => clearTimeout(t)); };

  function read(s) {
    const two = s.fig || s.sheet, fig = h('div', { class: 'fig' });
    if (s.fig) fig.innerHTML = s.fig(); // hình vẽ có sẵn trong mã nguồn
    body.append(h('div', { class: 'read' + (two ? ' two' : '') }, h('div', {}, h('h2', {}, s.h), ...s.t.map(t => h('p', {}, t))), two ? fig : null));
    if (s.sheet) { const sh = new Sheet(fig); fig.classList.add('st'); sh.load(parseXml(songXml({ title: '', time: [4, 4], ...s.sheet })), { perLine: 2, zoom: innerWidth < 600 ? 0.75 : 1 }); }
    if (s.keys) { const small = innerWidth < 600; const r = s.range || (s.hand === 'L' ? [43, 67] : null); const K = kbd({ range: r && small ? [r[0], Math.min(r[1], r[0] + 24)] : r, def: [55, 79] }); for (const m in s.keys) K.mark(+m, s.hand === 'L' || (+m < 60 && s.keys[60]) ? 'L' : 'R', s.keys[m]); }
  }
  function find(s, adv) {
    const ask = h('p', { class: 'ask', 'aria-live': 'polite' }), cnt = h('p', { class: 'cnt' });
    body.append(h('div', { class: 'read mid' }, h('h2', {}, s.h), h('p', {}, s.text), ask, cnt));
    const K = kbd({ hide: s.hide, range: s.range }); let n = 0, prev = -1;
    const whites = [60, 62, 64, 65, 67, 69, 71];
    const list = s.seq || (s.random ? Array.from({ length: s.random }, () => { let m; do m = whites[Math.floor(Math.random() * 7)]; while (m === prev); return (prev = m); }) : null);
    const left = new Set(s.set || []); const samePc = s.set && new Set(s.set.map(x => x % 12)).size < s.set.length; const total = list ? list.length : s.any || left.size;
    const upd = () => { cnt.textContent = `${n}/${total}`; ask.textContent = n >= total ? 'Tốt lắm!' : list ? nm(list[n]) : ''; };
    upd(); const got = new Set();
    off.push(onStatus(k => k === 'labels' && upd()));
    off.push(listen(e => {
      if (e.type !== 'on' || n >= total) return;
      if (s.any) { if (!got.has(e.midi)) { got.add(e.midi); n++; } K.flash(e.midi, 'ok'); }
      else if (list) { if (e.midi % 12 === list[n] % 12) { n++; K.flash(e.midi, 'ok', 400); } else { K.flash(e.midi, 'bad', 400); toast(`Đó là ${nm(e.midi)}, cần tìm ${nm(list[n])}`); } }
      else { const m = [...left].find(x => x === e.midi || (!samePc && e.src === 'midi' && x % 12 === e.midi % 12)); if (m !== undefined) { left.delete(m); n++; K.mark(m, 'ok'); } else if (!s.set.includes(e.midi)) K.flash(e.midi, 'bad', 400); }
      upd(); if (n >= total) auto(adv);
    }));
  }
  function quiz(s, adv) {
    const box = h('div', { class: 'qnote' }), ask = h('p', { class: 'ask', 'aria-live': 'polite' }, 'Đây là nốt gì?'), cnt = h('p', { class: 'cnt' });
    body.append(h('div', { class: 'read two' }, h('div', {}, h('h2', {}, s.h), h('p', {}, 'Nhìn nốt trên khuông rồi bấm phím tương ứng.'), ask, cnt), box));
    const lo = Math.min(...s.pool), K = kbd({ range: [lo - 1, innerWidth < 600 ? lo + 16 : lo + 24] });
    const sh = new Sheet(box); let n = 0, ok = 0, cur = -1, tried = false, lock = false;
    const SHARP_N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const next = async () => {
      let m; do m = s.pool[Math.floor(Math.random() * s.pool.length)]; while (m === cur); cur = m; tried = false; ask.textContent = 'Đây là nốt gì?'; cnt.textContent = `Câu ${n + 1} trên ${s.n}`;
      const oct = Math.floor(m / 12) - 1, L0 = SHARP_N[m % 12];
      await sh.load(parseXml(songXml({ time: [4, 4], [s.clef === 'G' ? 'R' : 'L']: `${L0}${oct}w` })), { perLine: 1, zoom: 1.5 });
      if (box.isConnected) lock = false;
    };
    next();
    off.push(listen(e => {
      if (e.type !== 'on' || lock || n >= s.n) return;
      const good = e.midi === cur || (e.src === 'pc' && e.midi % 12 === cur % 12);
      if (good) { K.flash(e.midi, 'ok', 500); if (!tried) ok++; n++; lock = true; ask.textContent = `Đúng, ${nm(cur)}`; if (n >= s.n) { cnt.textContent = `Đúng ngay lần đầu ${ok} trên ${s.n}`; if (ok >= s.n * 0.6) auto(adv, 2200); else { ask.textContent = 'Nên làm lại một lượt'; foot.lastChild.before(btn('Làm lại', () => go(i), 'cta')); } } else setTimeout(() => body.isConnected && box.isConnected && next(), 650); }
      else { tried = true; K.flash(e.midi, 'bad', 500); ask.textContent = e.midi % 12 === cur % 12 ? 'Đúng tên nốt, nhưng ở quãng khác' : `Bạn bấm ${nm(e.midi)}. ${e.midi < cur ? 'Nốt này cao hơn' : 'Nốt này thấp hơn'}`; }
    }));
  }
  function playStep(s, adv) {
    const isSong = s.k === 'song';
    body.append(h('p', { class: 'tip' }, s.text));
    const P = new Player(body, parseXml(songXml(song(s.song))), isSong ? { coach: true, id: s.song } : { mode: s.mode, hands: s.hand, rate: s.rate, id: s.song, onresult: r => (r.pass ? adv : null) });
    off.push(() => P.destroy()); globalThis.__player = P;
    // Điện thoại xoay ngang: màn tập cao đúng bằng màn hình, nên cuộn tới để thấy cả bản nhạc lẫn bàn phím
    const flat = matchMedia('(max-height:500px) and (orientation:landscape)'), snap = () => { if (flat.matches) setTimeout(() => P.root.isConnected && P.root.scrollIntoView({ block: 'start' }), 260); };
    flat.addEventListener('change', snap); off.push(() => flat.removeEventListener('change', snap)); snap();
  }
  go(0);
}

/* ---------- Danh sách bản nhạc ---------- */
let repoList;
async function songsView() {
  const inp = h('input', { type: 'file', id: 'file', accept: ACCEPT + ',.pdf,.png,.jpg,.jpeg', multiple: true, onchange: () => take([...inp.files]) });
  const drop = h('label', { class: 'drop', for: 'file' }, h('b', {}, 'Tải bản nhạc lên'), h('span', {}, 'Kéo tệp vào đây hoặc bấm để chọn. Đọc MusicXML, MIDI, và tệp âm thanh (MP3, M4A, WAV). Với tệp âm thanh, máy tự nghe rồi chép thành nốt.'), inp);
  for (const t of ['dragover', 'dragleave', 'drop']) drop.addEventListener(t, e => { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop') take([...e.dataTransfer.files]); });
  const rec = recorder(async b => { try { const r = await importAudio(b, 'Bản thu của tôi', { inst: 'piano', dialog, note }); if (r) location.hash = 'tap-' + r.id; } catch (e) { note.replaceChildren(h('p', { class: 'err' }, e.message)); } }, e => toast(e.message)); later(() => rec.stopRec());
  const mine = h('div'), repo = h('div'), note = h('div');
  const row = (href, title, sub, extra) => h('li', {}, link(title, href), h('span', {}, sub || ''), extra || '');
  app.append(h('div', { class: 'wrap songs' }, h('h1', {}, 'Bản nhạc'), ytBox('piano'), drop, h('div', { class: 'row recrow' }, rec, h('span', { class: 'cnt' }, 'Hoặc thu tiếng đàn bằng micro để máy chép lại.')), note, mine, repo,
    ...Object.entries(LEVELS).map(([k, l]) => h('section', {}, h('h2', {}, l), h('ul', { class: 'list' }, ...SONGS.filter(s => !s.hidden && s.level === +k).map(s => row('#tap-' + s.id, s.title, s.composer, prog(s.id))))))));
  function prog(id) { const c = Object.keys(store.coach[id] || {}).length; return h('span', { class: 'cnt' }, c ? `đã xong ${c} bước` : ''); }
  async function drawMine() {
    const all = (await scores.all()).filter(s => s.inst !== 'guitar');
    mine.replaceChildren(...(all.length ? [h('h2', {}, 'Bản nhạc của bạn'), h('ul', { class: 'list' }, ...all.map(s => { let armed = false; const d = btn('Xóa', async () => { if (!armed) { armed = true; d.textContent = 'Bấm lần nữa để xóa'; setTimeout(() => { armed = false; d.textContent = 'Xóa'; }, 3000); return; } await scores.del(s.id); delete store.coach[s.id]; save(); drawMine(); }, 'mini'); return row('#tap-' + s.id, s.title, s.composer, h('span', { class: 'cnt' }, prog(s.id), d)); }))] : []));
  }
  async function take(files) {
    note.replaceChildren(); let lastId, scan = false;
    for (const f of files) {
      try {
        const r = await importFile(f, { inst: 'piano', dialog, note }); if (!r) continue; const { id, kept } = r;
        if (!kept) toast('Trình duyệt không cho lưu lâu dài, bản nhạc chỉ giữ tới khi đóng trang.');
        lastId = id;
      } catch (e) { if (e.scan) scan = true; else { console.error(e); note.append(h('p', { class: 'err' }, `${f.name}: ${e.message}`)); } }
    }
    inp.value = '';
    if (scan) note.append(scanHelp());
    else if (lastId && files.length === 1) location.hash = 'tap-' + lastId;
    drawMine();
  }
  drawMine();
  if (!repoList) { try { repoList = JSON.parse(new TextDecoder().decode(await asset('scores/index.json'))); } catch { repoList = []; } }
  if (repoList.length) repo.append(h('h2', {}, 'Bản nhạc trong kho GitHub'), h('ul', { class: 'list' }, ...repoList.map((s, i) => row('#tap-kho-' + i, s.title, s.scanned ? 'Máy đọc từ PDF hoặc ảnh, có thể sai vài nốt' : '', prog('kho-' + s.file)))));
}
const scanHelp = () => h('div', { class: 'scan' }, h('h2', {}, 'PDF và ảnh cần chuyển đổi trước'),
  h('p', {}, 'PDF và ảnh chỉ là hình chụp, chưa có thông tin nốt để phần mềm nghe và chấm. Có hai cách:'),
  h('ol', {}, h('li', {}, 'Đưa tệp vào thư mục scores của kho GitHub. GitHub tự nhận dạng rồi thêm bài vào mục Bản nhạc trong kho sau vài phút.'), h('li', {}, 'Tìm bản MusicXML hoặc MIDI của cùng bài, ví dụ tải từ MuseScore, rồi tải lên tại đây. Cách này chính xác nhất.')),
  h('p', {}, 'Máy nhận dạng tốt với bản in rõ nét, và hay sai với ảnh chụp nghiêng, mờ hoặc nhạc viết tay.'));

async function practice(id) {
  const box = h('div', { class: 'practice' }); app.append(box);
  let sc, key = id, rec;
  try {
    if (id.startsWith('kho-')) {
      repoList ||= JSON.parse(new TextDecoder().decode(await asset('scores/index.json')));
      const r = repoList[+id.slice(4)]; if (!r) throw new Error('Không tìm thấy bản nhạc này trong kho.');
      key = 'kho-' + r.file; const b = new Uint8Array(await asset('scores/' + r.file.split('/').map(encodeURIComponent).join('/')));
      sc = parseXml(/\.midi?$/i.test(r.file) ? midiToXml(b, r.title) : b[0] === 0x50 && b[1] === 0x4b ? unpackMxl(b) : decodeText(b), r.title, { scanned: r.scanned }); if (/^(untitled|title|score)?$/i.test(sc.title)) sc.title = r.title;
    } else if (song(id)) sc = parseXml(songXml(song(id)));
    else { const u = await scores.get(id); if (!u) throw new Error('Không tìm thấy bản nhạc này trong trình duyệt. Có thể bạn đã xóa hoặc đang dùng máy khác.'); sc = parseXml(u.xml, u.title); sc.title = u.title; if (u.raw) { rec = u; sc.warnings.push('Bài này do máy nghe rồi chép lại, nên có thể thừa, thiếu nốt hoặc sai nhịp. Nếu nhịp sai, bấm Chỉnh lại.'); } if (u.kind === 'midi') sc.warnings.push('Tệp MIDI không ghi cách trình bày khuông nhạc, nên bản nhạc này do phần mềm tự dựng và có thể khác sách.'); }
  } catch (e) { console.error(e); box.append(h('div', { class: 'wrap' }, h('p', { class: 'err' }, e.message), link('Về danh sách bản nhạc', '#ban-nhac'))); return; }
  if (!box.isConnected) return;
  touchDay();
  const host = h('div', { class: 'phead' }, link('← Bản nhạc', '#ban-nhac', 'back'), h('h1', {}, sc.title), h('span', {}, sc.composer), sc.warnings.length ? btn('Lưu ý', () => dialog('Lưu ý về bản nhạc', ...sc.warnings.map(w => h('p', {}, w))), 'mini') : '', rec ? btn('Chỉnh lại', () => rebuild(rec), 'mini') : '', rec?.yt ? link('Xem video', '#yt-' + rec.yt, 'back') : ''); box.append(host);
  const P = new Player(box, sc, { coach: true, id: key, coachHost: host }); later(() => P.destroy()); globalThis.__player = P;
}

const rebuild = u => askBuild(dialog, u.raw, { ...u.opt, title: u.title }, async (r, opt) => { await scores.put({ ...u, title: opt.title, xml: r.xml, opt }); delete store.coach[u.id]; save(); setTimeout(route); });
function youtube(k) { ytView(k, k.slice(3), 'piano', { app, later, dialog, toast }, el => { const d = h('div'); el.append(d); const K = new Keyboard(d, { from: innerWidth < 600 ? 60 : 48, to: innerWidth < 600 ? 77 : 84, labels: store.labels, pc: true }); const off = listen(e => { K.press(e.midi, e.type === 'on'); e.type === 'on' ? K.mark(e.midi, e.midi < 60 ? 'L' : 'R') : K.unmark(e.midi); }); return () => { off(); K.dispose(); }; }); }

/* ---------- Đàn tự do ---------- */
function free() {
  const big = h('p', { class: 'fnote', 'aria-live': 'off' }, 'Bấm một phím bất kỳ'), sub = h('p', { class: 'fsub' }, 'Dùng chuột, chạm màn hình, đàn điện, hoặc hàng phím A S D F G H J K L. Phím Z và X đổi quãng tám.');
  const kb = h('div'), wr = h('div', { class: 'kbwrap scrollx' }, kb); app.append(h('div', { class: 'free' }, h('div', { class: 'fmid' }, big, sub), wr));
  const K = new Keyboard(kb, { from: 21, to: 108, labels: store.labels, pc: true, wide: true }); later(() => K.dispose()); wr.scrollLeft = (kb.offsetWidth - wr.clientWidth) * 0.52;
  const on = new Set();
  later(listen(e => { K.press(e.midi, e.type === 'on'); if (e.type === 'on') { on.add(e.midi); K.mark(e.midi, e.midi < 60 ? 'L' : 'R'); } else { on.delete(e.midi); K.unmark(e.midi); } if (on.size) { const a = [...on].sort((x, y) => x - y); big.textContent = a.map(nm).join(' '); const c = chord(a); sub.textContent = c ? `Hợp âm ${c}` : a.length === 1 ? `Ký hiệu quốc tế: ${noteName(a[0], 'abc')}${Math.floor(a[0] / 12) - 1}` : ''; } }));
}

/* ---------- Hộp thoại ---------- */
function dialog(title, ...c) { dlg.replaceChildren(h('h2', {}, title), ...c, h('div', { class: 'row end' }, btn('Đóng', () => dlg.close(), 'cta'))); if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const midiCheck = () => input.midiBusy ? `Không mở được cổng của ${input.midiBusy}. Hãy đóng phần mềm khác đang dùng đàn (Synthesia, FL Studio, Cubase...), rồi bấm Tìm lại đàn.` : input.midiLast !== null ? `Đã nhận phím ${noteName(input.midiLast)}${Math.floor(input.midiLast / 12) - 1}. Đàn hoạt động tốt.` : 'Bấm thử một phím trên đàn. Nếu dòng này không đổi thì phần mềm chưa nhận được tín hiệu.';
onStatus(k => { if (k === 'midi' || k === 'midinote') { const e = document.getElementById('midichk'); if (e) e.textContent = midiCheck(); } });
function devices(err = '') {
  dialog('Kết nối đàn', err ? h('p', { class: 'err' }, err) : '',
    h('h3', {}, 'Đàn điện, đàn điện tử có cổng USB hoặc Bluetooth'), h('p', {}, input.midiNames.length ? `Máy đã thấy: ${input.midiNames.join(', ')}` : 'Cắm cáp USB từ đàn vào máy, bật đàn rồi bấm nút dưới. Dùng Chrome hoặc Edge; Safari trên iPhone và iPad chưa hỗ trợ.'),
    input.midiNames.length ? h('p', { id: 'midichk', class: 'chk' }, midiCheck()) : '',
    h('div', { class: 'row' }, btn(input.midiNames.length ? 'Tìm lại đàn' : 'Kết nối đàn MIDI', async () => { try { await connectMidi(); devices(input.midiNames.length ? '' : 'Chưa thấy đàn nào. Kiểm tra cáp, bật nguồn đàn rồi thử lại.'); } catch (e) { devices(e.message); } }, 'alt')),
    h('label', { class: 'ck' }, h('input', { type: 'checkbox', checked: !!store.midiSilent, onchange: e => { store.midiSilent = e.target.checked; input.midiSilent = store.midiSilent; save(); } }), 'Đàn của tôi tự phát tiếng, phần mềm không cần phát thêm'),
    h('h3', {}, 'Đàn cơ, nghe qua micro'), h('p', {}, input.mic ? 'Đang nghe qua micro.' : 'Đặt máy gần đàn, phòng yên tĩnh. Micro nhận tốt nốt đơn và hợp âm ở quãng giữa; nốt rất trầm hoặc đánh nhanh có thể bị sót. Nốt bấm thừa không bị trừ điểm.'),
    h('div', { class: 'row' }, btn(input.mic ? 'Tắt micro' : 'Bật micro', async () => { if (input.mic) { stopMic(); devices(); } else try { await startMic(); devices(); } catch (e) { devices(e.message); } }, 'alt')),
    h('h3', {}, 'Chưa có đàn'), h('p', {}, 'Chạm phím trên màn hình, hoặc dùng bàn phím máy tính: A S D F G H J K L là phím trắng, W E T Y U O P là phím đen, Z và X đổi quãng tám.'));
}
function settings() {
  const sel = h('select', { id: 'lab', onchange: () => { store.labels = sel.value; save(); notifyStatus('labels'); } }, ...[['solfa', 'Đô Rê Mi'], ['abc', 'C D E'], ['none', 'Không hiện']].map(([v, l]) => h('option', { value: v }, l))); sel.value = store.labels;
  let armed = false; const wipe = btn('Xóa tiến độ học', () => { if (!armed) { armed = true; wipe.textContent = 'Bấm lần nữa để xóa'; return; } Object.assign(store, { done: {}, coach: {}, days: [] }); save(); dlg.close(); route(); toast('Đã xóa tiến độ. Bản nhạc của bạn vẫn còn.'); }, 'alt');
  dialog('Cài đặt', h('label', { class: 'fl' }, 'Tên nốt', sel), h('label', { class: 'fl' }, 'Âm lượng', h('input', { type: 'range', min: 0, max: 100, value: store.volume * 100, oninput: e => { store.volume = e.target.value / 100; piano.setVolume(store.volume); save(); }, onchange: () => { piano.resume(); piano.on(60, 0.7, 0, 0.6); } })), h('div', { class: 'row' }, wipe), h('p', { class: 'cnt' }, 'Tiến độ và bản nhạc chỉ lưu trong trình duyệt này. Tiếng đàn: Salamander Grand Piano, Alexander Holm (CC BY 3.0). Tiếng guitar: tonejs-instruments, Nicholaus Brosowsky (CC BY 3.0).'));
}
document.getElementById('devbtn').onclick = () => (inst === 'guitar' ? guitarDevices(dialog) : devices()); document.getElementById('setbtn').onclick = settings;
const devLabel = k => { const b = document.getElementById('devbtn'); b.textContent = input.mic ? 'Đang nghe micro' : inst === 'guitar' ? 'Bật micro' : input.midiNames.length ? 'Đã nối đàn' : 'Kết nối đàn'; b.classList.toggle('live', input.mic || (inst !== 'guitar' && input.midiNames.length > 0)); if (k === 'octave') toast(`Phím A đang là nốt ${nm(input.octave)}${Math.floor(input.octave / 12) - 1}`); };
onStatus(devLabel);

/* ---------- Điều hướng ---------- */
const NAV = { piano: [['hoc', 'Lộ trình'], ['ban-nhac', 'Bản nhạc'], ['dan-tu-do', 'Đàn tự do']], guitar: [['guitar', 'Lộ trình'], ['guitar-bai', 'Bài hát'], ['guitar-hop-am', 'Hợp âm'], ['guitar-len-day', 'Lên dây']], '': [] };
function route() {
  cleanup.forEach(f => f()); cleanup = []; if (dlg.open) dlg.close(); app.textContent = ''; piano.silence();
  const k = decodeURIComponent(location.hash.slice(1)) || 'chon-dan';
  inst = k === 'chon-dan' ? '' : /^g(uitar|tap|yt|-)/.test(k) ? 'guitar' : 'piano';
  document.querySelector('.top nav').replaceChildren(...NAV[inst].map(([v, l]) => link(l, '#' + v)), ...(inst ? [link('Đổi đàn', '#chon-dan', 'swap')] : []));
  document.getElementById('devbtn').hidden = !inst; devLabel();
  document.querySelectorAll('.top nav a').forEach(a => { const v = a.hash.slice(1); a.toggleAttribute('aria-current', v === k || (v === 'hoc' && k.startsWith('bai-')) || (v === 'ban-nhac' && /^(tap|yt)-/.test(k)) || (v === 'guitar' && k.startsWith('g-')) || (v === 'guitar-bai' && /^g(tap|yt)-/.test(k))); });
  document.body.dataset.v = k.split('-')[0];
  if (inst === 'guitar') guitarView(k, { app, later, toast, dialog, rebuild }); else if (!inst) choose(); else if (k.startsWith('bai-')) lessonView(k); else if (k.startsWith('tap-')) practice(k.slice(4)); else if (k.startsWith('yt-')) youtube(k); else if (k === 'ban-nhac') songsView(); else if (k === 'dan-tu-do') free(); else home();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
// iPhone chỉ mở tiếng sau khi nhấc ngón tay, nên nghe cả touchend
for (const t of ['pointerdown', 'touchend', 'click']) addEventListener(t, () => piano.resume(), { capture: true, passive: true });
// Chặn phóng to khi chạm hai lần liền; vẫn phóng to được bằng hai ngón ở ngoài bàn phím
addEventListener('dblclick', e => e.preventDefault());
piano.volume = store.volume; piano.init(); route();
// Lần trước đã cho phép thì tự nối lại đàn, không cần bấm nút mỗi lần mở trang
if (navigator.requestMIDIAccess) midiPermission().then(s => { if (s === 'granted') connectMidi().catch(() => {}); });
