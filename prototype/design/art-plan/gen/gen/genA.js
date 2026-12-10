// Generates /home/user/design/project/Title.dc.html (static output)
const fs = require('fs');
const f = (n) => +n.toFixed(1);
let seed = 7;
const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

const FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Sans+SC:wght@400;500;700&family=ZCOOL+XiaoWei&family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap';

// ---------- poster pieces (poster-local coords 824x844) ----------
const SKY = '#EFE6CE';
const C = { x: 500, y: 360 };

// sunburst wedges
let rays = '';
const N = 44;
for (let i = 0; i < N; i += 2) {
  const a1 = (i / N) * Math.PI * 2, a2 = ((i + 1) / N) * Math.PI * 2, R = 1100;
  rays += `<polygon points="${C.x},${C.y} ${f(C.x + R * Math.cos(a1))},${f(C.y + R * Math.sin(a1))} ${f(C.x + R * Math.cos(a2))},${f(C.y + R * Math.sin(a2))}"></polygon>`;
}

let rings='';
for(let r=200,i=0;r<760;i++){const w=4+i*1.4;rings+=`<circle cx="500" cy="360" r="${f(r)}" stroke-width="${f(w)}"></circle>`;r+=w+10+i*2.2;}
// sun stripes (lower half cut-outs)
let sunStripes = '';
let y = 372, h = 2.2;
while (y < 515) { sunStripes += `<rect x="340" y="${f(y)}" width="320" height="${f(h)}"></rect>`; y += h + 9 - h * 0.6; h += 1.5; }

// tower (yellow crane tower, geometric)
const cx = 500;
let tower = `<polygon points="414,560 446,538 554,538 586,560"></polygon><rect x="450" y="526" width="100" height="13"></rect>`;
let windows = '';
const tiers = [[34, 34], [30, 30], [26, 27], [22, 25], [18, 22]];
let base = 526;
const eave = (yb, hw) => `<polygon points="${cx - hw - 12},${yb - 8} ${cx - hw},${yb} ${cx + hw},${yb} ${cx + hw + 12},${yb - 8} ${cx + hw - 16},${yb - 15} ${cx - hw + 16},${yb - 15}"></polygon>`;
tiers.forEach(([hw, hh], i) => {
  const top = base - hh;
  tower += `<rect x="${cx - hw}" y="${top}" width="${hw * 2}" height="${hh + 1}"></rect>`;
  const nWin = i < 2 ? 5 : 3;
  for (let k = 0; k < nWin; k++) {
    const wx = cx - hw + (hw * 2) * (k + 1) / (nWin + 1) - 1.5;
    windows += `<rect x="${f(wx)}" y="${top + 6}" width="3" height="${hh - 12}"></rect>`;
  }
  tower += eave(top + 4, hw + 14);
  base = top - 11;
});
// crown roof + spire
tower += `<polygon points="${cx - 34},${base + 4} ${cx - 20},${base - 6} ${cx},${base - 30} ${cx + 20},${base - 6} ${cx + 34},${base + 4} ${cx + 18},${base - 2} ${cx},${base - 18} ${cx - 18},${base - 2}"></polygon>`;
tower += `<rect x="${cx - 1.5}" y="${base - 62}" width="3" height="36"></rect><circle cx="${cx}" cy="${base - 40}" r="4.5"></circle><circle cx="${cx}" cy="${base - 52}" r="3.2"></circle>`;
const towerTop = base - 62;

// gunboat (bow pointing left), origin at waterline-left
const boat = `<path d="M0,0 L176,0 L168,13 L16,13 Z"></path><rect x="58" y="-13" width="58" height="14"></rect><rect x="70" y="-25" width="28" height="13"></rect><polygon points="104,-12 106,-38 117,-38 116,-12"></polygon><rect x="83" y="-56" width="2" height="32"></rect><rect x="62" y="-50" width="44" height="1.6"></rect><rect x="28" y="-8" width="18" height="9"></rect><rect x="8" y="-7" width="22" height="2.4"></rect><rect x="132" y="-8" width="16" height="9"></rect><rect x="146" y="-7" width="20" height="2.4"></rect>`;

