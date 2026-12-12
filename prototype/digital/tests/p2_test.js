// 整改第二期（双人对战·规则与计分）：放开反击、登陆当回合不能打要塞、新计分、开局部署、让分、史实复核。纯引擎测试：node p2_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
const RULES = JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8'));
WH.init(RULES);
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 21, ver: 'classic0', ctrl: {J: 'human', C: 'human'}}, o));
const run = g => { for (let i = 0; i < 5000; i++) if (g.step() !== 'progress') break; };
const put = (g, id, h) => { const u = g.unit(id); u.loc = h; g.index(); return u; };
// 一路结束阶段直到 pred 为真（坚守、扣步、推进一律选最省事的）
const goto = (g, pred, max = 200) => { for (let i = 0; i < max && !pred(g) && !g.st.result; i++) { const o = g.owner(); if (!o) { run(g); continue; } const P = g.st.pending;
  if (P && P.kind === 'loss') g.doLoss(o, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(o, false); else if (P && P.kind === 'advance') g.doAdvance(o, []); else g.doEnd(o); run(g); } };

// ---------- 开关 ----------
{ const g = mk(); run(g);
  t('经典版新开局默认带第二期规则', g.p2() && g.st.opts.p2 === true);
  const g0 = mk({opts: {p2: false}}); run(g0);
  t('开关关掉：没有部署阶段，直接到日方预备', !g0.p2() && g0.ph === 'J-res' && !g0.st.opts.p2, g0.ph);
  const ge = WH.Game.create({seed: 1, ver: 'classic', ctrl: {J: 'human', C: 'human'}}); run(ge);
  t('增强版不受影响', !ge.p2() && ge.ph === 'J-res');
  const gc = WH.Game.create({seed: 1, ver: 'cards', ctrl: {J: 'human', C: 'human'}}); run(gc);
  t('卡牌版不受影响', !gc.p2() && gc.ph === 'J-res');
  const old = mk({opts: {p2: false}}); const st = JSON.parse(JSON.stringify(old.st)); const g2 = new WH.Game(st);
  t('旧存档（没有这项）按旧规则', !g2.p2() && WH.Game.bandsOf(st).join() === WH.CAL.bandsC2.join());
}

// ---------- 规8 开局部署 ----------
{ const g = mk(); run(g);
  t('第1回合之前先停在中方开局部署', g.ph === 'C-setup' && g.owner() === 'C' && g.st.turn === 1, g.ph);
  t('日方这时不能操作', typeof g.doEnd('J') === 'string');
  const u13 = g.unit('C13'), z = g.deployZone(u13);
  t('第13军（长江南岸防区）能摆到马当', g.deployOptions(u13).includes('3226') && z.includes('3226'));
  t('长江南岸防区不含北岸的格', z.every(h => WH.bank_side(h) === 'S'), z.length + ' 格');
  t('长江北岸防区不含南岸的格', g.deployZone(g.unit('C44')).every(h => WH.bank_side(h) === 'N'));
  t('越区被拒：第13军摆不到德安', typeof g.doMove('C', 'C13', '2334') === 'string' && u13.loc === '2530');
  t('第2军、第54军固定不动', g.deployOptions(g.unit('C2')).length === 0 && g.deployOptions(g.unit('C54')).length === 0);
  t('第1军只能在信阳周围2格', g.deployZone(g.unit('C1')).every(h => WH.dist(h, '0402') <= 2) && g.deployZone(g.unit('C1')).length > 5);
  t('第45军只能在罗山、潢川周围', g.deployZone(g.unit('C45')).every(h => WH.dist(h, '0902') <= 2 || WH.dist(h, '1503') <= 2));
  t('日军部队不能摆', Object.keys(g.moveOptions(g.unit('J6'))).length === 0);
  t('摆过去成功，不算移动、不留行军轨迹', g.doMove('C', 'C13', '3226') === null && u13.loc === '3226' && !u13.moved && g.st.moves.length === 0);
  // 超堆叠：马当是要塞，最多3支、10步
  g.doMove('C', 'C98', '3226');
  t('超过3支部队被拒', typeof g.doMove('C', 'C12', '3226') === 'string' && g.unit('C12').loc === '2829', g.occ('3226').map(u => u.name).join('、'));
  // 少于最低兵力：把湖口的守军都挪走
  g.doMove('C', 'C12', '2830');
  const e = g.doEnd('C');
  t('湖口没有守军时不能开局', typeof e === 'string' && /湖口/.test(e), String(e));
  t('这时仍停在部署阶段', g.ph === 'C-setup');
  // 日方视角：看到的还是默认摆法
  const vj = WH.fogView(g.st, 'J'), vc = WH.fogView(g.st, 'C'), vs = WH.fogView(g.st, null);
  const loc = (v, id) => v.units.find(u => u.id === id).loc;
  t('中方没摆完：日方看到的是默认摆法', loc(vj, 'C13') === '2530' && loc(vj, 'C12') === '2829' && loc(vj, 'C98') === '2230');
  t('观战的也看不到', loc(vs, 'C13') === '2530');
  t('中方自己看到的是实际摆法', loc(vc, 'C13') === '3226' && loc(vc, 'C12') === '2830');
  t('没有战报泄露摆法', !g.st.log.some(e => /第13军|第98军|第12军/.test(e.text)));
  // 恢复默认
  t('恢复默认摆法', g.doDeployReset('C') === null && g.unit('C13').loc === '2530' && g.unit('C12').loc === '2829' && g.deployChanged() === 0);
  g.doMove('C', 'C13', '3226');
  const act0 = g.unit('C18').active; g.doMove('C', 'C18', '2335');
  t('未激活的部队摆到哪里都还是未激活', act0 === false && g.unit('C18').active === false && g.unit('C18').loc === '2335');
  t('部署完成后进入第1回合日方预备', g.doEnd('C') === null && (run(g), g.ph === 'J-res') && g.st.turn === 1 && !g.st.setup0, g.ph);
  t('记下这局是自己摆的', g.st.deployed === 2 && /完成开局部署/.test(g.st.log.map(e => e.text).join('|')), String(g.st.deployed));
  t('摆完后日方看到实际摆法', loc(WH.fogView(g.st, 'J'), 'C13') === '3226');
  t('部署阶段过后不能再摆', Object.values(g.moveOptions(g.unit('C13'))).every(o => o.how !== 'deploy'));
  const d = mk(); run(d); d.doEnd('C'); run(d);
  t('不想摆直接结束：按默认部署开局', d.ph === 'J-res' && d.st.deployed === 0 && d.unit('C13').loc === '2530');
  const a = mk({ctrl: {J: 'human', C: 'ai'}}); a.ai.C = new WHAI.ChinaAI('normal'); run(a);
  t('电脑执中方：不改部署，直接开局', a.ph === 'J-res' && a.st.deployed === 0 && !a.st.setup0, a.ph);
  const j = mk({scen: 'jj'}); run(j);
  t('短剧本也有部署阶段，只查马当、湖口', j.ph === 'C-setup' && j.deployLacks().length === 0 && j.doEnd('C') === null);
}

// ---------- 规1 放开反击 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  goto(g, x => /^J-move/.test(x.ph));
  // 摆一个局面：第6师团一旅在潜山东侧打第20军（移动阶段摆好，免得战斗阶段因为没目标被自动跳过）
  const j = put(g, 'J6', '3320'), c = g.unit('C20'); put(g, 'C146', '3018');   // 第20军独守潜山 3219
  j.moved = true; goto(g, x => /^J-combat/.test(x.ph));
  g.unit('J6').fought = false; c.temp = 0;
  const att = g.attackers('J', '3219').map(u => u.id);
  t('日军能进攻潜山', att.includes('J6'), att.join());
  g.doAttack('J', '3219', ['J6'], {}); run(g);
  for (let i = 0; i < 5 && g.st.pending; i++) { const P = g.st.pending; if (P.kind === 'hold') g.doHold(P.side, true); else if (P.kind === 'loss') g.doLoss(P.side, P.ids[0]); else g.doAdvance(P.side, []); run(g); }
  if (c.loc === '3219' && c.steps > 0) {
    t('挨过打的中方部队标“挨过打”，不标“打过”', c.hit === true && c.fought === false);
    c.temp = 1;
    goto(g, x => x.ph === 'C-combat');
    put(g, 'J6', '3320');   // 保证日军还在旁边
    t('到中方战斗阶段，挨过打的部队仍可进攻', g.attackers('C', '3320').some(u => u.id === 'C20'), g.ph);
    goto(g, x => x.st.turn === 2 && x.ph === 'J-res');
    t('挨过打的部队当回合不恢复临时步', c.temp === 1 || c.steps === 0, 'temp=' + c.temp);
    t('新回合清掉“挨过打”', !c.hit);
  } else { t('（第20军没守住，换种子）', false, c.loc); }
  // 旧规则对照
  const o = mk({opts: {p2: false}}); run(o); goto(o, x => /^J-combat/.test(x.ph));
  put(o, 'J6', '3320'); put(o, 'C146', '3018'); o.unit('J6').fought = false;
  o.doAttack('J', '3219', ['J6'], {}); run(o);
  for (let i = 0; i < 5 && o.st.pending; i++) { const P = o.st.pending; if (P.kind === 'hold') o.doHold(P.side, true); else if (P.kind === 'loss') o.doLoss(P.side, P.ids[0]); else o.doAdvance(P.side, []); run(o); }
  const c0 = o.unit('C20');
  t('开关关掉时照旧：挨过打就算打过', c0.loc !== '3219' || c0.fought === true);
}

