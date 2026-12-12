// 整改第三期（联机房间）：防守预设、空阶段自动跳过。纯逻辑测试：node test/p3_room_test.mjs（先 node build.mjs）
import {newRoom, apply, setReady, WH} from '../src/core.js';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const seat = room => { room.seats.J = {token: 'tj', name: '老曹'}; room.seats.C = {token: 'tc', name: '同学'}; setReady(room, 'J', true); setReady(room, 'C', true); };
const ph = room => new WH.Game(room.st).ph;

{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 11, lobby: true}); seat(room);
  apply(room, 'C', {op: 'doEnd', args: []});   // 部署完成
  ok('轮到日方', /^J-res/.test(ph(room)), ph(room));
  const r = apply(room, 'C', {op: 'doAuto', args: ['fort', 'auto']});
  ok('不是自己的回合也能设防守预设', !r.err && room.st.auto.C.hold === 'fort' && room.st.auto.C.loss === 'auto', r.err);
  ok('观战不能设', !!apply(room, null, {op: 'doAuto', args: ['fort', 'auto']}).err);
  ok('乱写的预设被拒', !!apply(room, 'J', {op: 'doAuto', args: ['x', 'auto']}).err);
  apply(room, 'J', {op: 'doEnd', args: []});   // 预备 → 中方调令
  const u = room.st.units.find(x => x.side === 'C' && !x.active && x.group !== 3 && x.group !== 9);
  apply(room, 'C', {op: 'doActivate', args: [u.id]});
  const n0 = room.undo.C.length;
  apply(room, 'C', {op: 'doAuto', args: ['never', 'ask']});
  ok('设预设不算一步，撤销记录还在', room.undo.C.length === n0 && n0 > 0, `${n0}`);
  ok('还能撤销刚才的调令', !apply(room, 'C', {op: 'undo'}).err && !room.st.units.find(x => x.id === u.id).active);
}
{ // 第1回合日方不动：日方战斗阶段没有目标，服务器自动跳过
  const room = newRoom({code: 'ABC235', ver: 'classic0', seed: 11, lobby: true}); seat(room);
  apply(room, 'C', {op: 'doEnd', args: []});
  for (let i = 0; i < 6 && !/^C-move/.test(ph(room)); i++) { const g = new WH.Game(room.st); apply(room, g.owner(), {op: 'doEnd', args: []}); }
  ok('反应结束后直接到中方移动', /^C-move/.test(ph(room)), ph(room));
  ok('战报里记了自动跳过', room.st.log.some(e => /日方战斗（11军）：没有能打的目标，自动跳过/.test(e.text)));
}
console.log(`\n${pass} 通过，${fail} 失败`); if (fail) process.exit(1);
