/* 武汉会战1938 电脑对手。逐条对照 prototype/sim/ai.py 移植。
   日方沿历史进攻轴线推进，够比例才打；中方守下一个要点，能反应就补强受威胁的格，比例好才反击。
   战斗改成“每次调用打一仗”（combatStep），这样人类守方要做坚守决定时可以停下来等。 */
(function (root) {
'use strict';
const WH = root.WH || (typeof require !== 'undefined' ? require('./engine.js') : null);
const {dist, nbrs, yz, land_dist, bank_side, onMap, eff, ground, VP, FORT, WUHAN, CITY} = WH;
const rootOf = u => u.par || u.id;
/* 司令部算子挪到3格内最合适的部队上：score(部队) 越大越好 */
function placeHQ(g, s, score) {
  const opts = g.supportOptions(s.id).map(i => g.unit(i)); if (!opts.length) return;
  const cur = s.follow && g.unit(s.follow); let best = cur && onMap(cur) && cur.loc === s.loc ? cur : null, bv = best ? score(best) + 0.5 : -Infinity;
  for (const u of opts) { const v = score(u); if (v > bv) { bv = v; best = u; } }
  if (best && (best.id !== s.follow || best.loc !== s.loc)) { s.loc = best.loc; s.follow = best.id; }
}

const AXES = {
  '江北': ['3721', '3219', '2821', '2725', '2526', '2125', '1927', '1825', '1722', '1217', '0717', '0619'],
  '江南': ['3226', '3128', '2829', '2530', '2230', '1829', '1628', '1425', '1322', '0721'],
  '南浔': ['2530', '2333', '2334', '2337', '2441'],
  '北路': ['3906', '3107', '2406', '2307', '1907', '1710', '1413', '0717', '0619'],
  '信阳': ['2202', '1503', '0902', '0402', '0308', '0216', '0619'],
};
const ASSIGN = {JHATA: '江南', J6: '江北', J116: null, J106: '南浔', J101: '南浔', J9: '江南', J27: '江南',
  J18: '江南', J15: '江北', J10: '北路', J13: '信阳', J16: '信阳', J3: '北路'};
const ATT_MIN = 4, ATT_MIN_OBJ = 4;
const minBy = (arr, f) => { let b, bv = Infinity; for (const x of arr) { const v = f(x); if (v < bv) { bv = v; b = x; } } return b; };
const jHexes = g => [...g._idx].filter(([h, l]) => l.length && l[0].side === 'J').map(([h]) => h);
const minDist = (h, list) => list.length ? Math.min(...list.map(j => dist(h, j))) : 99;
const VPKEYS = ['0619', '0721', '0620', '0402', '2441', '2530', '1927', '3721', '3226', '2829'];   // 与 Python 的 VP 字典顺序一致

class JapanAI {
  constructor(style = 'normal', reserves = 'auto') {
    this.style = style; this.reserves_policy = reserves;
    this.att_min = style === 'bold' ? 3 : ATT_MIN;
    this.att_obj = style === 'bold' ? 3 : ATT_MIN_OBJ;
    this.targets = {}; this.split = false; this.fear = 2; this.advN = 1; this.supPen = 25;
    // 第14步加强：分配目标、精简攻击编组、守住要地、不孤军登陆
    this.sAssign = true; this.sHold = true; this.sRiver = true; this.sLean = true; this.objs = {}; this.goalCol = 7; this.load = 3;
    // 群测加强（经典版原版规则）：移动前先编组进攻、算上中方飞机助守；'auto'＝只在经典版原版规则下开
    this.plan = 'auto'; this.planGoal = 5; this.done = new Set();
    this.p2fear = 3; this.tm = null;   // 第二期适配：国军能压上来的进攻力达到这格防御的3倍就算危险（对打试过2.2太保守、4太冒失）
    this.rear = true; this.rearCol = 3; this.rearObj = {};   // 第5条：守后方（国军能凑到2:1打日军占着的要地就回防）
  }
  reserves(g) {
    const t = g.st.turn, p = this.reserves_policy;
    if (g.sup && g.sup()) this.rebase(g);
    if (g.lead && g.lead() && !g.st.reconAt && !g.st.rain && !g.armyUnled('11军') && g.hqOn('okamura')) {   // 冈村到任后派侦察，给寻隙穿插和炮击找目标
      g.index(); const jl = g.units.filter(u => u.side === 'J' && ground(u) && u.army === '11军' && onMap(u)).map(u => u.loc);
      const ch = [...g._idx].filter(([h, l]) => l[0].side === 'C').map(([h]) => h); let best = null;
      for (const h of ch) { if (minDist(h, jl) > 3) continue; const v = ch.filter(x => dist(x, h) <= 3).length - minDist(h, jl) * 0.3; if (!best || v > best[0]) best = [v, h]; }
      if (best) g.st.reconAt = best[1];
    }
    const release = (uid, key) => { const u = g.unit(uid); if (u && u.loc === 'RES') { for (const x of g.units) if ((x.par || x.id) === uid) x.loc = 'D'; g.st.res[key] = true; g.inc('调用' + (u.name0 || u.name)); g.say('日方调用' + (u.name0 || u.name), 'J'); } };
    if (p === 'all') {
      if (t >= 9 && t <= 14) release('J18', 'r18');
      if (t >= 9) release('J15', 'r15');
      if (t >= 5 && !g.st.res.r116) g.st.res.r116 = true;
    } else if (p === 'auto') {
      const late = t >= 11 && !('田家镇' in g.st.breach);
      if (late && t <= 14) release('J18', 'r18');
      if (late) release('J15', 'r15');
    }
  }
  objective(g, u) {
    if (this.rearObj[u.id]) return this.rearObj[u.id];
    if (this.sAssign && this.objs[u.id]) return this.objs[u.id];
    return this.baseObjective(g, u);
  }
  scenLeft(g, u) {   // 短剧本：只围绕剧本的得分点打，按“近、分高”排序
    const sc = WH.SCN(g.st); if (!sc || !sc.vp) return null;
    const left = Object.keys(sc.vp).filter(h => g.control(h) !== 'J' || g.occ(h, 'C').length);
    return left.sort((a, b) => (dist(u.loc, a) - 3 * sc.vp[a]) - (dist(u.loc, b) - 3 * sc.vp[b]));
  }
  /* 支援算子版：江段要从下游依次打通，补给才跟得上。离下一道没突破的阻塞线6格内的第11军部队，先打这道要塞（同岸的那格） */
  gate(g, u) {
    if (!(g.sup && g.sup()) || u.army !== '11军' || !onMap(u)) return null;
    for (const [nm, hs] of WH.BLOCKS) {
      if (g.st.breach[nm] !== undefined) continue;
      const open = hs.filter(x => g.control(x) !== 'J' || g.occ(x, 'C').length); if (!open.length) return null;
      const h = open.find(x => bank_side(x) === bank_side(u.loc)) || open[0];
      return land_dist(u.loc, h) <= 6 ? h : null;
    }
    return null;
  }
  axisLeft(g, u) {
    const gt = this.gate(g, u);
    const sl = this.scenLeft(g, u); if (sl) return gt ? [gt].concat(sl.filter(h => h !== gt)) : sl;
    if (gt) { const rid = u.par || u.id; return [gt].concat(AXES[ASSIGN[rid] || '江北'].filter(h => h !== gt && (g.control(h) !== 'J' || g.occ(h, 'C').length))); }
    const rid = u.par || u.id; const ax = ASSIGN[rid] || '江北';
    return AXES[ax].filter(h => g.control(h) !== 'J' || g.occ(h, 'C').length);
  }
  /* 同一条轴线上，前一个要点分到的兵力已经够了（约3倍守军），后面的单位就去下一个要点 */
  assign(g, units) {
    this.objs = {};
    const need = {}, got = {};
    const want = h => { const d = g.occ(h, 'C').reduce((t, x) => t + x.d * eff(x), 0); return Math.max(8, d * this.load * ((h in VP) || (h in FORT) ? 1.5 : 1)); };
    const order = units.slice().sort((a, b) => dist(a.loc, this.baseObjective(g, a)) - dist(b.loc, this.baseObjective(g, b)));
    for (const u of order) {
      if ((u.par || u.id) === 'J116' && !g.st.res.r116) continue;
      const left = this.axisLeft(g, u); let pick = this.baseObjective(g, u);
      for (const h of left.slice(0, 2)) {
        if (need[h] === undefined) { need[h] = want(h); got[h] = 0; }
        pick = h; if (got[h] < need[h]) break;
      }
      got[pick] = (got[pick] || 0) + u.a * eff(u); this.objs[u.id] = pick;
    }
  }
  baseObjective(g, u) {
    const rid = u.par || u.id; let ax = ASSIGN[rid];
    if (rid === 'J116' && !g.st.res.r116) return '3721';
    const gt = this.gate(g, u); if (gt) return gt;
    const sl = this.scenLeft(g, u); if (sl) return sl.length ? sl[0] : u.loc;
    if (!ax) ax = '江北';
    for (const h of AXES[ax]) if (g.control(h) !== 'J' || g.occ(h, 'C').length) return h;
    const left = WUHAN.concat(VPKEYS).filter(h => g.control(h) !== 'J');
    return left.length ? minBy(left, h => dist(u.loc, h)) : u.loc;
  }
  move(g, army) {
    g.index();
    if (g.sup && g.sup() && army === '11军') this.moveShips(g);
    const sup = g.supply('J'); let ez;
    let units = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && !u.moved);
    this.rearObj = {};
    if (this.rearOn(g)) this.guardRear(g, units);
    for (const u of units) {
      if (u.moved) continue;
      if (u.loc === 'C') {
        for (const h of ['3906', '4005', '4006', '4007']) if (g.stack_ok(h, u.steps, 1) && !g.occ(h, 'C').length) { u.loc = h; g.st.ctl[h] = 'J'; g.index(); break; }
      } else if (u.loc === 'D') this.river(g, u);
    }
    g.index();
    for (const u of units) {
      if (onMap(u) && !u.moved && ((u.par || u.id) !== 'J116' || g.st.res.r116)) {
        const obj = this.objective(g, u);
        if (bank_side(obj) !== bank_side(u.loc) && g.bankOpen(u.loc)) this.river(g, u);
      }
    }
    if (this.split) {   // 拆分（第12步加）：同格的拆分部队先并回；离开要点时留1步联队支队守着
      for (const c of g.units.filter(x => x.side === 'J' && x.par && x.army === army && onMap(x))) { const p = g.unit(c.par); if (p && p.loc === c.loc && !(c.loc in VP || c.loc in FORT)) g.doMerge('J', c.id, p.id); }
      g.index();
      for (const u of units) if (onMap(u) && !u.moved && u.steps >= 4 && (u.loc in VP || u.loc in FORT) && g.occ(u.loc, 'J').length === 1 && this.objective(g, u) !== u.loc && g.splitOptions(u).some(o => o[0] === 'rgt')) g.doSplit('J', u.id, 'rgt');
    }
    g.index(); ez = g.zoc('C'); this.tm = this.p2Ai(g) ? this.threatMap(g) : null;
    units = units.filter(u => onMap(u) && !u.moved);
    if (this.sAssign) this.assign(g, units);
    const key = {}; units.forEach(u => key[u.id] = dist(u.loc, this.objective(g, u)));
    units.sort((a, b) => key[a.id] - key[b.id]);
    this.targets = {};
    if (g.lead && g.lead()) this.leaderMove(g, army, units, ez);
    this.done = this.planOn(g) ? this.planAttacks(g, army, units, ez, sup) : new Set();
    for (const u of units) {
      if ((u.par || u.id) === 'J116' && !g.st.res.r116) continue;
      if (this.done.has(u)) continue;
      const obj = this.objective(g, u);
      const rm = g.reach(u, null, false, g.st.infil === u.id ? g.infilZoc() : ez);
      if (this.p2Ai(g) && (eff(u) <= 1 || u.oos) && this.fallBack(g, u, rm, sup, obj)) { ez = g.zoc('C'); continue; }
      const tgt = this.target(g, u, obj, rm);
      this.targets[u.id] = tgt;
      let best = u.loc, bs = this.score(g, u, u.loc, tgt, sup);
      for (const [h, c] of rm) {
        if (h === u.loc || !g.stack_ok(h, u.steps, 1)) continue;
        const s = this.score(g, u, h, tgt, sup) + c * 0.01;
        if (s < bs) { best = h; bs = s; }
      }
      if (best !== u.loc) { g.move(u, best); ez = g.zoc('C'); }
    }
    this.move_support(g, army);
    if (g.lead && g.lead()) this.moveHQ(g, army);
  }
  /* 第二期规则（挨打后能反击）适配：算国军这一回合能压上来打哪些格——每支已激活的国军按它能走到的格，
     把相邻格都记上它的进攻力（同一支只记一次）。p2Ai 只在第二期规则（g.p2()）下开，老玩法完全不变。 */
  p2Ai(g) { return this.adapt !== false && !!(g.p2 && g.p2()); }
  threatMap(g) {
    g.index(); const ez = g.zoc('J'), tm = new Map();
    for (const c of g.units) {
      if (c.side !== 'C' || !ground(c) || !c.active || !onMap(c) || eff(c) <= 0) continue;
      const R = g.reach(c, null, false, ez), hit = new Set();
      for (const x of [c.loc, ...R.keys()]) for (const n of nbrs(x)) if (!yz(x, n)) hit.add(n);
      const v = eff(c) * c.a; for (const n of hit) tm.set(n, (tm.get(n) || 0) + v);
    }
    return tm;
  }
  defVal(g, h, extra = 0) { const t = WH.TERR[h], k = (t === 'm' ? 2 : t === 'h' || t === 's' ? 1.5 : 1) * (FORT[h] ? 2 : CITY.has(h) ? 1.5 : 1);
    return (g.occ(h, 'J').reduce((s, x) => s + eff(x) * x.d, 0) + extra) * k; }
  // 这一格（加上 extra 的防御）会不会被国军凑到约2:1以上
  exposed(g, h, extra = 0) { const tm = this.tm || (this.tm = this.threatMap(g)); return (tm.get(h) || 0) >= this.p2fear * Math.max(1, this.defVal(g, h, extra)); }
  // 第二期：只剩1步或断了补给的旅团先退——找有补给、威胁小、最好有自己人的格，等补充
  fallBack(g, u, rm, sup, obj) {
    const tm = this.tm || new Map(); let best = null;
    for (const h of [u.loc, ...rm.keys()]) {
      if (h !== u.loc && !g.stack_ok(h, u.steps, 1)) continue;
      const here = h === u.loc, friends = g.occ(h, 'J').filter(x => x !== u).reduce((t, x) => t + eff(x) * x.d, 0);
      const v = (this.exposed(g, h, here ? 0 : eff(u) * u.d) ? 60 : 0) + (sup.has(h) ? 0 : 40) + (tm.get(h) || 0) / 4 - friends + land_dist(h, obj) * 0.5;
      if (!best || v < best[0]) best = [v, h];
    }
    if (!best || best[1] === u.loc) return false;
    g.move(u, best[1]); return true;
  }
  /* 第5条（真人对局复盘：国军绕到安庆，电脑七个回合没回防，第116师团守备被吃掉）：守后方。
     日军占着的得分点、要塞，按国军这回合走得到的部队算一遍攻防比（算上中方飞机、3格以上、城市、地形）；
     到2:1就先派走得到（陆路或江运，含D框）的部队进城，直到降到2:1以下；还不够的，8格内的部队这回合改去那座城。
     只在第5条新局开（rearOn），老局、老玩法完全不变。 */
  rearOn(g) { return this.rear !== false && this.p2Ai(g) && !!(g.p5 && g.p5()); }
  /* 每个中方格：把它打掉（格里没人了）能让多少断了补给的日军（按进攻力算）接上补给 */
  restoreMap(g, C, sup) {
    const out = new Map(), J = g.units.filter(u => u.side === 'J' && ground(u) && onMap(u) && eff(u) > 0 && !sup.has(u.loc));
    if (!J.length) return out;
    for (const h of C) {
      if (!J.some(u => dist(u.loc, h) <= 7)) continue;
      const cs = g.occ(h, 'C'), save = cs.map(u => u.loc); cs.forEach(u => { u.loc = 'TMP'; }); g.index();
      const s2 = g.supply('J'); cs.forEach((u, i) => { u.loc = save[i]; }); g.index();
      const v = J.reduce((t, u) => t + (s2.has(u.loc) ? u.a * eff(u) : 0), 0); if (v) out.set(h, v);
    }
    return out;
  }
  rearReach(g) {   // 每一格：国军这回合能凑上来打它的部队，和能从几个格打
    const ez = g.zoc('J'), m = new Map();
    for (const c of g.units) {
      if (c.side !== 'C' || !ground(c) || !c.active || !onMap(c) || eff(c) <= 0) continue;
      for (const x of g.reach(c, null, false, ez).keys()) for (const n of nbrs(x)) {
        if (yz(x, n)) continue;
        let e = m.get(n); if (!e) m.set(n, e = {us: new Set(), from: new Set()});
        e.us.add(c); e.from.add(x);
      }
    }
    return m;
  }
  rearOdds(g, h, e) {   // 国军凑齐了打 h 的大致栏（0＝1:2 … 7＝6:1）
    if (!e || !e.us.size) return -1;
    const A = [...e.us].reduce((t, u) => t + u.a * eff(u), 0), D = Math.ceil(g.occ(h, 'J').reduce((t, u) => t + u.d * eff(u), 0));
    if (!D) return 7;
    const r = A / D, V = [0.5, 1, 1.5, 2, 3, 4, 5, 6]; let col = -1; V.forEach((v, i) => { if (r >= v - 1e-9) col = i; });
    const t = WH.TERR[h], free = nbrs(h).filter(n => e.from.has(n) && !g.occ(n, 'J').length).length;
    col += (t === 'm' ? -2 : t === 'h' || t === 's' ? -1 : 0) + (CITY.has(h) ? -1 : 0) + (free >= 3 ? 1 : 0) + Math.min(g.st.air.C || 0, t === 'm' ? 1 : 2);
    return Math.max(-1, Math.min(7, col));
  }
  guardRear(g, units) {
    g.index();
    const sc = WH.SCN(g.st), pts = sc && sc.vp ? sc.vp : VP;
    const keys = [...new Set(Object.keys(pts).concat(Object.keys(FORT)))].filter(h => g.control(h) === 'J' && g.occ(h, 'J').length && !g.occ(h, 'C').length);
    if (!keys.length) return;
    let m = this.rearReach(g);
    const hot = keys.filter(h => this.rearOdds(g, h, m.get(h)) >= this.rearCol).sort((a, b) => (pts[b] || 1) - (pts[a] || 1) || (a < b ? -1 : 1));
    for (const h of hot) {
      const e = m.get(h), short = () => this.rearOdds(g, h, e) >= this.rearCol;
      const ok = u => !u.moved && u.loc !== h && eff(u) >= 1 && !(rootOf(u) === 'J116' && !g.st.res.r116) && !(onMap(u) && this.pinned(g, u)) && !(onMap(u) && hot.includes(u.loc));
      const cands = units.filter(ok).map(u => [u, g.moveOptions(u)[h]]).filter(([, o]) => o);
      cands.sort((a, b) => ((a[1].how === 'river') - (b[1].how === 'river')) || (a[1].cost - b[1].cost) || (b[0].d * eff(b[0]) - a[0].d * eff(a[0])) || (a[0].id < b[0].id ? -1 : 1));
      for (const [u, o] of cands) {
        if (!short()) break;
        if (u.moved || !g.stack_ok(h, u.steps, 1)) continue;
        if (o.how === 'river') { if (g.st.river_cap < u.steps) continue; g.riverMove(u, h); } else g.move(u, h);
        g.inc('电脑日军回防'); g.index();
      }
      if (!short()) continue;
      let need = 0; const D0 = g.occ(h, 'J').reduce((t, u) => t + u.d * eff(u), 0);
      for (const u of units.filter(u => ok(u) && onMap(u) && !this.rearObj[u.id] && land_dist(u.loc, h) <= 8).sort((a, b) => land_dist(a.loc, h) - land_dist(b.loc, h) || (a.id < b.id ? -1 : 1))) {
        this.rearObj[u.id] = h; need += u.d * eff(u);
        if (need >= D0 + 6) break;
      }
    }
  }
  planOn(g) { return this.plan === 'auto' ? g.st.ver === 'classic' && !(g.sup && g.sup()) && !g.enh() && !(g.lead && g.lead()) : !!this.plan; }
  /* 中方飞机助守（与引擎 defAir 相同，但不扣点）：要塞、得分点、武汉才有 */
  airD(g, h) { return (h in FORT || h in VP || WUHAN.includes(h)) ? Math.min(g.st.air.C || 0, WH.TERR[h] === 'm' ? 1 : 2) : 0; }
  /* 要地上只剩自己、2格内有中方：不离开（只能原地打） */
  pinned(g, u) {
    if (!this.sHold || !(u.loc in VP) || g.occ(u.loc, 'J').length !== 1 || g.control(u.loc) !== 'J') return false;
    for (const [x, l] of g._idx) if (l.length && l[0].side === 'C' && land_dist(x, u.loc) <= 2) return true;   // 隔着长江的不算
    return false;
  }
  /* 编组进攻：看这一军这回合能走到哪些中方格旁边，凑够比例（算上中方飞机助守）就派过去，尽量从不同方向（3格以上+1栏）。
     先挑最值得打的（要点、比例高），只派够用的部队（留余量防中方反应补强），剩下的部队照常朝目标推进。 */
  planAttacks(g, army, units, ez, sup) {
    g.index();
    const sc = WH.SCN(g.st), done = new Set();
    const free = units.filter(u => onMap(u) && !u.moved && !(rootOf(u) === 'J116' && !g.st.res.r116) && !(this.p2Ai(g) && (eff(u) <= 1 || u.oos)));   // 第二期：残旅、断补给的先退，不派去打
    const pin = new Set(free.filter(u => this.pinned(g, u)));   // 守要地的：只能打威胁要地的（2格内）中方
    const R = new Map(free.map(u => [u, g.reach(u, null, false, g.st.infil === u.id ? g.infilZoc() : ez)]));
    const C = [...g._idx].filter(([h, l]) => l.length && l[0].side === 'C').map(([h]) => h);
    const objs = new Set(free.map(u => this.objective(g, u)));
    const rest = this.rearOn(g) ? this.restoreMap(g, C, sup) : new Map();   // 第5条：打掉断我补给的中方部队优先
    const keyOf = h => (h in VP) || (h in FORT) || !!(sc && sc.vp && h in sc.vp) || objs.has(h) || (rest.get(h) || 0) >= 4;
    const fin = (list, h) => {
      const save = list.map(([u]) => u.loc); list.forEach(([u, n]) => { u.loc = n; });
      const att = list.map(([u]) => u), s = this.support(g, att, h); s.air_d = this.airD(g, h); delete s._mk;
      const o = g.odds(att, h, s); list.forEach(([u], i) => { u.loc = save[i]; }); return o.fin;
    };
    for (let round = 0; round < 10; round++) {
      let best = null;
      for (const h of C) {
        const local = new Map(), list = [], dirs = new Set();
        const room = (n, u) => { const q = local.get(n) || [0, 0]; return g.stack_ok(n, u.steps + q[0], 1 + q[1]); };
        const cands = free.filter(u => !done.has(u) && dist(u.loc, h) <= 10).sort((a, b) => b.a * eff(b) * b.steps - a.a * eff(a) * a.steps);
        const key0 = keyOf(h);
        for (const u of cands) {
          if (pin.has(u) && land_dist(h, u.loc) > 2) continue;
          const rm = R.get(u), sp = [];
          for (const n of nbrs(h)) if (rm.has(n) && !yz(n, h) && !g.occ(n, 'C').length && room(n, u)) sp.push(n);
          if (!sp.length) continue;
          // 危险格：周围（不算目标格）中方进攻力 ≥ 这格日军防御的 fear 倍，打完容易被反击吃掉
          const risk = this.p2Ai(g) ? (n => { const q = local.get(n); return this.exposed(g, n, eff(u) * u.d + (q ? q[2] : 0)) ? 1 : 0; }) : n => { let f = 0; for (const m of nbrs(n)) if (m !== h && !yz(n, m)) for (const x of g.occ(m, 'C')) f += eff(x) * x.a;
            const q = local.get(n); const d = g.occ(n, 'J').reduce((t, x) => t + eff(x) * x.d, 0) + eff(u) * u.d + (q ? q[2] : 0); return f >= this.fear * d ? 1 : 0; };
          sp.sort((a, b) => (risk(a) - risk(b)) || (dirs.has(a) - dirs.has(b)) || (sup.has(b) - sup.has(a)) || (rm.get(a) - rm.get(b)) || (a < b ? -1 : 1));
          const n = sp[0]; if (risk(n) && !key0 && eff(u) <= 2) continue;
          if (this.p2Ai(g) && risk(n) && eff(u) <= 1) continue;   // 第二期：只剩1步的连要地也别往危险格送
          list.push([u, n]); dirs.add(n); const q = local.get(n) || [0, 0, 0]; local.set(n, [q[0] + u.steps, q[1] + 1, q[2] + eff(u) * u.d]);
        }
        if (!list.length) continue;
        const key = key0, need = key ? this.att_obj : this.att_min, f = fin(list, h);
        if (f < need) continue;
        // 去掉多余的部队：先去弱的，比例保持在 min(能达到的, planGoal) 以上
        const goal = Math.min(f, this.planGoal); let keep = list;
        for (const x of list.slice().reverse()) { if (keep.length <= 1) break; const t = keep.filter(y => y !== x); if (fin(t, h) >= goal) keep = t; }
        const moves = keep.reduce((t, [u, n]) => t + (u.loc !== n ? 1 : 0), 0);
        const v = Math.min(f, 6) + (key ? 3 : 0) + (h in VP ? 2 : 0) - moves * 0.1 + Math.min(6, (rest.get(h) || 0) / 4);
        if (!best || v > best[0]) best = [v, h, keep];
      }
      if (!best) break;
      const [, h, keep] = best;
      for (const [u, n] of keep) {
        if (u.loc !== n) g.move(u, n);
        done.add(u); this.targets[u.id] = h;
      }
      g.index();
    }
    return done;
  }
  /* 将领：冈村寻隙穿插（选一支穿插后离目标近2格以上的部队）、东久迩宫抢修道路 */
  leaderMove(g, army, units, ez) {
    if (army === '11军' && !g.skillWhy('okamura')) {
      const iz = g.infilZoc(); let best = null;
      for (const u of units) {
        if (rootOf(u) === 'J116' && !g.st.res.r116 || !g.inCmd(u) || u.steps < 2) continue;
        const obj = this.objective(g, u), d = m => Math.min(...[...m].filter(([h]) => h === u.loc || g.stack_ok(h, u.steps, 1)).map(([h]) => land_dist(h, obj)));
        const gain = d(g.reach(u, null, false, ez)) - d(g.reach(u, null, false, iz));
        if (gain >= 2 && (!best || gain > best[0])) best = [gain, u];
      }
      if (best) g.doSkill('J', 'okamura', best[1].id);
    }
    if (army === '2军' && !g.skillWhy('higashikuni')) {
      const mine = units.map(u => u.loc), hs = Object.keys(g.st.demo || {}).filter(h => g.hqNear('higashikuni', h));
      if (hs.length) { hs.sort((a, b) => minDist(a, mine) - minDist(b, mine)); g.doSkill('J', 'higashikuni', hs[0]); }
    }
  }
  /* 司令部：冈村跟着能罩住最多本军部队的那支（不贴着中方）；波田跟着波田支队；东久迩宫同理 */
  moveHQ(g, army) {
    g.index();
    const mine = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && onMap(u));
    for (const s of g.units) {
      if (s.kind !== 'HQ' || s.side !== 'J' || s.army !== army || !onMap(s)) continue;
      if (s.lid === 'hatashige') { const f = s.follow && g.unit(s.follow); if (f && rootOf(f) === 'JHATA') continue; }
      const others = g.units.filter(x => x.kind === 'HQ' && x.side === 'J' && x !== s && x.army === army && onMap(x));
      placeHQ(g, s, u => mine.filter(m => dist(m.loc, u.loc) <= WH.HQ_R && !others.some(o => dist(o.loc, m.loc) <= WH.HQ_R)).length
        - (nbrs(u.loc).some(n => g.occ(n, 'C').length) ? 0.6 : 0) + (u.steps >= 2 ? 0.2 : 0));
    }
  }
  target(g, u, obj, rm) {
    const d0 = dist(u.loc, obj); let best = null;
    for (const [h, l] of g._idx) {
      if (!l.length || l[0].side !== 'C') continue;
      const dh = dist(u.loc, h);
      if (dh > 5 || (dist(h, obj) >= d0 && h !== obj)) continue;
      if (!nbrs(h).some(n => rm.has(n) && !yz(n, h) && g.stack_ok(n, u.steps, 1)) && !nbrs(u.loc).includes(h)) continue;
      const k = dh + dist(h, obj) + (h === obj ? 0 : 1);
      if (best === null || k < best[0]) best = [k, h];
    }
    return best ? best[1] : obj;
  }
  score(g, u, h, tgt, sup) {
    let s = land_dist(h, tgt) * 10;
    if (g.occ(tgt, 'C').length && dist(h, tgt) === 1) {
      s = !yz(h, tgt) ? 0 : 15;
      if (!g.occ(h, 'J').length) s -= 1;
    }
    if (!sup.has(h)) s += this.supPen;
    if (this.p2Ai(g)) {   // 第二期：国军下一步能压上来反击——残旅、单旅别待在会被凑到2:1的格；整团抱在一起走
      const here = g.occ(h, 'J').includes(u), extra = here ? 0 : eff(u) * u.d;
      if (this.exposed(g, h, extra)) s += eff(u) <= 2 ? 48 : 16;
      if (g.occ(h, 'J').some(x => x !== u && (x.par || x.id) === (u.par || u.id))) s -= 6;   // 同一师团的两个旅抱在一起
    } else {
    let foes = 0; for (const n of nbrs(h)) if (!yz(h, n)) for (const x of g.occ(n, 'C')) foes += eff(x) * x.a;
    const mine = g.occ(h, 'J').filter(x => x !== u).reduce((t, x) => t + eff(x) * x.d, 0) + eff(u) * u.d;
    if (foes >= this.fear * mine) s += this.planOn(g) && eff(u) <= 1 ? 45 : 12;
    }   // 经典版加强：只剩1步的旅团别留在会被吃掉的格
    if (this.sHold && h !== u.loc && (u.loc in VP) && g.occ(u.loc, 'J').length === 1 && g.control(u.loc) === 'J') {
      // 要地上只剩自己时，附近2格有中方部队就不走，免得被白白夺回
      const D = this.planOn(g) ? land_dist : dist;   // 经典版加强：隔着长江的中方部队不算威胁
      let near = false; for (const [x, l] of g._idx) if (l.length && l[0].side === 'C' && D(x, u.loc) <= 2) { near = true; break; }
      if (near) s += 30;
    }
    return s;
  }
  river(g, u) {
    if (g.st.river_cap < u.steps || u.dg) return;
    const opened = g.segs_open(), obj = this.objective(g, u), side = bank_side(obj), cands = [];
    for (const [h, segs] of Object.entries(WH.BANK)) {
      if (![...segs].some(s => opened.has(s)) || g.occ(h, 'C').length || !g.stack_ok(h, u.steps, 1)) continue;
      if (bank_side(h) !== side) continue;
      const ctl = g.control(h);
      if (ctl !== 'J' && (g.sup && g.sup() ? !g.shipIn(h) : g.st.fleets <= 0)) continue;
      let pen = 0;
      if (this.sRiver && this.p2Ai(g)) { if (this.exposed(g, h, eff(u) * u.d)) pen = 20; }
      else if (this.sRiver) {   // 不孤军登陆到强敌旁边
        let foes = 0; for (const n of nbrs(h)) if (!yz(h, n)) for (const x of g.occ(n, 'C')) foes += eff(x) * x.a;
        const mine = g.occ(h, 'J').reduce((t, x) => t + eff(x) * x.d, 0) + eff(u) * u.d;
        if (foes >= this.fear * mine) pen = 20;
      }
      cands.push([dist(h, obj) + (ctl === 'J' ? 0 : 1) + pen, h]);
    }
    if (!cands.length) return;
    cands.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
    if (this.sRiver && cands[0][0] >= 20) return;
    g.riverMove(u, cands[0][1]);
  }
  /* 支援算子版：飞机转场到罩住前线最多的机场 */
  rebase(g) {
    g.index();
    const C = [...g._idx].filter(([h, l]) => l.length && l[0].side === 'C').map(([h]) => h), J = jHexes(g);
    let tgt = C.filter(h => nbrs(h).some(n => g.occ(n, 'J').length)); if (!tgt.length) tgt = C.filter(h => minDist(h, J) <= 5);
    const cov = new Map();   // 每个目标格最多用得上2架：已经罩住的格，后面的飞机分到别的机场
    const val = (s, f) => tgt.reduce((t, h) => t + (dist(h, f) <= s.rng && (cov.get(h) || 0) < 2 ? 2 + (g.keyHex(h) ? 3 : 0) : 0), 0) - minDist(f, C) * 0.01;
    for (const s of g.units) {
      if (s.side !== 'J' || s.kind !== 'AIR' || !onMap(s)) continue;
      let bh = s.loc, bv = val(s, s.loc);
      if (!s.moved) for (const f of Object.keys(g.moveOptions(s))) { const v = val(s, f); if (v > bv + 0.5) { bv = v; bh = f; } }
      if (bh !== s.loc) g.doMove('J', s.id, bh);
      for (const h of tgt) if (dist(h, s.loc) <= s.rng) cov.set(h, (cov.get(h) || 0) + 1);
    }
  }
  /* 支援算子版：炮兵、战车、工兵跟到贴着中方的本军部队格（不单独待着）；工兵先修路；舰艇去扫雷或支援沿江进攻 */
  moveSup(g, army) {
    g.index();
    const T = WH.TERR, road = h => WH.roadOf(h).size > 0, C = [...g._idx].filter(([h, l]) => l.length && l[0].side === 'C').map(([h]) => h);
    const adjC = h => nbrs(h).filter(n => !yz(h, n) && g.occ(n, 'C').length);
    for (const s of g.units) {
      if (s.side !== 'J' || ground(s) || s.army !== army || s.moved || !['ART', 'TNK', 'ENG'].includes(s.kind)) continue;
      if (s.kind === 'ENG') { const r = g.repairTargets(s.id); if (r.length) { g.doRepair('J', s.id, r[0]); continue; } }
      const val = h => {
        if (!g.occ(h, 'J').length) return -1e9;   // 不单独待着，免得被缴获
        const a = adjC(h); let v = -minDist(h, C) * 0.5;
        if (s.kind === 'ART' && s.heavy && T[h] === 'm' && !road(h)) return v - 50;
        if (a.length) v += 10 + a.filter(n => g.keyHex(n)).length * (s.gas ? 8 : 4);
        if (s.kind === 'TNK') v += a.some(n => !CITY.has(n) && (T[n] === 'p' || road(n))) && (T[h] === 'p' || road(h)) ? 4 : -6;
        return v + g.occ(h, 'J').filter(u => u.army === army).length * 0.5;
      };
      const mo = g.moveOptions(s); let bh = null, bv = onMap(s) ? val(s.loc) : -1e10;
      for (const h of Object.keys(mo)) { const v = val(h); if (v > bv + 0.1) { bv = v; bh = h; } }
      if (bh) g.doMove('J', s.id, bh);
    }
  }
  /* 舰艇：先去扫雷（紧下游江段一艘），其余去罩住本军目标所在的江段，好登陆和支援 */
  moveShips(g) {
    g.index();
    const C = [...g._idx].filter(([h, l]) => l.length && l[0].side === 'C').map(([h]) => h);
    const adjC = h => nbrs(h).filter(n => !yz(h, n) && g.occ(n, 'C').length);
    const objs = new Set(g.units.filter(u => u.side === 'J' && ground(u) && u.army === '11军' && (onMap(u) || u.loc === 'D')).map(u => onMap(u) ? this.baseObjective(g, u) : null).filter(h => h && WH.BANK[h]));
    const op = g.segs_open(), st = g.st, B = WH.BANK, BL = WH.BLOCKS;
    let sweepSeg = 0; for (let i = 0; i < BL.length; i++) { const nm = BL[i][0]; if (st.breach[nm] !== undefined && !(st.swept && st.swept[nm] !== undefined)) { if (op.has(i + 1)) sweepSeg = i + 1; break; } }
    let sweeper = false;
    for (const s of g.units) {
      if (s.kind !== 'NAV' || !onMap(s) || s.moved) continue;
      const val = h => {
        const segs = [...B[h]].filter(x => op.has(x)); let v = (g.control(h) === 'J' ? 1 : 0) - (adjC(h).length ? 0.5 : 0);
        if (sweepSeg && !sweeper && segs.includes(sweepSeg)) v += 30;
        for (const c of C) if (B[c] && [...B[c]].some(x => segs.includes(x)) && nbrs(c).some(n => g.occ(n, 'J').length)) v += 3 + (g.keyHex(c) && !(c in FORT && g.units.some(f => f.kind === 'FG' && onMap(f) && f.cover.includes(c))) ? 4 : 0);
        for (const o of objs) if ([...B[o]].some(x => segs.includes(x))) v += 5;
        return v;
      };
      let bh = s.loc, bv = val(s.loc);
      for (const h of Object.keys(g.moveOptions(s))) { const v = val(h); if (v > bv + 0.1) { bv = v; bh = h; } }
      if (bh !== s.loc) g.doMove('J', s.id, bh);
      if (sweepSeg && B[s.loc].has(sweepSeg)) sweeper = true;
    }
  }
  move_support(g, army) {
    if (g.sup && g.sup()) return this.moveSup(g, army);
    for (const s of g.units) {
      if (s.side !== 'J' || ground(s) || s.army !== army || s.used || s.kind === 'HQ') continue;
      if (s.loc === 'C') {
        const tgt = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && onMap(u));
        if (tgt.length) { const u = minBy(tgt, x => dist(x.loc, '3906')); s.loc = u.loc; s.follow = u.id; }
      }
      const f = s.follow ? g.unit(s.follow) : null;
      if (!f || !onMap(f)) {
        const cand = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && onMap(u));
        if (cand.length && onMap(s)) { const u = minBy(cand, x => dist(x.loc, s.loc)); s.follow = u.id; if (dist(u.loc, s.loc) <= 3) s.loc = u.loc; }
      } else if (s.loc !== f.loc && onMap(s) && dist(s.loc, f.loc) <= 3) s.loc = f.loc;
    }
  }
  /* 打一仗；没有值得打的返回 false */
  combatStep(g, army) {
    g.index();
    const mine = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && onMap(u) && !u.fought);
    if (!mine.length) return false;
    if (g.sup && g.sup()) return this.combatSup(g, army, mine);
    if (g.enh() && this.bombard(g, army)) return true;
    const tg = new Map();
    for (const u of mine) for (const n of nbrs(u.loc)) if (g.occ(n, 'C').length && !yz(u.loc, n) && !(g.landBar && g.landBar(u, n))) { if (!tg.has(n)) tg.set(n, []); tg.get(n).push(u); }   // 第二期：刚登陆的部队不能打要塞
    let best = null;
    const pl = this.planOn(g);
    for (const [h, att] of tg) {
      const sup = this.support(g, att, h); if (pl) sup.air_d = this.airD(g, h);
      const o = g.odds(att, h, sup);
      const sc = WH.SCN(g.st);
      const key = (h in VP) || (h in FORT) || !!(sc && sc.vp && h in sc.vp) || att.some(u => h === this.objective(g, u) || h === this.targets[u.id]);
      const need = key ? this.att_obj : this.att_min;
      if (o.fin >= need) { const sc = o.fin + (key ? 2 : 0); if (best === null || sc > best[0]) best = [sc, h, att, sup]; }
    }
    if (best && this.sLean) {   // 去掉多余的攻击单位，留给别的格子打
      let [, h, att] = best; const goal = Math.min(g.odds(att, h, this.support(g, att, h)).fin, this.goalCol);
      for (const u of att.slice().sort((a, b) => a.a * eff(a) - b.a * eff(b))) {
        if (att.length <= 1) break;
        const t = att.filter(x => x !== u); const o = g.odds(t, h, this.support(g, t, h));
        if (o.fin >= goal) att = t;
      }
      best[2] = att; best[3] = this.support(g, att, h);
    }
    if (!best) return false;
    const [, h, att, sup] = best;
    g.st.air.J -= sup.air_a || 0; if (sup.nav_a) g.st.fleets_free -= 1;
    for (const s of sup._mk) s.used = true; delete sup._mk;
    sup.air_d = g.defAir('C', h); sup.nav_d = 0;
    g.attack(att, h, sup);
    att.forEach(u => u.fought = true);
    return true;
  }
  /* 支援算子版：找比例够的仗；毒气只在要点、能多1栏时用；去掉多余的部队和支援算子，留给后面的仗 */
  combatSup(g, army, mine) {
    const tg = new Map(), sc = WH.SCN(g.st);
    for (const u of mine) for (const n of nbrs(u.loc)) if (g.occ(n, 'C').length && !yz(u.loc, n)) { if (!tg.has(n)) tg.set(n, []); tg.get(n).push(u); }
    const fin = (att, h, guns) => { const p = g.preview('J', h, att.map(u => u.id), {guns}); return p ? p.fin : -1; };
    let best = null;
    for (const [h, att] of tg) {
      const key = (h in VP) || (h in FORT) || !!(sc && sc.vp && h in sc.vp) || att.some(u => h === this.objective(g, u) || h === this.targets[u.id]);
      const av = g.supportAvail('J', att, h).guns, gas = av.filter(i => g.unit(i).gas);
      let guns = av.filter(i => !g.unit(i).gas), f = fin(att, h, guns);
      if (key && gas.length && f < 6) { const f2 = fin(att, h, guns.concat(gas)); if (f2 > f && f2 >= this.att_obj) { guns = guns.concat(gas); f = f2; } }
      const need = key ? this.att_obj : this.att_min;
      if (f >= need) { const v = f + (key ? 2 : 0); if (best === null || v > best[0]) best = [v, h, att, guns, f]; }
    }
    if (!best) return false;
    let [, h, att, guns, f] = best; const goal = Math.min(f, this.goalCol);
    if (this.sLean) for (const u of att.slice().sort((a, b) => a.a * eff(a) - b.a * eff(b))) {
      if (att.length <= 1) break; const t = att.filter(x => x !== u); if (fin(t, h, guns) >= goal) att = t;
    }
    const rank = i => { const s = g.unit(i); return s.gas ? 0 : s.kind === 'AIR' ? 1 : s.kind === 'NAV' ? 2 : 3; };   // 先试着省下毒气、飞机、舰艇
    for (const i of guns.slice().sort((a, b) => rank(a) - rank(b))) { const t = guns.filter(x => x !== i); if (fin(att, h, t) >= goal) guns = t; }
    return !g.doAttack('J', h, att.map(u => u.id), {guns});
  }
  support(g, att, h) {
    const sup = {}, T = WH.TERR, mtn = T[h] === 'm';
    const cmd = !(g.lead && g.lead()) || att.some(u => g.inCmd(u));   // 不在司令部指挥半径内：没有炮空支援
    const air = cmd ? Math.min(g.st.air.J, mtn ? 1 : (WH.CAL && WH.CAL.airAtk || 2)) : 0; if (air) sup.air_a = air;
    const locs = new Set(att.map(u => u.loc));
    const mk = g.units.filter(s => s.side === 'J' && !ground(s) && locs.has(s.loc) && !s.used);
    const art = mk.filter(s => s.kind === 'ART' && !(T[s.loc] === 'm' && !WH.roadOf(s.loc).size)).slice(0, 2);
    if (art.length) sup.art = art.length;
    const tnk = mk.filter(s => s.kind === 'TNK' && !CITY.has(h) && ((T[h] === 'p' && T[s.loc] === 'p') || WH.roadOf(s.loc).has(h))).slice(0, 1);
    if (tnk.length) sup.tnk = 1;
    if (mk.some(s => s.kind === 'ENG')) sup.eng = 1;
    if (g.bankOpen(h) && g.st.fleets_free > 0 && cmd) sup.nav_a = 1;
    sup._mk = art.concat(tnk, mk.filter(s => s.kind === 'ENG').slice(0, 1));
    if (g.lead && g.lead() && g.hataOK(att)) sup.hata = 1;
    if (g.enh()) {   // 增强规则：射程内的炮兵把火力加到进攻力上
      delete sup.art; sup._mk = sup._mk.filter(s => s.kind !== 'ART');
      const guns = g.supportAvail('J', att, h).guns.map(i => g.unit(i));
      if (guns.length) { sup.gunF = guns.reduce((t, s) => t + s.fire, 0); const hv = guns.filter(s => s.heavy).length; if (hv) sup.art = hv; sup._mk.push(...guns); }
    }
    return sup;
  }
  /* 增强规则：先炮击。打乱守军（防御减半）比把火力加进攻力更划算时才炮击；每次调用最多打一次 */
  bombard(g, army) {
    const sc = WH.SCN(g.st);
    let best = null;
    for (const h of g.fireTargets('J')) {
      const av = g.fireAvail('J', h), defs = g.occ(h, 'C');
      if (defs.some(u => u.dg)) continue;
      const D = defs.reduce((t, u) => t + u.d * eff(u), 0);
      const att = g.units.filter(u => u.side === 'J' && ground(u) && u.army === army && onMap(u) && !u.fought && dist(u.loc, h) === 1 && !yz(u.loc, h));
      const A = att.reduce((t, u) => t + u.a * eff(u), 0);
      const pl = Math.min(2, Math.max(0, g.st.air.J - 1));   // 留1架做近距支援
      let p = g.firePlan('J', h, av.guns, av.nav, 0); if (p.col < 2) p = g.firePlan('J', h, av.guns, av.nav, pl);
      if (p.col < 2) continue;   // 火力不到5–7栏不值得单独炮击
      const key = (h in VP) || (h in FORT) || !!(sc && sc.vp && h in sc.vp);
      // 有部队能接着进攻、守军够硬（减半能换来至少1栏）的要点优先；没人能进攻时只打要点
      if (!A && !key) continue;
      if (D < 6 && !key) continue;
      const v = D + (key ? 10 : 0) + (A ? 5 : 0) + p.col;
      if (!best || v > best[0]) best = [v, h, av, p.planes];
    }
    if (!best) return false;
    const [, h, av, pl] = best;
    return !g.doBombard('J', h, av.guns, av.nav, pl);
  }
  advance2(g, us, h) {   // 突破：要点留人守，不往前冲；否则朝目标再走1格
    const sc = WH.SCN(g.st);
    if (h in VP || h in FORT || (sc && sc.vp && h in sc.vp)) return null;
    const pl = this.planOn(g), obj = this.objective(g, us[0]), sp = (g.sup && g.sup()) || pl ? g.supply('J') : null;
    let opts = g.adv2(h, 'J', us).filter(x => !sp || sp.has(x));   // 支援算子版、经典版加强：不冲进断补给的格
    if (pl) {   // 经典版加强：单个旅团不深入；也不冲进会被围的格（周围中方进攻力 ≥ 我方防御的 fear 倍）
      if (us.reduce((t, x) => t + eff(x), 0) < 3) return null;
      const d = us.reduce((t, x) => t + eff(x) * x.d, 0);
      opts = opts.filter(x => { let f = 0; for (const m of nbrs(x)) if (!yz(x, m)) for (const c of g.occ(m, 'C')) f += eff(c) * c.a; return f < this.fear * d; });
    }
    let best = null, bd = dist(h, obj);
    for (const x of opts) { const d = dist(x, obj); if (d < bd) { bd = d; best = x; } }
    return best;
  }
  advance(g, att, h) {
    att = att.filter(u => !u.oos).sort((a, b) => eff(b) - eff(a));
    if (g.sup && g.sup() && !(h in VP || h in FORT) && !g.supply('J').has(h)) return [];
    if (this.p2Ai(g) && !(h in VP || h in FORT)) {   // 第二期：推进进去会被反击吃掉就不推（要地照推）
      this.tm = this.threatMap(g); const pick = att.slice(0, this.advN);
      if (this.exposed(g, h, pick.reduce((t, u) => t + eff(u) * u.d, 0))) return [];
      // 推进的走了，原地剩下的自己人会不会被吃掉
      for (const o of new Set(pick.map(u => u.loc))) { const left = g.occ(o, 'J').filter(x => !pick.includes(x)); if (!left.length) continue;
        const d = left.reduce((t, x) => t + eff(x) * x.d, 0) - g.occ(o, 'J').reduce((t, x) => t + eff(x) * x.d, 0); if (this.exposed(g, o, d)) return []; }
      return pick;
    }
    return (h in VP || h in FORT) ? att.slice(0, Math.max(2, this.advN)) : att.slice(0, this.advN);
  }
  hold() { return false; }
}

