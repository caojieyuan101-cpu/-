/* 武汉会战1938 规则引擎（网页版）。
   逐条对照 prototype/sim/engine.py 移植；规则读法（RULING）与 Python 版相同。
   全部对局状态放在一个可序列化的对象 st 里，联机时整份同步。
   在浏览器里是 window.WH，在 Node 里是 module.exports。 */
(function (root) {
'use strict';

const NC = 40, NR = 42;
let TERR, ROAD, RAIL, RIVER, YANGTZE, BANK, TOWNS, UNITS0, VALUES, NORTH;
let SCENS = {};   // 短剧本：rules.json 的 scen
const SCN = st => (st && st.scen && SCENS[st.scen]) || null;
const VP = {'0619': 4, '0721': 3, '0620': 2, '0402': 3, '2441': 3, '2530': 2, '1927': 2, '3721': 2, '3226': 1, '2829': 1};
const VPNAME = {'0619': '汉口', '0721': '武昌', '0620': '汉阳', '0402': '信阳', '2441': '南昌', '2530': '九江', '1927': '田家镇', '3721': '安庆', '3226': '马当', '2829': '湖口'};
const WUHAN = ['0619', '0620', '0721'];
const FORT = {'3226': '马当', '2829': '湖口', '1927': '田家镇', '1928': '富池口', '1322': '黄鄂'};
const CITY = new Set(['0619', '0620', '0721', '2530', '2441', '0402', '3721', '3906']);
const BLOCKS = [['马当', ['3226']], ['湖口', ['2829']], ['田家镇', ['1927', '1928']], ['黄鄂', ['1322']]];
const JCTRL0 = ['3906', '3610', '3614', '3721', '4005', '4006'];
const RAIN_MAX = {6: 3, 7: 2, 8: 1, 9: 1, 10: 2};
const MONTH = [6, 6, 6, 7, 7, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9, 10, 10, 10, 10, 10];
const DATES = ['6/12', '6/19', '6/26', '7/3', '7/10', '7/17', '7/24', '7/31', '8/7', '8/14', '8/21', '8/28', '9/4', '9/11', '9/18', '9/25', '10/2', '10/9', '10/16', '10/23', '10/30'];
const CRT = [['A2', 'A2', 'A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1'],
  ['A2', 'A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1'],
  ['A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2'],
  ['A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2'],
  ['A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2', 'D3R2'],
  ['A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2', 'D3R2', 'D3R2']];
const COLS = ['1:2', '1:1', '3:2', '2:1', '3:1', '4:1', '5:1', '6:1'];
const COLV = [0.5, 1, 1.5, 2, 3, 4, 5, 6];
const DISEASE = {'11军': {6: [0, 0, 0, 0, 1, 1], 7: [0, 0, 0, 0, 1, 1], 8: [1, 1, 2, 2, 2, 3], 9: [1, 1, 2, 2, 2, 3], 10: [1, 1, 1, 2, 2, 2]},
  '2军': {6: [0, 0, 0, 0, 0, 1], 7: [0, 0, 0, 0, 0, 1], 8: [0, 0, 0, 1, 1, 2], 9: [0, 0, 0, 1, 1, 2], 10: [0, 0, 0, 0, 1, 1]}};
const WUHAN_PTS = {16: 4, 17: 3, 18: 2, 19: 1, 20: 0, 21: -1};
const pad = n => String(n).padStart(2, '0');
const hid = (c, r) => pad(c + 1) + pad(r + 1);
const cr = h => [parseInt(h.slice(0, 2), 10) - 1, parseInt(h.slice(2), 10) - 1];
const EAST_EDGE = new Set([...Array(13)].map((_, i) => hid(39, i)).concat(['3906']));
const CN_EDGE = new Set([...Array(42)].map((_, i) => hid(0, i)).concat([...Array(29)].map((_, i) => hid(i, 41))));
const SOUTH_ENTRY = [5, 6, 7, 8].map(c => pad(c) + '42');
const C_ENTRY = ['3906', '4005', '4006', '4007'];
const EVENTS = [['马当', '3226'], ['湖口', '2829'], ['九江', '2530'], ['田家镇', '1927'], ['富池口', '1928'], ['信阳', '0402'],
  ['黄鄂', '1322'], ['南昌', '2441'], ['汉口', '0619'], ['武昌', '0721'], ['汉阳', '0620'], ['德安', '2334'],
  ['麻城', '1413'], ['六安', '3107'], ['潜山', '3219'], ['太湖', '2821'], ['广济', '2125'], ['瑞昌', '2230']];
const ekey = (a, b) => a < b ? a + ',' + b : b + ',' + a;
const isHex = h => typeof h === 'string' && h.length === 4 && /^\d{4}$/.test(h);

const _NB = {};
function nbrs(h) {
  let v = _NB[h]; if (v) return v;
  const [c, r] = cr(h);
  const d = c % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
  v = []; for (const [a, b] of d) if (c + a >= 0 && c + a < NC && r + b >= 0 && r + b < NR) v.push(hid(c + a, r + b));
  return (_NB[h] = v);
}
function cube(h) { const [c, r] = cr(h); const z = r - (c - (c & 1)) / 2; return [c, -c - z, z]; }
function dist(a, b) { const p = cube(a), q = cube(b); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); }
const yz = (a, b) => YANGTZE.has(ekey(a, b));
const river = (a, b) => RIVER.has(ekey(a, b));
const land = h => TERR[h] !== 'w';

const _LD = {};
function land_dist(a, b) {
  let d = _LD[b];
  if (!d) {
    d = {[b]: 0}; let q = [b];
    while (q.length) { const nq = []; for (const x of q) for (const y of nbrs(x)) if (!(y in d) && land(y) && !yz(x, y)) { d[y] = d[x] + 1; nq.push(y); } q = nq; }
    _LD[b] = d;
  }
  return d[a] ?? 99;
}
const bank_side = h => NORTH.has(h) ? 'N' : 'S';
let ROAD_DIST = null;
function road_dist(h) {
  if (!ROAD_DIST) {
    ROAD_DIST = {}; let q = Object.keys(ROAD); q.forEach(r => ROAD_DIST[r] = 0);
    while (q.length) { const nq = []; for (const x of q) for (const y of nbrs(x)) if (!(y in ROAD_DIST)) { ROAD_DIST[y] = ROAD_DIST[x] + 1; nq.push(y); } q = nq; }
  }
  return ROAD_DIST[h] ?? 99;
}
const roadOf = h => ROAD[h] || EMPTY;
const railOf = h => RAIL[h] || EMPTY;
const EMPTY = new Set();

/* 第12步校准参数：默认值即第11步测试时的规则，rules.json 的 cal 可覆盖 */
const CAL0 = {jloss: 2, cdiv: 3, disease: 1, nav: 1, fort: 2, landing: 1, wuhanPts: {16: 4, 17: 3, 18: 2, 19: 1, 20: 0, 21: -1}, bands: [21, 15, 7, 1], jdeadSudden: 2, wuhanSudden: 15, cap: 8, cityCap: 10, shiftCap: 4, cnt: 3, rail: 6, resCost: {r116: 2, r18: 5, r15: 4}};
let CAL = Object.assign({}, CAL0);
function init(rules) {
  CAL = Object.assign({}, CAL0, rules.cal || {});
  TERR = rules.terr; ROAD = {}; RAIL = {};
  const add = (M, a, b) => { (M[a] = M[a] || new Set()).add(b); (M[b] = M[b] || new Set()).add(a); };
  rules.roads.forEach(e => { const [a, b] = e.split(','); add(ROAD, a, b); });
  rules.rails.forEach(e => { const [a, b] = e.split(','); add(RAIL, a, b); });
  RIVER = new Set(rules.rivers.map(e => { const [a, b] = e.split(','); return ekey(a, b); }));
  YANGTZE = new Map(Object.entries(rules.yangtze).map(([e, s]) => { const [a, b] = e.split(','); return [ekey(a, b), s]; }));
  BANK = {}; for (const [h, v] of Object.entries(rules.bank)) BANK[h] = new Set(v);
  TOWNS = rules.towns; UNITS0 = rules.units; VALUES = rules.values; SCENS = rules.scen || {};
  NORTH = new Set(['0402']); const st = ['0402'];
  while (st.length) { const x = st.pop(); for (const y of nbrs(x)) if (!NORTH.has(y) && land(y) && !yz(x, y)) { NORTH.add(y); st.push(y); } }
}

/* ---------- 随机数：状态存进 st，联机双方算出同样的骰子 ---------- */
function rnd(st) {
  let t = (st.rng = (st.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const eff = u => Math.max(0, u.steps - u.temp);
const ground = u => u.kind === 'unit';
const onMap = u => isHex(u.loc);
const other = s => s === 'J' ? 'C' : 'J';
const rootId = u => u.par || u.id;   // 拆开的部队归到原部队

const PHASE_NAME = {start: '回合开始', 'J-res': '日方：预备与封锁', 'C-act': '中方：调令', air: '支援分配', 'J-move': '日方移动', 'C-react': '中方反应',
  'J-combat': '日方战斗', 'C-move': '中方移动（含铁路）', 'C-combat': '中方战斗', end: '回合结束'};
function phaseKind(ph) { return ph.split('|')[0]; }
function phaseOwner(ph) {
  const k = phaseKind(ph);
  if (k === 'start' || k === 'air' || k === 'end') return null;
  return k[0];
}

class Game {
  constructor(st) { this.st = st; this.byId = {}; st.units.forEach(u => this.byId[u.id] = u); this._idx = null; this.ai = {J: null, C: null}; this.onEvent = null; }

  static create(o = {}) {
    const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
    const st = {v: 1, seed, rng: seed >>> 0, turn: 0, seq: [], pi: 0, entered: false, phase: '', rain: false,
      ctl: {}, breach: {}, lossJ: 0, lossC: 0, jDead: 0, wuhanTurn: 0, res: {r116: false, r18: false, r15: false},
      events: {}, stats: {}, units: JSON.parse(JSON.stringify(UNITS0)), air: {J: 0, C: 0}, blk: 0, rail_cap: 6, river_cap: 8,
      fleets_free: 2, fleets: 2, orders: 0, reactN: 0, opts: Object.assign({reserves: 'auto', jair_blockade: 0, beach_supply: true, fort_supply: true}, o.opts || {}),
      ctrl: Object.assign({J: 'human', C: 'human'}, o.ctrl || {}), style: Object.assign({J: 'normal', C: 'normal'}, o.style || {}),
      pending: null, result: null, log: [], moves: [], lastCombat: null, ver: 0};
    JCTRL0.forEach(h => st.ctl[h] = 'J');
    const sc = o.scen && SCENS[o.scen];
    if (sc) { st.scen = o.scen; const drop = new Set(sc.drop);   // 短剧本：不参战的部队移出
      st.units = st.units.filter(u => !drop.has(u.id) && !(u.side === 'C' && u.group && !sc.keepGroups.includes(u.group)));
      for (const u of st.units) if (sc.turns && u.id in sc.turns) u.turn = sc.turns[u.id]; }   // 增援提前
    if (CAL.brigades) {   // 日方4步师团开局就是两个旅团，不再合并
      const add = [];
      for (const u of st.units) if (u.side === 'J' && ground(u) && u.size === 'XX' && u.max >= 4) {
        const c = JSON.parse(JSON.stringify(u)); u.name0 = u.name; u.size0 = 'XX'; u.max0 = u.max;
        c.id = u.id + '-b'; c.par = u.id; c.steps = Math.floor(u.steps / 2); c.max = Math.floor(u.max / 2); c.size = 'X'; c.name = u.name + '·二旅'; c.repl = 0;
        u.steps -= c.steps; u.max -= c.max; u.size = 'X'; u.name = u.name0 + '·一旅'; add.push([u, c]);
      }
      for (const [u, c] of add) st.units.splice(st.units.indexOf(u) + 1, 0, c);
    }
    const g = new Game(st);
    g.unit('SART1').follow = 'J6'; g.unit('SENG1').follow = 'JHATA';   // 与 ai.py setup 相同
    g.beginTurn(1);
    return g;
  }

  unit(id) { return this.byId[id]; }
  get units() { return this.st.units; }
  inc(k, n = 1) { this.st.stats[k] = (this.st.stats[k] || 0) + n; }
  say(text, side = '') {
    const L = this.st.log; L.push({turn: this.st.turn, side, text}); if (L.length > 400) L.splice(0, L.length - 400);
    if (this.onEvent) this.onEvent({type: 'log', text, side});
  }

  /* ---------------- 查询 ---------------- */
  index() {
    const idx = new Map();   // 与 Python 的 dict 一样按插入顺序遍历
    for (const u of this.st.units) if (ground(u) && isHex(u.loc)) { const l = idx.get(u.loc); if (l) l.push(u); else idx.set(u.loc, [u]); }
    this._idx = idx; return idx;
  }
  occ(h, side) { const l = this._idx.get(h) || []; return side ? l.filter(u => u.side === side) : l; }
  control(h) { const o = this._idx.get(h); if (o && o.length) return o[0].side; return this.st.ctl[h] || 'C'; }
  zoc(side) {
    const z = new Set();
    for (const [h, l] of this._idx) {
      if (!l.length || l[0].side !== side) continue;
      if (!l.some(u => eff(u) >= 2)) continue;
      for (const n of nbrs(h)) if (land(n) && !yz(h, n)) z.add(n);
    }
    return z;
  }
  cap(h) { return (CITY.has(h) || h in FORT) ? CAL.cityCap : CAL.cap; }
  stack_ok(h, es = 0, ec = 0) { const l = this.occ(h); return l.length + ec <= CAL.cnt && l.reduce((s, u) => s + u.steps, 0) + es <= this.cap(h); }
  segs_open() {
    const o = new Set([1]);
    BLOCKS.forEach(([nm], i) => { const t = this.st.breach[nm]; if (t !== undefined && this.st.turn >= t + 2) o.add(i + 2); });
    return o;
  }
  bankOpen(h) { const s = BANK[h]; if (!s) return false; const o = this.segs_open(); for (const x of s) if (o.has(x)) return true; return false; }

  /* ---------------- 移动 ---------------- */
  step_cost(u, a, b) {
    if (!land(b) || yz(a, b)) return null;
    const onRoad = roadOf(a).has(b); let c;
    if (onRoad) c = 1;
    else { const t = TERR[b]; c = {p: 1, h: 2, m: u.side === 'J' ? 3 : 2, s: 2}[t]; if (this.st.rain && (t === 'h' || t === 'm')) c += 1; }
    if (river(a, b) && !(u.side === 'C' && onRoad)) c += 1;
    return c;
  }
  reach(u, mp, react = false, ezoc = null) {
    mp = mp ?? u.m; const side = u.side, foe = other(side);
    if (!ezoc) ezoc = this.zoc(foe);
    const start = u.loc, best = new Map([[start, 0]]); const pq = new Heap(); pq.push(0, start);
    const startIn = ezoc.has(start);
    while (pq.size) {
      const [c, h] = pq.pop();
      if (c > (best.get(h) ?? 99)) continue;
      if (h !== start && ezoc.has(h)) continue;
      for (const n of nbrs(h)) {
        let sc = this.step_cost(u, h, n); if (sc === null) continue;
        if (this.occ(n, foe).length) continue;
        if (h === start && startIn) sc += 2;
        if (ezoc.has(h) && ezoc.has(n) && !this.occ(n, side).length) continue;
        if (react && ezoc.has(n) && !this.occ(n, side).length) continue;
        const nc = c + sc;
        if (nc <= mp && nc < (best.get(n) ?? 99)) { best.set(n, nc); pq.push(nc, n); }
      }
    }
    return best;
  }
  move(u, dest, how = 'move') {
    if (u.loc === dest) return;
    const frm = u.loc; u.loc = dest; this.index();
    if (how !== 'retreat') u.moved = true;
    if (isHex(dest) && isHex(frm)) this.st.moves.push([frm, dest, u.side, how]);
    if (isHex(dest)) { if (!this.occ(dest, other(u.side)).length) this.st.ctl[dest] = u.side; }
    for (const s of this.st.units) if (s.follow === u.id && s.loc === frm) s.loc = dest;
    if (u.side === 'J') this.auto_activate();
    this.check_events();
  }
  auto_activate() {
    const jh = [...this._idx].filter(([h, l]) => l.length && l[0].side === 'J').map(([h]) => h);
    if (!jh.length) return;
    for (const u of this.st.units) {
      if (u.side === 'C' && !u.active && ground(u) && isHex(u.loc) && jh.some(h => dist(u.loc, h) <= 3)) {
        u.active = true; this.inc('自动激活'); this.say(`${u.name}被日军逼近，自动激活`, 'C');
      }
    }
    if (WUHAN.some(w => jh.some(h => dist(w, h) <= 5))) {
      for (const u of this.st.units) if (u.side === 'C' && u.group === 9 && !u.active) { u.active = true; this.inc('武汉卫戍自动激活'); }
    }
  }

  /* ---------------- 补给 ---------------- */
  supply(side) {
    const foe = other(side), ez = this.zoc(foe);
    const ok = h => land(h) && !this.occ(h, foe).length && (!ez.has(h) || this.occ(h, side).length > 0);
    let src = new Set(), netw, rng;
    if (side === 'J') {
      for (const h of EAST_EDGE) if (ok(h)) src.add(h);
      const opened = this.segs_open();
      for (const [h, segs] of Object.entries(BANK)) {
        if (![...segs].some(s => opened.has(s)) || this.control(h) !== 'J') continue;
        if (h in TOWNS) src.add(h);
        else if (this.st.opts.beach_supply && this.occ(h, 'J').length) src.add(h);
      }
      if (this.control('0402') === 'J') src.add('0402');
      netw = h => roadOf(h); rng = 6;
    } else {
      WUHAN.forEach(h => { if (this.control(h) === 'C') src.add(h); });
      for (const h of CN_EDGE) if (ok(h) && this.control(h) === 'C') src.add(h);
      if (this.st.opts.fort_supply) for (const h in FORT) if (this.control(h) === 'C') src.add(h);
      netw = h => { const a = roadOf(h), b = railOf(h); return b.size ? new Set([...a, ...b]) : a; }; rng = 4;
    }
    const conn = new Set([...src].filter(ok)); const st = [...conn];
    while (st.length) { const x = st.pop(); for (const y of netw(x)) if (!conn.has(y) && ok(y) && !yz(x, y)) { conn.add(y); st.push(y); } }
    const sup = new Set(conn), end = new Set(); let q = [...conn];
    for (let d = 1; d <= rng; d++) {
      const nq = [];
      for (const x of q) for (const y of nbrs(x)) {
        if (sup.has(y) || yz(x, y) || !land(y) || this.occ(y, foe).length) continue;
        if (ok(y)) { sup.add(y); nq.push(y); } else end.add(y);
      }
      q = nq;
    }
    for (const x of conn) for (const y of nbrs(x)) if (land(y) && !yz(x, y) && !this.occ(y, foe).length) end.add(y);
    for (const h of end) sup.add(h);
    return sup;
  }
  update_supply() {
    this.index();
    for (const side of ['J', 'C']) {
      const s = this.supply(side);
      for (const u of this.st.units) {
        if (u.side !== side || !ground(u)) continue;
        u.oos = isHex(u.loc) ? !s.has(u.loc) : false;
        if (u.oos) {
          u.oos_turns += 1; this.inc(side + '断补给次数');
          if (u.oos_turns >= 2) { this.lose(u, 1, true, '连续断补给'); this.say(`${u.name}连续两回合断补给，永久损失1步`, side); }
        } else u.oos_turns = 0;
      }
    }
  }

  /* ---------------- 损失 ---------------- */
  lose(u, n, perm = true, why = '') {
    for (let i = 0; i < n; i++) {
      if (u.steps <= 0) break;
      if (perm) {
        this.inc(u.side + '损失:' + why);
        u.steps -= 1; u.temp = Math.min(u.temp, Math.max(0, u.steps - 1));
        if (u.side === 'J') this.st.lossJ += 1; else this.st.lossC += 1;
      } else { if (eff(u) <= 0) break; u.temp += 1; }
    }
    if (u.steps <= 0) {
      if (u.side === 'J') {
        u.loc = 'DEAD';
        const root = u.par || u.id, alive = this.st.units.some(x => x !== u && (x.id === root || x.par === root) && x.loc !== 'DEAD');
        if ((u.name0 || u.name).includes('师团') && !alive) { this.st.jDead += 1; this.inc('日方师团被消灭'); }
        for (const s of this.st.units) if (s.follow === u.id) s.follow = null;
        this.say(`${u.name}被消灭`, 'J');
      } else if (u.par) { u.loc = 'DEAD'; this.inc('中方分出的师被消灭'); this.say(`${u.name}被打散`, 'C'); }
      else { u.loc = 'REBUILD'; this.inc('中方军被消灭'); this.say(`${u.name}被打散，进入重建区`, 'C'); }
      this.index();
    }
  }

  /* ---------------- 战斗 ---------------- */
  odds(attackers, target, sup = {}) {
    const defs = this.occ(target);
    if (!defs.length || !attackers.length) return {col: -1, sh: [], fin: -1, A: 0, D: 0};
    const A = attackers.reduce((s, u) => s + u.a * eff(u), 0), Dv = defs.reduce((s, u) => s + u.d * eff(u), 0);
    if (Dv === 0) return {col: 7, sh: [], fin: 7, A, D: 0};
    const r = A / Dv; let col = -1;
    COLV.forEach((v, i) => { if (r >= v - 1e-9) col = i; });
    const sh = [], t = TERR[target];
    if (t === 'h' || t === 's') sh.push(['地形', -1]);
    if (t === 'm') sh.push(['山地', -2]);
    if (CITY.has(target)) sh.push(['城市', -1]);
    const dside = defs[0].side, aside = attackers[0].side;
    if (target in FORT && dside === 'C' && CAL.fort) sh.push(['要塞', -CAL.fort]);
    if (attackers.every(u => river(u.loc, target)) && !sup.eng) sh.push(['隔河', -1]);
    if (attackers.some(u => u.landed) && CAL.landing) sh.push(['登陆', -CAL.landing]);
    if (new Set(attackers.map(u => u.loc)).size >= 3 || this.surrounded(target, aside)) sh.push(['3格以上或包围', 1]);
    if (attackers.some(u => u.oos)) sh.push(['攻方断补给', -2]);
    if (defs.every(u => u.oos)) sh.push(['守方断补给', 2]);
    if (aside === 'J' && attackers.some(u => TERR[u.loc] === 'm' && road_dist(u.loc) > 3)) sh.push(['万家岭', -1]);
    if (aside === 'C' && new Set(attackers.map(u => u.fac)).size > 1 && new Set(attackers.map(u => u.group)).size > 1) sh.push(['派系', -1]);
    for (const [k, nm] of [['air_a', '航空(攻)'], ['art', '重炮'], ['tnk', '战车'], ['nav_a', '舰炮(攻)']]) if (sup[k]) sh.push([nm, k === 'nav_a' ? sup[k] * CAL.nav : sup[k]]);
    if (sup.eng && target in FORT && dside === 'C') sh.push(['工兵打要塞', 1]);
    for (const [k, nm] of [['air_d', '航空(守)'], ['nav_d', '舰炮(守)']]) if (sup[k]) sh.push([nm, -sup[k]]);
    const raw = sh.reduce((s, x) => s + x[1], 0), net = Math.min(raw, CAL.shiftCap);
    let fin = col >= 0 ? col + net : -1; if (fin < 0) fin = -1;
    return {col, sh, fin: Math.min(fin, 7), A, D: Dv, capped: raw > CAL.shiftCap};
  }
  surrounded(h, aside) {
    const dside = other(aside), z = this.zoc(aside);
    for (const n of nbrs(h)) {
      if (!land(n) || yz(h, n)) continue;
      if (this.occ(n, aside).length) continue;
      if (z.has(n) && !this.occ(n, dside).length) continue;
      return false;
    }
    return true;
  }
  /* 防守方航空：双方都按固定办法自动分配（与 ai.py 的 def_air 相同） */
  defAir(side, h) {
    const cap = TERR[h] === 'm' ? 1 : 2;
    if (side === 'J') { const a = Math.min(this.st.air.J, cap); this.st.air.J -= a; return a; }
    if (h in FORT || h in VP || WUHAN.includes(h)) { const a = Math.min(this.st.air.C, cap); this.st.air.C -= a; return a; }
    return 0;
  }
  /* 进攻第一段：掷骰、扣损失；需要坚守/推进决定时停在 st.pending */
  attack(attackers, target, sup = {}) {
    const o = this.odds(attackers, target, sup);
    if (o.capped) this.inc('移栏封顶');
    if (o.fin < 0) return null;
    const defs = this.occ(target).slice();
    const die = 1 + Math.floor(rnd(this.st) * 6), res = CRT[die - 1][o.fin];
    const rec = {turn: this.st.turn, phase: this.st.phase, target, aside: attackers[0].side, A: attackers.map(u => u.id), D: defs.map(u => u.id),
      An: attackers.map(u => u.name), Dn: defs.map(u => u.name), col: o.col, fin: o.fin, die, res, shifts: o.sh, sup: Object.assign({}, sup), Av: o.A, Dv: o.D};
    this.st.lastCombat = rec; this.inc('战斗');
    const num = k => res.includes(k) ? +res[res.indexOf(k) + 1] : 0;
    const a = num('A'), d = num('D'), rr = num('R');
    attackers.forEach(u => u.fought = true); defs.forEach(u => u.fought = true);
    this.say(`${rec.aside === 'J' ? '日方' : '中方'}进攻${VPNAME[target] || FORT[target] || TOWNS[target] || target}：${o.A}对${o.D}，${COLS[o.col] || '—'}移到${COLS[o.fin]}，掷${die}，结果${resText(res)}`, rec.aside);
    // 损失：电脑按固定办法分摊；真人一叠里有多个算子时自己挑扣哪个
    const ctx = {att: rec.A, target, rr, defs: rec.D, lossQ: [[rec.A, a, '进攻结果'], [rec.D, d, '防守结果']]};
    this.lossStep(ctx);
    return rec;
  }
  lossStep(ctx) {
    while (ctx.lossQ.length) {
      const [ids, n, why] = ctx.lossQ[0];
      const us = ids.map(i => this.unit(i)).filter(u => u && u.steps > 0 && onMap(u));
      if (n > 0 && us.length > 1 && this.st.ctrl[us[0].side] !== 'ai' && n < us.reduce((s, u) => s + u.steps, 0)) {
        this.ask({kind: 'loss', side: us[0].side, ctx, n, why, ids: us.map(u => u.id)}); return;
      }
      this.alloc(us, n, why); ctx.lossQ.shift();
    }
    delete ctx.lossQ; this.afterLoss(ctx);
  }
  resolveLoss(id) {
    const p = this.st.pending; if (!p || p.kind !== 'loss') return;
    const u = this.unit(id);
    if (!u || !p.ids.includes(id) || u.steps <= 0) return;
    this.lose(u, 1, true, p.why); p.n -= 1;
    p.ids = p.ids.filter(i => { const x = this.unit(i); return x.steps > 0 && onMap(x); });
    if (p.n > 0 && p.ids.length > 1 && p.n < p.ids.reduce((s, i) => s + this.unit(i).steps, 0)) return;
    this.st.pending = null; const c = p.ctx;
    this.alloc(p.ids.map(i => this.unit(i)), p.n, p.why); c.lossQ.shift();
    this.lossStep(c);
  }
  afterLoss(ctx) {
    const target = ctx.target, rr = ctx.rr;
    const live = ctx.defs.map(i => this.unit(i)).filter(u => u.loc === target);
    ctx.defs = live.map(u => u.id);
    if (rr && live.length) {
      const canHold = (CITY.has(target) || target in FORT || TERR[target] === 'h' || TERR[target] === 'm') && live.every(u => u.q !== '丙');
      if (canHold) { this.ask({kind: 'hold', side: live[0].side, ctx}); return; }
      this.retreat(live, target, rr);
    }
    this.afterRetreat(ctx);
  }
  ask(p) { this.st.pending = p; }
  resolveHold(yes) {
    const p = this.st.pending; if (!p || p.kind !== 'hold') return;
    this.st.pending = null; const c = p.ctx, defs = c.defs.map(i => this.unit(i)).filter(u => u.loc === c.target);
    if (yes) { this.alloc(defs, c.rr, '坚守'); this.inc('坚守'); if (this.st.lastCombat) this.st.lastCombat.hold = true; this.say('守军坚守，多损失' + c.rr + '步', p.side); }
    else this.retreat(defs, c.target, c.rr);
    this.afterRetreat(c);
  }
  afterRetreat(c) {
    this.index();
    const vac = !this.occ(c.target).length;
    if (this.st.lastCombat) this.st.lastCombat.vacated = vac;
    if (vac) {
      const att = c.att.map(i => this.unit(i)).filter(u => onMap(u) && !u.oos && dist(u.loc, c.target) === 1);
      if (att.length) { this.ask({kind: 'advance', side: att[0].side, ctx: c, can: att.map(u => u.id)}); return; }
    }
    this.index(); this.check_events();
  }
  resolveAdvance(ids) {
    const p = this.st.pending; if (!p || p.kind !== 'advance') return;
    this.st.pending = null; const c = p.ctx;
    for (const id of ids || []) {
      const u = this.unit(id); if (!u || !p.can.includes(id) || u.oos) continue;
      if (this.stack_ok(c.target, u.steps, 1)) { this.move(u, c.target, 'advance'); this.inc('推进'); this.say(`${u.name}推进`, u.side); }
    }
    this.index(); this.check_events();
  }
  alloc(units, n, why = '战斗') {
    units = units.filter(u => u.steps > 0);
    while (n > 0 && units.length) {
      for (const u of units.slice().sort((x, y) => eff(y) - eff(x))) { if (n <= 0) break; this.lose(u, 1, true, why); n -= 1; }
      units = units.filter(u => u.steps > 0 && u.loc.length === 4);
    }
  }
  retreat_score(side, defs, h) {
    if (side === 'J') return Math.min(dist(h, '3721'), dist(h, '3906')) * 0.1;
    let s = dist(h, '0619') * 0.1; if (this.occ(h, 'C').length) s -= 1; return s;
  }
  retreat(defs, frm, n) {
    const side = defs[0].side, foe = other(side);
    const ez = this.zoc(foe); this.index();
    let cur = frm, extra = 0;
    for (let i = 0; i < n; i++) {
      const opts = [];
      for (const h of nbrs(cur)) {
        if (!land(h) || yz(cur, h) || this.occ(h, foe).length) continue;
        if (dist(h, frm) <= dist(cur, frm)) continue;
        let score = (ez.has(h) ? 10 : 0) + (this.stack_ok(h, defs.reduce((s, u) => s + u.steps, 0), defs.length) ? 0 : 5);
        score += this.retreat_score(side, defs, h);
        opts.push([score, h]);
      }
      if (!opts.length) { extra += n - i; this.inc('无路可退'); break; }
      opts.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)); const h = opts[0][1];
      if (ez.has(h)) { for (const u of defs) this.lose(u, u.q === '丙' ? 2 : 1, true, '退入敌控区'); this.inc('退入敌控区'); }
      defs = defs.filter(u => u.steps > 0);
      for (const u of defs) this.move(u, h, 'retreat');
      cur = h;
      if (!defs.length) return;
    }
    if (extra) { for (const u of defs) this.lose(u, extra, true, '无路可退'); this.say('无路可退，再损失' + extra + '步', side); }
    const live = defs.filter(u => u.steps > 0);
    if (live.length && !this.stack_ok(cur)) this.inc('撤退后超堆叠');
  }

  /* ---------------- 事件与胜负 ---------------- */
  check_events() {
    for (const [nm, h] of EVENTS) if (!(nm in this.st.events) && this.control(h) === 'J') { this.st.events[nm] = this.st.turn; this.say(`日军占领${nm}`, 'J'); }
  }
  end_turn_checks() {
    this.index();
    for (const [nm, hexes] of BLOCKS) if (!(nm in this.st.breach) && hexes.every(h => this.control(h) === 'J')) { this.st.breach[nm] = this.st.turn; this.say(`${nm}阻塞线被突破，第${this.st.turn + 2}回合起上游江段打通`, 'J'); }
    if (!this.st.wuhanTurn && WUHAN.every(h => this.control(h) === 'J')) this.st.wuhanTurn = this.st.turn;
    const sc = SCN(this.st);
    if (this.st.jDead >= (sc ? sc.jdeadSudden : CAL.jdeadSudden)) return 'C大胜（突然胜利）';
    if (sc) return null;
    if (this.st.wuhanTurn && this.st.wuhanTurn <= CAL.wuhanSudden) return 'J大胜（突然胜利）';
    return null;
  }
  vpParts() {
    this.index(); const st = this.st;
    const sc = SCN(st);
    const loc = Object.entries(sc ? sc.vp : VP).reduce((s, [h, v]) => s + (this.control(h) === 'J' ? v : 0), 0);
    const rc = CAL.resCost, res = rc.r116 * st.res.r116 + rc.r18 * st.res.r18 + rc.r15 * st.res.r15;
    const w = st.wuhanTurn && !sc ? (CAL.wuhanPts[st.wuhanTurn] ?? 0) : 0;
    const closs = Math.floor(st.lossC / CAL.cdiv), jloss = -Math.round(CAL.jloss * st.lossJ);
    return {loc, closs, jloss, res: -res, wuhan: w, total: loc + closs + jloss - res + w};
  }
  vp() { return this.vpParts().total; }
  static band(v, st) { const sc = SCN(st), b = sc ? sc.bands : CAL.bands; return v >= b[0] ? 'J大胜' : v >= b[1] ? 'J小胜' : v >= b[2] ? '平局' : v >= b[3] ? 'C小胜' : 'C大胜'; }

  /* ---------------- 回合内的自动步骤 ---------------- */
  disease(m) {
    for (const army of ['11军', '2军']) {
      const us = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === army && isHex(u.loc));
      if (!us.length) continue;
      let n = DISEASE[army][m][Math.floor(rnd(this.st) * 6)]; if (CAL.disease !== 1) n = Math.round(n * CAL.disease);
      this.inc('日方疾病临时损失', n); if (n) this.say(`日方${army}疾病，临时损失${n}步`, 'J');
      const order = us.filter(u => u.q === '乙').concat(us.filter(u => u.q === '甲'));
      for (const u of order) { if (n <= 0) break; if (eff(u) > 1) { this.lose(u, 1, false); n -= 1; } }
      let k = 0;
      while (n > 0 && k < 20) {
        let u = us[0]; for (const x of us) if (eff(x) > eff(u)) u = x; k += 1;
        if (eff(u) > 1) { this.lose(u, 1, false); n -= 1; } else break;
      }
    }
    if (Math.floor(rnd(this.st) * 6) + 1 === 6) {
      const us = this.st.units.filter(u => u.side === 'C' && ground(u) && isHex(u.loc) && !(u.loc in TOWNS) && eff(u) > 1);
      if (us.length) { const u = us[Math.floor(rnd(this.st) * us.length)]; this.lose(u, 1, false); this.inc('中方疾病'); this.say(`${u.name}疾病，临时损失1步`, 'C'); }
    }
  }
  reinforce() {
    const t = this.st.turn;
    for (const u of this.st.units) {
      if (u.loc !== 'REIN' || u.turn !== t) continue;
      if (u.side === 'J') {
        if (rootId(u) === 'J116') u.loc = '3721';
        else if (u.kind !== 'unit') u.loc = u.entry;
        else u.loc = u.army.includes('2军') ? 'C' : 'D';
        this.say(`${u.name}到达${{C: 'C框（合肥以东）', D: 'D框（长江下游）', '3721': '安庆'}[u.loc] || u.loc}`, 'J');
      } else {
        if (u.id === 'C56') u.loc = '0628';
        else {
          this.index(); let put = false;
          for (const h of SOUTH_ENTRY) if (land(h) && !this.occ(h, 'J').length && this.stack_ok(h, u.steps, 1)) { u.loc = h; put = true; break; }
          if (!put) u.loc = SOUTH_ENTRY[0];
        }
        u.active = true; this.say(`${u.name}入场（${u.loc}）`, 'C');
      }
    }
    this.index();
  }
  recover() {
    this.index(); const ez = {J: this.zoc('C'), C: this.zoc('J')};
    for (const u of this.st.units) {
      if (!ground(u) || !u.temp || u.loc.length !== 4) continue;
      if (u.oos || ez[u.side].has(u.loc) || u.moved || u.fought || u.reacted) continue;
      const k = (u.loc in TOWNS && u.loc in ROAD) ? 2 : 1;
      u.temp = Math.max(0, u.temp - k); this.inc('恢复临时步', k);
    }
  }
  replace() {
    this.index(); let pts = 2;
    const reb = this.st.units.filter(u => u.side === 'C' && u.loc === 'REBUILD' && u.used !== 'new');
    for (const u of reb) {
      if (pts < 2) break;
      const wh = WUHAN.filter(h => this.control(h) === 'C' && this.stack_ok(h, 1, 1));
      if (!wh.length) break;
      u.steps = 1; u.temp = 0; u.loc = wh[0]; u.q = {'甲': '乙', '乙': '丙', '丙': '丙'}[u.q];
      [u.a, u.d, u.m] = VALUES['中' + u.q]; pts -= 2; this.inc('中方重建'); this.say(`${u.name}在${TOWNS[wh[0]]}重建（${u.q}级1步）`, 'C');
      this.index();
    }
    const cand = this.st.units.filter(u => u.side === 'C' && ground(u) && isHex(u.loc) && u.steps < u.max && !u.oos &&
      (u.loc in TOWNS || nbrs(u.loc).some(n => n in TOWNS)));
    cand.sort((a, b) => (a.steps - a.max) - (b.steps - b.max) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const u of cand) {
      if (pts <= 0) break;
      if (!this.stack_ok(u.loc, 1, 0)) continue;
      u.steps += 1; u.repl += 1; pts -= 1; this.inc('中方补充');
      if (u.q === '甲' && u.repl >= u.max) { u.q = '乙'; [u.a, u.d, u.m] = VALUES['中乙']; this.inc('甲级降乙'); }
    }
    this.inc('中方补充浪费', pts);
    if (this.st.turn % 2 === 0) {
      const ezc = this.zoc('C');
      for (const army of ['11军', '2军']) {
        const us = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === army && u.loc.length === 4 && u.steps < u.max && !u.oos && !ezc.has(u.loc));
        if (us.length) { let u = us[0]; for (const x of us) if (x.steps - x.max < u.steps - u.max) u = x; u.steps += 1; this.inc('日方补充'); }
        else if (this.st.units.some(x => x.side === 'J' && x.army === army && x.loc.length === 4)) this.inc('日方补充浪费');
      }
    }
  }

  /* ---------------- 阶段机 ---------------- */
  beginTurn(t) {
    const st = this.st; st.turn = t; st.seq = ['start', 'J-res', 'C-act', 'air']; st.pi = 0; st.entered = false;
  }
  get ph() { return this.st.seq[this.st.pi]; }
  owner() { // 现在该谁操作：'J' / 'C' / null（自动）
    if (this.st.result) return null;
    if (this.st.pending) return this.st.pending.side;
    return phaseOwner(this.ph);
  }
  waitingHuman() { const o = this.owner(); return o && this.st.ctrl[o] !== 'ai' ? o : null; }
  armyOf(ph) { return ph.split('|')[1]; }
  enter(ph) {
    const st = this.st, k = phaseKind(ph); this.index(); st.moves = [];
    if (k === 'start') {
      const m = MONTH[st.turn - 1];
      for (const u of st.units) { u.moved = u.fought = u.reacted = u.landed = false; u.used = false; }
      st.rain = 1 + Math.floor(rnd(st) * 6) <= RAIN_MAX[m];
      if (st.rain) this.inc('雨天回合');
      this.say(`第${st.turn}回合（${DATES[st.turn - 1]}）开始，${st.rain ? '雨天' : '晴天'}`);
      this.update_supply(); this.disease(m); this.reinforce();
      st.blk = 0;
    } else if (k === 'J-res') {
      st.phase = 'J-res';
    } else if (k === 'C-act') {
      st.phase = 'C-act'; st.orders = st.turn <= 4 ? 2 : 3;
    } else if (k === 'air') {
      let jair = st.turn <= 8 ? 3 : 4, cair = st.turn <= 8 ? 1 : (st.turn % 2 ? 1 : 0);
      if (st.rain) { jair = Math.floor(jair / 2); cair = Math.floor(cair / 2); }
      st.air = {J: jair, C: cair};
      const blk = Math.min(st.ctrl.J === 'ai' ? st.opts.jair_blockade : st.blk, st.air.J); st.air.J -= blk; st.rail_cap = Math.max(0, 6 - 2 * blk);
      st.river_cap = 8;
      const armies = ['11军'];
      if (st.units.some(u => u.side === 'J' && u.army === '2军' && ground(u) && (u.loc === 'C' || isHex(u.loc)))) armies.push('2军');
      const rest = [];
      for (const a of armies) rest.push('J-move|' + a, 'C-react|' + a, 'J-combat|' + a);
      rest.push('C-move', 'C-combat', 'end');
      st.seq = st.seq.slice(0, st.pi + 1).concat(rest);
    } else if (k === 'J-move') {
      st.phase = 'J-' + this.armyOf(ph); st.fleets_free = 2;
    } else if (k === 'C-react') {
      st.phase = 'C-react'; st.reactN = 0;
    } else if (k === 'J-combat') {
      st.phase = 'J-' + this.armyOf(ph) + '-combat';
    } else if (k === 'C-move') {
      st.phase = 'C';
    } else if (k === 'C-combat') {
      st.phase = 'C';
    } else if (k === 'end') {
      st.phase = 'end';
      this.recover(); this.replace();
      const u146 = this.unit('C146');
      if (st.turn === 3 && u146 && isHex(u146.loc)) { u146.loc = 'WITHDRAWN'; this.index(); this.say('第146/147师撤出战场', 'C'); }
      const r = this.end_turn_checks();
      if (r || st.turn >= (SCN(st) ? SCN(st).last : 21)) {
        const v = this.vp();
        st.result = {vp: v, band: r || Game.band(v, st), sudden: !!r, turn: st.turn};
        this.say(`对局结束：${bandText(st.result.band)}（胜利点${v}）`);
      }
    }
  }
  next() {
    const st = this.st;
    if (st.result) return;
    st.pi += 1; st.entered = false;
    if (st.pi >= st.seq.length) this.beginTurn(st.turn + 1);
  }
  /* 推进一小步。返回 'progress'（做了点事）、'wait'（等人操作）、'over' */
  step() {
    const st = this.st;
    if (st.result) return 'over';
    if (st.pending) {
      const s = st.pending.side;
      if (st.ctrl[s] !== 'ai') return 'wait';
      const ai = this.ai[s], p = st.pending;
      if (p.kind === 'loss') { this.st.pending = null; this.alloc(p.ids.map(i => this.unit(i)), p.n, p.why); p.ctx.lossQ.shift(); this.lossStep(p.ctx); }
      else if (p.kind === 'hold') this.resolveHold(ai ? ai.hold(this, p.ctx.defs.map(i => this.unit(i)), p.ctx.target, p.ctx.rr) : false);
      else this.resolveAdvance(ai ? ai.advance(this, p.can.map(i => this.unit(i)), p.ctx.target).map(u => u.id) : []);
      return 'progress';
    }
    const ph = this.ph;
    if (!st.entered) { st.entered = true; this.enter(ph); if (st.result) return 'over'; if (!phaseOwner(ph)) { this.next(); } return 'progress'; }
    const o = phaseOwner(ph);
    if (!o) { this.next(); return 'progress'; }
    if (st.ctrl[o] !== 'ai') return 'wait';
    const ai = this.ai[o]; const k = phaseKind(ph); this.index();
    if (k === 'J-res') ai.reserves(this);
    else if (k === 'C-act') ai.activate(this, st.orders);
    else if (k === 'J-move') ai.move(this, this.armyOf(ph));
    else if (k === 'C-react') ai.react(this);
    else if (k === 'C-move') ai.move(this);
    else if (k === 'J-combat') { if (ai.combatStep(this, this.armyOf(ph))) return 'progress'; }
    else if (k === 'C-combat') { if (ai.combatStep(this)) return 'progress'; }
    this.index(); this.next(); return 'progress';
  }
  run(limit = 100000) { let r; while (limit-- > 0 && (r = this.step()) === 'progress'); return r; }

  /* ================= 玩家操作 ================= */
  /* 每个操作先查合法性；不合法返回中文原因字符串，合法就执行并返回 null。 */
  canAct(side) { return this.owner() === side && !this.st.result; }
  moveOptions(u) {
    // 返回 {hex: {cost, how}}；how: move / rail / river / enter
    const st = this.st, ph = this.ph, k = phaseKind(ph), out = {};
    this.index();
    if (st.pending || !u || !ground(u)) return out;
    if (u.side === 'J' && k === 'J-move' && u.army === this.armyOf(ph) && !u.moved) {
      if (u.loc === 'C') { for (const h of C_ENTRY) if (this.stack_ok(h, u.steps, 1) && !this.occ(h, 'C').length) out[h] = {cost: 0, how: 'enter'}; return out; }
      if (u.loc === 'D') { this.riverDests(u).forEach(h => out[h] = {cost: 0, how: 'river'}); return out; }
      if (!onMap(u)) return out;
      const garrison = rootId(u) === 'J116' && !st.res.r116;
      const rm = this.reach(u);
      for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1) && (!garrison || dist(h, '3721') <= 1)) out[h] = {cost: c, how: 'move'};
      if (!garrison && this.bankOpen(u.loc)) this.riverDests(u).forEach(h => { if (!out[h] && h !== u.loc) out[h] = {cost: 0, how: 'river'}; });
      return out;
    }
    if (u.side === 'C' && onMap(u) && u.active && !u.moved && !u.reacted) {
      if (k === 'C-react') {
        if (st.reactN >= 2 || u.loc === undefined) return out;
        const ez = this.zoc('J'); if (ez.has(u.loc) || eff(u) < 1) return out;
        if (!this.supply('C').has(u.loc)) return out;
        const rm = this.reach(u, 3, true, ez);
        for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1)) out[h] = {cost: c, how: 'react'};
        return out;
      }
      if (k === 'C-move') {
        const ez = this.zoc('J'); const rm = this.reach(u, null, false, ez);
        for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1)) out[h] = {cost: c, how: 'move'};
        if (st.rail_cap >= u.steps && railOf(u.loc).size) for (const h of this.railReach(u, ez)) if (!out[h] && this.stack_ok(h, u.steps, 1)) out[h] = {cost: 0, how: 'rail'};
        return out;
      }
    }
    return out;
  }
  riverDests(u) {
    const st = this.st; if (st.river_cap < u.steps) return [];
    const opened = this.segs_open(), out = [];
    for (const [h, segs] of Object.entries(BANK)) {
      if (![...segs].some(s => opened.has(s)) || this.occ(h, 'C').length || !this.stack_ok(h, u.steps, 1)) continue;
      if (this.control(h) !== 'J' && st.fleets <= 0) continue;
      out.push(h);
    }
    return out;
  }
  railReach(u, ez) {
    const seen = new Set([u.loc]), stck = [u.loc];
    while (stck.length) { const x = stck.pop(); for (const y of railOf(x)) { if (seen.has(y) || this.occ(y, 'J').length || ez.has(y)) continue; seen.add(y); stck.push(y); } }
    seen.delete(u.loc); return [...seen];
  }
  /* 江上运输（ai.py 的 river 去掉选点部分） */
  riverMove(u, h) {
    const st = this.st, landed = this.control(h) !== 'J', frm = u.loc;
    u.loc = h; this.index(); u.moved = true; u.landed = landed;
    if (isHex(frm)) st.moves.push([frm, h, 'J', 'river']);
    st.ctl[h] = 'J'; st.river_cap -= u.steps; this.inc('江上运输步', u.steps);
    if (landed) this.inc('登陆');
    for (const s of st.units) if (s.side === 'J' && !ground(s) && ((s.loc === 'D' && s.follow === null) || (s.follow === u.id && s.loc === frm))) { s.loc = h; s.follow = u.id; }
    this.auto_activate(); this.check_events();
    this.say(`${u.name}江上运输到${TOWNS[h] || h}${landed ? '（登陆）' : ''}`, 'J');
  }
  doMove(side, id, h) {
    if (!this.canAct(side)) return '现在不是你操作的时候';
    const u = this.unit(id); if (!u || u.side !== side) return '不是你的部队';
    const o = this.moveOptions(u)[h]; if (!o) return '这一格去不了';
    if (o.how === 'enter') { u.loc = h; this.index(); this.st.ctl[h] = 'J'; this.say(`${u.name}从C框进入${h}`, 'J'); return null; }
    if (o.how === 'river') { this.riverMove(u, h); return null; }
    if (o.how === 'rail') { this.move(u, h, 'rail'); this.st.rail_cap -= u.steps; this.inc('铁路运输步', u.steps); this.say(`${u.name}铁路运输到${TOWNS[h] || h}`, 'C'); return null; }
    if (o.how === 'react') { this.move(u, h, 'react'); u.reacted = true; this.st.reactN += 1; this.inc('反应'); this.say(`${u.name}反应移动到${h}`, 'C'); return null; }
    this.move(u, h); return null;
  }

  /* ---------------- 拆分与合并（第5步部队设计） ----------------
     自己的移动阶段、部队还没动过也没打过时可以拆：
     日方师团（满编4步）拆成两个旅团，各一半步数；或任一师团（至少2步）抽出1步联队支队。
     中方的军（至少2步）抽出1个师（1步）。
     同一格里拆出来的部队可以随时（自己的移动阶段）并回原部队。拆分不改变总兵力，1步的支队和师没有控制区。 */
  canReorg(side, u) {
    if (!u || u.side !== side || !ground(u) || !onMap(u) || this.st.pending || !this.canAct(side)) return false;
    const k = phaseKind(this.ph);
    if (side === 'J') return k === 'J-move' && u.army === this.armyOf(this.ph);
    return k === 'C-move' && u.active && !u.reacted;
  }
  splitOptions(u) {
    if (!this.canReorg(u && u.side, u) || u.moved || u.fought || u.par) return [];
    if (this.st.units.some(x => x.par === u.id && x.loc !== 'DEAD')) return [];
    if (rootId(u) === 'J116' && !this.st.res.r116) return [];
    if (CAL.brigades && u.side === 'J') return [];
    if (u.id === 'C146') return [];
    if (!this.stack_ok(u.loc, 0, 1)) return [];
    const o = [];
    if (u.side === 'J' && (u.size === 'XX')) {
      if (u.max >= 4 && u.steps >= 2) o.push(['bde', '拆成两个旅团']);
      if (u.steps >= 2) o.push(['rgt', '抽出联队支队（1步）']);
    }
    if (u.side === 'C' && u.size === 'XXX' && u.steps >= 2) o.push(['div', '抽出1个师（1步）']);
    return o;
  }
  doSplit(side, id, key) {
    const u = this.unit(id);
    if (!this.splitOptions(u).some(x => x[0] === key)) return '现在不能拆这个部队';
    const c = JSON.parse(JSON.stringify(u));
    c.par = u.id; c.repl = 0; delete c.name0; delete c.size0; delete c.max0;
    u.name0 = u.name; u.size0 = u.size; u.max0 = u.max;
    const t = u.temp;
    if (key === 'bde') {
      c.id = u.id + '-b'; c.steps = Math.floor(u.steps / 2); c.max = Math.floor(u.max / 2); c.size = 'X'; c.name = u.name + '·二旅';
      u.steps -= c.steps; u.max -= c.max; u.size = 'X'; u.name = u.name0 + '·一旅';
    } else {
      c.id = u.id + (key === 'rgt' ? '-r' : '-d'); c.steps = 1; c.max = 1;
      c.size = key === 'rgt' ? 'III' : 'XX'; c.name = u.name + (key === 'rgt' ? '·支队' : '·分师');
      u.steps -= 1; u.max -= 1;
    }
    u.temp = Math.min(t, Math.max(0, u.steps - 1)); c.temp = Math.min(t - u.temp, Math.max(0, c.steps - 1));
    this.st.units.push(c); this.byId[c.id] = c; this.index();
    this.inc('拆分'); this.say(`${u.name0}${key === 'bde' ? '拆成两个旅团' : key === 'rgt' ? '抽出联队支队' : '抽出1个师'}`, side);
    return null;
  }
  mergeOptions(u) {
    if (!this.canReorg(u && u.side, u)) return [];
    if (CAL.brigades && u.side === 'J') return [];
    const root = u.par || u.id;
    return this.st.units.filter(x => x !== u && x.loc === u.loc && ground(x) && (x.id === root || x.par === root) && (x.par || u.par)).map(x => x.id);
  }
  doMerge(side, id, oid) {
    const a = this.unit(id), b = this.unit(oid);
    if (!this.mergeOptions(a).includes(oid)) return '只能和同一格里从同一部队拆出来的部队合并';
    const p = a.par ? (b.par ? null : b) : a, c = p === a ? b : a;
    if (!p) return '先并回原部队';
    p.steps += c.steps; p.max += c.max; p.temp += c.temp; p.repl = (p.repl || 0) + (c.repl || 0);
    for (const f of ['moved', 'fought', 'reacted']) p[f] = !!(p[f] || c[f]);
    p.oos = !!(p.oos || c.oos); p.oos_turns = Math.max(p.oos_turns || 0, c.oos_turns || 0);
    if (!this.st.units.some(x => x !== c && x.par === p.id && x.loc !== 'DEAD')) {
      p.name = p.name0; p.size = p.size0; p.max = Math.max(p.max, 0); delete p.name0; delete p.size0; delete p.max0;
    }
    for (const s of this.st.units) if (s.follow === c.id) s.follow = p.id;
    this.st.units.splice(this.st.units.indexOf(c), 1); delete this.byId[c.id]; this.index();
    this.inc('合并'); this.say(`${c.name}并回${p.name}`, side);
    return null;
  }
  supportOptions(sid) { // 支援标记可以去跟随的部队
    const s = this.unit(sid), ph = this.ph; if (!s || ground(s) || s.used || phaseKind(ph) !== 'J-move' || s.army !== this.armyOf(ph) || this.st.pending) return [];
    const mine = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === s.army && onMap(u));
    if (s.loc === 'C') return mine.filter(u => dist(u.loc, '3906') <= 3).map(u => u.id);
    if (!onMap(s)) return [];
    return mine.filter(u => dist(u.loc, s.loc) <= 3).map(u => u.id);
  }
  doAttach(side, sid, uid) {
    if (!this.canAct(side) || side !== 'J') return '现在不能动支援标记';
    if (!this.supportOptions(sid).includes(uid)) return '支援标记只能跟随3格以内的本军部队';
    const s = this.unit(sid), u = this.unit(uid); s.loc = u.loc; s.follow = u.id; s.moved = true;
    this.say(`${s.name}跟随${u.name}`, 'J'); return null;
  }
  activateCost(u) { return (u.group === 3 || u.group === 9) ? 2 : 1; }
  doActivate(side, id) {
    if (!this.canAct(side) || side !== 'C' || phaseKind(this.ph) !== 'C-act') return '现在不是用调令的时候';
    const u = this.unit(id); if (!u || u.side !== 'C' || u.active || !onMap(u)) return '这个部队不用激活';
    const c = this.activateCost(u); if (c > this.st.orders) return '调令不够（这个军要' + c + '张）';
    u.active = true; this.st.orders -= c; this.inc('调令使用', c); this.say(`调令激活${u.name}`, 'C'); return null;
  }
  reserveOptions() {
    const t = this.st.turn, r = this.st.res, o = [];
    if (!r.r116 && this.st.units.some(x => rootId(x) === 'J116' && x.loc !== 'REIN' && x.loc !== 'DEAD')) o.push(['r116', '解除第116师团守备', CAL.resCost.r116]);
    if (!r.r18 && t >= 9 && t <= 14 && this.unit('J18')) o.push(['r18', '调用第18师团', CAL.resCost.r18]);
    if (!r.r15 && t >= 9 && this.unit('J15')) o.push(['r15', '调用第15师团', CAL.resCost.r15]);
    return o;
  }
  doRelease(side, key) {
    if (!this.canAct(side) || side !== 'J' || phaseKind(this.ph) !== 'J-res') return '现在不能调预备';
    if (!this.reserveOptions().some(x => x[0] === key)) return '现在不能调这支部队';
    this.st.res[key] = true;
    if (key === 'r18' || key === 'r15') { const rid = key === 'r18' ? 'J18' : 'J15'; for (const x of this.st.units) if (rootId(x) === rid) x.loc = 'D'; this.inc('调用' + (this.unit(rid).name0 || this.unit(rid).name)); }
    const rc = CAL.resCost; this.say({r116: `解除第116师团守备（−${rc.r116}分）`, r18: `调用第18师团到D框（−${rc.r18}分）`, r15: `调用第15师团到D框（−${rc.r15}分）`}[key], 'J');
    return null;
  }
  doBlockade(side, n) {
    if (!this.canAct(side) || side !== 'J' || phaseKind(this.ph) !== 'J-res') return '现在不能定封锁';
    this.st.blk = Math.max(0, Math.min(2, n | 0)); return null;
  }
  attackers(side, target) {
    const st = this.st, k = phaseKind(this.ph); this.index();
    if (st.pending) return [];
    if (!this.occ(target, other(side)).length) return [];
    return st.units.filter(u => u.side === side && ground(u) && onMap(u) && !u.fought && dist(u.loc, target) === 1 && !yz(u.loc, target) &&
      (side === 'J' ? (k === 'J-combat' && u.army === this.armyOf(this.ph)) : (k === 'C-combat' && u.active && !u.reacted)));
  }
  supportAvail(side, atk, h) {
    // 能用的支援：{air: 最多几点, art:[ids], tnk:[ids], eng:[ids], nav: bool}
    const st = this.st, mtn = TERR[h] === 'm', out = {air: Math.min(st.air[side], mtn ? 1 : (CAL.airAtk || 2)), art: [], tnk: [], eng: [], nav: false};
    if (side !== 'J') return out;
    const locs = new Set(atk.map(u => u.loc));
    const mk = st.units.filter(s => s.side === 'J' && !ground(s) && locs.has(s.loc) && !s.used);
    out.art = mk.filter(s => s.kind === 'ART' && !(TERR[s.loc] === 'm' && !roadOf(s.loc).size)).slice(0, 2).map(s => s.id);
    out.tnk = mk.filter(s => s.kind === 'TNK' && !CITY.has(h) && ((TERR[h] === 'p' && TERR[s.loc] === 'p') || roadOf(s.loc).has(h))).slice(0, 1).map(s => s.id);
    out.eng = mk.filter(s => s.kind === 'ENG').slice(0, 1).map(s => s.id);
    out.nav = this.bankOpen(h) && st.fleets_free > 0;
    return out;
  }
  buildSup(side, atk, h, choice) {
    const av = this.supportAvail(side, atk, h), sup = {}, used = [];
    const air = Math.max(0, Math.min(av.air, choice.air | 0)); if (air) sup.air_a = air;
    const art = av.art.filter(i => (choice.art || []).includes(i)); if (art.length) { sup.art = art.length; used.push(...art); }
    const tnk = av.tnk.filter(i => (choice.tnk || []).includes(i)); if (tnk.length) { sup.tnk = 1; used.push(...tnk); }
    const eng = av.eng.filter(i => (choice.eng || []).includes(i)); if (eng.length) { sup.eng = 1; used.push(...eng); }
    if (av.nav && choice.nav) sup.nav_a = 1;
    return {sup, used};
  }
  preview(side, target, ids, choice = {}) {
    const all = this.attackers(side, target), atk = all.filter(u => ids.includes(u.id));
    if (!atk.length) return null;
    const {sup} = this.buildSup(side, atk, target, choice);
    return Object.assign(this.odds(atk, target, sup), {sup});
  }
  doAttack(side, target, ids, choice = {}) {
    if (!this.canAct(side)) return '现在不是你进攻的时候';
    const all = this.attackers(side, target), atk = all.filter(u => ids.includes(u.id));
    if (!atk.length) return '先选进攻的部队';
    const {sup, used} = this.buildSup(side, atk, target, choice);
    const o = this.odds(atk, target, sup); if (o.fin < 0) return '比例低于1:2，不能进攻';
    this.st.air[side] -= sup.air_a || 0; if (sup.nav_a) this.st.fleets_free -= 1;
    used.forEach(i => this.unit(i).used = true);
    sup.air_d = this.defAir(other(side), target); sup.nav_d = 0;
    this.attack(atk, target, sup); return null;
  }
  doLoss(side, id) { const p = this.st.pending; if (!p || p.kind !== 'loss' || p.side !== side) return '没有要扣的步数'; if (!p.ids.includes(id)) return '只能从参战的这几个算子里扣'; this.resolveLoss(id); return null; }
  doHold(side, yes) { if (!this.st.pending || this.st.pending.kind !== 'hold' || this.st.pending.side !== side) return '没有要决定的坚守'; this.resolveHold(!!yes); return null; }
  doAdvance(side, ids) { if (!this.st.pending || this.st.pending.kind !== 'advance' || this.st.pending.side !== side) return '没有要决定的推进'; this.resolveAdvance(ids); return null; }
  doEnd(side) {
    if (!this.canAct(side) || this.st.pending) return '现在不能结束这个阶段';
    const k = phaseKind(this.ph);
    if (k === 'C-act' && this.st.orders) this.inc('调令浪费', this.st.orders);
    this.next(); return null;
  }
}

