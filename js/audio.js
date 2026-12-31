// Tiếng đàn: mẫu thu Salamander Grand Piano (mỗi 3 nửa cung một mẫu), kèm máy gõ nhịp.
const NAMES = ['C', 'Ds', 'Fs', 'A'];
const FILES = [['A0', 21]];
for (let o = 1; o <= 7; o++) NAMES.forEach((n, i) => FILES.push([n + o, 12 * (o + 1) + i * 3]));
FILES.push(['C8', 108]);

export async function asset(path) {
  const inl = globalThis.PIANO_ASSETS?.[path]; // bản một tệp HTML nhúng sẵn tài nguyên
  if (inl) { const s = atob(inl), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; }
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.arrayBuffer();
}

class Piano {
  constructor() { this.buffers = new Map(); this.voices = new Map(); this.sustained = new Set(); this.pedal = false; this.volume = 0.85; this.ready = false; }
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC({ latencyHint: 'interactive' });
    this.out = this.ctx.createGain(); this.out.gain.value = this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004;
    this.out.connect(comp).connect(this.ctx.destination);
    // Tải quãng giữa trước để có tiếng thật nhanh nhất
    const order = [...FILES].sort((a, b) => Math.abs(a[1] - 62) - Math.abs(b[1] - 62));
    this.loading = (async () => {
      const work = async () => { for (let f; (f = order.shift());) { try { this.buffers.set(f[1], await this.ctx.decodeAudioData(await asset(`samples/${f[0]}.mp3`))); } catch (e) { console.warn('Không tải được mẫu', f[0], e); } } };
      await Promise.all([1, 2, 3, 4, 5, 6].map(work));
      this.ready = true;
    })();
  }
  resume() { this.init(); if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }
  setVolume(v) { this.volume = v; if (this.out) this.out.gain.value = v; }
  /** dur bỏ trống: ngân tới khi gọi off(). */
  on(midi, vel = 0.75, when = 0, dur = 0) {
    if (!this.ctx) return;
    const t = Math.max(when, this.ctx.currentTime);
    if (!dur) { this.sustained.delete(midi); this.stopVoice(midi, 0.05); }
    let near = null;
    for (const k of this.buffers.keys()) if (near === null || Math.abs(k - midi) < Math.abs(near - midi)) near = k;
    const g = this.ctx.createGain(); g.connect(this.out);
    const level = 0.15 + vel * vel * 0.95;
    let src;
    if (near !== null && Math.abs(near - midi) < 13) {
      src = this.ctx.createBufferSource(); src.buffer = this.buffers.get(near); src.playbackRate.value = 2 ** ((midi - near) / 12);
      g.gain.setValueAtTime(level, t);
    } else { // mẫu chưa tải xong: dùng tiếng tổng hợp tạm
      src = this.ctx.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      g.gain.setValueAtTime(level * 0.35, t);
      if (!dur) { g.gain.exponentialRampToValueAtTime(0.001, t + 2.5); src.stop(t + 2.6); }
      else g.gain.exponentialRampToValueAtTime(Math.max(0.001, level * 0.08), t + dur);
    }
    src.connect(g); src.start(t);
    const v = { src, g, midi };
    src.onended = () => { g.disconnect(); this.voices.get('auto')?.delete(v); if (this.voices.get(midi) === v) { this.voices.delete(midi); this.sustained.delete(midi); } };
    if (dur) {
      g.gain.setTargetAtTime(0.0001, t + dur, 0.09); src.stop(t + dur + 0.7);
      if (!this.voices.has('auto')) this.voices.set('auto', new Set());
      this.voices.get('auto').add(v);
    } else this.voices.set(midi, v);
  }
  off(midi, rel = 0.12) {
    if (this.pedal && this.voices.has(midi)) { this.sustained.add(midi); return; }
    this.stopVoice(midi, rel);
  }
  stopVoice(midi, rel = 0.12) {
    const v = this.voices.get(midi); if (!v) return;
    this.voices.delete(midi); this.sustained.delete(midi); this.fade(v, rel);
  }
  setPedal(down) {
    this.pedal = !!down;
    if (!this.pedal) { [...this.sustained].forEach(m => this.stopVoice(m, 0.15)); this.sustained.clear(); }
  }
  fade(v, rel) {
    const t = this.ctx.currentTime;
    try {
      if (v.g.gain.cancelAndHoldAtTime) v.g.gain.cancelAndHoldAtTime(t);
      else { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); }
      v.g.gain.setTargetAtTime(0.0001, t, rel); v.src.stop(t + rel * 7);
    } catch { /* đã dừng */ }
  }
  silence() {
    const a = this.voices.get('auto'); if (a) { [...a].forEach(v => this.fade(v, 0.04)); a.clear(); }
    [...this.voices.keys()].filter(k => k !== 'auto').forEach(k => this.stopVoice(k, 0.04));
    this.sustained.clear();
  }
  click(when, accent) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = Math.max(when, this.ctx.currentTime);
    o.frequency.value = accent ? 1760 : 1175; g.gain.setValueAtTime(accent ? 0.4 : 0.24, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.onended = () => g.disconnect();
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.07);
  }
}
export const piano = new Piano();
