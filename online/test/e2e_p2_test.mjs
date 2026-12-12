// 整改第二期（双人对战规则与计分）端到端：让分、开局部署对日方保密、新计分面板、打完后换边再战、两局合计、对局记录。
// 用法：wrangler dev 起在 8787 后运行 node test/e2e_p2_test.mjs（要一两分钟：把两局各打到结束）
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const b = await chromium.launch();
const mkCtx = () => b.newContext({viewport: {width: 1400, height: 900}, permissions: ['clipboard-read', 'clipboard-write']});
const mkPage = async c => { const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
const W = (p, f, a) => p.evaluate(f, a);
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const sync = async (p, f, a, n = 60) => { for (let i = 0; i < n; i++) { if (await W(p, f, a)) return true; await p.waitForTimeout(100); } return false; };
const st = p => W(p, () => { const g = __whGame.g; return g && {ph: g.ph, turn: g.st.turn, owner: g.owner(), pend: g.st.pending && g.st.pending.kind, pside: g.st.pending && g.st.pending.side, res: g.st.result, sides: __whGame.sess.sides, n: g.st.log.length, setup: !!g.st.setup0, handi: g.st.opts.handi || 0, p2: !!g.st.opts.p2}; });
const toasts = p => W(p, () => [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join(' | '));
const loc = (p, id) => W(p, id => (__whGame.g.unit(id) || {}).loc, id);
const shot = async (p, name) => { if (SHOTS) await p.screenshot({path: `${SHOTS}/${name}.png`}); };
const quiet = p => W(p, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });

// ---- 0. 服务器开关 ----
const ping = await fetch(BASE + 'api/ping').then(r => r.json());
ok('/api/ping 带第二期开关', ping.p2 === true, JSON.stringify(ping));

// ---- 1. 建房：日方让2分 ----
const c1 = await mkCtx(), p1 = await mkPage(c1); await p1.goto(BASE); await ready(p1); await quiet(p1);
await p1.click('[data-go="scn"]'); await p1.click('.sc[data-scn=""]');
const optTxt = (await p1.innerText('.opt[data-ver="classic0"]')).replace(/\s+/g, ' ');
ok('开始页：经典版写回“部署”', /部署和调度/.test(optTxt) && /开局自己部署/.test(optTxt), optTxt);
ok('开始页：人机入口说明电脑适配情况', /提防反击/.test(await p1.innerText('.mode.ai')));
await p1.selectOption('#vsHandi', '-2'); await p1.selectOption('#vsSide', 'J');
await p1.click('#btnVsOnline');
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g && __whGame.net.info, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
ok('房间面板标题写明让分', /日方让2分/.test(await p1.innerText('#roomcard .tghead')), await p1.innerText('#roomcard .tghead'));
await p1.fill('#rmName', '老曹'); await p1.click('#roomcard [data-rm="name"]'); await p1.click('#roomcard [data-rm="ready"]');
const c2 = await mkCtx(), p2 = await mkPage(c2); await p2.goto(BASE + '?room=' + code); await ready(p2); await quiet(p2);
await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length && __whGame.net.info, null, {timeout: 15000});
ok('开局前的提示说明中方先部署', /中方先摆开局部署/.test(await p2.innerText('#roomcard')));
await p2.fill('#rmName', '同学'); await p2.click('#roomcard [data-rm="name"]'); await p2.click('#roomcard [data-rm="ready"]');
ok('双方就绪：开局，先进中方部署阶段', await sync(p1, () => __whGame.net.info.started === true && __whGame.g.st.setup0 && __whGame.g.ph === 'C-setup'));
const s0 = await st(p1);
ok('这一局带第二期规则和让分', s0.p2 && s0.handi === -2, JSON.stringify({p2: s0.p2, handi: s0.handi}));

