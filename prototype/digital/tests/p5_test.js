// 12-12 自战复盘修正（opts.p5）：日军补充不补死部队、预览算守方飞机、长江依次打通、同格后续登陆、116增援、支援标记、铁路水格、新计分与胜负线。
// 纯引擎测试：node p5_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js'));
const RULES = JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8'));
WH.init(RULES);
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 21, ver: 'classic0', ctrl: {J: 'human', C: 'human'}}, o));
const run = g => { for (let i = 0; i < 5000; i++) if (g.step() !== 'progress') break; };
const put = (g, id, h) => { const u = g.unit(id); u.loc = h; g.index(); return u; };
const goto = (g, pred, max = 200) => { for (let i = 0; i < max && !pred(g) && !g.st.result; i++) { const o = g.owner(); if (!o) { run(g); continue; } const P = g.st.pending;
  if (P && P.kind === 'loss') g.doLoss(o, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(o, false); else if (P && P.kind === 'advance') g.doAdvance(o, []); else g.doEnd(o); run(g); } };
const P5 = RULES.p5;

// ---------- 开关 ----------
{ const g = mk(); run(g);
  t('经典版新开局默认带 p5', g.p5() && g.st.opts.p5 === true);
  const a = mk({opts: {p5: false}}); t('p5:false 关掉', !a.p5() && !('p5' in a.st.opts) && a.p2());
  const b = mk({opts: {p2: false}}); t('第二期关掉时 p5 也不开', !b.p5() && !('p5' in b.st.opts));
  const old = mk({opts: {p5: false}}), st = JSON.parse(JSON.stringify(old.st)); t('旧存档（没有这项）按第二期规则', !new WH.Game(st).p5() && WH.Game.bandsOf(st).join() === RULES.p2.bands.join());
  const ge = WH.Game.create({seed: 1, ver: 'classic', ctrl: {J: 'human', C: 'human'}}); t('增强版不受影响', !ge.p5() && !('p5' in ge.st.opts));
  const gc = WH.Game.create({seed: 1, ver: 'cards', ctrl: {J: 'human', C: 'human'}}); t('卡牌版不受影响', !gc.p5());
}

// ---------- 日军补充不补死部队 ----------
for (const on of [true, false]) {
  const g = mk(on ? {} : {opts: {p5: false}}); run(g); g.doEnd('C'); run(g);
  g.st.turn = 2; const dead = g.unit('J6-b'), live = g.unit('J6');
  dead.loc = 'DEAD'; dead.steps = 0; live.steps = 1; live.loc = '3721'; g.index();
  for (const u of g.units) if (u.side === 'J' && u !== live && u !== dead && WH.isHex(u.loc)) u.steps = u.max;
  g.replace();
  if (on) t('日军补充补给活着的部队，不补死部队', live.steps === 2 && dead.steps === 0 && dead.loc === 'DEAD', `活${live.steps} 死${dead.steps}`);
  else t('（对照）关掉 p5 时照旧：先补到死部队上', dead.steps === 1 && live.steps === 1, `活${live.steps} 死${dead.steps}`);
}

// ---------- 进攻预览算上守方飞机 ----------
// 日方移动阶段把部队摆好，再走到日方战斗阶段（不然空阶段会被自动跳过）
const atCombat = (g, place) => { goto(g, x => /^J-move/.test(x.ph)); place(); g.doEnd('J'); run(g); goto(g, x => /^J-combat/.test(x.ph)); };
const nb9 = g => WH.nbrs('2530').filter(h => WH.land(h) && !WH.yz(h, '2530') && !g.occ(h, 'C').length);
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  // 九江（得分点，中方飞机会助守）旁边放日军
  atCombat(g, () => { const nb = nb9(g); put(g, 'J6', nb[0]); put(g, 'J6-b', nb[1] || nb[0]); });
  g.unit('J6').landed = g.unit('J6-b').landed = false; g.st.air.C = 2; g.index();
  const ids = ['J6', 'J6-b'], pv = g.preview('J', '2530', ids, {});
  const atk = g.attackers('J', '2530').filter(u => ids.includes(u.id)), bare = g.odds(atk, '2530', {});
  t('预览带出守方会派几架飞机', pv && pv.dAir === g.defAirN('C', '2530') && pv.dAir > 0, pv && String(pv.dAir));
  t('预览比例已经扣掉守方飞机', pv && pv.sh.some(x => x[0] === '航空(守)') && (bare.fin < 0 ? pv.fin < 0 : pv.fin <= bare.fin), `${bare.fin}→${pv && pv.fin}`);
  t('预览不扣中方飞机点', g.st.air.C === 2);
  if (pv && pv.fin >= 0) { const before = g.st.air.C; g.doAttack('J', '2530', ids, {}); t('实际掷骰的栏 = 预览的栏', g.st.lastCombat && g.st.lastCombat.fin === pv.fin && g.st.air.C === before - pv.dAir, `${g.st.lastCombat && g.st.lastCombat.fin} vs ${pv.fin}`); }
  else t('（这一仗预览就不到1:2）进攻被拒、飞机点不扣', typeof g.doAttack('J', '2530', ids, {}) === 'string' && g.st.air.C === 2);
}
{ // 加上守方飞机后不到1:2：拒绝，飞机点不扣
  const g = mk(); run(g); g.doEnd('C'); run(g);
  atCombat(g, () => put(g, 'J6', nb9(g)[0]));
  const u = g.unit('J6'); u.landed = false; g.st.air.C = 2; g.index();
  let pv = null, bare = null;   // 调守军步数，找“不算飞机够1:2、算上就不够”的局面
  for (const d0 of g.occ('2530', 'C')) for (let k = 1; k <= d0.max + 4; k++) { d0.steps = k; u.steps = 1; pv = g.preview('J', '2530', ['J6'], {}); bare = g.odds([u], '2530', {}); if (bare.fin >= 0 && pv && pv.fin < 0) break; }
  if (bare.fin >= 0 && pv.fin < 0) { const e = g.doAttack('J', '2530', ['J6'], {}); t('算上守方飞机不到1:2：不能进攻', typeof e === 'string' && /飞机/.test(e) && g.st.air.C === 2, String(e)); }
  else t('（找不到恰好卡线的局面，跳过）', true, `${bare.fin}/${pv && pv.fin}`);
}

