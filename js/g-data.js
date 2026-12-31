// Guitar: dây, hợp âm, bài tập và bài hát. Dây 1 là dây nhỏ nhất, dây 6 là dây to nhất.
import { parseLine } from './score.js';
import { song } from './songs.js';

export const OPEN = [0, 64, 59, 55, 50, 45, 40]; // cao độ dây buông, chỉ số là số dây
export const midiOf = (s, f) => OPEN[s] + f;
/** Mỗi hợp âm: ngăn và ngón của dây 6 → dây 1 ("x" là không gảy, ngón 0 là dây buông). */
const C = { Em: ['022000', '023000'], E: ['022100', '023100'], Am: ['x02210', 'x02310'], A: ['x02220', 'x01230'], Dm: ['xx0231', 'xx0231'], D: ['xx0232', 'xx0132'],
  C: ['x32010', 'x32010'], G: ['320003', '210003'], G7: ['320001', '320001'], E7: ['020100', '020100'], A7: ['x02020', 'x02030'], D7: ['xx0212', 'xx0213'], B7: ['x21202', 'x21304'],
  Fmaj7: ['xx3210', 'xx3210'], F: ['133211', '134211'], Bm: ['x24432', 'x13421'] };
const VN = { Em: 'Mi thứ', E: 'Mi trưởng', Am: 'La thứ', A: 'La trưởng', Dm: 'Rê thứ', D: 'Rê trưởng', C: 'Đô trưởng', G: 'Sol trưởng', G7: 'Sol bảy', E7: 'Mi bảy', A7: 'La bảy', D7: 'Rê bảy', B7: 'Si bảy', Fmaj7: 'Fa trưởng bảy (bản dễ của Fa)', F: 'Fa trưởng (chặn ngăn 1)', Bm: 'Si thứ (chặn ngăn 2)' };
export const CHORDS = Object.fromEntries(Object.entries(C).map(([n, [fr, fg]]) => {
  const f = [0], g = [0]; for (let s = 1; s <= 6; s++) { const c = fr[6 - s]; f[s] = c === 'x' ? -1 : +c; g[s] = c === 'x' ? 0 : +fg[6 - s]; }
  const strs = [6, 5, 4, 3, 2, 1].filter(s => f[s] >= 0); // từ trầm lên cao
  return [n, { name: n, vn: VN[n], f, g, strs, bass: strs[0], barre: /^(F|Bm)$/.test(n) ? Math.min(...f.filter(x => x > 0)) : 0 }];
}));

const DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 }; // tính theo nốt đen
/** "1.3q" dây 1 ngăn 3 · "{Am}" đổi hợp âm · dq uq quạt xuống, lên · pe ie me ae gảy ngón (p là dây trầm nhất của hợp âm) · Rq lặng */
export function parseTab(line, [n, d]) {
  const len = n * 4 / d, ev = []; let t = 0, ch = null, bars = 0;
  for (const b of line.split('|').map(x => x.trim()).filter(Boolean)) {
    const t0 = t;
    for (const k of b.split(/\s+/)) {
      let m;
      if ((m = /^\{(\w+)\}$/.exec(k))) { ch = CHORDS[m[1]]; if (!ch) throw new Error('Thiếu hợp âm ' + m[1]); continue; }
      if (!(m = /^(R|[pimadu]|\d\.\d+(?:\+\d\.\d+)*)([whqes])(\.?)$/.exec(k))) throw new Error(`Không hiểu "${k}" ở ô nhịp ${bars + 1}`);
      const dur = DUR[m[2]] * (m[3] ? 1.5 : 1), e = { t, dur, bar: bars, ch, strum: '', notes: [] };
      if (m[1] !== 'R') {
        if (/[pimadu]/.test(m[1]) && !ch) throw new Error('Chưa có hợp âm: ' + k);
        if (m[1] === 'd' || m[1] === 'u') { e.strum = m[1]; e.notes = (m[1] === 'd' ? ch.strs : ch.strs.filter(s => s <= 4).reverse()).map(s => note(s, ch.f[s], ch.g[s])); }
        else if (/[pima]/.test(m[1])) { const s = { p: ch.bass, i: 3, m: 2, a: 1 }[m[1]]; e.pick = m[1]; e.notes = [note(s, ch.f[s], ch.g[s])]; }
        else e.notes = m[1].split('+').map(x => { const [s, f] = x.split('.').map(Number); return note(s, f); });
        ev.push(e);
      }
      t += dur;
    }
    if (Math.abs(t - t0 - len) > 1e-6) throw new Error(`Ô nhịp ${bars + 1} dài ${t - t0}, cần ${len}: ${b}`);
    bars++;
  }
  return { ev, bars, len };
}
const note = (s, f, g = Math.min(f, 4)) => ({ s, f, g, midi: midiOf(s, f) });
export function place(midi) { // thế tay đầu cần: dây cao nhất chơi được nốt này
  for (let s = 1; s <= 6; s++) if (midi >= OPEN[s]) return [s, midi - OPEN[s]];
  throw new Error('Nốt quá trầm cho guitar: ' + midi);
}
const bars = (chords, pat) => { let last = ''; return chords.split(' ').map(c => { const [a, b] = c.split('/'); const p = Array.isArray(pat) ? pat : [pat, pat]; if (b) return `{${a}} ${p[1]} {${b}} ${p[1]}`; last = a; return `{${last}} ${p[0]}`; }).join(' | '); };

