// 经典版加强（12-12 群测反馈）：部队各有数值、火力优势、溯江攻势、加栏上限4、突破、国军渡江、电脑编组进攻。纯引擎测试：node c2_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const mk = (o = {}) => WH.Game.create(Object.assign({seed: 7, ver: 'classic0', opts: {p2: false}}, o));   // 这里只测经典版加强本身；第二期规则（p2）另见 p2_test.js
const setPh = (g, ph, turn = 2) => { g.st.turn = turn; g.st.seq = ['start', 'J-res', 'C-act', 'air', ph]; g.st.pi = 4; g.st.entered = true; g.st.pending = null; g.index(); };
const put = (g, id, h) => { g.unit(id).loc = h; g.index(); };
const clearHex = (g, h, keep = []) => { for (const u of g.units) if (u.loc === h && !keep.includes(u.id)) u.loc = 'WITHDRAWN'; g.index(); };
const shifts = (o) => Object.fromEntries(o.sh.map(([k, v]) => [k, v]));

// 1. 开关与数值
{ const g = mk(), old = mk({opts: {c2: false}}), enh = WH.Game.create({seed: 7, ver: 'classic'}), cards = WH.Game.create({seed: 7, ver: 'cards'});
  t('新开的经典版带加强开关', g.c2() && g.st.opts.c2 === true);
  t('旧存档（没有开关）按老规则', !old.c2() && old.unit('JHATA').a === 4 && old.unit('C31').a === 1);
  t('增强版、卡牌版不受影响', !enh.c2() && !cards.c2() && enh.unit('C31').a === 1 && cards.unit('C2').d === 2);
  const v = id => { const u = g.unit(id); return `${u.a}-${u.d}-${u.m}`; };
  t('部队各有数值', v('J6') === '5-3-8' && v('J6-b') === '5-3-8' && v('J9') === '4-4-8' && v('JHATA') === '4-3-9' && v('J106') === '3-2-8' && v('C2') === '2-3-7' && v('C31') === '2-1-8' && v('C20') === '1-2-6' && v('C6') === '1-2-5',
    ['J6', 'J9', 'JHATA', 'J106', 'C2', 'C31', 'C20', 'C6'].map(i => i + ' ' + v(i)).join(', '));
  t('胜负线用经典版加强的', JSON.stringify(WH.Game.bandsOf(g.st)) === '[33,27,25,18]' && JSON.stringify(WH.Game.bandsOf(old.st)) === '[29,23,22,14]');
}
// 2. 火力优势、溯江攻势、登陆不左移、上限4
{ const g = mk(); setPh(g, 'J-combat|11军', 2);
  clearHex(g, '3227'); clearHex(g, '3226', ['C72']); put(g, 'JHATA', '3227'); put(g, 'C72', '3226'); g.unit('JHATA').landed = true;
  const o = g.odds([g.unit('JHATA')], '3226', {nav_a: 1, air_a: 1}), s = shifts(o);
  t('火力优势：打没有甲级的国军格右移1栏', s['火力优势'] === 1, JSON.stringify(s));
  t('溯江攻势：前4回合有舰炮再右移1栏', s['溯江攻势'] === 1);
  t('前4回合登陆不左移', !('登陆' in s));
  g.st.turn = 5; const s5 = shifts(g.odds([g.unit('JHATA')], '3226', {nav_a: 1}));
  t('第5回合起没有溯江攻势、登陆照常左移', !('溯江攻势' in s5) && s5['登陆'] === -1, JSON.stringify(s5));
  put(g, 'C2', '3226'); const s2 = shifts(g.odds([g.unit('JHATA')], '3226', {})); t('守军有甲级部队就没有火力优势', !('火力优势' in s2));
  const g2 = mk(); setPh(g2, 'J-combat|11军', 6); clearHex(g2, '2725', ['C67']); put(g2, 'J6', '2724');
  const o2 = g2.odds([g2.unit('J6')], '2725', {air_a: 2, art: 2, tnk: 1, nav_a: 0}); const raw = o2.sh.reduce((a, x) => a + x[1], 0);
  t('右移上限4栏', o2.fin === Math.min(7, o2.col + Math.min(raw, 4)) && raw > 2, `col ${o2.col} raw ${raw} fin ${o2.fin}`);
}
// 3. 突破：经典版日军推进时可以再走1格
{ const g = mk(); setPh(g, 'J-combat|11军', 3); clearHex(g, '3219'); clearHex(g, '3319');
  put(g, 'J6', '3319'); put(g, 'C20', '3219');
  g.st.pending = null; const c = {att: ['J6'], target: '3219', defs: ['C20'], rr: 1};
  g.unit('C20').loc = 'REBUILD'; g.index(); g.afterRetreat(c);
  t('守军撤空后问推进，并且可以突破', g.st.pending && g.st.pending.kind === 'advance' && g.st.pending.two === true, JSON.stringify(g.st.pending && {k: g.st.pending.kind, two: g.st.pending.two}));
  const old = mk({opts: {c2: false}}); setPh(old, 'J-combat|11军', 3); clearHex(old, '3219'); clearHex(old, '3319'); put(old, 'J6', '3319'); old.unit('C20').loc = 'REBUILD'; old.index();
  old.afterRetreat({att: ['J6'], target: '3219', defs: ['C20'], rr: 1}); t('老规则没有突破', old.st.pending && old.st.pending.two === false);
}
// 4. 国军渡江
{ const g = mk(); setPh(g, 'C-move', 3); g.st.ctrl.C = 'human';
  const u = g.unit('C13'); clearHex(g, '2529'); put(g, 'C13', '2530'); u.active = true; u.moved = false; u.reacted = false;
  for (const x of g.units) if (x.side === 'J' && x.loc !== 'REIN' && WH.dist(x.loc, '2530') <= 3) x.loc = 'REIN'; g.index();
  const mo = g.moveOptions(u);
  t('九江的国军能渡到对岸', mo['2529'] && mo['2529'].how === 'ferry', JSON.stringify(mo['2529'] || null));
  const err = g.doMove('C', 'C13', '2529'); t('渡江后到对岸、本回合不能再动', !err && u.loc === '2529' && u.moved && g.st.log.some(e => /渡江到/.test(e.text)), err || '');
  const g2 = mk(); setPh(g2, 'C-move', 3); const u2 = g2.unit('C13'); put(g2, 'C13', '2530'); u2.active = true; g2.st.breach['湖口'] = 1; g2.index();
  t('江段被日舰打通后不能渡', !Object.values(g2.moveOptions(u2)).some(o => o.how === 'ferry'));
  const old = mk({opts: {c2: false}}); setPh(old, 'C-move', 3); const u3 = old.unit('C13'); put(old, 'C13', '2530'); u3.active = true;
  t('老规则不能渡江', !Object.values(old.moveOptions(u3)).some(o => o.how === 'ferry'));
}
// 5. 电脑日军：编组进攻只在经典版加强开；整局打得完、波田支队不死守马当
{ const g = mk({ctrl: {J: 'ai', C: 'ai'}}); g.ai.J = new WHAI.JapanAI(); g.ai.C = new WHAI.ChinaAI();
  t('电脑日军在经典版加强下编组进攻', g.ai.J.planOn(g) && !g.ai.J.planOn(WH.Game.create({seed: 1, ver: 'classic'})));
  let k = 0; while (!g.st.result && k++ < 200000) if (g.step() === 'wait') break;
  t('电脑对电脑打完一局', !!g.st.result, JSON.stringify(g.st.result));
  const hata = g.st.log.filter(e => /波田支队/.test(e.text) && e.turn <= 4 && /进攻|推进|突破/.test(e.text)).length;
  t('前4回合波田支队有进攻或推进', hata > 0, 'n=' + hata);
}
console.log(`${ok}/${n} 通过`);
