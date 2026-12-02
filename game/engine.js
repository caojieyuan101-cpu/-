// 对局规则引擎：所有随机和结算都在服务器上进行
'use strict';
const C = require('./cards');

const BASE_LIMIT = 21;
const HAND_MAX = 7;
const LANES = 5;
const COURT = 3;
const STAR_COST = 10;
const STAR_CAP = 20;
const TURN_LIMIT = 30;     // 双方合计回合数
const ULT_TURN = 4;        // 自己的第几回合起可以放天命
const RESHUFFLE_DMG = 3;

class RuleError extends Error {}
const fail = (msg) => { throw new RuleError(msg); };

// ---------- 创建对局 ----------
function newGame(players, rng = Math.random) {
  const ps = players.map((p) => {
    const emp = C.EMPERORS.find(e => e.id === p.emperorId) || C.EMPERORS[0];
    return {
      name: p.name, emperor: emp, hp: emp.hp, maxHp: emp.hp,
      deck: C.buildDeck(emp, rng), hand: [], discard: [],
      front: Array(LANES).fill(null), court: Array(COURT).fill(null),
      stars: 0, ultUsed: false, ownTurns: 0, bw20: false, bw10: false,
      pendingBonus: 0, activeBonus: 0, replaced: false, summonOptions: null, skyStrike: false,
    };
  });
  const first = rng() < 0.5 ? 0 : 1;
  const g = { players: ps, current: first, phase: 'draw', turn: 1, over: false, winner: null, endReason: null,
    flipped: [], log: [], fx: [], rng };
  ps[1 - first].stars = 2;
  log(g, `${ps[first].name} 先手；${ps[1 - first].name} 后手，获得 2 颗将星。`);
  startTurn(g);
  return g;
}

// ---------- 工具 ----------
function log(g, text) { g.log.push(text); if (g.log.length > 80) g.log.shift(); }
function fx(g, e) { g.fx.push(e); }
const cur = (g) => g.players[g.current];
const opp = (g) => g.players[1 - g.current];
const hasPassive = (p, key) => p.court.some(s => s && s.passive && s.passive.includes(key));
const countPassive = (p, key) => p.court.filter(s => s && s.passive && s.passive.includes(key)).length;
const hasKw = (u, k) => u && u.keywords && u.keywords.includes(k);
const flipSum = (g) => g.flipped.reduce((s, c) => s + c.points, 0);

function limitOf(g, side) {
  const p = g.players[side];
  return BASE_LIMIT + (p.emperor.passive.key === 'zhenguan' ? 1 : 0) + countPassive(p, 'steady') + p.activeBonus;
}

function addStars(p, n) { p.stars = Math.min(STAR_CAP, p.stars + n); }
function healEmp(p, n) { p.hp = Math.min(p.maxHp, p.hp + n); }

function resetCard(c) {
  if (c.type === 'general' && c.base) { c.atk = c.base.atk; c.hp = c.base.hp; c.maxHp = c.base.hp; }
  c.sick = false; c.sameDyn = false; c.kills = 0;
  return c;
}

function toDiscard(p, c) { if (c && !c.elite) p.discard.push(resetCard(c)); }

function ultReady(g, side) {
  const p = g.players[side];
  return !p.ultUsed && p.ownTurns >= ULT_TURN;
}

// ---------- 回合开始 ----------
function startTurn(g) {
  const p = cur(g);
  p.ownTurns += 1;
  p.replaced = false;
  p.activeBonus = p.pendingBonus;
  p.pendingBonus = 0;
  g.phase = 'draw';
  g.flipped = [];
  const farm = countPassive(p, 'farm');
  if (farm) { addStars(p, farm); log(g, `${p.name} 屯田，获得 ${farm} 颗将星。`); }
  const heal = countPassive(p, 'heal');
  if (heal) { healEmp(p, heal); log(g, `${p.name} 的皇帝回复 ${heal} 点血。`); }
  if (p.front.every(u => u && u.dynasty === p.emperor.dynasty)) {
    addStars(p, 1); log(g, `${p.name} 前线一统，获得 1 颗将星。`); fx(g, { k: 'banner', side: g.current, text: '一统' });
  }
  if (p.activeBonus) log(g, `${p.name} 本回合征兵上限 ${p.activeBonus > 0 ? '+' : ''}${p.activeBonus}。`);
  if (p.skipDraw) {
    p.skipDraw = false;
    g.phase = 'deploy';
    log(g, `${p.name} 粮草被烧，本回合无法征兵。`);
  }
  fx(g, { k: 'turn', side: g.current });
}

