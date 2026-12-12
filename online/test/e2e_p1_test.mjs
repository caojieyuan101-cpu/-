// 整改第一期（双人对战流程）端到端：邀请面板、双方就绪、昵称、轮到你提醒、座位链接、断线重连、离线时长、对局记录。
// 用法：wrangler dev 起在 8787 后运行 node test/e2e_p1_test.mjs（要一分多钟：其中断网 30 秒、把一局打到结束）
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
const OFF_MS = +(process.env.OFF_MS || 30000);
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const b = await chromium.launch();
const mkCtx = () => b.newContext({viewport: {width: 1400, height: 900}, permissions: ['clipboard-read', 'clipboard-write']});
const mkPage = async c => { const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
const W = (p, f, a) => p.evaluate(f, a);
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const sync = async (p, f, a, n = 60) => { for (let i = 0; i < n; i++) { if (await W(p, f, a)) return true; await p.waitForTimeout(100); } return false; };
const st = p => W(p, () => { const g = __whGame.g; return g && {ph: g.ph, turn: g.st.turn, owner: g.owner(), pend: g.st.pending && g.st.pending.kind, pside: g.st.pending && g.st.pending.side, res: g.st.result, sides: __whGame.sess.sides, n: g.st.log.length}; });
const toasts = p => W(p, () => [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join(' | '));
const status = p => W(p, () => document.querySelector('#online').textContent);

// ---- 1. 建房：自动弹邀请面板 ----
const c1 = await mkCtx(), p1 = await mkPage(c1); await p1.goto(BASE); await ready(p1);
await W(p1, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); __whGame.srvCreate('J'); });
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g && __whGame.net.info, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
ok('建房后自动弹出邀请面板', await sync(p1, () => !document.querySelector('#roombox').hidden));
ok('面板大字显示房间号', (await p1.innerText('#roomcard .code')).replace(/\s/g, '') === code, code);
await p1.click('#roomcard [data-rm="copy"]');
const clip = await W(p1, () => navigator.clipboard.readText());
ok('「复制邀请链接」复制的是带房间号的链接', clip === BASE + '?room=' + code, clip);
const seats1 = await p1.innerText('#roomcard');
ok('面板显示座位：日方是你，中方空位', /日方\s*你/.test(seats1) && /中方\s*空位/.test(seats1));
ok('开局前顶栏写“未开局”，结束阶段按钮不能点', /未开局/.test(await p1.innerText('#whoChip')) && await W(p1, () => document.querySelector('#btnEnd').disabled));
const n0 = (await st(p1)).n;
await W(p1, () => __whGame.g.doEnd('J')); await p1.waitForTimeout(500);
ok('对手没到：房主走不了（服务器拒绝）', (await st(p1)).ph === 'C-setup' && (await st(p1)).n === n0 && /还没开局/.test(await toasts(p1)), await toasts(p1));
await p1.fill('#rmName', '老曹'); await p1.click('#roomcard [data-rm="name"]');
await p1.click('#roomcard [data-rm="ready"]');
ok('房主先点准备：显示已就绪，但还不开局', await sync(p1, () => /已就绪/.test(document.querySelector('#roomcard').innerText) && __whGame.net.info.started === false));

