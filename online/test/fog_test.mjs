// 战争迷雾：服务器发给每一方的局面里没有它看不见的敌军；走一步发现敌军后不能撤销
import {newRoom, apply, redact, WH} from '../src/core.js';
import {createRequire} from 'node:module';
const rq = createRequire(import.meta.url); rq('../../prototype/digital/game/engine.js').init(rq('../src/gen/rules.json'));
const WHAI = rq('../../prototype/digital/game/ai.js');
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const hex = h => /^\d{4}$/.test(h);
// 第四期放开迷雾：经典版第二期规则（开局部署、上一阶段轨迹）也要测
for (const [fog, ver, p2] of [['std', 'classic'], ['light', 'classic'], ['std', 'classic0', true], ['light', 'classic0', true]]) {
  const room = newRoom({code: 'X', ver, seed: 21, fog, p2});
  ok(`${ver}${p2 ? '（第二期规则）' : ''} ${fog}：房间记住迷雾档`, room.st.fog === fog);
  let leaks = [], checks = 0, hidden = 0, n = 0;
  const check = () => {
    for (const side of ['J', 'C', null]) {
      const v = redact(room.st, side); checks++;
      if ('seed' in v || 'rng' in v) leaks.push('种子');
      const mine = side ? room.st.units.filter(u => u.side === side && u.kind === 'unit' && hex(u.loc)).map(u => u.loc) : null;
      for (const u of v.units) {
        if (!hex(u.loc) || u.side === side) continue;
        const real = room.st.units.find(x => x.id === u.id);
        if (u.fog === 'back') { if (u.name !== '敌军' || u.steps !== 1) leaks.push('背面带了真实数据'); if (fog === 'std' && side && !mine.some(h => WH.dist(h, u.loc) <= WH.FOG_RANGE[side])) leaks.push('背面超出视距 ' + u.loc); continue; }
        if (!real) { leaks.push('未知部队 ' + u.id); continue; }
        if (side && !mine.some(h => WH.dist(h, u.loc) <= 1) && !(room.st.recon && room.st.recon[side] || []).includes(u.loc)) leaks.push(`${side}看到了不相邻的敌军正面 ${u.id}@${u.loc}`);
      }
      if (side) { const ids = new Set(v.units.map(u => u.id)); hidden += room.st.units.filter(u => u.side !== side && hex(u.loc) && !ids.has(u.id)).length;
        for (const m of v.moves) if (m[2] !== side && !v.units.some(u => u.side === m[2] && u.loc === m[1])) leaks.push('移动轨迹指向看不见的格');
        const pm = (v.prevMoves && v.prevMoves.moves) || [];
        for (const m of pm) if (m[2] !== side && m[4] && !v.units.some(u => u.id === m[4] && !u.fog)) leaks.push('上一阶段轨迹带了看不见的部队 ' + m[4]);
        if (room.st.ph === 'C-setup' && side === 'J') for (const u of v.units) if (u.side === 'C' && hex(u.loc) && !u.fog) leaks.push('部署时日方看到了中方 ' + u.id); }
    }
  };
  while (!room.st.result && n++ < 200000) {
    const g = new WH.Game(room.st); g.index(); room.st.ctrl = {J: 'ai', C: 'ai'};
    g.ai.J = new WHAI.JapanAI('normal'); g.ai.C = new WHAI.ChinaAI('normal');
    g.step(); room.st = g.st; if ((n % (p2 ? 20 : 100) === 0 || room.st.ph === 'C-setup') && !room.st.result) check();
  }
  ok(`${ver}${p2 ? '/p2' : ''} ${fog}：${checks}次检查，服务器发出的数据没有越过视野`, !leaks.length, leaks.slice(0, 3).join('；'));
  if (fog === 'std') ok(`${ver} ${fog}：确实藏起了部队`, hidden > 0, `累计藏起 ${hidden} 个`);
  const end = redact(room.st, 'J');
  ok(`${ver} ${fog}：终局全部翻开`, end.units.length === room.st.units.length);
}
// 侦察撤销：日方走一步如果新看到中方部队，这一步不能撤销；没发现就可以撤销
{
  let found = {rev: 0, quiet: 0};
  for (let seed = 1; seed <= 6 && !(found.rev && found.quiet); seed++) {
    const room = newRoom({code: 'Y', ver: 'classic', seed, fog: 'std'});
    for (let k = 0; k < 10; k++) { const G = new WH.Game(room.st); if (/move/.test(WH.phaseKind(G.ph))) break; apply(room, G.owner(), {op: 'doEnd', args: []}); }
    const g = new WH.Game(room.st); g.index(); const s = g.owner(); if (!s || !/move/.test(WH.phaseKind(g.ph))) continue;
    for (const u of room.st.units.filter(u => u.side === s && u.kind === 'unit' && hex(u.loc))) {
      const G = new WH.Game(room.st); G.index(); const opts = Object.keys(G.moveOptions(u));
      for (const h of opts) {
        const before = new Set(redact(room.st, s).units.map(x => x.id + (x.fog || '')));
        const r = apply(room, s, {op: 'doMove', args: [u.id, h]}); if (r.err) continue;
        const after = redact(room.st, s).units.filter(x => x.side !== s && hex(x.loc)).map(x => x.id + (x.fog || ''));
        const rev = after.some(x => !before.has(x) && !x.startsWith('fog:'));
        if (rev) { found.rev++; ok('移动后新发现敌军：不能撤销', room.undo[s].length === 0, `${u.id}→${h}`); }
        else { found.quiet++; if (found.quiet === 1) ok('移动没发现敌军：可以撤销', room.undo[s].length > 0); apply(room, s, {op: 'undo'}); }
        if (rev) break;
      }
      if (found.rev && found.quiet) break;
    }
  }
  ok('测到了两种情况', found.rev > 0 && found.quiet > 0, JSON.stringify(found));
}
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
