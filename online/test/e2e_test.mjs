// 端到端：wrangler dev 起在 8787 后运行 node test/e2e_test.mjs。两个浏览器对打 + 观战 + 断线重连 + 撤销。
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const b = await chromium.launch();
const mk = async () => { const c = await b.newContext({viewport: {width: 1400, height: 900}}); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
const W = (p, f, a) => p.evaluate(f, a);
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const st = p => W(p, () => { const g = __whGame.g; return g && {ph: g.ph, turn: g.st.turn, owner: g.owner(), pend: g.st.pending && g.st.pending.kind, pside: g.st.pending && g.st.pending.side, res: g.st.result, sides: __whGame.sess.sides, rng: g.st.rng}; });
const p1 = await mk(); await p1.goto(BASE); await ready(p1);
await W(p1, () => { document.querySelector('#verSel').value = 'classic'; __whGame.srvCreate('J'); });
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
ok('建房得到房间码', /^[2-9A-Z]{6}$/.test(code), code);
let s1 = await st(p1); ok('房主坐日方', s1.sides[0] === 'J', JSON.stringify(s1));
ok('客户端拿不到随机数种子', s1.rng === undefined);
const p2 = await mk(); await p2.goto(BASE + '?room=' + code); await ready(p2);
await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
let s2 = await st(p2); ok('对手用链接加入，坐中方', s2.sides[0] === 'C', JSON.stringify(s2.sides));
const p3 = await mk(); await p3.goto(BASE + '?room=' + code); await ready(p3);
await p3.waitForFunction(() => __whGame.g, null, {timeout: 15000});
ok('第三人观战', (await st(p3)).sides.length === 0);
// 整改第一期：双方都点了“准备好了”才开局
await p1.click('#roomcard [data-rm="ready"]'); await p2.click('#roomcard [data-rm="ready"]');
await p1.waitForFunction(() => __whGame.net.info && __whGame.net.info.started === true, null, {timeout: 8000});
// 整改第二期：开局先是中方部署，中方点完成后日方才走
await p2.waitForFunction(() => __whGame.actor() === 'C' && __whGame.g.st.setup0, null, {timeout: 8000});
await W(p2, () => __whGame.g.doEnd('C'));
await p1.waitForFunction(() => __whGame.actor() === 'J', null, {timeout: 8000});
ok('双方就绪后开局', await W(p1, () => __whGame.actor() === 'J'));
// 日方找一支能动的部队移动
const mv = await W(p1, () => { const g = __whGame.g; for (let k = 0; k < 1; k++) for (const u of g.st.units.filter(u => u.side === 'J' && u.kind === 'unit' && /^\d{4}$/.test(u.loc))) { const o = Object.keys(g.moveOptions(u)); if (o.length) return [u.id, o[0], u.loc]; } return null; });
const sync = async (p, f, a) => { for (let i = 0; i < 50; i++) { if (await W(p, f, a)) return true; await p.waitForTimeout(100); } return false; };
const pressEnd = async p => { const s = await st(p); await W(p, () => document.querySelector('#btnEnd').click()); return s; };
if (!mv) { await pressEnd(p1); }
// 走到日方移动阶段
for (let i = 0; i < 6; i++) { const s = await st(p1); if (/J-move/.test(s.ph)) break; if (s.owner === 'J') await pressEnd(p1); else if (s.owner === 'C') await pressEnd(p2); await p1.waitForTimeout(400); }
s1 = await st(p1); ok('走到日方移动阶段', /J-move/.test(s1.ph), s1.ph);
const m2 = await W(p1, () => { const g = __whGame.g; for (const u of g.st.units.filter(u => u.side === 'J' && u.kind === 'unit' && /^\d{4}$/.test(u.loc))) { const o = Object.keys(g.moveOptions(u)).filter(h => /^\d{4}$/.test(h)); if (o.length) return [u.id, o[o.length - 1], u.loc]; } return null; });
await W(p1, m => __whGame.g.doMove('J', m[0], m[1]), m2);
ok('移动后对手画面同步', await sync(p2, m => __whGame.g.unit(m[0]).loc === m[1], m2), m2.join(' '));
ok('观战画面同步', await sync(p3, m => __whGame.g.unit(m[0]).loc === m[1], m2));
ok('撤销按钮可用', await sync(p1, () => !document.querySelector('#btnUndo').disabled));
await W(p1, () => document.querySelector('#btnUndo').click());
ok('撤销后双方都回到原位', await sync(p2, m => __whGame.g.unit(m[0]).loc === m[2], m2));
// 中方不能替日方操作
await W(p2, m => __whGame.g.doMove('C', m[0], m[1]), m2);
await p2.waitForTimeout(500); ok('中方动不了日方部队', await W(p2, m => __whGame.g.unit(m[0]).loc === m[2], m2));
// 断线重连
await W(p2, () => { window.__oldWs = 1; });
await W(p2, () => { const n = document.querySelector('#online'); window.__t0 = n.textContent; });
await p2.evaluate(() => { /* 模拟断网 */ const s = __whGame.sess; }); 
const before = (await st(p2)).sides[0];
await W(p2, () => __whGame.net.ws.close());
ok('断线后自动重连', await sync(p2, () => __whGame.net.up && __whGame.net.ws.readyState === 1, null), '');
ok('重连后仍是中方', (await st(p2)).sides[0] === before);
// 刷新页面后凭本地凭证回到座位
await p2.reload(); await ready(p2); await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
ok('刷新后回到中方座位', (await st(p2)).sides[0] === 'C');
// 双方轮流结束阶段打几个回合
const t0 = Date.now();
for (let i = 0; i < 400; i++) {
  const s = await st(p1); if (s.res || s.turn >= 4) break;
  const side = s.pend ? s.pside : s.owner; if (!side) { await p1.waitForTimeout(150); continue; }
  const p = side === 'J' ? p1 : p2;
  await W(p, s => { const g = __whGame.g, P = g.st.pending;
    if (P && P.kind === 'loss') g.doLoss(s, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(s, false); else if (P && P.kind === 'advance') g.doAdvance(s, []); else if (P && P.kind === 'react') g.doReact(s, null); else g.doEnd(s); }, side);
  await sync(p1, v => { const g = __whGame.g; return g.ph + g.st.turn + !!g.st.pending !== v; }, s.ph + s.turn + !!s.pend);
}
s1 = await st(p1); s2 = await st(p2);
ok('两人轮流打到第4回合', s1.turn >= 4, `第${s1.turn}回合 ${Math.round((Date.now() - t0) / 1000)}秒`);
ok('双方局面一致', s1.ph === s2.ph && s1.turn === s2.turn);
for (const [n, p] of [['日方', p1], ['中方', p2], ['观战', p3]]) ok(n + '页面无脚本错误', !p.errs.length, p.errs.slice(0, 2).join(' | '));
await p2.screenshot({path: '/tmp/shots/ws-c.png'});
console.log(`${pass}/${pass + fail} 通过`); await b.close(); process.exit(fail ? 1 : 0);