// ---- 2. 对手用邀请链接进来 ----
const c2 = await mkCtx(), p2 = await mkPage(c2); await p2.goto(clip); await ready(p2);
await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length && __whGame.net.info, null, {timeout: 15000});
ok('对手打开链接：坐中方，也看到房间面板', (await st(p2)).sides[0] === 'C' && await sync(p2, () => !document.querySelector('#roombox').hidden));
ok('对手看到房主的昵称和就绪状态', await sync(p2, () => /老曹/.test(document.querySelector('#roomcard').innerText) && /已就绪/.test(document.querySelector('#roomcard').innerText)));
ok('房主看到“对手入座了”', await sync(p1, () => /入座了/.test([...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join())) && /中方[\s\S]*在线/.test(await p1.innerText('#roomcard')));
await W(p2, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
await p2.fill('#rmName', '同学'); await p2.click('#roomcard [data-rm="name"]');
ok('对手没点准备时仍不能走', await W(p1, () => __whGame.actor() === null));
await p2.click('#roomcard [data-rm="ready"]');
ok('双方就绪：开局，面板自动收起', await sync(p1, () => __whGame.net.info.started === true && document.querySelector('#roombox').hidden) && await sync(p2, () => document.querySelector('#roombox').hidden));
// 整改第二期：开局先是中方部署（不调整，直接完成），然后日方先走
await sync(p2, () => __whGame.actor() === 'C' && !!__whGame.g.st.setup0); await W(p2, () => __whGame.g.doEnd('C'));
ok('开局后（中方部署完）日方先走', await sync(p1, () => __whGame.actor() === 'J') && await W(p2, () => __whGame.actor() === null));
ok('顶栏显示对手昵称和在线', /对手中方（同学）：在线/.test(await status(p1)) && /对手日方（老曹）：在线/.test(await status(p2)), await status(p1));

// ---- 3. 轮到你提醒：对手切到别的窗口时，标签页标题闪「轮到你」 ----
const title0 = await p2.title();
await W(p2, () => { Object.defineProperty(document, 'hidden', {get: () => true, configurable: true}); document.hasFocus = () => false; });
await W(p1, () => __whGame.g.doEnd('J'));
ok('轮到中方', await sync(p2, () => __whGame.actor() === 'C'));
ok('中方不在这个标签页：标题闪「轮到你」', await sync(p2, () => /轮到你/.test(document.title)), await p2.title());
await W(p2, () => { delete document.hidden; delete document.hasFocus; document.dispatchEvent(new Event('visibilitychange')); });
ok('回到标签页：标题恢复', await sync(p2, t => document.title === t, title0), await p2.title());
ok('人在标签页上时不闪', await W(p1, () => !/轮到你/.test(document.title)));

// ---- 4. 座位链接：换一台电脑（新的浏览器环境）坐回原座位 ----
await p1.click('#online'); await p1.waitForTimeout(200);
ok('开局后点顶栏的房间状态能再打开面板', await W(p1, () => !document.querySelector('#roombox').hidden));
await W(p1, () => { document.querySelector('#roomcard details').open = true; }); await p1.click('#roomcard [data-rm="seat"]');
const seatLink = await W(p1, () => navigator.clipboard.readText());
ok('座位链接带房间号和口令', new RegExp('\\?room=' + code + '&seat=[0-9a-f]{36}$').test(seatLink));
await p1.click('#roomcard [data-rm="close"]');
const c4 = await mkCtx(), p4 = await mkPage(c4); await p4.goto(seatLink); await ready(p4);
await p4.waitForFunction(() => __whGame.g && __whGame.net.info, null, {timeout: 15000});
ok('别的电脑打开座位链接：坐回日方', await sync(p4, () => __whGame.sess.sides[0] === 'J'));
ok('进房后地址栏不留口令', await W(p4, () => location.search) === '?room=' + code);
ok('开局后进来不弹开局面板', await W(p4, () => document.querySelector('#roombox').hidden));
await c4.close();
const c5 = await mkCtx(), p5 = await mkPage(c5); await p5.goto(BASE + '?room=' + code + '&seat=' + '0'.repeat(36)); await ready(p5);
await p5.waitForFunction(() => __whGame.g && __whGame.net.info, null, {timeout: 15000});
ok('口令不对的座位链接：只能观战，并有提示', (await st(p5)).sides.length === 0 && await sync(p5, () => /失效/.test([...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join())));
await c5.close();

// ---- 5. 断线重连 ----
// 5a 断网一阵（默认30秒）：期间对手照常走，恢复后自动接上，座位和局面都对
await c2.setOffline(true);
const tOff = Date.now();
await p2.waitForTimeout(1500);
// 中方断网时轮到中方（调令阶段）：日方动不了，等着
// 断网时连接不会马上断开，服务器靠心跳判断：45秒没心跳算掉线，对面最迟一分钟左右看到
ok('对手断网后，这边一分钟内显示离线', await sync(p1, () => /离线/.test(document.querySelector('#online').textContent), null, 700), `${Math.round((Date.now() - tOff) / 1000)}秒后：` + await status(p1));
await p1.waitForTimeout(Math.max(0, OFF_MS - (Date.now() - tOff)));
const offTxt = await status(p1);
await c2.setOffline(false);
ok(`断网${Math.round(OFF_MS / 1000)}秒后恢复：自动重连`, await sync(p2, () => __whGame.net.up && __whGame.net.ws.readyState === 1, null, 200), `断网期间对面看到：${offTxt}`);
ok('重连后还是中方座位，局面和对手一致', (await st(p2)).sides[0] === 'C' && JSON.stringify([(await st(p1)).ph, (await st(p1)).turn, (await st(p1)).n]) === JSON.stringify([(await st(p2)).ph, (await st(p2)).turn, (await st(p2)).n]));
ok('对手回来后顶栏恢复在线', await sync(p1, () => /：在线/.test(document.querySelector('#online').textContent)));
// 5b 断线期间对手走了几步：重连后补上
await c2.setOffline(true); await p2.waitForTimeout(800);
await W(p2, () => { try { __whGame.net.ws.close(); } catch (e) {} });   // 有的环境断网不会马上断开连接，这里直接掐掉
await W(p1, () => 0);
const sA = await st(p1);
// 现在轮到中方（调令）；让中方恢复后走，先验证日方这边不受影响
await c2.setOffline(false);
ok('第二次断线后重连', await sync(p2, () => __whGame.net.up && __whGame.net.ws.readyState === 1, null, 200));
await W(p2, () => __whGame.g.doEnd('C'));
ok('重连后中方能继续走，日方收到', await sync(p1, n => __whGame.g.st.log.length >= n && /J-move/.test(__whGame.g.ph), sA.n), (await st(p1)).ph);
// 5c 关掉标签页再打开：凭这个浏览器里记的座位回来
await p2.close(); await p1.waitForTimeout(600);
ok('对手关掉标签页：这边显示刚刚离线', /：刚刚离线/.test(await status(p1)), await status(p1));
const mv = await W(p1, () => { const g = __whGame.g; for (const u of g.st.units.filter(u => u.side === 'J' && u.kind === 'unit' && /^\d{4}$/.test(u.loc))) { const o = Object.keys(g.moveOptions(u)).filter(h => /^\d{4}$/.test(h)); if (o.length) return [u.id, o[o.length - 1]]; } return null; });
await W(p1, m => __whGame.g.doMove('J', m[0], m[1]), mv);   // 对手不在时日方走了一步
const p2b = await mkPage(c2); await p2b.goto(BASE + '?room=' + code); await ready(p2b);
await p2b.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
ok('重新打开页面：回到中方座位', (await st(p2b)).sides[0] === 'C');
ok('不在的时候对手走的那一步也看得到', await sync(p2b, m => __whGame.g.unit(m[0]).loc === m[1], mv));
ok('开局后重新进来不再弹开局面板', await W(p2b, () => document.querySelector('#roombox').hidden));
ok('对手回来：这边有提示', await sync(p1, () => /回来了/.test([...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join())) || /：在线/.test(await status(p1)));

// ---- 6. 把这一局打完：服务器自动记一条战果 ----
const before = await fetch(BASE + 'api/stats').then(r => r.json());
const t0 = Date.now(); let steps = 0;
for (let i = 0; i < 1500; i++) {
  const s = await st(p1); if (s.res) break;
  const side = s.pend ? s.pside : s.owner; if (!side) { await p1.waitForTimeout(80); continue; }
  const p = side === 'J' ? p1 : p2b; steps++;
  await W(p, s => { const g = __whGame.g, P = g.st.pending;
    if (P && P.kind === 'loss') g.doLoss(s, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(s, false); else if (P && P.kind === 'advance') g.doAdvance(s, []); else if (P && P.kind === 'react') g.doReact(s, null); else g.doEnd(s); }, side);
  await sync(p1, v => { const g = __whGame.g; return !!g.st.result || g.ph + g.st.turn + !!g.st.pending !== v; }, s.ph + s.turn + !!s.pend, 80);
  await sync(p, v => { const g = __whGame.g; return !!g.st.result || g.ph + g.st.turn + !!g.st.pending !== v; }, s.ph + s.turn + !!s.pend, 80);
}
const end = await st(p1);
ok('两人把一局打到结束', !!end.res, `第${end.turn}回合，${steps}步，${Math.round((Date.now() - t0) / 1000)}秒，${end.res && end.res.band}`);
let after = null; for (let i = 0; i < 30; i++) { after = await fetch(BASE + 'api/stats').then(r => r.json()); if (after.games.length > before.games.length) break; await p1.waitForTimeout(200); }
const rec = after.games.find(r => r.code === code);
ok('对局结束后服务器自动记下战果', !!rec, rec ? `${rec.band} ${rec.vp}分` : '没找到');
ok('记录：昵称、胜负、分数、分数构成', rec && rec.names.J === '老曹' && rec.names.C === '同学' && rec.band === end.res.band && rec.vp === end.res.vp && rec.parts && typeof rec.parts.loc === 'number', rec && JSON.stringify(rec.names));
ok('记录：失守回合、双方损失、进攻次数、用时', rec && rec.events && typeof rec.lossJ === 'number' && rec.atk && rec.mins && typeof rec.mins.J === 'number', rec && JSON.stringify({events: rec.events, loss: [rec.lossJ, rec.lossC], atk: rec.atk, mins: rec.mins}));
ok('记录里没有座位口令和局面', rec && !/token|"units"|"seed"|"rng"/.test(JSON.stringify(rec)));
ok('同一局只记一条', after.games.filter(r => r.code === code).length === 1);
// 大厅里的“对局记录”
ok('对局结束：弹出结算', await sync(p1, () => !document.querySelector('#endbox').hidden));
await W(p1, () => { document.querySelector('#endbox').hidden = true; });
await p1.click('#btnMenu'); await p1.waitForTimeout(300); await W(p1, () => { const s = [...document.querySelectorAll('#lobby [data-go]')].find(e => e.dataset.go === 'scn'); if (s) s.click(); });
await W(p1, () => { const c = document.querySelector('.sc[data-scn=""]'); if (c) c.click(); }); await p1.waitForTimeout(400);
ok('大厅有“对局记录”按钮', await W(p1, () => { const b = document.querySelector('#btnStats'); return !!b && !b.hidden; }));
await W(p1, () => document.querySelector('#btnStats').click());
ok('对局记录页列出这一局', await sync(p1, c => new RegExp(c).test(document.querySelector('#statcard').innerText) && /老曹 对 同学/.test(document.querySelector('#statcard').innerText), code));
await p1.screenshot({path: '/tmp/w/o_stats.png'});
for (const [n, p] of [['日方', p1], ['中方', p2b]]) ok(n + '页面无脚本错误', !p.errs.length, p.errs.slice(0, 2).join(' | '));
// ---- 7. 兼容：上线前就开着没刷新的老页面不会发“准备好了”，它一入座就直接开局 ----
{ const r = await fetch(BASE + 'api/rooms', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({side: 'J', ver: 'classic0'})}).then(r => r.json());
  const info0 = await fetch(BASE + 'api/rooms/' + r.code).then(x => x.json());
  const ws = new WebSocket(BASE.replace(/^http/, 'ws') + 'api/rooms/' + r.code + '/ws'); await new Promise(res => { ws.onopen = res; });
  ws.send(JSON.stringify({t: 'hello', token: r.token}));   // 老页面的 hello 不带版本号
  await new Promise(res => setTimeout(res, 600));
  const info1 = await fetch(BASE + 'api/rooms/' + r.code).then(x => x.json()); ws.close();
  ok('新建的房间默认未开局', info0.started === false && info0.ready.J === false);
  ok('老页面入座：直接开局，不会卡住', info1.started === true); }
console.log(`${pass}/${pass + fail} 通过`); await b.close(); process.exit(fail ? 1 : 0);
