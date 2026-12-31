// Kiểm tra dữ liệu bài nhạc, nhạc lý, giáo trình và các hàm lõi
import assert from 'node:assert/strict';
import { SONGS, song } from '../js/songs.js';
import { songXml, parseLine, chord, decodeText, isBlack } from '../js/score.js';
import { LESSONS } from '../js/lessons.js';
import { GSONGS, CHORDS, loadSong, midiOf } from '../js/g-data.js';
import { GLESSONS } from '../js/g-lessons.js';

// 1. Mọi bài nhạc hợp lệ về trường độ, hai tay bằng số ô, không trùng ID, không đụng cùng phím cùng lúc giữa 2 tay
assert.equal(new Set(SONGS.map(s => s.id)).size, SONGS.length, 'Trùng ID bài nhạc');
for (const s of SONGS) {
  let xml;
  assert.doesNotThrow(() => { xml = songXml(s); }, s.id);
  if (s.pickup) {
    const m0 = xml.slice(xml.indexOf('<measure'), xml.indexOf('</measure>') + 10);
    assert.ok(!m0.includes('rest measure="yes"'), `${s.id}: ô lấy đà không được dùng dấu lặng cả ô`);
  }
  if (s.R && s.L) {
    const [bt, un] = s.time;
    const r = parseLine(s.R, bt, un, s.pickup), l = parseLine(s.L, bt, un, s.pickup);
    r.forEach((bar, mi) => {
      let tr = 0; const rm = new Set();
      bar.forEach(it => { it.pitches.forEach(p => rm.add(`${tr}:${p.midi}`)); tr += it.ticks; });
      let tl = 0;
      l[mi].forEach(it => {
        it.pitches.forEach(p => assert.ok(!rm.has(`${tl}:${p.midi}`), `${s.id} ô ${mi + 1}: hai tay cùng bấm một phím ${p.step}${p.octave}`));
        tl += it.ticks;
      });
    });
  }
}

// 2. Giáo trình: bài học trỏ đúng bài nhạc, đúng phạm vi bàn phím, đúng thứ tự kiến thức (móc đơn/dấu chấm từ bài 5.1)
let taughtEighth = false;
for (const l of LESSONS) {
  if (l.id === 'bai-5-1') taughtEighth = true;
  for (const st of l.steps) {
    assert.ok(!('show' in st), `${l.id}: thuộc tính thừa "show"`);
    if (st.song) {
      const s = song(st.song);
      assert.ok(s, `${l.id}: thiếu bài ${st.song}`);
      for (const h of st.hand || '') assert.ok(s[h], `${l.id}: thiếu tay ${h}`);
      if (!taughtEighth) {
        for (const h of ['R', 'L']) if (s[h]) {
          assert.ok(!/[es]\d|[whq]\./.test(s[h]), `${l.id} (${s.id}): dùng móc đơn hoặc dấu chấm trước bài 5.1`);
        }
      }
    }
    if (st.k === 'read' && st.keys) {
      const r = st.range || (st.hand === 'L' ? [43, 67] : [55, 79]);
      const rMob = st.range ? [st.range[0], Math.min(st.range[1], st.range[0] + 24)] : (st.hand === 'L' ? [43, 67] : [55, 76]);
      for (const m of Object.keys(st.keys).map(Number)) {
        assert.ok(m >= r[0] && m <= r[1], `${l.id}: phím ${m} ngoài phạm vi desktop`);
        assert.ok(m >= rMob[0] && m <= rMob[1], `${l.id}: phím ${m} ngoài phạm vi mobile`);
      }
    }
    if (st.k === 'find') {
      const targets = st.set || st.seq || [];
      const r = st.range || [55, 79];
      for (const m of targets) assert.ok(m >= r[0] && m <= r[1], `${l.id}: phím find ${m} ngoài phạm vi`);
    }
  }
}

// 3. Kiểm tra ngón bấm không dùng ngón 1 trên phím đen ở Für Elise
const feL = parseLine(song('fur-elise').L, 3, 8, 0.5);
for (const bar of feL) for (const it of bar) it.pitches.forEach((p, idx) => {
  if (isBlack(p.midi)) assert.notEqual(it.fingers[idx], 1, 'Für Elise tay trái không dùng ngón 1 trên phím đen');
});

// 4. Kiểm tra nhận diện hợp âm (tên đồng âm chuẩn và các hợp âm mở rộng)
assert.equal(chord([58, 62, 65]), 'B♭');
assert.equal(chord([63, 67, 70]), 'E♭');
assert.equal(chord([60, 64, 67, 69]), 'C6');
assert.equal(chord([60, 63, 66, 69]), 'Cdim7');
assert.equal(chord([59, 62, 65, 69]), 'Bm7♭5');
assert.equal(chord([60, 62, 64, 67]), 'Cadd9');

// 5. Kiểm tra giải mã UTF-16LE cho MusicXML
const u16 = new Uint8Array([0xff, 0xfe, ...[...'<?xml version="1.0" encoding="UTF-16"?><a/>'].flatMap(c => [c.charCodeAt(0), 0])]);
assert.equal(decodeText(u16), '<?xml version="1.0"?><a/>');

// 6. Guitar: hợp âm đúng nốt, dây trầm là nốt gốc, bài hát đủ ô nhịp, nốt nằm trong tầm tay, bài học trỏ đúng bài
const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11] };
for (const c of Object.values(CHORDS)) {
  const pcs = new Set(c.strs.map(s => midiOf(s, c.f[s]) % 12)), want = KIND[c.name.slice(1)].map(x => (x + ROOT[c.name[0]]) % 12);
  assert.deepEqual([...pcs].sort(), [...want].sort(), 'Hợp âm sai nốt: ' + c.name);
  assert.equal(midiOf(c.bass, c.f[c.bass]) % 12, ROOT[c.name[0]], 'Dây trầm không phải nốt gốc: ' + c.name);
}
for (const s of GSONGS) {
  const r = loadSong(s.id); assert.ok(r.ev.length, s.id);
  if (r.mel.length) assert.ok(Math.max(...r.mel.map(m => m.bar)) < r.bars && Math.max(...r.mel.map(m => m.bar)) >= r.bars - 2, `${s.id}: giai điệu và phần đệm lệch số ô`);
  for (const e of r.ev) for (const n of e.notes) assert.ok(n.f >= 0 && n.f <= 5 && n.g <= 4, `${s.id}: ngoài tầm tay`);
}
for (const l of GLESSONS) for (const st of l.steps) { if (st.song) assert.ok(loadSong(st.song), `${l.id}: thiếu bài ${st.song}`); for (const c of [st.chord, ...(st.chords || [])]) if (c) assert.ok(CHORDS[c], `${l.id}: thiếu hợp âm ${c}`); }

console.log(`Đạt: ${SONGS.length} bài nhạc, ${LESSONS.length} bài học piano, ${GSONGS.length} bài và ${GLESSONS.length} bài học guitar, ${Object.keys(CHORDS).length} hợp âm`);
