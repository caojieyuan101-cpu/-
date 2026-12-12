// 战争迷雾界面测试：AI模式执中方（标准档）、同一台电脑交接页。先在 digital/game 起服务 python3 -m http.server 8766
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const OUT = __dirname + '/out/'; require('fs').mkdirSync(OUT, {recursive: true});
const results = []; const ok = (name, cond, info='') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
const toSetup = async p => { await p.click('[data-go="scn"]'); await p.click('.sc[data-scn=""]'); };
// 地图上画出来的敌军算子是否都在视野规则内
const audit = side => { const W = window.__whGame, g = W.g, WH = window.WH; g.index();
  const mine = g.st.units.filter(u => u.side === side && u.kind === 'unit' && WH.isHex(u.loc)).map(u => u.loc);
  const drawn = [...document.querySelectorAll('#lPcs .pc,#lFan .pc')].map(e => e.dataset.id);
  let full = 0, back = 0, bad = [];
  for (const id of drawn) { if (id.startsWith('fog:')) { back++; const h = id.slice(-4); if (!mine.some(m => WH.dist(m, h) <= WH.FOG_RANGE[side])) bad.push('背面 ' + h); continue; }
    const u = g.unit(id); if (!u || u.side === side) continue; full++;
    if (!mine.some(m => WH.dist(m, u.loc) <= 1)) bad.push(id + '@' + u.loc); }
  const real = g.st.units.filter(u => u.side !== side && WH.isHex(u.loc)).length;
  return {full, back, real, bad, ghosts: document.querySelectorAll('#lOver .ghost').length}; };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); }); await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await toSetup(page);
  ok('默认迷雾=关（第四期起，联机建房时自己选）', await page.evaluate(() => document.querySelector('[data-fog="off"]').classList.contains('on')));
  await page.click('[data-fog="std"]');
  await page.screenshot({path: OUT + 'fog-0-setup.png'});
  // ---- AI模式，执中方 ----
  await page.selectOption('#aiSide', 'C'); await page.click('#btnAI');
  await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  ok('对局带迷雾', await page.evaluate(() => window.__whGame.g.st.fog === 'std'));
  let turnsSeen = 0;
  for (let t = 0; t < 40 && turnsSeen < 6; t++) {
    await page.waitForFunction(() => window.__whGame.actor() === 'C' || window.__whGame.g.st.result, null, {timeout: 60000});
    const a = await page.evaluate(audit, 'C');
    if (a.bad.length) { ok('执中方：画出的日军都在视野内', false, JSON.stringify(a)); break; }
    const tn = await page.evaluate(() => window.__whGame.g.st.turn);
    if (tn > turnsSeen) { turnsSeen = tn; ok(`第${tn}回合：日军正面${a.full}、背面${a.back}、实际${a.real}、淡影${a.ghosts}`, a.full + a.back <= a.real); }
    if (tn === 4) { await page.evaluate(() => { const W = window.__whGame; W.fit(); W.render(); }); await page.screenshot({path: OUT + 'fog-1-ai-china.png'}); }
    const pend = await page.evaluate(async () => { const W = window.__whGame, g = W.g, p = g.st.pending; if (!p || p.side !== 'C') return false;
      if (p.kind === 'hold') g.doHold('C', false); else if (p.kind === 'loss') g.doLoss('C', p.ids[0]); else if (p.kind === 'react') g.doReact('C', null); else if (p.kind === 'advance') g.doAdvance('C', []);
      await W.drive(); return true; });
    if (!pend) { if (await page.isEnabled('#btnEnd')) await page.click('#btnEnd'); else await page.waitForTimeout(300); }
    await page.waitForTimeout(150);
  }
  // 日志里没有日方的运输/入场
  const leak = await page.evaluate(() => [...document.querySelectorAll('#pane .le.J')].map(e => e.textContent).filter(t => /运输|入场|进入/.test(t)).length);
  ok('战报不泄露日方运输', leak === 0, String(leak));
  // ---- 同一台电脑 ----
  await page.evaluate(() => { localStorage.setItem('wh-fog', 'std'); }); await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await toSetup(page); await page.click('#btnHot'); await page.evaluate(() => { window.__whGame.ui.speed = 0; });
  ok('同机：开局视角日方', await page.evaluate(() => window.__whGame.fogSide() === 'J'));
  await page.evaluate(() => window.__whGame.g.ph).then(ph => ok('同机开局阶段', true, ph));
  // 一直结束阶段，直到交接页出现
  let cur = false;
  for (let i = 0; i < 12 && !cur; i++) { if (await page.isEnabled('#btnEnd')) await page.click('#btnEnd'); await page.waitForTimeout(200); cur = await page.isVisible('#fogCur'); }
  ok('换到中方时出现交接页', cur, await page.evaluate(() => window.__whGame.g.ph));
  await page.screenshot({path: OUT + 'fog-2-handoff.png'});
  await page.click('#fogGo');
  ok('点开后视角换成中方', await page.evaluate(() => window.__whGame.fogSide() === 'C' && document.querySelector('#fogCur').hidden));
  const a2 = await page.evaluate(audit, 'C'); ok('同机中方视角不越界', !a2.bad.length, JSON.stringify(a2));
  ok('没有脚本错误', !errors.length, errors.slice(0, 3).join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join('  '));
  console.log(`${results.filter(r => r[0] === 'PASS').length}/${results.length} 通过`);
})();
