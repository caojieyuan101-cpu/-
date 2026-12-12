// 房间核心逻辑（与 Cloudflare 无关，Node 里也能直接测试）
// 服务器是唯一的裁判：网页只发“我要做什么”，这里用 engine.js 校验、掷骰、结算。
import WH from './gen/engine.mjs';
import rules from './gen/rules.json' with {type: 'json'};
WH.init(rules);
export {WH};

// 允许的操作；true = 本阶段内可以撤销（不含掷骰）
export const OPS = {doMove: true, doAttach: true, doBlockade: true, doRelease: true, doActivate: true, doSplit: true, doMerge: true,
  doDeployReset: true, doAuto: false, doAttack: false, doLoss: false, doHold: false, doAdvance: false, doEnd: false, doPlay: false, doAirCard: false, doReact: false, doBombard: false, doRecon: true, doIntercept: true, doOrder: true, doSkill: true, doRepair: true};
const UNDO_MAX = 40;
const IDLE_CAP = 5 * 60000;   // 算用时：两步之间隔了5分钟以上按5分钟算（人走开了）

// lobby=true：先在房间里等，双方都入座并点了“准备好了”才开局（联机服务器建房都带这个；老房间没有 started 字段，按已开局算）
// p2=false：不带整改第二期规则（online/src/lock.js 的 P2 开关）；handi：让分，加在日方胜利点上（负数＝让给中方），最多±5
export function newRoom({code, scen, ver, seed, fog, lobby, p2, p5, p6, handi}) {
  const opts = {}; if (p2 === false) opts.p2 = false; if (p5 === false) opts.p5 = false; if (p6 === false) opts.p6 = false; else if (p6 === true) opts.p6 = true;
  const h = Math.max(-5, Math.min(5, Math.round(+handi) || 0)); if (h) opts.handi = h;
  const st = WH.Game.create({ctrl: {J: 'human', C: 'human'}, scen: scen || undefined, ver: ver === 'cards' || ver === 'classic0' ? ver : 'classic', seed, fog: fog === 'std' || fog === 'light' ? fog : undefined, opts}).st;
  const g = new WH.Game(st); g.index(); settle(g);
  const room = {code, st: g.st, ver: 1, seats: {J: null, C: null}, undo: {J: [], C: []}, created: Date.now(), updated: Date.now(), think: {J: 0, C: 0}, cmds: {J: 0, C: 0}};
  if (lobby) { room.started = false; room.ready = {J: false, C: false}; }
  return room;
}

// 就绪 / 取消就绪；双方都入座且都就绪就开局
export function setReady(room, side, on) {
  if (side !== 'J' && side !== 'C') return {err: '观战不用准备'};
  if (room.started !== false) return {err: '对局已经开始了'};
  room.ready[side] = !!on;
  if (room.seats.J && room.seats.C && room.ready.J && room.ready.C) { room.started = true; room.startedAt = Date.now(); room.updated = room.startedAt; }
  room.ver += 1;
  return {ok: true, started: room.started === true};
}

/* ---------- 换边再战 ----------
   一局打完，双方都点了「换边再战」就在同一个房间再开一局：座位对调（座位口令跟着人走），让分也跟着人走（符号取反）。
   两局各当一次日军，比谁当日军时的分数高；突然胜利按固定分算（日方：大胜线+10；中方：中方小胜线−10）。 */
const SUDDEN = 10;
export function seriesScore(st) {
  const r = st.result; if (!r) return null;
  if (!r.sudden) return r.vp;
  const B = WH.Game.bandsOf(st), k = (WH.P2 && WH.P2.sudden) || SUDDEN;
  return /^J/.test(r.band) ? Math.max(r.vp, B[0] + k) : Math.min(r.vp, B[3] - k);
}
// 一局的简要战果（房间里留着，算两局合计用）
function gameLine(room) {
  const st = room.st, r = st.result || {}, nm = s => (room.seats[s] && room.seats[s].name) || '';
  return {no: room.game || 1, names: {J: nm('J'), C: nm('C')}, vp: r.vp ?? null, band: r.band || '', sudden: !!r.sudden, turn: r.turn || st.turn, score: seriesScore(st), handi: (st.opts && st.opts.handi) || 0};
}
function cfgOf(st) {   // 照上一局的玩法再开
  const o = st.opts || {}, c0 = st.ver === 'classic' && !o.sup && !o.enh;
  const opts = c0 ? {c2: !!o.c2, p2: !!o.p2, p5: !!o.p5, p6: !!o.p6} : {}; if (o.handi) opts.handi = -o.handi;
  return {scen: st.scen || undefined, ver: st.ver !== 'classic' ? 'cards' : c0 ? 'classic0' : 'classic', fog: st.fog === 'std' || st.fog === 'light' ? st.fog : undefined, opts};
}
export function voteRematch(room, side, on) {
  if (side !== 'J' && side !== 'C') return {err: '观战不能提议再战'};
  if (!room.st.result) return {err: '这一局还没打完'};
  room.again = room.again || {J: false, C: false}; room.again[side] = !!on;
  if (!(room.again.J && room.again.C && room.seats.J && room.seats.C)) { room.ver += 1; return {ok: true}; }
  (room.hist = room.hist || []).push(gameLine(room));
  const g = WH.Game.create(Object.assign({ctrl: {J: 'human', C: 'human'}}, cfgOf(room.st))); g.index(); settle(g);
  [room.seats.J, room.seats.C] = [room.seats.C, room.seats.J];
  const now = Date.now();
  Object.assign(room, {st: g.st, undo: {J: [], C: []}, again: null, logged: false, game: (room.game || 1) + 1, think: {J: 0, C: 0}, cmds: {J: 0, C: 0}, started: true, startedAt: now, updated: now});
  room.ver += 1;
  return {ok: true, swapped: true};
}
// 房间面板和终局页用：第几局、之前各局战果、谁点了再战
export function seriesInfo(room) {
  return {game: room.game || 1, hist: room.hist || [], again: room.again ? {J: !!room.again.J, C: !!room.again.C} : null, score: room.st.result ? seriesScore(room.st) : null};
}

