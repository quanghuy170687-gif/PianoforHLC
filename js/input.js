// Bốn cách bấm phím: chạm màn hình, bàn phím máy tính, đàn điện (MIDI), đàn cơ (micro)
import { piano } from './audio.js';
import { N, spectrum, noteScore } from './detect.js';

const listeners = new Set();
const statusListeners = new Set();
/** cb({type:'on'|'off', midi, vel, src}) */
export function listen(cb) { listeners.add(cb); return () => listeners.delete(cb); }
export function onStatus(cb) { statusListeners.add(cb); return () => statusListeners.delete(cb); }
export function notifyStatus(k) { input.onstatus(k); statusListeners.forEach(f => f(k)); }
export function emit(type, midi, vel = 0.75, src = 'touch') {
  if (type === 'on') { if (src !== 'mic' && !(src === 'midi' && input.midiSilent)) (input.voice || piano).on(midi, vel); }
  else (input.voice || piano).off(midi);
  listeners.forEach(f => f({ type, midi, vel, src }));
}
export const input = { midiSilent: false, midiBusy: '', midiLast: null, midiNames: [], mic: false, onstatus: () => {}, remap: null, voice: null, nokeys: false, octave: 60 };

/* Bàn phím máy tính: hàng A S D F... là phím trắng, hàng Q W E... là phím đen */
const CODES = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'];
export const PCKEYS = CODES.map(c => (c === 'Semicolon' ? ';' : c.slice(3)));
const down = new Map();
addEventListener('keydown', e => {
  if (input.nokeys || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
  if (e.code === 'KeyZ' || e.code === 'KeyX') { input.octave = Math.min(84, Math.max(24, input.octave + (e.code === 'KeyZ' ? -12 : 12))); notifyStatus('octave'); return; }
  const i = CODES.indexOf(e.code); if (i < 0 || down.has(e.code)) return;
  e.preventDefault(); piano.resume();
  const raw = input.octave + i, m = input.remap?.(raw) ?? raw; down.set(e.code, m); emit('on', m, 0.75, 'pc');
});
const release = code => { const m = down.get(code); if (m !== undefined) { down.delete(code); emit('off', m, 0, 'pc'); } };
addEventListener('keyup', e => release(e.code));
addEventListener('blur', () => [...down.keys()].forEach(release));

/* Đàn điện qua cáp USB hoặc Bluetooth */
export const midiPermission = () => navigator.permissions?.query({ name: 'midi' }).then(p => p.state).catch(() => '') ?? Promise.resolve('');
export async function connectMidi() {
  if (!navigator.requestMIDIAccess) throw new Error('Trình duyệt này không hỗ trợ đàn MIDI. Hãy dùng Chrome hoặc Edge trên máy tính hay Android.');
  let acc;
  try { acc = await navigator.requestMIDIAccess(); }
  catch {
    const st = await midiPermission();
    throw new Error(st === 'denied'
      ? 'Trình duyệt đang chặn đàn MIDI trên trang này. Hãy mở trang bằng Chrome hoặc Edge (không mở trong ứng dụng khác). Nếu đã dùng Chrome hoặc Edge: bấm biểu tượng bên trái địa chỉ trang, cho phép Thiết bị MIDI, rồi tải lại trang.'
      : 'Trình duyệt chưa cho phép dùng đàn MIDI. Hãy bấm Kết nối lại và chọn Cho phép khi được hỏi.');
  }
  const hook = () => {
    input.midiNames = []; input.midiBusy = '';
    acc.inputs.forEach(i => {
      if (i.state === 'disconnected') { i.onmidimessage = null; return; }
      input.midiNames.push(i.name || 'Đàn MIDI');
      i.onmidimessage = ({ data }) => {
        if (!data || data.length < 2) return;
        if ((data[0] & 0xf0) === 0x90 && data[2] > 0 && input.midiLast !== data[1]) { input.midiLast = data[1]; notifyStatus('midinote'); }
        const cmd = data[0] & 0xf0;
        if (cmd === 0x90 && data[2] > 0) { piano.resume(); emit('on', data[1], data[2] / 127, 'midi'); }
        else if (cmd === 0x80 || cmd === 0x90) emit('off', data[1], 0, 'midi');
        else if (cmd === 0xB0 && data[1] === 64 && !input.midiSilent) piano.setPedal(data[2] >= 64);
      };
      // Windows chỉ cho một phần mềm dùng cổng MIDI: nếu phần mềm khác đang giữ thì mở cổng sẽ báo lỗi
      i.open?.().catch(() => { input.midiBusy = i.name || 'Đàn MIDI'; notifyStatus('midi'); });
    });
    notifyStatus('midi');
  };
  acc.onstatechange = hook; hook();
}

/* Đàn cơ qua micro */
let mic = null, micReq = 0;
export async function startMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trang này không được phép dùng micro.');
  piano.resume();
  if (!piano.ctx) throw new Error('Trình duyệt không hỗ trợ xử lý âm thanh.');
  stopMic();
  const req = ++micReq;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : 'Chưa được phép dùng micro. Hãy cho phép trong trình duyệt rồi thử lại.'); }
  if (req !== micReq) { stream.getTracks().forEach(t => t.stop()); return; }
  const an = piano.ctx.createAnalyser(); an.fftSize = N; an.smoothingTimeConstant = 0;
  const src = piano.ctx.createMediaStreamSource(stream); src.connect(an);
  mic = { stream, src, an, buf: new Float32Array(N), hist: new Map(), last: 0 }; input.mic = true; notifyStatus('mic');
}
export function stopMic() { micReq++; if (!mic) return; mic.stream.getTracks().forEach(t => t.stop()); mic.src.disconnect(); mic = null; input.mic = false; notifyStatus('mic'); }
/** Đoạn âm thanh mới nhất từ micro, dùng cho máy lên dây. */
export function micBuffer() { if (!mic) return null; mic.an.getFloatTimeDomainData(mic.buf); return mic.buf; }
/** Gọi đều mỗi khung hình với các nốt đang chờ; phát sự kiện 'on' khi nghe thấy nốt vừa được gõ. */
export function pollMic(expected) {
  if (!mic) return;
  const t = performance.now(); if (t - mic.last < 45) return; mic.last = t;
  mic.an.getFloatTimeDomainData(mic.buf);
  const S = spectrum(mic.buf), rate = piano.ctx.sampleRate;
  for (const m of expected) {
    const s = noteScore(S, m, rate);
    const h = mic.hist.get(m) || []; mic.hist.set(m, h);
    const recent = h.filter(x => t - x.t < 420);
    const old = recent.length ? recent.reduce((a, x) => Math.min(a, x.v), Infinity) : -75;
    h.push({ t, v: s.level }); while (h.length > 14) h.shift();
    if (s.hit && s.level > old + 5.5 && t - (h.fired || 0) > 180) { h.fired = t; h.length = 0; h.push({ t, v: s.level }); emit('on', m, 0.75, 'mic'); }
  }
  for (const m of mic.hist.keys()) if (!expected.includes(m)) mic.hist.delete(m);
}
