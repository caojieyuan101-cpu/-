// 规则书插图素材：从对战页导出算子 SVG 和界面截图。需先在 digital/game 里开 http.server 8766。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'build', 'rulebook'); fs.mkdirSync(OUT, {recursive: true});
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2}); p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p.selectOption('#aiSide','J'); await p.click('#btnAI'); await p.evaluate(() => { window.__whGame.ui.speed = 0; });
  await p.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout:20000});
  // 算子 SVG
  const out = await p.evaluate(() => {
    const g = window.__whGame.g, U = id => { const u = g.unit(id); if (!u) throw new Error('missing '+id+' scen='+g.st.scen); return JSON.parse(JSON.stringify(u)); };
    const defs = document.querySelector('#map defs') ? document.querySelector('#map defs').innerHTML : document.querySelector('svg defs').innerHTML;
    const mk = (u) => counterSVG(u, 0, 0, false);
    const whole = u => { if (u.name0) { u.name = u.name0; u.size = 'XX'; u.max = 4; u.steps = 4; } return u; };
    const j6 = whole(U('J6')); j6.temp = 0; j6.moved=false;
    const j6r = whole(U('J6')); j6r.steps = 3; j6r.temp = 1;
    const c2 = U('C2'); const c13 = U('C13'); c13.active = true;
    const c72 = U('C72'); c72.steps = 1;
    const hata = U('JHATA'); hata.temp=0;
    const b1 = whole(U('J6')); b1.name='第6师团·一旅'; b1.size='X'; b1.steps=2; b1.max=2; b1.temp=0;
    const b2 = whole(U('J6')); b2.name='第6师团·二旅'; b2.size='X'; b2.steps=2; b2.max=2; b2.temp=0;
    const r1 = U('J6'); r1.steps=3; r1.max=3; r1.temp=0; const r2 = U('J6'); r2.name='第6师团·支队'; r2.size='III'; r2.steps=1; r2.max=1; r2.temp=0;
    const d1 = U('C13'); d1.steps=2; d1.max=2; d1.active=true; const d2 = U('C13'); d2.name='第13军·分师'; d2.size='XX'; d2.steps=1; d2.max=1; d2.active=true;
    const sart = U('SART1'), seng = U('SENG1'), stnk = U('STNK1');
    const r = {defs, j6:mk(j6), j6r:mk(j6r), c2:mk(c2), c13:mk(c13), c72:mk(c72), hata:mk(hata), b1:mk(b1), b2:mk(b2), r1:mk(r1), r2:mk(r2), d1:mk(d1), d2:mk(d2), sart:mk(sart), seng:mk(seng), stnk:mk(stnk)};
    for (const q of ['C20','C44','C48','C12','C98','C54','C52']) r[q] = mk(U(q));
    return r;
  });
  fs.writeFileSync(path.join(OUT, 'counters.json'), JSON.stringify(out));
  // 界面截图：日方移动阶段，选中第6师团
  await p.click('#btnEnd'); await p.waitForFunction(() => window.__whGame.g.ph.startsWith('J-move') && window.__whGame.actor() === 'J', null, {timeout: 20000});
  await p.waitForTimeout(3500);
  await p.evaluate(() => { const W = window.__whGame; W.clickHex(null); W.clickHex('3721', 'J6'); document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({path: path.join(OUT, 'ui.png')});
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