// ---------- 皇帝受伤 / 背水 / 胜负 ----------
function damageEmperor(g, side, n, src) {
  if (g.over || n <= 0) return;
  const p = g.players[side];
  p.hp -= n;
  fx(g, { k: 'dmg', side, zone: 'emp', idx: 0, n });
  if (p.hp <= 0) {
    p.hp = 0;
    endGame(g, 1 - side, `${p.emperor.title}${p.emperor.name} 被击败`);
    return;
  }
  for (const th of [20, 10]) {
    const key = 'bw' + th;
    if (!p[key] && p.hp < th) {
      p[key] = true;
      p.pendingBonus += 3;
      addStars(p, 2);
      log(g, `${p.name} 血量跌破 ${th}，背水一战！下回合征兵上限 +3，获得 2 颗将星。`);
      fx(g, { k: 'banner', side, text: '背水一战' });
    }
  }
}

function endGame(g, winner, reason) {
  g.over = true; g.winner = winner; g.phase = 'over'; g.endReason = reason;
  log(g, winner === -1 ? `平局：${reason}` : `${g.players[winner].name} 获胜！（${reason}）`);
  fx(g, { k: 'over', winner });
}

// 对单位造成伤害，返回 {killed, overflow}
function damageUnit(g, side, idx, n, opts = {}) {
  const p = g.players[side];
  const u = p.front[idx];
  if (!u) return { killed: false, overflow: 0 };
  let dmg = n;
  if (hasKw(u, '坚守') && !opts.pierce) dmg = Math.max(0, dmg - 1);
  u.hp -= dmg;
  fx(g, { k: 'dmg', side, zone: 'front', idx, n: dmg, counter: !!opts.counter });
  if (u.hp <= 0) {
    const overflow = -u.hp;
    p.front[idx] = null;
    toDiscard(p, u);
    if (p.emperor.passive.key === 'jianxiong') addStars(p, 2);
    fx(g, { k: 'die', side, idx });
    log(g, `${u.name} 阵亡。`);
    return { killed: true, overflow };
  }
  return { killed: false, overflow: 0 };
}

// ---------- 征兵（翻牌） ----------
function drawTop(g, side) {
  const p = g.players[side];
  if (p.deck.length === 0) {
    if (p.discard.length === 0) return null;
    p.deck = C.shuffle(p.discard, g.rng);
    p.discard = [];
    log(g, `${p.name} 的牌库耗尽，弃牌洗回牌库，皇帝受到 ${RESHUFFLE_DMG} 点伤害。`);
    damageEmperor(g, side, RESHUFFLE_DMG, '洗牌');
    if (g.over) return null;
  }
  return p.deck.shift();
}

function actFlip(g) {
  if (g.phase !== 'draw') fail('现在不是征兵阶段');
  const p = cur(g);
  const card = drawTop(g, g.current);
  if (g.over) return;
  if (!card) { log(g, `${p.name} 无牌可翻。`); return actStop(g); }
  g.flipped.push(card);
  if (card.nameless) addStars(p, 1);
  fx(g, { k: 'flip', side: g.current, points: card.points });
  const sum = flipSum(g), lim = limitOf(g, g.current);
  if (sum > lim) return bust(g, sum, lim);
  if (sum === lim) return fullHouse(g);
}