// ---------- 规4 登陆当回合不能打要塞 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  goto(g, x => /^J-move/.test(x.ph));
  const hata = g.unit('JHATA'), dests = g.moveOptions(hata);
  const beach = WH.nbrs('3226').find(h => dests[h] && dests[h].how === 'river' && !WH.yz(h, '3226'));
  t('波田支队能在马当旁边登陆', !!beach, String(beach));
  g.doMove('J', 'JHATA', beach); run(g);
  t('登陆了', hata.landed === true && hata.loc === beach);
  goto(g, x => /^J-combat/.test(x.ph));
  t('登陆当回合不能进攻要塞格（马当）', !g.attackers('J', '3226').some(u => u.id === 'JHATA') && g.landBar(hata, '3226'));
  t('进攻指令被拒', typeof g.doAttack('J', '3226', ['JHATA'], {}) === 'string');
  // 同一回合打旁边的非要塞格不受限
  const c78 = g.unit('C78'); const open = WH.nbrs(beach).find(h => WH.land(h) && !WH.yz(h, beach) && !(h in WH.FORT) && !g.occ(h).length);
  if (open) { put(g, 'C78', open); t('登陆当回合可以打非要塞格', g.attackers('J', open).some(u => u.id === 'JHATA'), open); } else t('（找不到空格）', false);
  goto(g, x => x.st.turn === 2 && /^J-combat/.test(x.ph));
  if (hata.loc === beach && g.occ('3226', 'C').length) t('下一回合可以打马当', g.attackers('J', '3226').some(u => u.id === 'JHATA'));
  else t('下一回合可以打马当（局面变了，查标记）', hata.landed === false);
  // 溯江攻势不加在要塞上
  const sup = {nav_a: 1}, o1 = g.odds([hata], '3226', sup);
  t('溯江攻势不加在要塞上', g.st.turn <= 4 && !o1.sh.some(x => x[0] === '溯江攻势'), JSON.stringify(o1.sh));
  put(g, 'C78', '3128'); put(g, 'JHATA', WH.nbrs('3128').find(h => WH.land(h) && !WH.yz(h, '3128') && !g.occ(h, 'C').length));
  const o2 = g.odds([hata], '3128', sup);
  t('打非要塞格仍有溯江攻势', o2.sh.some(x => x[0] === '溯江攻势'), JSON.stringify(o2.sh));
  const o = mk({opts: {p2: false}}); run(o); goto(o, x => /^J-move/.test(x.ph)); o.doMove('J', 'JHATA', beach); run(o); goto(o, x => /^J-combat/.test(x.ph));
  t('开关关掉时照旧：登陆当回合能打马当', o.attackers('J', '3226').some(u => u.id === 'JHATA'));
}