// plane top-down, nose up
const plane = `<ellipse cx="0" cy="0" rx="3.4" ry="17"></ellipse><polygon points="-24,-3 24,-3 21,4 -21,4"></polygon><polygon points="-8,12 8,12 7,16 -7,16"></polygon><rect x="-13" y="-7" width="4" height="9"></rect><rect x="9" y="-7" width="4" height="9"></rect>`;
const planes = [[612, 156, 1.15], [654, 128, 1.0], [640, 196, 1.0], [696, 100, 0.9], [668, 236, 0.9]]
  .map(([x, y2, s]) => `<use href="#ti-plane" transform="translate(${x},${y2}) rotate(-128) scale(${s})"></use>`).join('');

// river waves
let waves = '';
for (let k = 0; k < 22; k++) {
  const t = k / 21;
  const yy = 572 + Math.pow(t, 1.35) * 170;
  const sw = 0.7 + t * 1.3;
  const dash = 6 + t * 30, gap = 10 + t * 26;
  waves += `<line x1="26" y1="${f(yy)}" x2="798" y2="${f(yy)}" stroke-width="${f(sw)}" stroke-dasharray="${f(dash)} ${f(gap)}" stroke-dashoffset="${f(rnd() * 80)}"></line>`;
}
// reflection of sun/tower
let refl = '';
for (let yy = 568, i = 0; yy < 720; yy += 7 + i * 0.5, i++) {
  const w = 120 * Math.pow(1 - (yy - 568) / 165, 1.6) + 6;
  refl += `<rect x="${f(500 - w / 2 + (i % 2 ? 3 : -3))}" y="${f(yy)}" width="${f(w)}" height="${f(2 + i * 0.12)}"></rect>`;
}

// hankou skyline
const skyline = `<rect x="190" y="522" width="30" height="40"></rect><rect x="222" y="506" width="22" height="56"></rect><polygon points="222,506 233,496 244,506"></polygon><rect x="246" y="530" width="44" height="32"></rect><rect x="292" y="472" width="44" height="90"></rect><rect x="300" y="430" width="28" height="44"></rect><polygon points="296,432 314,402 332,432"></polygon><rect x="312.5" y="386" width="3" height="18"></rect><rect x="338" y="514" width="34" height="48"></rect><rect x="374" y="532" width="34" height="30"></rect>`;
const skylineWin = `<circle cx="314" cy="446" r="7"></circle><rect x="298" y="482" width="3" height="70"></rect><rect x="312" y="482" width="3" height="70"></rect><rect x="326" y="482" width="3" height="70"></rect><rect x="228" y="516" width="2.5" height="40"></rect><rect x="236" y="516" width="2.5" height="40"></rect>`;
// hanyang works
const works = `<polygon points="600,562 600,530 628,516 628,530 656,516 656,530 684,516 684,530 712,516 712,530 740,516 740,562"></polygon><rect x="640" y="462" width="9" height="60"></rect><rect x="664" y="440" width="10" height="80"></rect><rect x="690" y="474" width="9" height="46"></rect><rect x="752" y="500" width="40" height="62"></rect>`;
let smoke = '';
[[644.5, 462], [669, 440], [694.5, 474]].forEach(([sx, sy], i) => {
  for (let j = 0; j < 3; j++) {
    const o = j * 4;
    smoke += `<path d="M${sx - 4 + o},${sy} C${sx + 10 + o},${sy - 30} ${sx + 50},${sy - 34 - o} ${sx + 110 - i * 10},${sy - 60 - o * 1.5}" fill="none" stroke="#24201A" stroke-width="0.8" opacity="0.55"></path>`;
  }
});

