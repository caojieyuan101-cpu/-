// 战后待决步骤（扣步、坚守/撤退、推进、反应）走服务器指令：一方由电脑下，另一方是真人，真人的待决都通过 apply() 提交
import {newRoom, apply, WH} from '../src/core.js';
import {createRequire} from 'node:module';
const rq = createRequire(import.meta.url); rq('../../prototype/digital/game/engine.js').init(rq('../src/gen/rules.json'));
const WHAI = rq('../../prototype/digital/game/ai.js');
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const OP = {loss: 'doLoss', hold: 'doHold', advance: 'doAdvance', react: 'doReact'};
for (const ver of ['classic', 'cards']) for (const human of ['C', 'J']) {
  const ai = human === 'J' ? 'C' : 'J', room = newRoom({code: 'X', ver, seed: 11});
  const seen = {}; let errs = [], n = 0;
  while (!room.st.result && room.st.turn <= 10 && n++ < 50000) {
    // 真人执日方时：移动交给电脑（ctrl 暂设 ai），战斗阶段由“真人”通过指令进攻
    const g0 = new WH.Game(room.st), combatJ = human === 'J' && /^J-combat/.test(g0.ph) && !room.st.pending;
    if (combatJ) {
      g0.index(); let tg = null;
      const tgts = new Set(room.st.units.filter(u => u.side === 'C' && /^\d{4}$/.test(u.loc)).map(u => u.loc));
      for (const h of tgts) { const at = g0.attackers('J', h).filter(u => !u.fought); if (at.length) { tg = [h, at.map(u => u.id)]; break; } }
      const res = tg ? apply(room, 'J', {op: 'doAttack', args: [tg[0], tg[1], {}]}) : apply(room, 'J', {op: 'doEnd', args: []});
      if (res.err && tg) { const r2 = apply(room, 'J', {op: 'doEnd', args: []}); if (r2.err) { errs.push('进攻：' + res.err); break; } }
      else if (res.err) { errs.push('结束：' + res.err); break; }
      seen.attack = (seen.attack || 0) + (tg ? 1 : 0); continue;
    }
    const humanMoves = human === 'J' && !room.st.pending && !/^J-combat/.test(g0.ph);
    room.st.ctrl[ai] = 'ai'; if (humanMoves) room.st.ctrl.J = 'ai';
    const g = new WH.Game(room.st); g.index(); g.ai[ai] = ai === 'J' ? new WHAI.JapanAI('normal') : new WHAI.ChinaAI('normal'); if (humanMoves) g.ai.J = new WHAI.JapanAI('normal');
    let r; try { r = g.step(); } catch (e) { errs.push('电脑：' + e.message); break; }
    room.st = g.st; room.st.ctrl[ai] = 'human'; room.st.ctrl[human] = 'human';
    if (humanMoves && g.ai.J === null) {}
    if (r === 'progress') continue;
    const p = room.st.pending, o = g.owner();
    if (p && p.side === human) {
      const args = p.kind === 'loss' ? [p.ids[0]] : p.kind === 'hold' ? [seen.hold ? true : false] : p.kind === 'advance' ? [p.can] : [null];
      const res = apply(room, human, {op: OP[p.kind], args}); seen[p.kind] = (seen[p.kind] || 0) + 1;
      if (res.err) { errs.push(p.kind + '：' + res.err); break; }
      continue;
    }
    if (o === human) { const res = apply(room, human, {op: 'doEnd', args: []}); if (res.err) { errs.push('结束：' + res.err); break; } continue; }
    errs.push('卡住 ' + g.ph); break;
  }
  ok(`${ver} 真人执${human === 'C' ? '中方' : '日方'}：战后待决步骤都被服务器接受`, !errs.length && Object.keys(seen).length > 0, JSON.stringify(seen) + (errs.length ? ' 错误：' + errs.join('；') : '') + ` 到第${room.st.turn}回合`);
}
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
