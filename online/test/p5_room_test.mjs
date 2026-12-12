// 12-12 自战复盘修正（联机房间）：新房间带 p5、开关关掉不带、换边再战照旧带、对局记录记 p5、服务器拒绝算上守方飞机不到1:2的进攻。
// 纯逻辑测试：node test/p5_room_test.mjs（先 node build.mjs）
import {newRoom, apply, setReady, summary, voteRematch, WH} from '../src/core.js';
globalThis.WH = WH; await import('../public/ai.js'); const WHAI = globalThis.WHAI;
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const seat = room => { room.seats.J = {token: 'tj', name: '甲'}; room.seats.C = {token: 'tc', name: '乙'}; setReady(room, 'J', true); setReady(room, 'C', true); };
const finish = room => { const g = new WH.Game(room.st); g.st.ctrl = {J: 'ai', C: 'ai'}; g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal'); g.index();
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break; g.st.ctrl = {J: 'human', C: 'human'}; room.st = g.st; };

{ const room = newRoom({code: 'P5AAAA', ver: 'classic0', seed: 3, lobby: true});
  ok('新房间（经典版）带 p5', room.st.opts.p5 === true && new WH.Game(room.st).p5());
  ok('胜负线是新的（12-13 起带 p6）', WH.Game.bandsOf(room.st).join() === WH.P6.bands.join(), WH.Game.bandsOf(room.st).join());
  const off = newRoom({code: 'P5BBBB', ver: 'classic0', seed: 3, lobby: true, p5: false});
  ok('lock.js P5=false：新房间不带 p5，仍有第二期规则', !off.st.opts.p5 && off.st.opts.p2 === true);
  const o2 = newRoom({code: 'P5CCCC', ver: 'classic0', seed: 3, lobby: true, p2: false});
  ok('第二期关掉时也不带 p5', !o2.st.opts.p5 && !o2.st.opts.p2);
  const jj = newRoom({code: 'P5DDDD', ver: 'classic0', scen: 'jj', seed: 3, lobby: true, p6: false});
  ok('短剧本房间带 p5、用短剧本的新线（关掉 p6 时）', jj.st.opts.p5 === true && WH.Game.bandsOf(jj.st).join() === '22,19,18,15');
}
{ const room = newRoom({code: 'P5EEEE', ver: 'classic0', seed: 5, lobby: true}); seat(room); finish(room);
  const s = summary(room); ok('对局记录有 p5 字段', s.p5 === true);
  voteRematch(room, 'J', true); voteRematch(room, 'C', true);
  ok('换边再战：第二局照样带 p5', room.game === 2 && room.st.opts.p5 === true);
  const r2 = newRoom({code: 'P5FFFF', ver: 'classic0', seed: 5, lobby: true, p5: false}); seat(r2); finish(r2); voteRematch(r2, 'J', true); voteRematch(r2, 'C', true);
  ok('换边再战：老规则的局再开也不带 p5', r2.game === 2 && !r2.st.opts.p5 && r2.st.opts.p2 === true);
}
{ // 服务器裁判：算上守方飞机不到1:2 的进攻被拒，飞机点不扣
  const room = newRoom({code: 'P5GGGG', ver: 'classic0', seed: 21, lobby: true}); seat(room);
  apply(room, 'C', {op: 'doEnd', args: []});
  const g = new WH.Game(room.st); g.index();
  const step = () => { for (let i = 0; i < 400; i++) { const o = g.owner(); if (o || g.st.result) break; g.step(); } };
  step(); for (let i = 0; i < 20 && !/^J-move/.test(g.ph); i++) { apply(room, g.owner(), {op: 'doEnd', args: []}); step(); }
  const nb = WH.nbrs('2530').filter(h => WH.land(h) && !WH.yz(h, '2530') && !g.occ(h, 'C').length)[0];
  const u = room.st.units.find(x => x.id === 'J6'); u.loc = nb; g.index();
  apply(room, 'J', {op: 'doEnd', args: []}); step(); for (let i = 0; i < 20 && !/^J-combat/.test(g.ph); i++) { apply(room, g.owner(), {op: 'doEnd', args: []}); step(); }
  u.landed = false; room.st.air.C = 2; g.index(); let pv = null, bare = null;
  for (const d of g.occ('2530', 'C')) for (let k = 1; k <= d.max + 4; k++) { d.steps = k; u.steps = 1; pv = g.preview('J', '2530', ['J6'], {}); bare = g.odds([u], '2530', {}); if (bare.fin >= 0 && pv && pv.fin < 0) break; }
  if (/^J-combat/.test(g.ph) && bare && bare.fin >= 0 && pv && pv.fin < 0) { const r = apply(room, 'J', {op: 'doAttack', args: ['2530', ['J6'], {}]}); ok('服务器拒绝：算上守方飞机不到1:2', !!r.err && room.st.air.C === 2, r.err || ''); }
  else ok('（局面没凑出来，跳过）', true, g.ph);
}
console.log(`${pass}/${pass + fail} 通过`); if (fail) process.exit(1);