const poster = `
<svg xmlns="http://www.w3.org/2000/svg" width="824" height="844" viewBox="0 0 824 844" style="position: absolute; left: 0; top: 0; display: block;">
<defs>
  <clipPath id="ti-clip"><rect x="26" y="26" width="772" height="792"></rect></clipPath>
  <clipPath id="ti-sunclip"><circle cx="500" cy="360" r="150"></circle></clipPath>
  <pattern id="ti-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#24201A" stroke-width="0.9"></line></pattern>
  <pattern id="ti-hatch-blue" width="3.5" height="3.5" patternUnits="userSpaceOnUse"><line x1="0" y1="0.5" x2="3.5" y2="0.5" stroke="#5E87A0" stroke-width="0.7"></line></pattern>
  <pattern id="ti-hatch-paper" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="3" stroke="#AFC3C6" stroke-width="0.6"></line></pattern>
  <filter id="ti-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.1  0 0 0 1.2 -0.35"></feColorMatrix></filter>
  <g id="ti-tower">${tower}</g>
  <g id="ti-boat">${boat}</g>
  <g id="ti-plane">${plane}</g>
  <g id="ti-sky">${skyline}</g>
</defs>
<rect x="0" y="0" width="824" height="844" fill="#F4EEDD"></rect>
<g clip-path="url(#ti-clip)">
  <rect x="26" y="26" width="772" height="792" fill="${SKY}"></rect>
  <g fill="none" stroke="#E4D7B5">${rings}</g>
  <!-- searchlights -->
  <polygon points="735,562 556,26 612,26" fill="#F6F0E0" opacity="0.85"></polygon>
  <line x1="735" y1="562" x2="556" y2="26" stroke="#8C8270" stroke-width="0.6"></line><line x1="735" y1="562" x2="612" y2="26" stroke="#8C8270" stroke-width="0.6"></line>
  <polygon points="262,562 292,26 338,26" fill="#F6F0E0" opacity="0.85"></polygon>
  <line x1="262" y1="562" x2="292" y2="26" stroke="#8C8270" stroke-width="0.6"></line><line x1="262" y1="562" x2="338" y2="26" stroke="#8C8270" stroke-width="0.6"></line>
  <!-- sun -->
  <circle cx="500" cy="360" r="182" fill="none" stroke="#B8913A" stroke-width="0.7"></circle>
  <circle cx="500" cy="360" r="171" fill="none" stroke="#B8913A" stroke-width="2"></circle>
  <circle cx="502" cy="361.5" r="150" fill="#A8352A" opacity="0.18"></circle>
  <circle cx="500" cy="360" r="150" fill="#B8913A"></circle>
  <g clip-path="url(#ti-sunclip)" fill="${SKY}">${sunStripes}</g>
  <circle cx="500" cy="360" r="150" fill="url(#ti-hatch)" opacity="0.12"></circle>
  <!-- planes -->
  <g fill="#A8352A" transform="translate(1.8,1.2)" opacity="0.8">${planes}</g>
  <g fill="#24201A">${planes}</g>
  <!-- far mountains -->
  <polygon points="26,500 96,440 150,478 236,414 312,476 372,452 430,500 470,520 540,520 590,478 664,410 724,456 798,424 798,562 26,562" fill="#AFC3C6"></polygon>
  <polygon points="26,500 96,440 150,478 236,414 312,476 372,452 430,500 470,520 540,520 590,478 664,410 724,456 798,424 798,562 26,562" fill="url(#ti-hatch-blue)"></polygon>
  <polyline points="26,500 96,440 150,478 236,414 312,476 372,452 430,500 470,520 540,520 590,478 664,410 724,456 798,424" fill="none" stroke="#3C6684" stroke-width="1"></polyline>
  <!-- mid mountains: lit + shaded facets -->
  <polygon points="40,562 150,468 168,562" fill="#5E87A0"></polygon>
  <polygon points="150,468 268,562 168,562" fill="#3C6684"></polygon>
  <polygon points="150,468 268,562 168,562" fill="url(#ti-hatch)" opacity="0.55"></polygon>
  <polygon points="300,562 360,512 370,562" fill="#5E87A0"></polygon>
  <polygon points="360,512 430,562 370,562" fill="#3C6684"></polygon>
  <polygon points="360,512 430,562 370,562" fill="url(#ti-hatch)" opacity="0.55"></polygon>
  <polygon points="590,562 708,452 720,562" fill="#5E87A0"></polygon>
  <polygon points="708,452 798,520 798,562 720,562" fill="#3C6684"></polygon>
  <polygon points="708,452 798,520 798,562 720,562" fill="url(#ti-hatch)" opacity="0.55"></polygon>
  <!-- hanyang works -->
  ${smoke}
  <g fill="#A8352A" transform="translate(2,1.5)" opacity="0.75">${works}</g>
  <g fill="#24201A">${works}</g>
  <!-- hankou skyline -->
  <use href="#ti-sky" fill="#A8352A" transform="translate(2,1.5)" opacity="0.75"></use>
  <use href="#ti-sky" fill="#24201A"></use>
  <g fill="#B8913A">${skylineWin}</g>
  <!-- tower -->
  <use href="#ti-tower" fill="#A8352A" transform="translate(2.4,1.6)" opacity="0.8"></use>
  <use href="#ti-tower" fill="#24201A"></use>
  <g fill="#D8B865">${windows}</g>
  <!-- river -->
  <rect x="26" y="560" width="772" height="194" fill="#3C6684"></rect>
  <rect x="26" y="560" width="772" height="194" fill="url(#ti-hatch-paper)" opacity="0.35"></rect>
  <line x1="26" y1="561" x2="798" y2="561" stroke="#F4EEDD" stroke-width="1.4"></line>
  <line x1="26" y1="565" x2="798" y2="565" stroke="#AFC3C6" stroke-width="0.6"></line>
  <g stroke="#AFC3C6" fill="none" opacity="0.9">${waves}</g>
  <g fill="#D8B865" opacity="0.9">${refl}</g>
  <!-- gunboats -->
  <g transform="translate(612,628) scale(0.62)">
    <path d="M118,-38 C150,-56 190,-52 240,-74 M118,-34 C156,-48 196,-42 250,-62 M118,-30 C160,-38 204,-30 258,-48" fill="none" stroke="#24201A" stroke-width="1.2" opacity="0.55"></path>
    <use href="#ti-boat" fill="#A8352A" transform="translate(3,2)" opacity="0.8"></use><use href="#ti-boat" fill="#24201A"></use>
  </g>
  <g transform="translate(150,708)">
    <path d="M116,-38 C150,-60 200,-56 260,-82 M116,-34 C156,-52 206,-46 270,-68 M116,-30 C162,-42 214,-34 280,-52" fill="none" stroke="#24201A" stroke-width="1.2" opacity="0.6"></path>
    <use href="#ti-boat" fill="#A8352A" transform="translate(3,2)" opacity="0.8"></use><use href="#ti-boat" fill="#24201A"></use>
    <path d="M-10,16 L-46,22 M2,18 L-30,27 M180,15 L240,20 M176,18 L250,26" stroke="#F4EEDD" stroke-width="1.2" opacity="0.8"></path>
  </g>
  <!-- banner -->
  <polygon points="62,26 186,26 186,486 124,520 62,486" fill="#24201A" transform="translate(-2.2,1.8)" opacity="0.85"></polygon>
  <polygon points="62,26 186,26 186,486 124,520 62,486" fill="#A8352A"></polygon>
  <polyline points="70,26 70,481 124,511 178,481 178,26" fill="none" stroke="#F4EEDD" stroke-width="1" opacity="0.8"></polyline>
  <polyline points="74,26 74,478 124,506 174,478 174,26" fill="none" stroke="#F4EEDD" stroke-width="0.5" opacity="0.6"></polyline>
  <rect x="119" y="486" width="10" height="10" fill="#D8B865" transform="rotate(45 124 491)"></rect>
  <!-- caption band -->
  <rect x="26" y="754" width="772" height="64" fill="#24201A"></rect>
  <line x1="26" y1="758" x2="798" y2="758" stroke="#B8913A" stroke-width="0.6"></line>
  <!-- grain -->
  <rect x="26" y="26" width="772" height="792" filter="url(#ti-grain)" opacity="0.55" style="mix-blend-mode: multiply;"></rect>
</g>
<!-- frame -->
<rect x="13" y="13" width="798" height="818" fill="none" stroke="#24201A" stroke-width="1.6"></rect>
<rect x="20" y="20" width="784" height="804" fill="none" stroke="#24201A" stroke-width="0.6"></rect>
<g fill="#24201A">
  <rect x="9" y="9" width="12" height="12"></rect><rect x="803" y="9" width="12" height="12"></rect><rect x="9" y="823" width="12" height="12"></rect><rect x="803" y="823" width="12" height="12"></rect>
</g>
<g fill="#B8913A">
  <rect x="12" y="12" width="6" height="6"></rect><rect x="806" y="12" width="6" height="6"></rect><rect x="12" y="826" width="6" height="6"></rect><rect x="806" y="826" width="6" height="6"></rect>
</g>
</svg>`;

