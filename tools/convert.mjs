// 1) Nhận dạng PDF/ảnh trong scores/ thành MusicXML (.mxl) bằng Audiveris  2) Lập danh sách scores/index.json
//    node tools/convert.mjs            (đặt AUDIVERIS=/đường/dẫn/Audiveris để bật bước 1)
import { readdirSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, extname, basename } from 'node:path';
import { tmpdir } from 'node:os';

const DIR = 'scores', bin = process.env.AUDIVERIS;
const SCAN = /\.(pdf|png|jpe?g|tiff?)$/i, SCORE = /\.(musicxml|xml|mxl|midi?)$/i;
const stem = f => basename(f, extname(f));
const has = s => readdirSync(DIR).some(f => SCORE.test(f) && (stem(f) === s || stem(f).startsWith(s + ' - phần ')));

for (const f of readdirSync(DIR).filter(f => SCAN.test(f) && !has(stem(f)))) {
  if (!bin) { console.log(`Bỏ qua ${f}: chưa có Audiveris`); continue; }
  console.log(`Đang nhận dạng ${f}`);
  const t = mkdtempSync(join(tmpdir(), 'omr-')), out = join(t, 'out'); mkdirSync(out);
  const src = join(t, 'in' + extname(f).toLowerCase()); copyFileSync(join(DIR, f), src); // tên không dấu cho an toàn
  const r = spawnSync(bin, ['-batch', '-transcribe', '-export', '-output', out, '--', src], { stdio: 'inherit', timeout: 20 * 60e3 });
  const got = readdirSync(out, { recursive: true }).map(String).filter(x => x.endsWith('.mxl')).sort();
  got.forEach((g, i) => copyFileSync(join(out, g), join(DIR, `${stem(f)}${got.length > 1 ? ` - phần ${i + 1}` : ''}.mxl`)));
  if (!got.length) console.log(`::warning::Không nhận dạng được ${f} (mã ${r.status}). Hãy thử bản quét rõ hơn, từ 300 dpi trở lên.`);
  rmSync(t, { recursive: true, force: true });
}
const files = readdirSync(DIR), scans = files.filter(f => SCAN.test(f)).map(stem);
const list = files.filter(f => SCORE.test(f)).sort((a, b) => a.localeCompare(b, 'vi')).map(f => ({ file: f, title: stem(f).replace(/_/g, ' '), scanned: scans.some(s => stem(f) === s || stem(f).startsWith(s + ' - phần ')) }));
writeFileSync(join(DIR, 'index.json'), JSON.stringify(list, null, 1) + '\n');
console.log(`${list.length} bản nhạc trong danh sách`);
