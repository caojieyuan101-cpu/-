// 网页版引擎批量自动对局（第12步校准用）。
// 用法：node batch.js [局数=200] [变体JSON]   变体例：'{"jstyle":"bold","rules":{"values":{"日甲":[5,3,8]}}}'
// 结果打印汇总；加 --json 输出机器可读结果。
const fs = require('fs'), path = require('path');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
const N = +(process.argv[2] || 200); const V = JSON.parse(process.argv[3] || '{}'); const asJson = process.argv.includes('--json');
const rules = JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8'));
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k]; } return a; }
const R = deepMerge(JSON.parse(JSON.stringify(rules)), V.rules || {});
for (const [id, o] of Object.entries(V.unit || {})) { const u = R.units.find(x => x.id === id); Object.assign(u, o); if (o.q) [u.a, u.d, u.m] = R.values[(u.side === 'J' ? '日' : '中') + u.q]; if (o.steps && !o.max) u.max = o.steps; }
WH.init(R);
const HIST = {'马当': 3, '湖口': 4, '九江': 7, '瑞昌': 11, '广济': 13, '田家镇': 16, '六安': 12, '信阳': 18, '武汉': 20};
const out = [];
for (let i = 0; i < N; i++) {
  const g = WH.Game.create({seed: 1000 + i, ctrl: {J: 'ai', C: 'ai'}, style: {J: V.jstyle || 'normal', C: V.cstyle || 'normal'}, opts: V.opts, scen: V.scen, ver: V.ver});
  g.ai.J = new WHAI.JapanAI(V.jstyle || 'normal', V.reserves || 'auto'); g.ai.C = new WHAI.ChinaAI(V.cstyle || 'normal');
  if (V.jai) Object.assign(g.ai.J, V.jai); if (V.cai) Object.assign(g.ai.C, V.cai);
  if (V.split) { g.ai.J.split = V.split; g.ai.C.split = V.split; }
  let k = 0; while (!g.st.result && k++ < 200000) { const r = g.step(); if (r === 'wait') { console.error('卡住', i, g.ph); break; } }
  const st = g.st; out.push({seed: 1000 + i, band: st.result && st.result.band, vp: st.result && st.result.vp, sudden: st.result && st.result.sudden, turn: st.result && st.result.turn,
    lossJ: st.lossJ, lossC: st.lossC, jDead: st.jDead, events: Object.assign({}, st.events, st.wuhanTurn ? {'武汉': st.wuhanTurn} : {}), parts: g.vpParts(), stats: st.stats});
}
if (asJson) { console.log(JSON.stringify(out)); process.exit(0); }
const pct = f => (100 * out.filter(f).length / N).toFixed(0) + '%';
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : '—'; };
const mean = a => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1);
console.log(`局数 ${N}  日大胜 ${pct(r => r.band === 'J大胜' || r.band === 'J大胜（突然胜利）')}  日小胜 ${pct(r => r.band === 'J小胜')}  平局 ${pct(r => r.band === '平局')}  中小胜 ${pct(r => r.band === 'C小胜')}  中大胜 ${pct(r => /C大胜/.test(r.band))}  突然 ${pct(r => r.sudden)}`);
console.log(`胜利点中位 ${med(out.map(r => r.vp))}  日损 ${mean(out.map(r => r.lossJ))}  中损 ${mean(out.map(r => r.lossC))}  日师团灭≥2 ${pct(r => r.jDead >= 2)}`);
console.log('地点  ' + Object.entries(HIST).map(([n, h]) => { const t = out.map(r => r.events[n]).filter(x => x); return `${n}(史${h}) ${med(t)} [${(100 * t.length / N).toFixed(0)}%]`; }).join('  '));
const P = ['loc', 'closs', 'jloss', 'res', 'wuhan']; console.log('胜利点构成均值  ' + P.map(k => `${k} ${mean(out.map(r => r.parts[k]))}`).join('  '));