class ChinaAI {
  constructor(style = 'normal') {
    this.style = style;
    this.att_min = {bold: 2, cautious: 4, nocounter: 99}[style] ?? 3;
    this.reach_d = 10;
  }
  threats(g) {
    const pts = new Map(), jh = jHexes(g);
    for (const lst of Object.values(AXES)) {
      let k = 0;
      for (const h of lst) {
        if (g.control(h) === 'J' && !g.occ(h, 'C').length) continue;
        if (!jh.length || minDist(h, jh) > 10) break;
        const w = (h in FORT || h in VP) ? 3 : 1;
        pts.set(h, Math.max(pts.get(h) || 0, w * (2 - k))); k += 1;
        if (k === 2) break;
      }
    }
    for (const h of VPKEYS) if (g.control(h) === 'C' && jh.length && minDist(h, jh) <= 6) pts.set(h, Math.max(pts.get(h) || 0, VP[h]));
    return pts;
  }
  activate(g, n) {
    g.index(); const jh = jHexes(g);
    if (g.enh() && !(g.sup && g.sup()) && jh.length) {   // 志愿队守离日军最近的己方要点
      const ks = VPKEYS.filter(h => g.control(h) === 'C');
      if (ks.length) g.st.icptAt = minBy(ks, h => minDist(h, jh));
    }
    if (g.ord && g.ord()) return this.orders(g, jh);
    const cand = g.units.filter(u => u.side === 'C' && ground(u) && !u.active && onMap(u));
    const key = {}; cand.forEach(u => key[u.id] = minDist(u.loc, jh));
    cand.sort((a, b) => key[a.id] - key[b.id]);
    let used = 0;
    for (const u of cand) {
      const c = (u.group === 3 || u.group === 9) ? 2 : 1;
      if (used + c > n) continue;
      u.active = true; used += c; g.inc('调令使用', c); g.say('调令激活' + u.name, 'C');
    }
    g.inc('调令浪费', n - used);
  }
  /* 增强第3步：调令一回合内通用。先用将领技能，再激活受威胁的部队，留1张给反击令，多的编预备队、破坏道路 */
  orders(g, jh) {
    const st = g.st, L = g.lead(), thr = this.threats(g);
    if (L && !g.skillWhy('chencheng') && this.shouldAbandon(g)) g.doSkill('C', 'chencheng');
    if (L && !g.skillWhy('xueyue')) g.doSkill('C', 'xueyue');
    if (L && !g.skillWhy('lizongren')) this.redeploy(g, thr);
    const cand = g.units.filter(u => u.side === 'C' && ground(u) && !u.active && onMap(u));
    const key = {}; cand.forEach(u => key[u.id] = minDist(u.loc, jh)); cand.sort((a, b) => key[a.id] - key[b.id]);
    for (const u of cand) { if (key[u.id] > 6) break; const c = g.activateCost(u); if (c <= st.orders - (key[u.id] <= 4 ? 0 : 1)) g.doActivate('C', u.id); }
    g.index();
    if (L && !g.skillWhy('baichongxi') && st.orders >= 2) this.mass(g, thr, jh);
    if (L && !g.skillWhy('lipinxian')) {
      const ez = g.zoc('J'), op = g.offOptions().filter(u => minDist(u.loc, jh) <= 3 && !ez.has(u.loc));
      const pw = u => g.occ(u.loc, 'C').reduce((t, x) => t + x.a * eff(x), 0);
      if (op.length) { op.sort((a, b) => pw(b) - pw(a)); g.doSkill('C', 'lipinxian', op[0].id); }
    }
    if (st.orders >= 2 && !this.noResv) {   // 机动预备队：铁路边、离日军不远、不在受威胁点上的军
      const ro = g.resvOptions().filter(u => !thr.has(u.loc) && minDist(u.loc, jh) <= 9 && minDist(u.loc, jh) >= 2 && u.steps >= 2);
      const sc = u => (WH.railOf(u.loc).size ? 3 : 0) + u.steps - minDist(u.loc, jh) * 0.2;
      if (ro.length) { ro.sort((a, b) => sc(b) - sc(a)); g.doOrder('C', 'resv', ro[0].id); }
    }
    if (st.orders >= 2 && !this.noDemo) {   // 破坏：日军前方2–4格的公路格，优先在进攻轴线上
      const ax = new Set(Object.values(AXES).flat()), sc = WH.SCN(st), vpT = sc ? sc.vp : VP;
      let best = null;
      for (const h of g.demoTargets()) { const d = minDist(h, jh); if (d < 2 || d > 4 || h in vpT) continue; const v = (ax.has(h) ? 3 : 0) + (5 - d) + WH.roadOf(h).size * 0.3; if (!best || v > best[0]) best = [v, h]; }
      if (best) g.doOrder('C', 'demo', best[1]);
    }
  }
  shouldAbandon(g) {
    if (g.st.turn < 19) return false;
    let steps = 0, bad = false;
    for (const w of WUHAN) { const d = g.occ(w, 'C'); if (!d.length) continue; steps += d.reduce((t, u) => t + u.steps, 0);
      const D = d.reduce((t, u) => t + u.d * eff(u), 0), A = nbrs(w).filter(n => !yz(n, w)).reduce((t, n) => t + g.occ(n, 'J').reduce((q, u) => q + u.a * eff(u), 0), 0);
      if (A >= 3 * Math.max(1, D)) bad = true; }
    return bad && steps >= 3;
  }
  redeploy(g, thr) {   // 李宗仁·判断敌情：江北两支部队开到受威胁的要点
    const pts = [...thr.entries()].filter(([h]) => bank_side(h) === 'N').sort((a, b) => b[1] - a[1]).map(([h]) => h);
    for (const h of pts) {
      if (g.st.redeploy <= 0) break;
      if (g.occ(h, 'C').reduce((t, x) => t + x.steps, 0) >= 6) continue;
      const us = g.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && !u.moved && bank_side(u.loc) === 'N' && !thr.has(u.loc)).sort((a, b) => dist(a.loc, h) - dist(b.loc, h));
      for (const u of us) { const o = g.moveOptions(u)[h]; if (o && o.how === 'redeploy') { g.doMove('C', u.id, h); break; } }
    }
  }
  mass(g, thr, jh) {   // 白崇禧·调集重兵：把后方的江北部队集中到最受威胁要点附近的城镇
    const pts = [...thr.entries()].filter(([h]) => bank_side(h) === 'N').sort((a, b) => b[1] - a[1]).map(([h]) => h); if (!pts.length) return;
    const tgt = pts[0], hs = g.massHexes().filter(h => minDist(h, jh) >= 2); if (!hs.length) return;
    hs.sort((a, b) => dist(a, tgt) - dist(b, tgt)); const h = hs[0]; if (dist(h, tgt) > 3) return;
    const pool = g.massUnits(h).filter(u => !thr.has(u.loc) && minDist(u.loc, jh) >= 3 && dist(u.loc, h) >= 3).sort((a, b) => b.steps - a.steps);
    const pick = []; let st = 0;
    for (const u of pool) { if (pick.length >= 3) break; if (g.stack_ok(h, st + u.steps, pick.length + 1)) { pick.push(u.id); st += u.steps; } }
    if (pick.length) g.doSkill('C', 'baichongxi', h, pick);
  }
  react(g) {
    if (this.style === 'static') return;
    g.index(); let ez = g.zoc('J');
    const thr = this.threats(g), hot = [];
    for (const [h, l] of g._idx) {
      if (l.length && l[0].side === 'C' && nbrs(h).some(n => !yz(h, n) && g.occ(n, 'J').length)) {
        const w = (thr.get(h) || 0) + ((h in FORT || h in VP) ? 3 : 0);
        hot.push([-w, l.reduce((s, u) => s + u.steps, 0), h]);
      }
    }
    hot.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1));
    const sup = g.supply('C');
    const avail = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.reacted && !u.moved && !ez.has(u.loc) && sup.has(u.loc) && eff(u) >= 1 && u.id !== g.st.resv);
    let n = 0;
    for (const [, , h] of hot) {
      if (n >= 2) break;
      const order = avail.slice().sort((a, b) => dist(a.loc, h) - dist(b.loc, h));
      for (const u of order) {
        if (u.reacted || dist(u.loc, h) > 3) continue;
        if (!g.stack_ok(h, u.steps, 1)) break;
        const rm = g.reach(u, 3, true, ez);
        if (rm.has(h)) { g.move(u, h, 'react'); u.reacted = true; n += 1; g.inc('反应'); g.st.reactN += 1; break; }
      }
      ez = g.zoc('J');
    }
    if (g.ord && g.ord()) {   // 机动预备队：全移动力或铁路，补到最危险的格
      const r = g.st.resv && g.unit(g.st.resv);
      if (r && onMap(r) && !r.reacted && !r.moved) {
        const mo = g.moveOptions(r);
        for (const [w, , h] of hot) { if (-w < 2 && !(h in FORT || h in VP)) continue; const o = mo[h]; if (o) { g.doMove('C', r.id, h); break; } }
      }
    }
    if (g.lead && g.lead()) for (const [h] of g.rxTargets()) {   // 反登陆 / 攻势区：够3:2就打
      const atk = g.attackers('C', h); if (!atk.length) continue;
      const o = g.odds(atk, h, g.buildSup('C', atk, h, {}).sup);
      if (o.fin >= (g.rxKind(h) === 'off' ? 1 : 2)) g.doAttack('C', h, atk.map(u => u.id), {});
    }
  }
  move(g) {
    if (this.style === 'static') return;
    g.index();
    const thr = this.threats(g); let ez = g.zoc('J'); const sup = g.supply('C'); const jh = jHexes(g);
    const units = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.reacted && !u.moved);
    const need = h => Math.max(0, ((!CITY.has(h) && !(h in FORT)) ? 8 : 10) - g.occ(h, 'C').reduce((s, x) => s + x.steps, 0)) * (thr.get(h) || 0);
    const free = units.filter(u => !thr.has(u.loc) && !ez.has(u.loc));
    const key = {}; free.forEach(u => key[u.id] = minDist(u.loc, jh));
    free.sort((a, b) => key[a.id] - key[b.id]);
    if (this.split) {   // 拆分（第12步加）：没人守的胜利点，从附近3步以上的军抽1个师过去
      for (const h of Object.keys(VP)) {
        if (g.control(h) !== 'C' || g.occ(h, 'C').length || minDist(h, jh) > 6) continue;
        const cand = free.filter(u => !u.moved && u.steps >= 3 && dist(u.loc, h) <= u.m && g.splitOptions(u).some(o => o[0] === 'div')).sort((a, b) => dist(a.loc, h) - dist(b.loc, h));
        for (const u of cand) { if (!g.reach(u, null, false, ez).has(h)) continue; g.doSplit('C', u.id, 'div'); g.move(g.unit(u.id + '-d'), h); ez = g.zoc('J'); break; }
      }
    }
    let rail_left = g.st.rail_cap;
    const thrKeys = [...thr.keys()];
    for (const u of free) {
      if (!thrKeys.length) break;
      const near = thrKeys.filter(h => dist(u.loc, h) <= this.reach_d);
      if (!near.length) continue;
      const pts = near.slice().sort((a, b) => (-need(a) / (1 + dist(u.loc, a))) - (-need(b) / (1 + dist(u.loc, b))));
      const tgt = pts[0];
      if (need(tgt) <= 0) continue;
      const rm = g.reach(u, null, false, ez);
      if (rm.has(tgt) && g.stack_ok(tgt, u.steps, 1)) { g.move(u, tgt); ez = g.zoc('J'); continue; }
      if (rail_left >= u.steps && WH.railOf(u.loc).size) {
        const good = g.railReach(u, ez).filter(h => g.stack_ok(h, u.steps, 1) && g.crossOK(u, h));
        if (good.length) {
          const h = minBy(good, x => dist(x, tgt));
          if (dist(h, tgt) + 2 < dist(u.loc, tgt)) { const cc = g.crossCost(u, h); if (cc) { g.st.orders -= cc; g.inc('跨江调动'); g.inc('调令使用', cc); }
            g.move(u, h, 'rail'); rail_left -= u.steps; g.inc('铁路运输步', u.steps); continue; }
        }
      }
      const opts = [...rm].filter(([h]) => g.stack_ok(h, u.steps, 1)).map(([h, c]) => [land_dist(h, tgt) * 10 + (sup.has(h) ? 0 : 30) + c * 0.01, h]);
      if (opts.length) {
        opts.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
        const h = opts[0][1];
        if (h !== u.loc) { g.move(u, h); ez = g.zoc('J'); }
      }
    }
    g.st.rail_cap = rail_left;
    if (g.sup && g.sup()) { this.moveArt(g, thr, jh); return; }
    // 炮兵团：跟着的部队没了就配属给3格内最近、最靠前的中方部队
    for (const s of g.units) {
      if (s.side !== 'C' || ground(s) || !onMap(s) || s.kind === 'HQ') continue;
      const f = s.follow && g.unit(s.follow);
      if (f && onMap(f) && f.loc === s.loc) continue;
      const opts = g.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && dist(u.loc, s.loc) <= 3);
      if (opts.length) { const u = minBy(opts, x => minDist(x.loc, jh) * 10 + dist(x.loc, s.loc)); s.loc = u.loc; s.follow = u.id; }
    }
    if (g.lead && g.lead()) {   // 司令部：罩住未激活的部队和前线，不贴着日军
      g.index(); const cs = g.units.filter(u => u.side === 'C' && ground(u) && onMap(u)), T = WH.TERR;
      for (const s of g.units) {
        if (s.kind !== 'HQ' || s.side !== 'C' || !onMap(s)) continue;
        placeHQ(g, s, u => {
          let v = 0; for (const x of cs) if (dist(x.loc, u.loc) <= WH.HQ_R) { if (!x.active) v += 3; if (nbrs(x.loc).some(n => g.occ(n, 'J').length)) v += s.lid === 'sunlianzhong' && (T[x.loc] === 'h' || T[x.loc] === 'm') ? 2 : 1; }
          if (s.lid === 'xueyue') v += jh.filter(h => dist(h, u.loc) <= WH.HQ_R + 1).length * 0.5;
          if (s.lid === 'zhangfakui') v += Object.keys(WH.BANK).filter(h => dist(h, u.loc) <= WH.HQ_R).length * 0.2;
          return v - (nbrs(u.loc).some(n => g.occ(n, 'J').length) ? 4 : 0);
        });
      }
    }
  }
  /* 支援算子版：炮兵团去贴着日军、最受威胁的中方部队格（守和攻都在相邻范围内） */
  moveArt(g, thr, jh) {
    g.index();
    for (const s of g.units) {
      if (s.side !== 'C' || s.kind !== 'ART' || !onMap(s) || s.moved) continue;
      const val = h => {
        const d = g.occ(h, 'C'); if (!d.length) return -1e9;
        const adj = nbrs(h).filter(n => !yz(h, n) && g.occ(n, 'J').length).length;
        return (adj ? 10 + (thr.get(h) || 0) * 2 + (g.keyHex(h) ? 4 : 0) : 0) - minDist(h, jh) * 0.3;
      };
      let bh = s.loc, bv = val(s.loc);
      for (const h of Object.keys(g.moveOptions(s))) { const v = val(h); if (v > bv + 0.5) { bv = v; bh = h; } }
      if (bh !== s.loc) g.doMove('C', s.id, bh);
    }
  }
  combatStep(g) {
    if (this.style === 'static') return false;
    g.index();
    if ((g.ord && g.ord()) || (g.sup && g.sup())) return this.combatOrd(g);
    const mine = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.fought && !u.reacted);
    const tg = new Map();
    for (const u of mine) for (const n of nbrs(u.loc)) if (g.occ(n, 'J').length && !yz(u.loc, n)) { if (!tg.has(n)) tg.set(n, []); tg.get(n).push(u); }
    let best = null;
    for (const [h, att] of tg) {
      const sup = {air_a: Math.min(g.st.air.C, WH.TERR[h] === 'm' ? 1 : 2)};
      if (g.enh()) { const guns = g.supportAvail('C', att, h).guns.map(i => g.unit(i)); if (guns.length) { sup.gunF = guns.reduce((t, s) => t + s.fire, 0); sup._mk = guns; } }
      const o = g.odds(att, h, sup);
      if (o.fin >= this.att_min && (best === null || o.fin > best[0])) best = [o.fin, h, att, sup];
    }
    if (!best) return g.enh() ? this.bombard(g) : false;
    const [, h, att, sup] = best;
    if (sup._mk) { sup._mk.forEach(s => s.used = true); delete sup._mk; }
    g.st.air.C -= sup.air_a;
    sup.air_d = g.defAir('J', h);
    g.attack(att, h, sup);
    g.inc('中方进攻');
    return true;
  }
  /* 增强第3步：反击令（+1栏，用剩下的调令）、乘胜追击（−1栏）。用引擎的 doAttack，规则只写一处 */
  combatOrd(g) {
    g.index(); let best = null;
    const tg = new Map(); for (const [h] of g._idx) { if (g.occ(h, 'J').length) { const a = g.attackers('C', h); if (a.length) tg.set(h, a); } }
    for (const [h, att] of tg) {
      const ch = {air: 2, guns: g.supportAvail('C', att, h).guns};
      const o = g.odds(att, h, g.buildSup('C', att, h, ch).sup);
      const cto = !this.noCto && g.supportAvail('C', att, h).cto, o2 = cto ? g.odds(att, h, g.buildSup('C', att, h, Object.assign({cto: true}, ch)).sup) : o;
      const use = o2.fin >= this.att_min && cto, f = use ? o2.fin : o.fin;
      if (f >= this.att_min && (best === null || f > best[0])) best = [f, h, att, Object.assign({cto: use}, ch)];
    }
    if (!best) return g.enh() ? this.bombard(g) : false;
    const [, h, att, ch] = best;
    const err = g.doAttack('C', h, att.map(u => u.id), ch);
    if (err) return false;
    g.inc('中方进攻'); return true;
  }
  /* 炮兵团：不进攻时炮击最逼近要点的日军，打乱它（下回合不能移动） */
  bombard(g) {
    let best = null;
    for (const h of g.fireTargets('C')) {
      if (g.occ(h, 'J').some(u => u.dg)) continue;
      const av = g.fireAvail('C', h), p = g.firePlan('C', h, av.guns, false);
      if (p.col < 0) continue;
      const near = Math.min(...VPKEYS.filter(v => g.control(v) === 'C').map(v => dist(v, h)).concat([99]));
      const v = p.col * 2 - near + g.occ(h, 'J').reduce((t, u) => t + eff(u), 0) * 0.3;
      if (!best || v > best[0]) best = [v, h, av];
    }
    if (!best) return false;
    return !g.doBombard('C', best[1], best[2].guns, false);
  }
  hold(g, defs, h, rr, p) {
    const n = defs.reduce((s, u) => s + u.steps, 0);
    if (p && p.fast && (n >= 2 || h in FORT || h in VP)) return 'fast';   // 孙连仲·拼死阻击：只多损1步
    if (p && p.can === undefined && p.fast) return false;
    if (!(h in FORT || h in VP)) return false;
    return n > rr + 1;
  }
  advance() { return []; }
}

