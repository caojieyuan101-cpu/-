// 开始页三个版本：经典版（原版规则）/ 增强版 / 卡牌版。用法：先在 digital/game 起服务 python3 -m http.server 8766
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info='') => results.push([cond ? 'PASS' : 'FAIL', name, info]);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => { localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); localStorage.removeItem('wh-ver'); });
  await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  const toTitle = () => page.evaluate(() => document.querySelectorAll('#lobby .scr').forEach(e => e.hidden = e.dataset.scr !== 'title'));
  const start = async ver => {
    await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
    await page.click(`[data-ver="${ver}"]`); await page.selectOption('#aiSide', 'C'); await page.click('#btnAI');
    await page.evaluate(() => { window.__whGame.ui.speed = 0; });
    await page.waitForFunction(() => window.__whGame.actor() === 'C', null, {timeout: 30000});
    return page.evaluate(() => { const st = window.__whGame.g.st; return {ver: st.ver, enh: !!st.opts.enh, ord: !!st.opts.ord, lead: !!st.opts.lead,
      hq: st.units.filter(u => u.kind === 'HQ').length, sup: !!st.opts.sup, air: st.units.filter(u => u.kind === 'AIR').length, fg: st.units.filter(u => u.kind === 'FG').length, guns: st.units.filter(u => /art|gun/i.test(u.kind || '')).length, tinfo: document.querySelector('#tinfo').textContent}; });
  };
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
  const btns = await page.$$eval('#lobby .pick.ver .opt', bs => bs.map(b => { const r = b.getBoundingClientRect(); return {v: b.dataset.ver, y: Math.round(r.top), w: Math.round(r.width)}; }));
  ok('三个版本按钮在一排', btns.length === 3 && new Set(btns.map(b => b.y)).size === 1, JSON.stringify(btns));
  await page.screenshot({path: __dirname + '/out/version-setup.png'});
  await toTitle();
  let s = await start('classic0');
  ok('经典版：原版规则（无增强、无调令、无将领）', s.ver === 'classic' && !s.enh && !s.sup && !s.ord && !s.lead && s.hq === 0, JSON.stringify(s));
  ok('经典版：顶栏写经典版', s.tinfo.startsWith('经典版'), s.tinfo);
  ok('经典版：记住选择', await page.evaluate(() => localStorage.getItem('wh-ver')) === 'classic0');
  await page.click('#btnMenu'); await toTitle();
  s = await start('classic');
  ok('增强版：支援算子＋调令（无火力表、无将领）', s.ver === 'classic' && s.sup && !s.enh && s.ord && !s.lead && s.hq === 0 && s.air > 0 && s.fg === 4, JSON.stringify(s));
  ok('增强版：顶栏写增强版', s.tinfo.startsWith('增强版'), s.tinfo);
  await page.click('#btnMenu'); await toTitle();
  s = await start('cards');
  ok('卡牌版照旧', s.ver === 'cards' && !s.enh && s.hq === 0 && s.tinfo.startsWith('卡牌版'), JSON.stringify(s));
  ok('没有页面错误', !errors.length, errors.join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join('  '));
  console.log(`\n${results.filter(r => r[0] === 'PASS').length}/${results.length} 通过`);
  process.exit(results.every(r => r[0] === 'PASS') ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