class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  less(i, j) { const x = this.a[i], y = this.a[j]; return x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]); }
  push(c, h) { const a = this.a; a.push([c, h]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (!this.less(i, p)) break; [a[i], a[p]] = [a[p], a[i]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && this.less(l, m)) m = l; if (r < a.length && this.less(r, m)) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } }
    return top;
  }
}

function resText(r) { return r.replace(/A(\d)/, '攻损$1 ').replace(/D(\d)/, '守损$1 ').replace(/R(\d)/, '退$1').trim(); }
function bandText(b) { return b.replace('J', '日方').replace('C', '中方'); }

const WH = {init, Game, get CAL() { return CAL; }, get SCENS() { return SCENS; }, SCN, rootId, nbrs, dist, land, yz, river, land_dist, bank_side, road_dist, isHex, eff, ground, onMap, other, phaseKind, phaseOwner,
  get TERR() { return TERR; }, get ROAD() { return ROAD; }, get RAIL() { return RAIL; }, get BANK() { return BANK; }, get TOWNS() { return TOWNS; },
  roadOf, railOf, VP, VPNAME, WUHAN, FORT, CITY, BLOCKS, MONTH, DATES, CRT, COLS, PHASE_NAME, C_ENTRY, resText, bandText};
if (typeof module !== 'undefined' && module.exports) module.exports = WH; else root.WH = WH;
})(typeof window !== 'undefined' ? window : globalThis);
