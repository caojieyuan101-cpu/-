// 规则书“移动示例”数据：第1回合日方移动阶段，第6师团·一旅能去的格和花费。
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', '..', 'digital', 'game');
const WH = require(path.join(G, 'engine.js')); WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
const g = WH.Game.create({seed: 2, ctrl: {J: 'human', C: 'human'}});
let k = 0; while (!g.ph.startsWith('J-move') && k++ < 50) { if (g.owner()) g.doEnd(g.owner()); else g.step(); }
g.st.rain = false;
const u = g.unit('J6'); const opts = g.moveOptions(u);
const units = g.units.filter(x => x.kind === 'unit' && WH.isHex(x.loc)).map(x => ({id: x.id, loc: x.loc, side: x.side}));
fs.writeFileSync(path.join(__dirname, '..', 'build', 'rulebook', 'moves.json'), JSON.stringify({from: u.loc, opts, units}));
console.log(Object.keys(opts).length, 'hexes');
