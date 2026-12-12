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

// ---------- 等5 短剧本按新规则另定胜负线 ----------
{ const j = mk({scen: 'jj', opts: {p5: false}}), f = mk({opts: {p5: false}}), o = mk({scen: 'jj', opts: {p2: false}});   // 第二期的线；12-12 起新开的局见 p5_test.js
  t('短剧本（新规则）胜负线 23/20/19/16', WH.Game.bandsOf(j.st).join() === '23,20,19,16', WH.Game.bandsOf(j.st).join());
  t('全役仍是 26/20/18/12', WH.Game.bandsOf(f.st).join() === '26,20,18,12');
  t('短剧本关掉新规则：用原来的线', WH.Game.bandsOf(o.st).join() !== '23,20,19,16', WH.Game.bandsOf(o.st).join());
  run(j); t('短剧本也先部署', j.ph === 'C-setup');
}

// ---------- 等2 防守预设 ----------
{ const g = mk(); run(g);
  const P = (t, rr, ids) => ({kind: 'hold', side: 'C', can: true, ctx: {target: t, rr, defs: ids}});
  t('默认每次问', g.autoOf('C').hold === 'ask' && g.holdAuto(P('2829', 1, ['C12'])) === null);
  t('观战方不能设预设', typeof g.doAuto('S', 'fort', 'auto') === 'string');
  t('不认识的预设被拒', typeof g.doAuto('C', 'yes', 'auto') === 'string');
  g.doAuto('C', 'fort', 'ask');
  t('要塞（湖口，3步守军）退1格：自动坚守', g.holdAuto(P('2829', 1, ['C12'])) === true);
  t('要塞但坚守会全灭：撤退', g.holdAuto(P('2829', 3, ['C12'])) === false);
  t('丘陵、山地不是要塞城市：撤退', g.holdAuto(P('3219', 1, ['C20'])) === false);
  g.doAuto('C', 'never', 'ask'); t('一律撤退', g.holdAuto(P('2829', 1, ['C12'])) === false);
  t('只改中方，日方仍是每次问', g.autoOf('J').hold === 'ask');
}
{ // 真打一仗：两个算子同守一格，扣步本来要中方点选；设了“自动分摊”就不停
  let asked = 0, auto = 0, seen = 0, hit = false;
  for (let s = 1; s <= 40 && seen < 3; s++) for (const mode of ['ask', 'auto']) {
    const g = mk({seed: s}); run(g); g.doEnd('C'); run(g); endTo(g, /^J-move/);
    const put = (id, h) => { const u = g.unit(id); u.loc = h; u.moved = true; return u; };
    put('J6', '3320'); put('J6-b', '3320'); put('JHATA', '3219'.replace('3219', '3119')); put('C146', '3219'); g.unit('C20').loc = '3219'; g.index();
    g.doAuto('C', 'ask', mode); endTo(g, /^J-combat/);
    if (!/^J-combat/.test(g.ph)) continue;
    const ids = g.attackers('J', '3219').map(u => u.id); if (!ids.length) continue;
    g.doAttack('J', '3219', ids, {}); run(g);
    const p = g.st.pending;
    if (mode === 'ask') { hit = !!(p && p.kind === 'loss' && p.side === 'C'); if (hit) { asked++; seen++; } }
    if (mode === 'auto' && hit && !(p && p.kind === 'loss' && p.side === 'C')) auto++;
  }
  t('不设预设时守方要点选扣步', asked > 0, `出现${asked}次`);
  t('同一局面设了自动分摊，扣步不再停下来', auto === asked && asked > 0, `${auto}/${asked}`);
}
console.log(`${ok}/${n} 通过`);
