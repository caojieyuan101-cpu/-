// 规则书 HTML → PDF。用法：node print_rulebook.js
// 封面单独打印（满版、无页脚），正文带页脚，再用 pypdf 合并成 rulebook.pdf。
const {chromium} = require('playwright'), path = require('path'), {execFileSync} = require('child_process');
const B = path.join(__dirname, '..', 'build', 'rulebook');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(B, 'rulebook.html'), {waitUntil: 'networkidle'});
  await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load())).then(() => document.fonts.ready));
  const c = await b.newPage(); await c.goto('file://' + path.join(B, 'rulebook.html'), {waitUntil: 'networkidle'});
  await c.addStyleTag({content: '@page{margin:0 !important;size:210mm 297mm}body>section:not(.cover){display:none}'});
  await c.evaluate(() => Promise.all([...document.fonts].map(f => f.load())).then(() => document.fonts.ready));
  await c.pdf({path: path.join(B, '_cover.pdf'), printBackground: true, width: '210mm', height: '297mm', margin: {top: 0, right: 0, bottom: 0, left: 0}, pageRanges: '1'});
  await p.addStyleTag({content: 'section.cover{display:none}'});
  await p.pdf({path: path.join(B, '_body.pdf'), printBackground: true, preferCSSPageSize: true, scale: 0.86, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family:WenQuanYi Zen Hei;font-size:7.5px;width:100%;padding:0 16mm;display:flex;justify-content:space-between;color:#6b5d3e"><span>投鞭断流 · 武汉会战1938 · 规则书 · 第5版</span><span class="pageNumber"></span></div>'});
  await b.close();
  execFileSync('python3', ['-I', '-c', `
import sys, pypdf
w = pypdf.PdfWriter()
for f in sys.argv[1:3]:
    for pg in pypdf.PdfReader(f).pages: w.add_page(pg)
w.add_metadata({'/Title': '投鞭断流 · 武汉会战1938 规则书（第5版：通用规则＋经典版＋卡牌版）'})
w.compress_identical_objects(); w.write(sys.argv[3])`, path.join(B, '_cover.pdf'), path.join(B, '_body.pdf'), path.join(B, 'rulebook.pdf')]);
})();