// ---- 2. 开局部署：中方摆，日方看不到 ----
ok('日方：顶栏写等中方，面板说明看到的是默认摆法', /等中方/.test(await p1.innerText('#whoChip')) && /默认摆法/.test(await p1.innerText('#pane')), await p1.innerText('#whoChip'));
ok('日方这时不能操作', await W(p1, () => __whGame.actor() === null && document.querySelector('#btnEnd').disabled));
await sync(p2, () => __whGame.actor() === 'C');
const paneC = await p2.innerText('#pane');
ok('中方：部署面板有要求清单、按钮和各防区', /马当至少1步/.test(paneC) && /部署完成，开局/.test(paneC) && /恢复默认摆法/.test(paneC) && /长江南岸/.test(paneC) && /武汉卫戍/.test(paneC));
ok('中方：田家镇第2军、富池口第54军标“固定”', /田家镇 · 固定/.test(paneC) && /富池口 · 固定/.test(paneC));
await shot(p2, 'p2-01-部署面板');
// 点面板里的第78军，再点一个亮起的格
const mv = await W(p2, () => { const W = __whGame, g = W.g, u = g.unit('C78'); document.querySelector('#pane .it[data-pick="C78"]').click(); const o = Object.keys(W.ui.opts); return {from: u.loc, n: o.length, to: o.find(h => h !== '3226' && h !== '2829' && !g.occ(h).length)}; });
ok('选中部队：亮出防区里能摆的格', mv.n > 5, `${mv.n}格`);
await shot(p2, 'p2-02-选中部队看防区');
await W(p2, h => __whGame.clickHex(h), mv.to);
ok('中方挪了第78军', await sync(p2, h => __whGame.g.unit('C78').loc === h, mv.to), `${mv.from}→${mv.to}`);
await p1.waitForTimeout(600);
ok('日方看到的第78军还在默认位置', await loc(p1, 'C78') === mv.from, await loc(p1, 'C78'));
ok('日方的战报里没有这一步', !(await W(p1, h => JSON.stringify(__whGame.g.st.log).includes(h), mv.to)));
ok('中方面板标出“已挪”并可恢复', /已挪/.test(await p2.innerText('#pane')) && await W(p2, () => !document.querySelector('#pane [data-do="depreset"]').disabled));
// 观战者进来也看不到
const c3 = await mkCtx(), p3 = await mkPage(c3); await p3.goto(BASE + '?room=' + code); await ready(p3);
await p3.waitForFunction(() => __whGame.g && __whGame.net.info, null, {timeout: 15000});
ok('观战者看到的也是默认位置', (await st(p3)).sides.length === 0 && await loc(p3, 'C78') === mv.from);
await p3.close();
// 把马当守军挪走：不能开局
const md = await W(p2, () => { const W = __whGame, g = W.g, us = g.occ('3226', 'C').map(u => u.id); return us; });
for (const id of md) { const to = await W(p2, id => { const W = __whGame, g = W.g, u = g.unit(id); W.clickHex(null); W.clickHex(u.loc, id); return Object.keys(W.ui.opts).find(h => h !== '3226' && !g.occ(h).length); }, id); await W(p2, h => __whGame.clickHex(h), to); await sync(p2, id => __whGame.g.unit(id).loc !== '3226', id); }
ok('马当没有守军：部署完成按钮变灰并说明原因', await sync(p2, () => document.querySelector('#pane [data-do="end"]').disabled && /马当至少要留1步/.test(document.querySelector('#pane').innerText)));
await W(p2, () => __whGame.g.doEnd('C')); await p2.waitForTimeout(500);
ok('硬点结束：服务器拒绝', (await st(p2)).setup && /马当至少要留1步/.test(await toasts(p2)), await toasts(p2));
await shot(p2, 'p2-03-马当没人不能开局');
// 撤销到只挪了第78军
for (let i = 0; i < md.length; i++) { await p2.click('#btnUndo'); await p2.waitForTimeout(300); }
ok('撤销：马当守军回来了', await sync(p2, () => !__whGame.g.deployLacks().length && __whGame.g.deployChanged() === 1));
await p2.click('#pane [data-do="end"]');
ok('部署完成：轮到日方', await sync(p1, () => __whGame.actor() === 'J' && !__whGame.g.st.setup0));
ok('日方这才看到第78军的新位置', await loc(p1, 'C78') === mv.to);
ok('日方收到“中方部署完成”的提示', /中方部署完成/.test(await toasts(p1)), await toasts(p1));
ok('战报记了一笔调整部署', await W(p1, () => __whGame.g.st.log.some(e => /完成开局部署（调整了1支部队）/.test(e.text))));

