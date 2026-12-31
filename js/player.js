// Màn hình tập đàn: bản nhạc phía trên, nốt rơi ở giữa, bàn phím phía dưới
import { piano } from './audio.js';
import { input, listen, pollMic } from './input.js';
import { Keyboard } from './keyboard.js';
import { Sheet } from './sheet.js';
import { isBlack, noteName } from './score.js';
import { store, save } from './store.js';

const COL = { R: ['#6cc22b', '#3d8f0b'], L: ['#7fb2ec', '#2f6fc0'] };
const INK = { R: '#2f7d00', L: '#1a63bd', ok: '#1f8a2c', bad: '#d1201f' };
const WIN = 0.2; // cửa sổ chấm nhịp, giây
export const MODES = { demo: 'Nghe mẫu', wait: 'Chờ bấm đúng', tempo: 'Theo nhịp' };
export const HANDS = { L: 'Tay trái', RL: 'Hai tay', R: 'Tay phải' };
const h = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : a[k] === true ? e.setAttribute(k, '') : a[k] !== false && a[k] != null && e.setAttribute(k, a[k]); e.append(...c.filter(x => x != null && x !== false)); return e; };
export { h };

const beatUnit = m => (m && m.unit === 8 && m.beats % 3 === 0 && m.beats > 3 ? 1.5 : 4 / (m?.unit || 4));
const flat = () => innerHeight <= 500 && innerWidth > innerHeight; // điện thoại xoay ngang
const isPickupBar = m => !!(m && m.start === 0 && m.len < m.beats * 4 / m.unit - 1e-3);

