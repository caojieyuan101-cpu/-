// Generates /home/user/design/project/End.dc.html (static output)
const fs = require('fs');
const f = (n) => +n.toFixed(1);
const FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Sans+SC:wght@400;500;700&family=ZCOOL+XiaoWei&family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap';

// ---------- stamp ----------
const stamp = `
<svg width="320" height="320" viewBox="0 0 320 320" style="position: absolute; left: 0; top: 0; overflow: visible;">
<defs>
  <filter id="en-grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05" result="m"></feColorMatrix><feComposite in="SourceGraphic" in2="m" operator="in"></feComposite></filter>
  <path id="en-ring" d="M160,160 m-108,0 a108,108 0 1,1 216,0 a108,108 0 1,1 -216,0"></path>
</defs>
<g filter="url(#en-grain)">
  <g transform="rotate(-14 160 160)">
    <circle cx="160" cy="160" r="146" fill="none" stroke="#A8352A" stroke-width="7"></circle>
    <circle cx="160" cy="160" r="134" fill="none" stroke="#A8352A" stroke-width="1.6"></circle>
    <circle cx="160" cy="160" r="88" fill="none" stroke="#A8352A" stroke-width="1.6"></circle>
    <text font-family="Noto Serif SC" font-weight="900" font-size="22" fill="#A8352A" letter-spacing="7"><textPath href="#en-ring" startOffset="0">参谋本部 · 战役结算 · 一九三八年十月三十日 ·</textPath></text>
    <polygon points="160,20 166,30 154,30" fill="#A8352A"></polygon>
  </g>
  <g transform="translate(3,-2) rotate(-8 160 160)">
    <rect x="104" y="104" width="112" height="112" fill="#22324A"></rect>
    <rect x="111" y="111" width="98" height="98" fill="none" stroke="#F4EEDD" stroke-width="1.6"></rect>
    <text x="160" y="190" text-anchor="middle" font-family="Noto Serif SC" font-weight="900" font-size="80" fill="#F4EEDD">胜</text>
  </g>
</g>
</svg>`;

// ---------- chart ----------
const vp = [0, 0, 2, 2, 3, 4, 6, 6, 7, 8, 8, 9, 9, 10, 11, 13, 13, 13, 14, 14, 14];
const CW = 600, CH = 196, X0 = 44, Y0 = 26; // plot origin top-left
const px = (i) => X0 + (i / 20) * (CW - 70);
const py = (v) => Y0 + CH - (v / 20) * CH;
let grid = '', ticks = '';
[0, 5, 10, 15, 20].forEach((v) => {
  grid += `<line x1="${X0}" y1="${f(py(v))}" x2="${X0 + CW - 70}" y2="${f(py(v))}" stroke="#343B35" stroke-width="0.6"></line>`;
  ticks += `<text x="${X0 - 10}" y="${f(py(v) + 4)}" text-anchor="end" font-family="Barlow Condensed" font-weight="600" font-size="12" fill="#A7A08C">${v}</text>`;
});
for (let i = 0; i < 21; i++) {
  ticks += `<line x1="${f(px(i))}" y1="${Y0 + CH}" x2="${f(px(i))}" y2="${Y0 + CH + (i % 5 === 4 || i === 0 || i === 20 ? 6 : 3)}" stroke="#A7A08C" stroke-width="0.8"></line>`;
  if (i === 0 || i % 5 === 4 || i === 20) ticks += `<text x="${f(px(i))}" y="${Y0 + CH + 20}" text-anchor="middle" font-family="Barlow Condensed" font-weight="600" font-size="12" fill="#A7A08C">${i + 1}</text>`;
}
const linePts = vp.map((v, i) => `${f(px(i))},${f(py(v))}`).join(' ');
const dots = vp.map((v, i) => `<rect x="${f(px(i) - 2.2)}" y="${f(py(v) - 2.2)}" width="4.4" height="4.4" fill="#CDAE62"></rect>`).join('');
const events = [[2, '马当'], [6, '九江'], [15, '田家镇']].map(([i, t]) =>
  `<line x1="${f(px(i))}" y1="${f(py(vp[i]) - 8)}" x2="${f(px(i))}" y2="${f(py(vp[i]) - 30)}" stroke="#A7A08C" stroke-width="0.6"></line><text x="${f(px(i))}" y="${f(py(vp[i]) - 35)}" text-anchor="middle" font-family="Noto Serif SC" font-weight="500" font-size="11" fill="#E8E1CC" paint-order="stroke" stroke="#1F2420" stroke-width="4">${t}</text>`).join('');
