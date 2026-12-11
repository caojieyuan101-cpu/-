// 增强版重做（支援算子）界面测试。用法：先在 digital/game 起服务 python3 -m http.server 8766，再 node sup_ui_test.js
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info = '') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
const fs = require('fs'); fs.mkdirSync('/tmp/w', {recursive: true});
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => { localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-ver', 'classic'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
  await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
  await page.selectOption('#aiSide', 'J'); await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph === 'J-res', null, {timeout: 20000});
  let s = await page.evaluate(() => { const g = window.__whGame.g; return {sup: g.sup(), tinfo: document.querySelector('#tinfo').textContent, pane: document.querySelector('#pane').textContent}; });
  ok('开始页的增强版＝支援算子', s.sup && s.tinfo.startsWith('增强版'), s.tinfo);
  ok('预备阶段有封锁和飞机转场', /封锁铁路/.test(s.pane) && /飞机转场/.test(s.pane), '');
  // 飞机转场：点飞机，再点合肥
  s = await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'AJ1'); const o = Object.keys(W.ui.opts); W.clickHex('3906'); return {o, loc: W.g.unit('AJ1').loc}; });
  ok('飞机转场到合肥', s.loc === '3906' && s.o.includes('3906'), JSON.stringify(s));
  await page.selectOption('#blkSel', '1');
  await page.screenshot({path: '/tmp/w/s1_res.png'});
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-move'), null, {timeout: 20000});
  s = await page.evaluate(() => { const g = window.__whGame.g; return {blk: g.st.blk, rail: g.st.rail_cap, used: g.units.filter(u => u.kind === 'AIR' && u.side === 'J' && u.used).length}; });
  ok('封锁用掉1架飞机，中方铁路运量−2', s.blk === 1 && s.rail === 4 && s.used >= 1, JSON.stringify(s));
  // 移动：波田登陆 3227，重炮、工兵跟过去（江上运输）
  s = await page.evaluate(() => { const W = window.__whGame, g = W.g;
    W.clickHex('3721', 'JHATA'); W.clickHex('3227');
    W.clickHex('3721', 'SART1'); const o = W.ui.opts; const can = !!o['3227']; W.clickHex('3227');
    return {can, art: g.unit('SART1').loc, hata: g.unit('JHATA').loc, pane: document.querySelector('#pane').textContent}; });
  ok('重炮像部队一样点了再点格移动', s.can && s.art === '3227' && s.hata === '3227', JSON.stringify({art: s.art, hata: s.hata}));
  ok('移动面板列出支援算子', /支援算子/.test(s.pane), '');
  await page.screenshot({path: '/tmp/w/s2_move.png'});
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-combat'), null, {timeout: 30000});
  s = await page.evaluate(() => { const W = window.__whGame, g = W.g; const t = ['3226', '3219', '3128'].find(h => g.occ(h, 'C').length && g.attackers('J', h).length); if (t) W.clickHex(t);
    return {t, pane: document.querySelector('#pane').textContent, guns: [...document.querySelectorAll('input[data-sup="guns"]')].map(e => e.dataset.id)}; });
  ok('进攻面板列出范围内的支援算子', s.t && s.guns.length > 0 && /支援算子/.test(s.pane), JSON.stringify({t: s.t, guns: s.guns}));
  await page.screenshot({path: '/tmp/w/s3_combat.png'});
  const before = await page.evaluate(() => (window.__whGame.g.st.combats || []).length);
  if (await page.$(`button[data-do="attack"]:not([disabled])`)) await page.click(`button[data-do="attack"]`);
  await page.waitForTimeout(800);
  s = await page.evaluate(() => { const g = window.__whGame.g, lc = g.st.lastCombat; return {n: (g.st.combats || []).length, ids: lc && lc.sup.ids0, used: lc && (lc.sup.ids0 || []).every(i => g.unit(i).used)}; });
  ok('掷骰后用过的支援算子翻面', s.n > before && s.used, JSON.stringify(s));
  // 一路打到第3回合
  for (let i = 0; i < 120; i++) {
    const st = await page.evaluate(() => { const W = window.__whGame, g = W.g; return {a: W.actor(), turn: g.st.turn, p: g.st.pending && g.st.pending.kind, fast: g.st.pending && g.st.pending.fast}; });
    if (st.turn >= 3) break;
    if (st.p && st.a) { if (st.p === 'advance') await page.click('button[data-do="advance"]'); else if (st.p === 'loss') await page.click('button[data-do="loss"]'); else if (st.p === 'hold') await page.click('button[data-do="hold"][data-arg="0"]'); }
    else if (st.a) await page.click('#btnEnd');
    await page.waitForTimeout(100);
  }
  s = await page.evaluate(() => window.__whGame.g.st.turn);
  ok('打到第3回合', s >= 3, String(s));
  // 中方：炮兵团在中方移动阶段能走
  const p2 = await browser.newPage({viewport: {width: 1400, height: 900}}); p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(URL); await p2.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p2.click('[data-go="scn"]'); await p2.click('.sc[data-scn=""]'); await p2.selectOption('#aiSide', 'C'); await p2.click('#btnAI');
  await p2.evaluate(() => { window.__whGame.ui.speed = 0; });
  for (let i = 0; i < 40; i++) {
    const st = await p2.evaluate(() => { const W = window.__whGame; return {a: W.actor(), ph: W.g.ph, p: W.g.st.pending && W.g.st.pending.kind}; });
    if (st.a === 'C' && st.ph === 'C-move') break;
    if (st.a === 'C' && st.p === 'hold') await p2.click('button[data-do="hold"][data-arg="0"]');
    else if (st.a === 'C' && st.p === 'loss') await p2.click('button[data-do="loss"]');
    else if (st.a === 'C' && !st.p) await p2.click('#btnEnd');
    await p2.waitForTimeout(300);
  }
  s = await p2.evaluate(() => { const W = window.__whGame, g = W.g, c = g.units.find(u => u.side === 'C' && u.kind === 'ART' && /^\d{4}$/.test(u.loc));
    W.clickHex(c.loc, c.id); const o = Object.keys(W.ui.opts); return {id: c.id, n: o.length, pane: document.querySelector('#pane').textContent}; });
  ok('中方移动阶段炮兵团能走', s.n > 0 && /炮兵团/.test(s.pane), JSON.stringify({id: s.id, n: s.n}));
  await p2.screenshot({path: '/tmp/w/s4_cmove.png'});
  ok('没有脚本错误', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join('  '));
  const np = results.filter(r => r[0] === 'PASS').length; console.log(`${np}/${results.length} 通过`); process.exit(np === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
