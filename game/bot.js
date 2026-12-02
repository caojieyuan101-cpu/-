// 人机练习用的简单 AI：每次返回一个操作
'use strict';
const E = require('./engine');

const RANK = { 'SSR': 4, 'SR': 3, 'R': 2, 'N': 1 };
const COUNTER = { '枪': '骑', '骑': '弓', '弓': '枪' };
const power = (c) => (c.type === 'general' ? c.atk + c.hp : c.points);

function nextAction(g, side) {
  const p = g.players[side], o = g.players[1 - side];
  if (g.over || g.current !== side) return null;

  if (g.phase === 'draw') {
    const sum = E.flipSum(g), lim = E.limitOf(g, side);
    const top = E.hasPassive(p, 'peek') ? p.deck[0] : null;
    if (top) return sum + top.points <= lim ? { t: 'flip' } : { t: 'stop' };
    const risk = p.hp < 12 ? 4 : 6; // 残血时更敢赌
    return sum <= lim - risk ? { t: 'flip' } : { t: 'stop' };
  }

  if (p.summonOptions) {
    const best = p.summonOptions.slice().sort((a, b) => (RANK[b.rarity] || 0) - (RANK[a.rarity] || 0) || power(b) - power(a))[0];
    return { t: 'pick', uid: best.uid };
  }
  if (p.stars >= 10) return { t: 'summon' };

  // 部署：先文人，再武将（强的先上）
  const hand = p.hand.filter(c => c.type !== 'junk').sort((a, b) => power(b) - power(a));
  for (const c of hand) {
    if (c.type === 'scholar') {
      const i = p.court.findIndex(x => !x);
      if (i >= 0) return { t: 'deploy', uid: c.uid, zone: 'court', idx: i };
      continue;
    }
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < 5; i++) {
      const mine = p.front[i], foe = o.front[i];
      let score;
      if (mine) {
        if (p.replaced || power(c) < power(mine) + 4) continue;
        score = 0;
      } else score = 3;
      if (foe) score += COUNTER[c.troop] === foe.troop ? 5 : (COUNTER[foe.troop] === c.troop ? -2 : 1);
      else score += 2;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (best >= 0) return { t: 'deploy', uid: c.uid, zone: 'front', idx: best };
  }

  if (E.ultReady(g, side)) {
    const k = p.emperor.ult.key;
    const foes = o.front.filter(Boolean).length;
    const ready = p.front.filter(u => u && !u.sick).length;
    if ((k === 'sweep' && foes >= 2) || (k === 'langjuxu' && p.front.filter(u => u && !u.sick && u.troop === '骑').length >= 2) ||
        (k === 'guandu' && (o.court.filter(Boolean).length >= 1 || p.ownTurns >= 6)) || (k === 'xuanwu' && foes >= 1) || p.ownTurns >= 9) {
      return { t: 'ult' };
    }
  }
  return { t: 'end' };
}

module.exports = { nextAction };
