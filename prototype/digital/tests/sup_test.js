// 增强版重做（12-11）：支援算子统一机制的引擎测试（纯引擎，不开浏览器）。用法：node sup_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 7, ver: 'classic'}, o));
const setPh = (g, ph) => { g.st.seq = ['start', 'J-res', 'C-act', 'air', ph]; g.st.pi = 4; g.st.entered = true; g.st.pending = null; g.index(); };
const put = (g, id, h) => { g.unit(id).loc = h; g.index(); };
const clearHex = (g, h, keep = []) => { for (const u of g.units) if (u.loc === h && !keep.includes(u.id)) u.loc = 'WITHDRAWN'; g.index(); };

// 1. 开局
{ const g = mk(), U = g.units, k = kind => U.filter(u => u.kind === kind);
  t('增强版＝支援算子＋调令，没有火力表和将领', g.sup() && g.ord() && !g.enh() && !g.lead() && !k('HQ').length && !U.some(u => /^SFA/.test(u.id)));
  t('支援算子齐全', k('AIR').length === 6 && k('NAV').length === 2 && k('FG').length === 4 && U.filter(u => u.side === 'C' && u.kind === 'ART').length === 3 && g.unit('SMT1') && g.unit('SGAS'),
    k('AIR').map(u => u.id + '@' + u.loc).join(' '));
  t('支援力', g.unit('SART1').fire === 5 && g.unit('SMT1').fire === 3 && g.unit('STNK1').fire === 3 && g.unit('SENG1').fire === 2 && g.unit('CART1').fire === 2 && g.unit('AJ1').fire === 4 && g.unit('NAV1').fire === 4 && g.unit('AC1').fire === 0);
  t('重炮不再跟随部队', g.unit('SART1').follow === null && g.unit('SENG1').follow === null);
  const c0 = mk({ver: 'classic0'}), old = mk({opts: {enh: true, ord: true, lead: true}});
  t('经典版不受影响', !c0.sup() && !c0.enh() && !c0.units.some(u => u.kind === 'AIR' || u.kind === 'FG'));
  t('旧增强规则仍可读（旧存档）', old.enh() && old.lead() && !old.sup() && old.units.some(u => u.kind === 'HQ'));
}
// 2. 范围、上限、守方自动支援、要塞炮封舰
{ const g = mk(); setPh(g, 'J-combat|11军');
  clearHex(g, '3227'); put(g, 'JHATA', '3227'); put(g, 'SART1', '3227'); put(g, 'SENG1', '3227'); put(g, 'NAV1', '3721');
  const atk = [g.unit('JHATA')], av = g.supportAvail('J', atk, '3226');
  t('相邻的重炮、同格的工兵、16格内的飞机能用；要塞炮在时舰艇不能打马当', av.guns.includes('SART1') && av.guns.includes('SENG1') && av.guns.includes('AJ1') && !av.guns.includes('NAV1'), av.guns.join(','));
  const p = g.preview('J', '3226', ['JHATA'], {guns: av.guns});
  const A0 = atk.reduce((s, u) => s + u.a * WH.eff(u), 0);
  t('支援最多翻一倍', p.fireA === Math.min(p.sup.fA, A0) && p.A === A0 + p.fireA, `A0=${A0} fA=${p.sup.fA} A=${p.A}`);
  t('飞机每战最多2架', p.sup.ids.filter(i => g.unit(i).kind === 'AIR').length <= 2);
  put(g, 'CART1', '3226');
  const p2 = g.preview('J', '3226', ['JHATA'], {guns: []});
  t('中方炮兵团自动加入防守', p2.sup.dIds.includes('CART1') && p2.fireD === 2, JSON.stringify(p2.sup.dIds));
  g.unit('FG1').loc = 'DEAD';
  t('要塞炮没了，舰艇能打马当', g.supportAvail('J', atk, '3226').guns.includes('NAV1'));
  put(g, 'SART1', '3127'); const m = Object.keys(WH.TERR).find(h => WH.TERR[h] === 'm' && !WH.roadOf(h).size);
  put(g, 'SART1', m); t('重炮在不通公路的山地不能用', !g.supIn(g.unit('SART1'), WH.nbrs(m)[0], atk));
}
// 3. 江段依次打通、扫雷、登陆要舰艇
{ const g = mk(); g.st.turn = 5; g.st.breach['湖口'] = 3;
  t('只突破湖口不打通上游', ![...g.segs_open()].some(x => x > 1));
  g.st.breach['马当'] = 3; g.st.turn = 4; for (const s of g.units) if (s.kind === 'NAV') s.loc = 'DEAD'; g.sweep();
  t('没有舰艇不扫雷', !g.st.swept || g.st.swept['马当'] === undefined);
  put(g, 'NAV1', '3721'); g.sweep();
  t('紧下游江段有舰艇：扫雷', g.st.swept['马当'] === 4 && !g.segs_open().has(2));
  g.st.turn = 5; t('下一回合上游江段打通', g.segs_open().has(2) && !g.segs_open().has(3));
  g.st.turn = 6; g.st.swept['湖口'] = 5; g.st.turn = 7; t('再依次打通', g.segs_open().has(3));
  setPh(g, 'J-move|11军'); g.st.river_cap = 8; const u = g.unit('J9'); u.loc = 'D'; u.moved = false;
  for (const s of g.units) if (s.kind === 'NAV') s.loc = '3721';
  const c = Object.keys(WH.BANK).find(h => WH.BANK[h].has(3) && !WH.BANK[h].has(1) && !WH.BANK[h].has(2) && g.control(h) === 'C' && !g.occ(h, 'C').length);
  t('江段里没有日舰不能登陆', !g.riverDests(u).includes(c), c);
  put(g, 'NAV1', '2530'); t('有日舰就能登陆', g.riverDests(u).includes(c));
}
// 4. 撤退带走、缴获、飞机舰艇转移
{ const g = mk(); setPh(g, 'J-combat|11军'); clearHex(g, '3226');
  put(g, 'C72', '3226'); put(g, 'CART1', '3226');
  const to = WH.nbrs('3226').find(h => WH.land(h) && !WH.yz('3226', h) && !g.occ(h, 'J').length);
  g.move(g.unit('C72'), to, 'retreat');
  t('部队撤退，同格炮兵团跟着撤', g.unit('CART1').loc === to, to);
  put(g, 'CART2', '3226'); put(g, 'FG1', '3226'); g.move(g.unit('JHATA'), '3226');
  t('敌军走进只剩炮兵的格：缴获', g.unit('CART2').loc === 'DEAD' && g.unit('FG1').loc === 'DEAD');
  put(g, 'AC2', '2441'); clearHex(g, '2441', ['AC2']); g.move(g.unit('J106'), '2441');
  t('机场失守，飞机转到别的机场', g.unit('AC2').loc === '0619', g.unit('AC2').loc);
}
// 5. 毒气扣分、拦截、侦察、用过翻面
{ const g = mk(); setPh(g, 'J-combat|11军'); clearHex(g, '3227'); clearHex(g, '3226');
  put(g, 'JHATA', '3227'); put(g, 'J6', '3227'); put(g, 'C72', '3226'); put(g, 'SGAS', '3227');
  const AC = g.unit('AC1'); AC.loc = '2441'; AC.used = false; AC.rng = 40;   // 让拦截够得着
  const v0 = g.vp(); const av = g.supportAvail('J', [g.unit('JHATA'), g.unit('J6')], '3226');
  const err = g.doAttack('J', '3226', ['JHATA', 'J6'], {guns: av.guns.filter(i => ['SGAS', 'AJ1'].includes(i))});
  const lc = g.st.lastCombat;
  t('进攻成功结算', !err && lc && lc.target === '3226', err || '');
  t('毒气：日方−1分', g.st.gasVP === 1 && g.vpParts().gas === -1);
  t('中方飞机拦截打要塞的日机', lc.sup.icp && lc.sup.icp.length === 1 && g.unit('AC1').used, JSON.stringify(lc.sup.icp));
  t('用过的支援算子翻面', g.unit('SGAS').used && g.unit('AJ1').used);
  t('日机飞过的地方自动看清（2格）', g.st.recon && g.st.recon.J.includes('3226') && g.st.recon.J.length >= 19);
}
// 6. 工兵修路、疾病先落在断补给的日军、整备
{ const g = mk(); setPh(g, 'J-move|11军'); put(g, 'SENG1', '3219'); g.st.demo = {'3219': 1}; g.unit('SENG1').used = false;
  t('工兵抢修相邻的破坏道路', !g.doRepair('J', 'SENG1', '3219') && !g.st.demo['3219'] && g.unit('SENG1').used);
  const h = mk({seed: 11}); const us = h.units.filter(u => u.side === 'J' && WH.ground(u) && u.army === '11军' && WH.onMap(u));
  us.forEach(u => u.oos = false); const sick = us.find(u => u.q === '甲' && WH.eff(u) > 1); sick.oos = true;
  let rolled = 0; for (let i = 0; i < 40 && !rolled; i++) { const before = sick.temp; h.disease(8); if (sick.temp > before) rolled = 1; else if (us.some(u => u !== sick && u.temp)) break; }
  t('疾病先落在断补给的日军（哪怕是甲级）', rolled === 1);
  const r = mk({seed: 3}); r.st.rain = true; r.st.turn = 9; r.supReady();
  const ja = r.units.filter(u => u.side === 'J' && u.kind === 'AIR' && WH.onMap(u));
  t('雨天日机只整备一半', ja.filter(u => !u.used).length === Math.floor(ja.length / 2), `${ja.filter(u => !u.used).length}/${ja.length}`);
  r.st.rain = false; r.st.turn = 10; r.supReady(); t('第9回合后偶数回合中方没有飞机', r.st.air.C === 0);
}
// 7. 电脑对打
for (const scen of [undefined, 'jj']) {
  const g = mk({seed: 21, scen, ctrl: {J: 'ai', C: 'ai'}}); g.ai.J = new WHAI.JapanAI(); g.ai.C = new WHAI.ChinaAI();
  let k = 0, stuck = false; while (!g.st.result && k++ < 300000) if (g.step() === 'wait') { stuck = true; break; }
  const S = g.st.stats, su = Object.keys(S).filter(x => x.startsWith('支援:'));
  t(`电脑对打能打完（${scen ? '短剧本' : '完整战役'}），会用支援算子`, !stuck && g.st.result && su.length >= 4, JSON.stringify(g.st.result) + ' ' + su.join(','));
}
console.log(`${ok}/${n} 通过`); process.exit(ok === n ? 0 : 1);
