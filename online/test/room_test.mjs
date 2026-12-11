// 房间核心逻辑测试：node test/room_test.mjs（先 node build.mjs）
import {newRoom, apply, redact, WH, makeCode, validCode} from '../src/core.js';
import {LOCK, applyLock} from '../src/lock.js';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };

for (const ver of ['classic', 'cards']) {
  const room = newRoom({code: 'ABC234', ver, seed: 7});
  const g = () => new WH.Game(room.st);
  ok(`${ver}：建房后停在需要人操作的阶段`, !!g().owner(), g().ph);
  ok(`${ver}：规则版本保留`, room.st.ver === ver, room.st.ver);
  const o = g().owner(), other = o === 'J' ? 'C' : 'J';
  ok(`${ver}：不是你的回合会被拒绝`, !!apply(room, other, {op: 'doEnd', args: []}).err);
  ok(`${ver}：观战不能操作`, !!apply(room, null, {op: 'doEnd', args: []}).err);
  ok(`${ver}：未知操作被拒绝`, !!apply(room, o, {op: 'next', args: []}).err);
  // 找一支能动的部队做一次移动，然后撤销
  let moved = false;
  for (let k = 0; k < 40 && !moved; k++) {
    const G = g(), s = G.owner(); if (!s) break;
    const us = G.st.units.filter(u => u.side === s && u.kind === 'unit' && /^\d{4}$/.test(u.loc));
    for (const u of us) { const opts = Object.keys(G.moveOptions(u)); if (!opts.length) continue;
      const before = JSON.stringify(room.st.units.find(x => x.id === u.id).loc);
      const r = apply(room, s, {op: 'doMove', args: [u.id, opts[0]]});
      if (r.err) continue;
      ok(`${ver}：移动成功`, room.st.units.find(x => x.id === u.id).loc === opts[0], `${u.name} → ${opts[0]}`);
      ok(`${ver}：可以撤销`, room.undo[s].length === 1);
      apply(room, s, {op: 'undo'});
      ok(`${ver}：撤销后回到原位`, JSON.stringify(room.st.units.find(x => x.id === u.id).loc) === before);
      moved = true; break; }
    if (!moved) apply(room, s, {op: 'doEnd', args: []});
  }
  ok(`${ver}：找到可移动部队`, moved);
  // 双方一直结束阶段（遇到要决定的就选默认），直到终局
  let n = 0;
  while (!room.st.result && n++ < 3000) {
    const G = g(), p = room.st.pending, s = p ? p.side : G.owner();
    if (!s) { ok(`${ver}：不应卡住`, false, G.ph); break; }
    let r;
    if (p && p.kind === 'loss') r = apply(room, s, {op: 'doLoss', args: [p.ids[0]]});
    else if (p && p.kind === 'hold') r = apply(room, s, {op: 'doHold', args: [false]});
    else if (p && p.kind === 'advance') r = apply(room, s, {op: 'doAdvance', args: [[]]});
    else if (p && p.kind === 'react') r = apply(room, s, {op: 'doReact', args: [null]});
    else r = apply(room, s, {op: 'doEnd', args: []});
    if (r.err) { ok(`${ver}：结束阶段`, false, r.err + ' ' + G.ph + ' ' + JSON.stringify(p)); break; }
  }
  ok(`${ver}：一直结束阶段能打完整局`, !!room.st.result, room.st.result && `${room.st.result.band} 第${room.st.result.turn}回合`);
  const rj = redact(room.st, 'J');
  ok(`${ver}：发给玩家的局面没有随机数种子`, rj.rng === undefined && rj.seed === undefined && rj.crng === undefined);
  if (ver === 'cards') ok('cards：对方手牌被隐藏', rj.cards.hand.C.every(x => x === '?') && rj.cards.hand.J.every(x => x !== '?'));
  ok(`${ver}：终局后不能再操作`, !!apply(room, 'J', {op: 'doEnd', args: []}).err);
}
{ const r0 = newRoom({code: 'ABC235', ver: 'classic0', seed: 7}), r1 = newRoom({code: 'ABC236', ver: 'classic', seed: 7});
  ok('经典版（原版规则）：不开增强、调令、将领', r0.st.ver === 'classic' && !r0.st.opts.enh && !r0.st.opts.ord && !r0.st.opts.lead && !r0.st.units.some(u => u.kind === 'HQ'));
  ok('增强版：支援算子、调令开，将领关', r1.st.opts.sup && r1.st.opts.ord && !r1.st.opts.lead && !r1.st.units.some(u => u.kind === 'HQ'));
  ok('不认识的版本按增强版建', newRoom({code: 'ABC237', ver: 'xx', seed: 7}).st.opts.sup === true); }
if (LOCK) {   // 联机网站限定玩法：网页发来别的版本/剧本/迷雾也按 LOCK 建房
  const has = k => k in LOCK;
  for (const o of [{ver: 'classic', scen: 'jj', fog: 'std'}, {ver: 'cards', scen: '', fog: 'light'}, {ver: 'classic0', scen: 'jj'}, {}]) {
    const a = applyLock({code: 'ABC238', seed: 7, ...o}), r = newRoom(a), st = r.st;
    const verOk = !has('ver') || (LOCK.ver === 'cards' ? st.ver === 'cards' : st.ver === 'classic' && !!st.opts.sup === (LOCK.ver === 'classic') && !st.opts.enh);
    const scenOk = !has('scen') || (st.scen || '') === LOCK.scen;
    const fogOk = !has('fog') || WH.fogMode(st) === LOCK.fog;
    ok(`限定 ${JSON.stringify(LOCK)}：网页发 ${JSON.stringify(o)} → 版本${verOk ? '对' : '错'} 剧本${scenOk ? '对' : '错'} 迷雾${fogOk ? '对' : '错'}`, verOk && scenOk && fogOk);
  }
}
const c = makeCode(); ok('房间码格式', validCode(c), c);
ok('房间码拒绝容易看错的字符', !validCode('O0I1L5'));
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