function bust(g, sum, lim) {
  const p = cur(g), o = opp(g);
  let kept = [];
  if (p.emperor.passive.key === 'qinlaw') {
    kept = g.flipped.filter(c => c.type !== 'junk').sort((a, b) => a.points - b.points).slice(0, 2);
  }
  for (const c of g.flipped) { if (kept.includes(c)) p.hand.push(c); else if (c.type !== 'junk') toDiscard(p, c); }
  g.flipped = [];
  addStars(p, 2);
  log(g, `${p.name} 翻到 ${sum} 点，超过上限 ${lim}，兵变！本回合征兵作废，获得 2 颗将星补偿。` + (kept.length ? `（秦法：保留 ${kept.map(c => c.name).join('、')}）` : ''));
  fx(g, { k: 'bust', side: g.current, sum, lim });
  if (o.emperor.passive.key === 'jianxiong') { addStars(o, 2); log(g, `${o.name} 奸雄，获得 2 颗将星。`); }
  g.phase = 'deploy';
}

function fullHouse(g) {
  const p = cur(g);
  p.hand.push(...g.flipped);
  g.flipped = [];
  const bonus = drawTop(g, g.current);
  if (g.over) return;
  if (bonus) p.hand.push(bonus);
  log(g, `${p.name} 恰好凑满 ${limitOf(g, g.current)} 点，满编！额外获得一张牌。`);
  fx(g, { k: 'full', side: g.current });
  g.phase = 'deploy';
}

function actStop(g) {
  if (g.phase !== 'draw') fail('现在不是征兵阶段');
  const p = cur(g);
  const n = g.flipped.length;
  p.hand.push(...g.flipped);
  g.flipped = [];
  log(g, `${p.name} 收兵，征得 ${n} 张牌。`);
  g.phase = 'deploy';
}

// ---------- 部署 ----------
function actDeploy(g, uid, zone, idx) {
  if (g.phase !== 'deploy') fail('请先完成征兵');
  const p = cur(g), o = opp(g);
  if (p.summonOptions) fail('请先选择召来的将领');
  const hi = p.hand.findIndex(c => c.uid === uid);
  if (hi < 0) fail('手牌中没有这张牌');
  const card = p.hand[hi];
  if (card.type === 'junk') fail('逃兵无法部署');
  const row = card.type === 'general' ? p.front : p.court;
  if (zone !== (card.type === 'general' ? 'front' : 'court')) fail(card.type === 'general' ? '武将只能部署到前线' : '文人只能部署到朝堂');
  if (!(idx >= 0 && idx < row.length)) fail('位置不对');
  if (row[idx]) {
    if (p.replaced) fail('每回合只能换下一个单位');
    const old = row[idx];
    toDiscard(p, old);
    p.replaced = true;
    log(g, `${p.name} 换下了 ${old.name}。`);
  }
  p.hand.splice(hi, 1);
  row[idx] = card;
  if (card.type === 'general') {
    card.sick = !hasKw(card, '冲锋');
    card.kills = 0;
    if (card.dynasty === p.emperor.dynasty) { card.hp += 1; card.maxHp += 1; card.sameDyn = true; }
    if (card.troop === '骑' && p.emperor.passive.key === 'cavalry') { addStars(p, 1); log(g, `${p.name} 开疆，获得 1 颗将星。`); }
  }
  log(g, `${p.name} 部署 ${card.name}。`);
  fx(g, { k: 'deploy', side: g.current, zone, idx });

  if (card.type === 'general' && card.onDeploy) {
    const e = card.onDeploy;
    if (e.k === 'strike' && o.front[idx]) { log(g, `${card.name} 出阵即战！`); damageUnit(g, 1 - g.current, idx, e.n); }
    if (e.k === 'heal') { healEmp(p, e.n); log(g, `${p.emperor.name} 回复 ${e.n} 点血。`); }
    if (e.k === 'arrows') {
      const targets = C.shuffle(o.front.map((u, i) => (u ? i : -1)).filter(i => i >= 0), g.rng).slice(0, e.count);
      if (targets.length) log(g, `${card.name} 连发 ${targets.length} 箭！`);
      targets.forEach(i => damageUnit(g, 1 - g.current, i, e.n));
    }
  }
  if (card.type === 'scholar' && card.onEnter) {
    const e = card.onEnter;
    if (e.k === 'stars') { addStars(p, e.n); log(g, `获得 ${e.n} 颗将星。`); }
    if (e.k === 'heal') { healEmp(p, e.n); log(g, `${p.emperor.name} 回复 ${e.n} 点血。`); }
    if (e.k === 'steal') { const n = Math.min(e.n, o.stars); o.stars -= n; addStars(p, n); log(g, `${card.name} 偷取了对方 ${n} 颗将星。`); }
    if (e.k === 'rumor') {
      for (let i = 0; i < e.n; i++) o.deck.unshift(C.instantiate(C.DESERTER));
      log(g, `${card.name} 散布谣言，对方牌库顶混进了逃兵！`);
      fx(g, { k: 'banner', side: 1 - g.current, text: '逃兵混入' });
    }
  }
  if (card.type === 'general') tryMerge(g, idx);
}

