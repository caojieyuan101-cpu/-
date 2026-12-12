// 整改第二期（联机房间）：开局部署对日方保密、让分、换边再战、对局记录新字段。纯逻辑测试：node test/p2_room_test.mjs（先 node build.mjs）
import {newRoom, apply, setReady, summary, redact, voteRematch, seriesInfo, seriesScore, WH} from '../src/core.js';
globalThis.WH = WH; await import('../public/ai.js'); const WHAI = globalThis.WHAI;
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const seat = room => { room.seats.J = {token: 'tj', name: '老曹'}; room.seats.C = {token: 'tc', name: '同学'}; setReady(room, 'J', true); setReady(room, 'C', true); };
const finish = room => { const g = new WH.Game(room.st); g.st.ctrl = {J: 'ai', C: 'ai'}; g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal'); g.index();
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break; g.st.ctrl = {J: 'human', C: 'human'}; room.st = g.st; };
const loc = (st, id) => (st.units.find(u => u.id === id) || {}).loc;

// 1. 开局部署：中方摆、日方和观战看不到
{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 11, lobby: true}); seat(room);
  const g = new WH.Game(room.st); g.index();
  ok('开局先进中方部署阶段', g.ph === 'C-setup' && g.owner() === 'C' && !!room.st.setup0);
  const u = room.st.units.find(x => x.side === 'C' && x.id in room.st.setup0 && g.deployOptions(x).length), to = g.deployOptions(u)[0], from = u.loc;
  ok('日方这时不能走', !!apply(room, 'J', {op: 'doEnd', args: []}).err);
  const r = apply(room, 'C', {op: 'doMove', args: [u.id, to]});
  ok('中方挪一支部队', !r.err && loc(room.st, u.id) === to, r.err || `${u.name} ${from}→${to}`);
  ok('中方自己看到新位置', loc(redact(room.st, 'C'), u.id) === to);
  ok('日方看到的还是默认位置', loc(redact(room.st, 'J'), u.id) === from);
  ok('观战看到的也是默认位置', loc(redact(room.st, null), u.id) === from);
  ok('发给日方的局面里没有这步的战报', !JSON.stringify(redact(room.st, 'J').log || []).includes(to));
  ok('部署可以撤销', room.undo.C.length === 1 && !apply(room, 'C', {op: 'undo'}).err && loc(room.st, u.id) === from);
  apply(room, 'C', {op: 'doMove', args: [u.id, to]});
  ok('恢复默认摆法', !apply(room, 'C', {op: 'doDeployReset', args: []}).err && loc(room.st, u.id) === from);
  ok('日方不能替中方恢复', !!apply(room, 'J', {op: 'doDeployReset', args: []}).err);
  apply(room, 'C', {op: 'doMove', args: [u.id, to]});
  const e = apply(room, 'C', {op: 'doEnd', args: []});
  ok('部署完成后日方看到真实位置', !e.err && loc(redact(room.st, 'J'), u.id) === to && room.st.deployed === 1 && !room.st.setup0);
  ok('部署完轮到日方', new WH.Game(room.st).owner() === 'J');
  ok('部署完不能再恢复默认', !!apply(room, 'C', {op: 'doDeployReset', args: []}).err);
}

// 2. 开关：p2=false 的房间没有部署阶段，按第一期规则
{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 11, p2: false});
  ok('关掉第二期：直接日方先走', !room.st.setup0 && !room.st.opts.p2 && new WH.Game(room.st).owner() === 'J');
  const a = newRoom({code: 'ABC234', ver: 'classic', seed: 11}), b = newRoom({code: 'ABC234', ver: 'cards', seed: 11});
  ok('增强版、卡牌版没有部署阶段', !a.st.setup0 && !b.st.setup0 && !a.st.opts.p2 && !b.st.opts.p2);
}

// 3. 让分
{ const a = newRoom({code: 'ABC234', ver: 'classic0', seed: 5}), b = newRoom({code: 'ABC234', ver: 'classic0', seed: 5, handi: -3}), c = newRoom({code: 'ABC234', ver: 'classic0', seed: 5, handi: 99});
  const v = r => { const g = new WH.Game(r.st); g.index(); return g.vp(); };
  ok('让分记在局面里', !a.st.opts.handi && b.st.opts.handi === -3);
  ok('让3分给中方：日方胜利点少3', v(b) === v(a) - 3, `${v(a)} → ${v(b)}`);
  ok('让分最多5', c.st.opts.handi === 5);
  ok('乱填按不让分', !newRoom({code: 'ABC234', ver: 'classic0', handi: 'x'}).st.opts.handi);
}

