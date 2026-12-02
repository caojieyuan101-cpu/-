// 青史对决 - 网页客户端
'use strict';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
};
const LOCAL = !!window.QS_LOCAL; // 单机体验版：规则在浏览器里跑，对手是电脑
const setUrl = (u) => { if (!LOCAL) { try { history.replaceState(null, '', u); } catch (_) {} } };

const S = {
  ws: null, open: false, queue: [], code: null, you: null, token: null,
  room: null, view: null, meta: null, sel: null, inspect: null, prevFlip: 0, resultShown: false,
};

// ---------- 连接 ----------
function connect() {
  if (LOCAL) { S.ws = window.QS_LOCAL.connect(handle); S.open = true; return; }
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  S.ws = ws;
  ws.onopen = () => {
    S.open = true;
    if (S.code) send({ t: 'join', code: S.code, name: myName(), token: S.token });
    const q = S.queue; S.queue = []; q.forEach(m => ws.send(JSON.stringify(m)));
  };
  ws.onmessage = (e) => handle(JSON.parse(e.data));
  ws.onclose = () => { S.open = false; setTimeout(connect, 1500); };
}
function send(m) { if (S.open) S.ws.send(JSON.stringify(m)); else S.queue.push(m); }
const act = (action) => send({ t: 'act', action });

function handle(m) {
  if (m.t === 'joined') {
    S.code = m.code; S.you = m.you; S.token = m.token; S.meta = m.meta;
    store.set('qs_tok_' + m.code, m.token);
    setUrl('/?room=' + m.code);
  } else if (m.t === 'room') {
    S.room = m.room; S.you = m.you;
    if (m.room.status === 'lobby') { S.view = null; S.resultShown = false; closeModal(); }
    renderScreen();
  } else if (m.t === 'state') {
    const prevCurrent = S.view && S.view.current;
    S.view = m.view;
    if (S.sel && !S.view.me.hand.some(c => c.uid === S.sel)) S.sel = null;
    renderScreen();
    playFx(m.fx || [], prevCurrent);
  } else if (m.t === 'error') {
    toast(m.msg);
    if (m.fatal) { S.code = null; setUrl('/'); }
  }
}

// ---------- 首页 ----------
function myName() { return ($('nameInput').value || '').trim() || store.get('qs_name') || '无名氏'; }
function saveName() { const n = ($('nameInput').value || '').trim(); if (n) store.set('qs_name', n); return n; }

$('nameInput').value = store.get('qs_name') || '';
$('createBtn').onclick = () => { if (!saveName()) return toast('先起个名号'); send({ t: 'create', name: myName() }); };
$('botBtn').onclick = () => { saveName(); send({ t: 'create', name: myName(), vsBot: true }); };
$('joinBtn').onclick = () => {
  const code = $('codeInput').value.trim().toUpperCase();
  if (!saveName()) return toast('先起个名号');
  if (code.length !== 4) return toast('房间号是 4 位');
  joinRoom(code);
};
$('rulesBtn').onclick = showRules;
$('copyLinkBtn').onclick = () => {
  const link = location.origin + '/?room=' + S.code;
  (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('邀请链接已复制，发给朋友吧')).catch(() => prompt('复制这个链接发给朋友：', link));
};
$('logToggle').onclick = () => {
  const p = document.querySelector('.log-panel'); p.classList.toggle('collapsed');
  $('logToggle').textContent = p.classList.contains('collapsed') ? '展开' : '收起';
};

function joinRoom(code) {
  S.code = code;
  S.token = store.get('qs_tok_' + code);
  send({ t: 'join', code, name: myName(), token: S.token });
}

// ---------- 画面切换 ----------
function renderScreen() {
  const st = S.room ? S.room.status : null;
  $('home').classList.toggle('hidden', !!st);
  $('lobby').classList.toggle('hidden', st !== 'lobby');
  $('game').classList.toggle('hidden', !(st === 'playing' || st === 'over') || !S.view);
  if (st === 'lobby') renderLobby();
  if ((st === 'playing' || st === 'over') && S.view) renderGame();
}

const dynColor = (k) => (S.meta && S.meta.dynasties[k] ? S.meta.dynasties[k].color : '#444');
const dynName = (k) => (S.meta && S.meta.dynasties[k] ? S.meta.dynasties[k].name : '');
const sealOf = (emp) => (S.meta ? S.meta.dynasties[emp.dynasty].seal : '?');

