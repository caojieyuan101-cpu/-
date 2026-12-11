// 把对战页复制到 public/，把 engine.js 包成 ES 模块给服务器用（前后端同一份规则引擎）
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
import {LOCK} from './src/lock.js';
const here = path.dirname(url.fileURLToPath(import.meta.url));
const G = path.join(here, '..', 'prototype', 'digital', 'game');
const pub = path.join(here, 'public'), gen = path.join(here, 'src', 'gen');
fs.mkdirSync(pub, {recursive: true}); fs.mkdirSync(gen, {recursive: true});
for (const f of ['engine.js', 'ai.js', 'rules.json', 'data.json', 'map.svg', 'posters.js', 'leaders.js', 'cover.jpg']) fs.copyFileSync(path.join(G, f), path.join(pub, f));
// 页面里打上服务器标记，联机按钮就改走房间服务器
const html = fs.readFileSync(path.join(G, 'index.html'), 'utf8').replace('<script src="posters.js"></script>', `<script>window.WH_SERVER = 1;${LOCK ? ' window.WH_LOCK = ' + JSON.stringify(LOCK) + ';' : ''}</script><script src="posters.js"></script>`);
if (!html.includes('WH_SERVER = 1')) throw new Error('index.html 里找不到插入点');
fs.writeFileSync(path.join(pub, 'index.html'), html);
const eng = fs.readFileSync(path.join(G, 'engine.js'), 'utf8');
fs.writeFileSync(path.join(gen, 'engine.mjs'), '// 自动生成：node build.mjs。不要手改。\nconst module = {exports: {}};\n' + eng + '\nexport default module.exports;\n');
fs.copyFileSync(path.join(G, 'rules.json'), path.join(gen, 'rules.json'));
console.log('build ok' + (LOCK ? '（只开放 ' + JSON.stringify(LOCK) + '）' : ''));
