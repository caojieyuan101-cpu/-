// 规则书第5版插图素材：经典版（classic0，c2 加强＋第二期双人对战规则 p2）的算子和界面截图。需先在 digital/game 里开 http.server 8766。
// 和 rb4_assets.js 的差别：开局先截“开局部署”（ui_deploy.png）再点部署完成；最后让电脑把这一局打完，截新计分的结局页（ui_end.png）。
// 输出 counters.json（第一部用的统一数值算子、迷雾背面）、counters_c2.json（经典版数值的算子）、img/ui_title.png（开始页）、cover_mag.png（规则书封面）、ui_alm.png（回合过场）、ui_setup.png（选规则）、ui_combat.png（战斗详报卡）、ui_log.png（战报栏）、ui_deploy.png（开局部署）、ui_end.png（结局）。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'build', 'rulebook'); fs.mkdirSync(path.join(OUT, 'img'), {recursive: true});
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 2}); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('wh-ver', 'classic0'); localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
  await p.reload(); await p.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p.waitForTimeout(1500);
  if (!process.env.SKIP_TITLE) {
    await p.screenshot({path: path.join(OUT, 'img', 'ui_title.png')});
    // 规则书封面：开始页的画报封面（刊名「投鞭断流」是网页叠字），摆正、去阴影后单独截
    await p.evaluate(() => { const m = document.querySelector('#lobby .mag'); m.style.transform = 'none'; m.style.boxShadow = 'none'; m.style.height = '900px'; });
    await p.waitForTimeout(300);
    await (await p.$('#lobby .mag')).screenshot({path: path.join(OUT, 'img', 'cover_mag.png')});
    await p.reload(); await p.waitForFunction(() => window.__whGame && window.__whGame.ready()); await p.waitForTimeout(800);
    await p.click('[data-go="scn"]'); await p.waitForTimeout(600);
    await p.click('.sc.wuhan'); await p.waitForTimeout(900);
    await p.evaluate(() => { const b = document.querySelector('.opt[data-ver="classic0"]'); if (b) b.click(); });
    await p.waitForTimeout(500);
    await p.screenshot({path: path.join(OUT, 'img', 'ui_setup.png')});
  }
  if (process.env.ONLY_TITLE) { console.log(errs.join('\n') || 'no errors'); await b.close(); return; }
  await p.evaluate(() => { localStorage.setItem('wh-cal', '1'); document.querySelector('#verSel').value = 'classic0'; startLocal('ai', {side: 'C', style: 'normal'}); window.__whGame.ui.speed = 0; });
  await p.waitForFunction(() => window.__whGame.g && window.__whGame.g.ph === 'C-setup' && window.__whGame.g.st.setup0, null, {timeout: 20000});
  // 回合过场日历（第1回合）
  try { await p.waitForSelector('#alm.show', {timeout: 6000}); await p.waitForTimeout(700); await p.screenshot({path: path.join(OUT, 'img', 'ui_alm.png')}); } catch (e) { console.log('没截到回合过场'); }
  await p.evaluate(() => { localStorage.setItem('wh-cal', '0'); const a = document.querySelector('#alm'); if (a) a.className = ''; });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const W = window.__whGame, u = W.g.unit('C78'); W.clickHex(null); W.clickHex(u.loc, u.id); document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'img', 'ui_deploy.png')});
  await p.evaluate(() => { const W = window.__whGame; W.clickHex(null); const e = W.g.doEnd('C'); if (e) throw new Error(e); W.drive(); });   // 按默认摆法（史实开局）开始
  await p.waitForFunction(() => window.__whGame.g.ph !== 'C-setup', null, {timeout: 20000});
  const out = await p.evaluate(() => {
    const g = window.__whGame.g, U = id => { const u = g.unit(id); if (!u) throw new Error('missing ' + id); return JSON.parse(JSON.stringify(u)); };
    const mk = u => counterSVG(u, 0, 0, false), act = u => { u.active = true; return u; };
    const r = {b1: mk(U('J6')), b2: mk(U('J6-b')), hata: mk(U('JHATA')), j9: mk(U('J9')), C12: mk(U('C12'))};
    const j106 = U('J6'); Object.assign(j106, {name: '第106师团·一旅', a: 3, d: 2, m: 8, q: '乙'}); r.j106 = mk(j106);
    for (const q of ['C2', 'C54', 'C52', 'C31', 'C48', 'C20', 'C72', 'C10']) r[q] = mk(act(U(q)));
    const w = U('C13'); Object.assign(w, {name: '第94军', a: 1, d: 2, m: 5, active: true}); r.C94 = mk(w);
    // 第一部（通用规则、卡牌版）用的算子：按素质的统一数值（卡牌版数值），另加迷雾背面
    const UNI = {J: {甲: [4, 3, 8], 乙: [3, 3, 8]}, C: {甲: [2, 2, 7], 乙: [1, 2, 7], 丙: [1, 1, 7]}};
    const uni = u => { const v = (UNI[u.side] || {})[u.q]; if (v) [u.a, u.d, u.m] = v; return u; };
    const whole = u => { if (u.name0) { u.name = u.name0; u.size = 'XX'; u.max = 4; u.steps = 4; } return u; };
    const defs = document.querySelector('#map defs') ? document.querySelector('#map defs').innerHTML : document.querySelector('svg defs').innerHTML;
    const j6r = uni(whole(U('J6'))); j6r.steps = 3; j6r.temp = 1;
    const c13 = uni(U('C13')); c13.active = true; const c72 = uni(U('C72')); c72.steps = 1;
    const hata = uni(U('JHATA')); hata.temp = 0;
    const brig = n => { const u = uni(whole(U('J6'))); Object.assign(u, {name: '第6师团·' + n, size: 'X', steps: 2, max: 2, temp: 0}); return u; };
    const d1 = uni(U('C13')); Object.assign(d1, {steps: 2, max: 2, active: true});
    const d2 = uni(U('C13')); Object.assign(d2, {name: '第13军·分师', size: 'XX', steps: 1, max: 1, active: true});
    const p1 = {defs, j6r: mk(j6r), c13: mk(c13), c72: mk(c72), hata: mk(hata), b1: mk(brig('一旅')), b2: mk(brig('二旅')), d1: mk(d1), d2: mk(d2),
      sart: mk(U('SART1')), seng: mk(U('SENG1')), stnk: mk(U('STNK1'))};
    for (const q of ['C20', 'C44', 'C48', 'C12', 'C98', 'C54', 'C52', 'C2', 'C78', 'C146']) p1[q] = mk(uni(U(q)));
    const back = side => mk({id: 'fog' + side, kind: 'unit', fog: 'back', side, loc: '0101', name: '敌军', size: '', q: '', steps: 1, max: 1, temp: 0, a: 0, d: 0, m: 0, active: true});
    p1.fogJ = back('J'); p1.fogC = back('C');
    return {r, p1};
  });
  fs.writeFileSync(path.join(OUT, 'counters_c2.json'), JSON.stringify(out.r));
  fs.writeFileSync(path.join(OUT, 'counters.json'), JSON.stringify(out.p1));
  // 等电脑日军打第一仗，截战斗详报卡。中方（人）的阶段自动结束，要中方决定的一律按默认
  await p.evaluate(() => { window.__whGame.ui.speed = 1; window.__rbT = setInterval(() => { const W = window.__whGame, g = W.g; if (!g || g.owner() !== 'C') return;
    const q = g.st.pending; if (q) { if (q.kind === 'hold') g.doHold('C', false); else if (q.kind === 'loss') g.doLoss('C', q.ids[0]); else if (q.kind === 'react') g.doReact('C', null); else if (q.kind === 'advance') g.doAdvance('C', [], null); W.drive(); }
    else { const b = document.querySelector('#btnEnd'); if (b && !b.disabled) b.click(); } }, 400); });
  await p.waitForFunction(() => { const c = document.querySelector('#cbt'); return window.__whGame.g.st.lastCombat && c && c.classList.contains('show') && /结果|守住|失守|攻损|守损/.test(c.textContent); }, null, {timeout: 240000, polling: 100});
  await p.evaluate(() => clearInterval(window.__rbT));
  await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'img', 'ui_combat.png')});
  await p.evaluate(() => { const t = document.querySelector('[data-tab="log"]'); if (t) t.click(); });
  await p.waitForTimeout(900);
  await p.screenshot({path: path.join(OUT, 'img', 'ui_log.png')});
  // 结局页：两边都交给电脑，把这一局打完
  const res = await p.evaluate(() => { const W = window.__whGame, g = W.g; const c = document.querySelector('#cbt'); if (c) c.style.display = 'none';
    g.st.ctrl = {J: 'ai', C: 'ai'}; if (!g.ai.C) g.ai.C = new WHAI.ChinaAI('normal'); if (!g.ai.J) g.ai.J = new WHAI.JapanAI('normal', 'auto');
    let k = 0; while (!g.st.result && k++ < 300000) { if (g.step() === 'wait') break; }
    if (!g.st.result) return null; W.render(); W.showEnd(); return g.st.result; });
  console.log('结局', JSON.stringify(res));
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'img', 'ui_end.png')});
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