const xe = px(20), yl = py(17), ye = py(14);
const chart = `
<svg width="640" height="250" viewBox="0 0 640 250" style="display: block;">
  ${grid}${ticks}
  <polygon points="${X0},${f(py(17))} ${f(xe)},${f(py(17))} ${linePts.split(' ').reverse().join(' ')}" fill="#CDAE62" opacity="0.06"></polygon>
  <line x1="${X0}" y1="${f(yl)}" x2="${f(xe + 6)}" y2="${f(yl)}" stroke="#A8352A" stroke-width="1.3" stroke-dasharray="5 4"></line>
  <text x="${f(xe + 12)}" y="${f(yl + 4)}" font-family="Noto Sans SC" font-weight="500" font-size="11" fill="#C9705F">胜利线 17</text>
  <polyline points="${linePts}" fill="none" stroke="#CDAE62" stroke-width="2"></polyline>
  ${dots}${events}
  <line x1="${f(xe + 18)}" y1="${f(yl + 10)}" x2="${f(xe + 18)}" y2="${f(ye)}" stroke="#E8E1CC" stroke-width="0.8"></line>
  <line x1="${f(xe + 14)}" y1="${f(ye)}" x2="${f(xe + 22)}" y2="${f(ye)}" stroke="#E8E1CC" stroke-width="0.8"></line>
  <text x="${f(xe + 12)}" y="${f(ye + 24)}" font-family="Barlow Condensed" font-weight="700" font-size="26" fill="#CDAE62">14</text>
  <text x="${f(xe + 34)}" y="${f(ye + 23)}" font-family="Noto Sans SC" font-size="11" fill="#A7A08C">差 3</text>
</svg>`;

