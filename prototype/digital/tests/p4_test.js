// 整改第四期（锦上添花）：引擎部分——终局回放的帧。node p4_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')); const AI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const play = o => { const g = WH.Game.create(Object.assign({seed: 7, ver: 'classic0', ctrl: {J: 'ai', C: 'ai'}}, o)); g.ai.J = new AI.JapanAI('normal'); g.ai.C = new AI.ChinaAI('normal');
  let mid = null; for (let i = 0; i < 300000 && !g.st.result; i++) { g.step(); if (!mid && g.st.turn === 5) mid = WH.fogView(g.st, 'J'); } return [g, mid]; };
for (const [nm, o] of [['全役', {}], ['短剧本', {scen: 'jj'}], ['全役·迷雾', {fog: 'std'}]]) {
  const [g, mid] = play(o), fr = g.st.frames || [], r = g.st.result;
  t(`${nm}：开局一帧＋每回合一帧`, fr.length === r.turn + 1 && fr[0].t === 0 && fr[fr.length - 1].t === r.turn, `${fr.length}帧，${r.turn}回合`);
  t(`${nm}：最后一帧胜利点＝终局`, fr[fr.length - 1].vp === r.vp, `${fr[fr.length - 1].vp} / ${r.vp}`);
  const last = fr[fr.length - 1], onMap = g.st.units.filter(u => u.kind === 'unit' && WH.isHex(u.loc));
  t(`${nm}：最后一帧和终局部队位置一致`, onMap.every(u => last.u.includes(`${u.id}@${u.loc}@${u.steps}`)) && last.u.split(';').length === onMap.length);
  t(`${nm}：打的过程中发出去的局面不带帧`, mid && !('frames' in mid));
  t(`${nm}：打完以后带帧`, Array.isArray(WH.fogView(g.st, 'J').frames));
  t(`${nm}：帧不大（<60KB）`, JSON.stringify(fr).length < 60000, JSON.stringify(fr).length + '字节');
}
console.log(`${ok}/${n} 通过`); process.exit(ok === n ? 0 : 1);