// ---------- right panel helpers ----------
const sw = (c, b) => `<span style="display: inline-block; width: 10px; height: 10px; background: ${c}; box-shadow: inset 0 0 0 1px ${b}; margin-right: 7px; vertical-align: -1px;"></span>`;
const label = (t) => `<div style="font: 500 12px 'Noto Sans SC'; color: #5C5446; letter-spacing: 0.1em; margin-bottom: 7px;">${t}</div>`;
const seg = (selIdx) => {
  const items = [[sw('#CDAE62', '#8A6E2E'), '日方', '进攻'], [sw('#6F8AA3', '#3A5368'), '中方', '防守']];
  return `<div style="display: flex; height: 38px; border: 1px solid #24201A; border-radius: 2px; overflow: hidden;">${items.map(([s, a, b], i) => {
    const on = i === selIdx;
    return `<div style="flex: 1; display: flex; align-items: center; justify-content: center; ${i ? 'border-left: 1px solid #24201A;' : ''} background: ${on ? '#24201A' : 'transparent'}; color: ${on ? '#F4EEDD' : '#24201A'}; font: 500 14px 'Noto Sans SC';">${s}${a}<span style="font-weight: 400; font-size: 12px; margin-left: 6px; color: ${on ? '#A7A08C' : '#8C8270'};">${b}</span></div>`;
  }).join('')}</div>`;
};
const rule2 = `<div style="height: 3px; border-top: 1px solid #24201A; border-bottom: 0.5px solid #24201A; opacity: 0.7;"></div>`;
const btnPrimary = (t, h) => `<div style="height: ${h}px; display: flex; align-items: center; justify-content: center; background: #A8352A; color: #F4EEDD; border-radius: 2px; box-shadow: inset 0 0 0 3px #A8352A, inset 0 0 0 4px rgba(244,238,221,0.55), 0 1px 0 rgba(36,32,26,0.35); font: 500 15px 'Noto Sans SC'; letter-spacing: 0.24em;">${t}</div>`;
const btnSecondary = (t, h) => `<div style="height: ${h}px; display: flex; align-items: center; justify-content: center; border: 1px solid #24201A; color: #24201A; border-radius: 2px; font: 500 14px 'Noto Sans SC'; letter-spacing: 0.14em; box-sizing: border-box;">${t}</div>`;

