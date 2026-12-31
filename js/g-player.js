// Màn hình tập guitar: tab chạy ngang ở trên, cần đàn chỉ chỗ bấm ở dưới
import { piano } from './audio.js';
import { input } from './input.js';
import { h } from './player.js';
import { store, save } from './store.js';
import { guitar, Board, hear, hearNeed, gname } from './g-board.js';
import { OPEN } from './g-data.js';

const MODES = { demo: 'Nghe mẫu', wait: 'Chờ gảy đúng', tempo: 'Theo nhịp' }, WIN = 0.2, LOOK = 0.12;
export class GPlayer {
  /** opt: {mode, rate, onresult(r) -> {label, go}|null, host} */
  constructor(root, sg, opt = {}) {
    Object.assign(this, { sg, opt, mode: opt.mode || 'demo', rate: opt.rate || 1, a: 0, b: sg.bars - 1, repeat: false, playing: false });
    this.build(root); this.reset();
    this.off = hear(() => (this.playing || this.mode === 'wait' ? this.want() : []), e => this.got(e));
    this.keyh = e => { if ((e.code === 'Space' || e.code === 'Enter') && !/BUTTON|INPUT|SELECT|A/.test(e.target.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); this.toggle(); } };
    addEventListener('keydown', this.keyh); this.vis = () => document.hidden && this.pause(); document.addEventListener('visibilitychange', this.vis);
    let last = performance.now(); const loop = t => { if (this.dead) return; this.step(Math.min(0.1, (t - last) / 1000)); last = t; this.draw(); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop);
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.off(); this.bd.dispose(); this.ro.disconnect(); removeEventListener('keydown', this.keyh); document.removeEventListener('visibilitychange', this.vis); document.body.classList.remove('playing'); guitar.silence(); piano.silence(); }
  get bps() { return this.sg.tempo * this.rate / 60; }

