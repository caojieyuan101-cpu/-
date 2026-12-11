// 磨合：像玩家一样用界面打几回合（按钮用真点击、地图格用真鼠标点击），记下报错、提示、卡住的地方和截图。
// 用法：先在 digital/game 起服务 python3 -m http.server 8766；SIDE=C|J TURNS=6 FOG=off|std SHOT=/tmp/w/pt node playtest_ui.js
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html', SIDE = process.env.SIDE || 'C', TURNS = +(process.env.TURNS || 6), FOG = process.env.FOG || 'off', SHOT = process.env.SHOT || '/tmp/w/pt';
const LOG = []; const log = (...a) => { const s = a.join(' '); LOG.push(s); console.log(s); };
(async () => {
  require('fs').mkdirSync(SHOT, {recursive: true});
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 1400, height: 900}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const ev = (f, a) => page.evaluate(f, a);
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await ev(f => { localStorage.setItem('wh-fog', f); localStorage.setItem('wh-ver', 'classic'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); }, FOG);
  await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await ev(() => { window.__toasts = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) window.__toasts.push([window.__whGame.g && window.__whGame.g.st.turn, window.__whGame.g && window.__whGame.g.ph, n.textContent]); }).observe(document.querySelector('#toasts'), {childList: true}); });
  if (process.env.START) {   // 从中局存档接着打（存档里 ctrl 已改成这一方是人）
    const st0 = JSON.parse(require('fs').readFileSync(process.env.START, 'utf8'));
    await ev(([st, side]) => localStorage.setItem('wh-play-ai', JSON.stringify({sess: {mode: 'ai', sides: [side]}, st})), [st0, SIDE]);
    await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
    await ev(() => { window.__toasts = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) window.__toasts.push([window.__whGame.g && window.__whGame.g.st.turn, window.__whGame.g && window.__whGame.g.ph, n.textContent]); }).observe(document.querySelector('#toasts'), {childList: true}); });
    await page.click('[data-resume="ai"]');
  } else {
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
  await page.selectOption('#aiSide', SIDE); await page.click('#btnAI'); }
  await ev(() => { window.__whGame.ui.speed = 0; });
  const shots = new Set(); const shot = async k => { if (shots.has(k) || shots.size > 14) return; shots.add(k); await page.screenshot({path: `${SHOT}/${SIDE}-${shots.size}-${k}.png`}); };
  // 地图：真鼠标点一个格（格在可视区外就先移镜头）
  const mapClick = async h => {
    const pt = await ev(h => { const W = __whGame, svg = document.querySelector('#map'), r = svg.getBoundingClientRect(); let vb = svg.viewBox.baseVal; const [x, y] = W.center(h);
      const sx = r.left + (x - vb.x) / vb.width * r.width, sy = r.top + (y - vb.y) / vb.height * r.height;
      if (sx < r.left + 60 || sx > r.right - 120 || sy < r.top + 110 || sy > r.bottom - 80) W.setView({x: x - vb.width / 2, y: y - vb.height / 2, w: vb.width, h: vb.height});
      vb = svg.viewBox.baseVal; return [r.left + (x - vb.x) / vb.width * r.width, r.top + (y - vb.y) / vb.height * r.height]; }, h);
    await page.mouse.move(pt[0], pt[1] + 3); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(90);
  };
  const sel = (loc, id) => ev(([l, i]) => { __whGame.clickHex(null); __whGame.clickHex(l, i); }, [loc, id]);
  const has = s => page.$(s).then(x => !!x);
  const click = async s => { const e = await page.$(s); if (!e) { log('  ！找不到按钮', s); return false; } if (await e.isDisabled()) { log('  ！按钮是灰的', s); return false; } try { await page.click(s, {timeout: 3000}); } catch (x) { log('  ！点不到', s, x.message.split('\n')[0]); return false; } await page.waitForTimeout(90); return true; };
  const state = () => ev(() => { const W = __whGame, g = W.g, st = g.st, p = st.pending; return {a: W.actor(), turn: st.turn, ph: g.ph, k: g.ph.split('|')[0], res: !!st.result, p: p && W.actor() === p.side ? {k: p.kind, fast: !!p.fast, can: p.can, two: !!p.two} : null, orders: st.orders}; });
  const pend = async () => { for (let i = 0; i < 12; i++) { const s = await state(); if (!s.p) return; const p = s.p;
      if (p.k === 'loss') await click('button[data-do="loss"]');
      else if (p.k === 'hold') { await shot('hold'); await click(p.fast ? 'button[data-do="hold"][data-arg="fast"]' : (await has('button[data-do="hold"][data-arg="1"]')) && Math.random() < 0.5 ? 'button[data-do="hold"][data-arg="1"]' : 'button[data-do="hold"][data-arg="0"]'); log('  坚守决定', p.fast ? '拼死阻击' : ''); }
      else if (p.k === 'advance') { if (p.two) { const r = await page.$$('input[data-adv2]'); if (r.length > 1) await r[1].check(); } await click('button[data-do="advance"]'); }
      else if (p.k === 'react') await click('button[data-do="react"][data-arg=""]');
      await page.waitForTimeout(150); } };
  const attackLoop = async side => {
    for (let n = 0; n < 5; n++) {
      const t = await ev(side => { const g = __whGame.g, foe = side === 'J' ? 'C' : 'J', seen = new Set(); let best = null;
        for (const u of g.units) { if (u.side !== foe || u.kind !== 'unit' || !/^\d{4}$/.test(u.loc) || seen.has(u.loc)) continue; seen.add(u.loc);
          const at = g.attackers(side, u.loc); if (!at.length) continue; const pv = g.preview(side, u.loc, at.map(x => x.id), {air: 0}); if (pv && pv.fin >= (side === 'J' ? 3 : WH.phaseKind(g.ph) === 'C-react' ? 0 : 2) && (!best || pv.fin > best[1])) best = [u.loc, pv.fin]; }
        return best && best[0]; }, side);
      if (!t) return;
      await mapClick(t);
      if (!(await has('button[data-do="attack"]'))) { const d = await ev(() => { const ui = __whGame.ui; return JSON.stringify({target: ui.target, pick: ui.pick, sel: ui.sel, selSup: ui.selSup, fireT: ui.fireT, h3: [...document.querySelectorAll('#pane h3')].map(x => x.textContent).join('|')}); }); log('  ！点了目标格，面板没出进攻按钮', t, d); await shot('noatk'); return; }
      const opt = await ev(() => ({cto: !!document.querySelector('input[data-sup="cto"]'), hata: !!document.querySelector('input[data-sup="hata"]'), nocmd: /不在本军司令部/.test(document.querySelector('#pane').textContent), chase: /乘胜追击：/.test(document.querySelector('#pane').textContent), rx: /反登陆|攻势区：/.test(document.querySelector('#pane').textContent)}));
      if (opt.cto && Math.random() < 0.6) await page.check('input[data-sup="cto"]');
      log('  进攻', t, JSON.stringify(opt)); if (opt.cto || opt.hata || opt.nocmd || opt.chase || opt.rx) await shot('atk-' + Object.keys(opt).filter(k => opt[k]).join('+'));
      if (!(await click('button[data-do="attack"]'))) return;
      await page.waitForTimeout(250); await pend();
    }
  };
  const near = (cands, side) => `(() => { const g = __whGame.g, foe = g.units.filter(u => u.side === '${side === 'C' ? 'J' : 'C'}' && u.kind === 'unit' && /^\\d{4}$/.test(u.loc)).map(u => u.loc); const d = h => foe.length ? Math.min(...foe.map(f => WH.dist(f, h))) : 99; return ${cands}.sort((a, b) => d(a) - d(b)); })()`;
  // 把一支部队往敌人方向挪（真鼠标点目标格）
  const moveToward = async (u, side) => { await sel(u.loc, u.id); const o = await ev(side => { const g = __whGame.g, ui = __whGame.ui, foe = g.units.filter(x => x.side !== side && x.kind === 'unit' && /^\d{4}$/.test(x.loc)).map(x => x.loc), W0 = '0721';
      const ks = Object.keys(ui.opts); if (!ks.length) return null; const d = h => side === 'J' ? WH.dist(h, W0) + Math.min(...foe.map(f => WH.dist(f, h))) * 0.3 : Math.min(...foe.map(f => WH.dist(f, h)));
      return ks.sort((a, b) => d(a) - d(b))[0]; }, side); if (o) await mapClick(o); return o; };
  const cAct = async () => {
    await shot('C-act');
    for (let i = 0; i < 2; i++) { const m = await ev(() => { const g = __whGame.g; if (!(g.st.redeploy > 0)) return null; for (const u of g.units) { if (u.side !== 'C' || u.kind !== 'unit' || !/^\d{4}$/.test(u.loc) || u.active) continue; const o = Object.keys(g.moveOptions(u)); if (o.length) return u; } return null; });
      if (!m) break; const o = await moveToward(m, 'C'); log('  李宗仁重新部署', m.name, '→', o); }
    if (await has('button[data-do="pickm"][data-arg="demo"]:not([disabled])')) { await click('button[data-do="pickm"][data-arg="demo"]'); const h = await ev(near('__whGame.g.demoTargets().filter(h => !WH.VP[h])', 'C')); if (h[0]) { await mapClick(h[1] || h[0]); log('  破坏', h[1] || h[0]); } }
    const r = await ev(near('__whGame.g.resvOptions().map(u => u.loc)', 'C')); if (r.length && !(await ev(() => __whGame.g.st.resv))) { const u = await ev(h => __whGame.g.resvOptions().find(u => u.loc === h), r[Math.min(3, r.length - 1)]); await sel(u.loc, u.id); if (await click('button[data-do="resv"]')) log('  预备队', u.name); }
    const off = await ev(() => { const o = __whGame.g.offOptions(); return !__whGame.g.st.offU && o.length ? o[0] : null; }); if (off) { await sel(off.loc, off.id); if (await click('button[data-do="skill"][data-arg="lipinxian"]')) log('  攻势部队', off.name); }
    if (await has('button[data-do="skill"][data-arg="xueyue"]')) { await click('button[data-do="skill"][data-arg="xueyue"]'); log('  薛岳合围'); await shot('xueyue'); }
    if (await has('button[data-do="pickm"][data-arg="mass"]')) { await click('button[data-do="pickm"][data-arg="mass"]'); const h = await ev(near('__whGame.g.massHexes()', 'C')); if (h.length) { await mapClick(h[0]); const cb = await page.$$('input[data-mass]'); for (let i = 0; i < Math.min(2, cb.length); i++) await page.check(`input[data-mass] >> nth=${i}`); await shot('mass'); if (await click('button[data-do="mass"]')) log('  白崇禧调集重兵到', h[0], cb.length + '支可选'); } }
    if (await has('button[data-do="skill"][data-arg="chencheng"]')) { await click('button[data-do="skill"][data-arg="chencheng"]'); await click('button[data-do="skill"][data-arg="chencheng"]'); log('  陈诚弃守武汉'); }
    for (let i = 0; i < 4; i++) { const o = await ev(() => __whGame.g.st.orders); if (o < 2) break; if (!(await has('button[data-do="activate"]:not([disabled])'))) break; await click('button[data-do="activate"]:not([disabled])'); }
  };
  const cReact = async () => {
    const rx = await ev(() => [...__whGame.g.rxTargets().keys()]); if (rx.length) { await shot('rx'); log('  先发制人目标', rx.join(',')); await attackLoop('C'); }
    const r = await ev(() => { const g = __whGame.g, u = g.st.resv && g.unit(g.st.resv); return u && /^\d{4}$/.test(u.loc) && !u.reacted && Object.keys(g.moveOptions(u)).length ? u : null; });
    if (r) { const o = await moveToward(r, 'C'); log('  预备队反应', r.name, '→', o); await shot('resv-react'); }
  };
  const cMove = async () => {
    const hq = await ev(() => { const g = __whGame.g; return g.units.filter(u => u.kind === 'HQ' && u.side === 'C' && /^\d{4}$/.test(u.loc) && g.supportOptions(u.id).length).map(u => [u.id, u.loc, g.supportOptions(u.id).map(i => g.unit(i).loc)])[0]; });
    if (hq) { await sel(hq[1], hq[0]); const before = hq[1]; const tgt = hq[2].find(h => h !== before); if (tgt) { await mapClick(tgt); const now = await ev(id => __whGame.g.unit(id).loc, hq[0]); log('  中方司令部移动', hq[0], before, '→', now, now === tgt ? '' : '！没动'); } }
    const cr = await ev(() => { const g = __whGame.g; for (const u of g.units) { if (u.side !== 'C' || u.kind !== 'unit' || !/^\d{4}$/.test(u.loc) || u.moved || u.reacted || !u.active) continue; const o = g.moveOptions(u); for (const [h, v] of Object.entries(o)) if (v.how === 'rail' && WH.bank_side(h) !== WH.bank_side(u.loc)) return [u.id, u.loc, h, g.st.orders]; } return null; });
    if (cr) { await sel(cr[1], cr[0]); await mapClick(cr[2]); const s = await ev(id => [__whGame.g.unit(id).loc, __whGame.g.st.orders], cr[0]); log('  铁路跨江', cr[0], cr[1], '→', s[0], '调令', cr[3], '→', s[1]); }
    const us = await ev(() => { const g = __whGame.g; return g.units.filter(u => u.side === 'C' && u.kind === 'unit' && /^\d{4}$/.test(u.loc) && u.active && !u.moved && !u.reacted && Object.keys(g.moveOptions(u)).length).slice(0, 3); });
    for (const u of us) await moveToward(u, 'C');
  };
  const jRes = async () => { await shot('J-res'); if (await has('button[data-do="zone"][data-arg="recon"]')) { await click('button[data-do="zone"][data-arg="recon"]'); const h = await ev(near("__whGame.g.units.filter(u => u.side === 'C' && u.kind === 'unit' && /^\\d{4}$/.test(u.loc)).map(u => u.loc)", 'J')); if (h.length) { await mapClick(h[0]); log('  侦察区', h[0], await ev(() => __whGame.g.st.reconAt)); } } };
  const jMove = async () => {
    await shot('J-move');
    if (await has('button[data-do="pickm"][data-arg="repair"]')) { await click('button[data-do="pickm"][data-arg="repair"]'); const h = await ev(() => Object.keys(__whGame.g.st.demo || {}).filter(h => __whGame.g.hqNear('higashikuni', h))); if (h.length) { await mapClick(h[0]); log('  东久迩宫抢修', h[0], await ev(h => !(__whGame.g.st.demo || {})[h], h[0])); } }
    const ok = await ev(() => { const g = __whGame.g; if (g.skillWhy('okamura')) return null; return g.units.find(u => u.side === 'J' && u.kind === 'unit' && u.army === '11军' && /^\d{4}$/.test(u.loc) && !u.moved && g.inCmd(u) && g.units.some(c => c.side === 'C' && c.kind === 'unit' && WH.dist(c.loc, u.loc) <= 2)) || null; });
    if (ok) { await sel(ok.loc, ok.id); if (await click('button[data-do="skill"][data-arg="okamura"]')) { const n0 = await ev(u => { __whGame.clickHex(null); __whGame.clickHex(u.loc, u.id); return Object.keys(__whGame.ui.opts).length; }, ok); log('  冈村穿插', ok.name, '可去', n0, '格'); await shot('infil'); await moveToward(ok, 'J'); } }
    for (const army of [null]) {}
    const hqs = await ev(() => { const g = __whGame.g; return g.units.filter(u => u.kind === 'HQ' && u.side === 'J' && /^\d{4}$/.test(u.loc) && g.supportOptions(u.id).length).map(u => [u.id, u.loc, g.supportOptions(u.id).map(i => g.unit(i).loc).sort((a, b) => WH.dist(a, '0721') - WH.dist(b, '0721'))[0]]); });
    for (const h of hqs) { await sel(h[1], h[0]); await mapClick(h[2]); log('  日方司令部', h[0], h[1], '→', await ev(id => __whGame.g.unit(id).loc, h[0])); }
    const off = await ev(() => { const g = __whGame.g, a = g.armyOf(g.ph); return g.units.filter(u => u.side === 'J' && u.kind === 'unit' && u.army === a && (u.loc === 'C' || u.loc === 'D')).map(u => u.id); });
    for (const id of off) { await click(`button[data-do="pick"][data-arg="${id}"]`); const o = await ev(() => Object.keys(__whGame.ui.opts)); if (o.length) await mapClick(o[0]); }
    const us = await ev(() => { const g = __whGame.g, a = g.armyOf(g.ph); return g.units.filter(u => u.side === 'J' && u.kind === 'unit' && u.army === a && /^\d{4}$/.test(u.loc) && !u.moved); });
    for (const u of us.slice(0, 8)) await moveToward(u, 'J');
  };
  const jCombat = async () => {
    const ft = await ev(() => __whGame.g.fireTargets('J')[0]); if (ft) { await click(`[data-do="firet"][data-arg="${ft}"]`); if (await click('button[data-do="fire"]')) log('  炮击', ft); await page.waitForTimeout(500); }
    await attackLoop('J');
  };
  let last = '', same = 0, ends = 0, T0 = 1;
  for (let it = 0; it < 900; it++) {
    const s = await state(); if (s.res) { log('对局结束'); break; } if (it === 0) T0 = s.turn; if (s.turn > T0 + TURNS) break;
    if (!s.a) { await page.waitForTimeout(120); continue; }
    if (s.p) { await pend(); continue; }
    const key = s.turn + s.ph; if (key === last) { if (++same > 3) { log('！卡住', key); await shot('stuck'); } } else { last = key; same = 0; log(`第${s.turn}回合 ${s.ph}`);
      try {
        if (s.k === 'C-act') await cAct(); else if (s.k === 'C-react') await cReact(); else if (s.k === 'C-move') await cMove(); else if (s.k === 'C-combat') { await shot('C-combat'); await attackLoop('C'); }
        else if (s.k === 'J-res') await jRes(); else if (s.k === 'J-move') await jMove(); else if (s.k === 'J-combat') await jCombat();
      } catch (e) { log('！脚本出错', e.message.split('\n')[0]); await shot('err'); }
      await pend(); }
    await page.click('#btnEnd'); ends++; await page.waitForTimeout(150);
  }
  const T = await ev(() => window.__toasts.map(t => `第${t[0]}回合 ${t[1]}：${t[2]}`));
  const st = await ev(() => ({turn: __whGame.g.st.turn, stats: __whGame.g.st.stats, vp: __whGame.g.vp()}));
  log('—— 提示（去重）'); for (const t of [...new Set(T.map(x => x.replace(/^第\d+回合 /, '')))]) log('  ' + t);
  log('—— 统计', JSON.stringify(Object.fromEntries(Object.entries(st.stats).filter(([k]) => /将领|破坏|预备|反击|追击|司令部|跨江|弃守|合围|侦察|炮击$|轰炸$/.test(k)))), '胜利点', st.vp, '回合', st.turn);
  log('—— 页面错误', errors.length ? errors.slice(0, 5).join(' | ') : '无');
  await browser.close();
})();
