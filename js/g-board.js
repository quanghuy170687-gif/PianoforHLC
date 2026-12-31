// Tiếng guitar, cần đàn trên màn hình và cách nhận tiếng gảy (chạm, phím máy tính, micro)
import { piano, asset } from './audio.js';
import { input, listen, pollMic } from './input.js';
import { OPEN, midiOf } from './g-data.js';
import { noteName } from './score.js';
import { store } from './store.js';

const FILES = { E2: 40, A2: 45, D3: 50, G3: 55, B3: 59, E4: 64, A4: 69, C5: 72 };
class Guitar {
  constructor() { this.buf = new Map(); this.str = []; }
  load() {
    piano.init(); if (!piano.ctx) return Promise.resolve();
    return (this.loading ||= Promise.all(Object.entries(FILES).map(async ([n, m]) => { try { this.buf.set(m, await piano.ctx.decodeAudioData(await asset(`samples/guitar/${n}.mp3`))); } catch (e) { console.warn('Không tải được mẫu guitar', n, e); } })));
  }
  /** Gảy một dây; tiếng cũ trên cùng dây tắt đi như đàn thật. */
  pluck(s, midi, vel = 0.75, when = 0) {
    const x = piano.ctx; if (!x) return; this.load();
    const t = Math.max(when, x.currentTime), old = this.str[s];
    if (old) this.end(old, t, 0.018);
    let near = null; for (const k of this.buf.keys()) if (near === null || Math.abs(k - midi) < Math.abs(near - midi)) near = k;
    if (near === null) return;
    const src = x.createBufferSource(), g = x.createGain(); src.buffer = this.buf.get(near); src.playbackRate.value = 2 ** ((midi - near) / 12);
    g.gain.setValueAtTime(0.12 + vel * 0.62, t); src.connect(g).connect(piano.out); src.start(t); src.onended = () => g.disconnect();
    return (this.str[s] = { src, g });
  }
  end(v, t, k) { try { v.g.gain.setTargetAtTime(0.0001, t, k); v.src.stop(t + k * 8); } catch { /* đã dừng */ } }
  strum(notes, vel = 0.7, when = 0, gap = 0.02) { const t = Math.max(when, piano.now); notes.forEach((n, i) => this.pluck(n.s, n.midi, vel * (1 - i * 0.03), t + i * gap)); }
  silence() { if (piano.ctx) this.str.forEach(v => v && this.end(v, piano.now, 0.03)); this.str = []; }
  on(midi, vel) { this.pluck(6 + midi, midi, vel); } off() {}
}
export const guitar = new Guitar();
export const gname = m => noteName(m, store.labels === 'abc' ? 'abc' : 'solfa');

