// 电子测试桌界面测试（本地模式）。
// 用法：在 prototype/digital 下开 python3 -m http.server 8765，然后
//   NODE_PATH=$(npm root -g) node tests/ui_test.js
// 输出每项 通过/失败，以及与规则引擎对照的战斗计算差异。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.WH_URL || 'http://localhost:8765/index.html';
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log((ok ? '通过 ' : '失败 ') + name + (info ? '  ' + info : '')); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE);
  await p.waitForFunction(() => window.__whTest && window.__whTest.ready(), null, { timeout: 30000 });
  check('页面加载、读入 data.json', true);

  // 地图 SVG 是合法 XML（第11步前曾因 {accent} 残留而坏图）
  const svgOk = await p.evaluate(async () => { const t = await (await fetch('map.svg')).text(); const d = new DOMParser().parseFromString(t, 'image/svg+xml'); return !d.querySelector('parsererror') && t.length > 100000; });
  check('map.svg 是合法 SVG', svgOk);

  // 新开一局
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForFunction(() => window.__whTest && window.__whTest.ready(), null, { timeout: 30000 });
  await p.fill('#newName', '自动测试'); await p.click('#btnNew'); await p.waitForTimeout(800);
  const data = await p.evaluate(async () => (await fetch('data.json')).json());
  const onMap = data.units.filter(u => /^\d{4}$/.test(u.loc)).length;
  const drawn = await p.evaluate(() => document.querySelectorAll('#lPcs .pc').length);
  check('开局地图上的算子数与 data.json 一致', drawn === onMap, `画出 ${drawn}，数据 ${onMap}`);
  const game = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('wh-test-games') || '{}'))[0]);

  await p.click('[data-start]'); await p.waitForTimeout(300);
  let g = await game();
  check('开始第1回合', g && g.meta.turn === 1, g ? '回合 ' + g.meta.turn : '');

  // 拖动第6师团
  const pos = async id => p.evaluate(id => { const e = document.querySelector(`.pc[data-id="${id}"]`); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }, id);
  const c = await pos('J6');
  for (let i = 0; i < 8; i++) { await p.mouse.move(c[0], c[1]); await p.mouse.wheel(0, -300); await p.waitForTimeout(60); }
  await p.waitForTimeout(300);
  const c2 = await pos('J6'); const from = (await game()).pieces.J6.loc;
  await p.mouse.move(c2[0], c2[1]); await p.mouse.down(); await p.mouse.move(c2[0] - c2[2] * 1.2, c2[1] - c2[2] * 0.7, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500);
  g = await game();
  check('拖动算子移动并记入记录', g.pieces.J6.loc !== from && g.log.length > 0, `${from} → ${g.pieces.J6.loc}`);

  // 撤销
  await p.click('[data-tab="log"]'); await p.waitForTimeout(200);
  const undoBtn = await p.$('[data-undo]');
  if (undoBtn) { await undoBtn.click(); await p.waitForTimeout(400); g = await game(); check('撤销移动', g.pieces.J6.loc === from, '现在 ' + g.pieces.J6.loc); }
  else check('撤销移动', false, '记录里没有撤销按钮');

  // 天气
  await p.click('[data-tab="turn"]'); await p.waitForTimeout(200);
  const n0 = (await game()).log.length; await p.click('[data-weather]'); await p.waitForTimeout(300);
  check('掷天气记入记录', (await game()).log.length > n0);

  // 导出、导入
  await p.click('#btnLobby'); await p.waitForTimeout(300);
  await p.click('#btnExport'); await p.waitForTimeout(300);
  const exp = await p.inputValue('#ioText'); let ej = null; try { ej = JSON.parse(exp); } catch (e) {}
  check('导出 JSON 含算子和完整记录', ej && ej.pieces && ej.log && ej.log.length > 0, ej ? `记录 ${ej.log.length} 条` : '');
  await p.click('#ioX').catch(() => {});
  if (ej) {
    ej.meta.name = '导入测试'; ej.pieces.find(x => x.id === 'J6').loc = '3320';
    if (!(await p.isVisible('#btnImport'))) { await p.click('#btnLobby'); await p.waitForTimeout(300); }
    await p.click('#btnImport'); await p.fill('#ioText', JSON.stringify(ej)); await p.click('#ioGo'); await p.waitForTimeout(800);
    const all = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('wh-test-games') || '{}')));
    const imp = all.find(x => x.meta.name.startsWith('导入测试'));
    check('导入对局', imp && imp.pieces.J6.loc === '3320');
  }

  // 战斗计算与规则引擎对照
  const cmb = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'sim', 'results', 'combats_sample.json'), 'utf-8'));
  const SAME = ['地形', '山地', '城市', '要塞'];
  const diff = { col: 0, terrain: 0, three: 0, faction: 0, n: 0 }; const samples = [];
  for (const x of cmb) {
    const r = await p.evaluate(([pc, t, a]) => window.__whTest.calc(pc, t, a), [x.snap, x.target, x.A]);
    if (!r) { diff.col++; continue; }
    diff.n++;
    const sumUI = r.auto.filter(([n]) => SAME.some(k => n.startsWith(k))).reduce((s, v) => s + v[1], 0);
    const sumE = x.shifts.filter(([n]) => SAME.includes(n)).reduce((s, v) => s + v[1], 0);
    const hexes = new Set(x.snap.filter(u => x.A.includes(u.id)).map(u => u.loc)).size;
    const threeUI = r.auto.some(([n]) => n.startsWith('从3个')), threeE = hexes >= 3;
    const facUI = r.auto.some(([n]) => n.startsWith('中方参战')), facE = x.shifts.some(([n]) => n === '派系');
    if (r.col !== x.col) { diff.col++; if (samples.length < 5) samples.push({ t: x.target, ui: r.col, eng: x.col, A: r.A, D: r.Dv }); }
    if (sumUI !== sumE) diff.terrain++;
    if (threeUI !== threeE) diff.three++;
    if (facUI !== facE) diff.faction++;
  }
  check(`战斗比例栏与引擎一致（${diff.n} 场）`, diff.col === 0, diff.col ? JSON.stringify(samples) : '');
  check('地形/城市/要塞移栏与引擎一致', diff.terrain === 0, diff.terrain ? diff.terrain + ' 场不同' : '');
  check('3格以上移栏与引擎一致', diff.three === 0, diff.three ? diff.three + ' 场不同' : '');
  check('派系移栏与引擎一致', diff.faction === 0, diff.faction ? `${diff.faction} 场不同（测试桌按“不同派系”扣，规则是“不同派系且不同兵团”，需要玩家手动抵消）` : '');

  // 手机竖屏
  await p.setViewportSize({ width: 420, height: 860 }); await p.waitForTimeout(400);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('手机竖屏无横向溢出', overflow <= 1, '溢出 ' + overflow + 'px');
  await p.screenshot({ path: path.join(OUT, 'mobile.png') });

  check('全程无脚本错误', errs.length === 0, errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'ui_results.json'), JSON.stringify({ results, diff }, null, 1));
  console.log(`\n${results.filter(r => r.ok).length}/${results.length} 项通过`);
  await b.close();
})();
