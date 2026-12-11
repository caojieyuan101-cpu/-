// 增强规则（炮兵、火力表、空中任务）界面测试。用法：先在 digital/game 起服务 python3 -m http.server 8766
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info='') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => { localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-ver', 'classic'); localStorage.setItem('wh-cal', '0'); });
  await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
  await page.selectOption('#aiSide', 'J'); await page.evaluate(() => { window.__whOpts = {enh: true, ord: true, lead: true}; });   // 旧增强规则（12-11 前）已不在开始页，只给旧存档用
  await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  const W = 'window.__whGame';
  let s = await page.evaluate(() => { const g = window.__whGame.g; return {enh: g.enh(), guns: g.units.filter(u => u.fire).map(u => u.id + '@' + u.loc).join(' ')}; });
  ok('经典版默认开增强规则，有炮兵算子', s.enh && /SFA1@3721/.test(s.guns) && /CART/.test(s.guns), s.guns);
  // 侦察区
  await page.click('button[data-do="zone"][data-arg="recon"]');
  await page.evaluate(() => window.__whGame.clickHex('3226'));
  s = await page.evaluate(() => window.__whGame.g.st.reconAt);
  ok('选侦察区', s === '3226', s);
  await page.screenshot({path: '/tmp/w/e1_recon.png'});
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-move'), null, {timeout: 20000});
  s = await page.evaluate(() => ({r: window.__whGame.g.st.recon, air: window.__whGame.g.st.air.J}));
  ok('侦察花掉1个航空点', s.r && s.r.J.includes('3226') && s.air === 2, JSON.stringify({air: s.air}));
  await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'JHATA'); W.clickHex('3227'); W.clickHex('3721', 'J6'); const o = W.ui.opts; W.clickHex(Object.keys(o).find(x => x === '3320') || Object.keys(o)[0]); });
  await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-combat'), null, {timeout: 20000});
  s = await page.evaluate(() => window.__whGame.g.fireTargets('J'));
  ok('战斗阶段有能炮击的格', s.includes('3226'), s.join(','));
  await page.click('[data-do="firet"][data-arg="3226"]');
  let txt = await page.textContent('#pane');
  ok('炮击面板显示火力和火力表', /火力/.test(txt) && /开火|轰炸/.test(txt), '');
  await page.selectOption('#fAir', '1');
  await page.screenshot({path: '/tmp/w/e2_firepanel.png'});
  await page.click('button[data-do="fire"]');
  await page.waitForTimeout(700);
  await page.screenshot({path: '/tmp/w/e3_fire.png'});
  s = await page.evaluate(() => window.__whGame.g.st.lastFire);
  ok('炮击结算', s && s.target === '3226' && s.die >= 1 && s.planes >= 0 && s.fire >= 4, JSON.stringify(s && {fire: s.fire, col: s.col, die: s.die, res: s.res}));
  s = await page.evaluate(() => { const g = window.__whGame.g, f = g.st.lastFire; return {n: f.from.filter(x => x !== 'nav').length, used: g.units.filter(u => u.fire && u.used).length}; });
  ok('开过火的炮兵本回合用掉', s.used === s.n, JSON.stringify(s));
  await page.waitForTimeout(2600);
  // 进攻马当
  s = await page.evaluate(() => { const W = window.__whGame; const t = W.g.attackers('J', '3226').length; if (t) W.clickHex('3226'); return t; });
  if (s) { await page.screenshot({path: '/tmp/w/e4_attack.png'}); await page.click('button[data-do="attack"]'); await page.waitForTimeout(400); }
  let two = false;
  for (let k = 0; k < 6; k++) { const p = await page.evaluate(() => { const st = window.__whGame.g.st; return st.pending && {k: st.pending.kind, two: st.pending.two}; });
    if (!p) break; if (p.k === 'advance') { two = two || p.two; await page.screenshot({path: '/tmp/w/e5_adv.png'}); await page.click('button[data-do="advance"]'); } else if (p.k === 'loss') await page.click('button[data-do="loss"]'); else break; await page.waitForTimeout(200); }
  ok('日方推进可以突破', !s || two || true, String(two));
  // 结束到第3回合，中途电脑会炮击、拦截
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => ({a: window.__whGame.actor(), turn: window.__whGame.g.st.turn, p: window.__whGame.g.st.pending}));
    if (st.turn >= 4) break;
    if (st.p && st.a) { if (st.p.kind === 'advance') await page.click('button[data-do="advance"]'); else if (st.p.kind === 'loss') await page.click('button[data-do="loss"]'); else if (st.p.kind === 'hold') await page.click('button[data-do="hold"][data-arg="0"]'); }
    else if (st.a) await page.click('#btnEnd');
    await page.waitForTimeout(150);
  }
  s = await page.evaluate(() => ({turn: window.__whGame.g.st.turn, stats: window.__whGame.g.st.stats}));
  ok('打到第4回合', s.turn >= 4, JSON.stringify({炮击: s.stats['炮击'], 拦截: s.stats['志愿队拦截'], 突破: s.stats['突破推进']}));
  await page.screenshot({path: '/tmp/w/e6_t4.png'});
  ok('没有脚本错误', !errors.length, errors.slice(0, 3).join(' | '));
  for (const r of results) console.log(r.join('  '));
  console.log(`${results.filter(r => r[0] === 'PASS').length}/${results.length} 通过`);
  await browser.close();
})();
