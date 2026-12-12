// 规则书第3版插图素材：从对战页（经典版、增强规则全开、迷雾关）导出算子 SVG（含司令部、炮兵、迷雾背面）和两张界面截图。
// 需先在 digital/game 里开 http.server 8766。海报与旧截图沿用第2版（rb2_assets.js，或从第2版 PDF 里取出）。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'build', 'rulebook'); fs.mkdirSync(path.join(OUT, 'img'), {recursive: true});
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 2}); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html');
  await p.evaluate(() => { localStorage.setItem('wh-ver', 'classic'); localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
  await p.reload(); await p.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p.evaluate(() => { document.querySelector('#verSel').value = 'classic'; startLocal('ai', {side: 'J', style: 'normal'}); window.__whGame.ui.speed = 0; });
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
      seng: mk(U('SENG1')), stnk: mk(U('STNK1'))};
    for (const q of ['C20', 'C44', 'C48', 'C12', 'C98', 'C54', 'C52', 'C2']) r[q] = mk(U(q));
    // 第3版新增：炮兵（重炮、野炮、中方炮兵团）、司令部（7位上图将领）、迷雾背面、打乱的部队
    r.sart = mk(U('SART1')); r.sfa = mk(U('SFA1')); r.cart = mk(U('CART1'));
    const used = U('SFA1'); used.used = true; r.sfa_used = mk(used);
    for (const L of WH.LEADERS) if (L.role === 'map') { const s = U('L_' + L.id); s.off = 0; r['hq_' + L.id] = mk(s); }
    const off = U('L_xueyue'); off.off = 99; r.hq_off = mk(off);
    r.fogJ = mk({id: 'fogJ', kind: 'unit', fog: 'back', side: 'J', loc: '0101', name: '敌军', size: '', q: '', steps: 1, max: 1, temp: 0, a: 0, d: 0, m: 0, active: true});
    r.fogC = mk({id: 'fogC', kind: 'unit', fog: 'back', side: 'C', loc: '0101', name: '敌军', size: '', q: '', steps: 1, max: 1, temp: 0, a: 0, d: 0, m: 0, active: true});
    const dg = U('C12'); dg.dg = true; r.c12dg = mk(dg);
    return r;
  });
  fs.writeFileSync(path.join(OUT, 'counters.json'), JSON.stringify(out));
  // 截图1：第1回合日方“预备与封锁”阶段（可指定航空侦察区）
  await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'img', 'ui_jres.png')});
  // 截图2：将领页
  const hasLead = await p.evaluate(() => { const t = document.querySelector('#tabLead'); if (!t || t.hidden) return false; t.click(); return true; });
  if (hasLead) { await p.waitForTimeout(800); await p.screenshot({path: path.join(OUT, 'img', 'ui_lead.png')}); }
  console.log('lead tab', hasLead, errs.join('\n') || 'no errors'); await b.close();
})();
