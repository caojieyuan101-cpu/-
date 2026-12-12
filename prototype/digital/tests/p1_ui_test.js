// 整改第一期（双人对战，不改规则）界面测试：开始页文案、说明按玩法显示、面板不出四位格号、电报不拦点击、换回合横幅刷新、电报顺序与署名。
// 用法：先在 digital/game 起服务 python3 -m http.server 8766，再 node p1_ui_test.js
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const results = []; const ok = (name, cond, info = '') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1366, height: 768}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.evaluate(() => { localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-cal', '0'); }); await page.reload(); await page.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]');
  const optTxt = await page.innerText('.opt[data-ver="classic0"]');
  ok('开始页：有了开局部署，经典版写回“部署”', /部署和调度/.test(optTxt), optTxt.replace(/\s+/g, ' '));
  await page.click('.opt[data-ver="classic0"]'); await page.click('#btnHot');
  await page.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.st.setup0);   // 第二期：先是中方开局部署
  await page.click('#btnEnd'); await page.click('#btnEnd');   // 没调整部署：再点一次才按默认摆法开局
  await page.waitForFunction(() => window.__whGame.actor() === 'J');
  const pane = () => page.innerText('#pane');
  const noHex = t => !/(^|[^\d])\d{4}(?!\d)/.test(t);
  const bad = t => ['紫色虚线框', '炮击', '轰炸', '炮兵团', '增强版'].filter(k => t.includes(k));
  const seen = {};
  const check = async name => { await page.evaluate(() => { const d = document.querySelector('#pane details.help'); if (d) d.open = true; }); const t = await pane(); seen[name] = {hex: noHex(t), bad: bad(t), t}; };
  // 速查
  await page.keyboard.press('?'); await page.waitForTimeout(150);
  const ref = await page.innerText('#refbox .card');
  ok('速查：经典版不出增强版的两段', !/增强版/.test(ref) && !/支援算子/.test(ref) && /渡江/.test(ref), ref.length + '字');
  ok('速查：不写“德械”', !/德械/.test(await page.evaluate(() => document.querySelector('#refbox .card').textContent)));
  await page.keyboard.press('Escape');
  const st = () => page.evaluate(() => { const W = window.__whGame, g = W.g; return {ph: g.ph, turn: g.st.turn, pend: g.st.pending && g.st.pending.kind}; });
  await check('J-res');
  const air = await page.evaluate(() => [...document.querySelectorAll('#pane table tr')].find(r => /航空点/.test(r.textContent)).textContent);
  const rain = await page.evaluate(() => window.__whGame.g.st.rain);
  ok('预备阶段：航空点显示本回合将发的数', rain ? /日方 1 · 中方 0/.test(air) : /日方 3 · 中方 1/.test(air), air);
  await page.click('#btnEnd'); await page.waitForTimeout(150); await check('C-act');
  await page.click('#btnEnd'); await page.waitForTimeout(250); await check('J-move');
  await page.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'JHATA'); W.clickHex('3227'); });
  await page.click('#btnEnd'); await page.waitForTimeout(200); await check('C-react');
  const rx = seen['C-react'].t;
  ok('反应阶段：面板写明反应过的军不能再进攻', /不能再移动，也不能进攻/.test(rx), '');
  // 选一支能反应的部队：提示这支反应后不能进攻
  const picked = await page.evaluate(() => { const b = document.querySelector('#pane .list .it[data-pick]'); if (!b) return false; b.click(); return true; });
  await page.waitForTimeout(150);
  ok('反应阶段：选中部队时提示“反应后本回合不能进攻”', !picked || /这支部队反应后，本回合不能再移动，也不能进攻/.test(await pane()), picked ? '' : '（这局没有能反应的部队）');
  await page.keyboard.press('Escape');
  await page.click('#btnEnd'); await page.waitForTimeout(200); await check('J-combat');
  const tg = await page.evaluate(() => [...document.querySelectorAll('#pane [data-do="target"]')].map(e => e.innerText.replace(/\s+/g, ' ')));
  ok('日方战斗：目标清单用地名', tg.length > 0 && tg.every(noHex), tg.join(' | '));
  await page.click('#pane [data-do="target"]'); await page.waitForTimeout(150); await check('J-combat-target');
  await page.click('button[data-do="attack"]'); await page.waitForTimeout(2600);
  for (let k = 0; k < 4; k++) { const s = await st(); if (!s.pend) break; await check('pending-' + s.pend);
    await page.click(s.pend === 'loss' ? 'button[data-do="loss"]' : s.pend === 'hold' ? 'button[data-do="hold"][data-arg="0"]' : 'button[data-do="advance"]'); await page.waitForTimeout(300); }
  await check('J-combat-after');
  // 走到中方移动、中方战斗
  for (let i = 0; i < 6; i++) { const s = await st(); if (s.ph === 'C-move') break; await page.click('#btnEnd'); await page.waitForTimeout(200); }
  await check('C-move');
  await page.click('#btnEnd'); await page.waitForTimeout(200); if ((await st()).ph === 'C-combat') await check('C-combat');   // 第三期：没目标的中方战斗会自动跳过
  const names = Object.keys(seen);
  ok('各阶段说明没有增强版的字（紫色虚线框、炮击、轰炸、炮兵团）', names.every(k => !seen[k].bad.length), names.filter(k => seen[k].bad.length).map(k => k + ':' + seen[k].bad.join('/')).join(' ') || names.join(' '));
  ok('各阶段面板里没有四位格号', names.every(k => seen[k].hex), names.filter(k => !seen[k].hex).map(k => k + ':' + (seen[k].t.match(/(^|[^\d])\d{4}(?!\d)/) || [''])[0]).join(' '));
  // 第1回合中方战斗阶段还挂着横幅；结束后进第2回合
  await page.evaluate(() => { localStorage.setItem('wh-cal', '0'); });
  if ((await st()).turn === 1) await page.click('#btnEnd');
  await page.waitForFunction(() => window.__whGame.g.st.turn === 2 && window.__whGame.g.ph === 'J-res', null, {timeout: 8000});
  await page.waitForTimeout(350);
  const tgOn = await page.evaluate(() => document.querySelector('#tg2').classList.contains('show'));
  ok('换回合：电报弹出', tgOn);
  const ban0 = await page.evaluate(() => ({show: document.querySelector('#banner').classList.contains('show'), t: document.querySelector('#banner .bx').textContent}));
  ok('换回合：上一阶段（中方战斗）的横幅已收掉', !(ban0.show && /中方战斗/.test(ban0.t)), JSON.stringify(ban0));
  // 电报顺序：按发生先后（登陆在进攻之前）
  const tl = await page.evaluate(() => [...document.querySelectorAll('#tg2 .body p')].map(p => p.textContent));
  const iLand = tl.findIndex(x => /登陆/.test(x)), iAtk = tl.findIndex(x => /攻克|猛攻|进击|进攻/.test(x)), iSum = tl.findIndex(x => /^.{0,3}本周我军/.test(x));
  ok('电报：先报登陆，后报进攻，总结在最后', iLand >= 0 && iAtk > iLand && iSum === tl.length - 1, tl.join(' / '));
  // 电报在时能点到地图格：点一个地图上的格，电报收起、格子被选中、右下角出现印章
  const tp = await page.evaluate(() => { const r = document.querySelector('#tg2 .tgp').getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom}; });
  // 找一个没被电报纸盖住的地图格，算出它在屏幕上的位置
  const box = await page.evaluate(tp => { const W = window.__whGame, v = W.view, r = document.querySelector('#map').getBoundingClientRect(), k = r.width / v.w;
    for (const h of Object.keys(window.WH.TERR)) { const [x, y] = W.center(h), sx = r.left + (x - v.x) * k, sy = r.top + (y - v.y) * k;
      if (sx < r.left + 60 || sx > r.right - 120 || sy < r.top + 80 || sy > r.bottom - 120) continue;
      if (sx > tp.l - 10 && sx < tp.r + 10 && sy > tp.t - 10 && sy < tp.b + 10) continue;
      if (h === W.ui.hex) continue;
      return {h, x: sx, y: sy}; }
    return null; }, tp);
  ok('电报纸不占满地图（旁边还有能点的格）', !!box, JSON.stringify(tp));
  if (process.env.DBG) console.log('DBG', await page.evaluate(b => { const e = document.elementFromPoint(b.x, b.y), W = window.__whGame; return {el: e && (e.tagName + '#' + e.id + '.' + (e.className.baseVal ?? e.className)), par: e && e.parentElement && e.parentElement.id, hex: W.ui.hex, sel: W.ui.sel, actor: W.actor(), driving: W.ui.driving}; }, box));
  const exOn = await page.evaluate(() => document.querySelector('#extra').classList.contains('show'));
  await page.mouse.click(box.x, box.y); await page.waitForTimeout(350);
  ok('号外（马当失守）在时也不拦点击，点别处就收起', !exOn || await page.evaluate(() => !document.querySelector('#extra').classList.contains('show')), exOn ? '号外当时正显示着' : '（号外已自己收起）');
  const after = await page.evaluate(() => ({tg: document.querySelector('#tg2').classList.contains('show'), hex: window.__whGame.ui.hex || null, stamp: !document.querySelector('#tgStamp').hidden, alm: document.querySelector('#alm').classList.contains('show')}));
  ok('电报在时点地图：这一下点击生效（选中了点的那一格）', after.hex === box.h, `点 ${box.h}，选中 ${after.hex}`);
  ok('点地图后电报收起，右下角出现「电报」章', !after.tg && after.stamp, JSON.stringify(after));
  const ban1 = await page.evaluate(() => document.querySelector('#banner .bx').textContent);
  ok('换回合后横幅是当前阶段（日方：预备与封锁），带回合日期', /预备与封锁/.test(ban1) && /第2回合/.test(ban1), ban1);
  await page.click('#tgStamp'); await page.waitForTimeout(200);
  ok('点印章可以重看电报', await page.evaluate(() => document.querySelector('#tg2').classList.contains('show') && !document.querySelector('#tgStamp').offsetParent === false || document.querySelector('#tg2').classList.contains('show')));
  await page.keyboard.press(' '); await page.waitForTimeout(150);
  ok('按空格收起电报', await page.evaluate(() => !document.querySelector('#tg2').classList.contains('show')));
  // 自动弹出的电报 8 秒后自己收起（用假时钟不方便，直接等）
  await page.evaluate(() => { const W = window.__whGame; W.TG.turnEnd(1, () => { window.__q = (window.__q || 0) + 1; }); });
  ok('自动弹出的电报先显示着', await page.evaluate(() => document.querySelector('#tg2').classList.contains('show')));
  await page.waitForTimeout(8600);
  ok('不点它，8秒后自己收成印章，后面的流程照常走', await page.evaluate(() => !document.querySelector('#tg2').classList.contains('show') && !document.querySelector('#tgStamp').hidden && window.__q === 1));
  // 中方电报署名：江南＝第九战区陈诚，江北＝第五战区（第6—14回合白崇禧代理），两岸都有或没有战事＝军令部徐永昌
  const sg = await page.evaluate(() => { const W = window.__whGame, S = W.TG.signC, N = '3320', Sh = '3226';
    const f = hs => ({combats: hs.map(h => ({h})), fellJ: [], landed: []});
    return {n: window.WH.bank_side(N), s: window.WH.bank_side(Sh), south: S(f([Sh]), 3), north: S(f([N]), 3), northBai: S(f([N]), 8), both: S(f([N, Sh]), 3), none: S(f([]), 3)}; });
  ok('电报署名：江南战事署第九战区陈诚', sg.s === 'S' && sg.south[0] === '第九战区司令长官部' && sg.south[1] === '陈诚', JSON.stringify(sg.south));
  ok('电报署名：江北战事署第五战区李宗仁', sg.n === 'N' && sg.north[0] === '第五战区司令长官部' && sg.north[1] === '李宗仁', JSON.stringify(sg.north));
  ok('电报署名：第6—14回合江北由白崇禧代理', sg.northBai[1] === '白崇禧', JSON.stringify(sg.northBai));
  ok('电报署名：两岸都有战事或无战事由军令部汇报', sg.both[0] === '军事委员会军令部' && sg.none[1] === '徐永昌', JSON.stringify(sg.both));
  // 1366×768：横幅缩成一行小字
  const bn = await page.evaluate(() => { const b = document.querySelector('#banner .bx'), cs = getComputedStyle(b), o = document.querySelector('#banner .ord'); return {fs: parseFloat(cs.fontSize), h: b.getBoundingClientRect().height, ord: o ? getComputedStyle(o).display : 'none'}; });
  ok('1366×768：阶段横幅缩成一行小字', bn.fs <= 15 && bn.h <= 34 && bn.ord === 'none', JSON.stringify(bn));
  // 右侧 C、D 框的说明在圆圈下面（居中），不在左边
  const dl = await page.evaluate(() => { const W = window.__whGame; const r = document.querySelector('#map').getBoundingClientRect(); W.setView({x: 400, y: 250, w: 193.6, h: 193.6 * r.height / r.width}); const t = [...document.querySelectorAll('#lNames text')].find(e => e.textContent === '长江下游'); return t ? t.getAttribute('text-anchor') : null; });
  ok('「长江下游」说明挪到 D 框圆圈下面', dl === 'middle', String(dl));
  ok('没有脚本错误', errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.screenshot({path: '/tmp/w/p1_ui_end.png'});
  await browser.close();
  let pass = 0; for (const [s, n, i] of results) { console.log(`${s}  ${n}${i ? '  ' + i : ''}`); if (s === 'PASS') pass++; }
  console.log(`\n${pass}/${results.length} 通过`); process.exit(pass === results.length ? 0 : 1);
})();
