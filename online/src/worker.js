// Cloudflare Worker：大厅接口 + 每局一个 Durable Object 房间（WebSocket，休眠时不计费）
import {DurableObject} from 'cloudflare:workers';
import {WH, newRoom, apply, redact, makeCode, makeToken, validCode, setReady, summary, voteRematch, seriesInfo, addChat, PHRASES} from './core.js';
import {LOCK, P2, P5, P6, applyLock} from './lock.js';

const J = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});
const clean = s => String(s || '').replace(/[<>&"']/g, '').trim().slice(0, 16);
const STALE = 45000;   // 这么久没收到心跳（网页每15秒发一次）就算掉线：断网、合上电脑时连接不会马上断开，只能靠心跳判断
const STATS = 'STATS-LOG';   // 对局记录存在同一个 Room 类的一个专用实例里（名字不是合法房间码，外面进不来）

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/api/ping') return J({ok: true, server: 'wuhan1938', lock: LOCK, p2: P2 !== false, p5: P2 !== false && P5 !== false, p6: P2 !== false && P5 !== false && P6 !== false});
    if (p === '/api/rooms' && req.method === 'POST') {
      let o = {}; try { o = await req.json(); } catch (e) {}
      for (let i = 0; i < 6; i++) {
        const code = makeCode(), stub = env.ROOM.get(env.ROOM.idFromName(code));
        const r = await stub.fetch('https://room/init', {method: 'POST', body: JSON.stringify(applyLock({code, scen: o.scen === 'jj' ? 'jj' : '', ver: o.ver, side: o.side === 'C' ? 'C' : 'J', name: clean(o.name), fog: o.fog === 'std' || o.fog === 'light' ? o.fog : '', handi: Math.max(-5, Math.min(5, Math.round(+o.handi) || 0))}))});
        if (r.status !== 409) return r;
      }
      return J({err: '房间码用完了，请再试一次'}, 503);
    }
    if (p === '/api/stats') return env.ROOM.get(env.ROOM.idFromName(STATS)).fetch('https://room/stats');
    const m = p.match(/^\/api\/rooms\/([^/]+)(\/ws)?$/);
    if (m) {
      const code = m[1].toUpperCase(); if (!validCode(code)) return J({err: '房间码不对'}, 404);
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      return stub.fetch(new Request('https://room/' + (m[2] ? 'ws' : 'info'), req));
    }
    if (p.startsWith('/api/')) return J({err: 'not found'}, 404);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', {status: 404});
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.room = null; }
  async load() { if (!this.room) this.room = (await this.ctx.storage.get('room')) || null; return this.room; }
  async save() { await this.ctx.storage.put('room', this.room); }

  async fetch(req) {
    const p = new URL(req.url).pathname;
    // 对局记录（只有 STATS 那个实例会收到）：每局一条，键按结束时间排
    if (p === '/log' && req.method === 'POST') { const o = await req.json(); await this.ctx.storage.put(`res:${String(o.at || Date.now()).padStart(15, '0')}:${o.code}`, o); return J({ok: true}); }
    if (p === '/stats') { const m = await this.ctx.storage.list({prefix: 'res:', reverse: true, limit: 300}); return J({games: [...m.values()]}); }
    if (p === '/init') {
      if (await this.load()) return J({err: 'exists'}, 409);
      const o = await req.json();
      this.room = newRoom({code: o.code, scen: o.scen, ver: o.ver, fog: o.fog, lobby: true, p2: P2 !== false ? undefined : false, p5: P5 !== false ? undefined : false, p6: P6 !== false ? undefined : false, handi: o.handi});
      const token = makeToken(); this.room.seats[o.side] = {token, name: o.name || ''};
      await this.save();
      return J({code: o.code, side: o.side, token});
    }
    const room = await this.load(); if (!room) return J({err: '没有这个房间'}, 404);
    if (p === '/info') return J(this.info());
    if (p === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return J({err: '需要 WebSocket'}, 426);
      const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1]); pair[1].serializeAttachment({side: null});
      return new Response(null, {status: 101, webSocket: pair[0]});
    }
    return J({err: 'not found'}, 404);
  }

  info() {
    const r = this.room, on = this.online();
    const seat = s => r.seats[s] ? {name: r.seats[s].name, online: on[s], off: on[s] ? 0 : (r.seats[s].off || 0)} : null;   // off＝掉线的时刻（毫秒），在线时为0
    const started = r.started !== false;
    return {code: r.code, ver: r.ver, rules: r.st.ver, enh: !!(r.st.opts && (r.st.opts.enh || r.st.opts.sup)), scen: r.st.scen || '', fog: r.st.fog || '', turn: r.st.turn, over: !!r.st.result, seats: {J: seat('J'), C: seat('C')}, watchers: on.w,
      p2: !!(r.st.opts && r.st.opts.p2), p5: !!(r.st.opts && r.st.opts.p5), p6: !!(r.st.opts && r.st.opts.p6), handi: (r.st.opts && r.st.opts.handi) || 0, setup: !!r.st.setup0, series: seriesInfo(r),
      started, ready: started ? null : {J: !!r.ready.J, C: !!r.ready.C}, owner: started && !r.st.result ? new WH.Game(r.st).owner() : null, now: Date.now()};
  }
  online() { const now = Date.now(), o = {J: false, C: false, w: 0}; for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (!a.hello || now - (a.seen || 0) > STALE) continue; if (a.side) o[a.side] = true; else o.w++; } return o; }
  // 心跳时顺手查一遍：哪个座位的连接都没心跳了，记下掉线时刻并告诉其他人；又有心跳了就恢复
  async sweep(room) {
    const on = this.online(); let ch = false;
    for (const s of ['J', 'C']) { const seat = room.seats[s]; if (!seat) continue;
      if (!on[s] && !seat.off) { seat.off = Date.now(); ch = true; } else if (on[s] && seat.off) { delete seat.off; ch = true; } }
    if (ch) { await this.save(); this.peers(); }
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  stateFor(side) { return {t: 'state', ver: this.room.ver, game: this.room.game || 1, st: redact(this.room.st, side), undo: side ? this.room.undo[side].length > 0 : false}; }
  broadcast() {
    const info = this.info();
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (!a.hello) continue; this.send(ws, this.stateFor(a.side)); this.send(ws, {t: 'room', info}); }
  }
  peers() { const info = this.info(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (a.hello) this.send(ws, {t: 'room', info}); } }

  async webSocketMessage(ws, data) {
    const room = await this.load(); if (!room) { ws.close(1011, 'no room'); return; }
    let m; try { m = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data)); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (a.hello) { a.seen = Date.now(); ws.serializeAttachment(a); }
    if (m.t === 'ping') { this.send(ws, {t: 'pong'}); await this.sweep(room); return; }
    if (m.t === 'hello') {
      let side = ['J', 'C'].find(s => room.seats[s] && m.token && room.seats[s].token === m.token) || null, token = side ? m.token : null;
      if (!side && (m.want === 'J' || m.want === 'C') && !room.seats[m.want]) { side = m.want; token = makeToken(); room.seats[side] = {token, name: clean(m.name)}; await this.save(); }
      if (side && m.name && room.seats[side].name !== clean(m.name)) { room.seats[side].name = clean(m.name); await this.save(); }
      if (side && room.seats[side].off) { delete room.seats[side].off; await this.save(); }
      // 老页面（上线前就开着、没刷新的）不会发“准备好了”：它一入座就直接开局，免得卡在开局前
      if (side && room.started === false && !(m.v >= 2)) { room.started = true; room.startedAt = Date.now(); await this.save(); }
      ws.serializeAttachment({side, hello: true, seen: Date.now()});
      this.send(ws, {t: 'welcome', side, token, code: room.code});
      this.send(ws, this.stateFor(side)); this.send(ws, {t: 'chatlog', list: room.chat || [], phrases: PHRASES}); this.peers(); await this.sweep(room);
      return;
    }
    if (m.t === 'ready') {   // 开局前：准备好了 / 取消
      if (!a.hello) return;
      const r = setReady(room, a.side, m.on !== false);
      if (r.err) { this.send(ws, {t: 'err', msg: r.err}); return; }
      await this.save(); if (r.started) this.broadcast(); else this.peers();
      return;
    }
    if (m.t === 'again') {   // 打完之后：换边再战（双方都点了才开）
      if (!a.hello) return;
      const r = voteRematch(room, a.side, m.on !== false);
      if (r.err) { this.send(ws, {t: 'err', msg: r.err}); return; }
      await this.save();
      if (!r.swapped) { this.peers(); return; }
      // 座位对调了：每条连接换到新的一边，重新发一次“你是哪一方”
      for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment() || {}; if (!b.hello || !b.side) continue;
        b.side = b.side === 'J' ? 'C' : 'J'; w.serializeAttachment(b);
        this.send(w, {t: 'welcome', side: b.side, token: room.seats[b.side].token, code: room.code, swapped: true}); }
      this.broadcast();
      return;
    }
    if (m.t === 'chat') {   // 聊天：发给房间里所有人（含观战）
      if (!a.hello) return;
      const r = addChat(room, a.side, m);
      if (r.err) { this.send(ws, {t: 'err', msg: r.err}); return; }
      await this.save();
      for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment() || {}; if (b.hello) this.send(w, {t: 'chat', m: r.msg}); }
      return;
    }
    if (m.t === 'name') {   // 改昵称
      if (!a.hello || !a.side || !room.seats[a.side]) return;
      room.seats[a.side].name = clean(m.name); await this.save(); this.peers();
      return;
    }
    if (m.t === 'cmd') {
      if (!a.hello) return;
      const r = apply(room, a.side, m);
      if (r.err) { this.send(ws, {t: 'err', msg: r.err, id: m.id}); return; }
      const over = !!room.st.result && !room.logged; if (over) room.logged = true;
      await this.save(); this.broadcast();
      this.send(ws, {t: 'ack', id: m.id});
      if (over) { try { await this.env.ROOM.get(this.env.ROOM.idFromName(STATS)).fetch('https://room/log', {method: 'POST', body: JSON.stringify(summary(room))}); } catch (e) { console.error('log', e && e.stack); } }   // 对局结束：战果记一条
    }
  }
  async webSocketClose(ws, code, reason) { await this.gone(ws); try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch (e) {} this.peers(); }
  async webSocketError(ws) { await this.gone(ws); this.peers(); }
  // 一条连接断了：这个座位要是没有别的连接了，记下掉线时刻（给对手看“离线几分钟”）
  async gone(ws) {
    let a = {}; try { a = ws.deserializeAttachment() || {}; ws.serializeAttachment({}); } catch (e) {}
    const room = await this.load(); if (!room || !a.side || !room.seats[a.side]) return;
    if (!this.online()[a.side]) { room.seats[a.side].off = Date.now(); await this.save(); }
  }
}