const D4 = ['dq dq dq dq', 'dq dq'], DU = ['dq dq ue ue de ue'];
const POP = 'dq de ue Re ue de ue', WALTZ = 'pq dq dq', P6 = 'pe ie me ae me ie', P8 = 'pe ie me ie ae ie me ie';
const T4 = [4, 4], T3 = [3, 4];

/** from: lấy giai điệu từ bài piano có cùng tên, up: số nửa cung dịch giọng; mel: giai điệu soạn riêng. */
export const GSONGS = [
  // bài tập trong lộ trình
  { id: 'gx-buong', hidden: 1, title: 'Sáu dây buông', time: T4, tempo: 66, tab: '6.0q 6.0q 6.0h | 5.0q 5.0q 5.0h | 4.0q 4.0q 4.0h | 3.0q 3.0q 3.0h | 2.0q 2.0q 2.0h | 1.0q 1.0q 1.0h | 6.0q 5.0q 4.0q 3.0q | 2.0h 1.0h' },
  { id: 'gx-day1', hidden: 1, title: 'Mi, Fa, Sol trên dây 1', time: T4, tempo: 66, tab: '1.0q 1.0q 1.0h | 1.1q 1.1q 1.1h | 1.3q 1.3q 1.3h | 1.0q 1.1q 1.3h | 1.3q 1.1q 1.0h | 1.0q 1.3q 1.1q 1.3q | 1.0w' },
  { id: 'gx-day2', hidden: 1, title: 'Si, Đô, Rê trên dây 2', time: T4, tempo: 66, tab: '2.0q 2.0q 2.0h | 2.1q 2.1q 2.1h | 2.3q 2.3q 2.3h | 2.0q 2.1q 2.3h | 2.3q 2.1q 2.0h | 2.1q 2.3q 1.0q 2.3q | 2.1w' },
  { id: 'gx-gam-do', hidden: 1, title: 'Gam Đô trưởng', time: T4, tempo: 66, tab: '5.3q 4.0q 4.2q 4.3q | 3.0q 3.2q 2.0q 2.1q | 2.1q 2.0q 3.2q 3.0q | 4.3q 4.2q 4.0q 5.3q' },
  { id: 'gx-em', hidden: 1, title: 'Quạt Em bốn phách', time: T4, tempo: 60, tab: bars('Em Em Em Em', ['dh dh']) + ' | ' + bars('Em Em', D4) },
  { id: 'gx-em-am', hidden: 1, title: 'Đổi Em và Am', time: T4, tempo: 60, tab: bars('Em Am Em Am', ['dw']) + ' | ' + bars('Em Am Em Am Em', ['dh dh']) },
  { id: 'gx-a-d', hidden: 1, title: 'Đổi A và D', time: T4, tempo: 60, tab: bars('A D A D', ['dw']) + ' | ' + bars('A D A D A', ['dh dh']) },
  { id: 'gx-e-a', hidden: 1, title: 'Đổi A và E', time: T4, tempo: 60, tab: bars('A E A E', ['dw']) + ' | ' + bars('A E A E A', ['dh dh']) },
  { id: 'gx-g-c', hidden: 1, title: 'Đổi G và C', time: T4, tempo: 60, tab: bars('G C G C', ['dw']) + ' | ' + bars('G C G C G', ['dh dh']) },
  { id: 'gx-xl', hidden: 1, title: 'Quạt xuống và lên', time: T4, tempo: 60, tab: bars('Em Em', D4) + ' | ' + bars('Em Em Am Am Em Em', ['de ue de ue de ue de ue']) },
  { id: 'gx-pop', hidden: 1, title: 'Điệu xuống, xuống lên, lên xuống lên', time: T4, tempo: 60, tab: bars('Em Em Em Em Am Am Em Em', POP) },
  { id: 'gx-vong', hidden: 1, title: 'Vòng G, Em, C, D', time: T4, tempo: 66, tab: bars('G Em C D', ['dh dh']) + ' | ' + bars('G Em C D G Em C D G', D4) },
  { id: 'gx-rai', hidden: 1, title: 'Rải dây buông theo thế Em', time: T4, tempo: 54, tab: bars('Em Em Em Em', ['pq iq mq aq']) + ' | ' + bars('Em Em', ['pe ie me ae me ie pq']) },
  { id: 'gx-rai-4', hidden: 1, title: 'Rải bốn hợp âm', time: T4, tempo: 54, tab: bars('Am C G Em Am C G Em', P8) },
  { id: 'gx-f', hidden: 1, title: 'Fa bản dễ và Fa chặn', time: T4, tempo: 60, tab: bars('C Fmaj7 C Fmaj7 C F C F C', ['dh dh']) },
  // bài hát
  { id: 'g-mary', level: 1, title: 'Mary có chú cừu nhỏ', composer: 'Dân ca Mỹ', from: 'mary' },
  { id: 'g-niem-vui', level: 1, title: 'Khúc ca niềm vui', composer: 'L. v. Beethoven', from: 'niem-vui-1' },
  { id: 'g-buom', level: 1, title: 'Kìa con bướm vàng', composer: 'Dân ca Pháp', from: 'buom-vang' },
  { id: 'g-ngoi-sao', level: 1, title: 'Ngôi sao lấp lánh', composer: 'Dân ca Pháp', from: 'ngoi-sao' },
  { id: 'gd-buom', level: 2, title: 'Kìa con bướm vàng (đệm hai hợp âm)', composer: 'Dân ca Pháp', back: 'buom-vang', up: 9, tempo: 72, chords: 'A/E A/E A/E A/E A/E A/E A/E A/E', pat: ['dh dh', 'dh'] },
  { id: 'gd-niem-vui', level: 2, title: 'Khúc ca niềm vui (đệm G và D)', composer: 'L. v. Beethoven', back: 'niem-vui-1', up: 7, tempo: 72, chords: 'G D G D G D G D/G', pat: D4 },
  { id: 'gd-chuong', level: 2, title: 'Chuông ngân vang (đệm)', composer: 'J. Pierpont', back: 'chuong-ngan', up: 7, tempo: 92, chords: 'G G G G C G D D G G G G C G D G', pat: ['dq dq dq dq'] },
  { id: 'gd-ngoi-sao', level: 3, title: 'Ngôi sao lấp lánh (đệm)', composer: 'Dân ca Pháp', back: 'ngoi-sao', up: 7, tempo: 76, chords: 'G C/G C/G D/G G/C G/D G/C G/D G C/G C/G D/G', pat: D4 },
  { id: 'gd-dem-thanh', level: 3, title: 'Đêm thánh vô cùng (điệu valse)', composer: 'F. X. Gruber', back: 'dem-thanh', up: 7, tempo: 84, chords: 'G G G G D D G G C C G G C C G G D D G G G D G G', pat: [WALTZ] },
  { id: 'gd-amazing', level: 3, title: 'Amazing Grace (điệu valse)', composer: 'Dân ca Anh, Mỹ', time: T3, tempo: 80, chords: 'G G G C G G G D D G G C G G D G G', pat: [WALTZ],
    mel: 'Rh D4q | G4h B4e G4e | B4h A4q | G4h E4q | D4h D4q | G4h B4e G4e | B4h A4q | D5h. | D5h B4q | D5h B4e G4e | B4h A4q | G4h E4q | D4h D4q | G4h B4e G4e | B4h A4q | G4h. | Rh.' },
  { id: 'gr-rung', level: 4, title: 'Ngôi nhà mặt trời mọc (rải)', composer: 'Dân ca Mỹ', time: [6, 8], tempo: 78, chords: 'Am C D Fmaj7 Am C E E Am C D Fmaj7 Am E Am E Am', pat: [P6], end: 'pe ie me ae Rq' },
];
export const GLEVELS = { 1: 'Chơi giai điệu từng nốt', 2: 'Đệm hát, ít hợp âm', 3: 'Đệm hát, đổi hợp âm nhanh hơn', 4: 'Rải ngón' };
export const gsong = id => GSONGS.find(s => s.id === id);
const cache = new Map();
export function loadSong(id) {
  if (cache.has(id)) return cache.get(id);
  const s = gsong(id); if (!s) return null;
  const src = song(s.from || s.back), time = s.time || src.time; let r, mel = [];
  const line = str => { const out = []; let t = 0; parseLine(str, time[0], time[1]).forEach((b, bar) => b.forEach(it => { if (it.pitches.length) out.push({ t, dur: it.ticks / 12, bar, midi: it.pitches[0].midi + (s.up || 0) }); t += it.ticks / 12; })); return out; };
  if (s.from) { const m = line(src.R), len = time[0] * 4 / time[1]; r = { len, bars: Math.max(...m.map(x => x.bar)) + 1, ev: m.map(x => ({ t: x.t, dur: x.dur, bar: x.bar, ch: null, strum: '', notes: [note(...place(x.midi))] })) }; }
  else { let tab = s.tab || bars(s.chords, s.pat); if (s.end) tab = tab.replace(/[^|}]*$/, ' ' + s.end); r = parseTab(tab, time); if (src || s.mel) mel = line(s.mel || src.R); }
  const o = { ...r, id, title: s.title, composer: s.composer || '', time, tempo: s.tempo || Math.round(src.tempo * 0.85), mel, chords: [...new Set(r.ev.map(e => e.ch?.name).filter(Boolean))] };
  cache.set(id, o); return o;
}