function renderLobby() {
  const r = S.room;
  $('roomCode').textContent = r.code;
  $('copyLinkBtn').classList.toggle('hidden', r.vsBot);
  $('lobbyPlayers').innerHTML = r.players.map((p, i) => {
    if (!p) return `<div>等待朋友加入……</div>`;
    const who = i === S.you ? '（你）' : '';
    const st = p.emperorId ? '<span class="ok">已选好皇帝</span>' : '正在选择皇帝';
    return `<div>${esc(p.name)}${who}：${p.connected ? st : '已断线'}</div>`;
  }).join('');
  const mine = r.players[S.you] && r.players[S.you].emperorId;
  $('emperorGrid').innerHTML = (S.meta ? S.meta.emperors : []).map(e => `
    <div class="emp-card ${mine === e.id ? 'picked' : ''}" data-id="${e.id}">
      ${mine === e.id ? '<span class="tag">已选</span>' : ''}
      <div class="seal" style="background:${dynColor(e.dynasty)}">${sealOf(e)}</div>
      <div class="ename">${e.name}</div>
      <div class="etitle">${e.title} · ${dynName(e.dynasty)} · 血量 ${e.hp}</div>
      <div class="skill"><div><b>被动「${e.passive.name}」</b>${e.passive.text}</div>
      <div class="ult"><b>天命「${e.ult.name}」</b>${e.ult.text}</div></div>
    </div>`).join('');
  document.querySelectorAll('.emp-card').forEach(el => { el.onclick = () => send({ t: 'pick', emperorId: el.dataset.id }); });
  const other = r.players[1 - S.you];
  $('lobbyHint').textContent = !other ? '把房间号或邀请链接发给朋友。' : (mine ? (other.emperorId ? '即将开战……' : `等待 ${other.name} 选择皇帝……`) : '点一位皇帝开始。');
}

// ---------- 卡牌 ----------
function cardHtml(c, o = {}) {
  if (!c) return '';
  if (c.hidden) return `<div class="card back ${o.anim ? 'new' : ''}"><div class="pts">${c.points}</div></div>`;
  const cls = ['card', 'r-' + c.rarity];
  if (c.sick) cls.push('sick');
  if (o.sel) cls.push('selected');
  if (o.anim) cls.push('new');
  const tp = c.type === 'general' ? c.troop : (c.type === 'scholar' ? '文' : '逃');
  if (o.court) {
    cls.push('mini-court');
    return `<div class="${cls.join(' ')}" data-uid="${c.uid}"><div class="tp t-${tp}">${tp}</div>
      <div class="cbody"><div class="cn">${esc(c.name)}</div><div class="txt">${esc(c.text)}</div></div></div>`;
  }
  const kw = (c.keywords || []).filter(k => !(k === '冲锋' && c.troop === '骑') && !(k === '远射' && c.troop === '弓'));
  let stat = '';
  if (c.type === 'general') {
    const a = o.atk != null ? o.atk : c.atk;
    stat = `<div class="stat"><span class="atk ${a > c.atk ? 'up' : ''}">${a}</span><span class="hp ${c.hp < c.maxHp ? 'hurt' : ''}">${c.hp}</span></div>`;
  }
  return `<div class="${cls.join(' ')}" data-uid="${c.uid}">
    <div class="pts">${c.points || '精'}</div><div class="tp t-${tp}">${tp}</div>
    <div class="cn">${esc(c.name)}</div><div class="sub">${esc(c.subtitle || '')}</div>
    ${kw.length ? `<div class="kw">${kw.map(k => `<span>${k}</span>`).join('')}</div>` : ''}
    ${c.text && (c.type !== 'general' || o.text) ? `<div class="txt">${esc(c.text)}</div>` : ''}
    ${stat}</div>`;
}