// ---- 3. 计分面板 ----
await p1.click('.tabs button[data-tab="vp"]'); await p1.waitForTimeout(200);
const vp = await p1.innerText('#pane');
ok('胜负页：限期攻占、保全、让分三项', /限期攻占/.test(vp) && /中方保全的甲级军/.test(vp) && /让分（日方让2分）\s*-2/.test(vp), vp.split('\n').slice(0, 14).join(' / '));
ok('胜负页：汉口8分、九江6分（12-12 新分值），限期表、保全表', /汉口 \d{4}\s*8分/.test(vp) && /九江 \d{4}\s*6分/.test(vp) && /第8回合结束前/.test(vp) && /第74军/.test(vp));
await shot(p1, 'p2-04-胜负页');
await p1.click('.tabs button[data-tab="act"]');
await p1.keyboard.press('?'); await p1.waitForTimeout(200);
const ref = await p1.innerText('#refbox .card');
ok('速查：开局部署、反击、登陆不能打要塞、新计分', /开局部署（只在开局/.test(ref) && /照样可以在中方战斗阶段进攻/.test(ref) && /不能进攻要塞格/.test(ref) && /占城和抢时间为主/.test(ref) && /中方损失 ÷ 2 − 日方损失 ÷ 2/.test(ref) && /日方4个师团被消灭/.test(ref));
await p1.keyboard.press('Escape');

// ---- 4. 打到结束 ----
const play = async (pj, pc) => { let steps = 0;
  for (let i = 0; i < 1500; i++) {
    const s = await st(pj); if (s.res) break;
    const side = s.pend ? s.pside : s.owner; if (!side) { await pj.waitForTimeout(80); continue; }
    const p = side === 'J' ? pj : pc; steps++;
    await W(p, s => { const g = __whGame.g, P = g.st.pending;
      if (P && P.kind === 'loss') g.doLoss(s, P.ids[0]); else if (P && P.kind === 'hold') g.doHold(s, false); else if (P && P.kind === 'advance') g.doAdvance(s, []); else if (P && P.kind === 'react') g.doReact(s, null); else g.doEnd(s); }, side);
    await sync(pj, v => { const g = __whGame.g; return !!g.st.result || g.ph + g.st.turn + !!g.st.pending !== v; }, s.ph + s.turn + !!s.pend, 80);
    await sync(pc, v => { const g = __whGame.g; return !!g.st.result || g.ph + g.st.turn + !!g.st.pending !== v; }, s.ph + s.turn + !!s.pend, 80);
  } return steps; };
const before = await fetch(BASE + 'api/stats').then(r => r.json());
let t0 = Date.now(); let steps = await play(p1, p2);
const end1 = await st(p1);
ok('第一局打到结束', !!end1.res, `第${end1.turn}回合，${steps}步，${Math.round((Date.now() - t0) / 1000)}秒，${end1.res && end1.res.band} ${end1.res && end1.res.vp}分`);
ok('结算页：新计分各项、让分、开局部署', await sync(p1, () => !document.querySelector('#endbox').hidden) && await W(p1, () => { const t = document.querySelector('#endcard').innerText; return /限期攻占/.test(t) && /中方保全的甲级军/.test(t) && /让分（日方让2分）/.test(t) && /中方调整了1支部队/.test(t) && /每2步日方得1分/.test(t) && /每2步日方扣1分/.test(t); }));
ok('结算页：有「换边再战」', await W(p1, () => !!document.querySelector('#endcard [data-again="1"]') && /换边再战/.test(document.querySelector('#endSeries').innerText)));
await shot(p1, 'p2-05-结算与换边再战');
let recs = null; for (let i = 0; i < 30; i++) { recs = await fetch(BASE + 'api/stats').then(r => r.json()); if (recs.games.length > before.games.length) break; await p1.waitForTimeout(200); }
const rec1 = recs.games.find(r => r.code === code);
ok('对局记录：第二期字段', rec1 && rec1.p2 === true && rec1.handi === -2 && rec1.deployed === 1 && rec1.game === 1 && typeof rec1.hankou === 'boolean' && typeof rec1.parts.keep === 'number' && typeof rec1.parts.time === 'number' && rec1.parts.handi === -2, rec1 && JSON.stringify({p2: rec1.p2, handi: rec1.handi, deployed: rec1.deployed, parts: rec1.parts}));

