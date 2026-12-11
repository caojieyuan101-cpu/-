// 中方三调令与将领界面测试。用法：先在 digital/game 起服务 python3 -m http.server 8766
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
  await page.selectOption('#aiSide', 'C'); await page.evaluate(() => { window.__whOpts = {enh: true, ord: true, lead: true}; });   // 旧增强规则（12-11 前）已不在开始页，只给旧存档用
  await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  await page.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.ph === 'C-act', null, {timeout: 20000});
  let s = await page.evaluate(() => { const g = window.__whGame.g; return {ord: g.ord(), lead: g.lead(), hq: g.units.filter(u => u.kind === 'HQ').map(u => u.lid + '@' + u.loc).join(' '),
    pcs: document.querySelectorAll('#lPcs [data-id^="L_"]').length, defs: document.querySelectorAll('#map defs image[id^="pt_"]').length, tab: !document.querySelector('#tabLead').hidden}; });
  ok('经典版默认开调令和将领规则', s.ord && s.lead, s.hq);
  ok('司令部算子画在地图上、头像进了 defs', s.pcs >= 4 && s.defs >= 11, `${s.pcs}个 / ${s.defs}张`);
  ok('有将领页签', s.tab);
  let txt = await page.textContent('#pane');
  ok('调令面板有破坏、预备队、李宗仁', /破坏/.test(txt) && /预备队/.test(txt) && /判断敌情/.test(txt), '');
  // 破坏
  const o0 = await page.evaluate(() => window.__whGame.g.st.orders);
  await page.click('button[data-do="pickm"][data-arg="demo"]');
  s = await page.evaluate(() => { const W = window.__whGame, t = W.g.demoTargets(); const h = t.sort()[0]; W.clickHex(h); return {h, demo: W.g.st.demo, orders: W.g.st.orders}; });
  ok('破坏一处公路，扣1张调令', s.demo && s.demo[s.h] && s.orders === o0 - 1, JSON.stringify(s));
  // 预备队：选一支已激活的部队
  s = await page.evaluate(() => { const W = window.__whGame, u = W.g.resvOptions()[0]; W.clickHex(null); W.clickHex(u.loc, u.id); return u && u.id; });
  await page.click('button[data-do="resv"]');
  s = await page.evaluate(() => window.__whGame.g.st.resv);
  ok('指定预备队', !!s, s);
  // 李品仙攻势区
  s = await page.evaluate(() => { const W = window.__whGame, u = W.g.offOptions().find(x => x.id !== W.g.st.resv) || W.g.offOptions()[0]; if (!u) return null; W.clickHex(null); W.clickHex(u.loc, u.id); return u.id; });
  if (s) { await page.click('button[data-do="skill"][data-arg="lipinxian"]'); }
  s = await page.evaluate(() => window.__whGame.g.st.offU);
  ok('李品仙指定攻势部队', !!s, s);
  await page.screenshot({path: '/tmp/w/l1_act.png'});
  // 选中司令部看半径
  await page.evaluate(() => { const W = window.__whGame, s = W.g.hq('xueyue'); W.clickHex(null); W.clickHex(s.loc, s.id); });
  s = await page.evaluate(() => ({sel: window.__whGame.ui.selSup, card: /合围/.test(document.querySelector('#pane').textContent)}));
  ok('选中薛岳司令部显示技能卡', s.sel === 'L_xueyue' && s.card, JSON.stringify(s));
  await page.screenshot({path: '/tmp/w/l2_hq.png'});
  // 将领页
  await page.click('#tabLead');
  s = await page.evaluate(() => ({n: document.querySelectorAll('#pane .ldr').length, img: document.querySelectorAll('#pane .ldr img').length}));
  ok('将领页列出11位将领和头像', s.n === 11 && s.img === 11, JSON.stringify(s));
  await page.screenshot({path: '/tmp/w/l3_leaders.png'});
  await page.click('.tabs button[data-tab="act"]');
  await page.click('#btnEnd');
  // 一路打到第3回合；遇到反应阶段的先发制人、反击令就截图
  let shotR = false, shotC = false, cto = false;
  for (let i = 0; i < 80; i++) {
    const st = await page.evaluate(() => { const W = window.__whGame, g = W.g; return {a: W.actor(), turn: g.st.turn, ph: g.ph, p: g.st.pending && g.st.pending.kind, fast: g.st.pending && g.st.pending.fast, rx: g.rxTargets().size, o: g.st.orders}; });
    if (st.turn >= 4) break;
    if (st.p && st.a) { if (st.p === 'advance') await page.click('button[data-do="advance"]'); else if (st.p === 'loss') await page.click('button[data-do="loss"]'); else if (st.p === 'hold') await page.click(st.fast ? 'button[data-do="hold"][data-arg="fast"]' : 'button[data-do="hold"][data-arg="0"]'); }
    else if (st.a === 'C' && st.ph === 'C-react' && st.rx && !shotR) { shotR = true; await page.screenshot({path: '/tmp/w/l4_rx.png'}); await page.click('#btnEnd'); }
    else if (st.a === 'C' && st.ph === 'C-combat' && !shotC && st.o > 0) {
      const t = await page.evaluate(() => { const W = window.__whGame, g = W.g; for (const u of g.units) if (u.side === 'J' && u.kind === 'unit' && /^\d{4}$/.test(u.loc) && g.attackers('C', u.loc).length) { W.clickHex(u.loc); return u.loc; } return null; });
      shotC = true; if (t) { await page.waitForTimeout(300); cto = await page.evaluate(() => !!document.querySelector('input[data-sup="cto"]')); await page.screenshot({path: '/tmp/w/l5_cto.png'}); }
      await page.click('#btnEnd');
    }
    else if (st.a) await page.click('#btnEnd');
    await page.waitForTimeout(120);
  }
  ok('中方战斗面板有反击令', shotC && cto, String(cto));
  s = await page.evaluate(() => ({turn: window.__whGame.g.st.turn, stats: window.__whGame.g.st.stats}));
  ok('打到第4回合', s.turn >= 4, JSON.stringify(Object.fromEntries(Object.entries(s.stats).filter(([k]) => /将领|破坏|预备|反击|司令部/.test(k)))));
  ok('没有脚本错误', !errors.length, errors.slice(0, 3).join(' | '));
  for (const r of results) console.log(r.join('  '));
  console.log(`${results.filter(r => r[0] === 'PASS').length}/${results.length} 通过`);
  await browser.close();
})();