function detailHtml(c) {
  if (!c) return '<span class="fl">点任意一张牌查看详情。</span>';
  if (c.emperor) {
    const e = c.emperor;
    return `<b>${e.title} ${e.name}</b>（${dynName(e.dynasty)}）　被动「${e.passive.name}」：${e.passive.text}　天命「${e.ult.name}」：${e.ult.text}`;
  }
  if (c.hidden) return `对手翻出了一张 ${c.points} 点的牌。`;
  const type = c.type === 'general' ? `武将·${c.troop}` : c.type === 'scholar' ? '文人' : '杂牌';
  const kws = (c.keywords || []).map(k => `<b>${k}</b>：${(S.meta.keywords || {})[k] || ''}`).join('　');
  const stats = c.type === 'general' ? `攻 ${c.atk} / 血 ${c.hp}${c.maxHp && c.hp < c.maxHp ? `（满 ${c.maxHp}）` : ''}${c.sameDyn ? '　同朝 +1 血' : ''}` : '';
  return `<b>${esc(c.name)}</b>　${c.rarity}　${type}　${c.points ? c.points + ' 点' : ''}　${esc(c.subtitle || '')}　${stats}<br>
    ${c.text ? esc(c.text) + '　' : ''}${kws}${c.flavor ? `<br><span class="fl">${esc(c.flavor)}</span>` : ''}`;
}

function findCard(uid) {
  const v = S.view; if (!v) return null;
  const all = [...v.me.hand, ...v.me.front, ...v.me.court, ...v.op.front, ...v.op.court, ...v.flipped, ...(v.me.summonOptions || [])];
  return all.find(c => c && c.uid === uid) || null;
}

// ---------- 对局画面 ----------
function empPanel(p, active, rel) {
  const e = p.emperor;
  const pct = Math.max(0, Math.round(100 * p.hp / p.maxHp));
  const stars = Array.from({ length: 10 }, (_, i) => `<i class="${i < p.stars ? 'on' : ''}"></i>`).join('');
  const ult = p.ultUsed ? '天命已用' : (p.ultReady ? '天命就绪' : `天命 ${Math.min(p.ownTurns, S.view.ultTurn)}/${S.view.ultTurn}`);
  return `<div class="seal" style="background:${dynColor(e.dynasty)}">${sealOf(e)}</div>
    <div class="info"><div class="nm">${esc(p.name)} <small>${e.title}${e.name}</small></div>
    <div class="bar"><i style="width:${pct}%"></i><span>${p.hp} / ${p.maxHp}</span></div>
    <div class="stars">${stars}<b>${p.stars}</b></div>
    <div class="meta">手牌 ${rel === 'me' ? p.hand.length : p.handCount}｜牌库 ${p.deckCount}｜弃牌 ${p.discardCount}</div></div>
    <div class="ult-tag ${p.ultReady && !p.ultUsed ? 'ready' : ''}">${ult}</div>`;
}

