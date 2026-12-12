/* 武汉会战1938 规则引擎（网页版）。
   逐条对照 prototype/sim/engine.py 移植；规则读法（RULING）与 Python 版相同。
   全部对局状态放在一个可序列化的对象 st 里，联机时整份同步。
   在浏览器里是 window.WH，在 Node 里是 module.exports。 */
(function (root) {
'use strict';

const NC = 40, NR = 42;
let TERR, ROAD, RAIL, RIVER, YANGTZE, BANK, TOWNS, UNITS0, VALUES, NORTH;
let SCENS = {}, C2U = {};   // 短剧本：rules.json 的 scen
let P2R = null, DEP = null, _DZ = {};   // 整改第二期（opts.p2）：rules.json 的 p2——新计分、史实复核、开局部署的防区
let P5R = null;
let P6R = null;   // 人海有代价（opts.p6，12-13，试验中、默认不开）：rules.json 的 p6——国军损失更值分、突然胜利要歼灭更多师团；只有 opts.p6:true 才开   // 自战复盘修正（opts.p5，12-12）：rules.json 的 p5——修补充/预览/江段/登陆等 bug，计分鼓励日军进攻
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
/* ---------- 增强规则（经典版增强第1步）：统一火力表、炮兵算子、舰炮；第2步的轰炸也查这张表 ----------
   火力相加找栏，要塞/城市、山地各左移1栏；行是骰子1–6。- 无效，D 打乱（防御减半、不能移动），L 减1步并打乱。 */
const FIRE_MIN = [1, 3, 5, 8, 12, 17], FIRE_COLS = ['1–2', '3–4', '5–7', '8–11', '12–16', '17+'];
const FIRE_T = ['-----D', '----DD', '---DDL', '--DDLL', '-DDLLL', 'DDLLLL'];
const FIRE_RES = {'-': '无效', D: '打乱', L: '减1步并打乱'};
const NAVF = 4, AIRF = 4;   // 一支舰队的舰炮火力；一架（一个航空点）飞机的轰炸/近距支援火力
// 炮兵算子：日方重炮（原支援标记）火力5射程3、野炮×6 火力3射程2（随师团入场）；中方炮兵团×3 火力2射程2
const GUNS = [['SFA1', 'J6'], ['SFA2', 'J106'], ['SFA3', 'J9'], ['SFA4', 'J27'], ['SFA5', 'J10'], ['SFA6', 'J13']];
const CGUNS = [['CART1', 4, '炮兵第1团'], ['CART2', 6, '炮兵第2团'], ['CART3', 9, '炮兵第3团']];
/* ---------- 增强版重做（12-11）：支援算子统一机制 st.opts.sup ----------
   炮兵、航空、舰艇、战车、工兵、要塞炮都是地图上的圆形算子：不占堆叠、没有步数、不能单独进攻或占领。
   一条规则：在支援范围内，翻面把支援力加进一场战斗（攻守都行），加上去的总数不超过己方地面部队自身战斗力；每回合每个算子用一次。
   范围：炮＝和目标格相邻；同＝和参战部队同格；空＝离所在机场 rng 格内；舰＝本江段沿岸格；固＝本要塞（只封住日舰，不加数值）。 */
const SUP_RNG = {ART: '炮', TNK: '同', ENG: '同', AIR: '空', NAV: '舰', FG: '固'};
const JFIELDS = ['3721', '3906', '2530', '3107', '0402', '2441', '0619'];   // 日方机场：安庆、合肥，占领后的九江、六安、信阳、南昌、汉口
const CFIELDS = ['0619', '2441'];   // 中方机场：汉口、南昌
const FGUNS = [['FG1', '3226', '马当', ['3226']], ['FG2', '2829', '湖口', ['2829']], ['FG3', '1927', '田家镇', ['1927', '1928']], ['FG4', '1322', '黄鄂', ['1322']]];
/* ---------- 经典版增强第3步：中方调令 + 将领 ----------
   调令在一个回合里都能用（调令阶段到中方战斗阶段）：激活、破坏、预备队、反击令；跨长江铁路调动也花1张（陈诚·战区分属）。
   将领：地图上的司令部算子（指挥半径3格，跟着一支部队走）+ 场外战区长官。每人每回合限用1次技能。 */
const HQ_R = 3, DEMO_MAX = 6, DEMO_TURN = 2;
const LEADERS = [
  {id: 'okamura', side: 'J', name: '冈村宁次', post: '第11军司令官', unit: '第11军', army: '11军', role: 'map', arrive: 4, at: '2530', skill: '寻隙穿插',
    text: '本回合派了航空侦察时：一支在指挥中的第11军部队可以穿过侦察区里没有中方部队的格子，无视中方控制区。'},
  {id: 'hatashige', side: 'J', name: '波田重一', post: '波田支队支队长', unit: '波田支队', army: '11军', role: 'map', arrive: 1, follow: 'JHATA', at: '3721', skill: '溯江登陆',
    text: '波田支队登陆当回合进攻：不受登陆左移，另加一次舰炮火力（不占舰队）。'},
  {id: 'higashikuni', side: 'J', name: '东久迩宫稔彦王', short: '东久迩宫', post: '第2军司令官', unit: '第2军', army: '2军', role: 'map', arrive: 1, at: '3906', skill: '工兵抢修',
    text: '第2军移动或战斗阶段：立即修复指挥半径内一处被破坏的道路。'},
  {id: 'hatashun', side: 'J', name: '畑俊六', post: '华中派遣军司令官', unit: '华中派遣军', role: 'off', arrive: 1, skill: '调用预备师团',
    text: '不加新技能：调用预备师团（扣胜利点）就是他的决定。'},
  {id: 'xueyue', side: 'C', name: '薛岳', post: '第1兵团总司令', unit: '第1兵团（南浔线）', role: 'map', arrive: 0, at: '2334', group: 6, skill: '合围',
    text: '指挥半径内有断补给的日军（孤军）时：花1张调令激活半径内全部中方部队，本回合进攻这些孤军一律算包围。'},
  {id: 'zhangfakui', side: 'C', name: '张发奎', post: '第2兵团总司令', unit: '第2兵团（长江南岸）', role: 'map', arrive: 0, at: '2530', group: 4, skill: '反登陆',
    text: '日军在指挥半径内登陆后：中方反应阶段，相邻的中方部队可以先反击登陆部队一次；打出守方损失，登陆部队本回合不能进攻。'},
  {id: 'sunlianzhong', side: 'C', name: '孙连仲', post: '第3兵团总司令', unit: '第3兵团（大别山北麓）', role: 'map', arrive: 0, at: '1907', group: 10, skill: '拼死阻击',
    text: '指挥半径内的丘陵、山地格被攻要撤退时：改为只多损1步不撤退（丙级也行）。'},
  {id: 'lipinxian', side: 'C', name: '李品仙', post: '第4兵团总司令', unit: '第4兵团（大别山南麓）', role: 'map', arrive: 0, at: '2821', group: 2, skill: '攻势区',
    text: '调令阶段指定半径内一支部队为攻势部队：日军移动后，它和同格部队可以立即攻击相邻日军；打出守方损失或撤退，那支日军下回合断补给。'},
  {id: 'lizongren', side: 'C', name: '李宗仁', post: '第五战区司令长官', unit: '第五战区（江北）', role: 'off', arrive: 0, skill: '判断敌情',
    text: '第1回合调令阶段：江北最多2支部队免费激活并立即重新部署（按移动力，不进日军控制区）。'},
  {id: 'baichongxi', side: 'C', name: '白崇禧', post: '副参谋总长，代理第五战区', unit: '第五战区（江北，代理）', role: 'off', arrive: 6, until: 14, skill: '调集重兵',
    text: '第6–14回合调令阶段：花1张调令，把江北最多3支部队沿己方控制的公路、铁路集中到一个城镇（这些部队本回合不能再移动）。'},
  {id: 'chencheng', side: 'C', name: '陈诚', post: '第九战区司令长官', unit: '第九战区（江南）', role: 'off', arrive: 0, skill: '战区分属 · 弃守保全',
    text: '战区分属（限制）：铁路跨长江调动部队，每支多花1张调令。弃守保全（全局1次，第16回合起，日军进入武汉2格内）：武汉守军无视控制区后撤2格，日方得武汉，中方按撤出步数每3步换回1分（最多3分）；之后中方部队不能再开进武汉三镇（打回来可以）。'},
];
const LBY = {}; LEADERS.forEach(L => LBY[L.id] = L);
const MARK0 = {q: '', a: 0, d: 0, steps: 0, max: 0, temp: 0, active: true, fac: null, group: null, moved: false, fought: false, reacted: false,
  oos: false, oos_turns: 0, landed: false, used: null, repl: 0, axis: null, follow: null, size: '', m: 6};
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
  TOWNS = rules.towns; UNITS0 = rules.units; VALUES = rules.values; SCENS = rules.scen || {}; C2U = (rules.c2 && rules.c2.units) || {};
  P2R = rules.p2 || null; DEP = (P2R && P2R.deploy) || null; _DZ = {}; P5R = (P2R && rules.p5) || null; P6R = (P5R && rules.p6) || null;
  NORTH = new Set(['0402']); const st = ['0402'];
  while (st.length) { const x = st.pop(); for (const y of nbrs(x)) if (!NORTH.has(y) && land(y) && !yz(x, y)) { NORTH.add(y); st.push(y); } }
}

/* ---------- 卡牌（路线B）：每方18张。win: att 进攻时用 / def 被攻击时用 / any 两者皆可 / now 自己的阶段打出 ----------
   sh(g, atk, target, defs, sup) 返回移栏（不受净右移上限限制）；ok(...) 判断能不能用；xa / xd 战斗后攻方/守方多损步数。 */
const SIDE_NAME = {J: '日方', C: '中方'};
const AFTER_AIR = ['J-move', 'J-combat', 'C-react', 'C-move', 'C-combat'];
const anyFac = (us, f) => us.some(u => u.fac === f || u.aff === f);
const CARDS = {
  c_hold:    {side: 'C', name: '坚守令', n: 2, win: 'def', text: '本次战斗左移1栏。', hist: '1938年6月起，军委会对马当、田家镇等要塞一再严令死守。', sh: () => -1},
  c_bridge:  {side: 'C', name: '炸毁桥梁', n: 2, win: 'def', text: '攻方全部隔河进攻时才能打：左移2栏。', hist: '中方撤退时常炸桥毁路，迟滞日军机械化部队。', ok: (g, atk, t) => atk.every(u => river(u.loc, t)), sh: () => -2},
  c_mine:    {side: 'C', name: '长江布雷', n: 1, win: 'def', text: '攻方有登陆部队或舰炮支援时才能打：舰炮支援作废，再左移1栏。', hist: '马当一线江面布设水雷、沉船，日舰溯江受阻。', ok: (g, atk, t, d, sup) => atk.some(u => u.landed) || !!sup.nav_a, sh: () => -1, nullA: ['nav_a']},
  c_ambush:  {side: 'C', name: '伏击', n: 1, win: 'def', text: '守方在丘陵或山地时才能打：攻方多损1步。', hist: '赣北、鄂东山地中，中方部队多次设伏打击日军行军纵队。', ok: (g, atk, t) => TERR[t] === 'h' || TERR[t] === 'm', sh: () => 0, xa: 1},
  c_german:  {side: 'C', name: '德械整理师', n: 2, win: 'any', text: '参战中方有中央军部队时才能打：中方进攻右移1栏，或防守左移1栏。', hist: '战前按德国顾问方案整编的调整师，是中方火力最强的部队。', ok: (g, atk, t, d) => anyFac(atk[0].side === 'C' ? atk : d, '中央军'), sh: (g, atk) => atk[0].side === 'C' ? 1 : -1},
  c_taier:   {side: 'C', name: '台儿庄余威', n: 1, win: 'att', text: '中方进攻右移2栏。', hist: '1938年4月台儿庄大捷，中方士气为之一振。', sh: () => 2},
  c_wanjia:  {side: 'C', name: '万家岭', n: 1, win: 'att', text: '目标日军在丘陵或山地时才能打：右移1栏，且守方多损1步。', hist: '1938年10月，薛岳在万家岭合围日军第106师团，几近全歼。', ok: (g, atk, t) => TERR[t] === 'h' || TERR[t] === 'm', sh: () => 1, xd: 1},
  c_soviet:  {side: 'C', name: '苏联志愿航空队', n: 2, win: 'now', when: AFTER_AIR, text: '本回合中方航空点+1。', hist: '苏联援华航空志愿队参加了武汉上空的多次空战。', play(g) { g.st.air.C += 1; }},
  c_guer:    {side: 'C', name: '游击袭扰', n: 2, win: 'now', when: AFTER_AIR, target: 'J', text: '选一个日军部队：临时损失1步（回合结束可恢复）。', hist: '日军后方交通线屡遭游击队破袭。', play(g, u) { g.lose(u, 1, false, '游击'); }},
  c_orders:  {side: 'C', name: '调兵遣将', n: 2, win: 'now', when: ['C-act'], text: '只能在中方调令阶段打：本回合调令+1。', hist: '第五、第九战区之间频繁抽调部队增援。', play(g) { g.st.orders += 1; }},
  j_gas:     {side: 'J', name: '毒气', n: 2, win: 'att', text: '右移2栏，但日方胜利点−1（国际舆论）。', hist: '武汉会战期间日军多次使用毒气，遭国际谴责。', sh: () => 2, vp: -1},
  j_air:     {side: 'J', name: '航空集中', n: 2, win: 'now', when: AFTER_AIR, text: '本回合日方航空点+2。', hist: '日本陆海军航空兵集中轰炸前线与武汉。', play(g) { g.st.air.J += 2; }},
  j_flank:   {side: 'J', name: '迂回包抄', n: 2, win: 'att', text: '从2格以上进攻时才能打：右移1栏。', hist: '日军惯用迂回侧击，切断中方退路。', ok: (g, atk) => new Set(atk.map(u => u.loc)).size >= 2, sh: () => 1},
  j_navy:    {side: 'J', name: '舰队集中', n: 1, win: 'att', text: '目标在长江沿岸时才能打：右移2栏。', hist: '海军第三舰队溯江支援陆军，炮击沿岸要塞。', ok: (g, atk, t) => !!BANK[t], sh: () => 2},
  j_tank:    {side: 'J', name: '战车突击', n: 1, win: 'att', text: '目标在平地时才能打：右移2栏。', hist: '日军战车部队在平原地带突击效果显著。', ok: (g, atk, t) => TERR[t] === 'p', sh: () => 2},
  j_night:   {side: 'J', name: '夜袭', n: 2, win: 'att', text: '守方航空和舰炮支援作废。', hist: '日军常以夜间突袭避开中方炮火与空袭。', sh: () => 0, nullD: ['air_d', 'nav_d']},
  j_elite:   {side: 'J', name: '精锐突击', n: 2, win: 'att', text: '参战有甲种部队时才能打：右移1栏，且攻方少损1步。', hist: '常设师团的老兵是日军进攻的骨干。', ok: (g, atk) => atk.some(u => u.q === '甲'), sh: () => 1, xa: -1},
  j_dig:     {side: 'J', name: '坚守阵地', n: 2, win: 'def', text: '日方防守左移1栏。', hist: '日军占领要点后迅速构筑工事。', sh: () => -1},
  j_repl:    {side: 'J', name: '补充兵员', n: 2, win: 'now', when: AFTER_AIR, target: 'Jown', text: '选一个日军部队恢复1步（不超过满编）。', hist: '国内补充兵源源源而来，但越来越多是后备役。', play(g, u) { if (u.temp > 0) u.temp -= 1; else if (u.steps < u.max) u.steps += 1; }},
  j_spy:     {side: 'J', name: '汉奸情报', n: 1, win: 'now', when: AFTER_AIR, text: '中方随机弃掉1张手牌。', hist: '日军利用汉奸刺探中方部署。', play(g) { const h = g.st.cards.hand.C; if (h.length) { const i = Math.floor(crnd(g.st) * h.length); g.st.cards.disc.C.push(h.splice(i, 1)[0]); } }},
  j_bomb:    {side: 'J', name: '轰炸机场', n: 1, win: 'now', when: AFTER_AIR, text: '本回合中方航空点归零。', hist: '日机反复轰炸汉口、南昌等地机场。', play(g) { g.st.air.C = 0; }},
};
const cbase = id => id.split('#')[0];
/* ---------- 部队特性与将领（路线B第5步）：每条都有史实出处，部分带效果 ----------
   who(u) 判断这支部队有没有这条；效果写在 odds / reach / draw 里。 */
const rootOf = u => u.par || u.id;
const TRAITS = [
  {k: 'kumamoto', name: '熊本精兵', who: u => rootOf(u) === 'J6', text: '第6师团参战进攻时右移1栏。', hist: '师团长稻叶四郎。九州熊本的常设师团，以剽悍著称。'},
  {k: 'okamura', name: '冈村宁次·迂回', who: u => u.side === 'J' && u.army === '11军' && ground(u), text: '第11军从3格以上或包围进攻时再右移1栏。', hist: '第11军司令官冈村宁次，惯用迂回包抄。'},
  {k: 'higashikuni', name: '东久迩宫·补给优先', who: u => u.side === 'J' && u.army === '2军' && ground(u), text: '第2军部队断补给时进攻不左移。', hist: '第2军司令官东久迩宫稔彦王是皇族，补给向其倾斜。'},
  {k: 'hata', name: '畑俊六·统筹', who: u => false, side: 'J', text: '日方手牌上限+1。', hist: '华中派遣军司令官畑俊六统筹两路进攻。'},
  {k: 'hatasd', name: '波田重一·两栖', who: u => rootOf(u) === 'JHATA', text: '波田支队登陆进攻不左移。', hist: '支队长波田重一，以台湾兵编成，专事溯江登陆。'},
  {k: 'tokusetsu', name: '特设师团', who: u => ['J101', 'J106', 'J116'].includes(rootOf(u)), text: '断补给时防守再右移1栏（对日方不利）。', hist: '由后备役兵员临时编成，战力和士气都弱于常设师团。'},
  {k: 'matsuura', name: '松浦淳六郎·冒进', who: u => rootOf(u) === 'J106', text: '第106师团移动力+1。', hist: '师团长松浦淳六郎。1938年10月冒进万家岭，被中方合围。'},
  {k: 'xueyue', name: '薛岳·天炉', who: u => u.side === 'C' && u.group === 6, text: '第1兵团（第6组）在丘陵、山地防守时左移1栏。', hist: '第1兵团总司令薛岳，在南浔线以山地节节阻击。'},
  {k: 'zhangfk', name: '张发奎·守要地', who: u => u.side === 'C' && u.group === 4, text: '第2兵团（第4组）在胜利点或要塞格防守时左移1栏。', hist: '第2兵团总司令张发奎，负责长江南岸湖口、九江一线。'},
  {k: 'chencheng', name: '陈诚·卫戍', who: u => u.side === 'C' && u.group === 9, text: '武汉卫戍部队（第9组）防守时左移1栏。', hist: '武汉卫戍总司令兼第九战区司令长官陈诚。'},
  {k: 'lizr', name: '李宗仁·反击', who: u => u.side === 'C' && u.group === 10, text: '第五战区大别山部队（第10组）进攻断补给的日军时右移1栏。', hist: '第五战区司令长官李宗仁，台儿庄战役的指挥者。'},
  {k: 'tiejun', name: '抗日铁军', who: u => u.id === 'C74', text: '第74军防守时左移1栏。', hist: '第74军在万家岭等役中屡立战功，后有“抗日铁军”之称。'},
  {k: 'german', name: '德械整理师', who: u => u.side === 'C' && u.fac === '中央军' && u.q === '甲', text: '对方用重炮或战车支援时，防守左移1栏。', hist: '战前按德国顾问方案整编，配有德制武器。'},
  {k: 'chuan', name: '川军·坚韧', who: u => u.fac === '川军', text: '在山地防守时左移1栏。', hist: '川军装备最差，却以吃苦耐战闻名。'},
  {k: 'gui', name: '桂军·善走', who: u => u.fac === '桂军', text: '移动力+1。', hist: '广西部队行军迅速，以机动见长。'},
  {k: 'yue', name: '粤军·敢战', who: u => u.fac === '粤军', text: '在山地进攻时右移1栏。', hist: '第4军、第66军等粤籍部队是万家岭反击的主力。'},
  {k: 'zapai', name: '杂牌', who: u => ['西北军', '东北军', '滇军', '其他'].includes(u.fac), text: '与他派部队联合进攻时左移1栏（派系规则）。', hist: '非中央嫡系，补充和指挥上多受掣肘。'},
];
const hasT = (us, k) => { const t = TRAITS.find(x => x.k === k); return us.some(u => t.who(u)); };
const traitsOf = u => TRAITS.filter(t => t.who(u));
function shuffle(st, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(crnd(st) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
function crnd(st) {   // 卡牌用另一条随机数，不打乱掷骰顺序
  let t = (st.crng = (st.crng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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

const PHASE_NAME = {'C-setup': '中方：开局部署', start: '回合开始', 'J-res': '日方：预备与封锁', 'C-act': '中方：调令', air: '支援分配', 'J-move': '日方移动', 'C-react': '中方反应',
  'J-combat': '日方战斗', 'C-move': '中方移动（含铁路）', 'C-combat': '中方战斗', end: '回合结束'};
function phaseKind(ph) { return ph.split('|')[0]; }
function phaseOwner(ph) {
  const k = phaseKind(ph);
  if (k === 'start' || k === 'air' || k === 'end') return null;
  return k[0];
}

function addGuns(st) {
  const by = {}; st.units.forEach(u => by[u.id] = u);
  const base = {q: '', a: 0, d: 0, steps: 0, max: 0, temp: 0, active: true, fac: null, group: null, kind: 'ART', moved: false, fought: false, reacted: false,
    oos: false, oos_turns: 0, landed: false, used: null, repl: 0, axis: null, follow: null, size: '', m: 6};
  for (const s of st.units) if (s.kind === 'ART' && s.side === 'J') Object.assign(s, {fire: 5, rng: 3, heavy: true, tag: '重炮'});
  for (const [id, div] of GUNS) {
    const d = by[div]; if (!d) continue;   // 短剧本里不参战的师团，野炮也不来
    const box = d.army.includes('2军') ? 'C' : 'D', on = isHex(d.loc);
    st.units.push(Object.assign({}, base, {id, side: 'J', name: '野炮', tag: '野炮', fire: 3, rng: 2, army: d.army, aff: d.army,
      loc: on ? d.loc : 'REIN', turn: on ? 0 : d.turn, entry: box, follow: d.id}));
  }
  for (const [id, grp, nm] of CGUNS) {
    const d = st.units.find(u => u.side === 'C' && u.group === grp && u.kind === 'unit' && isHex(u.loc)); if (!d) continue;
    st.units.push(Object.assign({}, base, {id, side: 'C', name: nm, tag: '炮兵', fire: 2, rng: 2, army: null, aff: null, group: grp, loc: d.loc, turn: 0, entry: d.loc, follow: d.id}));
  }
}
/* 支援算子（增强版重做）：重炮/战车/工兵沿用 rules.json 里的算子，加山炮、毒气、航空、舰艇、炮兵团、要塞炮 */
function addSup(st) {
  const has = id => st.units.some(u => u.id === id || u.par === id);
  const add = o => st.units.push(Object.assign({}, MARK0, {army: null, aff: null, turn: 0, entry: null, follow: null}, o));
  for (const s of st.units) {
    if (s.kind === 'ART' && s.side === 'J') Object.assign(s, {fire: 5, heavy: true, tag: '重炮', m: 6});
    if (s.kind === 'TNK') Object.assign(s, {fire: 3, tag: '战车'});
    if (s.kind === 'ENG') Object.assign(s, {fire: 2, tag: '工兵'});
  }
  // 独立山炮兵第2、第3联队：山地照常能用
  add({id: 'SMT1', side: 'J', kind: 'ART', name: '山炮', tag: '山炮', fire: 3, m: 8, army: '11军', aff: '11军', loc: 'REIN', turn: 4, entry: 'D'});
  if (has('J10')) add({id: 'SMT2', side: 'J', kind: 'ART', name: '山炮', tag: '山炮', fire: 3, m: 8, army: '2军', aff: '2军', loc: 'REIN', turn: 11, entry: 'C'});
  add({id: 'SGAS', side: 'J', kind: 'ART', gas: true, name: '毒气', tag: '毒气', fire: 4, m: 6, army: '11军', aff: '11军', loc: '3721', entry: '3721'});
  for (let i = 1; i <= 4; i++) add({id: 'AJ' + i, side: 'J', kind: 'AIR', name: '航空', tag: '航空', fire: 4, rng: 16, m: 0, loc: i <= 3 ? '3721' : 'REIN', turn: i <= 3 ? 0 : 9, entry: '3721'});
  add({id: 'AC1', side: 'C', kind: 'AIR', name: '苏联志愿队', tag: '航空', fire: 0, rng: 14, m: 0, loc: '0619'});
  add({id: 'AC2', side: 'C', kind: 'AIR', name: '中国空军', tag: '航空', fire: 0, rng: 14, m: 0, loc: '2441'});
  for (let i = 1; i <= 2; i++) add({id: 'NAV' + i, side: 'J', kind: 'NAV', name: '舰艇', tag: '舰艇', fire: 4, m: 0, army: '11军', aff: '11军', loc: '3721'});
  for (const [id, grp, nm] of CGUNS) {
    const d = st.units.find(u => u.side === 'C' && u.group === grp && u.kind === 'unit' && isHex(u.loc)); if (!d) continue;
    add({id, side: 'C', kind: 'ART', name: nm, tag: '炮兵', fire: 2, m: 7, group: grp, loc: d.loc});
  }
  for (const [id, h, nm, cover] of FGUNS) add({id, side: 'C', kind: 'FG', name: nm + '要塞炮', tag: '要塞炮', fire: 0, m: 0, loc: h, cover});
  const F = CAL.supF || {};   // 支援力可由 rules.json 的 cal.supF 按标签覆盖（调平衡用），如 {"炮兵": 2}
  for (const s of st.units) if (!ground(s) && s.tag in F) s.fire = F[s.tag];
}
const pname = h => VPNAME[h] || FORT[h] || TOWNS[h] || h;
/* 开局部署（整改第二期）：这支中方部队的防区＝几个中心格周围 r 格内的陆地格；有 bank 的防区只算长江那一岸。
   个别部队（第2军、第54军固定，第1军、第45军另有范围）在 deploy.units 里单列。不看堆叠和日军，那些在 deployOptions 里查。 */
function depZone(u) {
  if (!DEP || !u) return [];
  const own = DEP.units && DEP.units[u.id], z = own || (DEP.zones && DEP.zones[u.group]); if (!z) return [];
  const k = own ? u.id : 'g' + u.group;
  return _DZ[k] || (_DZ[k] = Object.keys(TERR).filter(h => land(h) && (!z.bank || bank_side(h) === z.bank) && z.c.some(c => dist(h, c) <= z.r)).sort());
}
// 将领司令部算子：开局在场的放到 at 格的部队上，晚到的（冈村第4回合、东久迩宫随第2军）先放 REIN，由 placeHQs 落位
function addHQs(st) {
  for (const L of LEADERS) {
    if (L.role !== 'map') continue;
    st.units.push(Object.assign({}, MARK0, {id: 'L_' + L.id, kind: 'HQ', lid: L.id, side: L.side, name: L.short || L.name, tag: L.unit.split('（')[0], army: L.army || null, aff: null,
      loc: 'REIN', turn: L.arrive, entry: null, follow: null, off: 0}));
  }
}

class Game {
  constructor(st) { this.st = st; this.byId = {}; st.units.forEach(u => this.byId[u.id] = u); this._idx = null; this.ai = {J: null, C: null}; this.onEvent = null; }

  static create(o = {}) {
    if (o.ver === 'classic0') o = Object.assign({}, o, {ver: 'classic', opts: Object.assign({c2: true, p2: !!P2R, p5: !!P5R}, o.opts, {enh: false, ord: false, lead: false, sup: false})});   // 老经典版＝经典版不加增强规则；c2＝群测后的经典版加强（旧存档没有这项＝老规则）
    const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
    const st = {v: 1, seed, rng: seed >>> 0, turn: 0, seq: [], pi: 0, entered: false, phase: '', rain: false,
      ctl: {}, breach: {}, lossJ: 0, lossC: 0, jDead: 0, wuhanTurn: 0, res: {r116: false, r18: false, r15: false},
      events: {}, stats: {}, units: JSON.parse(JSON.stringify(UNITS0)), air: {J: 0, C: 0}, blk: 0, rail_cap: 6, river_cap: 8,
      fleets_free: 2, fleets: 2, orders: 0, reactN: 0, opts: Object.assign({reserves: 'auto', jair_blockade: 0, beach_supply: true, fort_supply: true, enh: false, sup: o.ver === 'classic', ord: o.ver === 'classic', lead: false}, o.opts || {}),   // 增强版＝支援算子（sup）+中方调令（ord）；旧增强规则（enh 火力表/lead 将领）只在显式打开时用
      ctrl: Object.assign({J: 'human', C: 'human'}, o.ctrl || {}), style: Object.assign({J: 'normal', C: 'normal'}, o.style || {}),
      pending: null, result: null, log: [], moves: [], lastCombat: null, ver: 0};
    JCTRL0.forEach(h => st.ctl[h] = 'J');
    const sc = o.scen && SCENS[o.scen];
    if (sc) { st.scen = o.scen; const drop = new Set(sc.drop);   // 短剧本：不参战的部队移出
      st.units = st.units.filter(u => !drop.has(u.id) && !(u.side === 'C' && u.group && !sc.keepGroups.includes(u.group)));
      for (const u of st.units) if (sc.turns && u.id in sc.turns) u.turn = sc.turns[u.id]; }   // 增援提前
    if (st.opts.c2 && o.ver === 'classic' && !st.opts.sup && !st.opts.enh) for (const u of st.units) { const v = C2U[u.id]; if (v) [u.a, u.d, u.m] = v; }   // 经典版加强：每支部队按史实各有数值
    const P2 = !!(P2R && st.opts.p2 && st.opts.c2 && o.ver === 'classic' && !st.opts.sup && !st.opts.enh);
    if (!P2) delete st.opts.p2;
    if (!P2 || !P5R || !st.opts.p5) delete st.opts.p5;   // p5 只在第二期规则上再开；旧存档没有这项，照旧
    if (!st.opts.p5 || !P6R || !st.opts.p6) delete st.opts.p6;   // p6 只在 p5 上再开
    if (P2) for (const u of st.units) { const v = (P2R.units || {})[u.id]; if (v) Object.assign(u, v); }   // 史实复核：第74军甲级、第42军乙级，马当守军改称第16军
    if (st.opts.handi) st.opts.handi = Math.max(-9, Math.min(9, Math.round(+st.opts.handi) || 0));   // 让分：加在日方胜利点上（负数＝让给中方）
    if (!st.opts.handi) delete st.opts.handi;
    if (CAL.brigades) {   // 日方4步师团开局就是两个旅团，不再合并
      const add = [];
      for (const u of st.units) if (u.side === 'J' && ground(u) && u.size === 'XX' && u.max >= 4) {
        const c = JSON.parse(JSON.stringify(u)); u.name0 = u.name; u.size0 = 'XX'; u.max0 = u.max;
        c.id = u.id + '-b'; c.par = u.id; c.steps = Math.floor(u.steps / 2); c.max = Math.floor(u.max / 2); c.size = 'X'; c.name = u.name + '·二旅'; c.repl = 0;
        u.steps -= c.steps; u.max -= c.max; u.size = 'X'; u.name = u.name0 + '·一旅'; add.push([u, c]);
      }
      for (const [u, c] of add) st.units.splice(st.units.indexOf(u) + 1, 0, c);
    }
    if (st.opts.enh) st.opts.sup = false;   // 旧增强规则与支援算子不同时开
    if (!st.opts.enh) st.opts.lead = false;
    if (st.opts.enh) addGuns(st);
    if (st.opts.enh && st.opts.lead) addHQs(st);
    if (st.opts.sup) addSup(st);
    st.ver = o.ver === 'classic' ? 'classic' : 'cards';
    if (o.fog === 'light' || o.fog === 'std') st.fog = o.fog;   // 战争迷雾：只影响谁看得见什么，规则不变
    if (CAL.cards !== false && st.ver === 'cards') {
      st.crng = (seed ^ 0x5bd1e995) >>> 0; st.cardVP = 0;
      st.cards = {deck: {J: [], C: []}, hand: {J: [], C: []}, disc: {J: [], C: []}};
      for (const [id, c] of Object.entries(CARDS)) for (let i = 1; i <= c.n; i++) st.cards.deck[c.side].push(id + '#' + i);
      for (const s of ['J', 'C']) shuffle(st, st.cards.deck[s]);
    }
    const g = new Game(st);
    if (!st.opts.sup) { g.unit('SART1').follow = 'J6'; g.unit('SENG1').follow = 'JHATA'; }   // 与 ai.py setup 相同；支援算子版不跟随
    g.placeHQs();
    g.beginTurn(1);
    if (g.p2() && DEP && st.opts.deploy !== false) st.seq.unshift('C-setup');   // 第1回合之前：中方在各防区内自由摆放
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
    if (this.sup()) {   // 支援算子版：从下游依次打通；每道阻塞线突破后要舰艇在紧下游江段扫雷1回合（st.swept 记扫完的回合），下一回合起上游那段才通
      const sw = this.st.swept || {};
      for (let i = 0; i < BLOCKS.length; i++) { const t = sw[BLOCKS[i][0]]; if (t !== undefined && this.st.turn > t) o.add(i + 2); else break; }
      return o;
    }
    if (this.p5()) {   // 只能从下游依次打通：马当没突破，湖口以上的江段也不通
      for (let i = 0; i < BLOCKS.length; i++) { const t = this.st.breach[BLOCKS[i][0]]; if (t !== undefined && this.st.turn >= t + 2) o.add(i + 2); else break; }
      return o;
    }
    BLOCKS.forEach(([nm], i) => { const t = this.st.breach[nm]; if (t !== undefined && this.st.turn >= t + 2) o.add(i + 2); });
    return o;
  }
  bankOpen(h) { const s = BANK[h]; if (!s) return false; const o = this.segs_open(); for (const x of s) if (o.has(x)) return true; return false; }

  /* ---------------- 移动 ---------------- */
  step_cost(u, a, b) {
    if (!land(b) || yz(a, b)) return null;
    const demo = u.side === 'J' && this.st.demo && this.st.demo[b];   // 被中方破坏的道路格：日军走不了公路，再多花2点
    const onRoad = roadOf(a).has(b) && !demo; let c;
    if (onRoad) c = 1;
    else { const t = TERR[b]; c = {p: 1, h: 2, m: u.side === 'J' ? 3 : 2, s: 2}[t]; if (this.st.rain && (t === 'h' || t === 'm')) c += 1; }
    if (!onRoad && u.heavy && !ground(u) && this.sup()) c *= 2;   // 重炮离开公路每格加倍
    if (river(a, b) && !(u.side === 'C' && onRoad)) c += 1;
    if (demo) c += 2;
    return c;
  }
  reach(u, mp, react = false, ezoc = null) {
    if (u.dg) return new Map([[u.loc, 0]]);   // 被打乱的部队不能移动
    mp = mp ?? (u.m + (this.trOn() && ground(u) && (hasT([u], 'gui') || hasT([u], 'matsuura')) ? 1 : 0)); const side = u.side, foe = other(side);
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
    if (isHex(dest) && isHex(frm)) this.st.moves.push([frm, dest, u.side, how, u.id]);
    if (isHex(dest)) { if (!this.occ(dest, other(u.side)).length) this.st.ctl[dest] = u.side; }
    for (const s of this.st.units) if (s.follow === u.id && s.loc === frm) s.loc = dest;
    if (how === 'retreat' && this.sup() && isHex(frm) && isHex(dest) && !this.occ(frm, u.side).length)   // 同格部队都撤走了：炮兵、战车、工兵跟着撤
      for (const s of this.st.units) if (s.side === u.side && s.loc === frm && (s.kind === 'ART' || s.kind === 'TNK' || s.kind === 'ENG')) s.loc = dest;
    if (isHex(dest) && ground(u)) this.capture(u.side, dest);
    if (u.side === 'J') this.auto_activate();
    this.check_events();
  }
  capture(side, h) {   // 走进只剩敌方炮兵/支援标记的格：标记被缴获
    for (const s of this.st.units) if (s.side !== side && !ground(s) && s.loc === h) {
      if (s.kind === 'HQ') { this.hqDisplace(s, true); continue; }
      if (this.sup() && (s.kind === 'AIR' || s.kind === 'NAV')) { this.supRelocate(s); continue; }   // 飞机、舰艇不会被缴获，撤到别处
      s.loc = 'DEAD'; s.follow = null; this.inc('缴获' + (s.tag || s.name));
      this.say(s.kind === 'FG' ? `${s.name}随要塞失守而丧失` : `${s.name}被${SIDE_NAME[side]}缴获`, side);
    }
  }
  /* 机场或泊位被敌军占领：飞机转到最近的己方机场，舰艇退到最近的己方沿江格；无处可去才移出 */
  supRelocate(s) {
    const frm = s.loc; let opts;
    if (s.kind === 'AIR') opts = (s.side === 'J' ? JFIELDS : CFIELDS).filter(h => h !== frm && this.control(h) === s.side);
    else { const op = this.segs_open(); opts = Object.keys(BANK).filter(h => h !== frm && this.control(h) === 'J' && !this.occ(h, 'C').length && [...BANK[h]].some(x => op.has(x))); }
    if (!opts.length) { s.loc = 'DEAD'; this.say(`${s.name}无处可退，移出游戏`, s.side); return; }
    let b = opts[0]; for (const h of opts) if (dist(h, frm) < dist(b, frm)) b = h;
    s.loc = b; s.used = true; this.say(`${s.name}撤往${pname(b)}`, s.side);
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
        u.oos = isHex(u.loc) ? (!s.has(u.loc) || u.cut === this.st.turn) : false;   // cut：被李品仙攻势区打中的日军，下回合断补给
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
        this.say(`${u.name}被消灭`, 'J');
      } else if (u.par) { u.loc = 'DEAD'; this.inc('中方分出的师被消灭'); this.say(`${u.name}被打散`, 'C'); }
      else { u.loc = 'REBUILD'; this.inc('中方军被消灭'); this.say(`${u.name}被打散，进入重建区`, 'C'); }
      this.index();
      for (const s of this.st.units) if (s.follow === u.id) { if (s.kind === 'HQ') this.hqDisplace(s); else this.regroup(s); }
    }
  }
  /* 炮兵/支援标记跟着的部队没了：同格还有己方部队就改跟它，否则退到3格内最近的己方部队；都没有就留在原地（敌军进来会缴获） */
  regroup(s) {
    s.follow = null; if (!isHex(s.loc)) return;
    const us = this.st.units.filter(u => u.side === s.side && ground(u) && isHex(u.loc) && dist(u.loc, s.loc) <= 3);
    if (!us.length) return;
    let b = us[0]; for (const u of us) if (dist(u.loc, s.loc) < dist(b.loc, s.loc)) b = u;
    s.loc = b.loc; s.follow = b.id;
  }

  /* ---------------- 战斗 ---------------- */
  odds(attackers, target, sup = {}) {
    const defs = this.occ(target);
    if (!defs.length || !attackers.length) return {col: -1, sh: [], fin: -1, A: 0, D: 0};
    const EN = this.enh(), SP = this.sup();
    let A = attackers.reduce((s, u) => s + u.a * eff(u), 0), fireA = 0, fireD = 0;
    let Dv = Math.ceil(defs.reduce((s, u) => s + u.d * eff(u) * (EN && u.dg ? 0.5 : 1), 0));
    if (EN) { fireA = Math.min((sup.gunF || 0) + (sup.nav_a || 0) * NAVF + (sup.air_a || 0) * AIRF + (sup.hata ? NAVF : 0), A); A += fireA; }   // 炮兵、舰炮火力直接加进攻力，最多等于部队自身进攻力
    if (SP) { fireA = Math.min(sup.fA || 0, A); fireD = Math.min(sup.fD || 0, Dv); A += fireA; Dv += fireD; }   // 支援算子：攻守双方各加支援力，最多翻一倍
    if (Dv === 0) return {col: 7, sh: [], fin: 7, A, D: 0, fireA, fireD};
    const r = A / Dv; let col = -1;
    COLV.forEach((v, i) => { if (r >= v - 1e-9) col = i; });
    const sh = [], t = TERR[target];
    if (t === 'h' || t === 's') sh.push(['地形', -1]);
    if (t === 'm') sh.push(['山地', -2]);
    if (CITY.has(target)) sh.push(['城市', -1]);
    const dside = defs[0].side, aside = attackers[0].side;
    if (target in FORT && dside === 'C' && CAL.fort) sh.push(['要塞', -CAL.fort]);
    if (attackers.every(u => river(u.loc, target)) && !sup.eng) sh.push(['隔河', -1]);
    const TR = this.trOn();
    const C2 = this.c2(), early = C2 && aside === 'J' && this.st.turn <= 4;
    if (attackers.some(u => u.landed && !(TR && hasT([u], 'hatasd'))) && CAL.landing && !sup.hata && !early) sh.push(['登陆', -CAL.landing]);
    const enc = aside === 'C' && this.st.encircle && this.st.encircle.turn === this.st.turn && defs.some(u => this.st.encircle.ids.includes(u.id));   // 薛岳·合围：对孤军一律算包围
    if (new Set(attackers.map(u => u.loc)).size >= 3 || enc || this.surrounded(target, aside)) sh.push([enc ? '合围' : '3格以上或包围', 1]);
    if (attackers.some(u => u.oos && !(TR && hasT([u], 'higashikuni')))) sh.push(['攻方断补给', -2]);
    if (defs.every(u => u.oos)) sh.push(['守方断补给', 2]);
    if (aside === 'J' && attackers.some(u => TERR[u.loc] === 'm' && road_dist(u.loc) > 3)) sh.push(['万家岭', -1]);
    if (aside === 'C' && new Set(attackers.map(u => u.fac)).size > 1 && new Set(attackers.map(u => u.group)).size > 1) sh.push(['派系', -1]);
    if (sup.cto) sh.push(['反击令', 1]);
    if (C2 && aside === 'J' && dside === 'C' && !defs.some(u => u.q === '甲')) sh.push(['火力优势', 1]);
    if (early && sup.nav_a && !(this.p2() && target in FORT)) sh.push(['溯江攻势', 1]);   // 第二期：溯江攻势不加在要塞上
    if (sup.chase) sh.push(['乘胜追击', -1]);
    if (TR) {
      const sur = new Set(attackers.map(u => u.loc)).size >= 3 || this.surrounded(target, aside), hm = t === 'h' || t === 'm';
      if (aside === 'J' && hasT(attackers, 'kumamoto')) sh.push(['熊本精兵', 1]);
      if (aside === 'J' && sur && attackers.every(u => hasT([u], 'okamura'))) sh.push(['冈村·迂回', 1]);
      if (aside === 'C' && defs.every(u => u.oos) && hasT(attackers, 'lizr')) sh.push(['李宗仁·反击', 1]);
      if (aside === 'C' && t === 'm' && hasT(attackers, 'yue')) sh.push(['粤军·敢战', 1]);
      if (dside === 'J' && defs.every(u => u.oos) && hasT(defs, 'tokusetsu')) sh.push(['特设师团', 1]);
      if (dside === 'C') {
        if (hm && hasT(defs, 'xueyue')) sh.push(['薛岳·天炉', -1]);
        else if ((target in VP || target in FORT) && hasT(defs, 'zhangfk')) sh.push(['张发奎·守要地', -1]);
        else if (hasT(defs, 'chencheng')) sh.push(['陈诚·卫戍', -1]);
        if (hasT(defs, 'tiejun')) sh.push(['抗日铁军', -1]);
        if ((sup.art || sup.tnk) && hasT(defs, 'german')) sh.push(['德械整理师', -1]);
        if (t === 'm' && hasT(defs, 'chuan')) sh.push(['川军·坚韧', -1]);
      }
    }
    if (!SP) {
      for (const [k, nm] of [['air_a', '航空(攻)'], ['art', '重炮'], ['tnk', '战车'], ['nav_a', '舰炮(攻)']]) if (sup[k] && !(EN && (k === 'art' || k === 'nav_a' || k === 'air_a'))) sh.push([nm, k === 'nav_a' ? sup[k] * CAL.nav : sup[k]]);
      if (sup.eng && target in FORT && dside === 'C') sh.push(['工兵打要塞', 1]);
      for (const [k, nm] of [['air_d', '航空(守)'], ['nav_d', '舰炮(守)']]) if (sup[k]) sh.push([nm, -sup[k]]);
    }
    const raw = sh.reduce((s, x) => s + x[1], 0);
    let csum = 0;
    for (const id of [sup.cardA, sup.cardD]) if (id) { const c = CARDS[cbase(id)], v = c.sh(this, attackers, target, defs, sup); if (v) { sh.push(['卡：' + c.name, v]); csum += v; } }
    const net = Math.min(raw, C2 ? 4 : CAL.shiftCap) + csum;
    let fin = col >= 0 ? col + net : -1; if (fin < 0) fin = -1;
    return {col, sh, fin: Math.min(fin, 7), A, D: Dv, capped: raw > CAL.shiftCap, fireA, fireD};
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
  defAirN(side, h) {   // 会派几架（不扣点，预览用）
    const cap = TERR[h] === 'm' ? 1 : 2;
    if (side === 'J') return Math.min(this.st.air.J, cap);
    return (h in FORT || h in VP || WUHAN.includes(h)) ? Math.min(this.st.air.C, cap) : 0;
  }
  defAir(side, h) {
    const cap = TERR[h] === 'm' ? 1 : 2;
    if (side === 'J') { const a = Math.min(this.st.air.J, cap); this.st.air.J -= a; return a; }
    if (h in FORT || h in VP || WUHAN.includes(h)) { const a = Math.min(this.st.air.C, cap); this.st.air.C -= a; return a; }
    return 0;
  }
  /* 进攻第一段：掷骰、扣损失；需要坚守/推进决定时停在 st.pending */
  attack(attackers, target, sup = {}) {
    const st = this.st, aside = attackers[0].side, dside = other(aside);
    if (!sup._k) { sup._k = 1; this.commitSup(aside, sup); }
    if (st.cards && !sup._cards) {
      sup._cards = true;
      if (!sup.cardA && st.ctrl[aside] === 'ai') { const c = this.aiAttCard(aside, attackers, target, sup); if (c) this.useCard(aside, c, sup, 'cardA'); }
      const opts = this.cardOptions(dside, 'def', attackers, target, sup);
      if (opts.length) {
        if (st.ctrl[dside] === 'ai') { const c = this.aiDefCard(dside, opts, attackers, target, sup); if (c) this.useCard(dside, c, sup, 'cardD'); }
        else { this.ask({kind: 'react', side: dside, att: attackers.map(u => u.id), target, sup, opts}); return null; }
      }
    }
    return this.roll(attackers, target, sup);
  }
  resolveReact(id) {
    const p = this.st.pending; if (!p || p.kind !== 'react') return;
    this.st.pending = null;
    if (id && p.opts.includes(id)) this.useCard(p.side, id, p.sup, 'cardD');
    this.roll(p.att.map(i => this.unit(i)), p.target, p.sup);
  }
  roll(attackers, target, sup) {
    if (this.enh() && sup.air_a && attackers[0].side === 'J' && !sup._icp) { sup._icp = 1; const n = this.intercept(target, sup.air_a); if (n) sup.air_a = n; else delete sup.air_a; }
    for (const id of [sup.cardA, sup.cardD]) if (id) { const c = CARDS[cbase(id)]; for (const k of (c.nullA || []).concat(c.nullD || [])) delete sup[k]; }
    const o = this.odds(attackers, target, sup);
    if (o.capped) this.inc('移栏封顶');
    if (o.fin < 0) return null;
    const defs = this.occ(target).slice();
    const die = 1 + Math.floor(rnd(this.st) * 6), res = CRT[die - 1][o.fin];
    const rec = {turn: this.st.turn, phase: this.st.phase, target, aside: attackers[0].side, A: attackers.map(u => u.id), D: defs.map(u => u.id),
      An: attackers.map(u => u.name), Dn: defs.map(u => u.name), col: o.col, fin: o.fin, die, res, shifts: o.sh, sup: Object.assign({}, sup), Av: o.A, Dv: o.D};
    this.st.lastCombat = rec; this.inc('战斗');
    (this.st.combats = this.st.combats || []).push([rec.turn, target, rec.A, rec.D, o.fin, die, res]);   // 只给部队档案的“本局战历”用，不影响规则
    const num = k => res.includes(k) ? +res[res.indexOf(k) + 1] : 0;
    let a = num('A'), d = num('D'); const rr = num('R');
    for (const id of [sup.cardA, sup.cardD]) if (id) { const c = CARDS[cbase(id)]; if (c.xa) a = Math.max(0, a + c.xa); if (c.xd) d += c.xd; }
    if (sup.cardA) rec.cardA = sup.cardA; if (sup.cardD) rec.cardD = sup.cardD;
    attackers.forEach(u => { u.fought = true; u.pursue = 0; });
    if (this.p2()) defs.forEach(u => u.hit = true);   // 整改第二期：挨过打不算“打过”，轮到自己照样能进攻；只是当回合不恢复临时步
    else if (!sup.rx) defs.forEach(u => u.fought = true);   // 反应阶段的特别进攻不让日军守方算“打过”
    if (sup.cto) { attackers.forEach(u => u.tired = this.st.turn + 1); if (d > 0) { attackers.forEach(u => u.pursue = this.st.turn); rec.chase = true; this.inc('乘胜追击机会'); } }   // 反击令：打掉守方步数可乘胜追击；参战部队下回合疲惫
    if (sup.chase) rec.chased = true;
    if (sup.rx === 'cland' && d > 0) { defs.forEach(u => u.fought = true); rec.rxNote = '登陆部队本回合不能进攻'; this.inc('反登陆得手'); }
    if (sup.rx === 'off' && (d > 0 || rr > 0)) { defs.forEach(u => u.cut = this.st.turn + 1); rec.rxNote = '这支日军下回合断补给'; this.inc('攻势区得手'); }
    if (sup.rx) rec.rx = sup.rx; if (sup.cto) rec.cto = 1; if (sup.hata) rec.hata = 1;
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
      const fast = live[0].side === 'C' && (TERR[target] === 'h' || TERR[target] === 'm') && this.skillFree('sunlianzhong') && this.hqNear('sunlianzhong', target);   // 孙连仲·拼死阻击
      if (canHold || fast) { this.ask({kind: 'hold', side: live[0].side, ctx, fast: fast || undefined, can: canHold || undefined}); return; }
      this.retreat(live, target, rr);
    }
    this.afterRetreat(ctx);
  }
  ask(p) { this.st.pending = p; }
  trOn() { return CAL.traits !== false && this.st.ver !== 'classic'; }
  /* ---------- 卡牌 ---------- */
  draw(side, n) {
    const C = this.st.cards, lim = (CAL.handMax ?? 5) + (side === 'J' && this.trOn() ? 1 : 0);
    for (let i = 0; i < n && C.hand[side].length < lim; i++) {
      if (!C.deck[side].length) { if (!C.disc[side].length) break; C.deck[side] = C.disc[side]; C.disc[side] = []; shuffle(this.st, C.deck[side]); }
      C.hand[side].push(C.deck[side].pop());
    }
  }
  hand(side) { return this.st.cards ? this.st.cards.hand[side] : []; }
  discard(side, id) { const h = this.st.cards.hand[side], i = h.indexOf(id); if (i >= 0) { h.splice(i, 1); this.st.cards.disc[side].push(id); } }
  useCard(side, id, sup, key) {
    const c = CARDS[cbase(id)]; sup[key] = id; this.discard(side, id); this.inc('出牌:' + c.name);
    if (c.vp) this.st.cardVP = (this.st.cardVP || 0) + c.vp;
    this.say(`${SIDE_NAME[side]}打出【${c.name}】`, side); this.markCard(side, id);
  }
  markCard(side, id) { this.st.lastCard = {side, id, n: ((this.st.lastCard && this.st.lastCard.n) || 0) + 1}; }
  // 某一方在这场战斗里能打的卡（att / def）
  cardOptions(side, role, atk, target, sup = {}) {
    if (!this.st.cards || !atk.length) return [];
    const defs = this.occ(target); if (!defs.length) return [];
    return this.hand(side).filter(id => { const c = CARDS[cbase(id)]; return c.side === side && (c.win === role || c.win === 'any') && (!c.ok || c.ok(this, atk, target, defs, sup)); });
  }
  canPlayNow(side, id) {
    if (!this.st.cards || !this.canAct(side) || this.st.pending) return '现在不能出牌';
    if (!this.hand(side).includes(id)) return '手里没有这张牌';
    const c = CARDS[cbase(id)];
    if (c.win !== 'now') return c.win === 'def' ? '这是反应卡：对方进攻你时才能打' : '这是进攻卡：在进攻面板里选用';
    if (!c.when.includes(phaseKind(this.ph))) return c.when.includes('C-act') ? '只能在中方调令阶段打' : '要等航空点分配之后，在自己的移动或战斗阶段打';
    return null;
  }
  cardTargets(side, id) {
    const c = CARDS[cbase(id)]; if (!c.target) return [];
    if (c.target === 'J') return this.st.units.filter(u => u.side === 'J' && ground(u) && isHex(u.loc) && eff(u) > 0);
    return this.st.units.filter(u => u.side === 'J' && ground(u) && isHex(u.loc) && (u.temp > 0 || u.steps < u.max));
  }
  doPlay(side, id, arg) {
    const why = this.canPlayNow(side, id); if (why) return why;
    const c = CARDS[cbase(id)]; let u = null;
    if (c.target) { u = this.unit(arg); if (!u || !this.cardTargets(side, id).includes(u)) return '先选一个目标部队'; }
    this.discard(side, id); this.inc('出牌:' + c.name); c.play(this, u);
    this.say(`${SIDE_NAME[side]}打出【${c.name}】${u ? '：' + u.name : ''}`, side); this.markCard(side, id); return null;
  }
  doAirCard(side, id) {   // 任何一张牌都可以弃掉换1个航空点
    if (!this.st.cards || !this.canAct(side) || this.st.pending) return '现在不能出牌';
    if (!AFTER_AIR.includes(phaseKind(this.ph))) return '要等航空点分配之后';
    if (!this.hand(side).includes(id)) return '手里没有这张牌';
    this.discard(side, id); this.st.air[side] += 1; this.inc('弃牌换航空');
    this.say(`${SIDE_NAME[side]}弃掉一张牌，换1个航空点`, side); return null;
  }
  doReact(side, id) { const p = this.st.pending; if (!p || p.kind !== 'react' || p.side !== side) return '现在不用决定'; if (id && !p.opts.includes(id)) return '这张牌不能用在这场战斗'; this.resolveReact(id || null); return null; }
  /* 电脑出牌：简单的规矩 */
  aiAttCard(side, atk, target, sup) {
    const opts = this.cardOptions(side, 'att', atk, target, sup); if (!opts.length) return null;
    const o = this.odds(atk, target, sup); if (o.fin >= 6) return null;
    const key = (target in VP) || (target in FORT);
    let best = null, bv = 0.5;
    for (const id of opts) { const c = CARDS[cbase(id)]; if (c.vp && !key) continue; const v = c.sh(this, atk, target, this.occ(target), sup) + (c.xd || 0) + (c.nullD ? (sup.air_d || 0) + (sup.nav_d || 0) : 0) - (c.xa || 0) * 0.5 + (c.vp || 0) * 0.8;
      if (v > bv) { bv = v; best = id; } }
    return best;
  }
  aiDefCard(side, opts, atk, target, sup) {
    const o = this.odds(atk, target, sup);
    const key = (target in VP) || (target in FORT);
    if (o.fin < (key ? 2 : 4)) return null;
    let best = null, bv = 0;
    for (const id of opts) { const c = CARDS[cbase(id)]; const v = -c.sh(this, atk, target, this.occ(target), sup) + (c.xa || 0) + (c.nullA ? (sup.nav_a || 0) : 0); if (v > bv) { bv = v; best = id; } }
    return best;
  }
  aiNowCards(side) {
    const k = phaseKind(this.ph), st = this.st;
    for (const id of this.hand(side).slice()) {
      const c = CARDS[cbase(id)]; if (c.win !== 'now' || !c.when.includes(k)) continue;
      // 航空类在战斗阶段前打；目标类挑最合适的部队
      if ((c.name.includes('航空') || id.startsWith('j_bomb')) && !/combat|move/.test(k)) continue;
      let arg = null;
      if (c.target) { const ts = this.cardTargets(side, id); if (!ts.length) continue;
        ts.sort((x, y) => c.target === 'J' ? eff(y) - eff(x) : (y.max - y.steps + y.temp) - (x.max - x.steps + x.temp)); arg = ts[0].id; }
      if (id.startsWith('j_bomb') && st.air.C <= 0) continue;
      this.doPlay(side, id, arg);
    }
    // 手牌太多时，把用不上的反应卡换成航空点
    if (/combat/.test(k)) while (this.hand(side).length > 4) {
      const h = this.hand(side), rank = id => { const w = CARDS[cbase(id)].win; return w === (side === 'J' ? 'def' : 'att') ? 0 : w === 'now' ? 1 : 2; };
      this.doAirCard(side, h.slice().sort((x, y) => rank(x) - rank(y))[0]);
    }
  }
  resolveHold(yes) {
    const p = this.st.pending; if (!p || p.kind !== 'hold') return;
    if (yes === 'fast' && !p.fast) yes = p.can ? true : false;
    if (yes === true && p.can === undefined && p.fast) yes = false;
    this.st.pending = null; const c = p.ctx, defs = c.defs.map(i => this.unit(i)).filter(u => u.loc === c.target);
    if (yes === 'fast') {
      this.alloc(defs, 1, '拼死阻击'); this.useSkill('sunlianzhong'); c.noAdv = true; this.inc('拼死阻击');
      if (this.st.lastCombat) this.st.lastCombat.hold = 'fast'; this.say('孙连仲令守军拼死阻击：不撤退，多损失1步', 'C');
    } else if (yes) { this.alloc(defs, c.rr, '坚守'); this.inc('坚守'); if (this.st.lastCombat) this.st.lastCombat.hold = true; this.say('守军坚守，多损失' + c.rr + '步', p.side); }
    else this.retreat(defs, c.target, c.rr);
    this.afterRetreat(c);
  }
  afterRetreat(c) {
    this.index();
    const vac = !this.occ(c.target).length;
    if (this.st.lastCombat) this.st.lastCombat.vacated = vac;
    if (vac && !c.noAdv) {
      const att = c.att.map(i => this.unit(i)).filter(u => onMap(u) && !u.oos && !u.dg && dist(u.loc, c.target) === 1);
      if (att.length) { this.ask({kind: 'advance', side: att[0].side, ctx: c, can: att.map(u => u.id), two: (this.enh() || this.sup() || this.c2()) && att[0].side === 'J'}); return; }
    }
    this.index(); this.check_events();
  }
  resolveAdvance(ids, h2) {
    const p = this.st.pending; if (!p || p.kind !== 'advance') return;
    this.st.pending = null; const c = p.ctx, went = [];
    for (const id of ids || []) {
      const u = this.unit(id); if (!u || !p.can.includes(id) || u.oos) continue;
      if (this.stack_ok(c.target, u.steps, 1)) { this.move(u, c.target, 'advance'); went.push(u); this.inc('推进'); this.say(`${u.name}推进`, u.side); }
    }
    if (p.two && h2 && went.length && this.adv2(c.target, p.side, went).includes(h2)) {   // 日方突破：再推进1格
      for (const u of went) this.move(u, h2, 'advance');
      this.inc('突破推进'); this.say(`${went.map(u => u.name).join('、')}突破，继续推进到${pname(h2)}`, p.side);
    }
    this.index(); this.check_events();
  }
  /* 突破第二格：与攻下的格相邻、没有敌军、不在敌方控制区（冲进缺口，不能贴着敌军走） */
  adv2(target, side, us) {
    this.index(); const foe = other(side), ez = this.zoc(foe), n = us.reduce((s, u) => s + u.steps, 0), out = [];
    for (const h of nbrs(target)) if (land(h) && !yz(target, h) && !this.occ(h, foe).length && !ez.has(h) && this.stack_ok(h, n, us.length)) out.push(h);
    return out;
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
    if (this.sup()) this.sweep();
    for (const [nm, hexes] of BLOCKS) if (!(nm in this.st.breach) && hexes.every(h => this.control(h) === 'J')) { this.st.breach[nm] = this.st.turn;
      this.say(this.sup() ? `${nm}阻塞线被突破：日舰在下游江段扫雷1回合后，上游江段打通` : `${nm}阻塞线被突破，第${this.st.turn + 2}回合起上游江段打通`, 'J'); }
    if (!this.st.wuhanTurn && WUHAN.every(h => this.control(h) === 'J')) this.st.wuhanTurn = this.st.turn;
    const sc = SCN(this.st);
    if (this.st.jDead >= this.suddenN()) return 'C大胜（突然胜利）';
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
    const card = st.cardVP || 0, demo = st.demoVP || 0, ab = -(st.abandonVP || 0), gas = -(st.gasVP || 0);   // 破坏得分城中方自己扣分；弃守保全换回的分；毒气每用一次日方−1
    const handi = (st.opts && st.opts.handi) || 0;   // 让分（正数加给日方，负数让给中方）
    const o = {loc, closs, jloss, res: -res, wuhan: w, card, demo, abandon: ab, gas, total: loc + closs + jloss - res + w + card + demo + ab + gas + handi};
    if (handi) o.handi = handi;
    if (this.p5() && sc) {   // 第5条（短剧本）：地点、歼敌照旧，日军损失改成每 jdiv 步扣1分
      o.jloss = -Math.floor(st.lossJ / P5R.jdiv);
      if (this.p6()) o.closs = Math.floor(st.lossC / P6R.cdiv);   // 人海有代价：国军损失每 cdiv 步日方得1分
      o.total = loc + o.closs + o.jloss - res + card + demo + ab + gas + handi;
    }
    if (this.p2() && !sc) {   // 第二期计分：城与时间为主——地点分加倍、歼敌5步1分、限期分、中方保全分
      const P = P2R, P5 = this.p5() ? P5R : null;   // 第5条：歼敌 cdiv 步1分、日军损失每 jdiv 步扣1分、要地分另定
      o.loc = Object.entries(P5 && P5.vp || P.vp).reduce((s, [h, v]) => s + (this.control(h) === 'J' ? v : 0), 0);
      o.closs = Math.floor(st.lossC / (this.p6() ? P6R.cdiv : P5 ? P5.cdiv : P.cdiv));   // 人海有代价：国军损失更值分
      if (P5) o.jloss = -Math.floor(st.lossJ / P5.jdiv);
      o.time = (P.deadline || []).reduce((s, [nm, t, v]) => s + (st.events[nm] && st.events[nm] <= t ? v : 0), 0);
      o.keep = -this.keepN();
      o.total = o.loc + o.closs + o.jloss - res + w + o.time + o.keep + handi;
    }
    return o;
  }
  /* 中方保全分：终局时每支还在图上、有补给、不少于2步的甲级军（分出去的师一起算）让日方少1分，最多7分 */
  keepList() {   // 现在算得上保全分的甲级军（原部队 id）
    const K = P2R && P2R.keep; if (!K) return [];
    const sup = this.supply('C'), by = {};
    for (const u of this.st.units) if (u.side === 'C' && ground(u) && u.q === K.q && isHex(u.loc) && sup.has(u.loc)) by[rootId(u)] = (by[rootId(u)] || 0) + u.steps;
    return Object.keys(by).filter(id => by[id] >= K.steps);
  }
  keepN() { const K = P2R && P2R.keep; return K ? Math.min(K.max, this.keepList().length) : 0; }
  vpTable() { const sc = SCN(this.st); return sc ? sc.vp : this.p5() && P5R.vp ? P5R.vp : this.p2() ? P2R.vp : VP; }
  /* 这一局的计分换算（界面、速查用）：每几步国军损失日方得1分、日军每几步损失扣1分 */
  scoreRule() { const sc = SCN(this.st), p2 = this.p2() && !sc, p5 = this.p5(), p6 = this.p6();
    return {cdiv: p6 ? P6R.cdiv : p2 ? (p5 ? P5R.cdiv : P2R.cdiv) : CAL.cdiv, jdiv: p5 ? P5R.jdiv : 1 / CAL.jloss, vp: this.vpTable(), p2, p5, p6, sudden: this.suddenN()}; }
  suddenN() { const sc = SCN(this.st), p6 = this.p6(); return sc ? (p6 && sc.jdeadSuddenP6 || sc.jdeadSudden) : (p6 ? P6R.jdeadSudden : CAL.jdeadSudden); }   // 日军被歼几个师团中方突然胜利   // 现在这一局各得分地点值几分（界面、规则书用）
  vp() { return this.vpParts().total; }
  // 终局回放的一帧（压成字符串，省地方）：部队“番号@格@步数”、日方控制的格、当时胜利点
  frame(t) { const st = this.st; this.index();
    return {t, u: st.units.filter(u => isHex(u.loc) && u.kind === 'unit').map(u => `${u.id}@${u.loc}@${u.steps}`).join(';'),
      j: Object.keys(st.ctl).filter(h => st.ctl[h] === 'J').sort().join(' '), vp: this.vp()}; }
  static bandsOf(st) { const sc = SCN(st), cl = st && st.ver === 'classic', en = cl && st.opts && st.opts.enh, e3 = en && st.opts.ord && st.opts.lead, sp = cl && st.opts && st.opts.sup;
    if (sp) return sc ? (sc.bandsSup || sc.bandsEnh || sc.bands) : (CAL.bandsSup || CAL.bandsEnh3 || CAL.bands);
    if (cl && st.opts && st.opts.c2 && st.opts.p2 && st.opts.p5 && st.opts.p6 && !en && P6R && P6R.bands) return sc ? (sc.bandsP6 || sc.bandsP5 || sc.bands) : P6R.bands;   // 人海有代价：国军损失更值分，胜负线另定
    if (cl && st.opts && st.opts.c2 && st.opts.p2 && st.opts.p5 && !en && P5R && P5R.bands) return sc ? (sc.bandsP5 || sc.bandsP2 || sc.bandsC2 || sc.bands) : P5R.bands;   // 第5条：计分改了，胜负线另定
    if (cl && st.opts && st.opts.c2 && st.opts.p2 && !en && P2R && P2R.bands) return sc ? (sc.bandsP2 || sc.bandsC2 || sc.bandsClassic || sc.bands) : P2R.bands;   // 第三期：短剧本按新规则另定一条线
    if (cl && st.opts && st.opts.c2 && !en) return sc ? (sc.bandsC2 || sc.bandsClassic || sc.bands) : (CAL.bandsC2 || CAL.bandsClassic || CAL.bands);
    return sc ? (e3 && sc.bandsEnh3 || en && sc.bandsEnh || cl && sc.bandsClassic || sc.bands) : (e3 && CAL.bandsEnh3 || en && CAL.bandsEnh || cl && CAL.bandsClassic || CAL.bands); }
  static band(v, st) { const b = Game.bandsOf(st); return v >= b[0] ? 'J大胜' : v >= b[1] ? 'J小胜' : v >= b[2] ? '平局' : v >= b[3] ? 'C小胜' : 'C大胜'; }

  /* ---------------- 回合内的自动步骤 ---------------- */
  disease(m) {
    for (const army of ['11军', '2军']) {
      const us = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === army && isHex(u.loc));
      if (!us.length) continue;
      let n = DISEASE[army][m][Math.floor(rnd(this.st) * 6)]; if (CAL.disease !== 1) n = Math.round(n * CAL.disease);
      this.inc('日方疾病临时损失', n); if (n) this.say(`日方${army}疾病，临时损失${n}步`, 'J');
      const sick = this.sup() ? (u => u.oos) : (() => false);   // 支援算子版：断补给的部队先病倒，其次乙级
      const order = us.filter(sick).concat(us.filter(u => !sick(u) && u.q === '乙'), us.filter(u => !sick(u) && u.q === '甲'));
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
      if (u.loc !== 'REIN' || u.turn !== t || u.kind === 'HQ') continue;
      if (u.side === 'J') {
        if (rootId(u) === 'J116') u.loc = this.p5() && (this.index(), this.occ('3721', 'C').length) ? 'D' : '3721';   // 安庆在国军手里：先到D框，守备时只能江运回安庆附近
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
      if (u.oos || ez[u.side].has(u.loc) || u.moved || u.fought || u.hit || u.reacted) continue;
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
      u.steps += 1; u.repl += 1; pts -= 1; this.inc('中方补充'); this.say(`${u.name}补充1步`, 'C');
      if (u.q === '甲' && u.repl >= u.max) { u.q = '乙'; [u.a, u.d, u.m] = VALUES['中乙']; this.inc('甲级降乙'); }
    }
    this.inc('中方补充浪费', pts);
    if (this.st.turn % 2 === 0) {
      const ezc = this.zoc('C');
      for (const army of ['11军', '2军']) {
        const P5 = this.p5(), inMap = u => P5 ? isHex(u.loc) : u.loc.length === 4;   // 原来用 loc 长度判断在图上，'DEAD' 也是4个字，死部队反而先补
        const us = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === army && inMap(u) && u.steps < u.max && !u.oos && !ezc.has(u.loc));
        if (us.length) { let u = us[0]; for (const x of us) if (x.steps - x.max < u.steps - u.max) u = x; u.steps += 1; this.inc('日方补充'); this.say(`${u.name}补充1步`, 'J'); }
        else if (this.st.units.some(x => x.side === 'J' && x.army === army && inMap(x))) this.inc('日方补充浪费');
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
    const st = this.st, k = phaseKind(ph); this.index();
    if (st.moves && st.moves.length) st.prevMoves = {turn: st.turn, ph: st.movesPh || '', moves: st.moves};   // 第三期：留着上一个有动静的阶段，对方可以看轨迹、点回放
    st.moves = []; st.movesPh = ph;
    if (k === 'C-setup') {   // 第1回合之前：记下默认摆法（恢复默认用；中方摆完之前日方看到的也是它）
      st.phase = 'C-setup'; st.setup0 = {};
      for (const u of st.units) if (u.side === 'C' && ground(u) && isHex(u.loc)) st.setup0[u.id] = u.loc;
    } else if (k === 'start') {
      if (!st.frames) st.frames = []; if (st.turn === 1 && !st.frames.length) st.frames.push(this.frame(0));   // 第四期：终局回放用，开局一帧
      const m = MONTH[st.turn - 1];
      for (const u of st.units) { u.moved = u.fought = u.reacted = u.landed = false; u.used = false; if (u.hit) u.hit = false; }
      st.rain = 1 + Math.floor(rnd(st) * 6) <= RAIN_MAX[m];
      if (st.rain) this.inc('雨天回合');
      this.say(`第${st.turn}回合（${DATES[st.turn - 1]}）开始，${st.rain ? '雨天' : '晴天'}`);
      this.update_supply(); this.disease(m); this.reinforce();
      if (this.sup()) this.supReady();
      st.blk = 0; st.reconAt = null; st.icptAt = null; st.recon = null; st.reconC = null; st.icpt = null;
      st.river_cap = 8; st.fleets_free = 2;   // 回合一开始就重置（原来到支援分配、日方移动才重置，预备和调令阶段看到的是上回合剩的）
      st.resv = null; st.offU = null; st.offDone = null; st.encircle = null; st.infil = null; st.demoN = 0; st.redeploy = 0;
      this.placeHQs();
      if (this.lead() && st.turn === (LBY.baichongxi.arrive) ) this.say('白崇禧代理第五战区（李宗仁因病离职）', 'C');
      if (this.lead() && st.turn === LBY.baichongxi.until + 1) this.say('李宗仁回任第五战区司令长官', 'C');
      if (st.cards) for (const s of ['J', 'C']) this.draw(s, st.turn === 1 ? (CAL.hand0 ?? 3) : (CAL.draw ?? 2));
    } else if (k === 'J-res') {
      st.phase = 'J-res';
    } else if (k === 'C-act') {
      st.phase = 'C-act'; st.orders = st.turn <= 4 ? 2 : 3;
      if (this.lead() && st.turn === 1) st.redeploy = 2;   // 李宗仁·判断敌情
    } else if (k === 'air') {
      let jair = st.turn <= 8 ? 3 : 4, cair = st.turn <= 8 ? 1 : (st.turn % 2 ? 1 : 0);
      if (st.rain) { jair = Math.floor(jair / 2); cair = Math.floor(cair / 2); }
      st.air = {J: jair, C: cair};
      if (this.sup()) this.supBlockade();
      else { const blk = Math.min(st.ctrl.J === 'ai' ? st.opts.jair_blockade : st.blk, st.air.J); st.air.J -= blk; st.rail_cap = Math.max(0, 6 - 2 * blk); }
      if (this.enh()) {   // 空中任务：日方侦察（1点，标定区3格内可炮击/轰炸）；中方苏联志愿队拦截（1点，守一个区）
        if (st.reconAt && st.air.J > 0) { st.air.J -= 1; st.reconC = st.reconAt; st.recon = {J: Object.keys(TERR).filter(x => dist(x, st.reconAt) <= 3)}; this.inc('航空侦察'); this.say(`日机侦察${pname(st.reconAt)}一带`, 'J'); }
        if (st.icptAt && st.air.C > 0) { st.air.C -= 1; st.icpt = {h: st.icptAt, n: 1}; this.inc('志愿队巡逻'); this.say(`苏联志愿队在${pname(st.icptAt)}上空巡逻`, 'C'); }
      }
      st.river_cap = 8;
      const armies = ['11军'];
      if (st.units.some(u => u.side === 'J' && u.army === '2军' && ground(u) && (u.loc === 'C' || isHex(u.loc)))) armies.push('2军');
      const rest = [];
      for (const a of armies) rest.push('J-move|' + a, 'C-react|' + a, 'J-combat|' + a);
      rest.push('C-move', 'C-combat', 'end');
      st.seq = st.seq.slice(0, st.pi + 1).concat(rest);
    } else if (k === 'J-move') {
      st.phase = 'J-' + this.armyOf(ph); st.fleets_free = 2; st.infil = null; st.redeploy = 0;
      this.placeHQs();
    } else if (k === 'C-react') {
      st.phase = 'C-react'; st.reactN = 0; st.infil = null; this.placeHQs();
      for (const u of st.units) if (u.dg && u.side === 'J' && u.army === this.armyOf(ph)) u.dg = false;   // 日军的打乱到本军移动结束为止
    } else if (k === 'J-combat') {
      st.phase = 'J-' + this.armyOf(ph) + '-combat'; this.placeHQs();
    } else if (k === 'C-move') {
      st.phase = 'C';
    } else if (k === 'C-combat') {
      st.phase = 'C';
      for (const u of st.units) if (u.dg && u.side === 'C') u.dg = false;   // 中方的打乱到中方移动结束为止
    } else if (k === 'end') {
      st.phase = 'end';
      this.recover(); this.replace();
      if (this.ord() && st.orders) this.inc('调令浪费', st.orders);
      if (st.demo) { this.index(); st.demoJ = st.demoJ || {};   // 日军部队停在破坏格上：当回合修好；日军控制了破坏格：下一回合结束时修好
        for (const h of Object.keys(st.demo)) { if (this.occ(h, 'J').length || (this.control(h) === 'J' && st.demoJ[h] !== undefined && st.demoJ[h] < st.turn)) { delete st.demo[h]; delete st.demoJ[h]; this.inc('日军修复破坏'); } else if (this.control(h) === 'J' && st.demoJ[h] === undefined) st.demoJ[h] = st.turn; } }
      const u146 = this.unit('C146');
      if (st.turn === 3 && u146 && isHex(u146.loc)) { u146.loc = 'WITHDRAWN'; this.index(); this.say('第146/147师撤出战场', 'C'); }
      const r = this.end_turn_checks();
      if (r || st.turn >= (SCN(st) ? SCN(st).last : 21)) {
        const v = this.vp();
        st.result = {vp: v, band: r || Game.band(v, st), sudden: !!r, turn: st.turn};
        this.say(`对局结束：${bandText(st.result.band)}（胜利点${v}）`);
      }
      if (st.frames) st.frames.push(this.frame(st.turn));   // 每回合结束一帧：图上部队、日方控制格、胜利点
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
      if (st.ctrl[s] !== 'ai') return this.autoPending() ? 'progress' : 'wait';   // 第三期：防守预设能替人决定的就不等
      const ai = this.ai[s], p = st.pending;
      if (p.kind === 'react') { const c = this.aiDefCard(s, p.opts, p.att.map(i => this.unit(i)), p.target, p.sup); this.resolveReact(c); }
      else if (p.kind === 'loss') { this.st.pending = null; this.alloc(p.ids.map(i => this.unit(i)), p.n, p.why); p.ctx.lossQ.shift(); this.lossStep(p.ctx); }
      else if (p.kind === 'hold') this.resolveHold(ai ? ai.hold(this, p.ctx.defs.map(i => this.unit(i)), p.ctx.target, p.ctx.rr, p) : false);
      else { const us = ai ? ai.advance(this, p.can.map(i => this.unit(i)), p.ctx.target) : [];
        this.resolveAdvance(us.map(u => u.id), p.two && us.length && ai && ai.advance2 ? ai.advance2(this, us, p.ctx.target) : null); }
      return 'progress';
    }
    const ph = this.ph;
    if (!st.entered) { st.entered = true; this.enter(ph); if (st.result) return 'over'; if (!phaseOwner(ph)) { this.next(); } return 'progress'; }
    const o = phaseOwner(ph);
    if (!o) { this.next(); return 'progress'; }
    if (st.ctrl[o] !== 'ai') {   // 整改第三期：没事可做的阶段（每阶段开头查一次）自动跳过，战报记一笔
      const key = st.turn + '/' + st.pi; if (st.idleChk === key) return 'wait';
      st.idleChk = key; const why = this.idleWhy(ph); if (!why) return 'wait';
      this.say(`${PHASE_NAME[phaseKind(ph)] || ph}${this.armyOf(ph) ? `（${this.armyOf(ph)}）` : ''}：${why}，自动跳过`, o); this.next(); return 'progress';
    }
    if (st.cards && st.aiCardPh !== st.turn + ph) { st.aiCardPh = st.turn + ph; this.aiNowCards(o); }
    const ai = this.ai[o]; const k = phaseKind(ph); this.index();
    if (k === 'C-setup') this.endSetup();   // 电脑中方不改部署
    else if (k === 'J-res') ai.reserves(this);
    else if (k === 'C-act') ai.activate(this, st.orders);
    else if (k === 'J-move') ai.move(this, this.armyOf(ph));
    else if (k === 'C-react') ai.react(this);
    else if (k === 'C-move') ai.move(this);
    else if (k === 'J-combat') { if (ai.combatStep(this, this.armyOf(ph))) return 'progress'; }
    else if (k === 'C-combat') { if (ai.combatStep(this)) return 'progress'; }
    this.index(); this.next(); return 'progress';
  }
  /* 真人的这个阶段有没有事可做；没有就返回原因（只在经典版第二期规则下用，卡牌版留着出牌的机会） */
  idleWhy(ph) {
    if (!this.p2() || this.st.pending) return null;
    const k = phaseKind(ph), st = this.st; this.index();
    const C = st.units.filter(u => u.side === 'C' && ground(u) && onMap(u));
    if (k === 'C-act') return C.some(u => !u.active && this.activateCost(u) <= st.orders) ? null : st.orders ? '没有要激活的部队' : '没有调令';
    if (k === 'C-react') return C.some(u => Object.keys(this.moveOptions(u)).length) ? null : '没有部队能反应';
    if (k === 'J-combat' || k === 'C-combat') {
      const side = k[0], foes = new Set(st.units.filter(u => u.side !== side && ground(u) && onMap(u)).map(u => u.loc));
      for (const h of foes) if (this.attackers(side, h).length) return null;
      return '没有能打的目标';
    }
    return null;
  }
  /* 整改第三期·防守预设：坚守 ask（每次问）/ fort（要塞和城市坚守，守得住才守；别处撤退）/ never；扣步 ask / auto（按电脑的办法分摊）。
     不改规则，只替真人做本来就要做的决定，让对方不用干等。任一方随时可改，不算一步、不能撤销。 */
  autoOf(side) { const a = this.st.auto && this.st.auto[side]; return {hold: (a && a.hold) || 'ask', loss: (a && a.loss) || 'ask'}; }
  doAuto(side, hold, loss) {
    if (side !== 'J' && side !== 'C') return '只有对局双方能设防守预设';
    if (!['ask', 'fort', 'never'].includes(hold) || !['ask', 'auto'].includes(loss)) return '预设不对';
    (this.st.auto = this.st.auto || {})[side] = {hold, loss};
    this.autoPending(); return null;
  }
  holdAuto(p) {
    const m = this.autoOf(p.side).hold; if (m === 'ask' || p.fast) return null;
    if (m === 'never' || !p.can) return false;
    const t = p.ctx.target, live = p.ctx.defs.map(i => this.unit(i)).filter(u => u && u.loc === t);
    return (CITY.has(t) || t in FORT) && live.reduce((s, u) => s + u.steps, 0) > p.ctx.rr;   // 坚守后还剩兵才守
  }
  autoPending() {
    const p = this.st.pending; if (!p || this.st.ctrl[p.side] === 'ai') return false;
    if (p.kind === 'hold') { const d = this.holdAuto(p); if (d === null) return false; if (!d) this.say(`按防守预设撤退`, p.side); this.resolveHold(d); return true; }
    if (p.kind === 'loss' && this.autoOf(p.side).loss === 'auto') {
      this.st.pending = null; this.alloc(p.ids.map(i => this.unit(i)), p.n, p.why); p.ctx.lossQ.shift(); this.lossStep(p.ctx); return true;
    }
    return false;
  }
  run(limit = 100000) { let r; while (limit-- > 0 && (r = this.step()) === 'progress'); return r; }

  /* ================= 玩家操作 ================= */
  /* 每个操作先查合法性；不合法返回中文原因字符串，合法就执行并返回 null。 */
  canAct(side) { return this.owner() === side && !this.st.result; }
  moveOptions(u) {   // 陈诚弃守武汉以后，中方部队不能再开进武汉三镇（免得撤出换了分又开回去；打回来可以）
    const o = this._moveOptions(u);
    if (u && u.side === 'C' && this.st.abandoned) for (const w of WUHAN) delete o[w];
    return o;
  }
  _moveOptions(u) {
    // 返回 {hex: {cost, how}}；how: move / rail / river / enter
    const st = this.st, ph = this.ph, k = phaseKind(ph), out = {};
    this.index();
    if (st.pending || !u) return out;
    if (!ground(u)) return this.sup() ? this.supMoveOptions(u) : out;
    if (k === 'C-setup') { for (const h of this.deployOptions(u)) out[h] = {cost: 0, how: 'deploy'}; return out; }
    if (u.side === 'J' && k === 'J-move' && u.army === this.armyOf(ph) && !u.moved) {
      if (u.loc === 'C') { for (const h of C_ENTRY) if (this.stack_ok(h, u.steps, 1) && !this.occ(h, 'C').length) out[h] = {cost: 0, how: 'enter'}; return out; }
      if (u.loc === 'D') { const gar = this.p5() && rootId(u) === 'J116' && !st.res.r116; this.riverDests(u).forEach(h => { if (!gar || dist(h, '3721') <= 1) out[h] = {cost: 0, how: 'river'}; }); return out; }
      if (!onMap(u)) return out;
      const garrison = rootId(u) === 'J116' && !st.res.r116;
      const rm = this.reach(u, null, false, st.infil === u.id ? this.infilZoc() : null);   // 冈村·寻隙穿插：侦察区里的空格不算中方控制区
      for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1) && (!garrison || dist(h, '3721') <= 1)) out[h] = {cost: c, how: 'move'};
      if (!garrison && this.bankOpen(u.loc)) this.riverDests(u).forEach(h => { if (!out[h] && h !== u.loc) out[h] = {cost: 0, how: 'river'}; });
      return out;
    }
    if (u.side === 'C' && onMap(u) && k === 'C-act' && st.redeploy > 0 && !u.moved && bank_side(u.loc) === 'N') {   // 李宗仁·判断敌情：江北部队重新部署
      const ez = this.zoc('J'); if (ez.has(u.loc)) return out;
      for (const [h, c] of this.reach(u, null, false, ez)) if (h !== u.loc && !ez.has(h) && this.stack_ok(h, u.steps, 1)) out[h] = {cost: c, how: 'redeploy'};
      return out;
    }
    if (u.side === 'C' && onMap(u) && u.active && !u.moved && !u.reacted) {
      if (k === 'C-react') {
        const isR = this.ord() && st.resv === u.id;   // 机动预备队：全移动力、可坐火车、不占2支名额
        if ((st.reactN >= 2 && !isR) || u.loc === undefined) return out;
        const ez = this.zoc('J'); if (ez.has(u.loc) || eff(u) < 1) return out;
        if (!this.supply('C').has(u.loc)) return out;
        const rm = this.reach(u, isR ? null : 3, true, ez);
        for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1)) out[h] = {cost: c, how: 'react'};
        if (isR && st.rail_cap >= u.steps && railOf(u.loc).size) for (const h of this.railReach(u, ez)) if (!out[h] && this.stack_ok(h, u.steps, 1) && this.crossOK(u, h)) out[h] = {cost: 0, how: 'rrail'};
        return out;
      }
      if (k === 'C-move') {
        const ez = this.zoc('J'); const rm = this.reach(u, null, false, ez);
        for (const [h, c] of rm) if (h !== u.loc && this.stack_ok(h, u.steps, 1)) out[h] = {cost: c, how: 'move'};
        if (st.rail_cap >= u.steps && railOf(u.loc).size) for (const h of this.railReach(u, ez)) if (!out[h] && this.stack_ok(h, u.steps, 1) && this.crossOK(u, h)) out[h] = {cost: 0, how: 'rail'};
        for (const h of this.ferryDests(u, ez)) if (!out[h]) out[h] = {cost: u.m, how: 'ferry'};
        return out;
      }
    }
    return out;
  }
  /* 经典版加强·渡江：沿江格的中方部队，整个移动阶段渡到对岸相邻的沿江格；那段江还没被日舰打通、对岸没有日军、出发格不在日军控制区 */
  ferryDests(u, ez) {
    if (!this.c2() || u.side !== 'C' || !BANK[u.loc] || u.moved || (ez || this.zoc('J')).has(u.loc)) return [];
    const op = this.segs_open(), out = [];
    for (const n of nbrs(u.loc)) { const sg = YANGTZE.get(ekey(u.loc, n)); if (sg && !op.has(sg) && BANK[n] && !this.occ(n, 'J').length && this.stack_ok(n, u.steps, 1)) out.push(n); }
    return out;
  }
  riverDests(u) {
    const st = this.st; if (st.river_cap < u.steps || u.dg) return [];
    const opened = this.segs_open(), out = [], G = ground(u), SP = this.sup();
    for (const [h, segs] of Object.entries(BANK)) {
      if (![...segs].some(s => opened.has(s)) || this.occ(h, 'C').length || !this.stack_ok(h, u.steps, G ? 1 : 0)) continue;
      if (this.control(h) !== 'J') {
        if (!G) continue;   // 支援算子不能自己登陆
        if (SP ? !this.shipIn(h) : st.fleets <= 0) continue;   // 支援算子版：在中方控制的沿江格登陆，这个江段要有日舰
      }
      out.push(h);
    }
    return out;
  }
  railReach(u, ez) {
    if (u.dg) return [];
    const seen = new Set([u.loc]), stck = [u.loc];
    while (stck.length) { const x = stck.pop(); for (const y of railOf(x)) { if (seen.has(y) || this.occ(y, 'J').length || ez.has(y)) continue; seen.add(y); stck.push(y); } }
    seen.delete(u.loc); return this.p5() ? [...seen].filter(h => land(h)) : [...seen];   // 铁路穿过的水格不能当目的地
  }
  /* 江上运输（ai.py 的 river 去掉选点部分） */
  riverMove(u, h) {
    const st = this.st, P5 = this.p5(); if (P5) this.index();
    const landed = this.control(h) !== 'J' || (P5 && this.occ(h, 'J').some(x => x.landed)), frm = u.loc;   // 第5条：同一格后上岸的部队也算登陆
    u.loc = h; this.index(); u.moved = true; u.landed = landed;
    if (isHex(frm)) st.moves.push([frm, h, 'J', 'river', u.id]);
    st.ctl[h] = 'J'; st.river_cap -= u.steps; this.inc('江上运输步', u.steps);
    if (landed) this.inc('登陆');
    if (this.sup()) this.capture('J', h);
    else for (const s of st.units) if (s.side === 'J' && !ground(s) && ((s.loc === 'D' && s.follow === null && (!P5 || frm === 'D')) || (s.follow === u.id && s.loc === frm))) { s.loc = h; s.follow = u.id; }
    this.auto_activate(); this.check_events();
    this.say(`${u.name}江上运输到${TOWNS[h] || h}${landed ? '（登陆）' : ''}`, 'J');
  }
  doMove(side, id, h) {
    if (!this.canAct(side)) return '现在不是你操作的时候';
    const u = this.unit(id); if (!u || u.side !== side) return '不是你的部队';
    const o = this.moveOptions(u)[h]; if (!o) return '这一格去不了';
    if (!ground(u)) return this.doSupMove(u, h, o);
    if (o.how === 'deploy') { u.loc = h; this.index(); return null; }   // 开局部署：不算移动，不写战报（日方此时看不到）
    if (o.how === 'enter') { u.loc = h; for (const s of this.st.units) if (s.follow === u.id && s.loc === 'C') s.loc = h; this.index(); this.st.ctl[h] = 'J'; this.say(`${u.name}从C框进入${h}`, 'J'); return null; }
    if (o.how === 'river') { this.riverMove(u, h); return null; }
    if (o.how === 'rail' || o.how === 'rrail') {
      const cross = this.crossCost(u, h); if (cross) { this.st.orders -= cross; this.inc('跨江调动'); this.inc('调令使用', cross); }
      this.move(u, h, 'rail'); this.st.rail_cap -= u.steps; this.inc('铁路运输步', u.steps);
      if (o.how === 'rrail') { u.reacted = true; this.inc('预备队反应'); }
      this.say(`${u.name}${o.how === 'rrail' ? '（预备队）' : ''}铁路运输到${TOWNS[h] || h}${cross ? '（跨江，花1张调令）' : ''}`, 'C'); return null; }
    if (o.how === 'react') { this.move(u, h, 'react'); u.reacted = true; const R = this.ord() && this.st.resv === u.id; if (!R) this.st.reactN += 1; this.inc(R ? '预备队反应' : '反应'); this.say(`${u.name}${R ? '（预备队）' : ''}反应移动到${pname(h)}`, 'C'); return null; }
    if (o.how === 'ferry') { this.move(u, h, 'ferry'); this.inc('渡江'); this.say(`${u.name}渡江到${pname(h)}`, 'C'); return null; }
    if (o.how === 'redeploy') { this.move(u, h, 'redeploy'); u.active = true; this.st.redeploy -= 1; this.useSkill('lizongren'); this.inc('判断敌情部署'); this.say(`李宗仁判断敌情：${u.name}重新部署到${pname(h)}`, 'C'); return null; }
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
    if (p.hit || c.hit) p.hit = true;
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
    const s = this.unit(sid), ph = this.ph; if (!s || ground(s) || s.used || this.st.pending || (s.kind === 'HQ' && s.moved) || this.sup()) return [];   // 司令部每回合挪1次
    if (s.side === 'C') { if (phaseKind(ph) !== 'C-move' || !onMap(s)) return [];   // 中方炮兵团：中方移动阶段配属给3格内的部队
      return this.st.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && !u.dg && dist(u.loc, s.loc) <= 3).map(u => u.id); }
    if (phaseKind(ph) !== 'J-move' || s.army !== this.armyOf(ph)) return [];
    const mine = this.st.units.filter(u => u.side === 'J' && ground(u) && u.army === s.army && onMap(u));
    if (s.loc === 'C') return mine.filter(u => dist(u.loc, '3906') <= 3).map(u => u.id);
    if (!onMap(s)) return [];
    return mine.filter(u => dist(u.loc, s.loc) <= 3).map(u => u.id);
  }
  doAttach(side, sid, uid) {
    if (!this.canAct(side) || this.unit(sid)?.side !== side) return '现在不能动支援标记';
    if (!this.supportOptions(sid).includes(uid)) return '支援标记只能跟随3格以内的本军部队';
    const s = this.unit(sid), u = this.unit(uid); s.loc = u.loc; s.follow = u.id; s.moved = true;
    this.say(`${s.name}跟随${u.name}`, side); return null;
  }
  activateCost(u) { return ((u.group === 3 || u.group === 9) ? 2 : 1) + (this.lead() && !this.inCmd(u) ? 1 : 0); }   // 不在司令部指挥半径内多花1张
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
  doRecon(side, h) {
    if (!this.enh() || !this.canAct(side) || side !== 'J' || phaseKind(this.ph) !== 'J-res') return '现在不能派侦察';
    if (h && !isHex(h)) return '选一个格'; this.st.reconAt = h || null; return null;
  }
  doIntercept(side, h) {
    if (!this.enh() || !this.canAct(side) || side !== 'C' || phaseKind(this.ph) !== 'C-act') return '现在不能派志愿队';
    if (h && !isHex(h)) return '选一个格'; this.st.icptAt = h || null; return null;
  }
  doBlockade(side, n) {
    if (!this.canAct(side) || side !== 'J' || phaseKind(this.ph) !== 'J-res') return '现在不能定封锁';
    this.st.blk = Math.max(0, Math.min(2, n | 0)); return null;
  }
  attackers(side, target) {
    const st = this.st, k = phaseKind(this.ph); this.index();
    if (st.pending) return [];
    if (!this.occ(target, other(side)).length) return [];
    if (side === 'C' && k === 'C-react') return this.rxAttackers(target);   // 反登陆 / 攻势区
    return st.units.filter(u => u.side === side && ground(u) && onMap(u) && dist(u.loc, target) === 1 && !yz(u.loc, target) &&
      (side === 'J' ? (!u.fought && k === 'J-combat' && u.army === this.armyOf(this.ph) && !this.landBar(u, target)) : (k === 'C-combat' && u.active && !u.reacted && (!u.fought || u.pursue === st.turn) && u.tired !== st.turn)));
  }
  /* 第二期：登陆当回合不能进攻要塞格（先上岸站稳，下回合再攻坚；中方有一次反应和一次移动可以增援） */
  landBar(u, target) { return this.p2() && u.side === 'J' && !!u.landed && target in FORT; }
  supportAvail(side, atk, h) {
    if (this.sup()) return this.supAvail(side, atk, h);
    // 能用的支援：{air: 最多几点, art:[ids], tnk:[ids], eng:[ids], nav: bool}
    const st = this.st, mtn = TERR[h] === 'm', out = {air: Math.min(st.air[side], mtn ? 1 : (CAL.airAtk || 2)), art: [], tnk: [], eng: [], nav: false, guns: []};
    if (side === 'C' && phaseKind(this.ph) === 'C-react') { out.air = 0; return out; }
    if (this.enh()) out.guns = st.units.filter(s => s.side === side && this.gunReady(s, h)).map(s => s.id);
    if (side === 'C') { if (this.ord()) { out.cto = st.orders > 0 && !atk.some(u => u.fought && u.pursue === st.turn); out.chase = atk.some(u => u.fought && u.pursue === st.turn); } return out; }
    out.cmd = !this.lead() || atk.some(u => this.inCmd(u));
    if (!out.cmd) { out.air = 0; out.guns = []; }   // 不在司令部指挥半径内：没有炮兵和航空支援
    out.hata = this.hataOK(atk);
    const locs = new Set(atk.map(u => u.loc));
    const mk = st.units.filter(s => s.side === 'J' && !ground(s) && locs.has(s.loc) && !s.used);
    out.art = mk.filter(s => s.kind === 'ART' && !(TERR[s.loc] === 'm' && !roadOf(s.loc).size)).slice(0, 2).map(s => s.id);
    out.tnk = mk.filter(s => s.kind === 'TNK' && !CITY.has(h) && ((TERR[h] === 'p' && TERR[s.loc] === 'p') || roadOf(s.loc).has(h))).slice(0, 1).map(s => s.id);
    out.eng = mk.filter(s => s.kind === 'ENG').slice(0, 1).map(s => s.id);
    out.nav = this.bankOpen(h) && st.fleets_free > 0 && out.cmd;
    if (this.enh()) out.art = [];   // 重炮改成火力（上面的 guns），不再移栏
    return out;
  }
  buildSup(side, atk, h, choice) {
    if (this.sup()) return this.supBuild(side, atk, h, choice);
    const av = this.supportAvail(side, atk, h), sup = {}, used = [];
    const air = Math.max(0, Math.min(av.air, choice.air | 0)); if (air) sup.air_a = air;
    const art = av.art.filter(i => (choice.art || []).includes(i)); if (art.length) { sup.art = art.length; used.push(...art); }
    const tnk = av.tnk.filter(i => (choice.tnk || []).includes(i)); if (tnk.length) { sup.tnk = 1; used.push(...tnk); }
    const eng = av.eng.filter(i => (choice.eng || []).includes(i)); if (eng.length) { sup.eng = 1; used.push(...eng); }
    const guns = av.guns.filter(i => (choice.guns || []).includes(i));
    if (guns.length) { sup.gunF = guns.reduce((s, i) => s + this.unit(i).fire, 0); const hv = guns.filter(i => this.unit(i).heavy).length; if (hv) sup.art = hv; used.push(...guns); }
    if (av.nav && choice.nav) sup.nav_a = 1;
    if (av.cto && choice.cto) sup.cto = 1;
    if (av.chase) sup.chase = 1;
    if (av.hata && choice.hata !== false) sup.hata = 1;
    if (side === 'C' && phaseKind(this.ph) === 'C-react') sup.rx = this.rxKind(h);
    return {sup, used};
  }
  preview(side, target, ids, choice = {}) {
    const all = this.attackers(side, target), atk = all.filter(u => ids.includes(u.id));
    if (!atk.length) return null;
    const {sup} = this.buildSup(side, atk, target, choice);
    if (choice.card) sup.cardA = choice.card;
    if (this.sup()) this.supPlan(side, target, sup);   // 预览也算上守方自动支援和中方拦截
    else if (this.p5()) { const n = this.defAirN(other(side), target); sup.air_d = n; return Object.assign(this.odds(atk, target, sup), {sup, dAir: n}); }   // 第5条：预览和掷骰同一套算法，守方飞机算在里面
    return Object.assign(this.odds(atk, target, sup), {sup});
  }
  doAttack(side, target, ids, choice = {}) {
    if (!this.canAct(side)) return '现在不是你进攻的时候';
    const all = this.attackers(side, target), atk = all.filter(u => ids.includes(u.id));
    if (!atk.length) return '先选进攻的部队';
    const {sup, used} = this.buildSup(side, atk, target, choice);
    if (this.sup()) {
      this.supPlan(side, target, sup);
      if (this.odds(atk, target, sup).fin < 0) return '比例低于1:2，不能进攻';
      this.supCommit(side, target, sup); this.attack(atk, target, sup); return null;
    }
    const dN = this.p5() ? this.defAirN(other(side), target) : 0;
    const o = this.odds(atk, target, dN ? Object.assign({}, sup, {air_d: dN}) : sup); if (o.fin < 0) return dN ? '算上对方飞机助守，比例低于1:2，不能进攻' : '比例低于1:2，不能进攻';
    this.st.air[side] -= sup.air_a || 0; if (sup.nav_a) this.st.fleets_free -= 1;
    used.forEach(i => this.unit(i).used = true);
    sup.air_d = this.defAir(other(side), target); sup.nav_d = 0;
    if (choice.card) { if (!this.cardOptions(side, 'att', atk, target, sup).includes(choice.card)) return '这张牌不能用在这场战斗'; this.useCard(side, choice.card, sup, 'cardA'); }
    this.attack(atk, target, sup); return null;
  }
  doLoss(side, id) { const p = this.st.pending; if (!p || p.kind !== 'loss' || p.side !== side) return '没有要扣的步数'; if (!p.ids.includes(id)) return '只能从参战的这几个算子里扣'; this.resolveLoss(id); return null; }
  doHold(side, yes) { if (!this.st.pending || this.st.pending.kind !== 'hold' || this.st.pending.side !== side) return '没有要决定的坚守'; this.resolveHold(yes === 'fast' ? 'fast' : !!yes); return null; }
  doAdvance(side, ids, h2) { if (!this.st.pending || this.st.pending.kind !== 'advance' || this.st.pending.side !== side) return '没有要决定的推进'; this.resolveAdvance(ids, h2); return null; }

  /* ================= 增强版重做：支援算子 ================= */
  sup() { return !!(this.st.opts && this.st.opts.sup); }
  /* 经典版加强（12-12 群测反馈）：溯江攻势、火力优势、突破、加栏上限4、国军渡江 */
  c2() { return !!(this.st.opts && this.st.opts.c2) && this.st.ver === 'classic' && !this.sup() && !this.enh(); }
  /* 整改第二期（12-12 双人对战）：放开反击、登陆当回合不能打要塞、城与时间为主的计分、开局部署、让分。只在经典版加强上再开；旧存档没有这项，照旧 */
  p2() { return !!(P2R && this.st.opts && this.st.opts.p2) && this.c2(); }
  /* 自战复盘修正（12-12）：日军补充不补死部队、预览算守方航空、江段从下游依次打通、同格后续登陆也算登陆、116增援不进国军格、计分改成鼓励日军进攻 */
  p5() { return !!(P5R && this.st.opts && this.st.opts.p5) && this.p2(); }
  p6() { return !!(P6R && this.st.opts && this.st.opts.p6) && this.p5(); }
  airCap(h) { return TERR[h] === 'm' ? 1 : (CAL.supAir || 2); }   // 山地格的战斗最多1架，其他2架
  keyHex(h) { const sc = SCN(this.st); return h in (sc ? sc.vp : VP) || h in FORT || WUHAN.includes(h); }
  /* 支援算子 s 能不能加进 h 的战斗；us＝己方参战的地面部队（防守时是守军） */
  supIn(s, h, us) {
    if (!onMap(s) || s.used || !s.fire) return false;
    const k = s.kind, road = x => roadOf(x).size > 0;
    if (k === 'ART') return dist(s.loc, h) <= 1 && !(s.heavy && TERR[s.loc] === 'm' && !road(s.loc));   // 炮：相邻；重炮在不通公路的山地不能用
    if (k === 'TNK') return us.some(u => u.loc === s.loc) && !CITY.has(h) && (TERR[h] === 'p' || road(h)) && (TERR[s.loc] === 'p' || road(s.loc));   // 同格，平原或公路，打城市无效
    if (k === 'ENG') return us.some(u => u.loc === s.loc);
    if (k === 'AIR') return dist(s.loc, h) <= (s.rng || 16) && this.control(s.loc) === s.side;
    if (k === 'NAV') {
      const a = BANK[s.loc], b = BANK[h]; if (!a || !b) return false;
      const op = this.segs_open(); if (![...a].some(x => op.has(x) && b.has(x))) return false;   // 本江段沿岸格
      return !(h in FORT && this.st.units.some(f => f.kind === 'FG' && onMap(f) && f.cover.includes(h)));   // 要塞炮还在：日舰不能打这座要塞
    }
    return false;
  }
  supAvail(side, atk, h) {
    const st = this.st, out = {air: this.airCap(h), art: [], tnk: [], eng: [], nav: false, guns: [], cmd: true};
    if (side === 'C' && phaseKind(this.ph) === 'C-react') { out.air = 0; return out; }
    out.guns = st.units.filter(s => s.side === side && !ground(s) && s.kind !== 'FG' && this.supIn(s, h, atk)).map(s => s.id);
    if (side === 'C' && this.ord()) { out.cto = st.orders > 0 && !atk.some(u => u.fought && u.pursue === st.turn); out.chase = atk.some(u => u.fought && u.pursue === st.turn); }
    return out;
  }
  // choice.guns＝选中的支援算子；choice.air（几架）/ choice.nav（要舰艇）给电脑用，从可用的里自动补
  supBuild(side, atk, h, choice) {
    const av = this.supAvail(side, atk, h), sup = {}, U = i => this.unit(i);
    let ids = av.guns.filter(i => (choice.guns || []).includes(i));
    const free = kind => av.guns.filter(i => U(i).kind === kind && !ids.includes(i));
    if (choice.air && !ids.some(i => U(i).kind === 'AIR')) ids = ids.concat(free('AIR').slice(0, choice.air | 0));
    if (choice.nav && !ids.some(i => U(i).kind === 'NAV')) ids = ids.concat(free('NAV').slice(0, 1));
    let pl = 0; ids = ids.filter(i => U(i).kind !== 'AIR' || ++pl <= av.air);
    if (ids.length) { sup.ids = ids; sup.fA = ids.reduce((t, i) => t + U(i).fire, 0); }
    if (ids.some(i => U(i).kind === 'ENG')) sup.eng = 1;   // 工兵：取消隔河左移
    if (ids.some(i => U(i).gas)) sup.gas = 1;
    if (av.cto && choice.cto) sup.cto = 1;
    if (av.chase) sup.chase = 1;
    return {sup, used: ids.slice()};
  }
  /* 守方支援自动加入（按支援力从大到小，加到守军自身防御力为止；毒气不用于防守）；中方飞机自动拦截打要点的日机。只算不改状态 */
  supPlan(side, target, sup) {
    const dside = other(side), defs = this.occ(target, dside), U = i => this.unit(i);
    const D0 = Math.ceil(defs.reduce((t, u) => t + u.d * eff(u), 0)), cap = this.airCap(target);
    const cand = this.st.units.filter(s => s.side === dside && !ground(s) && !s.gas && s.kind !== 'FG' && this.supIn(s, target, defs)).sort((a, b) => b.fire - a.fire || (a.id < b.id ? -1 : 1));
    const dIds = []; let fD = 0, pl = 0;
    for (const s of cand) { if (fD >= D0) break; if (s.kind === 'AIR' && ++pl > cap) continue; dIds.push(s.id); fD += s.fire; }
    sup.ids0 = (sup.ids || []).slice(); sup.dIds0 = dIds.slice(); sup.icp = [];
    if (this.keyHex(target)) {
      const jl = side === 'J' ? (sup.ids || []) : dIds;
      for (const c of this.st.units) {
        if (c.side !== 'C' || c.kind !== 'AIR' || !onMap(c) || c.used || dist(c.loc, target) > (c.rng || 14)) continue;
        const j = jl.find(i => U(i).kind === 'AIR'); if (!j) break;
        jl.splice(jl.indexOf(j), 1); sup.icp.push([c.id, j]);
      }
    }
    sup.dIds = dIds; sup.fD = dIds.reduce((t, i) => t + U(i).fire, 0);
    sup.fA = (sup.ids || []).reduce((t, i) => t + U(i).fire, 0);
    if (!sup.icp.length) delete sup.icp;
    return sup;
  }
  supCommit(side, target, sup) {
    const st = this.st, U = i => this.unit(i), all = (sup.ids0 || []).concat(sup.dIds0 || []);
    all.forEach(i => U(i).used = true);
    for (const [c, j] of sup.icp || []) { U(c).used = true; this.inc('中方拦截'); this.say(`${U(c).name}拦截日机，这架日机本次作废`, 'C'); }
    if (sup.gas) { st.gasVP = (st.gasVP || 0) + 1; this.inc('毒气'); this.say('日军使用毒气（日方胜利点−1）', 'J'); }
    if (all.some(i => U(i).kind === 'AIR' && U(i).side === 'J')) {   // 日机飞到哪，周围2格的中方部队自动翻开
      st.recon = st.recon || {}; const r = new Set(st.recon.J || []);
      const [c0, r0] = cr(target); for (let c = c0 - 2; c <= c0 + 2; c++) for (let rr = r0 - 3; rr <= r0 + 3; rr++) { if (c < 0 || rr < 0 || c >= NC || rr >= NR) continue; const h = hid(c, rr); if (dist(h, target) <= 2) r.add(h); }
      st.recon.J = [...r];
    }
    for (const i of all) this.inc('支援:' + (U(i).tag || U(i).name));
    this.airSync();
  }
  airSync() { const n = side => this.st.units.filter(s => s.side === side && s.kind === 'AIR' && onMap(s) && !s.used).length; this.st.air = {J: n('J'), C: n('C')}; }
  /* 整备：每回合开始日机全部可用（雨天一半，离中方近的先），中方按回合表（第1–8回合每回合1架，之后单数回合1架，雨天不飞），离日军近的那架先 */
  supReady() {
    const st = this.st, locs = side => st.units.filter(u => u.side === side && ground(u) && onMap(u)).map(u => u.loc);
    const near = (h, L) => { let d = 99; for (const x of L) d = Math.min(d, dist(x, h)); return d; };
    const cl = locs('C'), jl = locs('J');
    const J = st.units.filter(s => s.side === 'J' && s.kind === 'AIR' && onMap(s)).sort((a, b) => near(a.loc, cl) - near(b.loc, cl) || (a.id < b.id ? -1 : 1));
    const nJ = st.rain ? Math.floor(J.length / 2) : J.length; J.forEach((s, i) => s.used = i >= nJ);
    const C = st.units.filter(s => s.side === 'C' && s.kind === 'AIR' && onMap(s)).sort((a, b) => near(a.loc, jl) - near(b.loc, jl) || (a.id < b.id ? -1 : 1));
    let nC = st.turn <= 8 ? 1 : (st.turn % 2 ? 1 : 0); if (st.rain) nC = Math.floor(nC / 2);
    C.forEach((s, i) => s.used = i >= nC);
    this.airSync();
  }
  /* 封锁：预备与封锁阶段定几架（0–2），支援分配时翻面，中方本回合铁路运量每架−2步。
     不限距离：图上的铁路（平汉、粤汉）离安庆30格，近距支援的16格够不着；史实里炸铁路的是航程远的中型轰炸机 */
  supBlockade() {
    const st = this.st, want = st.ctrl.J === 'ai' ? st.opts.jair_blockade : st.blk;
    const ready = st.units.filter(s => s.side === 'J' && s.kind === 'AIR' && onMap(s) && !s.used);
    const n = Math.max(0, Math.min(want | 0, 2, ready.length));
    ready.slice(ready.length - n).forEach(s => s.used = true);
    st.blk = n; st.rail_cap = Math.max(0, 6 - 2 * n);
    if (n) { this.inc('航空封锁', n); this.say(`日机${n}架封锁铁路，中方本回合铁路运量${st.rail_cap}步`, 'J'); }
    this.airSync();
  }
  shipIn(h) { const op = this.segs_open(), b = BANK[h]; return !!b && this.st.units.some(s => s.kind === 'NAV' && onMap(s) && BANK[s.loc] && [...BANK[s.loc]].some(x => op.has(x) && b.has(x))); }
  /* 扫雷：阻塞线在上回合或更早突破、紧下游江段已通、里面有日舰，回合结束时扫清，下一回合上游那段打通 */
  sweep() {
    const st = this.st; st.swept = st.swept || {}; const op = this.segs_open();
    BLOCKS.forEach(([nm], i) => {
      if (st.swept[nm] !== undefined || st.breach[nm] === undefined || st.breach[nm] >= st.turn || !op.has(i + 1)) return;
      if (!st.units.some(s => s.kind === 'NAV' && onMap(s) && BANK[s.loc] && BANK[s.loc].has(i + 1))) return;
      st.swept[nm] = st.turn; this.inc('扫雷'); this.say(`日舰扫清${nm}一带的水雷，第${st.turn + 1}回合起上游江段打通`, 'J');
    });
  }
  supMoveOptions(s) {
    const st = this.st, k = phaseKind(this.ph), out = {};
    if (st.pending || s.moved || s.kind === 'FG' || s.kind === 'HQ') return out;
    if (s.kind === 'AIR') {   // 转场：日方预备与封锁阶段，到有补给的己方机场
      if (s.side !== 'J' || k !== 'J-res' || !onMap(s)) return out;
      const sp = this.supply('J');
      for (const h of JFIELDS) if (h !== s.loc && this.control(h) === 'J' && sp.has(h)) out[h] = {cost: 0, how: 'rebase'};
      return out;
    }
    if (s.kind === 'NAV') {   // 第11军移动阶段沿已打通的江段航行，距离不限
      if (k !== 'J-move' || this.armyOf(this.ph) !== '11军' || !onMap(s)) return out;
      const op = this.segs_open();
      for (const [h, segs] of Object.entries(BANK)) if (h !== s.loc && [...segs].some(x => op.has(x)) && !this.occ(h, 'C').length) out[h] = {cost: 0, how: 'sail'};
      return out;
    }
    if (s.side === 'J') {   // 炮兵、战车、工兵：本军移动阶段像部队一样走（不占堆叠）
      if (k !== 'J-move' || s.army !== this.armyOf(this.ph)) return out;
      if (s.loc === 'C') { for (const h of C_ENTRY) if (!this.occ(h, 'C').length) out[h] = {cost: 0, how: 'enter'}; return out; }
      if (s.loc === 'D') { this.riverDests(s).forEach(h => out[h] = {cost: 0, how: 'river'}); return out; }
      if (!onMap(s)) return out;
      for (const [h, c] of this.reach(s)) if (h !== s.loc) out[h] = {cost: c, how: 'move'};
      if (this.bankOpen(s.loc)) this.riverDests(s).forEach(h => { if (!out[h] && h !== s.loc) out[h] = {cost: 0, how: 'river'}; });
      return out;
    }
    if (k !== 'C-move' || !onMap(s)) return out;   // 中方炮兵团：中方移动阶段，可坐火车（占1步运量）
    const ez = this.zoc('J');
    for (const [h, c] of this.reach(s, null, false, ez)) if (h !== s.loc) out[h] = {cost: c, how: 'move'};
    if (st.rail_cap >= 1 && railOf(s.loc).size) for (const h of this.railReach(s, ez)) if (!out[h] && this.crossOK(s, h)) out[h] = {cost: 0, how: 'rail'};
    return out;
  }
  doSupMove(s, h, o) {
    const st = this.st, frm = s.loc;
    s.loc = h; s.moved = true; this.index();
    if (isHex(frm) && o.how !== 'rebase') st.moves.push([frm, h, s.side, o.how === 'sail' ? 'river' : o.how, s.id]);
    if (o.how === 'rail') {
      const cross = this.crossCost(s, h); if (cross) { st.orders -= cross; this.inc('跨江调动'); this.inc('调令使用', cross); }
      st.rail_cap -= 1; this.inc('铁路运输步', 1);
    }
    const verb = {rebase: '转场到', sail: '驶往', enter: '从C框进入', river: '江上运输到', rail: '铁路运输到', move: '移动到'}[o.how] || '移动到';
    if (o.how !== 'move') this.say(`${s.name}${verb}${pname(h)}`, s.side);
    return null;
  }
  repairTargets(sid) {
    const s = this.unit(sid), st = this.st;
    if (!this.sup() || !s || s.kind !== 'ENG' || s.side !== 'J' || s.used || !onMap(s) || !st.demo || st.pending) return [];
    if (phaseKind(this.ph) !== 'J-move' || s.army !== this.armyOf(this.ph)) return [];
    return Object.keys(st.demo).filter(h => dist(h, s.loc) <= 1);
  }
  doRepair(side, sid, h) {   // 工兵抢修：所在格或相邻格一处被破坏的道路立即修好，工兵翻面（本回合不能再支援）
    if (side !== 'J' || !this.canAct('J')) return '现在不能修路';
    if (!this.repairTargets(sid).includes(h)) return '工兵只能修所在格或相邻格被破坏的道路（本军移动阶段，每回合1次）';
    const st = this.st, s = this.unit(sid); delete st.demo[h]; if (st.demoJ) delete st.demoJ[h]; s.used = true;
    this.inc('工兵修路'); this.say(`${s.name}抢修好${pname(h)}的道路`, 'J'); return null;
  }

  /* ================= 增强规则：炮击（统一火力表） ================= */
  enh() { return !!(this.st.opts && this.st.opts.enh); }
  gunReady(s, h) {   // 这门炮现在能不能打到 h（自己的战斗阶段、没用过、在射程内）
    if (!s.fire || s.used || !onMap(s) || dist(s.loc, h) > s.rng) return false;
    if (s.heavy && TERR[s.loc] === 'm' && !roadOf(s.loc).size) return false;
    const k = phaseKind(this.ph);
    return s.side === 'J' ? k === 'J-combat' && s.army === this.armyOf(this.ph) : k === 'C-combat';
  }
  spotted(side, h) {   // 有己方部队在相邻格，或在己方航空侦察区（3格）内，才看得到
    const r = this.st.recon && this.st.recon[side];   // 格子列表（战争迷雾也用它揭开正面）
    return (r && r.includes(h)) || nbrs(h).some(n => this.occ(n, side).length > 0);
  }
  fireAvail(side, h) {
    const st = this.st, out = {guns: [], nav: false, air: 0};
    if (!this.enh()) return out;
    out.air = phaseKind(this.ph) === (side === 'J' ? 'J-combat' : 'C-combat') ? st.air[side] : 0;
    out.guns = st.units.filter(s => s.side === side && this.gunReady(s, h)).map(s => s.id);
    out.nav = side === 'J' && phaseKind(this.ph) === 'J-combat' && this.bankOpen(h) && st.fleets_free > 0;
    if (side === 'J' && phaseKind(this.ph) === 'J-combat' && !this.jFireOK(this.armyOf(this.ph), h)) { out.guns = []; out.nav = false; out.air = 0; out.nocmd = true; }   // 目标离本军司令部超过4格
    return out;
  }
  fireTargets(side) {
    if (!this.enh()) return [];
    this.index(); const foe = other(side), out = [];
    for (const [h, l] of this._idx) if (l.length && l[0].side === foe && this.spotted(side, h)) { const a = this.fireAvail(side, h); if (a.guns.length || a.nav || a.air) out.push(h); }
    return out;
  }
  fireCol(fire, h) {
    let c = -1; FIRE_MIN.forEach((v, i) => { if (fire >= v) c = i; });
    const why = [], defs = this.occ(h);
    if (h in FORT && defs.length && defs[0].side === 'C') why.push('要塞'); else if (CITY.has(h)) why.push('城市');
    if (TERR[h] === 'm') why.push('山地');
    return {raw: c, col: c < 0 ? -1 : Math.max(-1, c - why.length), why};
  }
  firePlan(side, h, ids, nav, planes = 0) {
    const av = this.fireAvail(side, h), guns = av.guns.filter(i => (ids || []).includes(i)).map(i => this.unit(i)), nv = !!(nav && av.nav);
    const pl = Math.max(0, Math.min(planes | 0, av.air));
    const fire = guns.reduce((s, x) => s + x.fire, 0) + (nv ? NAVF : 0) + pl * AIRF;
    return Object.assign({fire, guns, nav: nv, planes: pl}, this.fireCol(fire, h));
  }
  /* 苏联志愿队拦截：日机任务的目标在巡逻区3格内时交战一次。掷1–2整批飞机被击退，3–4击退1架，5–6拦不住 */
  intercept(h, planes) {
    const ic = this.st.icpt; if (!this.enh() || !ic || ic.n <= 0 || planes <= 0 || dist(h, ic.h) > 3) return planes;
    ic.n -= 1; const die = 1 + Math.floor(rnd(this.st) * 6), lost = die <= 2 ? planes : die <= 4 ? 1 : 0;
    this.inc('志愿队拦截'); this.inc('拦截击退架次', lost);
    this.st.lastIcpt = {turn: this.st.turn, h, from: ic.h, die, lost, planes, n: ((this.st.lastIcpt && this.st.lastIcpt.n) || 0) + 1};
    this.say(`苏联志愿队在${pname(h)}上空拦截日机：掷${die}，${lost ? `击退${lost}架` : '没能拦住'}`, 'C');
    return planes - lost;
  }
  doBombard(side, h, ids, nav, planes = 0) {
    if (!this.enh()) return '没有开增强规则';
    if (!this.canAct(side) || this.st.pending) return '现在不能炮击';
    if (!/combat/.test(phaseKind(this.ph))) return '只能在自己的战斗阶段炮击';
    this.index();
    if (!this.occ(h, other(side)).length) return '那里没有敌军';
    if (!this.spotted(side, h)) return '看不到目标：要有己方部队在相邻格';
    let p = this.firePlan(side, h, ids, nav, planes);
    if (!p.fire) return '先选炮兵、舰炮或飞机';
    if (p.col < 0) return '火力太小，打不动这里';
    p.guns.forEach(s => s.used = true); if (p.nav) this.st.fleets_free -= 1;
    const kind = p.planes ? (p.guns.length || p.nav ? '炮击与轰炸' : '轰炸') : '炮击';
    if (p.planes) {
      this.st.air[side] -= p.planes; this.inc('轰炸架次', p.planes);
      const left = side === 'J' ? this.intercept(h, p.planes) : p.planes;
      if (left < p.planes) { const fire = p.fire - (p.planes - left) * AIRF; p = Object.assign({}, p, {fire, planes: left}, this.fireCol(fire, h)); }
      if (p.col < 0) { this.say(`${SIDE_NAME[side]}${kind}${pname(h)}：飞机被击退，火力不够，没有效果`, side); this.st.lastFire = {turn: this.st.turn, side, target: h, fire: p.fire, col: -1, die: 0, res: '-', from: [], planes: 0, kind, n: ((this.st.lastFire && this.st.lastFire.n) || 0) + 1}; return null; }
    }
    this.fireAt(side, h, p, p.guns.map(s => s.loc).concat(p.nav ? ['nav'] : []), kind);
    return null;
  }
  fireAt(side, h, p, from, kind) {
    const st = this.st, die = 1 + Math.floor(rnd(st) * 6), r = FIRE_T[die - 1][p.col], defs = this.occ(h).slice();
    if (r === 'L') this.alloc(defs, 1, kind);
    if (r !== '-') defs.forEach(u => { if (u.loc === h && u.steps > 0) u.dg = true; });
    this.inc(kind); if (r !== '-') this.inc(kind + (r === 'L' ? '减步' : '打乱'));
    st.lastFire = {turn: st.turn, side, target: h, fire: p.fire, col: p.col, why: p.why, die, res: r, from, planes: p.planes || 0, kind, Dn: defs.map(u => u.name), n: ((st.lastFire && st.lastFire.n) || 0) + 1};
    (st.fires = st.fires || []).push([st.turn, h, r]); if (st.fires.length > 80) st.fires.splice(0, st.fires.length - 80);
    this.say(`${SIDE_NAME[side]}${kind}${pname(h)}：火力${p.fire}，${FIRE_COLS[p.col]}栏，掷${die}，${FIRE_RES[r]}`, side);
    this.index();
  }
  /* ================= 增强第3步：将领（司令部） ================= */
  ord() { return (this.enh() || this.sup()) && !!this.st.opts.ord; }
  lead() { return this.enh() && !!this.st.opts.lead; }
  hq(lid) { return this.byId['L_' + lid]; }
  hqOn(lid) { const s = this.hq(lid); return !!(s && onMap(s) && !(s.off >= this.st.turn)); }   // 在图上、没有因失守而失效
  hqsOf(side, army) { return this.st.units.filter(s => s.kind === 'HQ' && s.side === side && onMap(s) && !(s.off >= this.st.turn) && (!army || s.army === army)); }
  hqNear(lid, h, r = HQ_R) { const s = this.hq(lid); return this.hqOn(lid) && dist(s.loc, h) <= r; }
  // 主司令部还没到任（冈村第4回合前、第2军还没上图）时，这个军全部算在指挥中（华中派遣军直辖）
  armyUnled(army) { const m = this.hq(army === '2军' ? 'higashikuni' : 'okamura'); return !m || m.loc === 'REIN'; }
  inCmd(u) {
    if (!this.lead() || !u || !ground(u) || !onMap(u)) return true;
    if (u.side === 'J') return this.armyUnled(u.army) || this.hqsOf('J', u.army).some(s => dist(s.loc, u.loc) <= HQ_R);
    return this.hqsOf('C').some(s => dist(s.loc, u.loc) <= HQ_R);
  }
  jFireOK(army, h) { return !this.lead() || this.armyUnled(army) || this.hqsOf('J', army).some(s => dist(s.loc, h) <= HQ_R + 1); }   // 炮击、轰炸目标在本军司令部4格内
  placeHQs() {
    if (!this.lead()) return;
    this.index(); const t = Math.max(1, this.st.turn);
    for (const s of this.st.units) {
      if (s.kind !== 'HQ') continue;
      const L = LBY[s.lid];
      if (s.loc === 'REIN') {
        if (t < s.turn) continue;
        let pool = this.st.units.filter(u => u.side === s.side && ground(u) && onMap(u) && (s.side === 'C' || u.army === s.army));
        if (L.follow && pool.some(u => rootId(u) === L.follow)) pool = pool.filter(u => rootId(u) === L.follow);
        else if (L.group && pool.some(u => u.group === L.group)) pool = pool.filter(u => u.group === L.group);
        if (!pool.length) continue;
        let b = pool[0]; for (const u of pool) if (dist(u.loc, L.at) < dist(b.loc, L.at)) b = u;
        s.loc = b.loc; s.follow = b.id; s.off = 0;
        if (this.st.turn > 0) this.say(`${L.name}到任，${s.tag}司令部设在${pname(b.loc)}`, s.side);
      } else if (onMap(s)) {   // 跟着的部队不在这格了（撤出战场等）：同格有己方部队就改跟它，否则后撤
        const f = s.follow && this.unit(s.follow);
        if (!f || f.loc !== s.loc) this.hqDisplace(s);
      }
    }
  }
  hqDisplace(s, lost = false) {   // 司令部所在格失守、或跟着的部队没了：退到最近的己方部队，本回合和下回合指挥失效
    const from = s.loc, ok = u => u.side === s.side && ground(u) && onMap(u) && u.steps > 0 && (s.side === 'C' || u.army === s.army);
    const same = !lost && this.st.units.find(u => ok(u) && u.loc === from);
    if (same) { s.follow = same.id; return; }
    const us = this.st.units.filter(u => ok(u) && u.loc !== from && !this.occ(u.loc, other(s.side)).length);
    s.follow = null;
    if (!us.length) { s.loc = 'REIN'; s.turn = this.st.turn + 1; this.say(`${s.name}司令部撤离战场`, s.side); return; }
    let b = us[0]; for (const u of us) if (dist(u.loc, from) < dist(b.loc, from)) b = u;
    if (!lost && dist(b.loc, from) <= HQ_R) { s.loc = b.loc; s.follow = b.id; return; }   // 只是跟着的部队没了：转到3格内的友军，指挥不断
    s.loc = b.loc; s.follow = b.id; s.off = this.st.turn + 1; this.inc((s.side === 'J' ? '日方' : '中方') + '司令部后撤');
    this.say(`${s.name}司令部${lost ? '所在格失守' : '失去依托'}，后撤到${pname(b.loc)}，到下回合结束指挥失效`, s.side);
  }
  skillFree(lid) { return this.lead() && !(this.st.lskill && this.st.lskill[lid] === this.st.turn); }
  useSkill(lid) { (this.st.lskill = this.st.lskill || {})[lid] = this.st.turn; this.inc('将领技能:' + LBY[lid].skill.split(' ')[0]); }
  off5() { const t = this.st.turn, B = LBY.baichongxi; return t >= B.arrive && t <= B.until ? 'baichongxi' : 'lizongren'; }   // 第五战区此刻谁当家
  infilZoc() { const z = this.zoc('C'), r = new Set((this.st.recon && this.st.recon.J) || []); for (const h of r) if (!this.occ(h, 'C').length) z.delete(h); return z; }
  hataOK(atk) { const s = this.hq('hatashige'); return this.skillFree('hatashige') && this.hqOn('hatashige') && atk.some(u => rootId(u) === 'JHATA' && u.landed && dist(u.loc, s.loc) <= HQ_R); }
  crossCost(u, h) { return (this.lead() || (this.sup() && this.ord())) && isHex(u.loc) && bank_side(u.loc) !== bank_side(h) ? 1 : 0; }   // 陈诚·战区分属：铁路跨长江要1张调令
  crossOK(u, h) { const c = this.crossCost(u, h); return !c || this.st.orders >= c; }
  commitSup(side, sup) {   // 进攻真正打出去时才扣调令、记技能
    if (sup.cto) { this.st.orders -= 1; this.inc('反击令'); this.inc('调令使用'); this.say('中方下达反击令', 'C'); }
    if (sup.chase) this.inc('乘胜追击');
    if (sup.hata) { this.useSkill('hatashige'); this.say('波田支队溯江登陆，舰炮掩护抢滩进攻', 'J'); }
    if (sup.rx === 'cland') { this.useSkill('zhangfakui'); this.say('张发奎令部队反登陆', 'C'); }
    if (sup.rx === 'off') { this.useSkill('lipinxian'); this.st.offDone = this.st.turn; this.say('李品仙的攻势部队出击', 'C'); }
  }
  /* 反应阶段的特别进攻：张发奎·反登陆（半径内本回合登陆的日军）、李品仙·攻势区（攻势部队相邻的日军） */
  rxTargets() {
    const st = this.st, out = new Map(); if (!this.lead() || st.pending || phaseKind(this.ph) !== 'C-react') return out;
    this.index();
    if (this.skillFree('zhangfakui') && this.hqOn('zhangfakui')) {
      const hq = this.hq('zhangfakui');
      for (const u of st.units) if (u.side === 'J' && ground(u) && onMap(u) && u.landed && dist(u.loc, hq.loc) <= HQ_R && this.rxPool(u.loc, 'cland').length) out.set(u.loc, 'cland');
    }
    const ou = st.offU && this.unit(st.offU);
    if (ou && onMap(ou) && st.offDone !== st.turn && this.skillFree('lipinxian') && !ou.fought)
      for (const n of nbrs(ou.loc)) if (!out.has(n) && !yz(ou.loc, n) && this.occ(n, 'J').length && this.rxPool(n, 'off').length) out.set(n, 'off');
    return out;
  }
  rxKind(h) { return this.rxTargets().get(h) || null; }
  rxPool(h, kind) {
    const st = this.st, ok = u => u.side === 'C' && ground(u) && onMap(u) && u.active && !u.fought && eff(u) > 0 && u.tired !== st.turn && dist(u.loc, h) === 1 && !yz(u.loc, h);
    if (kind === 'cland') return st.units.filter(ok);
    const ou = st.offU && this.unit(st.offU); if (!ou || !onMap(ou)) return [];
    return st.units.filter(u => ok(u) && u.loc === ou.loc);
  }
  rxAttackers(h) { const k = this.rxKind(h); return k ? this.rxPool(h, k) : []; }
  /* ---------- 中方三调令：破坏、预备队（反击令在进攻面板里） ---------- */
  demoOK(h) {
    if (!isHex(h) || !land(h) || !roadOf(h).size || (this.st.demo && this.st.demo[h]) || this.occ(h, 'J').length || this.control(h) !== 'C') return false;
    return this.st.units.some(u => u.side === 'C' && ground(u) && onMap(u) && dist(u.loc, h) <= 2);
  }
  demoTargets() { this.index(); return Object.keys(ROAD).filter(h => this.demoOK(h)); }
  resvOptions() { this.index(); const ez = this.zoc('J'); return this.st.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && u.active && !u.moved && !ez.has(u.loc) && eff(u) > 0); }
  orderWhy(kind) {
    const st = this.st;
    if (!this.ord()) return '没有开增强规则';
    if (!this.canAct('C') || phaseKind(this.ph) !== 'C-act' || st.pending) return '只能在中方调令阶段用';
    if (st.orders < 1) return '调令用完了';
    if (kind === 'demo') { if ((st.demoN || 0) >= DEMO_TURN) return `每回合最多破坏${DEMO_TURN}处`; if (Object.keys(st.demo || {}).length >= DEMO_MAX) return `地图上最多${DEMO_MAX}处破坏`; }
    if (kind === 'resv' && st.resv) return '每回合只能指定1支预备队';
    return null;
  }
  doOrder(side, kind, arg) {
    if (side !== 'C') return '只有中方有调令';
    const why = this.orderWhy(kind); if (why) return why;
    const st = this.st;
    if (kind === 'demo') {
      if (!this.demoOK(arg)) return '这里不能破坏：要是中方控制、没有日军的公路格，2格内有中方部队';
      (st.demo = st.demo || {})[arg] = st.turn; st.orders -= 1; st.demoN = (st.demoN || 0) + 1; this.inc('破坏'); this.inc('调令使用');
      const sc = SCN(st), vpT = sc ? sc.vp : VP;
      if (arg in vpT) { st.demoVP = (st.demoVP || 0) + 1; this.say(`中方焦土破坏${pname(arg)}（得分城，日方+1分）`, 'C'); }
      else this.say(`中方破坏${pname(arg)}的道路`, 'C');
      return null;
    }
    if (kind === 'resv') {
      const u = this.unit(arg); if (!u || !this.resvOptions().includes(u)) return '预备队要选已激活、不在日军控制区的部队';
      st.resv = u.id; st.orders -= 1; this.inc('预备队'); this.inc('调令使用'); this.say(`${u.name}编为机动预备队`, 'C'); return null;
    }
    return '未知调令';
  }
  /* ---------- 将领技能 ---------- */
  encTargets() { if (!this.hqOn('xueyue')) return []; const hq = this.hq('xueyue'); return this.st.units.filter(u => u.side === 'J' && ground(u) && onMap(u) && u.oos && dist(u.loc, hq.loc) <= HQ_R); }
  offOptions() { if (!this.hqOn('lipinxian')) return []; const hq = this.hq('lipinxian'); return this.st.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && u.active && !u.par && dist(u.loc, hq.loc) <= HQ_R); }
  massHexes() {   // 白崇禧·调集重兵的集结地：江北中方控制的城镇（公路或铁路经过），没有日军、不在日军控制区
    this.index(); const ez = this.zoc('J');
    return Object.keys(TOWNS).filter(h => land(h) && bank_side(h) === 'N' && (roadOf(h).size || railOf(h).size) && this.control(h) === 'C' && !this.occ(h, 'J').length && !ez.has(h));
  }
  massNet(h) {   // 从集结地沿公路、铁路走得到的格（不经过日军和日军控制区）
    const ez = this.zoc('J'), seen = new Set([h]), q = [h];
    while (q.length) { const x = q.pop(); for (const y of new Set([...roadOf(x), ...railOf(x)])) if (!seen.has(y) && land(y) && bank_side(y) === 'N' && !this.occ(y, 'J').length && !ez.has(y)) { seen.add(y); q.push(y); } }
    return seen;
  }
  massUnits(h) { const net = this.massNet(h); return this.st.units.filter(u => u.side === 'C' && ground(u) && onMap(u) && u.loc !== h && net.has(u.loc) && !u.moved && !u.reacted); }
  abandonOK() { const st = this.st; if (st.abandoned || st.turn < 16) return false; this.index(); return WUHAN.some(w => this.occ(w, 'C').length) && st.units.some(u => u.side === 'J' && ground(u) && onMap(u) && WUHAN.some(w => dist(w, u.loc) <= 2)); }
  // 技能现在能不能用：返回 null 或原因
  skillWhy(lid) {
    const st = this.st, L = LBY[lid], k = phaseKind(this.ph);
    if (!this.lead() || !L) return '没有开将领规则';
    if (L.role === 'map' && !this.hqOn(lid)) return this.hq(lid) && onMap(this.hq(lid)) ? '司令部后撤，指挥失效' : '还没到任';
    if (!this.skillFree(lid)) return '本回合已经用过';
    if (!this.canAct(L.side) || st.pending) return '现在不是' + SIDE_NAME[L.side] + '操作的时候';
    if (lid === 'okamura') { if (k !== 'J-move' || this.armyOf(this.ph) !== '11军') return '第11军移动阶段才能用'; if (!(st.recon && st.recon.J)) return '本回合要先派航空侦察'; return null; }
    if (lid === 'higashikuni') { if (!/^J-(move|combat)$/.test(k) || this.armyOf(this.ph) !== '2军') return '第2军移动或战斗阶段才能用'; return Object.keys(st.demo || {}).some(h => this.hqNear(lid, h)) ? null : '指挥半径内没有被破坏的道路'; }
    if (k !== 'C-act' && L.side === 'C' && !['zhangfakui', 'sunlianzhong'].includes(lid)) return '中方调令阶段才能用';
    if (lid === 'xueyue') { if (st.orders < 1) return '要1张调令'; return this.encTargets().length ? null : '指挥半径内没有断补给的日军（孤军）'; }
    if (lid === 'lipinxian') return st.offU ? '本回合已指定攻势部队' : (this.offOptions().length ? null : '半径内没有已激活的部队');
    if (lid === 'lizongren') return this.off5() !== 'lizongren' ? '白崇禧代理期间不能用' : st.redeploy > 0 ? null : '只能在第1回合用';
    if (lid === 'baichongxi') { if (this.off5() !== 'baichongxi') return '第6–14回合才能用'; if (st.orders < 1) return '要1张调令'; return null; }
    if (lid === 'chencheng') return this.abandonOK() ? null : st.abandoned ? '已经弃守过' : '第16回合起、日军进入武汉2格内才能弃守';
    return '这个技能在战斗中自动出现';
  }
  doSkill(side, lid, a, b) {
    const L = LBY[lid]; if (!L || L.side !== side) return '不是你的将领';
    const why = this.skillWhy(lid); if (why) return why;
    const st = this.st;
    if (lid === 'okamura') {
      const u = this.unit(a); if (!u || u.side !== 'J' || !ground(u) || u.army !== '11军' || !onMap(u) || u.moved || !this.inCmd(u)) return '选一支在指挥中、还没动的第11军部队';
      st.infil = u.id; this.useSkill(lid); this.say(`冈村宁次据航空侦察令${u.name}寻隙穿插`, 'J'); return null;
    }
    if (lid === 'higashikuni') {
      if (!(st.demo && st.demo[a]) || !this.hqNear(lid, a)) return '选指挥半径内一处被破坏的道路';
      delete st.demo[a]; this.useSkill(lid); this.say(`东久迩宫调工兵抢修${pname(a)}的道路`, 'J'); return null;
    }
    if (lid === 'xueyue') {
      const tg = this.encTargets(), hq = this.hq(lid); st.orders -= 1; this.inc('调令使用');
      let n = 0; for (const u of st.units) if (u.side === 'C' && ground(u) && onMap(u) && !u.active && dist(u.loc, hq.loc) <= HQ_R) { u.active = true; n++; }
      st.encircle = {turn: st.turn, ids: tg.map(u => u.id)}; this.useSkill(lid);
      this.say(`薛岳下令合围孤军${tg.map(u => u.name).join('、')}${n ? `，激活${n}支部队` : ''}`, 'C'); return null;
    }
    if (lid === 'lipinxian') {
      const u = this.unit(a); if (!u || !this.offOptions().includes(u)) return '选半径内一支已激活的部队';
      st.offU = u.id; this.useSkill(lid); this.say(`李品仙指定${u.name}为攻势部队`, 'C'); return null;
    }
    if (lid === 'baichongxi') {
      if (!this.massHexes().includes(a)) return '集结地要选江北中方控制、不在日军控制区的城镇';
      const pool = this.massUnits(a), ids = [...new Set(Array.isArray(b) ? b : [])].slice(0, 3), us = ids.map(i => this.unit(i));
      if (!us.length || us.some(u => !pool.includes(u))) return '选沿公路、铁路走得到集结地的江北部队（最多3支）';
      if (!this.stack_ok(a, us.reduce((t, u) => t + u.steps, 0), us.length)) return '集结地放不下这么多部队';
      st.orders -= 1; this.inc('调令使用'); this.useSkill(lid);
      for (const u of us) { this.move(u, a, 'mass'); u.active = true; }
      this.say(`白崇禧调集重兵：${us.map(u => u.name).join('、')}集中到${pname(a)}`, 'C'); return null;
    }
    if (lid === 'chencheng') {
      this.index(); let steps = 0; const moved = [];
      for (const w of WUHAN) for (const u of this.occ(w, 'C').slice()) {
        const opts = Object.keys(TERR).filter(h => land(h) && !WUHAN.includes(h) && land_dist(h, w) <= 2 && !this.occ(h, 'J').length && this.stack_ok(h, u.steps, 1));
        if (!opts.length) continue;
        const jl = st.units.filter(x => x.side === 'J' && ground(x) && onMap(x)).map(x => x.loc);
        const far = h => jl.length ? Math.min(...jl.map(x => dist(x, h))) : 0;
        opts.sort((p, q) => far(q) - far(p) || (p < q ? -1 : 1));
        u.loc = opts[0]; this.index(); for (const s of st.units) if (s.follow === u.id && s.loc === w) s.loc = opts[0];
        st.moves.push([w, opts[0], 'C', 'retreat', u.id]); steps += u.steps; moved.push(u.name);
      }
      for (const w of WUHAN) if (!this.occ(w, 'C').length) st.ctl[w] = 'J';
      st.abandoned = st.turn; st.abandonVP = Math.min(3, Math.floor(steps / 3)); this.useSkill(lid); this.inc('弃守武汉');
      this.say(`陈诚下令弃守武汉：${moved.join('、')}撤出（${steps}步，中方换回${st.abandonVP}分）`, 'C');
      this.index(); this.check_events(); return null;
    }
    return '这个技能不用在这里点';
  }
  /* ---------------- 开局部署（整改第二期） ----------------
     日方按史实固定开局；中方各防区的部队只能在本防区内摆（rules.json p2.deploy）。不限时，不想摆直接结束。
     硬性要求：马当、湖口、武汉三镇各至少1步守军；第2军、第54军不动。未激活的部队摆到哪里都还是未激活。 */
  deployZone(u) { return depZone(u); }
  deployOptions(u) {
    const st = this.st; if (!u || u.side !== 'C' || !ground(u) || !isHex(u.loc) || !st.setup0 || !(u.id in st.setup0)) return [];
    this.index();
    return depZone(u).filter(h => h !== u.loc && st.ctl[h] !== 'J' && !this.occ(h, 'J').length && this.stack_ok(h, u.steps, 1));
  }
  deployLacks() {   // 还差哪些硬性要求（默认摆法里没有守军的地点不查，短剧本没有武汉卫戍）
    const st = this.st, out = []; if (!st.setup0 || !DEP) return out; this.index();
    const had = new Set(Object.values(st.setup0));
    for (const [h, n, nm] of DEP.min || []) if (had.has(h) && this.occ(h, 'C').reduce((t, u) => t + u.steps, 0) < n) out.push(nm);
    return out;
  }
  deployChanged() { const s0 = this.st.setup0 || {}; return this.st.units.filter(u => u.id in s0 && u.loc !== s0[u.id]).length; }
  doDeployReset(side) {
    if (!this.canAct(side) || phaseKind(this.ph) !== 'C-setup') return '现在不是开局部署';
    for (const u of this.st.units) if (u.id in this.st.setup0) u.loc = this.st.setup0[u.id];
    this.index(); return null;
  }
  endSetup() {
    const st = this.st, n = this.deployChanged();
    st.deployed = n; delete st.setup0; this.inc(n ? '自己部署' : '默认部署');
    this.say(n ? `中方完成开局部署（调整了${n}支部队）` : '中方按默认部署开局', 'C');
  }
  doEnd(side) {
    if (!this.canAct(side) || this.st.pending) return '现在不能结束这个阶段';
    const k = phaseKind(this.ph);
    if (k === 'C-setup') { const lack = this.deployLacks(); if (lack.length) return '还不能开局：' + lack.join('、') + '至少要留1步守军'; this.endSetup(); }
    if (k === 'C-act' && this.st.orders && !this.ord()) this.inc('调令浪费', this.st.orders);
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


/* ---------------- 战争迷雾 ----------------
   只决定“某一方看得见什么”，不改任何规则；电脑、引擎本身仍然看全图。
   标准档：相邻=正面（番号、兵力），日方2格/中方3格内（民众情报）=背面（只知道有敌军），更远=看不到。
   轻度档：敌军位置都看得到，只有相邻才翻到正面。
   st.recon = {J: [格], C: [格]}：航空侦察等揭开的格，直接看正面（留给空中任务用）。 */
const FOG_RANGE = {J: 2, C: 3};
const FOG_HIDE = /运输|反应移动|入场|进入|拆成|抽出|并回|跟随|激活|到达|重建|补充1步|断补给|撤出战场|疾病|机动预备队|攻势部队|到任|重新部署/;
function fogMode(st) { return st && (st.fog === 'light' || st.fog === 'std') ? st.fog : 'off'; }
// 返回 Map(id -> 'full' | 'back')；不在表里的 = 这一方看不到
function fogVis(st, side) {
  const out = new Map(), foe = [], eyes = new Set(), mode = fogMode(st);
  for (const u of st.units) {
    if (u.side === side || !isHex(u.loc) || mode === 'off') { out.set(u.id, 'full'); if (u.side === side && ground(u) && isHex(u.loc)) eyes.add(u.loc); }
    else foe.push(u);
  }
  if (!foe.length) return out;
  const recon = new Set((st.recon && st.recon[side]) || []), R = FOG_RANGE[side] || 2, E = [...eyes];
  for (const u of foe) {
    let d = 99; for (const h of E) { const x = dist(h, u.loc); if (x < d) { d = x; if (d <= 1) break; } }
    if (d <= 1 || recon.has(u.loc)) out.set(u.id, 'full');
    else if (mode === 'light' || d <= R) out.set(u.id, 'back');
  }
  return out;
}
// 这一方看到的格（自己部队周围 R 格 + 侦察格），用来决定显示哪些移动轨迹、情报淡影何时消失
function fogSight(st, side) {
  const s = new Set(), R = FOG_RANGE[side] || 2;
  for (const u of st.units) if (u.side === side && ground(u) && isHex(u.loc)) { if (s.has(u.loc + '!')) continue; s.add(u.loc + '!');
    const [c0, r0] = cr(u.loc); for (let c = c0 - R; c <= c0 + R; c++) for (let r = r0 - R - 1; r <= r0 + R + 1; r++) { if (c < 0 || r < 0 || c >= NC || r >= NR) continue; const h = hid(c, r); if (dist(h, u.loc) <= R) s.add(h); } }
  for (const h of (st.recon && st.recon[side]) || []) s.add(h);
  for (const k of [...s]) if (k.endsWith('!')) s.delete(k);
  return s;
}
// 发给某一方（或观战者 side=null）的局面：看不到的敌军删掉；只看到背面的同格敌军合成一个无名标记。
// 观战者只看到“双方彼此看到的”，免得观战的人给某一方报信。
function fogView(st, side) {
  if (st.setup0 && side !== 'C') {   // 开局部署还没摆完：日方和观战的看到的是默认摆法
    st = JSON.parse(JSON.stringify(st)); for (const u of st.units) if (u.id in st.setup0) u.loc = st.setup0[u.id];
  }
  const o = JSON.parse(JSON.stringify(st));
  if (!st.result) delete o.frames;   // 回放的帧打完才发（里面有全部部队位置）
  if (fogMode(st) === 'off' || st.result) return o;   // 对局结束就全部翻开
  const V = {J: fogVis(st, 'J'), C: fogVis(st, 'C')};
  const lv = u => side ? V[side].get(u.id) : (isHex(u.loc) ? V[other(u.side)].get(u.id) : 'full');
  const keep = [], backs = new Map();
  for (const u of o.units) {
    const l = lv(u);
    if (l === 'full') keep.push(u);
    else if (l === 'back') { const k = u.side + u.loc; if (!backs.has(k)) backs.set(k, {id: 'fog:' + k, kind: 'unit', fog: 'back', side: u.side, loc: u.loc, name: '敌军', size: '', q: '', steps: 1, max: 1, temp: 0, a: 0, d: 0, m: 0, active: true}); }
  }
  o.units = keep.concat([...backs.values()]);
  const seen = new Set(o.units.filter(u => isHex(u.loc)).map(u => u.side + u.loc));
  const ids = new Set(keep.map(u => u.id)), mv = ms => ms.filter(m => (side && m[2] === side) || seen.has(m[2] + m[1])).map(m => m[4] && !ids.has(m[4]) ? m.slice(0, 4) : m);
  o.moves = mv(o.moves || []);
  if (o.prevMoves) o.prevMoves = Object.assign({}, o.prevMoves, {moves: mv(o.prevMoves.moves)});
  o.log = (o.log || []).filter(e => !(e.side && e.side !== side && FOG_HIDE.test(e.text)));
  o.fogged = side || 'spec';
  return o;
}
const WH = {init, Game, get P2() { return P2R; }, get P5() { return P5R; }, get P6() { return P6R; }, depZone, CARDS, SUP_RNG, JFIELDS, CFIELDS, FGUNS, cbase, AFTER_AIR, TRAITS, traitsOf, LEADERS, LBY, HQ_R, DEMO_MAX, DEMO_TURN, get CAL() { return CAL; }, get SCENS() { return SCENS; }, SCN, rootId, nbrs, dist, land, yz, river, land_dist, bank_side, road_dist, isHex, eff, ground, onMap, other, phaseKind, phaseOwner,
  get TERR() { return TERR; }, get ROAD() { return ROAD; }, get RAIL() { return RAIL; }, get BANK() { return BANK; }, get TOWNS() { return TOWNS; },
  fogMode, fogVis, fogSight, fogView, FOG_RANGE, FOG_HIDE, roadOf, railOf, FIRE_MIN, FIRE_COLS, FIRE_T, FIRE_RES, NAVF, AIRF, pname, VP, VPNAME, WUHAN, FORT, CITY, BLOCKS, MONTH, DATES, CRT, COLS, PHASE_NAME, C_ENTRY, resText, bandText};
if (typeof module !== 'undefined' && module.exports) module.exports = WH; else root.WH = WH;
})(typeof window !== 'undefined' ? window : globalThis);
