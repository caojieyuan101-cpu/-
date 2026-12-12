// 12-13「人海有代价」（opts.p6）：国军损失每2步日方得1分、日军被歼4个师团中方才突然胜利（短剧本3个）、胜负线另定。
// 纯引擎测试：node p6_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js'));
const RULES = JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8'));
WH.init(RULES);
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 21, ver: 'classic0', ctrl: {J: 'human', C: 'human'}}, o, {opts: Object.assign({p6: true}, o.opts)}));   // p6 试验中，默认不开，这里都显式打开
const run = g => { for (let i = 0; i < 5000; i++) if (g.step() !== 'progress') break; };
const P6 = RULES.p6;

// ---------- 开关 ----------
{ const g = mk(); run(g);
  t('opts.p6:true 打开', g.p6() && g.st.opts.p6 === true && g.p5());
  const d = WH.Game.create({seed: 21, ver: 'classic0', ctrl: {J: 'human', C: 'human'}}); t('经典版新开局默认不带 p6（试验中）', !d.p6() && !('p6' in d.st.opts) && d.p5());
  const a = mk({opts: {p6: false}}); t('p6:false 关掉，仍是 p5', !a.p6() && !('p6' in a.st.opts) && a.p5());
  const b = mk({opts: {p5: false}}); t('p5 关掉时 p6 也不开', !b.p6() && !('p6' in b.st.opts));
  const c = mk({opts: {p2: false}}); t('第二期关掉时 p6 也不开', !c.p6() && !('p6' in c.st.opts));
  const old = mk({opts: {p6: false}}), st = JSON.parse(JSON.stringify(old.st)); const og = new WH.Game(st);
  t('旧存档（没有这项）按 12-12 计分', !og.p6() && og.suddenN() === RULES.cal.jdeadSudden && WH.Game.bandsOf(st).join() === RULES.p5.bands.join());
  const ge = WH.Game.create({seed: 1, ver: 'classic', ctrl: {J: 'human', C: 'human'}}); t('增强版不受影响', !ge.p6() && !('p6' in ge.st.opts));
  const gc = WH.Game.create({seed: 1, ver: 'cards', ctrl: {J: 'human', C: 'human'}}); t('卡牌版不受影响', !gc.p6());
}

// ---------- 计分 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  const v0 = g.vpParts();
  g.st.lossC = 15; t('国军损失每2步日方得1分（15步=7分）', g.vpParts().closs === 7);
  g.st.lossJ = 7; t('日军损失照旧每2步扣1分（7步=−3分）', g.vpParts().jloss === -3);
  t('总分用新的换算', g.vpParts().total === v0.total + 7 - 3, JSON.stringify(g.vpParts()));
  const R = g.scoreRule(); t('界面用的换算 2 / 2、突然胜利4个', R.cdiv === 2 && R.jdiv === 2 && R.p6 && R.sudden === 4);
  t('全役胜负线 ' + P6.bands.join('/'), WH.Game.bandsOf(g.st).join() === P6.bands.join());
  const o = mk({opts: {p6: false}}); run(o); o.doEnd('C'); run(o); o.st.lossC = 15;
  t('（对照）关掉 p6：照 12-12 每3步1分、3个师团', o.vpParts().closs === 5 && o.suddenN() === 3 && WH.Game.bandsOf(o.st).join() === RULES.p5.bands.join());
}

// ---------- 突然胜利 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  g.st.jDead = 3; t('被歼3个师团：还不结束', g.end_turn_checks() === null);
  g.st.jDead = 4; t('被歼4个师团：中方突然胜利', g.end_turn_checks() === 'C大胜（突然胜利）');
  const o = mk({opts: {p6: false}}); run(o); o.doEnd('C'); run(o); o.st.jDead = 3; t('（对照）关掉 p6：3个就结束', o.end_turn_checks() === 'C大胜（突然胜利）');
}

// ---------- 短剧本 ----------
{ const j = mk({scen: 'jj'}); run(j); j.doEnd('C'); run(j); j.st.lossJ = 5; j.st.lossC = 9;
  const pj = j.vpParts(); t('短剧本：国军损失每2步1分、日军每2步扣1分', pj.closs === 4 && pj.jloss === -2 && pj.total === pj.loc + 4 - 2 + pj.res, JSON.stringify(pj));
  t('短剧本突然胜利 ' + RULES.scen.jj.jdeadSuddenP6 + ' 个师团', j.suddenN() === RULES.scen.jj.jdeadSuddenP6);
  j.st.jDead = RULES.scen.jj.jdeadSudden; t('短剧本：原来的个数不再结束', j.end_turn_checks() === null);
  t('短剧本胜负线 ' + RULES.scen.jj.bandsP6.join('/'), WH.Game.bandsOf(j.st).join() === RULES.scen.jj.bandsP6.join());
  const o = mk({scen: 'jj', opts: {p6: false}}); run(o); o.doEnd('C'); run(o); o.st.lossC = 9;
  t('（对照）短剧本关掉 p6：3步1分、2个师团', o.vpParts().closs === 3 && o.suddenN() === RULES.scen.jj.jdeadSudden);
}

console.log(`\n${ok}/${n} 通过`); if (ok !== n) process.exit(1);
