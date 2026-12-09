// 并行跑多个变体：node exp.js 变体文件 [局数]   变体文件每行：名字|JSON
const {execFile} = require('child_process'), fs = require('fs'), path = require('path');
const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
const N = process.argv[3] || '120'; const P = 4; let i = 0, live = 0; const res = {};
function next() {
  if (i >= lines.length) { if (!live) for (const l of lines) { const n = l.split('|')[0]; console.log('== ' + n + '\n' + res[n]); } return; }
  const l = lines[i++], k = l.indexOf('|'), n = l.slice(0, k), j = l.slice(k + 1); live++;
  execFile('node', [path.join(__dirname, 'batch.js'), N, j], {maxBuffer: 1 << 26}, (e, out, err) => { res[n] = (out || '') + (e ? String(err).slice(0, 300) : ''); live--; next(); });
}
for (let p = 0; p < P; p++) next();