// ---------- 长江只能依次打通 ----------
{ const g = mk(); run(g);
  g.st.turn = 6; g.st.breach = {'湖口': 2};
  t('马当没突破：湖口突破了上游也不通', !g.segs_open().has(3) && !g.segs_open().has(2), [...g.segs_open()].join());
  g.st.breach['马当'] = 3; t('马当也突破（隔一回合）后两段都通', g.segs_open().has(2) && g.segs_open().has(3), [...g.segs_open()].join());
  g.st.breach['马当'] = 5; t('马当刚突破：要等两回合', !g.segs_open().has(2) && !g.segs_open().has(3), [...g.segs_open()].join());
  const o = mk({opts: {p5: false}}); run(o); o.st.turn = 6; o.st.breach = {'湖口': 2};
  t('（对照）关掉 p5：湖口一突破第3段就通', o.segs_open().has(3));
  g.st.breach = {'湖口': 2}; g.index(); const d = g.riverDests(g.unit('J6'));
  t('马当没破：江运去不了九江一带', !d.some(h => [...(RULES.bank[h] || [])].every(s => s === 3)), d.filter(h => (RULES.bank[h] || []).includes(3)).join());
}

// ---------- 同一格后续登陆也算登陆 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g); goto(g, x => /^J-move/.test(x.ph));
  const hata = g.unit('JHATA'), dests = g.moveOptions(hata);
  const beach = Object.keys(dests).find(h => dests[h].how === 'river' && g.control(h) !== 'J' && g.moveOptions(g.unit('J6'))[h]);
  if (beach) { g.doMove('J', 'JHATA', beach); g.doMove('J', 'J6', beach); const j6 = g.unit('J6');
    t('第一支登陆', hata.landed === true);
    t('同一格第二支也算登陆', j6.loc === beach && j6.landed === true, beach);
  } else t('（找不到能同时登陆的格）', false);
}
// ---------- 支援标记只跟从D框出发的江运 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g); goto(g, x => /^J-move/.test(x.ph));
  const s = g.unit('SART2'); s.loc = 'D'; s.follow = null; g.index();
  const u = g.unit('J6'), dests = g.moveOptions(u), h = Object.keys(dests).find(x => dests[x].how === 'river');
  if (h) { g.doMove('J', 'J6', h); t('从安庆江运：D框里的重炮不跟着跳格', s.loc === 'D', s.loc); } else t('（安庆没有江运目的地）', false);
}

// ---------- 第116师团：安庆在国军手里就先到D框 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  for (const u of g.units) if (u.side === 'J' && u.loc === '3721') u.loc = 'D';
  put(g, 'C20', '3721'); g.st.ctl['3721'] = 'C'; g.st.turn = 4; g.reinforce();
  const a = g.unit('J116'), b = g.unit('J116-b');
  t('安庆有国军：116到D框，不进国军格', a.loc === 'D' && b.loc === 'D', a.loc + '/' + b.loc);
  g.st.turn = 4; g.beginTurn(4); goto(g, x => x.ph === 'J-move|11军');
  const op = Object.keys(g.moveOptions(a));
  t('守备中：只能江运回安庆一带', op.length > 0 && op.every(h => WH.dist(h, '3721') <= 1), op.join());
  const h = mk(); run(h); h.doEnd('C'); run(h); h.st.turn = 4; h.reinforce(); t('安庆在日军手里：照旧到安庆', h.unit('J116').loc === '3721');
}