function renderGame() {
  const v = S.view, me = v.me, op = v.op;
  const myTurn = v.current === v.you && !v.over;
  const deploying = myTurn && v.phase === 'deploy' && !me.summonOptions;
  const selCard = S.sel ? me.hand.find(c => c.uid === S.sel) : null;

  $('opEmp').innerHTML = empPanel(op, v.current !== v.you && !v.over, 'op');
  $('meEmp').innerHTML = empPanel(me, myTurn, 'me');
  $('opEmp').className = 'emp-panel' + (v.current !== v.you && !v.over ? ' active' : '');
  $('meEmp').className = 'emp-panel' + (myTurn ? ' active' : '');
  $('opEmp').id = 'opEmp'; $('meEmp').id = 'meEmp';
  $('opEmp').onclick = () => { S.inspect = { emperor: op.emperor }; renderDetail(); };
  $('meEmp').onclick = () => { S.inspect = { emperor: me.emperor }; renderDetail(); };

  const row = (p, rel, zone, n) => Array.from({ length: n }, (_, i) => {
    const c = p[zone][i];
    let target = '';
    if (rel === 'me' && deploying && selCard) {
      const want = selCard.type === 'general' ? 'front' : selCard.type === 'scholar' ? 'court' : null;
      if (want === zone) target = !c ? 'target' : (!me.replaced ? 'target replace' : '');
    }
    const inner = c ? cardHtml(c, { court: zone === 'court', atk: zone === 'front' ? p.atkPreview[i] : null }) : (target ? (zone === 'front' ? '部署' : '入朝') : '');
    return `<div class="slot ${target}" id="slot-${rel}-${zone}-${i}" data-rel="${rel}" data-zone="${zone}" data-idx="${i}">${inner}</div>`;
  }).join('');
  $('opCourt').innerHTML = row(op, 'op', 'court', 3);
  $('opFront').innerHTML = row(op, 'op', 'front', 5);
  $('meFront').innerHTML = row(me, 'me', 'front', 5);
  $('meCourt').innerHTML = row(me, 'me', 'court', 3);
  // 给皇帝面板加上定位 id（伤害飘字用）
  $('opEmp').dataset.fx = 'emp-op'; $('meEmp').dataset.fx = 'emp-me';

  // 中间：征兵区
  const flipAnim = v.flipped.length > S.prevFlip;
  S.prevFlip = v.flipped.length;
  let status;
  if (v.over) status = '对局结束';
  else if (myTurn && v.phase === 'draw') status = '你的回合 · 征兵 <small>一张张翻牌，点数加起来不能超过上限</small>';
  else if (myTurn) status = me.summonOptions ? '将星降临 · 选择一位名人' : '你的回合 · 部署 <small>点手牌，再点亮起的空位</small>';
  else status = `${esc(op.name)} 的回合 · ${v.phase === 'draw' ? '征兵中' : '部署中'}`;
  let mid = `<div class="status">${status}</div>`;
  if (!v.over && v.phase === 'draw') {
    const pct = Math.min(100, Math.round(100 * v.flipSum / v.limit));
    const color = pct < 70 ? '#3f9a55' : pct < 90 ? '#d9a02b' : '#d0402f';
    mid += `<div class="flip-row">${v.flipped.map((c, i) => `<div class="fc">${cardHtml(c, { anim: flipAnim && i === v.flipped.length - 1 })}</div>`).join('')}</div>
      <div class="gauge"><i style="width:${pct}%;background:${color}"></i><span>${v.flipSum} / ${v.limit}</span></div>`;
    if (myTurn && me.peek) mid += `<div class="peek">卜算：下一张是 ${me.peek.points} 点「${esc(me.peek.name)}」</div>`;
  } else if (!v.over) {
    mid += `<div class="peek" style="color:var(--muted)">第 ${v.turn} / ${v.turnLimit} 回合</div>`;
  }
  $('mid').innerHTML = mid;

  // 手牌
  $('hand').innerHTML = me.hand.length
    ? me.hand.map(c => `<div class="hc">${cardHtml(c, { sel: c.uid === S.sel, text: true })}</div>`).join('')
    : '<div class="empty">没有手牌</div>';

  // 操作按钮
  let btns = '';
  if (myTurn && v.phase === 'draw') {
    btns = `<button class="btn primary" data-a="flip">翻牌</button><button class="btn" data-a="stop">收兵</button>`;
  } else if (myTurn && v.phase === 'deploy') {
    btns = `<button class="btn gold" data-a="summon" ${me.stars >= v.starCost && !me.summonOptions ? '' : 'disabled'}>召将 ${me.stars}/${v.starCost}</button>
      <button class="btn" data-a="ult" ${me.ultReady && !me.ultUsed && !me.summonOptions ? '' : 'disabled'}>天命·${me.emperor.ult.name}</button>
      <button class="btn primary" data-a="end" ${me.summonOptions ? 'disabled' : ''}>结束回合</button>`;
  } else if (!v.over) {
    btns = `<button class="btn" disabled>等待对手……</button>`;
  }
  btns += `<button class="link-btn" data-a="rules">规则</button>`;
  $('actions').innerHTML = btns;

  $('log').innerHTML = v.log.map(l => `<div>${esc(l)}</div>`).join('');
  $('log').scrollTop = $('log').scrollHeight;
  renderDetail();

  // 弹窗：召将 / 结算
  if (me.summonOptions) showSummon(me.summonOptions);
  else if (v.over) { if (!S.resultShown) { S.resultShown = true; setTimeout(showResult, 900); } else if (!$('modal').classList.contains('hidden')) showResult(); }
  else if ($('modal').dataset.kind === 'summon') closeModal();
}

function renderDetail() {
  const c = S.sel ? findCard(S.sel) : (S.inspect && S.inspect.emperor ? S.inspect : (S.inspect ? findCard(S.inspect.uid) || S.inspect : null));
  $('detail').innerHTML = detailHtml(c);
}

