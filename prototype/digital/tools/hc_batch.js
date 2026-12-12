// 像真人的电脑中方（WHAI.HumanChina）对 电脑日军，跑百局给平衡用。node hc_batch.js 局数 中方(human|spar|normal|bold) 剧本(''|jj) optsJSON 起始seed > out.json
// 环境变量：HC='{"cutMin":6}' 改 HumanChina 参数；REAR=off 关电脑日军守后方；LV=逗号分隔的试验杠杆（只在本脚本里改规则，不动引擎）：
//   jsupzoc 中方控制区不挡日军补给（只有站在路上才挡）；jsupadj 有日军相邻的格不被挡；jsup2z 要两个中方格的控制区重叠才挡；dead4 歼4个师团才突然胜利；jgrace 日军断补给第一回合不受罚、3回合才掉步；airdrop 日军花航空点空投；zapai 杂牌军保存实力（低比例进攻抗命、打残撤回后方）；nosud 取消歼师团突然胜利；jtemp 国军打有补给的日军先算临时步；cord 国军每回合最多 CORD 次进攻；cmove 国军每回合最多 CMOVE 支部队走超过1格；forage 日军断补给只在非平原或被包围时掉步；nofire 中方没有甲种部队时进攻减一栏
// 看结果：python3 hc_report.py out.json ...
const path = require('path'), fs = require('fs');
const D = process.env.DROOT || path.join(__dirname, '..'), G = path.join(D, 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
const LV = (process.env.LV || '').split(',');
if (LV.includes('nofire')) { const o0 = WH.Game.prototype.odds; WH.Game.prototype.odds = function (att, t, sup) { const o = o0.call(this, att, t, sup); if (att.length && att[0].side === 'C' && o.fin >= 0 && !att.some(u => u.q === '甲')) { o.sh.push(['缺重火力', -1]); o.fin = Math.max(-1, o.fin - 1); } return o; }; }
if (LV.includes('dead4')) WH.CAL.jdeadSudden = 4;
if (LV.includes('jsupzoc')) { const s0 = WH.Game.prototype.supply; WH.Game.prototype.supply = function (side) { if (side !== 'J') return s0.call(this, side); const z = this.zoc; this.zoc = () => new Set(); try { return s0.call(this, side); } finally { this.zoc = z; } }; }
if (LV.includes('jsupadj') || LV.includes('jsup2z')) { const s0 = WH.Game.prototype.supply; WH.Game.prototype.supply = function (side) { if (side !== 'J') return s0.call(this, side); const z0 = this.zoc; const g = this;
  this.zoc = function (sd) { const z = z0.call(g, sd); if (sd !== 'C') return z;
    if (LV.includes('jsupadj')) { for (const h of [...z]) if (WH.nbrs(h).some(n => g.occ(n, 'J').some(u => WH.ground(u) && WH.eff(u) >= 1))) z.delete(h); }
    if (LV.includes('jsup2z')) { const cnt = {}; for (const [h, l] of g._idx) { if (!l.length || l[0].side !== 'C' || !l.some(u => WH.eff(u) >= 2)) continue; for (const n of WH.nbrs(h)) if (WH.land(n) && !WH.yz(h, n)) cnt[n] = (cnt[n] || 0) + 1; } for (const h of [...z]) if ((cnt[h] || 0) < 2) z.delete(h); }
    return z; };
  try { return s0.call(this, side); } finally { this.zoc = z0; } }; }
if (LV.includes('jgrace') || LV.includes('airdrop')) {   // 断补给缓冲：jgrace 第一回合随身弹药（打仗不吃断补修正）、连续3回合才掉步；airdrop 日军每回合可花航空点给最多2个要掉步的旅空投（不掉步、本回合打仗算有补给）
  const G0 = WH.Game.prototype, grace = LV.includes('jgrace'), drop = LV.includes('airdrop');
  G0.update_supply = function () { this.index(); const st = this.st; let air = drop ? Math.min(2, Math.floor((st.turn <= 8 ? 3 : 4) / (st.rain ? 2 : 1))) : 0; st._drop = 0;
    for (const side of ['J', 'C']) { const s = this.supply(side);
      const us = this.st.units.filter(u => u.side === side && WH.ground(u)).sort((a, b) => b.steps - a.steps);
      for (const u of us) {
        u.oos = WH.isHex(u.loc) ? (!s.has(u.loc) || u.cut === st.turn) : false; u._drop = 0;
        if (u.oos) { u.oos_turns += 1; this.inc(side + '断补给次数');
          const lim = side === 'J' && grace ? 3 : 2;
          if (u.oos_turns >= lim) { if (side === 'J' && air > 0) { air--; st._drop++; u._drop = st.turn; this.inc('日军空投'); } else { this.lose(u, 1, true, '连续断补给'); } }
        } else u.oos_turns = 0; } } };
  const e0 = G0.enter; G0.enter = function (ph) { const r = e0.call(this, ph); if (ph === 'air' && this.st._drop && this.st.air) { this.st.air.J = Math.max(0, this.st.air.J - this.st._drop); this.st._drop = 0; } return r; };
  const o0 = G0.odds; G0.odds = function (att, t, sup) { const L = [...att, ...this.occ(t)].filter(u => u.side === 'J' && u.oos && ((grace && u.oos_turns < 2) || u._drop === this.st.turn)); L.forEach(u => u.oos = false); try { return o0.call(this, att, t, sup); } finally { L.forEach(u => u.oos = true); } };
}
if (LV.includes('zapai')) {   // 杂牌军保存实力：非中央军低于2:1进攻时每支掷骰，1–2抗命不打；被打到只剩1步时掷骰，1–3撤回后方3回合（回武汉，步数不变）
  const G0 = WH.Game.prototype, zp = u => u.side === 'C' && u.fac && u.fac !== '中央军' && !u.par;
  const d6 = g => { g.st.crng2 = ((g.st.crng2 || (g.st.seed || 7) * 7919 + 12345) * 1103515245 + 12345) % 2147483648; return 1 + Math.floor(g.st.crng2 / 2147483648 * 6); };
  const r0 = G0.roll; G0.roll = function (att, t, sup) { if (att.length && att[0].side === 'C' && !sup._zp) { sup._zp = 1; const o = this.odds(att, t, sup);
      if (o.fin >= 0 && o.fin < 3) { const keep = att.filter(u => !zp(u) || d6(this) > 2); const no = att.filter(u => !keep.includes(u)); if (no.length) { this.inc('杂牌抗命', no.length); no.forEach(u => u.fought = true); if (!keep.length) return null; att = keep; } } }
    return r0.call(this, att, t, sup); };
  const l0 = G0.lose; G0.lose = function (u, n, perm = true, why = '') { l0.call(this, u, n, perm, why);
    if (zp(u) && perm && WH.isHex(u.loc) && u.steps === 1 && u.max >= 2 && !u._kept && d6(this) <= 3) { u._kept = 1; u._back = this.st.turn + 3; u.loc = 'KEEP'; this.inc('杂牌保存实力'); this.index(); } };
  const e0 = G0.enter; G0.enter = function (ph) { if (ph === 'start') for (const u of this.st.units) if (u.loc === 'KEEP' && this.st.turn + 1 >= u._back) { this.index(); const wh = WH.WUHAN.filter(h => this.control(h) === 'C' && this.stack_ok(h, u.steps, 1)); if (wh.length) { u.loc = wh[0]; this.index(); } } return e0.call(this, ph); };
}
if (LV.includes('nosud')) WH.CAL.jdeadSudden = 99;   // 以空间换时间：取消歼师团突然胜利
if (LV.includes('jtemp')) {   // 打得退、吃不掉：国军打有补给的日军，守方损失先算临时步（打散建制，回到补给后恢复）；3:1以上第一步永久；已经全是临时步才永久掉步；断补给的照常永久
  const G0 = WH.Game.prototype, a0 = G0.alloc;
  G0.alloc = function (units, n, why = '战斗') { const lc = this.st.lastCombat;
    if (why !== '防守结果' || !lc || lc.aside !== 'C' || !units.length || units[0].side !== 'J' || units.every(u => u.oos)) return a0.call(this, units, n, why);
    units = units.filter(u => u.steps > 0); let perm1 = lc.fin >= 4;
    while (n > 0 && units.length) { const u = units.slice().sort((x, y) => WH.eff(y) - WH.eff(x))[0];
      if (perm1 || u.oos || WH.eff(u) <= 1) { this.lose(u, 1, true, why); perm1 = false; } else { this.lose(u, 1, false, why); this.inc('日军打散建制'); }
      n -= 1; units = units.filter(x => x.steps > 0 && x.loc.length === 4); } };
}
if (LV.includes('cord')) {   // 指挥不灵：国军每回合最多 CORD（默认3）次进攻
  const G0 = WH.Game.prototype, r0 = G0.roll, N = +(process.env.CORD || 3);
  G0.roll = function (att, t, sup) { if (att.length && att[0].side === 'C') { const st = this.st; if (st._ct !== st.turn) { st._ct = st.turn; st._cn = 0; } if (st._cn >= N) { att.forEach(u => u.fought = true); this.inc('国军令不及'); return null; } st._cn++; } return r0.call(this, att, t, sup); };
}
if (LV.includes('cmove')) {   // 指挥不灵：国军移动阶段每回合最多 CMOVE 支部队走超过1格（铁路、反应不算）
  const G0 = WH.Game.prototype, m0 = G0.move, K = +(process.env.CMOVE || 99);
  G0.move = function (u, dest, how = 'move') { const st = this.st;
    if (u.side === 'C' && how === 'move' && /^C-move/.test(this.ph || '') && WH.isHex(u.loc) && WH.dist(u.loc, dest) > 1) {
      if (st._mt !== st.turn) { st._mt = st.turn; st._mn = 0; } if (st._mn >= K) { this.inc('国军调动不及'); return; } st._mn++; this.inc('国军远调'); }
    return m0.call(this, u, dest, how); };
}
if (LV.includes('forage')) {   // 就地征发：日军断补给时，只有在山地/丘陵/沼泽或被国军包围才永久掉步；平原上靠征发撑住（打仗照样吃断补修正）
  const G0 = WH.Game.prototype, l0 = G0.lose;
  G0.lose = function (u, n, perm = true, why = '') { if (why === '连续断补给' && u.side === 'J' && WH.isHex(u.loc) && WH.TERR[u.loc] === 'p' && !this.surrounded(u.loc, 'C')) { this.inc('日军就地征发'); return; } return l0.call(this, u, n, perm, why); };
}
const {SparChina} = require(path.join(D, 'tools/spar.js'));
const N = +(process.argv[2] || 40), CS = process.argv[3] || 'normal', SC = process.argv[4] || undefined, OPTS = process.argv[5] ? JSON.parse(process.argv[5]) : undefined, S0 = +(process.argv[6] || 1000);
const out = [];
for (let i = 0; i < N; i++) {
  const g = WH.Game.create({seed: S0 + i, ver: 'classic0', scen: SC, opts: OPTS, ctrl: {J: 'ai', C: 'ai'}, style: {J: process.env.JS || 'normal', C: 'normal'}});
  g.ai.J = new WHAI.JapanAI(process.env.JS || 'normal', 'auto'); if (process.env.REAR === 'off') g.ai.J.rear = false; g.ai.C = CS === 'human' ? Object.assign(new WHAI.HumanChina(), JSON.parse(process.env.HC || '{}')) : CS === 'spar' ? new SparChina() : CS.startsWith('mass') ? (() => { const a = new SparChina(+CS.slice(4) || 1.5); return a; })() : new WHAI.ChinaAI(CS);
  let k = 0; while (!g.st.result && k++ < 300000) { if (g.step() === 'wait') { console.error('卡住', i, g.ph); break; } }
  const st = g.st; g.index();
  const ctl = Object.keys(WH.VP).concat(Object.keys((WH.SCN(st) || {}).vp || {})).filter((h, j, a) => a.indexOf(h) === j && g.control(h) === 'J');
  out.push({seed: S0 + i, band: st.result.band, sudden: st.result.sudden, turn: st.result.turn, vp: st.result.vp, jDead: st.jDead, lossJ: st.lossJ, lossC: st.lossC, ev: st.events, wuhan: st.wuhanTurn, ctl, parts: g.vpParts(),
    repJ: st.stats['日方补充'] || 0, repWaste: st.stats['日方补充浪费'] || 0, atkC: st.stats['中方进攻'] || 0, oos: st.stats['J断补给次数'] || 0, lv: {抗命: st.stats['杂牌抗命'] || 0, 保存: st.stats['杂牌保存实力'] || 0, 空投: st.stats['日军空投'] || 0, 断补掉步: st.stats['J损失:连续断补给'] || 0, 打散: st.stats['日军打散建制'] || 0, 令不及: st.stats['国军令不及'] || 0, 中攻: st.stats['中方进攻'] || 0, 远调: st.stats['国军远调'] || 0, 调动不及: st.stats['国军调动不及'] || 0, 征发: st.stats['日军就地征发'] || 0}});
}
console.log(JSON.stringify(out));
