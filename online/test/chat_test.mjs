// 整改第四期 美3 聊天：核心规则（不用服务器）＋两页联机（wrangler dev 起在 8787）
import {addChat, PHRASES, newRoom} from '../src/core.js';
import {createRequire} from 'node:module'; const {chromium} = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
let pass = 0, fail = 0; const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? '通过 ' : '失败 ') + n + (i ? '  ' + i : '')); };
// 核心
const room = newRoom({code: 'ABCDEF', ver: 'classic0', lobby: true, p2: true}); room.seats.J = {token: 't', name: '甲'}; room.seats.C = {token: 'u', name: '乙'};
ok('观战不能发言', !!addChat(room, null, {x: 'hi'}, 1000).err);
let r = addChat(room, 'J', {p: 1}, 1000); ok('预设短语', r.msg && r.msg.x === PHRASES[1] && r.msg.q && r.msg.n === '甲');
ok('太快被拦', !!addChat(room, 'J', {x: 'a'}, 1500).err);
const junk = '  <b>你好</b>' + String.fromCharCode(10, 0x2028) + '世界 ' + 'x'.repeat(100);
r = addChat(room, 'C', {x: junk}, 1500); ok('另一方不受限、去换行、截到60字', r.msg && r.msg.x.length === 60 && !r.msg.x.includes(String.fromCharCode(10)) && !r.msg.x.includes(String.fromCharCode(0x2028)), r.msg && r.msg.x.slice(0, 20));
ok('空话不发', !!addChat(room, 'J', {x: '   '}, 5000).err);
ok('不存在的短语按空话', !!addChat(room, 'J', {p: 99}, 9000).err);
for (let i = 0; i < 50; i++) addChat(room, i % 2 ? 'J' : 'C', {x: 'm' + i}, 20000 + i * 1000);
ok('只留最近40条', room.chat.length === 40 && room.chat[39].x === 'm49');
// 联机
const b = await chromium.launch();
const mk = async () => { const p = await (await b.newContext({viewport: {width: 1400, height: 900}})).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
const W = (p, f, a) => p.evaluate(f, a), wait = ms => new Promise(r => setTimeout(r, ms));
const ready = p => p.waitForFunction(() => window.__whGame && window.__whGame.ready(), null, {timeout: 30000});
const p1 = await mk(); await p1.goto(BASE); await ready(p1);
await W(p1, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); localStorage.setItem('wh-name', '甲方'); });
await p1.reload(); await ready(p1);
await W(p1, () => __whGame.srvCreate('J'));
await p1.waitForFunction(() => /room=/.test(location.search) && __whGame.g, null, {timeout: 15000});
const code = await W(p1, () => new URLSearchParams(location.search).get('room'));
const p2 = await mk(); await p2.goto(BASE); await ready(p2); await W(p2, () => { localStorage.setItem('wh-cal', '0'); localStorage.setItem('wh-news', '0'); });
await p2.goto(BASE + '?room=' + code); await ready(p2); await p2.waitForFunction(() => __whGame.g && __whGame.sess.sides.length, null, {timeout: 15000});
await wait(800);
ok('联机房间里有聊天按钮', await W(p1, () => !document.querySelector('#chat').hidden) && await W(p2, () => !document.querySelector('#chat').hidden));
await W(p1, () => document.querySelector('#chatBtn').click());
ok('短语按钮', await W(p1, () => document.querySelectorAll('#chatPh button').length) === 8);
await W(p1, () => document.querySelector('#chatPh button[data-p="0"]').click());
await p2.waitForFunction(() => document.querySelector('#chatPop div'), null, {timeout: 5000}).catch(() => {});
ok('对方弹出气泡', /稍等/.test(await W(p2, () => document.querySelector('#chatPop').textContent)));
ok('对方未读 1', await W(p2, () => document.querySelector('#chatN').textContent) === '1');
await W(p2, () => document.querySelector('#chatBtn').click());
await p2.fill('#chatIn', '好的<script>x</script>'); await p2.press('#chatIn', 'Enter');
await p1.waitForFunction(() => document.querySelectorAll('#chatList .m').length >= 2, null, {timeout: 5000}).catch(() => {});
ok('文字传到另一方、不当成代码', await W(p1, () => { const m = [...document.querySelectorAll('#chatList .m')].pop(); return m && /好的<script>x<\/script>/.test(m.textContent) && !m.querySelector('script'); }));
ok('自己发的显示“我”', await W(p1, () => document.querySelector('#chatList .m b').textContent) === '我');
ok('打字时不触发快捷键（地图没动作）', await W(p2, () => document.activeElement && document.activeElement.id === 'chatIn'));
// 观战
const p3 = await mk(); await p3.goto(BASE + '?room=' + code); await ready(p3); await wait(1500);
ok('观战进来能看到之前的话', await W(p3, () => { document.querySelector('#chatBtn').click(); return document.querySelectorAll('#chatList .m').length; }) === 2);
ok('观战没有输入框', await W(p3, () => document.querySelector('#chatF').hidden));
// 重进
await p2.reload(); await ready(p2); await wait(1500);
ok('刷新后聊天记录还在', await W(p2, () => { document.querySelector('#chatBtn').click(); return document.querySelectorAll('#chatList .m').length; }) === 2);
for (const [n, p] of [['甲', p1], ['乙', p2], ['观战', p3]]) ok(n + '页面无脚本错误', !p.errs.length, p.errs.join('|'));
await b.close();
console.log(`${pass}/${pass + fail} 通过`); process.exit(fail ? 1 : 0);
