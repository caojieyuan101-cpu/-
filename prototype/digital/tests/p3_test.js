// 整改第三期（双人对战·等得住、打得完）：引擎部分。node p3_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 21, ver: 'classic0', ctrl: {J: 'human', C: 'human'}}, o));
const run = g => { for (let i = 0; i < 5000; i++) if (g.step() !== 'progress') break; };
const endTo = (g, re, max = 60) => { for (let i = 0; i < max && !re.test(g.ph); i++) { const o = g.owner(); const P = g.st.pending;
  if (P && P.kind === 'loss') g.doLoss(o, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(o, false); else if (P && P.kind === 'advance') g.doAdvance(o, []); else if (o) g.doEnd(o); run(g); } };
const skipped = (g, nm) => g.st.log.some(e => e.text.includes(nm) && e.text.includes('自动跳过'));

// ---------- 等3 空阶段自动跳过 ----------
{ const g = mk(); run(g); g.doEnd('C'); run(g);
  t('第1回合调令阶段有事可做，不跳过', g.ph === 'J-res' || (g.doEnd('J'), run(g), g.ph === 'C-act'), g.ph);
}
{ // 中方全部激活：调令阶段自动跳过
  const g = mk(); run(g); g.doEnd('C'); run(g);
  g.st.units.forEach(u => { if (u.side === 'C') u.active = true; });
  endTo(g, /^air|^J-move/);
  t('没有要激活的部队：调令阶段自动跳过、战报记一笔', skipped(g, '中方：调令') && !/^C-act/.test(g.ph), g.ph);
}
{ // 第1回合日军不动：安庆旁边没有国军，日方战斗阶段没有目标
  const g = mk(); run(g); g.doEnd('C'); run(g);
  endTo(g, /^C-react/); g.doEnd('C'); run(g);
  t('日方战斗阶段没有目标：自动跳过，直接到中方移动', skipped(g, '日方战斗（11军）') && /^C-move/.test(g.ph), g.ph);
  t('中方反应有部队能动：不跳过', !skipped(g, '中方反应'));
}
{ // 有目标就不跳
  const g = mk(); run(g); g.doEnd('C'); run(g);
  endTo(g, /^J-move/); const u = g.unit('J6'); u.loc = '3320'; u.moved = true; g.index();
  endTo(g, /^J-combat/);
  t('日军走到潜山旁边：战斗阶段照常等人', /^J-combat/.test(g.ph) && g.owner() === 'J', g.ph);
}
{ // 中方部队全部未激活且调令用完：反应阶段没人能动
  const g = mk(); run(g); g.doEnd('C'); run(g);
  endTo(g, /^J-move/); g.st.units.forEach(u => { if (u.side === 'C') u.active = false; });
  const u = g.unit('J6'); u.loc = '3320'; u.moved = true; g.index(); g.doEnd('J'); run(g);
  t('没有部队能反应：反应阶段自动跳过', skipped(g, '中方反应') && /^J-combat/.test(g.ph), g.ph);
}
{ // 卡牌版、开关关掉不跳（留着出牌）
  const c = WH.Game.create({seed: 21, ver: 'cards', ctrl: {J: 'human', C: 'human'}}); run(c);
  c.st.units.forEach(u => { if (u.side === 'C') u.active = true; });
  endTo(c, /^C-act/); t('卡牌版调令阶段不自动跳过', /^C-act/.test(c.ph), c.ph);
  const o = mk({opts: {p2: false}}); run(o);
  o.st.units.forEach(u => { if (u.side === 'C') u.active = true; });
  endTo(o, /^C-act/); t('第二期开关关掉不跳过', /^C-act/.test(o.ph), o.ph);
}
{ // 电脑方的阶段照旧（不走这条路）
  const WHAI = require(path.join(G, 'ai.js')); const g = mk({ctrl: {J: 'ai', C: 'ai'}}); g.ai.J = new WHAI.JapanAI('normal'); g.ai.C = new WHAI.ChinaAI('normal'); run(g);
  t('电脑对打不记“自动跳过”', !g.st.log.some(e => e.text.includes('自动跳过')));
}
console.log(`${ok}/${n} 通过`);
