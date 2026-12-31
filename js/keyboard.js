// Bàn phím đàn trên màn hình
import { isBlack, noteName } from './score.js';
import { emit, input, PCKEYS, onStatus } from './input.js';
import { piano } from './audio.js';
import { store } from './store.js';

export class Keyboard {
  constructor(el, { from = 48, to = 83, labels = 'solfa', hide = false, pc = false, wide = false } = {}) {
    this.el = el; this.labels = hide ? 'none' : labels; this.hideLabels = !!hide; this.pc = pc; this.wide = wide; this.marks = new Map(); this.held = new Map();
    el.classList.add('kb'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Bàn phím đàn');
    this.setRange(from, to);
    const at = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.key'); return k && el.contains(k) ? +k.dataset.m : null; };
    const vel = (e, m) => { const r = this.keys.get(m).getBoundingClientRect(); return 0.5 + 0.45 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); };
    const stillHeld = m => [...this.held.values()].includes(m);
    el.addEventListener('pointerdown', e => { const m = at(e); if (m === null) return; e.preventDefault(); piano.resume(); this.held.set(e.pointerId, m); emit('on', m, vel(e, m), 'touch'); });
    const move = e => { if (!this.held.has(e.pointerId)) return; const m = at(e), o = this.held.get(e.pointerId); if (m === o) return; this.held.set(e.pointerId, m); if (o !== null && !stillHeld(o)) emit('off', o); if (m !== null) emit('on', m, vel(e, m), 'touch'); };
    const up = e => { const o = this.held.get(e.pointerId); if (this.held.delete(e.pointerId) && o !== null && !stillHeld(o)) emit('off', o); };
    el.addEventListener('pointermove', move);
    // Safari trên iPhone phóng to khi gõ nhanh vào phím nếu không chặn ở sự kiện chạm
    if (!wide) el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const unsub = onStatus(k => {
      if (k === 'octave') this.relabel();
      else if (k === 'labels' && !this.hideLabels) { this.labels = store.labels; this.relabel(); }
    });
    this.dispose = () => { unsub(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  }
  setRange(from, to) {
    while (isBlack(from)) from--; while (isBlack(to)) to++;
    this.from = from; this.to = to; this.pos = new Map(); this.keys = new Map(); this.marks.clear(); this.held.clear();
    let w = 0; const whites = []; for (let m = from; m <= to; m++) if (!isBlack(m)) whites.push(m);
    const W = 1 / whites.length; this.whiteW = W;
    this.el.textContent = '';
    for (let m = from; m <= to; m++) {
      const b = isBlack(m), off = { 1: -0.62, 3: -0.38, 6: -0.65, 8: -0.5, 10: -0.35 }[m % 12];
      const p = b ? { x: (w + off * 0.6) * W, w: 0.6 * W, b } : { x: w * W, w: W, b };
      this.pos.set(m, p); if (!b) w++;
      const k = document.createElement('div');
      k.className = 'key ' + (b ? 'bk' : 'wk'); k.dataset.m = m;
      k.style.left = p.x * 100 + '%'; k.style.width = p.w * 100 + '%';
      k.innerHTML = '<span class="fg"></span><span class="nm"></span>';
      this.el.append(k); this.keys.set(m, k);
    }
    this.relabel();
  }
  relabel() {
    const many = this.pos.size > 62 && !this.wide;
    for (const [m, k] of this.keys) {
      const nm = k.lastChild, i = m - input.octave;
      const pc = this.pc && i >= 0 && i < PCKEYS.length ? PCKEYS[i] : '';
      const show = this.labels !== 'none' && !isBlack(m) && (!many || m % 12 === 0);
      nm.textContent = (show ? noteName(m, this.labels) : '') || '\u00a0';
      nm.dataset.pc = pc;
      k.classList.toggle('c4', m === 60);
      k.setAttribute('aria-label', noteName(m, 'solfa') + (Math.floor(m / 12) - 1));
    }
  }
  /** kind: R, L, ok, bad, hint, a, b */
  mark(m, kind, finger = '') { const k = this.keys.get(m); if (!k) return; const v = kind + '|' + finger; if (this.marks.get(m) === v) return; this.marks.set(m, v); k.dataset.k = kind; k.firstChild.textContent = finger || ''; }
  unmark(m) { const k = this.keys.get(m); if (k && this.marks.delete(m)) { delete k.dataset.k; k.firstChild.textContent = ''; } }
  clear() { [...this.marks.keys()].forEach(m => this.unmark(m)); }
  flash(m, kind, ms = 260) { const k = this.keys.get(m); if (!k) return; k.dataset.f = kind; clearTimeout(k._t); k._t = setTimeout(() => delete k.dataset.f, ms); }
  press(m, on) { this.keys.get(m)?.classList.toggle('down', on); }
}