// 自动阶段一直走到需要人操作
function settle(g) { for (let i = 0; i < 20000; i++) if (g.step() !== 'progress') break; }

// 执行一条指令；返回 {err} 或 {ok:true}
export function apply(room, side, msg) {
  if (side !== 'J' && side !== 'C') return {err: '你在观战，不能操作'};
  if (room.started === false) return {err: '还没开局：双方都点了「准备好了」才开始'};
  if (room.st.result) return {err: '对局已经结束'};
  if (msg.op === 'undo') {
    const s = room.undo[side].pop(); if (!s) return {err: '没有可以撤销的步骤'};
    room.st = JSON.parse(s); return bump(room, side);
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
  if (msg.op === 'doAuto' && g.ph === ph0 && room.st.turn === t0) { /* 防守预设不算一步，不动撤销记录 */ }
  else if (g.ph !== ph0 || room.st.turn !== t0) room.undo = {J: [], C: []};
  else if (before && !scouted) { room.undo[side].push(before); if (room.undo[side].length > UNDO_MAX) room.undo[side].shift(); }
  else room.undo[side] = [];
  return bump(room, side);
}
function revealed(st0, st1, side) {   // 有没有新看到的敌军（或从背面翻到正面）
  const k = st => { const s = new Set(); for (const [id, l] of WH.fogVis(st, side)) if (!id.startsWith('fog:') && st.units.some(u => u.id === id && u.side !== side && WH.isHex(u.loc))) s.add(id + l); return s; };
  const a = k(st0); for (const x of k(st1)) if (!a.has(x)) return true; return false;
}
function bump(room, side) {
  const now = Date.now();
  if (side && room.think) { room.think[side] += Math.min(Math.max(0, now - room.updated), IDLE_CAP); room.cmds[side] += 1; }   // 这一步之前的等待算在走这一步的人头上
  room.ver += 1; room.updated = now; return {ok: true};
}

// 一局结束后的战果摘要（对局记录用）：只有昵称和战果，没有座位口令、局面
export function summary(room) {
  const st = room.st, r = st.result || {}, g = new WH.Game(st), now = Date.now(); g.index();
  const cnt = re => (st.log || []).filter(e => re.test(e.text)).length, nm = s => (room.seats[s] && room.seats[s].name) || '';
  const began = room.startedAt || room.created, mins = x => Math.round((x || 0) / 60000);
  const hist = room.hist || [], prev = (room.game || 1) % 2 === 0 ? hist[hist.length - 1] : null;   // 第2、4…局：带上同一轮的上一局，记录里能看两局合计
  return {code: room.code, at: now, ver: st.ver, c2: !!(st.opts && st.opts.c2), p2: !!(st.opts && st.opts.p2), p5: !!(st.opts && st.opts.p5), p6: !!(st.opts && st.opts.p6), handi: (st.opts && st.opts.handi) || 0, deployed: st.deployed ?? null,
    game: room.game || 1, score: seriesScore(st), prev: prev ? {names: prev.names, vp: prev.vp, band: prev.band, score: prev.score, sudden: prev.sudden} : null,
    hankou: g.control('0619') === 'J', enh: !!(st.opts && (st.opts.enh || st.opts.sup)), scen: st.scen || '', fog: st.fog || '',
    names: {J: nm('J'), C: nm('C')}, band: r.band || '', vp: r.vp ?? null, sudden: !!r.sudden, turn: r.turn || st.turn,
    parts: g.vpParts(), events: Object.assign({}, st.events, st.wuhanTurn ? {'武汉': st.wuhanTurn} : {}), lossJ: st.lossJ || 0, lossC: st.lossC || 0, jDead: st.jDead || 0,
    atk: {J: cnt(/^日方进攻/), C: cnt(/^中方进攻/)}, react: (st.stats && st.stats['反应']) || 0,
    began, ended: now, mins: room.think ? {J: mins(room.think.J), C: mins(room.think.C)} : null, cmds: room.cmds || null};
}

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
// 聊天（整改第四期 美3）：预设短语或一行字；只有入座的两方能说，观战只看；房间里留最近40条
export const PHRASES = ['稍等', '好棋', '我离开5分钟', '回来了', '该你了', '这步让我想想', '承让', '再来一局？'];
const CHAT_MAX = 40, CHAT_GAP = 800;
export function addChat(room, side, m, now = Date.now()) {
  if (side !== 'J' && side !== 'C') return {err: '观战不能发言'};
  let x = '', q = false;
  if (Number.isInteger(m.p) && PHRASES[m.p]) { x = PHRASES[m.p]; q = true; }
  else x = String(m.x || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!x) return {err: '没有内容'};
  room.chatAt = room.chatAt || {};
  if (now - (room.chatAt[side] || 0) < CHAT_GAP) return {err: '说得太快了，稍等一下'};
  room.chatAt[side] = now;
  const seat = room.seats[side] || {};
  const msg = {s: side, n: seat.name || '', x, q, at: now};
  room.chat = (room.chat || []).concat([msg]).slice(-CHAT_MAX);
  return {msg};
}
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function makeCode() { let s = ''; const a = new Uint32Array(6); crypto.getRandomValues(a); for (const x of a) s += ABC[x % ABC.length]; return s; }
export function makeToken() { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); }
export const validCode = c => typeof c === 'string' && /^[2-9A-HJKMNP-Z]{6}$/.test(c);
