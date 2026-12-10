// 规则书底图：digital/game/map.svg → build/rulebook/map.jpg（约 4.4 像素/单位）
const {chromium} = require('playwright'), path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', '..', 'digital', 'game'), OUT = path.join(__dirname, '..', 'build', 'rulebook');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 2556, height: 3476}});
  const svg = fs.readFileSync(path.join(G, 'map.svg'), 'utf8').replace(/width='[^']*mm' height='[^']*mm'/, "width='2556' height='3476'");
  await p.setContent(`<body style="margin:0">${svg}</body>`); await p.waitForTimeout(800);
  await p.screenshot({path: path.join(OUT, 'map.jpg'), type: 'jpeg', quality: 86}); await b.close();
})();