// 三个同兵种的无名武将合编为精锐
function tryMerge(g, idx) {
  const p = cur(g);
  const u = p.front[idx];
  if (!u || !u.nameless || u.elite) return;
  const same = p.front.map((x, i) => (x && x.nameless && !x.elite && x.troop === u.troop ? i : -1)).filter(i => i >= 0);
  if (same.length < 3) return;
  const others = same.filter(i => i !== idx).slice(0, 2);
  const members = [u, ...others.map(i => p.front[i])];
  const kw = [...new Set(members.flatMap(m => m.keywords))];
  const elite = {
    uid: 'e' + Date.now().toString(36) + Math.floor(g.rng() * 1e6).toString(36),
    id: 'elite', name: `精锐${u.troop}营`, type: 'general', troop: u.troop, dynasty: u.dynasty, rarity: '精锐',
    points: 0, atk: members.reduce((s, m) => s + m.atk, 0), hp: members.reduce((s, m) => s + m.hp, 0),
    keywords: kw, nameless: false, elite: true, sick: members.every(m => m.sick), kills: 0,
    subtitle: `${C.DYNASTIES[u.dynasty].name}·合编精锐`, text: '由三支同兵种部队合编而成。',
    flavor: '成员：' + members.map(m => m.name).join('、'),
  };
  elite.maxHp = elite.hp;
  others.forEach(i => { p.front[i] = null; });
  p.front[idx] = elite;
  log(g, `${members.map(m => m.name).join('、')} 合编为 ${elite.name}（${elite.atk}/${elite.hp}）！`);
  fx(g, { k: 'merge', side: g.current, idx });
}

// ---------- 将星召将 ----------
function actSummon(g) {
  if (g.phase !== 'deploy') fail('征兵结束后才能召将');
  const p = cur(g);
  if (p.summonOptions) fail('请先选择将领');
  if (p.stars < STAR_COST) fail(`将星不足 ${STAR_COST} 颗`);
  p.stars -= STAR_COST;
  p.summonOptions = C.shuffle(C.NAMED, g.rng).slice(0, 3).map(d => C.instantiate(d));
  log(g, `${p.name} 将星降临，从三位名人中挑选一位。`);
  fx(g, { k: 'banner', side: g.current, text: '将星降临' });
}

function actPick(g, uid) {
  const p = cur(g);
  if (!p.summonOptions) fail('没有可选的将领');
  const c = p.summonOptions.find(x => x.uid === uid);
  if (!c) fail('选项无效');
  p.hand.push(c);
  p.summonOptions = null;
  log(g, `${p.name} 召来了 ${c.name}。`);
}