export class Player {
  /** opt: {mode, hands, rate, coach, id, onresult(result) -> {label, go}|null, quick} */
  constructor(root, score, opt = {}) {
    this.score = score; this.opt = opt; this.id = opt.id || '';
    this.mode = opt.mode || 'wait'; this.rate = opt.rate || 1;
    this.hands = opt.hands && [...opt.hands].every(x => score.hands.includes(x)) ? opt.hands : score.hands.length > 1 ? 'RL' : score.hands[0];
    this.range = [0, score.measures.length - 1]; this.repeat = false;
    this.buildTime(); this.buildUi(root);
    this.unlisten = listen(e => this.onInput(e));
    input.remap = m => this.remap(m); input.midiSilent = !!store.midiSilent;
    this.vis = () => { if (document.hidden) this.pause(); }; document.addEventListener('visibilitychange', this.vis);
    this.keyh = e => { if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); this.toggle(); } };
    addEventListener('keydown', this.keyh);
    this.reset(); this.raf = requestAnimationFrame(t => this.frame(t));
  }
  destroy() {
    cancelAnimationFrame(this.raf); this.dead = true; document.body.classList.remove('playing'); this.unlisten(); input.remap = null; this.kb.dispose(); this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.vis); removeEventListener('keydown', this.keyh); piano.silence();
  }

  /* ----- thời gian ----- */
  buildTime() {
    const T = this.score.tempos; let s = 0;
    this.seg = T.map((t, i) => { if (i) s += (t.beat - T[i - 1].beat) * 60 / T[i - 1].bpm; return { b: t.beat, s, bpm: t.bpm }; });
    for (const n of this.score.notes) { n.s0 = this.sec(n.start); n.s1 = this.sec(n.start + n.dur); }
  }
  sec(b) { let g = this.seg[0]; for (const x of this.seg) if (x.b <= b + 1e-6) g = x; return g.s + (b - g.b) * 60 / g.bpm; }
  beat(s) { let g = this.seg[0]; for (const x of this.seg) if (x.s <= s + 1e-6) g = x; return g.b + (s - g.s) * g.bpm / 60; }

  /* ----- giao diện ----- */
  buildUi(root) {
    const s = this.score, o = this.opt;
    const seg = (name, items, val, fn) => h('div', { class: 'seg', role: 'group', 'aria-label': name }, ...Object.entries(items).map(([k, l]) => h('button', { type: 'button', 'data-v': k, 'aria-pressed': String(k === val), onclick: () => fn(k) }, l)));
    this.playBtn = h('button', { class: 'play', type: 'button', onclick: () => this.toggle() }, 'Bắt đầu');
    this.modeSeg = seg('Chế độ', MODES, this.mode, m => this.set({ mode: m }));
    this.handSeg = s.hands.length > 1 ? seg('Tay', HANDS, this.hands, x => this.set({ hands: x })) : null;
    this.rateOut = h('output', {}, '');
    this.rateIn = h('input', { type: 'range', min: 30, max: 120, step: 5, value: this.rate * 100, 'aria-label': 'Tốc độ', oninput: e => this.set({ rate: e.target.value / 100 }, true) });
    const n = s.measures.length;
    const mk = (i, lab) => h('select', { 'aria-label': lab, onchange: () => { let a = +this.fromSel.value, b = +this.toSel.value; if (a > b) { if (i) a = b; else b = a; } this.set({ range: [a, b] }); } }, ...s.measures.map((m, k) => h('option', { value: k }, m.number)));
    this.fromSel = mk(0, 'Từ ô nhịp'); this.toSel = mk(1, 'Đến ô nhịp'); this.toSel.value = n - 1;
    const tog = (label, get, fn, title) => { const b = h('button', { class: 'tog', type: 'button', title, 'aria-pressed': String(get()), onclick: () => { fn(); b.setAttribute('aria-pressed', String(get())); } }, label); return b; };
    this.bar = h('div', { class: 'pbar' }, this.playBtn, this.modeSeg, this.handSeg,
      h('label', { class: 'rate' }, 'Tốc độ', this.rateIn, this.rateOut),
      this.moreBtn = h('button', { class: 'tog', type: 'button', 'aria-expanded': 'false', onclick: () => { this.more.hidden = !this.more.hidden; this.moreBtn.setAttribute('aria-expanded', String(!this.more.hidden)); } }, 'Tùy chọn'));
    this.more = h('div', { class: 'pbar', hidden: true },
      h('span', { class: 'rng' }, 'Ô nhịp', this.fromSel, 'đến', this.toSel),
      tog('Lặp', () => this.repeat, () => { this.repeat = !this.repeat; }, 'Tự lặp lại đoạn đang chọn'),
      tog('Gõ nhịp', () => store.metronome, () => { store.metronome = !store.metronome; save(); }, 'Tiếng gõ theo phách'),
      s.hands.length > 1 ? tog('Máy đệm', () => store.accomp, () => { store.accomp = !store.accomp; save(); }, 'Máy đánh tay còn lại khi bạn tập một tay') : null,
      tog('88 phím', () => store.full, () => { store.full = !store.full; save(); this.fitKeys(); }, 'Hiện cả cây đàn 88 phím'));
    this.coachEl = h('div', { class: 'coach', hidden: true });
    const sh = h('div', { class: 'sheetbox', title: 'Bấm vào một ô nhịp để nghe hoặc tập từ đó' });
    this.cv = h('canvas', { class: 'falls', 'aria-hidden': 'true' });
    this.msg = h('div', { class: 'msg', role: 'status', 'aria-live': 'polite' });
    this.res = h('div', { class: 'res', hidden: true });
    this.mid = h('div', { class: 'mid' }, this.cv, this.msg, this.res);
    const kbEl = h('div');
    (o.coachHost || this.bar).append(this.coachEl);
    this.root = h('div', { class: 'player' }, this.bar, this.more, sh, this.mid, h('div', { class: 'kbwrap' }, kbEl));
    root.append(this.root);
    this.kb = new Keyboard(kbEl, { labels: store.labels, pc: matchMedia('(pointer:fine)').matches });
    this.fitKeys();
    this.sheet = new Sheet(sh);
    const density = s.notes.length / n;
    this.layout = () => { if (flat()) return [density > 26 ? 2 : density > 17 ? 3 : 4, s.hands.length > 1 ? 0.5 : 0.62]; const w = sh.clientWidth, d = density > 26 ? 2 : density > 17 ? 3 : 4; return [w < 520 ? Math.min(2, d) : w < 860 ? Math.min(3, d) : d, w < 520 ? 0.62 : w < 860 ? 0.7 : 0.82]; };
    const [pl, z] = this.layout();
    this.fitSheet = () => { const m = this.sheet.meas?.filter(Boolean); if (!m?.length) return; const need = Math.max(...m.map(x => x.bottom - x.top)) + 18, bar = sh.offsetHeight - sh.clientHeight; sh.style.height = Math.round(flat() ? Math.min(need - 6 + bar, innerHeight * 0.32) : Math.max(110, Math.min(need + bar, innerHeight * 0.36))) + 'px'; };
    this.loaded = this.sheet.load(s, { perLine: pl, zoom: z }).then(() => { if (!this.dead) { this.fitSheet(); this.sheet.at(this.score.measures[this.range[0]].start, true); this.markLoop(); } })
      .catch(e => { console.error(e); sh.replaceChildren(h('p', { class: 'sheeterr' }, 'Không vẽ được bản nhạc này, bạn vẫn tập được với nốt rơi.')); this.sheet.osmd = null; });
    sh.addEventListener('click', e => { const i = this.sheet.meas ? this.sheet.measureAt(e) : -1; if (i >= 0) this.seek(i); });
    let lw = sh.clientWidth, lh = innerHeight, tm;
    this.ro = new ResizeObserver(() => { this.sizeCanvas(); if (Math.abs(innerHeight - lh) > 20) { lh = innerHeight; this.fitSheet(); } if (Math.abs(sh.clientWidth - lw) > 8) { lw = sh.clientWidth; clearTimeout(tm); tm = setTimeout(() => { if (!this.dead) { lh = innerHeight; this.fitKeys(); this.sheet.relayout(...this.layout()); this.fitSheet(); this.recolor(); } }, 200); } });
    this.ro.observe(this.mid); this.ro.observe(sh);
    this.sizeCanvas(); this.showRate();
    if (o.coach) this.buildCoach();
  }
  fitKeys() {
    let a, b;
    if (store.full) [a, b] = [21, 108];
    else {
      a = 108; b = 21;
      for (const n of this.score.notes) { if (n.midi < a) a = n.midi; if (n.midi > b) b = n.midi; }
      a -= 2; b += 2;
      const min = innerWidth < 600 ? 17 : flat() ? 24 : 35; while (b - a < min) { a -= 1; if (b - a < min) b += 1; }
      a = Math.max(21, a); b = Math.min(108, b);
    }
    this.kb.setRange(a, b);
    this.kb.el.parentElement.classList.toggle('many', b - a > 62);
  }
  sizeCanvas() { const r = this.mid.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.g = this.cv.getContext('2d'); this.g.setTransform(d, 0, 0, d, 0, 0); }
  showRate() { const cu = beatUnit(this.score.measures[0]); this.rateOut.textContent = `${Math.round(this.rate * 100)}% · ${Math.round(this.seg[0].bpm / cu * this.rate)} nhịp/phút`; this.rateOut.dataset.s = `${Math.round(this.rate * 100)}%`; }
  markLoop() { const full = this.range[0] === 0 && this.range[1] === this.score.measures.length - 1; this.sheet.showLoop(full ? null : this.range); }

  /** Đổi thiết lập; keep = giữ nguyên vị trí đang tập */
  set(c, keep) {
    Object.assign(this, c);
    const press = (sg, v) => sg?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    press(this.modeSeg, this.mode); press(this.handSeg, this.hands);
    this.rateIn.value = this.rate * 100; this.showRate();
    this.fromSel.value = this.range[0]; this.toSel.value = this.range[1]; this.markLoop();
    if (!keep) { this.pause(); this.reset(); }
  }
  seek(mi) { const was = this.playing; if (mi < this.range[0] || mi > this.range[1]) { this.range = [0, this.score.measures.length - 1]; this.set({}); } this.pause(); this.reset(mi); if (was) this.play(); }

  /* ----- vòng tập ----- */
  reset(from = this.range[0]) {
    piano.silence();
    const M = this.score.measures; this.b0 = M[from].start; this.b1 = M[this.range[1]].start + M[this.range[1]].len;
    this.s0 = this.sec(this.b0); this.s1 = this.sec(this.b1); this.pos = this.s0; this.fresh = true;
    this.active = []; this.others = []; this.groups = [];
    for (const n of this.score.notes) {
      n.st = ''; n.on = false; n.err = 0;
      if (n.start < this.b0 - 1e-3 || n.start >= this.b1 - 1e-3) continue;
      (this.hands.includes(n.hand) ? this.active : this.others).push(n);
    }
    for (const n of this.active) { const g = this.groups[this.groups.length - 1]; if (g && n.start - g.b < 0.01) g.n.push(n); else this.groups.push({ b: n.start, s: n.s0, n: [n], err: 0 }); }
    this.gi = 0; this.wrong = 0; this.offs = []; this.bad = new Map(); this.sparks = [];
    this.kb.clear(); this.sheet?.osmd && this.sheet.resetColors(); this.sheet?.at(this.b0, true); this.res.hidden = true;
    this.say(this.active.length ? '' : 'Tay này nghỉ trong đoạn đang chọn.');
  }
  toggle() { this.playing ? this.pause() : this.play(); }
  play() {
    piano.resume(); if (!this.res.hidden || this.pos >= this.s1) this.reset();
    if (!this.active.length) { this.say('Tay này không có nốt trong đoạn đang chọn. Hãy chọn tay khác hoặc đoạn khác.'); return; }
    this.playing = true; document.body.classList.add('playing'); this.playBtn.textContent = 'Tạm dừng'; this.last = performance.now(); this.res.hidden = true;
    const m = this.score.measures.find(x => x.start + x.len > this.beat(this.pos) + 1e-6) || this.score.measures[0];
    this.cu = beatUnit(m);
    if (this.mode === 'tempo') { // đếm vào một ô, căn đúng lưới phách kể cả khi tiếp tục giữa ô
      const bar = m.beats * 4 / m.unit;
      let at = this.beat(this.pos);
      const aligned = m.start + Math.floor((at - m.start + 1e-6) / this.cu) * this.cu;
      if (aligned >= this.b0 - 1e-6 && at - aligned > 0.02) { at = aligned; this.pos = this.sec(at); }
      let lead = isPickupBar(m) && Math.abs(at - m.start) < 1e-3 ? bar - m.len : bar;
      if (lead / this.cu < 2) lead += bar;
      this.countEnd = this.pos; this.pos = this.pos - lead * 60 / this.bpmAt(at); this.lead = { from: at - lead, to: at, n: Math.round(lead / this.cu) };
    } else { this.lead = null; if (this.fresh) this.pos -= 0.7 * this.rate; }
    this.fresh = false; this.clickB = null;
    this.say('');
  }
  bpmAt(b) { let g = this.seg[0]; for (const x of this.seg) if (x.b <= b + 1e-6) g = x; return g.bpm; }
  pause() { if (!this.playing) return; this.playing = false; document.body.classList.remove('playing'); this.playBtn.textContent = 'Tiếp tục'; if (this.lead && this.pos < this.countEnd) this.pos = this.countEnd; piano.silence(); for (const n of this.score.notes) if (n.on === 'sched' && n.s0 > this.pos) n.on = false; }
  say(t, k = '') { if (this.msg.textContent !== t) this.msg.textContent = t; this.msg.dataset.k = k; clearTimeout(this.sayT); if (t && k !== 'count') this.sayT = setTimeout(() => { this.msg.textContent = ''; }, 3200); } // tự ẩn để không che nốt rơi
  target() { return this.groups[this.gi]; }

  frame(t) {
    if (this.dead) return;
    this.raf = requestAnimationFrame(x => this.frame(x));
    if (this.playing) this.step(Math.min(0.1, (t - this.last) / 1000)), this.last = t;
    this.draw();
  }
  step(dt) {
    const prev = this.pos; let p = prev + dt * this.rate;
    const g = this.target(), wait = this.mode === 'wait';
    if (wait && g && p > g.s) p = Math.max(prev, g.s);
    this.pos = p;
    const now = piano.now, ahead = 0.12 * this.rate;
    // Máy đánh: nghe mẫu thì cả các tay đang chọn, tập thì tay còn lại
    const auto = this.mode === 'demo' ? this.active : store.accomp && !input.mic ? this.others : [];
    for (const n of auto) {
      if (n.on || n.s0 < this.s0 - 1e-3) continue;
      const due = wait ? n.s0 <= p + 1e-3 && !(g && n.s0 >= g.s - 1e-3) : n.s0 <= p + ahead;
      if (!due) { if (n.s0 > p + 1) break; continue; }
      n.on = 'sched';
      if (n.s1 > p) piano.on(n.midi, this.mode === 'demo' ? (n.hand === 'R' ? 0.78 : 0.62) : 0.5, now + Math.max(0, n.s0 - p) / this.rate, Math.max(0.12, (n.s1 - Math.max(n.s0, p)) / this.rate * 0.97));
    }
    // Gõ nhịp
    if (this.lead || (store.metronome && !wait)) {
      const bNow = this.lead && p < this.countEnd ? this.lead.to - (this.countEnd - p) * this.bpmAt(this.lead.to) / 60 : this.beat(p);
      const bA = bNow + ahead * this.bpmAt(Math.max(0, bNow)) / 60;
      if (this.clickB === null) this.clickB = this.lead ? this.lead.from : this.nextClick(bNow - 1e-3);
      while (this.clickB <= bA) {
        const inLead = this.lead && this.clickB < this.lead.to - 1e-3;
        if (inLead || store.metronome) {
          const M = this.score.measures.find(m => Math.abs(m.start - this.clickB) < 1e-3);
          const accent = inLead ? Math.abs(this.clickB - this.lead.from) < 1e-3 : !!(M && !isPickupBar(M));
          if (this.clickB > bNow - 0.3) piano.click(now + Math.max(0, this.clickB - bNow) * 60 / this.bpmAt(Math.max(0, bNow)) / this.rate, accent);
        }
        this.clickB = inLead && this.clickB + this.cu < this.lead.to - 1e-3 ? this.clickB + this.cu : this.nextClick(this.clickB + 1e-3);
      }
      if (this.lead && p < this.countEnd) { const k = Math.floor((bNow - this.lead.from) / this.cu + 0.02) + 1; this.say(String(Math.min(k, this.lead.n)), 'count'); }
      else { if (this.lead) this.lead = null; if (this.msg.dataset.k === 'count') this.say(''); }
    }
    // Chấm nốt bỏ lỡ
    if (this.mode === 'tempo') for (const n of this.active) { if (n.s0 > p) break; if (!n.st && p > n.s0 + (WIN + (input.mic ? 0.15 : 0)) * this.rate) { n.st = 'miss'; this.addBad(n.m); this.sheet.osmd && this.sheet.color(n, INK.bad); } }
    if (input.mic && this.mode !== 'demo') pollMic(wait ? (g ? g.n.filter(n => !n.st).map(n => n.midi) : []) : [...new Set(this.active.filter(n => !n.st && Math.abs(n.s0 - p) < 0.4 * this.rate).map(n => n.midi))]);
    const over = p >= this.s1 + (this.mode === 'tempo' ? 0.25 : 0.05) * this.rate;
    if (over && !(wait && this.target())) this.finish();
  }
  nextClick(b) { for (const m of this.score.measures) { if (m.start + m.len <= b) continue; const pre = m.len < m.beats * 4 / m.unit - 1e-3 && m.start === 0 ? (m.beats * 4 / m.unit - m.len) : 0; for (let x = -pre; x < m.len - 1e-3; x += this.cu) if (x >= -1e-6 && m.start + x > b) return m.start + x; } return Infinity; }
  addBad(m) { this.bad.set(m, (this.bad.get(m) || 0) + 1); }
  remap(m) { // bàn phím máy tính chỉ có hơn một quãng tám nên nhận đúng tên nốt ở quãng gần nhất
    if (this.mode === 'demo') return m;
    const c = this.mode === 'wait' ? (this.target()?.n || []).filter(n => !n.st) : this.active.filter(n => !n.st && Math.abs(n.s0 - this.pos) < WIN * this.rate);
    const f = c.filter(n => (n.midi - m) % 12 === 0).sort((a, b) => Math.abs(a.midi - m) - Math.abs(b.midi - m))[0];
    return f ? f.midi : m;
  }

  onInput(e) {
    this.kb.press(e.midi, e.type === 'on');
    if (e.type !== 'on') return;
    if (this.mode === 'demo') { this.say('Đang ở chế độ Nghe mẫu nên không chấm phím. Chọn "Chờ bấm đúng" để tập.'); return; }
    if (!this.playing) {
      const tg0 = this.target();
      const leadAccomp = store.accomp && !input.mic && tg0 && this.others.some(o => !o.on && o.s0 < tg0.s - 1e-3);
      if (this.mode === 'wait' && this.res.hidden && !leadAccomp && tg0?.n.some(n => n.midi === e.midi && !n.st)) this.play(); else { if (this.res.hidden) this.say(this.mode === 'tempo' || leadAccomp ? 'Bấm "Bắt đầu" để vào bài.' : `Bài bắt đầu bằng nốt ${this.nm(tg0?.n.find(n => !n.st)?.midi ?? e.midi)}. Bấm đúng phím đó hoặc bấm "Bắt đầu".`); return; }
    }
    if (this.mode === 'wait') {
      const g = this.target(); if (!g) return;
      const pendingAccomp = store.accomp && !input.mic && this.others.some(o => !o.on && o.s0 < g.s - 1e-3);
      if (pendingAccomp && this.pos < g.s - 0.25 * this.rate) return;
      const hits = g.n.filter(x => x.midi === e.midi && !x.st);
      if (hits.length) {
        hits.forEach(n => { n.st = 'hit'; this.good(n); });
        if (this.pos < g.s) this.pos = g.s;
        if (g.n.every(x => x.st)) { this.gi++; this.say(''); }
      } else if (!g.n.some(x => x.midi === e.midi)) {
        const prevG = this.groups[this.gi - 1]; if (prevG?.n.some(x => x.midi === e.midi) && this.pos - prevG.s < 0.12) return;
        g.err++; this.wrong++; if (g.err === 1) this.addBad(g.n[0].m); this.kb.flash(e.midi, 'bad');
        const w = g.n.find(x => !x.st), d = w.midi - e.midi;
        this.say(Math.abs(d) === 12 ? `Đúng nốt nhưng sai quãng, hãy bấm phím ${d > 0 ? 'cao' : 'thấp'} hơn một quãng tám` : `Cần nốt ${this.nm(w.midi)}, dịch sang ${d > 0 ? 'phải' : 'trái'}`, 'bad');
      }
    } else {
      const p = this.pos - (e.src === 'mic' ? 0.13 * this.rate : 0);
      let best = null; for (const n of this.active) if (!n.st && n.midi === e.midi) { const d = Math.abs(n.s0 - p); if (d <= WIN * this.rate && (!best || d < Math.abs(best.s0 - p))) best = n; }
      if (best) { const off = (p - best.s0) / this.rate; best.st = 'hit'; best.off = off; this.offs.push(off); this.good(best); this.say(Math.abs(off) < 0.09 ? 'Đúng nhịp' : off < 0 ? 'Hơi sớm' : 'Hơi trễ', Math.abs(off) < 0.09 ? 'ok' : ''); }
      else if (p > this.s0 - WIN) { this.wrong++; this.kb.flash(e.midi, 'bad'); const m = this.score.measures.findIndex(x => x.start + x.len > this.beat(Math.max(0, p))); if (m >= 0) this.addBad(m); }
    }
  }
  nm(m) { return noteName(m, store.labels === 'none' ? 'solfa' : store.labels, this.score.fifths < 0); }
  good(n) { this.kb.flash(n.midi, 'ok'); this.sheet.osmd && this.sheet.color(n, INK.ok); this.sparks.push({ m: n.midi, t: performance.now() }); }
  recolor() { if (this.sheet.osmd) for (const n of this.active) if (n.st) this.sheet.color(n, n.st === 'hit' ? INK.ok : INK.bad); }

  finish() {
    this.playing = false; document.body.classList.remove('playing'); piano.silence(); this.playBtn.textContent = 'Bắt đầu'; this.say('');
    if (this.mode === 'demo') {
      if (this.repeat) { this.reset(); this.play(); return; }
      const nx = this.opt.onresult?.({ mode: 'demo', acc: 1, pass: true, range: this.range, hands: this.hands }); this.showResult(null, nx); return;
    }
    const total = this.active.length, hit = this.active.filter(n => n.st === 'hit').length;
    const acc = this.mode === 'wait' ? this.groups.filter(g => !g.err).length / this.groups.length : Math.max(0, hit / (total + this.wrong * 0.5));
    const mean = this.offs.length ? this.offs.reduce((a, b) => a + b, 0) / this.offs.length : 0;
    const worst = [...this.bad].sort((a, b) => b[1] - a[1])[0];
    const r = { mode: this.mode, hands: this.hands, rate: this.rate, range: this.range, acc, total, hit, wrong: this.wrong, mean, worst: worst?.[0], pass: acc >= (this.mode === 'wait' ? 0.75 : 0.8) };
    const nx = this.opt.onresult?.(r) || null;
    if (this.repeat) { this.reset(); this.say(`Lượt vừa rồi đúng ${Math.round(acc * 100)}%`); this.play(); return; }
    this.showResult(r, nx);
  }
  showResult(r, nx) {
    const M = this.score.measures, B = (l, f, c = '') => h('button', { type: 'button', class: c, onclick: f }, l);
    const c = [];
    if (r) {
      const pc = Math.round(r.acc * 100);
      let tip;
      if (r.mode === 'wait') tip = pc >= 95 ? 'Rất chắc nốt. Chuyển sang Theo nhịp được rồi.' : pc >= 75 ? 'Đã nhớ phần lớn nốt. Tập thêm một lượt nữa cho tay quen đường.' : 'Hãy giảm tốc độ và đọc tên nốt thành tiếng trước khi bấm.';
      else if (r.hit / r.total < 0.6) tip = 'Nhịp đang hơi nhanh với bạn. Giảm tốc độ khoảng 15% hoặc quay lại Chờ bấm đúng.';
      else if (r.mean < -0.05) tip = 'Bạn hay vào sớm. Hãy đếm thành tiếng và chờ đủ phách.';
      else if (r.mean > 0.05) tip = 'Bạn hay vào trễ. Mắt nên nhìn trước tay một đến hai nốt.';
      else tip = pc >= 95 ? 'Nhịp rất đều. Thử tăng tốc độ thêm 10%.' : 'Nhịp ổn. Tập riêng chỗ sai rồi đánh lại cả đoạn.';
      c.push(h('strong', { class: 'pc' }, `${pc}%`), h('p', {}, r.mode === 'wait' ? `Đúng ngay lần đầu ${this.groups.filter(g => !g.err).length} trên ${this.groups.length} lần bấm.` : `Đúng nhịp ${r.hit} trên ${r.total} nốt${r.wrong ? `, bấm thừa ${r.wrong} lần` : ''}.`), h('p', {}, tip));
    } else c.push(h('p', { class: 'big' }, 'Nghe xong rồi. Đến lượt bạn.'));
    const row = h('div', { class: 'row' });
    if (nx) row.append(B(nx.label, nx.go, 'pri'));
    row.append(B(r ? 'Đánh lại' : 'Nghe lại', () => { this.reset(); this.play(); }, nx ? '' : 'pri'));
    if (!r && !nx) row.append(B('Tập chờ bấm đúng', () => { this.set({ mode: 'wait' }); this.play(); }));
    if (r && r.worst !== undefined && this.range[1] > this.range[0]) row.append(B(`Tập riêng ô ${M[r.worst].number}`, () => { this.repeat = false; this.set({ range: [r.worst, r.worst], mode: 'wait' }); this.play(); }));
    c.push(row); this.res.replaceChildren(h('div', { class: 'card' }, ...c)); this.res.hidden = false; row.querySelector('button').focus({ preventScroll: true });
  }

  /* ----- luyện từng đoạn ----- */
  buildCoach() {
    const N = this.score.measures.length, two = this.score.hands.length > 1, one = this.score.hands[0];
    const parts = []; const size = N <= 6 ? N : 4;
    for (let a = 0; a < N; a += size) { let b = Math.min(N - 1, a + size - 1); if (N - 1 - b < 2) b = N - 1; parts.push([a, b]); if (b === N - 1) break; }
    const S = (mode, hands, rate, label) => ({ mode, hands, rate, label });
    const steps = two ? [S('demo', 'RL', 1, 'Nghe mẫu'), S('wait', 'R', .8, 'Tay phải'), S('wait', 'L', .8, 'Tay trái'), S('wait', 'RL', .6, 'Ghép chậm'), S('tempo', 'RL', .7, 'Theo nhịp')] : [S('demo', one, 1, 'Nghe mẫu'), S('wait', one, .8, 'Chậm'), S('tempo', one, .7, 'Theo nhịp 70%'), S('tempo', one, 1, 'Đúng tốc độ')];
    const all = two ? 'RL' : one;
    this.plan = parts.map(([a, b], i) => ({ range: [a, b], name: `Đoạn ${i + 1}`, steps: steps.filter(s => s.hands.length > 1 || this.score.notes.some(n => s.hands === n.hand && n.m >= a && n.m <= b)) }));
    if (parts.length > 1) this.plan.push({ range: [0, N - 1], name: 'Cả bài', steps: [S('wait', all, .8, 'Ghép chậm'), S('tempo', all, .8, 'Nhịp 80%'), S('tempo', all, 1, 'Đúng tốc độ')] });
    const done = (store.coach[this.id] ||= {}); this.cs = [0, 0];
    outer: for (let i = 0; i < this.plan.length; i++) for (let j = 0; j < this.plan[i].steps.length; j++) if (!done[`${i}.${j}`]) { this.cs = [i, j]; break outer; }
    this.coachEl.hidden = false;
    this.coachResult = r => {
      const [i, j] = this.cs, st = this.plan[i].steps[j], same = st.mode === r.mode && st.hands === r.hands && r.range[0] === this.plan[i].range[0] && r.range[1] === this.plan[i].range[1];
      if (!same) return { label: `Quay lại ${this.plan[i].name}: ${st.label}`, go: () => this.goCoach(i, j, true) };
      if (!r.pass) return null;
      done[`${i}.${j}`] = Math.round(r.acc * 100); save();
      const nx = this.plan[i].steps[j + 1] ? [i, j + 1] : this.plan[i + 1] ? [i + 1, 0] : null; this.drawCoach();
      return nx && { label: `Tiếp: ${nx[0] !== i ? this.plan[nx[0]].name + ', ' : ''}${this.plan[nx[0]].steps[nx[1]].label}`, go: () => this.goCoach(...nx, true) };
    };
    const old = this.opt.onresult; this.opt.onresult = r => old?.(r) || this.coachResult(r);
    this.goCoach(...this.cs);
  }
  goCoach(i, j, play) { this.cs = [i, j]; const s = this.plan[i].steps[j]; this.repeat = false; this.set({ range: this.plan[i].range, mode: s.mode, hands: s.hands, rate: s.rate }); this.drawCoach(); if (play) this.play(); }
  drawCoach() {
    const [ci, cj] = this.cs, done = store.coach[this.id], M = this.score.measures;
    const sel = h('select', { 'aria-label': 'Chọn đoạn', onchange: e => this.goCoach(+e.target.value, 0) }, ...this.plan.map((p, i) => { const k = p.steps.every((_, j) => done[`${i}.${j}`]); return h('option', { value: i }, `${p.name} (ô ${M[p.range[0]].number}–${M[p.range[1]].number})${k ? ' ✓' : ''}`); }));
    sel.value = ci;
    this.coachEl.replaceChildren(sel, h('div', { class: 'steps' }, ...this.plan[ci].steps.map((s, j) => h('button', { type: 'button', 'aria-current': j === cj ? 'step' : null, class: done[`${ci}.${j}`] ? 'ok' : '', onclick: () => this.goCoach(ci, j, true) }, s.label))));
  }

  /* ----- vẽ ----- */
  draw() {
    const g = this.g, W = this.W, H = this.H; if (!g || !W || !H) return;
    const p = this.pos, look = 3.6, y = s => H - (s - p) / look * H, K = this.kb.pos, now = performance.now();
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#24060a'); bg.addColorStop(1, '#4a0d16'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1;
    for (const [m, k] of K) if (m % 12 === 0 || m % 12 === 5) { const x = Math.round(k.x * W) + .5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    g.font = '500 12px "Be Vietnam Pro",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const m of this.score.measures) { const s = this.sec(m.start); if (s < p - .2 || s > p + look) continue; const yy = Math.round(y(s)) + .5; g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(m.number, 5, yy - 4); }
    const tg = this.mode === 'wait' ? this.target() : null, lit = new Map();
    for (const n of this.score.notes) {
      if (n.s0 > p + look) break; if (n.s1 < p - .05 && !(tg && tg.n.includes(n))) continue;
      if (n.start < this.b0 - 1e-3 || n.start >= this.b1 - 1e-3) continue;
      const k = K.get(n.midi); if (!k) continue;
      const act = this.hands.includes(n.hand), blk = k.b, c = COL[n.hand];
      const y1 = y(n.s0), y0 = Math.max(-20, y(n.s1) + 2), x = k.x * W + 1, w = Math.max(4, k.w * W - 2), hh = Math.max(6, y1 - y0);
      g.globalAlpha = act ? 1 : .32;
      g.fillStyle = n.st === 'miss' ? '#a33' : c[blk ? 1 : 0];
      const r = Math.min(6, w / 2, hh / 2); g.beginPath(); g.roundRect ? g.roundRect(x, y0, w, hh, r) : g.rect(x, y0, w, hh); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
      const vis = Math.min(y1, H) - Math.max(y0, 0); // phần thanh còn nhìn thấy
      if (act && w > 9 && vis > 0) { // tên nốt và số ngón ở đầu dưới thanh
        const nm = store.labels === 'none' ? '' : this.nm(n.midi), fs = Math.min(15, Math.max(9, w * .52)); g.textAlign = 'center';
        g.fillStyle = blk ? '#fff' : '#0d1a05'; g.font = `700 ${fs}px "Be Vietnam Pro",system-ui,sans-serif`; const by = Math.min(y1, H) - 5;
        if (nm && g.measureText(nm).width < w + 1 && vis > fs + 4) { g.fillText(nm, x + w / 2, by); if (vis > fs * 2 + 9 && n.finger) { g.globalAlpha *= .75; g.fillText(n.finger, x + w / 2, by - fs - 3); } }
        else if (n.finger && vis > fs + 4) g.fillText(n.finger, x + w / 2, by);
      }
      g.globalAlpha = 1;
      const sounding = n.s0 <= p + 1e-3 && n.s1 > p + .02;
      if (tg ? tg.n.includes(n) : sounding) { if (act || !lit.has(n.midi)) lit.set(n.midi, [n.hand, act ? n.finger : '', n.st, act]); }
      else if (sounding && !lit.has(n.midi) && !act) lit.set(n.midi, [n.hand, '', '', false]);
      if (sounding && (this.mode === 'demo' || n.st === 'hit' || !act) && this.playing) glow(g, x + w / 2, H, w, c[0]);
    }
    this.sparks = this.sparks.filter(s => now - s.t < 380);
    for (const s of this.sparks) { const k = K.get(s.m); if (!k) continue; const a = (now - s.t) / 380, x = (k.x + k.w / 2) * W; g.strokeStyle = `rgba(255,255,255,${1 - a})`; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * 3 * (1 + a), H - 5 - a * 12); g.lineTo(x + i * 6 * (1 + a), H - 13 - a * 28); g.stroke(); } }
    for (const m of [...this.kb.marks.keys()]) if (!lit.has(m)) this.kb.unmark(m);
    for (const [m, [hd, f, st, act]] of lit) this.kb.mark(m, st === 'hit' && tg ? 'ok' : act ? hd : hd + 'x', f);
    if (this.sheet?.pts) this.sheet.at(Math.min(this.b1 - 1e-3, Math.max(this.b0, this.beat(p + 1e-4))));
  }
}
function glow(g, x, y, w, c) { const r = w * 1.5, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(.35, c + '99'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r); }
