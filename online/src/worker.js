// Cloudflare Worker：大厅接口 + 每局一个 Durable Object 房间（WebSocket，休眠时不计费）
import {DurableObject} from 'cloudflare:workers';
import {newRoom, apply, redact, makeCode, makeToken, validCode} from './core.js';
import {LOCK, applyLock} from './lock.js';

const J = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}});
const clean = s => String(s || '').replace(/[<>&"']/g, '').slice(0, 16);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/api/ping') return J({ok: true, server: 'wuhan1938', lock: LOCK});
    if (p === '/api/rooms' && req.method === 'POST') {
      let o = {}; try { o = await req.json(); } catch (e) {}
      for (let i = 0; i < 6; i++) {
        const code = makeCode(), stub = env.ROOM.get(env.ROOM.idFromName(code));
        const r = await stub.fetch('https://room/init', {method: 'POST', body: JSON.stringify(applyLock({code, scen: o.scen === 'jj' ? 'jj' : '', ver: o.ver, side: o.side === 'C' ? 'C' : 'J', name: clean(o.name), fog: o.fog === 'std' || o.fog === 'light' ? o.fog : ''}))});
        if (r.status !== 409) return r;
      }
      return J({err: '房间码用完了，请再试一次'}, 503);
    }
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
    if (p === '/init') {
      if (await this.load()) return J({err: 'exists'}, 409);
      const o = await req.json();
      this.room = newRoom({code: o.code, scen: o.scen, ver: o.ver, fog: o.fog});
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
    const seat = s => r.seats[s] ? {name: r.seats[s].name, online: on[s]} : null;
    return {code: r.code, ver: r.ver, rules: r.st.ver, enh: !!(r.st.opts && (r.st.opts.enh || r.st.opts.sup)), scen: r.st.scen || '', fog: r.st.fog || '', turn: r.st.turn, over: !!r.st.result, seats: {J: seat('J'), C: seat('C')}, watchers: on.w};
  }
  online() { const o = {J: false, C: false, w: 0}; for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (a.side) o[a.side] = true; else if (a.hello) o.w++; } return o; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  stateFor(side) { return {t: 'state', ver: this.room.ver, st: redact(this.room.st, side), undo: side ? this.room.undo[side].length > 0 : false}; }
  broadcast() {
    const info = this.info();
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (!a.hello) continue; this.send(ws, this.stateFor(a.side)); this.send(ws, {t: 'room', info}); }
  }
  peers() { const info = this.info(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment() || {}; if (a.hello) this.send(ws, {t: 'room', info}); } }

  async webSocketMessage(ws, data) {
    const room = await this.load(); if (!room) { ws.close(1011, 'no room'); return; }
    let m; try { m = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data)); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (m.t === 'ping') { this.send(ws, {t: 'pong'}); return; }
    if (m.t === 'hello') {
      let side = ['J', 'C'].find(s => room.seats[s] && m.token && room.seats[s].token === m.token) || null, token = side ? m.token : null;
      if (!side && (m.want === 'J' || m.want === 'C') && !room.seats[m.want]) { side = m.want; token = makeToken(); room.seats[side] = {token, name: clean(m.name)}; await this.save(); }
      if (side && m.name) room.seats[side].name = clean(m.name);
      ws.serializeAttachment({side, hello: true});
      this.send(ws, {t: 'welcome', side, token, code: room.code});
      this.send(ws, this.stateFor(side)); this.peers();
      return;
    }
    if (m.t === 'cmd') {
      if (!a.hello) return;
      const r = apply(room, a.side, m);
      if (r.err) { this.send(ws, {t: 'err', msg: r.err, id: m.id}); return; }
      await this.save(); this.broadcast();
      this.send(ws, {t: 'ack', id: m.id});
    }
  }
  async webSocketClose(ws, code, reason) { try { ws.serializeAttachment({}); ws.close(code === 1005 ? 1000 : code, 'bye'); } catch (e) {} this.peers(); }
  async webSocketError(ws) { this.peers(); }
}
