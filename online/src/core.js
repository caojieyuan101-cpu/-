// 房间核心逻辑（与 Cloudflare 无关，Node 里也能直接测试）
// 服务器是唯一的裁判：网页只发“我要做什么”，这里用 engine.js 校验、掷骰、结算。
import WH from './gen/engine.mjs';
import rules from './gen/rules.json' with {type: 'json'};
WH.init(rules);
export {WH};

// 允许的操作；true = 本阶段内可以撤销（不含掷骰）
export const OPS = {doMove: true, doAttach: true, doBlockade: true, doRelease: true, doActivate: true, doSplit: true, doMerge: true,
  doAttack: false, doLoss: false, doHold: false, doAdvance: false, doEnd: false, doPlay: false, doAirCard: false, doReact: false};
const UNDO_MAX = 40;

export function newRoom({code, scen, ver, seed}) {
  const st = WH.Game.create({ctrl: {J: 'human', C: 'human'}, scen: scen || undefined, ver: ver === 'cards' ? 'cards' : 'classic', seed}).st;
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
  if (g.ph !== ph0 || room.st.turn !== t0) room.undo = {J: [], C: []};
  else if (before) { room.undo[side].push(before); if (room.undo[side].length > UNDO_MAX) room.undo[side].shift(); }
  else room.undo[side] = [];
  return bump(room);
}
function bump(room) { room.ver += 1; room.updated = Date.now(); return {ok: true}; }

// 发给某一方的局面：去掉随机数种子、牌堆顺序和对方手牌
export function redact(st, side) {
  const o = JSON.parse(JSON.stringify(st));
  delete o.seed; delete o.rng; delete o.crng;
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
