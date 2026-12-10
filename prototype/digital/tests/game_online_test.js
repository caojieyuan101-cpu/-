// 联机对抗测试：两个页面共用一个模拟的 db（存在 localStorage 里），各执一方，交替操作，检查双方看到同一局。
const {chromium} = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/index.html';
const FAKE = (uid) => `
(() => {
  const K = p => 'fakedb:' + p;
  const snap = p => { const v = localStorage.getItem(K(p)); return {exists: v !== null, id: p.split('/').pop(), data: () => v === null ? undefined : JSON.parse(v)}; };
  const doc = p => ({
    get: async () => snap(p),
    set: async v => localStorage.setItem(K(p), JSON.stringify(v)),
    update: async v => { const o = JSON.parse(localStorage.getItem(K(p)) || '{}'); Object.assign(o, JSON.parse(JSON.stringify(v))); localStorage.setItem(K(p), JSON.stringify(o)); },
    delete: async () => localStorage.removeItem(K(p)),
    onSnapshot: (cb) => { let last = null; const f = () => { const v = localStorage.getItem(K(p)); if (v !== last) { last = v; cb(snap(p)); } }; f(); const t = setInterval(f, 150); return () => clearInterval(t); },
  });
  const collection = p => ({ get: async () => { const docs = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(K(p) + '/') && !k.slice(K(p).length + 1).includes('/')) docs.push(snap(k.slice(7))); } return {docs}; } });
  const db = {doc, collection};
  const user = {id: async () => '${uid}', profiles: async ids => Object.fromEntries(ids.map(i => [i, {name: i === 'u1' ? '甲' : '乙'}]))};
  window.claude = {use: async n => n === 'db' ? db : n === 'user' ? user : null};
})();`;
const results = []; const ok = (n, c, i='') => results.push([c ? 'PASS' : 'FAIL', n, i]);
const toSetup = async p => { await p.click('[data-go="scn"]'); await p.click('.sc[data-scn=""]'); };
(async () => {
  const browser = await chromium.launch(); const ctx = await browser.newContext({viewport: {width: 1300, height: 850}});
  const errors = [];
  const open = async uid => { const p = await ctx.newPage(); await p.addInitScript(FAKE(uid)); p.on('pageerror', e => errors.push(uid + ': ' + e.message));
    await p.goto(URL); await p.waitForFunction(() => window.__whGame && window.__whGame.ready()); return p; };
  const A = await open('u1');
  await A.evaluate(() => localStorage.clear()); await A.reload(); await A.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await A.waitForFunction(() => !document.querySelector('#btnVsOnline').disabled);
  await toSetup(A); await A.selectOption('#vsSide', 'J'); await A.click('#btnVsOnline');
  await A.waitForFunction(() => window.__whGame.sess && window.__whGame.sess.mode === 'online' && window.__whGame.actor() === 'J', null, {timeout: 10000});
  ok('甲建局执日方，轮到日方', true);
  const B = await open('u2');
  await toSetup(B); await B.waitForSelector('[data-open]'); const lobbyTxt = await B.textContent('#games');
  ok('乙在开始页看到这局，日方座位显示名字', /甲/.test(lobbyTxt) && /中方：空/.test(lobbyTxt), lobbyTxt.replace(/\s+/g,' ').slice(0,80));
  await B.click('[data-open]');
  await B.waitForFunction(() => window.__whGame.sess && window.__whGame.sess.sides.join() === 'C');
  ok('乙进入后坐中方', true);
  ok('乙现在不能操作（等日方）', await B.evaluate(() => window.__whGame.actor() === null));
  await A.click('#btnEnd');   // 日方结束预备阶段 → 中方调令
  await B.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.ph === 'C-act', null, {timeout: 5000});
  ok('甲结束阶段后，乙那边轮到中方调令', true);
  await B.evaluate(() => document.querySelector('button[data-do="activate"]').click());
  await B.waitForTimeout(300);
  await B.click('#btnEnd');
  await A.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-move'), null, {timeout: 5000});
  const act = await A.evaluate(() => window.__whGame.g.units.filter(u => u.side === 'C' && u.active).length);
  const actB = await B.evaluate(() => window.__whGame.g.units.filter(u => u.side === 'C' && u.active).length);
  ok('乙激活的部队甲也看到', act === actB && act > 16, act + '/' + actB);
  await A.evaluate(() => { const W = window.__whGame; W.clickHex('3721', 'JHATA'); W.clickHex('3227'); });
  await B.waitForFunction(() => window.__whGame.g.unit('JHATA').loc === '3227', null, {timeout: 5000});
  ok('甲的移动乙马上看到', true);
  await A.click('#btnEnd');
  await B.waitForFunction(() => window.__whGame.actor() === 'C' && window.__whGame.g.ph.startsWith('C-react'), null, {timeout: 5000});
  ok('轮到中方反应', true);
  await B.click('#btnEnd');
  await A.waitForFunction(() => window.__whGame.actor() === 'J' && window.__whGame.g.ph.startsWith('J-combat'), null, {timeout: 5000});
  await A.evaluate(() => window.__whGame.clickHex('3226')); await A.waitForTimeout(100);
  await A.click('button[data-do="attack"]');
  await A.waitForTimeout(600);
  const pa = await A.evaluate(() => JSON.stringify([window.__whGame.g.st.lastCombat && window.__whGame.g.st.lastCombat.res, window.__whGame.g.st.pending && window.__whGame.g.st.pending.kind]));
  const pb = await B.evaluate(() => JSON.stringify([window.__whGame.g.st.lastCombat && window.__whGame.g.st.lastCombat.res, window.__whGame.g.st.pending && window.__whGame.g.st.pending.kind]));
  ok('战斗结果双方一致', pa === pb, pa + ' / ' + pb);
  // 不论坚守/推进谁来决定，一路结束阶段到第3回合
  for (let i = 0; i < 60; i++) {
    const s = await A.evaluate(() => window.__whGame.g.st.turn); if (s >= 3) break;
    for (const P of [A, B]) {
      const st = await P.evaluate(() => ({a: window.__whGame.actor(), p: window.__whGame.g.st.pending}));
      if (!st.a) continue;
      if (st.p) await P.click(st.p.kind === 'react' ? 'button[data-do="react"][data-arg=""]' : st.p.kind === 'loss' ? 'button[data-do="loss"]' : st.p.kind === 'hold' ? 'button[data-do="hold"][data-arg="0"]' : 'button[data-do="advance"]').catch(() => {});
      else await P.click('#btnEnd').catch(() => {});
      await P.waitForTimeout(250);
    }
  }
  await A.waitForTimeout(500);
  const sa = await A.evaluate(() => JSON.stringify({t: window.__whGame.g.st.turn, ph: window.__whGame.g.ph, v: window.__whGame.g.st.ver, u: window.__whGame.g.units.map(u => u.loc + u.steps).join()}));
  const sb = await B.evaluate(() => JSON.stringify({t: window.__whGame.g.st.turn, ph: window.__whGame.g.ph, v: window.__whGame.g.st.ver, u: window.__whGame.g.units.map(u => u.loc + u.steps).join()}));
  ok('打到第3回合，双方状态完全相同', sa === sb && JSON.parse(sa).t >= 3, sa.slice(0, 60));
  // 第三个人旁观
  const C = await open('u3'); await toSetup(C); await C.waitForSelector('[data-open]'); await C.click('[data-open]'); await C.waitForTimeout(400);
  ok('第三个人只能旁观', await C.evaluate(() => window.__whGame.sess.sides.length === 0 && window.__whGame.actor() === null));
  ok('没有脚本错误', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join('  '));
  console.log(results.filter(r => r[0] === 'PASS').length + '/' + results.length + ' 通过');
})();
