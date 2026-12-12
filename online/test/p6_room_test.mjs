// 12-13「人海有代价」（联机房间）：新房间带 p6、开关关掉不带、换边再战照旧、对局记录记 p6、老房间（12-12 计分）再开不带 p6。
// 纯逻辑测试：node test/p6_room_test.mjs（先 node build.mjs）
import {newRoom, setReady, summary, voteRematch, WH} from '../src/core.js';
globalThis.WH = WH; await import('../public/ai.js'); const WHAI = globalThis.WHAI;
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const seat = room => { room.seats.J = {token: 'tj', name: '甲'}; room.seats.C = {token: 'tc', name: '乙'}; setReady(room, 'J', true); setReady(room, 'C', true); };
const finish = room => { const g = new WH.Game(room.st); g.st.ctrl = {J: 'ai', C: 'ai'}; g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal'); g.index();
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break; g.st.ctrl = {J: 'human', C: 'human'}; room.st = g.st; };

{ const d = newRoom({code: 'P6ZZZZ', ver: 'classic0', seed: 3, lobby: true});
  ok('lock.js P6 默认 false：新房间不带 p6', !d.st.opts.p6 && d.st.opts.p5 === true);
  const room = newRoom({code: 'P6AAAA', ver: 'classic0', seed: 3, lobby: true, p6: true}); const g = new WH.Game(room.st);
  ok('P6=true：新房间（经典版）带 p6', room.st.opts.p6 === true && g.p6() && g.suddenN() === 4 && g.scoreRule().cdiv === 2);
  const off = newRoom({code: 'P6BBBB', ver: 'classic0', seed: 3, lobby: true, p6: false});
  ok('lock.js P6=false：新房间不带 p6，仍是 12-12 计分', !off.st.opts.p6 && off.st.opts.p5 === true && new WH.Game(off.st).suddenN() === 3);
  const o5 = newRoom({code: 'P6CCCC', ver: 'classic0', seed: 3, lobby: true, p5: false, p6: true});
  ok('p5 关掉时也不带 p6', !o5.st.opts.p6 && !o5.st.opts.p5);
  const jj = newRoom({code: 'P6DDDD', ver: 'classic0', scen: 'jj', seed: 3, lobby: true, p6: true});
  ok('短剧本房间带 p6、3个师团、短剧本新线', jj.st.opts.p6 === true && new WH.Game(jj.st).suddenN() === 3 && WH.Game.bandsOf(jj.st).join() === '25,22,21,18');
}
{ const room = newRoom({code: 'P6EEEE', ver: 'classic0', seed: 5, lobby: true, p6: true}); seat(room); finish(room);
  ok('对局记录有 p6 字段', summary(room).p6 === true);
  voteRematch(room, 'J', true); voteRematch(room, 'C', true);
  ok('换边再战：第二局照样带 p6', room.game === 2 && room.st.opts.p6 === true);
  const r2 = newRoom({code: 'P6FFFF', ver: 'classic0', seed: 5, lobby: true, p6: false}); seat(r2); finish(r2); voteRematch(r2, 'J', true); voteRematch(r2, 'C', true);
  ok('换边再战：12-12 计分的局再开也不带 p6', r2.game === 2 && !r2.st.opts.p6 && r2.st.opts.p5 === true);
}
console.log(`\n${pass}/${pass + fail} 通过`); if (fail) process.exit(1);