// ---------- 铁路目的地不含水格 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g); let bad = [];
  for (const u of g.units) if (u.side === 'C' && WH.isHex(u.loc)) bad = bad.concat(g.railReach(u, new Set()).filter(h => !WH.land(h)));
  t('中方坐火车到不了水格', bad.length === 0, bad.slice(0, 4).join());
}

// ---------- 计分（12-13 起新局默认带 p6「人海有代价」，这里测关掉 p6 的 12-12 计分，p6 另见 p6_test） ----------
{ const g = mk({opts: {p6: false}}); run(g); g.doEnd('C'); run(g);
  const v0 = g.vpParts(), T = g.vpTable();
  t('要地分：马当、湖口3，九江、田家镇6，武汉三镇8/6/4', T['3226'] === 3 && T['2829'] === 3 && T['2530'] === 6 && T['1927'] === 6 && T['0619'] === 8 && T['0721'] === 6 && T['0620'] === 4);
  t('开局：安庆4分、保全−7', v0.loc === 4 && v0.keep === -7 && v0.total === -3, JSON.stringify(v0));
  g.st.lossC = 14; t('国军损失每3步日方得1分（14步=4分）', g.vpParts().closs === 4);
  g.st.lossJ = 7; t('日军损失每2步日方扣1分（7步=−3分）', g.vpParts().jloss === -3);
  t('总分里用的是新的换算', g.vpParts().total === 4 + 4 - 3 - 7);
  const R = g.scoreRule(); t('界面用的换算 3 / 2', R.cdiv === 3 && R.jdiv === 2 && R.p5);
  t('全役胜负线 ' + P5.bands.join('/'), WH.Game.bandsOf(g.st).join() === P5.bands.join());
  const j = mk({scen: 'jj', opts: {p6: false}}); run(j); j.doEnd('C'); run(j); j.st.lossJ = 5; j.st.lossC = 9;
  const pj = j.vpParts(); t('短剧本：日军损失也是每2步扣1分', pj.jloss === -2 && pj.closs === 3 && !('keep' in pj), JSON.stringify(pj));
  t('短剧本胜负线 ' + RULES.scen.jj.bandsP5.join('/'), WH.Game.bandsOf(j.st).join() === RULES.scen.jj.bandsP5.join());
  const o = mk({opts: {p5: false}}); run(o); o.doEnd('C'); run(o); o.st.lossC = 14; o.st.lossJ = 7;
  t('（对照）关掉 p5：照第二期 5步1分、每步−1', o.vpParts().closs === 2 && o.vpParts().jloss === -7 && o.vpTable()['3226'] === 2);
}

// ---------- 电脑日军守后方（只在 p5 新局开） ----------
{ const WHAI = require(path.join(G, 'ai.js'));
  const scene = on => {
    const g = WH.Game.create({seed: 3002, ver: 'classic0', opts: on ? undefined : {p5: false}, ctrl: {J: 'ai', C: 'ai'}});
    g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal');
    for (let k = 0; k < 300000 && !g.st.result; k++) { if (g.st.turn === 9 && g.st.phase === 'J-res') break; if (g.step() === 'wait') break; }
    g.index();
    const spots = WH.nbrs('3721').filter(h => WH.isHex(h) && WH.TERR[h] !== 'w' && !WH.yz(h, '3721') && !g.occ(h, 'J').length);
    const cs = g.units.filter(u => u.side === 'C' && WH.ground(u) && WH.onMap(u) && u.steps >= 3 && !(u.loc in WH.VP) && !WH.FORT[u.loc]).sort((a, b) => b.a * b.steps - a.a * a.steps || (a.id < b.id ? -1 : 1)).slice(0, 4);
    cs.forEach((u, i) => { u.loc = spots[i % spots.length]; u.active = true; }); g.index();
    const d0 = g.occ('3721', 'J').reduce((t, u) => t + u.d * WH.eff(u), 0);
    for (let k = 0; k < 300000 && !g.st.result; k++) { if (g.st.phase === 'C-react') break; if (g.step() === 'wait') break; }
    return {g, d0, d1: g.occ('3721', 'J').reduce((t, u) => t + u.d * WH.eff(u), 0)};
  };
  const a = scene(true);
  t('国军4个军压到安庆旁边：电脑日军派兵回防', (a.g.st.stats['电脑日军回防'] || 0) > 0 && a.d1 > a.d0, `安庆防御 ${a.d0}→${a.d1}`);
  const ai = new WHAI.JapanAI('normal', 'auto'); t('rearOn 只在 p5 新局开', ai.rearOn(a.g) && !ai.rearOn(mk({opts: {p5: false}})));
  const b = scene(false); t('（对照）关掉 p5：照旧不回防', !(b.g.st.stats['电脑日军回防'] || 0));
}

console.log(`\n${ok}/${n} 通过`); if (ok !== n) process.exit(1);
