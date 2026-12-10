// 实体版算子板：正反两面、按对战页第三版算子样式。需先在 digital/game 里开 http.server 8766。
// 用法：node make_countersheet.js → ../build/countersheet/countersheet.{html,pdf}
// 第1页正面、第2页是它的背面（左右镜像，长边翻转双面打印即可对齐）；第3、4页是标记。
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'build', 'countersheet'); fs.mkdirSync(OUT, {recursive: true});
const FONT_DIR = process.env.FONT_DIR || '/tmp/fonts';
for (const f of ['SHSans-Bold.otf', 'LXGWWenKai-Medium.ttf']) {
  const src = path.join(FONT_DIR, f); if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, f));
}
const MM = 15;            // 算子边长（毫米）
const COLS = 12;          // 每行算子数
const VB = 'viewBox="-6.5 -6.5 13 13"'; // 第三版算子是 12×12，四周留 0.5 出血

(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({viewport: {width: 1400, height: 900}}); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/index.html'); await p.waitForFunction(() => window.__whGame && window.__whGame.ready());
  await p.selectOption('#aiSide', 'J'); await p.click('#btnAI'); await p.evaluate(() => { window.__whGame.ui.speed = 0; });
  await p.waitForFunction(() => window.__whGame.actor() === 'J', null, {timeout: 20000});
  const data = await p.evaluate(() => {
    const g = window.__whGame.g; const all = JSON.parse(JSON.stringify(g.st.units));
    const defs = document.querySelector('svg defs').innerHTML;
    const clean = u => Object.assign(u, {moved: false, reacted: false, fought: false, oos: false, used: false, temp: 0});
    const mk = u => counterSVG(clean(u), 0, 0, false);
    const copy = u => JSON.parse(JSON.stringify(u));
    const groups = (window.D && D.groups) || {};
    const pair = (u, back) => ({id: u.id, f: mk(Object.assign(copy(u), {steps: u.max, active: true})), b: mk(back(copy(u)))});
    const J = all.filter(u => u.side === 'J' && u.kind === 'unit');
    const C = all.filter(u => u.side === 'C' && u.kind === 'unit');
    const S = all.filter(u => ['ART', 'TNK', 'ENG'].includes(u.kind));
    // 日方：背面是减一步；中方：背面是未激活；支援：背面是已使用
    const jRows = J.map(u => Object.assign(pair(u, c => Object.assign(c, {steps: c.max - 1})), {army: u.army, turn: u.turn || 0}));
    const cRows = C.map(u => Object.assign(pair(u, c => Object.assign(c, {steps: c.max, active: false})), {group: u.group || 0, turn: u.turn || 0, q: u.q}));
    const blanks = [];
    for (const [q, n] of [['甲', 4], ['乙', 8], ['丙', 4]]) for (let i = 0; i < n; i++) {
      const t = {id: 'CD' + q + i, side: 'C', kind: 'unit', name: '分出的师', size: 'XX', q, max: 1, steps: 1, a: q === '甲' ? 2 : 1, d: q === '丙' ? 1 : 2, m: 6, aff: '其他', active: true};
      blanks.push(pair(t, c => Object.assign(c, {active: false})));
    }
    const sRows = S.map(u => ({id: u.id, f: mk(copy(u)), b: counterSVG(Object.assign(copy(u), {used: true}), 0, 0, false)}));
    return {defs, jRows, cRows, blanks, sRows, groups, cdiv: C.find(u => u.max >= 2)};
  });
  await b.close();
  if (errs.length) { console.error(errs); process.exit(1); }

  // 抽出的师数值：按引擎里的分师规则核对（中方军抽师时新算子与原军同质量、同数值）
  // —— 这里直接沿用原军的每步数值，空白算子只给质量区分，数值印在军上，玩家抽师时用同一军的数值。
  data.blanks.forEach(x => { x.f = x.f.replace(/>\d-\d-\d</, '>—<'); x.b = x.b.replace(/>\d-\d-\d</, '>—<'); });

  // ---- 标记（同一套硬纸板外观） ----
  const mark = (t, o = {}) => {
    const bg = o.bg || '#efe4c6', fg = o.fg || '#2b1d00', band = o.band || '#5c4a2a', top = o.top || '';
    const lines = String(t).split('\n'); const fs = o.fs || (lines.length > 1 ? 2.5 : t.length <= 2 ? 3.6 : t.length <= 3 ? 3 : 2.5);
    const y0 = 1.3 - (lines.length - 1) * fs * 0.55;
    const txt = lines.map((l, i) => `<text x="0" y="${(y0 + i * fs * 1.1).toFixed(2)}" font-size="${fs}" text-anchor="middle" font-weight="800" fill="${fg}">${l}</text>`).join('');
    return `<g><rect x="-5.6" y="-5.6" width="12" height="12" rx="1" fill="#6b5a3e" filter="url(#csh)"/>
<rect x="-6" y="-6" width="12" height="12" rx="1" fill="${bg}"/>
${top ? `<rect x="-6" y="-6" width="12" height="2.6" rx="1" fill="${band}"/><rect x="-6" y="-4.4" width="12" height="1" fill="${band}"/><text x="0" y="-4.05" font-size="1.65" text-anchor="middle" font-weight="700" fill="#fff">${top}</text>` : ''}
${o.icon || ''}${txt}
<rect x="-6" y="-6" width="12" height="12" rx="1" fill="url(#gloss)"/>
<rect x="-5.75" y="-5.75" width="11.5" height="11.5" rx="0.8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.25"/>
<rect x="-6" y="-6" width="12" height="12" rx="1" fill="none" stroke="#1a1408" stroke-width="0.3"/></g>`;
  };
  const RED = {bg: '#c62a1f', fg: '#fff', band: '#7a0f08'}, PINK = {bg: '#f3b2a8', fg: '#7a0f08', band: '#b3261e'};
  const GREY = {bg: '#4a4a4a', fg: '#fff', band: '#2a2a2a'}, BLUE = {bg: '#2b5797', fg: '#fff', band: '#173363'};
  const FIGHT = {bg: '#b3261e', fg: '#fff', band: '#6e140e'}, OOS = {bg: '#f2d36b', fg: '#7a1712', band: '#7a1712'};
  const JC = {bg: '#e0b43a', fg: '#2b1d00', band: '#6b1d12'}, DARK = {bg: '#2e2a22', fg: '#ffe7a3', band: '#e2b23c'};
  const sun = '<circle cx="0" cy="-0.2" r="2.2" fill="#c62a1f" opacity="0.9"/>';
  const M = (n, f, b) => Array.from({length: n}, (_, i) => ({id: 'M' + i, f: mark(...f), b: mark(...b)}));
  const markers = [
    ['减员（永久损失）', [...M(16, ['-1', Object.assign({top: '减员'}, RED)], ['-2', Object.assign({top: '减员'}, RED)]),
      ...M(8, ['-1', Object.assign({top: '临时减员'}, PINK)], ['-2', Object.assign({top: '临时减员'}, PINK)])]],
    ['行动状态', [...M(16, ['已动', Object.assign({top: '本回合'}, GREY)], ['已反应', Object.assign({top: '本回合'}, BLUE)]),
      ...M(8, ['已战斗', Object.assign({top: '本回合'}, FIGHT)], ['已战斗', Object.assign({top: '本回合'}, FIGHT)])]],
    ['补给与控制', [...M(12, ['断补给', Object.assign({top: '补给'}, OOS)], ['连续\n断补给', Object.assign({top: '补给'}, OOS)]),
      ...M(24, ['日方\n控制', Object.assign({top: '控制'}, JC)], ['日方\n控制', Object.assign({top: '控制'}, JC)])]],
    ['长江与记录轨', [...M(4, ['阻塞线\n突破', Object.assign({top: '长江'}, DARK)], ['江段\n打通', Object.assign({top: '长江'}, DARK)]),
      ...M(2, ['舰队', Object.assign({top: '日方'}, DARK)], ['已用', Object.assign({top: '舰队'}, DARK)]),
      ...M(1, ['回合', Object.assign({top: '记录轨'}, DARK)], ['回合', Object.assign({top: '记录轨'}, DARK)]),
      ...M(1, ['晴', Object.assign({top: '天气'}, {bg: '#f4e6b8', fg: '#7a4b00', band: '#a0731c'})], ['雨', Object.assign({top: '天气'}, {bg: '#9fb6c9', fg: '#1d3550', band: '#1d3550'})]),
      ...M(2, ['航空', Object.assign({top: '日方'}, JC)], ['航空', Object.assign({top: '中方'}, BLUE)]),
      ...M(1, ['调令', Object.assign({top: '中方'}, BLUE)], ['调令', Object.assign({top: '中方'}, BLUE)]),
      ...M(1, ['胜利点', Object.assign({top: '日方'}, JC)], ['+10', Object.assign({top: '胜利点'}, JC)]),
      ...M(1, ['损失', Object.assign({top: '日方'}, JC)], ['+10', Object.assign({top: '日方损失'}, JC)]),
      ...M(1, ['损失', Object.assign({top: '中方'}, BLUE)], ['+10', Object.assign({top: '中方损失'}, BLUE)])]],
  ];

  // ---- 分组 ----
  const jIn = data.jRows.filter(u => !u.turn), jLater = data.jRows.filter(u => u.turn).sort((a, b) => a.turn - b.turn);
  const cg = n => data.cRows.filter(u => u.group === n && !u.turn);
  const cGroups = [...new Set(data.cRows.filter(u => !u.turn).map(u => u.group))].sort((a, b) => a - b);
  const cLater = data.cRows.filter(u => u.turn).sort((a, b) => a.turn - b.turn);
  const cOthers = data.cRows.filter(u => !u.turn && !cGroups.includes(u.group));
  const pageUnits = [
    ['日方开局', jIn],
    ['日方增援', jLater],
    ...cGroups.map(n => [n ? `中方${n}组` + ([1, 2, 4].includes(n) ? '·开局激活' : '') : '中方其他', cg(n)]),
    ...(cOthers.length ? [['中方其他', cOthers]] : []),
    ...(cLater.length ? [['中方增援', cLater]] : []),
    ['抽出的师（空白）', data.blanks],
    ['日方支援', data.sRows],
  ];
  const svg = s => `<svg ${VB}>${s}</svg>`;
  // 各节连续排列，同一行可以有几节；每行上方一条细标签写出本行开始的节名。
  const sheet = (sections, back) => {
    const flat = []; sections.forEach(([title, items]) => items.forEach((x, i) => flat.push({x, title: i === 0 ? `${title} ${items.length}` : null, first: i === 0})));
    const rows = [];
    for (let i = 0; i < flat.length; i += COLS) {
      const seg = flat.slice(i, i + COLS);
      const labels = seg.map((c, k) => c.title ? (k > COLS - 4 ? `<span class="r" style="right:0">${c.title}</span>` : `<span style="left:${k * MM}mm">${c.title}</span>`) : '').join('');
      const r = seg.map(c => `<div class="c${c.first && !back ? ' s' : ''}">${svg(back ? c.x.b : c.x.f)}</div>`);
      while (r.length < COLS) r.push('<div class="c e"></div>');
      if (back) r.reverse();
      rows.push(`<div class="lab">${back ? '' : labels}</div><div class="row">${r.join('')}</div>`);
    }
    return `<div class="sec">${rows.join('')}</div>`;
  };
  const css = `
@font-face{font-family:"SH";src:url("SHSans-Bold.otf")}
@font-face{font-family:"WK";src:url("LXGWWenKai-Medium.ttf")}
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:"SH","WenQuanYi Zen Hei",sans-serif;background:#fff}
.page{width:210mm;height:297mm;padding:10mm 0 0;position:relative;page-break-after:always;overflow:hidden}
.page:last-child{page-break-after:auto}
.title{width:${COLS * MM}mm;margin:0 auto 3mm;display:flex;justify-content:space-between;align-items:baseline;border-bottom:0.4mm solid #2b1d00;padding-bottom:1.2mm}
.title b{font-family:"WK",serif;font-size:6mm;letter-spacing:0.6mm;color:#2b1d00}
.title i{font-style:normal;font-size:2.6mm;color:#6b5d3e}
.sec{width:${COLS * MM}mm;margin:0 auto 2.2mm}
.lab{position:relative;height:3.6mm}
.lab span{position:absolute;bottom:0.4mm;font-size:2.4mm;color:#5c4a2a;white-space:nowrap;border-left:0.5mm solid #6b1d12;padding-left:0.8mm;line-height:1}
.lab span.r{border-left:0;border-right:0.5mm solid #6b1d12;padding:0 0.8mm 0 0}
.row{display:flex}
.c{width:${MM}mm;height:${MM}mm;outline:0.12mm solid #9b8a66;outline-offset:-0.06mm}
.c.e{outline:0.12mm dashed #d8ccb0}
.c svg{width:100%;height:100%;display:block;font-family:"SH","WenQuanYi Zen Hei",sans-serif}
.foot{position:absolute;bottom:7mm;left:0;right:0;text-align:center;font-size:2.4mm;color:#8a7a58}
.legend{width:${COLS * MM}mm;margin:3mm auto 0;font-size:2.55mm;line-height:1.6;color:#3b2f17;border-top:0.2mm solid #c9b98f;padding-top:2mm}
.legend b{color:#6b1d12}`;
  const defs = `<svg width="0" height="0" style="position:absolute"><defs>${data.defs}</defs></svg>`;
  const legend = `<div class="legend"><b>正反面：</b>日方部队背面是“减一步”（红角）；中方部队背面是“未激活”（灰色），激活时翻到正面；支援背面是“本回合已用”。
<b>减员：</b>步数再降低时在部队上放红色“减员”标记，临时损失用粉色“临时减员”。
<b>抽出的师：</b>中方军抽师时取同质量的空白算子，数值与原军每步数值相同，并回时拿掉。</div>`;
  const page = (title, sub, sections, back, extra = '') =>
    `<div class="page${back ? ' back' : ''}">${back ? '<div class="title" style="border-color:transparent"><b>&nbsp;</b></div>' : `<div class="title"><b>${title}</b><i>${sub}</i></div>`}${sheet(sections, back)}${back ? '' : extra}<div class="foot">武汉会战1938 · 算子板 · ${back ? '背面（长边翻转双面打印）' : '正面'} · 每格 ${MM} 毫米</div></div>`;
  const nUnits = pageUnits.reduce((s, [, x]) => s + x.length, 0), nMarks = markers.reduce((s, [, x]) => s + x.length, 0);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${defs}
${page('算子板 · 部队', `部队 ${nUnits} 枚 · 正反两面`, pageUnits, false, legend)}
${page('', '', pageUnits, true)}
${page('算子板 · 标记', `标记 ${nMarks} 枚 · 正反两面`, markers, false)}
${page('', '', markers, true)}
</body></html>`;
  fs.writeFileSync(path.join(OUT, 'countersheet.html'), html);
  const b2 = await chromium.launch(); const p2 = await b2.newPage();
  await p2.goto('file://' + path.join(OUT, 'countersheet.html'), {waitUntil: 'networkidle'}); await p2.evaluate(() => document.fonts.ready);
  await p2.pdf({path: path.join(OUT, 'countersheet.pdf'), printBackground: true, preferCSSPageSize: true});
  await b2.close();
  console.log('units', nUnits, 'markers', nMarks, 'J', data.jRows.length, 'C', data.cRows.length, 'S', data.sRows.length);
})();
