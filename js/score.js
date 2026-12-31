// Mô hình bản nhạc: đọc MusicXML / MXL / MIDI, sinh MusicXML từ ký hiệu gọn, xếp ngón tự động.
import { unzipSync, strFromU8 } from '../vendor/fflate.js';

export const SOLFA = { C: 'Đô', D: 'Rê', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export function noteName(midi, style = 'solfa', flats = false) {
  const n = (flats ? FLAT : SHARP)[((midi % 12) + 12) % 12];
  if (style === 'abc') return n.replace('#', '♯').replace('b', '♭');
  if (style === 'none') return '';
  return SOLFA[n[0]] + (n[1] === '#' ? '♯' : n[1] === 'b' ? '♭' : '');
}
const CH = { '0,4,7': '', '0,3,7': 'm', '0,3,6': 'dim', '0,4,8': 'aug', '0,4,7,10': '7', '0,4,7,11': 'maj7', '0,3,7,10': 'm7', '0,3,6,9': 'dim7', '0,3,6,10': 'm7♭5', '0,3,7,11': 'm(maj7)', '0,4,7,9': '6', '0,3,7,9': 'm6', '0,2,4,7': 'add9', '0,2,7': 'sus2', '0,5,7': 'sus4' };
const CH_MAJ = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const CH_MIN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
export function chord(ms) {
  const pcs = [...new Set(ms.map(m => ((m % 12) + 12) % 12))]; if (pcs.length < 3) return '';
  const bass = ((Math.min(...ms) % 12) + 12) % 12;
  for (const r of [bass, ...pcs]) {
    const k = pcs.map(p => (p - r + 12) % 12).sort((a, b) => a - b).join();
    if (k in CH) {
      const q = CH[k], tbl = q.startsWith('m') && q !== 'maj7' ? CH_MIN : CH_MAJ;
      return tbl[r] + q + (r !== bass ? '/' + tbl[bass] : '');
    }
  }
  return '';
}
export function pitch(str) { // "F#4", "Bb3", "C5"
  const m = /^([A-G])(##|bb|#|b)?(-?\d)$/.exec(str);
  if (!m) throw new Error('Nốt không hợp lệ: ' + str);
  const alter = { '#': 1, b: -1, '##': 2, bb: -2 }[m[2]] || 0;
  return { step: m[1], alter, octave: +m[3], midi: (+m[3] + 1) * 12 + PC[m[1]] + alter };
}

/* ---------- 1. Ký hiệu gọn -> MusicXML ----------
   "C4q1 E4e2 | C3+E3+G3h5-3-1 | Rw"  (cao độ, trường độ w h q e s kèm dấu chấm, số ngón) */
const DUR = { w: 48, h: 24, q: 12, e: 6, s: 3 }; // 12 tick = 1 nốt đen
export function parseLine(line, beats, unit, pickup = 0) {
  const bar = (beats * 48) / unit;
  const bars = line.trim().split('|').map(s => s.trim()).filter(Boolean);
  return bars.map((b, i) => {
    let sum = 0;
    const items = b.split(/\s+/).map(tok => {
      const m = /^(R|(?:[A-G](?:#|b)?\d\+?)+)([whqes])(\.?)([\d-]*)$/.exec(tok);
      if (!m) throw new Error(`Không hiểu "${tok}" ở ô nhịp ${i + 1}`);
      const ticks = DUR[m[2]] * (m[3] ? 1.5 : 1);
      sum += ticks;
      return {
        ticks,
        pitches: m[1] === 'R' ? [] : m[1].split('+').map(pitch),
        fingers: m[4] ? m[4].split('-').map(Number) : [],
      };
    });
    const want = pickup && i === 0 ? pickup * 12 : bar;
    if (sum !== want) throw new Error(`Ô nhịp ${i + 1} dài ${sum / 12} phách, cần ${want / 12}: ${b}`);
    return items;
  });
}

const TYPES = { 48: ['whole'], 36: ['half', 1], 24: ['half'], 18: ['quarter', 1], 12: ['quarter'], 9: ['eighth', 1], 6: ['eighth'], 3: ['16th'], 8: ['quarter', 0, 1], 4: ['eighth', 0, 1], 2: ['16th', 0, 1] };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function itemXml(it, staff, barTicks, isPickup = false) {
  if (!it.pitches.length) {
    if (!isPickup && it.ticks === barTicks) return `<note><rest measure="yes"/><duration>${it.ticks}</duration><voice>${staff}</voice><staff>${staff}</staff></note>`;
  }
  const t = TYPES[it.ticks];
  if (!t) throw new Error('Trường độ lạ: ' + it.ticks);
  const tail = `<voice>${staff}</voice><type>${t[0]}</type>${t[1] ? '<dot/>' : ''}`;
  const tm = t[2] ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : '';
  if (!it.pitches.length) return `<note><rest/><duration>${it.ticks}</duration>${tail}${tm}<staff>${staff}</staff></note>`;
  return it.pitches.map((p, i) => {
    const f = it.fingers?.[i];
    const nota = (it.tieStop ? '<tied type="stop"/>' : '') + (it.tieStart ? '<tied type="start"/>' : '') +
      (f ? `<technical><fingering placement="${staff === 1 ? 'above' : 'below'}">${f}</fingering></technical>` : '');
    return `<note>${i ? '<chord/>' : ''}<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.octave}</octave></pitch><duration>${it.ticks}</duration>` +
      (it.tieStop ? '<tie type="stop"/>' : '') + (it.tieStart ? '<tie type="start"/>' : '') +
      `${tail}${tm}<staff>${staff}</staff>${nota ? `<notations>${nota}</notations>` : ''}</note>`;
  }).join('');
}

/** staves: {R:[bars], L:[bars]} – thiếu tay nào thì không vẽ khuông tay đó */
export function buildXml({ title = '', composer = '', staves, beats, unit, fifths = 0, tempo = 80, clefs, pickup = 0, sigs, barTempos }) {
  const hands = ['R', 'L'].filter(h => staves[h]);
  const n = staves[hands[0]].length;
  const clef = h => (clefs?.[h] || (h === 'R' ? 'G' : 'F'));
  let out = '';
  for (let i = 0; i < n; i++) {
    const isPickup = !!(pickup && i === 0);
    const sig = sigs ? sigs[i] : (i === 0 ? { beats, unit } : null);
    const bb = sigs ? sigs.slice(0, i + 1).filter(Boolean).pop() : { beats, unit };
    const barTicks = isPickup ? pickup * 12 : (bb.beats * 48) / bb.unit;
    out += `<measure number="${pickup ? i : i + 1}"${isPickup ? ' implicit="yes"' : ''}>`;
    if (i === 0 || sig) {
      out += '<attributes><divisions>12</divisions>' + (i === 0 ? `<key><fifths>${fifths}</fifths></key>` : '') +
        `<time><beats>${bb.beats}</beats><beat-type>${bb.unit}</beat-type></time>` +
        (i === 0 ? `<staves>${hands.length}</staves>` + hands.map((h, s) => `<clef number="${s + 1}"><sign>${clef(h)}</sign><line>${clef(h) === 'G' ? 2 : 4}</line></clef>`).join('') : '') + '</attributes>';
    }
    if (barTempos?.[i]) out += `<sound tempo="${barTempos[i]}"/>`;
    else if (i === 0) out += `<sound tempo="${tempo}"/>`;
    hands.forEach((h, s) => {
      if (s) out += `<backup><duration>${barTicks}</duration></backup>`;
      out += staves[h][i].map(it => itemXml(it, s + 1, barTicks, isPickup)).join('');
    });
    out += '</measure>';
  }
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>${esc(title)}</work-title></work><identification><creator type="composer">${esc(composer)}</creator></identification><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${out}</part></score-partwise>`;
}

export function songXml(s) {
  const [beats, unit] = s.time;
  const staves = {};
  for (const h of ['R', 'L']) if (s[h]) staves[h] = parseLine(s[h], beats, unit, s.pickup);
  if (staves.R && staves.L && staves.R.length !== staves.L.length) throw new Error(`${s.title}: tay phải ${staves.R.length} ô, tay trái ${staves.L.length} ô`);
  return buildXml({ ...s, staves, beats, unit });
}

/* ---------- 2. MusicXML -> bản nhạc để tập ---------- */
const kids = (el, tag) => [...el.children].filter(c => c.tagName === tag);
const kid = (el, tag) => kids(el, tag)[0];
const num = (el, tag, d = 0) => { const c = kid(el, tag); const v = c ? parseFloat(c.textContent) : NaN; return Number.isFinite(v) ? v : d; };

/** Bản nhạc do máy đọc từ PDF/ảnh: số ngón "3" hay bị hiểu nhầm là liên ba. Trong mỗi bè của ô nhịp, nếu bỏ liên ba thì
 *  vừa đủ phách còn giữ thì thiếu, ta bỏ. Trả về danh sách ô vẫn thiếu hoặc thừa phách để người học đối chiếu. */
function repairScan(parts) {
  const odd = new Set();
  for (const part of parts) {
    let div = 1, beats = 4, unit = 4;
    const all = kids(part, 'measure');
    all.forEach((m, mi) => {
      for (const a of kids(m, 'attributes')) { div = num(a, 'divisions', div) || div; const t = kid(a, 'time'); if (t) { beats = num(t, 'beats', beats); unit = num(t, 'beat-type', unit); } }
      const nominal = beats * 4 / unit * div, segs = [[]];
      for (const el of m.children) { if (el.tagName === 'backup') { segs[segs.length - 1].back = el; segs.push([]); } else if (el.tagName === 'forward' || (el.tagName === 'note' && !kid(el, 'grace'))) segs[segs.length - 1].push(el); }
      const reach = {};
      for (const g of segs) {
        if (!g.length) continue;
        const ratio = e => { const t = kid(e, 'time-modification'); return t ? num(t, 'actual-notes', 3) / num(t, 'normal-notes', 2) : 1; };
        const sum = f => g.reduce((x, e) => x + (kid(e, 'chord') ? 0 : num(e, 'duration') * f(e)), 0);
        let D = sum(() => 1); const D2 = sum(ratio), full = Math.abs(num(g.back || m, 'duration') - D) < 0.01;
        if (Math.abs(D2 - D) > 0.01 && Math.abs(D - nominal) > 0.01 && Math.abs(D2 - nominal) < 0.01) {
          for (const e of g) { const r = ratio(e); if (r === 1) continue; kid(e, 'duration').textContent = Math.round(num(e, 'duration') * r); kid(e, 'time-modification').remove(); e.querySelectorAll('tuplet').forEach(t => t.remove()); }
          if (g.back && full) kid(g.back, 'duration').textContent = Math.round(D2);
          D = D2;
        }
        const st = num(g.find(e => e.tagName === 'note') || m, 'staff', 1); reach[st] = Math.max(reach[st] || 0, D);
      }
      if (mi && mi < all.length - 1 && Object.values(reach).some(r => Math.abs(r - nominal) > 0.01)) odd.add(m.getAttribute('number') || String(mi + 1));
    });
  }
  return [...odd];
}

export function parseXml(text, fallbackTitle = 'Bản nhạc', { scanned = false } = {}) {
  const doc = new DOMParser().parseFromString(text.replace(/^\uFEFF/, ''), 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Tệp MusicXML bị lỗi, không đọc được.');
  const root = doc.documentElement;
  if (root.tagName === 'score-timewise') throw new Error('Tệp thuộc dạng "timewise" hiếm gặp. Hãy mở bằng MuseScore rồi xuất lại MusicXML.');
  if (root.tagName !== 'score-partwise') throw new Error('Đây không phải tệp MusicXML bản nhạc.');

  // Chọn phần piano: bè có 2 khuông; nếu không có thì lấy tối đa hai bè đầu.
  const parts = kids(root, 'part');
  if (!parts.length) throw new Error('Bản nhạc không có nốt nào.');
  const nStaves = p => Math.max(1, ...[...p.querySelectorAll('attributes > staves')].map(s => +s.textContent || 1));
  const grand = parts.find(p => nStaves(p) >= 2);
  const use = grand ? [grand] : parts.slice(0, 2);
  const dropped = parts.length - use.length;
  if (dropped) {
    const keep = new Set(use.map(p => p.getAttribute('id')));
    parts.filter(p => !use.includes(p)).forEach(p => p.remove());
    const pl = kid(root, 'part-list');
    if (pl) { kids(pl, 'score-part').filter(s => !keep.has(s.getAttribute('id'))).forEach(s => s.remove()); kids(pl, 'part-group').forEach(s => s.remove()); }
  }

  const odd = scanned ? repairScan(use) : [];
  const measures = []; // {start,len,number,beats,unit}
  const tempos = [];
  let notes = [], fifths = 0, graces = 0, repeats = 0;

  use.forEach((part, pi) => {
    let div = 1, cursorStart = 0, beats = 4, unit = 4, singleClef = null;
    const open = new Map(); // nốt đang nối
    kids(part, 'measure').forEach((mEl, mi) => {
      const mStart = pi === 0 ? cursorStart : (measures[mi]?.start ?? cursorStart);
      let t = 0, max = 0, lastStart = 0;
      for (const el of mEl.children) {
        const tag = el.tagName;
        if (tag === 'attributes') {
          div = num(el, 'divisions', div) || div;
          const k = kid(el, 'key'); if (k) { const f = num(k, 'fifths', 0); if (measures.length <= 1) fifths = f; }
          const tm = kid(el, 'time'); if (tm) { beats = num(tm, 'beats', beats); unit = num(tm, 'beat-type', unit); }
          const c = kid(el, 'clef'); if (c && singleClef === null) singleClef = kid(c, 'sign')?.textContent;
        } else if (tag === 'backup') t -= num(el, 'duration') / div;
        else if (tag === 'forward') { t += num(el, 'duration') / div; max = Math.max(max, t); }
        else if (tag === 'sound' || tag === 'direction') {
          const snd = tag === 'sound' ? el : kid(el, 'sound');
          let bpm = parseFloat(snd?.getAttribute('tempo'));
          if (!bpm) {
            const met = el.querySelector?.('metronome'); const pm = met && parseFloat(kid(met, 'per-minute')?.textContent);
            if (pm) { const u = { whole: 4, half: 2, quarter: 1, eighth: .5, '16th': .25 }[kid(met, 'beat-unit')?.textContent] || 1; bpm = pm * u * (kid(met, 'beat-unit-dot') ? 1.5 : 1); }
          }
          if (bpm && pi === 0) tempos.push({ beat: mStart + t, bpm });
        } else if (tag === 'barline') { if (kid(el, 'repeat')) repeats++; }
        else if (tag === 'note') {
          if (kid(el, 'grace')) { graces++; continue; }
          const dur = num(el, 'duration') / div;
          const chord = !!kid(el, 'chord');
          const st = chord ? lastStart : t;
          if (!chord) { lastStart = t; t += dur; max = Math.max(max, t); }
          const p = kid(el, 'pitch');
          if (!p || kid(el, 'cue')) continue;
          const midi = (num(p, 'octave') + 1) * 12 + PC[kid(p, 'step').textContent.trim()] + Math.round(num(p, 'alter'));
          const staff = num(el, 'staff', 1);
          const ties = kids(el, 'tie').map(x => x.getAttribute('type'));
          const key = `${pi}:${staff}:${midi}`;
          const start = mStart + st;
          const prev = open.get(key);
          if (ties.includes('stop') && prev && Math.abs(prev.start + prev.dur - start) < 0.02) {
            prev.dur += dur; prev.tied.push({ m: mi, t: st });
            if (!ties.includes('start')) open.delete(key);
            continue;
          }
          const hand = use.length > 1 ? (pi === 0 ? 'R' : 'L') : grand ? (staff === 1 ? 'R' : 'L') : (singleClef === 'F' ? 'L' : 'R');
          const f = el.querySelector('technical > fingering');
          const n = { midi, start, dur, hand, m: mi, t: st, tied: [], finger: f ? parseInt(f.textContent) || 0 : 0, given: !!f };
          notes.push(n);
          if (ties.includes('start')) open.set(key, n);
        }
      }
      if (pi === 0) {
        const nominal = (beats * 4) / unit;
        const len = max > 0 ? max : nominal;
        measures.push({ start: mStart, len, number: mEl.getAttribute('number') || String(mi + 1), beats, unit });
        cursorStart = mStart + len;
      }
    });
  });
  if (!notes.length) throw new Error('Không tìm thấy nốt nào trong bản nhạc.');

  // Trong cùng một tay có hai bè bấm trùng một phím vào cùng lúc: giữ một nốt (vẫn giữ riêng cho tay phải và tay trái).
  notes.sort((a, b) => a.start - b.start || a.midi - b.midi || b.dur - a.dur);
  const seen = new Set();
  notes = notes.filter(n => { const k = n.hand + ':' + n.midi + '@' + Math.round(n.start * 96); if (seen.has(k)) return false; seen.add(k); return n.dur > 0; });
  notes.forEach((n, i) => { n.id = i; });

  const t = kid(root, 'work') && kid(kid(root, 'work'), 'work-title')?.textContent.trim();
  const mt = kid(root, 'movement-title')?.textContent.trim();
  const composer = [...root.querySelectorAll('identification > creator')].find(c => c.getAttribute('type') === 'composer')?.textContent.trim() || '';
  tempos.sort((a, b) => a.beat - b.beat);
  const uniqTempos = [];
  for (const tp of tempos) {
    if (uniqTempos.length && Math.abs(uniqTempos[uniqTempos.length - 1].beat - tp.beat) < 1e-4) uniqTempos[uniqTempos.length - 1] = tp;
    else uniqTempos.push(tp);
  }
  if (!uniqTempos.length || uniqTempos[0].beat > 0) uniqTempos.unshift({ beat: 0, bpm: uniqTempos[0]?.bpm || 80 });
  const last = measures[measures.length - 1];
  const score = {
    title: t || mt || fallbackTitle, composer, notes, measures, tempos: uniqTempos, fifths,
    end: last.start + last.len, xml: new XMLSerializer().serializeToString(doc),
    hands: ['R', 'L'].filter(h => notes.some(n => n.hand === h)),
    warnings: [],
  };
  if (dropped) score.warnings.push(`Bản nhạc có ${parts.length} bè, phần mềm chỉ lấy bè piano để tập.`);
  if (scanned) score.warnings.push('Bản này do máy đọc từ PDF hoặc ảnh. Hãy nghe mẫu và đối chiếu với bản gốc.' + (odd.length ? ` Nên kiểm tra kỹ ô nhịp ${odd.slice(0, 20).join(', ')}${odd.length > 20 ? '…' : ''}: số phách chưa khớp.` : ''));
  if (repeats) score.warnings.push('Các đoạn có dấu nhắc lại được tập một lượt theo đúng thứ tự in trên giấy.');
  if (graces) score.warnings.push(`${graces} nốt hoa mỹ (nốt nhỏ) hiện trên bản nhạc nhưng không chấm điểm.`);
  autoFinger(score);
  return score;
}

/* ---------- 3. Xếp ngón ----------
   Quy hoạch động trên từng tay, mô phỏng thói quen tay: giữ thế năm ngón, luồn ngón cái, tránh ngón 1 và 5 lên phím đen. */
const SPAN = { '1-2': [1, 7, 10], '1-3': [2, 9, 12], '1-4': [4, 10, 14], '1-5': [5, 12, 16], '2-3': [1, 3, 5], '2-4': [2, 5, 8], '2-5': [3, 8, 11], '3-4': [1, 2, 4], '3-5': [2, 5, 7], '4-5': [1, 3, 5] };
const IDEAL = { '1-2': 2, '1-3': 4, '1-4': 5, '1-5': 7, '2-3': 2, '2-4': 3.5, '2-5': 5, '3-4': 1.5, '3-5': 3.5, '4-5': 2 };
function pairCost(d, f, g, simultaneous) { // d: khoảng cách nửa cung theo hướng ngón út, f -> g
  if (f === g) return d === 0 ? 0 : 4 + Math.abs(d) * 0.35;
  if (d === 0) return simultaneous ? 99 : 1.5;
  const up = g > f;
  const key = up ? `${f}-${g}` : `${g}-${f}`;
  const dist = up ? d : -d;
  const [lo, hi, max] = SPAN[key];
  if (dist < 0) { // vắt chéo
    if (simultaneous) return 99;
    const a = Math.abs(d);
    if ((f === 1 || g === 1) && Math.max(f, g) <= 4) return a <= 2 ? 1.6 + (Math.max(f, g) === 4 ? 0.3 : 0) : a <= 5 ? 2.2 + a * 0.3 : 8 + a;
    return 9 + a;
  }
  let c = Math.abs(dist - IDEAL[key]) * 0.35;
  if (dist < lo) c += (lo - dist) * 1;
  if (dist > hi) c += (dist - hi) * 1.6;
  if (dist > max) c += (dist - max) * 4;
  return c;
}
function combos(n) { const r = []; const go = (s, a) => { if (a.length === n) { r.push(a); return; } for (let f = s; f <= 5; f++) go(f + 1, [...a, f]); }; go(1, []); return r; }
const COMBOS = [null, 1, 2, 3, 4, 5].map(n => n && combos(n));

export function autoFinger(score) {
  for (const hand of ['R', 'L']) {
    const sgn = hand === 'R' ? 1 : -1;
    const groups = [];
    for (const n of score.notes) if (n.hand === hand) {
      const g = groups[groups.length - 1];
      if (g && Math.abs(g[0].start - n.start) < 0.01) g.push(n); else groups.push([n]);
    }
    groups.forEach(g => g.sort((a, b) => sgn * (a.midi - b.midi)));
    let prev = null; const back = [];
    for (let gi = 0; gi < groups.length; gi++) {
      const all = groups[gi], g = all.slice(0, 5);
      const pg = gi ? groups[gi - 1].slice(0, 5) : null;
      const gap = pg ? g[0].start - Math.max(...pg.map(n => n.start + n.dur)) : 0;
      const slowChord = pg && pg.length > 1 && g.length > 1 && (g[0].start - pg[0].start) >= 1.5;
      const relax = gap >= 1 ? 0.3 : slowChord ? 0.35 : 1;
      const cur = COMBOS[g.length].map(fs => {
        let own = 0;
        fs.forEach((f, i) => {
          if (g[i].given && g[i].finger !== f) own += 50;
          if (isBlack(g[i].midi)) own += f === 1 ? 1.4 : f === 5 ? 0.7 : 0;
          own += [0, 0, 0, 0, 0.25, 0.15][f];
          if (i) own += pairCost(sgn * (g[i].midi - g[i - 1].midi), fs[i - 1], f, true) * 1.2;
        });
        if (!prev) {
          if (g.length === 1 && groups[1]?.length === 1) { // chọn ngón mở đầu theo tầm đi của câu
            const nxt = groups.slice(0, 5).map(x => sgn * (x[0].midi - g[0].midi));
            own += Math.abs((fs[0] - 1) - Math.min(4, Math.max(0, -Math.min(...nxt)) / 2)) * 0.25;
          }
          return { c: own, fs, p: -1 };
        }
        let best = Infinity, bi = 0;
        prev.forEach((pv, pi) => {
          let c = pv.c;
          // so các cặp gần nhau nhất
          const a = pg.length - 1, b = g.length - 1;
          c += relax * pairCost(sgn * (g[0].midi - pg[0].midi), pv.fs[0], fs[0], false);
          if (a || b) c += relax * 0.6 * pairCost(sgn * (g[b].midi - pg[a].midi), pv.fs[a], fs[b], false);
          if (c < best) { best = c; bi = pi; }
        });
        return { c: best + own, fs, p: bi };
      });
      back.push(cur); prev = cur;
    }
    if (!prev) continue;
    let i = prev.reduce((b, x, k) => (x.c < prev[b].c ? k : b), 0);
    for (let gi = groups.length - 1; gi >= 0; gi--) {
      const e = back[gi][i];
      e.fs.forEach((f, k) => { if (!groups[gi][k].given) groups[gi][k].finger = f; });
      i = e.p;
    }
  }
}

/* ---------- 4. MIDI -> MusicXML ---------- */
function spell(midi, fifths) {
  const n = (fifths < 0 ? FLAT : SHARP)[midi % 12];
  return { step: n[0], alter: n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0, octave: Math.floor(midi / 12) - 1, midi };
}
const MAJ = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
const MIN = { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5, 'D#': 6, 'A#': 7, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6, Ab: -7 };

export function midiToXml(bytes, title) {
  const midi = new globalThis.Midi(bytes);
  const ppq = midi.header.ppq;
  let tracks = midi.tracks.filter(t => t.notes.length && t.channel !== 9 && !t.instrument.percussion);
  if (!tracks.length) throw new Error('Tệp MIDI không có nốt piano nào.');
  const avg = t => t.notes.reduce((s, n) => s + n.midi, 0) / t.notes.length;
  const raw = [];
  if (tracks.length === 2) {
    const [r, l] = avg(tracks[0]) >= avg(tracks[1]) ? tracks : [tracks[1], tracks[0]];
    r.notes.forEach(n => raw.push({ n, h: 'R' })); l.notes.forEach(n => raw.push({ n, h: 'L' }));
  } else {
    // Một hoặc nhiều track: chia tay theo cao độ, bám theo vị trí hai tay ngay trước đó.
    const all = tracks.flatMap(t => t.notes).sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
    let R = 72, L = 48;
    for (const n of all) {
      const h = n.midi >= 67 ? 'R' : n.midi < 53 ? 'L' : (Math.abs(n.midi - R) <= Math.abs(n.midi - L) ? 'R' : 'L');
      if (h === 'R') R = R * 0.7 + n.midi * 0.3; else L = L * 0.7 + n.midi * 0.3;
      raw.push({ n, h });
    }
  }
  const ks = midi.header.keySignatures[0];
  const fifths = ks ? (ks.scale === 'minor' ? MIN : MAJ)[ks.key] ?? 0 : 0;
  const tsList = midi.header.timeSignatures.length ? midi.header.timeSignatures : [{ ticks: 0, timeSignature: [4, 4] }];
  let totalTicks = 0;
  for (const { n } of raw) { const t1 = n.ticks + n.durationTicks; if (t1 > totalTicks) totalTicks = t1; }
  const total = totalTicks / ppq * 12;

  const bars = []; // {start,len,beats,unit,change}
  for (let p = 0, i = 0; p < total || !bars.length;) {
    while (i + 1 < tsList.length && tsList[i + 1].ticks / ppq * 12 <= p + 0.5) i++;
    const [bt, un] = tsList[i].timeSignature, len = bt * 48 / un, pr = bars[bars.length - 1];
    bars.push({ start: p, len, beats: bt, unit: un, change: !pr || pr.beats !== bt || pr.unit !== un });
    p += len;
    if (bars.length > 2000) throw new Error('Tệp MIDI quá dài.');
  }
  const end = bars[bars.length - 1].start + bars[bars.length - 1].len;

  // Lưới lượng hoá: mỗi phách nguyên (không bị vạch nhịp cắt giữa) chọn chia 4 (móc kép) hoặc chia 3 (liên ba).
  const splitBeats = new Set();
  for (const b of bars) { if (b.start % 12 !== 0) splitBeats.add(Math.floor(b.start / 12)); if ((b.start + b.len) % 12 !== 0) splitBeats.add(Math.floor((b.start + b.len) / 12)); }
  const err = new Map();
  for (const { n } of raw) {
    const x = n.ticks / ppq * 12, b = Math.floor(x / 12 + 0.04), o = x - b * 12;
    const e = err.get(b) || [0, 0]; e[0] += Math.abs(o - Math.round(o / 3) * 3); e[1] += Math.abs(o - Math.round(o / 4) * 4); err.set(b, e);
  }
  const trip = b => { if (splitBeats.has(b)) return false; const e = err.get(b); return e && e[1] + 0.8 < e[0]; };
  const q = x => { const b = Math.floor(x / 12 + 0.04), g = trip(b) ? 4 : 3; return b * 12 + Math.round((x - b * 12) / g) * g; };

  const staves = {};
  for (const h of ['R', 'L']) {
    const by = new Map();
    for (const { n, h: hh } of raw) if (hh === h) {
      const s = q(n.ticks / ppq * 12); let e = q((n.ticks + n.durationTicks) / ppq * 12);
      if (e <= s) e = s + (trip(Math.floor(s / 12)) ? 4 : 3);
      if (!by.has(s)) by.set(s, new Map());
      by.get(s).set(n.midi, Math.max(e, by.get(s).get(n.midi) || 0));
    }
    const starts = [...by.keys()].sort((a, b) => a - b).filter(s => s < end);
    const events = []; let pos = 0;
    starts.forEach((s, i) => {
      if (s > pos) events.push({ s: pos, e: s, p: [] });
      const next = starts[i + 1] ?? end;
      const ps = [...by.get(s).entries()].sort((a, b) => a[0] - b[0]);
      let e = Math.min(next, Math.max(...ps.map(x => x[1])));
      if (next - e <= 3) e = next; // khoảng hở nhỏ do cách đánh, không phải dấu lặng
      events.push({ s, e, p: ps.map(x => spell(x[0], fifths)) });
      pos = e;
    });
    if (pos < end) events.push({ s: pos, e: end, p: [] });
    staves[h] = bars.map(b => {
      const items = [];
      for (const ev of events) {
        let s = Math.max(ev.s, b.start); const e = Math.min(ev.e, b.start + b.len);
        while (s < e) {
          const o = (s - b.start) % 12, r = e - s;
          let d;
          if (o === 0 && r >= 12) d = [48, 36, 24, 18, 12].find(x => x <= r && (x !== 18 || r === 18));
          else { const room = Math.min(r, 12 - o); d = [12, 9, 8, 6, 4, 3, 2].find(x => x <= room); }
          if (!d || !TYPES[d]) {
            // Phòng trường hợp r = 1 tick: gộp nếu hợp lệ hoặc bỏ qua để không làm phình ô nhịp
            if (items.length && TYPES[items[items.length - 1].ticks + r]) items[items.length - 1].ticks += r;
            break;
          }
          items.push({ ticks: d, pitches: ev.p, fingers: [], tieStop: ev.p.length > 0 && s > ev.s, tieStart: ev.p.length > 0 && s + d < ev.e });
          s += d;
        }
      }
      return items;
    });
  }
  const barTempos = [];
  for (const tp of midi.header.tempos) {
    const tPos = (tp.ticks || 0) / ppq * 12;
    let bi = bars.findIndex(b => tPos < b.start + b.len - 0.5);
    if (bi < 0) bi = bars.length - 1;
    barTempos[bi] = Math.max(20, Math.min(300, Math.round(tp.bpm || 90)));
  }
  const bpm = barTempos[0] || Math.round(midi.header.tempos[0]?.bpm || 90);
  return buildXml({ title, staves, beats: bars[0].beats, unit: bars[0].unit, fifths, tempo: bpm, barTempos, sigs: bars.map(b => (b.change ? { beats: b.beats, unit: b.unit } : null)) });
}

/* ---------- 5. Mở tệp người dùng đưa vào ---------- */
export async function readFile(file) {
  const name = file.name.replace(/\.[^.]+$/, '');
  const ext = file.name.split('.').pop().toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());
  if (ext === 'mid' || ext === 'midi') return { xml: midiToXml(buf, name), title: name, kind: 'midi' };
  if (ext === 'mxl' || (buf[0] === 0x50 && buf[1] === 0x4b)) return { xml: unpackMxl(buf), title: name, kind: 'xml' };
  if (ext === 'xml' || ext === 'musicxml') return { xml: decodeText(buf), title: name, kind: 'xml' };
  if (['pdf', 'png', 'jpg', 'jpeg', 'webp', 'tif', 'tiff', 'heic'].includes(ext)) { const e = new Error('scan'); e.scan = true; throw e; }
  throw new Error(`Chưa đọc được tệp .${ext}. Hãy dùng MusicXML (.musicxml, .xml, .mxl) hoặc MIDI (.mid).`);
}
export function decodeText(b) {
  const enc = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8';
  return new TextDecoder(enc).decode(b).replace(/(<\?xml[^>]*?)\s+encoding="[^"]*"/i, '$1');
}
export function unpackMxl(buf) {
  let files;
  try { files = unzipSync(buf, { filter: f => /\.(xml|musicxml)$/i.test(f.name) && f.originalSize < 6e7 }); } catch { throw new Error('Tệp .mxl bị hỏng, không giải nén được.'); }
  const c = files['META-INF/container.xml'];
  const path = c && /full-path="([^"]+)"/.exec(strFromU8(c))?.[1];
  const main = files[path] || Object.entries(files).find(([k]) => !k.startsWith('META-INF'))?.[1];
  if (!main) throw new Error('Tệp .mxl không chứa bản nhạc.');
  return decodeText(main);
}