// ---- 5. 换边再战 ----
await p1.click('#endcard [data-again="1"]');
ok('一方提议：自己这边显示已提议', await sync(p1, () => /已提议/.test(document.querySelector('#endSeries').innerText) && !!document.querySelector('#endcard [data-again="0"]')));
ok('对手那边显示“对手提议换边再战”', await sync(p2, () => /对手提议换边再战/.test(document.querySelector('#endSeries').innerText)) && /提议换边再战/.test(await toasts(p2)), await toasts(p2));
ok('这时还是上一局的终局', !!(await st(p1)).res);
await p2.click('#endcard [data-again="1"]');
ok('双方都点了：开第二局，座位对调', await sync(p1, () => !__whGame.g.st.result && __whGame.sess.sides[0] === 'C' && __whGame.g.st.turn === 1) && await sync(p2, () => __whGame.sess.sides[0] === 'J'));
ok('结算页自动收起，提示这一局执哪一方', await W(p1, () => document.querySelector('#endbox').hidden) && /这一局你执中方/.test(await toasts(p1)) && /这一局你执日方/.test(await toasts(p2)), await toasts(p1));
const s2 = await st(p1);
ok('第二局：重新部署，让分跟着人走（变成中方让2分）', s2.setup && s2.handi === 2 && s2.p2, JSON.stringify({setup: s2.setup, handi: s2.handi}));
ok('原来执日方的人现在摆部署', await sync(p1, () => __whGame.actor() === 'C') && /部署完成，开局/.test(await p1.innerText('#pane')));
ok('座位口令跟着人走：刷新后还是新的一边', await (async () => { await p1.reload(); await ready(p1); await p1.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000}); return (await st(p1)).sides[0] === 'C'; })());
await W(p1, () => __whGame.net.info && document.querySelector('#online').click()); await p1.waitForTimeout(300);
const rm = await p1.innerText('#roomcard');
ok('房间面板：第2局、上一局战果、让分', /第2局/.test(rm) && /中方让2分/.test(rm) && /这个房间打过的对局/.test(rm) && /第1局/.test(rm) && /日方 老曹 对 中方 同学/.test(rm), (await p1.innerText('#roomcard .tghead')));
await shot(p1, 'p2-06-第二局房间面板');
await W(p1, () => { document.querySelector('#roombox').hidden = true; });
t0 = Date.now(); steps = await play(p2, p1);
const end2 = await st(p1);
ok('第二局打到结束', !!end2.res, `第${end2.turn}回合，${steps}步，${Math.round((Date.now() - t0) / 1000)}秒，${end2.res && end2.res.band} ${end2.res && end2.res.vp}分`);
ok('结算页：两局合计，分出高下', await sync(p1, () => !document.querySelector('#endbox').hidden && /两局合计/.test(document.querySelector('#endSeries').innerText)) && await W(p1, () => { const t = document.querySelector('#endSeries').innerText; return /第1局\s*日方 老曹/.test(t) && /第2局\s*日方 同学/.test(t) && /(胜出，多 \d+ 分|两局打平)/.test(t) && /再来一轮/.test(t); }), (await p1.innerText('#endSeries')).replace(/\s+/g, ' ').slice(0, 160));
await shot(p1, 'p2-07-两局合计');
for (let i = 0; i < 30; i++) { recs = await fetch(BASE + 'api/stats').then(r => r.json()); if (recs.games.filter(r => r.code === code).length > 1) break; await p1.waitForTimeout(200); }
const rec2 = recs.games.filter(r => r.code === code).find(r => r.game === 2);
ok('对局记录：第二局带上一局，可算合计', rec2 && rec2.prev && rec2.prev.vp === end1.res.vp && rec2.names.J === '同学' && rec2.prev.names.J === '老曹' && rec2.handi === 2 && rec2.deployed === 0, rec2 && JSON.stringify({game: rec2.game, score: rec2.score, prev: rec2.prev}));
ok('两局各记一条', recs.games.filter(r => r.code === code).length === 2);
// 大厅里的对局记录
await W(p1, () => { document.querySelector('#endbox').hidden = true; });
await p1.click('#btnMenu'); await p1.waitForTimeout(300); await p1.click('[data-go="scn"]'); await p1.click('.sc[data-scn=""]'); await p1.waitForTimeout(400);
await p1.click('#btnStats'); await sync(p1, () => /日方 对 中方/.test(document.querySelector('#statcard').innerText));
const stat = await p1.innerText('#statcard');
ok('对局记录页：新规则小计、部署一栏、让分、两局合计', /新规则（开局部署、城与时间计分）/.test(stat) && /默认部署\d+局/.test(stat) && /自己摆/.test(stat) && /日方让2分/.test(stat) && /两局合计/.test(stat), stat.split('\n').find(l => /新规则/.test(l)) || '');
await shot(p1, 'p2-08-对局记录');
ok('页面没有脚本错误', !p1.errs.length && !p2.errs.length, [...p1.errs, ...p2.errs].join(' | '));
console.log(`${pass}/${pass + fail} 通过`);
await b.close(); process.exit(fail ? 1 : 0);
