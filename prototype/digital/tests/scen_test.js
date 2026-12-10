// 短剧本“马当—九江”和新胜负线的检查（纯引擎，不开浏览器）
const path = require('path'), fs = require('fs');
const G = path.join(__dirname, '..', 'game');
const WH = require(path.join(G, 'engine.js')), WHAI = require(path.join(G, 'ai.js'));
WH.init(JSON.parse(fs.readFileSync(path.join(G, 'rules.json'), 'utf8')));
let ok = 0, n = 0; const t = (name, c, info = '') => { n++; if (c) ok++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}  ${info}`); };
const full = WH.Game.create({seed: 5}), sc = WH.Game.create({seed: 5, scen: 'jj'});
t('完整战役不受影响', !full.st.scen && full.st.units.length === 81, full.st.units.length);
t('短剧本去掉第2军和远处中方部队', !sc.st.units.some(u => u.aff === '2军') && !sc.st.units.some(u => u.side === 'C' && [3,5,7,8,9,10].includes(u.group)), sc.st.units.length);
t('日方师团开局拆成旅团', full.unit('J6').size === 'X' && full.unit('J6-b') && full.splitOptions(full.unit('J6')).length === 0);
t('增援提前', sc.unit('J106').turn === 3 && sc.unit('J9').turn === 5 && sc.unit('J27').turn === 7);
{ const B = WH.SCENS.jj.bands, b = v => WH.Game.band(v, sc.st); t('短剧本的胜负线（读 rules.json）', b(B[0]) === 'J大胜' && b(B[1]) === 'J小胜' && b(B[1]-1) === (B[2] < B[1] ? '平局' : 'C小胜') && b(B[3]) === 'C小胜' && b(B[3]-1) === 'C大胜', B.join('/')); }
{ const B = WH.CAL.bands, b = v => WH.Game.band(v); t('完整战役的胜负线（读 rules.json）', b(B[0]) === 'J大胜' && b(B[1]) === 'J小胜' && b(B[2]) === '平局' && b(B[3]) === 'C小胜' && b(B[3]-1) === 'C大胜', B.join('/')); }
sc.ai.J = new WHAI.JapanAI('normal'); sc.ai.C = new WHAI.ChinaAI('normal'); sc.st.ctrl = {J: 'ai', C: 'ai'};
let k = 0; while (!sc.st.result && k++ < 200000) if (sc.step() === 'wait') break;
t('电脑对打能打完，第10回合结束', sc.st.result && sc.st.result.turn === 10, JSON.stringify(sc.st.result));
t('短剧本计分不含武汉', sc.vpParts().wuhan === 0);
console.log(`${ok}/${n} 通过`); process.exit(ok === n ? 0 : 1);