/** Cần đàn nằm ngang: dây 1 ở trên, đầu cần bên trái, vùng gảy bên phải. onplay({k:'note'|'strum', ...}) */
export class Board {
  constructor(el, { maxFret = 3, onplay = () => {}, strum = true } = {}) {
    this.el = el; this.maxFret = maxFret; this.onplay = onplay; this.hasStrum = strum; this.shape = null; this.target = null; this.ring = []; this.flash = []; this.ptr = new Map(); this.arrow = '';
    this.cv = document.createElement('canvas'); this.cv.className = 'gboard'; this.cv.setAttribute('role', 'img'); this.cv.setAttribute('aria-label', 'Cần đàn guitar'); el.append(this.cv); this.g = this.cv.getContext('2d');
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el); this.size();
    const at = e => { const r = this.cv.getBoundingClientRect(); return this.hit(e.clientX - r.left, e.clientY - r.top); };
    this.cv.addEventListener('pointerdown', e => { e.preventDefault(); piano.resume(); try { this.cv.setPointerCapture(e.pointerId); } catch { /* sự kiện giả lập */ } const p = at(e); this.ptr.set(e.pointerId, { ...p, run: [], dir: 0, last: 0 }); this.pluck(p.s, p.zone === 'strum' ? null : p.f, 'touch'); this.mark(e.pointerId, p.s, 0); });
    this.cv.addEventListener('pointermove', e => { const q = this.ptr.get(e.pointerId); if (!q) return; const p = at(e); if (p.s === q.s) return; const dir = p.s < q.s ? 1 : -1; for (let s = q.s - dir; dir > 0 ? s >= p.s : s <= p.s; s -= dir) { this.pluck(s, q.zone === 'strum' ? null : p.f, 'touch', true); this.mark(e.pointerId, s, dir); } q.s = p.s; });
    for (const t of ['pointerup', 'pointercancel']) this.cv.addEventListener(t, e => this.ptr.delete(e.pointerId));
    for (const t of ['touchstart', 'touchend']) this.cv.addEventListener(t, e => { e.preventDefault(); piano.resume(); }, { passive: false });
    this.keys = e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      if (/^Digit[1-6]$/.test(e.code)) { piano.resume(); this.pluck(+e.code[5], null, 'pc'); }
      else if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); piano.resume(); this.strumAll(e.code === 'ArrowDown' ? 'd' : 'u'); }
    };
    addEventListener('keydown', this.keys);
    this.dirty = true; const loop = () => { if (this.dead) return; if (this.dirty || this.ring.length || this.flash.length) this.draw(); this.raf = requestAnimationFrame(loop); }; loop();
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); removeEventListener('keydown', this.keys); }
  size() {
    const W = this.cv.clientWidth, H = this.cv.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (!W || !H) return;
    this.cv.width = W * d; this.cv.height = H * d; this.g.setTransform(d, 0, 0, d, 0, 0); this.W = W; this.H = H;
    this.x0 = Math.round(Math.min(56, Math.max(36, W * 0.07))); this.sw = this.hasStrum ? Math.round(Math.min(230, Math.max(92, W * 0.24))) : 0; this.nw = W - this.x0 - this.sw;
    this.N = Math.max(this.maxFret, W < 560 ? 3 : W < 900 ? 4 : 6); this.fw = this.nw / this.N; this.dirty = true;
  }
  y(s) { const p = Math.min(this.H * 0.12, 26); return p + (s - 1) * (this.H - 2 * p) / 5; }
  fx(f) { return f ? this.x0 + (f - 0.5) * this.fw : this.x0 / 2; }
  hit(x, y) {
    const p = Math.min(this.H * 0.12, 26), s = Math.max(1, Math.min(6, Math.round((y - p) / ((this.H - 2 * p) / 5)) + 1));
    return x >= this.W - this.sw && this.sw ? { s, zone: 'strum' } : { s, zone: 'neck', f: x < this.x0 ? 0 : Math.min(this.N, Math.floor((x - this.x0) / this.fw) + 1) };
  }
  fret(s) { const t = this.target?.find(n => n.s === s); return t ? t.f : this.shape ? this.shape.f[s] : 0; }
  pluck(s, f, src, cross = false) {
    f ??= this.fret(s); if (f < 0) return; const midi = midiOf(s, f); guitar.pluck(s, midi, 0.75); this.vib(s);
    this.onplay({ k: 'note', s, f, midi, src, cross });
  }
  /** Ghi nhận một lượt vuốt: qua từ ba dây trở lên theo một chiều thì tính là quạt. */
  mark(id, s, dir) {
    const q = this.ptr.get(id), t = performance.now(); if (!q) return;
    if (dir !== q.dir || t - q.last > 320) { q.run = q.run.slice(-1); q.dir = dir; q.done = false; if (t - q.last > 320) q.t0 = t; }
    q.t0 ||= t; if (q.run.length <= 1 && dir) q.t0 = q.last || t; q.last = t; q.run.push(s);
    if (dir && !q.done && q.run.length >= 3) { q.done = true; this.onplay({ k: 'strum', dir: dir > 0 ? 'd' : 'u', src: 'touch', ago: t - q.t0 }); }
  }
  strumAll(dir) {
    const S = dir === 'd' ? [6, 5, 4, 3, 2, 1] : [1, 2, 3, 4], ns = S.map(s => ({ s, f: this.fret(s) })).filter(n => n.f >= 0).map(n => ({ ...n, midi: midiOf(n.s, n.f) }));
    guitar.strum(ns); ns.forEach(n => this.vib(n.s)); this.onplay({ k: 'strum', dir, src: 'pc', ago: 0 });
  }
  vib(s) { this.ring = this.ring.filter(r => r.s !== s); this.ring.push({ s, t: performance.now() }); }
  mk(s, f, ok) { this.flash.push({ s, f, ok, t: performance.now() }); }
  show(shape, target = null, arrow = '') { const k = `${shape?.name}|${target?.map(n => n.s + '.' + n.f)}|${arrow}`; if (k === this.key) return; this.key = k; this.shape = shape; this.target = target; this.arrow = arrow; this.dirty = true; }
  draw() {
    const g = this.g, { W, H, x0, nw, fw, N } = this; if (!W) return; this.dirty = false; const now = performance.now(), xs = x0 + nw;
    this.ring = this.ring.filter(r => now - r.t < 700); this.flash = this.flash.filter(r => now - r.t < 420); if (this.flash.length || this.ring.length) this.dirty = true;
    const F = (px, w = 600) => (g.font = `${w} ${px}px "Be Vietnam Pro",system-ui,sans-serif`);
    g.fillStyle = '#17090a'; g.fillRect(0, 0, W, H);
    const wd = g.createLinearGradient(0, 0, 0, H); wd.addColorStop(0, '#4d2f1f'); wd.addColorStop(.5, '#5d3a26'); wd.addColorStop(1, '#452818'); g.fillStyle = wd; g.fillRect(x0, 0, nw, H);
    if (this.sw) { // thùng đàn và lỗ thoát âm
      const b = g.createLinearGradient(xs, 0, W, H); b.addColorStop(0, '#d9a45c'); b.addColorStop(1, '#b97b36'); g.fillStyle = b; g.fillRect(xs, 0, this.sw, H);
      const r = Math.min(this.sw * .42, H * .44), cx = xs + this.sw / 2; g.fillStyle = '#7b4a1d'; g.beginPath(); g.arc(cx, H / 2, r + 5, 0, 7); g.fill(); g.fillStyle = '#1d0f08'; g.beginPath(); g.arc(cx, H / 2, r, 0, 7); g.fill();
    }
    for (const f of [3, 5, 7]) if (f <= N) { g.fillStyle = '#e9dcc655'; g.beginPath(); g.arc(this.fx(f), H / 2, Math.min(7, H * .035), 0, 7); g.fill(); }
    g.fillStyle = '#c9c3bb'; for (let f = 1; f <= N; f++) g.fillRect(Math.round(x0 + f * fw) - 2, 0, 3, H);
    g.fillStyle = '#efe6d4'; g.fillRect(x0 - 3, 0, 6, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let s = 1; s <= 6; s++) {
      const y = this.y(s), v = this.ring.find(r => r.s === s), a = v ? Math.sin((now - v.t) / 9) * 2.4 * (1 - (now - v.t) / 700) : 0;
      g.strokeStyle = s > 3 ? '#d8b56b' : '#eceae6'; g.lineWidth = 1 + (s - 1) * .5; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + a * 2, W, y); g.stroke();
    }
    g.fillStyle = '#ffffff80'; F(Math.min(12, H * .085), 500); for (let f = 1; f <= N; f++) g.fillText(f, x0 + f * fw - 10, H - 7);
    const gap = this.y(2) - this.y(1), R = Math.min(gap * .52, fw * .36, 19), T = this.target, on = s => T?.some(n => n.s === s);
    const dot = (s, f, txt, col, fg = '#fff', r = R) => { const x = this.fx(f), y = this.y(s); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#0008'; g.lineWidth = 1; g.stroke(); if (txt !== '') { g.fillStyle = fg; F(Math.round(r * 1.12), 700); g.fillText(txt, x, y + 1); } };
    const nameR = Math.min(R, x0 * .4);
    for (let s = 1; s <= 6; s++) { // cột dây buông: tên dây, hoặc dấu x nếu không gảy
      const mute = this.shape && this.shape.f[s] < 0, lit = T ? T.some(n => n.s === s && !n.f) : this.shape && !this.shape.f[s]; const x = x0 / 2, y = this.y(s);
      g.fillStyle = lit ? '#58a51c' : '#2a1614'; g.beginPath(); g.arc(x, y, nameR, 0, 7); g.fill(); g.fillStyle = mute ? '#ff8d86' : '#fff'; F(Math.min(13, nameR * .92), 700); g.fillText(mute ? '✕' : store.labels === 'none' ? s : gname(OPEN[s]), x, y + 1);
    }
    if (this.shape) {
      if (this.shape.barre) { const f = this.shape.barre, a = Math.min(...this.shape.strs), b = Math.max(...this.shape.strs), x = this.fx(f); g.fillStyle = '#58a51c'; g.beginPath(); g.roundRect ? g.roundRect(x - R * .8, this.y(a) - R, R * 1.6, this.y(b) - this.y(a) + 2 * R, R * .8) : g.rect(x - R * .8, this.y(a) - R, R * 1.6, this.y(b) - this.y(a) + 2 * R); g.fill(); }
      for (const s of this.shape.strs) if (this.shape.f[s]) dot(s, this.shape.f[s], this.shape.g[s] || '', '#58a51c');
    }
    if (T) for (const n of T) { if (n.f && !this.shape) dot(n.s, n.f, n.g || '', '#58a51c'); if (this.sw && !this.arrow) { g.strokeStyle = '#9be35a'; g.lineWidth = 4; g.beginPath(); g.moveTo(xs + 6, this.y(n.s)); g.lineTo(W, this.y(n.s)); g.stroke(); } }
    if (this.sw) { // mũi tên quạt hoặc lời nhắc
      const cx = xs + this.sw / 2;
      if (this.arrow) { const d = this.arrow === 'd', a = this.y(d ? 5.6 : 1.4), b = this.y(d ? 1.4 : 5.6), k = d ? 1 : -1, z = Math.min(15, H * .1); g.strokeStyle = g.fillStyle = '#9be35a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, a); g.lineTo(cx, b + k * z); g.stroke(); g.beginPath(); g.moveTo(cx, b - 2 * k); g.lineTo(cx - z, b + k * z); g.lineTo(cx + z, b + k * z); g.fill(); }
      g.fillStyle = '#fffd'; F(Math.min(13, this.sw * .085 + 2.5), 600); const tx = this.arrow === 'd' ? 'Xuống: dây to về nhỏ' : this.arrow === 'u' ? 'Lên: dây nhỏ về to' : 'Gảy ở đây'; g.save(); g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(tx, cx, H - 10); g.restore();
    }
    for (const f of this.flash) dot(f.s, f.f, f.ok ? '✓' : '✕', f.ok ? '#1fa53a' : '#e03a37');
  }
}

/** Nghe đàn thật: gọi cb cho từng nốt trong want() vừa vang lên. Trả về hàm hủy. */
export function hear(want, cb) {
  input.nokeys = true; input.voice = guitar; let raf;
  const off = listen(e => { if (e.type === 'on') cb({ k: 'note', midi: e.midi, src: e.src }); });
  const loop = () => { if (input.mic) pollMic(want()); raf = requestAnimationFrame(loop); }; loop();
  return () => { off(); cancelAnimationFrame(raf); input.nokeys = false; input.voice = null; guitar.silence(); };
}
/** Số nốt của hợp âm phải nghe thấy qua micro. Em và G có chung ba nốt nên hợp âm sáu dây cần bốn. */
export const hearNeed = (n, fast) => Math.min(n >= 6 ? 4 : 3, fast ? (n > 4 ? 3 : 2) : 9); // quạt nhanh thì các nốt chồng nhau, nới bớt