const scen = (sel, n, name, date, desc) => `
<div style="position: relative; flex: 1; height: 116px; box-sizing: border-box; background: #F4EEDD; border: ${sel ? '1.5px solid #B8913A' : '1px solid rgba(36,32,26,0.28)'}; border-radius: 2px; ${sel ? 'box-shadow: inset 0 0 0 3px #F4EEDD, inset 0 0 0 4px rgba(184,145,58,0.7), 0 2px 4px rgba(36,32,26,0.18);' : ''} display: flex; align-items: center; padding: 0 18px;">
  <div style="width: 62px; text-align: center;">
    <div style="font: 700 54px/1 'Barlow Condensed'; color: ${sel ? '#24201A' : '#5C5446'};">${n}</div>
    <div style="font: 500 11px 'Noto Sans SC'; color: #8C8270; letter-spacing: 0.3em; margin-top: 3px; padding-left: 0.3em;">回合</div>
  </div>
  <div style="width: 1px; align-self: stretch; margin: 20px 16px; background: rgba(36,32,26,0.25);"></div>
  <div style="flex: 1;">
    <div style="font: 700 19px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.06em;">${name}</div>
    <div style="font: 400 12px 'IBM Plex Mono'; color: #5C5446; margin-top: 4px;">${date}</div>
    <div style="font: 400 12px/1.5 'Noto Sans SC'; color: #5C5446; margin-top: 6px;">${desc}</div>
  </div>
  ${sel ? `<div style="position: absolute; right: 10px; top: 10px; width: 18px; height: 18px; background: #B8913A; transform: rotate(45deg);"></div><svg width="18" height="18" viewBox="0 0 18 18" style="position: absolute; right: 10px; top: 10px;"><polyline points="5,9.5 8,12 13,6" fill="none" stroke="#F4EEDD" stroke-width="1.6"></polyline></svg>` : `<div style="position: absolute; right: 13px; top: 13px; width: 12px; height: 12px; border: 1px solid rgba(36,32,26,0.4); transform: rotate(45deg);"></div>`}
</div>`;

const modeCard = (title, sub, inner) => `
<div style="flex: 1; height: 396px; box-sizing: border-box; background: #F4EEDD; border: 1px solid rgba(36,32,26,0.28); border-radius: 2px; padding: 20px 22px 22px; display: flex; flex-direction: column; box-shadow: 0 2px 4px rgba(36,32,26,0.12);">
  <div style="display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px;">
    <div style="font: 700 20px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.08em;">${title}</div>
    <div style="font: 400 12px 'Noto Sans SC'; color: #5C5446;">${sub}</div>
  </div>
  ${rule2}
  ${inner}
</div>`;

