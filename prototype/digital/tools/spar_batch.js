// 电脑日军 对 陪练中方（会集中反击）／普通中方。node spar_batch.js [局数=40] [中方=spar|normal|bold] [剧本=''|jj]
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
const {SparChina} = require('./spar.js');
const N = +(process.argv[2] || 40), CS = process.argv[3] || 'spar', SC = process.argv[4] || undefined, OPTS = process.argv[5] ? JSON.parse(process.argv[5]) : undefined;
const out = [];
for (let i = 0; i < N; i++) {
  const g = WH.Game.create({seed: 1000 + i, ver: 'classic0', scen: SC, opts: OPTS, ctrl: {J: 'ai', C: 'ai'}, style: {J: 'normal', C: 'normal'}});
  g.ai.J = new WHAI.JapanAI('normal', 'auto'); if (process.env.JAI) Object.assign(g.ai.J, JSON.parse(process.env.JAI)); g.ai.C = CS === 'spar' ? new SparChina() : new WHAI.ChinaAI(CS);
  let k = 0; while (!g.st.result && k++ < 300000) { if (g.step() === 'wait') { console.error('卡住', i, g.ph); break; } }
  const st = g.st; out.push({band: st.result.band, sudden: st.result.sudden, turn: st.result.turn, vp: st.result.vp, jDead: st.jDead, lossJ: st.lossJ, lossC: st.lossC, ev: st.events, atk: st.stats['中方进攻'] || 0});
}
const n = out.length, pc = f => Math.round(100 * out.filter(f).length / n) + '%', md = a => { a = a.filter(x => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '-'; };
console.log(`中方=${CS}${SC ? ' 剧本=' + SC : ''}  局数${n}  日胜${pc(r => r.band[0] === 'J')} 平${pc(r => r.band[0] === '平')} 中胜${pc(r => r.band[0] === 'C')}  中方突然胜利${pc(r => r.sudden && r.band[0] === 'C')}(中位第${md(out.filter(r => r.sudden && r.band[0] === 'C').map(r => r.turn))}回合)  日师团被歼≥2 ${pc(r => r.jDead >= 2)}  日损${md(out.map(r => r.lossJ))} 中损${md(out.map(r => r.lossC))}  胜利点中位${md(out.map(r => r.vp))}  马当${md(out.map(r => r.ev['马当'] || 99))} 九江${md(out.map(r => r.ev['九江'] || 99))}  中方进攻${md(out.map(r => r.atk))}`);