  build(root) {
    const s = this.sg, seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Chế độ' }, ...Object.entries(MODES).map(([k, l]) => h('button', { type: 'button', 'data-v': k, onclick: () => this.set({ mode: k }) }, l)));
    const tog = (label, get, fn, title) => { const b = h('button', { class: 'tog', type: 'button', title, 'aria-pressed': String(get()), onclick: () => { fn(); b.setAttribute('aria-pressed', String(get())); } }, label); return b; };
    const sel = (lab, fn) => h('select', { 'aria-label': lab, onchange: fn }, ...Array.from({ length: s.bars }, (_, i) => h('option', { value: i }, i + 1)));
    this.seg = seg; this.playBtn = h('button', { class: 'play', type: 'button', onclick: () => this.toggle() }, 'Bắt đầu');
    this.rateIn = h('input', { type: 'range', min: 40, max: 120, step: 5, 'aria-label': 'Tốc độ', oninput: e => { this.rate = e.target.value / 100; this.ui(); } }); this.rateOut = h('output', {}, '');
    this.fs = sel('Từ ô nhịp', () => this.set({ a: Math.min(+this.fs.value, this.b) })); this.ts = sel('Đến ô nhịp', () => this.set({ b: Math.max(+this.ts.value, this.a) }));
    this.more = h('div', { class: 'pbar', hidden: true }, h('span', { class: 'rng' }, 'Ô nhịp', this.fs, 'đến', this.ts), tog('Lặp', () => this.repeat, () => { this.repeat = !this.repeat; }, 'Tự lặp lại đoạn đang chọn'), tog('Gõ nhịp', () => store.metronome, () => { store.metronome = !store.metronome; save(); }, 'Tiếng gõ theo phách'),
      s.mel.length ? tog('Giai điệu', () => store.gmel !== false, () => { store.gmel = store.gmel === false; save(); }, 'Máy chơi giai điệu để bạn đệm theo. Tự tắt khi đang dùng micro.') : null);
    this.moreBtn = h('button', { class: 'tog', type: 'button', 'aria-expanded': 'false', onclick: () => { this.more.hidden = !this.more.hidden; this.moreBtn.setAttribute('aria-expanded', String(!this.more.hidden)); } }, 'Tùy chọn');
    this.cv = h('canvas', { class: 'falls', 'aria-hidden': 'true' }); this.msg = h('div', { class: 'msg', role: 'status', 'aria-live': 'polite' }); this.res = h('div', { class: 'res', hidden: true });
    this.mid = h('div', { class: 'mid' }, this.cv, this.msg, this.res); const nb = h('div', { class: 'kbwrap' });
    this.root = h('div', { class: 'player gp' }, h('div', { class: 'pbar' }, this.playBtn, seg, h('label', { class: 'rate' }, 'Tốc độ', this.rateIn, this.rateOut), this.moreBtn), this.more, this.mid, nb); root.append(this.root);
    this.bd = new Board(nb, { maxFret: Math.max(3, ...s.ev.flatMap(e => e.notes.map(n => n.f))), onplay: e => this.got(e) });
    this.g = this.cv.getContext('2d'); const size = () => { const d = Math.min(3, devicePixelRatio || 1); this.W = this.mid.clientWidth; this.H = this.mid.clientHeight; this.cv.width = this.W * d; this.cv.height = this.H * d; this.g.setTransform(d, 0, 0, d, 0, 0); }; this.ro = new ResizeObserver(size); this.ro.observe(this.mid); size(); guitar.load(); this.ui();
  }
  ui() { this.seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === this.mode))); this.rateIn.value = Math.round(this.rate * 100); const pc = `${Math.round(this.rate * 100)}%`, cu = this.sg.time[1] === 8 ? 1.5 : 1; this.rateOut.textContent = `${pc} · ${Math.round(this.sg.tempo * this.rate / cu)} nhịp/phút`; this.rateOut.dataset.s = pc; this.fs.value = this.a; this.ts.value = this.b; }
  set(o) { this.pause(); Object.assign(this, o); this.ui(); this.reset(); }
  reset() {
    this.b0 = this.a * this.sg.len; this.b1 = (this.b + 1) * this.sg.len; this.ev = this.sg.ev.filter(e => e.bar >= this.a && e.bar <= this.b); this.ev.forEach(e => { e.st = ''; e.err = 0; e.on = false; e.got = null; });
    this.mel = this.sg.mel.filter(e => e.bar >= this.a && e.bar <= this.b); this.mel.forEach(e => (e.on = false)); this.pos = this.b0; this.i = 0; this.wrong = 0; this.offs = []; this.bad = new Map(); this.res.hidden = true; this.clk = Math.ceil(this.b0 - 1e-6); this.say('');
  }
  say(t, k = '') { this.msg.textContent = t; this.msg.dataset.k = k; clearTimeout(this.sayT); if (t && k !== 'count') this.sayT = setTimeout(() => (this.msg.textContent = ''), 2600); }
  toggle() { this.playing ? this.pause() : this.play(); }
  play() {
    piano.resume(); if (!this.res.hidden || this.pos >= this.b1 - 1e-6 || (this.i >= this.ev.length && this.mode !== 'demo')) this.reset(); this.more.hidden = true; this.moreBtn.setAttribute('aria-expanded', 'false');
    if (this.pos === this.b0 && this.mode === 'tempo') { this.pos = this.b0 - this.cu() * this.cn(); this.clk = null; this.nclk = this.pos; } else this.nclk = Math.ceil((this.pos - this.b0) / this.cu() - 1e-6) * this.cu() + this.b0;
    this.playing = true; this.playBtn.textContent = 'Tạm dừng'; document.body.classList.add('playing'); this.say('');
  }
  pause() { if (!this.playing) return; this.playing = false; this.playBtn.textContent = 'Tiếp tục'; document.body.classList.remove('playing'); this.ev.forEach(e => { if (e.t > this.pos) e.on = false; }); this.mel.forEach(e => { if (e.t > this.pos) e.on = false; }); guitar.silence(); piano.silence(); if (this.pos < this.b0) this.pos = this.b0; }
  cu() { return this.sg.time[1] === 8 ? 1.5 : 1; } // một phách
  cn() { return Math.round(this.sg.len / this.cu()) < 3 ? 4 : Math.round(this.sg.len / this.cu()); }

  /** Sự kiện đang cần gảy. */
  cur() { return this.mode === 'demo' ? [...this.ev].reverse().find(e => e.t <= this.pos + 1e-3) || this.ev[0] : this.mode === 'wait' ? this.ev[this.i] : this.ev.find(e => !e.st && e.t > this.pos - WIN * this.bps); }
  want() { const c = this.cur(); if (!c) return []; const w = c.notes.map(n => n.midi); if (this.mode === 'tempo') { const n = this.ev[this.ev.indexOf(c) + 1]; if (n && !n.strum && n.t - this.pos < 0.5 * this.bps) w.push(...n.notes.map(x => x.midi)); } return [...new Set(w)]; }
  step(dt) {
    if (!this.playing) return;
    let p = this.pos + dt * this.bps; const c = this.mode === 'wait' ? this.ev[this.i] : null; if (c) p = Math.min(p, c.t); this.pos = p;
    const when = t => piano.now + Math.max(0, (t - p) / this.bps), la = LOOK * this.bps;
    if (this.mode === 'demo') for (const e of this.ev) if (!e.on && e.t < p + la) { e.on = true; e.t < p - 0.3 || (e.strum ? guitar.strum(e.notes, 0.62, when(e.t)) : e.notes.forEach(n => guitar.pluck(n.s, n.midi, 0.75, when(e.t)))); setTimeout(() => !this.dead && this.playing && e.notes.forEach(n => this.bd.vib(n.s)), Math.max(0, (e.t - p) / this.bps * 1000)); }
    if (store.gmel !== false && !input.mic) for (const e of this.mel) if (!e.on && e.t < p + (c ? 0.001 : la) && !(c && p >= c.t && e.t >= c.t)) { e.on = true; if (e.t > p - 0.3) piano.on(e.midi, 0.55, when(e.t), e.dur / this.bps * 0.95); }
    while (this.mode !== 'wait' && this.nclk < p + la && this.nclk < this.b1 - 1e-6) { const k = Math.round((this.nclk - this.b0) / this.cu()), n = Math.round(this.sg.len / this.cu()); if (this.nclk < this.b0 || store.metronome) piano.click(when(this.nclk), ((k % n) + n) % n === 0); this.nclk += this.cu(); }
    if (p < this.b0) { const n = Math.floor((p - this.b0) / this.cu() + this.cn() + 1e-6) + 1; this.say(String(n), 'count'); } else if (this.msg.dataset.k === 'count') this.say('');
    if (this.mode === 'tempo') for (const e of this.ev) if (!e.st && e.t < p - WIN * this.bps) { e.st = 'miss'; this.addBad(e.bar); }
    if (p >= this.b1 || (this.mode === 'wait' && this.i >= this.ev.length)) this.finish();
  }
  addBad(b) { this.bad.set(b, (this.bad.get(b) || 0) + 1); }
  hint(c) { return c.strum ? `${c.strum === 'd' ? 'Quạt xuống' : 'Quạt lên'} hợp âm ${c.ch.name}` : c.notes.length > 1 ? 'Gảy các dây đang sáng cùng lúc' : `Cần dây ${c.notes[0].s}, ${c.notes[0].f ? 'ngăn ' + c.notes[0].f : 'để buông'}`; }
  got(e) {
    if (!this.res.hidden || this.mode === 'demo') { if (this.mode === 'demo' && !this.playing && this.res.hidden && e.src !== 'mic') this.say('Đang ở chế độ Nghe mẫu. Chọn "Chờ gảy đúng" để tập.'); return; }
    if (!this.playing) { if (this.mode !== 'wait' || !this.ev[this.i]) return; if (this.fits(e, this.ev[this.i])) this.play(); else return; }
    const c = this.cur(); if (!c) return; const late = e.src === 'mic' ? 0.13 : (e.ago || 0) / 1000;
    if (this.mode === 'tempo') {
      let t = this.pos - late * this.bps, best = null;
      for (const x of this.ev) if (!x.st && Math.abs(x.t - t) <= WIN * this.bps && this.fits(e, x) && (!best || Math.abs(x.t - t) < Math.abs(best.t - t))) best = x;
      if (best) { if (this.take(best, e)) { const o = (t - best.t) / this.bps; this.offs.push(o); this.ok(best); this.say(Math.abs(o) < 0.09 ? 'Đúng nhịp' : o < 0 ? 'Hơi sớm' : 'Hơi trễ', Math.abs(o) < 0.09 ? 'ok' : ''); } }
      else if (!e.cross && !c.strum && e.src !== 'mic' && e.k === 'note' && t > this.b0 - WIN) { this.wrong++; this.addBad(c.bar); this.bd.mk(e.s, e.f, false); }
      return;
    }
    if (this.fits(e, c)) { if (this.take(c, e)) { this.pos = Math.max(this.pos, c.t); this.ok(c); this.i++; this.say(''); } return; }
    if (e.cross || (c.strum && e.k === 'note') || (!c.strum && e.k === 'strum')) return;
    if (this.last && performance.now() - this.last < 150) return; // âm thừa của cú gảy vừa rồi
    c.err++; if (c.err === 1) this.addBad(c.bar); if (e.k === 'note' && e.s) this.bd.mk(e.s, e.f, false); this.say(this.hint(c), 'bad');
  }
  /** Tiếng gảy này có thuộc về sự kiện x không. Micro nghe từng nốt của hợp âm nên phải gom lại. */
  fits(e, x) { if (e.k === 'strum') return !!x.strum && e.dir === x.strum; if (x.strum) return (e.src === 'mic' || e.src === 'midi') && x.notes.some(n => n.midi === e.midi); return x.notes.some(n => n.midi === e.midi); }
  take(x, e) {
    if (e.k === 'strum' || x.notes.length === 1) return true;
    const t = performance.now(); if (!x.got || (x.strum && t - x.got.t > 700)) x.got = { t, set: new Set() }; x.got.set.add(e.midi);
    return x.got.set.size >= (x.strum ? hearNeed(x.notes.length, x.dur < 1 || x.strum === "u") : x.notes.length);
  }
  ok(x) { x.st = 'hit'; this.last = performance.now(); if (!x.strum) x.notes.forEach(n => this.bd.mk(n.s, n.f, true)); }
  finish() {
    this.playing = false; document.body.classList.remove('playing'); this.playBtn.textContent = 'Bắt đầu'; this.say('');
    const n = this.ev.length, hit = this.ev.filter(e => e.st === 'hit').length, clean = this.ev.filter(e => !e.err).length;
    const acc = this.mode === 'demo' ? 1 : this.mode === 'wait' ? clean / n : Math.max(0, hit / (n + this.wrong * 0.5)), whole = this.a === 0 && this.b === this.sg.bars - 1;
    const r = { mode: this.mode, acc, whole, pass: this.mode === 'demo' || acc >= 0.75, rate: this.rate };
    if (this.mode === 'tempo' && whole) { const g = (store.gbest ||= {}); g[this.sg.id] = Math.max(g[this.sg.id] || 0, Math.round(acc * 100)); save(); }
    if (this.repeat) { this.reset(); if (this.mode !== 'demo') this.say(`Lượt vừa rồi đúng ${Math.round(acc * 100)}%`); this.play(); return; }
    const B = (l, f, c = '') => h('button', { type: 'button', class: c, onclick: f }, l), pc = Math.round(acc * 100), mean = this.offs.length ? this.offs.reduce((x, y) => x + y, 0) / this.offs.length : 0;
    const nx = (r.pass && this.opt.onresult?.(r)) || (this.mode === 'demo' ? { label: 'Tập chờ gảy đúng', go: () => { this.set({ mode: 'wait' }); this.play(); } } : r.pass && this.mode === 'wait' ? { label: 'Chơi theo nhịp 70%', go: () => { this.set({ mode: 'tempo', rate: 0.7 }); this.play(); } } : r.pass && this.rate < 0.98 ? { label: 'Nhanh thêm 10%', go: () => { this.set({ rate: Math.min(1, Math.round((this.rate + 0.1) * 20) / 20) }); this.play(); } } : null);
    const tip = this.mode === 'demo' ? '' : this.mode === 'wait' ? (pc >= 90 ? 'Tay đã nhớ đường. Chuyển sang chơi theo nhịp được rồi.' : pc >= 75 ? 'Đã nhớ phần lớn. Tập thêm một lượt cho tay quen.' : 'Hãy đi chậm lại: đặt ngón xong mới gảy.') : hit / n < 0.6 ? 'Nhịp đang hơi nhanh với bạn. Giảm tốc độ rồi thử lại.' : mean < -0.05 ? 'Bạn hay vào sớm. Đếm thành tiếng và chờ đủ phách.' : mean > 0.05 ? 'Bạn hay vào trễ. Mắt nhìn trước, tay trái chuẩn bị sớm hơn.' : 'Nhịp khá đều.';
    const w = [...this.bad].sort((x, y) => y[1] - x[1])[0]?.[0], row = h('div', { class: 'row' }, nx ? B(nx.label, nx.go, 'pri') : null, B(this.mode === 'demo' ? 'Nghe lại' : 'Chơi lại', () => { this.reset(); this.play(); }, nx ? '' : 'pri'), w !== undefined && this.b > this.a ? B(`Tập riêng ô ${w + 1}`, () => { this.set({ a: w, b: w, mode: 'wait' }); this.play(); }) : null, !whole ? B('Về cả bài', () => this.set({ a: 0, b: this.sg.bars - 1 })) : null);
    this.res.replaceChildren(h('div', { class: 'card' }, this.mode === 'demo' ? h('p', { class: 'big' }, 'Nghe xong rồi. Đến lượt bạn.') : h('strong', { class: 'pc' }, `${pc}%`), this.mode === 'demo' ? null : h('p', {}, this.mode === 'wait' ? `Đúng ngay lần đầu ${clean} trên ${n} lần gảy.` : `Đúng nhịp ${hit} trên ${n} lần gảy.`), tip ? h('p', {}, tip) : null, row)); this.res.hidden = false; row.querySelector('button').focus({ preventScroll: true });
  }

  draw() {
    const g = this.g, { W, H, pos: p } = this; if (!W || !H) return; const c = this.cur(); this.bd.show(c?.ch || null, c && (c.t - p < 4 || !this.playing) ? c.notes : null, c?.strum || '');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#24060a'); bg.addColorStop(1, '#4a0d16'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const top = this.sg.chords.length ? 30 : 14, gap = Math.min(42, (H - top - 16) / 5.6), y0 = top + gap * .3 + Math.max(0, (H - top - 16 - gap * 5.6) / 2), y = s => y0 + (s - 1) * gap, X = W < 600 ? 74 : 118, px = Math.max(W < 600 ? 62 : 84, (W - X) / (W < 600 ? 5 : 9)), x = t => X + (t - p) * px;
    const F = (z, w = 600) => (g.font = `${w} ${z}px "Be Vietnam Pro",system-ui,sans-serif`); g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let s = 1; s <= 6; s++) { g.strokeStyle = `rgba(255,255,255,${.28 + s * .04})`; g.lineWidth = 1 + (s - 1) * .25; g.beginPath(); g.moveTo(0, y(s)); g.lineTo(W, y(s)); g.stroke(); }
    for (let b = this.a; b <= this.b + 1; b++) { const xx = x(b * this.sg.len) - 14; if (xx < 0 || xx > W) continue; g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(Math.round(xx), y(1), 1.5, y(6) - y(1)); if (b <= this.b) { F(11, 500); g.textAlign = 'left'; g.fillText(b + 1, xx + 4, y(6) + Math.min(12, gap * .6)); } }
    g.fillStyle = '#ffffff22'; g.fillRect(X - 14, y(1) - gap * .5, 28, gap * 6); g.fillStyle = '#e8465a'; g.fillRect(X - 1, y(1) - gap * .5, 2.5, gap * 6);
    let lastCh = null; const r = Math.min(15, gap * .56);
    for (const e of this.ev) {
      const xx = x(e.t); const newCh = e.ch && (e.ch !== lastCh || Math.abs(e.t - e.bar * this.sg.len) < 1e-6); const chg = e.ch !== lastCh; lastCh = e.ch; if (xx > W + 30) break; if (xx + e.dur * px < -30) continue;
      if (newCh) { g.textAlign = 'center'; F(chg ? 19 : 15, chg ? 800 : 500); g.fillStyle = chg ? '#fff' : '#ffffffa8'; g.fillText(e.ch.name, Math.max(xx, 14), 15); }
      const col = e.st === 'hit' ? '#3fae5a' : e.st === 'miss' ? '#b03a3a' : e === c && this.mode !== 'demo' ? '#a5ec62' : '#74c832'; g.globalAlpha = e.st ? .55 : 1;
      if (e.strum) { const a = y(e.notes[0].s), b = y(e.notes[e.notes.length - 1].s), k = a > b ? -1 : 1, z = Math.min(9, gap * .45); g.strokeStyle = g.fillStyle = col; g.lineWidth = Math.min(7, gap * .3); g.beginPath(); g.moveTo(xx, a - k * gap * .3); g.lineTo(xx, b - k * z * .6); g.stroke(); g.beginPath(); g.moveTo(xx, b + k * gap * .3); g.lineTo(xx - z, b - k * z); g.lineTo(xx + z, b - k * z); g.fill(); }
      else for (const n of e.notes) { const w = Math.max(r * 2, Math.min(e.dur * px - 5, e.dur * px * .9)); g.fillStyle = col; g.globalAlpha *= .45; g.beginPath(); g.roundRect ? g.roundRect(xx - r, y(n.s) - r * .45, w, r * .9, r * .45) : g.rect(xx - r, y(n.s) - r * .45, w, r * .9); g.fill(); g.globalAlpha = e.st ? .55 : 1; g.beginPath(); g.arc(xx, y(n.s), r, 0, 7); g.fill(); g.fillStyle = '#0d1a05'; F(Math.round(r * 1.2), 700); g.textAlign = 'center'; g.fillText(n.f, xx, y(n.s) + 1); }
      g.globalAlpha = 1;
    }
    const lw = W < 600 ? 34 : 60; g.fillStyle = '#24060add'; g.fillRect(0, y(1) - gap * .5, lw, gap * 6); g.textAlign = 'center'; F(Math.min(13, gap * .62)); g.fillStyle = '#fffc'; for (let s = 1; s <= 6; s++) g.fillText(W < 600 ? s : store.labels === 'none' ? `Dây ${s}` : `${s} ${gname(OPEN[s])}`, lw / 2, y(s) + 1);
  }
}