/* 像真人的电脑中方（12-13）。用户说“日方就是难打，国军还是堆人力就好”，选了先做一个打法像真人的电脑中方、再拿它定规则。
   原来的电脑中方跟真人比：一局白丢约90步（站在要地外面挨打、断补给不走、退进日军控制区），一局只反击两三次。
   这一版照真人执中方的打法：
   ①反击：找日军的弱点——只剩1–2步的、断补给的、刚登陆的、已经挨过打的——把够得着的部队凑上去，
     算上飞机、三面围、日军飞机助守能到3:1（弱点2:1）就打，能吃掉整个旅团的优先；
   ②保存实力：算日军下回合能凑到几比几，不是要地的格会被打到3:1以上就撤到打不着、有补给的地方，靠近要守的要地；
   ③断补给的先回补给范围；④最后几回合甲级军不在要地外硬顶（保全分）；
   其余照普通电脑：要地补满、调令、反应。只给对打校准和“像真人”的电脑难度用，不改别的电脑。 */
const EXP = WH.CRT ? WH.CRT[0].map((_, c) => { let a = 0, d = 0, r = 0; for (const row of WH.CRT) { const s = row[c], m = k => s.includes(k) ? +s[s.indexOf(k) + 1] : 0; a += m('A'); d += m('D'); r += m('R'); } return [a / 6, d / 6, r / 6]; }) : [];
const COLV = [0.5, 1, 1.5, 2, 3, 4, 5, 6], colOf = r => { let c = -1; COLV.forEach((v, i) => { if (r >= v - 1e-9) c = i; }); return c; };
class HumanChina extends ChinaAI {
  constructor() { super('bold'); this.att_min = 3; this.fleeCol = 4; this.lateTurn = 18; this.maxStrikes = 5; this.plans = new Map(); this.loose = false; this.rearGuard = false;
    this.jStep = 3; this.weakCol = 1; this.strongCol = 1; this.minV = 0.05; this.maxCuts = 2; this.cutMin = 6; }   // 日军一步顶国军约2.5步（人力约3:1，日军补不上）；弱点1:1、一般3:2就打
  /* 日军下回合能凑上来打每一格的部队，和能从几个格打 */
  jReach(g, loose = false) {   // loose：不算中方控制区（别的部队撤走以后日军能走多远），只算格里有中方部队挡着
    g.index(); const ez = loose ? new Set() : g.zoc('C'), m = new Map();
    for (const u of g.units) {
      if (u.side !== 'J' || !ground(u) || !onMap(u) || eff(u) <= 0) continue;
      for (const x of g.reach(u, null, false, ez).keys()) for (const n of nbrs(x)) {
        if (yz(x, n)) continue;
        let e = m.get(n); if (!e) m.set(n, e = {us: new Set(), from: new Set()});
        e.us.add(u); e.from.add(x);
      }
    }
    return m;
  }
  /* 日军凑齐了打 h 的大致栏（-1＝打不着；算地形、城市、要塞、三面、火力优势、飞机2架、重炮舰炮1栏） */
  jCol(g, h, e, defs) {
    if (!e || !e.us.size) return -1;
    defs = defs || g.occ(h, 'C'); if (!defs.length) return 7;
    const A = [...e.us].reduce((t, u) => t + u.a * eff(u), 0), D = Math.ceil(defs.reduce((t, u) => t + u.d * eff(u), 0));
    if (D <= 0) return 7;
    const t = WH.TERR[h], free = nbrs(h).filter(n => e.from.has(n) && !g.occ(n, 'C').length).length;
    let col = colOf(A / D) + Math.min(4, (free >= 3 ? 1 : 0) + (g.c2 && g.c2() && !defs.some(u => u.q === '甲') ? 1 : 0) + (t === 'm' ? 1 : 2) + 1)
      + (t === 'm' ? -2 : t === 'h' || t === 's' ? -1 : 0) + (CITY.has(h) ? -1 : 0) + (h in FORT ? -((WH.CAL && WH.CAL.fort) || 2) : 0);
    return Math.max(-1, Math.min(7, col));
  }
  /* 把 list=[[部队, 站位格]] 摆上去算真的攻防比（引擎 odds，含中方飞机、日军飞机助守） */
  simOdds(g, list, h, air) {
    const save = list.map(([u]) => u.loc); list.forEach(([u, n]) => { u.loc = n; }); g.index();
    const cap = WH.TERR[h] === 'm' ? 1 : 2, sup = {air_a: Math.min(air, cap), air_d: g.defAirN ? g.defAirN('J', h) : 0};
    const o = g.odds(list.map(([u]) => u), h, sup);
    list.forEach(([u], i) => { u.loc = save[i]; }); g.index();
    return o.fin;
  }
  weak(g, defs) { return defs.reduce((t, u) => t + u.steps, 0) <= 2 || defs.every(u => u.oos) || defs.some(u => u.landed) || defs.every(u => u.hit); }
  needCol(g, defs) { return this.weak(g, defs) ? this.weakCol : this.strongCol; }
  /* 打 h（栏 f）值多少：预计打掉的步数、整个旅团/师团吃掉、要地夺回，减去自己的预计损失 */
  strikeValue(g, defs, h, f) {
    if (f < 0) return -9;
    const [a, d, r] = EXP[Math.min(7, f)] || [1, 0, 0], tot = defs.reduce((t, u) => t + u.steps, 0);
    let v = d * this.jStep + r * 0.5 - a;
    if (tot <= d + 0.5) v += 3 + (defs.some(u => !g.units.some(x => x !== u && x.side === 'J' && (x.par || x.id) === (u.par || u.id) && onMap(x))) ? 2 : 0);   // 吃掉整个旅团，师团最后一支更值
    if ((h in VP) || (h in FORT)) v += 1.5;
    return v;
  }
  keepHere(g, u, thr) {   // 守要地的最后一支、要地上的部队不抽去反击
    const h = u.loc; if (!(thr.has(h) || h in VP || h in FORT)) return false;
    return g.control(h) === 'C';
  }
  strike(g, units, thr) {
    g.index(); const ez = g.zoc('J'), used = new Set(); let air = g.st.air.C || 0;
    const R = new Map(); const reach = u => { if (!R.has(u)) R.set(u, g.reach(u, null, false, ez)); return R.get(u); };
    this.plans = new Map();
    for (let round = 0; round < this.maxStrikes; round++) {
      let best = null;
      const targets = [...g._idx].filter(([, l]) => l.length && l[0].side === 'J').map(([h]) => h).filter(h => !this.plans.has(h));
      for (const h of targets) {
        const defs = g.occ(h, 'J'), need = this.needCol(g, defs);
        const spots = nbrs(h).filter(x => WH.isHex(x) && !yz(x, h) && WH.TERR[x] !== 'w' && !g.occ(x, 'J').length);
        if (!spots.length) continue;
        const local = new Map(), list = [], dirs = new Set();
        const cands = units.filter(u => !used.has(u) && !u.moved && eff(u) >= 1 && dist(u.loc, h) <= 8 && !this.keepHere(g, u, thr)).sort((a, b) => b.a * eff(b) - a.a * eff(a) || (a.id < b.id ? -1 : 1));
        for (const u of cands) {
          let n0 = nbrs(h).includes(u.loc) && !yz(u.loc, h) ? u.loc : null;
          if (!n0) {
            const rm = reach(u), ok = spots.filter(x => rm.has(x) && g.stack_ok(x, u.steps + ((local.get(x) || [0, 0])[0]), 1 + ((local.get(x) || [0, 0])[1])));
            ok.sort((a, b) => dirs.has(a) - dirs.has(b) || rm.get(a) - rm.get(b) || (a < b ? -1 : 1)); n0 = ok[0];
          }
          if (!n0) continue;
          list.push([u, n0]); dirs.add(n0); const q = local.get(n0) || [0, 0]; local.set(n0, [q[0] + u.steps, q[1] + 1]);
          if (list.length >= 6) break;
        }
        if (!list.length) continue;
        const f = this.simOdds(g, list, h, air); if (f < need) continue;
        let keep = list;
        for (const x of list.slice().reverse()) { if (keep.length <= 1) break; const t = keep.filter(y => y !== x); if (this.simOdds(g, t, h, air) >= Math.min(f, need + 1)) keep = t; }
        const v = this.strikeValue(g, defs, h, this.simOdds(g, keep, h, air)) - keep.filter(([u, n]) => u.loc !== n).length * 0.1;
        if (v > this.minV && (!best || v > best[0])) best = [v, h, keep];
      }
      if (!best) break;
      const [, h, keep] = best;
      for (const [u, n] of keep) { used.add(u); this.why[u.id] = 'strike'; if (u.loc !== n) { g.move(u, n); } }
      this.plans.set(h, keep.map(([u]) => u.id)); air -= Math.min(air, WH.TERR[h] === 'm' ? 1 : 2); g.index();
      g.inc('像真人中方·编组反击');
    }
    return used;
  }
  /* 保存实力：不是要地的格，日军下回合能打到 fleeCol 以上就撤；断补给的回补给范围；最后几回合甲级军不硬顶 */
  preserve(g, units, used, thr) {
    let m = this.jReach(g, this.loose); const sup = g.supply('C'), jh = jHexes(g), keys = [...thr.keys()];
    const key = h => (h in VP || h in FORT) && g.control(h) === 'C';   // 只死守得分点、要塞；别的受威胁点挡不住就撤
    const order = units.slice().sort((a, b) => minDist(a.loc, jh) - minDist(b.loc, jh) || (a.id < b.id ? -1 : 1));   // 前面的先撤
    for (const u of order) {
      if (used.has(u) || u.moved || u.reacted || !onMap(u) || eff(u) <= 0) continue;
      const h = u.loc, col = this.jCol(g, h, m.get(h)), oos = !sup.has(h);
      const late = g.st.turn >= this.lateTurn && u.q === '甲' && u.steps >= 2 && col >= 3 && g.occ(h, 'C').length > 1;
      // 要地守不住（日军能打到5:1以上）：留最弱的一支拖时间，其余撤
      const stay = g.occ(h, 'C').filter(x => x.side === 'C' && ground(x));
      const guard = stay.slice().sort((a, b) => a.a * eff(a) + a.d * eff(a) - b.a * eff(b) - b.d * eff(b) || (a.id < b.id ? -1 : 1))[0];
      const lost = this.rearGuard && key(h) && col >= 6 && stay.length > 1 && u !== guard;
      if (!oos && !late && !lost && (key(h) || col < this.fleeCol)) continue;
      const mo = g.moveOptions(u); let best = null;
      for (const [x, o] of Object.entries(mo)) {
        if (!sup.has(x) || o.how === 'ferry') continue;
        const c = this.jCol(g, x, m.get(x), g.occ(x, 'C').concat([u]));
        if (c >= (late ? 3 : this.fleeCol)) continue;
        const kd = keys.length ? Math.min(...keys.map(k => land_dist(x, k))) : 0;
        const v = Math.max(0, c) * 2 + kd * 1 + (key(x) ? -3 : 0) + (o.cost || 0) * 0.05 + (minDist(x, jh) <= 1 ? 2 : 0);
        if (!best || v < best[0] || (v === best[0] && x < best[1])) best = [v, x];
      }
      if (!best) this.why[u.id] = 'trapped';
      if (best) { this.why[u.id] = 'flee'; g.doMove('C', u.id, best[1]); g.inc(oos ? '像真人中方·回补给' : late ? '像真人中方·保全甲级' : lost ? '像真人中方·要地留后卫' : '像真人中方·撤出险地'); m = this.jReach(g, this.loose); }
    }
  }
  /* 补位：要地（得分点、要塞）补到日军打不到3:1以上；不是要地的受威胁点，补完能挡在2:1以下才去；
     去了也挡不住（4:1以上）的格不去送；没事做的部队停在日军打不着、离要守的要地近的地方 */
  fill(g, units, thr) {
    let m = this.jReach(g, this.loose); const sup = g.supply('C'), jh = jHexes(g);
    const isKey = h => (h in VP || h in FORT) && g.control(h) !== 'J';
    const H = [...new Set([...thr.keys(), ...Object.keys(VP), ...Object.keys(FORT)])].filter(h => g.control(h) !== 'J' && !g.occ(h, 'J').length && minDist(h, jh) <= 8);
    const needy = () => H.filter(h => isKey(h) ? this.jCol(g, h, m.get(h)) >= 4 : thr.has(h) && this.jCol(g, h, m.get(h)) >= 3);
    let nd = needy();
    const order = units.filter(u => !u.moved && !u.reacted && eff(u) > 0).sort((a, b) => minDist(a.loc, jh) - minDist(b.loc, jh) || (a.id < b.id ? -1 : 1));
    for (const u of order) {
      const val = (x, here) => {
        const e = m.get(x), defs = here ? g.occ(x, 'C') : g.occ(x, 'C').concat([u]);
        const before = here ? this.jCol(g, x, e, g.occ(x, 'C').filter(y => y !== u)) : this.jCol(g, x, e), after = this.jCol(g, x, e, defs);
        let v = 0;
        if (isKey(x)) v += after <= 4 ? (before >= 5 ? 7 : 3) : after <= 5 ? 1 : -2;
        else if (thr.has(x)) v += after <= 3 ? (before >= 4 ? 4 : 2) : after <= 4 ? 0 : -4;
        else v += after <= 2 ? 0.5 : after <= 3 ? 0 : after <= 4 ? -2 : -5;
        if (isKey(x) && !g.occ(x, 'C').filter(y => y !== u).length && after >= 5) v += 2.5;   // 没人守的要地，至少放一支拖时间
        const kd = nd.length ? Math.min(...nd.map(k => land_dist(x, k))) : 0;
        return v - kd * 0.3 - (sup.has(x) ? 0 : 6);
      };
      const mo = g.moveOptions(u); let best = [val(u.loc, true) + 0.3, u.loc];
      for (const [x, o] of Object.entries(mo)) { if (o.how === 'ferry') continue; const v = val(x, false) - (o.how === 'rail' ? 0.2 : 0); if (v > best[0] || (v === best[0] && x < best[1])) best = [v, x]; }
      this.why[u.id] = (best[1] !== u.loc ? 'fill:' : 'stay:') + (isKey(best[1]) ? 'key' : thr.has(best[1]) ? 'thr' : 'other');
      if (best[1] !== u.loc) { g.doMove('C', u.id, best[1]); m = this.jReach(g, this.loose); nd = needy(); }
    }
  }
  /* 断补给：日军的补给沿公路走、被中方部队和控制区挡住。找一格，派一支部队站上去，能让最多日军断补给
     （断补给的日军进攻左移2栏、挨打右移2栏、连续两回合断补给永久损失1步）。真人执中方就是这样把冲出去的师团围死的。 */
  cut(g, units, used) {
    let n = 0;
    for (let round = 0; round < this.maxCuts; round++) {
      g.index();
      const s0 = g.supply('J'), J = g.units.filter(u => u.side === 'J' && ground(u) && onMap(u) && eff(u) > 0);
      const val = S => J.reduce((t, u) => t + (s0.has(u.loc) && !S.has(u.loc) ? u.a * eff(u) : 0), 0);
      const free = units.filter(u => !used.has(u) && !u.moved && !u.reacted && eff(u) >= 1);
      const cand = new Map();
      for (const u of free) for (const [x, o] of Object.entries(g.moveOptions(u))) {
        if (o.how === 'ferry' || g.occ(x, 'J').length || !J.some(j => dist(j.loc, x) <= 4)) continue;
        if (!cand.has(x)) cand.set(x, []); cand.get(x).push(u);
      }
      let best = null;
      for (const [x, us] of cand) {
        const u = us[0], save = u.loc; u.loc = x; g.index(); const v = val(g.supply('J')); u.loc = save; g.index();
        if (v >= this.cutMin && (!best || v > best[0] || (v === best[0] && x < best[1]))) best = [v, x, us];
      }
      if (!best) break;
      const [, x, us] = best;
      const u = us.slice().sort((a, b) => b.d * eff(b) - a.d * eff(a) || (a.id < b.id ? -1 : 1))[0];
      g.doMove('C', u.id, x); used.add(u); this.why[u.id] = 'cut'; g.inc('像真人中方·断日军补给'); n++;
    }
    return n;
  }
  /* 反应：日军已经贴上来了，只在补一支能把要地从4:1以上压到3:1以下时才补，不往挡不住的格送 */
  react(g) {
    if (this.style === 'static') return;
    g.index(); let ez = g.zoc('J'); const sup = g.supply('C');
    const adjJ = h => { const us = new Set(), from = new Set(); for (const n of nbrs(h)) if (!yz(h, n)) for (const x of g.occ(n, 'J')) { us.add(x); from.add(n); } return {us, from}; };
    const hot = [...g._idx].filter(([h, l]) => l.length && l[0].side === 'C' && (h in VP || h in FORT) && nbrs(h).some(n => !yz(h, n) && g.occ(n, 'J').length)).map(([h]) => h);
    let n = 0;
    for (const h of hot.sort((a, b) => (VP[b] || 1) - (VP[a] || 1) || (a < b ? -1 : 1))) {
      if (n >= 2) break;
      const e = adjJ(h), col = this.jCol(g, h, e); if (col < 4) continue;
      const avail = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.reacted && !u.moved && !ez.has(u.loc) && sup.has(u.loc) && eff(u) >= 1 && dist(u.loc, h) <= 3);
      for (const u of avail.sort((a, b) => b.d * eff(b) - a.d * eff(a) || (a.id < b.id ? -1 : 1))) {
        if (!g.stack_ok(h, u.steps, 1) || this.jCol(g, h, e, g.occ(h, 'C').concat([u])) >= Math.min(col, 6)) continue;   // 能压低一栏、又不是白送（6:1）才补
        if (g.reach(u, 3, true, ez).has(h)) { g.move(u, h, 'react'); u.reacted = true; n += 1; g.inc('反应'); g.st.reactN += 1; ez = g.zoc('J'); break; }
      }
    }
  }
  move(g) {
    if (this.style === 'static') return;
    g.index();
    const thr = this.threats(g); this.why = {};
    const units = () => g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.reacted && !u.moved);
    const used = this.strike(g, units(), thr);
    this.cut(g, units(), used);
    this.preserve(g, units(), used, thr);
    this.fill(g, units(), thr);
  }
  combatStep(g) {
    if ((g.ord && g.ord()) || (g.sup && g.sup())) return super.combatStep(g);
    g.index();
    const mine = g.units.filter(u => u.side === 'C' && ground(u) && u.active && onMap(u) && !u.fought && !u.reacted && eff(u) > 0);
    const tg = new Map();
    for (const u of mine) for (const n of nbrs(u.loc)) if (g.occ(n, 'J').length && !yz(u.loc, n)) { if (!tg.has(n)) tg.set(n, []); tg.get(n).push(u); }
    let best = null;
    for (const [h, att] of tg) {
      const defs = g.occ(h, 'J'), cap = WH.TERR[h] === 'm' ? 1 : 2;
      const sup = {air_a: Math.min(g.st.air.C || 0, cap), air_d: g.defAirN ? g.defAirN('J', h) : 0};
      const o = g.odds(att, h, sup); if (o.fin < this.needCol(g, defs)) continue;
      const v = this.strikeValue(g, defs, h, o.fin) + (this.plans.has(h) ? 1 : 0);
      if (v > this.minV && (!best || v > best[0])) best = [v, h, att, sup];
    }
    if (!best) return false;
    const [, h, att, sup] = best;
    g.st.air.C -= sup.air_a; sup.air_d = g.defAir('J', h);
    g.attack(att, h, sup); g.inc('中方进攻');
    return true;
  }
}

const API = {JapanAI, ChinaAI, HumanChina, AXES};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.WHAI = API;
})(typeof window !== 'undefined' ? window : globalThis);
