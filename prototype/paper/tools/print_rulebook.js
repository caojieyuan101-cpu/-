// 规则书 HTML → PDF。用法：node print_rulebook.js
const {chromium} = require('playwright'), path = require('path');
const B = path.join(__dirname, '..', 'build', 'rulebook');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(B, 'rulebook.html'), {waitUntil: 'networkidle'});
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({path: path.join(B, 'rulebook.pdf'), printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family:WenQuanYi Zen Hei;font-size:7.5px;width:100%;padding:0 16mm;display:flex;justify-content:space-between;color:#6b5d3e"><span>武汉会战1938 · 规则书</span><span class="pageNumber"></span></div>'});
  await b.close();
})();
