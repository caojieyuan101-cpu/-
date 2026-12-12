// 12-13 像真人的电脑中方（WHAI.HumanChina）：能打完、会编组反击、会切日军补给、会撤出险地；原来的电脑中方不受影响。
// 纯引擎测试：node human_ai_test.js
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
const WHAI = require(path.join(G, 'ai.js'));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const play = (seed, C) => { const g = WH.Game.create({seed, ver: 'classic0', ctrl: {J: 'ai', C: 'ai'}}); g.ai.J = new WHAI.JapanAI('normal', 'auto'); g.ai.C = C;
  let k = 0; while (!g.st.result && k++ < 300000) if (g.step() === 'wait') break; return g; };
const S = {}; let lc = 0, lj = 0, done = 0;
for (const seed of [1000, 1001, 1002]) { const g = play(seed, new WHAI.HumanChina()); done += !!g.st.result; lc += g.st.lossC; lj += g.st.lossJ; for (const [k, v] of Object.entries(g.st.stats)) S[k] = (S[k] || 0) + v; }
t('三局都能打完', done === 3);
t('会编组反击、主动进攻', (S['像真人中方·编组反击'] || 0) >= 3 && (S['中方进攻'] || 0) >= 6, `编组${S['像真人中方·编组反击']} 进攻${S['中方进攻']}`);
t('会切断日军补给', (S['像真人中方·断日军补给'] || 0) >= 1, String(S['像真人中方·断日军补给']));
t('会撤出挡不住的格', (S['像真人中方·撤出险地'] || 0) >= 10, String(S['像真人中方·撤出险地']));
t('国军损失比原来的电脑少、日军损失多', (() => { let c0 = 0, j0 = 0; for (const seed of [1000, 1001, 1002]) { const g = play(seed, new WHAI.ChinaAI('normal')); c0 += g.st.lossC; j0 += g.st.lossJ; } return lc < c0 && lj > j0; })(), `像真人 国${lc}/日${lj}`);
t('网页和服务器能拿到', typeof WHAI.HumanChina === 'function' && new WHAI.HumanChina() instanceof WHAI.ChinaAI);
console.log(`\n${ok}/${n} 通过`); if (ok !== n) process.exit(1);
