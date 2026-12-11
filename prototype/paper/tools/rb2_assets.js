// 规则书第2版插图素材：算子 SVG、卡牌版界面截图、木刻海报 PNG。
// 需先在 digital/game 里开 http.server 8766；海报字体放在 FONTS 目录（Google Fonts 下载，不入库）。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'build', 'rulebook'); fs.mkdirSync(path.join(OUT, 'img'), {recursive: true});
const FONTS = process.env.RB_FONTS || '/tmp/rbfonts';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 2}); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html');
  await p.evaluate(() => { localStorage.setItem('wh-ver', 'cards'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
  await p.reload(); await p.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p.evaluate(() => { document.querySelector('#verSel').value = 'cards'; startLocal('ai', {side: 'J', style: 'normal'}); window.__whGame.ui.speed = 0; });
  await p.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  const out = await p.evaluate(() => {
    const g = window.__whGame.g, U = id => { const u = g.unit(id); if (!u) throw new Error('missing ' + id); return JSON.parse(JSON.stringify(u)); };
    const defs = document.querySelector('#map defs') ? document.querySelector('#map defs').innerHTML : document.querySelector('svg defs').innerHTML;
    const mk = u => counterSVG(u, 0, 0, false);
    const whole = u => { if (u.name0) { u.name = u.name0; u.size = 'XX'; u.max = 4; u.steps = 4; } return u; };
    const j6r = whole(U('J6')); j6r.steps = 3; j6r.temp = 1;
    const c13 = U('C13'); c13.active = true; const c72 = U('C72'); c72.steps = 1;
    const hata = U('JHATA'); hata.temp = 0;
    const b1 = whole(U('J6')); b1.name = '第6师团·一旅'; b1.size = 'X'; b1.steps = 2; b1.max = 2; b1.temp = 0;
    const b2 = whole(U('J6')); b2.name = '第6师团·二旅'; b2.size = 'X'; b2.steps = 2; b2.max = 2; b2.temp = 0;
    const d1 = U('C13'); d1.steps = 2; d1.max = 2; d1.active = true; const d2 = U('C13'); d2.name = '第13军·分师'; d2.size = 'XX'; d2.steps = 1; d2.max = 1; d2.active = true;
    const r = {defs, j6r: mk(j6r), c13: mk(c13), c72: mk(c72), hata: mk(hata), b1: mk(b1), b2: mk(b2), d1: mk(d1), d2: mk(d2),
      sart: mk(U('SART1')), seng: mk(U('SENG1')), stnk: mk(U('STNK1'))};
    for (const q of ['C20', 'C44', 'C48', 'C12', 'C98', 'C54', 'C52', 'C2']) r[q] = mk(U(q));
    return r;
  });
  fs.writeFileSync(path.join(OUT, 'counters.json'), JSON.stringify(out));
  // 卡牌版界面：日方移动阶段，选中第6师团
  await p.evaluate(() => { const g = window.__whGame.g; if (g.ph !== 'J-move') {} });
  await p.click('#btnEnd').catch(() => {});
  await p.waitForFunction(() => window.__whGame.g.ph.startsWith('J-move') && window.__whGame.actor() === 'J', null, {timeout: 30000});
  await p.waitForTimeout(3500);
  await p.evaluate(() => { const W = window.__whGame; W.clickHex(null); const id = W.g.units.find(u => u.side === 'J' && u.loc === '3721' && u.kind === 'unit').id; W.clickHex('3721', id); document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'img', 'ui_cards.png')});
  // 海报
  const P = fs.readFileSync(path.join(__dirname, '..', '..', 'digital', 'game', 'posters.js'), 'utf8');
  const fcss = fs.readFileSync(path.join(FONTS, 'posterfonts.css'), 'utf8') +
    `@font-face{font-family:'Noto Serif SC';font-weight:600;src:url(f5.ttf)}@font-face{font-family:'Noto Serif SC';font-weight:900;src:url(f6.ttf)}@font-face{font-family:'Noto Serif SC';font-weight:400;src:url(f4.ttf)}`;
  fs.writeFileSync(path.join(FONTS, 'poster.html'), `<!doctype html><meta charset="utf-8"><style>${fcss}body{margin:0}</style><body><div id="pp"></div><script>${P}</script>`);
  const q = await b.newPage({viewport: {width: 600, height: 860}, deviceScaleFactor: 2});
  await q.goto('file://' + path.join(FONTS, 'poster.html'));
  const names = await q.evaluate(() => WHP.order.map(x => x[0]));
  for (const n of names) {
    await q.evaluate(n => { document.getElementById('pp').innerHTML = WHP.html[n]; }, n);
    await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(300);
    await q.screenshot({path: path.join(OUT, 'img', 'poster_' + n + '.png'), clip: {x: 0, y: 0, width: 600, height: 860}});
  }
  console.log(names.join(','), errs.join('\n') || 'no errors'); await b.close();
})();
