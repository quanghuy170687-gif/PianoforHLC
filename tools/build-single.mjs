// Gộp toàn bộ phần mềm thành một tệp HTML mở bằng cách bấm đúp: npm run build:single
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const js = (await build({ entryPoints: ['js/app.js'], bundle: true, write: false, format: 'iife', target: 'es2020' })).outputFiles[0].text;
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const assets = { 'scores/index.json': Buffer.from('[]').toString('base64') };
for (const f of readdirSync('samples', { recursive: true }).map(x => x.replaceAll('\\', '/')).filter(x => x.endsWith('.mp3'))) assets['samples/' + f] = readFileSync('samples/' + f).toString('base64');
for (const f of ['kit.js', 'model.json', 'weights.bin', 'engine.wasm']) assets['vendor/basic-pitch/' + f] = readFileSync('vendor/basic-pitch/' + f).toString('base64');
const inline = s => `<script>${safe(s)}</script>`;
let html = readFileSync('index.html', 'utf8').replace(/<link rel="(apple-touch-icon|manifest)"[^>]*>\r?\n/g, '');
const put = (tag, text) => { if (!html.includes(tag)) throw new Error('Thiếu ' + tag); html = html.replace(tag, () => text); };
put('<link rel="stylesheet" href="css/app.css">', `<style>${readFileSync('css/app.css', 'utf8')}</style>`);
put('<script src="vendor/opensheetmusicdisplay.min.js"></script>', inline(readFileSync('vendor/opensheetmusicdisplay.min.js', 'utf8')));
put('<script src="vendor/Midi.js"></script>', inline(readFileSync('vendor/Midi.js', 'utf8')));
put('<script type="module" src="js/app.js"></script>', `<script>window.PIANO_ASSETS=${JSON.stringify(assets)}</script>` + inline(js));
mkdirSync('dist', { recursive: true }); writeFileSync('dist/PianoforHLC.html', html);
console.log('dist/PianoforHLC.html', (html.length / 1e6).toFixed(1), 'MB');
