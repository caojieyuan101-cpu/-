// 把 build/ 里的 HTML 和地图 SVG 打印成 PDF。用法：node print_pdf.js
// 需要 Playwright 和 Chromium；地图出两种：A1 整张、A4 分页拼接。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '..', 'build');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const f of ['counters', 'aids']) {
    await page.goto('file://' + path.join(B, f + '.html'));
    await page.pdf({ path: path.join(B, f + '.pdf'), preferCSSPageSize: true, printBackground: true });
  }
  const svg = fs.readFileSync(path.join(B, 'map.svg'), 'utf8');
  const [, W, H] = svg.match(/viewBox='0 0 ([0-9.]+) ([0-9.]+)'/).map(Number);
  // A1 整张（594×841，纵向）
  await page.setContent(`<html><head><style>@page{size:594mm 841mm;margin:0}body{margin:0}
    .w{width:594mm;height:841mm;display:flex;align-items:center;justify-content:center}</style></head>
    <body><div class="w">${svg}</div></body></html>`);
  await page.pdf({ path: path.join(B, 'map-A1.pdf'), preferCSSPageSize: true, printBackground: true });
  // A4 分页：每页可印 190×277 毫米，相邻页重叠 10 毫米，页角印行列号方便拼接
  const PW = 190, PH = 277, OV = 10;
  const nx = Math.ceil((W - OV) / (PW - OV)), ny = Math.ceil((H - OV) / (PH - OV));
  let pages = '';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * (PW - OV), y = j * (PH - OV);
    const s = svg.replace(/width='[^']+mm' height='[^']+mm' viewBox='[^']+'/,
      `width='${PW}mm' height='${PH}mm' viewBox='${x} ${y} ${PW} ${PH}'`);
    pages += `<div class="p">${s}<div class="lab">第${j + 1}行 第${i + 1}列（共${ny}行×${nx}列）· 与相邻页重叠${OV}毫米</div></div>`;
  }
  await page.setContent(`<html><head><meta charset="utf-8"><style>@page{size:A4;margin:10mm}body{margin:0;font-family:'WenQuanYi Zen Hei'}
    .p{position:relative;width:190mm;height:277mm;page-break-after:always;overflow:hidden}
    .lab{position:absolute;right:1mm;bottom:1mm;font-size:2.4mm;background:#fff;padding:0.5mm 1mm;border:0.2mm solid #999}</style></head>
    <body>${pages}</body></html>`);
  await page.pdf({ path: path.join(B, 'map-A4-tiles.pdf'), preferCSSPageSize: true, printBackground: true });
  await browser.close();
  console.log(`map ${W}×${H}mm, A4 tiles ${nx}×${ny}`);
})();
