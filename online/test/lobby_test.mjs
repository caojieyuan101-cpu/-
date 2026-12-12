// 整改第一期：双方就绪才开局、用时统计、对局结束后的战果摘要。纯逻辑测试：node test/lobby_test.mjs（先 node build.mjs）
import {newRoom, apply, setReady, summary, WH} from '../src/core.js';
globalThis.WH = WH; await import('../public/ai.js'); const WHAI = globalThis.WHAI;   // 电脑对手（只用来把一局快速打完）
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };

// 1. 老写法（不带 lobby）：建房就能走，和以前一样；老房间没有 started 字段也按已开局算
{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 7});
  ok('不带 lobby 的房间直接能走（先是中方开局部署）', room.started === undefined && !apply(room, 'C', {op: 'doEnd', args: []}).err && !apply(room, 'J', {op: 'doEnd', args: []}).err);
  ok('已开局的房间不能再点准备', !!setReady(room, 'J', true).err); }

// 2. 带 lobby：双方入座并都就绪才开局
{ const room = newRoom({code: 'ABC234', ver: 'classic0', seed: 7, lobby: true});
  room.seats.J = {token: 'a', name: '老曹'};
  ok('新房间未开局', room.started === false && room.ready.J === false && room.ready.C === false);
  const r0 = apply(room, 'J', {op: 'doEnd', args: []});
  ok('开局前房主走子被拒绝', !!r0.err && /还没开局/.test(r0.err), r0.err);
  ok('观战不能点准备', !!setReady(room, null, true).err);
  let r = setReady(room, 'J', true);
  ok('房主先点准备：对手没到，不开局', r.ok && !r.started && room.started === false);
  ok('只有一方就绪时仍不能走', !!apply(room, 'J', {op: 'doEnd', args: []}).err);
  room.seats.C = {token: 'b', name: '同学'};
  ok('对手入座但没点准备：不开局', room.started === false);
  r = setReady(room, 'J', false); ok('可以取消准备', r.ok && room.ready.J === false);
  setReady(room, 'C', true); ok('一方取消后另一方就绪也不开局', room.started === false);
  r = setReady(room, 'J', true);
  ok('双方都就绪：开局', r.started === true && room.started === true && room.startedAt > 0);
  ok('开局后不能再改准备', !!setReady(room, 'C', false).err);
  ok('开局后先是中方开局部署：日方还不能走', !!apply(room, 'J', {op: 'doEnd', args: []}).err && !apply(room, 'C', {op: 'doEnd', args: []}).err);
  ok('中方部署完，日方可以走', !apply(room, 'J', {op: 'doEnd', args: []}).err);
  ok('开局后仍然按回合：还没轮到的日方被拒绝', !!apply(room, 'J', {op: 'doEnd', args: []}).err);
  // 用时：两步之间的等待算在走这一步的人头上，超过5分钟按5分钟
  room.updated = Date.now() - 90 * 1000; apply(room, 'C', {op: 'doEnd', args: []});
  ok('用时记在走子一方头上', room.think.C >= 89000 && room.think.C <= 92000 && room.cmds.C === 2, JSON.stringify(room.think));
  const o = new WH.Game(room.st).owner();
  room.updated = Date.now() - 3600 * 1000; apply(room, o, {op: 'doEnd', args: []});
  ok('离开太久只算5分钟', room.think[o] - (o === 'C' ? 90000 : 0) <= 301000 + 2000, JSON.stringify(room.think));
}

// 3. 对局结束后的战果摘要：用电脑把一局打完，再看摘要
{ const room = newRoom({code: 'XYZ234', ver: 'classic0', seed: 1003, lobby: true});
  room.seats.J = {token: 'secret-j', name: '老曹'}; room.seats.C = {token: 'secret-c', name: '同学'}; setReady(room, 'J', true); setReady(room, 'C', true);
  const g = new WH.Game(room.st); g.st.ctrl = {J: 'ai', C: 'ai'}; g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = new WHAI.ChinaAI('normal'); g.index();
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break;
  room.st = g.st; room.think = {J: 25 * 60000, C: 31 * 60000};
  const s = summary(room), txt = JSON.stringify(s);
  ok('摘要：有胜负和分数', !!s.band && typeof s.vp === 'number' && s.turn >= 1, `${s.band} ${s.vp}分 第${s.turn}回合`);
  ok('摘要：分数构成加起来等于总分', s.parts.total === s.vp || s.sudden, JSON.stringify(s.parts));
  ok('摘要：各要地失守回合', s.events['马当'] >= 1, JSON.stringify(s.events));
  ok('摘要：双方损失和进攻次数', s.lossC > 0 && s.atk.J > 0 && s.atk.C >= 0, `损失 日${s.lossJ} 中${s.lossC}，进攻 日${s.atk.J} 中${s.atk.C}`);
  ok('摘要：进攻次数和战报对得上', s.atk.J + s.atk.C === g.st.log.filter(e => /^(日方|中方)进攻/.test(e.text)).length);
  ok('摘要：双方用时（分钟）', s.mins.J === 25 && s.mins.C === 31);
  ok('摘要：只有昵称，没有座位口令、局面、随机数', s.names.J === '老曹' && s.names.C === '同学' && !/secret|token|"units"|"seed"|"rng"|"log"/.test(txt), txt.length + '字节');
  ok('摘要：版本信息', s.ver === 'classic' && s.c2 === true && s.enh === false && s.scen === '');
}
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