// ---------- 规3 计分（第二期的换算；12-12 起新开的局另有 p5 计分，见 p5_test.js）----------
{ const P = RULES.p2, g = mk({opts: {p5: false}}); run(g); g.doEnd('C'); run(g);
  const p0 = g.vpParts();
  t('地点分加倍：开局安庆4分', p0.loc === 4 && g.vpTable()['0619'] === 8 && g.vpTable()['3226'] === 2);
  t('地点分表每一项都是旧表的两倍', Object.keys(WH.VP).every(h => P.vp[h] === 2 * WH.VP[h]));
  t('开局保全分：7支甲级军都在，日方−7', p0.keep === -7 && p0.total === 4 - 7, JSON.stringify(p0));
  const A = g.units.filter(u => u.side === 'C' && u.q === '甲').map(u => u.id).sort();
  t('甲级军名单：2、8、18、52、54、71、74军', A.join() === ['C18', 'C2', 'C52', 'C54', 'C71', 'C74', 'C8'].sort().join(), A.join());
  g.st.lossC = 14; t('歼敌5步1分', g.vpParts().closs === 2);
  g.st.lossC = 0;
  // 保全分：减到1步、断补给、被消灭都不算
  g.unit('C74').steps = 1; t('甲级军只剩1步不算保全', g.vpParts().keep === -6);
  g.unit('C74').steps = 2;
  g.unit('C8').loc = 'REBUILD'; g.index(); t('不在图上不算保全', g.vpParts().keep === -6); put(g, 'C8', '2334');
  // 断补给：把第71军孤零零放到安庆以东的日军后方
  put(g, 'C71', '3905'); t('断补给不算保全', !g.supply('C').has('3905') ? g.vpParts().keep === -6 : true, String(g.supply('C').has('3905'))); put(g, 'C71', '2307');
  // 分出去的师一起算
  goto(g, x => x.ph === 'C-move'); const u18 = put(g, 'C18', '2335'); u18.active = true;
  g.doSplit('C', 'C18', 'div'); t('军分出一个师，合计仍不少于2步：照算', g.unit('C18').steps === 2 && g.vpParts().keep === -7, String(g.vpParts().keep));
  // 限期分
  g.st.events['九江'] = 8; t('九江第8回合拿下：限期分+2', g.vpParts().time === 2);
  g.st.events['九江'] = 9; t('九江第9回合才拿下：没有限期分', g.vpParts().time === 0);
  g.st.events['九江'] = 7; g.st.events['田家镇'] = 16; g.st.events['信阳'] = 18; t('三处都按期：+6', g.vpParts().time === 6);
  g.st.events['信阳'] = 19; t('信阳第19回合：只剩+4', g.vpParts().time === 4);
  // 让分
  const h = mk({opts: {handi: 3, p5: false}}); run(h); t('让分：日方+3计入总分', h.vpParts().handi === 3 && h.vpParts().total === p0.total + 3);
  const h2 = mk({opts: {handi: -2, p5: false}}); run(h2); t('让分：让给中方记负数', h2.vpParts().total === p0.total - 2);
  t('不让分时没有这一项', !('handi' in p0));
  t('胜负线取第二期的', WH.Game.bandsOf(g.st).join() === P.bands.join(), P.bands.join('/'));
  const o = mk({opts: {p2: false}}); run(o); const q = o.vpParts();
  t('开关关掉时照旧计分', q.loc === 2 && !('keep' in q) && !('time' in q) && q.total === 2);
  const j = mk({scen: 'jj'}); run(j); j.doEnd('C'); run(j); const pj = j.vpParts();
  t('短剧本计分暂不改', !('keep' in pj) && !('time' in pj), JSON.stringify(pj));
}

