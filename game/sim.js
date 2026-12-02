// 用 AI 互打大量对局，检查规则是否会出错，并粗看平衡
'use strict';
const E = require('./engine');
const B = require('./bot');
const C = require('./cards');

const N = Number(process.argv[2] || 2000);
const stats = {};
let turns = 0, draws = 0, busts = 0, fulls = 0, merges = 0, ults = 0, errors = 0, overTurnLimit = 0;
const key = (id) => (stats[id] = stats[id] || { games: 0, wins: 0 });

for (let n = 0; n < N; n++) {
  const e1 = C.EMPERORS[n % 4], e2 = C.EMPERORS[Math.floor(n / 4) % 4];
  const g = E.newGame([{ name: 'A', emperorId: e1.id }, { name: 'B', emperorId: e2.id }]);
  let guard = 0;
  while (!g.over && guard++ < 5000) {
    const a = B.nextAction(g, g.current);
    try { E.apply(g, g.current, a); } catch (err) { errors++; if (errors < 5) console.error('ERR', err.message, a); break; }
    for (const f of E.takeFx(g)) {
      if (f.k === 'bust') busts++; if (f.k === 'full') fulls++; if (f.k === 'merge') merges++; if (f.k === 'ult') ults++;
    }
    E.view(g, 0); E.view(g, 1);
  }
  if (!g.over) { errors++; console.error('对局未结束'); continue; }
  turns += g.turn;
  if (g.endReason && g.endReason.includes('回合用尽')) overTurnLimit++;
  key(e1.id).games++; key(e2.id).games++;
  if (g.winner === -1) draws++;
  else key(g.players[g.winner].emperor.id).wins++;
}

console.log(`对局 ${N}，错误 ${errors}，平均回合 ${(turns / N).toFixed(1)}，回合上限结束 ${overTurnLimit}，平局 ${draws}`);
console.log(`每局平均：爆牌 ${(busts / N).toFixed(2)}，满编 ${(fulls / N).toFixed(2)}，合编 ${(merges / N).toFixed(2)}，天命 ${(ults / N).toFixed(2)}`);
for (const e of C.EMPERORS) {
  const s = stats[e.id];
  console.log(`${e.title}${e.name}: 胜率 ${(100 * s.wins / s.games).toFixed(1)}%（${s.games} 局）`);
}
