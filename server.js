// 青史对决 - 联机服务器：网页 + WebSocket 房间
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const E = require('./game/engine');
const B = require('./game/bot');
const C = require('./game/cards');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

// ---------- 静态网页 ----------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = url.pathname === '/' ? '/index.html' : url.pathname;
  const full = path.normalize(path.join(PUBLIC, file));
  if (!full.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------- 房间 ----------
const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => { let c; do { c = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); } while (rooms.has(c)); return c; };
const META = { emperors: C.EMPERORS, keywords: C.KEYWORDS, dynasties: C.DYNASTIES };
const genToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function newSlot(name, token) { return { name: String(name || '无名氏').slice(0, 12), token, ws: null, emperorId: null, rematch: false, bot: false }; }

function roomInfo(room) {
  return {
    code: room.code, status: room.game ? (room.game.over ? 'over' : 'playing') : 'lobby', vsBot: room.vsBot,
    players: room.slots.map(s => s && { name: s.name, emperorId: s.emperorId, connected: s.bot || !!(s.ws && s.ws.readyState === 1), bot: s.bot, rematch: s.rematch }),
  };
}

function send(ws, msg) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); }

function broadcast(room, fx = []) {
  room.slots.forEach((s, i) => {
    if (!s || s.bot) return;
    send(s.ws, { t: 'room', room: roomInfo(room), you: i });
    if (room.game) send(s.ws, { t: 'state', view: E.view(room.game, i), fx });
  });
}

function startGame(room) {
  room.game = E.newGame(room.slots.map(s => ({ name: s.name, emperorId: s.emperorId })));
  room.slots.forEach(s => { s.rematch = false; });
  const fx = E.takeFx(room.game);
  broadcast(room, fx);
  scheduleBot(room);
}

function scheduleBot(room) {
  const g = room.game;
  if (!g || g.over || room.botTimer) return;
  const slot = room.slots[g.current];
  if (!slot || !slot.bot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!room.game || room.game !== g || g.over) return;
    const a = B.nextAction(g, g.current);
    try { E.apply(g, g.current, a); } catch (e) { console.error('bot error', e.message); try { E.apply(g, g.current, { t: 'end' }); } catch (_) {} }
    broadcast(room, E.takeFx(g));
    scheduleBot(room);
  }, g.phase === 'draw' ? 750 : 600);
}

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.room = null; ws.slot = -1;
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    try { handle(ws, m); } catch (e) {
      if (e instanceof E.RuleError) send(ws, { t: 'error', msg: e.message });
      else { console.error(e); send(ws, { t: 'error', msg: '服务器出错了' }); }
    }
  });
  ws.on('close', () => {
    const room = ws.room && rooms.get(ws.room);
    if (!room) return;
    const s = room.slots[ws.slot];
    if (s && s.ws === ws) s.ws = null;
    broadcast(room);
    room.lastActive = Date.now();
  });
});

function handle(ws, m) {
  if (m.t === 'create') {
    const code = genCode();
    const token = genToken();
    const room = { code, slots: [newSlot(m.name, token), null], game: null, vsBot: !!m.vsBot, lastActive: Date.now(), botTimer: null };
    if (room.vsBot) {
      const bot = newSlot('电脑', 'bot');
      bot.bot = true;
      bot.emperorId = C.EMPERORS[Math.floor(Math.random() * C.EMPERORS.length)].id;
      room.slots[1] = bot;
    }
    rooms.set(code, room);
    attach(ws, room, 0);
    send(ws, { t: 'joined', code, you: 0, token, meta: META });
    broadcast(room);
    return;
  }

  if (m.t === 'join') {
    const code = String(m.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return send(ws, { t: 'error', msg: '房间不存在，检查一下房间号', fatal: true });
    let idx = room.slots.findIndex(s => s && !s.bot && m.token && s.token === m.token);
    if (idx < 0) {
      idx = room.slots.findIndex(s => !s);
      if (idx < 0) return send(ws, { t: 'error', msg: '房间已满', fatal: true });
      room.slots[idx] = newSlot(m.name, genToken());
    }
    attach(ws, room, idx);
    send(ws, { t: 'joined', code, you: idx, token: room.slots[idx].token, meta: META });
    broadcast(room);
    return;
  }

  const room = ws.room && rooms.get(ws.room);
  if (!room) return send(ws, { t: 'error', msg: '你还没进入房间' });
  const me = room.slots[ws.slot];
  room.lastActive = Date.now();

  if (m.t === 'pick') {
    if (room.game && !room.game.over) throw new E.RuleError('对局进行中，不能更换皇帝');
    if (!C.EMPERORS.some(e => e.id === m.emperorId)) throw new E.RuleError('没有这位皇帝');
    me.emperorId = m.emperorId;
    room.game = null;
    if (room.slots.every(s => s && s.emperorId)) return startGame(room);
    return broadcast(room);
  }

  if (m.t === 'act') {
    if (!room.game) throw new E.RuleError('对局还没开始');
    E.apply(room.game, ws.slot, m.action || {});
    broadcast(room, E.takeFx(room.game));
    scheduleBot(room);
    return;
  }

  if (m.t === 'rematch') {
    if (!room.game || !room.game.over) return;
    me.rematch = true;
    room.slots.forEach(s => { if (s && s.bot) { s.rematch = true; s.emperorId = C.EMPERORS[Math.floor(Math.random() * C.EMPERORS.length)].id; } });
    if (room.slots.every(s => s && s.rematch)) {
      // 回到选皇帝界面
      room.game = null;
      room.slots.forEach(s => { s.rematch = false; if (!s.bot) s.emperorId = null; });
    }
    return broadcast(room);
  }
}

function attach(ws, room, idx) {
  const s = room.slots[idx];
  if (s.ws && s.ws !== ws) { try { s.ws.close(); } catch (_) {} }
  s.ws = ws;
  ws.room = room.code;
  ws.slot = idx;
}

// 清理 2 小时无人活动的房间
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    const anyone = room.slots.some(s => s && !s.bot && s.ws && s.ws.readyState === 1);
    if (!anyone && now - room.lastActive > 2 * 3600 * 1000) { clearTimeout(room.botTimer); rooms.delete(code); }
  }
}, 10 * 60 * 1000);

server.listen(PORT, () => console.log(`青史对决已启动：http://localhost:${PORT}`));

module.exports = { server };