const tri = `<svg width="10" height="6" viewBox="0 0 10 6"><polygon points="0,0 10,0 5,6" fill="#24201A"></polygon></svg>`;

const aiInner = `
  <div style="margin-top: 20px;">${label('我执')}${seg(0)}</div>
  <div style="margin-top: 18px;">${label('电脑风格')}
    <div style="height: 38px; box-sizing: border-box; border: 1px solid #24201A; border-radius: 2px; background: #F4EEDD; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; box-shadow: inset 0 1px 2px rgba(36,32,26,0.12);">
      <span style="font: 500 14px 'Noto Sans SC'; color: #24201A;">稳健<span style="font-weight: 400; font-size: 12px; color: #8C8270; margin-left: 10px;">另有：激进</span></span>${tri}
    </div>
  </div>
  <div style="flex: 1;"></div>
  ${btnPrimary('开　始', 50)}`;

const pvpInner = `
  <div style="margin-top: 20px;">${label('我执（联机时）')}${seg(1)}</div>
  <div style="margin-top: 18px; font: 400 12px/1.7 'Noto Sans SC'; color: #5C5446;">联机：各用一台电脑，进入同一局。<br>轮流下：两人共用这台电脑。</div>
  <div style="flex: 1;"></div>
  ${btnPrimary('新建联机对局', 44)}
  <div style="height: 10px;"></div>
  ${btnSecondary('同一台电脑轮流下', 42)}`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>开始页 · 大厅</title>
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
  <svg width="1600" height="900" style="position: absolute; left: 0; top: 0;"><defs><filter id="ti-room"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="9"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.8  0 0 0 0.9 -0.3"></feColorMatrix></filter></defs><rect width="1600" height="900" filter="url(#ti-room)" opacity="0.06"></rect></svg>

  <!-- poster -->
  <div style="position: absolute; left: 28px; top: 28px; width: 824px; height: 844px; box-shadow: 0 8px 24px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.04);">
    ${poster}
    <div style="position: absolute; left: 62px; top: 58px; width: 124px; display: flex; justify-content: center;">
      <div style="writing-mode: vertical-rl; font: 400 94px/1 'ZCOOL XiaoWei'; color: #F4EEDD; letter-spacing: 0.1em; text-shadow: 2.5px 2px 0 rgba(36,32,26,0.85);">武汉会战</div>
    </div>
    <div style="position: absolute; left: 50px; top: 754px; width: 724px; height: 64px; display: flex; align-items: center; justify-content: space-between; padding-top: 3px; box-sizing: border-box;">
      <div style="font: 400 26px 'ZCOOL XiaoWei'; color: #F4EEDD; letter-spacing: 0.22em;">一九三八 · 六月至十月</div>
      <div style="font: 400 11px 'IBM Plex Mono'; color: #A7A08C; letter-spacing: 0.18em;">长江 · 大别山 · 武汉三镇</div>
      <div style="font: 600 24px 'Barlow Condensed'; color: #D8B865; letter-spacing: 0.42em;">WUHAN 1938</div>
    </div>
  </div>

  <!-- right header -->
  <div style="position: absolute; left: 912px; top: 30px; width: 652px; display: flex; align-items: center; justify-content: space-between;">
    <div style="display: flex; align-items: center;">
      <div style="width: 30px; height: 30px; background: #A8352A; box-shadow: inset 0 0 0 2px #A8352A, inset 0 0 0 3px rgba(244,238,221,0.6); display: flex; align-items: center; justify-content: center; font: 700 11px/1.05 'Noto Serif SC'; color: #F4EEDD; text-align: center; letter-spacing: 0;">武<br>汉</div>
      <div style="margin-left: 12px; font: 700 15px 'Noto Serif SC'; color: #E8E1CC; letter-spacing: 0.16em;">武汉会战 1938</div>
      <div style="margin-left: 12px; font: 400 12px 'Noto Sans SC'; color: #A7A08C;">六角格兵棋 · 双人对弈</div>
    </div>
    <div style="font: 400 11px 'IBM Plex Mono'; color: #A7A08C; letter-spacing: 0.12em;">卷宗 No. WH-1938</div>
  </div>
  <div style="position: absolute; left: 912px; top: 74px; width: 652px; height: 1px; background: #343B35;"></div>

  <!-- folder tab -->
  <div style="position: absolute; left: 936px; top: 92px; width: 150px; height: 24px; background: #E9DFC4; border-radius: 3px 3px 0 0; display: flex; align-items: center; justify-content: center; font: 700 12px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.3em;">开局卷宗</div>

  <!-- folder -->
  <div style="position: absolute; left: 912px; top: 116px; width: 652px; height: 724px; box-sizing: border-box; background: #E9DFC4; border-radius: 2px; box-shadow: 0 10px 28px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(36,32,26,0.12); padding: 26px 32px 0;">
    <div style="position: absolute; right: 0; top: 0; bottom: 0; width: 6px; background: #D6C7A1;"></div>
    <div style="display: flex; align-items: flex-end; justify-content: space-between;">
      <div>
        <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.2em;">参谋本部 · 作战档案</div>
        <div style="font: 900 28px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.18em; margin-top: 4px;">开局</div>
      </div>
      <div style="font: 400 12px 'Noto Sans SC'; color: #5C5446; padding-right: 88px; padding-bottom: 6px;">先定剧本，再选对局方式</div>
    </div>
    <div style="margin-top: 10px;">${rule2}</div>

    <!-- stamp -->
    <div style="position: absolute; right: 34px; top: 18px; width: 70px; height: 70px; transform: rotate(-9deg); border: 2.5px solid #A8352A; box-shadow: inset 0 0 0 3px #E9DFC4, inset 0 0 0 4px #A8352A; display: flex; align-items: center; justify-content: center; mix-blend-mode: multiply; opacity: 0.85;">
      <div style="font: 900 17px/1.1 'Noto Serif SC'; color: #A8352A; text-align: center; letter-spacing: 0.1em;">参谋<br>本部</div>
    </div>

    <div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 22px;">
      <div style="font: 700 15px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.2em;">壹　剧本</div>
      <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.2em;">SCENARIO</div>
    </div>
    <div style="display: flex; gap: 20px; margin-top: 10px;">
      ${scen(true, '21', '完整战役', '1938.06.12 — 10.30', '长江两岸与大别山北麓全线')}
      ${scen(false, '10', '马当—九江', '1938.06.12 — 08.14', '沿江前段：马当至九江')}
    </div>

    <div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 26px;">
      <div style="font: 700 15px 'Noto Serif SC'; color: #24201A; letter-spacing: 0.2em;">贰　对局方式</div>
      <div style="font: 400 11px 'IBM Plex Mono'; color: #8C8270; letter-spacing: 0.2em;">MODE</div>
    </div>
    <div style="display: flex; gap: 20px; margin-top: 10px;">
      ${modeCard('AI 模式', '和电脑对打', aiInner)}
      ${modeCard('对抗模式', '两个人对打', pvpInner)}
    </div>
  </div>

  <!-- footer -->
  <div style="position: absolute; left: 912px; top: 854px; width: 652px; height: 20px; display: flex; align-items: center; justify-content: space-between; font: 400 12px 'Noto Sans SC'; color: #A7A08C;">
    <div style="font: 400 11px 'IBM Plex Mono'; letter-spacing: 0.1em;">版本 1.0 · 规则全部由程序执行</div>
    <div style="display: flex; align-items: center; gap: 26px;">
      <div style="display: flex; align-items: center; gap: 6px; color: #E8E1CC; border-bottom: 1px solid #5C5446; padding-bottom: 1px;">
        <svg width="14" height="14" viewBox="0 0 24 24"><path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z M20 4h-4a3 3 0 0 0-2 1" fill="none" stroke="#A7A08C" stroke-width="1.8"></path></svg>规则书
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <svg width="14" height="14" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z M16.5 9a4 4 0 0 1 0 6 M19 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="#A7A08C" stroke-width="1.8"></path></svg>
        <span>声音</span>
        <div style="width: 30px; height: 14px; box-sizing: border-box; border: 1px solid #B8913A; border-radius: 2px; position: relative;"><div style="position: absolute; right: 1px; top: 1px; width: 12px; height: 10px; background: #B8913A;"></div></div>
        <span style="color: #D8B865; font: 600 12px 'Barlow Condensed'; letter-spacing: 0.1em;">开</span>
      </div>
    </div>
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
fs.writeFileSync('/home/user/design/project/Title.dc.html', html);
console.log('written', html.length, 'towerTop', towerTop);