// 4. 换边再战
{ const room = newRoom({code: 'XYZ234', ver: 'classic0', seed: 1003, lobby: true, handi: -2}); seat(room);
  ok('没打完不能提议再战', !!voteRematch(room, 'J', true).err);
  finish(room); room.logged = true; room.think = {J: 9, C: 9};
  const r1 = room.st.result, s1 = summary(room);
  ok('第一局打完', !!r1 && s1.game === 1 && s1.prev === null && s1.p2 === true && s1.handi === -2 && (s1.deployed === 0 || s1.deployed > 0), `${r1.band} ${r1.vp}分`);
  ok('摘要：汉口是否失守', typeof s1.hankou === 'boolean');
  ok('观战不能提议', !!voteRematch(room, null, true).err);
  let r = voteRematch(room, 'J', true);
  ok('一方提议：还不开', r.ok && !r.swapped && room.again.J && !room.again.C && !!room.st.result);
  ok('房间信息里看得到谁点了', seriesInfo(room).again.J === true && seriesInfo(room).again.C === false && seriesInfo(room).game === 1);
  r = voteRematch(room, 'J', false); ok('可以取消提议', r.ok && !room.again.J);
  voteRematch(room, 'J', true); r = voteRematch(room, 'C', true);
  ok('双方都点了：开第二局', r.swapped === true && !room.st.result && room.game === 2 && room.st.turn === 1);
  ok('座位对调，口令跟着人走', room.seats.J.token === 'tc' && room.seats.J.name === '同学' && room.seats.C.token === 'tj');
  ok('让分跟着人走（符号取反）', room.st.opts.handi === 2);
  ok('第二局同样的规则，重新部署', room.st.opts.p2 === true && !!room.st.setup0 && new WH.Game(room.st).owner() === 'C');
  ok('第一局战果留在房间里', room.hist.length === 1 && room.hist[0].vp === r1.vp && room.hist[0].names.J === '老曹' && room.hist[0].score === seriesScore({result: r1, ver: 'classic', opts: {c2: true, p2: true}}));
  ok('第二局重新计用时、撤销、记录标记', room.think.J === 0 && room.undo.C.length === 0 && room.logged === false && room.again === null);
  ok('第二局能走', !apply(room, 'C', {op: 'doEnd', args: []}).err && !apply(room, 'J', {op: 'doEnd', args: []}).err);
  finish(room);
  const s2 = summary(room);
  ok('第二局摘要带上一局，能算两局合计', s2.game === 2 && s2.prev && s2.prev.vp === r1.vp && s2.prev.names.J === '老曹' && s2.names.J === '同学' && typeof s2.score === 'number', `第一局 ${s2.prev.score}，第二局 ${s2.score}`);
  ok('摘要里没有座位口令', !/"t[jc]"|token/.test(JSON.stringify(s2)));
  voteRematch(room, 'J', true); voteRematch(room, 'C', true);
  ok('还可以再来第三局（又换回来）', room.game === 3 && room.seats.J.token === 'tj' && room.st.opts.handi === -2 && room.hist.length === 2);
}

// 5. 突然胜利折算成固定分
{ const B = WH.P2.bands, st = (band, vp, sudden) => ({ver: 'classic', opts: {c2: true, p2: true}, result: {band, vp, sudden}});
  ok('普通结束按实际分', seriesScore(st('J小胜', 28, false)) === 28);
  ok('日方突然胜利：至少大胜线+10', seriesScore(st('J大胜', 12, true)) === B[0] + 10 && seriesScore(st('J大胜', 60, true)) === 60);
  ok('中方突然胜利：至多中方小胜线−10', seriesScore(st('C大胜', 30, true)) === B[3] - 10 && seriesScore(st('C大胜', -5, true)) === -5);
}

// 6. 老房间（第一期建的，没有新字段）照常
{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 3, p2: false}); delete room.game; delete room.hist;
  ok('老房间信息', seriesInfo(room).game === 1 && seriesInfo(room).hist.length === 0 && seriesInfo(room).again === null);
  finish(room); const s = summary(room);
  ok('老规则的局：摘要标明不是第二期', s.p2 === false && s.deployed === null && s.handi === 0);
  room.seats.J = {token: 'a', name: 'A'}; room.seats.C = {token: 'b', name: 'B'};
  voteRematch(room, 'J', true); voteRematch(room, 'C', true);
  ok('老规则的局再战仍是老规则', room.game === 2 && !room.st.opts.p2 && !room.st.setup0 && room.st.opts.c2 === true);
}
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