// ---------- 皇帝天命（大招） ----------
function actUlt(g) {
  if (g.phase !== 'deploy') fail('征兵结束后才能发动天命');
  const p = cur(g), o = opp(g), os = 1 - g.current;
  if (p.summonOptions) fail('请先选择将领');
  if (p.ultUsed) fail('天命每局只能发动一次');
  if (p.ownTurns < ULT_TURN) fail(`自己的第 ${ULT_TURN} 回合起才能发动天命`);
  p.ultUsed = true;
  const u = p.emperor.ult;
  log(g, `${p.emperor.title}${p.emperor.name} 发动天命「${u.name}」！`);
  fx(g, { k: 'ult', side: g.current, name: u.name, text: u.text, emperor: p.emperor.name });
  if (u.key === 'sweep') o.front.forEach((x, i) => { if (x) damageUnit(g, os, i, 3, { pierce: true }); });
  if (u.key === 'langjuxu') p.skyStrike = true;
  if (u.key === 'guandu') {
    o.court.forEach((s, i) => { if (s) { toDiscard(o, s); o.court[i] = null; log(g, `${s.name} 被消灭。`); } });
    o.skipDraw = true;
    log(g, `${o.name} 粮草被烧，下回合无法征兵。`);
  }
  if (u.key === 'xuanwu') {
    let best = -1;
    o.front.forEach((x, i) => { if (x && (best < 0 || x.atk > o.front[best].atk)) best = i; });
    if (best >= 0) { const t = o.front[best]; o.front[best] = null; toDiscard(o, t); log(g, `${t.name} 被消灭。`); fx(g, { k: 'die', side: os, idx: best }); }
  }
}

// ---------- 交战与回合结束 ----------
const COUNTER = { '枪': '骑', '骑': '弓', '弓': '枪' };

function unitAtk(g, side, idx) {
  const p = g.players[side];
  const u = p.front[idx];
  let a = u.atk + countPassive(p, 'inspire');
  if (hasKw(u, '多多益善')) a += p.front.filter((x, i) => x && i !== idx).length;
  return a;
}

function attack(g, idx) {
  const side = g.current, os = 1 - side;
  const p = cur(g), o = opp(g);
  const u = p.front[idx];
  if (!u) return;
  const atk = unitAtk(g, side, idx);
  fx(g, { k: 'atk', side, idx });
  if (p.skyStrike && u.troop === '骑') { damageEmperor(g, os, atk, u.name); return; }
  let t = null;
  if (hasKw(u, '远射')) {
    o.front.forEach((x, i) => { if (x && (t === null || x.hp < o.front[t].hp)) t = i; });
  } else if (o.front[idx]) t = idx;
  if (t === null) { damageEmperor(g, os, atk, u.name); return; }
  const target = o.front[t];
  const counter = COUNTER[u.troop] === target.troop;
  const res = damageUnit(g, os, t, counter ? atk * 2 : atk, { counter });
  if (res.killed) {
    u.kills = (u.kills || 0) + 1;
    if (hasKw(u, '过关斩将')) { u.atk += 1; log(g, `${u.name} 过关斩将，攻击 +1。`); }
    if (hasKw(u, '破阵') && res.overflow > 0) damageEmperor(g, os, res.overflow, u.name);
  }
}

function actEnd(g) {
  if (g.phase === 'draw') fail('请先完成征兵（翻牌或收兵）');
  if (g.phase !== 'deploy') fail('现在不能结束回合');
  const p = cur(g);
  if (p.summonOptions) fail('请先选择将领');
  // 交战：从左到右
  for (let i = 0; i < LANES && !g.over; i++) {
    const u = p.front[i];
    if (!u || u.sick) continue;
    const times = hasKw(u, '连击') ? 2 : 1;
    for (let t = 0; t < times && !g.over; t++) attack(g, i);
  }
  if (g.over) return;
  // 清理
  const junk = p.hand.filter(c => c.type === 'junk');
  if (junk.length) { p.hand = p.hand.filter(c => c.type !== 'junk'); log(g, `${p.name} 弃掉了 ${junk.length} 张逃兵。`); }
  if (p.hand.length > HAND_MAX) {
    const drop = p.hand.splice(0, p.hand.length - HAND_MAX);
    drop.forEach(c => toDiscard(p, c));
    log(g, `${p.name} 手牌超过 ${HAND_MAX} 张，弃掉 ${drop.length} 张。`);
  }
  p.front.forEach(u => { if (u) u.sick = false; });
  p.skyStrike = false;
  p.activeBonus = 0;
  g.turn += 1;
  if (g.turn > TURN_LIMIT) {
    const [a, b] = g.players;
    const w = a.hp === b.hp ? -1 : (a.hp > b.hp ? 0 : 1);
    endGame(g, w, `${TURN_LIMIT} 回合用尽，比较皇帝血量`);
    return;
  }
  g.current = 1 - g.current;
  startTurn(g);
}