// ---------- mini map ----------
const P = (lon, lat) => [f((lon - 113.4) * 88), f((32.4 - lat) * 88)];
const pt = (a) => a.join(',');
const yangtze = [[-4, 236], [44, 214], P(114.3, 30.6), P(114.9, 30.4), P(115.05, 30.2), P(115.55, 29.85), P(115.99, 29.7), P(116.22, 29.73), P(116.6, 29.85), P(117.05, 30.5), [400, 130]].map(pt).join(' ');
const han = [[-4, 108], [40, 134], P(114.3, 30.6)].map(pt).join(' ');
const rail = [P(114.3, 30.6), [70, 90], P(114.07, 32.13), [56, -4]].map(pt).join(' ');
const rail2 = [P(114.3, 30.6), [62, 230], [44, 300], [36, 330]].map(pt).join(' ');
// dabie contours
let dabie = '';
for (let k = 0; k < 6; k++) {
  const rx = 92 - k * 14, ry = 44 - k * 7, c = [152, 104];
  let d = '';
  for (let a = 0; a <= 360; a += 15) {
    const r = a * Math.PI / 180, w = 1 + 0.12 * Math.sin(r * 3 + k) + 0.06 * Math.cos(r * 5);
    d += `${a ? 'L' : 'M'}${f(c[0] + rx * w * Math.cos(r))},${f(c[1] + ry * w * Math.sin(r) - k * 2)} `;
  }
  dabie += `<path d="${d}Z" fill="${k === 0 ? '#C9AE82' : 'none'}" fill-opacity="0.45" stroke="#8E6038" stroke-width="${k === 0 || k === 5 ? 0.9 : 0.5}"></path>`;
}
const lake = 'M248,240 C246,256 258,262 262,276 C266,292 282,300 300,306 C312,312 316,322 318,330 L346,330 C338,312 330,300 318,288 C304,276 290,268 278,254 C270,246 262,240 252,236 Z';
const jpLine = '190,-4 178,40 168,80 160,120 150,165 142,192 150,216 164,250 182,290 190,330';
const cnLine = '176,-4 165,40 156,80 148,120 138,165 130,192 138,216 151,250 168,290 175,330';
const star = (x, y, s = 6) => { let p = ''; for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + i * Math.PI / 5; p += `${f(x + r * Math.cos(a))},${f(y + r * Math.sin(a))} `; } return `<polygon points="${p}" fill="#24201A"></polygon>`; };
const town = (x, y) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#24201A"></rect>`;
const lab = (x, y, t, a = 'start', c = '#24201A', s = 12) => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Noto Serif SC" font-weight="700" font-size="${s}" fill="${c}" paint-order="stroke" stroke="#E9DFC4" stroke-width="3">${t}</text>`;
const [wx, wy] = P(114.3, 30.6), [xx, xy] = P(114.07, 32.13), [fx, fy] = P(115.7, 32.0), [tx, ty] = P(115.83, 29.88), [jx, jy] = P(115.99, 29.7), [hx, hy] = P(116.22, 29.73), [mx, my] = P(116.6, 29.85), [ax, ay] = P(117.05, 30.5);
const map = `
<svg width="400" height="300" viewBox="0 0 400 300" style="display: block;">
<defs>
  <clipPath id="en-mapclip"><rect x="0" y="0" width="400" height="300"></rect></clipPath>
  <pattern id="en-jphatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#A8352A" stroke-width="0.8"></line></pattern>
  <marker id="en-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="#A8352A"></path></marker>
</defs>
<g clip-path="url(#en-mapclip)">
  <rect width="400" height="300" fill="#E9DFC4"></rect>
  <polygon points="${jpLine} 420,330 420,-4" fill="url(#en-jphatch)" opacity="0.22"></polygon>
  ${dabie}
  <path d="${lake}" fill="#AFC3C6" stroke="#5E87A0" stroke-width="0.8"></path>
  <path d="${lake}" fill="none" stroke="#5E87A0" stroke-width="0.4" transform="translate(4,2) scale(0.985)"></path>
  <polyline points="${han}" fill="none" stroke="#3C6684" stroke-width="1.8"></polyline>
  <polyline points="${yangtze}" fill="none" stroke="#5E87A0" stroke-width="8" stroke-linejoin="round"></polyline>
  <polyline points="${yangtze}" fill="none" stroke="#3C6684" stroke-width="5.4" stroke-linejoin="round"></polyline>
  <polyline points="${rail}" fill="none" stroke="#24201A" stroke-width="3"></polyline>
  <polyline points="${rail}" fill="none" stroke="#E9DFC4" stroke-width="1.6" stroke-dasharray="5 5"></polyline>
  <polyline points="${rail2}" fill="none" stroke="#24201A" stroke-width="3"></polyline>
  <polyline points="${rail2}" fill="none" stroke="#E9DFC4" stroke-width="1.6" stroke-dasharray="5 5"></polyline>
  <!-- advance arrows -->
  <path d="M${ax + 10},${ay - 14} C${ax - 40},${ay - 10} ${hx + 10},${hy - 40} ${tx - 30},${ty - 40}" fill="none" stroke="#A8352A" stroke-width="5" stroke-linecap="round" opacity="0.45" marker-end="url(#en-arrow)"></path>
  <path d="M${fx + 70},${fy - 10} C${fx + 30},${fy + 10} ${fx},${fy + 20} ${fx - 26},${fy + 36}" fill="none" stroke="#A8352A" stroke-width="5" stroke-linecap="round" opacity="0.45" marker-end="url(#en-arrow)"></path>
  <!-- fronts -->
  <polyline points="${jpLine}" fill="none" stroke="#A8352A" stroke-width="2.2" stroke-linejoin="round"></polyline>
  <polyline points="${cnLine}" fill="none" stroke="#22324A" stroke-width="2.2" stroke-linejoin="round"></polyline>
  <!-- places -->
  <circle cx="${wx}" cy="${wy}" r="8" fill="none" stroke="#A8352A" stroke-width="1.4"></circle>
  <circle cx="${wx}" cy="${wy}" r="4.2" fill="#A8352A"></circle>
  ${lab(wx - 12, wy + 4, '武汉', 'end', '#A8352A', 15)}
  ${town(xx, xy)}${lab(xx + 8, xy + 4, '信阳')}
  ${star(fx, fy)}${lab(fx + 9, fy + 4, '富金山')}
  ${star(tx, ty)}${lab(tx - 9, ty - 6, '田家镇', 'end')}
  ${town(jx, jy)}${lab(jx - 6, jy + 18, '九江', 'end')}
  ${town(hx, hy)}${lab(hx + 6, hy + 18, '湖口')}
  ${star(mx, my)}${lab(mx + 8, my - 6, '马当')}
  ${town(ax, ay)}${lab(ax + 8, ay + 4, '安庆')}
  <text x="152" y="108" text-anchor="middle" font-family="Noto Serif SC" font-weight="500" font-size="11" fill="#8E6038" letter-spacing="6" paint-order="stroke" stroke="#E9DFC4" stroke-width="3">大别山</text>
  <text x="300" y="289" text-anchor="middle" font-family="Noto Serif SC" font-weight="500" font-size="10" fill="#3C6684" letter-spacing="3">鄱阳湖</text>
  <text x="104" y="196" font-family="Noto Serif SC" font-weight="500" font-size="10" fill="#3C6684" letter-spacing="4" transform="rotate(22 104 196)">长江</text>
</g>
<rect x="0.5" y="0.5" width="399" height="299" fill="none" stroke="#24201A" stroke-width="1"></rect>
<rect x="3.5" y="3.5" width="393" height="293" fill="none" stroke="#24201A" stroke-width="0.4"></rect>
</svg>`;

