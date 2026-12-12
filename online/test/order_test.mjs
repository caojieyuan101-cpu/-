// 联机：中方调令（破坏、预备队）和将领技能（李品仙攻势区）走服务器；预备队、攻势部队不发给日方。wrangler dev 起在 8787 后运行
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const b = await chromium.launch();
const mk = async () => { const p = await (await b.newContext({viewport: {width: 1400, height: 900}})).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
const W = (p, f, a) => p.evaluate(f, a), wait = ms => new Promise(r => setTimeout(r, ms));
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const sync = async (p, f, a) => { for (let i = 0; i < 50; i++) { if (await W(p, f, a)) return true; await wait(100); } return false; };
const p1 = await mk(); await p1.goto(BASE); await ready(p1);
await W(p1, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); localStorage.setItem('wh-fog', 'off'); });
await p1.reload(); await ready(p1);
await W(p1, () => { document.querySelector('#verSel').value = 'classic'; __whGame.srvCreate('J'); });
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
const p2 = await mk(); await p2.goto(BASE); await ready(p2); await W(p2, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
await p2.goto(BASE + '?room=' + code); await ready(p2); await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
for (const p of [p1, p2]) await W(p, () => __whGame.net.ws.send(JSON.stringify({t: 'ready', on: true})));   // 整改第一期：双方就绪才开局
await p1.waitForFunction(() => __whGame.net.info && __whGame.net.info.started === true, null, {timeout: 8000});
await p2.waitForFunction(() => __whGame.net.info && __whGame.net.info.started === true && document.querySelector('#roombox').hidden, null, {timeout: 8000});
const st = p => W(p, () => ({ph: __whGame.g.ph, owner: __whGame.g.owner(), turn: __whGame.g.st.turn}));
for (let i = 0; i < 6; i++) { const s = await st(p1); if (s.ph === 'C-act') break; await W(s.owner === 'J' ? p1 : p2, () => document.querySelector('#btnEnd').click()); await wait(500); }
ok('走到中方调令阶段', (await st(p2)).ph === 'C-act');
ok('双方都开了调令和将领规则', await W(p1, () => __whGame.g.ord() && __whGame.g.lead()) && await W(p2, () => __whGame.g.ord() && __whGame.g.lead()));
// 破坏：点按钮进选点模式，再点格
await W(p2, () => document.querySelector('button[data-do="pickm"][data-arg="demo"]').click());
const h = await W(p2, () => __whGame.g.demoTargets().sort()[0]); await W(p2, h => __whGame.clickHex(h), h);
ok('破坏传到中方', await sync(p2, h => (__whGame.g.st.demo || {})[h], h), h);
ok('破坏传到日方', await sync(p1, h => (__whGame.g.st.demo || {})[h], h));
// 预备队
const r = await W(p2, () => { const u = __whGame.g.resvOptions()[0]; __whGame.clickHex(null); __whGame.clickHex(u.loc, u.id); return u.id; });
await wait(200); await W(p2, () => document.querySelector('button[data-do="resv"]').click());
ok('中方看得到预备队', await sync(p2, r => __whGame.g.st.resv === r, r), r);
await wait(500); ok('日方拿不到预备队', await W(p1, () => __whGame.g.st.resv === undefined || __whGame.g.st.resv === null));
// 李品仙攻势区
const o = await W(p2, r => { const u = __whGame.g.offOptions().find(x => x.id !== r) || __whGame.g.offOptions()[0]; __whGame.clickHex(null); __whGame.clickHex(u.loc, u.id); return u.id; }, r);
await wait(200); await W(p2, () => document.querySelector('button[data-do="skill"][data-arg="lipinxian"]').click());
ok('攻势部队传到中方', await sync(p2, o => __whGame.g.st.offU === o, o), o);
await wait(500); ok('日方拿不到攻势部队', await W(p1, () => !__whGame.g.st.offU));
ok('日方看得到李品仙本回合已用技能', await sync(p1, () => { const s = __whGame.g.st; return s.lskill && s.lskill.lipinxian === s.turn; }));
// 撤销破坏以外的最后一步
await W(p2, () => document.querySelector('#btnUndo').click());
ok('撤销攻势区', await sync(p2, () => !__whGame.g.st.offU));
// 经典版（原版规则）也能建联机房间
const p3 = await mk(); await p3.goto(BASE); await ready(p3);
await W(p3, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); localStorage.setItem('wh-fog', 'off'); });
await p3.reload(); await ready(p3);
await W(p3, () => { document.querySelector('#verSel').value = 'classic0'; __whGame.srvCreate('C'); });
await p3.waitForFunction(() => /room=/.test(location.search) && __whGame.g, null, {timeout: 15000});
const code3 = await W(p3, () => new URLSearchParams(location.search).get('room'));
ok('经典版房间：原版规则', await W(p3, () => { const s = __whGame.g.st; return s.ver === 'classic' && !s.opts.enh && !s.opts.ord && !s.opts.lead; }));
ok('经典版房间：顶栏写经典版', await sync(p3, () => document.querySelector('#tinfo').textContent.startsWith('经典版')));
const info3 = await (await fetch(BASE + 'api/rooms/' + code3)).json();
ok('房间信息带版本', info3.rules === 'classic' && info3.enh === false, JSON.stringify({rules: info3.rules, enh: info3.enh}));
ok('没有脚本错误', !p1.errs.length && !p2.errs.length && !p3.errs.length, [...p1.errs, ...p2.errs, ...p3.errs].slice(0, 3).join(' | '));
console.log(`${pass}/${pass + fail} 通过`); await b.close();
