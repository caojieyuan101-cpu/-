// 整改第一期（双人对战，不改规则）的引擎小修：回合开始就重置江上运输和舰炮次数；补充写进战报。纯引擎测试：node p1_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };

// 1. 预备、调令阶段看到的是本回合的运输和舰炮数，不是上回合剩的
{ const g = WH.Game.create({seed: 11, ver: 'classic0', ctrl: {J: 'human', C: 'human'}});
  const run = () => { for (let i = 0; i < 5000; i++) if (g.step() !== 'progress') break; };
  run(); if (g.ph === 'C-setup') { g.doEnd('C'); run(); }   // 第二期起开局先有中方部署阶段
  t('开局停在日方预备阶段', g.ph === 'J-res' && g.st.turn === 1, g.ph);
  // 走到第1回合日方移动，用掉运输和舰炮，再一路结束到第2回合
  g.doEnd('J'); run(); g.doEnd('C'); run();
  t('到日方移动', /^J-move/.test(g.ph), g.ph);
  g.st.river_cap = 3; g.st.fleets_free = 0;   // 相当于上回合用剩的
  for (let i = 0; i < 40 && g.st.turn === 1; i++) { const o = g.owner(); if (!o) { run(); continue; } const P = g.st.pending;
    if (P && P.kind === 'loss') g.doLoss(o, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(o, false); else if (P && P.kind === 'advance') g.doAdvance(o, []); else g.doEnd(o); run(); }
  t('进入第2回合日方预备阶段', g.st.turn === 2 && g.ph === 'J-res', g.st.turn + ' ' + g.ph);
  t('预备阶段：江上运输已重置为8步', g.st.river_cap === 8, String(g.st.river_cap));
  t('预备阶段：舰炮已重置为2次', g.st.fleets_free === 2, String(g.st.fleets_free));
}
// 2. 补充写进战报，写明哪支部队
{ const g = WH.Game.create({seed: 1003, ver: 'classic0', ctrl: {J: 'ai', C: 'ai'}});
  g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal');
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break;
  const L = g.st.log, jr = L.filter(e => e.side === 'J' && /补充1步$/.test(e.text)), cr = L.filter(e => e.side === 'C' && /补充1步$/.test(e.text));
  t('日方补充每次都有一条战报', jr.length === (g.st.stats['日方补充'] || 0) && jr.length > 0, `${jr.length} 条，统计 ${g.st.stats['日方补充']}`);
  t('中方补充每次都有一条战报', cr.length === (g.st.stats['中方补充'] || 0) && cr.length > 0, `${cr.length} 条，统计 ${g.st.stats['中方补充']}`);
  t('战报写明部队番号', jr.every(e => /^(第|波田|特设).+补充1步$/.test(e.text)), jr[0] && jr[0].text);
  t('开了战争迷雾时对方看不到补充', WH.FOG_HIDE.test(jr[0].text));
}
console.log(`\n${ok}/${n} 通过`); process.exit(ok === n ? 0 : 1);
