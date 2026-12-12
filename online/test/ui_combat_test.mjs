// 联机：真点界面按钮走完一场战斗（日方江上登陆打马当，中方扣步/坚守或撤退，日方推进）
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
const b = await chromium.launch();
const mk = async () => { const p = await (await b.newContext({viewport: {width: 1400, height: 900}})).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); }); return p; };
const W = (p, f, a) => p.evaluate(f, a);
const wait = ms => new Promise(r => setTimeout(r, ms));
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const p1 = await mk(); await p1.goto(BASE); await ready(p1);
await W(p1, v => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); document.querySelector('#verSel').value = v; __whGame.srvCreate('J'); }, process.env.VER || 'classic');
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
const p2 = await mk(); await p2.goto(BASE); await ready(p2); await W(p2, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
await p2.goto(BASE + '?room=' + code); await ready(p2);
await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
for (const p of [p1, p2]) await W(p, () => __whGame.net.ws.send(JSON.stringify({t: 'ready', on: true})));   // 整改第一期：双方就绪才开局
await p1.waitForFunction(() => __whGame.net.info && __whGame.net.info.started === true, null, {timeout: 8000});
await p2.waitForFunction(() => __whGame.net.info && __whGame.net.info.started === true && document.querySelector('#roombox').hidden, null, {timeout: 8000});
const st = p => W(p, () => { const g = __whGame.g; return {ph: g.ph, owner: g.owner(), pend: g.st.pending, turn: g.st.turn}; });
const clickEnd = async p => { await W(p, () => document.querySelector('#btnEnd').click()); await wait(500); };
const pane = p => W(p, () => [...document.querySelectorAll('#pane [data-do]')].map(b => `${b.dataset.do}:${b.dataset.arg || ''}:${b.textContent.trim().slice(0, 10)}`));
// 推进到日方移动
for (let i = 0; i < 8; i++) { const s = await st(p1); if (/J-move/.test(s.ph)) break; await clickEnd(s.owner === 'J' ? p1 : p2); }
ok('到日方移动', /J-move/.test((await st(p1)).ph));
// 第6师团两个旅团走到潜山 3219 旁边（潜山有两支中国部队，守方要选扣步、坚守或撤退）
const TGT = process.env.TGT || '3219';
for (const id of ['J6', 'J6-b']) {
  const h = await W(p1, ([id, T]) => { const g = __whGame.g, u = g.unit(id); const o = Object.keys(g.moveOptions(u)).filter(h => /^\d{4}$/.test(h) && WH.dist(h, T) === 1); return o[0] || null; }, [id, TGT]);
  if (h) { const loc = await W(p1, id => __whGame.g.unit(id).loc, id); await W(p1, ([l, id]) => __whGame.clickHex(l, id), [loc, id]); await wait(200); await W(p1, h => __whGame.clickHex(h), h); await wait(700); }
  console.log(id, '->', h);
}
// 波田支队江上登陆 3227（马当旁）：用界面点选
await W(p1, () => { const W = __whGame; W.clickHex('3721', 'JHATA'); });
await wait(300); await W(p1, () => __whGame.clickHex('3227')); await wait(800);
ok('波田支队登陆3227', await W(p1, () => __whGame.g.unit('JHATA').loc === '3227'), await W(p1, () => __whGame.g.unit('JHATA').loc));
// 结束移动，中方反应也结束，进入日方战斗
for (let i = 0; i < 6; i++) { const s = await st(p1); if (/J-combat/.test(s.ph)) break; await clickEnd(s.owner === 'J' ? p1 : p2); }
ok('到日方战斗', /J-combat/.test((await st(p1)).ph), (await st(p1)).ph);
// 点马当选目标，再点进攻按钮
await W(p1, T => __whGame.clickHex(T), TGT); await wait(500);
let btn = await pane(p1); const atk = btn.find(x => x.startsWith('attack:'));
ok('出现进攻按钮', !!atk, JSON.stringify(btn));
const vb = p => W(p, () => document.querySelector('#map').getAttribute('viewBox'));
await wait(400); const vb1 = await vb(p1), vb2 = await vb(p2);
if (atk) await W(p1, () => document.querySelector('#pane [data-do="attack"]').click());
// 处理所有待决：每步都用界面
const seen = [];
for (let i = 0; i < 20; i++) {
  await wait(900); const s = await st(p1);
  if (!s.pend) { if (seen.length) break; continue; }
  const p = s.pend.side === 'J' ? p1 : p2, k = s.pend.kind;
  const bs = await pane(p);
  if (k === 'loss') {   // 扣步：点地图上的算子
    const id = s.pend.ids[0]; const loc = await W(p, id => __whGame.g.unit(id).loc, id);
    const sel = bs.find(x => x.startsWith('loss:'));
    if (sel) await W(p, a => [...document.querySelectorAll('#pane [data-do="loss"]')].find(b => b.dataset.arg === a).click(), sel.split(':')[1]);
    else await W(p, ([h, id]) => __whGame.clickHex(h, id), [loc, id]);
  } else {
    const sel = bs.find(x => x.startsWith(k + ':')); if (!sel) { ok('待决按钮 ' + k, false, JSON.stringify(bs)); break; }
    await W(p, ([k, a]) => [...document.querySelectorAll('#pane [data-do]')].find(b => b.dataset.do === k && (b.dataset.arg || '') === a).click(), [k, sel.split(':')[1]]);
  }
  let moved = false; for (let t = 0; t < 30; t++) { await wait(100); const s2 = await st(p1); if (JSON.stringify(s2.pend) !== JSON.stringify(s.pend)) { moved = true; break; } }
  const toasts = await W(p, () => [...document.querySelectorAll('#toasts > *')].map(x => x.textContent).slice(-2));
  ok(`${s.pend.side === 'J' ? '日方' : '中方'}处理「${k}」生效`, moved, moved ? '' : JSON.stringify(s.pend).slice(0, 200) + ' 提示：' + JSON.stringify(toasts));
  seen.push(k); if (!moved) break;
}
ok('这一仗出现过待决步骤', seen.length > 0, seen.join(','));
await wait(500); ok('打一仗双方镜头都不被拽走', (await vb(p1)) === vb1 && (await vb(p2)) === vb2, [vb1, await vb(p1), vb2, await vb(p2)].join(' / '));
const log = await W(p1, () => __whGame.g.st.log.slice(-6).map(e => e.text)); console.log(log.join('\n'));
for (const [n, p] of [['日方', p1], ['中方', p2]]) ok(n + '无脚本错误', !p.errs.length, p.errs.slice(0, 3).join(' | '));
await p2.screenshot({path: '/tmp/shots/uic.png'});
console.log(`${pass}/${pass + fail} 通过`); await b.close(); process.exit(fail ? 1 : 0);