// ---------- helpers ----------
const rule2 = (c = '#24201A') => `<div style="height: 3px; border-top: 1px solid ${c}; border-bottom: 0.5px solid ${c}; opacity: 0.75;"></div>`;
const field = (k, v) => `<div style="display: flex; border: 1px solid rgba(36,32,26,0.55); height: 28px; font: 400 12px 'IBM Plex Mono';"><div style="padding: 0 8px; display: flex; align-items: center; color: #5C5446; border-right: 1px solid rgba(36,32,26,0.55); font-family: 'Noto Sans SC';">${k}</div><div style="padding: 0 10px; display: flex; align-items: center; color: #24201A; font-weight: 500;">${v}</div></div>`;
const box = (k, inner) => `<div style="box-sizing: border-box; height: 128px; border: 1px solid rgba(36,32,26,0.35); padding: 14px 18px; position: relative;"><div style="font: 400 11px 'IBM Plex Mono'; color: #5C5446; letter-spacing: 0.16em;">${k}</div>${inner}</div>`;
const swq = (c, b) => `<span style="display: inline-block; width: 10px; height: 10px; background: ${c}; box-shadow: inset 0 0 0 1px ${b}; margin-right: 6px;"></span>`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>结束页 · 胜负结算</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="${FONTS}" rel="stylesheet">
<style>
body{margin:0}
</style>
</helmet>
<div style="width: 1600px; height: 900px; position: relative; overflow: hidden; background: #171A18; font-family: 'Noto Sans SC', sans-serif;">
  <svg width="1600" height="900" style="position: absolute; left: 0; top: 0;"><defs><filter id="en-room"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="9"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.8  0 0 0 0.9 -0.3"></feColorMatrix></filter></defs><rect width="1600" height="900" filter="url(#en-room)" opacity="0.06"></rect></svg>

  <!-- top bar -->
  <div style="position: absolute; left: 0; top: 0; width: 1600px; height: 56px; background: #1F2420; border-bottom: 1px solid #343B35; display: flex; align-items: center; justify-content: space-between; padding: 0 40px; box-sizing: border-box;">
    <div style="display: flex; align-items: center;">
      <div style="width: 30px; height: 30px; background: #A8352A; box-shadow: inset 0 0 0 2px #A8352A, inset 0 0 0 3px rgba(244,238,221,0.6); display: flex; align-items: center; justify-content: center; font: 700 11px/1.05 'Noto Serif SC'; color: #F4EEDD; text-align: center;">武<br>汉</div>
      <div style="margin-left: 12px; font: 700 16px 'Noto Serif SC'; color: #E8E1CC; letter-spacing: 0.16em;">武汉会战 1938</div>
      <div style="margin-left: 14px; padding-left: 14px; border-left: 1px solid #343B35; font: 500 13px 'Noto Sans SC'; color: #A7A08C; letter-spacing: 0.1em;">战役结算</div>
    </div>
    <div style="font: 400 12px 'IBM Plex Mono'; color: #A7A08C; letter-spacing: 0.14em;">完整战役 · 第 <span style="font: 700 15px 'Barlow Condensed'; color: #D8B865;">21</span> / 21 回合 · 1938.10.30 · 终局</div>
  </div>

  <!-- telegram sheet -->
  <div style="position: absolute; left: 40px; top: 84px; width: 820px; height: 784px; box-sizing: border-box; background: #F4EEDD; box-shadow: 0 10px 28px rgba(0,0,0,0.55); padding: 26px 48px 0 64px;">
    <svg width="820" height="784" style="position: absolute; left: 0; top: 0; pointer-events: none;"><defs><filter id="en-paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0.7 -0.25"></feColorMatrix></filter></defs><rect width="820" height="784" filter="url(#en-paper)" opacity="0.18"></rect>
      <g fill="#171A18">${Array.from({ length: 26 }, (_, i) => `<circle cx="22" cy="${30 + i * 28.6}" r="4"></circle>`).join('')}</g>
      <line x1="40" y1="0" x2="40" y2="784" stroke="#A8352A" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.7"></line>
    </svg>

    <div style="position: relative; display: flex; align-items: center; justify-content: space-between;">
      <div style="display: flex; align-items: baseline;">
        <div style="font: 900 22px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.5em;">战报</div>
        <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.24em; margin-left: 6px;">TELEGRAM · 第 21 号</div>
      </div>
      <div style="display: flex; gap: 8px;">${field('等级', '急')}${field('回合', '21')}${field('日期', '1938.10.30')}</div>
    </div>
    <div style="position: relative; margin-top: 14px;">${rule2()}</div>

    <!-- stamp -->
    <div style="position: absolute; left: 520px; top: 96px; width: 320px; height: 320px; transform: scale(0.84); transform-origin: 0 0; mix-blend-mode: multiply; opacity: 0.88;">${stamp}</div>

    <div style="position: relative; margin-top: 26px; font: 400 12px 'IBM Plex Mono'; color: #5C5446; letter-spacing: 0.12em;">作战总结 · 完整战役 · 1938.06.12 — 10.30</div>
    <div style="position: relative; margin-top: 10px; font: 900 76px/1.1 'Noto Serif SC'; color: #24201A; letter-spacing: 0.06em;">中方<span style="color: #A8352A; margin: 0 0.12em;">·</span>战略胜利</div>
    <div style="position: relative; margin-top: 14px; font: 500 20px 'Noto Serif SC'; color: #5C5446; letter-spacing: 0.06em;">武汉守至 10 月 30 日，日军胜利点未达胜利线。</div>

    <div style="position: relative; margin-top: 30px; border-top: 1px dashed rgba(36,32,26,0.4);"></div>
    <div style="position: relative; margin-top: 18px; font: 400 15px/30px 'IBM Plex Mono'; color: #24201A; letter-spacing: 0.04em;">
      <div style="color: #5C5446;">武汉　参谋本部　急：</div>
      <div>一、六月十二日至十月三十日，计二十一回合。<b style="color: #A8352A; font-weight: 500;">止</b></div>
      <div>二、日军胜利点终值十四，未达胜利线十七。<b style="color: #A8352A; font-weight: 500;">止</b></div>
      <div>三、武汉三镇、信阳仍在我手，判中方战略胜利。<b style="color: #A8352A; font-weight: 500;">止</b></div>
    </div>

    <div style="position: relative; margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
      ${box('胜利点终值', `<div style="display: flex; align-items: baseline; margin-top: 8px;"><span style="font: 500 13px 'Noto Sans SC'; color: #5C5446; margin-right: 8px;">日</span><span style="font: 700 56px/1 'Barlow Condensed'; color: #24201A;">14</span><span style="font: 600 26px 'Barlow Condensed'; color: #8C8270; margin: 0 10px;">/</span><span style="font: 500 13px 'Noto Sans SC'; color: #A8352A; margin-right: 6px;">线</span><span style="font: 700 34px/1 'Barlow Condensed'; color: #A8352A;">17</span></div><div style="font: 400 12px 'Noto Sans SC'; color: #5C5446; margin-top: 8px;">差 3 点未达胜利线</div>`)}
      ${box('双方损失步数', `<div style="display: flex; align-items: baseline; gap: 26px; margin-top: 8px;"><div style="display: flex; align-items: baseline;">${swq('#CDAE62', '#8A6E2E')}<span style="font: 500 13px 'Noto Sans SC'; color: #5C5446; margin-right: 8px;">日</span><span style="font: 700 56px/1 'Barlow Condensed'; color: #24201A;">23</span></div><div style="display: flex; align-items: baseline;">${swq('#6F8AA3', '#3A5368')}<span style="font: 500 13px 'Noto Sans SC'; color: #5C5446; margin-right: 8px;">中</span><span style="font: 700 56px/1 'Barlow Condensed'; color: #24201A;">41</span></div></div><div style="font: 400 12px 'Noto Sans SC'; color: #5C5446; margin-top: 8px;">均为永久损失，按步计</div>`)}
      ${box('占领要点', `<div style="margin-top: 10px; font: 400 13px/1.9 'Noto Sans SC'; color: #24201A;"><div><span style="display: inline-block; width: 64px; color: #5C5446;">日军占领</span><span style="font-family: 'Noto Serif SC'; font-weight: 700;">马当 · 湖口 · 九江 · 田家镇 · 富金山</span></div><div><span style="display: inline-block; width: 64px; color: #5C5446;">中方守住</span><span style="font-family: 'Noto Serif SC'; font-weight: 700; color: #A8352A;">武汉</span><span style="font-family: 'Noto Serif SC'; font-weight: 700;"> · 信阳</span></div></div>`)}
      ${box('最大一次战斗', `<div style="display: flex; align-items: baseline; margin-top: 8px;"><span style="font: 500 13px 'Noto Sans SC'; color: #5C5446;">第</span><span style="font: 700 34px/1 'Barlow Condensed'; color: #24201A; margin: 0 4px;">16</span><span style="font: 500 13px 'Noto Sans SC'; color: #5C5446;">回合</span><span style="font: 900 22px 'Noto Serif SC'; color: #24201A; margin-left: 14px; letter-spacing: 0.08em;">田家镇</span></div><div style="font: 400 13px 'Noto Sans SC'; color: #24201A; margin-top: 10px;">6师团 攻 54军 · 比例 <span style="font: 700 16px 'Barlow Condensed';">3:1</span> · 双方共损失 <span style="font: 700 16px 'Barlow Condensed';">6</span> 步</div>`)}
    </div>

    <div style="position: absolute; left: 64px; right: 48px; bottom: 22px; display: flex; justify-content: space-between; font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.16em;">
      <span>参谋本部 · 作战厅 · 呈</span><span>全文完</span>
    </div>
  </div>

  <!-- chart card -->
  <div style="position: absolute; left: 890px; top: 84px; width: 670px; height: 314px; box-sizing: border-box; background: #1F2420; border: 1px solid #343B35; padding: 20px 14px 0 18px;">
    <div style="display: flex; align-items: baseline; justify-content: space-between; padding-right: 10px;">
      <div style="display: flex; align-items: baseline;">
        <div style="font: 700 16px 'Noto Serif SC'; color: #E8E1CC; letter-spacing: 0.14em;">胜利点走势</div>
        <div style="font: 400 11px 'IBM Plex Mono'; color: #A7A08C; margin-left: 12px; letter-spacing: 0.1em;">日方 · 逐回合</div>
      </div>
      <div style="display: flex; align-items: center; gap: 18px; font: 400 12px 'Noto Sans SC'; color: #A7A08C;">
        <span style="display: flex; align-items: center; gap: 6px;"><span style="display: inline-block; width: 18px; height: 2px; background: #CDAE62;"></span>日方胜利点</span>
        <span style="display: flex; align-items: center; gap: 6px;"><span style="display: inline-block; width: 18px; border-top: 1.3px dashed #A8352A;"></span>胜利线</span>
      </div>
    </div>
    <div style="margin-top: 6px; height: 1px; background: #343B35;"></div>
    <div style="margin-top: 8px;">${chart}</div>
  </div>

  <!-- map card -->
  <div style="position: absolute; left: 890px; top: 414px; width: 670px; height: 378px; box-sizing: border-box; background: #F4EEDD; padding: 18px 22px; box-shadow: 0 8px 22px rgba(0,0,0,0.5);">
    <div style="display: flex; align-items: baseline; justify-content: space-between;">
      <div style="font: 700 16px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.14em;">终局形势</div>
      <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.12em;">1938.10.30</div>
    </div>
    <div style="margin-top: 6px;">${rule2()}</div>
    <div style="display: flex; margin-top: 12px;">
      ${map}
      <div style="flex: 1; margin-left: 22px; font: 400 12px 'Noto Sans SC'; color: #24201A;">
        <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.16em; margin-bottom: 10px;">图例</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><span style="width: 26px; height: 2.2px; background: #A8352A;"></span>日军最终前线</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><span style="width: 26px; height: 2.2px; background: #22324A;"></span>中方最终前线</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><span style="width: 26px; height: 12px; background: repeating-linear-gradient(45deg, rgba(168,53,42,0.5) 0 1px, transparent 1px 4px);"></span>日军控制区</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><svg width="26" height="14" viewBox="0 0 26 14"><path d="M2,9 C8,4 14,4 20,7" fill="none" stroke="#A8352A" stroke-width="4" stroke-linecap="round" opacity="0.45"></path></svg>日军主攻方向</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><svg width="26" height="16" viewBox="0 0 26 16"><circle cx="13" cy="8" r="6.5" fill="none" stroke="#A8352A" stroke-width="1.2"></circle><circle cx="13" cy="8" r="3.4" fill="#A8352A"></circle></svg>胜利点城市</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><svg width="26" height="14" viewBox="0 0 26 14">${star(13, 7, 6)}</svg>要塞</div>
        <div style="display: flex; align-items: center; gap: 10px; height: 24px;"><svg width="26" height="8" viewBox="0 0 26 8"><line x1="0" y1="4" x2="26" y2="4" stroke="#24201A" stroke-width="3"></line><line x1="0" y1="4" x2="26" y2="4" stroke="#F4EEDD" stroke-width="1.6" stroke-dasharray="5 5"></line></svg>铁路</div>
        <div style="margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(36,32,26,0.25); font: 400 12px/1.7 'Noto Sans SC'; color: #5C5446;">日军沿江推进至田家镇以西，北路止于大别山东麓。</div>
      </div>
    </div>
  </div>

  <!-- buttons -->
  <div style="position: absolute; left: 890px; top: 808px; width: 670px; height: 50px; display: flex; gap: 14px;">
    <div style="flex: 1.3; display: flex; align-items: center; justify-content: center; background: #A8352A; color: #F4EEDD; border-radius: 2px; box-shadow: inset 0 0 0 3px #A8352A, inset 0 0 0 4px rgba(244,238,221,0.55), 0 2px 6px rgba(0,0,0,0.4); font: 500 16px 'Noto Sans SC'; letter-spacing: 0.3em;">再来一局</div>
    <div style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid #A7A08C; color: #E8E1CC; border-radius: 2px; font: 500 15px 'Noto Sans SC'; letter-spacing: 0.16em; box-sizing: border-box;"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8 M4 4v4h4 M12 8v4l3 2" fill="none" stroke="#E8E1CC" stroke-width="1.5"></path></svg>查看回放</div>
    <div style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid #343B35; color: #A7A08C; border-radius: 2px; font: 500 15px 'Noto Sans SC'; letter-spacing: 0.16em; box-sizing: border-box;"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M10 6l-6 6 6 6 M4 12h16" fill="none" stroke="#A7A08C" stroke-width="1.5"></path></svg>回到大厅</div>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1600,"height":900}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`;
fs.writeFileSync('/home/user/design/project/End.dc.html', html);
console.log('written', html.length);