// ---------- 规7 史实复核 ----------
{ const g = mk(); run(g);
  t('第74军甲级、第42军乙级，数值都是2-2-7', g.unit('C74').q === '甲' && g.unit('C42').q === '乙' && [g.unit('C74'), g.unit('C42')].every(u => u.a === 2 && u.d === 2 && u.m === 7));
  t('马当守军改称第16军', g.unit('C72').name === '第16军' && g.unit('C72').loc === '3226' && g.unit('C72').steps === 2);
  t('武汉卫戍原“第16军”改称第28师，没有重名', g.unit('C16').name === '第28师' && g.units.filter(u => u.name === '第16军').length === 1);
  const o = mk({opts: {p2: false}});
  t('开关关掉时番号、评级照旧', o.unit('C74').q === '乙' && o.unit('C42').q === '甲' && o.unit('C72').name === '第72军');
}

// ---------- 电脑对打不会卡住 ----------
{ let bad = 0, sud = 0; const N = 12;
  for (let i = 0; i < N; i++) { const g = WH.Game.create({seed: 3000 + i, ver: 'classic0', ctrl: {J: 'ai', C: 'ai'}}); g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI(i % 2 ? 'bold' : 'normal');
    let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') { bad++; break; }
    if (!g.st.result) bad++; else if (g.st.result.sudden) sud++;
    if (g.st.result && g.st.result.vp !== g.vpParts().total) bad++; }
  t(`电脑对打${N}局都能打完，终局分与分项一致`, bad === 0, `突然胜利 ${sud} 局`);
}
console.log(`\n${ok}/${n} 通过`); process.exit(ok === n ? 0 : 1);
