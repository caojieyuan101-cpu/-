// 像真人的电脑中方（WHAI.HumanChina）对 电脑日军，跑百局给平衡用。node hc_batch.js 局数 中方(human|spar|normal|bold) 剧本(''|jj) optsJSON 起始seed > out.json
// 环境变量：HC='{"cutMin":6}' 改 HumanChina 参数；REAR=off 关电脑日军守后方；LV=逗号分隔的试验杠杆（只在本脚本里改规则，不动引擎）：
//   jsupzoc 中方控制区不挡日军补给（只有站在路上才挡）；jsupadj 有日军相邻的格不被挡；jsup2z 要两个中方格的控制区重叠才挡；dead4 歼4个师团才突然胜利；nofire 中方没有甲种部队时进攻减一栏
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
    repJ: st.stats['日方补充'] || 0, repWaste: st.stats['日方补充浪费'] || 0, atkC: st.stats['中方进攻'] || 0, oos: st.stats['J断补给次数'] || 0});
}
console.log(JSON.stringify(out));
