// 对战页自动测试：AI模式（执日方、执中方）、同一台电脑模式。用法：先在 digital/game 起服务 python3 -m http.server 8766
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info='') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
const toSetup = async p => { await p.click('[data-go="scn"]'); await p.click('.sc[data-scn=""]'); };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => localStorage.setItem('wh-fog', 'off')); await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());   // 迷雾另有 fog_ui_test
  ok('开始页显示', await page.isVisible('#lobby'));
  // ---- AI模式，执日方 ----
  await toSetup(page); await page.selectOption('#aiSide', 'J'); await page.selectOption('#aiStyle', 'normal');
  await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  let s = await page.evaluate(() => ({ph: window.__whGame.g.ph, turn: window.__whGame.g.st.turn}));
  ok('执日方：第1回合停在日方预备阶段', s.ph === 'J-res' && s.turn === 1, JSON.stringify(s));
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-move'), null, {timeout: 20000});
  ok('电脑走完调令后轮到日方移动', true);
  // 点波田支队，看可去的格，江上运输到马当旁边
  const info = await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'JHATA'); const o = W.ui.opts; return {sel: W.ui.sel, n: Object.keys(o).length, river: Object.entries(o).filter(([h,v]) => v.how === 'river').map(([h]) => h)}; });
  ok('点部队后显示可去的格', info.sel === 'JHATA' && info.n > 5, JSON.stringify({n: info.n}));
  ok('有江上运输选项', info.river.includes('3227'), info.river.slice(0,5).join(','));
  await page.evaluate(() => window.__whGame.clickHex('3227'));
  await page.waitForTimeout(100);
  s = await page.evaluate(() => window.__whGame.g.unit('JHATA').loc);
  ok('江上运输登陆3227', s === '3227', s);
  ok('撤销按钮可用', !(await page.isDisabled('#btnUndo')));
  await page.click('#btnUndo');
  s = await page.evaluate(() => window.__whGame.g.unit('JHATA').loc);
  ok('撤销后回到安庆', s === '3721', s);
  await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'JHATA'); W.clickHex('3227'); });
  // 第6师团向潜山方向
  const j6 = await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'J6'); const o = W.ui.opts; const h = Object.keys(o).find(x => x === '3320') || Object.keys(o)[0]; W.clickHex(h); return W.g.unit('J6').loc; });
  ok('第6师团移动', j6 !== '3721', j6);
  // 截图
  await page.screenshot({path: '/tmp/w/g_move.png'});
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  s = await page.evaluate(() => window.__whGame.g.ph);
  ok('中方反应后轮到日方战斗', s.startsWith('J-combat'), s);
  // 打马当
  const cb = await page.evaluate(() => { const W = window.__whGame; const t = W.g.attackers('J', '3226').length; if (t) W.clickHex('3226'); return {t, target: W.ui.target}; });
  ok('马当可以作为进攻目标', cb.t > 0 && cb.target === '3226', JSON.stringify(cb));
  await page.screenshot({path: '/tmp/w/g_combat.png'});
  const txt = await page.textContent('#pane');
  ok('战斗面板显示比例和结果表', /掷出/.test(txt) && /守/.test(txt));
  await page.click('button[data-do="attack"]');
  await page.waitForTimeout(300);
  // 可能要决定推进
  for (let k = 0; k < 3; k++) { const p = await page.evaluate(() => window.__whGame.g.st.pending && window.__whGame.g.st.pending.kind); if (p === 'advance') await page.click('button[data-do="advance"]'); else if (p === 'loss') await page.click('button[data-do="loss"]'); else if (p === 'react') await page.click('button[data-do="react"][data-arg=""]'); else break; await page.waitForTimeout(200); }
  const lc = await page.evaluate(() => window.__whGame.g.st.lastCombat);
  ok('掷骰出结果', lc && lc.target === '3226' && lc.die >= 1, lc && lc.res);
  // 连续结束阶段，打到第4回合
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => ({a: window.__whGame.actor(), turn: window.__whGame.g.st.turn, p: window.__whGame.g.st.pending}));
    if (st.turn >= 4) break;
    if (st.p) { await page.click(st.p.kind === 'react' ? 'button[data-do="react"][data-arg=""]' : st.p.kind === 'loss' ? 'button[data-do="loss"]' : st.p.kind === 'hold' ? 'button[data-do="hold"][data-arg="0"]' : 'button[data-do="advance"]'); }
    else if (st.a) await page.click('#btnEnd', {timeout: 5000}).catch(() => {});
    await page.waitForFunction(() => !window.__whGame.ui.driving, null, {timeout: 20000});
    await page.waitForTimeout(50);
  }
  s = await page.evaluate(() => window.__whGame.g.st.turn);
  ok('执日方连打到第4回合', s >= 4, 'turn ' + s);
  ok('本机存档', await page.evaluate(() => !!localStorage.getItem('wh-play-ai')));
  // 刷新后继续
  await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.waitForSelector('[data-resume="ai"]', {timeout: 15000});
  await page.click('[data-resume="ai"]');
  await page.waitForTimeout(500);
  s = await page.evaluate(() => window.__whGame.g.st.turn);
  ok('刷新后继续存档', s >= 4, 'turn ' + s);

  // ---- AI模式，执中方，一直结束阶段打完整局 ----
  await page.click('#btnMenu'); await toSetup(page);
  await page.selectOption('#aiSide', 'C'); await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'C' || window.__whGame.g.st.result, null, {timeout: 30000});
  s = await page.evaluate(() => window.__whGame.g.ph);
  ok('执中方：先停在中方调令阶段', s === 'C-act', s);
  const act = await page.evaluate(() => { const b = document.querySelector('button[data-do="activate"]'); if (!b) return null; b.click(); return true; });
  await page.waitForTimeout(200);
  s = await page.evaluate(() => window.__whGame.g.st.orders);
  ok('用调令激活', act && s === 1, 'orders ' + s);
  const t0 = Date.now();
  for (let i = 0; i < 400; i++) {
    const st = await page.evaluate(() => ({a: window.__whGame.actor(), r: window.__whGame.g.st.result, p: window.__whGame.g.st.pending}));
    if (st.r) break;
    if (st.p) await page.click(st.p.kind === 'react' ? 'button[data-do="react"][data-arg=""]' : st.p.kind === 'loss' ? 'button[data-do="loss"]' : st.p.kind === 'hold' ? 'button[data-do="hold"][data-arg="1"]' : 'button[data-do="advance"]').catch(() => {});
    else if (st.a) await page.click('#btnEnd').catch(() => {});
    await page.waitForFunction(() => !window.__whGame.ui.driving, null, {timeout: 30000});
  }
  const r = await page.evaluate(() => window.__whGame.g.st.result);
  ok('执中方打完整局（中方什么都不做）', !!r, JSON.stringify(r) + ' ' + Math.round((Date.now()-t0)/1000) + 's');
  ok('结局窗口', await page.isVisible('#endbox'));
  await page.screenshot({path: '/tmp/w/g_end.png'});
  await page.click('#endX');

  // ---- 同一台电脑 ----
  await page.click('#btnMenu'); await toSetup(page); await page.click('#btnHot');
  await page.waitForFunction(() => window.__whGame.actor() === 'J');
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'C');
  s = await page.evaluate(() => window.__whGame.g.ph);
  ok('同一台电脑：日方结束后轮到中方', s === 'C-act', s);

  // 手机尺寸
  await page.setViewportSize({width: 390, height: 844}); await page.waitForTimeout(300);
  await page.screenshot({path: '/tmp/w/g_mobile.png'});
  const ov = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok('手机宽度不横向溢出', ov);
  ok('没有脚本错误', errors.length === 0, errors.slice(0,3).join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join('  '));
  console.log(results.filter(r => r[0] === 'PASS').length + '/' + results.length + ' 通过');
  process.exit(results.some(r => r[0] === 'FAIL') ? 1 : 0);
})();