// 点击：手牌、空位、场上牌
$('game').addEventListener('click', (e) => {
  const v = S.view; if (!v) return;
  const btn = e.target.closest('[data-a]');
  if (btn) {
    const a = btn.dataset.a;
    if (a === 'rules') return showRules();
    if (a === 'ult') return confirmUlt();
    if (a === 'home') { location.href = LOCAL ? location.href.split('#')[0] : '/'; return; }
    S.sel = null;
    return act({ t: a });
  }
  const slot = e.target.closest('.slot');
  if (slot && slot.classList.contains('target') && S.sel) {
    act({ t: 'deploy', uid: S.sel, zone: slot.dataset.zone, idx: Number(slot.dataset.idx) });
    S.sel = null;
    return;
  }
  const cardEl = e.target.closest('.card');
  if (cardEl && cardEl.dataset.uid) {
    const uid = cardEl.dataset.uid;
    const inHand = v.me.hand.some(c => c.uid === uid);
    if (inHand) { S.sel = S.sel === uid ? null : uid; S.inspect = null; }
    else { S.sel = null; S.inspect = findCard(uid); }
    renderGame();
  }
});

// ---------- 弹窗 ----------
function openModal(kind, html) { const m = $('modal'); m.dataset.kind = kind; m.innerHTML = `<div class="modal-box">${html}</div>`; m.classList.remove('hidden'); }
function closeModal() { const m = $('modal'); m.classList.add('hidden'); m.dataset.kind = ''; }

function showSummon(opts) {
  openModal('summon', `<h3>将星降临 · 三选一</h3><div class="choices">${opts.map(c => `<div class="choice" data-uid="${c.uid}">${cardHtml(c, { text: true })}</div>`).join('')}</div>
    <p class="hint" style="margin-top:12px">选中的名人会加入你的手牌。</p>`);
  $('modal').querySelectorAll('.choice').forEach(el => { el.onclick = () => { act({ t: 'pick', uid: el.dataset.uid }); closeModal(); }; });
}

function confirmUlt() {
  const u = S.view.me.emperor.ult;
  openModal('confirm', `<h3>发动天命「${esc(u.name)}」？</h3><p class="hint" style="font-size:15px;color:#f0d9b0">${esc(u.text)}</p>
    <p class="hint">每局只能用一次。</p><div class="row"><button class="btn primary" id="ultYes">发动</button><button class="btn" id="ultNo">再想想</button></div>`);
  $('ultYes').onclick = () => { closeModal(); S.sel = null; act({ t: 'ult' }); };
  $('ultNo').onclick = closeModal;
}

function showResult() {
  const v = S.view; if (!v || !v.over) return;
  const win = v.winner === v.you, draw = v.winner === -1;
  const r = S.room || { players: [] };
  const opWants = r.players[1 - S.you] && r.players[1 - S.you].rematch;
  const iWant = r.players[S.you] && r.players[S.you].rematch;
  openModal('result', `<div class="result-title ${win ? 'win' : 'lose'}">${draw ? '平局' : win ? '胜利' : '败北'}</div>
    <p class="hint">${esc(v.endReason || '')}</p>
    ${opWants && !iWant ? `<p class="hint" style="color:var(--gold2)">对手想再来一局！</p>` : ''}
    <div class="row"><button class="btn primary" id="rematchBtn" ${iWant ? 'disabled' : ''}>${iWant ? '等待对手……' : '再来一局'}</button>
    <button class="btn" id="homeBtn">返回首页</button><button class="btn" id="viewBtn">看看战场</button></div>`);
  $('rematchBtn').onclick = () => send({ t: 'rematch' });
  $('homeBtn').onclick = () => { location.href = LOCAL ? location.href.split('#')[0] : '/'; };
  $('viewBtn').onclick = closeModal;
}

