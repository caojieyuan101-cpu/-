// 拆分与合并测试。用法：先在 digital/game 起服务 python3 -m http.server 8766
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info='') => results.push([cond ? 'PASS' : 'FAIL', name, info]);
const toSetup = async p => { await p.click('[data-go="scn"]'); await p.click('.sc[data-scn=""]'); };
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({viewport:{width:1400,height:900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await toSetup(page); await page.selectOption('#aiSide', 'J'); await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-move'), null, {timeout: 20000});
  let s = await page.evaluate(() => { const g = window.__whGame.g; const a = g.unit('J6'), b = g.unit('J6-b'); return b && {a: [a.name, a.steps, a.max, a.size, a.loc], b: [b.name, b.steps, b.max, b.size, b.loc]}; });
  ok('第6师团开局就是两个旅团，各2步', s && s.a[1] === 2 && s.b[1] === 2 && s.a[3] === 'X' && s.b[4] === '3721', JSON.stringify(s));
  await page.evaluate(() => { const W = window.__whGame; W.clickHex(null); W.clickHex('3721', 'J6'); });
  ok('日方没有拆分和并回按钮', !(await page.isVisible('[data-do="split"]')) && !(await page.isVisible('[data-do="merge"]')));
  s = await page.evaluate(() => { const W = window.__whGame, g = W.g; W.clickHex(null); W.clickHex('3721', 'J6-b'); const o = Object.keys(W.ui.opts); const h = o.find(x => x === '3620') || o[0]; W.clickHex(h); return {loc: g.unit('J6-b').loc, j6: g.unit('J6').loc}; });
  ok('二旅可以单独移动', s.loc !== '3721' && s.j6 === '3721', JSON.stringify(s));
  s = await page.evaluate(() => { const g = new WH.Game(JSON.parse(JSON.stringify(window.__whGame.g.st))); g.index(); const r = g.unit('J6-b'); const j0 = g.st.jDead; g.lose(r, r.steps, true, '测试'); const d1 = g.st.jDead; const p = g.unit('J6'); g.lose(p, p.steps, true, '测试'); return {loc: r.loc, d0: j0, d1, d2: g.st.jDead}; });
  ok('一个旅团被消灭不算师团被消灭，两个都没了才算', s.loc === 'DEAD' && s.d1 === s.d0 && s.d2 === s.d0 + 1, JSON.stringify(s));
  ok('撤销可以取消移动', !(await page.isDisabled('#btnUndo')));
  // 中方：同一台电脑模式里抽师
  await page.evaluate(() => { localStorage.clear(); });
  await page.click('#btnMenu'); await toSetup(page); await page.click('#btnHot');
  await page.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  for (let i = 0; i < 30; i++) { const ph = await page.evaluate(() => window.__whGame.g.ph); if (ph.startsWith('C-move')) break; await page.evaluate(() => { const W = window.__whGame; if (W.g.st.pending) { const p = W.g.st.pending; if (p.kind === 'hold') W.g.doHold(p.side, false); else W.g.doAdvance(p.side, []); } else W.g.doEnd(W.g.owner()); }); await page.evaluate(() => window.__whGame.drive()); }
  s = await page.evaluate(() => { const W = window.__whGame, g = W.g; const u = g.units.find(x => x.side === 'C' && x.active && x.size === 'XXX' && x.steps >= 2 && WH.isHex(x.loc) && g.splitOptions(x).length);
    if (!u) return {ph: g.ph}; const n0 = u.steps; const e = g.doSplit('C', u.id, 'div'); const c = g.unit(u.id + '-d'); return {ph: g.ph, e, n0, n1: u.steps, c: c && [c.name, c.steps, c.size]}; });
  ok('中方军抽出1个师', s.c && s.c[1] === 1 && s.n1 === s.n0 - 1 && s.c[2] === 'XX', JSON.stringify(s));
  ok('没有脚本错误', errors.length === 0, errors.join(' | '));
  for (const r of results) console.log(r.join('  '));
  console.log(`${results.filter(r => r[0] === 'PASS').length}/${results.length} 通过`);
  await browser.close();
})();
