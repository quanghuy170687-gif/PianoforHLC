// Nghe tệp âm thanh rồi chép thành nốt (mô hình Basic Pitch của Spotify, chạy ngay trong trình duyệt)
import { piano, asset } from './audio.js';
import { midiToXml } from './score.js';

const RATE = 22050, MAX = 8 * 60;
let kit;
const loadKit = () => (kit ||= (async () => {
  const [js, model, w, wasm] = await Promise.all(['kit.js', 'model.json', 'weights.bin', 'engine.wasm'].map(f => asset('vendor/basic-pitch/' + f)));
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); s.onload = ok; s.onerror = () => no(new Error('Không tải được bộ nhận nốt.')); document.head.append(s); });
  return { model: new TextDecoder().decode(model), w, wasm };
})().catch(e => { kit = null; throw e; }));

/** Trả về [{t, d, midi, a}] tính bằng giây. */
export async function listenFile(buf, onProgress = () => {}) {
  piano.init(); let au;
  try { au = await piano.ctx.decodeAudioData(buf); } catch { throw new Error('Trình duyệt không đọc được âm thanh trong tệp này. Hãy thử tệp MP3, M4A hoặc WAV.'); }
  if (au.duration > MAX) throw new Error(`Tệp dài ${Math.round(au.duration / 60)} phút. Hãy cắt còn tối đa ${MAX / 60} phút.`);
  if (au.duration < 1) throw new Error('Tệp quá ngắn.');
  const off = new OfflineAudioContext(1, Math.ceil(au.duration * RATE), RATE), s = off.createBufferSource(); s.buffer = au; s.connect(off.destination); s.start();
  const x = (await off.startRendering()).getChannelData(0); let pk = 0; for (const v of x) if (Math.abs(v) > pk) pk = Math.abs(v);
  if (pk < 0.003) throw new Error('Tệp gần như không có tiếng.'); for (let i = 0; i < x.length; i++) x[i] *= 0.9 / pk;
  const k = await loadKit(), r = await globalThis.BasicPitchKit.run(x, k.model, k.w, k.wasm, onProgress); onProgress(1);
  return clean(r.map(n => ({ t: n.startTimeSeconds, d: n.durationSeconds, midi: n.pitchMidi, a: n.amplitude })));
}
/** Bỏ nốt quá nhẹ và "nốt ma": bồi âm vang lên cùng lúc với một nốt trầm mạnh hơn hẳn. */
export function clean(ns) {
  const A = ns.map(n => n.a).sort((a, b) => a - b)[Math.floor(ns.length * 0.75)] || 0;
  ns = ns.filter(n => n.midi >= 28 && n.midi <= 100 && n.a > A * 0.42 && n.d > 0.06).sort((a, b) => a.t - b.t || a.midi - b.midi);
  const M = ns.map(n => n.a).sort((a, b) => a - b)[ns.length >> 1] || 0;
  ns = ns.filter(n => n.a > M * 1.15 || ns.some(m => m !== n && Math.abs(m.midi - n.midi) <= 9 && Math.abs(m.t - n.t) < 5)); // tiếng động lẻ loi, xa mọi nốt khác
  const near = (m, n) => Math.abs(m.t - n.t) < 0.07;
  ns = ns.filter(n => !ns.some(m => m !== n && [12, 19, 24, 28, 31].includes(n.midi - m.midi) && m.t < n.t + 0.07 && m.t + m.d > n.t + 0.05 && n.a < m.a * (near(m, n) ? 0.68 : 0.55)));
  // Dây còn ngân bị nghe thành một nốt mới khi nốt khác vang lên: nối vào nốt trước
  const last = new Map(), out = [];
  for (const n of ns) { const q = last.get(n.midi); if (q && n.t - (q.t + q.d) < 0.06 && ns.some(m => near(m, n) && ([12, 19, 24].includes(m.midi - n.midi) ? n.a < q.a : m !== n && n.a < q.a * 0.75 && m.a > n.a))) { q.d = Math.max(q.d, n.t + n.d - q.t); continue; } last.set(n.midi, n); out.push(n); }
  return out;
}
/** Chỉ giữ giai điệu: nốt cao nhất ở mỗi thời điểm. */
export function melody(ns) {
  const o = ns.filter(n => !ns.some(m => m.midi > n.midi && m.t < n.t + 0.07 && m.t + Math.min(m.d, 1.2) * 0.8 > n.t + 0.07 && m.a > n.a * 0.45));
  const med = [...o].map(n => n.midi).sort((a, b) => a - b)[o.length >> 1]; return o.filter(n => n.midi > med - 14);
}
/** Tìm phách: tự tương quan để đoán nhịp độ rồi quy hoạch động để bám theo người chơi. */
export function beats(ns, bpm = 0) {
  const F = 100, end = Math.max(...ns.map(n => n.t)) + 1, L = Math.ceil(end * F) + 1, raw = new Float32Array(L), e = new Float32Array(L);
  for (const n of ns) raw[Math.round(n.t * F)] += n.a * (n.midi < 55 ? 1.6 : 1) * (0.6 + Math.min(1, n.d));
  for (let i = 0; i < L; i++) if (raw[i]) for (let k = -6; k <= 6; k++) if (i + k >= 0 && i + k < L) e[i + k] += Math.sqrt(raw[i]) * Math.exp(-k * k / 8);
  let P = 60, best = -1;
  const lo = bpm ? Math.round(5700 / bpm) : 30, hi = bpm ? Math.round(6300 / bpm) : 130;
  for (let p = lo; p <= hi; p++) { let s = 0; for (const [m, w] of [[1, 1], [2, 0.6], [4, 0.5]]) { let c = 0, q = 0; for (let i = 0; i + p * m < L; i++) { c += e[i] * e[i + p * m]; q += e[i] * e[i]; } s += w * c / (q || 1); } if (!bpm) s *= Math.exp(-0.5 * (Math.log2(p / 66) / 0.75) ** 2); if (s > best) { best = s; P = p; } }
  const C = new Float32Array(L), B = new Int32Array(L).fill(-1);
  for (let i = 0; i < L; i++) { let m = 0, a = -1; for (let j = Math.max(0, i - Math.round(P * 1.8)); j <= i - Math.round(P * 0.55); j++) { const v = C[j] - 9 * Math.log((i - j) / P) ** 2; if (v > m) { m = v; a = j; } } C[i] = e[i] + m; B[i] = a; }
  let i = L - 1; for (let j = Math.max(0, L - P); j < L; j++) if (C[j] > C[i]) i = j;
  const b = []; while (i >= 0) { b.unshift(i / F); i = B[i]; } return { b, p: P / F };
}
/** Dựng bản nhạc: opt = {meter: 0 (tự đoán)|2|3|4, bpm: 0 (tự đoán) hoặc số nhịp mỗi phút, tune: chỉ giai điệu, title} */
export function toXml(ns, opt = {}) {
  if (opt.tune) ns = melody(ns); if (ns.length < 4) throw new Error('Không nghe ra đủ nốt trong tệp này.');
  let { b, p } = beats(ns, opt.bpm); if (b.length < 3) { b = Array.from({ length: Math.ceil(ns[ns.length - 1].t / p) + 2 }, (_, i) => ns[0].t + i * p); }
  const at = t => { if (t <= b[0]) return (t - b[0]) / p; const k = b.length - 1; if (t >= b[k]) return k + (t - b[k]) / p; let i = 0; while (b[i + 1] < t) i++; return i + (t - b[i]) / (b[i + 1] - b[i]); };
  const bpm = Math.round(60 / p), q = ns.map(n => ({ ...n, x: at(n.t), y: at(n.t + n.d) }));
  const w = new Map(); for (const n of q) { const k = Math.round(n.x); if (Math.abs(n.x - k) < 0.16) w.set(k, (w.get(k) || 0) + n.a * (n.midi < 55 ? 2 : 1) * (0.5 + Math.min(2, n.y - n.x))); }
  const guess = m => { const s = Array(m).fill(0), c = Array(m).fill(0); const lo = Math.min(...w.keys()), hi = Math.max(...w.keys()); for (let k = lo; k <= hi; k++) { const r = ((k % m) + m) % m; s[r] += w.get(k) || 0; c[r]++; } const v = s.map((x, i) => x / (c[i] || 1)), top = Math.max(...v); return { ph: v.indexOf(top), c: top / (v.reduce((a, x) => a + x, 0) / m || 1) }; };
  let m = opt.meter || (guess(3).c > guess(4).c * 1.12 ? 3 : 4), { ph } = guess(m);
  const first = Math.min(...q.map(n => n.x)); let o = ph; while (o > first + 0.13) o -= m; while (o + m <= first + 0.13) o += m; // vạch nhịp ngay trước nốt đầu
  const mid = new globalThis.Midi(); mid.header.setTempo(bpm); mid.header.timeSignatures.push({ ticks: 0, timeSignature: [m, 4] }); mid.header.update();
  const T = mid.addTrack(), Q = mid.header.ppq, seen = new Set();
  for (const n of q) { const g = 0.25, s = Math.max(0, Math.round((n.x - o) / g) * g), e = Math.max(s + g, Math.round((n.y - o) / g) * g), k = s + ':' + n.midi; if (seen.has(k)) continue; seen.add(k); T.addNote({ midi: n.midi, ticks: Math.round(s * Q), durationTicks: Math.round((e - s) * Q), velocity: Math.min(1, n.a) }); }
  return { xml: midiToXml(mid.toArray(), opt.title || 'Bài của tôi'), meter: m, bpm, count: seen.size };
}