// ---------- 统一入口 ----------
function apply(g, side, a) {
  if (g.over) fail('对局已结束');
  if (side !== g.current) fail('还没轮到你');
  switch (a && a.t) {
    case 'flip': return actFlip(g);
    case 'stop': return actStop(g);
    case 'deploy': return actDeploy(g, a.uid, a.zone, a.idx);
    case 'summon': return actSummon(g);
    case 'pick': return actPick(g, a.uid);
    case 'ult': return actUlt(g);
    case 'end': return actEnd(g);
    default: fail('未知操作');
  }
}

// ---------- 给某一方看的局面（隐藏对手手牌和牌库） ----------
function cardView(c) {
  if (!c) return null;
  const v = { uid: c.uid, id: c.id, name: c.name, type: c.type, rarity: c.rarity, points: c.points, dynasty: c.dynasty,
    subtitle: c.subtitle, text: c.text, flavor: c.flavor, nameless: !!c.nameless };
  if (c.type === 'general') Object.assign(v, { troop: c.troop, atk: c.atk, hp: c.hp, maxHp: c.maxHp, keywords: c.keywords,
    sick: !!c.sick, sameDyn: !!c.sameDyn, elite: !!c.elite, kills: c.kills || 0 });
  if (c.type === 'scholar') Object.assign(v, { passive: c.passive });
  return v;
}

function publicSide(g, side) {
  const p = g.players[side];
  return {
    name: p.name, emperor: p.emperor, hp: p.hp, maxHp: p.maxHp, stars: p.stars,
    handCount: p.hand.length, deckCount: p.deck.length, discardCount: p.discard.length,
    front: p.front.map(cardView), court: p.court.map(cardView),
    ultUsed: p.ultUsed, ultReady: ultReady(g, side), ownTurns: p.ownTurns,
    atkPreview: p.front.map((u, i) => (u ? unitAtk(g, side, i) : null)),
  };
}

function view(g, side) {
  const me = g.players[side];
  const mine = g.current === side;
  return {
    you: side, current: g.current, phase: g.phase, turn: g.turn, turnLimit: TURN_LIMIT,
    over: g.over, winner: g.winner, endReason: g.endReason,
    starCost: STAR_COST, ultTurn: ULT_TURN, handMax: HAND_MAX,
    me: Object.assign(publicSide(g, side), {
      hand: me.hand.map(cardView),
      summonOptions: me.summonOptions ? me.summonOptions.map(cardView) : null,
      replaced: me.replaced,
      peek: mine && g.phase === 'draw' && hasPassive(me, 'peek') && me.deck[0] ? cardView(me.deck[0]) : null,
    }),
    op: publicSide(g, 1 - side),
    flipped: g.flipped.map(c => (mine ? cardView(c) : { hidden: true, points: c.points })),
    flipSum: flipSum(g), limit: limitOf(g, g.current),
    log: g.log.slice(-40),
  };
}

function takeFx(g) { const f = g.fx; g.fx = []; return f; }

module.exports = { newGame, apply, view, takeFx, limitOf, flipSum, unitAtk, ultReady, hasPassive, RuleError,
  constants: { BASE_LIMIT, HAND_MAX, LANES, COURT, STAR_COST, TURN_LIMIT, ULT_TURN } };
