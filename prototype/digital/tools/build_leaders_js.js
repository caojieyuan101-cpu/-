// 把 leaders/leaders.json 的档案和 leaders/portraits/*.svg 头像打包成 game/leaders.js（window.WHL），对战页和联机网站共用
// 用法：node prototype/digital/tools/build_leaders_js.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../../..'), L = path.join(R, 'leaders');
const d = JSON.parse(fs.readFileSync(path.join(L, 'leaders.json'), 'utf8'));
const out = {};
for (const x of d.leaders) {
  const f = path.join(L, 'portraits', x.id + '.svg'); if (!fs.existsSync(f)) continue;
  const svg = fs.readFileSync(f, 'utf8').replace(/\s*\n\s*/g, '\n');
  out[x.id] = {kana: x.kana || '', life: x.life || '', bio: x.bio || '', tradeoff: (x.skill && x.skill.tradeoff) || '', counter: (x.skill && x.skill.counter) || '',
    pic: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')};
}
// 弃守保全从罗卓英移到陈诚名下（罗卓英职务待核），这里补上取舍
if (out.chencheng && out.luozhuoying) { out.chencheng.tradeoff += ' 弃守：死守武汉拖回合，还是保存主力。'; out.chencheng.counter = '日方提前包抄武汉退路。'; }
fs.writeFileSync(path.join(R, 'prototype/digital/game/leaders.js'), '/* 由 prototype/digital/tools/build_leaders_js.js 生成，别手改 */\nwindow.WHL = ' + JSON.stringify(out) + ';\n');
console.log('leaders.js', Object.keys(out).length, 'leaders');
