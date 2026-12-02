// 把游戏打包成一个可以直接用浏览器打开的单文件 HTML（单机体验版，对手是电脑）
// 用法：node tools/build-standalone.js  → 输出 dist/qingshi-duel-mobile.html
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const safe = (js) => js.replace(/<\/script/gi, '<\\/script');

const modules = { './cards': 'game/cards.js', './engine': 'game/engine.js', './bot': 'game/bot.js' };
const defs = Object.entries(modules)
  .map(([name, file]) => `${JSON.stringify(name)}: function (module, exports, require) {\n${read(file)}\n}`)
  .join(',\n');

const bundle = `(function () {
  const cache = {};
  const defs = {
${defs}
  };
  function req(name) {
    const key = './' + name.replace(/^\\.\\//, '').replace(/\\.js$/, '');
    if (cache[key]) return cache[key].exports;
    const module = { exports: {} };
    cache[key] = module;
    defs[key](module, module.exports, req);
    return module.exports;
  }
  window.QSGame = { C: req('./cards'), E: req('./engine'), B: req('./bot') };
})();`;

let html = read('public/index.html');
const fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700;900&display=swap" rel="stylesheet">';
html = html.replace('<title>青史对决</title>', '<title>青史对决 · 手机体验版</title>');
html = html.replace('<link rel="stylesheet" href="/style.css">', `${fonts}\n<style>\n${read('public/style.css')}\n</style>`);
html = html.replace('<script src="/client.js"></script>',
  `<script>\n${safe(bundle)}\n</script>\n<script>\n${safe(read('public/local-server.js'))}\n</script>\n<script>\n${safe(read('public/client.js'))}\n</script>`);
if (html.includes('/style.css') || html.includes('/client.js')) throw new Error('打包失败：还有没替换的引用');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'qingshi-duel-mobile.html');
fs.writeFileSync(out, html);
console.log(`已生成 ${path.relative(root, out)}（${(html.length / 1024).toFixed(0)} KB）`);
