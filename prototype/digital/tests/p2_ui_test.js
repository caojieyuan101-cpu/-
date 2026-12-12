// 整改第二期（规则与计分）界面测试：开局部署面板、防区范围、要求清单、让分、计分面板、挨过打仍可反击、刚登陆不能打要塞、人机模式、老存档。
// 用法：先在 digital/game 起服务 python3 -m http.server 8766，再 node p2_ui_test.js（SHOTS=目录 可顺手截图）
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const SHOTS = process.env.SHOTS || '';
const results = []; const ok = (name, cond, info = '') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1366, height: 768}});
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const boot = async () => { await page.goto(URL); await page.waitForFunction(() => window.__whGame && window.__whGame.ready()); };
  await boot(); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('wh-fog', 'off'); localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); }); await boot();
  const E = (f, a) => page.evaluate(f, a), pane = () => page.innerText('#pane'), shot = async n => { if (SHOTS) await page.screenshot({path: `${SHOTS}/${n}.png`}); };
  const toSetup = async (btn, pre) => { await E(() => { document.querySelector('#lobby').hidden = false; }); await page.click('[data-go="scn"]').catch(() => {}); await page.click('.sc[data-scn=""]'); await page.click('.opt[data-ver="classic0"]'); if (pre) await pre(); await page.click(btn); };

  // ---- 1. 开始页 ----
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn=""]'); await page.click('.opt[data-ver="classic0"]');
  ok('开始页：经典版写“部署和调度”，副题提到开局部署', /部署和调度/.test(await page.innerText('#c0Desc')) && /开局自己部署/.test(await page.innerText('#c0Tag')));
  ok('开始页：人机入口说明电脑适配情况', await E(() => !document.querySelector('#aiNote').hidden && /提防反击/.test(document.querySelector('#aiNote').textContent)));
  await page.click('.opt[data-ver="classic"]');
  ok('开始页：选增强版时不出这句', await E(() => document.querySelector('#aiNote').hidden));
  await page.click('.opt[data-ver="classic0"]');
  ok('开始页：让分可选 日方让1—5、中方让1—5', await E(() => document.querySelector('#vsHandi').options.length === 11));
  await page.keyboard.press('?'); await page.waitForTimeout(150);
  const ref0 = await page.innerText('#refbox .card');
  ok('开始页速查：有开局部署、新计分（12-13 起：国损÷2、日损÷2、4个师团突然胜利）', /开局部署（只在开局/.test(ref0) && /占城和抢时间为主/.test(ref0) && /汉口8/.test(ref0) && /中方损失 ÷ 2 − 日方损失 ÷ 2/.test(ref0) && /日方4个师团被消灭/.test(ref0) && /长江依次打通/.test(ref0));
  await page.keyboard.press('Escape');

  // ---- 2. 同机对打：开局部署 ----
  await page.selectOption('#vsHandi', '3'); await page.click('#btnHot');
  await page.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.st.setup0);
  await page.waitForTimeout(300);
  ok('开局先进“中方：开局部署”', /开局部署/.test(await page.innerText('#tinfo')) && /轮到你（中方）/.test(await page.innerText('#whoChip')));
  const p0 = await pane();
  ok('部署面板：五条要求都打勾', (p0.match(/✓/g) || []).length === 5 && !/✗/.test(p0), (p0.match(/✓[^\n]+/g) || []).join(' '));
  ok('部署面板：同机提醒日方别看', /请日方先别看屏幕/.test(p0));
  ok('部署面板：十个防区按名字分组', ['安庆外围', '长江北岸', '田家镇要塞', '长江南岸', '南浔线', '武汉卫戍', '大别山北麓与信阳'].every(k => p0.includes(k)));
  ok('部署面板：没调整时“恢复默认摆法”是灰的', await E(() => document.querySelector('#pane [data-do="depreset"]').disabled && !document.querySelector('#pane [data-do="end"]').disabled));
  ok('史实复核：马当守军叫第16军，武汉卫戍有第28师', await E(() => { const g = __whGame.g; return g.unit('C72').name === '第16军' && g.unit('C72').loc === '3226' && g.unit('C16').name === '第28师' && g.unit('C74').q === '甲' && g.unit('C42').q === '乙'; }));
  await shot('p2-ui-01-部署面板');
  // 固定的部队
  await E(() => { const W = __whGame; W.clickHex(null); W.clickHex('1927', 'C2'); }); await page.waitForTimeout(150);
  ok('第2军位置固定：没有可去的格，并说明原因', await E(() => Object.keys(__whGame.ui.opts).length === 0) && /开局位置固定/.test(await pane()));
  // 选一支能挪的
  const sel = await E(() => { const W = __whGame, g = W.g; W.clickHex(null); document.querySelector('#pane .it[data-pick="C78"]').click(); const o = Object.keys(W.ui.opts); return {n: o.length, zone: g.deployZone(g.unit('C78')).length, north: o.filter(h => WH.bank_side && WH.bank_side(h) === 'N').length, to: o.find(h => !g.occ(h).length && h !== '3226' && h !== '2829'), dash: document.querySelectorAll('#lOpt polygon[stroke-dasharray="0.8 0.8"]').length, lit: document.querySelectorAll('#lOpt .optHex').length}; });
  ok('选中第78军：防区描边、可摆的格亮起', sel.n > 5 && sel.dash === sel.zone && sel.lit === sel.n, JSON.stringify(sel));
  ok('选中说明写了防区名', /防区：长江南岸/.test(await pane()));
  await shot('p2-ui-02-选中看防区');
  ok('拖得动（能拿起来）', await E(() => !!document.querySelector('#lPcs .pc[data-id="C78"], #lFan .pc[data-id="C78"]')));
  await E(h => __whGame.clickHex(h), sel.to); await page.waitForTimeout(200);
  ok('挪过去了，面板标“已挪”，可以恢复默认', await E(h => __whGame.g.unit('C78').loc === h && __whGame.g.deployChanged() === 1, sel.to) && /已挪/.test(await pane()) && await E(() => !document.querySelector('#pane [data-do="depreset"]').disabled));
  ok('没有留下移动标记和战报', await E(() => !__whGame.g.unit('C78').moved && !__whGame.g.st.log.some(e => /第78军/.test(e.text))));
  // 点防区外的空格
  await E(() => { const W = __whGame, g = W.g; W.clickHex(null); W.clickHex(g.unit('C78').loc, 'C78'); const out = Object.keys(WH.TERR).find(h => WH.land(h) && !W.ui.opts[h] && !g.st.units.some(u => u.loc === h)); W.clickHex(out); }); await page.waitForTimeout(150);
  ok('点防区外：提示只能摆在亮起的格', /只能摆在亮起的格/.test(await E(() => document.querySelector('#toasts').textContent)));
  // 看范围
  await page.click('#pane [data-do="depzone"][data-arg="9"]'); await page.waitForTimeout(450);
  ok('“看范围”：描出武汉卫戍的防区', await E(() => document.querySelectorAll('#lOpt polygon[stroke-dasharray="0.8 0.8"]').length === WH.depZone({id: '', group: 9}).length && __whGame.ui.depZ === 9));
  // 把汉阳唯一的守军挪走
  const hy = await E(() => { const W = __whGame, g = W.g, u = g.occ('0620', 'C')[0]; W.clickHex(null); W.clickHex('0620', u.id); const to = Object.keys(W.ui.opts).find(h => h !== '0620'); W.clickHex(to); return {id: u.id, to}; }); await page.waitForTimeout(200);
  const p1 = await pane();
  ok('汉阳没人：清单打叉，开局按钮变灰，写明原因', /✗ 汉阳至少1步（现有0）/.test(p1) && /还不能开局：汉阳至少要留1步守军/.test(p1) && await E(() => document.querySelector('#pane [data-do="end"]').disabled));
  await page.click('#btnEnd'); await page.waitForTimeout(200);
  ok('顶栏“结束阶段”也结束不了', await E(() => __whGame.g.ph === 'C-setup') && /还不能开局/.test(await E(() => document.querySelector('#toasts').textContent)));
  await shot('p2-ui-03-汉阳没人不能开局');
  await page.click('#btnUndo'); await page.waitForTimeout(200);
  ok('撤销一步：汉阳守军回来', await E(() => __whGame.g.occ('0620', 'C').length === 1 && __whGame.g.deployChanged() === 1));
  await page.click('#pane [data-do="depreset"]'); await page.waitForTimeout(200);
  ok('恢复默认摆法', await E(() => __whGame.g.deployChanged() === 0 && __whGame.g.unit('C78').loc === '3128'));
  await page.click('#pane [data-do="end"]'); await page.waitForTimeout(200);
  ok('没调整就点开局：先提醒一次', await E(() => __whGame.g.ph === 'C-setup') && /要按默认摆法（史实开局）开始/.test(await E(() => document.querySelector('#toasts').textContent)));
  await page.click('#pane [data-do="end"]');
  await page.waitForFunction(() => window.__whGame.actor() === 'J');
  ok('开局：日方先走，战报记“按默认部署开局”', await E(() => __whGame.g.ph === 'J-res' && !__whGame.g.st.setup0 && __whGame.g.st.deployed === 0 && __whGame.g.st.log.some(e => /按默认部署开局/.test(e.text))));

  // ---- 3. 计分面板 ----
  await page.click('.tabs button[data-tab="vp"]'); await page.waitForTimeout(150);
  const vp = await pane();
  ok('胜负页：让分（中方让3分）+3', /让分（中方让3分）\s*\+3/.test(vp));
  ok('胜负页：开局 安庆4 − 保全7 + 让分3 = 0', /当前胜利点\s*0/.test(vp) && /日方控制的胜利地点\s*\+4/.test(vp) && /最多−7）\s*-7/.test(vp), vp.split('\n').slice(0, 3).join(' '));
  ok('胜负页：国军损失÷2、日军损失÷2，地点表是新分值、4个师团突然胜利', /国军永久损失\d+步 ÷ 2|÷ 2/.test(vp) && /突然胜利：日方4个师团/.test(vp) && /日方永久损失0步 ÷ 2/.test(vp) && /汉口 \d{4}\s*8分/.test(vp) && /马当 \d{4}\s*3分/.test(vp) && /九江 \d{4}\s*6分/.test(vp));
  ok('胜负页：限期表三行，保全表列出七个甲级军', /九江\s*第8回合结束前/.test(vp) && /田家镇\s*第16回合结束前/.test(vp) && /信阳\s*第18回合结束前/.test(vp) && ['第2军', '第54军', '第52军', '第18军', '第8军', '第74军', '第71军'].every(k => vp.includes(k)) && /现在算 7 个/.test(vp));
  await shot('p2-ui-04-胜负页');
  ok('地图上汉口的分值小印是8', await E(() => [...document.querySelectorAll('#lNames .vpn')].some(e => e.textContent === '8') && ![...document.querySelectorAll('#lNames .vpn')].some(e => e.textContent === '1')));
  await page.click('.tabs button[data-tab="act"]');

  // ---- 4. 挨过打仍可反击；刚登陆不能打要塞 ----
  const land = await E(() => { const W = __whGame, g = W.g, st = g.st;
    // 摆一个局面：日方第11军战斗阶段，波田支队刚登陆在马当旁边
    const hata = g.units.filter(u => u.side === 'J' && u.kind === 'unit' && /^JHATA/.test(u.id)); const nb = WH.nbrs('3226').find(h => WH.TERR[h] && WH.land(h) && !WH.yz('3226', h) && !g.occ(h).length);   // 和马当同岸的空格
    for (const u of hata) { u.loc = nb; u.landed = false; u.moved = true; }
    st.seq = ['J-combat|11军', 'C-move', 'C-combat', 'end']; st.pi = 0; st.entered = false; g.index(); W.drive();
    const walk = g.attackers('J', '3226').length;   // 走陆路来的：能打
    for (const u of hata) u.landed = true; W.render();
    return {nb, ph: g.ph, walk, tg: g.attackers('J', '3226').length, bar: g.landBar(hata[0], '3226')}; });
  await page.waitForTimeout(300);
  const pj = await pane();
  ok('刚登陆的波田支队不能打马当要塞', land.ph === 'J-combat|11军' && land.walk > 0 && land.bar === true && land.tg === 0, JSON.stringify(land));
  ok('面板说明是谁、哪座要塞、下一回合可以', /刚登陆的部队这一回合不能打要塞：.*波田.*（马当）.*下一回合可以/.test(pj.replace(/\n/g, ' ')), (pj.match(/刚登陆[^\n]+/) || [''])[0]);
  await E(() => { const d = document.querySelector('#pane details.help'); if (d) d.open = true; });
  ok('日方战斗说明提到登陆当回合不能打要塞', /刚登陆的部队这一回合不能打要塞/.test(await page.innerText('#pane details.help')));
  await shot('p2-ui-05-刚登陆不能打要塞');
  // 中方战斗：挨过打的第16军照样能打
  const ca = await E(() => { const W = __whGame, g = W.g, st = g.st, u = g.unit('C72'); u.hit = true; u.temp = 1;
    st.seq = ['C-combat', 'end']; st.pi = 0; st.entered = false; g.index(); W.drive(); W.render();
    const t = g.units.find(x => x.side === 'J' && /^JHATA/.test(x.id)).loc; W.clickHex(null); W.clickHex('3226', 'C72');
    return {ph: g.ph, can: g.attackers('C', t).some(x => x.id === 'C72'), fought: !!u.fought, t}; });
  await page.waitForTimeout(250);
  ok('被日军打过的部队（挨过打）可以进攻', ca.ph === 'C-combat' && ca.can && !ca.fought, JSON.stringify(ca));
  ok('部队卡标“本回合挨过打（还能反击，回合末不恢复）”', /本回合挨过打（还能反击，回合末不恢复）/.test(await pane()));
  await E(() => { const d = document.querySelector('#pane details.help'); if (d) d.open = true; });
  ok('中方战斗说明写明照样可以反击', /被日军打过的部队照样可以反击/.test(await page.innerText('#pane details.help')));
  ok('部队档案：第16军写李韫珩，不写川军', await E(() => { const t = document.querySelector('#pane .doss') ? document.querySelector('#pane .doss').textContent : ''; return /李韫珩/.test(t) && !/川军/.test(t); }));
  await shot('p2-ui-06-挨过打仍可反击');
  await page.keyboard.press('?'); await page.waitForTimeout(150);
  const ref = await page.innerText('#refbox .card');
  ok('对局中速查：反击、登陆与要塞、部队复核、新计分', /照样可以在中方战斗阶段进攻/.test(ref) && /不能进攻要塞格/.test(ref) && /第74军改为甲级/.test(ref) && /限期分/.test(ref) && /保全分/.test(ref) && !/增强版/.test(ref));
  await page.keyboard.press('Escape');

  // ---- 5. 人机模式 ----
  await page.click('#btnMenu'); await page.waitForTimeout(200);
  await toSetup('#btnAI', async () => { await page.selectOption('#aiSide', 'J'); });
  await page.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.sess.mode === 'ai');
  ok('我执日方：电脑中方按默认部署，直接轮到日方', await E(() => __whGame.g.ph === 'J-res' && __whGame.g.st.deployed === 0 && !__whGame.g.st.setup0 && !__whGame.g.st.opts.handi));
  await page.click('#btnMenu'); await page.waitForTimeout(200);
  await toSetup('#btnAI', async () => { await page.selectOption('#aiSide', 'C'); });
  await page.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.sess.mode === 'ai' && window.__whGame.g.st.setup0);
  const pa = await pane();
  ok('我执中方：先摆部署，没有“别看屏幕”这句', /部署完成，开局/.test(pa) && !/别看屏幕/.test(pa));

  // ---- 6. 老存档（第一期的局）照原规则 ----
  const old = await E(() => { const W = __whGame; const st = WH.Game.create({ver: 'classic0', ctrl: {J: 'human', C: 'human'}, opts: {p2: false}, seed: 5}).st;
    localStorage.setItem('wh-play-hot', JSON.stringify({sess: {mode: 'hot', sides: ['J', 'C']}, st})); return {p2: !!st.opts.p2, seq0: st.seq[0]}; });
  await boot(); await page.click('[data-resume="hot"]'); await page.waitForFunction(() => window.__whGame.actor() === 'J');
  await page.click('.tabs button[data-tab="vp"]'); await page.waitForTimeout(150);
  const vpo = await pane();
  ok('老存档：没有部署阶段，计分还是老办法', old.p2 === false && /÷ 3/.test(vpo) && !/限期攻占/.test(vpo) && !/保全/.test(vpo) && /汉口 \d{4}\s*4分/.test(vpo) && await E(() => __whGame.g.unit('C72').name === '第72军'), vpo.split('\n').slice(0, 4).join(' '));
  await page.keyboard.press('?'); await page.waitForTimeout(150);
  const refo = await page.innerText('#refbox .card');
  ok('老存档速查：不出第二期的内容', !/开局部署（只在开局/.test(refo) && /中方损失 ÷ 3/.test(refo) && !/保全分/.test(refo));
  await page.keyboard.press('Escape');

  // ---- 7. 短剧本：部署和战斗规则照新的，计分不变 ----
  await page.click('#btnMenu'); await page.waitForTimeout(200);
  await page.click('[data-go="scn"]'); await page.click('.sc[data-scn="jj"]'); await page.click('.opt[data-ver="classic0"]'); await page.selectOption('#vsHandi', '0'); await page.click('#btnHot');
  await page.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.st.setup0 && window.__whGame.g.st.scen === 'jj');
  const pjj = await pane();
  ok('短剧本：有部署阶段，要求只有马当、湖口', /✓ 马当至少1步/.test(pjj) && /✓ 湖口至少1步/.test(pjj) && !/汉口至少/.test(pjj));
  await page.click('.tabs button[data-tab="vp"]'); await page.waitForTimeout(150);
  ok('短剧本：计分不变', !/限期攻占/.test(await pane()) && !/保全/.test(await pane()));
  ok('页面没有脚本错误', !errors.length, errors.slice(0, 3).join(' | '));

  for (const [s, n, i] of results) console.log(`${s}  ${n}${i ? '  ' + i : ''}`);
  const f = results.filter(r => r[0] === 'FAIL').length; console.log(`${results.length - f}/${results.length} 通过`);
  await browser.close(); process.exit(f ? 1 : 0);
})().catch(e => { for (const [s, n, i] of results) console.log(`${s}  ${n}${i ? '  ' + i : ''}`); console.error(e); process.exit(1); });