/** Xếp một bản nhạc bất kỳ lên cần đàn: dịch quãng tám cho vừa tầm, mỗi dây một nốt, ưu tiên bốn ngăn đầu. */
export function fromScore(sc, id) {
  if (!sc.notes.length) throw new Error('Bài này không có nốt nào.');
  const len = sc.measures[Math.min(1, sc.measures.length - 1)].len, ms = sc.notes.map(n => n.midi), fit = o => ms.filter(m => m + o >= 40 && m + o <= 71).length, up = [0, -12, 12, -24, 24].reduce((a, b) => (fit(b) > fit(a) ? b : a));
  const m0 = sc.measures[0], lead = m0.len < len - 1e-6 ? len - m0.len : 0, G = new Map(); for (const n of sc.notes) { const t = Math.round((n.start + lead) * 48) / 48; if (!G.has(t)) G.set(t, new Map()); G.get(t).set(n.midi + up, Math.max(n.dur, G.get(t).get(n.midi + up) || 0)); }
  let pos = 1; const ev = [];
  for (const [t, g] of [...G].sort((a, b) => a[0] - b[0])) {
    let ps = [...g.keys()].filter(m => m >= 40 && m <= 76).sort((a, b) => b - a), best = null; if (!ps.length) continue;
    const go = (i, s0, acc, cost) => { if (best && cost >= best.cost) return; if (i === ps.length) { best = { acc, cost }; return; } for (let s = s0; s <= 6; s++) { const f = ps[i] - OPEN[s]; if (f < 0 || f > 12) continue; const fs = [...acc.map(n => n.f), f].filter(Boolean); if (fs.length && Math.max(...fs) - Math.min(...fs) > 4) continue; go(i + 1, s + 1, [...acc, { s, f, midi: ps[i] }], cost + (f > 4 ? f * 1.5 : f * 0.4) + (f ? Math.abs(f - pos) * 0.3 : 0)); } };
    for (;;) { go(0, 1, [], 0); if (best || ps.length === 1) break; ps.splice(ps.length > 2 ? ps.length - 2 : 1, 1); } // bỏ bớt nốt giữa nếu không bấm nổi
    if (!best) continue; const fr = best.acc.map(n => n.f).filter(Boolean), base = fr.length ? Math.min(...fr) : 1, from = Math.max(...fr, 0) <= 4 ? 1 : base; if (fr.length) pos = base;
    ev.push({ t, dur: Math.max(...g.values()), bar: Math.floor(t / len + 1e-6), ch: null, strum: '', notes: best.acc.map(n => ({ ...n, g: n.f ? Math.max(1, Math.min(4, n.f - from + 1)) : 0 })) });
  }
  if (!ev.length) throw new Error('Các nốt của bài này nằm ngoài tầm của guitar.');
  const last = ev[ev.length - 1], m = sc.measures[Math.min(1, sc.measures.length - 1)];
  return { id, ev, bars: last.bar + 1, len, time: [m.beats, m.unit], tempo: sc.tempos[0]?.bpm || 80, mel: [], chords: [], title: sc.title, composer: sc.composer || '' };
}
