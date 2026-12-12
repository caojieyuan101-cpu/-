// 陪练中方（只给对打测试用，不进网页）：像真人一样集中兵力反击——
// 移动阶段先找日军最弱的格，把够得着的国军凑到它周围（凑够约3倍攻防比），再按普通电脑中方走剩下的；战斗阶段2:1以上就打。
// 用法：const {SparChina} = require('./spar.js'); g.ai.C = new SparChina();
const path = require('path');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
const {nbrs, isHex, eff, ground, onMap, yz, dist} = WH;
class SparChina extends WHAI.ChinaAI {
  constructor(ratio = 3) { super('bold'); this.att_min = 3; this.ratio = ratio; this.strikes = 0; }
  move(g) {
    g.index();
    const ez = g.zoc('J');
    const jd = h => g.occ(h, 'J').reduce((t, u) => t + eff(u) * u.d, 0) * (WH.TERR[h] === 'm' ? 2 : WH.TERR[h] === 'h' ? 1.5 : 1) * (WH.FORT[h] ? 2 : 1);
    const targets = [...new Set(g.units.filter(u => u.side === 'J' && ground(u) && isHex(u.loc)).map(u => u.loc))].map(h => [jd(h), h]).sort((a, b) => a[0] - b[0]);
    const lastDef = u => (u.loc in WH.VP || WH.FORT[u.loc]) && g.occ(u.loc, 'C').filter(x => x !== u).length === 0;
    const used = new Set();
    for (const [d, h] of targets) {
      if (!d) continue;
      const spots = nbrs(h).filter(n => isHex(n) && !yz(n, h) && WH.TERR[n] !== 'w' && !g.occ(n, 'J').length);
      const cand = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.moved && !u.reacted && !used.has(u) && !lastDef(u) && dist(u.loc, h) <= 8);
      const plan = []; let A = 0;
      for (const u of cand.sort((a, b) => eff(b) * b.a - eff(a) * a.a)) {
        if (nbrs(h).includes(u.loc) && !yz(u.loc, h)) { plan.push([u, u.loc]); A += eff(u) * u.a; continue; }
        const R = g.reach(u, null, false, ez);
        const n = spots.find(x => R.has(x) && g.stack_ok(x, u.steps, 1)); if (!n) continue;
        plan.push([u, n]); A += eff(u) * u.a;
        if (A >= this.ratio * d) break;
      }
      if (A < this.ratio * d) continue;
      for (const [u, n] of plan) { used.add(u); if (u.loc !== n) { g.move(u, n); g.index(); } }
      this.strikes++;
    }
    super.move(g);
  }
}
module.exports = {SparChina};