function showRules() {
  openModal('rules', `<h3>玩法说明</h3><div class="rules">
    <h4>目标</h4>把对方<b>皇帝</b>的血量打到 0。
    <h4>每回合三步</h4>
    <b>① 征兵：</b>一张张翻牌，点数相加不能超过上限（一般是 21）。随时可以<b>收兵</b>，把翻到的牌收进手牌。
    恰好凑满叫<b>满编</b>，额外再拿一张；超过叫<b>兵变</b>，本回合翻的牌全部作废（补偿 2 颗将星）。<br>
    <b>② 部署：</b>武将上<b>前线</b>（5 路），文人进<b>朝堂</b>（3 个位置）。每回合可以换下一个已经在场的单位。<br>
    <b>③ 结束回合：</b>你的武将从左到右攻击对面同一路的敌军，对面那路没人就直接打皇帝。刚部署的武将要等一回合（骑兵有冲锋，马上能打）。
    <h4>兵种克制</h4>枪克骑、骑克弓、弓克枪，克制时伤害翻倍。弓兵会远射，专打敌方血最少的单位。
    <h4>将星</h4>每翻到一张无名小兵得 1 颗。攒满 10 颗可以<b>召将</b>：从三位名人中选一位加入手牌。
    <h4>合编精锐</h4>前线有 3 个同兵种的无名武将时，自动合并成一支精锐。
    <h4>同朝加成</h4>和你的皇帝同朝代的武将上场 +1 血；前线 5 路全是本朝武将时，每回合额外得 1 颗将星。
    <h4>背水一战</h4>皇帝血量第一次跌破 20 和 10 时，下回合征兵上限 +3，并得 2 颗将星。
    <h4>天命</h4>皇帝的大招，自己的第 ${S.view ? S.view.ultTurn : 4} 回合起可用，每局一次。
    <h4>其他</h4>手牌最多 7 张。牌库翻完会把弃牌洗回去，但皇帝要掉 3 血。双方合计 30 回合还没分胜负，比皇帝剩余血量。
  </div><div class="row"><button class="btn primary" id="closeRules">明白了</button></div>`);
  $('closeRules').onclick = () => { closeModal(); if (S.view && S.view.me.summonOptions) showSummon(S.view.me.summonOptions); };
}

// ---------- 特效 ----------
let bannerChain = Promise.resolve();
function banner(text, red) {
  bannerChain = bannerChain.then(() => new Promise(res => {
    const b = $('banner');
    b.textContent = text; b.className = 'banner' + (red ? ' red' : '');
    void b.offsetWidth; b.classList.add('show');
    setTimeout(res, 850);
  }));
}
function shake() { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
function floatAt(el, text, crit) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'float' + (crit ? ' crit' : '');
  f.textContent = text;
  f.style.left = (r.left + r.width / 2) + 'px';
  f.style.top = (r.top + r.height / 3) + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1000);
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function fxTarget(f) {
  const rel = f.side === S.view.you ? 'me' : 'op';
  if (f.zone === 'emp') return document.querySelector(`[data-fx="emp-${rel}"]`);
  return $(`slot-${rel}-${f.zone}-${f.idx}`);
}

async function playFx(list, prevCurrent) {
  const you = S.view.you;
  for (const f of list) {
    if (f.k === 'bust') { banner(f.side === you ? '兵变！' : '对手兵变！', true); shake(); }
    else if (f.k === 'full') banner(f.side === you ? '满编！' : '对手满编');
    else if (f.k === 'merge') banner('合编精锐');
    else if (f.k === 'banner') banner(f.text, f.text === '逃兵混入' || f.text === '背水一战');
    else if (f.k === 'ult') {
      const o = $('ultOverlay');
      o.innerHTML = `<div class="who">${esc(f.emperor)} · 天命</div><div class="uname">${esc(f.name)}</div><div class="utext">${esc(f.text)}</div>`;
      o.classList.remove('hidden');
      await sleep(1800);
      o.classList.add('hidden');
    } else if (f.k === 'dmg') {
      const el = fxTarget(f);
      floatAt(el, '-' + f.n, f.counter);
      if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      if (f.zone === 'emp' && f.side === you) shake();
      await sleep(140);
    } else if (f.k === 'turn' && f.side === you && prevCurrent !== you) banner('你的回合');
  }
}

// ---------- 提示 ----------
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------- 启动 ----------
if (LOCAL) {
  document.body.classList.add('standalone');
  $('botBtn').textContent = '开始对战';
  document.querySelector('.tagline').textContent = '单机体验版 · 和电脑对战';
}
connect();
const urlRoom = LOCAL ? null : new URLSearchParams(location.search).get('room');
if (urlRoom) {
  $('codeInput').value = urlRoom.toUpperCase();
  if (store.get('qs_name')) joinRoom(urlRoom.toUpperCase());
}
