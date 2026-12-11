// 房间核心逻辑（与 Cloudflare 无关，Node 里也能直接测试）
// 服务器是唯一的裁判：网页只发“我要做什么”，这里用 engine.js 校验、掷骰、结算。
import WH from './gen/engine.mjs';
import rules from './gen/rules.json' with {type: 'json'};
WH.init(rules);
export {WH};

// 允许的操作；true = 本阶段内可以撤销（不含掷骰）
export const OPS = {doMove: true, doAttach: true, doBlockade: true, doRelease: true, doActivate: true, doSplit: true, doMerge: true,
  doAttack: false, doLoss: false, doHold: false, doAdvance: false, doEnd: false, doPlay: false, doAirCard: false, doReact: false, doBombard: false, doRecon: true, doIntercept: true, doOrder: true, doSkill: true, doRepair: true};
const UNDO_MAX = 40;

export function newRoom({code, scen, ver, seed, fog}) {
  const st = WH.Game.create({ctrl: {J: 'human', C: 'human'}, scen: scen || undefined, ver: ver === 'cards' || ver === 'classic0' ? ver : 'classic', seed, fog: fog === 'std' || fog === 'light' ? fog : undefined}).st;
  const g = new WH.Game(st); g.index(); settle(g);
  return {code, st: g.st, ver: 1, seats: {J: null, C: null}, undo: {J: [], C: []}, created: Date.now(), updated: Date.now()};
}

// 自动阶段一直走到需要人操作
function settle(g) { for (let i = 0; i < 20000; i++) if (g.step() !== 'progress') break; }

// 执行一条指令；返回 {err} 或 {ok:true}
export function apply(room, side, msg) {
  if (side !== 'J' && side !== 'C') return {err: '你在观战，不能操作'};
  if (room.st.result) return {err: '对局已经结束'};
  if (msg.op === 'undo') {
    const s = room.undo[side].pop(); if (!s) return {err: '没有可以撤销的步骤'};
    room.st = JSON.parse(s); return bump(room);
  }
  if (!Object.hasOwn(OPS, msg.op)) return {err: '未知操作'};
  const args = Array.isArray(msg.args) ? msg.args.slice(0, 4) : [];
  const g = new WH.Game(room.st); g.index();   // 新建的 Game 没有位置索引，结算撤退/推进会用到
  if (msg.op === 'doSplit' || msg.op === 'doMerge') {   // 引擎里这两个不查阵营，这里补上
    const u = g.unit(args[0]); if (!u || u.side !== side || !g.canAct(side)) return {err: '现在不能拆分或合并这个部队'};
    if (msg.op === 'doMerge') { const o = g.unit(args[1]); if (!o || o.side !== side) return {err: '不能这样合并'}; }
  }
  const snap = JSON.stringify(room.st), before = OPS[msg.op] ? snap : null;
  const ph0 = g.ph, t0 = room.st.turn;
  let err;
  try { err = g[msg.op](side, ...args); if (!err) settle(g); } catch (e) { room.st = JSON.parse(snap); console.error('apply', msg.op, e && e.stack); return {err: '操作无效'}; }
  if (err) { room.st = JSON.parse(snap); return {err}; }
  room.st = g.st;
  // 迷雾下这一步发现了新敌军就不能撤销（不然可以“走一步看看再撤回”来侦察）
  const scouted = before && WH.fogMode(room.st) !== 'off' && revealed(JSON.parse(snap), room.st, side);
  if (g.ph !== ph0 || room.st.turn !== t0) room.undo = {J: [], C: []};
  else if (before && !scouted) { room.undo[side].push(before); if (room.undo[side].length > UNDO_MAX) room.undo[side].shift(); }
  else room.undo[side] = [];
  return bump(room);
}
function revealed(st0, st1, side) {   // 有没有新看到的敌军（或从背面翻到正面）
  const k = st => { const s = new Set(); for (const [id, l] of WH.fogVis(st, side)) if (!id.startsWith('fog:') && st.units.some(u => u.id === id && u.side !== side && WH.isHex(u.loc))) s.add(id + l); return s; };
  const a = k(st0); for (const x of k(st1)) if (!a.has(x)) return true; return false;
}
function bump(room) { room.ver += 1; room.updated = Date.now(); return {ok: true}; }

// 发给某一方的局面：去掉随机数种子、牌堆顺序和对方手牌；开了战争迷雾时只发这一方看得见的部队（观战者只看双方彼此看见的）
export function redact(st, side) {
  const o = WH.fogView(st, side === 'J' || side === 'C' ? side : null);
  delete o.seed; delete o.rng; delete o.crng;
  // 空中任务：对方还没飞出去的侦察区/巡逻区保密；志愿队巡逻区拦截过才让日方知道
  if (side !== 'J') delete o.reconAt;
  if (side !== 'C') { delete o.icptAt; if (o.icpt && o.icpt.n > 0) delete o.icpt; }
  if (side !== 'C') { delete o.resv; delete o.offU; }   // 中方预备队、攻势部队对日方保密
  if (o.cards) {
    for (const s of ['J', 'C']) {
      o.cards.deck[s] = o.cards.deck[s].map(() => '?');
      if (s !== side) o.cards.hand[s] = o.cards.hand[s].map(() => '?');
    }
  }
  return o;
}

// 房间码：去掉容易看错的字符
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function makeCode() { let s = ''; const a = new Uint32Array(6); crypto.getRandomValues(a); for (const x of a) s += ABC[x % ABC.length]; return s; }
export function makeToken() { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
export const validCode = c => typeof c === 'string' && /^[2-9A-HJKMNP-Z]{6}$/.test(c);
